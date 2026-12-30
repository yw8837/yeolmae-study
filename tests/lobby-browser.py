"""Exercise the public front door, language deep links, and saved practice."""
import sys
from time import monotonic
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from browser import choose_language, BROWSER_CHANNEL, serving


def check_recovery(browser, base, asset):
    """Lose one file on an anonymous visit. The retry must reopen the chosen lesson."""
    page = browser.new_page(viewport={"width": 320, "height": 568}, service_workers="block")
    pending, failed, asset_status = {}, [], []
    started = monotonic()
    stage = "first navigation"

    def requested(request):
        pending[request] = urlsplit(request.url).path.rsplit("/", 1)[-1] or "/"

    def lost(request):
        failed.append((pending.pop(request, None), request.failure))

    def responded(response):
        if urlsplit(response.url).path.endswith("/"+asset):
            asset_status.append(response.status)

    page.on("request", requested)
    page.on("requestfinished", lambda request: pending.pop(request, None))
    page.on("requestfailed", lost)
    page.on("response", responded)
    # Keep interception active through the retry. Removing the final
    # route in the middle of parallel requests can strand a font request.
    def lose_first(route):
        if stage == "first navigation":
            route.abort("connectionfailed")
        else:
            route.continue_()

    page.route("**/"+asset, lose_first)
    try:
        # install.js offers retry on DOMContentLoaded even if a font is late.
        page.goto(base+"?lang=ja#home", wait_until="domcontentloaded", timeout=30_000)
        stage = "recovery message"
        expect(page.locator("#opening-message")).to_contain_text("열지 못했어요")
        retry = page.locator("#opening-retry")
        expect(retry).to_be_in_viewport()
        size = retry.bounding_box()
        assert size["width"] >= 44 and size["height"] >= 44, (asset, size)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert [name for name, _ in failed].count(asset) == 1 and not asset_status
        assert page.evaluate('localStorage.getItem("malssi-garden-v2")') is None, asset
        stage = "retry"
        retry.click()
        expect(page.locator(".page-home.page-lang-ja")).to_be_visible()
        expect(page.locator("#opening-message")).to_have_count(0)
        page.wait_for_load_state("load", timeout=30_000)
        assert page.evaluate('document.fonts.ready.then(() => document.fonts.check("16px SUIT"))')
        assert asset_status == [200], asset_status
        assert urlsplit(page.url).fragment == "home"
        print("OPENING_RECOVERED", asset, "blocked once, no profile write, HTTP 200, Japanese lesson")
    except Exception:
        print("OPENING_FAILURE", stage, round(monotonic()-started, 2),
              "pending", list(pending.values())[:15], "failed", failed[:10],
              asset, asset_status, flush=True)
        raise
    finally:
        page.context.close()


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        for asset in ("engine.js", "style.css", "learn-games.css", "learn-catalog.js",
                      "learn-words.js", "learn-practice.js", "learn-games.js", "learn-view.js"):
            check_recovery(browser, base, asset)
        # Independent top-level visits must land on the same screen in one load,
        # irrespective of fragments, a saved scroll position or an existing profile.
        entry = browser.new_page(viewport={"width": 360, "height": 640}, service_workers="block")
        documents,errors=[],[]
        entry.on("request",lambda r: documents.append(r.url) if r.resource_type=="document" else None)
        entry.on("pageerror",lambda e:errors.append(str(e)))
        entry.goto(base)
        expect(entry.locator(".page-lobby #trial-round .primary")).to_be_in_viewport()
        assert entry.url==base and len(documents)==1, (entry.url,documents)
        expect(entry.locator("#trial-round .primary")).to_contain_text("단어 5개 배우기")
        expect(entry.locator(".page-lobby")).not_to_contain_text("15~20분")
        choose_language(entry,"ja")
        length=entry.evaluate("history.length")
        entry.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
        assert entry.evaluate("scrollY")>0
        entry.reload()
        expect(entry.locator(".page-lobby .desk-tabs")).to_be_in_viewport()
        assert entry.url==base
        assert entry.evaluate("scrollY===0") and entry.evaluate("history.length")==length
        expect(entry.locator(".desk-tabs [data-lang=ja]")).to_have_attribute("aria-pressed","true")
        entry.evaluate("window.scrollTo(0,199)")
        entry.evaluate("dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
        assert entry.evaluate("scrollY===0")
        entry.goto(base+"?lang=en&keep=ok")
        assert entry.url==base+"?keep=ok"
        expect(entry.locator(".desk-tabs [data-lang=en]")).to_have_attribute("aria-pressed","true")
        entry.goto(base+"?lang=ja#home")
        expect(entry.locator(".page-home.page-lang-ja")).to_be_visible()
        entry.goto(base)
        expect(entry.locator(".page-lobby #trial-round .primary")).to_be_in_viewport()
        assert entry.url==base
        entry.go_back()
        expect(entry.locator(".page-home.page-lang-ja")).to_be_visible()
        entry.goto(base+"#lobby")
        expect(entry.locator(".page-lobby #trial-round .primary")).to_be_in_viewport()
        assert entry.url==base
        entry.goto(base+"?keep=ok#lobby")
        expect(entry.locator(".page-lobby")).to_be_visible()
        assert entry.url==base+"?keep=ok"
        entry.goto(base+"#home")
        expect(entry.locator(".page-home")).to_be_visible()
        assert entry.url==base+"#home"
        entry.go_back()
        expect(entry.locator(".page-lobby")).to_be_visible()
        assert entry.url==base+"?keep=ok"
        assert not errors, errors
        entry.context.close()
        for width, height in [(320, 568), (390, 844), (768, 1024), (1280, 800)]:
            page = browser.new_page(viewport={"width": width, "height": height})
            page.add_init_script("if (window.speechSynthesis) speechSynthesis.speak=()=>{}")
            page.goto(base)
            expect(page.locator("#lobby-title")).to_be_visible()
            assert page.url==base
            shelves = page.locator(".desk-tabs [data-lang]")
            assert shelves.evaluate_all("els => els.map(e=>e.dataset.lang)") == ["ko","en","ja"]
            # The trip banner now belongs to the speaking route. Check the
            # actual hero on this screen, including the crop for each language.
            art=page.locator("#trial-round .traveler")
            expect(art).to_be_in_viewport()
            crops=set()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert shelves.last.bounding_box()["y"] + shelves.last.bounding_box()["height"] <= height
            for lang in ("ko", "en", "ja"):
                choose_language(page,lang)
                expect(page.locator(f"#trial-round .travel-{lang}")).to_be_visible()
                crop=art.evaluate("""async el=>{
                    const style=getComputedStyle(el);
                    const img=new Image();
                    img.src=style.backgroundImage.slice(5,-2);
                    await img.decode();
                    return [img.naturalWidth,img.naturalHeight,style.backgroundPosition];
                }""")
                assert crop[0]>=600 and crop[1]>=400 and crop[2] not in crops, (lang,crop)
                crops.add(crop[2])
                starter=page.locator("#trial-round .starter-letters")
                expect(starter).to_have_text({"ko":"ㄱ","en":"A","ja":"あ"}[lang]+"부터 배우기")
                expect(starter).to_be_in_viewport(ratio=1)
                assert starter.evaluate("""a=>{
                    const r=a.querySelector(".letter-label").getBoundingClientRect();
                    return r.height>=44 && a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                }""")
                page.locator(".desk-room").click()
                expect(page.locator(f".page-home.page-lang-{lang}")).to_be_visible()
                page.locator(".wordmark").click()
                expect(page.locator(".page-lobby")).to_be_visible()
                assert page.url==base
                page.reload()
                expect(page.locator(".page-lobby")).to_be_visible()
                assert page.url==base
                page.go_back()
                expect(page.locator(f".page-home.page-lang-{lang}")).to_be_visible()
                assert page.url==base+"#home"
                page.go_forward()
                expect(page.locator(".page-lobby")).to_be_visible()
                assert page.url==base
            # Legacy bookmarks and browser history use the same canonical main URL
            # on phone and desktop, without dropping unrelated query parameters.
            page.goto(base+"?keep=ok#lobby")
            expect(page.locator(".page-lobby")).to_be_visible()
            assert page.url==base+"?keep=ok"
            choose_language(page,"ja",enter=True)
            expect(page.locator(".page-home.page-lang-ja")).to_be_visible()
            page.locator(".wordmark").click()
            expect(page.locator(".page-lobby")).to_be_visible()
            assert page.url==base+"?keep=ok"
            page.reload()
            expect(page.locator(".page-lobby")).to_be_visible()
            assert page.url==base+"?keep=ok"
            page.go_back()
            expect(page.locator(".page-home.page-lang-ja")).to_be_visible()
            page.go_back()
            expect(page.locator(".page-lobby")).to_be_visible()
            assert page.url==base+"?keep=ok"
            page.goto(base + "?lang=ko#pictures")
            expect(page.locator("picture-words .picture-tile")).to_have_count(3)
            assert page.locator("[data-picture-choice]").all_text_contents() == ["", "", ""]
            for image in page.locator("picture-words .picture-tile").all():
                expect(image).to_have_attribute("role", "img")
                assert len(image.get_attribute("aria-label")) > 8
            box=page.locator("picture-words")
            ids=box.evaluate("el=>el.round.map(w=>w.id)")
            for i,word in enumerate(ids):
                box.locator("[data-picture-hint]").click()
                if i==0:
                    box.locator(f'[data-picture-choice]:not([data-picture-choice="{word}"])').first.click()
                box.locator(f'[data-picture-choice="{word}"]').click()
                if i<2: box.locator("[data-picture-next]").click()
            box.locator("[data-picture-redo]").click()
            expect(box).to_contain_text("1 / 1")
            box.locator("[data-picture-hint]").click()
            box.locator(f'[data-picture-choice="{ids[0]}"]').click()
            expect(box.locator("[data-picture-redo]")).to_have_count(0)
            box.locator('[data-action="finishPictures"]').click()
            expect(page.locator(".page-home")).to_be_visible()
            learned=page.evaluate("studyCloudLocal.snapshot().profiles[0].wordMemory.records.map(r=>r.id)")
            assert set(ids).issubset(learned)
            page.goto(base)
            choose_language(page,"ja",enter=True)
            page.locator('.daily-practice [data-action="start"]').click()
            expect(page.locator(".page-quiz")).to_be_visible()
            page.goto(base)
            expect(page.locator(".lobby-resume")).to_be_visible()
            page.locator(".lobby-resume").click()
            expect(page.locator(".page-quiz")).to_be_visible()
            page.goto(base + "?lang=ja#words")
            field = page.locator("#word-input")
            field.fill("gakkou")
            page.locator('[data-action="convertRomaji"]').click()
            expect(field).to_have_value("がっこう")
            page.reload()
            expect(field).to_have_value("がっこう")
            page.context.close()
        browser.close()
    print("LOBBY_OK 4 sizes, 3 languages, main navigation, direct resume and kana input")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as url:
            verify(url)
