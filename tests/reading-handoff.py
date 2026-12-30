"""Transfer an unfinished Japanese answer between two browsers on loopback.

Uses two synthetic providers and an in-memory D1 adapter. Requires OpenSSL 3.
No trust-store changes and no credential files are needed.
"""
import argparse
import json
import shutil
import subprocess
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse

from browser import BROWSER_CHANNEL, KEY, ROOT, expect, serving, sync_playwright, wait_until

START = datetime(2026, 12, 28, 10, 30, tzinfo=timezone.utc)
CARDS = "studyCloudLocal.snapshot().profiles[0].gradedVocab"
EXAMPLES = json.loads((ROOT / "tools/data/reading-sentences.json").read_text("utf8"))


@contextmanager
def fixture(static):
    # A real Secure cookie must cross the redirect in both engines. Give the
    # loopback server a short-lived certificate over a private pipe.
    openssl = shutil.which("openssl")
    if not openssl and (git := shutil.which("git")):
        openssl = str(Path(git).resolve().parents[1] / "usr/bin/openssl.exe")
    if not openssl or not Path(openssl).is_file():
        raise RuntimeError("OpenSSL 3 is required for the local HTTPS fixture")
    pem = subprocess.check_output([
        openssl, "req", "-x509", "-newkey", "rsa:2048", "-noenc", "-days", "1",
        "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1",
        "-keyout", "-", "-out", "-",
    ], stderr=subprocess.PIPE)
    with subprocess.Popen(["node", "tests/account-worker.mjs", "--browser", static, "--https"],
                          cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE) as server:
        try:
            server.stdin.write(pem)
            server.stdin.close()
            yield f"https://127.0.0.1:{int(server.stdout.readline())}/"
        finally:
            server.terminate()


def device(browser, base, now):
    target = urlparse(base)
    assert target.hostname == "127.0.0.1" and target.scheme == "https" and target.port

    def local_only(route):
        addr = urlparse(route.request.url)
        if addr.hostname in ("127.0.0.1", "localhost") and addr.port == target.port and addr.scheme == "https":
            route.continue_()
        else:
            route.abort()

    ctx = browser.new_context(ignore_https_errors=True, service_workers="block", is_mobile=True,
                              has_touch=True, viewport={"width": 360, "height": 740}, reduced_motion="reduce")
    ctx.route("**/*", local_only)
    page = ctx.new_page()
    page.on("dialog", lambda dialog: dialog.accept())
    page.clock.set_fixed_time(now)
    page.goto(base)
    expect(page.locator(".lobby-login")).to_be_visible()
    assert not page.evaluate("studyCloudLocal.ownerKey()")
    return page


def login(page, provider):
    page.locator(".lobby-login").tap()
    page.locator(f".login-{provider}").tap()
    expect(page.locator("#accept")).to_be_visible()
    assert urlparse(page.url).hostname == "localhost"
    page.locator("#accept").tap()
    expect(page.locator(".account-study")).to_be_visible()
    assert urlparse(page.url).hostname == "127.0.0.1"


def act(page, command, message):
    page.locator(f'[data-account="{command}"]').tap()
    expect(page.locator("study-account [role=status]")).to_contain_text(message)


