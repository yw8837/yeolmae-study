"""Use an empty browser profile. Hear real media and tap the objects in all three illustrations."""
import argparse
import re
from contextlib import nullcontext
from datetime import datetime, timedelta, timezone
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, KEY, choose_language, serving, wait_until

START = datetime(2026, 12, 3, 3, tzinfo=timezone.utc)
WATCH = """window.ordersHeard=[];
const original=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){
    this.addEventListener("ended",()=>{
        const id=this.src.startsWith("data:")?
          Object.values(CounterLines).flat().map(item=>item.sound.split("/").pop()).find(id=>
          window.portablePhraseSounds?.[id]===this.src || window.portableWordSounds?.[id]===this.src):
          new URL(this.src).pathname.split("/").pop().split(".")[0];
        ordersHeard.push([id,this.playbackRate]);
    },{once:true});
    return original.call(this);
};"""


def verify(browser, url, lang, w, h, dest, more):
    context=browser.new_context(viewport={"width":w,"height":h},has_touch=True,is_mobile=True,
        color_scheme="dark" if lang=="en" else "light", locale="ko-KR", timezone_id="Asia/Seoul",
        reduced_motion="reduce", service_workers="block")
    page=context.new_page()
    f=page.locator
    page.set_default_timeout(14000)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script(WATCH)
    errors=[]
    page.clock.set_fixed_time(START)
    page.goto(url,wait_until="domcontentloaded",timeout=80000)
    choose_language(page,lang)
    rows=page.evaluate("lang=>CounterLines[lang]",lang)
    key=lang+"0"

    def profile():
        return page.evaluate("""key=>{
            const db=JSON.parse(localStorage.getItem(key));
            return db?.profiles.find(p=>p.id===db.active) || db?.profiles[0] || {};
        }""",KEY)

    def op(name):
        return f('.listening [data-ear="'+name+'"]')

    def tap(name,i=0):
        op(name).nth(i).tap()

    def snap(name):
        if not dest:
            return
        page.evaluate("""async()=>{
            await document.fonts.ready;
            const scene=document.querySelector(".counter-scene,.counter-cover");
            if(scene){
              const img=new Image();
              img.src=getComputedStyle(scene).backgroundImage.slice(5,-2);
              await img.decode();
            }
        }""")
        page.screenshot(path=dest/f"{name}-{lang}-{w}.png",animations="disabled")

    def shape():
        bad=f(".listening").evaluate("""dialog=>{
            const sheet=dialog.querySelector(".ear-sheet");
            if(sheet.scrollWidth>sheet.clientWidth+1 || dialog.scrollWidth>dialog.clientWidth+1 ||
                document.documentElement.scrollWidth>innerWidth+1)return ["width",sheet.scrollWidth,sheet.clientWidth];
            const bad=[];
            for(const btn of dialog.querySelectorAll("button:not([hidden]), .counter-receipt summary")){
                const r=btn.getBoundingClientRect();
                if(!r.width)continue;
                if(r.width<43.85 || r.height<43.85 || r.left<-.5 || r.right>innerWidth+.5)
                  bad.push([btn.dataset.ear,r.toJSON()]);
                if(btn.classList.contains("counter-cup")){
                    const box=sheet.getBoundingClientRect();
                    if(r.top<box.top-1 || r.bottom>box.bottom+1)bad.push(["cup hidden",r.toJSON(),box.toJSON()]);
                    for(const line of btn.querySelectorAll("b>small,b>span")){
                        const label=line.getBoundingClientRect();
                        if(label.left<r.left-1 || label.right>r.right+1 ||
                           label.height>1.6*parseFloat(getComputedStyle(line).fontSize) ||
                           line.scrollWidth>r.width+1)bad.push(["wrap",line.textContent,r.toJSON(),label.toJSON()]);
                    }
                }
            }
            return bad;
        }""")
        assert not bad,(lang,w,bad)
        assert not errors,errors

    def menu():
        f('[data-listen-start="shelf"]').tap()
        expect(op("counter")).to_be_visible()

    def stage(n):
        tap("order-stage",n)
        expect(op("order-stage").nth(n)).to_have_attribute("aria-pressed","true")

    def point(cup,mode="pick"):
        art=int(f(".counter-table").get_attribute("data-art"))
        index=(cup-art)%3
        el=op("order-"+mode).nth(index)
        expect(el).to_be_enabled(timeout=15000)
        expect(el).to_contain_text(rows[cup]["term"])
        box=f(".counter-scene").bounding_box()
        x=box["x"]+box["width"]*(.23+.27*index)
        y=box["y"]+box["height"]*.80
        assert el.evaluate("(btn,at)=>btn.contains(document.elementFromPoint(...at))",[x,y]),(lang,box,x,y)
        page.touchscreen.tap(x,y)
        if mode=="pick":
            expect(op("order-next")).to_be_visible()
            shape()

    def heard(name,rate=1):
        wait_until(page,"ordersHeard.length>0")
        log=page.evaluate("ordersHeard.splice(0)")
        assert len(log)==1 and log[0][0]==name.split("/")[-1] and abs(log[0][1]-rate)<.015,(name,log)

    def art(i):
        expect(f(".counter-table")).to_have_attribute("data-art",str(i))
        order=[rows[(i+j)%3]["term"] for j in range(3)]
        expect(f(".counter-cup b>span")).to_have_text(order)
        shape()

    def resume():
        page.reload(wait_until="domcontentloaded",timeout=80000)
        menu()
        tap("counter")
        expect(op("order-stage").first).to_have_attribute("aria-pressed","true")

    try:
        before=profile()
        menu()
        snap("menu")
        tap("auto")
        tap("counter")
        for n in (1,2,0):
            stage(n)
            art(0)
        if lang!="ko":
            expect(f(".counter-cup b small")).to_have_count(3)
        for sample in op("order-sample").all():
            # Voice control should recognize the spelling and reading printed on the cup.
            terms=sample.locator("b>span, b>small").all_text_contents()
            name=r"\s*".join(re.escape(text) for text in [*terms,"이름 듣기"])
            expect(sample).to_have_accessible_name(re.compile("^"+name+"$"))
        snap("intro")
        point(2,"sample")
        heard(rows[2]["sound"])
        if lang=="ko":
            expect(f(".ear-sheet .ear-note")).to_have_text("우유")
        tap("order-start")
        expect(op("order-pick").first).to_be_disabled()
        page.keyboard.press("1")
        assert profile().get("counterDays")==before.get("counterDays")
        expect(f(".counter-line")).to_have_count(0)
        expect(op("order-pick").first).to_be_disabled()
        tap("order-slow")
        expect(op("order-pick").first).to_be_enabled(timeout=16000)
        heard(rows[3+4]["sound"],.76)
        art(0)
        snap("question")
        point(0)
        expect(f(".counter-line mark")).to_have_text(rows[3+4]["cue"])
        expect(f(".counter-cup.correct")).to_have_text(rows[1]["term"])
        expect(f(".counter-cup.incorrect")).to_have_text(rows[0]["term"])
        snap("wrong")
        point(0,"served")
        heard(rows[0]["sound"])
        point(1,"served")
        heard(rows[1]["sound"])
        tap("order-next")
        tap("order-read")
        expect(f(".counter-line")).to_have_text(rows[3]["term"])
        record=profile()["counterDays"][key]
        assert record["read"] and record["picks"]==[0]
        tap("exit")
        resume()
        expect(op("order-start")).to_contain_text("2번째")
        tap("order-start")
        expect(f(".counter-line")).to_have_text(rows[3]["term"])
        expect(op("order-read")).to_have_count(0)
        point(0)
        tap("order-next")
        tap("auto")
        point(2)
        heard(rows[3+8]["sound"])
        tap("order-next")
        expect(f(".ear-sheet h2")).to_contain_text("2개 중 1개")
        expect(op("order-retry")).to_contain_text("틀린 1개만")
        expect(f(".ear-sheet h2")).to_contain_text("듣고 푼")
        expect(f(".ear-cheer p")).to_contain_text("첫 점수는 그대로")
        expect(f(".counter-receipt strong")).to_have_text(["오답","글로 풀기","정답"])
        first=profile()
        assert first["counterDays"][key]["picks"]==[0,-1,2]
        assert first["days"]==[record["day"]]
        for field in ("xp","gradedVocab","listenPractice","storyChecks","cards","wordMemory"):
            assert first.get(field)==before.get(field),field
        shape()
        snap("result")
        receipt=f(".counter-receipt details").first
        expect(receipt.locator(".counter-line")).to_be_hidden()
        receipt.locator("summary").tap()
        expect(receipt.locator("mark")).to_have_text(rows[3+4]["cue"])
        tap("order-slow-replay")
        heard(rows[3+4]["sound"],.76)
        shape()
        snap("explain")
        receipt.locator("summary").tap()
        assert first==profile()
        tap("order-retry")
        expect(f(".ear-position")).to_have_text("다시 1 / 1")
        expect(op("order-answer").first).to_be_disabled()
        page.keyboard.press("1")
        expect(op("order-sound")).to_have_count(2)
        expect(f(".counter-sequence")).to_have_text("주문 → 1번 → 2번")
        expect(f(".counter-table, .counter-line")).to_have_count(0)
        expect(op("order-answer").first).to_be_enabled(timeout=24000)
        log=page.evaluate("ordersHeard.splice(0)")
        assert len(log)==3 and log[0][0]==rows[3+4]["sound"].split("/")[-1],log
        clips=[event[0] for event in log[1:]]
        assert sorted(clips)==sorted(row["sound"].split("/")[-1] for row in rows[:2]),clips
        correct=clips.index(rows[1]["sound"].split("/")[-1])
        assert f(".counter-pair").evaluate("""el=>{
          const all=[...el.querySelectorAll("button")];
          return all.length===4 && all.every(b=>{
            const r=b.getBoundingClientRect();
            return (!b.classList.contains("counter-sample") || r.height>=91) &&
                   b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
          });
        }""")
        assert all(not f(".counter-pair").get_by_text(row["term"],exact=True).count() for row in rows[:3])
        shape()
        snap("sound-only")
        tap("order-careful")
        heard(rows[3+4]["sound"],.76)
        tap("order-sound",1-correct)
        heard(rows[0]["sound"])
        page.keyboard.press("3")
        expect(op("order-sound")).to_have_count(2)
        tap("order-answer",correct)
        art(1)
        expect(f(".ear-sheet h2")).to_have_text("다시 듣고 맞혔어요")
        snap("retry")
        tap("order-next")
        expect(f(".counter-receipt strong").first).to_have_text("다시 맞힘")
        expect(f(".ear-sheet h2")).to_contain_text("2개 중 1개")
        expect(op("order-retry")).to_have_count(0)
        expect(op("order-text-retry")).to_have_text("글로 푼 1개 듣기")
        shape()
        tap("order-text-retry")
        expect(f(".ear-position")).to_have_text("다시 1 / 1")
        expect(f(".counter-line")).to_have_count(0)
        expect(op("order-pick").first).to_be_disabled()
        point(0)
        heard(rows[3]["sound"])
        tap("order-next")
        expect(f(".counter-receipt strong")).to_have_text(["다시 맞힘","듣고 확인","정답"])
        expect(f(".ear-sheet h2")).to_contain_text("2개 중 1개")
        expect(op("order-text-retry")).to_have_count(0)
        assert profile()==first
        if more:
            # Quiet mode allows a manual order, an interrupted pair replay and
            # a return to the picture task without changing the saved result.
            tap("menu")
            tap("counter")
            stage(0)
            tap("auto")
            tap("order-result")
            tap("order-retry")
            expect(op("order-answer").first).to_be_disabled()
            assert not page.evaluate("ordersHeard.length")
            tap("order-careful")
            heard(rows[3+4]["sound"],.76)
            tap("order-sound",0)
            wait_until(page,"ordersHeard.length===1")
            page.evaluate("ordersHeard.length=0")
            expect(op("order-answer").first).to_be_disabled()
            tap("order-sound",1)
            wait_until(page,"ordersHeard.length===1")
            page.evaluate("ordersHeard.length=0")
            expect(op("order-answer").first).to_be_enabled()
            tap("order-all")
            heard(rows[3+4]["sound"])
            tap("order-picture")
            art(1)
            expect(op("order-pick").first).to_be_disabled()
            tap("order-play")
            point(1)
            heard(rows[3+4]["sound"])
            tap("order-next")
            tap("auto")
            assert profile()==first
        tap("order-level")
        expect(op("order-stage").nth(1)).to_have_attribute("aria-pressed","true")
        tap("order-start")
        point(0)
        heard(rows[3+9+1]["sound"])
        assert profile()["counterDays"][lang+"1"]["picks"]==[0]
        expect(f(".counter-line mark")).to_have_text(rows[3+9+1]["cue"])
        expect(f(".counter-why")).to_have_text(rows[3+9+1]["why"])
        snap("switch")
        tap("exit")
        # A listening-only day must never appear as zero percent on the
        # vocabulary scorecard. Open a specific stage from its own row.
        after_stage=profile()
        f('.desk-links [data-go="records"]').tap()
        expect(f(".page-records")).to_be_visible()
        expect(f(".record-stats,.week-chart")).to_have_count(0)
        expect(f(".record-week .study-week span").last).to_have_attribute("aria-label",re.compile("학습 완료$"))
        row0=f('.sound-record [data-stage="0"]')
        row1=f('.sound-record [data-stage="1"]')
        expect(row0).to_contain_text("첫 주문")
        expect(row0).to_contain_text("2개 듣고 1개 정답 · 글로 1개")
        expect(row1).to_contain_text("주문 변경")
        expect(row1).to_contain_text("1개 듣고 1개 정답")
        assert page.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth+1 &&
          [...document.querySelectorAll(".sound-record button")].every(b=>b.offsetHeight>=44)""")
        snap("record")
        row0.tap()
        expect(op("order-stage").first).to_have_attribute("aria-pressed","true")
        tap("order-result")
        expect(f(".ear-sheet h2")).to_contain_text("2개 중 1개")
        tap("exit")
        assert profile()==after_stage
        row1.tap()
        expect(op("order-stage").nth(1)).to_have_attribute("aria-pressed","true")
        expect(op("order-start")).to_contain_text("2번째")
        tap("order-start")
        point(1)
        heard(rows[3+9+5]["sound"])
        tap("exit")
        expect(row1).to_contain_text("2개 듣고 2개 정답")
        expect(row1).to_be_focused()
        assert profile()["counterDays"][key]==first["counterDays"][key]
        f('.wordmark[data-go="lobby"]').tap()
        expect(f(".page-lobby")).to_be_visible()
        for day in (1,2):
            page.clock.set_fixed_time(START+timedelta(days=day))
            if day==1:
                page.reload(wait_until="domcontentloaded",timeout=80000)
                f('.desk-links [data-go="review"]').tap()
                due=f('.page-review [data-listen-start="counter"]')
                expect(due).to_contain_text("바뀐 주문 듣기")
                expect(f(".page-review .review-empty")).to_have_count(0)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
                snap("due")
                due.tap()
                expect(op("order-stage").first).to_have_attribute("aria-pressed","true")
            else:
                resume()
            art(day)
            snap("return-"+str(day))
            planned=page.evaluate("""([key,k])=>{
              const db=JSON.parse(localStorage.getItem(k)),p=db.profiles.find(p=>p.id===db.active)||db.profiles[0];
              const stamp=new Intl.DateTimeFormat('sv-SE').format(new Date());
              return DrinkCounter.plan(p,key.slice(0,2),0,stamp).ids;
            }""",[key,KEY])
            assert not set(planned).intersection(record["ids"])
            if day==1:
                # A mixed result revisits both the mistaken and the assisted
                # drink, without fixing the first answer from yesterday.
                assert {0,1}.issubset({item//3 for item in planned})
            tap("order-start")
            art(day)
            point(planned[0]//3 if day==2 else (planned[0]//3+1)%3)
            heard(rows[3+planned[0]]["sound"])
            record=profile()["counterDays"][key]
            assert record["ids"]==planned and record["art"]==day
            tap("exit")
            if day==1:
                expect(due).to_contain_text("2번째부터 이어서")
                expect(f(".page-review .review-empty")).to_have_count(0)
                due.tap()
                expect(op("order-start")).to_contain_text("2번째")
                tap("exit")
                assert profile()["counterDays"][key]==record
                f('.wordmark[data-go="lobby"]').tap()
                expect(f(".page-lobby")).to_be_visible()
        if more:
            menu()
            tap("counter")
            stage(2)
            tap("order-start")
            point(1)
            heard(rows[3+18+3]["sound"])
            snap("two")
            tap("auto")
            tap("order-next")
            expect(op("order-pick").first).to_be_disabled()
            page.evaluate("""()=>{
              window.ordersOriginal=window.WordSounds;
              window.WordSounds={...ordersOriginal,play:(_a,_b,cb)=>cb.failed()};
            }""")
            tap("order-play")
            expect(f(".counter-sound .ear-note")).to_contain_text("글로")
            expect(op("order-pick").first).to_be_disabled()
            page.evaluate("window.WordSounds=window.ordersOriginal")
            tap("order-read")
            point(2)
            tap("order-next")
            tap("order-play")
            expect(op("order-pick").first).to_be_enabled(timeout=19000)
            page.keyboard.press("1")
            expect(op("order-next")).to_have_text("결과 보기")
            tap("order-next")
            expect(op("order-practice")).to_be_visible()
            expect(op("order-retry")).to_have_text("글로 푼 1개 듣기")
            scored=profile()
            second=f(".counter-receipt details").nth(1)
            second.locator("summary").tap()
            expect(second.locator(".counter-why")).to_have_text(rows[3+18+6]["why"])
            if lang=="ja":
                groups=second.locator(".ear-kana")
                expect(groups).to_have_text(["わたしは","ぎゅうにゅうで、","ともだちは","おみずを","おねがいします。"])
                assert groups.evaluate_all("a=>a.every(g=>g.offsetHeight<=parseFloat(getComputedStyle(g).lineHeight)+1)")
            second.locator(".counter-line").scroll_into_view_if_needed()
            shape()
            snap("reason")
            tap("order-practice")
            tap("order-read")
            point(0)
            assert profile()==scored
            tap("exit")
        assert not errors,errors
        print("COUNTER_BROWSER_OK",lang,w,"real normal and slow audio, picture taps, blind pair retry, transcript resume, unchanged first score, three layouts")
    except Exception:
        snap("fault")
        print(errors, f(".listening").first.inner_text()[:350] if f(".listening").count() else "closed",flush=True)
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
            verify(browser,url,lang,w,h,args.output,more=not args.url and not args.webkit)
        browser.close()
