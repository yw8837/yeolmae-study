"""Exercise the released vocabulary rounds in a disposable mobile learner profile."""
import sys
from time import monotonic
from contextlib import contextmanager
from datetime import datetime, timezone, timedelta
from playwright.sync_api import sync_playwright, expect
from browser import choose_language, wait_until, BROWSER_CHANNEL, ROOT, serving

def verify(browser, base):
    ctx=browser.new_context(viewport={"width":360,"height":800},reduced_motion="reduce")
    ctx.add_init_script("""window.gradedSpeech=[];
      Object.defineProperty(window,'speechSynthesis',{value:{
        cancel(){},getVoices(){return []},speak(utterance){window.gradedSpeech.push(utterance.text);utterance.onend?.()}
      }});""")
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))
    now=datetime(2026,12,12,5,tzinfo=timezone.utc)
    page.clock.set_fixed_time(now)
    page.goto(base)
    expect(page.locator("#trial-round")).to_be_visible()
    choose_language(page,"ko")
    hold = page.evaluate("!!navigator.locks?.request")

    @contextmanager
    def delayed_save():
        # Only this synthetic profile uses the browser context and its lock.
        if hold:
            page.evaluate("""()=>{navigator.locks.request("malssi-garden-v2",()=>
                new Promise(release=>{window.finishSelectionTest=release}))}""")
            wait_until(page, "typeof window.finishSelectionTest==='function'")
        try:
            yield
        finally:
            if hold:
                page.evaluate("()=>{window.finishSelectionTest();delete window.finishSelectionTest}")

    def level_saved(language, number):
        wait_until(page, """([lang,level])=>{
            const db=JSON.parse(localStorage.getItem("malssi-garden-v2"));
            const p=db.profiles.find(p=>p.id===db.active);
            return p.studyLang===lang && GradedVocab.levelFor(p,lang)===level;
        }""",arg=[language,number])

    desk=page.locator("#desk-level")
    with delayed_save():
        desk.select_option("1")
        if hold:
            expect(desk).to_be_disabled()
            expect(page.locator("#trial-round .primary")).to_be_disabled()
            expect(page.locator("#trial-round")).to_have_attribute("aria-busy","true")
            expect(page.get_by_text("단계를 바꾸고 있어요…",exact=True)).to_be_visible()
            level_saved("ko",0)
    level_saved("ko",1)
    expect(desk).to_be_enabled()
    expect(desk).to_have_value("1")
    expect(page.locator("#trial-round .primary")).to_be_enabled()
    desk.select_option("0")
    level_saved("ko",0)
    expect(desk).to_be_enabled()
    start=monotonic()
    page.get_by_role("button",name="낱말 3개 배우기").click()
    select=page.locator("#graded-level")
    # First access downloads the Korean vocabulary and optional audio.
    # Measure this separately, keeping the existing limits on subsequent actions.
    expect(page.locator(".graded-definition")).to_be_visible(timeout=15000)
    print("GRADED_CARD_OPEN_MS",round((monotonic()-start)*1000),flush=True)
    def click(op):
        previous=page.evaluate('localStorage.getItem("malssi-garden-v2")')
        page.locator(f'[data-graded="{op}"]:visible').first.click()
        wait_until(page, 'previous=>localStorage.getItem("malssi-garden-v2")!==previous',arg=previous)
    def saved_level(language, number):
        # The select's DOM value changes before the profile write. The preview
        # has a focus heading as well, so neither alone means the game is ready.
        level_saved(language,number)
        expect(select).to_be_enabled()
        expect(select).to_have_value(str(number))
        expect(page.locator(".graded-preview")).to_have_attribute("lang",language)
    def state():
        return page.evaluate("""() => {
          const db=JSON.parse(localStorage.getItem("malssi-garden-v2"));
          const p=db.profiles.find(p=>p.id===db.active);
          const r=GradedVocab.current(p,p.studyLang);
          return {phase:r.phase,pos:r.pos,taught:r.taught,level:GradedVocab.levelFor(p,p.studyLang),
            answer:r.queue[r.pos],done:r.phase==="done",score:p.answered};
        }""")
    click("next")
    before=state()
    page.reload(); expect(page.locator(".graded-step")).to_be_visible()
    assert state()==before
    page.locator(".wordmark").click()
    page.locator("#trial-round").get_by_role("button",name="그림 이어 보기").click()
    expect(page.locator(".graded-step")).to_be_visible()
    assert state()==before
    # A different language has an independent selected tier and unfinished round.
    page.locator(".round-settings>summary").click()
    page.locator('[data-lang="ja"]:visible').first.click()
    wait_until(page, "document.documentElement.dataset.studyLang==='ja'")
    expect(page.locator(".graded-preview[lang=ja]")).to_be_visible()
    # A late save must not start a new round in the previous tier.
    with delayed_save():
        select.select_option("4")
        if hold:
            expect(select).to_be_disabled()
            expect(page.locator(".graded-panel")).to_have_attribute("aria-busy","true")
            expect(page.locator('[data-graded="start"]:visible')).to_be_disabled()
            expect(page.get_by_text("단계를 바꾸고 있어요…",exact=True)).to_be_visible()
            assert page.evaluate("""()=>{
                const db=JSON.parse(localStorage.getItem("malssi-garden-v2"));
                const p=db.profiles.find(p=>p.id===db.active);
                return p.studyLang==="ja" && GradedVocab.levelFor(p,"ja")===0 &&
                  !GradedVocab.current(p,"ja");
            }""")
    saved_level("ja",4)
    click("start")
    expect(page.locator(".graded-phase-teach .graded-term h2[lang=ja]")).to_be_visible()
    assert state()["level"]==4
    print("GRADED_LEVEL_READY", "lock checked" if hold else "no lock API", flush=True)
    page.locator(".round-settings>summary").click()
    page.locator('[data-lang="ko"]:visible').first.click()
    wait_until(page, "document.documentElement.dataset.studyLang==='ko'")
    expect(page.locator(".graded-step")).to_be_visible()
    assert state()==before
    for _ in range(2): click("next")
    expect(page.locator(".graded-emoji")).to_have_count(3)
    wait_until(page, 'gradedSpeech.includes("그림을 골라요.")')
    click("hint")
    expect(page.locator(".graded-clue .graded-picture")).to_be_visible()
    target=state()["answer"]
    expect(page.locator(".graded-emoji svg.picnic-picture")).to_have_count(3)
    def drawing(selector):
        svg=page.locator(selector+" svg.picnic-picture")
        expect(svg).to_be_visible()
        return svg.evaluate("e=>e.innerHTML")
    def picture_order():
        return page.locator(".graded-emoji").evaluate_all("buttons=>buttons.map(b=>b.dataset.value)")
    first_order=picture_order()
    model=drawing(".young-match")
    assert drawing(f'.graded-emoji[data-value="{target}"]')==model
    wrong=page.locator(".graded-emoji").evaluate_all("(els,id)=>els.find(el=>el.dataset.value!==id).dataset.value",target)
    wrong_image=drawing(f'.graded-emoji[data-value="{wrong}"]')
    assert wrong_image!=model
    page.locator(f'.graded-emoji[data-value="{wrong}"]').click()
    assert drawing(".graded-mixup")==wrong_image
    assert drawing(".young-definition")==model
    expect(page.locator(".graded-mixup")).to_contain_text(wrong.split("/",1)[1])
    page.set_viewport_size({"width":320,"height":568})
    expect(page.locator('.graded-phase-feedback [data-graded="next"]')).to_be_in_viewport(ratio=1)
    # Both labelled controls must fit their own text, not the icon-only notebook style.
    assert page.locator(".graded-phase-feedback .young-sounds .button").evaluate_all("""buttons=>
      buttons.length===2 && buttons.every(b=>{
        const text=document.createRange();
        text.selectNodeContents(b.lastChild);
        return text.getClientRects().length===1 && b.scrollWidth<=b.clientWidth+1;
      })""")
    page.screenshot(path=ROOT/"output"/"feedback-young-320.png")
    page.set_viewport_size({"width":360,"height":800})
    click("next")
    for index in range(3):
        expect(page.locator(".graded-emoji")).to_have_count(3)
        correct=state()["answer"]
        if index==2:
            retry_order=picture_order()
            assert correct==target and set(retry_order)==set(first_order)
            assert retry_order.index(target)!=first_order.index(target)
            page.reload()
            expect(page.locator(".graded-emoji")).to_have_count(3)
            assert state()["answer"]==target and picture_order()==retry_order
            # A reload has no gesture for autoplay. Answers stay locked until
            # the child hears the noun or explicitly uses the picture hint.
            expect(page.locator(".graded-emoji").first).to_be_disabled()
            expect(page.locator(".graded-prompt")).to_have_text("듣기를 눌러요.")
            page.locator(".young-replay").click()
            expect(page.locator(".graded-prompt")).to_have_text("듣고 그림을 찾아요.")
            print("PICTURE_RETRY_OK",first_order.index(target),retry_order.index(target),"stable after reload and replay",flush=True)
        expect(page.locator(".graded-emoji").first).to_be_enabled()
        page.locator('[data-graded="answer"]').evaluate_all("(els,id)=>els.find(e=>e.dataset.value===id).click()",correct)
        expect(page.locator(".graded-feedback")).to_contain_text("다시 떠올렸어요" if index==2 else "맞혔어요")
        click("next")
    expect(page.locator(".graded-recap li")).to_have_count(3)
    errors_only=page.locator(".corrections")
    expect(errors_only).not_to_be_visible()
    page.locator(".round-mistakes > summary").click()
    expect(errors_only.locator("article")).to_have_count(1)
    expect(errors_only.locator("dd").first).not_to_have_text("")
    expect(errors_only.locator(".correction-picture svg.picnic-picture")).to_have_count(2)
    assert drawing(f'.picture-replay [aria-label="{target.split("/",1)[1]} 다시 듣기"]')==model
    errors_only.locator("[data-redo=start]").click()
    expect(errors_only.locator(".redo-choices svg.picnic-picture")).to_have_count(3)
    expect(errors_only.locator("[data-pick-redo]").first).to_be_disabled()
    errors_only.locator("[data-show-picture]").click()
    assert drawing(".redo-sample")==model
    expect(errors_only.locator("[data-show-picture]")).to_have_count(0)
    errors_only.get_by_role("button",name=wrong.split("/",1)[1],exact=True).click()
    errors_only.locator("[data-redo=next]").click()
    errors_only.locator("[data-redo=again]").click()
    expect(errors_only.locator(".redo-sample")).to_be_hidden()
    errors_only.locator("[data-hear]").click()
    expect(errors_only.locator("[data-pick-redo]").first).to_be_enabled()
    expect(errors_only.locator(".redo-sample")).to_be_hidden()
    errors_only.get_by_role("button",name=target.split("/",1)[1],exact=True).click()
    expect(errors_only.locator("[data-redo=next]")).to_have_count(0)
    expect(errors_only).to_contain_text("다시 다 맞혔어요")
    assert drawing(".redo-picture")==model
    errors_only.locator("[data-redo=back]").click()
    assert state()["score"]==3
    expect(page.locator(".round-settings .growing-seed")).to_contain_text("새싹")
    expect(page.locator(".picture-replay button")).to_have_count(3)
    expect(page.locator(".young-result .practice-plan")).to_have_count(0)
    expect(page.locator(".graded-panel")).to_contain_text("다시 도전해 1개")
    expect(page.locator(".practice-plan")).to_contain_text("468회")
    page.locator(".round-settings>summary").click()
    page.locator(".practice-goal summary").click()
    page.locator("#practice-days").select_option("5")
    expect(page.locator(".practice-plan")).to_contain_text("780회")
    page.reload()
    expect(page.locator("#practice-days")).to_have_value("5")
    page.locator(".round-settings>summary").click()
    page.get_by_role("link",name="무료·플러스 이용 안내").click()
    expect(page.locator(".plans-page")).to_contain_text("출시 준비 중")
    page.get_by_role("link",name="무료 공부 계속하기").click()
    expect(page.locator(".graded-recap li")).to_have_count(3)
    expect(page.locator(".young-result .backup-link")).to_have_count(0)
    page.locator(".round-settings>summary").click()
    if not base.startswith("file:"):
        page.get_by_role("link",name="보호자용 · 계정에 기록 보관하기").click()
        expect(page.locator(".page-account")).to_be_visible()
        page.go_back()
    else:
        page.get_by_role("link",name="기록을 파일로 보관하기").click()
        expect(page.locator(".page-settings")).to_be_visible()
        page.go_back()
    expect(page.locator(".graded-recap li")).to_have_count(3)
    (ROOT/"output").mkdir(exist_ok=True)
    page.locator(".graded-panel").screenshot(path=ROOT/"output"/"graded-round-result.png")
    page.get_by_role("link",name="오늘은 여기까지").click()
    expect(page.locator("#lobby-title")).to_be_visible()
    assert page.url==base+("#lobby" if base.startswith("file:") else "")
    page.go_back()
    expect(page.locator(".graded-recap li")).to_have_count(3)
    assert state()["score"]==3
    page.clock.set_fixed_time(now+timedelta(days=1,seconds=1))
    page.locator(".wordmark").click()
    expect(page.locator("#lobby-title")).to_contain_text("헷갈렸던 1개")
    page.locator("#trial-round [type=submit]").click()
    expect(page.locator(".graded-emoji")).to_have_count(3)
    assert state()["phase"]=="ask"
    for i in range(3):
        ident=state()["answer"]
        expect(page.locator(".graded-emoji").first).to_be_enabled()
        page.locator(".graded-emoji").evaluate_all("(els,id)=>els.find(e=>e.dataset.value===id).click()",ident)
        expect(page.locator(".graded-feedback")).to_contain_text("지난번엔" if ident==target else "맞혔어요")
        click("next")
    expect(page.locator(".memory-win")).to_contain_text("헷갈린 1개")
    assert state()["score"]==6
    # FSRS schedules the missed picture separately. Wait until all three are due.
    cards=page.evaluate("studyCloudLocal.snapshot().profiles[0].gradedVocab.cards")
    due=[row[1] for key,row in cards.items() if key.startswith("ko/")]
    assert sorted((t/1000-now.timestamp()-1)/86400 for t in due)==[4,8,8]
    page.clock.set_fixed_time(datetime.fromtimestamp(max(due)/1000, timezone.utc))
    # A second batch of three due pictures leaves a place for one new word.
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(page.locator(".graded-exits [data-graded=start]")).to_contain_text("복습 2 · 새 낱말 1")
    expect(page.locator(".prior-round")).to_be_visible()
    expect(page.locator(".picture-replay")).not_to_be_visible()
    click("start")
    expect(page.locator(".graded-step")).to_contain_text("새 낱말 1 / 1")
    batch=page.evaluate("studyCloudLocal.snapshot().profiles[0].gradedVocab.runs.ko0")
    assert batch["phase"]=="teach" and len(batch["fresh"])==1
    assert len(batch["queue"])==len(set(batch["queue"]))==3
    assert [word for word in batch["queue"] if word not in cards]==batch["fresh"]
    assert target in batch["queue"],"The oldest due word must not be postponed"
    click("next")
    expect(page.locator(".graded-emoji")).to_have_count(3)
    assert state()["phase"]=="ask"
    page.locator(".round-settings>summary").click()
    page.locator('[data-lang="en"]:visible').first.click()
    wait_until(page, "document.documentElement.dataset.studyLang==='en'")
    expect(page.locator(".graded-preview[lang=en]")).to_be_visible()
    select.select_option("12") # C2 source-matched extension.
    saved_level("en",12)
    click("start")
    expect(page.locator(".graded-phase-teach .graded-term h2[lang=en]")).to_be_visible()
    assert state()["level"]==12
    for _ in range(5): click("next")
    page.locator(".graded-write").click()
    correct=state()["answer"].split("/",1)[1]
    page.locator("#graded-input").fill(correct)
    page.locator("#graded-answer button").click()
    expect(page.locator(".graded-feedback")).to_contain_text("맞혔어요")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    snapshot=page.evaluate("studyCloudLocal.snapshot()")
    assert snapshot["profiles"][0]["gradedVocab"]["runs"]["en12"]["phase"]=="feedback"
    assert page.evaluate("async saved=>(await studyCloudLocal.restore(saved)).ok",snapshot)
    page.goto(base+"?lang=en#graded")
    expect(page.locator(".graded-feedback")).to_contain_text("맞혔어요")
    if not base.startswith("file:"):
        # A stale build can reject installation and leave ready pending forever.
        wait_until(page,"!!navigator.serviceWorker.controller || window.StudyOffline?.state()==='failed'",timeout=45)
        assert page.evaluate("!!navigator.serviceWorker.controller"),"Worker install failed. Check the asset hashes."
        ctx.set_offline(True)
        page.reload()
        expect(page.locator(".graded-feedback")).to_contain_text("맞혔어요")
        page.locator(".round-settings>summary").click()
        page.locator('[data-lang="ja"]:visible').first.click()
        expect(page.locator("#graded-level")).to_have_value("4")
    page.goto(base+"?lang=en#graded")
    click("next")
    term=state()["answer"].split("/",1)[1]
    page.locator(".graded-write").click()
    page.locator("#graded-input").fill(term+"<x>")
    page.locator("#graded-answer button").click()
    expect(page.locator(".graded-feedback")).to_be_visible()
    click("next")
    while not state()["done"]:
        answer=state()["answer"]
        if page.locator("#graded-input").is_visible():
            expect(page.locator(".graded-write")).to_have_text("보기에서 고르기")
            page.locator(".graded-write").click()
        page.locator(f'.graded-options [data-value="{answer}"]').click()
        expect(page.locator(".graded-feedback")).to_be_visible()
        click("next")
    expect(errors_only.locator("article")).to_have_count(1)
    page.locator(".round-mistakes > summary").click()
    expect(errors_only.locator("dd")).to_have_count(1)
    expect(errors_only.locator("dd").first).to_have_text(term)
    expect(errors_only.locator("dd").first.locator("mark")).to_have_count(0)
    expect(errors_only.locator("x")).to_have_count(0)
    score=state()["score"]
    page.reload()
    expect(errors_only.locator("dd").first).to_contain_text(term)
    if not errors_only.is_visible():
        page.locator(".round-mistakes > summary").click()
    errors_only.locator("[data-redo=start]").click()
    errors_only.locator("form input").fill(term)
    errors_only.locator("form input").press("Enter")
    expect(errors_only).to_contain_text("맞혔어요")
    assert state()["score"]==score
    assert not errors,errors
    ctx.close()

if __name__=="__main__":
    with serving() as local,sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser,sys.argv[1] if len(sys.argv)>1 else local)
        browser.close()
    print("GRADED_BROWSER_OK mobile, reload, language switch, pictures, missed-word retry, next-day review, typed C2 answer")
