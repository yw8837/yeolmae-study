"""Follow a reading mistake through the four recorded contexts in a fresh profile.

The default set covers the calendar, a time unit and multiple valid N1 readings.
Use --all for every sense pair and --webkit for the other browser engine.
"""
import argparse
import json
from contextlib import nullcontext
from datetime import datetime, timezone

from browser import BROWSER_CHANNEL, KEY, ROOT, expect, serving, sync_playwright, wait_until

LIVE = "https://study.studioyeolmae.com/"
SCRIPTS = ROOT / "tools/data/reading-sentences.json"
ROLES = {"example", "retry", "review", "other"}
SAMPLE = {"一日", "分", "経緯"}
SIZES = [(320, 568, "light"), (390, 844, "dark"), (667, 375, "dark"), (360, 780, "light")]


def cases():
    grouped = {}
    for row in json.loads(SCRIPTS.read_text(encoding="utf-8")):
        if row["role"] in ROLES:
            roles = grouped.setdefault(row["term"], {})
            assert row["role"] not in roles
            roles[row["role"]] = row
    assert SAMPLE <= grouped.keys() and len(grouped) == 19
    assert all(roles.keys() == ROLES for roles in grouped.values())
    return grouped


def isolate(ctx, errors):
    def guest(route):
        # Even with --live no account or progress endpoint is contacted.
        request = route.request
        if request.method != "GET" or not request.url.endswith("/api/account"):
            errors.append("Unexpected API request")
            return route.abort()
        route.fulfill(json={"user": None, "providers": {}, "access": {"plan": "free", "billingEnabled": False}})

    ctx.route("**/api/**", guest)


def accepted_readings(browser, url):
    """Visit every spelling with more than one valid answer on a fresh practice board."""
    ctx = browser.new_context(viewport={"width":320,"height":568}, has_touch=True,
                              is_mobile=True, reduced_motion="reduce", service_workers="block")
    errors = []
    isolate(ctx, errors)
    try:
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url+"?lang=ja", timeout=60000)
        expect(page.locator("#desk-level")).to_be_enabled()
        page.wait_for_function("!!(window.RecallPlay && window.GradedVocab && window.JapaneseAnswers)")
        readings = page.evaluate(r"""async()=>{
          const g=GradedVocab, j=JapaneseAnswers;
          await g.load("ja");
          const cards=g.labels.ja.flatMap((_,i)=>g.deck("ja",i)).filter(e=>j.others(e).length);
          const profile=studyCloudLocal.snapshot().profiles[0];
          if(studyCloudLocal.ownerKey())throw Error("Guest required");
          const original=JSON.stringify(profile);
          const esc=t=>String(t).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");
          const hiragana=t=>t.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
          const katakana=t=>t.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
          const boards=new Set();
          let answers=0;
          for (const e of cards) {
            for (const alt of j.others(e)) {
              const scripts=new Set([hiragana(alt),katakana(alt)]);
              for(const input of scripts) {
                const root=document.createElement("div");
                document.body.appendChild(root);
                root.innerHTML='<button data-recall>가나 맞추기</button>';
                const ids=[e.id,cards.find(x=>x.id!==e.id).id];
                const round={phase:"done",source:"flash",queue:ids,size:2};
                RecallPlay.bind(root,{profile,studyLang:"ja"},
                    {ids,round,esc,icon:()=>"",speak(){}});
                const find=s=>root.querySelector(s);
                const check=(v,step)=>{if(!v)throw Error([e.term,input,step].join(" / "));};
                find("[data-recall]").click();
                find("[data-switch]").click();
                let hit=false;
                for(let n=0;n<2;n++){
                  const id=find("[data-recall-id]").dataset.recallId;
                  const match=id===e.id;
                  const card=g.getEntry(id);
                  check(find(".jp-allowed") && find(".recall-slots").hidden,"no fixed-length hint");
                  find(".recall-form input").value=match?input:card.reading;
                  find(".recall-form button").click();
                  check(find(".recall-solved"),"accepted in game");
                  const buttons=[...root.querySelectorAll(".jp-audio [lang=ja]")].map(b=>b.textContent);
                  const expected=[card.reading,...j.others(card)];
                  check(JSON.stringify(buttons)===JSON.stringify(expected),"all readings available");
                  check(buttons.every(r=>WordSounds.clip(r,"ja")),"all recordings available");
                  const dialog=find("dialog[open]");
                  check(dialog.scrollWidth<=dialog.clientWidth+1,"320px result");
                  if(match){hit=true;break;}
                  find("[data-recall-next]").click();
                }
                check(hit,"question reached");
                answers++;
                boards.add(e.id);
                find("[data-recall-close]").click();
                root.remove();
              }
            }
          }
          if(JSON.stringify(profile)!==original || JSON.stringify(studyCloudLocal.snapshot().profiles[0])!==original)throw Error("Profile altered");
          return [boards.size,answers];
        }""")
        assert readings==[73,154], readings
        assert not errors, errors
        print("READING_BOARD_OK",readings[0],"terms",readings[1],"kana inputs, no score edits")
    finally:
        ctx.close()


