"""Local, disposable learner checks for compact home and Japanese study screens.

Run after building the site: python tests/design-browser.py
The shortened viewport approximates a keyboard opening; it does not emulate an IME.
"""
from playwright.sync_api import expect, sync_playwright

from browser import BROWSER_CHANNEL, serving


VIEWPORTS = [(320, 568), (390, 844), (768, 1024), (1360, 900)]


def no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), \
        "Page scrolls horizontally"


def touch_target(locator):
    expect(locator).to_be_visible()
    bounds = locator.bounding_box()
    assert bounds and bounds["height"] >= 44, ("Target shorter than 44px", bounds)


def fully_exposed(page, locator):
    """Check the complete target and its centre, including fixed navigation overlap."""
    touch_target(locator)
    bounds = locator.bounding_box()
    viewport = page.viewport_size
    bottom = viewport["height"]
    for nav in page.locator(".mobile-nav, .desk-links").all():
        if nav.is_visible() and nav.evaluate("el=>getComputedStyle(el).position==='fixed'"):
            bottom = min(bottom, nav.bounding_box()["y"])
    assert bounds["x"] >= 0 and bounds["x"] + bounds["width"] <= viewport["width"] + 1, bounds
    assert bounds["y"] >= 0 and bounds["y"] + bounds["height"] <= bottom + 1, (locator.inner_text(), bounds, bottom)
    assert locator.evaluate("""el => {
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }"""), "Target centre is covered by another element"


def learner_state(page):
    return page.evaluate("""() => {
      const db=JSON.parse(localStorage.getItem('malssi-garden-v2'));
      const id=sessionStorage.getItem('malssi-active-profile') || db.active;
      const p=db.profiles.find(p=>p.id===id) || db.profiles[0];
      const r=GradedVocab.current(p,'ja'), e=GradedVocab.entryFor(r);
      return {phase:r.phase,size:r.size,taught:r.taught,pos:r.pos,
        term:e.term,reading:e.reading,meaning:e.meaning,example:e.example,
        answer:GradedVocab.modeFor(p,'ja',r,e)==='reading'?e.reading:e.term};
    }""")


def home(browser, base, width, height, lang, scheme):
    context = browser.new_context(viewport={"width": width, "height": height},
                                  color_scheme=scheme, reduced_motion="reduce", service_workers="block")
    try:
        page = context.new_page()
        page.add_init_script("if (window.speechSynthesis) speechSynthesis.speak=()=>{}")
        page.set_default_timeout(7000)
        page.goto(f"{base}?lang={lang}#lobby", wait_until="load", timeout=30000)
        expect(page.locator(".desk-tabs")).to_be_visible()
        week = page.locator('button[data-action="studyOptions"]')
        expect(week).to_have_accessible_name("목표 0 / 3일, 내 공부 설정")
        expect(week).to_contain_text("목표 0 / 3일")
        fully_exposed(page, page.locator("#trial-round .primary"))
        fully_exposed(page, page.locator("#desk-level"))
        assert page.locator("#desk-level").bounding_box()["width"] >= 96
        if width == 320:
            # Measure each closed label inside the native control. Do not fire
            # a change event or mutate the disposable learner's level.
            page.evaluate("document.fonts.ready")
            clipped=page.locator("#desk-level").evaluate("""select=>{
              const canvas=document.createElement("canvas"), ctx=canvas.getContext("2d");
              const previous=select.value, bad=[];
              try {
                for(const opt of select.options){
                  select.value=opt.value;
                  const css=getComputedStyle(select);
                  ctx.font=css.fontWeight+" "+css.fontSize+" "+css.fontFamily;
                  const need=ctx.measureText(opt.textContent).width;
                  const room=select.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
                  if(need>room+1.5)bad.push([opt.textContent,need,room]);
                }
              }finally{select.value=previous;}
              return bad;
            }""")
            assert not clipped,clipped
        links = page.locator(".quick-study [data-quick]")
        expect(links).to_have_count(4)
        for link in links.all():
            touch_target(link)
        expect(page.locator('.desk-links [data-go="review"]')).to_be_visible()
        growth = page.locator(".seed-path")
        if (width, height) == (320, 568):
            fully_exposed(page, growth.locator("summary"))
        if growth.get_attribute("open") is None:
            growth.locator("summary").click()
        expect(growth.locator("li")).to_have_count(5)
        expect(growth.locator('[aria-current="step"]')).to_contain_text("씨앗")
        expect(growth.locator("li").last).to_contain_text("20일")
        growth.locator("summary").click()
        last = page.locator(".lobby-help > summary")
        last.scroll_into_view_if_needed()
        fully_exposed(page, last)
        last.click()
        first_link=page.locator(".guide-start .guide-link")
        expect(first_link).to_be_in_viewport(ratio=0.95)
        fully_exposed(page, first_link)
        topics=page.locator(".guide-topic")
        expect(topics).to_have_count(7)
        for control in topics.locator("summary").all():
            touch_target(control)
        info=topics.nth(2)
        info.locator("summary").click()
        expect(info.locator("p")).to_contain_text("천천히")
        fully_exposed(page, info.locator(".guide-link"))
        no_overflow(page)
        # With the summary near the bottom its links can be inside the
        # viewport but underneath the fixed home bar. Check both hit targets.
        info.locator("summary").click()
        travel = topics.nth(5)
        travel.locator("summary").evaluate("""s=>{
          window.scrollBy({top:s.getBoundingClientRect().top-innerHeight+200,behavior:"instant"});
        }""")
        travel.locator("summary").click()
        expect(travel.locator("p")).to_be_visible()
        for link in travel.locator(".guide-link").all():
            fully_exposed(page, link)
        topics.last.locator("summary").press("Enter")
        expect(topics.last.locator("p")).to_be_visible()
        fully_exposed(page, topics.last.locator(".guide-link"))
        no_overflow(page)
        if scheme == "dark":
            expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.locator("#trial-round .primary").click()
        expect(page.locator(".graded-term")).to_be_visible()
        expect(page.locator(".mobile-nav,.graded-credit,.graded-shelf")).to_have_count(0)
        touch_target(page.locator(".graded-term [data-graded=sound]"))
        if lang == "ko":
            expect(page.locator(".graded-picture")).to_be_visible()
            fully_exposed(page, page.locator("[data-graded=next]"))
        no_overflow(page)
    finally:
        context.close()


