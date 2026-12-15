"""Observe the first tap and first card with specific resources held at a local server."""
import sys
from functools import partial
from threading import Event, Thread

from browser import BROWSER_CHANNEL, QuietHandler, ROOT, StudyServer, expect, sync_playwright, wait_until

SITE=ROOT/"site"
OUT=ROOT/"output"/("first-load-webkit" if "--webkit" in sys.argv else "first-load")
PROFILE="studyCloudLocal.snapshot().profiles[0]"


class SlowFiles(QuietHandler):
    def do_GET(self):
        path=self.path.partition("?")[0]
        gate=self.server.delay.get(path)
        if gate:
            self.server.calls.append(path)
            gate.wait(20)
        try:
            if path in self.server.denied:
                self.send_error(503)
            else:
                super().do_GET()
        except (BrokenPipeError,ConnectionError):
            # A learner can leave the lesson while a clip is still in transit.
            pass

    def end_headers(self):
        # A deliberate 503 must reach the extension loader even after a previous success.
        if self.path.startswith("/graded-"):
            self.send_header("Cache-Control","no-store")
        super().end_headers()

    def send_response(self,code,message=None):
        if self.headers.get("Referer","").endswith("/sw.js"):
            self.server.installs.append((self.path,code))
        super().send_response(code,message)


def fresh(browser,worker=False):
    return browser.new_context(viewport={"width":320,"height":568},is_mobile=True,has_touch=True,
        reduced_motion="reduce",service_workers="allow" if worker else "block")


def shot(page,name):
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.screenshot(path=OUT/(name+".png"))


def delayed_sound(browser,srv,url,action):
    ctx=fresh(browser)
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.add_init_script("""window.attempts=[];window.buffers=0;window.heard=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          attempts.push(this);
          this.addEventListener('playing',()=>heard.push(this.src.split('/').pop()));
          return play.call(this);
        };
        const start=AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start=function(...args){buffers++;return start.apply(this,args)}""")
    if action=="decode":
        # Deterministic timing boundary. Run the first watchdog when the real MP3
        # finishes downloading but before Chromium emits 'playing'. Do not mock
        # play(), the media state, the current time or completion of the clip.
        page.add_init_script("""const schedule=window.setTimeout;
            window.setTimeout=function(fn,delay,...args){
              if(delay!==1600 || fn.name!=="check") return schedule(fn,delay,...args);
              document.addEventListener('watchDecoder',()=>{
                const audio=attempts[0];
                window.decodeBoundary=!audio.paused && audio.networkState===audio.NETWORK_IDLE && !heard.length;
                fn();
              },{once:true});
              return 0;
            };""")
    korean=action=="quiz"
    clip="/jamo/ae30-c5ed.mp3" if korean else "/alphabet/letter-A.mp3"
    gate=srv.delay[clip]=Event()
    srv.calls.clear()
    try:
        page.goto(url+("?lang=ko" if korean else "?lang=en")+"#basics")
        box=page.locator("study-letters" if korean else ".alphabet-demo")
        btn=box.locator('[data-sound="기역"]' if korean else '[data-sound="A"]')
        msg=box.locator("[data-letter-status]")
        cta=page.locator("[data-foundation-try]").first
        top=cta.bounding_box()["y"]
        btn.tap()
        expect(msg).to_have_text("소리 준비 중")
        expect(btn).to_have_attribute("aria-busy","true")
        assert not btn.evaluate("b=>b.classList.contains('playing')")
        if action=="decode":
            page.evaluate("""() => {
                attempts[0].addEventListener("suspend",()=>{
                  document.dispatchEvent(new Event('watchDecoder'));
                },{once:true});
            }""")
            gate.set()
            wait_until(page,"!!window.decodeBoundary")
            wait_until(page,"attempts[0].ended || buffers")
            assert page.evaluate("attempts[0].ended && heard.join()==='letter-A.mp3' && !buffers")
        elif action=="repeat":
            shot(page,"wait")
            btn.tap()
            # Cross the old 1.6s decoder timeout without releasing the MP3.
            page.wait_for_timeout(1850)
            assert page.evaluate("attempts.length===1&&!attempts[0].paused&&!heard.length&&!buffers")
            assert srv.calls==[clip],srv.calls
            assert abs(cta.bounding_box()["y"]-top)<1
            gate.set()
            wait_until(page,"attempts[0].currentTime>0")
            expect(msg).to_be_empty()
            assert btn.evaluate("b=>b.classList.contains('playing')&&!b.hasAttribute('aria-busy')")
            shot(page,"played")
            wait_until(page,"attempts[0].ended")
            assert page.evaluate("heard.length===1&&!buffers")
        elif action=="switch":
            apple=box.locator('[data-sound="apple"]')
            apple.tap()
            wait_until(page,"attempts[1]?.currentTime>0")
            gate.set()
            # A stale rejection callback cannot steal the active label.
            page.evaluate("attempts[0].onerror()")
            assert apple.evaluate("b=>b.classList.contains('playing')")
            wait_until(page,"attempts[1].ended")
            assert page.evaluate("heard.join()==='apple.mp3'&&attempts[0].paused&&!buffers")
            expect(msg).to_be_empty()
        elif action=="quiz":
            box.locator("[data-recall=forward]").tap()
            gate.set()
            expect(box.locator(".letter-test")).to_be_visible()
            wait_until(page,"attempts[0].paused")
            assert page.evaluate("!heard.length&&!buffers")
        else:
            expect(msg).to_contain_text("다시 눌러",timeout=12500)
            assert btn.evaluate("b=>!b.hasAttribute('aria-busy')&&!b.disabled")
            assert page.evaluate("attempts[0].paused&&!heard.length&&!buffers")
            shot(page,"failed")
            assert abs(cta.bounding_box()["y"]-top)<1
            gate.set()
            btn.tap()
            wait_until(page,"attempts[1]?.ended")
            assert page.evaluate("heard.join()==='letter-A.mp3'&&!buffers")
            expect(msg).to_be_empty()
        assert not errors,errors
        print("FIRST_SOUND_OK",action,flush=True)
    finally:
        gate.set()
        srv.delay.clear()
        ctx.close()


