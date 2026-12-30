"""Use a real service worker in disposable profiles. Only the local server stages broken releases."""
import json
from hashlib import sha256
import sys
import re
from tempfile import TemporaryDirectory
from contextlib import contextmanager
from functools import partial
from threading import Thread
from browser import ROOT, BROWSER_CHANNEL, QuietHandler, StudyServer, sync_playwright, wait_until, expect

SITE=ROOT/"site"

class StagedFiles(QuietHandler):
    """Simulate a rolling release at one temporary test origin."""
    def do_GET(self):
        try:
            self.serve_file()
        except (ConnectionAbortedError,ConnectionResetError,BrokenPipeError):
            # Chromium cancels outstanding addAll downloads at the first mismatch.
            if not self.server.stale:
                raise

    def serve_file(self):
        path=self.path.partition("?")[0]
        if path=="/sw.js":
            source=(SITE/"sw.js").read_text("utf8")
            if self.server.variant:
                source=re.sub("const CACHE = '[^']+';",f"const CACHE = 'malssi-test-{self.server.variant}';",source)
                if "--interrupted" in sys.argv:
                    # Stage a browser which activated the new worker but did
                    # not finish the final pass over the previous recordings.
                    step="await carryForward(await caches.open(CACHE),true);"
                    assert source.count(step)==1
                    source=source.replace(step,"")
                    # The first recovery is interrupted by a competing
                    # install. The next audio request must still retry.
                    guard="function activeAlone() {"
                    assert source.count(guard)==1
                    source=source.replace(guard,"let probes=0; "+guard+" if(++probes===2)return false;")
            return self.respond(source.encode("utf8"),"text/javascript")
        if path=="/style.css" and self.server.stale:
            return self.respond((SITE/"style.css").read_bytes()+b"\n/* Previous release */","text/css")
        super().do_GET()

    def respond(self,data,mime):
        self.send_response(200)
        self.send_header("Content-Type",mime)
        self.send_header("Content-Length",str(len(data)))
        self.send_header("Cache-Control","no-store")
        self.end_headers()
        self.wfile.write(data)

@contextmanager
def origin():
    with StudyServer(("127.0.0.1",0),partial(StagedFiles,directory=SITE)) as server:
        server.variant=0
        server.stale=False
        thread=Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            yield server,f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join(5)

def mobile(browser):
    return browser.new_context(viewport={"width":320,"height":568},is_mobile=True,has_touch=True,
        reduced_motion="reduce",timezone_id="Asia/Seoul")

WORKER=(SITE/"sw.js").read_text("utf8")
CACHE=WORKER.split("'")[1]
FILES=json.loads(re.search(r"const PATHS = (.+);",WORKER)[1])
AUDIO=sorted(p.relative_to(SITE).as_posix() for p in (SITE/"audio").glob("*.mp3"))
CLIP,OTHER=AUDIO[:2]
# Never download the entire word bank on install. A partial request for
# a word must save the full validated MP3 for replay after an update.
WORDS=["voices/"+k+".mp3" for k in ("deck-en-book","deck-ja-n5-01","core-ja0-001",
       "core-en0-001","core-ko1-001","pair-full","contrast-fool","echo-01",
       "read-ja-023","usage-ja-003","usage-ja-048")]
WORDS.extend("listen/phrase-"+key+".mp3" for key in ("en0-00","ja0-00","ko0-00","ja0-03"))
WORDS.extend("listen/parts/cue-"+key+".mp3" for key in ("en-001","en-239","ja-001","ko-000"))
WORDS.append("voices/core-ja0-574.mp3")  # also the reused すみません in the phrase drill
WORDS.extend("orders/order-"+key+".mp3" for key in ("en-04","ja-11","ko-w0","ko-00"))
# Same recordings as the inline picture words, served separately only
# for players that cannot decode embedded data. Check all three languages.
def picture(lang, word):
    return "picture-audio/" + lang + "-" + "-".join(f"{ord(c):x}" for c in word) + ".mp3"


