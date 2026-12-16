"""Check what a new and a returning learner can reach without scrolling."""
import sys

from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, serving


def check_visible_action(page, action):
    expect(action).to_be_visible()
    bounds = action.bounding_box()
    nav = page.locator(".mobile-nav")
    bottom = nav.bounding_box()["y"] if nav.is_visible() else page.viewport_size["height"]
    assert bounds["y"] >= 0 and bounds["y"] + bounds["height"] <= bottom, (bounds, bottom)
    assert bounds["height"] >= 44, (page.viewport_size, bounds, action.evaluate("""el=>({
        control:el.dataset.go||el.dataset.action||el.className, minHeight:getComputedStyle(el).minHeight,
        stylesheets:document.styleSheets.length, fonts:document.fonts.status
    })"""))


def verify(base):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=BROWSER_CHANNEL)
        for width, height in [(320, 568), (390, 844), (768, 1024), (1280, 800)]:
            for lang in ("ko", "en", "ja"):
                page = browser.new_page(viewport={"width": width, "height": height})
                page.goto(f"{base}?lang={lang}#home")
                check_visible_action(page, page.locator('.foundation-cover [data-go="basics"]'))
                check_visible_action(page, page.locator(".learn-korean-link"))
                page.locator('.daily-practice [data-action="start"]').click()
                expect(page.locator(".page-quiz")).to_be_visible()
                page.locator('[data-go="home"]:visible').first.click()
                check_visible_action(page, page.locator('[data-action="resume"]'))
                page.locator('[data-action="resume"]').click()
                expect(page.locator(".page-quiz")).to_be_visible()
                page.context.close()
        browser.close()
    print("HOME_ACTIONS_OK 3 languages, 4 viewports, first lesson and resume")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as url:
            verify(url)
