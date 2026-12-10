"""Exercise the reading stage selector, keyboard access and eight-word study flow."""
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, serving


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        page = browser.new_page(viewport={"width": 360, "height": 800})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("dialog", lambda dialog: dialog.accept())
        page.goto(base + "?lang=ja#kanji")
        tabs = page.get_by_role("tab")
        panel = page.get_by_role("tabpanel")
        expect(tabs).to_have_count(3)
        expect(panel).to_have_count(1)
        expect(panel.locator("tbody tr")).to_have_count(8)
        expect(tabs.nth(0)).to_have_attribute("aria-selected", "true")
        assert tabs.nth(2).bounding_box()["y"] < 650, "All stages are near the top on mobile"
        tabs.nth(2).click()
        expect(panel).to_have_attribute("data-reading-level", "2")
        expect(panel.get_by_role("heading")).to_have_text("중등 상용한자")
        expect(panel.locator("tbody tr")).to_have_count(8)
        assert page.locator(".reading-words").count() == 1
        expect(tabs.nth(2)).to_be_focused()
        page.keyboard.press("Home")
        expect(tabs.nth(0)).to_have_attribute("aria-selected", "true")
        expect(tabs.nth(0)).to_be_focused()
        page.keyboard.press("ArrowLeft")
        expect(tabs.nth(2)).to_have_attribute("aria-selected", "true")
        page.keyboard.press("ArrowRight")
        expect(tabs.nth(0)).to_have_attribute("aria-selected", "true")
        page.keyboard.press("End")
        expect(tabs.nth(2)).to_be_focused()
        page.keyboard.press("Tab")
        expect(panel).to_be_focused()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        cache = Path(__file__).resolve().parents[1] / ".cache"
        cache.mkdir(exist_ok=True)
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=str(cache / "japanese-readings-mobile.png"), full_page=True)
        page.set_viewport_size({"width": 1180, "height": 900})
        expect(panel.locator("thead")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=str(cache / "japanese-readings-desktop.png"), full_page=True)
        panel.locator("[data-reading-level-start]").click()
        expect(page.locator('label[for="response-draft"]')).to_have_text("일본어 읽기")
        expect(page.locator(".spell-hint")).to_have_count(0)
        for _ in range(8):
            expect(page.locator("#response-draft")).to_be_editable()
            reading = page.evaluate("""() => {
                const db = JSON.parse(localStorage.getItem('malssi-garden-v2'));
                const person = db.profiles.find(p => p.id ===
                    (sessionStorage.getItem('malssi-active-profile') || db.active)) || db.profiles[0];
                return window.MALSSI_COURSES.flatMap(c => c.levels.flatMap(l => l.items))
                    .find(q => q.id === person.run.queue[person.run.position]).model;
            }""")
            assert reading not in page.locator(".question-card").inner_text()
            page.locator("#response-draft").fill(reading)
            page.get_by_role("button", name="답 확인", exact=True).click()
            expect(page.locator(".answer-feedback")).to_contain_text("정답이에요")
            page.locator('[data-action="next"]').click()
        expect(page.get_by_role("heading", name="학습 결과")).to_be_visible()
        page.locator('a[href="#kanji"]').click()
        expect(page.get_by_role("tabpanel")).to_have_attribute("data-reading-level", "2")
        expect(page.get_by_role("tabpanel")).to_contain_text("만난 단어 8 /")
        expect(page.get_by_role("tabpanel").locator("tbody tr")).to_have_count(8)
        assert not errors, errors
        browser.close()
    print("JAPANESE_READINGS_BROWSER_OK three stage tabs; one eight-word panel; keyboard; mobile/desktop; saved stage and progress")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as url:
            verify(url)
