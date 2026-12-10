"""Make a pinned JMdict/KANJIDIC2 reading deck from common, unambiguous headwords."""
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import tarfile
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
RELEASE = "3.6.2%2B20261208010459"
BASE = f"https://github.com/scriptin/jmdict-simplified/releases/download/{RELEASE}"
KOREAN_MAP = ROOT / "site/vocab-licenses/JMDICT-KOREAN-GLOSSES.json"
KOREAN_MAP_SHA256 = "d0ea2980fb994bbe22f1f453e8f333fa8738eff0b5569d5876aa935e95003505"


def korean_glosses():
    """A reviewed snapshot makes builds independent of mutable Wiktionary dumps.

    Pronunciations continue to come exclusively from pinned JMdict. This mapping
    joins exact Japanese spellings, entry IDs, readings AND selected English
    senses; a changed source sense cannot silently inherit a Korean definition.
    """
    raw = KOREAN_MAP.read_bytes()
    if sha256(raw).hexdigest() != KOREAN_MAP_SHA256:
        raise ValueError("Unexpected reviewed Korean-gloss table checksum")
    table = json.loads(raw)
    entries = table["entries"]
    mapping = {row["id"]: row for row in entries}
    if len(mapping) != len(entries) or len(entries) != table["total"]:
        raise ValueError("Duplicate or missing Korean-gloss mappings")
    for row in entries:
        if not re.search("[가-힣]", row["koGloss"]) or not row["sourceId"]:
            raise ValueError("Incomplete Korean gloss or source")
    return table, mapping


def load(name, cache_name, digest):
    path = ROOT / ".cache" / cache_name
    if not path.exists():
        path.parent.mkdir(exist_ok=True)
        with urlopen(f"{BASE}/{name}-{RELEASE}.json.tgz",timeout=90) as response:
            archive = response.read()
        if sha256(archive).hexdigest() != digest:
            raise ValueError(f"Unexpected upstream checksum for {name}")
        path.write_bytes(archive)
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected cached checksum for {name}")
    with tarfile.open(path) as tar:
        return json.load(tar.extractfile(next(f for f in tar.getmembers() if f.name.endswith(".json"))))


