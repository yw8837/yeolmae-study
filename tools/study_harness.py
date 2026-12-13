"""Run the project's learning and release checks. Each child reports its own evidence."""
import argparse
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
PY = sys.executable
LIVE = "https://study.studioyeolmae.com/"
PORTABLE = (ROOT / "열매스터디.html").as_uri()

def checks(suite):
    if suite == "live":
        return [[PY, "tools/verify_deployment.py"], [PY, "tests/graded-vocab-browser.py", LIVE],
                [PY, "tests/hangul-audio.py", LIVE], [PY, "tests/trip-browser.py", LIVE], [PY, "tests/papers-browser.py", LIVE]]
    commands = [["node", "--check", "site/corrections.js"], ["node", "--check", "site/graded-view.js"], ["node", "--check", "site/ui.js"],
                [PY, "tools/build.py"], [PY, "tools/build.py", "--check"]]
    if suite in ("all", "round"):
        commands.extend([[PY, "tests/lobby-browser.py"], ["node", "tests/graded-vocab.cjs"], [PY, "tests/graded-vocab-browser.py"],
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
    parser.add_argument("--suite", choices=("all", "round", "pathways", "live"), default="all")
    suite = parser.parse_args().suite
    for command in checks(suite):
        print("RUN", *command, flush=True)
        result = subprocess.run(command, cwd=ROOT)
        if result.returncode:
            print("FAILED", *command, "exit", result.returncode, file=sys.stderr)
            return result.returncode
    print("STUDY_HARNESS_OK", suite)
    return 0

if __name__ == "__main__":
    sys.exit(main())
