"""A fresh learner's optional flash-card reviews, including a night between cards."""
from datetime import datetime, timedelta, timezone
import sys
from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until


def verify(browser,base):
    def fresh():
        return browser.new_context(viewport={"width":320,"height":568},is_mobile=True,has_touch=True,
            timezone_id="Asia/Seoul",reduced_motion="reduce",service_workers="block")
    ctx=fresh()
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_default_timeout(9000)
    now=datetime(2026,12,15,14,55,tzinfo=timezone.utc)
    page.clock.set_fixed_time(now)
    out=ROOT/"output"/("cards-webkit" if browser.browser_type.name=="webkit" else
        "cards-live" if base.startswith("https:") else "cards-file" if base.startswith("file:") else "cards-web")
    out.mkdir(parents=True,exist_ok=True)
    loc=page.locator
    term=loc(".flash-sheet>h2")
    next_cards=loc("[data-flash=next]")
    score="""()=>{const {answered,correct,xp,gradedVocab,cards,result}=studyCloudLocal.snapshot().profiles[0];
      return {answered,correct,xp,gradedVocab,cards,result}}"""

    def op(name):
        loc(f"[data-flash={name}]").tap()

    def saved():
        return page.evaluate("studyCloudLocal.snapshot().profiles[0].flashCards.ja")

    def ready():
        wait_until(page,"sessionStorage.getItem('malssi-flash-pending')===null")

    def rate(mark="again"):
        current=term.inner_text()
        op("flip")
        expect(loc(".flash-answer")).to_be_visible()
        op(mark)
        ready()
        return current

    def shot(name,controls=".flash-buttons>*"):
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),name
        assert loc(controls).evaluate_all("""els=>els.length>0 && els.every(e=>{
          const r=e.getBoundingClientRect(), x=r.left+r.width/2;
          return r.width>=44 && r.height>=44 && r.top>=0 && r.bottom<=innerHeight &&
            [r.top+3,r.bottom-3].every(y=>e.contains(document.elementFromPoint(x,y)));
        })"""),name
        page.screenshot(path=out/(name+".png"))

    try:
        page.goto(base+"?lang=ja#flash",wait_until="domcontentloaded")
        loc(".flash-head select").select_option("4")
        expect(term).to_have_text("趣旨")
        wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.ja?.level===4")
        before=page.evaluate(score)
        expect(loc(".flash-sheet")).not_to_contain_text("しゅし")
        shot("n1")
        page.set_viewport_size({"width":568,"height":320})
        op("flip")
        expect(loc(".flash-sheet")).to_contain_text("しゅし")
        assert loc(".flash-sheet h2,.flash-answer p").evaluate_all("""els=>els.length===2 && els.every(e=>{
          const r=e.getBoundingClientRect();
          return [r.top+2,r.bottom-2].every(y=>e.contains(document.elementFromPoint(r.left+r.width/2,y)));
        })""")
        shot("wide",".flash-buttons>*,.flash-context summary")
        page.set_viewport_size({"width":320,"height":568})
        page.reload()
        expect(loc(".flash-sheet")).not_to_contain_text("しゅし")
        op("flip")
        expect(loc(".flash-sheet")).to_contain_text("しゅし")
        shot("back",".flash-buttons>*,.flash-context summary")
        loc(".flash-context summary").tap()
        expect(loc(".flash-context p[lang=ja] mark")).to_have_text("趣旨")
        wait_until(page,"""()=>{
          const inView=selector=>{
            const el=document.querySelector(selector), r=el.getBoundingClientRect();
            return [r.top+2,r.bottom-2].every(y=>el.contains(document.elementFromPoint(r.left+r.width/2,y)));
          };
          return [".flash-sheet h2",".flash-sheet>p[lang=ja]","[data-flash=example]"].every(inView)
            && document.querySelector('[data-flash=example]').getBoundingClientRect().bottom<=innerHeight-55;
        }""")
        shot("example",".flash-buttons>*,[data-flash=example]")
        op("again")
        ready()
        first_five=["趣旨"]+[rate() for _ in range(4)]
        expect(term).to_have_text("5장 확인했어요")
        assert len(set(first_five))==5
        shot("finish",".flash-buttons>*,[data-flash=repeat],[data-harvest],[data-recall]")
        original=saved()["4"]
        loc(".flash-room footer [data-go=marked]").tap()
        assert [rate() for _ in range(3)]==first_five[:3]
        initial=saved()["daily"]
        expect(term).to_have_text("이번 복습 3장 완료")
        expect(next_cards).to_have_text("다른 2장 더 보기")
        shot("three",".flash-buttons>*,[data-flash=repeat],[data-harvest]")
        page.reload()
        expect(term).to_have_text("이번 복습 3장 완료")
        expect(loc("[data-flash=flip]")).to_have_count(0)
        op("next")
        assert rate()==first_five[3]
        page.reload()
        expect(term).to_have_text(first_five[4])
        assert rate()==first_five[4]
        expect(term).to_have_text("추가 복습 완료")
        expect(loc(".flash-finish>p")).to_contain_text("2개 · 총 5개")
        expect(next_cards).to_have_count(0)
        shot("two",".flash-buttons>*,[data-flash=repeat]")
        page.reload()
        expect(term).to_have_text("추가 복습 완료")
        expect(next_cards).to_have_count(0)
        op("repeat")
        assert [rate(),rate()]==first_five[3:]
        expect(next_cards).to_have_count(0)
        assert saved()["daily"]==initial and saved()["4"]==original
        assert len(saved()["saved"])==5 and page.evaluate(score)==before
        op("restart")
        expect(loc("[data-flash=flip]")).to_be_visible()
        assert [rate(),rate()]==first_five[:2]
        pending=term.inner_text()
        resumed=page.evaluate("studyCloudLocal.snapshot()")
        page.clock.set_fixed_time(now+timedelta(minutes=10))
        page.reload()
        expect(term).to_have_text(pending)
        expect(loc(".flash-progress")).to_contain_text("이번 복습 0 / 3")
        shot("new-day")
        assert rate()==pending
        assert not saved()["daily"]["done"] and len(saved()["daily"]["ids"])==1
        expect(loc(".flash-progress")).to_contain_text("이번 복습 1 / 3")
        assert len({pending,rate("know"),rate("know")})==3
        assert saved()["daily"]["done"] and saved()["4"]==original
        assert len(saved()["saved"])==3
        assert page.evaluate(score)==before
        # Also cross midnight in a tab that stays open on yesterday's last card.
        ctx.close()
        ctx=fresh()
        page=ctx.new_page()
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.clock.set_fixed_time(now)
        loc=page.locator
        term=loc(".flash-sheet>h2")
        next_cards=loc("[data-flash=next]")
        page.goto(base)
        result=page.evaluate("async db=>await studyCloudLocal.restore(db)",resumed)
        assert result["ok"],result
        page.goto(base+"?lang=ja#marked")
        expect(term).to_have_text(pending)
        page.clock.set_fixed_time(now+timedelta(minutes=10))
        assert rate("know")==pending
        expect(loc(".flash-progress")).to_contain_text("이번 복습 1 / 3")
        assert saved()["daily"]["ids"]==["ja/"+pending]
        assert not saved()["daily"]["done"]
        assert page.evaluate(score)==before
        rate("know")
        last=rate()
        expect(loc("[data-flash=repeat]")).to_contain_text("1개")
        # Yesterday's completed result may also stay on screen overnight.
        page.clock.set_fixed_time(now+timedelta(days=1,minutes=10))
        op("repeat")
        assert rate()==last
        expect(term).to_have_text("다시 확인했어요")
        assert not saved()["daily"]["done"]
        assert saved()["daily"]["ids"]==["ja/"+last]
        loc(".flash-buttons [data-go=lobby]").tap()
        expect(loc(".desk-review b")).to_have_text("다시 볼 단어 2개")
        loc(".desk-review").tap()
        assert last not in [rate("know"),rate("know")]
        assert saved()["daily"]["done"]
        expect(next_cards).to_have_count(0)
        assert page.evaluate(score)==before
        page.goto(base+"?lang=en#flash")
        loc(".flash-head select").select_option("12")
        expect(term).to_have_text("vindicate")
        op("flip")
        shot("c2",".flash-buttons>*,.flash-context summary")
        op("know")
        ready()
        for _ in range(4):
            rate("know")
        expect(next_cards).to_have_text("다음 5장 보기")
        expect(loc("[data-flash=repeat]")).to_have_count(0)
        if base.startswith("http://127.0.0.1") and browser.browser_type.name=="chromium":
            check_other_tab(ctx,page,base)
        loc(".flash-buttons [data-go=lobby]").tap()
        loc("[data-action=nextFlash]").tap()
        expect(loc(".flash-progress")).to_contain_text("6–10")
        assert not errors,errors
        print("CARD_REVIEW_OK",browser.browser_type.name,"N1 and C2, 320x568 and 568x320, 3+2 distinct, reload, explicit repeat, rollover, scores")
    finally:
        ctx.close()


