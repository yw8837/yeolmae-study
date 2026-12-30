"""Scheduled cloze, draft restore and optional Japanese spelling. No account or cloud writes."""
from contextlib import nullcontext
import json
import re
import sys

from browser import BROWSER_CHANNEL, KEY, ROOT, expect, serving, sync_playwright, wait_until


def check_bonus(page):
    invite = page.locator("[data-followup]")
    game = page.locator(".recall-game[open]")
    grade = "()=>studyCloudLocal.snapshot().profiles[0].gradedVocab"
    original = page.evaluate(grade)
    seen = set()
    # All three terms are read ほしょう. Either meaning of each of three
    # pairs can be tested. Alternate a wrong and a correct pick.
    for i in range(6):
        expect(invite).to_contain_text("한자 고르기")
        title = invite.locator("strong").inner_text()
        assert title not in seen, title
        seen.add(title)
        invite.tap()
        expect(game.locator("[data-scene-title]")).to_have_text(title)
        expect(game.locator(".scene-kana [lang=ja]")).to_have_text("ほしょう")
        expect(game.locator(".scene-gap")).to_have_count(1)
        expect(game.locator("header")).to_contain_text("첫 점수는 그대로예요")
        expect(game.locator("[data-scene-choice]")).to_have_count(2)
        assert game.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        # A close before choosing is a preview. Return to the same scene.
        if not i:
            game.locator("[data-scene-return]").tap()
            expect(invite.locator("strong")).to_have_text(title)
            invite.tap()
            expect(game.locator("[data-scene-title]")).to_have_text(title)
        answer, other, text, why = page.evaluate("""title=>{
          const cards=["保証","保障","補償"].map(w=>GradedVocab.getEntry("ja/"+w));
          const s=ScenePlay.pairs("ja",cards).find(s=>s.title===title);
          return [s.answer.term,s.options.find(e=>e.id!==s.answer.id).term,ScenePlay.fill(s,"ja").text,s.why];
        }""", title)
        game.locator(f'[data-scene-choice="ja/{answer if i%2 else other}"]').tap()
        expect(game.locator(".scene-line")).to_have_text(text)
        expect(game.locator(".scene-why")).to_have_text(why)
        expect(game.locator("[data-scene-choice]")).to_have_count(0)
        if i % 2:
            expect(game.locator(".scene-picked")).to_have_count(0)
        else:
            expect(game.locator(".scene-picked strong")).to_have_text(other)
        game.locator("[data-scene-return]").tap()
        expect(game).to_have_count(0)
        assert page.evaluate(grade) == original, "spelling changed the scheduled grade or intervals"
    expect(invite).to_be_hidden()
    print("KANJI_SCENES_OK", len(seen), "different questions, preview, mistakes, correct answer, no writes")


