"""Exercise two disposable devices with a local provider. No live sign-in."""
import argparse
from datetime import datetime, timedelta, timezone
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests"))
from browser import BROWSER_CHANNEL, choose_language, expect, serving, sync_playwright, wait_until


def device(browser, url, instant):
    page = browser.new_page(viewport={"width": 360, "height": 740}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce", service_workers="block")
    page.on("dialog", lambda dialog: dialog.accept())
    page.add_init_script("if(window.speechSynthesis) speechSynthesis.speak=()=>{}")
    page.clock.set_fixed_time(instant)
    page.goto(url)
    return page


def solve(page):
    page.locator(".graded-options, #graded-input").first.wait_for()
    key, answer = page.evaluate("""() => {
      const p=studyCloudLocal.snapshot().profiles[0], a=GradedVocab, run=a.current(p,"ja");
      const word=a.entryFor(run);
      return [word.id, word.reading || word.term];
    }""")
    if page.locator("#graded-input").count():
        page.locator("#graded-input").fill(answer)
        page.locator("#graded-answer button").tap()
    else:
        page.locator(f'.graded-options [data-value="{key}"]').tap()
    page.locator('[data-graded="next"]').tap()


def collect_hearing_and_postcard(page):
    """Finish real UI exercises before moving to a separate guest browser."""
    f = page.locator
    f("[data-listen-start=shelf]").tap()
    f("[data-ear=scene]").first.tap()
    for index in range(3):
        if index == 0:
            f("[data-ear=type]").tap()
        line = page.evaluate("i=>ListeningScenes.ja[0][0].lines[i].parts.join('')", index)
        f("#ear-input").fill(line if index else "あ")
        expect(f("[data-ear=check]")).to_be_enabled(timeout=15000)
        f("[data-ear=check]").tap()
        f("[data-ear=next]").tap()
    expect(f(".ear-cheer h2")).to_contain_text("2 / 3")
    pin = f("[data-ear=pin]").first
    pin.tap()
    expect(pin).to_have_attribute("aria-pressed", "true")
    page.keyboard.press("Escape")
    f("[data-listen-start=shelf]").tap()
    f("[data-ear=format][data-mode=story]").tap()
    f("[data-ear=story]").first.tap()
    choices = f("[data-ear=story-pick]")
    expect(choices).to_have_count(3)
    labels = choices.evaluate_all("bs=>bs.map(b=>b.getAttribute('aria-label'))")
    answers = page.evaluate("ListeningScenes.ja[0][0].question.choices")
    choices.nth(labels.index(answers[1])).tap()
    expect(f("[data-ear=story-submit]")).to_be_enabled(timeout=32000)
    f("[data-ear=story-submit]").tap()
    expect(f(".meaning-evidence")).to_be_visible()
    page.keyboard.press("Escape")
    f("[data-listen-start=shelf]").tap()
    f("[data-ear=counter]").tap()
    f("[data-ear=order-start]").tap()
    expect(f("[data-ear=order-pick]").first).to_be_enabled(timeout=20000)
    f("[data-ear=order-pick]").first.tap()
    f("[data-ear=order-next]").tap()
    f("[data-ear=order-read]").tap()
    expect(f(".counter-line")).to_be_visible()
    page.keyboard.press("Escape")
    f("[data-postcard]").tap()
    for index in range(3):
        expect(f(".postal-board")).to_be_visible()
        spot = page.evaluate("""()=>{
          const scene=Number(document.querySelector('.postal-board').className.match(/scene-([0-9]+)/)[1]);
          const term=document.querySelector('.postal-target b').textContent;
          return PostcardDeck.cards[scene].items.findIndex(card=>card.ja.term===term);
        }""")
        assert spot>=0
        if not index:
            f(f"[data-spot='{(spot+1)%4}']").tap()
            expect(f(".post-spot.missed")).to_have_count(1)
        f(f"[data-spot='{spot}']").tap()
        f("[data-next]").tap()
    expect(f(".postal-result")).to_be_visible()
    page.keyboard.press("Escape")
    profile = page.evaluate("studyCloudLocal.snapshot().profiles[0]")
    assert profile["listenPractice"]["phrases-ja0"]["last"]["hits"] == 2
    assert profile["listenPins"]["phrases-ja0"]["id"] == "phrase-ja0-00"
    assert profile["storyChecks"]["ja0-0"]["pick"] == 1
    assert profile["storyChecks"]["ja0-0"]["slot"] == labels.index(answers[0])
    assert profile["counterDays"]["ja0"]["picks"] == [0]
    assert profile["counterDays"]["ja0"]["read"]
    assert len(profile["postcardRecall"]["ja"]) == 1
    assert len(profile["postcards"]["ja"]) == 1


def login(page):
    page.locator(".lobby-login").tap()
    page.locator(".login-kakao").tap()
    page.locator("#accept").tap()
    expect(page.locator(".account-study")).to_be_visible()


def check(browser, url):
    first = datetime(2026, 12, 15, 1, tzinfo=timezone.utc)
    next_day = first + timedelta(days=1, minutes=2)
    data = "studyCloudLocal.snapshot().profiles[0].gradedVocab"
    page = device(browser, url, first)
    choose_language(page, "ja")
    page.locator("#trial-round [type=submit]").tap()
    for _ in range(5):
        page.locator('[data-graded="next"]').tap()
    for _ in range(5):
        solve(page)
    expect(page.locator(".round-return")).to_contain_text("내일")
    page.locator(".wordmark").tap()
    expect(page.locator(".word-basket b")).to_have_text("0개")
    page.clock.set_fixed_time(next_day)
    page.reload()
    page.locator("[data-graded=due]").tap()
    for _ in range(5):
        solve(page)
    expect(page.locator(".memory-win")).to_contain_text("5개")
    page.locator(".wordmark").tap()
    expect(page.locator(".word-basket b")).to_have_text("5개")
    saved = page.evaluate(data)
    assert len(saved["memory"]) == 5 and all(row[5] == 1 for row in saved["memory"].values())
    choose_language(page, "en")
    expect(page.locator(".word-basket")).to_have_count(0)
    choose_language(page, "ja")
    page.evaluate("window.scrollTo(0,0)")
    (ROOT / "output").mkdir(exist_ok=True)
    page.screenshot(path=ROOT / "output" / "profile-recall-360.png")
    collect_hearing_and_postcard(page)
    assert page.evaluate(data) == saved
    # A partial sentence set, a revealed hint and a pending draft use the
    # same account payload but must leave the graded review history untouched.
    notebook = "studyCloudLocal.snapshot().profiles[0]"
    page.locator('[data-notebook-link]').tap()
    page.locator("#word-level").select_option("1")
    for _ in range(5):
        page.locator("[data-unknown]").tap()
        page.locator("[data-action=nextWord]").tap()
    page.locator(".voca-report summary").tap()
    pin=page.locator("[data-word-pin]").nth(3)
    pin.tap()
    expect(pin).to_have_attribute("aria-pressed","true")
    chosen=pin.get_attribute("data-word-pin")
    page.locator("#word-level").select_option("0")
    expect(page.locator("[data-word-study] h2")).to_have_text("水")
    page.locator("[data-word-round=remember]").tap()
    page.locator("[data-word-round=cover]").tap()
    page.locator('[data-unknown]').tap()
    page.locator('[data-action=nextWord]').tap()
    page.locator('[data-word-round=letter]').tap()
    expect(page.locator(".voca-help [role=status]")).to_be_visible()
    page.locator("[data-kana-open]").tap()
    page.locator('[data-kana="ほ"]').tap()
    expect(page.locator(".kana-board output")).to_have_text("ほ")
    page.locator("[data-kana-close]").tap()
    wait_until(page,notebook+".wordDraft?.text==='ほ'")
    partial = page.evaluate(notebook)
    assert partial["wordRounds"]["ja0"]["rows"][0]["first"]=="seen"
    assert partial["wordRounds"]["ja1"]["pin"]["id"]==chosen
    page.locator(".wordmark").tap()
    login(page)
    assert page.evaluate(data) == saved
    page.locator('[data-account="save"]').tap()
    expect(page.locator("study-account [role=status]")).to_have_text("진도를 계정에 저장했어요.")
    page.context.close()

    page = device(browser, url, next_day + timedelta(minutes=1))
    login(page)
    page.locator('[data-account="restore"]').tap()
    expect(page.locator("study-account [role=status]")).to_have_text("계정의 진도를 불러왔어요.")
    page.reload()
    expect(page.locator(".account-study")).to_contain_text("일본어")
    page.locator(".wordmark").tap()
    expect(page.locator(".word-basket b")).to_have_text("5개")
    assert page.evaluate(data) == saved
    restored = page.evaluate(notebook)
    for name in ("wordRounds","wordDraft","wordMemory","wordPrefs","listenPractice","listenPins","storyChecks","counterDays","postcards","postcardRecall"):
        assert restored[name] == partial[name], name
    page.locator("[data-listen-start=shelf]").tap()
    page.locator("[data-ear=counter]").tap()
    expect(page.locator("[data-ear=order-start]")).to_contain_text("2번째")
    page.locator("[data-ear=order-start]").tap()
    expect(page.locator(".counter-line")).to_have_text("お水をください。")
    page.locator("[data-ear=order-pick]").first.tap()
    expect(page.locator("[data-ear=order-next]")).to_be_visible()
    assert page.evaluate(notebook)["counterDays"]["ja0"]["picks"] == [0,-1]
    page.keyboard.press("Escape")
    assert page.evaluate(data) == saved
    page.locator("#trial-round [data-notebook-link]").tap()
    expect(page.locator("#word-input")).to_have_value("ほ")
    expect(page.locator(".voca-help [role=status]")).to_contain_text("ほ")
    page.locator("#word-level").select_option("1")
    page.locator(".voca-report summary").tap()
    expect(page.locator("[data-word-pin]").nth(3)).to_have_attribute("aria-pressed","true")
    page.clock.set_fixed_time(next_day+timedelta(days=1))
    page.reload()
    expect(page.locator("#word-answer")).to_have_attribute("data-id",chosen)
    page.context.close()
    print("ACCOUNT_COUNTER_RESUME_OK first selection and transcript restored without hearing credit")
    print("ACCOUNT_LISTEN_AND_POSTCARD_RESTORED_OK")
    print("ACCOUNT_FSRS_SAVED_RESTORED_OK")
    print("ACCOUNT_WORD_ROUND_RESTORED_OK pin, first results, hint, draft and next-day order on a second device")


def check_all_grades(browser, url):
    """A single local learner, with history for every selectable level and no course answers."""
    assert url.startswith("http://127.0.0.1:")
    start = datetime(2026, 12, 27, 1, tzinfo=timezone.utc)
    page = device(browser, url, start)
    choose_language(page, "ja")
    page.set_default_timeout(25000)
    levels, terms = page.evaluate("""async ()=>{
        const s=studyCloudLocal.snapshot(),p=s.profiles[0],a=GradedVocab;
        if(s.profiles.length!==1 || studyCloudLocal.ownerKey())throw Error("Local guest required");
        const v={version:1,levels:{ko:0,en:0,ja:4},runs:{},cards:{},memory:{}};
        let i=0, levels=0, seed=642843;
        const value=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        for(const lang of ["ko","en","ja"]){
          await a.load(lang);
          for(const level of a.labels[lang].keys()){
            levels++;
            for(const {id} of a.deck(lang,level)){
              if(Object.hasOwn(v.cards,id))throw Error("Duplicate in "+lang+level);
              const last=Date.now()-Math.floor(value()*20*86400000);
              const reps=3+Math.floor(value()*16), lapses=Math.floor(value()*3);
              v.cards[id]=[1+i%3,last+(1+Math.floor(value()*27))*86400000];
              v.memory[id]=[last,+(0.15+value()*16).toFixed(6),+(1+value()*8).toFixed(6),reps,lapses,i%2];
              i++;
            }
          }
        }
        if(!a.valid(v))throw Error("Invalid history");
        p.gradedVocab=v;
        if(!(await studyCloudLocal.restore(s)).ok)throw Error("Local save failed");
        return [levels,i];
    }""")
    key = "studyCloudLocal.snapshot().profiles[0].gradedVocab"
    assert levels == 33 and terms == page.evaluate(f"Object.keys({key}.memory).length")
    serialized = f"JSON.stringify({key})"
    expected = page.evaluate(serialized)
    page.reload()
    expect(page.locator(".lobby-login")).to_be_visible(timeout=20000)
    login(page)
    assert page.evaluate(serialized) == expected
    with page.expect_response(lambda r: r.url == url+"api/progress" and r.request.method == "PUT") as saved:
        page.locator('[data-account="save"]').tap()
    expect(page.locator("study-account [role=status]")).to_have_text("진도를 계정에 저장했어요.", timeout=25000)
    request = int(saved.value.headers["x-test-request-bytes"])
    stored = int(saved.value.headers["x-test-stored-bytes"])
    assert 0 < stored <= 1900000 and stored < request <= 8*1024*1024
    page.context.close()

    page = device(browser, url, start+timedelta(days=1))
    page.set_default_timeout(25000)
    login(page)
    page.locator('[data-account="restore"]').tap()
    expect(page.locator("study-account [role=status]")).to_have_text("계정의 진도를 불러왔어요.", timeout=25000)
    page.reload()
    expect(page.locator(".account-study")).to_contain_text("일본어", timeout=25000)
    assert page.evaluate(serialized) == expected, "A card or review date changed during transfer"
    page.locator(".wordmark").tap()
    page.locator("#trial-round .primary").tap()
    expect(page.locator(".graded-phase-ask")).to_be_visible(timeout=25000)
    assert page.evaluate(key+".runs.ja4.size") == 5
    page.context.close()
    print("ACCOUNT_ALL_GRADES_OK", levels, "levels", terms, "words",
          request, "request bytes", stored, "gzip bytes in SQLite, N1 reopened")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all-grades", action="store_true", help="Store and restore every level in two fresh sessions")
    full = parser.parse_args().all_grades
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        cmd = ["node", "tests/account-worker.mjs", "--browser", base]
        if full:
            cmd.append("--measure")
        with subprocess.Popen(cmd, cwd=ROOT, stdout=subprocess.PIPE, text=True) as server:
            try:
                run = check_all_grades if full else check
                run(browser, f"http://127.0.0.1:{int(server.stdout.readline())}/")
            finally:
                server.terminate()
                browser.close()
