"""Exercise the picture vocabulary game, cumulative growth and JLPT word levels."""
import sys

from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, serving


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        page = browser.new_page(viewport={"width": 320, "height": 568})
        page.goto(base + "?lang=ko#home")
        expect(page.locator(".growing-seed h2")).to_contain_text("씨앗")
        terms = set()
        for _ in range(2):
            page.locator('[data-go="basics"]').click()
            page.locator(".picture-lesson > summary").click()
            game = page.locator("picture-words")
            for index in range(3):
                game.locator("summary").click()
                term = game.locator("details p").inner_text()
                assert term not in terms
                terms.add(term)
                word_id = game.evaluate("e=>e.round[e.index].id")
                game.locator(f'[data-picture-choice]:not([data-picture-choice="{word_id}"])').first.click()
                expect(game.get_by_role("status")).to_contain_text("다른 그림")
                expect(game.locator(f'[data-picture-choice="{word_id}"] .picture-tile')).to_have_attribute("role", "img")
                assert game.locator(f'[data-picture-choice="{word_id}"]').get_attribute("aria-label") != term
                game.locator(f'[data-picture-choice="{word_id}"]').click()
                if index < 2:
                    game.locator("[data-picture-next]").click()
            game.get_by_role("button", name="단어장에 담고 마치기").click()
            expect(page.locator(".growing-seed")).to_contain_text("공부한 날 1일")
        page.reload()
        expect(page.locator(".growing-seed h2")).to_contain_text("새싹")
        page.locator('[data-go="words"]:visible').first.click()
        expect(page.locator(".word-stage-progress")).to_contain_text("그림 낱말 놀이")
        expect(page.locator('[data-young-phase="ready"]')).to_be_visible()
        expect(page.locator("#word-input,.word-blank")).to_have_count(0)
        assert page.evaluate("""() => {
          const db=JSON.parse(localStorage.getItem("malssi-garden-v2"));
          const id=sessionStorage.getItem("malssi-active-profile")||db.active;
          const p=db.profiles.find(p=>p.id===id)||db.profiles[0];
          const stats=WordMemory.stats(p,MALSSI_WORDS,"ko");
          return stats.seen===6 && stats.tested===0;
        }"""), "Six previously met picture words remain recorded separately from this new round and delayed checks"
        page.goto(base + "?lang=ja#home")
        for index in (0, 2, 4):
            page.locator(".learner-paths > summary").click()
            page.locator('[data-path-level="jlpt"]').select_option(str(index))
            page.locator('[data-start-path="jlpt"][data-path-mode="words"]').click()
            expect(page.locator("#word-level")).to_have_value(str(index))
            expect(page.locator(".word-stage-progress")).to_contain_text(f"JLPT N{5-index}")
            page.locator('[data-go="home"]:visible').first.click()
        expect(page.locator(".growing-seed")).to_contain_text("공부한 날 1일")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        # Two different picture rounds on the same day earn one outfit.
        page.goto(base + "?lang=ko")
        journal=page.locator(".seed-path")
        expect(journal.locator("summary")).to_contain_text("오늘 새 옷을 받았어요")
        journal.locator("summary").click()
        expect(journal.locator(".suit-shelf")).to_contain_text("1/12")
        journal.locator(".suit-shelf").click()
        expect(page.locator(".suit-rack .waiting")).to_have_count(11)
        page.locator(".suit-wear").click()
        expect(page.locator(".desk-lesson .suit-pos-0")).to_be_visible()
        assert journal.evaluate("e=>e.open")
        page.reload()
        expect(page.locator(".desk-lesson .suit-pos-0")).to_be_visible()
        assert page.evaluate("studyCloudLocal.snapshot().profiles[0].days.length===1")
        expect(page.locator(".starter-letters")).to_be_visible()
        page.locator(".starter-letters").click()
        expect(page.locator(".picture-lesson")).to_be_visible()
        browser.close()
    print("SELF_STUDY_OK six picture words, retry, shared growth, three JLPT levels, first outfit and letters")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as url:
            verify(url)
