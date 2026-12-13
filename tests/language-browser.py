"""Verify language switching through the same controls a learner uses."""
from playwright.sync_api import sync_playwright, expect
from browser import wait_until, BROWSER_CHANNEL, serving


def verify(base, browser):
    ctx = browser.new_context(viewport={"width":390, "height":844}, locale="ko-KR")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("dialog", lambda dialog: dialog.dismiss())
    page.goto(base)
    page.locator('.subject-row[data-enter-language="en"]').click()
    nav = lambda dest: page.locator(f'[data-go="{dest}"]:visible').first
    switch = lambda lang: page.locator(f'[data-lang="{lang}"]:visible')
    action = lambda key: page.locator(f'[data-action="{key}"]:visible').first
    choices = page.locator("[data-answer]:visible")
    def profile():
        return page.evaluate("""() => {
          const db=JSON.parse(localStorage.getItem('malssi-garden-v2'));
          return db.profiles.find(p=>p.id===(sessionStorage.getItem('malssi-active-profile')||db.active))||db.profiles[0];
        }""")
    def choose(lang, keyboard=False):
        target=switch(lang)
        if keyboard:
            target.focus()
            target.press("Enter")
        else:
            target.click()
        expect(target).to_have_attribute("aria-pressed","true")
    def in_quiz():
        if action("resume").is_visible():
            action("resume").click()
        expect(page.locator(".page-quiz")).to_be_visible()

    expect(switch("en")).to_have_attribute("aria-pressed","true")
    expect(choices).to_have_count(0)
    action("start").click()
    expect(choices).to_have_count(4)
    expect(page.locator("body")).not_to_contain_text("우리 가족")
    choices.filter(has_text="Good morning.").click()
    expect(action("next")).to_be_visible()
    english=profile()["run"]
    choose("ja", keyboard=True)
    expect(switch("ja")).to_be_focused()
    expect(choices).to_have_count(0)
    action("start").click()
    expect(choices).to_have_count(4)
    expect(page.locator("main")).to_contain_text("あ")
    choices.first.click()
    expect(action("next")).to_be_visible()
    japanese=profile()["run"]
    choose("en")
    in_quiz()
    assert profile()["run"]==english and profile()["answered"]==2
    choose("ja")
    in_quiz()
    assert profile()["run"]==japanese and profile()["answered"]==2
    page.reload()
    expect(switch("ja")).to_have_attribute("aria-pressed","true")
    in_quiz()
    assert profile()["run"]==japanese

    nav("courses").click()
    assert set(page.locator("[data-course]").evaluate_all("els=>els.map(e=>e.dataset.course)"))=={"japanese","jlpt","conv-ja","ja-readings"}
    choose("en")
    assert set(page.locator("[data-course]").evaluate_all("els=>els.map(e=>e.dataset.course)"))=={"english","vocab","toeic","toefl","conv-en"}

    nav("words").click()
    expect(page.locator("#word-answer")).to_have_attribute("data-id","deck-en-book")
    page.locator("#word-input").fill("bo")
    choose("ja")
    page.locator("#word-level").select_option("4")
    expect(page.locator("#word-answer")).to_have_attribute("data-id","deck-ja-n1-01")
    page.locator("#word-input").fill("あ")
    choose("en")
    expect(page.locator("#word-input")).to_have_value("bo")
    choose("ja")
    expect(page.locator("#word-level")).to_have_value("4")
    expect(page.locator("#word-input")).to_have_value("あ")
    page.reload()
    expect(page.locator("#word-input")).to_have_value("あ")
    nav("settings").click()
    expect(page.locator("main h1")).to_have_text("내 설정")
    expect(page.locator(".profile-settings, #add-profile, [data-profile], #profile-name")).to_have_count(0)
    expect(page.locator("main")).not_to_contain_text("학습자 관리")

    for width in (320,390,768,1280):
        page.set_viewport_size({"width":width,"height":844})
        for dest in ("home","words","courses","review","records","settings"):
            nav(dest).click()
            expect(page.locator(".page-heading p, .word-section-label")).to_have_count(0)
            expect(switch("ja")).to_have_attribute("aria-pressed","true")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width,dest)
            for lang in ("en","ja"):
                box=switch(lang).bounding_box()
                assert box and box["height"]>=44 and box["width"]>=44,(width,dest,lang,box)

    page.goto(base+"?lang=en#words")
    expect(switch("en")).to_have_attribute("aria-pressed","true")
    expect(page.locator("#word-input")).to_have_value("bo")
    choose("ja")
    page.reload()
    expect(switch("ja")).to_have_attribute("aria-pressed","true")
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    wait_until(page, "!!navigator.serviceWorker.controller")
    ctx.set_offline(True)
    page.goto(base+"?lang=en#home")
    expect(switch("en")).to_have_attribute("aria-pressed","true")
    in_quiz()
    assert profile()["run"]==english and profile()["answered"]==2
    assert not errors,errors
    ctx.close()


if __name__=="__main__":
    with serving() as base,sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(base,browser)
        browser.close()
    print("LANGUAGE_BROWSER_OK 2 reversible active lessons, kana preview, drafts, deep links, 24 responsive screens and offline return")
