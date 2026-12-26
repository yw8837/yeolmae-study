"""Real account component and engine, with a deterministic same-origin API."""
from copy import deepcopy
import re
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, serving, wait_until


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
            result = {"access":{"plan":"free","billingEnabled":False},"user": state["user"], "providers": state["providers"]}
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

    state["user"] = {"provider": "kakao","localKey":"a"*64, "viewTag": "session-a", "revision": 0, "updated": None,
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
    panel.locator('[data-account="undo"]').click()
    expect(panel.get_by_role("status")).to_have_text("불러오기 전 진도로 돌아왔어요.")
    assert page.evaluate("studyCloudLocal.snapshot()")==original
    panel.locator('[data-account="restore"]').click()
    expect(panel.get_by_role("status")).to_have_text("계정의 진도를 불러왔어요.")
    assert page.evaluate("studyCloudLocal.snapshot()")==restored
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
    guest=page.evaluate("studyCloudLocal.snapshot()")
    assert guest["active"]!=restored["active"] and guest["profiles"][0]["answered"]==0
    assert not page.evaluate("studyCloudLocal.ownerKey()")
    expect(panel.locator('a[href="/api/auth/google"]')).to_be_visible()
    # A second identity must never start with the first learner's data.
    state["user"]={"provider":"kakao","localKey":"b"*64,"viewTag":"session-c",
                   "revision":1,"updated":None,"joined":False,"nickname":""}
    a_snapshot=state["snapshot"]
    state["snapshot"]=deepcopy(guest)
    state["snapshot"]["profiles"][0]["answered"]=40
    page.evaluate("document.querySelector('study-account').refresh()")
    expect(panel).to_contain_text("BBBBBB")
    expect(panel.locator('[data-account="save"]')).to_be_disabled()
    expect(panel.locator(".account-progress").last).to_contain_text("40문제")
    assert page.evaluate("studyCloudLocal.snapshot()")==guest
    state["user"].update(localKey="a"*64,viewTag="session-d")
    state["snapshot"]=a_snapshot
    page.evaluate("document.querySelector('study-account').refresh()")
    expect(panel).to_contain_text("AAAAAA")
    assert page.evaluate("studyCloudLocal.snapshot()")==restored
    panel.locator('[data-account="logout"]').click()
    expect(panel.get_by_role("status")).to_contain_text("로그아웃했어요")

    # Static preview servers and offline pages still expose account status/retry.
    state["offline"] = True
    page.reload()
    expect(panel.get_by_role("status")).to_contain_text("계정 서버에 연결하지 못했어요")
    # A failed account lookup need not mean the sign-in endpoints are down.
    expect(panel.locator('a[href="/api/auth/google"]')).to_be_visible()
    expect(panel.locator('a[href="/api/auth/kakao"]')).to_be_visible()
    expect(panel.locator('[data-account="retry"]')).to_be_visible()
    ctx.set_offline(True)
    panel.locator('[data-account="retry"]').click()
    expect(panel.get_by_role("status")).to_contain_text("인터넷에 연결한 뒤")
    expect(panel.locator('a.login-kakao')).to_have_count(0)
    ctx.set_offline(False)
    page.evaluate("window.savedCanSave=studyCloudLocal.canSave; studyCloudLocal.canSave=()=>false")
    panel.locator('[data-account="retry"]').click()
    expect(panel.get_by_role("status")).to_contain_text("기기에 진도를 저장할 수 없어요")
    expect(panel.locator('a.login-kakao')).to_have_count(0)
    page.evaluate("studyCloudLocal.canSave=window.savedCanSave")
    state["offline"] = False
    panel.locator('[data-account="retry"]').click()
    expect(panel.locator('a[href="/api/auth/kakao"]')).to_be_visible()
    for width in (320, 390, 768, 1280):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    # Storage failure must leave both the old on-screen and durable record intact.
    saved_before=page.evaluate("studyCloudLocal.snapshot()")
    incoming=deepcopy(saved_before)
    incoming["profiles"][0]["xp"]+=123
    result=page.evaluate("""async data=>{
       const set=Storage.prototype.setItem;
       try {
         Storage.prototype.setItem=function(k,v) {
           if(k==='malssi-garden-v2') throw new DOMException('Full','QuotaExceededError');
           return set.call(this,k,v);
         };
         return await studyCloudLocal.restore(data);
       } finally {Storage.prototype.setItem=set;}
    }""",incoming)
    assert result=={"ok":False,"reason":"storage"},result
    assert page.evaluate("studyCloudLocal.snapshot()")==saved_before
    page.reload()
    expect(panel.locator('a[href="/api/auth/google"]')).to_be_visible()
    assert page.evaluate("studyCloudLocal.snapshot()")==saved_before
    assert not errors, errors
    assert sum(path == "challenge" for path, _, _ in calls) == 1
    ctx.close()


def slow_lookup(browser, base):
    page = browser.new_page(viewport={"width": 360, "height": 800}, service_workers="block")
    waiting = []
    page.route("**/api/account", lambda route: waiting.append(route))
    page.goto(base+"#account", wait_until="domcontentloaded")
    panel = page.locator("study-account")
    expect(panel.get_by_role("status")).to_contain_text("바로 로그인", timeout=4500)
    expect(panel.locator("a.login-kakao")).to_have_attribute("href", "/api/auth/kakao")
    assert waiting
    for route in waiting:
        route.fulfill(json={"user": None, "providers": {"google": True, "kakao": True}})
    expect(panel).to_contain_text("다른 기기에서도 이어서 공부해요")
    expect(panel.locator("a.login-kakao")).to_have_count(1)
    page.context.close()


def touch_during_lookup(browser, base):
    """A late guest lookup must not move a login target under a held finger."""
    for provider, result in (("kakao", 200), ("google", 200), ("kakao", 503)):
        ctx = browser.new_context(viewport={"width": 360, "height": 800},
                                  is_mobile=True, has_touch=True, service_workers="block")
        try:
            page = ctx.new_page()
            pending, navigations = [], []

            def intercept(route):
                path = urlsplit(route.request.url).path
                if path == "/api/account":
                    pending.append(route)
                elif path.startswith("/api/auth/"):
                    navigations.append(path)
                    route.fulfill(content_type="text/html", body="<title>Test sign-in</title>")
                else:
                    route.abort()

            ctx.route("**/api/**", intercept)
            page.goto(base)
            page.locator(".lobby-login").tap()
            panel = page.locator("study-account")
            expect(panel.get_by_role("status")).to_contain_text("바로 로그인", timeout=4500)
            link = panel.locator("a.login-" + provider)
            box = link.bounding_box()
            point = {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}
            cdp = ctx.new_cdp_session(page)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [point]})
            assert pending
            for route in pending:
                route.fulfill(status=result, json={"user": None, "providers": {"google": True, "kakao": True}})
            if result == 200:
                expect(panel.get_by_role("status")).to_have_text("")
            else:
                expect(panel.get_by_role("status")).to_contain_text("계정 서버에 연결하지 못했어요")
            assert link.bounding_box() == box, (provider, result, box, link.bounding_box())
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            page.wait_for_url(base + "api/auth/" + provider, timeout=5000)
            assert navigations == ["/api/auth/" + provider], navigations
            print("LOGIN_HELD_TOUCH_OK", provider, result, flush=True)
        finally:
            ctx.close()


