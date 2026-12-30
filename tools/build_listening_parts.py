"""Bind a reviewed partial reading and a short explanation to each listening group.

The regular build only checks local artifacts. The sentences and whole recordings
remain the source of truth for scoring and for the questions themselves.
"""
import json
import re

from build_postcard_audio import REVISION, ROOT, digest

DATA = ROOT / "tools/data"
MEDIA = ROOT / "site/listen/parts"


def voice_text(lang, part, kana):
    if lang != "ja":
        return part
    # In this syllabus final は, the は in とはいえ, を and へ in そこへ
    # are particles. Keep the written forms in the lesson and in the grader.
    phonetic = re.sub("は$", "わ", kana)
    return phonetic.replace("とはいえ", "とわいえ").replace("を", "お").replace("そこへ", "そこえ")


def check_recording(lang, term, spoken, info):
    file = info.get("file", "")
    if (info.get("spoken") != spoken or info.get("listening") != "checked" or info.get("style") != "F1"
            or not 350 < info.get("ms", 0) < 7400 or not re.fullmatch(
                rf"(?:listen/parts/cue-{lang}-[0-9]{{3}}|voices/[a-z0-9-]+)\.mp3", file)):
        raise ValueError(f"Check isolated speech for {lang} {term}")
    if file.startswith("listen/parts/") and not (info.get("steps") == 12 and info.get("sample_rate") == 24000
                                               and info.get("channels") == 1 and .18 < info.get("peak", 0) < .99):
        raise ValueError(f"Check recorded format for {term}")
    if digest(ROOT / "site" / file) != info.get("sha256"):
        raise ValueError(f"Audio changed for {lang} {term}")


def attach_parts(payload):
    hints = json.loads((DATA / "listening-parts.json").read_text("utf8"))
    catalog = json.loads((DATA / "listening-parts-audio.json").read_text("utf8"))
    if catalog.get("model") != "Supertonic 3" or catalog.get("revision") != REVISION or set(hints) != {*payload, "byLine"}:
        raise ValueError("Check listening group source and languages")
    clips = catalog["clips"]
    overrides = hints["byLine"]
    used = {}
    annotated = set()
    for lang, levels in payload.items():
        seen = set()
        for level, scenes in enumerate(levels):
            for s, scene in enumerate(scenes):
                for n, line in enumerate([*scene["lines"], scene["changedLine"]]):
                    key = f"{lang}{level}-{s}{n}"
                    cues = []
                    for slot, part in enumerate(line["parts"]):
                        note = hints[lang][part]
                        seen.add(part)
                        if part in overrides.get(key, {}):
                            note = overrides[key][part]
                            annotated.add((key, part))
                        foreign = lang == "ko" and level >= 7
                        if (not isinstance(note, str) or not 4 <= len(note) <= 90 or note != note.strip()
                                or not re.search(r"[A-Za-z]{2}" if foreign else "[가-힣]", note)
                                or any(c in note for c in "<>\n")):
                            raise ValueError(f"Check phrase note for {key} {part}")
                        reading = line["kana"][slot] if lang == "ja" else part
                        say = voice_text(lang, part, reading)
                        name = lang + "|" + part
                        clip = clips[name]
                        if name not in used:
                            check_recording(lang, part, say, clip)
                            used[name] = say
                        if used[name] != say:
                            raise ValueError(f"Different readings in {name}")
                        cue = {"file": clip["file"].removesuffix(".mp3"), "note": note}
                        if say != part:
                            cue["say"] = say
                        cues.append(cue)
                    line["cues"] = cues
        if seen != set(hints[lang]):
            raise ValueError(f"Stale phrase note in {lang}")
    if annotated != {(key, part) for key, rows in overrides.items() for part in rows}:
        raise ValueError("Unmatched line-specific note")
    if set(used) != set(clips) or len({clip["sha256"] for clip in clips.values()}) != len(used):
        raise ValueError("Stale or duplicate partial recording")
    published = {clip["file"] for clip in clips.values() if clip["file"].startswith("listen/")}
    if {file.relative_to(ROOT / "site").as_posix() for file in MEDIA.glob("*.mp3")} != published:
        raise ValueError("Unreferenced listening segment")
