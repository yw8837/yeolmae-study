"""Run the project's learning and release checks. Each child reports its own evidence."""
import argparse
from pathlib import Path
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from threading import Lock
from time import monotonic, sleep

ROOT = Path(__file__).resolve().parents[1]
PY = sys.executable
LIVE = "https://study.studioyeolmae.com/"
PORTABLE = (ROOT / "열매스터디.html").as_uri()

def checks(suite, *, webkit=False):
    commands = standard_checks(suite)
    if webkit:
        if suite not in ("full", "live"):
            raise ValueError("WebKit coverage requires the full or live suite")
        # The two clients wrap translations and reserve space for navigation differently.
        live = suite == "live"
        words = [PY, "tests/word-journey-browser.py", "--webkit"]
        delayed = [PY, "tests/delayed-sentence.py", "--webkit",
                   "--output", "output/delayed-sentences-webkit"]
        if live:
            words.append(LIVE)
            delayed.append("--live")
        postcards = [PY, "tests/postcards-browser.py", "--webkit"]
        if live:
            postcards.append(LIVE)
        listening = [PY, "tests/listening-browser.py", "--webkit"]
        if live:
            listening.append(LIVE)
        meaning = [PY, "tests/meaning-browser.py", "--webkit", "--lang", "ja"]
        if live:
            meaning.append(LIVE)
        counter = [PY, "tests/counter-browser.py", "--webkit", "--lang", "ja"]
        if live:
            counter.append(LIVE)
        pictures = [PY, "tests/card-voices.py", "--webkit"]
        if live:
            pictures.append(LIVE)
        commands.extend([words, delayed, postcards, listening, meaning, counter, pictures])
        commands.append([PY, "tests/wardrobe-browser.py", "--webkit"] + ([LIVE] if live else []))
        commands.append([PY, "tests/three-days.py", "--webkit"] + (["--live"] if live else []))
        commands.append([PY, "tests/context-vocabulary.py", "--webkit"] + (["--live"] if live else []))
        # Check the last available word and accepted kana in both layout engines.
        commands.append([PY, "tests/review-timing-browser.py", "--webkit"] + ([LIVE] if live else []))
        commands.append([PY, "tests/reading-examples.py", "--webkit"] + (["--live"] if live else []))
        if not live:
            commands.append([PY, "tests/listening-layout.py", "--webkit"])
            # Also exercise recovery without the Web Audio decoder.
            commands.append([PY, "tests/first-load.py", "--webkit"])
            # Run the same handoff once, using the second engine for the receiving device.
            handoff = [PY, str(Path("tests") / "reading-handoff.py")]
            commands[commands.index(handoff)].append("--webkit")
    return commands


