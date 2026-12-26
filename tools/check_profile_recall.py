"""Exercise two disposable devices with a local provider. No live sign-in."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests"))
from browser import BROWSER_CHANNEL, choose_language, expect, serving, sync_playwright


def device(browser, url, instant):
    page = browser.new_page(viewport={"width": 360, "height": 740}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce", service_workers="block")
    page.on("dialog", lambda dialog: dialog.accept())
    page.add_init_script("if(window.speechSynthesis) speechSynthesis.speak=()=>{}")
    page.clock.set_fixed_time(instant)
    page.goto(url)
    return page


def solve(page):
    page.locator(".graded-options, #graded-input").first.wait_for()
    key, answer = page.evaluate("""() => {
      const p=studyCloudLocal.snapshot().profiles[0], a=GradedVocab, run=a.current(p,"ja");
      const word=a.entryFor(run);
      return [word.id, word.reading || word.term];
    }""")
    if page.locator("#graded-input").count():
        page.locator("#graded-input").fill(answer)
        page.locator("#graded-answer button").tap()
    else:
        page.locator(f'.graded-options [data-value="{key}"]').tap()
    page.locator('[data-graded="next"]').tap()


def login(page):
    page.locator(".lobby-login").tap()
    page.locator(".login-kakao").tap()
    page.locator("#accept").tap()
    expect(page.locator(".account-study")).to_be_visible()


def check(browser, url):
    first = datetime(2026, 12, 15, 1, tzinfo=timezone.utc)
    next_day = first + timedelta(days=1, minutes=2)
    data = "studyCloudLocal.snapshot().profiles[0].gradedVocab"
    page = device(browser, url, first)
    choose_language(page, "ja")
    page.locator("#trial-round [type=submit]").tap()
    for _ in range(5):
        page.locator('[data-graded="next"]').tap()
    for _ in range(5):
        solve(page)
    expect(page.locator(".round-return")).to_contain_text("내일")
    page.locator(".wordmark").tap()
    expect(page.locator(".word-basket b")).to_have_text("0개")
    page.clock.set_fixed_time(next_day)
    page.reload()
    page.locator("[data-graded=due]").tap()
    for _ in range(5):
        solve(page)
    expect(page.locator(".memory-win")).to_contain_text("5개")
    page.locator(".wordmark").tap()
    expect(page.locator(".word-basket b")).to_have_text("5개")
    saved = page.evaluate(data)
    assert len(saved["memory"]) == 5 and all(row[5] == 1 for row in saved["memory"].values())
    choose_language(page, "en")
    expect(page.locator(".word-basket")).to_have_count(0)
    choose_language(page, "ja")
    page.evaluate("window.scrollTo(0,0)")
    (ROOT / "output").mkdir(exist_ok=True)
    page.screenshot(path=ROOT / "output" / "profile-recall-360.png")
    login(page)
    assert page.evaluate(data) == saved
    page.locator('[data-account="save"]').tap()
    expect(page.locator("study-account [role=status]")).to_have_text("진도를 계정에 저장했어요.")
    page.context.close()

    page = device(browser, url, next_day + timedelta(minutes=1))
    login(page)
    page.locator('[data-account="restore"]').tap()
    expect(page.locator("study-account [role=status]")).to_have_text("계정의 진도를 불러왔어요.")
    page.reload()
    expect(page.locator(".account-study")).to_contain_text("일본어")
    page.locator(".wordmark").tap()
    expect(page.locator(".word-basket b")).to_have_text("5개")
    assert page.evaluate(data) == saved
    page.context.close()
    print("ACCOUNT_FSRS_SAVED_RESTORED_OK")


if __name__ == "__main__":
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        with subprocess.Popen(["node", "tests/account-worker.mjs", "--browser", base], cwd=ROOT,
                              stdout=subprocess.PIPE, text=True) as server:
            try:
                check(browser, f"http://127.0.0.1:{int(server.stdout.readline())}/")
            finally:
                server.terminate()
                browser.close()
