"""Disposable-profile integration checks for letter-group navigation and saved completion.

Run after building: python tests/letter-index-browser.py [optional local URL]
Never loads a user's device/browser profile or an authenticated account.
"""
import sys

from playwright.sync_api import sync_playwright, expect
from browser import BROWSER_CHANNEL, serving


def check(browser, base, lang):
    context = browser.new_context(
        viewport={"width": 320, "height": 700}, is_mobile=True, has_touch=True,
        reduced_motion="reduce", timezone_id="Asia/Seoul", service_workers="block",
    )
    page = context.new_page()
    failures = []
    page.on("pageerror", lambda error: failures.append(str(error)))
    page.set_default_timeout(9500)

    def snapshot():
        return page.evaluate("studyCloudLocal.snapshot()")

    def enter(resuming=False):
        # The most recent lesson moves from the list into the primary button.
        # A returning reader sees the next letters before the examples.
        intro=page.locator("#trial-round .starter-letters")
        if resuming:
            expect(intro).to_have_count(0)
            page.locator(".desk-start .primary[data-entry-view=basics]").tap()
        else:
            expect(page.locator("[data-quick][data-entry-view=basics]")).to_have_count(1)
            expect(intro).to_have_text({"ko":"ㄱ","en":"A","ja":"あ"}[lang]+"부터 배우기")
            expect(intro).to_have_attribute("href",f"?lang={lang}#basics")
            expect(intro).to_be_in_viewport(ratio=1)
            intro.locator(".traveler").tap()
        jump=page.locator(".page-heading [data-basics-jump]")
        expect(jump).to_have_attribute("data-basics-jump","reading" if resuming else "letters")
        if not resuming:
            jump.tap()
        expect(page.locator("study-letters")).to_be_visible()

    def geometry(index):
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), lang
        assert index.locator("summary, [data-letter-group]").evaluate_all("""els=>els.every(el=>{
          const r=el.getBoundingClientRect();
          return r.width>=44 && r.height>=44 && r.left>=-1 && r.right<=innerWidth+1;
        })"""), lang

    try:
        page.goto(base + "?lang=" + lang)
        enter()
        letters = page.locator("study-letters")
        index = letters.locator(".letter-index")
        expect(index.locator("summary")).to_contain_text("전체 글자 보기")
        assert not index.evaluate("el=>el.open")
        before = snapshot()
        expect(letters.locator('[name="alphabet"]')).to_have_value("0")
        expect(letters.locator('[name="letter-set"]')).to_have_value("0")
        expected = letters.evaluate("""el=>el.decks.flatMap((d,i)=>d.groups.map((g,j)=>({
          key:i+'-'+j, glyphs:g.cards.map(c=>c.glyph).join(' '), count:g.cards.length
        })))""")
        index.locator("summary").tap()
        expect(index.locator("[data-letter-group]")).to_have_count(len(expected))
        expect(index.locator("[data-complete=true]")).to_have_count(0)
        for row in expected:
            button = index.locator(f'[data-letter-group="{row["key"]}"]')
            expect(button.locator("[data-letter-index-glyphs]")).to_have_text(row["glyphs"])
            expect(button.locator(":scope > small")).to_contain_text(f'{row["count"]}자')
        geometry(index)

        # Duplicate and malformed completion labels never inflate totals. This changes
        # only this disposable component's input attribute, never the storage model.
        original = letters.get_attribute("data-completed") or ""
        letters.evaluate("el=>el.setAttribute('data-completed','0-0,0-0,1-0,bogus,999-999')")
        valid = letters.evaluate("el=>el.decks.length>1?2:1")
        expect(index.locator("[data-complete=true]")).to_have_count(valid)
        expect(index.locator("[data-letter-index-total]")).to_have_text(f"{valid}/{len(expected)}묶음 완료")
        assert index.evaluate("el=>el.open")
        assert snapshot() == before
        letters.evaluate("(el,value)=>el.setAttribute('data-completed',value)", original)

        # Each visible row changes the real deck/group used by listening and recall.
        index.locator('[data-letter-group="0-1"]').tap()
        expect(letters.locator('[name="alphabet"]')).to_have_value("0")
        expect(letters.locator('[name="letter-set"]')).to_have_value("1")
        expect(index.locator('[data-letter-group="0-1"]')).to_have_attribute("aria-current", "true")
        glyphs = letters.evaluate("el=>el.group.cards.map(c=>c.glyph)")
        if lang == "en":
            expect(letters.locator(".alphabet-pairs > div > button:first-child b")).to_have_text(glyphs)
            words = letters.evaluate("el=>el.group.cards.map(c=>c.word)")
            expect(letters.locator(".alphabet-pairs > div > button:last-child b")).to_have_text(words)
            for word in words:
                assert word not in index.locator('[data-letter-group="0-1"] [data-letter-index-glyphs]').inner_text()
            assert letters.locator(".alphabet-pairs [data-action=letterSound]").count() == len(glyphs) * 2
        else:
            expect(letters.locator(".letter-cards b")).to_have_text(glyphs)
            assert letters.locator(".letter-cards [data-action=letterSound]").count() == len(glyphs)
        if lang in ("ko", "ja"):
            index.locator('[data-letter-group="1-0"]').tap()
            expect(letters.locator('[name="alphabet"]')).to_have_value("1")
            expect(letters.locator('[name="letter-set"]')).to_have_value("0")
            expect(letters.locator(".letter-cards b")).to_have_text(letters.evaluate("el=>el.group.cards.map(c=>c.glyph)"))
            index.locator('[data-letter-group="0-1"]').tap()
        assert snapshot() == before

        # Finishing the queue alone is still unrecorded; the explicit existing
        # save button records precisely the selected group, then survives reopening.
        letters.locator('[data-recall="forward"]').tap()
        while letters.locator("[data-pick-letter]").count():
            correct = letters.evaluate("el=>el.choices.indexOf(el.current)")
            letters.locator(f'[data-pick-letter="{correct}"]').tap()
            letters.locator("[data-next-letter]").tap()
        expect(letters.locator(".letter-finish")).to_contain_text("모두 맞혔어요")
        letters.locator(".letter-index summary").tap()
        expect(letters.locator('.letter-index [data-letter-group="0-1"]')).to_have_attribute("data-complete", "false")
        assert snapshot() == before
        letters.locator("[data-finish-letters]").tap()
        # A tap returns before the Web Lock has committed the group.
        expect(letters).to_have_count(0)
        saved = snapshot()
        profile = saved["profiles"][0]
        assert profile["foundation"][lang] == ["0-1"], (lang, profile.get("foundation"))
        page.goto(base + "?lang=" + lang)
        enter(resuming=True)
        letters.locator(".letter-index summary").tap()
        expect(letters.locator('.letter-index [data-letter-group="0-1"]')).to_have_attribute("data-complete", "true")
        expect(letters.locator('.letter-index [data-letter-group="0-1"]')).to_contain_text("묶음 완료")
        expect(letters.locator(".letter-index [data-complete=true]")).to_have_count(1)
        expect(letters.locator("[data-letter-index-total]")).to_have_text(f"1/{len(expected)}묶음 완료")
        geometry(letters.locator(".letter-index"))
        assert snapshot() == saved
        assert not failures, failures
    finally:
        context.close()


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            for lang in ("ko", "en", "ja"):
                check(browser, base, lang)
        finally:
            browser.close()
    print("LETTER_INDEX_OK anonymous KO/EN/JA, all glyphs, actual group navigation, separate letter/word sounds, explicit saved group completion, 320px targets")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as url:
            verify(url)
