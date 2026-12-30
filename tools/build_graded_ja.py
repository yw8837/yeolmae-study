"""Build the authored Japanese curriculum with pinned JMdict readings.

All downloads stay in ROOT/.cache. Downloaded files
are parsed as data, never executed. No dependency outside Python's standard lib.
"""
from __future__ import annotations

from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
import tarfile
from urllib.request import urlopen
from unicodedata import normalize

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "tools/data"
CACHE = ROOT / ".cache"
RELEASE = "3.6.2%2B20261208010459"
ARCHIVE_SHA = "e7c338cdec0beea69fc26d6274a41ad9db1a94719ad9b3285df9f2efd41419d0"
KOREAN_MAPPING_SHA = "b9f081d3422922febd12d5f863cf1b4c51ef198ebc3260b4a59b1fbdf13ce920"
URL = f"https://github.com/scriptin/jmdict-simplified/releases/download/{RELEASE}/jmdict-eng-{RELEASE}.json.tgz"


def dictionary():
    path = CACHE / "jmdict-eng-20261208.tgz"
    CACHE.mkdir(exist_ok=True)
    if not path.exists():
        with urlopen(URL, timeout=120) as response:
            raw = response.read()
        if sha256(raw).hexdigest() != ARCHIVE_SHA:
            raise ValueError("JMdict archive checksum mismatch")
        path.write_bytes(raw)
    if sha256(path.read_bytes()).hexdigest() != ARCHIVE_SHA:
        raise ValueError("Cached JMdict archive checksum mismatch")
    # This pinned release stores one word per line. Stream it to avoid
    # allocating both the whole dictionary and the lookup table in memory.
    with tarfile.open(path) as archive:
        stream = archive.extractfile(next(m for m in archive.getmembers() if m.name.endswith(".json")))
        for line in stream:
            if line.startswith(b'{"id"'):
                yield json.loads(line.rstrip().rstrip(b",]"))


def original_rows():
    rows, level = [], None
    for line in (DATA / "graded-ja-original.txt").read_text(encoding="utf-8").splitlines():
        if line.startswith("# N"):
            level = 5 - int(line[3])
        elif line and not line.startswith("#"):
            fields = line.split("|")
            if len(fields) not in (2, 3) or level is None:
                raise ValueError(f"Malformed source: {line}")
            rows.append((level, fields[0], fields[1], fields[2] if len(fields) == 3 else ""))
    assert len({r[1] for r in rows}) == len(rows), "Duplicate original headword"
    return rows


def source_hashes():
    paths = [*DATA.glob("graded-ja-*"), DATA / "reading-sentences.json"]
    return {p.name: sha256(p.read_bytes()).hexdigest() for p in sorted(paths)}


def check_files():
    """Check committed artifacts offline. A rebuild additionally verifies the full dictionary."""
    manifest = json.loads((ROOT / "site/vocab-licenses/GRADED-JA-PROVENANCE.json").read_text("utf-8"))
    for what, current, expected in (
        ("course inputs", source_hashes(), manifest["sourcesSha256"]),
        ("Korean mapping", sha256((ROOT / "site/vocab-licenses/JMDICT-KOREAN-GLOSSES.json").read_bytes()).hexdigest(), KOREAN_MAPPING_SHA),
        ("Korean mapping release", manifest["reviewedKoreanMappingSha256"], KOREAN_MAPPING_SHA),
        ("JMdict release", manifest["jmdictRelease"], RELEASE.replace("%2B", "+")),
        ("JMdict archive", manifest["jmdictArchiveSha256"], ARCHIVE_SHA),
        ("course output", sha256((ROOT / "site/graded-ja.js").read_bytes()).hexdigest(), manifest["outputSha256"]),
    ):
        if current != expected:
            raise ValueError(f"Japanese {what} changed. Run tools/build_graded_ja.py and verify the diff.")
    print("GRADED_JA_SOURCE_OK", manifest["total"], "entries,", manifest["examples"], "examples")
    return 0


