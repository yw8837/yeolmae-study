"""Follow adult, child and exam learner paths on synthetic profiles only.

Runs unchanged on the local server, standalone HTML and live web. The audio
contract is inspected with a deterministic device stub, including silent devices.
"""
import argparse
from contextlib import nullcontext
from datetime import datetime, timedelta, timezone
from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until

START = datetime(2026, 5, 1, 8, tzinfo=timezone.utc)
SNAPSHOT = "studyCloudLocal.snapshot().profiles[0]"
SPEECH = """() => {
  // Test which words would be played, not the quality of a system voice.
  window.testSpoken=[];
  window.stopSpeech=false;
  window.hangulAudio.play=()=>false;
  // The Windows WebKit build can omit both speech objects. Provide the
  // utterance only for this explicit device-voice stub, never for MP3 tests.
  window.SpeechSynthesisUtterance ??= class { constructor(text){ this.text=text; } };
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
    cancel:()=>{}, getVoices:()=>[], speak:u=>{
      window.testSpoken.push([u.text,u.lang,u.rate]);
      if(window.stopSpeech)u.onerror?.({error:'synthesis-failed'});
      else {
        u.onstart?.();
        if(window.waitForWord)window.endWord=()=>u.onend?.();
        else u.onend?.();
      }
    }}});
}"""


