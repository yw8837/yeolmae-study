"""Check taught reading, retry feedback, native audio and unchanged letter recall."""
import sys
from playwright.sync_api import expect, sync_playwright
from browser import wait_until, BROWSER_CHANNEL, ROOT, serving


def verify(browser, base):
    page = browser.new_page(viewport={"width": 320, "height": 740})
    page.set_default_timeout(6000)
    # The first navigation reads the entire release from disk. Keep the
    # six-second control deadline independent of that one-time load.
    page.set_default_navigation_timeout(30000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    expected = {
        "ko": ["ㄱ + ㅏ", "ㄴ + ㅏ"],
        "en": ["/eɪ/", "/dʒiː/", "zebra"],
        "ja": ["あ (1박)", "かさ"],
    }
    for lang, teaching in expected.items():
        page.goto(base + "?lang=" + lang + "#home")
        page.locator("[data-go=basics]").click()
        lesson = page.locator("foundation-reading")
        panel = lesson.locator("[data-foundation-panel]")
        expect(lesson).to_be_visible()
        expect(lesson).not_to_contain_text("음성 제작")
        if lang=="ko":
            demo=lesson
            expect(demo.locator("audio")).to_have_count(0)
            assert demo.locator(".hangul-sounds button").evaluate_all("els=>els.map(el=>el.dataset.sound)")==["기역","아","가"]
            demo.locator(".hangul-sounds button").first.click()
            expect(demo.locator("[data-letter-status]")).to_be_empty()
        elif lang=="en":
            expect(lesson.locator("audio")).to_have_count(0)
            assert lesson.locator(".alphabet-demo [data-sound]").evaluate_all("els=>els.map(el=>el.dataset.sound)")==["A","apple","ant"]
        else:
            audio = lesson.locator("audio")
            expect(audio).to_be_hidden()
            assert lesson.locator(".kana-demo [data-sound]").evaluate_all("bs=>bs.map(b=>b.dataset.sound)")==["あ","さ","あさ"]
            lesson.locator(".kana-series > summary").click()
            expect(audio).to_be_visible()
            expect(audio).to_have_attribute("controls", "")
            expect(audio).to_have_attribute("title", "기초 글자와 낱말 발음 · elevenlabs.io")
            expect(audio).to_have_attribute("aria-label", "기초 글자와 낱말 발음 · elevenlabs.io")
            assert page.title().endswith(" · elevenlabs.io")
            audio.evaluate("a=>a.load()")
            wait_until(page, "document.querySelector('foundation-reading audio').duration > 1")
            lesson.locator("[data-foundation-replay]").click()
            wait_until(page, "document.querySelector('foundation-reading audio').currentTime > 0.1")
            audio.evaluate("a=>a.pause()")
            audio.evaluate("a=>a.currentTime=Math.min(1.2,a.duration/2)")
            lesson.locator("[data-foundation-replay]").click()
            wait_until(page, "(() => {const a=document.querySelector('foundation-reading audio');return !a.paused && a.currentTime < 1;})()")
            lesson.locator(".kana-series > summary").click()
            wait_until(page,"document.querySelector('foundation-reading audio').paused")
        for index, text in enumerate(teaching):
            # Every new example must teach before exposing its question.
            expect(panel).to_contain_text(text)
            expect(panel.locator("[data-foundation-pick]")).to_have_count(0)
            panel.locator("[data-foundation-try]").click()
            answer = lesson.evaluate("e=>e.material.lessons[e.position].answer")
            if lang=="ja":
                expect(panel.locator("[data-foundation-pick]:enabled")).to_have_count(0)
                expect(panel.locator("[data-kana-text] strong")).to_be_empty()
                expect(lesson.locator(".kana-series")).to_be_hidden()
                panel.locator("[data-kana-prompt]").click()
                expect(panel.locator("[data-foundation-pick]:enabled")).to_have_count(3,timeout=12000)
                expect(panel.locator("[data-kana-text] strong")).to_be_empty()
            if index == 0:
                options = panel.locator("[data-foundation-pick]")
                assert options.count() >= 2
                order=options.all_text_contents()
                options.nth((answer + 1) % options.count()).click()
                expect(panel.locator("[data-foundation-feedback]")).to_contain_text("정답 · ")
                expect(panel.locator("[data-foundation-next]")).to_have_count(0)
                if lang=="ja":
                    assert panel.locator(".kana-difference button").evaluate_all("bs=>bs.map(b=>b.dataset.sound)")==["あ","あさ"]
                panel.locator("[data-foundation-try]").click()
                assert order!=options.all_text_contents()
                if lang=="ja":
                    expect(panel.locator("[data-foundation-pick]:enabled")).to_have_count(0)
                    panel.locator("[data-kana-text] summary").click()
                    expect(panel.locator("[data-kana-text] strong")).to_have_text("あさ")
            panel.locator(f"[data-foundation-pick='{answer}']").click()
            expect(panel.locator("[data-foundation-feedback]")).to_contain_text("맞았어요")
            panel.locator("[data-foundation-next]").click()
        expect(panel).to_contain_text("읽기 연습을 마쳤어요")
        expect(panel.locator(".corrections article")).to_have_count(1)
        panel.locator("[data-foundation-restart]").click()
        expect(panel).to_contain_text(teaching[0])
        # Reading practice does not replace or complete the independent recall activity.
        letters = page.locator("study-letters")
        expect(letters.locator("[data-recall=forward]")).to_be_visible()
        expect(letters.locator("[data-recall=reverse]")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser, base)
        if "--portable" in sys.argv:
            verify(browser, (ROOT / "열매스터디.html").as_uri())
        browser.close()
    print("BASICS_TRANSFER_OK three languages: teaching, reading, retries, playable audio, recall controls")
