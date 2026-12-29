"""Mobile preferences and account continuity using synthetic sessions only."""
import sys
import time
from browser import BROWSER_CHANNEL, choose_language, expect, serving, sync_playwright, wait_until


def verify(browser, url):
    ctx=browser.new_context(viewport=dict(width=360,height=800),has_touch=True,is_mobile=True,
                            reduced_motion="reduce",service_workers="block")
    page=ctx.new_page()
    page.set_default_timeout(10000)
    # API interception disables the HTTP cache for every fresh navigation.
    # Time those full downloads independently of the controls and assertions.
    if url.startswith("https://"):
        page.set_default_navigation_timeout(30000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    account=None
    # No logins, uploads, or recordings on the public service.
    def api(route):
        assert route.request.method=="GET" and route.request.url.endswith("/api/account")
        route.fulfill(json={"user":account,"providers":{"google":True,"kakao":True},
                            "access":{"plan":"free","billingEnabled":False}})
    ctx.route("**/api/**",api)
    def profile():
        return page.evaluate("studyCloudLocal.snapshot().profiles[0]")
    def tap(selector):
        page.locator(selector).tap()
    def home():
        tap(".wordmark")
        expect(page.locator(".page-lobby")).to_be_visible()
        assert page.url==url
    def options(first,days=5):
        tap("[data-action=studyOptions]")
        tap(f'input[name=first][value="{first}"]')
        tap(f'input[name=days][value="{days}"]')
        tap("#study-options [type=submit]")
        wait_until(page,"mode=>studyCloudLocal.snapshot().profiles[0].startModes?.ja===mode",arg=first)
    page.goto(url)
    choose_language(page,"ja")
    expect(page.locator(".picture-entry")).to_contain_text("일본어")
    expect(page.locator(".desk-tabs [data-lang]")).to_have_count(3)
    tap(".picture-entry")
    expect(page.locator(".page-picturecards.page-lang-ja")).to_be_visible()
    home()
    options("flash")
    page.select_option("#flash-level","4")
    wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.ja?.level===4")
    page.reload()
    expect(page.locator("#flash-level")).to_have_value("4")
    assert profile()["wordPrefs"]=={"lang":"ja","level":4}
    expect(page.locator(".voca-invite")).to_contain_text("N1")
    # The level the learner just picked must also drive the listening shelf.
    # Opening a different listening level must never discard unfinished cards.
    listen='[data-listen-start="shelf"]'
    picker=page.get_by_role("combobox",name="듣기와 어휘 단계")
    tap(listen)
    expect(picker).to_have_value("4")
    expect(page.locator('[data-ear="story"]').first).to_contain_text("계획을 다시 살필 때")
    tap('[data-ear="exit"]')
    for width,height in [(320,568),(360,800),(390,844),(768,1024),(1280,800)]:
        page.set_viewport_size(dict(width=width,height=height))
        rect=page.locator("#trial-round .primary").bounding_box()
        assert rect["y"]+rect["height"]<=height
        tap("[data-action=studyOptions]")
        dialog=page.locator(".plan-dialog")
        assert dialog.evaluate("el=>el.scrollWidth<=el.clientWidth")
        assert dialog.locator("label").evaluate_all("ls=>ls.every(l=>l.offsetHeight>=44)")
        tap("[data-options-close]")
    page.set_viewport_size(dict(width=360,height=800))
    tap("#trial-round .primary")
    tap("[data-flash=flip]")
    tap("[data-flash=again]")
    wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.ja['4'].pos===1")
    expected=page.locator(".flash-sheet h2").inner_text()
    home()
    cards=profile()["flashCards"]["ja"]
    tap(listen)
    expect(picker).to_have_value("4")
    for index in (0,9,1):
        picker.select_option(str(index))
        wait_until(page,"i=>studyCloudLocal.snapshot().profiles[0].gradedVocab.levels.ja===i",arg=index)
        expect(picker).to_be_enabled()
        expect(picker).to_be_focused()
        if index==0:
            expect(page.locator('[data-ear="scene"]').first).to_contain_text("잠깐 들른 곳")
        if index==9:
            expect(page.locator('[data-ear="story"]').first).to_contain_text("계획을 다시 살필 때")
        assert profile()["flashCards"]["ja"]==cards
        assert profile()["wordPrefs"]=={"lang":"ja","level":index%5}
    tap('[data-ear="exit"]')
    expect(page.locator("#flash-level")).to_have_value("4")
    expect(page.locator(listen)).to_contain_text("N4 초급")
    page.reload()
    tap(listen)
    expect(picker).to_have_value("1")
    tap('[data-ear="exit"]')
    tap("#trial-round .primary")
    expect(page.locator(".flash-sheet h2")).to_have_text(expected)
    home()
    assert profile()["gradedVocab"]["levels"]["ja"]==1
    # The in-card control is a separate way of making an explicit choice.
    # Opening an old card alone did not switch listening back to N1.
    tap("#trial-round .primary")
    flash_level=page.get_by_role("combobox",name="단어 단계",exact=True)
    for index in (2,4):
        expect(flash_level).to_be_enabled()
        flash_level.select_option(str(index))
        wait_until(page,"""i=>{
          const p=studyCloudLocal.snapshot().profiles[0];
          return p.flashCards.ja.level===i && p.gradedVocab.levels.ja===i
        }""",arg=index)
        expect(flash_level).to_be_enabled()
        if index==4:
            expect(page.locator(".flash-sheet h2")).to_have_text(expected)
        home()
        tap(listen)
        expect(picker).to_have_value(str(index))
        tap('[data-ear="exit"]')
        if index!=4:
            tap("#trial-round .primary")
    assert profile()["flashCards"]["ja"]["4"]==cards["4"]
    print("LISTEN_LEVEL_OK pinned N1, shelf and in-card change, independent card resume",flush=True)
    # Zero is a real manual preference. A new listening or flash level
    # must not move the learner back to the automatic starting topic.
    tap(".voca-invite")
    expect(page.locator("#word-level")).to_have_value("4")
    page.select_option("#word-level","0")
    wait_until(page,"studyCloudLocal.snapshot().profiles[0].languageStates.ja.pickedWordLevel===true")
    home()
    for grade in ("3","4"):
        page.select_option("#flash-level",grade)
        wait_until(page,"i=>studyCloudLocal.snapshot().profiles[0].flashCards.ja.level===i",arg=int(grade))
        expect(page.locator("#flash-level")).to_be_enabled()
        assert profile()["wordPrefs"]=={"lang":"ja","level":0}
    choose_language(page,"ko")
    expect(page.locator(".picture-entry")).to_contain_text("한글")
    expect(page.locator("#desk-level")).to_be_visible()
    choose_language(page,"ja")
    assert profile()["wordPrefs"]=={"lang":"ja","level":0}
    assert profile()["languageStates"]["ja"]["pickedWordLevel"]
    for mode,view in [("trip","trip"),("courses","courses"),("basics","basics")]:
        options(mode)
        tap("#trial-round .primary")
        expect(page.locator(".page-"+view)).to_be_visible()
        home()
    options("flash")
    assert profile()["gradedVocab"]["practiceDays"]==5
    assert profile()["startModes"]=={"ja":"flash"}
    tap(".desk-backup")
    expect(page.locator(".login-google")).to_be_visible()
    expect(page.locator(".login-kakao")).to_be_visible()
    original=profile()
    account=dict(provider="google",revision=0,localKey="a"*64,viewTag="fake-session")
    page.reload()
    expect(page.locator(".account-code")).to_contain_text("AAAAAA")
    assert profile()==original
    for target in [url,url+"#lobby"]:
        page.goto("about:blank")
        started=time.monotonic()
        page.goto(target)
        expect(page.locator(".lobby-login")).to_contain_text("내 계정")
        expect(page.locator(".page-lobby #trial-round .primary")).to_be_in_viewport()
        expect(page.locator("#flash-level")).to_have_value("4")
        assert page.url==url and page.evaluate("scrollY===0")
        print("PERSONAL_LOBBY_MS", "hash" if target!=url else "root",
              round((time.monotonic()-started)*1000), flush=True)
        assert profile()==original
    # A direct learning URL must not leak the prior account after a change.
    account=dict(provider="google",revision=0,localKey="b"*64,viewTag="another-session")
    page.goto(url+"?lang=en#records")
    expect(page.locator(".page-records")).to_be_visible()
    blank=profile()
    assert blank["id"]!=original["id"] and not blank.get("flashCards")
    assert not blank.get("days") and not blank.get("startModes")
    assert not blank["languageStates"]["ja"].get("pickedWordLevel")
    assert "parked" not in page.evaluate("studyCloudLocal.snapshot()")
    account.update(localKey="a"*64,viewTag="returning")
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    wait_until(page,"studyCloudLocal.ownerKey()==='a'.repeat(64)")
    expect(page.locator(".page-lobby")).to_be_visible()
    tap("#trial-round .primary")
    expect(page.locator(".flash-sheet h2")).to_have_text(expected)
    assert profile()["id"]==original["id"]
    assert profile()["languageStates"]["ja"]["pickedWordLevel"]
    assert profile()["wordPrefs"]=={"lang":"ja","level":0}
    account=None
    page.reload()
    expect(page.locator(".flash-sheet h2")).to_be_visible()
    assert not profile().get("days") and profile()["id"]!=original["id"]
    assert not errors,errors
    ctx.close()
    print("PERSONAL_OK study modes, goals, five viewports, language-specific shortcuts, guest, two accounts, session expiry, direct URL and tab resume (mock identity)")


def verify_starting_level(browser,url):
    # One completely new learner per language. No prior answers or accounts.
    topics={"ja":[0,1,2,3,4,0,1,2,3,4],
            "en":[0,1,2,3,3,4,5,0,1,2,3,4,5],
            "ko":[0,1,2,3,4,5,6,1,2,3]}
    examples={"ja":(4,"経緯","けい"),"en":(6,"ambiguous","ambi"),"ko":(6,"상관","상")}
    for lang,options in topics.items():
        ctx=browser.new_context(viewport=dict(width=320,height=568),has_touch=True,is_mobile=True,
                                reduced_motion="reduce",service_workers="block")
        try:
            ctx.route("**/api/account",lambda route:route.fulfill(json={"user":None,
                      "providers":{"google":True,"kakao":True}}))
            page=ctx.new_page()
            page.set_default_timeout(12000)
            page.set_default_navigation_timeout(45000)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            f=page.locator
            state="studyCloudLocal.snapshot().profiles[0]"
            page.goto(url+"?lang="+lang)
            level,term,draft=examples[lang]
            for i in [*range(1,len(options)),0,level]:
                expect(f("#desk-level")).to_be_enabled()
                f("#desk-level").select_option(str(i))
                wait_until(page,"n=>"+state+".gradedVocab?.levels."+lang+"===n",arg=i)
                expect(f("#desk-level")).to_be_enabled()
                assert page.evaluate(state+".wordPrefs.level")==options[i],(lang,i)
            assert not page.evaluate(state+".wordMemory?.records.length")
            f(".voca-invite").tap()
            expect(f("#word-level")).to_have_value(str(options[level]))
            expect(f("[data-word-study]")).to_contain_text(term)
            if lang=="ja":
                expect(f("#word-level option:checked")).to_contain_text("N1")
            # On compact screens the writing control must clear the bottom bar.
            assert f("[data-word-round=cover]").evaluate("""el=>{
              const r=el.getBoundingClientRect(),nav=document.querySelector(".mobile-nav");
              return r.height>=44 && r.top>=0 && r.bottom<=nav.getBoundingClientRect().top+1;
            }"""),(lang,term)
            f("[data-word-round=cover]").tap()
            f("#word-input").fill(draft)
            wait_until(page,"v=>"+state+".wordDraft?.text===v",arg=draft)
            f(".wordmark").first.tap()
            f("[data-listen-start=shelf]").tap()
            f(".ear-level select").select_option("1")
            wait_until(page,state+".gradedVocab.levels."+lang+"===1")
            expect(f(".ear-level select")).to_be_enabled()
            f("[data-ear=exit]").tap()
            page.reload()
            f("#trial-round [data-notebook-link]").tap()
            expect(f("#word-input")).to_have_value(draft)
            expect(f("#word-level")).to_have_value(str(options[level]))
            if lang=="ja":
                expect(f(".voca-page")).not_to_contain_text("いきさつ")
                f("#word-input").fill("イキサツ")
                f("#word-answer [type=submit]").tap()
                expect(f(".word-feedback-status")).to_have_text("가리고 써서 맞혔어요!")
                expect(f("[data-word-feedback] .jp-audio")).to_have_text(["けいい","いきさつ"])
                assert page.evaluate(state+".wordRounds.ja4.rows[0].first")=="studied"
            assert not errors,errors
        finally:
            ctx.close()
    print("FIRST_LEVEL_OK 33 graded levels, three independent notebook drafts, 320x568",flush=True)


if __name__=="__main__":
    with serving() as base,sync_playwright() as pw:
        b=pw.chromium.launch(channel=BROWSER_CHANNEL)
        url=sys.argv[1] if len(sys.argv)>1 else base
        verify(b,url)
        verify_starting_level(b,url)
        b.close()