def build():
    characters = load("kanjidic2-all","kanjidic2-20261208.tgz","d659917bf825501ce0c688e4161756e9c58c0b727a78ed2fb8f6fa075d385933")["characters"]
    kanji = {c["literal"]:c["misc"] for c in characters if c["misc"]["grade"] in (1,2,3,4,5,6,8)}
    words = load("jmdict-eng","jmdict-eng-20261208.tgz","e7c338cdec0beea69fc26d6274a41ad9db1a94719ad9b3285df9f2efd41419d0")["words"]
    readings = defaultdict(set)
    for word in words:
        for spelling in word["kanji"]:
            term = spelling["text"]
            if not (2 <= len(term) <= 4 and all(c in kanji for c in term)):
                continue
            for kana in word["kana"]:
                if "*" in kana["appliesToKanji"] or term in kana["appliesToKanji"]:
                    readings[term].add(kana["text"])
    bands = [[], [], []]
    seen = set()
    for word in words:
        for spelling in word["kanji"]:
            term = spelling["text"]
            if not spelling["common"] or spelling["tags"] or term in seen or len(readings.get(term, ())) != 1:
                continue
            reading, = readings[term]
            if not re.fullmatch("[ぁ-ゖー]+", reading):
                continue
            senses = [s for s in word["sense"] if ("*" in s["appliesToKanji"] or term in s["appliesToKanji"]) and
                      ("*" in s["appliesToKana"] or reading in s["appliesToKana"])]
            if not senses or any(s["misc"] or s["dialect"] for s in senses):
                continue
            gloss = "; ".join(g["text"] for g in senses[0]["gloss"][:2])
            if not gloss or len(gloss) > 90:
                continue
            grade = max(kanji[c]["grade"] for c in term)
            frequency = max(kanji[c]["frequency"] or 3000 for c in term)
            index = 0 if grade <= 3 else 1 if grade <= 6 else 2
            bands[index].append((frequency, len(term), term, reading, gloss, word["id"]))
            seen.add(term)
            break
    rows = [[[j,term,reading,gloss] for _,_,term,reading,gloss,j in sorted(band)[:1200]] for band in bands]
    korean_table, korean = korean_glosses()
    used = set()
    for band in rows:
        for row in band:
            key, term, reading, gloss = row
            match = korean.get("jmdict-reading-" + key)
            if match is None:
                continue
            if (match["term"], match["reading"], match["englishGloss"]) != (term, reading, gloss):
                raise ValueError(f"Korean mapping differs from the selected JMdict sense: {key}")
            row.extend([match["koGloss"], match["sourceKind"], match["sourceId"]])
            used.add(match["id"])
    if used != korean.keys():
        raise ValueError("Reviewed Korean mapping contains entries outside this reading deck")
    text = """/* JMdict and KANJIDIC2, EDRDG; adapted under CC BY-SA 4.0.
Korean gloss sources: Korean Wiktionary contributors via Kaikki/Wiktextract,
existing project-authored entries and reviewed OMW/WordNet entries.
Source, per-entry attribution and changes: vocab-licenses/JMDICT-READINGS.txt
and vocab-licenses/JMDICT-KOREAN-GLOSSES.json. No machine translation.
Generated by tools/build_japanese_readings.py. */
(() => {
  const bands = DATA;
  window.MALSSI_JA_READING_KO_INFO = @KO_INFO@;
  const names = ["초등 1~3학년 한자", "초등 4~6학년 한자", "중등 상용한자"];
  window.MALSSI_COURSES.push({id:"ja-readings",lang:"ja-JP",name:"일본어 한자 어휘 읽기",
    description:"단어에 쓰인 가장 높은 일본 학교 한자 배당 학년에 따라 나눴어요. 한 번에 여덟 단어씩 읽어요.",
    levels:bands.map((rows,level)=>({name:names[level],title:names[level],items:rows.map(([key,term,reading,gloss,koGloss="",sourceKind="",sourceId=""])=>({
      id:"jmdict-reading-"+key,kind:"type",readingWord:true,skill:"한자 어휘 읽기",headword:term,
      context:term,prompt:"이 단어를 일본어로 어떻게 읽을까요?",model:reading,gloss,
      koGloss,koGlossSource:koGloss?{kind:sourceKind,id:sourceId,
        url:sourceKind==="kowiktionary"?"https://ko.wiktionary.org/wiki/"+encodeURIComponent(term):
          sourceKind==="omw-wordnet"?"https://omwn.org/omw1.html":null,
        license:sourceKind==="kowiktionary"?"CC BY-SA 4.0":sourceKind==="omw-wordnet"?"CC BY-SA 3.0; WordNet notices":"Project-authored"}:null,
      pronunciation:reading,explain:term+"는 "+reading+"로 읽어요. "+(koGloss?"뜻 · "+koGloss:"사전 뜻(영어) · "+gloss)
    }))}))});
})();
"""
    encoded = json.dumps(rows,ensure_ascii=False,separators=(",",":"))
    info = {"total": korean_table["total"], "counts": korean_table["counts"],
            "mappingSha256": KOREAN_MAP_SHA256, "remainingEnglish": 3600-korean_table["total"],
            "provenance": "vocab-licenses/JMDICT-KOREAN-GLOSSES.json"}
    output = text.replace("DATA",encoded).replace("@KO_INFO@", json.dumps(info,ensure_ascii=False,separators=(",",":")))
    (ROOT/"site/ja-readings.js").write_text(output,encoding="utf-8",newline="\n")
    print("KANJI_READING_BANDS", [len(b) for b in rows])
    print("KOREAN_GLOSSES", info)


if __name__ == "__main__":
    build()
