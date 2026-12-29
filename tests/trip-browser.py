"""Exercise a whole journey in an isolated browser, including travel after a break."""
from datetime import datetime, timedelta, timezone
import sys
from time import monotonic
from playwright.sync_api import expect, sync_playwright
from browser import choose_language, wait_until, BROWSER_CHANNEL, serving, ROOT

def check(browser, url):
    context = browser.new_context(viewport={"width": 360, "height": 800}, reduced_motion="reduce")
    page = context.new_page()
    page.add_init_script("if (window.speechSynthesis) speechSynthesis.speak=()=>{}")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    now = datetime(2026, 12, 13, 5, tzinfo=timezone.utc)
    page.clock.set_fixed_time(now)
    page.set_default_timeout(6500)
    # The single-file edition re-parses the entire offline audio library on
    # navigation. Keep interaction limits separate, as on the initial visit.
    if url.startswith('file:'):
        page.set_default_navigation_timeout(30000)

    def resume():
        start = monotonic()
        page.reload()
        print('TRIP_RELOAD_MS', 'portable' if url.startswith('file:') else 'web',
              round((monotonic()-start)*1000), flush=True)

    start = monotonic()
    page.goto(url, wait_until="domcontentloaded", timeout=30000)
    print("TRIP_ENTRY_MS", round((monotonic()-start)*1000), flush=True)
    choose_language(page,"ja")
    page.locator(".trip-invite").click()
    expect(page.locator("#trip-choice")).to_have_value("0")

    def tap(op, value=None):
        marker = page.locator(".trip").get_attribute("data-turn")
        selector = f'[data-trip="{op}"]'
        if value is not None:
            selector += f'[data-value="{value}"]'
        page.locator(selector).click()
        wait_until(page, "last=>document.querySelector('.trip')?.dataset.turn!==last", arg=marker)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

    tap("begin")
    expect(page.locator(".trip-content")).to_contain_text("でんしゃ")
    tap("swap")
    resume()
    expect(page.locator(".trip-content")).to_contain_text("버스")
    page.locator(".trip details summary").click()
    expect(page.locator(".trip-sentence")).to_contain_text("バス")
    tap("again")
    page.locator('[data-lang="ko"]:visible').first.click()
    expect(page.locator("#trip-choice")).to_be_visible()
    tap("begin")
    tap("swap")
    expect(page.locator(".trip-sentence")).not_to_be_visible()
    assert "버스를 타요" not in page.locator(".trip-content").inner_text()
    page.locator(".trip-reveal summary").click()
    expect(page.locator(".trip-sentence")).to_be_visible()
    page.locator('[data-lang="ja"]:visible').first.click()
    expect(page.locator(".trip-content")).to_contain_text("2 / 5")
    for _ in range(4):
        tap("swap")
        tap("next")
    tap("pick",1)
    tap("pair",3)
    expect(page.locator(".trip-content")).to_contain_text("다른 짝")
    for i in range(5):
        tap("pick",i)
        tap("pair",i)
    for i in range(5):
        tap("answer",i if i!=2 else 3)
        tap("next")
    expect(page.locator(".trip-content")).to_contain_text("30초")
    if not url.startswith("file:"):
        page.locator("malssi-recorder button").click()
        expect(page.locator("malssi-recorder button")).to_have_text("녹음 마치기")
        page.wait_for_timeout(300)
        page.locator("malssi-recorder button").click()
        expect(page.locator("malssi-recorder audio")).to_be_visible()
    tap("finish")
    expect(page.locator(".travel-stamps .earned")).to_have_count(1)
    expect(page.locator(".trip-content")).to_contain_text("막힌 표현 3개")
    errors_only = page.locator(".corrections")
    expect(errors_only.locator("article")).to_have_count(2)
    expect(errors_only).not_to_contain_text("버스")
    errors_only.locator("input").first.uncheck()
    expect(errors_only.locator("[data-redo=start]")).to_contain_text("1개")
    errors_only.locator("[data-redo=start]").click()
    expect(errors_only).to_contain_text("무슨 말이 들렸나요")
    errors_only.get_by_role("button", name="지도",exact=True).click()
    expect(errors_only).to_contain_text("맞혔어요")
    errors_only.locator("[data-redo=next]").click()
    expect(errors_only).to_contain_text("1개 중 1개")
    errors_only.locator("[data-redo=back]").click()
    expect(errors_only.locator("input:checked")).to_have_count(1)
    page.locator(".travel-album > summary").click()
    page.locator(".travel-album details summary").click()
    expect(page.locator(".album-line")).to_have_count(10)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    resume()
    saved = page.evaluate("studyCloudLocal.snapshot()")
    assert saved["profiles"][0]["answered"] == 5
    assert saved["profiles"][0]["correct"] == 4
    assert page.evaluate("async s=>(await studyCloudLocal.restore(s)).ok", saved)
    page.clock.set_fixed_time(now+timedelta(days=2))
    if not url.startswith("file:"):
        # Avoid waiting forever for ready if an incomplete asset set prevents install.
        wait_until(page, "navigator.serviceWorker.controller?.state === 'activated'", timeout=65)
        context.set_offline(True)
    page.goto(url+"?lang=ja#trip")
    expect(page.locator("#trip-choice")).to_have_value("1")
    assert page.locator(".trip-banner").evaluate("el=>el.naturalWidth>0")
    tap("begin")
    for clue in ["버스", "바다", "지도"]:
        expect(page.locator(".trip-content")).to_contain_text(clue)
        tap("next")
    expect(page.locator(".trip-content")).to_contain_text("빵집")
    assert not errors,errors
    context.close()

if __name__ == "__main__":
    with serving() as local, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL, args=[
            "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
        for target in sys.argv[1:] or [local,(ROOT/"열매스터디.html").as_uri()]:
            check(browser,target)
        browser.close()
    print("TRIP_BROWSER_OK mobile, recording, resume, backup, scoring, offline, delayed recall")