def reviewed_cues():
    edits = {}
    for line in (DATA / "graded-ja-supplement-cues.txt").read_text("utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        term, cue = line.split("|")
        if not term or term in edits or term in cue or not re.search("[가-힣]", cue):
            raise ValueError(f"Invalid supplemental cue: {line}")
        edits[term] = cue
    return edits


def distinct_examples(pairs):
    examples = {}
    for term, pair in pairs:
        if term in examples:
            raise ValueError(f"Duplicate Japanese example for {term}")
        examples[term] = pair
    return examples


def attach_examples(groups):
    pairs = json.loads((DATA / "graded-ja-examples.json").read_text("utf-8"), object_pairs_hook=list)
    for line in (DATA / "graded-ja-extra-examples.txt").read_text("utf-8").splitlines():
        if line and not line.startswith("#"):
            term, example, translation = line.split("|")
            pairs.append((term, [example, translation]))
    examples = distinct_examples(pairs)
    words = {row[0] for group in groups for row in group}
    if words != examples.keys():
        raise ValueError(f"Japanese example headword mismatch: {words ^ examples.keys()}")
    # Reading practice plays a pinned first sentence. Its caption, audio and
    # the vocabulary card must agree even if the term used to lack an example.
    for recording in json.loads((DATA / "reading-sentences.json").read_text("utf-8")):
        term = recording["term"]
        if term in examples and recording["role"] in ("example", "notebook"):
            if examples[term] != [recording["text"], recording["ko"]]:
                raise ValueError(f"Japanese example differs from recording for {term}")
    seen = [{}, {}]
    for group in groups:
        for row in group:
            term, meaning, reading = row
            example, translation = examples[term]
            # Honorifics and conjugated forms need not contain a literal dictionary form.
            if (not re.search("[가-힣]", meaning) or not re.search("[ぁ-ゖァ-ヺ一-龯]", example)
                    or re.search("[가-힣]", example) or not re.search("[가-힣]", translation)
                    or term in meaning or term in translation or reading in translation):
                raise ValueError(f"Check the example and Korean cue for {term}")
            for text, index in zip((example, translation), seen):
                key = "".join(c for c in normalize("NFKC", text).lower() if c.isalnum())
                if not key or key in index:
                    raise ValueError(f"Repeated example: {term} and {index.get(key)}")
                index[key] = term
            row.extend([example, translation])


def main():
    if "--check" in sys.argv:
        return check_files()
    originals = original_rows()
    if "--inventory" in sys.argv:
        print("ORIGINAL_BANDS", dict(Counter(r[0] for r in originals)))
        used = {r[1] for r in originals}
        existing = json.loads((ROOT / "site/vocab-licenses/JMDICT-KOREAN-GLOSSES.json").read_text(encoding="utf-8"))
        print("RESIDUAL_EXISTING", " ".join(r["term"] for r in existing["entries"] if r["term"] not in used))
        return
    wanted = {row[1] for row in originals} | {"十分", "一段"}
    cue_edits = reviewed_cues()
    additions_path = DATA / "graded-ja-supplement-levels.txt"
    if additions_path.exists():
        for line in additions_path.read_text(encoding="utf-8").splitlines():
            if not line.startswith("#"):
                wanted.update(line.split())
    index = defaultdict(list)
    for word in dictionary():
        for spelling in word["kanji"]:
            if spelling["text"] not in wanted:
                continue
            for kana in word["kana"]:
                if "*" in kana["appliesToKanji"] or spelling["text"] in kana["appliesToKanji"]:
                    index[spelling["text"]].append((kana["text"], word["id"], kana["common"], bool(set(kana["tags"]) - {"gikun"}), [g["text"] for s in word["sense"][:2] for g in s["gloss"][:2]]))
        for kana in word["kana"]:
            if kana["text"] not in wanted:
                continue
            index[kana["text"]].append((kana["text"], word["id"], kana["common"], bool(kana["tags"]), [g["text"] for s in word["sense"][:2] for g in s["gloss"][:2]]))
    overrides_path = DATA / "graded-ja-reading-review.json"
    overrides = json.loads(overrides_path.read_text(encoding="utf-8")) if overrides_path.exists() else {}
    groups = [[] for _ in range(5)]
    attribution, problems = [], []
    for level, term, meaning, explicit in originals:
        candidates = index.get(term, [])
        derivation = None
        if not candidates and term in ("十分に", "一段と"):
            base, base_reading, suffix = {
                "十分に": ("十分", "じゅうぶん", "に"),
                "一段と": ("一段", "いちだん", "と"),
            }[term]
            base_candidates = [c for c in index[base] if c[0] == base_reading]
            assert base_candidates, f"Unverified adverb base {term}"
            candidates = [(c[0] + suffix, *c[1:]) for c in base_candidates]
            derivation = {"base": base, "baseReading": base_reading, "suffix": suffix}
        # Gikun denotes a non-literal kanji reading, not a rare reading.
        # Require an editorial decision when a common gikun competes
        # with a regular reading (e.g. けさ vs こんちょう for 今朝).
        preferred = [c for c in candidates if c[2] and not c[3]]
        if not preferred:
            preferred = [c for c in candidates if not c[3]] or candidates
        readings = sorted({c[0] for c in preferred})
        reading = explicit or overrides.get(term, "")
        if not reading and len(readings) == 1:
            reading = readings[0]
        if not reading or not candidates or not any(c[0] == reading for c in candidates):
            problems.append({"level": level, "term": term, "meaning": meaning, "explicit": reading, "readings": readings, "candidates": candidates})
            continue
        if not re.fullmatch("[ぁ-ゖァ-ヺー・ ]+", reading):
            raise ValueError(f"Non-kana reading: {term} {reading}")
        matches = [c for c in candidates if c[0] == reading]
        groups[level].append([term, meaning, reading])
        attribution.append({"term": term, "level": level, "reading": reading,
                            "koreanSource": "project-authored", "jmdictIds": sorted({c[1] for c in matches}),
                            "readingReview": "JMdict base + adverb suffix" if derivation else "explicit" if explicit or term in overrides else "unique preferred JMdict reading",
                            **({"readingDerivation": derivation} if derivation else {})})
    if problems:
        (CACHE / "graded-ja-reading-problems.json").write_text(json.dumps(problems, ensure_ascii=False, indent=2), encoding="utf-8")
        print("READING_REVIEW_REQUIRED", len(problems), CACHE / "graded-ja-reading-problems.json")
        for p in problems:
            print(p["term"], "|", p["explicit"], "|", ",".join(p["readings"]))
        return 1
    if additions_path.exists():
        source_bytes = (ROOT / "site/vocab-licenses/JMDICT-KOREAN-GLOSSES.json").read_bytes()
        if sha256(source_bytes).hexdigest() != KOREAN_MAPPING_SHA:
            raise ValueError("Reviewed Korean mapping checksum mismatch")
        source_table = json.loads(source_bytes)
        source_index = {r["term"]: r for r in source_table["entries"]}
        seen = {r[0] for group in groups for r in group}
        level = None
        for line in additions_path.read_text(encoding="utf-8").splitlines():
            if line.startswith("# N"):
                level = 5 - int(line[3])
            elif line and not line.startswith("#"):
                for term in line.split():
                    if term in seen:
                        raise ValueError(f"Duplicate supplementary headword {term}")
                    source = source_index[term]
                    source_jmdict_id = source["id"].removeprefix("jmdict-reading-")
                    if not any(c[0] == source["reading"] and c[1] == source_jmdict_id for c in index[term]):
                        raise ValueError(f"Reviewed supplement differs from pinned JMdict: {term}")
                    cue = cue_edits.pop(term, source["koGloss"])
                    groups[level].append([term, cue, source["reading"]])
                    attribution.append({"term": term, "level": level, "reading": source["reading"],
                                        "koreanSource": source["sourceKind"], "koreanSourceId": source["sourceId"],
                                        **({"cueEdited": True} if cue != source["koGloss"] else {}),
                                        "sourceUrl": source.get("sourceUrl"),
                                        "jmdictIds": [source_jmdict_id],
                                        "readingReview": "previous reviewed pinned mapping"})
                    seen.add(term)
    if cue_edits:
        raise ValueError(f"Unknown supplemental cue: {list(cue_edits)}")
    moves_path = DATA / "graded-ja-level-review.json"
    if moves_path.exists():
        moves = json.loads(moves_path.read_text(encoding="utf-8"))
        destination = {term: 5 - int(grade[1:]) for grade, terms in moves.items() for term in terms.split()}
        actual = {r[0] for g in groups for r in g}
        assert destination.keys() <= actual, "Level review references a missing headword"
        adjusted = [[] for _ in range(5)]
        for level, group in enumerate(groups):
            for row in group:
                adjusted[destination.get(row[0], level)].append(row)
        groups = adjusted
        for entry in attribution:
            entry["level"] = destination.get(entry["term"], entry["level"])
    attach_examples(groups)
    header = """/* Japanese graded study vocabulary. Original Korean cues and pedagogic bands;
JMdict readings (EDRDG); selected Korean Wiktionary/OMW mappings credited per item.
Adapted data: CC BY-SA 4.0 (OMW notices retained for the cited subset).
These are approximate teaching bands, NOT official or guaranteed JLPT assignments.
Sources, licenses, verification and per-item provenance: docs/vocab-ja.md,
vocab-licenses/GRADED-JA-PROVENANCE.json. Rebuild: tools/build_graded_ja.py. */
"""
    output = header + "window.StudyVocabJA = " + json.dumps(groups, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (ROOT / "site/graded-ja.js").write_text(output, encoding="utf-8", newline="\n")
    manifest = {"license": "CC BY-SA 4.0", "jmdictRelease": RELEASE.replace("%2B", "+"),
                "jmdictArchiveSha256": ARCHIVE_SHA, "outputSha256": sha256(output.encode()).hexdigest(),
                "reviewedKoreanMappingSha256": KOREAN_MAPPING_SHA,
                "bands": [len(g) for g in groups], "total": sum(map(len, groups)),
                "examples": sum(len(r) == 5 for g in groups for r in g),
                "gradeConfidence": "Editorial approximate teaching difficulty; not independently validated official JLPT membership",
                "sourcesSha256": source_hashes(),
                "koreanSources": dict(Counter(r["koreanSource"] for r in attribution)), "entries": attribution}
    (ROOT / "site/vocab-licenses/GRADED-JA-PROVENANCE.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps({k: v for k, v in manifest.items() if k not in ("entries", "sourcesSha256")}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
