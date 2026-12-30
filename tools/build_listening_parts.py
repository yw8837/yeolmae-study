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
    if lang == "ko" and part == "첫인상을":
        # 한국어기초사전 77846, 첫인상 [처딘상]. Only the speech engine
        # receives this spelling. The learner sees and writes 첫인상을.
        return "처딘상을"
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
    if (catalog.get("model") != "Supertonic 3" or catalog.get("revision") != REVISION
            or set(hints) != {*payload, "byLine", "contrast"} or set(hints["contrast"]) != set(payload)):
        raise ValueError("Check listening group source and languages")
    clips = catalog["clips"]
    # The two written forms appear in different scenes and share one reading.
    aliases = {"ja|一人で": "ja|ひとりで"}
    overrides = hints["byLine"]
    used = {}
    annotated = set()

    def bind(lang, term, reading, note, foreign):
        if (not isinstance(note, str) or not 4 <= len(note) <= 90 or note != note.strip()
                or not re.search(r"[A-Za-z]{2}" if foreign else "[가-힣]", note)
                or any(c in note for c in "<>\n")):
            raise ValueError(f"Check phrase note for {lang} {term}")
        say = voice_text(lang, term, reading)
        label = lang + "|" + term
        name = aliases.get(label, label)
        clip = clips[name]
        if name not in used:
            check_recording(lang, term, say, clip)
            used[name] = say
        if used[name] != say:
            raise ValueError(f"Different readings in {name}")
        cue = {"file": clip["file"].removesuffix(".mp3"), "note": note}
        if say != term:
            cue["say"] = say
        return cue

    for lang, levels in payload.items():
        seen, alternatives = set(), set()
        for level, scenes in enumerate(levels):
            foreign = lang == "ko" and level >= 7
            for s, scene in enumerate(scenes):
                for n, line in enumerate([*scene["lines"], scene["changedLine"]]):
                    key = f"{lang}{level}-{s}{n}"
                    line["cues"], line["contrasts"] = [], []
                    for slot, part in enumerate(line["parts"] + line["extra"]):
                        other = slot >= len(line["parts"])
                        reading = line["kana"][slot] if lang == "ja" else part
                        if other:
                            alternatives.add(part)
                            note = hints["contrast"][lang][part]
                        else:
                            seen.add(part)
                            note = hints[lang][part]
                            if part in overrides.get(key, {}):
                                note = overrides[key][part]
                                annotated.add((key, part))
                        dest = "contrasts" if other else "cues"
                        line[dest].append(bind(lang, part, reading, note, foreign))
        if seen != set(hints[lang]) or alternatives != set(hints["contrast"][lang]):
            raise ValueError(f"Stale phrase note in {lang}")
    if annotated != {(key, part) for key, rows in overrides.items() for part in rows}:
        raise ValueError("Unmatched line-specific note")
    if set(used) != set(clips) or len({clip["sha256"] for clip in clips.values()}) != len(used):
        raise ValueError("Stale or duplicate partial recording")
    published = {clip["file"] for clip in clips.values() if clip["file"].startswith("listen/")}
    if {file.relative_to(ROOT / "site").as_posix() for file in MEDIA.glob("*.mp3")} != published:
        raise ValueError("Unreferenced listening segment")
