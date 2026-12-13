"""Exercise the public front door, language deep links, and saved practice."""
import sys

from playwright.sync_api import expect, sync_playwright
from browser import choose_language, BROWSER_CHANNEL, serving


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        # A stalled first visit must be recoverable before the learning engine loads.
        cold = browser.new_page(viewport={"width": 320, "height": 568}, service_workers="block")
        cold.route("**/engine.js", lambda route: route.abort("connectionfailed"), times=1)
        cold.goto(base+"?lang=ja#home")
        expect(cold.locator("#opening-message")).to_contain_text("열지 못했어요")
        expect(cold.locator("#opening-retry")).to_be_visible()
        assert cold.evaluate("document.documentElement.scrollWidth <= innerWidth")
        cold.locator("#opening-retry").click()
        expect(cold.locator(".page-home.page-lang-ja")).to_be_visible()
        expect(cold.locator("#opening-message")).to_have_count(0)
        cold.context.close()
        for width, height in [(320, 568), (390, 844), (768, 1024), (1280, 800)]:
            page = browser.new_page(viewport={"width": width, "height": height})
            page.goto(base)
            expect(page.locator("#lobby-title")).to_be_visible()
            shelves = page.locator(".desk-tabs [data-lang]")
            assert shelves.evaluate_all("els => els.map(e=>e.dataset.lang)") == ["ko","en","ja"]
            assert page.locator(".entry-still img").evaluate("img => img.complete && img.naturalWidth > 0")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert shelves.last.bounding_box()["y"] + shelves.last.bounding_box()["height"] <= height
            for lang in ("ko", "en", "ja"):
                choose_language(page,lang,enter=True)
                expect(page.locator(f".page-home.page-lang-{lang}")).to_be_visible()
                page.locator(".wordmark").click()
            page.goto(base + "?lang=ko#pictures")
            expect(page.locator("picture-words .picture-tile")).to_have_count(3)
            assert page.locator("[data-picture-choice]").all_text_contents() == ["", "", ""]
            for image in page.locator("picture-words .picture-tile").all():
                expect(image).to_have_attribute("role", "img")
                assert len(image.get_attribute("aria-label")) > 8
            box=page.locator("picture-words")
            ids=box.evaluate("el=>el.round.map(w=>w.id)")
            for i,word in enumerate(ids):
                if i==0:
                    box.locator(f'[data-picture-choice]:not([data-picture-choice="{word}"])').first.click()
                box.locator(f'[data-picture-choice="{word}"]').click()
                if i<2: box.locator("[data-picture-next]").click()
            box.locator("[data-picture-redo]").click()
            expect(box).to_contain_text("1 / 1")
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