def verify(browser, base, path):
    ctx = browser.new_context(viewport={"width":360, "height":760}, reduced_motion="reduce",
                              has_touch=True, is_mobile=True, service_workers="block")
    if base.startswith("file:"):
        ctx.set_offline(True)
    page = ctx.new_page()
    page.set_default_timeout(12000)
    page.set_default_navigation_timeout(50000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.clock.set_fixed_time(START)
    page.goto(base + "?lang=en#words")
    f = page.locator
    tap = lambda selector: f(selector).tap()
    profile = lambda: page.evaluate(SNAPSHOT)
    report = f("[data-word-finish]")
    question = f("[data-word-mode]")
    input_box = f("#word-input")
    results = f("[data-word-feedback]")
    def save(label):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=path/(label+".png"))
    def width(w=360,h=760):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("window.scrollTo(0,0)")
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (w,h)
    def accessible(selector):
        for box in f(selector).all():
            assert box.evaluate("""el=>{
              const r=el.getBoundingClientRect(), nav=document.querySelector(".mobile-nav");
              const limit=nav?.offsetHeight?nav.getBoundingClientRect().top:innerHeight;
              return r.height>=43.99 && r.width>=43.99 && r.top>=0 && r.bottom<=limit+0.1;
            }"""), (selector,box.inner_text(),box.bounding_box(),page.viewport_size)
    def next_word():
        tap("[data-action=nextWord]")
        expect(results).to_have_count(0)
    def submit(text):
        input_box.fill(text)
        tap("#word-answer button[type=submit]")
        expect(results).to_be_visible()
    def exercise_saved():
        p=profile()
        return {k:p.get(k) for k in ("wordMemory","answered","correct","days","daily")}

    expect(f("#word-answer")).to_have_attribute("data-id","deck-en-book")
    for w,h in [(320,568),(360,740),(390,844),(768,1024),(1366,900)]:
        width(w,h)
        accessible('#word-input,[data-unknown],button[data-word-round=letter],#word-answer .primary')
    width()
    expect(f(".voca-clue .picture-tile")).to_be_visible()
    expect(f(".us-ipa")).to_have_count(0)
    save("question")
    tap("[data-word-round=hint]")
    expect(f("[data-word-pick]")).to_have_count(3)
    offered=f("[data-word-pick] b").all_text_contents()
    assert "book" in offered and len(set(offered))==3
    assert not profile().get("wordMemory")
    page.reload()
    assert f("[data-word-pick] b").all_text_contents()==offered
    f("[data-word-pick]").filter(has_not_text="book").first.tap()
    expect(f(".voca-other")).to_be_visible()
    expect(results.locator(".us-ipa")).to_have_text("/bʊk/")
    assert "baseline" not in profile()["wordMemory"]["records"][0]
    save("choice")
    next_word()
    # First-letter help counts even after a tab is reopened. It never fills the answer.
    expect(f("#word-answer")).to_have_attribute("data-id","deck-en-water")
    tap("[data-word-round=letter]")
    expect(f(".voca-help [role=status]")).to_contain_text("w")
    expect(input_box).to_have_value("")
    tap("[data-word-round=letter]")
    expect(f(".voca-help [role=status]")).to_contain_text("wa")
    expect(f("[data-word-round=letter]")).to_have_count(0)
    page.reload()
    expect(f(".voca-help [role=status]")).to_contain_text("wa")
    submit("water")
    expect(results.get_by_role("status")).to_contain_text("힌트")
    next_word()
    submit("brd")
    expect(results.locator(".spell-contrast strong").last).to_have_text("ea")
    # Each control must have its own 44px target above the fixed tab bar,
    # including when the explanation wraps. Check both edges and the centre.
    controls=results.locator(".word-actions").locator("a,button")
    expect(controls).to_have_count(3)
    assert controls.evaluate_all("""buttons=>buttons.every(button=>{
        const r=button.getBoundingClientRect(), pos=[r.top+2, r.top+r.height/2, r.bottom-2];
        return r.width>=44 && r.height>=44 && pos.every(y=>button.contains(document.elementFromPoint(r.x+r.width/2,y)));
    })""")
    save("contrast")
    next_word()
    submit("milk")
    next_word()
    submit("apple")
    expect(f("[data-action=nextWord]")).to_contain_text("한 판 결과")
    next_word()
    expect(report).to_be_visible()
    expect(report.locator("h2")).to_contain_text("2개")
    expect(report.locator(".voca-summary ul")).to_be_hidden()
    expect(f("[data-word-round=mistakes]")).to_contain_text("2개만")
    expect(f("[data-word-round=again]")).to_contain_text("3개")
    expect(report.locator(".voca-arrived")).to_contain_text("도움받아 맞힘 1개")
    marked=profile()["wordRounds"]["en0"]["rows"]
    assert [r["first"] for r in marked]==["mix","aided","wrong","solo","solo"]
    assert all("baseline" not in row for row in profile()["wordMemory"]["records"][:2])
    before=exercise_saved()
    save("result")
    tap("[data-word-round=again]")
    expect(question).to_have_attribute("data-word-mode","again")
    expect(question.locator("h2")).to_have_text("책")
    expect(f(".voca-reminder p")).not_to_be_visible()
    assert "book" not in question.inner_text() and "librarian" not in page.locator("main").inner_text()
    save("retry")
    tap(".voca-reminder summary")
    expect(f(".voca-reminder p")).to_contain_text("before bed")
    submit("book")
    next_word()
    input_box.fill("wa")
    wait_until(page,SNAPSHOT+".wordDraft?.text==='wa'")
    page.reload()
    expect(input_box).to_have_value("wa")
    tap("[data-word-round=stop]")
    expect(f("[data-word-round=mistakes]")).to_contain_text("1개만")
    expect(f("[data-word-round=again]")).to_contain_text("2개")
    # Preserve a deliberately interrupted all-words replay and its draft.
    tap(".voca-finish-link")
    expect(f("#lobby-title")).to_contain_text("다시 도전")
    tap("#trial-round [data-notebook-link]")
    expect(input_box).to_have_value("wa")
    submit("water")
    next_word()
    submit("bread")
    next_word()
    expect(f("[data-word-round=again]")).to_have_count(0)
    expect(report.locator("h2")).to_contain_text("3개")
    assert exercise_saved()==before
    assert [r["first"] for r in profile()["wordRounds"]["en0"]["rows"]]==[r["first"] for r in marked]
    tap(".voca-report>summary")
    expect(f(".voca-report li")).to_have_count(5)
    source_order=f(".voca-report li>div>b").all_text_contents()
    expect(f(".voca-report li .us-ipa")).to_have_count(5)
    page.evaluate(SPEECH)
    tap("[data-word-audio='0']")
    assert page.evaluate("testSpoken.at(-1).slice(0,2)")==["book","en-US"]
    tap(".voca-report>summary")
    # Listening is voluntary and is never credited toward recall.
    after_bonus=profile()
    page.evaluate("window.waitForWord=true")
    tap("[data-word-round=listen]")
    expect(f("[data-meaning]:enabled")).to_have_count(0)
    expect(f(".voca-ear .us-ipa")).to_have_count(0)
    expect(f(".voca-ear [role=status]")).to_contain_text("듣는 중")
    page.evaluate("()=>{window.waitForWord=false;endWord()}")
    expect(f("[data-meaning]:enabled")).to_have_count(3)
    expect(f(".voca-ear h2")).to_contain_text("어떤 뜻")
    expect(f(".voca-gallery .picture-tile")).to_have_count(3)
    for w,h in [(320,568),(360,740),(390,844),(1366,900)]:
        width(w,h)
        accessible("[data-meaning],.voca-audio,[data-cue]")
        if w==320:
            save("listen-320")
    width()
    save("listen")
    meanings={"book":"책","water":"물","bread":"빵","milk":"우유","apple":"사과"}
    played=[]
    for pos in range(5):
        spoken,locale,rate=page.evaluate("testSpoken.at(-1)")
        assert locale=="en-US" and 0.7<rate<1 and spoken not in played
        played.append(spoken)
        if pos==0:
            tap(".voca-audio")
            assert page.evaluate("testSpoken.at(-1)[0]")==spoken
            tap("[data-cue]")
            expect(f(".voca-ear h2")).to_have_text(spoken)
        if pos==1:
            page.evaluate("window.stopSpeech=true")
            tap(".voca-audio")
            expect(f(".voca-ear [role=status]")).to_contain_text("글자")
            expect(f(".voca-ear h2")).to_have_text(spoken)
            page.evaluate("window.stopSpeech=false")
        options=f("[data-meaning] b").all_text_contents()
        assert len(set(options))==len(options)==3 and meanings[spoken] in options
        chosen=next(i for i,x in enumerate(options) if (x==meanings[spoken])==(pos>1))
        tap(f"[data-meaning='{chosen}']")
        expect(f(".ear-hit")).to_have_count(1)
        expect(f(".ear-miss")).to_have_count(int(pos<2))
        expect(f(".voca-ear h2")).to_have_text(spoken)
        if pos<2:
            chosen_term=next(t for t,m in meanings.items() if m==options[chosen])
            expect(f(".voca-compare")).to_contain_text(chosen_term)
            for selector,term in [(".voca-compare",chosen_term),(".voca-audio",spoken)]:
                guide=page.evaluate("term=>Spelling.pronunciation(term)",term)
                expect(f(selector+" .us-ipa")).to_have_text("/"+guide+"/")
            tap(".voca-compare")
            assert page.evaluate("testSpoken.at(-1)[0]")==chosen_term
            tap(".voca-audio")
            assert page.evaluate("testSpoken.at(-1)[0]")==spoken
        else:
            expect(f(".voca-compare")).to_have_count(0)
        tap("[data-ear-next]")
    expect(f(".voca-ear .voca-arrived h2")).to_contain_text("3개")
    expect(f("[data-sound-missed]")).to_have_count(2)
    save("sounds")
    tap("[data-ear-replay]")
    assert page.evaluate("testSpoken.at(-1)[0]") in played[:2]
    tap(".voca-ear [data-close]")
    assert profile()==after_bonus
    # One miss and all misses must offer the same single, optional replay.
    # Retain the original distractors and show both results after it.
    # Force the shuffle that leaves every item in the same place.
    page.evaluate("()=>{window.realRandom=Math.random; Math.random=()=>0.99999}")
    for missed in (1,5):
        width(320,568)
        tap("[data-word-round=listen]")
        missed_terms=[]
        positions={}
        def choose_meaning(hit):
            word=page.evaluate("testSpoken.at(-1)[0]")
            opts=f("[data-meaning] b").all_text_contents()
            assert len(set(opts))==len(opts)==3
            correct=opts.index(meanings[word])
            assert positions.get(word)!=correct
            positions[word]=correct
            index=next(i for i,x in enumerate(opts) if (x==meanings[word])==hit)
            tap(f"[data-meaning='{index}']")
            expect(f("[data-ear-next]")).to_be_visible()
            if not hit:
                accessible(".voca-compare,[data-ear-next]")
            tap("[data-ear-next]")
            return word
        for i in range(5):
            word=choose_meaning(i>=missed)
            if i<missed:
                missed_terms.append(word)
        assert sorted(positions)==sorted(source_order) and list(positions)!=source_order
        expect(f("[data-ear-replay]")).to_contain_text(f"놓친 {missed}개만")
        if missed==1:
            save("listen-miss-320")
        tap("[data-ear-replay]")
        expect(f(".voca-ear header")).to_contain_text(f"다시 듣기 · 1 / {missed}")
        replayed=[choose_meaning(i==0) for i in range(missed)]
        assert sorted(replayed)==sorted(missed_terms)
        assert missed==1 or replayed!=missed_terms
        expect(f("[data-ear-replay]")).to_have_count(0)
        expect(f(".voca-ear .voca-arrived")).to_contain_text(f"첫 시도 {5-missed} / 5")
        expect(f(".voca-ear .voca-arrived h2")).to_contain_text("다시 풀어 1개")
        expect(f("[data-sound-missed]")).to_have_count(missed-1)
        if missed==1:
            save("listen-retry-320")
        tap(".voca-ear [data-close]")
        assert profile()==after_bonus
    page.evaluate("()=>{Math.random=realRandom;delete window.realRandom}")
    width()
    tap("[data-word-round=more]")
    expect(f("#word-answer")).to_have_attribute("data-id","deck-en-rice")
    expect(f(".voca-ribbon")).to_contain_text("2판")
    expect(f(".voca-clue .atlas-things.col-0.row-0")).to_be_visible()
    page.evaluate("window.stopSpeech=true")
    tap("[data-word-voice]")
    expect(f("[data-hint-note]")).to_contain_text("소리")
    assert not profile()["wordRounds"]["en0"].get("help")
    page.evaluate("window.stopSpeech=false")
    save("rice")
    # Yesterday's missed cards are eligible first, not the last answer seen.
    page.clock.set_fixed_time(START+timedelta(days=1))
    page.goto(base)
    expect(f("#trial-round")).to_contain_text("복습과 새 단어")
    expect(f("#trial-round")).to_contain_text("헷갈렸던 단어 3개")
    save("return")
    tap("#trial-round [data-notebook-link]")
    expect(question).to_have_attribute("data-word-mode","practice")
    expect(f("#word-answer")).to_have_attribute("data-id","deck-en-book")
    expect(f("[data-word-round=hint],[data-word-round=letter],.voca-clue .picture-tile,.voca-clue [data-word-voice]")).to_have_count(0)
    submit("book")
    assert profile()["answered"]==1
    # Switching language or proficiency must not reveal or postpone the pending transfer.
    tap("[data-lang=ja]")
    tap("[data-word-round=letter]")
    expect(f(".voca-help [role=status]")).to_contain_text("み")
    submit("みず")
    expect(f(".word-head h2")).to_have_text("水")
    f("#word-level").select_option("4")
    expect(f("#word-answer")).to_have_attribute("data-id","deck-ja-n1-01")
    submit("けいい")
    expect(f(".word-head h2")).to_have_text("経緯")
    expect(f("[data-word-feedback] .jp-audio")).to_have_text(["けいい","いきさつ"])
    expect(f(".word-feedback-status")).to_contain_text("정답")
    tap("[data-lang=ko]")
    expect(f(".young-start")).to_be_visible()
    f("#word-level").select_option("6")
    expect(f("#word-answer")).to_have_attribute("data-id","ko-word-6-0")
    submit("상관")
    expect(f(".word-head h2")).to_have_text("상관")
    tap("[data-lang=en]")
    # Do not fire a Korean select event while the language change still
    # holds the Web Lock, or reload before the new level has been saved.
    expect(f("#word-level")).to_have_attribute("data-lang-code","en")
    f("#word-level").select_option("5")
    expect(f("#word-answer")).to_have_attribute("data-id","deck-en-ambiguous")
    wait_until(page,SNAPSHOT+".wordPrefs.level===5")
    page.clock.set_fixed_time(START+timedelta(days=9))
    page.reload()
    expect(f("#word-answer")).to_have_attribute("data-id","deck-en-ambiguous")
    tap('[data-go="review"]:visible')
    tap('[data-open-words="en"]')
    expect(f("#word-level")).to_have_value("0")
    expect(question).to_have_attribute("data-word-mode","check")
    expect(f("[data-word-round=letter],[data-word-round=hint],[data-word-voice],.voca-clue .picture-tile")).to_have_count(0)
    first_id=f("#word-answer").get_attribute("data-id")
    item=page.evaluate("id=>MALSSI_WORDS.find(e=>e.id===id)",first_id)
    assert item["probe"].replace("___","").split()[0] in question.inner_text()
    assert item["term"] not in question.inner_text()
    assert item["probeTranslation"] not in page.locator("body").inner_text()
    expect(f(".word-exercise .word-translation")).to_have_count(0)
    submit(item["term"])
    expect(results.locator("blockquote")).to_have_text(item["probe"].replace("___",item["term"]))
    expect(results.locator(".word-translation")).to_have_text(item["probeTranslation"])
    assert item["translation"] not in results.inner_text()
    save("delayed-answer")
    data=profile()["wordMemory"]["records"]
    assert sum(bool(r["firstCheck"]) for r in data)==1
    assert next(r["firstCheck"] for r in data if r["id"]==first_id)["correct"]
    assert not errors,errors
    ctx.close()