def check_other_tab(ctx,page,base):
    # The rating-free "next" action must not replace a newer copy of the
    # learner's list while its Web Lock is queued behind a second tab.
    holder=ctx.new_page()
    holder.goto(base)
    holder.evaluate("""()=>{navigator.locks.request("malssi-garden-v2",()=>{
        window.locked=true;return new Promise(r=>window.unlock=r);
    })}""")
    wait_until(holder,"window.locked===true")
    page.locator("[data-flash=next]").tap()
    expect(page.locator(".flash-progress")).to_contain_text("6–10")
    holder.evaluate("""()=>{
      const key="malssi-garden-v2",db=JSON.parse(localStorage.getItem(key));
      db.profiles[0].flashCards.en.saved=["en/vindicate"];
      localStorage.setItem(key,JSON.stringify(db));
    }""")
    wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.en.saved[0]==='en/vindicate'")
    holder.evaluate("unlock()")
    wait_until(page,"async ()=>{const q=await navigator.locks.query();return q.held.length+q.pending.length===0}")
    holder.close()
    assert page.evaluate("JSON.parse(localStorage.getItem('malssi-garden-v2')).profiles[0].flashCards.en.saved")==["en/vindicate"]
    expect(page.locator(".flash-finish")).to_be_visible()
    print("CARD_TAB_OK queued next batch preserved newer saved words")


if __name__=="__main__":
    args=[a for a in sys.argv[1:] if a!="--webkit"]
    with serving() as url,sync_playwright() as pw:
        browser=pw.webkit.launch() if "--webkit" in sys.argv else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            verify(browser,args[0] if args else url)
        finally:
            browser.close()
