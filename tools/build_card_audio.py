"""Validate picture-round recordings or recreate one sample for listening.

The normal build needs only the committed clips and their manifest.
--candidate card-ja-forehead uses the same local F1 preset as the listening
scenes. A new take stays under output/ and never replaces the reviewed audio.
"""
import argparse
import hashlib
import json
import re
from collections import Counter

from build_postcard_audio import REVISION, ROOT, digest, render, start_model

SITE = ROOT / "site"
MEDIA = SITE / "picture-lines"
DATA = ROOT / "tools/data/card-voices.json"
CACHE = ROOT / "output/ink-qa/picture-candidates"


def checked_pictures(voices=None):
    data = json.loads(DATA.read_text(encoding="utf8"))
    if data["revision"] != REVISION:
        raise ValueError("Unexpected picture voice revision")
    sources, riddles, published = {}, {}, set()
    # Clues are not synonyms for the noun. Only the riddle may read them.
    expected_clues = {"riddle-" + key[5:] for key in data["clips"] if not key.endswith("-word")}
    if set(data["riddles"]) != expected_clues or len(expected_clues) != 48:
        raise ValueError("Each picture must have exactly one spoken clue")
    utterances = set()
    expected = Counter({lang:32 for lang in ("ko", "en", "ja")})
    if Counter(item["lang"] for item in data["clips"].values()) != expected:
        raise ValueError("Each picture needs both a word and a sentence")
    for key, item in (data["clips"] | data["riddles"]).items():
        riddle = key.startswith("riddle-")
        lang, text, path = item["lang"], item["spoken"], item["file"]
        prefix = "riddle-" if riddle else "card-"
        if not (re.fullmatch(prefix + re.escape(lang) + "-[a-z]+(-word)?", key)
                and lang in {"ko", "ja", "en"} and text and text.strip() == text
                and re.fullmatch(r"(?:voices|picture-audio|picture-lines|listen)/[0-9a-z-]+\.mp3", path)):
            raise ValueError("Invalid picture clip " + key)
        label = lang + "|" + text
        if label in utterances or item["listening"] != "checked":
            raise ValueError("Duplicate or unreviewed picture prompt " + key)
        utterances.add(label)
        if riddle:
            tile = key.split("-")[2]
            part = item.get("anchor")
            if not (path == f"picture-lines/{key}.mp3" and part and text.count(part) == 1
                    and (lang == "ko" or item.get("translation"))
                    and item.get("hint") and item["hint"]!=part
                    and (lang != "ja" or (item.get("hintKana") and item["hintKana"] in item.get("reading", "")))
                    and not any(c in (text + item["hint"] + item.get("translation", "") + item.get("reading", ""))
                                for c in "<>&")):
                raise ValueError("Check the clue, marked phrase, and reading in " + key)
            riddles[lang + "|" + tile] = {k:item[k] for k in
                ("spoken", "anchor", "hint", "hintKana", "translation", "reading", "file") if k in item}
        if path.startswith("picture-lines/"):
            if not (path == f"picture-lines/{key}.mp3" and item["kind"] == "generated"
                    and item["style"] == "F1" and .18 < item["peak"] < .99
                    and 350 < item["ms"] < 7400 and item["sample_rate"] == 24000
                    and item["channels"] == 1 and item["steps"] == 12):
                raise ValueError("Unexpected picture recording " + key)
            published.add(SITE / path)
        elif item["kind"] != "existing":
            raise ValueError("Undeclared shared recording " + key)
        value = (hashlib.sha256(voices[path]).hexdigest()
                 if voices is not None and path in voices else digest(SITE / path))
        if value != item["sha256"]:
            raise ValueError("Please recheck this recording " + path)
        if not riddle:
            sources[label] = path
    if published != set(MEDIA.glob("*.mp3")):
        raise ValueError("The picture manifest and the media directory differ")
    return sources, riddles


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidate")
    args = parser.parse_args()
    sounds, riddles = checked_pictures()
    if not args.candidate:
        print("PICTURE_AUDIO_OK", len(sounds), "labels,",
              len(set(sounds.values())), "files,",
              sum(path.startswith("picture-lines/") for path in sounds.values()), "new,",
              len(riddles), "spoken riddles")
        return
    data = json.loads(DATA.read_text(encoding="utf8"))
    row = (data["clips"] | data["riddles"]).get(args.candidate)
    if not row or row["kind"] != "generated":
        parser.error("Choose a generated line from card-voices.json")
    CACHE.mkdir(parents=True, exist_ok=True)
    info = render(row, start_model(550, low_memory=True), row["variant"], row["speed"],
                  cache=CACHE, max_ms=7400, prompt_override=row.get("prompt"), wait_seconds=245)
    print("Listen before publishing:", info["path"], info["sha256"])


if __name__ == "__main__":
    main()