def first_cards(browser,srv,url,lang):
    ctx=fresh(browser)
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    ref="/graded-ref-"+lang+".js"
    gate=srv.delay[ref]=Event()
    srv.calls.clear()
    deck=page.locator(".flash-head select")
    title=page.locator(".flash-sheet h2")
    state=PROFILE+".flashCards."+lang
    core={"ja":"4","en":"0","ko":"0"}[lang]
    extra={"ja":"9","en":"12","ko":"9"}[lang]
    def level(n):
        deck.select_option(n)
        expect(deck).to_have_value(n)
    def again():
        page.locator("[data-flash=flip]").tap()
        page.locator("[data-flash=again]").tap()
        expect(deck).to_be_enabled()
        wait_until(page,"!sessionStorage.getItem('malssi-flash-pending')")
    try:
        page.goto(url+"?lang="+lang+"#flash",wait_until="domcontentloaded")
        expect(title).to_be_visible()
        level(core)
        expect(title).to_be_visible()
        expect(deck).to_be_enabled()
        if lang=="ja":
            expect(title).to_have_text("趣旨")
            shot(page,"n1")
        word=title.inner_text()
        assert srv.calls==[]
        level(extra)
        expect(page.locator(".flash-room [role=status]")).to_contain_text("여는 중")
        expect(deck).to_be_enabled()
        if lang=="ja":shot(page,"more")
        # Change our mind while the extension is still loading.
        level(core)
        expect(title).to_have_text(word)
        gate.set()
        wait_until(page,"l=>GradedVocab.ready(l)",arg=lang)
        expect(title).to_have_text(word)
        expect(deck).to_have_value(core)
        assert srv.calls==[ref]
        level(extra)
        expect(deck).to_be_enabled()
        extra_word=title.inner_text()
        assert extra_word!=word
        again()
        saved=page.evaluate(state+".saved[0]")
        assert saved.endswith("/"+extra_word)
        level(core)
        expect(deck).to_be_enabled()
        wait_until(page,state+".level==="+core)
        srv.denied.add(ref)
        page.reload(wait_until="domcontentloaded")
        expect(title).to_have_text(word)
        again()
        both=page.evaluate(state+".saved")
        assert both==[saved,lang+"/"+word],both
        assert not page.evaluate("l=>GradedVocab.ready(l)",lang)
        # Broken extension access cannot rewrite the last usable selection.
        level(extra)
        expect(page.locator(".flash-room [role=status]")).to_contain_text("열지 못했어요")
        if lang=="ja":shot(page,"retry")
        assert page.evaluate(state+".level")==int(core)
        assert page.evaluate(state+".saved")==both
        level(core)
        expect(title).not_to_have_text(word)
        page.locator(".flash-room footer [data-go=marked]").tap()
        retry=page.locator(".flash-room .button.secondary")
        expect(retry).to_have_text("다시 열기")
        assert page.evaluate(state+".saved")==both
        srv.denied.clear()
        retry.tap()
        expect(title).to_have_text(extra_word)
        expect(page.locator(".flash-progress")).to_contain_text("0 / 2")
        assert page.evaluate(state+".saved")==both
        # Completing the extension first drops it from saved. The completed
        # queue still needs the word for its two-card game after a reload.
        for pos,action in enumerate(("know","again"),start=1):
            page.locator("[data-flash=flip]").tap()
            page.locator(f"[data-flash={action}]").tap()
            wait_until(page,state+".practice.pos==="+str(pos)+" && !sessionStorage.getItem('malssi-flash-pending')")
        result=page.locator(".flash-sheet>h2")
        expect(result).to_contain_text("복습 2장 완료")
        after=page.evaluate(state)
        assert after["saved"]==[lang+"/"+word] and after["practice"]["queue"]==both
        srv.denied.add(ref)
        page.reload(wait_until="domcontentloaded")
        expect(retry).to_have_text("다시 열기")
        assert page.evaluate(state)==after
        srv.denied.clear()
        retry.tap()
        expect(result).to_contain_text("복습 2장 완료")
        expect(page.locator(".flash-sheet [data-harvest]")).to_be_visible()
        assert page.evaluate(state)==after
        assert page.evaluate(PROFILE+".answered===0")
        assert not errors,errors
        print("FIRST_CARD_OK",browser.browser_type.name,lang,word,extra_word,flush=True)
    finally:
        gate.set()
        srv.delay.clear()
        srv.denied.clear()
        ctx.close()


