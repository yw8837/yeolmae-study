"""Picture and sound rounds with real playback in a new browser context.

Use --all to hear all 96 cues. With no flag play the lesson and bonus round
on a small screen, including a wrong answer, a reveal and a one-word retry.
"""
import argparse
import base64
from contextlib import nullcontext
import hashlib
import json
from pathlib import Path
from urllib.parse import urlsplit, unquote

from playwright.sync_api import expect, sync_playwright

from browser import BROWSER_CHANNEL, ROOT, serving, wait_until


CLIPS = json.loads((ROOT / "tools/data/card-voices.json").read_text("utf8"))["clips"]
OBSERVE = """() => {
  const play = HTMLMediaElement.prototype.play;
  window.audioEvents = [];
  window.synthCount = 0;
  const available = () => document.querySelectorAll('.picture-sounds [data-meaning]:enabled').length;
  HTMLMediaElement.prototype.play = function (...args) {
    const row = {src:this.src, before:available()};
    audioEvents.push(row);
    this.addEventListener('playing', () => { row.started = available(); }, {once:true});
    this.addEventListener('ended', () => {
      row.complete = !this.error && this.ended && this.currentTime > 0 &&
        this.currentTime >= this.duration - .05;
    }, {once:true});
    return play.apply(this,args);
  };
  if(window.speechSynthesis) {
    const speak = speechSynthesis.speak;
    speechSynthesis.speak = function(...args){synthCount++; return speak.apply(this,args);};
  }
}"""


