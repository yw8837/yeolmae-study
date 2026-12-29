"""Check the hosted/installable workbook with a fresh Edge profile and a synthetic microphone."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from browser import choose_language, wait_until, BROWSER_CHANNEL, serving


def verify(base):
    (Path(__file__).resolve().parents[1]/".omc").mkdir(exist_ok=True)
    with TemporaryDirectory(dir=Path(__file__).resolve().parents[1]/".omc", ignore_cleanup_errors=True) as profile, sync_playwright() as pw:
        ctx = pw.chromium.launch_persistent_context(profile, channel=BROWSER_CHANNEL, headless=True, args=["--use-fake-device-for-media-stream","--disable-gpu","--disable-frame-rate-limit"], permissions=["microphone"], viewport={"width": 390, "height": 844})
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("dialog", lambda dialog: dialog.accept())
        page.goto(base)
        # First install writes the entire lesson library to the disposable disk profile.
        # Track activation separately from the individual interaction deadlines.
        wait_until(page, "!!navigator.serviceWorker.controller", timeout=45)
        def check_main():
            expect(page.locator(".page-lobby #trial-round .primary")).to_be_in_viewport()
            assert page.url==base and page.evaluate("scrollY===0")
            assert page.evaluate("typeof window.StudyTime==='undefined'")
            expect(page.locator("[data-clock], .time-panel")).to_have_count(0)
            assert not page.evaluate("async()=>!!(await caches.match(new URL('study-time.js',location.href)))")
        check_main()
        print("PWA_ACTIVATION_MS",round(page.evaluate("performance.now()")),flush=True)
        cdp = ctx.new_cdp_session(page)
        manifest = cdp.send("Page.getAppManifest")
        assert not manifest["errors"] and json.loads(manifest["data"])["display"] == "standalone"
        installability = cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]
        assert not installability, installability
        # The Korean bank is optional on install, cached on first study and
        # available on a fresh offline navigation with no device TTS.
        assert not page.evaluate("async()=>!!(await caches.match('young-bank.js'))")
        assert page.evaluate("""async()=>{
          const response=await caches.match('audio/foundation-ja.mp3');
          return response?.status===200 && (await response.arrayBuffer()).byteLength>0;
        }"""), "The first Japanese reading must be available without a prior online play"
        # The very first offline Korean round has its own audio even when
        # the optional 212-clip library has never been requested.
        ctx.set_offline(True)
        page.evaluate("()=>GradedVocab.loadCore('ko')")
        assert page.evaluate("""!window.youngClips && GradedVocab.deck('ko',0).slice(0,3).every(
          ({term})=>[term,...term].every(k=>youngStarterClips[k].startsWith('data:audio/mpeg;')))""")
        ctx.set_offline(False)
        await_bank = "async()=>!!(await caches.match('young-bank.js'))"
        page.evaluate("()=>GradedVocab.load('ko')")
        wait_until(page, await_bank)
        # Leave the app before installing the mic fixture. about:blank has no mediaDevices.
        page.goto("about:blank")
        # Feed a real MediaStream into MediaRecorder independently of OS input devices.
        ctx.add_init_script("""navigator.mediaDevices.getUserMedia = async () => {
          const context = new AudioContext();
          await context.resume();
          const oscillator = context.createOscillator();
          const output = context.createMediaStreamDestination();
          oscillator.connect(output);
          oscillator.start();
          window.addEventListener('pagehide', () => context.close(), {once:true});
          return output.stream;
        }""")
        ctx.set_offline(True)
        page.goto(base)
        check_main()
        page.evaluate("()=>GradedVocab.load('ko')")
        assert page.evaluate("['사과','사','과'].every(k=>youngClips[k].startsWith('data:audio/mpeg;'))")
        assert page.evaluate("""async () => {
          const faces=await document.fonts.load('700 16px SUIT', '한글 영어 일본어');
          const asset=await caches.match(new URL('fonts/SUIT-Variable.woff2',location.href));
          return faces.length>0 && faces.every(face=>face.status==='loaded') && asset?.ok;
        }""")
        # First search must still work after installation with no network.
        page.goto(base+"?lang=en#words")
        assert page.evaluate("!window.MALSSI_LEXICON")
        page.locator(".word-catalog>summary").click()
        page.locator("malssi-lexicon[data-mode=catalog] input").fill("zipper")
        expect(page.locator('[data-lookup="lex-en-04238321-n-5827d8b6"]')).to_be_visible()
        print("PWA_FIRST_OFFLINE_DICTIONARY_OK",flush=True)
        page.locator(".wordmark").click()
        check_main()
        choose_language(page,"ja")
        page.locator("[data-quick][data-entry-view=flash]").click()
        term=page.locator(".flash-sheet h2").inner_text()
        page.locator("[data-flash=flip]").click()
        page.locator("[data-flash=again]").click()
        page.locator(".wordmark").click()
        check_main()
        page.reload()
        check_main()
        page.locator("[data-go=marked]").click()
        expect(page.locator(".flash-sheet h2")).to_have_text(term)
        page.locator(".wordmark").click()
        choose_language(page,"en",enter=True)
        for lang in ["en", "ja"]:
            page.locator(f'[data-lang="{lang}"]:visible').click()
            page.locator('[data-exam-path]:visible').first.click()
            exam = "jlpt" if lang == "ja" else "toeic"
            expect(page.locator(f'[data-course="{exam}"]').first).to_be_visible()
            page.locator('[data-go="home"]:visible').first.click()
            page.locator('[data-action="openConversation"]:visible').click()
            expect(page.locator(".page-quiz")).to_be_visible()
            # Complete all three turns of the first situation while offline.
            recorder = page.locator("malssi-recorder")
            expect(recorder).to_be_visible()
            recorder.get_by_role("button", name="내 답변 녹음").click()
            stop = recorder.get_by_role("button", name="녹음 마치기")
            expect(stop).to_be_visible()
            page.wait_for_timeout(500)
            stop.click()
            expect(recorder.locator("audio")).to_be_visible()
            assert page.evaluate("document.querySelector('malssi-recorder audio').src.startsWith('blob:')")
            assert recorder.evaluate("el => el.stream.getTracks().every(track => track.readyState === 'ended')")
            recorder.locator("audio").evaluate("audio => audio.play()")
            recording_url = recorder.locator("audio").get_attribute("src")
            page.locator('[data-action="reveal"]').click()
            expect(recorder.locator("audio")).to_have_attribute("src", recording_url)
            sample=page.get_by_role("button",name="예시 답변 듣기")
            expect(sample).to_be_visible()
            recorder.get_by_role("button",name="다시 녹음").click()
            expect(recorder.get_by_role("button",name="녹음 마치기")).to_be_visible()
            page.wait_for_timeout(400)
            sample.click()
            expect(recorder.get_by_role("button",name="다시 녹음")).to_be_enabled()
            assert recorder.evaluate("el=>el.stream.getTracks().every(t=>t.readyState==='ended') && el.player.paused")
            expect(recorder.locator("audio")).not_to_have_attribute("src",recording_url)
            page.locator('[data-action="self-yes"]').click()
            page.locator('[data-action="next"]').click()
            page.locator('[data-answer]:visible').first.click()
            page.locator('[data-action="next"]').click()
            page.locator('[data-action="reveal"]').click()
            page.locator('[data-action="self-no"]').click()
            page.locator('[data-action="finishRun"]').click()
            expect(page.locator(".page-result")).to_be_visible()
            page.locator('[data-go="home"]:visible').first.click()
        for w,h in [(320,568),(844,390),(820,1180),(1366,768)]:
            page.set_viewport_size({"width":w,"height":h})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (w,h)
        page.locator('[data-action="openConversation"]:visible').click()
        expect(page.locator(".page-quiz")).to_be_visible()
        # Revisit a speaking turn and check the normal fallback when access is denied.
        if not page.locator("malssi-recorder").count():
            page.locator('[data-answer]:visible').first.click()
            page.locator('[data-action="next"]').click()
        page.evaluate("""() => { navigator.mediaDevices.getUserMedia = async () => {
            throw new DOMException("permission denied", "NotAllowedError");
        }; }""")
        page.get_by_role("button", name="내 답변 녹음").click()
        expect(page.locator("malssi-recorder")).to_contain_text("마이크를 쓸 수 없어요")
        page.locator('[data-action="reveal"]').click()
        expect(page.locator('[data-action="self-no"]')).to_be_visible()
        # A new instance of the same prompt for another study turn must not
        # inherit a local recording, even if the editor reuses its question id.
        result=page.evaluate("""async()=>{
          const old=document.querySelector("#app malssi-recorder");
          const url=URL.createObjectURL(new Blob(["qa"],{type:"audio/webm"}));
          old.url=url;
          const released=[], revoke=URL.revokeObjectURL.bind(URL);
          URL.revokeObjectURL=key=>{released.push(key);revoke(key)};
          const next=document.createElement("malssi-recorder");
          next.dataset.question=old.dataset.question;
          old.replaceWith(next);
          next.bindTurn({});
          await Promise.resolve();
          return [released.includes(url),!next.url,old.receiver()===null];
        }""")
        assert result==[True,True,True],result
        assert not errors, errors
        ctx.close()
        print("PWA_OFFLINE_RECORDING_OK", base)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as base:
            verify(base)