def core_review(browser,srv,url,lang):
    """Opening a saved core card after a reload must not need an extension."""
    ctx=fresh(browser)
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    ref="/graded-ref-"+lang+".js"
    srv.calls.clear()
    srv.denied.add(ref)
    srv.delay[ref]=Event()
    srv.delay[ref].set()
    title=page.locator(".flash-sheet>h2")
    state=PROFILE+".flashCards."+lang
    try:
        page.goto(url+"?lang="+lang+"#flash",wait_until="domcontentloaded")
        expect(title).to_be_visible()
        word=title.inner_text()
        page.locator("[data-flash=flip]").tap()
        page.locator("[data-flash=again]").tap()
        expect(page.locator(".flash-head select")).to_be_enabled()
        wait_until(page,"!sessionStorage.getItem('malssi-flash-pending')")
        page.locator(".wordmark").tap()
        page.reload(wait_until="domcontentloaded")
        page.locator("[data-go=marked]").tap()
        expect(title).to_have_text(word)
        assert srv.calls==[],srv.calls
        assert page.evaluate(state+".saved")==[lang+"/"+word]
        if lang=="ko":
            wait_until(page,"!!window.youngClips")
        page.locator("[data-flash=flip]").tap()
        page.locator("[data-flash=know]").tap()
        expect(title).to_contain_text("복습 1장 완료")
        wait_until(page,state+".saved.length===0")
        page.reload(wait_until="domcontentloaded")
        expect(title).to_contain_text("복습 1장 완료")
        assert srv.calls==[] and not errors,(srv.calls,errors)
        assert page.evaluate(PROFILE+".answered===0")
        print("CORE_REVIEW_OK",browser.browser_type.name,lang,word,flush=True)
    finally:
        srv.delay.clear()
        srv.denied.clear()
        ctx.close()


def first_round(browser,srv,url,lang):
    """A regular first lesson should not need the reference dictionary."""
    ctx=fresh(browser)
    page=ctx.new_page()
    ref="/graded-ref-"+lang+".js"
    srv.denied.add(ref)
    srv.delay[ref]=Event()
    srv.delay[ref].set()
    srv.calls.clear()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    try:
        page.goto(url+"?lang="+lang)
        level={"ja":"4","en":"0","ko":"0"}[lang]
        page.locator("#desk-level").select_option(level)
        page.locator("#trial-round .primary").tap()
        expect(page.locator(".graded-phase-teach")).to_be_visible()
        assert srv.calls==[]
        expect(page.locator("#graded-level")).to_have_value(level)
        if lang=="ja":expect(page.locator(".graded-term h2")).to_have_text("趣旨")
        if lang=="ko":expect(page.locator(".graded-term h2")).to_have_text("사과")
        # Save the unchanged lesson before asking for an unavailable extension.
        page.locator("[data-graded=next]").first.tap()
        expect(page.locator(".graded-step")).to_contain_text("2 /")
        current=page.locator(".graded-term h2").text_content()
        page.locator(".round-settings > summary").tap()
        extra={"ja":"9","en":"12","ko":"9"}[lang]
        page.locator("#graded-level").select_option(extra)
        expect(page.locator("[data-graded=retry]")).to_be_visible()
        page.locator("#graded-level").select_option(level)
        expect(page.locator(".graded-term h2")).to_have_text(current)
        expect(page.locator(".graded-step")).to_contain_text("2 /")
        page.reload()
        expect(page.locator(".graded-term h2")).to_have_text(current)
        expect(page.locator(".graded-step")).to_contain_text("2 /")
        assert srv.calls==[ref],srv.calls
        srv.denied.clear()
        # Returning to the earlier lesson while the request is pending also
        # keeps its place, even when the late response eventually succeeds.
        gate=srv.delay[ref]
        gate.clear()
        page.locator(".round-settings > summary").tap()
        page.locator("#graded-level").select_option(extra)
        expect(page.locator(".page-graded>p[role=status]")).to_contain_text("열고 있어요")
        if lang=="ja":shot(page,"waiting-round")
        page.locator("#graded-level").select_option(level)
        expect(page.locator(".graded-term h2")).to_have_text(current)
        page.locator(".round-settings > summary").tap()
        gate.set()
        wait_until(page,"l=>GradedVocab.ready(l)",arg=lang)
        expect(page.locator(".graded-term h2")).to_have_text(current)
        expect(page.locator("#graded-level")).to_be_visible()
        page.locator("#graded-level").select_option(extra)
        expect(page.locator(".graded-preview")).to_be_visible()
        expect(page.locator("#graded-level")).to_have_value(extra)
        assert page.evaluate(PROFILE+".answered===0")
        assert not errors,errors
        print("FIRST_ROUND_OK",browser.browser_type.name,lang,current,flush=True)
    finally:
        srv.delay[ref].set()
        srv.denied.clear()
        srv.delay.clear()
        ctx.close()


