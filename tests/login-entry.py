"""Check Kakao entry from the lobby using disposable, anonymous profiles.

No argument: local site and mocked authentication, with external HTTP(S) blocked.
The exact production root is the only accepted argument. Live checks stop at the
visible Kakao password field and never enter credentials or finish sign-in.
"""
import re
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from browser import BROWSER_CHANNEL, serving


LIVE_ROOT = "https://study.studioyeolmae.com/"
ANDROID_UA = (
    "Mozilla/5.0 (Linux; Android 14; SM-S911N) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Mobile Safari/537.36"
)


def check(browser, base, *, mobile=False, live=False):
    options = {
        "viewport": {"width": 360 if mobile else 1365, "height": 844},
        "service_workers": "allow" if live else "block",
        "reduced_motion": "reduce",
    }
    if mobile:
        options.update(is_mobile=True, has_touch=True, user_agent=ANDROID_UA)
    context = browser.new_context(**options)
    step = "create-page"
    errors, auth_calls, external_calls = [], [], []
    console_errors = {"app": 0, "provider": 0}
    try:
        page = context.new_page()
        # Record only counts: error text and navigation URLs can contain OAuth data.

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
                elif path == "/api/auth/kakao":
                    auth_calls.append(True)
                    route.fulfill(
                        content_type="text/html; charset=utf-8",
                        body='<!doctype html><html lang="ko"><title>Mock Kakao login</title>'
                             '<label>Mock password<input type="password"></label></html>',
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

        step = "kakao-entry"
        kakao = page.locator("a.login-kakao")
        expect(kakao).to_be_visible()
        expect(kakao).to_have_attribute("href", "/api/auth/kakao")
        if mobile:
            kakao.tap()
        else:
            kakao.click()

        step = "password-field"
        expect(page.locator('input[type="password"]')).to_be_visible(timeout=20000)
        step = "provider-navigation"
        if live:
            destination = urlsplit(page.url)
            assert destination.hostname == "accounts.kakao.com", "Unexpected authentication host"
            assert destination.path.startswith("/login/"), "Unexpected authentication screen"
        else:
            assert urlsplit(page.url).path == "/api/auth/kakao", "Authentication entry was not reached"
            assert len(auth_calls) == 1, "Expected one Kakao authentication navigation"
            assert not external_calls, "Local check attempted an external request"
        assert not errors, "Browser page error occurred"
        assert not console_errors["app"], "Application console error occurred"
        if console_errors["provider"]:
            print("LOGIN_ENTRY_PROVIDER_CONSOLE_ERRORS count=" + str(console_errors["provider"]))
    except Exception:
        print("LOGIN_ENTRY_CHECK_FAILED step=" + step)
        print("LOGIN_ENTRY_ERROR_COUNTS app_page=" + str(errors.count("app")) +
              " provider_page=" + str(errors.count("provider")) +
              " app_console=" + str(console_errors["app"]) +
              " provider_console=" + str(console_errors["provider"]))
        raise
    finally:
        context.close()


def main():
    args = sys.argv[1:]
    if args not in ([], [LIVE_ROOT]):
        print("LOGIN_ENTRY_FAILED invalid argument; only the exact public root is accepted")
        return 2
    live = bool(args)
    stage = "startup"
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
            try:
                if live:
                    for mobile in (False, True):
                        stage = "live-mobile" if mobile else "live-desktop"
                        check(browser, LIVE_ROOT, mobile=mobile, live=True)
                else:
                    with serving() as base:
                        for mobile in (False, True):
                            stage = "local-mobile" if mobile else "local-desktop"
                            check(browser, base, mobile=mobile)
            finally:
                browser.close()
    except Exception as error:
        # Never print Playwright's exception body, call log, URLs, or query strings.
        print("LOGIN_ENTRY_FAILED stage=" + stage + " error=" + type(error).__name__)
        return 1
    print("LOGIN_ENTRY_OK " + ("live" if live else "local mock") +
          " desktop click and 360px Android 14 SM-S911N touch; anonymous profiles; no credentials")
    return 0


if __name__ == "__main__":
    sys.exit(main())
