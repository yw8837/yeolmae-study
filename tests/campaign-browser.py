"""Count a tagged visit once and enter picture play without an account."""
import sys
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, serving


def verify(base, live=False):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        page = browser.new_page(viewport={"width": 320, "height": 568}, service_workers="block")
        page.goto(base + "share/")
        page.select_option("#channel", "threads,social,post")
        for campaign,lang in [("english","en"),("jlpt","ja")]:
            page.select_option("#destination", campaign)
            landing = urlsplit(page.locator("#output").input_value())
            assert landing.path == "/" and landing.fragment == "" and f"lang={lang}" in landing.query
            assert f"utm_campaign={campaign}" in landing.query
        page.select_option("#destination", "hangul")
        link = urlsplit(page.locator("#output").input_value())
        assert "utm_source=threads" in link.query and link.fragment == "pictures"
        for lang in ("ko", "en", "ja"):
            page.select_option("#destination", "picture-"+lang)
            link = urlsplit(page.locator("#output").input_value())
            assert f"lang={lang}" in link.query and f"utm_campaign=picture-{lang}" in link.query
            assert link.fragment == "picturecards"
        visits = []
        page.on("request", lambda req: visits.append(req.post_data_json) if req.url.endswith("/api/campaign-visit") else None)
        if not live:
            page.route("**/api/campaign-visit", lambda route: route.fulfill(status=204))
        url = base + "?utm_source=qa&utm_medium=test&utm_campaign=qa&lang=ko#pictures"
        with page.expect_response(lambda response: response.url.endswith("/api/campaign-visit")) as event:
            page.goto(url)
        assert event.value.status == 204
        expect(page.locator("picture-words [data-picture-sound]")).to_be_visible()
        assert page.url.endswith("#pictures") and "utm_" not in page.url
        page.reload(wait_until="networkidle")
        assert visits == [dict(source="qa",medium="test",campaign="qa",content="")]
        page.goto(base + "?utm_source=name&utm_medium=test&utm_campaign=qa", wait_until="networkidle")
        assert len(visits) == 1
        page.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{value:true})")
        page.goto(url,wait_until="networkidle")
        assert len(visits) == 1
        page.goto(base)
        page.locator(".picture-entry").click()
        expect(page.locator("picture-words [data-picture-sound]")).to_be_visible()
        assert page.locator("[data-picture-choice]").count() == 3
        browser.close()
    print("CAMPAIGN_OK link builder, picture route, counted once, unlisted and GPC skipped")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1], live=True)
    else:
        with serving() as url:
            verify(url)