def stalled_requests(browser, base):
    """Expire real API deadlines deterministically, before/after body delivery.

    Every identity and API response is synthetic. A held acknowledgement can
    represent either an unapplied write or a write already committed remotely.
    No wall-clock timeout or browser-wide timeout is increased for this check.
    """
    for action, phase, applied in (("save", "headers", False), ("save", "body", True),
                                    ("logout", "headers", False), ("logout", "body", True),
                                    ("erase", "body", True)):
        viewport = {"width": 320, "height": 568} if applied else {"width": 390, "height": 844}
        ctx = browser.new_context(viewport=viewport, service_workers="block", is_mobile=True, has_touch=True)
        ctx.route(re.compile(r"^https?://(?!" + re.escape(urlsplit(base).netloc) + r"(?:/|$))"),
                  lambda route: route.abort("blockedbyclient"))
        page = ctx.new_page()
        errors, writes = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        state = {"user": {"provider": "google", "localKey": "c"*64,
                          "viewTag": "delayed-session", "revision": 0, "joined": False},
                 "snapshot": None, "hold": True, "fail_preview": False, "fail_lookup": False}

        def api(route):
            method = route.request.method
            path = urlsplit(route.request.url).path
            if method != "GET":
                writes.append((path, method))
                if not state["hold"] or applied:
                    if path == "/api/progress":
                        data = route.request.post_data_json
                        assert data["revision"] == state["user"]["revision"]
                        state["snapshot"] = deepcopy(data["snapshot"])
                        state["user"]["revision"] += 1
                    elif path == "/api/logout" or (method == "DELETE" and path == "/api/account"):
                        state["user"] = None
                    else:
                        raise AssertionError((path, method))
                route.fulfill(json={"ok": True})
            elif path == "/api/account":
                if state["fail_lookup"]:
                    return route.abort("connectionfailed")
                route.fulfill(json={"user": state["user"],
                                    "providers": {"google": True, "kakao": True}})
            elif path == "/api/progress":
                if state["fail_preview"]:
                    route.abort("connectionfailed")
                else:
                    route.fulfill(json={"snapshot": state["snapshot"],
                                        "revision": state["user"]["revision"]})
            else:
                raise AssertionError((path, method))

        page.route("**/api/**", api)
        try:
            page.goto(base + "?lang=en#home")
            page.locator('[data-action="start"]').click()
            page.locator("[data-answer]").first.click()
            page.locator('[data-go="settings"]:visible').first.click()
            panel = page.locator("study-account")
            expect(panel.locator('[data-account="save"]')).to_be_visible()
            original = page.evaluate("studyCloudLocal.snapshot()")
            page.evaluate("""({action,phase})=>{
              const nativeFetch=window.fetch.bind(window), set=window.setTimeout.bind(window),
                    clear=window.clearTimeout.bind(window), timers=new Map();
              window.setTimeout=(fn,ms,...args)=>{
                const id=set(fn,ms,...args);
                if(ms===12000) timers.set(id,()=>fn(...args));
                return id;
              };
              window.clearTimeout=id=>{timers.delete(id);return clear(id);};
              window.expireAccountRequest=()=>{
                if(timers.size!==1) throw Error('Expected one account deadline');
                for(const [id,fn] of [...timers]) {clear(id);fn();}
              };
              window.fetch=async (url,options)=>{
                const response=await nativeFetch(url,options);
                const target=action==='save'?'/api/progress':action==='erase'?'/api/account':'/api/logout';
                if(window.releaseAccountRequest || String(url)!==target || options.method==='GET') return response;
                if(phase==='headers') {
                  window.accountRequestHeld=true;
                  return new Promise(resolve=>{window.lateAccountResponse=()=>resolve(response);});
                }
                const data=await response.json();
                return {ok:true,json:()=>{
                  window.accountRequestHeld=true;
                  return new Promise(resolve=>{window.lateAccountResponse=()=>resolve(data);});
                }};
              };
            }""", {"action": action, "phase": phase})
            if action == "erase":
                panel.locator("details").filter(has=panel.page.locator("[data-account=erase]")).locator("summary").click()
                page.evaluate("window.confirm=()=>true")
            page.evaluate("window.originalNote=document.querySelector('study-account [role=status]')")
            panel.locator(f'[data-account="{action}"]').press("Enter")
            wait_until(page, "window.accountRequestHeld===true")
            moved = action == "save" and phase == "headers"
            export = page.locator('[data-action="export"]')
            if moved:
                export.focus()
            page.evaluate("window.expireAccountRequest()")
            expect(panel.get_by_role("status")).to_contain_text("는지 확인하지 못했어요")
            retry = panel.locator('[data-account="retry"]')
            expect(retry).to_be_enabled()
            expect(export if moved else retry).to_be_focused()
            assert retry.evaluate("""el=>{
              const bg=e=>getComputedStyle(e).backgroundColor;
              return bg(el)!==bg(document.querySelector('[data-action="export"]')) &&
                     el.clientWidth>=el.parentElement.clientWidth-4;
            }""")

            def exposed(target):
                assert target.evaluate("""el=>{
                  const r=el.getBoundingClientRect();
                  return r.left>=0 && r.right<=innerWidth && [r.top+2,r.bottom-2].every(y=>
                    el.contains(document.elementFromPoint(r.x+r.width/2,y)));
                }"""), (action, phase, target.bounding_box())

            exposed(panel.get_by_role("status"))
            exposed(retry)
            assert page.evaluate("document.querySelector('study-account').busy===false")
            assert page.evaluate("studyCloudLocal.snapshot()") == original
            expected_request = {"save": ("/api/progress", "PUT"), "erase": ("/api/account", "DELETE"),
                                "logout": ("/api/logout", "POST")}
            assert writes == [expected_request[action]]
            warning = {"save": "다시 저장하기 전에", "logout": "공용 기기", "erase": "삭제됐는지"}
            expect(panel.get_by_role("status")).to_contain_text(warning[action])
            # A late acknowledgement must not turn uncertainty into success.
            page.evaluate("window.lateAccountResponse(); window.releaseAccountRequest=true")
            expect(panel.get_by_role("status")).to_contain_text("는지 확인하지 못했어요")
            state["hold"] = False
            if action == "save" and not applied:
                state["fail_lookup"] = True
                retry.press("Enter")
                expect(panel.get_by_role("status")).to_contain_text("다시 저장하기 전에")
                expect(retry).to_be_focused()
                expect(panel.locator('[data-account="save"]')).to_have_count(0)
                sign_out = panel.locator('[data-account="logout"]')
                expect(sign_out).to_be_enabled()
                exposed(sign_out)
                state["fail_lookup"] = False
            if action == "save" and applied:
                state["fail_preview"] = True
                panel.locator('[data-account="retry"]').click()
                expect(panel.get_by_role("status")).to_contain_text("계정 진도를 확인하지 못했어요")
                expect(panel.locator('[data-account="logout"]')).to_be_enabled()
                expect(panel.locator('[data-account="save"]')).to_have_count(0)
                state["fail_preview"] = False
            retry.press("Enter")
            expect(panel.get_by_role("status")).to_be_focused()
            assert panel.get_by_role("status").evaluate("el=>el===window.originalNote")
            if action == "erase":
                expect(panel.get_by_role("status")).to_contain_text("기록이 남아 있을 수 있어요")
                assert not page.evaluate("studyCloudLocal.ownerKey()")
                assert len(writes) == 1 and not errors
                continue
            expect(panel.get_by_role("status")).to_contain_text("다시 확인했어요")
            exposed(panel.get_by_role("status"))
            assert len(writes) == 1, "Recovery must only read, never resend a write"
            if action == "save":
                assert page.evaluate("studyCloudLocal.snapshot()") == original
                assert page.evaluate("document.querySelector('study-account').user.revision") == int(applied)
                if applied:
                    page.evaluate("window.confirm=()=>false")
                    panel.locator('[data-account="save"]').click()
                    assert len(writes) == 1
                    page.evaluate("window.confirm=()=>true")
                panel.locator('[data-account="save"]').click()
                expect(panel.get_by_role("status")).to_have_text("진도를 계정에 저장했어요.")
                assert len(writes) == 2
            elif applied:
                expect(panel.get_by_role("status")).to_contain_text("현재 로그아웃 상태")
                assert not page.evaluate("studyCloudLocal.ownerKey()")
                assert page.evaluate("studyCloudLocal.snapshot().active") != original["active"]
            else:
                expect(panel.get_by_role("status")).to_contain_text("현재 로그인 상태")
                assert page.evaluate("studyCloudLocal.snapshot()") == original
                panel.locator('[data-account="logout"]').click()
                expect(panel.get_by_role("status")).to_contain_text("로그아웃했어요")
                assert len(writes) == 2
            assert not errors, errors
        finally:
            ctx.close()


if __name__ == "__main__":
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        check(browser, base)
        slow_lookup(browser, base)
        touch_during_lookup(browser, base)
        stalled_requests(browser, base)
        browser.close()
    print("ACCOUNT_BROWSER_OK real DOM/engine; providers, cloud cancel/restore/conflict, league lifecycle, logout, retry, stalled write headers/body and read-only recovery")
