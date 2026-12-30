"""Exercise first-word failure and manual replay in a disposable Korean learner profile."""
from datetime import datetime, timedelta, timezone
import sys
from browser import BROWSER_CHANNEL, ROOT, KEY, expect, serving, sync_playwright, wait_until


def verify(browser, base):
    ctx=browser.new_context(viewport={"width":320,"height":568},is_mobile=True,has_touch=True,
        reduced_motion="reduce",timezone_id="Asia/Seoul",service_workers="block")
    # Force the media path to fail. The independent device voice can succeed,
    # reject only the instruction, fail entirely, or finish late on a different card.
    ctx.add_init_script("""window.voiceMode='off'; window.calls=[]; window.pendingVoice=null;
      HTMLMediaElement.prototype.play=()=>Promise.reject(new Error('no playback'));
      for(const k of ['AudioContext','webkitAudioContext'])
        Object.defineProperty(window,k,{value:undefined,configurable:true});
      window.SpeechSynthesisUtterance ??= class {constructor(text){this.text=text;}};
      Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
        cancel(){}, getVoices(){return []}, speak(u){
          calls.push(u.text);
          if(voiceMode==='late') {window.pendingVoice=u;return;}
          if(voiceMode==='off'||(voiceMode==='instruction'&&u.text.includes('골라요')))
            u.onerror?.({error:'voice-unavailable'});
          else u.onend?.();
        }
      }});""")
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    now=datetime(2026,12,15,1,0,tzinfo=timezone.utc)
    page.clock.set_fixed_time(now)
    out=ROOT/"output"/("silent-webkit" if browser.browser_type.name=="webkit" else
        "silent-live" if base.startswith("https:") else "silent-file" if base.startswith("file:") else "silent-web")
    out.mkdir(parents=True,exist_ok=True)
    loc=page.locator
    def op(action):
        return loc(f'[data-graded="{action}"]')
    def state():
        return page.evaluate("""k=>{const db=JSON.parse(localStorage.getItem(k));
          const p=db.profiles.find(p=>p.id===db.active);
          const v=p.gradedVocab, r=v.runs.ko0;
          return {correct:p.correct,answered:p.answered,cards:v.cards,phase:r.phase,
            hint:!!r.hint,missed:r.missed,recalled:r.recalled||[],input:r.errors,queue:r.queue,
            current:r.queue[r.pos],pos:r.pos}}""",KEY)
    def answer():
        expect(loc(".graded-phase-ask")).to_be_visible()
        loc(f'.graded-emoji[data-value="{state()["current"]}"]').tap()
        expect(loc(".graded-feedback")).to_be_visible()
    def shot(name,controls):
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),name
        assert loc(controls).evaluate_all("""els=>els.length>0 && els.every(e=>{
          const r=e.getBoundingClientRect();
          return r.height>=44 && r.width>=44 && r.top>=0 && r.bottom<=innerHeight &&
            e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })"""),name
        page.screenshot(path=out/(name+".png"))
    def home():
        loc(".wordmark").click()
        expect(loc("#trial-round .primary")).to_be_visible()
    def voice(mode):
        page.evaluate("m=>{voiceMode=m;calls=[]}",mode)
    try:
        page.goto(base+"?lang=ko")
        loc("#trial-round .primary").click()
        expect(loc(".graded-phase-teach")).to_be_visible(timeout=18000)
        page.evaluate("document.fonts.ready")
        for index in range(3):
            status=loc("[data-young-status]")
            listen=loc(".word-listen")
            expect(status).to_have_text("소리가 안 나요. 그림으로 계속해요.")
            expect(loc(".young-voice-note")).to_be_in_viewport(ratio=1)
            expect(listen).to_be_enabled()
            expect(op("auto")).to_have_text("자동 읽기 끄기")
            expect(op("auto")).to_have_attribute("aria-pressed","true")
            assert status.bounding_box()["y"] < loc(".graded-meaning").bounding_box()["y"]
            def same_emphasis():
                return page.evaluate("""()=>{
                  const bg=s=>getComputedStyle(document.querySelector(s)).backgroundColor;
                  return bg('.word-listen')===bg('[data-graded=next]');
                }""")
            assert not same_emphasis(), "Failed audio still competes with the next word"
            shot("teach-320" if index==0 else f"teach-{index+1}-320", ".graded-phase-teach button")
            if index==0:
                saved=state()
                voice("ok")
                listen.tap()
                wait_until(page,"calls.includes('사과')")
                expect(status).to_be_empty()
                assert same_emphasis() and state()==saved
                voice("off")
                op("example").tap()
                expect(status).to_contain_text("예문 소리")
                assert same_emphasis() and state()==saved
                listen.tap()
                expect(status).to_contain_text("그림으로 계속해요")
                assert not same_emphasis() and state()==saved
            op("next").tap()
        expect(loc(".young-match")).to_contain_text("사과")
        expect(loc("[data-young-status]")).to_contain_text("그림")
        expect(loc(".graded-prompt")).to_have_text("같은 그림을 찾아요.")
        assert state()["hint"] and state()["answered"]==0
        controls='.young-replay,.graded-emoji,.graded-skip'
        for w,h in [(320,568),(360,740),(390,844)]:
            page.set_viewport_size(dict(width=w,height=h))
            shot(f"match-{w}",controls)
        page.set_viewport_size(dict(width=320,height=568))
        page.reload()
        expect(loc(".young-match")).to_contain_text("사과")
        voice("ok")
        op("sound").tap()
        wait_until(page,"calls.includes('사과')")
        assert state()["hint"] and state()["correct"]==0
        voice("off")
        answer()
        expect(loc(".graded-feedback")).to_contain_text("그림을 보고")
        expect(loc("[data-young-status]")).to_contain_text("소리")
        shot("feedback-320",'[data-graded="next"]')
        s=state()
        assert s["correct"]==0 and s["answered"]==1 and s["missed"]==["ko/사과"]
        assert not s["input"] and s["cards"]["ko/사과"][0]==0
        # Hearing the noun succeeds. Failure of the optional instruction is not a hint.
        voice("instruction")
        op("next").tap()
        wait_until(page,"calls.includes('그림을 골라요.')")
        assert page.evaluate("calls")==["바나나","그림을 골라요."]
        assert not state()["hint"]
        expect(loc(".young-match")).to_have_count(0)
        expect(loc(".graded-prompt")).to_have_text("듣고 그림을 찾아요.")
        shot("listen-320",controls+',.young-hint')
        home()
        voice("ok")
        loc("#trial-round .primary").click()
        wait_until(page,"calls.includes('바나나')")
        assert not state()["hint"]
        op("auto").tap()
        expect(op("auto")).to_have_attribute("aria-pressed","false")
        expect(op("auto")).to_have_text("자동 읽기 켜기")
        home()
        voice("ok")
        loc("#trial-round .primary").click()
        expect(loc(".young-replay")).to_be_visible()
        assert not page.evaluate("calls")
        expect(loc(".graded-emoji").first).to_be_disabled()
        expect(loc(".graded-prompt")).to_have_text("듣기를 눌러요.")
        page.reload()
        expect(loc(".graded-emoji").first).to_be_disabled()
        voice("ok")
        op("sound").tap()
        wait_until(page,"calls.includes('바나나')")
        expect(loc(".graded-prompt")).to_have_text("듣고 그림을 찾아요.")
        answer()
        assert state()["correct"]==1
        op("next").tap()
        expect(loc(".young-replay")).to_be_visible()
        voice("late")
        op("sound").tap()
        wait_until(page,"!!window.pendingVoice")
        # Tapping the right tile while the device hasn't started must not count.
        expect(loc(".graded-emoji").first).to_be_disabled()
        expect(op("hint")).to_be_enabled()
        loc('.graded-emoji[data-value="ko/포도"]').evaluate("b=>b.click()")
        assert state()["answered"]==2 and state()["phase"]=="ask"
        page.evaluate("pendingVoice.onstart()")
        expect(loc(".graded-emoji").first).to_be_enabled()
        # A true mix-up still needs a retry. The earlier silent match doesn't.
        loc('.graded-emoji[data-value="ko/바나나"]').tap()
        expect(loc(".graded-feedback")).to_be_visible()
        op("next").tap()
        expect(loc(".graded-phase-ask")).to_be_visible()
        page.evaluate("pendingVoice.onerror({error:'voice-unavailable'})")
        assert state()["current"]=="ko/포도" and not state()["hint"]
        expect(loc(".graded-step")).to_contain_text("1 / 1")
        voice("ok")
        op("hint").tap()
        expect(loc(".young-match")).to_contain_text("포도")
        assert not page.evaluate("calls")
        op("sound").tap()
        wait_until(page,"calls.includes('포도')")
        answer()
        op("next").tap()
        expect(loc(".young-result")).to_be_visible()
        expect(loc(".round-mistakes article")).to_have_count(1)
        result=state()
        assert result["correct"]==1 and result["answered"]==3 and not result["recalled"]
        assert result["cards"]["ko/사과"]==s["cards"]["ko/사과"]
        # Optional practice must also work without audio. A match is not a listening score.
        voice("off")
        loc(".round-mistakes>summary").click()
        loc(".corrections [data-redo=start]").click()
        expect(loc("[data-pick-redo]").first).to_be_disabled()
        loc(".redo-help [data-hear]").tap()
        expect(loc(".redo-sample")).to_contain_text("포도")
        expect(loc(".redo-help [data-show-picture]")).to_have_count(0)
        expect(loc(".redo-sample svg.picnic-picture")).to_be_visible()
        shot("optional-match-320",".redo-choices button,.redo-help button")
        loc('[data-pick-redo][aria-label="포도"]').tap()
        expect(loc("[data-redo=next]")).to_have_count(0)
        expect(loc(".corrections h3")).to_have_text("그림을 보고 찾았어요!")
        expect(loc(".redo-picture")).to_contain_text("포도")
        loc("[data-redo=back]").tap()
        expect(loc(".corrections input:checked")).to_have_count(0)
        expect(loc(".corrections [data-redo=start]")).to_be_hidden()
        loc(".round-mistakes>summary").click()
        assert state()==result
        home()
        page.clock.set_fixed_time(now+timedelta(days=1,seconds=2))
        page.reload()
        voice("ok")
        expect(loc("#lobby-title")).to_contain_text("헷갈렸던 1개")
        loc("#trial-round .primary").click()
        expect(loc(".young-replay")).to_be_visible()
        assert not state()["hint"] and not page.evaluate("calls")
        op("auto").tap()
        expect(op("auto")).to_have_attribute("aria-pressed","true")
        home()
        voice("ok")
        loc("#trial-round .primary").click()
        wait_until(page,"calls.includes('사과')")
        assert state()["answered"]==3 and state()["current"]=="ko/사과"
        home()
        voice("off")
        loc("#trial-round .primary").click()
        for i in range(3):
            expect(loc(".young-match")).to_be_visible()
            assert state()["hint"] and state()["pos"]==i
            answer()
            if i==2:
                expect(op("next")).to_have_text("한 판 마치기")
            op("next").tap()
        expect(loc(".young-result h2")).to_have_text("그림으로 3개 찾았어요!")
        expect(loc(".round-mistakes")).to_have_count(0)
        result_controls=".graded-exits .button,.picture-replay button"
        shot("finish-320",result_controls)
        op("recap-sound").first.tap()
        expect(loc("[data-young-status]")).to_contain_text("‘사과’ 그림")
        shot("finish-failure-320",result_controls)
        voice("ok")
        op("recap-sound").first.tap()
        wait_until(page,"calls.includes('사과')")
        expect(loc("[data-young-status]")).to_have_text("")
        page.reload()
        expect(loc(".young-result h2")).to_have_text("그림으로 3개 찾았어요!")
        last=state()
        assert last["answered"]==6 and last["correct"]==1 and last["phase"]=="done"
        assert not last["recalled"] and not last["input"] and len(last["missed"])==3
        assert all(v[0]==0 and v[1]>now.timestamp()*1000+86400000 for v in last["cards"].values())
        expect(loc(".graded-recap")).to_contain_text("소리 대신 그림으로 찾음")
        home()
        page.clock.set_fixed_time(now+timedelta(days=2,seconds=4))
        page.reload()
        expect(loc("#lobby-title")).to_contain_text("배운 낱말 2개")
        expect(loc("#trial-round .primary")).to_contain_text("복습 2 · 새 낱말 1")
        voice("ok")
        loc("#trial-round .primary").click()
        expect(loc(".graded-step")).to_contain_text("새 낱말 1 / 1")
        assert state()["phase"]=="teach" and state()["answered"]==6
        assert len(set(state()["queue"])-last["cards"].keys())==1
        voice("late")
        op("next").tap()
        expect(loc(".graded-emoji").first).to_be_disabled()
        expect(loc(".young-match")).to_be_visible(timeout=8500)
        assert state()["hint"]
        page.evaluate("pendingVoice.onend()")
        assert state()["hint"] and state()["answered"]==6
        # A stalled instruction must not block the noun on the feedback card.
        voice("late")
        answer()
        wait_until(page,"calls.includes('사과')",timeout=10)
        voice("ok")
        op("next").tap()
        for _ in range(2):
            answer()
            expect(loc(".graded-feedback")).to_contain_text("맞혔어요")
            expect(loc(".graded-feedback")).not_to_contain_text("지난번엔")
            op("next").tap()
        expect(loc(".young-result")).to_be_visible()
        expect(loc(".memory-win")).to_have_count(0)
        assert state()["correct"]==3 and state()["answered"]==9
        assert not errors,errors
        print("SILENT_KO_OK",browser.browser_type.name,"fallback, guided score, manual replay, stale event, auto preference, next day")
    finally:
        ctx.close()


if __name__=="__main__":
    args=[a for a in sys.argv[1:] if a!="--webkit"]
    with serving() as url,sync_playwright() as pw:
        browser=pw.webkit.launch() if "--webkit" in sys.argv else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            verify(browser,args[0] if args else url)
        finally:
            browser.close()
