"""Build short dialogues. The normal build is offline and uses reviewed MP3s only.

python tools/build_listening.py --generate --lang ja
python tools/build_listening.py --generate --only ja0-00 --variant 2 --speed .82
python tools/build_listening.py --publish --only ja0-00   # after listening
python tools/build_listening.py --publish --lang ja        # after listening
"""
import argparse
import hashlib
import json
import re
from pathlib import Path
import shutil
from build_listening_parts import attach_parts
from build_postcard_audio import REVISION, ROOT, digest, render, start_model

LEVELS = {"ko": 10, "en": 7, "ja": 5}
DATA = ROOT / "tools/data"
CACHE = ROOT / "output/ink-qa/dialogue-voice"
MEDIA = ROOT / "site/listen"
INDEX = DATA / "listening-voices.json"


def lesson(lang):
    topics = json.loads((DATA / ("listening-" + lang + ".json")).read_text("utf8"))
    if len(topics) != LEVELS[lang]:
        raise ValueError("Invalid level count for " + lang)
    # A third pass changes just one utterance. The four recordings in a
    # scene cover three ordinary lines and this alternate, never four at once.
    changes = shifts(lang)
    for level, scenes in enumerate(topics):
        for i, scene in enumerate(scenes):
            scene["changedLine"] = changes[level][i]["line"]
    return topics


def shifts(lang):
    groups = json.loads((DATA / ("meaning-shift-" + lang + ".json")).read_text("utf8"))
    if len(groups) != LEVELS[lang] or any(len(group) != 3 for group in groups):
        raise ValueError("Missing alternate dialogue for " + lang)
    return groups


def items(lang):
    seen = set()
    for level, scenes in enumerate(lesson(lang)):
        if len(scenes) != 3:
            raise ValueError((lang, level, len(scenes)))
        for i, scene in enumerate(scenes):
            if not scene["title"].strip() or len(scene["lines"]) != 3:
                raise ValueError((lang, level, i))
            for j, row in enumerate([*scene["lines"], scene["changedLine"]]):
                key = f"{lang}{level}-{i}{j}"
                choices = row["parts"] + row["extra"]
                if lang == "ja":
                    # Line wrapping keeps punctuation with its preceding word.
                    parts = r"[、。]?".join(map(re.escape, row["parts"]))
                    if not re.fullmatch(parts + r"[。？]", row.get("display", "")):
                        raise ValueError("Check Japanese punctuation in " + key)
                if (len(row["extra"]) != 2 or not 2 <= len(row["parts"]) <= 5
                        or len({text.casefold() for text in choices}) != len(choices)
                        or row["spoken"] in seen or not all(s and s == s.strip() for s in
                            choices + [row["spoken"], row["gloss"], row["tip"]])):
                    raise ValueError("Check sentence " + key)
                seen.add(row["spoken"])
                yield key, {"lang": lang, "spoken": row["spoken"]}


def catalog():
    if INDEX.is_file():
        return json.loads(INDEX.read_text("utf8"))
    return {"model": "Supertonic 3", "revision": REVISION, "style": "F1", "clips": {}}


def cached(row):
    text = row["lang"] + "|" + row["spoken"]
    stem = row["lang"] + "-" + hashlib.sha256(text.encode()).hexdigest()[:16]
    metadata = CACHE / (stem + ".json")
    if not metadata.exists():
        return
    data = json.loads(metadata.read_text("utf8"))
    target = CACHE / (stem + ".mp3")
    if (data["spoken"] == row["spoken"] and data["lang"] == row["lang"]
            and target.is_file() and digest(target) == data["sha256"]):
        return data, target


def sentence_script():
    """Require a reviewed recording for every published utterance."""
    manifest = catalog()
    clips = manifest["clips"]
    expected = set()
    for lang in LEVELS:
        for key, row in items(lang):
            info = clips.get(key, {})
            path = MEDIA / ("phrase-" + key + ".mp3")
            if (info.get("listening") != "checked" or info.get("spoken") != row["spoken"]
                    or info.get("sha256") != digest(path)):
                raise ValueError("Unreviewed or outdated speech for " + key)
            expected.add(key)
    files = {"phrase-" + k + ".mp3" for k in expected}
    if expected != set(clips) or {f.name for f in MEDIA.glob("*.mp3")} != files:
        raise ValueError("Unexpected recordings in listening catalog")
    return scene_text()


def comprehension(lang, prefix="meaning-"):
    """Check the questions against the available levels and 1-based evidence lines."""
    if prefix == "meaning-shift-":
        data = [[entry["question"] for entry in group] for group in shifts(lang)]
    else:
        data = json.loads((DATA / (prefix + lang + ".json")).read_text("utf8"))
    if len(data) != LEVELS[lang] or any(len(group) != 3 for group in data):
        raise ValueError("Check questions for " + lang)
    for group in data:
        for row in group:
            if (not isinstance(row, list) or len(row) != 7 or type(row[4]) is not int or row[4] not in (1, 2, 3)
                    or not all(isinstance(s, str) and s and s.strip() == s for s in row[:4]+row[5:])
                    or len(set(row[1:4])) != 3):
                raise ValueError("Check question " + repr(row))
    return data