def exercise(browser, url, term, examples, layout):
    width, height, scheme = layout
    ctx = browser.new_context(
        viewport={"width": width, "height": height}, has_touch=True, is_mobile=True,
        reduced_motion="reduce", color_scheme=scheme, service_workers="block", locale="ko-KR",
        timezone_id="Asia/Seoul",
    )
    errors = []

    isolate(ctx, errors)
    page = ctx.new_page()
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.clock.set_fixed_time(datetime(2026, 12, 28, 10, 30, tzinfo=timezone.utc))
    page.set_default_timeout(15000)
    page.set_default_navigation_timeout(60000)
    get = page.locator

    def tap(selector):
        control = get(selector)
        control.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        assert control.evaluate("""e=>{
            const r=e.getBoundingClientRect();
            return r.height>=44 && r.width>=44 && e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }"""), (term, selector, control.bounding_box())
        control.tap()

    def scores():
        return page.evaluate("""id=>{
            const p=studyCloudLocal.snapshot().profiles[0];
            return [p.gradedVocab.cards[id],p.sessions,p.xp,p.answered,p.correct];
        }""", "ja/" + term)

    def play(role):
        item = examples[role]
        other = role == "other"
        section = ".jp-usage" if other else ".graded-example:not(.graded-definition-note)"
        selector = "[data-reading-usage]" if other else "[data-graded=example]"
        expect(get(section+" p[lang=ja]")).to_have_text(item["text"])
        expect(get(section)).to_contain_text(item["ko"])
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        before = scores()
        count = page.evaluate("playedExamples.length")
        tap(selector)
        wait_until(page, "n=>playedExamples.length===n+1", arg=count)
        observed = page.evaluate("playedExamples.at(-1).name")
        assert observed == item["id"]+".mp3", (term, role, observed)
        wait_until(page, "playedExamples.at(-1).el.ended && !playedExamples.at(-1).el.error", timeout=21)
        expect(get(selector)).not_to_have_attribute("aria-busy", "true")
        assert scores() == before, (term, role, "playback changed the result")

    def game_reading():
        tap("[data-graded=next]")
        expect(get(".vocab-result")).to_be_visible()
        opener=".round-play [data-recall]"
        expect(get(opener)).to_be_visible()
        before=page.evaluate("studyCloudLocal.snapshot()")
        tap(opener)
        modal="dialog.recall-game[open] "
        tap(modal+"[data-switch]")
        for _ in range(2):
            task=get(modal+"[data-recall-id]")
            current=task.get_attribute("data-recall-id")
            card=page.evaluate("id=>GradedVocab.getEntry(id)",current)
            field=get(modal+".recall-form input")
            submit=modal+".recall-form button"
            if current!="ja/"+term:
                field.fill(card["reading"])
                tap(submit)
                tap(modal+"[data-recall-next]")
                continue
            if term=="経緯":
                # The standard reading has three kana, the second answer four.
                expect(get(modal+".jp-allowed")).to_have_text("두 읽기 모두 정답")
                expect(get(modal+".recall-slots")).not_to_be_visible()
                expect(task).not_to_contain_text("いきさつ")
                field.fill("イキサツ")
                tap(submit)
                expect(get(modal+".recall-solved [role=status]")).not_to_have_text("끝까지 맞혔어요!")
                expect(get(modal+".jp-audio")).to_have_count(2)
                for i,reading in enumerate(["けいい","いきさつ"]):
                    button=modal+f'[data-reading-index="{i}"]'
                    expect(get(button)).to_contain_text(reading)
                    expected=page.evaluate("r=>WordSounds.clip(r,'ja').split('/').pop()",reading)
                    count=page.evaluate("playedExamples.length")
                    tap(button)
                    wait_until(page,"n=>playedExamples.length===n+1",arg=count)
                    assert page.evaluate("playedExamples.at(-1).name")==expected
                    wait_until(page,"playedExamples.at(-1).el.ended&&!playedExamples.at(-1).el.error",timeout=21)
                assert page.evaluate("playedExamples.at(-1).name!==playedExamples.at(-2).name")
            else:
                if term=="一日":expect(task).to_contain_text("달력에서 가장 흔한 읽기")
                if term=="分":expect(task).to_contain_text("5분을 말할 때")
                field.fill(examples["other"]["reading"])
                tap(submit)
                expect(task.locator("[role=status]")).to_contain_text(examples["other"]["reading"])
                expect(task.locator("[role=status]")).to_contain_text("다시 읽어 보세요")
                expect(get(modal+"[data-recall-next]")).to_have_count(0)
                field.fill(card["reading"])
                tap(submit)
            expect(get(modal+".recall-solved")).to_be_visible()
            assert get("dialog.recall-game[open]").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
            tap(modal+"[data-recall-close]")
            expect(get("dialog.recall-game[open]")).to_have_count(0)
            assert page.evaluate("studyCloudLocal.snapshot()")==before
            return
        raise AssertionError((term, "target absent from game"))

    def question(role, fragment=""):
        if role:
            expect(get(".retry-line")).to_have_text(examples[role]["text"])
            expect(get(".retry-cue")).to_contain_text(examples[role]["ko"])
        else:
            expect(get(".graded-panel .graded-clue")).to_have_text(term)
            expect(get(".retry-cue")).to_contain_text(meaning)
        expect(get(".jp-usage,.jp-audio,[data-graded=example]")).to_have_count(0)
        if not fragment and get(".graded-options").count():
            tap("[data-graded=writing]")
        expect(get("#graded-input")).to_be_editable()
        expect(get("#graded-input")).to_have_value(fragment)
        expect(get(".graded-panel")).not_to_contain_text(examples["other"]["text"])

    def answer(role):
        get("#graded-input").fill(examples[role]["reading"])
        tap("#graded-answer button")
        expect(get(".graded-feedback")).to_be_visible()

    try:
        # Record the URL and the real media element. Keep the player's actual
        # promise, output, duration, errors and the browser's gesture rules.
        page.add_init_script("""{
          window.playedExamples=[];
          const play=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
            playedExamples.push({name:new URL(this.src).pathname.split("/").pop(),el:this});
            return play.call(this);
          };
        }""")
        page.goto(url+"?lang=ja")
        expect(get("#desk-level")).to_be_enabled()
        meaning = page.evaluate("""async term=>{
          const db=studyCloudLocal.snapshot(),p=db.profiles[0],g=GradedVocab;
          if(db.profiles.length!==1 || p.studyLang!=="ja" || studyCloudLocal.ownerKey())
            throw Error("Expected a new anonymous profile");
          if(Object.keys(p.gradedVocab?.runs || {}).length)throw Error("Used context");
          await g.load("ja");
          const entry=g.getEntry("ja/"+term);
          g.select(p,"ja",+entry.band.slice(2));
          p.gradedVocab.cards[entry.id]=[1,Date.now()-1000];
          // One previously studied peer makes the two-card game available
          // after the real review, without another profile import mid-test.
          const peer=g.deck("ja",+entry.band.slice(2)).find(e=>e.id!==entry.id && e.reading);
          p.gradedVocab.cards[peer.id]=[2,Date.now()+7*86400000];
          if(!(await studyCloudLocal.restore(db)).ok)throw Error("Could not set up due date");
          return entry.meaning;
        }""", term)
        page.reload()
        tap(".quick-study [data-graded=due]")
        question(None)
        answer("other")
        expect(get(".jp-usage summary")).to_have_text("내 답은 언제 쓸까요?")
        missed = scores()[0]
        assert missed[0] == 0 and missed[1] > page.evaluate("Date.now()")
        tap(".jp-usage summary")
        play("other")
        tap(".jp-usage summary")
        play("example")

        tap("[data-graded=next]")
        question("retry")
        fragment=examples["retry"]["reading"][:1]
        get("#graded-input").fill(fragment)
        wait_until(page, """([key,id,text])=>{
          const db=JSON.parse(localStorage.getItem(key));
          const runs=db.profiles.find(p=>p.id===db.active).gradedVocab.runs;
          return Object.values(runs).some(r=>r.answerDraft?.id===id && r.answerDraft.text===text);
        }""", arg=[KEY,"ja/"+term,fragment])
        before_reload=scores()
        page.reload()
        question("retry",fragment)
        assert scores()==before_reload
        answer("retry")
        expect(get(".graded-feedback")).to_contain_text("이번엔 읽기")
        play("retry")
        assert scores()[0] == missed
        tap("[data-graded=next]")
        expect(get(".vocab-result h2")).to_contain_text("첫 시도 0 / 1개 정답")
        assert scores()[0] == missed

        # Use the due time assigned by the real scheduler, not a hard-coded interval.
        next_time = datetime.fromtimestamp((missed[1]+2000)/1000, tz=timezone.utc)
        page.clock.set_fixed_time(next_time)
        page.goto(url+"?lang=ja")
        expect(get("#desk-level")).to_be_enabled()
        tap(".quick-study [data-graded=due]")
        question("review")
        answer("review")
        play("review")
        assert page.evaluate("id=>!studyCloudLocal.snapshot().profiles[0].gradedVocab.readingReviews?.[id]", "ja/"+term)
        game_reading()
        assert not errors, errors
        print("READING_EXAMPLE_OK", term, width, "first score, restored retry, due review, 4 examples, free typing", flush=True)
    except Exception:
        print("READING_CHECK_FAILED", term, layout, errors, flush=True)
        raise
    finally:
        ctx.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true", help="Exercise all 19 sets")
    parser.add_argument("--live", action="store_true", help="Read the deployed site with an isolated guest")
    parser.add_argument("--webkit", action="store_true")
    args = parser.parse_args()
    count = 0
    with (nullcontext(LIVE) if args.live else serving()) as base, sync_playwright() as pw:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            accepted_readings(browser, base)
            for n, (term, examples) in enumerate(cases().items()):
                if args.all or term in SAMPLE:
                    exercise(browser, base, term, examples, SIZES[(n+int(args.webkit)) % len(SIZES)])
                    count += 1
        finally:
            browser.close()
    print("READING_CONTEXTS_OK", count, "sets", count*4, "example playbacks + 2 game readings")


if __name__ == "__main__":
    main()
