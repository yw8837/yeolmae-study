"""Exercise timed papers, early submission and the deadline across browser restarts."""
import sys
import json
from collections import deque
from time import perf_counter
from playwright.sync_api import expect, sync_playwright
from browser import wait_until, BROWSER_CHANNEL, KEY, serving


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        page = browser.new_page(viewport={"width": 320, "height": 700})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("dialog", lambda dialog: dialog.accept())
        page.set_default_timeout(10000)
        input_events = deque(maxlen=8)
        probe_prefix = '__paper_answer_input__'

        def observe_input(message):
            try:
                text = message.text
                if text.startswith(probe_prefix):
                    input_events.append(json.loads(text[len(probe_prefix):]))
            except Exception:
                pass

        page.on('console', observe_input)
        # Console events arrive without evaluating an unresponsive page on failure.
        # Capture only control indices and event timing, never answer text or state.
        page.add_init_script("""(() => {
          for (const type of ['pointerdown', 'click']) {
            addEventListener(type, event => {
              try {
                const el = event.target instanceof Element && event.target.closest('[data-answer]');
                if (!el) return;
                const index = Number(el.dataset.answer);
                if (!Number.isInteger(index) || index < 0 || index > 99) return;
                console.debug('__paper_answer_input__' + JSON.stringify({
                  type, index, at_ms: Math.round(performance.now()), trusted: event.isTrusted
                }));
              } catch (_) {}
            }, true);
          }
        })();""")

        def profile():
            return page.evaluate("(key) => JSON.parse(localStorage.getItem(key)).profiles[0]", KEY)

        def action(name):
            return page.locator('[data-action="' + name + '"]:visible').first

        # Exercise the first usable control without waiting for decorative images.
        # Separate a cold document request from the ten-second action deadline.
        page.goto(base, wait_until="domcontentloaded", timeout=30000)
        account=page.locator('[data-go="account"]')
        account.wait_for(state="visible")
        print("PAPERS_ENTRY_MS", round(page.evaluate("performance.now()")), flush=True)
        account.click()
        expect(page.locator('study-account')).to_be_visible()
        page.goto(base + "?lang=ko#papers",wait_until="domcontentloaded",timeout=30000)
        korean_writing = page.locator('[data-production-course="topik"] details').last
        started = perf_counter()
        korean_writing.locator('summary').click()
        expect(korean_writing).to_have_attribute("open", "")
        print("TOPIK_WRITING_OPEN_MS",round((perf_counter()-started)*1000),flush=True)
        korean_writing.locator('[data-production]').first.click()
        writing_context = page.locator('.question-context')
        expect(writing_context).to_be_visible()
        assert len(writing_context.inner_text().strip()) >= 20
        expect(page.locator('.conversation-setting')).to_have_count(0)
        action('finishRun').click()
        expect(page.locator('.page-home')).to_be_visible()
        for lang, course in (("ko", "korean"), ("en", "toeic"), ("ja", "jlpt")):
            page.goto(base + "?lang=" + lang + "#papers")
            expect(page).to_have_title("고급 실전 세트 · 열매스터디")
            start = page.locator(f'[data-paper="A"][data-owner="{course}"]').last
            expect(start).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

        start.click()
        expect(page.get_by_role("timer")).to_be_visible()
        first_run = profile()["run"]
        answers = page.locator('[data-answer]')
        length = len(first_run["queue"])
        assert length == 14
        for step in range(length):
            expect(page.locator(".question-meta")).to_contain_text(f"{step + 1}번째 문제")
            state = profile()["run"]
            q = page.evaluate("""id => MALSSI_COURSES.flatMap(c=>c.levels.flatMap(l=>l.items))
                .find(q=>q.id===id)""", state["queue"][step])
            if q.get("kind") == "listen":
                if q.get("recording"):
                    player = page.locator(".page-quiz audio")
                    expect(player).to_have_attribute("src", "audio/"+q["recording"]+".mp3")
                    player.evaluate("el => el.play()")
                    wait_until(page, "document.querySelector('.page-quiz audio').currentTime > 0")
                else:
                    expect(action("speak")).to_be_visible()
                expect(page.locator("main")).not_to_contain_text(q["audio"])
            idx = state["options"].index(q["options"][0 if step != 1 else 1])
            input_events.clear()
            click_started = perf_counter()
            try:
                answers.nth(idx).click()
            except Exception:
                try:
                    print('PAPER_ANSWER_CLICK_FAILED',
                        {'step': step + 1, 'index': idx,
                         'elapsed_ms': round((perf_counter() - click_started) * 1000),
                         'delivered_events': list(input_events)}, flush=True)
                except Exception:
                    pass
                raise
            expect(action("next")).to_be_visible()
            expect(page.locator(".answer-feedback")).not_to_contain_text(q["explain"])
            if step == 1:
                page.reload()
                expect(action("next")).to_be_visible()
                assert profile()["run"]["deadline"] == first_run["deadline"]
            action("next").click()
        result = page.locator(".result-page")
        expect(result).to_be_visible()
        assert profile()["result"]["score"] == length - 1
        expect(result.locator(".paper-answer")).to_have_count(length)
        expect(result.locator(".correction-list article")).to_have_count(1)
        expect(result.locator(".corrections")).to_contain_text("내 답")
        expect(result.locator(".paper-answer").first).not_to_be_visible()
        saved=profile()
        correction=result.locator(".corrections")
        answer=correction.locator("dd").last.inner_text()
        correction.locator("[data-redo=start]").click()
        correction.get_by_role("button",name=answer,exact=True).click()
        expect(correction).to_contain_text("맞혔어요")
        assert profile()==saved
        result.locator(".all-answers > summary").click()
        result.locator(".paper-answer summary").nth(1).click()
        expect(result.locator(".paper-answer").nth(1)).to_contain_text("내 답")
        snapshot = page.evaluate("studyCloudLocal.snapshot()")
        expect(result.locator(".paper-answer").last).to_contain_text("정답")
        page.locator('[data-go="papers"]:visible').click()
        expect(page.locator('.paper-history')).to_contain_text('14문제 중 13개 정답')
        page.locator('[data-paper="B"][data-owner="jlpt"]').click()
        action("finishRun").click()
        expect(result).to_contain_text("미응답 14개")
        expect(result.locator(".corrections")).to_have_count(0)
        before = profile()["sessions"]
        page.reload()
        expect(result).to_be_visible()
        assert profile()["sessions"] == before
        restored = page.evaluate("s => studyCloudLocal.restore(s)", snapshot)
        assert restored["ok"] and profile()["result"]["paper"] == "A"
        assert profile()["paperHistory"]["jlpt:4:A"]["attempts"] == 1

        page.goto(base + "?lang=ja#papers")
        page.locator('[data-paper="B"][data-owner="jlpt"]').click()
        expect(page.get_by_role("timer")).to_be_visible()
        deadline = profile()["run"]["deadline"]
        action_count = profile()["answered"]
        page.add_init_script(f"Date.now = () => {deadline - 500};")
        page.reload()
        expect(page.get_by_role("timer")).to_contain_text("0:01")
        page.evaluate(f"Date.now = () => {deadline};")
        expect(result).to_contain_text("제한 시간이 끝났어요.")
        state = profile()
        assert state["answered"] == action_count and state["result"]["score"] == 0
        assert state["result"]["unansweredCount"] == 14 and not state["run"]
        assert not errors, errors
        browser.close()
    print("PAPERS_BROWSER_OK", base)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as url:
            verify(url)
