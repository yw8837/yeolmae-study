"""Mobile English reconstruction in a fresh profile with no real account."""
import sys
from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright


def verify(browser, base):
    page = browser.new_page(viewport={"width":360,"height":760},is_mobile=True,has_touch=True)
    page.set_default_timeout(15000)
    errors = []
    page.on("pageerror", lambda error: errors.append(error.name))
    page.goto(base+"#words")
    page.locator("#word-level").select_option("5")
    expect(page.locator(".us-ipa")).to_have_count(0)
    page.locator("[data-unknown]").tap()
    page.locator("[data-action=nextWord]").tap()
    page.locator("#word-input").fill("anomly")
    page.locator("#word-answer [type=submit]").tap()
    expect(page.locator(".us-ipa")).to_have_text("/əˈnɑməli/")
    expect(page.locator(".spell-contrast strong").last).to_have_text("a")
    expect(page.locator(".word-context mark")).to_have_text("anomaly")
    store = "JSON.stringify(studyCloudLocal.snapshot())"
    before = page.evaluate(store)
    (ROOT/"output").mkdir(exist_ok=True)
    page.evaluate("scrollTo(0,0)")
    page.screenshot(path=ROOT/"output"/"voca27.png")
    page.locator("[data-assemble]").tap()
    expect(page.locator(".word-head")).not_to_be_visible()
    expect(page.locator(".word-context")).not_to_be_visible()
    keys = page.locator(".assemble-keys")
    for width in (320,390,768,1366,360):
        page.set_viewport_size({"width":width,"height":760})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    for index, tile in enumerate(["ly","a","no","ma","ly"]):
        keys.get_by_role("button",name=tile,exact=True).tap()
        if index<4:
            expect(page.locator(".assemble-fruits .ripe")).to_have_count(index)
        if index==2:
            page.screenshot(path=ROOT/"output"/"voca27-play.png")
    expect(page.locator(".word-feedback-status")).to_contain_text("완성했어요")
    page.locator("[data-assemble]").tap()
    page.locator(".assemble-top button").tap()
    assert page.evaluate(store)==before
    assert not errors,errors
    page.context.close()


if __name__=="__main__":
    with serving() as base,sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser,sys.argv[1] if len(sys.argv)>1 else base)
        browser.close()
    print("SPELLING_OK anomaly IPA, error contrast, hidden answer, assembly, original score, five widths")
