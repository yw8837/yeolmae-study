"""Reuse exact spoken-word clips; optionally render missing postcards locally.

No network requests, downloads, or writes to the existing model/voice outputs.
Run: python tools/build_postcard_audio.py --generate
Retry one word: ... --generate --regenerate 'en|whale' --variant 1
Audition encoded releases: ... --audition
The default run assembles the published MP3 files and never starts the model.
"""
from pathlib import Path
import argparse
import base64
import ctypes
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "output/ink-qa/postcard-voice"
RECORDINGS = ROOT / "tools/data/postcards"
MODEL = ROOT / "output/young-voice/model"
HELPER = ROOT / "output/young-voice"
MANIFEST = ROOT / "tools/data/postcard-voices.json"
RELEASE = ROOT / "site/postcard-audio.js"
REVISION = "3cadd1ee6394adea1bd021217a0e650ede09a323"
SPEED = {"en": .82, "ja": .83}
# The katakana takes preserve the initial mora and avoid a rising question tone.
TAKES = {"ja|ぶどう": ("ブドウ", 6, .78), "ja|ぞう": ("ゾウ", 6, .78)}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def memory_room(ram=1024, commit=3072, wait_seconds=0):
    if os.name != "nt":
        raise RuntimeError("Generation requires the Windows memory guard on this workstation")
    class Status(ctypes.Structure):
        _fields_ = [("length", ctypes.c_uint32), ("load", ctypes.c_uint32),
                    ("total", ctypes.c_uint64), ("available", ctypes.c_uint64),
                    ("limit", ctypes.c_uint64), ("free", ctypes.c_uint64),
                    ("unused", ctypes.c_uint64 * 3)]
    start = time.monotonic()
    while True:
        status = Status()
        status.length = ctypes.sizeof(status)
        if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status)):
            raise ctypes.WinError()
        available, headroom = status.available >> 20, status.free >> 20
        print(f"Memory available={available}MiB commit_free={headroom}MiB", flush=True)
        if available >= ram and headroom >= commit:
            return
        if time.monotonic() - start >= wait_seconds:
            raise RuntimeError(f"Insufficient memory: need RAM {ram}MiB, commit {commit}MiB")
        time.sleep(max(0, min(5, wait_seconds - (time.monotonic() - start))))


def vocabulary():
    script = "const fs=require('fs'),vm=require('vm');const c={window:{}};vm.runInNewContext(fs.readFileSync('site/postcard-deck.js','utf8'),c);process.stdout.write(JSON.stringify(c.window.PostcardDeck.cards));"
    cards = json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT))
    return [{"lang": lang, "term": item[lang]["term"],
             "spoken": item[lang].get("reading", item[lang]["term"])}
            for card in cards for item in card["items"] for lang in ("en", "ja")]


def sources():
    lookup = {}
    for name in ("course", "word"):
        source = f"tools/data/{name}-voices.json"
        data = json.loads((ROOT / source).read_text("utf8"))
        for clip_id, row in data["clips"].items():
            key = row["lang"] + "|" + row["spoken"]
            style = row.get("style", data.get("style"))
            candidate = {"kind": "existing", "id": clip_id, "source": source,
                         "style": style, "sha256": row["sha256"], "ms": row["ms"]}
            if not (ROOT / "site/voices" / (clip_id + ".mp3")).is_file():
                continue
            if key not in lookup or (lookup[key]["style"] != "F1" and style == "F1"):
                lookup[key] = candidate
    return lookup


def start_model(wait_seconds, *, low_memory=False):
    memory_room(commit=3584 if low_memory else 3072, wait_seconds=wait_seconds)
    # Avoid __pycache__ writes beside the read-only supplied helper.
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(HELPER))
    import numpy as np
    import soundfile as sf
    import onnxruntime as ort
    from helper import load_cfgs, load_text_processor, load_onnx_all, TextToSpeech, load_voice_style
    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    options.inter_op_num_threads = 1
    options.enable_cpu_mem_arena = False
    options.enable_mem_pattern = False
    if low_memory:
        options.add_session_config_entry('session.disable_prepacking', '1')
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
    folder = str(MODEL / "onnx")
    print("Loading existing local Supertonic 3 F1 model (CPU, one thread)", flush=True)
    tts = TextToSpeech(load_cfgs(folder), load_text_processor(folder),
                       *load_onnx_all(folder, options, ["CPUExecutionProvider"]))
    style = load_voice_style([str(MODEL / "voice_styles/F1.json")])
    return np, sf, tts, style