def visit(browser, url, lang, level, words):
    ctx = browser.new_context(viewport={"width": 320, "height": 568}, locale="ko-KR", is_mobile=True,
                              has_touch=True, reduced_motion="reduce", service_workers="block",
                              color_scheme="dark" if lang == "ja" else "light")
    errors = []

    def guest(route):
        if route.request.method != "GET" or not route.request.url.endswith("/api/account"):
            errors.append("Unexpected API request")
            return route.abort()
        route.fulfill(json={"user": None, "providers": {}, "access": {"plan": "free", "billingEnabled": False}})

    ctx.route("**/api/**", guest)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(15000)
    page.set_default_navigation_timeout(60000)
    find = page.locator
    try:
        raw = (ROOT / f"site/graded-{lang}.js").read_text("utf-8")
        deck = json.JSONDecoder().raw_decode(raw.split(f"window.StudyVocab{lang.upper()} = ")[1])[0][level]
        selected = {row[0]: row[2:5] for row in deck if row[0] in words}
        assert len(selected) == 5
        page.goto(url + "?lang=" + lang)
        expect(find("#desk-level")).to_be_enabled()
        page.evaluate("""async ([l,n,words])=>{
          const db=studyCloudLocal.snapshot(),p=db.profiles[0],g=GradedVocab;
          if(db.profiles.length!==1 || p.studyLang!==l || studyCloudLocal.ownerKey())throw Error("Unexpected profile");
          await g.loadLevel(l,n);
          g.select(p,l,n);
          const now=Date.now();
          words.forEach((w,i)=>p.gradedVocab.cards[l+"/"+w]=[2,now-5000+i]);
          p.gradedVocab.readAloud=false;
          if(!(await studyCloudLocal.restore(db)).ok)throw Error("Invalid anonymous fixture");
        }""", [lang, level, words])
        page.reload()
        find(".quick-study [data-graded=due]").tap()
        for i, word in enumerate(words):
            reading, sentence, cue = selected[word]
            expect(find('.graded-clue .scene-gap[role=img][aria-label="빈칸"]')).to_be_visible()
            expect(find(".retry-cue")).to_have_text(cue)
            masked = find(".graded-clue").evaluate("""el=>{
              const copy=el.cloneNode(true);
              copy.querySelector(".scene-gap").replaceWith("＿＿");
              return copy.textContent;
            }""")
            assert masked == re.sub(re.escape(word), "＿＿", sentence, flags=re.I)
            field = find("#graded-input")
            expect(field).to_have_attribute("lang", lang)
            if not i:
                label = "영어 4단어로 입력" if lang == "en" else "한자나 가나로 입력"
                expect(find('label[for="graded-input"]')).to_have_text(label)
                start = "qualification" if lang == "en" else "ほし"
                field.fill(start)
                wait_until(page, """([key,band,s])=>{
                  const db=JSON.parse(localStorage.getItem(key)),p=db.profiles.find(x=>x.id===db.active);
                  return p.gradedVocab.runs[band]?.answerDraft?.text===s;
                }""", arg=[KEY, lang + str(level), start])
                page.reload()
                expect(field).to_have_value(start, timeout=20000)
            if i == 2:
                find("[data-graded=writing]").tap()
                options = find(".graded-options [data-graded=answer]")
                expect(options).to_have_count(4)
                labels = options.all_inner_texts()
                assert len(set(labels)) == 4 and word in labels
                find(f'[data-graded=answer][data-value="{lang}/{word}"]').tap()
            else:
                field.fill(word.upper() if lang == "en" else reading if i < 2 else word)
                find("#graded-answer button").tap()
            expect(find(".graded-feedback")).to_contain_text("맞혔어요")
            example = find(f".graded-example p[lang={lang}]")
            expect(example).to_have_text(sentence)
            assert example.locator("mark").inner_text().lower() == word.lower()
            expect(find(".graded-example")).to_contain_text(cue)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            find("[data-graded=next]").tap()
        expect(find(".vocab-result h2")).to_be_visible()
        state = page.evaluate("studyCloudLocal.snapshot().profiles[0].gradedVocab")
        assert not state["runs"][lang + str(level)]["missed"]
        assert all(state["cards"][lang + "/" + w][0] == 3 for w in words)
        if lang == "ja":
            check_bonus(page)
        assert not errors, errors
        print("CONTEXT_ROUND_OK", lang, level, len(words), "draft, typing, options and full feedback")
    finally:
        ctx.close()


if __name__ == "__main__":
    webkit = "--webkit" in sys.argv
    live = "--live" in sys.argv
    portable = "--portable" in sys.argv
    assert not (live and portable)
    target = (ROOT / "열매스터디.html").resolve().as_uri() if portable else "https://study.studioyeolmae.com/"
    with (nullcontext(target) if live or portable else serving()) as base, sync_playwright() as pw:
        client = pw.webkit.launch() if webkit else pw.chromium.launch(channel=BROWSER_CHANNEL, args=["--mute-audio"])
        try:
            visit(client, base, "en", 6, ["qualification of a claim", "counterexample", "sustainability",
                                          "cross-sectional", "null hypothesis"])
            visit(client, base, "ja", 3, ["保証", "補償", "保障", "修理", "回収"])
        finally:
            client.close()