def delayed_start(browser, base):
    """Delay one required download, then fail it and retry in the same tab."""
    context = browser.new_context(viewport={"width": 320, "height": 568}, service_workers="block")
    try:
        page = context.new_page()
        pending = []
        page.route("**/graded-en.js", lambda route: pending.append(route), times=1)
        page.goto(base + "?lang=en")
        start = page.locator("#trial-round [type=submit]")
        start.click()
        expect(start).to_be_disabled()
        expect(start).to_contain_text("단어장을 열고 있어요")
        fully_exposed(page, start)
        assert len(pending) == 1
        pending[0].abort()
        expect(page.locator(".notice")).to_contain_text("단어장을 열지 못했어요")
        expect(page.locator(".notice")).to_have_css("position", "static")
        expect(start).to_be_enabled()
        expect(start).to_contain_text("단어 5개 배우기")
        start.click()
        expect(page.locator(".graded-step")).to_contain_text("새 단어 1 / 5")
    finally:
        context.close()


def audio_unavailable(browser, base):
    """Even when all three audio paths fail, the learner can still move on."""
    context = browser.new_context(viewport={"width": 320, "height": 568}, service_workers="block",
                                  is_mobile=True, has_touch=True, reduced_motion="reduce")
    try:
        page = context.new_page()
        page.add_init_script("""for (const name of ['AudioContext','webkitAudioContext','speechSynthesis'])
            Object.defineProperty(window, name, {value:undefined});
            HTMLMediaElement.prototype.play=()=>Promise.reject(new Error('unsupported'));""")
        page.goto(base + "?lang=ko")
        page.locator("#trial-round [type=submit]").tap()
        expect(page.locator("[data-young-status]")).to_contain_text("소리가 안 나요")
        expect(page.locator(".notice")).to_be_empty()
        next_word = page.locator('[data-graded="next"]')
        next_word.scroll_into_view_if_needed()
        fully_exposed(page, next_word)
        next_word.tap()
        expect(page.locator(".graded-step")).to_contain_text("2 / 3")
    finally:
        context.close()