def standard_checks(suite):
    if suite == "gallery":
        # Screenshots are taken against the source with service workers blocked.
        # This suite cannot replace a release or a deployed-asset check.
        return [[PY,"tools/build_listening.py"], [PY,"tools/build_counter.py"], [PY,"tools/capture_gallery.py"],
                [PY,"tests/counter-browser.py","--output","output/gallery/counter"],
                [PY,"tests/listening-browser.py","--output","output/gallery/ear"],
                [PY,"tests/meaning-browser.py","--output","output/gallery/story"],
                [PY,"tests/card-voices.py","--lang","ja","--width","360","--height","740","--output","output/gallery/cards"],
                [PY,"tests/review-timing-browser.py","--output","output/gallery/daily"],
                [PY,"tests/wardrobe-browser.py","--output","output/gallery/wardrobe"],
                [PY,"tools/promo/wardrobe.py","--gallery"]]
    if suite == "live":
        return [[PY, "tools/verify_deployment.py"], [PY, "tests/offline-update.py", LIVE], [PY, "tests/temporary-cards.py", LIVE], [PY, "tests/share-preview.py", LIVE], [PY, "tests/mobile-sounds.py", LIVE], [PY, "tests/study-desk.py", LIVE], [PY, "tests/return-browser.py", LIVE], [PY, "tests/card-review.py", LIVE], [PY, "tests/starter-cards.py", LIVE], [PY, "tests/dictionary-entry.py", LIVE], [PY, "tests/personalization.py", LIVE], [PY, "tests/harvest-browser.py", LIVE], [PY, "tests/graded-vocab-browser.py", LIVE],
                [PY, "tests/young-audio.py", LIVE], [PY, "tests/young-silent.py", LIVE], [PY, "tests/picture-cues.py", LIVE], [PY, "tests/feedback-browser.py", LIVE], [PY, "tests/letters-return.py", LIVE], [PY, "tests/recall-play.py", LIVE], [PY, "tests/recall-scenes.py", LIVE],
                [PY, "tests/hangul-audio.py", LIVE], [PY, "tests/trip-browser.py", LIVE], [PY, "tests/papers-browser.py", LIVE],
                [PY, "tests/listening-browser.py", LIVE], [PY, "tests/meaning-browser.py", LIVE], [PY, "tests/counter-browser.py", LIVE], [PY, "tests/postcards-browser.py", LIVE], [PY, "tests/mini-browser.py", LIVE], [PY, "tests/signs-browser.py", LIVE],
                [PY, "tests/review-timing-browser.py", LIVE], [PY, "tests/login-entry.py", LIVE], [PY, "tests/spelling-browser.py", LIVE],
                [PY, "tests/word-journey-browser.py", LIVE], [PY, "tests/course-sounds-browser.py", LIVE], [PY, "tests/sound-guide-browser.py", LIVE],
                [PY, "tests/card-voices.py", LIVE], [PY, "tests/delayed-sentence.py", "--live"],
                [PY, "tests/context-vocabulary.py", "--live"], [PY, "tests/three-days.py", "--live"], [PY, "tests/wardrobe-browser.py", LIVE]]
    commands = [["node", "--check", "site/corrections.js"], ["node", "--check", "site/graded-view.js"], ["node", "--check", "site/ui.js"],
                ["node", "--check", "site/recall-play.js"], *[["node", "--check", f"site/{name}.js"] for name in ("listening-scenes", "listening-deck", "listening-pictures", "counter-lines", "counter", "meaning", "listening", "wardrobe", "postcard-deck", "postcard-audio", "postcards", "mini", "cafe", "picnic", "sign-posts", "signs", "word-round", "word-pictures", "word-journey", "course-sounds", "word-sounds", "sound-pairs", "sound-guide")],
                [PY, "tools/build_graded_en.py", "--check"],
                [PY, "tools/build_graded_ja.py", "--check"],
                [PY, "tools/build.py"], [PY, "tools/build.py", "--check"]]
    if suite == "full":
        # Standalone QA programs. The two historical Aside REPL snippets are not Node tests.
        for path in sorted((ROOT/"tests").iterdir()):
            # Loaded by login-runtime.capnp in the separate native workerd CI step.
            if path.name in ("login-runtime.mjs","login-provider.mjs"):
                continue
            if path.suffix in (".py",".cjs",".mjs"):
                commands.append([PY if path.suffix==".py" else "node",str(path.relative_to(ROOT))])
        commands.extend([["node", "tests/graded-progress.cjs", "--term"],
                         [PY, "tools/check_profile_recall.py", "--all-grades"]])
        commands.append([PY, "tests/card-voices.py", PORTABLE, "--lang", "ko"])
        commands.append([PY, "tests/wardrobe-browser.py", PORTABLE])
        commands.extend([[PY, "tests/course-sounds-browser.py", PORTABLE], [PY, "tests/sound-guide-browser.py", PORTABLE], [PY, "tests/word-journey-browser.py", PORTABLE], [PY, "tools/check_profile_recall.py"]])
        commands.extend([[PY, "tests/counter-browser.py", PORTABLE, "--lang", "ja"], [PY, "tests/meaning-browser.py", PORTABLE, "--lang", "ko"], [PY, "tests/listening-browser.py", PORTABLE], [PY, "tests/postcards-browser.py", PORTABLE], [PY, "tests/spelling-browser.py", PORTABLE], [PY, "tests/mini-browser.py", "--portable"], [PY, "tests/signs-browser.py", PORTABLE], [PY, "tests/graded-vocab-browser.py", PORTABLE], [PY, "tests/feedback-browser.py", PORTABLE], [PY, "tests/context-vocabulary.py", "--portable"], [PY, "tests/recall-scenes.py", PORTABLE],
                         [PY, "tests/basics-transfer.py","--portable"], [PY, "tests/young-words-browser.py","--portable"], [PY, "tests/young-silent.py", PORTABLE], [PY, "tests/picture-cues.py", PORTABLE], [PY, "tests/card-review.py", PORTABLE],
                         [PY, "tests/temporary-cards.py", PORTABLE], [PY, "tests/offline-update.py", "--interrupted"]])
        return commands
    if suite in ("all", "round"):
        commands.extend([["node", "tests/wardrobe.cjs"], [PY, "tests/wardrobe-browser.py"],
                         [PY, "tests/wardrobe-browser.py", PORTABLE]])
        commands.extend([["node", "tests/graded-progress.cjs"], ["node", "tests/picture-cards.cjs"],
                         [PY, "tests/card-voices.py"],
                         [PY, "tests/card-voices.py", PORTABLE, "--lang", "ko"]])
        commands.extend([["node", "tests/counter-deck.cjs"], [PY, "tests/counter-browser.py"],
                         [PY, "tests/counter-browser.py", PORTABLE, "--lang", "ja"]])
        commands.extend([["node", "tests/speech-tempo.cjs"], ["node", "tests/listen-storage.cjs"], ["node", "tests/listening-deck.cjs"],
                         [PY, "tests/listening-layout.py"], [PY, "tests/listening-browser.py"], [PY, "tests/listening-browser.py", PORTABLE],
                         [PY, "tests/meaning-browser.py"], [PY, "tests/meaning-browser.py", PORTABLE, "--lang", "ko"]])
        commands.extend([["node", "tests/postcard-deck.cjs"], ["node", "tests/postcard-audio.cjs"],
                         ["node", "tests/postcard-storage.cjs"], [PY, "tests/postcards-browser.py"],
                         [PY, "tests/postcards-browser.py", PORTABLE]])
        commands.extend([["node", "tests/word-pictures.cjs"], [PY, "tests/course-sounds-browser.py"],
                         [PY, "tests/course-sounds-browser.py", PORTABLE], ["node", "tests/word-sounds.cjs"], [PY, "tests/sound-guide-browser.py"],
                         [PY, "tests/sound-guide-browser.py", PORTABLE], ["node", "tests/word-round.cjs"], [PY, "tests/word-journey-browser.py"],
                         [PY, "tests/word-journey-browser.py", PORTABLE], [PY, "tests/delayed-sentence.py"],
                         [PY, "tests/reading-examples.py"], [PY, "tests/context-vocabulary.py"],
                         [PY, "tools/check_profile_recall.py"]])
        commands.extend([["node", "tests/sign-posts.cjs"], [PY,"tests/signs-browser.py"], [PY,"tests/review-timing-browser.py"]])
        commands.extend([[PY, "tests/mini-browser.py"], [PY, "tests/offline-update.py"], [PY, "tests/offline-update.py", "--interrupted"], [PY, "tests/temporary-cards.py"], [PY, "tests/temporary-cards.py", PORTABLE], [PY, "tests/letter-loading.py"], [PY, "tests/first-load.py"], [PY, "tests/dictionary-entry.py"], [PY, "tests/starter-cards.py"], [PY, "tests/design-browser.py"], [PY, "tests/young-audio.py"],
                         [PY, "tests/young-silent.py"], [PY, "tests/young-silent.py", PORTABLE],
                         [PY, "tests/picnic-browser.py"], [PY, "tests/self-study-browser.py"],
                         [PY, "tests/picture-cues.py"], [PY, "tests/picture-cues.py", PORTABLE]])
        commands.extend([["node", "tests/typed-retry.cjs"], ["node", "tests/round-game-vocabulary.cjs"], [PY, "tests/round-game-vocabulary-browser.py"], ["node", "tests/typed-contrast.cjs"], ["node", "tests/graded-feedback.cjs"], ["node", "tests/graded-choice-meanings.cjs"],
                         [PY, "tests/feedback-browser.py"], [PY, "tests/feedback-browser.py", PORTABLE]])
        commands.extend([["node", "tests/scene-catalog.cjs"], [PY, "tests/recall-play.py"], [PY, "tests/recall-scenes.py"]])
        commands.extend([[PY, "tests/spelling-browser.py"], [PY, "tests/spelling-browser.py", PORTABLE], ["node", "tests/account-worker.mjs"], [PY, "tests/account-browser.py"], [PY, "tests/personalization.py"], [PY, "tests/flash-backup.py"], [PY, "tests/harvest-browser.py"]])
        commands.extend([[PY, "tests/share-preview.py"], [PY, "tests/mobile-sounds.py"], [PY, "tests/study-desk.py"], [PY, "tests/return-browser.py"],
                         [PY, "tests/card-review.py"], [PY,"tests/card-review.py",PORTABLE], [PY, "tests/lobby-browser.py"], ["node", "tests/graded-vocab.cjs"], [PY, "tests/graded-vocab-browser.py"],
                         [PY, "tests/graded-vocab-browser.py", PORTABLE],
                         ["node", "tests/trip.cjs"], [PY, "tests/trip-browser.py"], [PY, "tests/trip-guide-browser.py"], [PY, "tests/letter-index-browser.py"],
                         [PY, "tests/hangul-audio.py"], [PY, "tests/picture-cards-browser.py"], [PY, "tests/basics-transfer.py", "--portable"],
                         [PY, "tests/letters-browser.py"], [PY, "tests/letters-return.py"],
                         [PY, "tests/three-days.py"]])
    if suite in ("all", "pathways"):
        commands.extend([["node", "tests/conversation.cjs"], [PY, "tests/pathways-browser.py"],
                         [PY, "tests/papers-browser.py"]])
    return commands

