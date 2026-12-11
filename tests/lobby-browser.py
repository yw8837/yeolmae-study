"""Exercise the public front door, language deep links, and saved practice."""
import sys

from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, serving


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        for width, height in [(320, 568), (390, 844), (768, 1024), (1280, 800)]:
            page = browser.new_page(viewport={"width": width, "height": height})
            page.goto(base)
            expect(page.locator("#lobby-title")).to_be_visible()
            shelves = page.locator(".subject-row")
            assert shelves.evaluate_all("els => els.map(e=>e.dataset.enterLanguage)") == ["ko","en","ja"]
            assert page.locator(".entry-still img").evaluate("img => img.complete && img.naturalWidth > 0")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert shelves.last.bounding_box()["y"] + shelves.last.bounding_box()["height"] <= height
            for lang in ("ko", "en", "ja"):
                page.locator(f'.subject-row[data-enter-language="{lang}"]').click()
                expect(page.locator(f".page-home.page-lang-{lang}")).to_be_visible()
                page.locator(".wordmark").click()
            page.goto(base + "?lang=ko#pictures")
            expect(page.locator("picture-words .picture-tile")).to_have_count(3)
            assert page.locator("[data-picture-choice]").all_text_contents() == ["", "", ""]
            for image in page.locator("picture-words .picture-tile").all():
                expect(image).to_have_attribute("role", "img")
                assert len(image.get_attribute("aria-label")) > 8
            page.goto(base)
            page.locator('.subject-row[data-enter-language="ja"]').click()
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
