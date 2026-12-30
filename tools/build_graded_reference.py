"""Build stage vocabulary from pinned Korean Basic Dictionary XML and CEFR profiles."""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import csv
import gzip
from html import unescape
import io
import json
from pathlib import Path
import re
import shutil
import xml.etree.ElementTree as ET
from urllib.request import urlopen
from build_japanese_readings import load as load_jmdict

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".cache" / "vocab-source"
NIKL = "009b480a924c5c4b7ed83635769da6c519fc7ab3"
CEFR = "d4e45b75b38f27b30dfc5c44d8c571aec7e7092f"
LEVELS = ["초급", "중급", "고급"]
POS = {"명사":"noun","동사":"verb","형용사":"adjective","부사":"adverb","감탄사":"interjection"}
EN_LEVELS = ["A1","A2","B1","B2","C1","C2"]
RAW = "https://raw.githubusercontent.com/"

def source(part):
    path = CACHE / (part + ".xml.gz")
    if not path.exists():
        tmp = path.with_suffix(".part")
        url = f"{RAW}spellcheck-ko/korean-dict-nikl/{NIKL}/krdict/{part}.xml"
        with urlopen(url, timeout=120) as stream, gzip.open(tmp, "wb", compresslevel=2) as out:
            shutil.copyfileobj(stream, out)
        tmp.replace(path)
    return path

def english_levels():
    levels = {}
    for name in ["cefrj-vocabulary-profile-1.5", "octanove-vocabulary-profile-c1c2-1.0"]:
        path = CACHE / f"{name}-{CEFR}.csv"
        if not path.exists():
            url = f"{RAW}openlanguageprofiles/olp-en-cefrj/{CEFR}/{name}.csv"
            with urlopen(url, timeout=30) as stream:
                path.write_bytes(stream.read())
        for row in csv.DictReader(io.StringIO(path.read_text(encoding="utf-8-sig"))):
            for term in row["headword"].split("/"):
                levels.setdefault((term.lower(), row["pos"]), EN_LEVELS.index(row["CEFR"]))
    return levels

def feat(el, field):
    node = el.find(f"feat[@att='{field}']") if el is not None else None
    return unescape(node.get("val") or "").strip() if node is not None else ""

def japanese_band(word, source_level, kanji):
    # KANJIDIC2 jlpt is the pre-2010 four-level classification of characters.
    # These bands pace reading practice; they are not JLPT word annotations.
    characters=[kanji.get(ch,{}) for ch in word if re.fullmatch("[一-鿿]",ch)]
    old_level=min((c.get("jlptLevel") or c.get("jlpt") or 1 for c in characters),default=1)
    rank=max((c.get("frequency") or 3000 for c in characters),default=3000)
    if old_level==1: return 4
    if old_level==2: return 2 if rank<=1100 and source_level!="고급" else 3
    concept_floor={"초급":0,"중급":1,"고급":2}[source_level]
    return max(4-old_level,concept_floor)

def common_japanese():
    words=load_jmdict("jmdict-eng","jmdict-eng-20261208.tgz",
                      "e7c338cdec0beea69fc26d6274a41ad9db1a94719ad9b3285df9f2efd41419d0")["words"]
    pairs=set()
    for entry in words:
        for spelling in entry["kanji"]:
            if not spelling["common"] or spelling["tags"]: continue
            term=spelling["text"]
            for reading in entry["kana"]:
                if not reading["tags"] and ("*" in reading["appliesToKanji"] or term in reading["appliesToKanji"]):
                    pairs.add((term,reading["text"]))
    return pairs