WORDS.extend([picture("ko","사과"), picture("en","scissors"), picture("ja","はさみ")])
UNUSED_PICTURE=picture("ko","사")
UNORDERED="orders/order-ja-26.mp3"
UNPLAYED="voices/pair-fool.mp3"
UNHEARD="listen/phrase-ja4-22.mp3"
UNUSED_PART="listen/parts/cue-ja-157.mp3"
UNUSED_EXAMPLE="voices/usage-ja-084.mp3"
GUEST={"access":{"plan":"free","billingEnabled":False},"providers":{"google":True,"kakao":True},"user":None}


def snapshot(page,out,name):
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.screenshot(path=out/(name+".png"))


def panel(page,out,state):
    area=page.locator("[data-offline-status]")
    expect(area).to_have_attribute("data-offline-state",state,timeout=45000)
    area.scroll_into_view_if_needed()
    assert area.evaluate("""e=>{
      const r=e.getBoundingClientRect(),button=e.querySelector('button');
      return (!button || button.offsetHeight>=44) && [r.top+2,r.bottom-2].every(y=>
        e.contains(document.elementFromPoint(r.left+r.width/2,y)));
    }"""),state
    snapshot(page,out,state)


def check_cache(page,name,paths):
    expected={path:sha256((SITE/("index.html" if path=="./" else path)).read_bytes()).hexdigest() for path in paths}
    bad=page.evaluate("""async ({name,expected})=>{
      if(!await caches.has(name))return ['missing cache'];
      const cache=await caches.open(name), wrong=[];
      for(const [path,hash] of Object.entries(expected)){
        const r=await cache.match(path);
        if(!r?.ok){wrong.push(path);continue}
        const bytes=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());
        if(Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')!==hash)wrong.push(path);
      }
      return wrong;
    }""",{"name":name,"expected":expected})
    assert not bad,bad


def verify_offline_audio(page,engine):
    # Playwright's Windows WebKit has no Web Audio decoder. Its native
    # player bypasses the offline worker. Decode the actual offline fetch
    # responses externally, and keep that distinct from device playback.
    if engine=="webkit" and sys.platform=="win32" and not page.evaluate("!!window.OfflineAudioContext"):
        from array import array
        from base64 import b64decode
        from subprocess import check_output
        for path in WORDS:
            encoded=page.evaluate("""async path=>{
              const response=await fetch(path);
              if(response.status!==200)throw Error("Offline audio status "+response.status);
              const bytes=new Uint8Array(await response.arrayBuffer());
              let data="";
              for(const byte of bytes)data+=String.fromCharCode(byte);
              return btoa(data);
            }""",path)
            body=b64decode(encoded,validate=True)
            assert body==(SITE/path).read_bytes(),path
            pcm=check_output(["ffmpeg","-v","error","-i","pipe:0","-ac","1","-ar","24000",
                              "-f","s16le","pipe:1"],input=body,timeout=20)
            samples=array("h",pcm)
            assert len(samples)>=7200 and max(map(abs,samples))>327,path
        print("WEBKIT_OFFLINE_BYTES_OK",len(WORDS),"fetched offline, decoded by FFmpeg, no Web Audio")
        return
    # Confirm audio samples, not only status codes, are usable offline.
    assert page.evaluate("""async paths=>{
      const audio=new OfflineAudioContext(1,1,24000);
      for(const path of paths){
        const bytes=await (await fetch(path)).arrayBuffer();
        const sound=await audio.decodeAudioData(bytes);
        if(sound.duration<.3 || !sound.getChannelData(0).some(x=>Math.abs(x)>.01))return false;
      }
      return true;
    }""",WORDS)


def mark(page):
    return page.evaluate("""()=>{const p=studyCloudLocal.snapshot().profiles[0];
      return [p.days,p.xp,p.correct,p.answered,p.picnicDays,p.gradedVocab]}""")


