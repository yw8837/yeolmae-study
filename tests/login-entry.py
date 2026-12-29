"""Check Google and Kakao entry from the lobby using disposable, anonymous profiles.

No argument: local site and mocked authentication, with external HTTP(S) blocked.
The exact production root is the only accepted argument. Live checks stop at the
Google account identifier or Kakao password field without entering credentials.
"""
import re
import subprocess
import sys
import time
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from browser import BROWSER_CHANNEL, serving, choose_language


LIVE_ROOT = "https://study.studioyeolmae.com/"
ANDROID_UA = (
    "Mozilla/5.0 (Linux; Android 14; SM-S911N) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Mobile Safari/537.36"
)


def check(browser, base, provider, *, mobile=False, live=False):
    auth_path = "/api/auth/" + provider
    google = provider == "google"
    host = "accounts.google.com" if google else "accounts.kakao.com"
    options = {
        "viewport": {"width": 360 if mobile else 1365, "height": 844},
        "service_workers": "allow" if live else "block",
        "reduced_motion": "reduce",
    }
    if mobile:
        options.update(is_mobile=True, has_touch=True, user_agent=ANDROID_UA)
    context = browser.new_context(**options)
    step = "create-page"
    started = time.monotonic()
    navigation, redirects = [], []
    errors, auth_calls, external_calls = [], [], []
    console_errors = {"app": 0, "provider": 0}
    try:
        page = context.new_page()
        # OAuth URLs, request bodies and provider error messages must never
        # appear in logs. Keep only fixed stage names, HTTP codes and elapsed ms.
        def observe(request, event):
            if request.resource_type != "document":
                return
            target = urlsplit(request.url)
            if target.netloc == urlsplit(base).netloc and target.path == auth_path:
                name = "start"
                if isinstance(event, int):
                    redirects.append(event)
            elif target.netloc == urlsplit(base).netloc:
                name = "study"
            elif target.netloc == host:
                name = "provider"
            elif not google and target.netloc == "kauth.kakao.com":
                name = "authorize"
            else:
                name = "other"
            elapsed = round((time.monotonic() - started) * 1000)
            navigation.append(f"{name}.{event}@{elapsed}")

        page.on("request", lambda req: observe(req, "requested"))
        page.on("response", lambda res: observe(res.request, res.status))
        page.on("requestfailed", lambda req: observe(req, "failed"))

        def error_scope():
            return "app" if urlsplit(page.url).netloc == urlsplit(base).netloc else "provider"

        page.on("pageerror", lambda _error: errors.append(error_scope()))

        def count_console(message):
            if message.type == "error":
                console_errors[error_scope()] += 1

        page.on("console", count_console)
        page.set_default_timeout(40000 if live else 10000)
        page.set_default_navigation_timeout(40000 if live else 10000)

        if not live:
            def reject_external(route):
                external_calls.append(True)
                route.abort("blockedbyclient")

            def mock_api(route):
                path = urlsplit(route.request.url).path
                if path == "/api/account":
                    route.fulfill(json={
                        "user": None,
                        "providers": {"google": True, "kakao": True},
                        "access": {"plan": "free", "billingEnabled": False},
                    })
                elif path == auth_path:
                    auth_calls.append(True)
                    field = ('<label>Mock identifier<input type="text" autocomplete="username webauthn"></label>'
                             if google else '<label>Mock password<input type="password"></label>')
                    route.fulfill(
                        content_type="text/html; charset=utf-8",
                        body='<!doctype html><html lang="ko"><title>Mock login</title>' + field + '</html>',
                    )
                elif path == "/api/campaign-visit":
                    route.fulfill(status=204)
                else:
                    route.abort("blockedbyclient")

            page.route(re.compile(r"^https?://(?!" + re.escape(urlsplit(base).netloc) + r"(?:/|$))"), reject_external)
            page.route("**/api/**", mock_api)

        # Start at the public root, never bypass the reported lobby entry with a hash.
        step = "load-root"
        page.goto(base)
        initial = urlsplit(page.url)
        assert initial.scheme == urlsplit(base).scheme, "Unexpected entry scheme"
        assert initial.netloc == urlsplit(base).netloc, "Unexpected entry host"
        assert initial.path == "/" and not initial.query, "Entry must be the clean root"
        assert not initial.fragment, "Entry must not add a fragment"
        step = "lobby-entry"
        lobby_login = page.locator(".lobby-login")
        expect(lobby_login).to_be_visible()
        if mobile:
            lobby_login.tap()
        else:
            lobby_login.click()

        step = provider + "-entry"
        link = page.locator("a.login-" + provider)
        expect(link).to_be_visible()
        expect(link).to_have_attribute("href", auth_path)
        step = provider + ("-tap" if mobile else "-click")
        if mobile:
            link.tap()
        else:
            link.click()

        step = "provider-navigation"
        if live:
            page.wait_for_url("https://" + host + "/**", wait_until="domcontentloaded")
        step = "identifier-field" if google else "password-field"
        # Google accepts either a phone number or an email in a text field.
        field = ('input[autocomplete~="username"]:visible, input[type="email"]:visible'
                 if google else 'input[type="password"]:visible')
        expect(page.locator(field)).to_be_visible(timeout=20000)
        destination = urlsplit(page.url)
        if live:
            assert redirects == [303], "Expected one redirect from study"
            assert destination.scheme == "https" and destination.netloc == host, "Unexpected authentication host"
            if not google:
                assert destination.path.startswith("/login/"), "Unexpected authentication screen"
        else:
            assert destination.path == auth_path, "Authentication entry was not reached"
            assert len(auth_calls) == 1, "Expected one authentication navigation"
            assert not external_calls, "Local check attempted an external request"
        assert not errors, "Browser page error occurred"
        assert not console_errors["app"], "Application console error occurred"
        if console_errors["provider"]:
            print("LOGIN_ENTRY_PROVIDER_CONSOLE_ERRORS count=" + str(console_errors["provider"]))
    except Exception:
        print("LOGIN_ENTRY_CHECK_FAILED step=" + step, flush=True)
        print("LOGIN_ENTRY_ERROR_COUNTS app_page=" + str(errors.count("app")) +
              " provider_page=" + str(errors.count("provider")) +
              " app_console=" + str(console_errors["app"]) +
              " provider_console=" + str(console_errors["provider"]))
        raise
    finally:
        if live:
            view = "mobile" if mobile else "desktop"
            print("LOGIN_DOCUMENTS_MS", provider, view, *navigation, flush=True)
        context.close()


