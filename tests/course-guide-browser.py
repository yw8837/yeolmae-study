"""Beginner course choices, concrete stage previews and existing selection/resume paths."""
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, serving


def verify(base):
    artifacts = Path(__file__).resolve().parents[1] / ".cache"
    artifacts.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        for lang, course, level in (("en", "english", 0), ("ja", "japanese", 4), ("ko", "korean", 1)):
            context = browser.new_context(viewport={"width": 360, "height": 800})
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("dialog", lambda dialog: dialog.accept())
            page.goto(base + "?lang=" + lang + "#courses")

            def profile():
                return page.evaluate("""() => {
                    const db=JSON.parse(localStorage.getItem('malssi-garden-v2'));
                    return db.profiles.find(p=>p.id===(sessionStorage.getItem('malssi-active-profile')||db.active))||db.profiles[0];
                }""")

            def courses():
                page.locator('[data-go="courses"]:visible').first.click()
                expect(page.locator(".page-courses")).to_be_visible()

            expect(page.locator(".course-onramp")).to_contain_text("처음이라면")
            expect(page.locator('.course-onramp a[href="#basics"]')).to_have_text("글자·소리부터 (추천)")
            page.locator('.course-onramp a[href="#basics"]').click()
            expect(page.get_by_role("heading", name="글자와 소리 익히기")).to_be_visible()
            expect(page.locator(f'foundation-reading[data-code="{lang}"]')).to_be_visible()
            expect(page.locator(f'study-letters[data-code="{lang}"]')).to_be_visible()
            courses()
            expect(page.locator(".course-shortcuts button").first).to_be_visible()
            assert page.locator(".level-example q").count() > 5
            page.locator("[data-course-begin]").click()
            expect(page.locator(".page-quiz")).to_be_visible()
            assert profile()["courseId"] == course and profile()["levelIndex"] == level
            page.locator("[data-answer]").first.click()
            expect(page.locator(".answer-feedback")).to_be_visible()
            saved = profile()["run"]
            courses()
            page.locator('.course-bottom [data-action="resume"]').click()
            expect(page.locator(".answer-feedback")).to_be_visible()
            assert profile()["run"] == saved
            courses()
            if lang == "en":
                expect(page.locator(".course-exam-guide")).to_contain_text("TOEIC · 회사와 일상 업무")
                expect(page.locator(".course-exam-guide")).to_contain_text("TOEFL · 대학 생활과 학술 내용")
                for exam in ("toeic", "toefl"):
                    page.locator(f'[data-course-jump="{exam}"]').click()
                    expect(page.locator(f'[data-exam-course="{exam}"]')).to_have_attribute("open", "")
                    expect(page.locator(f'[data-exam-course="{exam}"] .level-row').first).to_be_visible()
                page.locator('[data-course="toefl"][data-level="5"]').click()
                expect(page.locator(".page-home")).to_be_visible()
                assert profile()["courseId"] == "toefl" and profile()["levelIndex"] == 5
                courses()
            elif lang == "ja":
                page.locator('[data-course-jump="jlpt"]').click()
                for index, grade in enumerate(("N5", "N4", "N3", "N2", "N1")):
                    expect(page.locator(f'[data-course="jlpt"][data-level="{index}"] strong')).to_contain_text(grade)
                page.locator('[data-course="jlpt"][data-level="4"]').click()
                expect(page.locator(".page-home")).to_be_visible()
                assert profile()["courseId"] == "jlpt" and profile()["levelIndex"] == 4
                courses()
                page.locator('.course-bottom [data-action="exam"]').click()
                expect(page.locator(".page-quiz")).to_be_visible()
                assert profile()["run"]["mode"] == "exam"
                courses()
            else:
                page.locator('[data-course-jump="topik"]').click()
                expect(page.locator('[data-course="topik"][data-level="0"] strong')).to_contain_text("TOPIK I")
                expect(page.locator('[data-course="topik"][data-level="5"] strong')).to_contain_text("TOPIK II")
            for width in (320, 360, 1180):
                page.set_viewport_size({"width": width, "height": 900})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (lang, width)
                if width in (360, 1180):
                    page.evaluate("window.scrollTo(0,0)")
                    page.screenshot(path=str(artifacts / f"course-guide-{lang}-{width}.png"), full_page=True)
            page.locator('.course-catalog-heading [data-go="papers"]').click()
            expect(page.get_by_role("heading", name="고급 실전 세트", exact=True)).to_be_visible()
            assert not errors, (lang, errors)
            context.close()
        browser.close()
    print("COURSE_GUIDE_BROWSER_OK three languages; foundations; quick starts; examples; JLPT grades; TOEIC/TOEFL; selection/resume/exam; 320/360/1180px")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as url:
            verify(url)
