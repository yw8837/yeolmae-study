"""From a near miss to a different sentence, in an isolated Korean time zone."""
from datetime import datetime, timedelta, timezone
import re
import sys
from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until


def verify(browser, base):
    ctx = browser.new_context(viewport={"width": 320, "height": 680}, is_mobile=True,
                              has_touch=True, reduced_motion="reduce", timezone_id="Asia/Seoul")
    # Windows WebKit has no utterance constructor. Check the speech request,
    # not sound output, with the same spy on both browser engines.
    ctx.add_init_script("""window.utterances=[];
        window.SpeechSynthesisUtterance ??= class { constructor(text){ this.text=text; } };
        Object.defineProperty(window,'speechSynthesis',{value:{
          cancel(){}, getVoices(){return []}, speak(u){utterances.push([u.text,u.lang])}
        }});""")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    now = datetime(2026, 12, 13, 16, 5, tzinfo=timezone.utc)  # 01:05 KST on 14 Dec
    page.clock.set_fixed_time(now)
    page.goto(base+"?lang=ja#graded")
    find = page.locator
    variant = "webkit" if browser.browser_type.name == "webkit" else "portable" if base.startswith("file:") else "."
    output = ROOT/"output"/variant
    output.mkdir(exist_ok=True)

    def state():
        return page.evaluate("""() => {
          const db=JSON.parse(localStorage.getItem("malssi-garden-v2"));
          const {days,daily,answered,correct,gradedVocab:v}=db.profiles.find(p=>p.id===db.active);
          return {days,daily,answered,correct,run:v.runs.ja4,cards:v.cards};
        }""")

    def next_step():
        previous = state()["run"]
        find('[data-graded="next"]').click()
        wait_until(page, """before=> {
          const db=JSON.parse(localStorage.getItem("malssi-garden-v2"));
          const r=db.profiles.find(p=>p.id===db.active).gradedVocab.runs.ja4;
          return r.phase!==before.phase || r.taught!==before.taught;
        }""", arg=previous)

    def followup(lang,missed_id):
        snapshot=page.evaluate("studyCloudLocal.snapshot()")
        invite=find('[data-followup]')
        expect(invite).to_be_visible()
        expect(invite).to_be_in_viewport(ratio=1)
        assert invite.bounding_box()["height"]>=44
        title=invite.locator('strong').inner_text()
        def lookup(label):
            return page.evaluate("""([lang,title])=>{
              const cards=GradedVocab.deck(lang,lang==="ja"?4:12).slice(0,5);
              const scene=ScenePlay.pairs(lang,cards).find(s=>s.title===title);
              const wrong=scene.options.find(o=>o!==scene.answer);
              return {ids:scene.options.map(e=>e.id),text:ScenePlay.fill(scene,lang).text,
                right:scene.answer.id,rightTerm:scene.answer.term,wrong:wrong.id,term:wrong.term,meaning:wrong.meaning,why:scene.why};
            }""",[lang,label])
        selection=lookup(title)
        assert missed_id in selection["ids"]
        invite.focus()
        page.keyboard.press("Enter")
        game=find('.recall-game[open]')
        expect(game.locator("[data-scene-title]")).to_have_text(title)
        expect(game.locator("[data-scene-choice]")).to_have_count(2)
        expect(game.locator("[data-piece]")).to_have_count(0)
        expect(game.locator("header")).to_contain_text("첫 점수는 그대로예요")
        expect(game.locator(".scene-gap")).to_have_count(0 if lang=="en" else 1)
        if lang=="en":
            expect(game.locator(".scene-line")).to_have_count(0)
            expect(game.locator(".scene-ask")).to_be_visible()
        def options():
            return game.locator("[data-scene-choice]").evaluate_all(
                "buttons=>buttons.map(b=>b.dataset.sceneChoice)")
        first_options=options()
        assert set(first_options)==set(selection["ids"])
        expect(game.locator("[data-scene-return]")).to_have_text("결과로 돌아가기")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        capture(lang+"-scene-320")
        page.keyboard.press("Escape")
        expect(invite).to_be_focused()
        expect(invite.locator("strong")).to_have_text(title)
        invite.click()
        assert options()==first_options
        wrong_id=selection["wrong"]
        game.locator(f'[data-scene-choice="{wrong_id}"]').tap()
        expect(game.locator('[data-scene-choice]')).to_have_count(0)
        expect(game.locator('[data-scene-solved]')).to_be_visible()
        assert invite.locator("strong").text_content()!=title  # Ready before the asynchronous close event.
        heading=game.locator('[data-scene-title]')
        expect(heading).to_be_focused()
        expect(heading).to_have_text("여기서는 "+selection["rightTerm"])
        expect(heading).to_have_attribute("aria-describedby","scene-picked")
        for part in ["term","meaning"]:
            expect(game.locator(".scene-picked")).to_contain_text(selection[part])
        expect(game.locator(".scene-picked")).to_contain_text("고른 답")
        expect(game.locator(".scene-line")).to_have_text(selection["text"])
        expect(game.locator(".scene-why")).to_have_text(selection["why"])
        expect(game.locator(".scene-picked")).to_be_in_viewport(ratio=1)
        expect(game.locator('[data-scene-return]')).to_be_in_viewport(ratio=1)
        expect(game.locator('[data-scene-listen]')).to_be_in_viewport(ratio=1)
        if lang=="ja":
            assert game.locator(".scene-line strong").evaluate("s=>s.getClientRects().length===1")
        capture(lang+"-scene-miss-320")
        if lang=="en":
            page.evaluate("document.documentElement.dataset.theme='dark'")
            page.set_viewport_size(dict(width=568,height=320))
            expect(game.locator(".scene-why")).to_be_in_viewport()
            capture(lang+"-scene-dark-wide")
            page.set_viewport_size(dict(width=320,height=568))
            page.evaluate("delete document.documentElement.dataset.theme")
        page.evaluate("utterances.length=0")
        game.locator("[data-scene-listen]").click()
        wait_until(page,"sentence=>utterances.some(([text])=>text===sentence)",arg=selection["text"])
        game.locator("[data-scene-return]").click()
        expect(game).to_have_count(0)
        expect(invite).to_be_focused()
        assert page.evaluate("studyCloudLocal.snapshot()")==snapshot
        second=invite.locator("strong").inner_text()
        assert title!=second
        selection=lookup(second)
        assert missed_id in selection["ids"]
        answer_id=selection["right"]
        invite.click()
        expect(game.locator("[data-scene-title]")).to_have_text(second)
        game.locator(f'[data-scene-choice="{answer_id}"]').click()
        expect(game.locator('[data-scene-solved]')).to_be_visible()
        expect(game.locator('[data-scene-more]')).to_have_count(0)
        expect(game.locator(".scene-line")).to_have_text(selection["text"])
        expect(game.locator(".scene-why")).to_have_text(selection["why"])
        if lang=="ja":
            assert game.locator(".scene-line strong").evaluate("s=>s.getClientRects().length===1")
        expect(game.locator(".scene-picked")).to_have_count(0)
        expect(game.locator("[data-scene-title]")).to_have_text("상황에 맞게 골랐어요!")
        capture(lang+"-scene-solved-320")
        game.locator("[data-scene-return]").click()
        expect(game).to_have_count(0)
        expect(invite).to_be_focused()
        assert invite.locator("strong").inner_text() not in (title,second)
        assert page.evaluate("studyCloudLocal.snapshot()")==snapshot
        # Entering the old game after returning still starts with the tile board.
        find('.round-play [data-recall]').click()
        expect(game.locator('[data-piece]').first).to_be_visible()
        expect(game.locator('[data-scene-panel]')).to_have_count(0)
        page.keyboard.press("Escape")
        expect(find('.round-play [data-recall]')).to_be_focused()
        print("FOLLOWUP_OK",lang,title,"immediate contrast, listen, next scene correct, return, same record")

    def recovered_result(word=None):
        heading=find(".round-celebration h2")
        score=heading.locator(".round-score")
        expect(score).to_have_text("첫 시도 4 / 5개 정답")
        retry=heading.locator("#round-retry")
        expect(retry).to_be_visible()
        assert not heading.get_attribute("aria-describedby")
        assert retry.bounding_box()["y"] < score.bounding_box()["y"]
        assert retry.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)>parseFloat(getComputedStyle(el.nextElementSibling).fontSize)")
        reading={"趣旨":"しゅし","演劇":"えんげき"}.get(word)
        if reading:
            expect(retry).to_have_text(f"이번엔 읽기를 맞혔어요 {word} {reading}")
            expect(retry.locator("strong")).to_have_attribute("lang","ja")
            expect(find(".graded-recap li").first.locator(".recap-kana")).to_have_text(reading)
        elif word:
            expect(retry).to_have_text("다시 맞혔어요 · "+word)
            expect(retry.locator("strong")).to_have_attribute("lang","en")
            expect(find(".recap-kana")).to_have_count(0)
        else:
            expect(retry).to_have_text("놓친 1개도 다시 맞혔어요.")
            expect(retry.locator("strong")).to_have_count(0)
        expect(find(".round-mistakes > summary")).to_have_text("내 답과 정답 비교")
        expect(find(".round-mistakes .corrections")).to_be_hidden()
        expect(find(".graded-exits .primary")).to_be_in_viewport(ratio=1)

    def hidden_answer(answer):
        result=find(".vocab-result")
        expect(find(".corrections form input")).to_be_visible()
        expect(find(".round-celebration h2")).to_have_accessible_name("첫 시도 4 / 5개 정답")
        expect(find(".round-score")).to_be_visible()
        expect(find("#round-retry")).to_be_hidden()
        assert find(".round-celebration h2").get_attribute("aria-describedby") is None
        expect(find(".all-answers")).to_be_hidden()
        expect(find(".all-answers[open]")).to_have_count(0)
        assert answer not in result.inner_text()
        assert answer not in result.aria_snapshot()
        expect(find(".round-mistakes > summary")).to_have_text("연습 닫고 결과 보기")
        expect(find(".corrections [data-redo=back]")).to_have_text("내 답과 정답 비교")
        expect(find("[data-followup]")).not_to_be_visible()

    def capture(name):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
        page.mouse.move(1,1)  # Desktop pointer emulation can highlight a game after a resize.
        page.screenshot(path=output/("feedback-"+name+".png"))

    def compact_input(form, name):
        # Resize the viewport, never scroll an obscured submit control into view
        # from the test. This simulates available height, not a real IME.
        page.set_viewport_size(dict(width=320,height=282))
        wait_until(page, """form=>{
          const fields=document.querySelector(form).querySelectorAll("input,button");
          return document.documentElement.classList.contains("study-input-short") &&
            fields.length===2 && Array.from(fields).every(e=>{
              const r=e.getBoundingClientRect();
              return r.height>=44 && r.top>=document.querySelector(".round-mast").getBoundingClientRect().bottom &&
                r.bottom<=innerHeight && e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
            });
        }""",arg=form)
        capture(name)

    expect(find("#graded-level")).to_be_visible()
    find("#graded-level").select_option("4")
    find('[data-graded="start"]').click()
    expect(find(".graded-step")).to_be_visible()
    for _ in range(5):
        next_step()
    expect(find(".graded-options button")).to_have_count(4)
    assert find('.graded-options [data-value="ja/趣向"]').count()==1
    assert find('.graded-options [data-value="ja/意図的"]').count()==0
    capture("ask-320")
    find(".graded-write").click()
    find("#graded-input").fill("しゅじ")
    find("#graded-answer button").click()
    expect(find(".answer-compare mark")).to_have_text(["じ", "し"])
    expect(find(".answer-compare dd")).to_have_text(["しゅじ", "しゅし"])
    expect(find(".graded-feedback")).to_contain_text("이 부분만 달라요")
    capture("kana-320")
    for w,h in [(360,800),(390,844),(320,568)]:
        page.set_viewport_size(dict(width=w,height=h))
        expect(find('.graded-phase-feedback [data-graded="next"]')).to_be_in_viewport(ratio=1)
        if h==568: capture("kana-compact")
        assert find(".answer-compare dd").evaluate_all("""rows=>rows.length===2 &&
            Math.abs(rows[0].getBoundingClientRect().left-rows[1].getBoundingClientRect().left)<1 &&
            rows.every(row=>row.scrollWidth<=row.clientWidth)""")
        if w==360: capture("kana-360")
    page.set_viewport_size(dict(width=320,height=680))
    page.reload()
    expect(find(".answer-compare mark")).to_have_text(["じ", "し"])
    next_step()
    for word in ["趣向", "意向", "意図的", "意地"]:
        find(f'.graded-options [data-value="ja/{word}"]').click()
        expect(find(".graded-feedback")).to_contain_text("맞혔어요")
        next_step()

    expect(find(".graded-step")).to_contain_text("새 문장으로 재도전 · 1 / 1")
    expect(find(".graded-trail>*")).to_have_count(1)
    expect(find(".graded-trail .pending-retry")).to_have_count(1)
    expect(find(".retry-prompt")).to_have_text("밑줄 친 말은 어떻게 읽을까요?")
    expect(find(".retry-cue")).to_have_count(0)
    expect(find(".retry-word")).to_have_text("趣旨")
    expect(find("#graded-input")).to_be_visible()
    expect(find(".graded-options")).to_be_hidden()
    assert "しゅし" not in find(".graded-panel").inner_text()
    expect(find(".graded-write")).to_have_text("보기에서 고르기")
    assert find("#graded-answer").evaluate("""el=>{
        const choices=document.querySelector(".graded-write");
        return !!(el.compareDocumentPosition(choices) & Node.DOCUMENT_POSITION_FOLLOWING)
          && el.getBoundingClientRect().bottom <= choices.getBoundingClientRect().top;
    }""")
    expect(find(".graded-write")).to_be_in_viewport(ratio=1)
    capture("scene-320")
    find("#graded-input").fill("しゅ")
    compact_input("#graded-answer","input-short")
    page.set_viewport_size(dict(width=320,height=680))
    find(".retry-tools .graded-write").click()
    expect(find(".graded-options button")).to_have_count(2)
    find(".retry-tools .graded-write").click()
    expect(find("#graded-input")).to_have_value("しゅ")
    find(".retry-tools .graded-write").click()
    expect(find(".graded-options button")).to_have_count(2)
    expect(find(".graded-options button").first).to_be_focused()
    expect(find("#graded-input")).to_be_hidden()
    expect(find('.graded-options [data-value="ja/趣旨"]')).to_have_text("しゅし")
    assert find(".graded-options button").evaluate_all("""buttons=>buttons.every(button=>{
        const rect=button.getBoundingClientRect();
        const limit=document.querySelector('.mobile-nav')?.getBoundingClientRect().top ?? innerHeight;
        return rect.height>=52 && rect.bottom<=limit &&
          button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    })""")
    before = state()
    assert before["answered"] == 5 and before["correct"] == 4
    assert before["days"] == ["2026-12-14"] and before["daily"] == {"2026-12-14": 5}
    assert before["cards"]["ja/趣旨"] == [0, int((now+timedelta(days=1)).timestamp()*1000)]
    sentence = find(".retry-line").text_content()
    choices = find(".graded-options button").all_text_contents()
    page.reload()
    expect(find(".retry-line")).to_have_text(sentence)
    expect(find(".graded-options button")).to_have_text(choices)
    page.set_viewport_size({"width": 360, "height": 800})
    find(".retry-tools .graded-write").click()
    expect(find("#graded-input")).to_be_visible()
    expect(find("#graded-input")).to_be_focused()
    expect(find("#graded-input")).to_have_value("しゅ")
    # A frozen history entry must not show the answer before checking its owner.
    page.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
    expect(find("#graded-input")).to_have_value("")
    page.evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
    expect(find("#graded-input")).to_have_value("しゅ")
    find("#graded-input").fill("しゅし")
    find("#graded-answer button").click()
    expect(find(".scene-reason")).to_be_visible()
    expect(find(".graded-feedback")).to_have_text("이번엔 읽기를 맞혔어요!")
    expect(find(".recovered-reading")).to_have_text("しゅし")
    expect(find(".recovered-reading mark")).to_have_text("し")
    assert "しゅじ" not in find(".graded-panel").inner_text()
    page.reload()
    expect(find(".recovered-reading mark")).to_have_text("し")
    expect(find(".graded-feedback")).to_have_text("이번엔 읽기를 맞혔어요!")
    expect(find(".scene-outcome")).to_have_text(page.evaluate("""() => {
      const cards=GradedVocab.deck("ja",4).slice(0,5);
      const text=document.querySelector(".scene-reason p").textContent;
      return ScenePlay.pairs("ja",cards).find(s=>ScenePlay.fill(s,"ja").text===text).after;
    }"""))
    expect(find(".scene-reason p").last).to_have_text("趣旨의 마지막 し에는 탁점(゛)이 없어요.")
    expect(find(".scene-reason")).not_to_contain_text("趣向")
    complete = find(".scene-reason p").first.text_content()
    assert complete == sentence
    find('[data-graded="example"]').click()
    wait_until(page, "sentence=>utterances.some(([text,lang])=>text===sentence && lang==='ja-JP')", arg=complete)
    capture("explain-360")
    page.set_viewport_size({"width":320,"height":568})
    assert find(".recovered-reading mark").evaluate("e=>getComputedStyle(e).textDecorationLine==='underline'")
    assert find(".scene-reason mark").evaluate("e=>getComputedStyle(e).textDecorationLine==='none'")
    assert find(".scene-reason mark").evaluate("e=>e.getClientRects().length===1 && e.textContent==='趣旨'")
    expect(find(".graded-trail>*")).to_have_count(1)
    expect(find(".graded-trail .ripe")).to_have_count(1)
    capture("ja-win-320")
    expect(find('[data-graded="next"]')).to_be_in_viewport(ratio=1)
    page.set_viewport_size({"width":360,"height":800})
    next_step()
    expect(find(".graded-exits")).to_be_in_viewport()
    expect(find(".graded-exits .button")).to_have_count(2)
    recovered_result("趣旨")
    expect(find(".round-return")).to_have_text("이번 판 5개 모두 · 내일 01:05부터 복습")
    assert {row[1] for row in state()["cards"].values()}=={int((now+timedelta(days=1)).timestamp()*1000)}
    expect(find(".graded-exits .primary")).to_contain_text("새 단어 5개")
    expect(find(".mobile-nav,dialog[open]")).to_have_count(0)
    for w,h in [(320,568),(390,844),(768,900),(1280,800),(360,800)]:
        page.set_viewport_size(dict(width=w,height=h))
        if w in [320,360,390]: capture(f"result-{w}")
        if w==320: followup("ja","ja/趣旨")
        assert page.evaluate("""()=>document.querySelector(".round-play").getBoundingClientRect().bottom <=
          document.querySelector(".round-bottom").getBoundingClientRect().top"""),(w,h)
        buttons=find(".round-play>*:visible,.graded-exits .button,.backup-link")
        hit_targets=buttons.evaluate_all("""items=>{
          const row=items.slice(0,3).map(e=>e.getBoundingClientRect().top);
          return items.length===6 && Math.max(...row)-Math.min(...row)<=1 && scrollY===0 &&
            items.every(e=>{const r=e.getBoundingClientRect();return r.height>=44 && r.bottom<=innerHeight &&
              e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})
        }""")
        assert hit_targets, (w,h,page.evaluate("scrollY"),buttons.evaluate_all("""items=>items.map(e=>{
          const r=e.getBoundingClientRect();
          return [e.textContent.trim().slice(0,16),r.top,r.height,r.bottom,
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.className]
        })"""))
    after = state()
    for key in ["answered", "correct", "days", "daily", "cards"]:
        assert before[key] == after[key], key
    assert after["run"]["errors"] == before["run"]["errors"]
    assert before["run"]["answerDraft"]["text"] == "しゅ"
    assert "answerDraft" not in after["run"]
    assert after["run"]["recalled"] == ["ja/趣旨"]
    # Two submitted errors plus an unknown. Recalling only the unknown must
    # not mark either error as recovered. No changes to the browser profile.
    statuses = page.evaluate("""() => [0,1,2].map(count=>{
        const api=GradedVocab, p={}, now=Date.now();
        api.select(p,"ja",4);
        api.start(p,"ja",now);
        const r=api.current(p,"ja");
        while(r.phase==="teach") api.advance(p,"ja");
        while(r.phase!=="done") {
          const i=r.pos, id=r.queue[i];
          const wrong=i<2;
          const skip=i===2 || (i>=r.size+count && i<r.size+2);
          api.assess(p,"ja",wrong?"しゅじ":skip?"":id,wrong,now);
          api.advance(p,"ja");
        }
        const blank=()=>"";
        const html=renderGradedVocab({profile:p,studyLang:"ja",week:[],today:"2026-12-14"},{
          esc:String,number:String,go:blank,icon:blank,sheet:createCorrectionSheet({esc:String,icon:blank,lang:"ja"}).sheet,
          seedProgress:()=>({days:1,stages:[[1,"새싹"]],index:0,portrait:blank})
        });
        const out=document.createElement("div");
        out.innerHTML=html;
        return [out.querySelector(".round-celebration h2 .round-score").textContent.trim(),
                out.querySelector("#round-retry").textContent.trim(),
                out.querySelector(".round-mistakes > summary").textContent.trim(),
                Array.from(out.querySelectorAll(".corrections input:checked"),el=>el.value),
                out.querySelectorAll(".graded-recap li")[2].querySelector("small").textContent];
    })""")
    for n,(score,retry,errors_label,checked,skipped) in enumerate(statuses):
        assert score=="첫 시도 2 / 5개 정답"
        assert retry==["다시 푼 3개 중 1개를 맞혔어요.","다시 푼 3개 중 2개를 맞혔어요.","놓친 3개도 다시 맞혔어요."][n]
        assert errors_label=="내 답과 정답 비교"
        assert checked==[["0","1"],["0"],[]][n]
        assert skipped=="모르겠어요 → 다시 맞힘"
    assert state() == after
    find(".all-answers > summary").click()
    expect(find(".graded-recap .recap-kana")).to_have_text(["しゅし","しゅこう","いこう","いとてき","いじ"])
    expect(find(".graded-recap .recap-meaning").first).to_contain_text("취지")
    capture("readings-360")
    find(".round-mistakes > summary").click()
    expect(find(".corrections")).to_contain_text("점수는 그대로예요")
    expect(find(".graded-recap li").first.locator("small")).to_have_text("다시 맞힘")
    expect(find(".corrections mark")).to_have_text(["じ", "し"])
    expect(find(".corrections input[type=checkbox]")).to_have_count(0)
    expect(find(".corrections [data-redo=start]")).to_have_text("지금 한 번 더 풀기")
    redo=find(".corrections [data-redo=start]")
    redo.evaluate("el=>el.scrollIntoView({block:'end',behavior:'instant'})")
    expect(redo).to_be_in_viewport(ratio=1)
    capture("optional-360")
    find(".corrections [data-redo=start]").click()
    expect(find(".corrections form input")).to_have_value("")
    hidden_answer("しゅし")
    capture("private-recall-360")
    find(".corrections form input").fill("シュシ")
    expect(find(".corrections form label")).to_contain_text("히라가나")
    compact_input(".corrections form","optional-short")
    find(".corrections form button").tap()
    page.set_viewport_size(dict(width=360,height=800))
    expect(find(".corrections h3")).to_have_text("고른 문제를 맞혔어요!")
    expect(find(".redo-word")).to_have_text("しゅし")
    expect(find(".round-celebration h2")).to_have_accessible_name(re.compile("이번엔 읽기를 맞혔어요.*첫 시도 4 / 5개 정답"))
    expect(find(".all-answers > summary")).to_be_visible()
    expect(find(".all-answers[open]")).to_have_count(0)
    expect(find("#round-retry")).to_contain_text("しゅし")
    assert state()==after
    expect(find(".corrections [data-redo=next]")).to_have_count(0)
    page.clock.set_fixed_time(now+timedelta(hours=7))
    page.reload()
    expect(find(".graded-panel .study-week")).to_have_attribute("aria-label","최근 7일 중 1일 공부, 목표 주 3일")
    assert state() == after
    # Leave a correction open across midnight and a game across the
    # actual due time. Do not tear down either activity on foreground.
    foreground="document.dispatchEvent(new Event('visibilitychange'))"
    find(".round-mistakes > summary").click()
    find(".corrections [data-redo=start]").click()
    find(".corrections form input").fill("しゅ")
    page.clock.set_fixed_time(now+timedelta(hours=23))
    page.evaluate(foreground)
    expect(find(".corrections form input")).to_have_value("しゅ")
    hidden_answer("しゅし")
    find(".round-mistakes > summary").click()
    expect(find(".round-return")).to_have_text("이번 판 5개 모두 · 오늘 01:05부터 복습")
    play=find(".vocab-result [data-harvest]")
    play.click()
    game=page.get_by_role("dialog")
    expect(game).to_be_visible()
    page.clock.set_fixed_time(now+timedelta(days=1,minutes=1))
    page.evaluate(foreground)
    expect(game).to_be_visible()
    game.locator("[data-close]").click()
    expect(find(".round-return")).to_have_text("이번 판 5개 모두 · 지금 복습 가능")
    expect(play).to_be_focused()
    expect(find(".graded-exits .primary")).to_contain_text("복습 5개")
    recovered_result()
    assert "趣旨" not in find(".vocab-result").inner_text()
    expect(find("[data-followup]")).not_to_be_visible()
    assert state()==after
    capture("due-360")
    page.reload()
    expect(find(".round-return")).to_have_text("이번 판 5개 모두 · 지금 복습 가능")
    recovered_result()
    assert "しゅし" not in find(".graded-panel").inner_text()
    find('.graded-exits [data-graded="start"]').click()
    expect(find(".graded-panel h2").first).to_have_text("어떻게 읽을까요?")
    expect(find(".graded-clue")).to_have_text("趣旨")
    assert state()["run"]["queue"]==after["run"]["queue"][:5]
    expect(find("#graded-input")).to_be_visible()
    assert "しゅし" not in find(".graded-panel").inner_text()
    find("#graded-input").fill("しゅし")
    find("#graded-answer button").click()
    expect(find(".graded-feedback")).to_contain_text("지난번엔")
    assert state()["days"] == ["2026-12-14", "2026-12-15"]
    # Choosing a wrong term, unlike misspelling a reading, should lead to a
    # different context with two visible options, without requiring a keyboard.
    find(".round-settings>summary").click()
    find('[data-lang="en"]:visible').first.click()
    expect(find("#graded-level")).to_have_value("0")
    find('[data-graded="start"]').click()
    expect(find(".graded-step")).to_be_visible()
    for i in range(5):
        expect(find(".graded-step")).to_contain_text(f"새 단어 {i+1} / 5")
        find('[data-graded="next"]').click()
    expect(find(".graded-options button")).to_have_count(4)
    wrong = find(".graded-options button").evaluate_all(
        "(list)=>list.find(b=>b.dataset.value!=='en/I').dataset.value")
    for answer in [wrong, "en/you", "en/he", "en/she", "en/we"]:
        find(f'.graded-options [data-value="{answer}"]').click()
        expect(find(".graded-feedback")).to_be_visible()
        find('[data-graded="next"]').click()
    expect(find(".retry-cue")).to_be_visible()
    expect(find(".retry-line .scene-gap")).to_be_visible()
    expect(find(".graded-options button")).to_have_count(2)
    expect(find("#graded-input")).to_be_hidden()
    capture("choice-360")
    find('.graded-options [data-value="en/I"]').click()
    expect(find(".scene-reason")).to_be_visible()
    expect(find(".graded-feedback")).to_have_text("새 문장에서 맞혔어요!")
    expect(find(".scene-outcome")).to_be_visible()
    expect(find(".scene-reason p").last).to_contain_text("you")
    page.set_viewport_size({"width":320,"height":568})
    capture("en-win-320")
    expect(find('[data-graded="next"]')).to_be_in_viewport(ratio=1)
    assert state()["answered"] == 11 and state()["correct"] == 9
    # The extension band must work with the same controls and a longer example.
    find(".round-settings>summary").click()
    find("#graded-level").select_option("12")
    find('[data-graded="start"]').click()
    for i in range(5):
        expect(find(".graded-step")).to_contain_text(f"새 단어 {i+1} / 5")
        find('[data-graded="next"]').click()
    find(".graded-write").click()
    find("#graded-input").fill("vindacate")
    find("#graded-answer button").click()
    expect(find(".answer-compare mark")).to_have_text(["a","i"])
    find('[data-graded="next"]').click()
    for term in ("agile","edifice","intermediary","allot"):
        find(f'.graded-options [data-value="en/{term}"]').click()
        expect(find(".graded-feedback")).to_be_visible()
        find('[data-graded="next"]').click()
    expect(find(".retry-line")).to_be_visible()
    expect(find("#graded-input")).to_be_visible()
    assert "vindicate" not in find(".graded-panel").inner_text()
    first=state()
    find("#graded-input").fill("VINDICATE")
    find("#graded-answer button").click()
    expect(find(".graded-term h2 mark")).to_have_text("i")
    expect(find(".graded-term h2")).to_have_text("vindicate")
    assert "vindacate" not in find(".graded-panel").inner_text()
    expect(find(".scene-outcome")).to_be_visible()
    expect(find(".graded-feedback")).to_have_text("새 문장에서 맞혔어요!")
    capture("c2-win-320")
    expect(find('[data-graded="next"]')).to_be_in_viewport(ratio=1)
    find('[data-graded="next"]').click()
    recovered_result("vindicate")
    capture("c2-result-320")
    followup("en","en/vindicate")
    saved=page.evaluate("studyCloudLocal.snapshot()")
    find(".all-answers > summary").click()
    expect(find(".graded-recap li").first).to_contain_text("vindicate")
    find(".round-mistakes > summary").click()
    find(".corrections [data-redo=start]").click()
    for w,h in [(320,568),(390,844),(844,390),(1280,800),(320,680)]:
        page.set_viewport_size(dict(width=w,height=h))
        hidden_answer("vindicate")
        if w==390: capture("c2-recall-390")
    find(".corrections form input").fill("vin")
    find(".round-mistakes > summary").click()
    expect(find("#round-retry")).to_be_visible()
    expect(find(".all-answers > summary")).to_be_visible()
    find(".round-mistakes > summary").click()
    find(".corrections [data-redo=start]").click()
    expect(find(".corrections form input")).to_have_value("")
    hidden_answer("vindicate")
    find(".corrections [data-redo=back]").click()
    expect(find("#round-retry")).to_be_visible()
    expect(find(".all-answers > summary")).to_be_visible()
    find(".corrections [data-redo=start]").click()
    find(".corrections form input").fill("vindacate")
    find(".corrections form button").click()
    expect(find(".corrections [role=status] dd").last).to_have_text("vindicate")
    find(".corrections [data-redo=next]").click()
    find(".corrections [data-redo=again]").click()
    hidden_answer("vindicate")
    find(".corrections form input").fill("vindicate")
    find(".corrections form button").click()
    expect(find(".redo-word")).to_have_text("vindicate")
    find(".round-mistakes > summary").click()
    recovered_result("vindicate")
    assert saved==page.evaluate("studyCloudLocal.snapshot()")
    assert first["answered"]==16 and first["correct"]==13
    for key in ("answered","correct","days","daily","cards"):
        assert first[key]==state()[key]
    # A clock change during a bonus must not give the upcoming review away.
    for action in ("choose","listen"):
        find('[data-followup]').click()
        dialog=find(".recall-game[open]")
        choice=dialog.locator("[data-scene-choice]").first
        if action=="listen":
            choice.click()
            expect(dialog.locator("[data-scene-listen]")).to_be_visible()
        page.evaluate("utterances.length=0")
        page.clock.set_fixed_time(now+timedelta(days=2,minutes=2))
        (choice if action=="choose" else dialog.locator("[data-scene-listen]")).click()
        expect(dialog).to_have_count(0)
        expect(find("[data-followup]")).not_to_be_visible()
        expect(find(".graded-exits .primary")).to_be_focused()
        assert page.evaluate("utterances")==[]
        assert page.evaluate("studyCloudLocal.snapshot()")==saved
        page.clock.set_fixed_time(now+timedelta(days=1,minutes=1))
        page.reload()
        expect(find("[data-followup]")).to_be_visible()
    page.clock.set_fixed_time(now+timedelta(days=2,minutes=2))
    # A foreground tab with no visibility event must not open an expired offer.
    find('[data-followup]').click()
    expect(find(".recall-game[open]")).to_have_count(0)
    expect(find("[data-followup]")).not_to_be_visible()
    expect(find(".graded-exits .primary")).to_be_focused()
    page.evaluate(foreground)
    expect(find(".round-return")).to_have_text("이번 판 5개 모두 · 지금 복습 가능")
    assert "vindicate" not in find(".vocab-result").inner_text()
    page.reload()
    expect(find(".round-return")).to_have_text("이번 판 5개 모두 · 지금 복습 가능")
    assert "vindicate" not in find(".vocab-result").inner_text()
    find('.graded-exits [data-graded="start"]').click()
    expect(find("#graded-input")).to_be_visible()
    expect(find(".graded-clue")).to_contain_text("정당성을 입증하다")
    assert "vindicate" not in find(".graded-panel").inner_text()
    find("#graded-input").fill("vindicate")
    find("#graded-answer button").click()
    expect(find(".graded-feedback")).to_contain_text("지난번엔")
    assert state()["correct"]==14 and state()["answered"]==17
    # Dictionary-length glosses on a small screen still leave room for the
    # sentence and exit. A learner can open the complete bilingual entry.
    find(".round-settings>summary").click()
    find('[data-lang="ja"]:visible').first.click()
    # The earlier Japanese review resumes with its level menu closed.
    expect(find("#graded-level")).to_have_value("4")
    find(".round-settings>summary").click()
    find("#graded-level").select_option("7")
    find('[data-graded="start"]').click()
    expect(find(".graded-definition-note")).to_contain_text("俳優")
    expect(find(".graded-meaning")).to_contain_text("배우가")
    for _ in range(5):
        find('[data-graded="next"]').click()
    find(".graded-write").click()
    find("#graded-input").fill("えんげぎ")
    find("#graded-answer button").click()
    expect(find(".answer-compare mark")).to_have_text(["ぎ","き"])
    find('[data-graded="next"]').click()
    for term in ("返答","芸能人","更に","連れて来る"):
        find(f'.graded-options [data-value="ja/{term}"]').click()
        expect(find(".graded-feedback")).to_be_visible()
        find('[data-graded="next"]').click()
    find("#graded-input").fill("えんげき")
    find("#graded-answer button").click()
    expect(find(".recovered-reading mark")).to_have_text("き")
    expect(find(".graded-meaning")).to_have_text("연극")
    expect(find(".scene-outcome")).to_be_visible()
    dictionary=find(".retry-dictionary")
    expect(dictionary.locator("p").first).to_be_hidden()
    expect(find('[data-graded="next"]')).to_be_in_viewport(ratio=1)
    capture("dictionary-320")
    recovered=state()
    dictionary.locator("summary").click()
    expect(dictionary.locator("p").first).to_contain_text("배우가")
    expect(dictionary.locator('[lang="ja"]')).to_contain_text("俳優")
    dictionary.locator("summary").press("Enter")
    expect(dictionary.locator("p").first).to_be_hidden()
    assert state()==recovered
    find('[data-graded="next"]').click()
    recovered_result("演劇")
    assert not errors, errors
    ctx.close()