def verify(browser, url, lang, args):
    portable = url.startswith("file:")
    client = "wk" if args.webkit else "cr"
    name = f"{client}-{lang}-{args.width}"
    ctx = browser.new_context(viewport={"width": args.width, "height": args.height},
                              reduced_motion="reduce", has_touch=True, locale="ko-KR",
                              is_mobile=True, service_workers="block")
    if portable:
        ctx.set_offline(True)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_default_timeout(18000)
    loc = page.locator
    played = 0
    sentences = set()

    def tap(selector):
        loc(selector).tap()

    def shot(label):
        if args.output:
            if label in ("result", "sound-result"):
                page.evaluate("""async () => {
                  const e=document.querySelector('.traveler:not([hidden])');
                  if(!e)return;
                  const img=new Image();
                  img.src=getComputedStyle(e).backgroundImage.slice(5,-2); await img.decode();
                }""")
            page.screenshot(path=args.output / f"{name}-{label}.png")

    def profile():
        return page.evaluate("studyCloudLocal.snapshot().profiles[0]")

    def model():
        return page.evaluate("""() => {
          const p=studyCloudLocal.snapshot().profiles[0];
          return PictureCards.model(p,p.studyLang);
        }""")

    def identify(event):
        src = event["src"]
        if src.startswith("data:"):
            fingerprint = hashlib.sha256(base64.b64decode(src.split(",", 1)[1])).hexdigest()
            return next(k for k, item in CLIPS.items() if item["sha256"] == fingerprint)
        assert not portable
        path = unquote(urlsplit(src).path.lstrip("/"))
        return next(k for k, item in CLIPS.items() if item["file"] == path)

    def hear(key=None, blind=False):
        nonlocal played
        wait_until(page, "i => audioEvents[i]?.complete || synthCount>0", arg=played, timeout=22)
        assert page.evaluate("synthCount===0 && audioEvents.length===" + str(played + 1))
        event = page.evaluate("i => audioEvents[i]", played)
        played += 1
        if blind:
            assert event["before"] == event["started"] == 0
        heard = identify(event)
        assert key is None or key == heard, (key, heard)
        return heard

    def voice(cue, entry):
        old = profile()
        selector = f'[data-picture-voice="{cue}"]'
        tap(selector)
        key = f"card-{lang}-{entry['key']}"
        if cue == "example":
            sentences.add(key)
        else:
            key += "-word"
        hear(key)
        expect(loc(selector + "[aria-busy=true]")).to_have_count(0)
        assert old == profile(), "Listening submitted a choice or modified an interval"

    def sound_bonus():
        before = profile()
        tap(".picture-ear")
        first = {}
        for i in range(3):
            heard = hear(blind=True)
            expect(loc(".picture-sounds [data-meaning]:enabled")).to_have_count(3)
            expect(loc(".picture-sounds h2")).to_have_text("들은 낱말의 그림은?")
            assert heard not in first
            current = heard.split("-")[2]
            tiles = loc(".picture-sounds [data-meaning]").evaluate_all(
                "els=>els.map(el=>el.querySelector('.picture-tile').classList[1])")
            assert len(set(tiles)) == 3
            target = page.evaluate("key=>PictureCards.entries.find(e=>e.key===key).tile", current)
            right = tiles.index("tile-" + target)
            first[heard] = right
            if not i:
                shot("sound")
                missed = heard
                wrong = (right + 1) % 3
                tap(f'[data-meaning="{wrong}"]')
                expect(loc(".voca-compare")).to_be_visible()
                expect(loc(".picture-sounds .voca-audio")).to_contain_text("정답 듣기")
                tap(".voca-compare")
                chosen = hear()
                assert chosen != heard
                chosen_tile = page.evaluate("key=>PictureCards.entries.find(e=>e.key===key).tile",
                                            chosen.split("-")[2])
                assert tiles[wrong] == "tile-" + chosen_tile
                if lang == "ko":
                    chosen_term = page.evaluate(
                        "key=>PictureCards.entries.find(e=>e.key===key && e.lang==='ko').term",
                        chosen.split("-")[2])
                    assert loc(".voca-compare").inner_text().count(chosen_term) == 1
                    expect(loc(".picture-sounds [role=status]")).to_contain_text("두 소리")
                shot("sound-miss")
            else:
                if i == 1:
                    tap("[data-cue]")
                    expect(loc(".picture-sounds h2")).not_to_have_text("들은 낱말의 그림은?")
                tap(f'[data-meaning="{right}"]')
            tap("[data-ear-next]")
        expect(loc("[data-ear-replay]")).to_contain_text("놓친 1개만")
        expect(loc(".picture-sounds")).to_contain_text("소리만 듣고 1개 · 글자를 보고 1개")
        if lang == "ko":
            missed_term = page.evaluate(
                "key=>PictureCards.entries.find(e=>e.key===key && e.lang==='ko').term",
                missed.split("-")[2])
            assert loc("[data-sound-missed]").inner_text().count(missed_term) == 1
        shot("sound-result")
        tap("[data-ear-replay]")
        hear(missed, blind=True)
        target = page.evaluate("key=>PictureCards.entries.find(e=>e.key===key).tile", missed.split("-")[2])
        correct = loc(f".picture-sounds [data-meaning]:has(.tile-{target})")
        expect(correct).to_be_enabled()
        assert int(correct.get_attribute("data-meaning")) != first[missed]
        correct.tap()
        tap("[data-ear-next]")
        expect(loc(".picture-sounds")).to_contain_text("첫 시도 2 / 3개 정답")
        expect(loc("[data-ear-replay]")).to_have_count(0)
        tap(".picture-sounds [data-close]")
        expect(loc(".picture-ear")).to_be_focused()
        assert before == profile(), "Optional extra play changed the first score, XP or review date"

    try:
        page.goto(url + f"?lang={lang}#picturecards", wait_until="domcontentloaded", timeout=60000)
        expect(loc(".picture-direction")).to_be_visible()
        assert profile()["studyLang"] == lang
        page.evaluate(OBSERVE)
        shot("intro")
        for batch in range(6 if args.all else 1):
            if batch == 1:
                tap('[data-picture-direction="word-picture"]')
            tap('[data-action="startPictureRound"]')
            wait_until(page, "!!document.querySelector('.picture-round.is-playing')")
            while True:
                current = model()
                r, entry = current["round"], current["current"]
                if r["phase"] == "done":
                    break
                i = r["position"]
                if r["phase"] == "teach":
                    if i == 0:
                        shot(f"lesson-{batch}")
                    expect(loc(".picture-noun")).to_be_focused()
                    if lang == "en":
                        expect(loc(".picture-noun .us-ipa")).to_be_visible()
                    if args.all or i == 0:
                        voice("word", entry)
                        voice("example", entry)
                    tap('[data-action="tryPictureCard"]')
                expect(loc(".picture-card-question h2")).to_be_focused()
                choices = current["choices"]
                right = next(n for n, e in enumerate(choices) if e["id"] == entry["id"])
                miss = batch == 0 and i == 0
                if miss:
                    prev_right = right
                    first_choices = {e["id"] for e in choices}
                    wrong = next(n for n, e in enumerate(choices) if e["key"] == "book")
                    mistaken = choices[wrong]
                    shot("question")
                    for n, e in enumerate(choices):
                        voice(str(n), e)
                elif not i and batch == 1:
                    voice("word", entry)
                    shot("inverse")
                elif i == 3:
                    assert right != prev_right and mistaken["id"] in [e["id"] for e in choices]
                    assert any(e["id"] not in first_choices for e in choices)
                    shot("retry")
                tap(f'[data-picture-choice="{wrong if miss else right}"]')
                expect(loc(".picture-card-feedback")).to_be_visible()
                if miss:
                    expect(loc(".picture-noun")).to_have_count(2)
                    voice("mine", mistaken)
                    voice("word", entry)
                    shot("compare")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                tap('[data-action="nextPictureCard"]')
                expect(loc(".picture-card-feedback")).to_have_count(0)
            expect(loc(".picture-round-result")).to_be_visible()
            if batch == 0:
                expect(loc(".picture-round-result")).to_contain_text("처음에 2개")
                expect(loc(".picture-round-result")).to_contain_text("다시 풀어 1개")
                assert profile()["answered"] == 3 and profile()["correct"] == 2
                expect(loc(".picture-check summary")).to_contain_text("모두 다시 맞힘")
                if args.width >= 320 and args.height >= 568:
                    assert loc(".picture-ear").evaluate("""e => {
                      const r=e.getBoundingClientRect();
                      return r.y>=0 && r.bottom<=innerHeight &&
                        e.contains(document.elementFromPoint(r.x+r.width/2,r.bottom-5));
                    }"""), "Sound challenge was covered on the result"
                shot("result")
                sound_bonus()
        if args.all:
            assert len(sentences) == 16, sentences
        assert not errors, errors
        print("PICTURE_VOICES_OK", name, played, "real playback endings,", len(sentences),
              "sentences, controls, review, compare, blind bonus, first score and hint separated")
    except Exception:
        print("PICTURE_FAILURE", name, played, errors[:2], loc("body").inner_text()[:260])
        print("AUDIO_STATE", page.evaluate("""() => [(window.audioEvents||[]).slice(-2).map(
          e=>({...e,src:e.src.slice(0,60)})),window.synthCount]"""))
        shot("error")
        raise
    finally:
        ctx.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", nargs="?")
    parser.add_argument("--lang", choices=("ko", "en", "ja"))
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--width", type=int, default=320)
    parser.add_argument("--height", type=int, default=568)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    target = args.target
    if target and "://" not in target:
        target = Path(target).resolve().as_uri()
    languages = [args.lang] if args.lang else ("ko", "en", "ja") if args.all else ["ja" if args.webkit else "en"]
    with (nullcontext(target) if target else serving()) as url, sync_playwright() as pw:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            for language in languages:
                verify(browser, url, language, args)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
