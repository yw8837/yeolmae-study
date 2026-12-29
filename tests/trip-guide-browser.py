"""Optional conversation help in a disposable profile; never opens a personal browser."""
from datetime import datetime, timezone
import sys
from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, ROOT, choose_language, serving, wait_until


def check(browser, url):
    context = browser.new_context(viewport={"width": 320, "height": 740}, reduced_motion="reduce")
    page = context.new_page()
    page.add_init_script("if (window.speechSynthesis) speechSynthesis.speak=()=>{}")
    page.clock.set_fixed_time(datetime(2026, 12, 29, 5, tzinfo=timezone.utc))
    page.set_default_timeout(6500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def snapshot():
        return page.evaluate("JSON.stringify(studyCloudLocal.snapshot())")

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), "320px overflow"

    def tap(op):
        marker = page.locator(".trip").get_attribute("data-turn")
        page.locator(f'[data-trip="{op}"]').click()
        wait_until(page, "last=>document.querySelector('.trip')?.dataset.turn!==last", arg=marker)
        fits()

    def stage(phase):
        # Exercise help boundaries without repeating the full-journey scoring suite.
        # This restore touches only this newly-created anonymous context.
        # The disposable learner has progress. Accept only the explicit
        # restore for this throwaway profile, just as the settings UI requires.
        def accept_fixture(dialog):
            assert dialog.type == "confirm" and "이 기기의 진도" in dialog.message
            dialog.accept()
        page.once("dialog", accept_fixture)
        restored = page.evaluate("""async phase=>{
          const saved=studyCloudLocal.snapshot(), p=saved.profiles[0], t=p.trips.ja;
          t.phase=phase; t.step=0; t.side=0; t.pick=null; t.answer=null; t.matched=[];
          t.review=phase==='review'?[...t.missed]:[];
          return await studyCloudLocal.restore(saved);
        }""", phase)
        page.remove_listener("dialog", accept_fixture)
        assert restored.get("ok"), (phase, restored)
        page.reload()
        expect(page.locator(".trip")).to_have_attribute("data-trip-phase", phase)
        fits()

    page.goto(url, wait_until="domcontentloaded", timeout=30000)
    choose_language(page, "ja")
    page.locator(".trip-invite").click()
    expect(page.locator("#trip-choice")).to_have_value("0")
    expect(page.locator(".trip-content button").first).to_have_attribute("data-trip", "begin")
    expect(page.locator(".trip-preview")).not_to_have_attribute("open", "")
    expect(page.locator(".trip-preview-list")).not_to_be_visible()

    before = snapshot()
    page.locator(".trip-preview > summary").click()
    preview = page.locator(".trip-preview-lines")
    expect(preview.locator("li")).to_have_count(5)
    expect(preview).to_contain_text("電車に乗りましょう。")
    expect(preview).to_contain_text("でんしゃにのりましょう。")
    expect(preview).to_contain_text("기차를 타요.")
    page.locator("#trip-choice").select_option("1")
    expect(preview.locator("li")).to_have_count(5)
    expect(preview).to_contain_text("パンを一つください。")
    expect(preview).to_contain_text("빵 하나 주세요.")
    expect(preview).not_to_contain_text("電車に乗りましょう。")
    expect(preview.locator('[data-trip="say"]').first).to_have_attribute("data-voice", "パンを一つください。")
    preview.locator('[data-trip="say"]').first.click()
    fits()
    assert snapshot() == before, "preview changed saved progress"

    # Switching the scene while the preview is open replaces all five phrases.
    page.locator("#trip-choice").select_option("0")
    expect(preview).to_contain_text("電車に乗りましょう。")
    expect(preview).not_to_contain_text("パンを一つください。")
    page.evaluate("document.documentElement.dataset.theme='dark'")
    fits()
    assert page.locator(".trip-preview > summary").evaluate("el=>el.getBoundingClientRect().height>=44")
    tap("begin")
    expect(page.locator(".trip-preview")).to_have_count(0)
    expect(page.locator('[data-trip="say"]').first).to_be_visible()

    word = page.locator("[data-trip-word]")
    note = page.locator(".trip-word-help")
    expect(word).to_have_text("電車")
    expect(word).to_have_attribute("aria-expanded", "false")
    expect(note).not_to_be_visible()
    assert word.evaluate("el=>el.getBoundingClientRect().height>=44 && el.getBoundingClientRect().width>=44")
    before = snapshot()
    word.click()
    expect(note).to_be_visible()
    expect(note).to_contain_text("기차")
    expect(note).to_contain_text("でんしゃ")
    word.click()
    expect(note).not_to_be_visible()
    assert snapshot() == before, "word help changed saved progress"

    # Recall keeps the original reveal boundary, including its nested help.
    tap("swap")
    expect(page.locator(".trip-sentence")).not_to_be_visible()
    expect(page.locator("[data-trip-word]")).not_to_be_visible()
    expect(page.locator(".trip-word-help")).not_to_be_visible()
    assert "バスに乗りましょう。" not in page.locator(".trip-content").inner_text()
    page.locator(".trip-reveal > summary").click()
    expect(page.locator("[data-trip-word]")).to_have_text("バス")
    page.locator("[data-trip-word]").click()
    expect(page.locator(".trip-word-help")).to_contain_text("버스")
    expect(page.locator(".trip-word-help")).not_to_contain_text("でんしゃ")
    tap("again")

    stage("review")
    before = snapshot()
    expect(page.locator(".trip-sentence")).not_to_be_visible()
    expect(page.locator("[data-trip-word]")).not_to_be_visible()
    expect(page.locator(".trip-word-help")).not_to_be_visible()
    assert "バスに乗りましょう。" not in page.locator(".trip-content").inner_text()
    page.locator(".trip-reveal > summary").click()
    page.locator("[data-trip-word]").click()
    expect(page.locator(".trip-word-help")).to_contain_text("버스")
    assert snapshot() == before, "review help changed the due queue"

    for phase in ("match", "listen"):
        stage(phase)
        expect(page.locator(".trip-preview,[data-trip-word],.trip-word-help")).to_have_count(0)
        expect(page.locator(".trip-sentence")).to_have_count(0)
        assert "バスに乗りましょう。" not in page.locator(".trip-content").inner_text()

    # English uses the same optional preview and sentence help without fake kana.
    page.locator('[data-lang="en"]:visible').first.click()
    expect(page.locator(".trip-preview")).to_have_count(1)
    page.locator(".trip-preview > summary").click()
    expect(page.locator(".trip-preview-lines li")).to_have_count(5)
    expect(page.locator(".trip-preview-lines")).to_contain_text("Let's take the train.")
    tap("begin")
    page.locator("[data-trip-word]").click()
    expect(page.locator(".trip-word-help")).to_contain_text("기차")
    expect(page.locator(".trip-word-help")).not_to_contain_text("읽는 법")

    # Preserve the original young learner branch and its required picture clues.
    page.locator('[data-lang="ko"]:visible').first.click()
    expect(page.locator(".trip-preview")).to_have_count(0)
    tap("begin")
    expect(page.locator("[data-trip-word]")).to_have_count(0)
    expect(page.locator(".trip-picture")).to_be_visible()
    tap("swap")
    expect(page.locator(".trip-sentence")).not_to_be_visible()
    page.locator(".trip-reveal > summary").click()
    expect(page.locator(".trip-sentence mark")).to_be_visible()
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with serving() as local, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        for target in sys.argv[1:] or [local, (ROOT/"열매스터디.html").as_uri()]:
            check(browser, target)
        browser.close()
    print("TRIP_GUIDE_BROWSER_OK optional preview, scene switch, context help, reveal boundaries, unchanged records, 320px dark, young view")