def mixed(browser,base):
    """A first miss, a second miss and an unknown take three separate paths."""
    ctx=browser.new_context(viewport={"width":320,"height":568},is_mobile=True,has_touch=True,
        reduced_motion="reduce",timezone_id="Asia/Seoul",service_workers="block")
    page=ctx.new_page()
    page.clock.set_fixed_time(datetime(2026,12,14,9,0,tzinfo=timezone.utc))
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.goto(base+"?lang=ja#graded")
    find=page.locator
    find("#graded-level").select_option("4")
    find('[data-graded="start"]').click()
    def advance():
        find('[data-graded="next"]').click()
    def choose(word):
        if find("#graded-input").is_visible():
            find(".graded-write").click()
        find(f'.graded-options [data-value="ja/{word}"]').click()
        expect(find(".graded-feedback")).to_be_visible()
        advance()
    def skip():
        find(".graded-skip").click()
        expect(find(".graded-feedback")).to_be_visible()
        advance()
    for _ in range(5):
        advance()
    for _ in range(2):
        find('.graded-options button[data-value="ja/意地"]').click()
        expect(find(".graded-feedback")).to_be_visible()
        advance()
    skip()
    for word in ("意図的","意地"):
        choose(word)
    expect(find(".graded-trail>*")).to_have_count(3)
    expect(find(".graded-trail .ripe")).to_have_count(0)
    choose("趣旨")
    expect(find(".graded-trail .ripe")).to_have_count(1)
    skip()
    expect(find(".graded-trail .ripe")).to_have_count(1)
    choose("意向")
    expect(find(".round-celebration h2 .round-score")).to_have_text("첫 시도 2 / 5개 정답")
    expect(find("#round-retry")).to_have_text("다시 푼 3개 중 2개를 맞혔어요.")
    expect(find(".round-return")).to_have_text("이번 판 5개 모두 · 내일 18:00부터 복습")
    expect(find(".round-mistakes > summary")).to_have_text("내 답과 정답 비교")
    expect(find(".graded-exits .primary")).to_be_in_viewport(ratio=1)
    expect(find(".round-play button").last).to_be_in_viewport(ratio=1)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && scrollY===0")
    variant="webkit" if browser.browser_type.name=="webkit" else "portable" if base.startswith("file:") else "."
    out=ROOT/"output"/variant
    page.screenshot(path=out/"feedback-mixed-320.png")
    find(".all-answers summary").click()
    labels=find(".graded-recap li small")
    expect(labels).to_have_text(["다시 맞힘","첫 시도 오답","모르겠어요 → 다시 맞힘"])
    find(".all-answers summary").click()
    find(".round-mistakes > summary").click()
    expect(find(".corrections input:checked")).to_have_count(1)
    expect(find(".corrections article")).to_have_count(2)
    pending=find(".corrections article").first
    expect(pending.locator("input")).to_be_checked()
    expect(pending.locator("label")).to_contain_text("색다른 구성")
    expect(find(".corrections article").last.locator("label")).to_contain_text("다시 맞힘")
    expect(find(".round-scope")).to_contain_text("‘잘 모르겠어요’를 고른 1개")
    # The preselected answer should be visible as soon as the comparison opens.
    expect(pending.locator("input")).to_be_in_viewport(ratio=1)
    page.screenshot(path=out/"feedback-mixed-open-320.png")
    saved=page.evaluate("studyCloudLocal.snapshot()")
    def action(name):
        find(f".corrections [data-redo={name}]").click()
    def pick(word):
        page.get_by_role("button",name=word,exact=True).click()
    def shot(name):
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.mouse.move(1,1)
        page.screenshot(path=out/("feedback-"+name+"-320.png"))
    def no_selection():
        expect(find(".corrections input:checked")).to_have_count(0)
        for button in ("quick","start"):
            start=find(f".corrections [data-redo={button}]")
            expect(start).to_be_disabled()
            expect(start).to_be_hidden()

    # First selection and practice selection are intentionally different.
    expect(pending.locator("dt")).to_have_text(["첫 답","정답"])
    expect(pending.locator("dd").first).to_contain_text("意地")
    expect(pending.locator(".choice-hint").first).to_contain_text("고집")
    other=find(".corrections article").last
    other.locator("label").click()
    expect(find(".corrections input:checked")).to_have_count(2)
    action("start")
    expect(find(".round-scope")).to_be_hidden()
    expect(find(".all-answers")).to_be_hidden()
    expect(find("#round-retry")).to_be_hidden()
    expect(find(".redo-prompt")).to_contain_text("색다른 구성")
    expect(find(".corrections h3")).to_have_text("다시 풀기 · 1 / 2")
    pick("趣旨")
    status=find(".corrections [role=status]")
    expect(status.locator("dt")).to_have_text(["이번 답","정답"])
    expect(status.locator("dd").first).to_contain_text("趣旨")
    expect(status.locator(".choice-hint").first).to_have_text("しゅし · 취지, 요지")
    expect(status.locator(".choice-hint").last).to_contain_text("しゅこう")
    expect(status).not_to_contain_text("意地")
    expect(status.locator("[data-redo=next]")).to_be_in_viewport(ratio=1)
    shot("redo-miss")
    status.locator("summary").click()
    expect(status.locator(".why")).to_be_visible()
    expect(status.locator(".why")).to_contain_text("送別会")
    action("next")
    pick("趣旨")
    expect(status).to_contain_text("맞혔어요")
    action("next")
    expect(find(".corrections h3")).to_have_text("고른 2개 중 1개를 맞혔어요")
    expect(find(".corrections [data-redo=again]")).to_contain_text("남은 1개")
    shot("redo-left")
    action("again")
    expect(find(".corrections h3")).to_have_text("다시 풀기 · 1 / 1")
    expect(find(".redo-prompt")).to_contain_text("색다른 구성")
    pick("趣向")
    expect(find(".redo-word strong")).to_have_text("趣向")
    expect(find(".corrections h3")).to_have_text("고른 2개를 모두 맞혔어요!")
    expect(find(".corrections")).to_contain_text("첫 점수와 복습 시간은 그대로예요")
    shot("redo-done")
    action("back")
    no_selection()
    expect(find(".round-scope")).to_be_visible()
    expect(pending.locator("dd").first).to_contain_text("意地")
    expect(pending.locator("label")).to_contain_text("연습에서 맞힘")
    shot("redo-list")
    # Starting over is optional. Keep the unanswered selection on cancellation.
    pending.locator("label").click()
    action("quick")
    action("back")
    expect(pending.locator("input")).to_be_checked()
    expect(other.locator("input")).not_to_be_checked()
    action("quick")
    expect(find(".corrections h3")).to_have_text("다시 풀기 · 1 / 1")
    pick("趣向")
    expect(find(".corrections h3")).to_have_text("고른 문제를 맞혔어요!")
    action("back")
    no_selection()
    expect(find(".round-celebration h2 .round-score")).to_have_text("첫 시도 2 / 5개 정답")
    expect(find("#round-retry")).to_have_text("다시 푼 3개 중 2개를 맞혔어요.")
    expect(find(".round-return")).to_have_text("이번 판 5개 모두 · 내일 18:00부터 복습")
    assert page.evaluate("studyCloudLocal.snapshot()")==saved
    page.reload()
    find(".round-mistakes > summary").click()
    expect(pending.locator("input")).to_be_checked()
    expect(other.locator("input")).not_to_be_checked()
    assert page.evaluate("studyCloudLocal.snapshot()")==saved
    assert not errors,errors
    ctx.close()


if __name__ == "__main__":
    with serving() as local, sync_playwright() as pw:
        args = [arg for arg in sys.argv[1:] if arg != "--webkit"]
        browser = pw.webkit.launch() if "--webkit" in sys.argv else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            target=args[0] if args else local
            verify(browser,target)
            mixed(browser,target)
        finally:
            browser.close()
    print("FEEDBACK_BROWSER_OK N1 kana, 320x282 inputs, draft, first vs current choices, subset and cancel, mixed first misses and unknown, recovery counts, bilingual definitions, English choices and C2 spelling, 320/360, new context, speech request, first score, KST 01:05 to 08:05")
