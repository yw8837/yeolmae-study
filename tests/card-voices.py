"""Picture and sound rounds with real playback in a new browser context.

Use --all to hear all 96 cues and 48 clues. With no flag play the lesson and bonus round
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


VOICE_BANK = json.loads((ROOT / "tools/data/card-voices.json").read_text("utf8"))
CLIPS = VOICE_BANK["clips"] | VOICE_BANK["riddles"]
OBSERVE = """() => {
  const play = HTMLMediaElement.prototype.play;
  window.audioEvents = [];
  window.synthCount = 0;
  const available = () => document.querySelectorAll('.picture-sounds [data-meaning]:enabled').length;
  HTMLMediaElement.prototype.play = function (...args) {
    window.latestAudio = this;
    const from = performance.now();
    const row = {src:this.src, before:available(), trace:[]};
    for(const name of ['suspend','loadeddata','playing','pause','ended','error','abort']) {
      this.addEventListener(name, () => row.trace.push([name, Math.round(performance.now()-from),
        this.networkState, this.readyState, this.paused, Math.round(this.currentTime*1000)]), {once:true});
    }
    audioEvents.push(row);
    this.addEventListener('playing', () => { row.started = available(); row.rate = this.playbackRate; }, {once:true});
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
    clues = set()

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

    def check_tiles():
        tiles = loc(".picture-sounds .voca-pick .picture-tile")
        expect(tiles).to_have_count(3)
        assert tiles.evaluate_all("""nodes => nodes.every(e => {
           const img=e.getBoundingClientRect();
           const btn=e.closest('button').getBoundingClientRect();
           return img.width>=44 && img.height>=44 && img.left>=btn.left &&
             img.right<=btn.right+1 && btn.width>=48 && btn.height>=48;
        })"""), "All three pictures must remain large enough to see and tap"

    def sound_bonus():
        before = profile()
        tap(".picture-ear")
        first = {}
        for i in range(3):
            heard = hear(blind=True)
            expect(loc(".picture-sounds [data-meaning]:enabled")).to_have_count(3)
            expect(loc(".picture-sounds h2")).to_have_text("들은 낱말의 그림은?")
            check_tiles()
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

    def quiet_riddle():
        # The listening switch must also control the first clue and the next game.
        before = profile()
        tap(".wordmark")
        tap('.activity-shelf [data-listen-start="shelf"]')
        toggle = '[data-ear="auto"]'
        expect(loc(toggle)).to_have_attribute("aria-checked", "true")
        tap(toggle)
        expect(loc(toggle)).to_have_attribute("aria-checked", "false")
        expect(loc("[data-ear=pictures]")).to_contain_text("그림 수수께끼 1개")
        shot("riddle-menu")
        tap("[data-ear=pictures]")
        expect(loc(".riddle-game [role=status]")).to_contain_text("누르면")
        expect(loc(".riddle-game [data-meaning]:enabled")).to_have_count(0)
        assert page.evaluate("audioEvents.length") == played
        tap("[data-cue]")
        spoken = loc(".riddle-line b").inner_text()
        entry = next(key.split("-")[2] for key, row in CLIPS.items()
                     if key.startswith("riddle-") and row["spoken"] == spoken)
        tile = page.evaluate("key=>PictureCards.entries.find(e=>e.key===key).tile", entry)
        tap(f".riddle-game [data-meaning]:has(.tile-{tile})")
        tap("[data-ear-next]")
        expect(loc(".riddle-game")).to_contain_text("글자를 보고")
        expect(loc("[data-more-riddles]")).to_contain_text("다른 수수께끼 1개")
        tap("[data-more-riddles]")
        expect(loc(".riddle-game [data-meaning]:enabled")).to_have_count(0)
        assert page.evaluate("audioEvents.length") == played
        tap(".riddle-game .voca-audio")
        key = hear(blind=True)
        assert key.startswith(f"riddle-{lang}-") and CLIPS[key]["spoken"] != spoken
        correct = page.evaluate("key=>PictureCards.entries.find(e=>e.key===key).tile", key.split("-")[2])
        tap(f".riddle-game [data-meaning]:has(.tile-{correct})")
        tap("[data-ear-next]")
        expect(loc("[data-more-riddles]")).to_have_count(0)
        tap("[data-describe]")
        shown = set()
        for n in range(3):
            expect(loc(".riddle-speak h2")).to_have_text("이름은 비밀!")
            item = loc(".riddle-speak .picture-tile").evaluate("""e=>PictureCards.entries.find(
                 x=>e.classList.contains('tile-'+x.tile)).key""")
            assert item not in shown
            shown.add(item)
            expect(loc(".riddle-speak .riddle-line")).to_be_empty()
            expect(loc("malssi-recorder")).to_have_count(0)
            assert page.evaluate("audioEvents.length") == played
            if not n:
                shot("riddle-speak")
                sample = f"riddle-{lang}-{item}"
                tap("[data-sample-sound]")
                hear(sample)
                expect(loc(".riddle-speak .riddle-line")).to_be_empty()
                tap("[data-sample-text]")
                expect(loc(".riddle-speak .riddle-line b")).to_have_text(CLIPS[sample]["spoken"])
                shot("riddle-model")
                tap("[data-sample-text]")
                expect(loc(".riddle-speak .riddle-line")).to_be_empty()
            tap("[data-describe-more]")
        expect(loc(".picture-riddle")).to_be_focused()
        # A manual question has no autoplay to cancel a sound from the previous answer.
        tap(".picture-ear")
        expect(loc(".picture-sounds [role=status]")).to_contain_text("누르면")
        tap("[data-cue]")
        tap('[data-meaning="0"]')
        assert page.evaluate("audioEvents.length") == played
        tap(".picture-sounds .voca-audio")
        wait_until(page, "i=>audioEvents[i]?.started===0 && !latestAudio.paused", arg=played)
        assert page.evaluate("""() => {
          const sound=window.latestAudio;
          const wasPlaying=!sound.paused && !sound.ended;
          document.querySelector("[data-ear-next]").click();
          return wasPlaying && sound.paused;
        }"""), "Previous answer carried into the next manual question"
        expect(loc(".picture-sounds header")).to_contain_text("2 / 3")
        expect(loc(".picture-sounds [data-meaning]:enabled")).to_have_count(0)
        assert page.evaluate("audioEvents.length") == played+1
        tap(".picture-sounds [data-close]")
        assert before == profile(), "A quiet round altered the learner's scores or intervals"
        tap(".wordmark")
        tap('.activity-shelf [data-listen-start="shelf"]')
        expect(loc(toggle)).to_have_attribute("aria-checked", "false")
        tap(toggle)
        tap("[data-ear=exit]")
        expect(loc(".page-lobby")).to_be_visible()

    def riddle_bonus(check_miss=False):
        before = profile()
        current = model()
        available = current["riddleIds"]
        total = min(3, len(available) - 2)
        assert 0 < total == current["riddleCount"] <= 3
        expect(loc(".picture-riddle")).to_contain_text(f"수수께끼 {total}개")
        tap(".picture-riddle")
        tile = page.evaluate("""lang=>Object.fromEntries(PictureCards.entries.filter(e=>e.lang===lang)
                               .map(e=>[e.key,'tile-'+e.tile]))""", lang)
        possible = {tile[item.split("-")[2]] for item in available}
        for i in range(total):
            key = hear(blind=True)
            assert key.startswith(f"riddle-{lang}-")
            clues.add(key)
            entry = key.split("-")[2]
            noun = f"card-{lang}-{entry}-word"
            board = loc(".riddle-game [data-meaning]")
            expect(board).to_have_count(3)
            expect(loc(".riddle-game [data-meaning]:enabled")).to_have_count(3)
            check_tiles()
            expect(loc(".riddle-game h2")).to_have_text("어떤 그림일까요?")
            expect(loc(".riddle-line, .riddle-answer, .riddle-insight")).to_have_count(0)
            assert CLIPS[key]["spoken"] not in loc(".riddle-game").inner_text()
            choices = board.evaluate_all("els=>els.map(el=>el.querySelector('i').classList[1])")
            assert len(set(choices)) == 3 and set(choices) <= possible, (choices, possible)
            right = choices.index(tile[entry])
            possible.remove(tile[entry])
            if check_miss:
                assert total == 1
                shot("riddle")
                tap("[data-slow-clue]")
                hear(key)
                assert 0 < page.evaluate("audioEvents.at(-1).rate") < 1
            if i == 1:
                tap("[data-cue]")
                expect(loc(".riddle-line b")).to_have_text(CLIPS[key]["spoken"])
                expect(loc(".riddle-answer, .riddle-line mark")).to_have_count(0)
                assert before == profile()
            picked = (right + 1) % 3 if check_miss else right
            board.nth(picked).tap()
            expect(loc(".riddle-line mark")).to_have_text(CLIPS[key]["anchor"])
            expect(loc(".riddle-answer")).to_contain_text(
                page.evaluate("args=>PictureCards.entries.find(e=>e.key===args[0] && e.lang===args[1]).term",
                              [entry, lang]))
            if lang != "ko":
                expect(loc(".riddle-line")).to_contain_text(CLIPS[key]["translation"])
            if lang == "ja":
                expect(loc(".riddle-line")).to_contain_text(CLIPS[key]["reading"])
            if check_miss:
                shot("riddle-wrong")
                if args.width>=320 and args.height>=568:
                    assert loc(".riddle-line mark").evaluate("""e=>[...e.getClientRects()].every(r=>{
                      const x=r.x+r.width/2, y=r.y+r.height/2;
                      return r.top>=0 && r.bottom<=innerHeight && e.contains(document.elementFromPoint(x,y));
                    })"""), "The clue in the correction should not hide behind the top bar"
                    assert loc("[data-ear-next]").evaluate("""e=>{
                      const r=e.getBoundingClientRect();
                      return r.top>=0 && r.bottom<=innerHeight &&
                        e.contains(document.elementFromPoint(r.x+r.width/2,r.bottom-4));
                    }"""), "The first correction and next action need to fit together"
                tap(".riddle-answer")
                hear(noun)
                tap(".riddle-game .voca-compare:not(.riddle-answer)")
                chosen = hear()
                assert chosen != noun and tile[chosen.split("-")[2]] == choices[picked]
            tap("[data-ear-next]")
        if check_miss:
            expect(loc("[data-ear-replay]")).to_contain_text("놓친 1개만")
            expect(loc(".riddle-game .travel-win")).to_have_count(0)
            expect(loc(".picture-missed ."+tile[entry])).to_have_count(1)
            expect(loc(".riddle-insight strong")).to_have_text(CLIPS[key]["anchor"])
            expect(loc(".riddle-insight>span")).to_have_text(CLIPS[key]["hint"])
            if lang == "ja":
                expect(loc(".riddle-insight small")).to_have_text(CLIPS[key]["hintKana"])
            shot("riddle-result")
            tap("[data-clue-missed]")
            hear(key)
            tap("[data-sound-missed]")
            hear(noun)
            assert before == profile()
            tap("[data-ear-replay]")
            hear(key, blind=True)
            correct = loc(f".riddle-game [data-meaning]:has(.{tile[entry]})")
            expect(correct).to_be_enabled()
            assert int(correct.get_attribute("data-meaning")) != right
            correct.tap()
            expect(loc(".riddle-game [role=status]")).to_contain_text("듣고 맞혔어요")
            shot("riddle-hit")
            tap("[data-ear-next]")
            expect(loc(".riddle-game")).to_contain_text("첫 시도 0 / 1개 정답")
            expect(loc("[data-ear-replay]")).to_have_count(0)
        elif total == 3:
            expect(loc(".riddle-game")).to_contain_text("소리만 듣고 2개 · 글자를 보고 1개")
        tap(".riddle-game [data-close]")
        expect(loc(".picture-riddle")).to_be_focused()
        assert before == profile(), "The riddle changed XP or the review interval"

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
                riddle_bonus(check_miss=True)
                if not args.all:
                    quiet_riddle()
            elif batch in (1, 3, 5):
                # Each pair of rounds brings six known pictures. Two games
                # should offer every clue once before repeating any of them.
                riddle_bonus()
                riddle_bonus()
        if args.all:
            assert len(sentences) == 16, sentences
            assert len(clues) == 16, set(k for k in CLIPS if k.startswith(f"riddle-{lang}-")) - clues
        assert not errors, errors
        print("PICTURE_VOICES_OK", name, played, "real playback endings,", len(sentences),
              "sentences,", len(clues), "riddles, word comparison, first score and text hint separated")
    except Exception:
        print("PICTURE_FAILURE", name, played, errors[:2], loc("body").inner_text()[:260])
        print("AUDIO_STATE", page.evaluate("""() => [(window.audioEvents||[]).slice(-2).map(
          e=>({...e,src:e.src.slice(0,100)})),window.synthCount]"""))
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
