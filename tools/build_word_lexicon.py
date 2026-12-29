"""Rebuild the licensed bilingual extension from pinned text data, never executing it.

Run with Python 3 from any directory. Downloads/cache stay on the project's E: drive.
The original 280 authored entries are read from local application JS, not modified.
"""
from __future__ import annotations
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import re
import subprocess
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
COMMIT = "406bf83b3c507a3d1f26e88252d5d66893fd36bf"
BASE = f"https://raw.githubusercontent.com/omwn/omw-data/{COMMIT}/"
CACHE = ROOT / ".cache" / "vocab-sources"
LICENSES = ROOT / "site" / "vocab-licenses"
SOURCES = {
    "kor": ("wns/wikt/wn-wikt-kor.tab", "50134a5fa559130cba7cb3fa1f14c3a67ed05cafd6fdf59e7603d4230a92571f"),
    "eng": ("wns/eng/wn-data-eng.tab", "d1409d88addcdb890b1606dd280b558cca4258b1f33bd580d54ed949daad1ede"),
    "jpn": ("wns/jpn/wn-data-jpn.tab", "f47fefb11824b86d8556c632f5b71438397abac79677b607070cd0bdcb9ac212"),
    "kor-license": ("wns/wikt/LICENSE", "e5477e8046e6fdfd3522ba6c2fc91ca85c86c809107b22dfea85a1cbeeaad416"),
    "eng-license": ("wns/eng/LICENSE", "879422521551f1933cdb75a56c89da11ffce2c800c9431052d7b66207b5c2c68"),
    "jpn-license": ("wns/jpn/LICENSE", "a4be32a83ad0a1cff9a31c23aaa107be20eb843d97c68a2ff72e10ff5ac17cee"),
}
PREFERRED_JA = {
    "00442115-n": "水泳", "03082979-n": "コンピューター", "02958343-n": "自動車",
    "03540595-n": "病院", "03661043-n": "図書館", "04401088-n": "電話",
    "04511002-n": "大学", "06566077-n": "ソフトウェア", "07248801-n": "広告",
    "07428954-n": "地震", "06217103-n": "民主主義", "13514314-n": "新陳代謝",
    "15165289-n": "朝", "10787470-n": "女性", "09945905-n": "仲間",
    "03511175-n": "垣根", "09923673-n": "国民", "10780506-n": "男やもめ",
    "02980441-n": "城", "04594489-n": "電線", "13262663-n": "略奪品",
    "04070727-n": "冷蔵庫", "05617606-n": "知能", "06778102-n": "冗談",
}
PREFERRED_EN = {"04238321-n": "zipper", "07876189-n":"naan"}
DISALLOWED_GLOSSES = {"계집", "계집애", "놈", "년", "보지", "자지", "씹", "씹질", "좆", "씨발", "개새끼"}
MARKED = re.compile(r"offensive|vulgar|derogatory|sexual intercourse|sexual attraction|sex organ|genital|copulat|obscene|pedophil|paedophil|masturbat|pornograph", re.I)
ABSTRACT = re.compile(r"\b(?:abstraction|attribute|trait|quality|state|feeling|process|behavior|relationship|phenomenon|energy|persecution|action|act)\b", re.I)
TAXONOMY = re.compile(r"\b(?:genus|species|mammal|rodent|bird|fish|insect|reptile|spider|snake|lizard|shrub|herb|flower|tree)\b", re.I)
UNIT_RISK = re.compile(r"\b(?:per second|bits? per|unit of|metric unit|atomic number|radioactive)\b", re.I)
AUDIT_EXCLUDE = {
    "00098625-n": "Waiter/servant service is not adequately distinguished by Korean 봉사.",
    "00460735-a": "Weather clear is linked to the cognitive gloss 명백한.",
    "02031158-v": "Transitive divide/separate is linked only to passive 분리되다.",
    "05013967-n": "Freezing/melting point ambiguity is unsuitable as a single unqualified Korean cue.",
    "09918248-n": "Offspring of any age is linked to 어린이.",
    "00534250-a": "Style/expression difficulty is insufficiently distinguished by 애매한 and the Japanese calque is unclear.",
    "04045941-n": "A small cloth/paper fragment is linked only to the broad material 천.",
    "00964303-a": "Errant in the sense of deviating from standards is linked to the travelling sense 편력하는.",
    "00214268-v": "Intransitive become hydrated is linked only to causative 수화시키다.",
    "09874518-n": "Brick-construction occupation is linked to the unqualified stone-worker gloss 석공.",
    "08249038-n": "A no-strings instrumental band is linked to unqualified band/group glosses.",
    "00879356-v": "Parliamentary make a motion is linked to physical 움직이다.",
    "06481320-n": "A general inventory/list of names or items is linked only to the narrower 명부.",
    "04428763-n": "A metaphorical throat-like object is linked to the unqualified body-part gloss 목.",
}
AUDIT_EXCLUDE_JA = {
    "02199590-v": "Japanese definition mistranslates abstract transfer as 要約.",
    "02690081-n": "Japanese definition loses flights and describes supplying schedules.",
    "06461830-n": "Quran sura is incorrectly linked to the anatomical Japanese 腓腹.",
    "02008041-n": "Generic heron is linked only to the Japanese grey-heron hyponym アオサギ.",
}
SAMPLE_IDS = {
    "en": "00098625-n 00460735-a 00853633-v 01169317-n 01588619-a 02031158-v 02403325-n 02828884-n 03196062-n 03724066-n 04238321-n 05013967-n 05600637-n 06168855-n 06619428-n 07247925-n 07697537-n 07999068-n 09233446-n 09918248-n 10665698-n 13302001-n 13914837-n 14846517-n".split(),
    "ja": "00104147-v 00534250-a 00897241-v 01263013-a 01795545-n 02199590-v 02690081-n 02980441-n 03511175-n 04045941-n 04594489-n 05521636-n 06070503-n 06461830-n 06978422-n 07608339-n 07880458-n 08520958-n 08840749-n 09018162-n 09448090-n 09923673-n 10780506-n 13262663-n".split(),
}


