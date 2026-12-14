"""Run the project's learning and release checks. Each child reports its own evidence."""
import argparse
from pathlib import Path
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[1]
PY = sys.executable
LIVE = "https://study.studioyeolmae.com/"
PORTABLE = (ROOT / "열매스터디.html").as_uri()

def checks(suite):
    if suite == "live":
        return [[PY, "tools/verify_deployment.py"], [PY, "tests/share-preview.py", LIVE], [PY, "tests/mobile-sounds.py", LIVE], [PY, "tests/study-desk.py", LIVE], [PY, "tests/return-browser.py", LIVE], [PY, "tests/personalization.py", LIVE], [PY, "tests/harvest-browser.py", LIVE], [PY, "tests/graded-vocab-browser.py", LIVE],
                [PY, "tests/recall-play.py", LIVE], [PY, "tests/hangul-audio.py", LIVE], [PY, "tests/trip-browser.py", LIVE], [PY, "tests/papers-browser.py", LIVE]]
    commands = [["node", "--check", "site/corrections.js"], ["node", "--check", "site/graded-view.js"], ["node", "--check", "site/ui.js"],
                ["node", "--check", "site/recall-play.js"], [PY, "tools/build.py"], [PY, "tools/build.py", "--check"]]
    if suite == "full":
        # Standalone QA programs. The two historical Aside REPL snippets are not Node tests.
        for path in sorted((ROOT/"tests").iterdir()):
            if path.suffix in (".py",".cjs",".mjs"):
                commands.append([PY if path.suffix==".py" else "node",str(path.relative_to(ROOT))])
        commands.extend([[PY, "tests/graded-vocab-browser.py", PORTABLE],
                         [PY, "tests/basics-transfer.py","--portable"], [PY, "tests/young-words-browser.py","--portable"]])
        return commands
    if suite in ("all", "round"):
        commands.append([PY, "tests/recall-play.py"])
        commands.extend([["node", "tests/account-worker.mjs"], [PY, "tests/account-browser.py"], [PY, "tests/personalization.py"], [PY, "tests/flash-backup.py"], [PY, "tests/harvest-browser.py"]])
        commands.extend([[PY, "tests/share-preview.py"], [PY, "tests/mobile-sounds.py"], [PY, "tests/study-desk.py"], [PY, "tests/return-browser.py"], [PY, "tests/lobby-browser.py"], ["node", "tests/graded-vocab.cjs"], [PY, "tests/graded-vocab-browser.py"],
                         [PY, "tests/graded-vocab-browser.py", PORTABLE],
                         ["node", "tests/trip.cjs"], [PY, "tests/trip-browser.py"],
                         [PY, "tests/hangul-audio.py"], [PY, "tests/picture-cards-browser.py"], [PY, "tests/basics-transfer.py", "--portable"],
                         [PY, "tests/letters-browser.py"]])
    if suite in ("all", "pathways"):
        commands.extend([["node", "tests/conversation.cjs"], [PY, "tests/pathways-browser.py"],
                         [PY, "tests/papers-browser.py"]])
    return commands

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--suite", choices=("full", "all", "round", "pathways", "live"), default="all")
    suite = parser.parse_args().suite
    (ROOT/"output").mkdir(exist_ok=True)
    def run(command):
        print("RUN", *command, flush=True)
        result = subprocess.run(command, cwd=ROOT)
        if result.returncode:
            print("FAILED", *command, "exit", result.returncode, file=sys.stderr)
        return result.returncode

    commands=checks(suite)
    # Finish the portable build before any independent browser profiles start.
    if suite=="full":
        split=commands.index([PY, "tools/build.py", "--check"])+1
        for command in commands[:split]:
            if code:=run(command):
                return code
        # Chromium installs the complete offline bundle into a persistent profile.
        # Keep its disk writes separate from the other browser sessions.
        install=[PY,str(Path("tests")/"pwa-browser.py")]
        remaining=commands[split:]
        remaining.remove(install)
        results=[run(install)]
        with ThreadPoolExecutor(max_workers=3) as pool:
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
