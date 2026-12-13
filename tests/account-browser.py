"""Real account component and engine, with a deterministic same-origin API."""
from copy import deepcopy
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, serving


def check(browser, base):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
    page = ctx.new_page()
    errors, calls = [], []
    state = {"user": None, "providers": {"google": True, "kakao": False},
             "snapshot": None, "played": False, "points": 0, "offline": False, "conflict": False}
    page.on("pageerror", lambda error: errors.append(str(error)))

    def route_api(route):
        request = route.request
        url = urlsplit(request.url)
        path = url.path.removeprefix("/api/")
        data = request.post_data_json if request.method in ("PUT", "POST") else None
        calls.append((path, request.method, deepcopy(data)))
        if state["offline"]:
            route.abort("connectionfailed")
            return
        result, status = {}, 200
        if path != "account" and state["user"] and request.headers.get("x-study-view") != state["user"]["viewTag"]:
            status = 412
        elif path == "account":
            result = {"user": state["user"], "providers": state["providers"]}
        elif path == "progress" and request.method == "PUT":
            if state["conflict"]:
                status = 409
            else:
                assert data["revision"] == state["user"]["revision"]
                state["snapshot"] = deepcopy(data["snapshot"])
                state["user"]["revision"] += 1
                state["user"]["updated"] = "2026-12-09T00:00:00Z"
                result = {"revision": state["user"]["revision"]}
        elif path == "progress":
            result = {"snapshot": state["snapshot"]}
        elif path == "league" and request.method == "POST":
            state["user"]["joined"] = data["joined"]
            state["user"]["nickname"] = data["nickname"] if data["joined"] else ""
            result = {"joined": data["joined"]}
        elif path == "league":
            assert parse_qs(url.query)["lang"] == ["en"]
            result = {"day": "2026-12-09", "played": state["played"], "prompt": "Choose: apple",
                      "options": ["사과", "학교", "기차", "물"],
                      "board": [{"nickname": "<img src=x onerror=alert(1)>", "points": state["points"]}]}
        elif path == "challenge":
            assert data == {"lang": "en", "day": "2026-12-09", "answer": 0}
            state["played"] = True
            state["points"] += 1
            result = {"correct": True, "solution": "사과"}
        elif path == "logout":
            state["user"] = None
        else:
            raise AssertionError((path, request.method, data))
        route.fulfill(status=status, json=result)

    page.route("**/api/**", route_api)
    page.goto(base + "?lang=en#home")
    page.locator('[data-action="start"]').click()
    page.locator("[data-answer]").first.click()
    page.locator('[data-go="settings"]:visible').first.click()
    panel = page.locator("study-account")
    expect(panel.locator('a[href="/api/auth/google"]')).to_have_text("Google로 로그인")
    expect(panel.get_by_role("button", name="카카오 로그인 준비 중")).to_be_disabled()
    expect(panel.locator('[data-account="save"]')).to_have_count(0)
    state["providers"]["kakao"] = True
    page.evaluate("document.querySelector('study-account').refresh()")
    expect(panel.locator('a[href="/api/auth/kakao"]')).to_have_text("카카오로 로그인")

    state["user"] = {"provider": "kakao", "viewTag": "session-a", "revision": 0, "updated": None,
                     "joined": False, "nickname": ""}
    page.evaluate("document.querySelector('study-account').refresh()")
    expect(panel).to_contain_text("카카오 계정으로 로그인했어요")
    expect(panel.locator('[data-account="restore"]')).to_have_count(0)
    original = page.evaluate("studyCloudLocal.snapshot()")
    panel.locator('[data-account="save"]').click()
    expect(panel.get_by_role("status")).to_have_text("진도를 계정에 저장했어요.")
    assert state["snapshot"] == original and len(state["snapshot"]["profiles"]) == 1
    state["snapshot"]["profiles"][0]["xp"] += 10
    state["snapshot"]["profiles"][0]["id"] = "untrusted-server-id"
    page.evaluate("window.confirm=()=>false")
    panel.locator('[data-account="restore"]').click()
    expect(panel.get_by_role("status")).to_have_text("불러오기를 취소했어요.")
    assert page.evaluate("studyCloudLocal.snapshot()") == original
    page.evaluate("window.confirm=()=>true")
    panel.locator('[data-account="restore"]').click()
    expect(panel.get_by_role("status")).to_have_text("계정의 진도를 불러왔어요.")
    restored = page.evaluate("studyCloudLocal.snapshot()")
    assert restored["active"] == original["active"]
    assert restored["profiles"][0]["xp"] == original["profiles"][0]["xp"] + 10
    assert page.evaluate("JSON.parse(localStorage.getItem('malssi-garden-v2')).profiles.length") >= 2
    state["conflict"] = True
    panel.locator('[data-account="save"]').click()
    expect(panel.get_by_role("status")).to_contain_text("다른 기기에서 기록이 바뀌었거나")
    state["conflict"] = False

    state["user"]["viewTag"] = "session-b"
    panel.locator('[data-account="save"]').click()
    expect(panel.get_by_role("status")).to_contain_text("로그인 정보가 바뀌어")
    assert state["user"]["revision"] == 1
    assert page.evaluate("studyCloudLocal.snapshot()") == restored

    def open_league():
        details = panel.locator("details.practice-menu")
        if not details.get_attribute("open") == "":
            details.locator("summary").click()

    open_league()
    panel.locator('[name="league-name"]').fill("영어 learner")
    panel.locator('[data-account="join"]').click()
    expect(panel.get_by_role("status")).to_have_text("주간 도전에 참여했어요.")
    open_league()
    expect(panel.locator(".account-league")).to_contain_text("참여 이름 · 영어 learner")
    panel.locator('[data-account="board"]').click()
    expect(panel.locator("[data-board]")).to_contain_text("Choose: apple")
    expect(panel.locator("[data-board] li")).to_have_text("<img src=x onerror=alert(1)> · 0점")
    expect(panel.locator("[data-board] img")).to_have_count(0)
    panel.locator('[data-account="answer"][data-pick="0"]').click()
    expect(panel.get_by_role("status")).to_contain_text("1점을 더했어요")
    open_league()
    panel.locator('[data-account="board"]').click()
    expect(panel.locator("[data-board]")).to_contain_text("오늘의 도전을 마쳤어요")
    expect(panel.locator('[data-account="answer"]')).to_have_count(0)
    expect(panel.locator("[data-board] li")).to_contain_text("1점")
    panel.locator('[data-account="leave"]').click()
    expect(panel.get_by_role("status")).to_have_text("순위표에서 빠졌어요.")
    open_league()
    expect(panel.locator('[data-account="join"]')).to_be_visible()
    panel.locator('[data-account="logout"]').click()
    expect(panel.get_by_role("status")).to_contain_text("로그아웃했어요")
    assert page.evaluate("studyCloudLocal.snapshot()") == restored
    expect(panel.locator('a[href="/api/auth/google"]')).to_be_visible()

    # Static preview servers and offline pages still expose account status/retry.
    state["offline"] = True
    page.reload()
    expect(panel.get_by_role("status")).to_contain_text("계정 서버에 연결하지 못했어요")
    expect(panel.get_by_role("button", name="Google 로그인 연결 대기")).to_be_disabled()
    expect(panel.get_by_role("button", name="카카오 로그인 연결 대기")).to_be_disabled()
    expect(panel.locator('[data-account="retry"]')).to_be_visible()
    state["offline"] = False
    panel.locator('[data-account="retry"]').click()
    expect(panel.locator('a[href="/api/auth/kakao"]')).to_be_visible()
    for width in (320, 390, 768, 1280):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    assert not errors, errors
    assert sum(path == "challenge" for path, _, _ in calls) == 1
    ctx.close()


if __name__ == "__main__":
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        check(browser, base)
        browser.close()
    print("ACCOUNT_BROWSER_OK real DOM/engine; providers, cloud cancel/restore/conflict, league lifecycle, logout, retry")
