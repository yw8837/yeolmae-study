"""Real rounds, no writes from bonus play. CSS and navigation checks use a disposable profile."""
import sys
from time import monotonic
from datetime import datetime, timedelta, timezone
from browser import choose_language, BROWSER_CHANNEL, ROOT, serving, sync_playwright, expect

sizes = [(320,568),(360,800),(390,844),(768,1024),(1280,800),(844,390)]

def verify(browser, url):
    ctx=browser.new_context(viewport=dict(width=360,height=800),reduced_motion="reduce",service_workers="block")
    page=ctx.new_page()
    page.add_init_script("if (window.speechSynthesis) speechSynthesis.speak=()=>{}")
    failures=[]
    page.on("pageerror",lambda error: failures.append(str(error)))
    page.on("console",lambda m: failures.append(m.text) if "Content Security Policy" in m.text and m.type=="error" else None)
    page.set_default_timeout(7000)
    instant=datetime(2026,12,10,3,tzinfo=timezone.utc)
    page.clock.set_fixed_time(instant)
    (ROOT/"output").mkdir(exist_ok=True)
    def check_fit(view):
        width, viewport = page.evaluate("[document.documentElement.scrollWidth,innerWidth]")
        assert width <= viewport, (view, page.viewport_size, width, viewport)
        if isinstance(view, tuple) and view[1] == "lobby":
            # After a day change, a review and wardrobe button replace the
            # new learner's letter link. The poster must fit even at 360 px.
            portrait = page.locator(".suit-open .traveler")
            expect(portrait).to_be_visible()
            assert portrait.evaluate("""art=>{
              const r=art.getBoundingClientRect(), parent=art.parentElement.getBoundingClientRect();
              return r.left>=parent.left-.5 && r.right<=parent.right+.5;
            }"""), (view, page.viewport_size, "review poster outside its target")
    def snapshot():
        return page.evaluate("studyCloudLocal.snapshot()")
    for lang,n in [("ko",3),("ja",5),("en",5)]:
        # Time the document and the usable language switch separately. Background
        # artwork is not required for a round, but keep the 7 s interaction limit.
        start=monotonic()
        page.goto(url,wait_until="domcontentloaded",timeout=30000)
        ready=monotonic()
        choose_language(page,lang)
        print("HARVEST_ENTRY_MS",lang,round((ready-start)*1000),
              "SWITCH_MS",round((monotonic()-ready)*1000),flush=True)
        started=monotonic()
        page.locator("#trial-round [type=submit]").click()
        # The first card includes the language pack download. Keep later taps separate.
        expect(page.locator(".graded-definition")).to_be_visible(timeout=15000)
        print("HARVEST_FIRST_CARD_MS",lang,round((monotonic()-started)*1000),flush=True)
        for _ in range(n):
            expect(page.locator(".graded-definition")).to_be_visible()
            page.locator('[data-graded="next"]').click()
        for _ in range(n):
            expect(page.locator(".graded-options button").first).to_be_visible()
            answer=page.evaluate("""()=>{const p=studyCloudLocal.snapshot().profiles[0];
              return GradedVocab.entryFor(GradedVocab.current(p,p.studyLang)).id}""")
            page.locator(f'.graded-options button[data-value="{answer}"]').click()
            page.locator('[data-graded="next"]').click()
        play=page.locator("[data-harvest]")
        expect(play).to_be_visible()
        expect(page.locator(".round-celebration .ripe" if lang=="ko" else ".graded-panel .study-week .ripe")).to_have_count(1)
        expect(page.locator(".round-mistakes")).to_have_count(0)
        expect(page.locator(".graded-exits .primary")).to_contain_text(f"다음 {n}개" if lang=="ko" else f"새 단어 {n}개")
        if lang=="ko":
            for w,h in [(320,568),(390,844),(360,800)]:
                page.set_viewport_size(dict(width=w,height=h))
                assert page.evaluate("""()=>document.querySelector(".round-play").getBoundingClientRect().bottom <=
                  document.querySelector(".round-bottom").getBoundingClientRect().top"""),(w,h)
                assert page.locator(".picture-replay button,.round-play>*,.graded-exits .button").evaluate_all("""items=>items.length===8 &&
                    items.every(e=>{const r=e.getBoundingClientRect();return r.height>=44 && r.bottom<=innerHeight &&
                    e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})"""),(w,h)
                page.screenshot(path=ROOT/"output"/f"finish-ko-{w}.png")
        before=snapshot()
        memory=before["profiles"][0]["gradedVocab"]["memory"]
        assert sum(key.startswith(lang+"/") for key in memory)==n
        extra=page.locator(".round-play [data-mini]")
        activity={"ko":"picnic","en":"cafe","ja":"signs"}[lang]
        expect(extra).to_have_attribute("data-mini",activity)
        extra.click()
        expect(page.locator(f".mini-dialog .{activity}-title")).to_be_visible()
        page.keyboard.press("Escape")
        expect(extra).to_be_focused()
        assert before==snapshot()
        assert before["profiles"][0]["answered"]==sum({"ko":[3],"ja":[3,5],"en":[3,5,5]}[lang])
        play.focus()
        page.keyboard.press("Enter")
        game=page.get_by_role("dialog")
        expect(game).to_be_visible()
        expect(game.locator("[data-pair]")).to_have_count(n*2)
        expect(game.locator(".fruit-image")).to_have_count(n if lang=="ko" else 0)
        expect(game.locator(".fruit-image svg.picnic-picture")).to_have_count(n if lang=="ko" else 0)
        for w,h in sizes:
            page.set_viewport_size(dict(width=w,height=h))
            check_fit("game")
            assert game.evaluate("e=>e.scrollWidth<=e.clientWidth")
            assert game.locator("[data-pair]").evaluate_all("bs=>bs.every(b=>b.offsetHeight>=44 && b.offsetWidth>=44)")
        page.set_viewport_size(dict(width=360,height=800))
        def pick(side,i):
            game.locator(f'[data-side="{side}"][data-pair="{i}"]').click()
        pick("term",0)
        pick("clue",1)
        expect(game.get_by_role("status")).to_contain_text("다시 봐요")
        expect(game.get_by_role("status").locator("svg.picnic-picture")).to_have_count(1 if lang=="ko" else 0)
        expect(game.locator(".ripe")).to_have_count(0)
        for i in range(n):
            pick("clue",i)
            pick("term",i)
            expect(game.locator(".ripe")).to_have_count(i+1)
            if i==0:
                page.screenshot(path=ROOT/"output"/f"pairs-{lang}.png")
        expect(game).to_contain_text(f"열매 {n}개")
        expect(game.locator("[data-read]")).to_have_count(2)
        game.locator("[data-read]").first.click()
        game.locator("[data-again]").click()
        expect(game.locator(".ripe")).to_have_count(0)
        page.keyboard.press("Escape")
        expect(play).to_be_focused()
        assert before==snapshot()
        # The voluntary spatial round must never alter the FSRS record or score.
        play.click()
        game.locator("[data-flip-start]").click()
        tiles=game.locator("[data-spot]")
        expect(tiles).to_have_count(n)
        labels=tiles.locator("span").all_text_contents()
        assert len(set(labels))==n
        page.set_viewport_size(dict(width=320,height=568))
        game.locator("[data-hide-words]").click()
        assert not any(text.strip() for text in tiles.locator("span").all_text_contents())
        expect(tiles.locator("svg.orchard-fruit")).to_have_count(n)
        assert game.evaluate("e=>e.scrollWidth<=e.clientWidth")
        assert tiles.evaluate_all("a=>a.every(b=>b.offsetHeight>=44 && b.offsetWidth>=44)")
        page.screenshot(path=ROOT/"output"/f"flip-{lang}-320.png")
        for remaining in range(n,0,-1):
            choices=game.locator("[data-spot]:enabled").all()
            assert len(choices)==remaining
            for tile in choices:
                tile.click()
                if game.locator("[data-spot]:enabled").count()<remaining:
                    break
            else:
                raise AssertionError("No correct tile")
        expect(game.locator("[data-flip-start]")).to_contain_text("한 번 더")
        game.locator("[data-flip-start]").click()
        expect(tiles).to_have_count(n)
        page.keyboard.press("Escape")
        expect(play).to_be_focused()
        assert before==snapshot()
        page.set_viewport_size(dict(width=360,height=800))
        if lang=="ko":
            play.click()
            for i in range(n):
                pick("term",i)
                pick("clue",i)
            expect(game.locator("[data-read]")).to_have_count(0)
            game.locator("[data-continue]").click()
            expect(page.locator(".graded-definition")).to_be_visible()
            assert snapshot()["profiles"][0]["answered"]==3
        page.locator(".wordmark").click()
        expect(page.locator(".word-basket summary")).to_contain_text("기억 열매")
        expect(page.locator(".study-week .ripe")).to_have_count(1)
    page.clock.set_fixed_time(instant+timedelta(days=1,seconds=1))
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(page.locator(".study-week span:last-child .ripe")).to_have_count(0)
    expect(page.locator("#trial-round [type=submit]")).to_contain_text("복습 한 판 시작")
    for theme in ["light","dark"]:
        if theme=="dark":
            page.locator('[data-action="theme"]:visible').first.click()
        for view in ["lobby","home","basics","graded","picturecards","trip","words","review","courses","papers","records","settings","account","plans"]:
            page.goto(url+"#"+view)
            expect(page.locator(".page-"+view)).to_be_visible()
            if view=="plans":
                expect(page.locator(".plans-page")).to_contain_text("무료")
                expect(page.locator(".plans-page")).to_contain_text("출시 준비 중")
                expect(page.locator(".plans-page form,.plans-page button,.plans-page iframe,.plans-page a:not([data-go=graded])")).to_have_count(0)
            for w,h in sizes:
                page.set_viewport_size(dict(width=w,height=h))
                check_fit((theme,view))
            if theme=="dark" and view=="graded":
                page.set_viewport_size(dict(width=390,height=844))
                page.screenshot(path=ROOT/"output"/"results-dark.png")
    assert not failures, failures
    ctx.close()
    print("HARVEST_OK 3 languages, replay, original score/schedule, day rollover, free plans; 168 layout widths")

if __name__=="__main__":
    with serving() as local, sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser,sys.argv[1] if len(sys.argv)>1 else local)
        browser.close()
