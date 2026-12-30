"""Observe the first tap and first card with specific resources held at a local server."""
import sys
from datetime import datetime, timedelta, timezone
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
        window.finishedCopies=0;
        AudioBufferSourceNode.prototype.start=function(...args){
          buffers++;
          this.addEventListener('ended',()=>finishedCopies++,{once:true});
          return start.apply(this,args);
        }""")
    if action=="repeat":
        # Control only the page timeouts. A slow screenshot or disk read should
        # not turn the 1.85 s double-tap test into a 3.2 s backup race.
        start=datetime(2026,12,3,3,tzinfo=timezone.utc)
        page.clock.install(time=start)
    if action in ("decode","late-decode"):
        # Deterministic timing boundary. Run the first watchdog when the real MP3
        # finishes downloading but before Chromium emits 'playing'. Do not mock
        # play(), the media state, the current time or completion of the clip.
        page.add_init_script("""const schedule=window.setTimeout;
            window.setTimeout=function(fn,delay,...args){
              if(window.lateDecode && delay===400 && fn.name==="check" && !window.secondCheck){
                window.secondCheck=true;
                fn();
                return 0;
              }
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
    race=action in ("letter-copy","letter-native")
    gate=srv.delay[clip]=TwoTransfers() if race else Event()
    srv.calls.clear()
    try:
        page.goto(url+("?lang=ko" if korean else "?lang=en")+"#basics")
        if action=="repeat":
            page.clock.pause_at(start+timedelta(minutes=3))
        box=page.locator("study-letters" if korean else ".alphabet-demo")
        btn=box.locator('[data-sound="기역"]' if korean else '[data-sound="A"]')
        msg=box.locator("[data-letter-status]")
        cta=page.locator("[data-foundation-try]").first
        top=cta.bounding_box()["y"]
        btn.tap()
        if action=="repeat":
            page.clock.run_for(350)
        expect(msg).to_have_text("소리 준비 중")
        expect(btn).to_have_attribute("aria-busy","true")
        assert not btn.evaluate("b=>b.classList.contains('playing')")
        if action in ("decode","late-decode"):
            # Force two successive checks at the very same *real* decoder
            # boundary. An overloaded device can queue both before "playing".
            page.evaluate("v=>window.lateDecode=v",action=="late-decode")
            page.evaluate("""() => {
                attempts[0].addEventListener("suspend",()=>{
                  document.dispatchEvent(new Event('watchDecoder'));
                },{once:true});
            }""")
            gate.set()
            wait_until(page,"!!window.decodeBoundary")
            if action=="late-decode":
                assert page.evaluate("window.secondCheck")
            wait_until(page,"attempts[0].ended || buffers")
            assert page.evaluate("attempts[0].ended && heard.join()==='letter-A.mp3' && !buffers")
        elif race:
            # Real time, the same two taps and a server that holds both requests.
            btn.tap()
            assert gate.retry_requested.wait(7),srv.calls
            assert page.evaluate("attempts.length===1 && !heard.length && !buffers")
            assert srv.calls==[clip,clip],srv.calls
            if action=="letter-copy":
                gate.second.set()
                wait_until(page,"buffers===1 && attempts[0].paused")
                gate.first.set()
                wait_until(page,"finishedCopies===1")
                assert page.evaluate("!heard.length && buffers===1 && attempts[0].paused")
            else:
                gate.first.set()
                wait_until(page,"heard.length===1 && attempts[0].currentTime>0")
                gate.second.set()
                wait_until(page,"attempts[0].ended")
                assert page.evaluate("heard.join()==='letter-A.mp3' && !buffers")
            assert page.evaluate("attempts.length===1")
            expect(msg).to_be_empty()
            expect(btn).not_to_have_attribute("aria-busy","true")
        elif action=="repeat":
            shot(page,"wait")
            btn.tap()
            # Cross the old 1.6s decoder timeout without releasing the MP3.
            page.clock.run_for(1500)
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
        if race:
            gate.first.set()
            gate.second.set()
        else:
            gate.set()
        srv.delay.clear()
        ctx.close()


class TwoTransfers:
    """Release the original and recovery transfers in a controlled order."""
    def __init__(self):
        self.first=Event()
        self.second=Event()
        self.retry_requested=Event()
        self.calls=0

    def wait(self,timeout):
        self.calls+=1
        if self.calls==1:
            return self.first.wait(timeout)
        self.retry_requested.set()
        return self.second.wait(timeout)


def stalled_cup(browser,srv,url,outcome,worker=False,media_only=False):
    """Race a real, uncached media request against a single backup transfer."""
    ctx=fresh(browser,worker=worker)
    page=ctx.new_page()
    page.set_viewport_size({"width":360,"height":740})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    if media_only:
        page.add_init_script("""for(const key of ['AudioContext','webkitAudioContext']){
          Object.defineProperty(window,key,{value:undefined,configurable:true});
        }""")
    page.add_init_script("""window.waterCopies=[];window.moves=[];window.players=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          players.push(this);
          const id=this.src.split('/').pop();
          this.addEventListener('playing',()=>moves.push('play '+id));
          this.addEventListener('ended',()=>moves.push('end '+id));
          return play.call(this);
        };
        if(window.AudioBufferSourceNode){
          const start=AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start=function(...args){
            moves.push('buffer');
            this.addEventListener('ended',()=>moves.push('done'));
            return start.apply(this,args);
          };
        }
        const request=window.fetch;
        window.fetch=function(url,init){
          if(String(url).endsWith('/voices/deck-ja-n5-01.mp3'))waterCopies.push(init?.signal);
          return request.apply(this,arguments);
        };""")
    clip="/voices/deck-ja-n5-01.mp3"
    gate=srv.delay[clip]=TwoTransfers()
    native,backup=gate.first,gate.second
    srv.calls.clear()
    try:
        page.goto(url+"?lang=ja")
        if worker:
            wait_until(page,"StudyOffline.state()==='ready' && !!navigator.serviceWorker.controller",timeout=50)
            assert page.evaluate("url=>caches.match(url).then(hit=>!hit)",clip)
        page.locator("[data-listen-start=shelf]").tap()
        page.locator("[data-ear=counter]").tap()
        if worker:
            # Reproduce the Android path. Listen to the whole order, choose
            # milk, then listen to the correct cup without submitting again.
            page.locator("[data-ear=order-stage]").nth(1).tap()
            order="/orders/order-ja-11.mp3"
            wait_for_order=srv.delay[order]=Event()
            try:
                page.locator("[data-ear=order-start]").tap()
                cups=page.locator("[data-ear=order-pick]")
                expect(cups.first).to_be_disabled()
                ordinary=page.locator("[data-ear=order-play]")
                expect(ordinary).to_have_attribute("data-speaking","waiting")
                ordinary.tap()
                assert page.evaluate("players.length===1 && !players[0].paused")
                page.locator("[data-ear=order-slow]").tap()
                assert page.evaluate("players.length===2 && players[0].paused && Math.abs(players[1].playbackRate-.76)<.01")
                expect(cups.first).to_be_disabled()
            finally:
                wait_for_order.set()
                del srv.delay[order]
            expect(cups.first).to_be_enabled(timeout=16000)
            assert page.evaluate("moves")==["play order-ja-11.mp3","end order-ja-11.mp3"]
            srv.calls.clear()
            cups.filter(has_text="牛乳").tap()
            expect(page.locator(".counter-cup.correct")).to_contain_text("水")
            expect(page.locator(".counter-line mark")).to_have_text("お水だけ")
            samples=page.locator("[data-ear=order-served]")
            page.evaluate("players.length=moves.length=0")
        else:
            samples=page.locator("[data-ear=order-sample]")
        record=page.evaluate(PROFILE+".counterDays")
        if worker:
            assert record["ja1"]["picks"]==[2],record
        water=samples.filter(has_text="水")
        water.tap()
        expect(water).to_have_attribute("data-speaking","waiting")
        water.tap()
        water.tap()
        page.keyboard.press("1")
        assert page.evaluate("players.length===1 && !players[0].paused")
        assert gate.retry_requested.wait(7),srv.calls
        assert page.evaluate("!players[0].paused && !moves.length")
        if not media_only:
            assert page.evaluate("waterCopies.length===1 && !waterCopies[0].aborted")
        if outcome=="rescue":
            backup.set()
            if media_only:
                wait_until(page,"players[1]?.ended",timeout=5)
                assert page.evaluate("!waterCopies.length && players[1].duration>.35")
                name=clip.split("/")[-1]+"?playback=retry"
                expected=["play "+name,"end "+name]
            else:
                wait_until(page,"moves.includes('done')",timeout=5)
                expected=["buffer","done"]
            assert page.evaluate("players[0].paused && !players[0].currentTime")
            expect(page.locator(".ear-sheet .ear-note")).to_contain_text("水")
            if worker:
                assert page.evaluate("url=>caches.match(url).then(hit=>hit?.status===200)",clip)
                assert page.evaluate("url=>caches.match(url+'?playback=retry').then(hit=>!hit)",clip)
        else:
            if outcome=="denied":
                srv.denied.add(clip)
                with page.expect_response(lambda response:response.url.endswith(clip) and response.status==503):
                    backup.set()
                srv.denied.discard(clip)
                assert page.evaluate("!players[0].paused && !moves.length")
            if outcome!="switch":
                native.set()
                wait_until(page,"players[0].ended")
            else:
                samples.filter(has_not_text="水").first.tap()
                wait_until(page,"players[1]?.ended")
            if outcome!="denied" and not media_only:
                assert page.evaluate("waterCopies[0].aborted")
            name=page.evaluate("players.at(-1).src.split('/').pop()")
            assert (name==clip.split("/")[-1])==(outcome!="switch")
            expected=["play "+name,"end "+name]
        native.set()
        backup.set()
        # Both HTTP handlers have been released. The late delivery must not start another player.
        page.wait_for_timeout(700)
        assert srv.calls==[clip,clip],srv.calls
        assert page.evaluate("moves")==expected,page.evaluate("moves")
        assert page.evaluate(PROFILE+".counterDays")==record
        assert not errors,errors
        print("STALLED_CUP_OK",outcome,"SW" if worker else "direct",expected,flush=True)
    finally:
        native.set()
        backup.set()
        srv.denied.discard(clip)
        srv.delay.clear()
        ctx.close()


def stalled_picture(browser,srv,url,media_only):
    """A clue may take two transfers but should be heard once, before choosing."""
    ctx=fresh(browser)
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    if media_only:
        page.add_init_script("""for(const key of ['AudioContext','webkitAudioContext'])
          Object.defineProperty(window,key,{value:undefined,configurable:true});""")
    page.add_init_script("""window.moves=[];window.players=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          players.push(this);
          const enabled=()=>document.querySelectorAll('.riddle-game [data-meaning]:enabled').length;
          if(!this.src.includes('/picture-lines/riddle-'))return play.call(this);
          this.addEventListener('playing',()=>moves.push('play '+enabled()));
          this.addEventListener('ended',()=>moves.push('end'));
          return play.call(this);
        };
        if(window.AudioBufferSourceNode){
          const start=AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start=function(...args){
            moves.push('buffer '+document.querySelectorAll('.riddle-game [data-meaning]:enabled').length);
            this.addEventListener('ended',()=>moves.push('done'));
            return start.apply(this,args);
          };
        }""")
    gate=TwoTransfers()
    try:
        page.goto(url+"?lang=ja#picturecards")
        page.locator("[data-action=startPictureRound]").tap()
        for _ in range(3):
            page.locator("[data-action=tryPictureCard]").tap()
            right=page.evaluate("""() => {
              const p=studyCloudLocal.snapshot().profiles[0], m=PictureCards.model(p,"ja");
              return m.choices.findIndex(c=>c.id===m.current.id);
            }""")
            page.locator(f'[data-picture-choice="{right}"]').tap()
            page.locator("[data-action=nextPictureCard]").tap()
        expect(page.locator(".picture-round-result")).to_be_visible()
        record=page.evaluate(PROFILE)
        page.evaluate("players.length=moves.length=0")
        srv.calls.clear()
        for item in ("butterfly","hat","umbrella"):
            srv.delay[f"/picture-lines/riddle-ja-{item}.mp3"]=gate
        page.locator(".picture-riddle").tap()
        board=page.locator(".riddle-game [data-meaning]:enabled")
        expect(board).to_have_count(0)
        assert gate.retry_requested.wait(7),srv.calls
        clip=srv.calls[0]
        assert srv.calls==[clip,clip],srv.calls
        assert page.evaluate("!moves.length && players.length===1 && !players[0].paused")
        expect(board).to_have_count(0)
        gate.second.set()
        wait_until(page,"moves.length===2",timeout=9)
        expect(board).to_have_count(3)
        expect(page.locator(".riddle-game .riddle-line")).to_have_count(0)
        gate.first.set()
        page.wait_for_timeout(500)
        expected=["play 0","end"] if media_only else ["buffer 0","done"]
        assert page.evaluate("moves")==expected,page.evaluate("moves")
        assert page.evaluate("players[0].paused && !players[0].currentTime")
        if media_only:
            assert page.evaluate("players[1].ended && players[1].src.endsWith('?playback=retry')")
        assert page.evaluate(PROFILE)==record
        assert not errors,errors
        print("STALLED_PICTURE_OK",clip,expected,flush=True)
    finally:
        gate.first.set()
        gate.second.set()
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
        # The HTML tags, requests and installed copies should agree. Dynamic
        # language extensions are allowed, duplicate eager sources are not.
        names=page.evaluate("""() => Array.from(document.querySelectorAll(
            'script[src],link[rel="stylesheet"]'), e=>new URL(e.src || e.href).pathname)""")
        assert {"/learn-games.css", "/learn-catalog.js", "/learn-words.js",
                "/learn-games.js", "/learn-practice.js", "/learn-view.js"} <= set(names), names
        assert len(names)==len(set(names)) and len(names)<=12, names
        assert not set(names).intersection(("/graded-practice.js", "/listening.js", "/listening.css"))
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
        paths={path for path,_ in srv.installs}
        assert {"/learn-games.css", "/learn-words.js", "/learn-games.js"} <= paths
        assert paths.isdisjoint({"/word-index.js", "/picnic.js", "/picnic.css", "/listening.js"})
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
                for action in ("repeat","letter-copy","letter-native","decode","late-decode","switch","quiz","timeout"):
                    delayed_sound(browser,srv,url,action)
                for outcome in ("rescue","native","switch","denied"):
                    stalled_cup(browser,srv,url,outcome)
                stalled_cup(browser,srv,url,"rescue",worker=True)
                stalled_cup(browser,srv,url,"rescue",worker=True,media_only=True)
                stalled_cup(browser,srv,url,"switch",media_only=True)
                stalled_picture(browser,srv,url,media_only=False)
                revalidate(browser,srv,url)
            else:
                stalled_cup(browser,srv,url,"rescue",media_only=True)
            stalled_picture(browser,srv,url,media_only=True)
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
