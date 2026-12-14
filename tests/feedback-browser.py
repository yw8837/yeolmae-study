"""From a near miss to a different sentence, in an isolated Korean time zone."""
from datetime import datetime, timedelta, timezone
import sys
from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until


def verify(browser, base):
    ctx = browser.new_context(viewport={"width": 320, "height": 680}, is_mobile=True,
                              has_touch=True, reduced_motion="reduce", timezone_id="Asia/Seoul")
    ctx.add_init_script("""window.utterances=[];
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
    output = ROOT/"output"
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

    def capture(name):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
        page.screenshot(path=output/("feedback-"+name+".png"))

    expect(find("#graded-level")).to_be_visible()
    find("#graded-level").select_option("4")
    find('[data-graded="start"]').click()
    expect(find(".graded-step")).to_be_visible()
    for _ in range(5):
        next_step()
    expect(find(".graded-options button")).to_have_count(4)
    find(".graded-write summary").click()
    find("#graded-input").fill("しゅじ")
    find("#graded-answer button").click()
    expect(find(".answer-compare mark")).to_have_text(["じ", "し"])
    expect(find(".answer-compare dd")).to_have_text(["しゅじ", "しゅし"])
    capture("kana-320")
    page.reload()
    expect(find(".answer-compare mark")).to_have_text(["じ", "し"])
    next_step()
    for word in ["趣向", "意向", "意図的", "意地"]:
        find(f'.graded-options [data-value="ja/{word}"]').click()
        expect(find(".graded-feedback")).to_contain_text("맞혔어요")
        next_step()

    expect(find(".graded-panel h2").first).to_contain_text("어떻게 읽을까요")
    expect(find(".retry-word")).to_have_text("趣旨")
    expect(find("#graded-input")).to_be_visible()
    expect(find(".graded-options")).to_be_hidden()
    assert "しゅし" not in find(".graded-panel").inner_text()
    capture("scene-320")
    find(".retry-tools summary").click()
    expect(find(".graded-options button")).to_have_count(2)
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
    find(".retry-tools summary").click()
    expect(find("#graded-input")).to_be_visible()
    find("#graded-input").fill("しゅし")
    find("#graded-answer button").click()
    expect(find(".scene-reason")).to_be_visible()
    expect(find(".graded-feedback")).to_have_text(page.evaluate("""() => {
      const cards=GradedVocab.deck("ja",4).slice(0,5);
      const sentence=document.querySelector(".scene-reason p").textContent;
      return ScenePlay.pairs("ja",cards).find(s=>ScenePlay.fill(s,"ja").text===sentence).after;
    }"""))
    expect(find(".scene-reason p").last).to_contain_text("趣旨")
    complete = find(".scene-reason p").first.text_content()
    assert complete == sentence
    find('[data-graded="example"]').click()
    wait_until(page, "sentence=>utterances.some(([text,lang])=>text===sentence && lang==='ja-JP')", arg=complete)
    capture("explain-360")
    next_step()
    expect(find(".graded-exits")).to_be_in_viewport()
    expect(find(".graded-exits .button")).to_have_count(2)
    expect(find(".round-mistakes .corrections")).to_be_hidden()
    expect(find(".round-mistakes summary")).to_have_text("처음 틀린 1개 다시 보기")
    expect(find(".graded-panel")).to_contain_text("다시 도전해 1개")
    capture("result-360")
    after = state()
    for key in ["answered", "correct", "days", "daily", "cards"]:
        assert before[key] == after[key], key
    assert after["run"]["errors"] == before["run"]["errors"]
    assert after["run"]["recalled"] == ["ja/趣旨"]
    find(".round-mistakes summary").click()
    expect(find(".corrections mark")).to_have_text(["じ", "し"])
    find(".corrections [data-redo=start]").click()
    find(".corrections form input").fill("シュシ")
    find(".corrections form input").press("Enter")
    expect(find(".corrections [role=status]")).to_contain_text("맞혔어요")
    page.clock.set_fixed_time(now+timedelta(hours=7))
    page.reload()
    expect(find(".graded-panel .study-week")).to_contain_text("1일 공부")
    assert state() == after
    page.clock.set_fixed_time(now+timedelta(days=1, minutes=1))
    page.reload()
    find('.graded-exits [data-graded="start"]').click()
    expect(find(".graded-panel h2").first).to_have_text("어떻게 읽을까요?")
    expect(find(".graded-clue")).to_have_text("趣旨")
    expect(find("#graded-input")).to_be_visible()
    assert "しゅし" not in find(".graded-panel").inner_text()
    find("#graded-input").fill("しゅし")
    find("#graded-answer button").click()
    expect(find(".graded-feedback")).to_contain_text("지난번엔")
    assert state()["days"] == ["2026-12-14", "2026-12-15"]
    # Choosing a wrong term, unlike misspelling a reading, should lead to a
    # different context with two visible options, without requiring a keyboard.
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
    assert state()["answered"] == 11 and state()["correct"] == 9
    assert not errors, errors
    ctx.close()


if __name__ == "__main__":
    with serving() as local, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser, sys.argv[1] if len(sys.argv)>1 else local)
        browser.close()
    print("FEEDBACK_BROWSER_OK N1 kana, English choices, 320/360, new context, speech request, first score, KST 01:05 to 08:05")