def change_on_resume(browser,srv,url):
    """A home-page 'next five' choice belongs to one completed level only."""
    ctx=fresh(browser)
    page=ctx.new_page()
    gate=Event()
    try:
        page.goto(url+"?lang=ja#flash")
        deck=page.locator(".flash-head select")
        for level in ("4","0"):
            deck.select_option(level)
            for _ in range(5):
                page.locator("[data-flash=flip]").tap()
                page.locator("[data-flash=know]").tap()
                expect(deck).to_be_enabled()
            expect(page.locator(".flash-finish")).to_be_visible()
        srv.delay["/graded-ja.js"]=gate
        page.goto(url+"?lang=ja")
        page.locator("[data-action=nextFlash]").tap()
        deck.select_option("4")
        expect(deck).to_have_value("4")
        gate.set()
        expect(page.locator(".flash-finish")).to_be_visible()
        expect(deck).to_be_enabled()
        assert page.evaluate(PROFILE+".flashCards.ja['4'].offset===0")
        print("FIRST_RESUME_OK selected N1 kept its completed group")
    finally:
        gate.set()
        srv.delay.clear()
        ctx.close()


def revalidate(browser,srv,url):
    ctx=fresh(browser,worker=True)
    page=ctx.new_page()
    try:
        srv.installs.clear()
        page.goto(url+"?lang=en#basics")
        wait_until(page,"['failed','ready'].includes(StudyOffline.state())",timeout=45)
        assert page.evaluate("StudyOffline.state()")=="ready","Check the worker build and asset hashes."
        assert ("/style.css",304) in srv.installs,srv.installs
        assert ("/letter-bank.js",200) in srv.installs,srv.installs
        ctx.set_offline(True)
        page.reload()
        expect(page.locator(".alphabet-demo")).to_be_visible()
        page.locator('.alphabet-demo [data-sound="A"]').tap()
        expect(page.locator(".alphabet-demo .playing")).to_be_visible()
        print("FIRST_INSTALL_OK",len(srv.installs),"requests,",sum(code==304 for _,code in srv.installs),"revalidated")
    finally:
        ctx.close()


def run():
    OUT.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw,StudyServer(("127.0.0.1",0),partial(SlowFiles,directory=SITE)) as srv:
        srv.delay={}
        srv.denied=set()
        srv.calls=[]
        srv.installs=[]
        thread=Thread(target=srv.serve_forever,daemon=True)
        thread.start()
        url=f"http://127.0.0.1:{srv.server_port}/"
        webkit="--webkit" in sys.argv
        browser=pw.webkit.launch() if webkit else pw.chromium.launch(channel=BROWSER_CHANNEL,args=["--mute-audio"])
        try:
            if not webkit:
                for action in ("repeat","decode","switch","quiz","timeout"):
                    delayed_sound(browser,srv,url,action)
                revalidate(browser,srv,url)
            for lang in ("ja","en","ko"):
                core_review(browser,srv,url,lang)
                first_cards(browser,srv,url,lang)
                first_round(browser,srv,url,lang)
            change_on_resume(browser,srv,url)
        finally:
            browser.close()
            srv.shutdown()
            thread.join(5)


if __name__=="__main__":
    run()
