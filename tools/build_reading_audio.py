"""Check the released Japanese readings and optionally reproduce one candidate.

Run python tools/build_reading_audio.py to verify the release without a model.
With the local preset and runtime available, pass --candidate read-ja-000 to
recreate one take under output/. Never replaces a published clip or its review.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re

from build_postcard_audio import MODEL, REVISION, ROOT, digest, render, start_model

MANIFEST = ROOT / "tools/data/graded-ja-voices.json"
CACHE = ROOT / "output/ink-qa/readings/reproduce"
KANA = re.compile(r"[ぁ-ゖァ-ヶー]{1,24}")


def checked_readings(voices=None):
    """Return an exact kana -> clip ID map for sounds absent from the main index."""
    data = json.loads(MANIFEST.read_text("utf8"))
    if (data["model"], data["revision"], data["style"], data["steps"]) != (
            "Supertone/supertonic-3", REVISION, "F1", 12):
        raise ValueError("Unexpected reading voice")
    recorded = json.loads((ROOT / "tools/data/word-voices.json").read_text("utf8"))["clips"]
    index = {}
    seen = set()

    def include(spoken, key, row):
        if not KANA.fullmatch(spoken) or spoken in index or row["lang"] != "ja" or spoken != row["spoken"]:
            raise ValueError(f"Ambiguous reading for {key}")
        name = f"voices/{key}.mp3"
        audio = voices[name] if voices is not None else (ROOT / "site" / name).read_bytes()
        checksum = hashlib.sha256(audio).hexdigest()
        if checksum != row["sha256"] or checksum in seen or not 350 < row["ms"] < 4000:
            raise ValueError(f"Invalid reading audio for {key}")
        seen.add(checksum)
        index[spoken] = key

    for spoken, key in data["reuse"].items():
        if not re.fullmatch(r"kana-[0-9]{2}", key):
            raise ValueError(f"Unexpected shared sound {key}")
        include(spoken, key, recorded[key])
    for key, row in data["clips"].items():
        if not re.fullmatch(r"read-ja-[0-9]{3}", key) or row["listening"] != "checked":
            raise ValueError(f"Unchecked reading {key}")
        prompt = row.get("prompt", row["spoken"])
        seed = int(hashlib.sha256(("ja" + prompt).encode()).hexdigest()[:7], 16) + row["variant"]
        if (row["seed"] != seed or not .18 < row["peak"] < .99 or
                not .7 <= row["speed"] <= 1 or row["sample_rate"] != 24000):
            raise ValueError(f"Incomplete recording metadata for {key}")
        include(row["spoken"], key, row)
    return index


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidate", help="Render one new candidate into the QA directory")
    args = parser.parse_args()
    index = checked_readings()
    print("READINGS_OK", len(index), "Japanese sound links")
    if not args.candidate:
        return
    data = json.loads(MANIFEST.read_text("utf8"))
    if args.candidate not in data["clips"]:
        parser.error("Select a read-ja ID from the graded Japanese audio manifest.")
    row = data["clips"][args.candidate]
    for path, field in (("voice_styles/F1.json", "voice_style_sha256"), ("onnx/tts.json", "tts_config_sha256")):
        if digest(MODEL / path) != data["local_assets"][field]:
            raise ValueError("Supplied preset does not match the recorded voice")
    CACHE.mkdir(parents=True, exist_ok=True)
    result = render(row, start_model(520, low_memory=True), row["variant"], row["speed"],
                    cache=CACHE, prompt_override=row.get("prompt", row["spoken"]))
    print(result["path"], "identical" if result["sha256"] == row["sha256"] else "different, audition before use")


if __name__ == "__main__":
    main()