def roundtrip(browser, static):
    """Cross-site sign-in with disposable provider identities and a real cookie jar."""
    with subprocess.Popen(["node", "tests/account-worker.mjs", "--browser", static],
                          stdout=subprocess.PIPE, text=True) as server:
        try:
            root = "http://127.0.0.1:" + str(int(server.stdout.readline())) + "/"
            def fresh():
                p = browser.new_page(viewport={"width": 360, "height": 740}, is_mobile=True,
                                     has_touch=True, service_workers="block")
                p.on("dialog", lambda d: d.accept())
                p.goto(root)
                return p

            def login(p, provider):
                p.locator(".login-" + provider).tap()
                p.locator("#accept").tap()
                expect(p.locator(".account-study")).to_be_visible()
                expect(p.locator(".account-heading h2")).to_contain_text(
                    "카카오" if provider == "kakao" else "Google")
                assert p.url == root + "#account"
                return p.evaluate("studyCloudLocal.ownerKey()")

            p = fresh()
            choose_language(p, "ja")
            p.locator(".lobby-login").tap()
            p.locator(".login-kakao").tap()
            p.locator("#cancel").tap()
            expect(p.locator("study-account [role=status]")).to_contain_text("마치지 않았어요")
            first = login(p, "kakao")
            assert first
            expect(p.locator(".account-study")).to_contain_text("일본어")
            p.locator('[data-account="save"]').tap()
            expect(p.locator("study-account [role=status]")).to_have_text("진도를 계정에 저장했어요.")
            p.reload()
            expect(p.locator(".account-study")).to_contain_text("일본어")
            p.locator('[data-account="logout"]').tap()
            second = login(p, "google")
            assert second and second != first
            expect(p.locator('[data-account="restore"]')).to_have_count(0)
            p.context.close()
            p = fresh()
            p.locator(".lobby-login").tap()
            assert login(p, "kakao") == first
            p.locator('[data-account="restore"]').tap()
            expect(p.locator("study-account [role=status]")).to_have_text("계정의 진도를 불러왔어요.")
            expect(p.locator(".account-study")).to_contain_text("일본어")
            p.locator(".account-study").tap()
            expect(p).to_have_url(root + "#home")
            p.context.clear_cookies()
            p.goto(root + "?account=returned#account")
            expect(p.locator("[data-login-address]")).to_be_visible()
            assert not p.evaluate("studyCloudLocal.ownerKey()")
            p.context.close()
            p = browser.new_page(user_agent=ANDROID_UA + " KAKAOTALK", service_workers="block",
                                 viewport={"width":320,"height":568}, is_mobile=True, has_touch=True)
            p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:undefined})")
            p.goto(root + "?utm_source=kakao#account")
            p.locator("[data-login-address]").tap()
            expect(p.locator("input[readonly]")).to_have_value(LIVE_ROOT + "#account")
            expect(p.locator(".login-kakao")).to_be_visible()
            p.context.close()
            print("LOGIN_ROUNDTRIP_OK mock providers, Worker, cookies, two profiles, cancellation, restore")
        finally:
            server.terminate()


def main():
    args = sys.argv[1:]
    if args not in ([], [LIVE_ROOT]):
        print("LOGIN_ENTRY_FAILED invalid argument; only the exact public root is accepted")
        return 2
    live = bool(args)
    stage = "startup"

    def verify(browser, base):
        nonlocal stage
        failed = []
        for provider in ("kakao", "google"):
            for mobile in (False, True):
                stage = provider + ("-mobile" if mobile else "-desktop")
                try:
                    check(browser, base, provider, mobile=mobile, live=live)
                except Exception as error:
                    if not live:
                        raise
                    # Each case starts with a fresh browser context. Report all
                    # four results without repeating or excusing a failed case.
                    print("LOGIN_FIELD_FAILED", stage, type(error).__name__, flush=True)
                    failed.append(stage)
                else:
                    print("LOGIN_FIELD_OK " + stage, flush=True)
        if failed:
            stage = ",".join(failed)
            raise AssertionError("An authentication field was not verified")

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
            try:
                if live:
                    verify(browser, LIVE_ROOT)
                else:
                    with serving() as base:
                        verify(browser, base)
                        roundtrip(browser, base)
            finally:
                browser.close()
    except Exception as error:
        # Never print Playwright's exception body, call log, URLs, or query strings.
        print("LOGIN_ENTRY_FAILED stage=" + stage + " error=" + type(error).__name__)
        return 1
    print("LOGIN_ENTRY_OK " + ("live" if live else "local mock") +
          " Google and Kakao desktop click and simulated 360px Android touch, anonymous profiles, no credentials")
    return 0


if __name__ == "__main__":
    sys.exit(main())
