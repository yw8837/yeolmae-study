"""Optional scene games in fresh anonymous contexts; never open learner accounts.

Accepts a local URL, an explicitly supplied live HTTPS URL, or a single HTML path.
Speech calls are observed with the same device-independent stub as graded tests.
"""
import sys
from datetime import datetime, timezone
from pathlib import Path
from time import monotonic
from browser import BROWSER_CHANNEL, ROOT, choose_language, expect, serving, sync_playwright, wait_until


def verify(browser, url):
    failures = []
    (ROOT / "output").mkdir(exist_ok=True)
    for lang, level in [("ko", 0), ("en", 0), ("ja", 4), ("ko", 5)]:
        ctx = browser.new_context(viewport={"width": 360, "height": 780},
                                  reduced_motion="reduce", service_workers="block")
        ctx.add_init_script("""window.sceneSpeech=[];
          const play=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
            this.muted=true;
            const library=window.youngClips || window.youngStarterClips || {};
            const text=Object.keys(library).find(key=>library[key]===this.src);
            if(text) window.sceneSpeech.push({text,lang:'ko-KR',clip:true});
            return play.call(this);
          };
          Object.defineProperty(window,'speechSynthesis',{value:{
            cancel(){},getVoices(){return []},
            speak(u){window.sceneSpeech.push({text:u.text,lang:u.lang})}
          }});""")
        try:
            page = ctx.new_page()
            page.set_default_timeout(7000)
            page.on("pageerror", lambda error: failures.append(str(error)))
            page.on("console", lambda msg: failures.append(msg.text)
                    if msg.type == "error" and "Content Security Policy" in msg.text else None)
            page.clock.set_fixed_time(datetime(2026, 12, 14, 3, tzinfo=timezone.utc))
            start = monotonic()
            page.goto(url, wait_until="domcontentloaded", timeout=30000)
            document_ms = round((monotonic()-start)*1000)
            choose_language(page, lang)
            start = monotonic()
            page.locator("#trial-round [type=submit]").click()
            expect(page.locator(".graded-definition")).to_be_visible(timeout=15000)
            print("SCENE_ENTRY_MS", lang, level, "document", document_ms,
                  "first_card", round((monotonic()-start)*1000), flush=True)
            if level:
                settings = page.locator(".round-settings:not([open]) > summary")
                if settings.count():
                    settings.click()
                page.locator("#graded-level").select_option(str(level))
                page.locator('[data-graded="start"]').click()
                expect(page.locator(".graded-definition")).to_be_visible()
                expect(page.locator("#graded-level")).to_have_value(str(level))

            def round_state():
                return page.evaluate("""() => {const db=studyCloudLocal.snapshot();
                  const p=db.profiles.find(p=>p.id===db.active)||db.profiles[0];
                  return GradedVocab.current(p,p.studyLang)}""")

            previous = round_state()
            page.locator('[data-graded="next"]').click()
            wait_until(page, """previous => {const db=studyCloudLocal.snapshot();
              const p=db.profiles.find(p=>p.id===db.active)||db.profiles[0];
              return JSON.stringify(GradedVocab.current(p,p.studyLang))!==JSON.stringify(previous)}""",
                       arg=previous)
            assert round_state()["taught"] == 1 and round_state()["phase"] == "teach"
            page.evaluate("document.documentElement.dataset.theme='light'")

            def persistence():
                return page.evaluate("""() => ({db:studyCloudLocal.snapshot(),
                  storage:Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))})""")

            before = persistence()
            card_before = page.locator(".graded-definition").inner_text()
            opener = page.locator("[data-recall]").first
            expect(opener).to_be_visible()
            opener.click()
            game = page.locator("dialog.recall-game[open]")
            expect(game).to_be_visible()
            expect(game.locator("[data-recall-id]")).to_be_visible()

            # Preserve an actual partially assembled answer where possible.
            tile = game.locator("[data-piece]:enabled")
            if tile.count():
                ident = game.locator("[data-recall-id]").get_attribute("data-recall-id")
                entry = page.evaluate("id=>GradedVocab.getEntry(id)", ident)
                target = entry.get("reading") or entry["term"]
                parts = tile.all_inner_texts()
                fitting = next((i for i, part in enumerate(parts)
                                if part and target.startswith(part) and len(part) < len(target)
                                and target[len(part):len(part)+1] not in "ゃゅょぁぃぅぇぉャュョァィゥェォ"), None)
                if fitting is not None:
                    tile.nth(fitting).click()
            # The player clears aria-busy on completion and cancellation.
            # Preserve the settled question exactly, including all its choices.
            if lang == "ko" and level == 0:
                expect(game.locator("[data-recall-audio][aria-busy]")).to_have_count(0)
            fragment = game.locator("[data-recall-id]").evaluate("e=>e.outerHTML")

            def unchanged():
                assert persistence() == before, (lang, level, "scene changed study scores or storage")

            def open_scene():
                game.locator("[data-scene-open]").click()
                expect(game.locator("[data-scene-panel]")).to_be_visible()

            def return_to_fragments():
                game.locator("[data-scene-return]").click()
                expect(game.locator("[data-scene-panel]")).to_have_count(0)
                expect(game.locator("[data-recall-id]")).to_be_visible()
                assert game.locator("[data-recall-id]").evaluate("e=>e.outerHTML") == fragment
                unchanged()

            open_scene()
            initial_title = game.locator("[data-scene-title]").inner_text().strip()
            return_to_fragments()
            open_scene()
            panel = game.locator("[data-scene-panel]")

            def layout():
                expect(panel.locator("[data-scene-return]")).to_be_visible()
                for width in [320, 360]:
                    page.set_viewport_size({"width": width, "height": 780})
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (lang, level, width)
                    assert game.evaluate("e=>e.scrollWidth<=e.clientWidth"), (lang, level, width, "dialog")
                    # The section is not a scroll container; its header has a
                    # negative margin within the dialog padding. Measure the
                    # actual horizontal scroll containers above instead.
                    assert game.locator("button:visible").evaluate_all(
                        "bs=>bs.every(b=>b.offsetHeight>=44 && b.offsetWidth>=44)"), (lang, level, width, "targets")
                page.set_viewport_size({"width": 360, "height": 780})

            def screenshot(tag):
                page.evaluate("document.documentElement.dataset.theme='light'")
                page.set_viewport_size({"width": 360, "height": 780})
                game.evaluate("e=>e.scrollTop=0")
                page.screenshot(path=ROOT / "output" / f"scene-{lang}{level}-{tag}.png")

            def choose(ident):
                button = panel.locator("[data-scene-choice]")
                ids = button.evaluate_all("bs=>bs.map(b=>b.dataset.sceneChoice)")
                assert ids.count(ident) == 1, (ident, ids)
                button.nth(ids.index(ident)).click()

            def listen(expected):
                button = panel.locator("[data-scene-listen]")
                expect(button).to_be_visible()
                expect(button).to_be_enabled()
                offset = page.evaluate("sceneSpeech.length")
                button.click()
                wait_until(page, "n=>sceneSpeech.length>n", arg=offset)
                said = page.evaluate("n=>sceneSpeech.slice(n)", offset)
                wanted = {"text": expected, "lang": "ja-JP" if lang == "ja" else "ko-KR"}
                if lang == "ko" and level == 0:
                    wanted["clip"] = True
                assert said == [wanted], said

            seen = []
            for number in range(2):
                expect(panel.locator("[data-scene-choice]")).to_have_count(2)
                expect(panel.locator("[data-scene-solved]")).to_have_count(0)
                choices = panel.locator("[data-scene-choice]").evaluate_all(
                    "bs=>bs.map(b=>b.dataset.sceneChoice)")
                assert len(set(choices)) == 2, choices
                bag = panel.locator("[data-bag-target]")
                if lang == "ko" and level == 0:
                    expect(bag).to_have_count(2)
                    expect(panel.locator(".bag-list .silhouette")).to_have_count(1)
                    expect(panel.locator(".bag-list .waiting")).to_have_text("?")
                    expect(panel.locator(".bag-list .silhouette svg.picnic-picture")).to_be_visible()
                    expect(panel.locator("[data-scene-choice] svg.picnic-picture")).to_have_count(2)
                    targets = bag.evaluate_all("es=>es.map(e=>e.dataset.bagTarget)")
                    assert sorted(targets) == sorted(choices), (targets, choices)
                    identity = tuple(targets)
                    expected_text = page.evaluate("id=>GradedVocab.getEntry(id).term", targets[0])
                    listen(expected_text)
                    correct = targets[0]
                else:
                    title = panel.locator("[data-scene-title]").inner_text().strip()
                    assert title != initial_title, ("scene repeated on the same card", title)
                    data = page.evaluate("""({lang,title,ids}) => {
                      const terms=ids.map(id=>GradedVocab.getEntry(id).term);
                      const matches=(window.RecallScenes[lang]||[]).flatMap(pair=>
                        pair.slice(2).filter(s=>s[0]===title && terms.includes(pair[0]) && terms.includes(pair[1]))
                          .map(scene=>({scene,answer:pair[scene[3]]})));
                      if(matches.length!==1) throw Error('Scene answer is not unique: '+title);
                      const found=matches[0];return {...found,id:ids[terms.indexOf(found.answer)]};
                    }""", {"lang": lang, "title": title, "ids": choices})
                    identity = title
                    correct = data["id"]
                assert identity not in seen, ("repeated scene", identity)
                seen.append(identity)
                layout()
                if number == 0:
                    screenshot("ask")

                choose(next(ident for ident in choices if ident != correct))
                status = panel.locator("[role=status]").last
                expect(status).to_be_visible()
                assert status.inner_text().strip(), "wrong answer had no feedback"
                expect(panel.locator("[data-scene-solved]")).to_have_count(0)
                assert panel.locator("[data-scene-choice]:enabled").count() >= 1
                unchanged()
                choose(correct)
                if lang == "ko" and level == 0:
                    expect(panel.locator("[data-scene-solved]")).to_have_count(0)
                    expect(panel.locator(".bag-list .waiting")).to_have_count(0)
                    expect(panel.locator(".bag-list .packed")).to_have_count(1)
                    listen(page.evaluate("id=>GradedVocab.getEntry(id).term", targets[1]))
                    expect(panel.locator(".bag-list .silhouette svg.picnic-picture")).to_be_visible()
                    choose(targets[1])
                    expect(panel.locator(".bag-full svg.picnic-picture")).to_have_count(2)
                expect(panel.locator("[data-scene-solved]")).to_be_visible()
                if lang == "ja":
                    listen(data["scene"][2].replace("＿", data["answer"]))
                layout()
                unchanged()
                if number == 0:
                    screenshot("win")
                    expect(panel.locator("[data-scene-more]")).to_be_visible()
                    panel.locator("[data-scene-more]").click()
                else:
                    expect(panel.locator("[data-scene-more]")).to_have_count(0)

            return_to_fragments()
            page.keyboard.press("Escape")
            expect(game).to_have_count(0)
            expect(opener).to_be_focused()
            assert page.locator(".graded-definition").inner_text() == card_before
            unchanged()
            # Escape must also close the modal directly from a scene question.
            opener.click()
            open_scene()
            page.keyboard.press("Escape")
            expect(game).to_have_count(0)
            expect(opener).to_be_focused()
            assert page.locator(".graded-definition").inner_text() == card_before
            unchanged()
            print("RECALL_SCENES_CASE_OK", lang, level, flush=True)
        finally:
            ctx.close()
    assert not failures, failures
    print("RECALL_SCENES_OK 4 anonymous cases, two distinct scenes, retry, listen calls, exact return, unchanged scores/storage, 320/360px")


if __name__ == "__main__":
    with serving() as local, sync_playwright() as pw:
        target = sys.argv[1] if len(sys.argv) > 1 else local
        if "://" not in target:
            target = Path(target).resolve().as_uri()
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            verify(browser, target)
        finally:
            browser.close()
