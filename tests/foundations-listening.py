"""Verify that lessons teach first and recorded questions work on the release build."""
from playwright.sync_api import expect, sync_playwright
from browser import wait_until, BROWSER_CHANNEL, ROOT, serving


def check(browser, base):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.set_default_timeout(5000)
    # The self-contained file loads the whole MP3 collection on navigation.
    # Keep the normal five-second interaction limit and hosted deadline.
    if base.startswith("file:"):
        page.set_default_navigation_timeout(30000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    for lang in ("ko", "en", "ja"):
        page.goto(base + "?lang=" + lang + "#home")
        expect(page.locator(".foundation-cover")).to_be_visible()
        expect(page.locator("[data-answer],[data-begin-answer]")).to_have_count(0)
        page.locator("[data-go=basics]").click()
        box = page.locator("study-letters")
        box.locator("[data-recall=forward]").click()
        while box.locator("[data-pick-letter]").count():
            index = box.evaluate("e=>e.choices.indexOf(e.current)")
            box.locator(f"[data-pick-letter='{index}']").click()
            box.locator("[data-next-letter]").click()
        box.locator("[data-finish-letters]").click()
        expect(page.locator(".lesson-position")).to_contain_text("1/")
        page.reload()
        expect(page.locator(".lesson-position")).to_contain_text("1/")
        assert page.locator("[data-recording]").count() == {"ko":6,"en":8,"ja":5}[lang]
        clips = page.locator("[data-recording]").evaluate_all("els=>els.map(e=>e.dataset.recording)")
        for clip in clips:
            page.locator("summary").filter(has_text="상황별 듣기").click()
            page.locator(f"[data-recording='{clip}']").click()
            expect(page.locator(".page-quiz")).to_be_visible()
            audio = page.locator(".page-quiz .audio-block audio")
            expect(audio).to_be_visible()
            assert audio.get_attribute("title").endswith(" · elevenlabs.io")
            assert audio.get_attribute("aria-label").endswith(" · elevenlabs.io")
            assert page.title().endswith(" · elevenlabs.io")
            expect(page.locator(".audio-block")).not_to_contain_text("음성 제작")
            wait_until(page, "document.querySelector('audio')?.duration > 1")
            audio.evaluate("a=>a.play()")
            wait_until(page, "document.querySelector('audio').currentTime>0")
            page.locator("[data-answer]").first.click()
            page.locator("[data-action=next]").click()
            expect(page.locator("audio")).to_be_visible()
            page.locator("[data-answer]").first.click()
            page.locator("[data-action=next]").click()
            page.locator("[data-go=home]:visible").first.click()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        check(browser, base)
        check(browser, (ROOT / "열매스터디.html").as_uri())
        browser.close()
    print("FOUNDATIONS_LISTENING_OK web and portable, three languages, nineteen playable scenes each")

