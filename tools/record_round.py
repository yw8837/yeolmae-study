"""Record the anonymous mobile N1 round for visual review. No automatic uploads."""
from argparse import ArgumentParser
from contextlib import nullcontext
from pathlib import Path
import sys
from time import monotonic

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests"))
from browser import BROWSER_CHANNEL, choose_language, expect, serving, sync_playwright


def record(browser, url, folder):
    size = {"width": 360, "height": 800}
    context = browser.new_context(
        viewport=size, record_video_dir=folder, record_video_size=size,
        is_mobile=True, has_touch=True, locale="ko-KR", service_workers="block")
    page = context.new_page()
    # Only show an anonymous learner. Recording never needs an account or a save request.
    context.route("**/api/**", lambda route: route.fulfill(json={
        "user": None, "providers": {"google": True, "kakao": True},
        "access": {"plan": "free", "billingEnabled": False}
    }) if route.request.url == url + "api/account" and route.request.method == "GET"
                  else route.abort())
    try:
        page.goto(url)
        expect(page.locator("#trial-round .traveler")).to_be_visible()
        expect(page).to_have_url(url)
        # Pauses set the viewing pace of the recording, not the readiness of controls.
        page.wait_for_timeout(850)
        choose_language(page, "ja")
        page.select_option("#desk-level", "4")
        expect(page.locator("#desk-level")).to_have_value("4")
        page.wait_for_timeout(950)
        start = monotonic()
        page.locator("#trial-round .primary").tap()
        expect(page.locator(".graded-definition")).to_be_visible(timeout=15000)
        print("FIRST_CARD_MS", round((monotonic() - start) * 1000), flush=True)
        advance = page.locator("[data-graded=next]")
        for i in range(5):
            expect(page.locator(".graded-step")).to_contain_text(f"새 단어 {i+1} / 5")
            page.wait_for_timeout(940)
            if i == 1:
                page.screenshot(path=folder / "second-word.png")
            advance.tap()
        for i, word in enumerate(["趣旨", "趣向", "意向", "意図的", "意地"]):
            expect(page.locator(".graded-step")).to_contain_text(f"떠올리기 {i+1} / 5")
            page.wait_for_timeout(740)
            if not i:
                page.screenshot(path=folder / "question.png")
            page.locator(f'.graded-options [data-value="ja/{word}"]').tap()
            expect(page.locator(".graded-feedback")).to_contain_text("맞혔어요")
            page.wait_for_timeout(660)
            advance.tap()
        expect(page.locator(".graded-exits")).to_be_visible()
        page.wait_for_timeout(1600)
        page.screenshot(path=folder / "finish.png")
        page.locator(".graded-exits [data-go=lobby]").tap()
        expect(page.locator(".desk-journal .study-week .ripe")).to_have_count(1)
        expect(page).to_have_url(url)
        page.wait_for_timeout(1400)
    finally:
        context.close()
    return Path(page.video.path()).replace(folder / "round.webm")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Use the public release instead of local files")
    live = parser.parse_args().live
    target = nullcontext("https://study.studioyeolmae.com/") if live else serving()
    output = ROOT / "output" / ("review-live" if live else "review-local")
    output.mkdir(parents=True, exist_ok=True)
    with target as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            print("ROUND_VIDEO_OK", record(browser, base, output))
        finally:
            browser.close()
