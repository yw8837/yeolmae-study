"""Travel from a guided sign to a new location, using an isolated browser."""
from datetime import datetime, timedelta, timezone
import sys
from browser import BROWSER_CHANNEL, KEY, ROOT, choose_language, expect, serving, sync_playwright, wait_until


def verify(browser, target):
    ctx=browser.new_context(viewport=dict(width=320,height=568), has_touch=True,
        is_mobile=True, reduced_motion="reduce", service_workers="block", timezone_id="Asia/Seoul")
    ctx.add_init_script("""window.spoken=[];
        Object.defineProperty(window,'speechSynthesis',{value:{
            cancel(){},getVoices(){return []},speak(u){
              spoken.push([u.text,u.lang,u.rate]);
              if(window.failSpeech) u.onerror?.({error:'voice-unavailable'});
              else u.onend?.();
            }
        }});""")
    page=ctx.new_page()
    page.set_default_timeout(8000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("dialog",lambda d:d.accept())
    now=datetime(2026,12,15,9,tzinfo=timezone.utc)
    page.clock.set_fixed_time(now)
    page.goto(target,timeout=45000)
    out=ROOT/"output"/("signs-portable" if target.startswith("file:") else
        "signs-live" if target.startswith("https:") else "signs-local")
    out.mkdir(parents=True,exist_ok=True)
    find=page.locator
    trigger=find('.desk-start [data-mini="signs"]')
    act=lambda action:find(f'[data-sign="{action}"]')
    def profile():
        return page.evaluate("""k=>{
          const db=JSON.parse(localStorage.getItem(k));
          return db.profiles.find(p=>p.id===db.active);
        }""",KEY)
    def stable(p):
        return {k:v for k,v in p.items() if k not in ("days","signTrips")}
    def fit(name):
        page.screenshot(path=out/(name+".png"))
        assert find(".signs-root").evaluate("r=>r.scrollWidth<=r.clientWidth+1"),name
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),name
        assert find(".signs-root button:visible").evaluate_all(
            "items=>items.every(el=>el.getBoundingClientRect().height>=44)"),name
    def close():
        page.keyboard.press("Escape")
        expect(trigger).to_be_focused()
    def answer(text):
        page.get_by_role("button",name=text).click()
        expect(find(".signs-note")).to_be_visible()

    choose_language(page,"ja")
    for level in (9,8,7,6,5,4,3,2,1,0):
        page.select_option("#desk-level",str(level))
        wait_until(page,"level=>GradedVocab.levelFor(studyCloudLocal.snapshot().profiles[0],'ja')===level",arg=level)
        expect(trigger).to_be_visible()
        before=profile()
        trigger.click()
        expect(find(".signs-title")).to_be_focused()
        expect(find(".signs-top")).to_contain_text(f"N{5-level%5}")
        expect(act("pick-answer")).to_have_count(0)
        if level==4:
            fit("n1-guide")
            act("read").click()
            expect(find(".signs-word")).to_contain_text("にかぎり")
            fit("n1-explain")
            act("try").click()
            fit("n1-quiz")
            for w,h in [(390,844),(768,1024),(1280,800)]:
                page.set_viewport_size(dict(width=w,height=h))
                fit(f"n1-{w}")
            page.set_viewport_size(dict(width=320,height=568))
        close()
        assert before==profile()
    before=profile()
    trigger.click()
    fit("n5-guide")
    act("listen").click()
    spoken=page.evaluate("spoken.at(-1)")
    assert spoken[:2]==["出口は右です。トイレは左です。","ja-JP"] and abs(spoken[2]-.84)<.001,spoken
    page.evaluate("window.failSpeech=true")
    act("listen").click()
    expect(find(".signs-error")).to_contain_text("소리")
    act("read").click()
    expect(find(".signs-hint")).to_contain_text("みぎ")
    expect(find(".signs-basics b")).to_have_text(["出口","左","右"])
    expect(find(".signs-notice mark")).to_have_count(0)
    page.evaluate("window.failSpeech=false")
    page.get_by_role("button",name="左 ひだり 왼쪽 듣기").click()
    assert page.evaluate("spoken.at(-1).slice(0,2)")==["ひだり","ja-JP"]
    expect(find(".signs-notice mark")).to_have_text("左")
    expect(find(".signs-basics .chosen b")).to_have_text("左")
    expect(act("try")).to_be_in_viewport(ratio=1)
    assert find(".signs-notice p").inner_text().splitlines()==["出口は右です。","トイレは左です。"]
    fit("n5-explain")
    act("try").click()
    expect(find(".signs-notice")).to_contain_text("出口は左")
    expect(find(".signs-notice mark")).to_have_count(0)
    expect(find(".signs-hint")).to_have_count(0)
    expect(act("pick-answer")).to_have_count(3)
    expect(act("pick-answer").last).to_be_in_viewport(ratio=1)
    fit("n5-quiz")
    page.get_by_role("button",name="오른쪽으로 간다").click()
    expect(find(".signs-why")).to_contain_text("왼쪽")
    expect(find(".signs-answer:disabled")).to_have_count(1)
    fit("n5-miss")
    assert before==profile()
    answer("왼쪽으로 간다")
    expect(find(".signs-title")).to_contain_text("다시 읽고")
    expect(act("more")).to_have_text("다음 여행지 · 빵집")
    fit("n5-arrival")
    after=profile()
    assert stable(before)==stable(after)
    assert after["signTrips"]=={"0":dict(day="2026-12-15",help=True,review=False)},after.get("signTrips")
    act("more").click()
    act("read").click()
    act("try").click()
    act("hint").click()
    expect(find(".signs-word")).to_be_visible()
    answer("오전 10시에 간다")
    expect(find(".signs-title")).to_contain_text("도움을")
    close()
    both=profile()
    assert len(both["signTrips"])==2 and both["signTrips"]["1"]["help"]
    assert both["days"]==["2026-12-15"] and stable(before)==stable(both)
    trigger.click()
    find(".signs-picker summary").click()
    find('[data-sign="pick"][data-id="0"]').click()
    act("read").click()
    act("try").click()
    answer("왼쪽으로 간다")
    close()
    assert both==profile(),"Replay erased first attempt or added a duplicate stamp"
    page.clock.set_fixed_time(now+timedelta(days=1))
    page.reload()
    expect(trigger).to_contain_text("복습")
    trigger.click()
    expect(find(".signs-place")).to_contain_text("버스 터미널")
    expect(act("read")).to_have_count(0)
    expect(find(".signs-hint")).to_have_count(0)
    page.evaluate("document.documentElement.dataset.theme='dark'")
    fit("n5-recall")
    answer("오른쪽으로 간다")
    expect(find(".signs-title")).to_contain_text("한 번에")
    close()
    reviewed=profile()
    assert reviewed["signTrips"]["0"]==dict(day="2026-12-16",help=False,review=True)
    assert reviewed["days"]==["2026-12-15","2026-12-16"]
    assert reviewed["signTrips"]["1"]==both["signTrips"]["1"]
    assert stable(before)==stable(reviewed)
    trigger.click()
    expect(find(".signs-top")).to_contain_text("복습")
    page.evaluate("""key=>{
        const save=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
          if(k===key && !window.recover) throw new DOMException("Full","QuotaExceededError");
          return save.call(this,k,v);
        };
    }""",KEY)
    find('[data-sign="pick-answer"][data-id="0"]').click()
    expect(find(".signs-note")).to_contain_text("저장하지 못했어요")
    assert reviewed==profile()
    assert page.evaluate("studyCloudLocal.snapshot().profiles[0].signTrips")==reviewed["signTrips"]
    page.evaluate("window.recover=true")
    act("save").click()
    expect(act("save")).to_have_count(0)
    assert profile()["signTrips"]["1"]["review"]
    close()
    # A helped attempt cannot become an unaided one by closing and returning.
    trigger.click()
    act("read").click()
    act("try").click()
    act("hint").click()
    close()
    trigger.click()
    act("read").click()
    act("try").click()
    answer("3층으로 간다")
    expect(find(".signs-title")).to_contain_text("도움을")
    assert profile()["signTrips"]["2"]["help"]
    find(".signs-picker summary").click()
    find('[data-sign="pick"][data-id="2"]').click()
    act("read").click()
    act("try").click()
    page.clock.set_fixed_time(now+timedelta(days=1,hours=7))
    answer("3층으로 간다")
    expect(act("save")).to_have_count(0)
    close()
    assert profile()["days"][-1]=="2026-12-17"
    assert profile()["signTrips"]["2"]==dict(day="2026-12-16",help=True,review=False)
    trigger.click()
    expect(find(".signs-place")).to_contain_text("시장 건물")
    answer("2층으로 간다")
    close()
    assert not errors, errors
    ctx.close()
    print("SIGNS_OK",target,"10 levels, wrong choice, audio failure, hints, replay, 2-day retrieval, save rollback and retry")


if __name__=="__main__":
    with serving() as local, sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser,sys.argv[1] if len(sys.argv)>1 else local)
        browser.close()