def short_visits(browser, base, path):
    """Two questions today and two tomorrow must not bury the next new word."""
    ctx = browser.new_context(viewport={"width":320, "height":568}, is_mobile=True, has_touch=True,
                              reduced_motion="reduce", service_workers="block")
    try:
        if base.startswith("file:"):
            ctx.set_offline(True)
        page = ctx.new_page()
        page.set_default_timeout(12000)
        page.set_default_navigation_timeout(60000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        f = page.locator
        page.clock.set_fixed_time(START)
        page.goto(base + "?lang=en#words")

        def batch(words, mode):
            for n, word in enumerate(words):
                expect(f("[data-word-mode]")).to_have_attribute("data-word-mode", mode)
                expect(f("#word-answer")).to_have_attribute("data-id", "deck-en-"+word)
                f("#word-input").fill(word if mode == "learn" else "wrong")
                f("#word-answer button[type=submit]").tap()
                expect(f("[data-word-feedback]")).to_be_visible()
                if n+1 < len(words):
                    f("[data-action=nextWord]").tap()

        batch(["book", "water", "bread", "milk"], "learn")
        for day, group in [(7, ["book", "water"]), (8, ["bread", "milk"])]:
            page.clock.set_fixed_time(START + timedelta(days=day))
            page.reload()
            batch(group, "check")
        page.clock.set_fixed_time(START + timedelta(days=9))
        page.goto(base)
        expect(f("#trial-round")).to_contain_text("이번엔 새 단어부터")
        expect(f("#trial-round [data-notebook-link]")).to_be_visible()
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.screenshot(path=path/"short-return-320.png")
        f("#trial-round [data-notebook-link]").tap()
        expect(f("#word-answer")).to_have_attribute("data-id", "deck-en-apple")
        expect(f("[data-word-mode]")).to_have_attribute("data-word-mode", "learn")
        f("#word-input").fill("ap")
        wait_until(page, SNAPSHOT+".wordDraft?.text==='ap'")
        page.reload()
        expect(f("#word-input")).to_have_value("ap")
        records = page.evaluate(SNAPSHOT+".wordMemory.records")
        assert len(records)==4 and all(r["firstCheck"]["correct"] is False for r in records)
        assert not errors, errors
        print("SHORT_RETURN_OK 2+2 reviews, new word, draft and original answers", flush=True)
    finally:
        ctx.close()


def preview(browser, base, path):
    ctx=browser.new_context(viewport={"width":320,"height":568}, is_mobile=True, has_touch=True,
                            reduced_motion="reduce", service_workers="block")
    if base.startswith("file:"):
        ctx.set_offline(True)
    page=ctx.new_page()
    page.set_default_timeout(12000)
    page.set_default_navigation_timeout(60000)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.clock.set_fixed_time(START)
    page.goto(base+"?lang=en#words")
    f=page.locator
    study=f("[data-word-study]")
    def op(name):
        f("[data-word-round="+name+"]").tap()
    def save(name):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=path/(name+".png"))
    def submit(text):
        f("#word-input").fill(text)
        f("#word-answer [type=submit]").tap()
        expect(f(".word-head h2")).to_be_visible()
        f("[data-action=nextWord]").tap()
    def layout():
        expect(study).to_be_visible()
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert study.locator("button").evaluate_all("""controls=>controls.length>3 && controls.every(b=>{
          const r=b.getBoundingClientRect();
          return r.height>=43.99 && r.width>=43.99 && r.left>=0 && r.right<=innerWidth;
        })"""), [(b.inner_text(),b.bounding_box()) for b in study.locator("button").all()]
    try:
        expect(f("#word-input")).to_be_visible()
        op("study")
        expect(study.locator("h2")).to_have_text("book")
        expect(study.locator(".us-ipa")).to_have_text("/bʊk/")
        expect(study.locator("[role=switch]")).to_have_attribute("aria-checked","true")
        expect(f("[data-word-voice],#word-input,[data-unknown]")).to_have_count(0)
        assert not page.evaluate(SNAPSHOT+".wordMemory")
        layout()
        save("study-320")
        page.evaluate(SPEECH)
        f("[data-preview-voice]").tap()
        assert page.evaluate("testSpoken.at(-1)[0]")=="book"
        f("[data-preview-sentence]").tap()
        assert page.evaluate("testSpoken.at(-1)[0]")=="I read a book before bed."
        page.reload()
        expect(study).to_be_visible()
        op("cover")
        expect(f("[data-word-mode]")).not_to_contain_text("book")
        expect(f(".ipa-key")).to_have_count(0)
        page.reload()
        expect(f("#word-input")).to_be_visible()
        submit("book")
        expect(study.locator("h2")).to_have_text("water")
        assert "baseline" not in page.evaluate(SNAPSHOT+".wordMemory.records[0]")
        assert page.evaluate(SNAPSHOT+".wordRounds.en0.rows[0].first")=="studied"
        op("remember")
        expect(study.locator("[role=switch]")).to_have_attribute("aria-checked","false")
        op("cover")
        submit("water")
        expect(f("#word-input")).to_be_visible()
        submit("wrong")
        submit("milk")
        submit("apple")
        expect(f("[data-word-round=mistakes]")).to_contain_text("1개만")
        op("mistakes")
        expect(f(".voca-ribbon")).to_contain_text("1 / 1")
        expect(f(".word-prompt")).to_have_text("빵")
        submit("bread")
        expect(f(".voca-next .primary")).to_have_attribute("data-word-round","more")
        expect(f("[data-word-round=mistakes]")).to_have_count(0)
        assert page.evaluate(SNAPSHOT+".wordRounds.en0.rows.map(r=>r.first)")==["studied","studied","wrong","solo","solo"]
        assert page.evaluate(SNAPSHOT+".wordRounds.en0.rows.filter(r=>r.again).length")==1
        f(".voca-report>summary").tap()
        selected=f('[data-word-pin="deck-en-bread"]')
        await_pick=SNAPSHOT+".wordRounds.en0.pin?.id"
        before_pin=page.evaluate(SNAPSHOT+".wordMemory")
        selected.tap()
        expect(selected).to_have_attribute("aria-pressed","true")
        wait_until(page,await_pick+"==='deck-en-bread'")
        selected.scroll_into_view_if_needed()
        save("pinned")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        f("[data-clear-pin]").tap()
        expect(selected).to_have_attribute("aria-pressed","false")
        wait_until(page,"!"+SNAPSHOT+".wordRounds.en0.pin")
        selected.tap()
        wait_until(page,await_pick+"==='deck-en-bread'")
        assert page.evaluate(SNAPSHOT+".wordMemory")==before_pin
        f(".voca-report>summary").tap()
        op("more")
        assert page.evaluate(await_pick)=="deck-en-bread"
        expect(f(".voca-clue .atlas-things")).to_be_visible()
        op("study")
        page.set_viewport_size({"width":360,"height":740})
        layout()
        save("study-rice")
        f("[data-lang=ja]").tap()
        expect(f("#word-input")).to_be_visible()
        op("study")
        expect(study.locator(".word-gloss")).to_contain_text("みず")
        op("hint")
        f("[data-word-pick]").filter(has_text="水").tap()
        expect(f(".word-feedback-status")).to_contain_text("보기")
        f("[data-action=nextWord]").tap()
        expect(study.locator("h2")).to_have_text("本")
        f("#word-level").select_option("4")
        expect(f("#word-input")).to_be_visible()
        op("study")
        layout()
        save("study-n1")
        f("[data-lang=ko]").tap()
        expect(f(".young-start")).to_be_visible()
        f("#word-level").select_option("1")
        op("study")
        layout()
        save("study-ko")
        f("[data-lang=en]").tap()
        expect(study.locator("h2")).to_have_text("rice")
        op("cover")
        submit("rice")
        # The pin is independent of later rounds, level changes, and help.
        # Confirm what the very first button actually opens on a new visit.
        page.clock.set_fixed_time(START+timedelta(days=1))
        page.goto(base)
        expect(f("#lobby-title")).to_have_text("내가 고른 단어")
        expect(f("#trial-round [data-notebook-link]")).to_contain_text("골라 둔 단어부터")
        save("my-return")
        f("#trial-round [data-notebook-link]").tap()
        expect(f("#word-answer")).to_have_attribute("data-id","deck-en-bread")
        expect(f("[data-word-mode]")).to_have_attribute("data-word-mode","practice")
        expect(f(".voca-ribbon")).to_contain_text("내가 고른 단어")
        expect(f("[data-word-voice],[data-word-round=study],[data-word-round=letter]")).to_have_count(0)
        submit("bread")
        assert not page.evaluate(SNAPSHOT+".wordRounds.en0.pin")
        bread=page.evaluate(SNAPSHOT+".wordMemory.records.find(r=>r.id==='deck-en-bread')")
        assert bread["baseline"] is False and bread["practices"]==1 and not bread["firstCheck"]
        page.clock.set_fixed_time(START+timedelta(days=8))
        page.reload()
        expect(f("[data-word-mode]")).to_have_attribute("data-word-mode","check")
        expect(f("[data-word-study],[data-word-round=study],[data-word-voice],.voca-clue .picture-tile")).to_have_count(0)
        assert not errors,errors
    finally:
        ctx.close()


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", nargs="?")
    parser.add_argument("--webkit", action="store_true")
    args = parser.parse_args()
    # Parallel full checks must not overwrite the other renderer's evidence.
    folder = "word-evidence" + ("-webkit" if args.webkit else "")
    if args.url and args.url.startswith("file:"):
        folder += "-portable"
    path = ROOT / "output" / folder
    path.mkdir(parents=True, exist_ok=True)
    server = nullcontext(args.url) if args.url else serving()
    with server as base, sync_playwright() as pw:
        engine = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            verify(engine, base, path)
            preview(engine, base, path)
            short_visits(engine, base, path)
        finally:
            engine.close()
    print("WORD_JOURNEY_OK tiered practice, saved hints, listening fallback, no double credit, next day, delayed transfer, 3 languages")