FOLLOWUP_IDS = [
    {"en": "01212469-a 00127948-a 02000968-a 01651293-v 01637633-v 01573515-v 00495309-r 00117620-r 00658627-n 02114855-n 02966193-n 03716966-n 04471632-n 05555688-n 06310578-n".split(),
     "ja": "01539225-a 01250835-a 00979366-a 01545649-v 01101913-v 00713167-v 00031798-r 00063172-r 00738270-n 02338145-n 03109881-n 03885904-n 04962784-n 05849040-n 06520222-n".split()},
    {"en": "00631391-a 01115635-a 01483324-a 00879356-v 01540042-v 02145814-v 00025728-r 00060632-r 00257580-n 02486410-n 03724870-n 05318831-n 06674542-n 07876189-n 10006511-n".split(),
     "ja": "00421210-n 02980441-n 04522168-n 06481320-n 08185369-n 11450566-n 00319939-n 02953056-n 04485082-n 06414372-n 08057206-n 11418460-n 00233386-n 02935658-n 04428763-n".split()},
]


def obtain(key: str) -> bytes:
    relative, expected = SOURCES[key]
    target = CACHE / f"{key}.txt"
    data = target.read_bytes() if target.exists() else b""
    if hashlib.sha256(data).hexdigest() != expected:
        with urlopen(Request(BASE + relative, headers={"User-Agent": "MALSSI-vocabulary-build/1.0"}), timeout=90) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError(f"Unexpected upstream bytes for {key}; inspect the source, do not execute it")
        target.write_bytes(data)
    return data


