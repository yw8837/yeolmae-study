"""Compare headword spellings only. Remote community data is never bundled."""
import csv
import io
import json
from pathlib import Path
import subprocess
import unicodedata
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
REVISION = "af716077b37ccee5054a638a60f13a95496d0f9c"
BASE = f"https://huggingface.co/datasets/jpercommunity/JLPT-wordlist/resolve/{REVISION}/sources"


def normalized(term):
    return unicodedata.normalize("NFKC", term).strip()


def compare():
    script = """
    global.window = { MALSSI_COURSES: [] };
    for (const file of ['words', 'word-deck', 'core-en', 'core-ja', 'word-lexicon'])
      require('./site/' + file + '.js');
    console.log(JSON.stringify(window.MALSSI_WORDS.filter(w => w.lang === 'ja')
      .map(w => [w.term, w.type === 'dictionary'])));
    """
    terms = json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT))
    lessons = {normalized(term) for term, dictionary in terms if not dictionary}
    catalog = {normalized(term) for term, _ in terms}
    print(f"Local Japanese headwords: {len(lessons)} lesson, {len(catalog)} including dictionary")
    print("List | distinct headwords | in any lesson tier | in lesson or dictionary")
    for grade in range(5, 0, -1):
        with urlopen(f"{BASE}/n{grade}.csv", timeout=30) as response:
            records = csv.DictReader(io.StringIO(response.read().decode("utf-8-sig"), newline=""))
            reference = {normalized(row["expression"]) for row in records if row.get("expression")}
        if not reference:
            raise ValueError(f"N{grade} has no expression column or entries")
        print(f"N{grade} | {len(reference)} | {len(reference & lessons)} | {len(reference & catalog)}")


if __name__ == "__main__":
    compare()