def windows_memory_mb():
    """Available physical memory and remaining system commit, in MiB."""
    import ctypes
    class MemoryStatus(ctypes.Structure):
        _fields_ = [("length",ctypes.c_uint32), ("load",ctypes.c_uint32),
                    ("total",ctypes.c_uint64), ("available",ctypes.c_uint64),
                    ("commit_limit",ctypes.c_uint64), ("commit_free",ctypes.c_uint64),
                    ("unused",ctypes.c_uint64*3)]
    status = MemoryStatus()
    status.length = ctypes.sizeof(status)
    if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status)):
        raise ctypes.WinError()
    return status.available >> 20, status.commit_free >> 20


def wait_for_memory():
    """Delay launching a new process, never stretch the test's own deadlines."""
    start = monotonic()
    best_ram = best_commit = 0
    while True:
        ram, commit = windows_memory_mb()
        elapsed = monotonic() - start
        if (ram, commit) > (best_ram, best_commit):
            best_ram, best_commit = ram, commit
        if ram >= 1024 and commit >= 3072:
            if elapsed >= 1:
                print(f"MEMORY_READY waited={elapsed:.1f}s available={ram}MiB commit_free={commit}MiB", flush=True)
            return
        if elapsed >= 600:
            raise TimeoutError(f"Insufficient memory before launch: available={ram}MiB commit_free={commit}MiB "
                               f"best_available={best_ram}MiB commit_at_best={best_commit}MiB")
        if elapsed < 0.5:
            print(f"MEMORY_WAIT available={ram}MiB commit_free={commit}MiB", flush=True)
        # Short periods of headroom are common on Windows. Keep the minimum
        # RAM, commit reserve and ten-minute deadline the same for every child.
        sleep(min(0.5, 600 - elapsed))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--suite", choices=("full", "all", "round", "pathways", "live", "gallery"), default="all")
    parser.add_argument("--jobs", type=int, choices=(1, 2, 3), default=3,
                        help="Concurrent checks for the full suite only. Use 1 on a busy machine.")
    parser.add_argument("--wait-for-memory", action="store_true",
                        help="On Windows with --jobs 1, wait for memory before launching a check.")
    parser.add_argument("--webkit", action="store_true",
                        help="Also check word recall, postcards and listening in WebKit (full/live).")
    args = parser.parse_args()
    if args.webkit and args.suite not in ("full", "live"):
        parser.error("--webkit requires --suite full or --suite live")
    if args.wait_for_memory and (args.jobs != 1 or sys.platform != "win32"):
        parser.error("--wait-for-memory requires Windows and --jobs 1")
    suite = args.suite
    (ROOT/"output").mkdir(exist_ok=True)
    log_lock = Lock()
    def run(command):
        if args.wait_for_memory:
            wait_for_memory()
        # A line can otherwise contain fragments from two simultaneous commands.
        with log_lock:
            print("RUN " + " ".join(command), flush=True)
        result = subprocess.run(command, cwd=ROOT)
        if result.returncode:
            with log_lock:
                print("FAILED " + " ".join(command), "exit", result.returncode, file=sys.stderr)
        return result.returncode

    commands = checks(suite, webkit=args.webkit)
    # Finish the portable build before any independent browser profiles start.
    if suite=="full":
        split=commands.index([PY, "tools/build.py", "--check"])+1
        for command in commands[:split]:
            if code:=run(command):
                return code
        # Keep installation, audio decoding and repeated full-HTML reloads
        # separate from competing browser sessions on memory-limited machines.
        isolated=[[PY,str(Path("tests")/name)] for name in
                  ("offline-update.py","pwa-browser.py","foundations-listening.py","mobile-sounds.py","hangul-audio.py","young-audio.py","first-load.py")]
        isolated.append([PY, "tests/offline-update.py", "--interrupted"])
        remaining=commands[split:]
        results=[]
        for command in isolated:
            remaining.remove(command)
            if code:=run(command):
                return code
        if args.jobs == 1:
            results.extend(map(run,remaining))
        else:
            with ThreadPoolExecutor(max_workers=args.jobs) as pool:
                results.extend(pool.map(run,remaining))
        if any(results):
            return 1
    else:
        for command in commands:
            if code:=run(command):
                return code
    print("STUDY_HARNESS_OK", suite)
    return 0

if __name__ == "__main__":
    sys.exit(main())
