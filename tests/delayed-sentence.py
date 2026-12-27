"""Check an unfamiliar word again eight days later on a narrow touch screen.

A new anonymous profile for each tier. Choose --live for the public site or
--webkit for a separate browser engine. No real accounts or study data.
"""
import argparse
from contextlib import nullcontext
from datetime import datetime, timedelta, timezone
from pathlib import Path

from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until

DAY_ONE = datetime(2026, 4, 1, 8, tzinfo=timezone.utc)
PROFILE = "studyCloudLocal.snapshot().profiles[0]"
RECORD = PROFILE + ".wordMemory.records[0]"


def exercise(browser, base, lang, level, artifacts):
    ctx = browser.new_context(
        viewport={"width": 320, "height": 568}, is_mobile=True, has_touch=True,
        timezone_id="Asia/Seoul", service_workers="block", reduced_motion="reduce")
    try:
        page = ctx.new_page()
        page.set_default_timeout(14000)
        page.set_default_navigation_timeout(50000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        f = page.locator
        page.clock.set_fixed_time(DAY_ONE)
        page.goto(base + "?lang=" + lang + "#words")
        expect(f("#word-level")).to_have_attribute("data-lang-code", lang)
        if level:
            f("#word-level").select_option(str(level))
        expect(f("#word-level")).to_have_value(str(level))
        entry = page.evaluate("""([l, k]) => MALSSI_WORDS.find(e =>
            e.lang === l && e.level === k && e.type !== 'dictionary')""", [lang, level])
        assert entry and entry["translation"] and entry["probeTranslation"]
        assert entry["translation"] != entry["probeTranslation"]
        expect(f("#word-answer")).to_have_attribute("data-id", entry["id"])

        def answer(text):
            page.evaluate("document.fonts.ready")
            f("#word-input").fill(text)
            submit = f("#word-answer button[type=submit]")
            # A long example can put the input below the first screen.
            submit.evaluate("b=>b.scrollIntoView({block:'center',behavior:'instant'})")
            submit.tap()
            expect(f("[data-word-feedback]")).to_be_visible()

        distractors = ("りんご", "パン", "めがね") if lang == "ja" else ("apple", "bread", "milk")
        answer(next(w for w in distractors if w not in (entry["term"], entry.get("reading"))))
        expect(f(".word-context .word-translation")).to_have_text(entry["translation"])
        wait_until(page, PROFILE + ".wordMemory?.records?.length===1")
        first = page.evaluate(RECORD)
        assert first["id"] == entry["id"] and first["baseline"] is False
        assert first["firstCheck"] is None

        page.clock.set_fixed_time(DAY_ONE + timedelta(days=8))
        page.reload()
        expect(f("[data-word-mode]")).to_have_attribute("data-word-mode", "check")
        expect(f("#word-answer")).to_have_attribute("data-id", entry["id"])
        expect(f(".word-translation,[data-word-voice],[data-word-round=hint],"
                 "[data-word-round=letter],[data-word-round=study],.voca-clue .picture-tile")).to_have_count(0)
        assert entry["probeTranslation"] not in f("body").inner_text()
        answer(entry["reading"] if lang == "ja" else entry["term"])
        expect(f(".word-context blockquote")).to_have_text(entry["probe"].replace("___", entry["term"]))
        expect(f(".word-translation")).to_have_text(entry["probeTranslation"])
        record = page.evaluate(RECORD)
        assert record["firstAt"] == first["firstAt"] and record["baseline"] is False
        assert record["firstCheck"]["correct"] is True
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        # Check the initial view before any tap or test-induced scroll. A tap
        # alone can auto-scroll a covered button and mask a small-screen bug.
        metrics = page.evaluate("""() => {
          const rect = sel => document.querySelector(sel).getBoundingClientRect();
          return [scrollY,rect('.masthead').bottom,rect('.voca-ribbon').top,
            rect('.word-feedback-status').top,rect('.word-context').bottom,
            rect('[data-action=nextWord]').bottom,rect('.mobile-nav').top].map(Math.round);
        }""")
        print("FEEDBACK_VIEW", lang, level, *metrics, flush=True)
        _, header, ribbon, status, context, bottom, nav = metrics
        if level in (0, 4, 5) or bottom > nav:
            page.screenshot(path=artifacts / f"{lang}-{level}-answer.png")
        assert header <= ribbon <= status < context < bottom <= nav, (lang, level, metrics)
        expect(f(".word-original summary")).to_have_text("처음 배운 예문")
        button = f('[data-action="nextWord"]')
        assert button.evaluate("""b=>{
            const r=b.getBoundingClientRect(), x=r.x+r.width/2;
            return r.height>=44 && [r.y+6,r.bottom-6].every(y=>b.contains(document.elementFromPoint(x,y)));
        }"""), (lang, level, button.bounding_box())
        button.tap()
        expect(f("[data-word-feedback]")).to_have_count(0)
        assert not errors, errors
        print("DELAYED_SENTENCE_OK", lang, level, entry["id"], flush=True)
    finally:
        ctx.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("--output", type=Path, default=ROOT / "output" / "delayed-sentences")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    server = nullcontext("https://study.studioyeolmae.com/") if args.live else serving()
    with server as base, sync_playwright() as pw:
        engine = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            for lang, levels in (("ja", 5), ("en", 6)):
                for level in reversed(range(levels)):
                    exercise(engine, base, lang, level, args.output)
        finally:
            engine.close()
    print("DELAYED_SAMPLES_OK 11 levels, translation hidden before answer, separate first score")


if __name__ == "__main__":
    main()
