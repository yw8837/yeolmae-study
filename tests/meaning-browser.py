"""Listen to complete scenes in throwaway profiles, without writing to anyone's account."""
import argparse
from contextlib import nullcontext
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser import BROWSER_CHANNEL, KEY, choose_language, serving, wait_until

START = datetime(2026, 12, 3, 3, tzinfo=timezone.utc)
WATCH_AUDIO = """window.testSounds=[];
const play=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){
    const name=this.src.startsWith("data:")?Object.keys(window.portablePhraseSounds||{}).find(
        id=>window.portablePhraseSounds[id]===this.src):new URL(this.src).pathname.split("/").pop().split(".")[0];
    this.addEventListener("ended",()=>testSounds.push([name, this.playbackRate]),{once:true});
    return play.call(this);
};"""


def verify(browser, url, lang, width, height, dest, extended=False):
    context=browser.new_context(viewport={"width":width,"height":height}, has_touch=True, is_mobile=True,
         service_workers="block", reduced_motion="reduce",locale="ko-KR", timezone_id="Asia/Seoul",
         color_scheme="dark" if lang=="ja" else "light")
    errors=[]
    page=context.new_page()
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.add_init_script(WATCH_AUDIO)
    page.set_default_timeout(18000)
    page.clock.set_fixed_time(START)
    page.goto(url,wait_until="domcontentloaded",timeout=65000)
    choose_language(page,lang)
    f=page.locator
    key=lang+"0-0"

    def profile():
        return page.evaluate("""k=>{
          const db=JSON.parse(localStorage.getItem(k));
          return db?.profiles.find(p=>p.id===db.active) || db?.profiles[0] || {};
        }""",KEY)

    def snap(name):
        if dest:
            page.evaluate("document.fonts.ready")
            page.screenshot(path=dest/f"{name}-{lang}-{width}.png",animations="disabled")

    def op(name):
        return f('.listening [data-ear="'+name+'"]')

    def tap(name):
        op(name).first.tap()

    def shape():
        bad=f(".listening[open]").evaluate("""dialog=>{
          const sheet=dialog.querySelector(".ear-sheet");
          if(dialog.scrollWidth>dialog.clientWidth+1 || sheet.scrollWidth>sheet.clientWidth+1 ||
              document.documentElement.scrollWidth>innerWidth+1)
            return ["horizontal",sheet.scrollWidth,sheet.clientWidth];
          return [...dialog.querySelectorAll("button:not([hidden]),summary")].map(el=>{
            const r=el.getBoundingClientRect();
            if(!r.width)return;
            if(r.width<43.9 || r.height<43.9 || r.left<-.5 || r.right>innerWidth+.5)
              return [el.outerHTML.slice(0,90),r.toJSON()];
          }).filter(Boolean);
        }""")
        assert not bad,(lang,width,bad)
        assert not errors,errors

    def menu():
        f('[data-listen-start="shelf"]').tap()
        expect(op("format")).to_have_count(2)
        f('[data-ear="format"][data-mode="story"]').tap()
        expect(op("story")).to_have_count(3)

    def present():
        expect(op("story-pick")).to_have_count(3,timeout=24000)
        expect(f(".meaning-prompt h2")).to_have_text(question["prompt"])
        expect(f(".meaning-lines")).to_have_count(0)
        expect(op("story-submit")).to_be_disabled()
        if lang=="ko":
            expect(f(".hear-pictures .picnic-picture")).to_have_count(3)
            assert op("story-pick").all_text_contents()==["","",""]
        shape()

    def choose(right):
        labels=op("story-pick").evaluate_all("buttons=>buttons.map(btn=>btn.getAttribute('aria-label'))")
        assert sorted(labels)==sorted(question["choices"])
        index=labels.index(question["choices"][0 if right else 1])
        op("story-pick").nth(index).tap()
        expect(op("story-pick").nth(index)).to_have_attribute("aria-pressed","true")
        return labels.index(question["choices"][0])

    def report():
        expect(op("story-submit")).to_be_enabled(timeout=35000)
        tap("story-submit")
        expect(f(".meaning-evidence")).to_be_visible()
        expect(f(".meaning-answers strong")).to_contain_text(question["choices"][0])
        expect(f(".ear-gloss")).to_have_text(question["why"])
        expect(f(".meaning-evidence mark")).to_have_text(question["cue"])
        expect(op("story-key")).to_contain_text(str(question["evidence"]+1)+"번")
        shape()

    try:
        menu()
        snap("shelf")
        question=page.evaluate("lang=>ListeningScenes[lang][0][0].question",lang)
        before=profile()
        tap("auto")
        tap("story")
        present()
        position=choose(False)
        for i in range(3):
            part=op("story-part").nth(i)
            expect(part).to_have_text(f"{i+1}번")
            expect(part).to_have_accessible_name(f"{i+1}번 문장만 듣기")
        tap("story-tempo")
        expect(op("story-tempo")).to_have_attribute("aria-pressed","true")
        op("story-part").nth(1).tap()
        wait_until(page, "testSounds.length===1")
        heard=page.evaluate("testSounds")
        assert heard[0][0]=="phrase-"+key+"1" and abs(heard[0][1]-.76)<.01,heard
        expect(op("story-submit")).to_be_disabled()
        tap("story-tempo")
        tap("story-play")
        expect(op("story-play")).to_have_attribute("aria-pressed","true")
        snap("playing")
        expect(op("story-submit")).to_be_enabled(timeout=35000)
        assert page.evaluate("testSounds.slice(1).map(x=>x[0])")==["phrase-"+key+str(i) for i in range(3)]
        expect(f(".meaning-track [data-heard]")).to_have_count(3)
        snap("question")
        report()
        expect(f(".meaning-answers s")).to_contain_text(question["choices"][1])
        expect(f(".ear-fine")).to_contain_text("내일")
        snap("wrong")
        record=profile()["storyChecks"][key]
        assert record["pick"]==1 and record["slot"]==position and record["variant"]==0
        assert profile().get("listenPractice")==before.get("listenPractice")
        assert profile().get("gradedVocab")==before.get("gradedVocab")
        tap("story-slow")
        wait_until(page, "testSounds.length===5")
        last=page.evaluate("testSounds.at(-1)")
        assert last[0]=="phrase-"+key+str(question["evidence"]) and abs(last[1]-.76)<.01, last
        f(".meaning-full summary").tap()
        expect(f(".meaning-full li")).to_have_count(3)
        shape()
        if extended:
            graded=profile()
            expect(f(".ear-actions .primary")).to_have_attribute("data-ear","story-spell")
            tap("story-spell")
            expect(f(".ear-position")).to_have_text("한 문장 연습")
            expect(f(".ear-topic")).to_have_text("이 문장만 연습해요")
            expect(op("auto")).to_have_attribute("aria-checked","false")
            assert page.evaluate("testSounds.length")==5
            snap("focus")
            shape()
            tap("play")
            wait_until(page, "testSounds.length===6",timeout=14)
            assert page.evaluate("testSounds.at(-1)[0]")=="phrase-"+key+str(question["evidence"])
            if lang=="ko":
                # The first reader should not need to spell a sentence.
                expect(f(".hear-pictures .picnic-picture")).to_have_count(3)
                expect(op("type")).to_have_count(0)
                choices=op("choice").evaluate_all("buttons=>buttons.map(btn=>btn.getAttribute('aria-label'))")
                assert choices.index(question["choices"][0])!=position
                op("choice").nth(choices.index(question["choices"][0])).tap()
            else:
                expect(f(".ear-bank")).to_be_visible()
                tap("type")
                line=page.evaluate("([lang,i])=>ListeningScenes[lang][0][0].lines[i].parts.join(lang==='ja'?'':' ')",
                    [lang,question["evidence"]])
                f("#ear-input").fill(line)
            tap("check")
            expect(f(".ear-cheer")).to_contain_text("맞았어요")
            expect(f(".ear-actions .primary")).to_have_attribute("data-ear","focus-next")
            if lang=="ko":
                expect(f(".ear-picture-reply strong")).to_have_text("신발을 신어요.")
            snap("focus-done")
            shape()
            assert profile()==graded
            tap("focus-again")
            expect(f(".ear-position")).to_have_text("한 문장 연습")
            tap("read")
            if lang=="ko":
                tap("choice")
            else:
                f("#ear-input").fill("x")
            tap("check")
            expect(op("focus-next")).to_be_visible()
            tap("focus-next")
            expect(f(".meaning-prompt h2")).not_to_have_text(question["prompt"])
            assert profile()==graded
            tap("menu")
            expect(op("story-due")).to_have_count(0)
            tap("story")
            present()
            assert choose(True)!=position
            tap("story-help")
            expect(f(".meaning-lines li")).to_have_count(3)
            snap("transcript")
            report()
            expect(f(".ear-fine")).to_contain_text("대본")
            assert profile()["storyChecks"][key]==record
            tap("story-more")
            expect(f(".meaning-prompt h2")).not_to_have_text(question["prompt"])
            tap("story-help")
            expect(f(".meaning-lines li")).to_have_count(3)
            tap("story-pick")
            tap("story-submit")
            expect(f(".meaning-evidence")).to_be_visible()
            assert profile()["storyChecks"]=={key:record}
            alt_key=lang+"0-1"
            hint=profile()["storyHints"][alt_key]
            assert hint["day"]==record["day"] and hint["variant"]==0
            # A transcript must not turn into a first-attempt hit by reloading.
            page.reload(wait_until="domcontentloaded", timeout=65000)
            menu()
            expect(op("story").nth(1)).to_contain_text("대본")
            question=page.evaluate("lang=>ListeningScenes[lang][0][1].question",lang)
            op("story").nth(1).tap()
            present()
            assert choose(True)!=hint["slot"]
            tap("story-play")
            report()
            expect(f(".ear-fine")).to_contain_text("대본")
            assert profile()["storyChecks"]=={key:record}
            question=page.evaluate("lang=>ListeningScenes[lang][0][0].question",lang)
            tap("story-spell")
            expect(f(".ear-position")).to_have_text("한 문장 연습")
            expect(f(".hear-pictures" if lang=="ko" else ".ear-bank")).to_be_visible()
        tap("exit")
        expect(f("dialog.listening")).to_have_count(0)
        f('.desk-links [data-go="records"]').tap()
        recent=f('.sound-record [data-listen-start="story"]')
        expect(recent).to_contain_text("내용 맞히기")
        expect(recent).to_contain_text("1개 듣고 0개 정답")
        if extended:
            expect(recent).to_contain_text("대본 연습 1개")
        expect(f(".record-stats,.week-chart")).to_have_count(0)
        snapshot=profile()
        recent.tap()
        expect(op("story")).to_have_count(3)
        tap("exit")
        assert profile()==snapshot
        f('.wordmark[data-go="lobby"]').tap()
        expect(f(".page-lobby")).to_be_visible()
        page.clock.set_fixed_time(START+timedelta(days=1))
        page.reload(wait_until="domcontentloaded",timeout=65000)
        expect(f('[data-listen-start="shelf"]')).to_contain_text("놓친 소리 1개")
        f('[data-listen-start="shelf"]').tap()
        expect(op("story-due")).to_contain_text("이야기 1개")
        snap("due")
        expect(op("auto")).to_have_attribute("aria-checked","false")
        tap("auto")
        tap("story-due")
        present()
        assert choose(True)!=position
        report()
        later=profile()["storyChecks"][key]
        assert later["day"]!=record["day"] and later["pick"]==0
        assert profile().get("listenPractice")==before.get("listenPractice")
        snap("right")
        tap("exit")
        menu()
        expect(op("story-due")).to_have_count(0)
        expect(op("story").first).to_contain_text("내용을 맞혔어요")
        tap("exit")
        page.clock.set_fixed_time(START+timedelta(days=2))
        page.reload(wait_until="domcontentloaded",timeout=65000)
        shelf=f('[data-listen-start="shelf"]')
        expect(shelf).to_contain_text("다른 질문")
        shelf.tap()
        expect(op("story").first).to_contain_text("다른 질문")
        expect(op("story-due")).to_have_count(0)
        prior=question
        question=page.evaluate("lang=>ListeningScenes[lang][0][0].followUp",lang)
        assert question["prompt"]!=prior["prompt"] and question["evidence"]!=prior["evidence"]
        tap("story")
        present()
        assert choose(True)!=later["slot"]
        snap("follow-up")
        report()
        record=profile()["storyChecks"][key]
        assert record["variant"]==1 and record["pick"]==0 and later["day"]!=record["day"]
        assert profile().get("gradedVocab")==before.get("gradedVocab")
        assert profile().get("listenPractice")==before.get("listenPractice")
        tap("exit")
        page.clock.set_fixed_time(START+timedelta(days=3))
        page.reload(wait_until="domcontentloaded",timeout=65000)
        expect(shelf).to_contain_text("달라진 내용")
        shelf.tap()
        expect(op("story").first).to_contain_text("달라진 내용")
        source=page.evaluate("lang=>ListeningScenes[lang][0][0]",lang)
        question=source["twist"]
        assert len({q["evidence"] for q in [source["question"],source["followUp"],question]})==3
        tap("story")
        present()
        assert choose(False)!=record["slot"]
        snap("new-detail")
        report()
        clips=["phrase-"+key+str(i) for i in range(3)]
        clips[question["evidence"]]="phrase-"+key+"3"
        assert page.evaluate("testSounds.map(t=>t[0])")==clips
        assert profile()["storyChecks"][key]["variant"]==2
        assert profile()["storyChecks"][key]["pick"]==1
        graded=profile()
        tap("story-spell")
        expect(f(".ear-position")).to_have_text("한 문장 연습")
        wait_until(page,"testSounds.length===4",timeout=14)
        assert page.evaluate("testSounds.at(-1)[0]")=="phrase-"+key+"3"
        tap("exit")
        assert profile()==graded
        assert not errors,errors
        print("MEANING_UI_OK",lang,width,"single, slow, all 3, evidence, independent score, delayed recall",flush=True)
    except Exception:
        snap("failed")
        print(f("body").inner_text()[-500:],errors,flush=True)
        raise
    finally:
        context.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("url",nargs="?")
    parser.add_argument("--output",type=Path)
    parser.add_argument("--webkit",action="store_true")
    parser.add_argument("--lang",choices=("ko","en","ja"))
    args=parser.parse_args()
    if args.output:
        args.output.mkdir(exist_ok=True,parents=True)
    with (nullcontext(args.url) if args.url else serving()) as url,sync_playwright() as pw:
        browser=pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        for lang,w,h in [("ko",320,568),("ja",390,844),("en",640,360)]:
            if args.lang and args.lang!=lang:
                continue
            verify(browser,url,lang,w,h,args.output,extended=not args.url and not args.webkit)
        browser.close()