def render(row, engine, variant, speed, *, cache=CACHE, max_ms=4000, prompt_override=None, wait_seconds=180):
    memory_room(320, 1536, wait_seconds)
    np, sf, tts, style = engine
    key = row["lang"] + "|" + row["spoken"]
    prompt = TAKES[key][0] if key in TAKES else row["spoken"]
    prompt = prompt_override or prompt
    seed = int(hashlib.sha256((row["lang"] + prompt).encode()).hexdigest()[:7], 16) + variant
    np.random.seed(seed)
    wav, duration = tts(prompt, row["lang"], style, 12, speed=speed)
    sr = tts.sample_rate
    x = wav[0, :int(float(duration[0]) * sr)].astype(np.float32)
    if not np.isfinite(x).all():
        raise ValueError("Nonfinite audio: " + key)
    frame = max(1, int(sr * .01))
    n = len(x) // frame
    rms = np.sqrt(np.mean(x[:n * frame].reshape(n, frame) ** 2, axis=1))
    active = np.flatnonzero(rms > max(10 ** (-56 / 20), float(rms.max()) * .011))
    if not len(active):
        raise ValueError("Silent audio: " + key)
    x = x[max(0, active[0] * frame - int(sr * .06)):
          min(len(x), (active[-1] + 1) * frame + int(sr * .16))]
    x = np.pad(x, (int(sr * .045), int(sr * .065)))
    x *= 10 ** (-3 / 20) / max(float(np.max(np.abs(x))), 1e-8)
    stem = row["lang"] + "-" + hashlib.sha256(key.encode()).hexdigest()[:16]
    raw, mp3, metadata = (cache / (stem + ext) for ext in (".wav", ".mp3", ".json"))
    sf.write(raw, x, sr, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-map_metadata", "-1",
                    "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "48k", str(mp3)],
                   check=True, stdin=subprocess.DEVNULL)
    decoded, rate = sf.read(mp3, dtype="float32")
    peak = float(np.max(np.abs(decoded)))
    ms = round(len(decoded) * 1000 / rate)
    if rate != 24000 or not .18 < peak < .99 or not 350 < ms < max_ms:
        raise ValueError((key, rate, peak, ms))
    result = {"kind": "generated", "path": mp3.relative_to(ROOT).as_posix(), "sha256": digest(mp3),
              "ms": ms, "style": "F1", "steps": 12, "speed": speed, "variant": variant,
              "seed": seed, "peak": round(peak, 5), "sample_rate": rate,
              "channels": 1, "bitrate": 48000, "spoken": row["spoken"], "lang": row["lang"],
              "listening": "pending"}
    if prompt != row["spoken"]:
        result["prompt"] = prompt
    metadata.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", "utf8")
    print(f"Rendered {key}: {ms}ms", flush=True)
    return result


def assemble(rows, audition):
    clips = {}
    old = json.loads(MANIFEST.read_text("utf8")) if MANIFEST.exists() else {}
    previous = old.get("clips", {})
    for row in rows:
        key = row["lang"] + "|" + row["spoken"]
        entry = {**row, **row["audio"]}
        entry.pop("audio", None)
        if entry["kind"] == "existing":
            path = ROOT / "site/voices" / (entry["id"] + ".mp3")
        else:
            path = ROOT / entry["path"]
        if digest(path) != entry["sha256"]:
            raise ValueError("Audio hash mismatch: " + key)
        if entry["kind"] == "generated":
            RECORDINGS.mkdir(exist_ok=True)
            target = RECORDINGS / path.name
            if not target.exists() or digest(target) != entry["sha256"]:
                shutil.copyfile(path, target)
            entry["path"] = target.relative_to(ROOT).as_posix()
        prior = previous.get(key, {})
        if prior.get("sha256") == entry["sha256"] and prior.get("listening") == "checked":
            entry["listening"] = "checked"
        clips[key] = entry
    local_assets = old.get("local_assets")
    if MODEL.is_dir():
        local_assets = {"voice_style": "output/young-voice/model/voice_styles/F1.json",
                        "voice_style_sha256": digest(MODEL / "voice_styles/F1.json"),
                        "tts_config_sha256": digest(MODEL / "onnx/tts.json")}
    if not local_assets:
        raise ValueError("No source voice asset information")
    data = {"model": "Supertone/supertonic-3", "revision": REVISION, "style": "F1",
            "license": "BigScience Open RAIL-M", "license_file": "output/young-voice/model/LICENSE",
            "source": "https://huggingface.co/Supertone/supertonic-3/tree/" + REVISION,
            "provenance": "Existing project clips and locally synthesized preset F1 speech of authored vocabulary; no external API, personal recording, or voice cloning.",
            "implementation_reference": ["output/word-trip-qa/voices/make.py", "output/young-voice/helper.py"],
            "local_assets": local_assets,
            "generator": "tools/build_postcard_audio.py", "clips": clips}
    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", "utf8")
    RELEASE.write_text(postcard_script(), "utf8", newline="\n")
    if audition:
        audition_all(clips)
    print(f"Assembled {len(clips)} clips: {sum(v['kind'] == 'existing' for v in clips.values())} reused", flush=True)


def published_clips():
    clips = json.loads(MANIFEST.read_text("utf8"))["clips"]
    for key, entry in clips.items():
        if entry["kind"] == "generated":
            recording = ROOT / entry["path"]
            if recording.parent != RECORDINGS or digest(recording) != entry["sha256"]:
                raise ValueError("Invalid postcard recording: " + key)
    return clips