def check(first, second, base, provider, term):
    rows = {r["role"]: r for r in EXAMPLES if r["term"] == term}
    key = "ja/" + term
    page = device(first, base + "?lang=ja", START)
    find = page.locator
    page.evaluate("""async id=>{
        const db=studyCloudLocal.snapshot(), p=db.profiles[0], g=GradedVocab;
        if(db.profiles.length!==1 || p.studyLang!=="ja" || studyCloudLocal.ownerKey()) throw Error("Used profile");
        await g.load("ja");
        g.select(p,"ja",+g.getEntry(id).band.slice(2));
        p.gradedVocab.cards[id]=[1,Date.now()-1000];
        if(!(await studyCloudLocal.restore(db)).ok) throw Error("Cannot prepare");
    }""", key)
    page.reload()
    find(".quick-study [data-graded=due]").tap()
    expect(find(".graded-panel .graded-clue")).to_have_text(term)
    find("#graded-input").fill(rows["other"]["reading"])
    find("#graded-answer button").tap()
    expect(find(".jp-usage summary")).to_be_visible()
    find("[data-graded=next]").tap()
    expect(find(".retry-line")).to_have_text(rows["retry"]["text"])
    fragment = rows["retry"]["reading"][:2]
    find("#graded-input").fill(fragment)
    wait_until(page, """([key,id,text])=>{
      const runs=JSON.parse(localStorage.getItem(key)).profiles[0].gradedVocab.runs;
      return Object.values(runs).some(r=>r.answerDraft?.id===id && r.answerDraft.text===text);
    }""", arg=[KEY, key, fragment])
    page.reload()
    expect(find("#graded-input")).to_have_value(fragment)
    saved = page.evaluate(CARDS)
    due = saved["cards"][key]
    assert saved["readingReviews"][key] and due[0] == 0
    page.goto(base)
    login(page, provider)
    assert page.evaluate(CARDS) == saved
    act(page, "save", "진도를 계정에 저장했어요.")
    page.context.close()

    page = device(second, base, START + timedelta(seconds=5))
    find = page.locator
    login(page, provider)
    act(page, "restore", "계정의 진도를 불러왔어요.")
    page.reload()
    expect(find(".account-study")).to_contain_text("일본어")
    assert page.evaluate(CARDS) == saved
    # Another provider in the very same browser must get its own device record.
    act(page, "logout", "로그아웃했어요")
    assert not page.evaluate("studyCloudLocal.ownerKey()")
    assert not page.evaluate(f"Object.values({CARDS}?.runs || {{}}).some(r=>r.answerDraft)")
    page.goto(base)
    login(page, "google" if provider == "kakao" else "kakao")
    assert not page.evaluate(f"Object.values({CARDS}?.runs || {{}}).some(r=>r.answerDraft)")
    assert key not in (page.evaluate(CARDS) or {}).get("cards", {})
    act(page, "logout", "로그아웃했어요")
    page.goto(base)
    login(page, provider)
    find(".wordmark").tap()
    assert page.evaluate(CARDS) == saved
    find("#trial-round [type=submit]").tap()
    expect(find(".retry-line")).to_have_text(rows["retry"]["text"])
    expect(find("#graded-input")).to_have_value(fragment)
    find("#graded-input").fill(rows["retry"]["reading"])
    find("#graded-answer button").tap()
    expect(find(".graded-feedback")).to_contain_text("이번엔 읽기")
    find("[data-graded=next]").tap()
    expect(find(".vocab-result h2")).to_contain_text("첫 시도 0 / 1개 정답")
    assert page.evaluate(CARDS)["cards"][key] == due
    page.clock.set_fixed_time(datetime.fromtimestamp((due[1] + 2000) / 1000, tz=timezone.utc))
    page.goto(base)
    find(".quick-study [data-graded=due]").tap()
    expect(find(".retry-line")).to_have_text(rows["review"]["text"])
    expect(find("#graded-input")).to_have_value("")
    find("#graded-input").fill(rows["review"]["reading"])
    find("#graded-answer button").tap()
    expect(find(".graded-feedback")).to_be_visible()
    assert key not in page.evaluate(CARDS).get("readingReviews", {})
    page.context.close()
    print("CROSS_DEVICE_READING_OK", provider, term, first.browser_type.name, "to", second.browser_type.name,
          "logout, isolation, retry, scheduled review", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--webkit", action="store_true", help="Run the receiving device in WebKit")
    options = parser.parse_args()
    with serving() as local, fixture(local) as app, sync_playwright() as pw:
        source = pw.chromium.launch(channel=BROWSER_CHANNEL)
        destination = pw.webkit.launch() if options.webkit else source
        try:
            check(source, destination, app, "google", "経緯")
            check(source, destination, app, "kakao", "一日")
        finally:
            if destination is not source:
                destination.close()
            source.close()