def add_spellings(line, lang, approved, used):
    """Recognize bank terms in typed answers. Only sentence terms can score."""
    chunks = {}
    for index, part in enumerate(line["parts"] + line["extra"]):
        if part not in approved:
            continue
        variants = approved[part]
        existing = {*line["parts"], *line["extra"]}
        if lang == "ja":
            existing.update(line["kana"])
        if (not isinstance(variants, list) or not 1 <= len(variants) <= 8
                or any(not isinstance(s, str) or not s.strip() or s.strip() != s or len(s) > 60 for s in variants)
                or len(set(variants)) != len(variants) or existing.intersection(variants)):
            raise ValueError(f"Check spellings for {lang} {part}")
        if lang in ("ko", "en") and any(not re.search(r"[0-9]", s) for s in variants):
            raise ValueError("Expected a number for " + part)
        used.add(part)
        chunks[index] = variants
    if not chunks:
        return
    line["forms"] = chunks
    if lang == "ja":
        return
    versions = [line["display"]]
    for index, variants in chunks.items():
        if index >= len(line["parts"]):
            continue
        token = re.compile(re.escape(line["parts"][index]), re.IGNORECASE)
        if any(len(token.findall(text)) != 1 for text in versions):
            raise ValueError("Check the number in " + line["display"])
        versions += [token.sub(lambda _: v, text) for text in versions for v in variants]
    if len(versions) > 1:
        line["numbers"] = versions[1:]


def scene_text():
    """Only the text is needed at first load. Audio is requested on play."""
    payload = {lang: lesson(lang) for lang in LEVELS}
    writing = json.loads((DATA / "listening-writing.json").read_text("utf8"))
    if set(writing) != set(LEVELS):
        raise ValueError("Check writing languages")
    for lang in LEVELS:
        used = set()
        questions = comprehension(lang)
        follow_ups = comprehension(lang, "meaning-more-")
        different = comprehension(lang, "meaning-shift-")
        for level, group in enumerate(payload[lang]):
            for i, scene in enumerate(group):
                quizzes = questions[level][i], follow_ups[level][i], different[level][i]
                if any(len({q[k] for q in quizzes}) != 3 for k in (0, 1, 4)):
                    raise ValueError(f"{lang}{level}-{i} needs three distinct questions, answers and evidence lines")
                for name, row in zip(("question", "followUp", "twist"), quizzes, strict=True):
                    prompt, right, alt1, alt2, line_number, why, cue = row
                    source = scene["changedLine"] if name == "twist" else scene["lines"][line_number - 1]
                    text = source["display"] if lang == "ja" else source["spoken"]
                    if text.count(cue) != 1:
                        raise ValueError(f"Ambiguous or missing cue in {lang}{level}-{i}: {cue!r}")
                    scene[name] = {"prompt": prompt, "choices": [right, alt1, alt2],
                                   "evidence": line_number - 1, "why": why, "cue": cue}
                for line in [*scene["lines"], scene["changedLine"]]:
                    # The browser and device fallback display the authored text.
                    spoken = line.pop("spoken")
                    if lang != "ja":
                        line["display"] = spoken
                    add_spellings(line, lang, writing[lang], used)
        if used != set(writing[lang]):
            raise ValueError(f"Unused spellings in {lang}: {set(writing[lang]) - used}")
    attach_parts(payload)
    return ("// Generated by tools/build_listening.py. Edit the listening and meaning files in tools/data.\n"
            "window.ListeningScenes=" + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--generate", action="store_true")
    mode.add_argument("--publish", action="store_true")
    parser.add_argument("--lang", choices=LEVELS)
    parser.add_argument("--only", nargs="+", help="Limit to these keys and regenerate even cached takes")
    parser.add_argument("--variant", type=int, default=0)
    parser.add_argument("--speed", type=float)
    parser.add_argument("--prompt", help="Alternative pronunciation for one line")
    parser.add_argument("--wait", type=int, default=0)
    args = parser.parse_args()
    if args.variant < 0 or args.speed is not None and not .5 <= args.speed <= 1.5:
        parser.error("--variant must be nonnegative and --speed should be within 0.5..1.5")
    if not 0 <= args.wait <= 600:
        parser.error("--wait must be within 0..600 seconds")
    if not args.generate and not args.publish:
        (ROOT / "site/listening-scenes.js").write_text(sentence_script(), encoding="utf8", newline="\n")
        return
    rows = {k: r for lang in ([args.lang] if args.lang else LEVELS) for k, r in items(lang)}
    if args.only:
        rows = {k: rows[k] for k in args.only}
    if args.prompt and len(rows) != 1:
        parser.error("--prompt requires one key")
    manifest = catalog()
    engine = None
    if args.generate:
        CACHE.mkdir(parents=True, exist_ok=True)
    if args.publish:
        MEDIA.mkdir(exist_ok=True)
    for key, row in rows.items():
        candidate = cached(row)
        if args.generate:
            if candidate and not args.only:
                continue
            if engine is None:
                engine = start_model(args.wait, low_memory=True)
            level = int(key[2])
            base = {"ja": .82, "en": .83, "ko": .81}[row["lang"]]
            if key.startswith("ko") and level >= 7:
                level -= 7
            speed = args.speed or round(base + .02 * min(level, 5), 2)
            print(key, flush=True)
            render(row, engine, args.variant, speed, cache=CACHE, max_ms=9000, prompt_override=args.prompt,
                   wait_seconds=max(180, min(600, args.wait)))
        elif args.publish:
            if not candidate:
                raise ValueError("Missing take for " + key)
            data, path = candidate
            data.pop("path")
            data["listening"] = "checked"
            dest = MEDIA / ("phrase-" + key + ".mp3")
            if not dest.is_file() or digest(dest) != data["sha256"]:
                shutil.copyfile(path, dest)
            manifest["clips"][key] = data
    if args.publish:
        manifest["clips"] = dict(sorted(manifest["clips"].items()))
        INDEX.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf8", newline="\n")
        print(f"Published {len(rows)} reviewed clips")


if __name__ == "__main__":
    main()