def parse(data: bytes, lang: str):
    result = defaultdict(lambda: defaultdict(list))
    for line in data.decode("utf-8").splitlines():
        if line.startswith("#"):
            continue
        fields = line.split("\t")
        if len(fields) < 3:
            continue
        kind = fields[1] if lang == "jpn" and fields[1] != "jpn:lemma" else "lemma"
        value = fields[-1].strip()
        if value and value not in result[fields[0]][kind]:
            result[fields[0]][kind].append(value)
    return result


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    LICENSES.mkdir(parents=True, exist_ok=True)
    raw = {key: obtain(key) for key in SOURCES}
    data = {lang: parse(raw[lang], lang) for lang in ("kor", "eng", "jpn")}
    # Only authored application modules run. Downloaded files are parsed as text.
    original_json = subprocess.check_output([
        "node", "-e", "global.window={MALSSI_COURSES:[]};require('./site/words.js');require('./site/word-deck.js');process.stdout.write(JSON.stringify(window.MALSSI_WORDS))"
    ], cwd=ROOT, encoding="utf-8")
    original = json.loads(original_json)
    assert len(original) == 280, "Review preservation before changing the source curriculum"
    additional_json = subprocess.check_output([
        "node", "-e", "global.window={MALSSI_WORDS:[]};require('./site/core-en.js');require('./site/core-ja.js');process.stdout.write(JSON.stringify(window.MALSSI_WORDS))"
    ], cwd=ROOT, encoding="utf-8")
    additional = json.loads(additional_json)
    assert Counter(w["lang"] for w in additional) == {"en": 120, "ja": 180}
    # These dictionary senses shipped before the later N2/N1 sentence cards.
    # A synonym can appear in a new sentence without retiring the existing
    # dictionary entry, its accepted spellings, or the learner's review ID.
    prior_aliases = {"05084201-n": "隔たり", "05149325-n": "趣旨",
                     "05820620-n": "実例", "05821486-n": "実例", "06282651-n": "言葉遣い"}
    retained = {}
    authored = original + additional
    original_terms = {lang: {word["term"] for word in authored if word["lang"] == lang} for lang in ("en", "ja")}
    rows = []
    exclusions = Counter()
    for lang in ("en", "ja"):
        used = set()
        for synset, source in sorted(data["kor"].items()):
            if synset in AUDIT_EXCLUDE or (lang == "ja" and synset in AUDIT_EXCLUDE_JA):
                exclusions[f"{lang}:manual semantic audit exclusion"] += 1
                continue
            if any(g in DISALLOWED_GLOSSES for g in source["lemma"]):
                exclusions[f"{lang}:marked Korean wording"] += 1
                continue
            glosses = [g for g in source["lemma"] if
                       re.fullmatch(r"[가-힣][가-힣\s·,()\-]*", g) and len(g) < 40 and g not in DISALLOWED_GLOSSES and g != "와좌"]
            eng_definition = " ".join(data["jpn"][synset]["eng:def"])
            jpn_definition = " ".join(data["jpn"][synset]["jpn:def"])
            # Short, non-circular source definitions make a bounded dictionary cue.
            # This is a presentation/quality filter, not a proficiency/frequency rank.
            if not glosses or not (25 <= len(eng_definition) <= 80 and 10 <= len(jpn_definition) <= 50):
                exclusions[f"{lang}:long/absent/short definition or Korean gloss"] += 1
                continue
            if MARKED.search(eng_definition):
                exclusions[f"{lang}:marked usage"] += 1
                continue
            if UNIT_RISK.search(eng_definition):
                exclusions[f"{lang}:specialist measurement/element definition"] += 1
                continue
            if lang == "ja" and TAXONOMY.search(eng_definition):
                exclusions[f"{lang}:taxonomic translation-risk category"] += 1
                continue
            if lang == "ja" and (not synset.endswith("-n") or ABSTRACT.search(eng_definition)):
                exclusions[f"{lang}:non-noun or abstract translation-risk category"] += 1
                continue
            if lang == "en" and synset.endswith("-v"):
                exclusions[f"{lang}:verb valency/polysemy alignment risk"] += 1
                continue
            if synset.endswith("-v") and not any(g.endswith("다") for g in glosses):
                exclusions[f"{lang}:verb has no Korean verb-form gloss"] += 1
                continue
            if lang == "ja" and not any(re.fullmatch(r"[a-z][a-z '\-]*[a-z]", w) for w in data["eng"][synset]["lemma"]):
                exclusions[f"{lang}:proper-name-only English alignment"] += 1
                continue
            definition = eng_definition if lang == "en" else jpn_definition
            aliases = data["eng"][synset]["lemma"] if lang == "en" else [w.replace("+", "") for w in data["jpn"][synset]["lemma"]
                if not re.fullmatch(r"[ァ-ヺー]+\+する", w)]
            if lang == "en":
                aliases = [w for w in aliases if len(w) < 45 and re.fullmatch(r"[a-z][a-z '\-]*[a-z]", w)]
            else:
                aliases = [w for w in aliases if len(w) < 18 and re.fullmatch(r"[一-龯ぁ-ゖァ-ヺー々〆ヵヶ]+", w)]
            aliases = list(dict.fromkeys(aliases))
            overlap = original_terms[lang].intersection(aliases)
            preserve = lang == "ja" and synset in prior_aliases and overlap == {prior_aliases[synset]}
            if overlap and not preserve:
                exclusions[f"{lang}:authored-deck overlap"] += 1
                continue
            # A cue containing an accepted answer would become a copying exercise.
            if any(re.search(r"\b" + re.escape(w) + r"\b", definition, re.I) if lang == "en" else w in definition for w in aliases):
                exclusions[f"{lang}:definition reveals an accepted spelling"] += 1
                continue
            candidates = [w for w in aliases if w not in used]
            if not candidates:
                exclusions[f"{lang}:no clean distinct headword"] += 1
                continue
            preferred = PREFERRED_JA.get(synset) if lang == "ja" else PREFERRED_EN.get(synset)
            term = preferred if preferred in candidates else candidates[0]
            if preserve:
                assert term not in original_terms[lang], f"Review a duplicated headword: {term}"
                retained[synset] = prior_aliases[synset]
            used.add(term)
            aliases = [term] + [w for w in aliases if w != term]
            suffix = hashlib.sha256(term.encode("utf-8")).hexdigest()[:8]
            # One sense per entry, unique displayed headwords within each language.
            rows.append([f"lex-{lang}-{synset}-{suffix}", lang, term,
                         " · ".join(glosses[:3]), definition, synset[-1], synset, aliases])

    counts = {lang: sum(row[1] == lang for row in rows) for lang in ("en", "ja")}
    assert retained == prior_aliases, "Existing Japanese review cards changed, check profile compatibility"
    assert counts["en"] >= 2000 and counts["ja"] >= 1000
    assert len(rows) + len(authored) < 10000, "Keep the entire learnable catalog inside the memory schema limit"
    cc_path = CACHE / "CC-BY-SA-3.0.txt"
    if not cc_path.exists():
        with urlopen(Request("https://creativecommons.org/licenses/by-sa/3.0/legalcode.txt",
                             headers={"User-Agent": "MALSSI-vocabulary-build/1.0"}), timeout=45) as response:
            cc_path.write_bytes(response.read())
    (LICENSES / "CC-BY-SA-3.0.txt").write_bytes(cc_path.read_bytes())
    attribution = f"""열매스터디 확장 사전: 출처와 이용 조건

이 확장 데이터는 Open Multilingual Wordnet의 공통 Princeton WordNet 3.0 synset을
이용해 한국어 표기, 영어 표제어, 일본어 표제어와 원문 풀이를 연결했습니다.
직접 작성한 {len(authored)}개 단어의 학습·전이 문장 자료는 이 확장 사전과 별개로 보존합니다.

출처 버전: omwn/omw-data commit {COMMIT}
원본: https://github.com/omwn/omw-data/tree/{COMMIT}/wns
한국어 표기: Wiktionary contributors, OMW Wiktionary extraction (CC BY-SA 3.0).
영어 표제어/풀이: Princeton WordNet 3.0, Copyright 2006 Princeton University.
일본어 표제어/풀이: Japanese WordNet, Copyright 2009, 2010 NICT.

가공: synset 연결, 한글 뜻과 표기 정리, '+' 형태소 경계 제거, 예문 누락을
합성으로 채우지 않음, 짧은 비순환 풀이만 선정, 중복 표제어/기존 자료 겹침 제외,
일부 일본어 표시 표기 선택. 시험 등급/빈도/CEFR/JLPT 난도는 부여하지 않았습니다.
원천의 동의·이형 표기는 같은 뜻 항목 안에서만 정답으로 허용합니다.
기존 일본어 사전 항목 다섯 개는 이후 추가한 예문 단어와 일부 동의어가 겹칩니다.
대표 표제어와 복습용 식별자는 유지합니다. 해당 표기는 SOURCE-MANIFEST.json에 기록했습니다.
원천 표기와 풀이의 모든 항목을 전문가가 새로 교열한 자료는 아닙니다.
이번 릴리스는 최초 후보에서 언어별 24개씩 총 48개를 고정 간격으로 표본 검토했고,
의미가 어긋나거나 원문 번역이 손상된 10개 synset을 제외했습니다. 비속한 한국어,
한국어 동사형 없는 동사 연결, 고유명사뿐인 일본어 연결, 일부 가타카나+する 표기도
묶어서 제외했습니다. 상세 표본과 조치는 QUALITY-AUDIT.json에 보존합니다.
이후 층화 표본을 30개씩 두 차례 더 읽어 총 108개를 검토했습니다. 추가 검토에서
뜻이 어긋나는 8개 synset을 더 제외해 수동 제외 대상은 총 18개입니다.
반복된 일본어 비명사·추상·분류학 풀이 오류와 영어 동사의 다의·타동성 연결 위험에 따라
일본어는 구체적인 명사 중심, 영어는 명사·형용사·부사로 제한했습니다. 풀이 속 표기를 정답 목록에서
빼서 억지로 다른 표기를 외우게 하지 않고, 정답 표기를 포함한 풀이 항목 전체를
제외했습니다. 일반 학습 범위 밖의 성적 행동·성기관 전문 항목도 제외합니다.
확장 사전은 자동 새 단어 순서로 사용하지 않으며, 사용자가 찾아 담은 항목만
간격 회상에 사용합니다. 같은 뜻풀이 회상은 기존 새 문장 전이 성과와 분리합니다.

가공된 한국어 연결 데이터는 CC BY-SA 3.0으로 제공하며 아래 원저작물의
저작권·면책·표시 조건도 그대로 보존합니다. 앱 코드 전체에 이 데이터 라이선스를
적용한다고 주장하지 않습니다. 데이터 사용이 원저작자의 보증·추천을 뜻하지 않습니다.
https://creativecommons.org/licenses/by-sa/3.0/

인용:
Francis Bond and Ryan Foster (2013), Linking and Extending an Open Multilingual
Wordnet, ACL 2013, 1352–1362. https://aclanthology.org/P13-1133/
Hitoshi Isahara, Francis Bond, Kiyotaka Uchimoto, Masao Utiyama and Kyoko Kanzaki
(2008), Development of the Japanese WordNet, LREC 2008.

재현: python tools/build_word_lexicon.py
다운로드한 원천은 UTF-8 데이터로만 읽으며 실행하지 않습니다.
세부 URL·SHA-256·필터·개수는 SOURCE-MANIFEST.json에 있습니다.
"""
    notice = attribution + "\n\n" + "\n\n".join(
        title + "\n" + raw[key].decode("utf-8") for key, title in [
            ("kor-license", "OMW WIKTIONARY SOURCE LICENSE"),
            ("eng-license", "PRINCETON WORDNET COPYRIGHT AND LICENSE"),
            ("jpn-license", "JAPANESE WORDNET COPYRIGHT AND LICENSE")])
    notice += "\n\nCC BY-SA 3.0 FULL LEGAL CODE\n" + cc_path.read_text(encoding="utf-8")
    (LICENSES / "README.txt").write_text(notice, encoding="utf-8", newline="\n")
    info = {"version": 1, "commit": COMMIT, "counts": counts, "total": len(rows),
            "collection": "dictionary", "levelMeaning": "collection index only; not JLPT/CEFR/frequency",
            "method": "same-gloss-and-definition recall; not new-sentence transfer",
            "license": "CC-BY-SA-3.0 plus preserved Princeton WordNet and NICT notices",
            "licensesPath": "vocab-licenses/README.txt", "notice": notice}
    output = """/* Derived vocabulary data: OMW/Wiktionary (CC BY-SA 3.0), Princeton WordNet,
 * Japanese WordNet (NICT). Copyright/terms: vocab-licenses/README.txt.
 * Filtered and joined by synset; no generated example sentences or proficiency ranks.
 * Reproduce with tools/build_word_lexicon.py. */
(() => {\n'use strict';\nconst rows = """ + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";\n"
    output += """const entries = rows.map(([id,lang,term,meaning,definition,pos,synset,answers]) =>
  Object.freeze({id,lang,term,meaning,definition,pos,synset,answers:Object.freeze(answers),
    type:'dictionary',level:lang==='en'?6:5,source:'omw-1.2'}));
window.MALSSI_LEXICON = Object.freeze(entries);
window.MALSSI_LEXICON_INFO = Object.freeze(""" + json.dumps(info, ensure_ascii=False, separators=(",", ":")) + """ );
window.MALSSI_WORDS = Object.freeze([...(window.MALSSI_WORDS || []),...entries]);
})();
"""
    # Full required copyright/disclaimer notices survive distribution of this file alone.
    source_notices = "\n\n".join(raw[key].decode("utf-8").replace("\r\n", "\n").replace("\r", "\n")
                                     for key in ("kor-license", "eng-license", "jpn-license"))
    output = "/* REQUIRED SOURCE COPYRIGHT / LICENSE NOTICES\n" + source_notices.replace("*/", "* /") + "\n*/\n" + output
    target = ROOT / "site" / "word-lexicon.js"
    target.write_text(output, encoding="utf-8", newline="\n")
    for key, name in [("kor-license", "OMW-WIKTIONARY-LICENSE.txt"),
                      ("eng-license", "PRINCETON-WORDNET-LICENSE.txt"),
                      ("jpn-license", "JAPANESE-WORDNET-LICENSE.txt")]:
        (LICENSES / name).write_bytes(raw[key])
    manifest = {"sourceCommit": COMMIT, "files": [
        {"key": key, "url": BASE + relative, "sha256": digest, "bytes": len(raw[key])}
        for key, (relative, digest) in SOURCES.items()],
        "selection": {"englishDefinitionCharacters": [25, 80], "japaneseDefinitionCharacters": [10, 50],
                      "noProficiencyAssigned": True, "authoredEntriesPreserved": 280, "additionalAuthored": len(additional),
                      "authoredEntriesSha256": hashlib.sha256(original_json.encode("utf-8")).hexdigest(),
                      "additionalAuthoredSha256": hashlib.sha256(additional_json.encode("utf-8")).hexdigest(),
                      "retainedJapaneseAliases": retained,
                      "exclusions": dict(exclusions), "preferredJapaneseDisplayForms": PREFERRED_JA,
                      "preferredEnglishDisplayForms": PREFERRED_EN,
                      "semanticExclusions": AUDIT_EXCLUDE,"japaneseSemanticExclusions": AUDIT_EXCLUDE_JA},
        "output": {"file": "word-lexicon.js", "bytes": target.stat().st_size,
                   "sha256": hashlib.sha256(target.read_bytes()).hexdigest(), **info}}
    (LICENSES / "SOURCE-MANIFEST.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    audit = {"method": "Fixed-interval sample: index (53 + 109*i) mod original language count, i=0..23, in synset-sorted initial candidates; reviewed original headword, Korean gloss, definition, and aliases.",
             "sampleSize": 108,"perLanguage": 54,
             "rounds": [{"sampleSize":48,"selection":"(53+109*i) mod initial language count; 24 each"},
                        {"sampleSize":30,"selection":"(97+157*i) mod post-filter POS count; 15 each"},
                        {"sampleSize":30,"selection":"(37+263*i) mod post-filter POS count; 15 each (Japanese nouns only)"}],
             "limits": "A release sample audit, not full expert review. Structural exclusions apply beyond the sample.",
             "findings": {"semanticSenseOrCalqueExclusions": {**AUDIT_EXCLUDE,**AUDIT_EXCLUDE_JA},
                          "structuralGroups": ["Korean marked/vulgar wording", "verb with no Korean verb-form gloss", "proper-name-only Japanese alignment", "katakana + suru artifacts", "answer-bearing definitions (whole entry removed)", "Japanese non-nouns/abstract translation-risk categories", "sexual-behavior/genital specialist entries"],
                          "displaySelections": {**PREFERRED_EN,**PREFERRED_JA}},
             "sample": [{"lang": lang,"synset": sid,"koreanSource": data["kor"][sid]["lemma"],
                         "headwords": data["eng" if lang=="en" else "jpn"][sid]["lemma"],
                         "definition": " ".join(data["jpn"][sid]["eng:def" if lang=="en" else "jpn:def"]),
                         "retained": any(r[1]==lang and r[6]==sid for r in rows),
                         "note": AUDIT_EXCLUDE.get(sid) or (AUDIT_EXCLUDE_JA.get(sid) if lang=="ja" else None) or "No obvious semantic mismatch found in the sample; format/usage filters may still exclude it."}
                        for round_ids in [SAMPLE_IDS, *FOLLOWUP_IDS] for lang, selected in round_ids.items() for sid in selected]}
    (LICENSES / "QUALITY-AUDIT.json").write_text(json.dumps(audit,ensure_ascii=False,indent=2)+"\n",encoding="utf-8",newline="\n")
    print(json.dumps({"result": "LEXICON_BUILD_OK", **counts, "totalWithAuthored": len(rows) + len(authored),
                      "bytes": target.stat().st_size, "sourceCache": str(CACHE)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