def postcard_script():
    """Build from the published recordings and metadata, without models or temporary output."""
    entries = {}
    for key, entry in published_clips().items():
        entries[key] = ({"id": entry["id"]} if entry["kind"] == "existing" else
                        {"data": "data:audio/mpeg;base64," + base64.b64encode((ROOT / entry["path"]).read_bytes()).decode()})
    js = '// Generated by tools/build_postcard_audio.py. Source and license: tools/data/postcard-voices.json.\n'
    js += '(() => {\n  "use strict";\n  const clips = ' + json.dumps(entries, ensure_ascii=False, separators=(",", ":")) + ';\n'
    js += '''  function clip(lang, item) {
    if (!item || !["ko", "en", "ja"].includes(lang)) return null;
    const entry = item[lang];
    if (!entry || typeof entry.term !== "string") return null;
    const picture = (label, data) => window.hangulAudio?.pictureSource?.(lang, label, data) || data;
    if (lang === "ko") {
      const data = window.youngClips?.[entry.term];
      return typeof data === "string" && data.startsWith("data:audio/") ? picture(entry.term, data) : null;
    }
    const spoken = lang === "ja" ? entry.reading : entry.term;
    if (typeof spoken !== "string") return null;
    const key = lang + "|" + spoken;
    if (!Object.prototype.hasOwnProperty.call(clips, key)) return null;
    const source = clips[key];
    if (source.data) return picture(spoken, source.data);
    const portable = window.portableWordSounds?.[source.id];
    return typeof portable === "string" && portable ? portable : "voices/" + source.id + ".mp3";
  }
  window.PostcardAudio = Object.freeze({clip});
})();
'''
    return js


def audition_all(clips):
    import numpy as np
    import soundfile as sf
    for lang in ("en", "ja"):
        audio, labels = [], []
        for key, entry in clips.items():
            if entry["lang"] != lang:
                continue
            path = ROOT / (entry["path"] if entry["kind"] == "generated" else "site/voices/" + entry["id"] + ".mp3")
            x, rate = sf.read(path, dtype="float32")
            assert rate == 24000
            audio.extend([x, np.zeros(7200, np.float32)])
            labels.append(key)
        sf.write(CACHE / ("audition-" + lang + ".wav"), np.concatenate(audio), 24000)
        (CACHE / ("audition-" + lang + ".json")).write_text(json.dumps(labels, ensure_ascii=False, indent=2), "utf8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--generate", action="store_true")
    parser.add_argument("--regenerate", help="Exact lang|spoken key; only this cache entry is regenerated")
    parser.add_argument("--variant", type=int, default=0)
    parser.add_argument("--speed", type=float)
    parser.add_argument("--audition", action="store_true")
    parser.add_argument("--wait-for-memory", type=int, default=0, metavar="SECONDS")
    args = parser.parse_args()
    if args.regenerate and not args.generate:
        parser.error("--regenerate requires --generate")
    if args.variant < 0 or args.speed is not None and not .5 <= args.speed <= 1.5:
        parser.error("variant must be nonnegative; speed must be within 0.5..1.5")
    if not 0 <= args.wait_for_memory <= 600:
        parser.error("memory wait must be within 0..600 seconds")
    CACHE.mkdir(parents=True, exist_ok=True)
    # Third-party temporary files, if any, stay on E for this process only.
    os.environ["TEMP"] = os.environ["TMP"] = str(CACHE)
    rows, lookup, engine = vocabulary(), sources(), None
    previous = json.loads(MANIFEST.read_text("utf8"))["clips"] if MANIFEST.exists() else {}
    if args.regenerate and args.regenerate not in {r["lang"] + "|" + r["spoken"] for r in rows}:
        parser.error("Unknown vocabulary key")
    for row in rows:
        key = row["lang"] + "|" + row["spoken"]
        if key in lookup:
            row["audio"] = lookup[key]
            continue
        stem = row["lang"] + "-" + hashlib.sha256(key.encode()).hexdigest()[:16]
        metadata = CACHE / (stem + ".json")
        prior = previous.get(key)
        if not args.generate and prior and prior["kind"] == "generated":
            row["audio"] = {k: v for k, v in prior.items() if k != "term"}
        elif metadata.exists() and args.regenerate != key:
            cached = json.loads(metadata.read_text("utf8"))
            if cached.get("lang") != row["lang"] or cached.get("spoken") != row["spoken"]:
                raise ValueError("Cache vocabulary mismatch: " + key)
            row["audio"] = cached
        else:
            if not args.generate:
                raise RuntimeError("Missing local clip; run --generate: " + key)
            if engine is None:
                engine = start_model(args.wait_for_memory)
            choice = TAKES.get(key)
            variant = args.variant if args.regenerate or not choice else choice[1]
            speed = args.speed or (choice[2] if choice else SPEED[row["lang"]])
            row["audio"] = render(row, engine, variant, speed)
    # Release the ONNX model before decoding audition sequences.
    del engine
    assemble(rows, args.audition)


if __name__ == "__main__":
    main()
