"""Compile the three-language counter game. Generation is an explicit, local step.

python tools/build_counter.py --generate --wait 600
python tools/build_counter.py --publish output/ink-qa/counter-checked.json
The reviewed list maps each new recording key to the SHA-256 of its chosen take.
"""
import argparse
import json
import shutil
from build_postcard_audio import REVISION, ROOT, digest, render, start_model

DATA = ROOT / "tools/data"
CACHE = ROOT / "output/ink-qa/counter-voice"
INDEX = DATA / "counter-voices.json"
SITE = ROOT / "site"
MEDIA = SITE / "orders"


def lines():
    payload = json.loads((DATA / "counter-lines.json").read_text("utf8"))
    if set(payload) != {"ko", "en", "ja"}:
        raise ValueError("Unexpected counter languages")
    for lang, items in payload.items():
        keys = [lang + "-w" + str(n) for n in range(3)]
        keys.extend(f"{lang}-{stage}{n}" for stage in range(3) for n in range(9))
        if keys != [row["key"] for row in items]:
            raise ValueError(f"Missing or misordered item in {lang}")
        for item in items:
            if item["key"][3] in "12" and not item.get("why", "").strip():
                raise ValueError("Missing listening explanation " + item["key"])
            text = item["term"]
            if not text.strip() or text.count(item["cue"]) != 1:
                raise ValueError(f"Check the clue in {item['key']}")
            if lang == "ja" and not item.get("reading"):
                raise ValueError("Missing kana")
            if lang != "ko" and not item.get("gloss"):
                raise ValueError("Missing Korean gloss")
    return payload


def recording(item):
    return {"lang": item["key"][:2], "spoken": item.get("reading", item["term"])}


def prompt(item):
    line = recording(item)["spoken"]
    if "-w" in item["key"]:
        return line + "."
    if item["key"].startswith("ja"):
        # In this authored set は only occurs as a particle. The player displays kana.
        return line.replace("を", "お").replace("は", "わ")
    return line.replace("’", "'")


def drafts():
    for group in lines().values():
        for item in group:
            if not item.get("reuse"):
                yield item["key"], item


def cached(item):
    import hashlib
    row = recording(item)
    code = row["lang"] + "|" + row["spoken"]
    path = CACHE / (row["lang"] + "-" + hashlib.sha256(code.encode()).hexdigest()[:16] + ".mp3")
    info = path.with_suffix(".json")
    if path.exists() and info.exists():
        rec = json.loads(info.read_text("utf8"))
        if rec["spoken"] == row["spoken"] and rec["lang"] == row["lang"] and digest(path) == rec["sha256"]:
            return rec, path
    return None


def counter_script():
    data = lines()
    manifest = json.loads(INDEX.read_text("utf8"))
    if manifest["revision"] != REVISION or {key for key, _ in drafts()} != set(manifest["clips"]):
        raise ValueError("Unexpected voice catalog")
    if {p.stem for p in MEDIA.glob("*.mp3")} != {"order-" + k for k in manifest["clips"]}:
        raise ValueError("Missing or unused counter speech")
    for group in data.values():
        for item in group:
            key = item.pop("key")
            source = item.pop("reuse", None)
            if source:
                if source.split("/")[0] not in {"voices", "listen"} or ".." in source:
                    raise ValueError(source)
                if not (SITE / (source + ".mp3")).is_file():
                    raise ValueError("Missing voice " + source)
                item["sound"] = source
            else:
                info = manifest["clips"][key]
                item["key"] = key
                if (info["listening"] != "checked" or info["spoken"] != recording(item)["spoken"]
                        or info["sha256"] != digest(MEDIA / ("order-" + key + ".mp3"))):
                    raise ValueError("Review required for " + key)
                del item["key"]
                item["sound"] = "orders/order-" + key
    return ("// Generated from tools/data/counter-lines.json by tools/build_counter.py.\n"
            "window.CounterLines=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--generate", action="store_true")
    mode.add_argument("--publish", metavar="REVIEWED_HASHES")
    parser.add_argument("--wait", type=int, choices=range(601), default=0, metavar="SECONDS")
    args = parser.parse_args()
    if args.generate:
        CACHE.mkdir(parents=True, exist_ok=True)
        engine = None
        for key, item in drafts():
            if cached(item):
                continue
            if engine is None:
                engine = start_model(args.wait, low_memory=True)
            speed = {"w": .75, "0": .78, "1": .86, "2": .9}[key[3]]
            print(key, flush=True)
            render(recording(item), engine, 0, speed, cache=CACHE, max_ms=9400,
                   prompt_override=prompt(item), wait_seconds=args.wait)
        return
    if args.publish:
        from pathlib import Path
        accepted = json.loads(Path(args.publish).read_text("utf8"))
        queue = {}
        for key, item in drafts():
            take = cached(item)
            if not take or take[0]["sha256"] != accepted.get(key):
                raise ValueError("Missing reviewed audio for " + key)
            rec, path = take
            rec.pop("path")
            rec["listening"] = "checked"
            queue[key] = rec, path
        MEDIA.mkdir(exist_ok=True)
        for key, (_, path) in queue.items():
            shutil.copyfile(path, MEDIA / ("order-" + key + ".mp3"))
        manifest = {"model": "Supertonic 3", "revision": REVISION,
                    "clips": {key: v[0] for key, v in queue.items()}}
        INDEX.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", "utf8", newline="\n")
        print("COUNTER_PUBLISHED", len(queue))
    (SITE / "counter-lines.js").write_text(counter_script(), "utf8", newline="\n")


if __name__ == "__main__":
    main()