def unpack(path, cefr, japanese_pairs, kanji):
    foreign = defaultdict(dict)
    with gzip.open(path) as src:
        # A few unused translations contain literal backspaces, which XML 1.0 forbids.
        xml = io.BytesIO(src.read().replace(b"\x08", b""))
        for _, entry in ET.iterparse(xml, events=("end",)):
            if entry.tag != "LexicalEntry": continue
            term = feat(entry.find("Lemma"),"writtenForm")
            level = feat(entry,"vocabularyLevel")
            pos = POS.get(feat(entry,"partOfSpeech"))
            if not pos or not re.fullmatch(r"[가-힣]+",term):
                entry.clear()
                continue
            for sense in entry.findall("Sense"):
                meaning = feat(sense,"definition")
                equivalents = {feat(e,"language"):e for e in sense.findall("Equivalent")}
                english = feat(equivalents.get("영어"),"lemma")
                japanese = feat(equivalents.get("일본어"),"lemma")
                def target_clue(language):
                    definition=feat(equivalents.get(language),"definition")
                    return definition if 8<=len(definition)<=240 else ""
                if not meaning or len(meaning)>160 or feat(entry,"annotation").find("옛말")>=0: continue
                if any(tag in meaning for tag in ("(속된 말로)", "(낮잡아 이르는 말로)", "(옛 말투로)")): continue
                ref = int(entry.get("val"))
                priority = (LEVELS.index(level) if level in LEVELS else 3, int(sense.get("val")), ref)
                def put(lang, band, word, record):
                    old = foreign[lang].get(word)
                    if old is None or priority < old[0]:
                        foreign[lang][word] = (priority,band,record)
                if level in LEVELS and english and (level=="초급" or feat(entry,"subjectCategiory")):
                    examples = [feat(x,"example") for x in sense.findall("SenseExample") if feat(x,"type")=="문장"]
                    examples = [x for x in examples if x and len(x)<=125]
                    if examples:
                        example = min(examples,key=lambda x:(term not in x,len(x)))
                        put("ko",LEVELS.index(level),term,[term,meaning,"",example,"","",english])
                # One explicitly translated sense and a matching part of speech.
                for lemma in english.lower().split(";"):
                    word=lemma.strip()
                    band=cefr.get((word,pos))
                    if band is not None and re.fullmatch(r"[a-z]+(?:[ '-][a-z]+)*",word):
                        put("en",band,word,[word,term+" · "+meaning,"","","","","",target_clue("영어")])
                category = feat(entry,"semanticCategory").split(" > ")[0]
                if level in LEVELS and category and sense.get("val")=="1":
                    for item in re.split(r"[。；;]", japanese):
                        match = re.fullmatch(r"([ぁ-ゖー]+)【([一-鿿々ぁ-ゖァ-ヶー]+)】",item.strip())
                        if match:
                            reading,word=match.groups()
                            if (word,reading) not in japanese_pairs: continue
                            put("ja",japanese_band(word,level,kanji),word,[word,term+" · "+meaning,reading,"","","","",target_clue("일본어")])
            entry.clear()
    return foreign

def apply_examples(bands, source):
    """Keep the curated meaning, example and translation on the same sense."""
    by_term = {row[0]: row for band in bands for row in band}
    seen = set()
    for line in source.read_text(encoding="utf-8").splitlines():
        term, meaning, example, translation = line.split("\t")
        if term in seen or term not in example or not meaning or not translation:
            raise ValueError(f"Invalid example in {source.name}: {term}")
        seen.add(term)
        row = by_term[term]
        row[1], row[3], row[4] = meaning, example, translation
        row[7] = ""  # The original dictionary gloss may describe a different sense.


def apply_korean_usage(bands, source):
    """Keep the prompt independent of its target. Only the example names it."""
    by_term = {row[0]: row for band in bands for row in band}
    seen = set()
    for line in source.read_text(encoding="utf-8").splitlines():
        term, meaning, example, gloss = line.split("\t")
        if (term in seen or term not in by_term or term in meaning or term not in example
                or not meaning or not gloss or len(example) > 125):
            raise ValueError(f"Invalid Korean prompt in {source.name}: {term}")
        seen.add(term)
        row = by_term[term]
        row[1], row[3], row[6] = meaning, example, gloss


def main():
    CACHE.mkdir(parents=True,exist_ok=True)
    cefr = english_levels()
    with ThreadPoolExecutor(max_workers=4) as pool:
        paths = list(pool.map(source,[f"{i:03}" for i in range(1,12)]))
    characters=load_jmdict("kanjidic2-all","kanjidic2-20261208.tgz",
        "d659917bf825501ce0c688e4161756e9c58c0b727a78ed2fb8f6fa075d385933")["characters"]
    kanji={e["literal"]:e["misc"] for e in characters}
    japanese_pairs = common_japanese()
    data={lang:{} for lang in ("ko","en","ja")}
    for path in paths:
        for lang,group in unpack(path,cefr,japanese_pairs,kanji).items():
            for word,item in group.items():
                if word not in data[lang] or item[0] < data[lang][word][0]:
                    data[lang][word]=item
    result={}
    for lang,size in [("ko",3),("en",6),("ja",5)]:
        bands=[[] for _ in range(size)]
        for priority,level,row in sorted(data[lang].values(),key=lambda x:(x[0][0],x[0][2],x[0][1],x[2][0])):
            bands[level].append(row)
        result[lang]=bands
        print(lang,[len(group) for group in bands],flush=True)
    apply_korean_usage(result["ko"], ROOT / "tools/data/graded-ko-usage.tsv")
    apply_examples(result["en"], ROOT / "tools/data/graded-en-usage.tsv")
    apply_examples(result["ja"], ROOT / "tools/data/graded-ref-ja-usage.tsv")
    for lang,bands in result.items():
        text=("/* 국립국어원 한국어기초사전. See vocab-licenses/GRADED-REFERENCE.txt. */\n"
              +f"window.StudyRef{lang.upper()} = "+json.dumps(bands,ensure_ascii=False,separators=(",",":"))+";\n")
        (ROOT/"site"/f"graded-ref-{lang}.js").write_text(text,encoding="utf-8",newline="\n")

if __name__ == "__main__":
    main()
