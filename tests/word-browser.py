"""Exercise the real notebook UI with a simulated clock in isolated Edge profiles."""
from datetime import datetime, timezone, timedelta
from playwright.sync_api import sync_playwright, expect
from browser import BROWSER_CHANNEL, serving


def verify(base, browser):
    start = datetime(2026, 3, 1, 12, tzinfo=timezone.utc)
    context = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.clock.set_fixed_time(start)
    page.goto(base + "#words")
    page.bring_to_front()
    feedback = page.locator("[data-word-feedback]")
    action = lambda name: page.locator(f'[data-action="{name}"]:visible').first
    form = page.locator("#word-answer")
    measure = page.locator(".word-measure:not(.word-lookup)")

    def submit(answer):
        form.locator("input").fill(answer)
        form.locator('[type="submit"]').click()
        expect(feedback).to_be_visible()

    def stats(lang):
        return page.evaluate("""lang => {
          const db=JSON.parse(localStorage.getItem("malssi-garden-v2"));
          const id=sessionStorage.getItem("malssi-active-profile") || db.active;
          const profile=db.profiles.find(p=>p.id===id) || db.profiles[0];
          return WordMemory.stats(profile,MALSSI_WORDS,lang);
        }""", lang)

    expect(form).to_have_attribute("data-id", "deck-en-book")
    expect(page.locator(".word-prompt")).not_to_contain_text("book")
    expect(action("hearWord")).to_have_count(0)
    page.locator("[data-unknown]").click()
    expect(feedback.locator("h2")).to_have_text("book")
    expect(feedback.locator(".word-translation")).to_be_visible()
    assert stats("en")["tested"] == 0
    page.clock.set_fixed_time(start + timedelta(days=8))
    page.reload()
    expect(page.locator("[data-word-mode]")).to_have_attribute("data-word-mode", "check")
    expect(page.locator(".word-prompt")).to_contain_text("librarian")
    expect(page.locator(".word-exercise")).not_to_contain_text("book")
    page.locator('[data-go="records"]:visible').first.click()
    expect(page.locator(".word-record")).to_contain_text("아직")
    page.locator('[data-go="words"]:visible').first.click()
    assert stats("en")["tested"] == 0
    submit("  BOOK  ")
    assert stats("en")["gained"] == stats("en")["paired"] == stats("en")["tested"] == 1
    measure.locator("summary").click()
    expect(measure).to_contain_text("1개 중 1개")
    page.clock.set_fixed_time(start + timedelta(days=16))
    page.reload()
    expect(page.locator("[data-word-mode]")).to_have_attribute("data-word-mode", "check")
    lookup = page.locator(".word-lookup")
    lookup.locator("summary").click()
    lookup.locator("input").fill("없는뜻")
    expect(lookup.locator(".lookup-none")).to_be_visible()
    lookup.locator("input").fill("책")
    lookup.locator("[data-lookup]:visible").click()
    expect(feedback.locator("h2")).to_have_text("book")
    assert stats("en")["pendingChecks"] == 0 and stats("en")["tested"] == 1

    page.locator('[data-lang="ja"]').click()
    expect(form).to_have_attribute("data-id", "deck-ja-n5-01")
    form.locator("[data-kana-open]").click()
    form.locator('[data-kana="み"]').click()
    form.locator('[data-kana="す"]').click()
    form.locator('[data-kana-back]').click()
    expect(form.locator("input")).to_have_value("み")
    form.locator('[data-kana-layout="voiced"]').click()
    expect(form.locator('[data-kana="す"]')).to_be_hidden()
    form.locator('[data-kana="ず"]').click()
    expect(form.locator("input")).to_have_value("みず")
    expect(form.locator(".kana-board output")).to_have_text("みず")
    form.locator('[data-kana-layout="small"]').click()
    form.locator('[data-kana="っ"]').click()
    expect(form.locator("input")).to_have_value("みずっ")
    form.locator('[data-kana-back]').click()
    form.locator('[data-kana-layout="basic"]').click()
    form.locator('[data-kana="ん"]').click()
    expect(form.locator("input")).to_have_value("みずん")
    form.locator('[data-kana-back]').click()
    form.locator('[data-kana-close]').click()
    expect(form.locator(".kana-board")).to_have_count(0)
    expect(form.locator("input")).to_have_value("みず")
    form.locator('[type="submit"]').click()
    expect(feedback.locator("h2")).to_have_text("水")
    expect(feedback.get_by_role("status")).to_contain_text("정답")
    page.clock.set_fixed_time(start + timedelta(days=24))
    page.reload()
    expect(page.locator("[data-word-mode]")).to_have_attribute("data-word-mode", "check")
    page.locator("[data-unknown]").click()
    expect(feedback).to_be_visible()
    assert stats("ja")["tested"] == stats("ja")["failed"] == 1
    assert stats("ja")["paired"] == stats("ja")["gained"] == 0
    page.reload()
    page.locator("#word-level").select_option("4")
    expect(form).to_have_attribute("data-id", "deck-ja-n1-01")
    for width in [320,390,768,1280]:
        page.set_viewport_size({"width": width, "height":844})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    before = [stats(lang) for lang in ("en","ja")]
    page.locator('[data-go="settings"]:visible').first.click()
    expect(page.locator("#profile-name, [data-profile]")).to_have_count(0)
    page.reload()
    page.locator('[data-go="words"]:visible').first.click()
    expect(form).to_have_attribute("data-id", "deck-ja-n1-01")
    assert before == [stats(lang) for lang in ("en","ja")]
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(base, browser)
        browser.close()
    print("WORD_BROWSER_OK English and Japanese baseline, delayed recall, omissions, unseen context, keyboard, levels, personal progress, layout")
