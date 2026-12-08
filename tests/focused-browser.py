"""Follow the learner-facing paths for dialogue choices and fresh exam passages."""
import sys
from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, serving


def verify(base):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        for lang, owner in (("en","toeic"),("ja","jlpt")):
            page=browser.new_page(viewport={"width":390,"height":844}, reduced_motion="reduce")
            page.set_default_timeout(7000)
            errors=[]
            page.on("pageerror",lambda exc: errors.append(str(exc)))
            page.on("dialog",lambda dialog: dialog.accept())
            page.goto(base+"?lang="+lang+"#home")
            def action(name):
                return page.locator(f'[data-action="{name}"]:visible').first
            page.get_by_text("상황 골라 말하기",exact=True).click()
            page.locator(".practice-tier > summary").first.click()
            page.locator("[data-scenario]:visible").first.click()
            action("reveal").click()
            action("coverModel").click()
            expect(page.locator("#sample-response")).to_be_hidden()
            action("coverModel").click()
            expect(page.locator("#sample-response")).to_be_visible()
            action("self-yes").click()
            action("next").click()
            widget=page.locator("malssi-dictation")
            widget.locator("summary").click()
            transcript=widget.get_attribute("data-transcript")
            widget.locator("textarea").fill(transcript)
            widget.get_by_role("button").click()
            expect(widget).to_contain_text("원문과 일치해요")
            page.locator("[data-answer]").first.click()
            action("next").click()
            branch=page.locator("[data-branch='1']")
            branch.click()
            expect(branch).to_have_attribute("aria-pressed","true")
            for theme in range(2):
                for width,height in [(320,568),(390,844),(844,390),(768,1024),(1280,800)]:
                    page.set_viewport_size({"width":width,"height":height})
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),(lang,width,theme)
                    for choice in page.locator("[data-branch]").all():
                        box=choice.bounding_box()
                        assert box and box["width"]>=44 and box["height"]>=44,(lang,width,box)
                action("theme").click()
            page.set_viewport_size({"width":390,"height":844})
            prompt=page.locator("main h1").inner_text()
            page.reload()
            expect(page.locator("main h1")).to_have_text(prompt)
            expect(branch).to_have_attribute("aria-pressed","true")
            action("reveal").click()
            action("self-no").click()
            action("next").click()
            expect(page.locator(".result-actions [data-scenario]")).to_be_visible()
            page.locator('[data-go="courses"]:visible').first.click()
            group=page.locator(f'[data-course-id="{owner}"]')
            if group.get_attribute("open") is None:
                group.locator("summary").first.click()
            group.locator('[data-level="0"]').first.click()
            practice=page.locator(".practice-menu").filter(has=page.locator("[data-skill]")).first
            practice.locator("summary").first.click()
            practice.locator("[data-skill]").first.click()
            expect(page.locator(".page-quiz")).to_be_visible()
            action("finishRun").click()
            expect(page.locator(".page-home")).to_be_visible()
            page.locator(".practice-menu").filter(has=page.locator("[data-lab]")).locator("summary").first.click()
            page.locator("[data-lab]:visible").first.click()
            for _ in range(3):
                page.locator("[data-answer]:visible").first.click()
                action("next").click()
            expect(page.get_by_role("button",name="다른 조건으로 풀기")).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert not errors,errors
            page.context.close()
        browser.close()
    print("FOCUSED_BROWSER_OK",base)


if __name__=="__main__":
    if len(sys.argv)>1:
        verify(sys.argv[1])
    else:
        with serving() as base:
            verify(base)