def verify(ctx,engine,url,server=None):
    out=ROOT/"output"/("update-"+(engine if server else "live"))
    if "--interrupted" in sys.argv:
        out=out/"interrupted"
    out.mkdir(parents=True,exist_ok=True)
    errors=[]
    ctx.on("page",lambda page:page.on("pageerror",lambda error:errors.append(str(error))))
    try:
        page=ctx.new_page()
        if server:
            # Keep the settings panel identical to the signed-out website.
            ctx.route("**/api/account",lambda r:r.fulfill(json=GUEST))
            server.stale=True
        page.goto(url+"?lang=ko#settings",timeout=45000)
        if server:
            panel(page,out,"failed")
            assert not page.evaluate("!!navigator.serviceWorker.controller")
            assert not page.evaluate("async ()=>!!(await caches.match('./style.css'))")
            server.stale=False
            page.get_by_role("button",name="오프라인 자료 다시 받기").tap()
        panel(page,out,"ready")
        wait_until(page,"navigator.serviceWorker.controller?.state==='activated'")
        check_cache(page,CACHE,FILES)
        assert not page.evaluate("async()=>!!(await caches.match('young-bank.js'))")
        assert page.evaluate("""async paths=>{
          for(const p of paths) if(await caches.match(p)) return false;
          return true;
        }""",WORDS+[UNPLAYED,UNHEARD,UNUSED_PART,UNORDERED,UNUSED_EXAMPLE,UNUSED_PICTURE])
        for path in WORDS:
            assert page.evaluate("""async path=>{
              const r=await fetch(path,{headers:{Range:'bytes=50-99'}});
              return r.status===206 && (await r.arrayBuffer()).byteLength===50;
            }""",path),path
        check_cache(page,CACHE,WORDS)
        # A complete response, not a partial range, must survive the update.
        assert page.evaluate("""async path=>{
          const r=await fetch(path,{headers:{Range:'bytes=50-99'}});
          return r.status===206 && (await r.arrayBuffer()).byteLength===50;
        }""",CLIP)
        if server:
            # Keep the second pair of screenshots separate from the original
            # installation. Two distinct errors can have the same panel state.
            repair=out/"missing-file"
            repair.mkdir(exist_ok=True)
            # Flash cards are served in the practice group. Remove a real
            # required resource, then verify the active worker repairs it.
            assert "./learn-practice.js" in FILES and "./flash.js" not in FILES
            assert page.evaluate("async name=>(await caches.open(name)).delete('./learn-practice.js')",CACHE)
            page.reload()
            panel(page,repair,"failed")
            page.get_by_role("button",name="오프라인 자료 다시 받기").tap()
            panel(page,repair,"ready")
            check_cache(page,CACHE,["./learn-practice.js"])
        play=ctx.new_page()
        play.goto(url+"?lang=ko",timeout=45000)
        before=mark(play)
        play.locator(".desk-start [data-mini=picnic]").tap()
        step=play.locator("[data-picnic-action=learn-next]")
        step.tap()
        expect(play.locator('.picnic-caption')).to_contain_text("2 / 3")
        # Do not depend on an autoplay policy for the optional download.
        assert play.evaluate("async()=> (await fetch('young-bank.js')).ok")
        if server:
            # Simulate a previously downloaded file that differs in the new release.
            page.evaluate("""async ([name,path])=>{
              const c=await caches.open(name);
              await c.put(path,new Response("old clip",{headers:{"Content-Type":"audio/mpeg"}}));
            }""",[CACHE,OTHER])
            server.variant=1
            server.stale=True
            page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
            panel(page,out,"previous")
            check_cache(page,CACHE,["./style.css",CLIP])
            assert not page.evaluate("""async()=>!!await (await caches.open('malssi-test-1')).match('./style.css')""")
            retry=page.get_by_role("button",name="새 자료 다시 받기")
            if engine=="chromium":
                # Check a manual retry while the browser itself reports no network.
                ctx.set_offline(True)
                page.evaluate("""()=>{window.retryStates=[];window.addEventListener('studyofflinechange',()=>{
                  window.retryStates.push(StudyOffline.state());
                });}""")
                retry.tap()
                wait_until(page,"window.retryStates.at(-1)==='previous'",timeout=40)
                assert "ready" not in page.evaluate("window.retryStates")
                ctx.set_offline(False)
                wait_until(page,"navigator.onLine")
            # Browsers may schedule a second, independent install on reconnect.
            # Serve stale bytes until the actual touch so that a background update
            # cannot win the race and legitimately remove the retry button.
            page.expose_function("publishStudyFixture",lambda:setattr(server,"stale",False))
            page.evaluate("""()=>document.addEventListener("click",event=>{
              if(event.isTrusted && event.target.closest('[data-action="retryOffline"]')){
                window.publishStudyFixture();
              }
            },{capture:true,once:true})""")
            retry.tap()
            panel(page,out,"waiting")
            assert not server.stale
            expect(retry).to_have_count(0)
            print("RETRY_AFTER_STALE_OK",engine,"previous → trusted tap → waiting")
            assert play.evaluate("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting")
            expect(play.locator('.picnic-caption')).to_contain_text("2 / 3")
            snapshot(play,out,"playing")
            check_cache(page,"malssi-test-1",FILES+WORDS+[CLIP,"young-bank.js"])
            assert not page.evaluate("async path=>!!await (await caches.open('malssi-test-1')).match(path)",OTHER)
            # A recording downloaded after installation also carries forward.
            assert play.evaluate("async path=>(await fetch(path)).ok",AUDIO[2])
            page.close()
            step.tap()
            expect(play.locator('.picnic-caption')).to_contain_text("3 / 3")
            assert mark(play)==before
            assert play.evaluate("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting")
            active="malssi-test-1"
        else:
            page.close()
            active=CACHE
        # A last, overlapping client reliably exercises the same waiting
        # state that a quick return can produce on either browser.
        overlap=bool(server and engine=="chromium" and "--interrupted" in sys.argv)
        if server and engine=="webkit":
            # In WebKit, shut down the actual server rather than having
            # Playwright reject navigations before they reach the worker.
            again=ctx.new_page()
            server.shutdown()
            server.server_close()
            play.close()
        else:
            if not overlap:
                play.close()
            ctx.set_offline(True)
            again=ctx.new_page()
        response=again.goto(url+"?lang=ja#flash",timeout=45000)
        if engine=="chromium":
            assert response.from_service_worker
        wait_until(again,"navigator.serviceWorker.controller?.state==='activated'",timeout=45)
        if overlap:
            expect(play.locator(".picnic-caption")).to_contain_text("3 / 3")
            assert again.evaluate("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting")
            play.close()
        again.locator(".flash-head select").select_option("4")
        expect(again.locator(".flash-sheet h2")).to_have_text("趣旨")
        again.locator("[data-flash=flip]").tap()
        expect(again.locator(".flash-sheet")).to_contain_text("しゅし")
        if server:
            print("REOPEN",engine,again.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration();
                return [r.active?.state,r.waiting?.state,StudyOffline.state(),await caches.keys()]}"""))
            waiting=again.evaluate("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting")
            if overlap:
                assert waiting, "The N1 window must keep the previous version until it too closes"
            if waiting:
                # Immediate re-entry can keep the previous version in use.
                # It must still be playable, including the last recording.
                # Waiting for removal while holding this page would deadlock.
                check_cache(again,CACHE,FILES+[AUDIO[2]])
                assert again.evaluate("async path=>(await fetch(path)).ok",AUDIO[2])
                wait_until(again,"studyCloudLocal.snapshot().profiles[0].flashCards.ja?.level===4")
                standby=ctx.new_page()
                again.close()
                standby.wait_for_timeout(2500)  # Model leaving the app closed between visits.
                again=standby
                again.goto(url+"?lang=ja#flash",timeout=45000)
                expect(again.locator(".flash-sheet h2")).to_have_text("趣旨")
                wait_until(again,"navigator.serviceWorker.controller?.state==='activated'",timeout=45)
                assert again.evaluate("async()=>!(await navigator.serviceWorker.getRegistration()).waiting")
                assert again.evaluate("studyCloudLocal.snapshot().profiles[0].flashCards.ja?.level===4")
                print("REOPEN_AFTER_WAIT_OK",engine,"N1 level retained", "overlap" if overlap else "quick return")
            if "--interrupted" in sys.argv:
                assert again.evaluate("""()=>new Promise(resolve=>{
                  const c=new MessageChannel();
                  c.port1.onmessage=e=>resolve(e.data);
                  navigator.serviceWorker.controller.postMessage({type:"check-study-files"},[c.port2]);
                  setTimeout(()=>resolve(false),10000);
                })""")
            # Hear the late recording immediately, even if cached media
            # recovery wasn't able to finish during worker activation.
            assert again.evaluate("async path=>(await fetch(path)).ok",AUDIO[2])
            wait_until(again,"async n=>!await caches.has(n)",arg=CACHE,timeout=45)
        check_cache(again,active,FILES+WORDS+[CLIP,"young-bank.js"])
        if server:
            check_cache(again,active,[AUDIO[2]])
        assert not again.evaluate("async path=>!!await caches.match(path)",OTHER)
        assert again.evaluate("""async file=>{
          const r=await fetch(file,{headers:{Range:'bytes=0-49'}});
          return r.status===206 && (await r.arrayBuffer()).byteLength===50;
        }""",CLIP)
        for unused in [UNPLAYED,UNHEARD,UNUSED_PART,UNORDERED,UNUSED_EXAMPLE,UNUSED_PICTURE]:
            assert not again.evaluate("async path=>!!await caches.match(path)",unused)
        verify_offline_audio(again,engine)
        if engine=="chromium":
            again.goto(url+"?lang=en#words",timeout=45000)
            again.evaluate("""()=>{
              window.wordEnds=[];
              const play=HTMLMediaElement.prototype.play;
              HTMLMediaElement.prototype.play=function(){
                this.addEventListener("ended",()=>wordEnds.push(new URL(this.currentSrc).pathname),{once:true});
                return play.call(this);
              };
            }""")
            again.locator("[data-word-voice]").tap()
            wait_until(again,"wordEnds.includes('/voices/deck-en-book.mp3')")
            again.locator(".wordmark").tap()
            again.locator("[data-listen-start=shelf]").tap()
            again.locator("[data-ear=scene]").first.tap()
            wait_until(again,"wordEnds.includes('/listen/phrase-en0-00.mp3')")
            before=mark(again)
            again.locator("[data-ear=type]").tap()
            again.locator("#ear-input").fill("A cup of milk, please.")
            again.locator("[data-ear=check]").tap()
            missed=again.locator("[data-ear=part]")
            expect(missed).to_have_count(1)
            expect(missed).to_have_text("of water")
            missed.tap()
            wait_until(again,"wordEnds.includes('/listen/parts/cue-en-001.mp3')")
            alternative=again.locator("[data-ear=contrast]")
            expect(alternative).to_be_hidden()
            again.locator("[data-ear=show-other]").tap()
            expect(alternative).to_contain_text("of milk")
            alternative.tap()
            wait_until(again,"wordEnds.includes('/listen/parts/cue-en-239.mp3')")
            assert before==mark(again)
            print("OFFLINE_PART_OK of water and optional of milk after update")
            again.keyboard.press("Escape")
            # Exercise the actual café playback path offline. A range request
            # before the update must have saved the whole first order.
            again.locator("[data-listen-start=shelf]").tap()
            again.locator("[data-ear=counter]").tap()
            again.locator("[data-ear=order-start]").tap()
            wait_until(again,"wordEnds.includes('/orders/order-en-04.mp3')")
            expect(again.locator("[data-ear=order-pick]").first).to_be_enabled()
            again.keyboard.press("Escape")
        assert not errors,errors
        print("SAVED_WORDS_OK",engine,len(WORDS),"on-demand clips, complete files, offline decode, unused file absent")
        print("OFFLINE_RELEASE_OK",engine,len(FILES),"verified files, N1 and cached audio offline",
              "stale install/update rejected, retry, two tabs, picnic retained, matching audio migrated" if server else "live")
    finally:
        ctx.close()


def run(ctx,engine):
    if len(sys.argv)>1 and sys.argv[1].startswith("https://"):
        verify(ctx,engine,sys.argv[1])
    else:
        with origin() as (server,url):
            verify(ctx,engine,url,server)


if __name__=="__main__":
    with sync_playwright() as pw:
        if "--webkit" in sys.argv:
            # Cache storage may disappear as the last private tab closes.
            # This Windows WebKit build loses localStorage on a non-ASCII
            # profile path. Keep the test profile on the project drive.
            parent=ROOT.anchor if sys.platform=="win32" and not str(ROOT).isascii() else ROOT/"output"
            with TemporaryDirectory(dir=parent,prefix="offline-qa-",ignore_cleanup_errors=True) as folder:
                ctx=pw.webkit.launch_persistent_context(folder,viewport={"width":320,"height":568},
                    is_mobile=True,has_touch=True,reduced_motion="reduce",timezone_id="Asia/Seoul")
                run(ctx,"webkit")
        else:
            browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
            try:
                run(mobile(browser),"chromium")
            finally:
                browser.close()
