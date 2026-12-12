"""Exercise the released vocabulary rounds in a disposable mobile learner profile."""
import sys
from datetime import datetime, timezone, timedelta
from playwright.sync_api import sync_playwright, expect
from browser import BROWSER_CHANNEL, serving

def verify(browser, base):
    ctx=browser.new_context(viewport={"width":360,"height":800},reduced_motion="reduce")
    ctx.add_init_script("""window.gradedSpeech=[];
      Object.defineProperty(window,'speechSynthesis',{value:{
        cancel(){},getVoices(){return []},speak(utterance){window.gradedSpeech.push(utterance.text)}
      }});""")
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))
    now=datetime(2026,12,12,5,tzinfo=timezone.utc)
    page.clock.set_fixed_time(now)
    page.goto(base+"?lang=ko#home")
    page.locator('[data-go="graded"]:visible').first.click()
    select=page.locator("#graded-level")
    expect(select).to_be_visible()
    def click(op):
        previous=page.evaluate('localStorage.getItem("malssi-garden-v2")')
        page.locator(f'[data-graded="{op}"]:visible').first.click()
        page.wait_for_function('previous=>localStorage.getItem("malssi-garden-v2")!==previous',arg=previous)
    def state():
        return page.evaluate("""() => {
          const db=JSON.parse(localStorage.getItem("malssi-garden-v2"));
          const p=db.profiles.find(p=>p.id===db.active);
          const r=GradedVocab.current(p,p.studyLang);
          return {phase:r.phase,pos:r.pos,taught:r.taught,level:GradedVocab.levelFor(p,p.studyLang),
            answer:r.queue[r.pos],done:r.phase==="done",score:p.answered};
        }""")
    click("start"); click("next")
    before=state()
    page.reload(); expect(page.locator(".graded-step")).to_be_visible()
    assert state()==before
    # A different language has an independent selected tier and unfinished round.
    page.locator('[data-lang="ja"]:visible').first.click()
    select.select_option("4")
    click("start"); expect(page.locator("[data-graded-focus]")).to_be_visible()
    assert state()["level"]==4
    page.locator('[data-lang="ko"]:visible').first.click()
    expect(page.locator(".graded-step")).to_be_visible()
    assert state()==before
    for _ in range(4): click("next")
    expect(page.locator(".graded-emoji")).to_have_count(4)
    assert page.evaluate('gradedSpeech.some(s=>s.includes("그림을 골라요"))')
    click("hint")
    expect(page.locator(".graded-clue .graded-picture")).to_be_visible()
    page.locator('[data-graded="answer"][data-value=""]').click()
    click("next")
    for _ in range(5):
        expect(page.locator(".graded-emoji")).to_have_count(4)
        correct=state()["answer"]
        page.locator('[data-graded="answer"]').evaluate_all("(els,id)=>els.find(e=>e.dataset.value===id).click()",correct)
        expect(page.locator(".graded-feedback")).to_contain_text("맞혔어요")
        click("next")
    expect(page.locator(".graded-recap li")).to_have_count(5)
    assert state()["score"]==5
    page.clock.set_fixed_time(now+timedelta(days=1,seconds=1))
    click("start")
    expect(page.locator(".graded-emoji")).to_have_count(4)
    assert state()["phase"]=="ask"
    page.locator('[data-lang="en"]:visible').first.click()
    select.select_option("12") # C2 source-matched extension.
    click("start")
    for _ in range(5): click("next")
    page.locator(".graded-write summary").click()
    correct=state()["answer"].split("/",1)[1]
    page.locator("#graded-input").fill(correct)
    page.locator("#graded-answer button").click()
    expect(page.locator(".graded-feedback")).to_contain_text("맞혔어요")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    snapshot=page.evaluate("studyCloudLocal.snapshot()")
    assert snapshot["profiles"][0]["gradedVocab"]["runs"]["en12"]["phase"]=="feedback"
    assert page.evaluate("async saved=>(await studyCloudLocal.restore(saved)).ok",snapshot)
    page.goto(base+"?lang=en#graded")
    expect(page.locator(".graded-feedback")).to_contain_text("맞혔어요")
    if not base.startswith("file:"):
        page.evaluate("navigator.serviceWorker.ready")
        page.wait_for_function("!!navigator.serviceWorker.controller")
        ctx.set_offline(True)
        page.reload()
        expect(page.locator(".graded-feedback")).to_contain_text("맞혔어요")
        page.locator('[data-lang="ja"]:visible').first.click()
        expect(page.locator("#graded-level")).to_have_value("4")
    assert not errors,errors
    ctx.close()

if __name__=="__main__":
    with serving() as local,sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser,sys.argv[1] if len(sys.argv)>1 else local)
        browser.close()
    print("GRADED_BROWSER_OK mobile, reload, language switch, pictures, missed-word retry, next-day review, typed C2 answer")