def japanese_round(browser, base):
    context = browser.new_context(viewport={"width": 390, "height": 844},
                                  reduced_motion="reduce", service_workers="block")
    try:
        page = context.new_page()
        page.set_default_timeout(7000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(base + "?lang=ja#lobby", wait_until="domcontentloaded")
        page.locator("#desk-level").select_option("4")
        page.locator("#trial-round .primary").click()
        expect(page.locator(".graded-phase-teach")).to_be_visible()
        expect(page.locator("#graded-level")).to_have_value("4")
        assert learner_state(page)["size"] == 5, "N1 starts with five fresh words"
        expect(page.locator(".learn-korean-link:visible")).to_have_count(0)
        word_audio = page.locator('.graded-definition [data-graded="sound"]')
        example_audio = page.locator('.graded-example [data-graded="example"]')
        touch_target(word_audio)
        touch_target(example_audio)
        assert word_audio.get_attribute("aria-label") != example_audio.get_attribute("aria-label")
        expect(page.locator('.graded-example p[lang="ja"]')).not_to_have_text("")
        no_overflow(page)

        # Read all five cards by the same next control a learner uses.
        advance = page.locator('.teach-actions [data-graded="next"]')
        practice = page.locator('.teach-actions [data-recall]')
        primary_color = advance.evaluate("el=>getComputedStyle(el).backgroundColor")
        for index in range(5):
            expect(page.locator(".graded-step")).to_contain_text(f"새 단어 {index + 1} / 5")
            fully_exposed(page, advance)
            expect(advance).to_have_css("background-color", primary_color)
            if index:
                fully_exposed(page, practice)
                expect(practice.locator("small")).to_have_text(f"방금 본 {index + 1}개만")
                expect(practice).not_to_have_css("background-color", primary_color)
                assert practice.bounding_box()["x"] < advance.bounding_box()["x"]
            advance.click()
        expect(page.locator(".graded-options")).to_be_visible()
        expect(page.locator(".mobile-nav,.graded-credit,.graded-shelf")).to_have_count(0)
        for option in page.locator(".graded-options button").all():
            fully_exposed(page, option)
            assert option.bounding_box()["height"] >= 52
        before = learner_state(page)
        assert before["phase"] == "ask", before
        page.locator(".wordmark").click()
        expect(page.locator(".today-desk")).to_be_visible()
        expect(page.locator(".graded-panel:visible")).to_have_count(0)
        home_text = page.locator("main").inner_text()
        for hidden in (before["term"], before["reading"], before["meaning"]):
            if hidden:
                assert hidden not in home_text, ("Home reveals the current answer", hidden)
        fully_exposed(page, page.locator("#trial-round .primary"))
        expect(page.locator("#trial-round .primary")).to_contain_text("퀴즈 이어 풀기")
        page.locator("#trial-round .primary").click()
        assert learner_state(page) == before, "Returning home must preserve the unfinished question"

        # Resize while focused, as when an on-screen keyboard reduces usable height.
        writing = page.locator(".graded-write")
        if not page.locator("#graded-input").is_visible():
            writing.click()
        field = page.locator("#graded-input")
        field.fill(before["answer"])
        field.focus()
        page.set_viewport_size({"width": 390, "height": 420})
        submit = page.locator("#graded-answer button")
        submit.scroll_into_view_if_needed()
        fully_exposed(page, submit)
        submit.click()
        expect(page.locator(".graded-feedback")).to_contain_text("맞혔어요")
        assert learner_state(page)["phase"] == "feedback"
        no_overflow(page)
        assert not errors, errors
    finally:
        context.close()


def reduced_motion(browser, base):
    context = browser.new_context(viewport={"width": 320, "height": 568},
                                  color_scheme="light", reduced_motion="no-preference", service_workers="block")
    try:
        page = context.new_page()
        page.goto(base + "?lang=ko", wait_until="load", timeout=30000)
        page.locator(".settings-link").click()
        toggle = page.get_by_role("switch", name="움직임 줄이기")
        touch_target(toggle)
        expect(toggle).to_have_attribute("aria-checked", "false")
        toggle.press("Space")
        expect(toggle).to_have_attribute("aria-checked", "true")
        assert page.evaluate("document.documentElement.hasAttribute('data-still')")
        page.reload(wait_until="load")
        expect(toggle).to_have_attribute("aria-checked", "true")
        page.goto(base + "?lang=ja", wait_until="load")
        page.locator("[data-postcard]").click()
        expect(page.locator(".postal-question .buddy")).to_be_visible()
        assert page.locator(".postal-question .buddy").evaluate("""el=>
          getComputedStyle(el).animationDuration.split(',').every(d=>parseFloat(d)<=0.001)""")
        page.keyboard.press("Escape")
        page.locator(".settings-link").click()
        toggle.press("Enter")
        expect(toggle).to_have_attribute("aria-checked", "false")
        assert page.evaluate("!document.documentElement.hasAttribute('data-still')")
        no_overflow(page)
    finally:
        context.close()


def notebook_examples(browser, base):
    """Use the real notebook view with each lesson entry in a blank context."""
    context=browser.new_context(viewport=dict(width=320,height=568), is_mobile=True, has_touch=True,
                                reduced_motion="reduce", service_workers="block", locale="ko-KR")
    try:
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        # Capture only the render function and the actual view data it received.
        # No QA API, test content, or synthetic history goes into the app.
        page.add_init_script("""Object.defineProperty(window,'wordViews',{
          configurable:true, set(create){
            Object.defineProperty(window,'wordViews',{value:options=>{
              const views=create(options), render=views.page;
              views.page=vm=>{
                const state=vm.wordPage;
                window.focusExercise=views.focusExercise;
                window.cardPreview=(e,mode)=>{
                  if(mode==="feedback"){
                    const feedback={entry:e,mode:"learn",correct:true,input:e.term,session:{mark:"studied",position:1,size:5}};
                    return render({...vm,wordPage:{...state,level:e.level,task:null,feedback,
                      round:{number:1,size:5,rows:[{}]}}});
                  }
                  const task={entry:e,mode:"learn",round:true,studying:true,preview:true,canPick:true};
                  return render({...vm,wordPage:{...state,level:e.level,task,
                    round:{task,number:1,size:5,rows:[]}}});
                };
                return render(vm);
              };
              return views;
            }});
          }
        });""")
        for lang,expected in [("en",300),("ja",280),("ko",48)]:
            page.goto(f"{base}?lang={lang}#words",timeout=60000)
            select=page.locator("#word-level")
            expect(select).to_have_attribute("data-lang-code",lang)
            if lang=="ko":
                select.select_option("1")
            expect(page.locator(".voca-page")).to_be_visible()
            page.evaluate("document.fonts.ready")
            page.evaluate("window.scrollTo(0,0)")
            for mode in ("study","feedback"):
                metrics=page.evaluate("""({lang,mode})=>{
                  const nav=document.querySelector(".mobile-nav"), area=document.querySelector(".voca-page");
                  const tool=document.createElement("template"), issues=[], blocked=[];
                  const selectors=mode==="study"?"[data-word-round=cover],[data-word-round=hint]":".word-actions :is(a,button)";
                  let count=0, margin=Infinity;
                  for(const entry of MALSSI_WORDS){
                    if(entry.lang!==lang || entry.type==="dictionary" || (lang==="ko" && !entry.level))continue;
                    tool.innerHTML=cardPreview(entry,mode);
                    area.replaceChildren(...tool.content.querySelector(".voca-page").children);
                    if(mode==="feedback")focusExercise(document.getElementById("app"));
                    const controls=area.querySelectorAll(selectors);
                    const bar=nav.getBoundingClientRect().top;
                    const expected=mode==="feedback" && Spelling.canPlay(entry)?3:2;
                    if(controls.length!==expected || document.documentElement.scrollWidth>innerWidth+1)
                      issues.push([entry.id,"controls or overflow"]);
                    for(const el of controls){
                      const r=el.getBoundingClientRect(), x=r.x+r.width/2;
                      margin=Math.min(margin,bar-r.bottom);
                      if(r.width<44 || r.height<44 || r.x<0 || r.right>innerWidth+1)
                        issues.push([entry.id,"target",r.width,r.height]);
                      if(r.top<0 || r.bottom>bar+1 ||
                         ![r.top+3,r.bottom-3].every(y=>el.contains(document.elementFromPoint(x,y))))
                        blocked.push([entry.id,Math.round(bar-r.bottom)]);
                    }
                    count++;
                  }
                  return {count,issues,blocked,margin};
                }""",{"lang":lang,"mode":mode})
                print("WORD_LAYOUT",lang,mode,metrics["count"],"320x568","clearance",round(metrics["margin"],1),
                      "blocked",len(metrics["blocked"]),metrics["blocked"][:3],flush=True)
                assert not errors,errors
                assert metrics["count"]==expected and not metrics["issues"], (lang,metrics["issues"][:4])
                assert not metrics["blocked"],(lang,metrics["blocked"][:4])
    finally:
        context.close()


def main():
    failures = []
    expect.set_options(timeout=5000)
    with serving() as base, sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=BROWSER_CHANNEL, timeout=30000)
        try:
            reduced_motion(browser, base)
            delayed_start(browser, base)
            audio_unavailable(browser, base)
            notebook_examples(browser, base)
            for width, height in VIEWPORTS:
                for lang in ("ko", "en", "ja"):
                    for scheme in ("light", "dark"):
                        label = f"home {width}x{height} {lang} {scheme}"
                        try:
                            home(browser, base, width, height, lang, scheme)
                        except Exception as error:
                            failures.append(f"{label}: {error}")
                            print(f"FAIL {label}: {str(error).splitlines()[0]}", flush=True)
            try:
                japanese_round(browser, base)
            except Exception as error:
                failures.append(f"Japanese N1 / return / shortened keyboard viewport: {error}")
        finally:
            browser.close()
    assert not failures, "\n\n".join(failures)
    print("DESIGN_BROWSER_OK reduced motion on reload, 24 isolated homes; growth path; bottom help; N1 five words; distinct audio targets; "
          "answer-safe home return; shortened viewport input submission")


if __name__ == "__main__":
    main()
