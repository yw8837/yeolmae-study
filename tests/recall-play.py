"""Optional memory play in disposable profiles; never use an existing learner's records."""
import sys
from time import monotonic
from datetime import datetime, timezone
from browser import verify_korean_picture_clip, BROWSER_CHANNEL, ROOT, choose_language, expect, serving, sync_playwright, wait_until

SIZES = [(320, 568), (360, 800), (568, 320), (667, 375), (768, 1024), (1280, 800)]


def verify(browser, url):
    failures = []
    (ROOT / "output").mkdir(exist_ok=True)
    for lang, level in [("ko", 0), ("en", 0), ("ja", 0), ("ja", 4)]:
        ctx = browser.new_context(viewport={"width": 360, "height": 800},
                                  reduced_motion="reduce", service_workers="block")
        page = ctx.new_page()
        page.add_init_script("if (window.speechSynthesis) speechSynthesis.speak=()=>{}")
        page.set_default_timeout(7000)
        if url.startswith("https://"):
            page.set_default_navigation_timeout(30000)
        page.on("pageerror", lambda error: failures.append(str(error)))
        page.on("console", lambda msg: failures.append(msg.text)
                if msg.type == "error" and "Content Security Policy" in msg.text else None)
        page.clock.set_fixed_time(datetime(2026, 12, 14, 3, tzinfo=timezone.utc))
        page.goto(url, wait_until="domcontentloaded")
        choose_language(page, lang)
        started = monotonic()
        page.locator("#trial-round [type=submit]").click()
        # Include the first vocabulary download, as in recall-scenes.py.
        expect(page.locator(".graded-definition")).to_be_visible(timeout=15000)
        print("RECALL_FIRST_CARD_MS", lang, level, round((monotonic()-started)*1000), flush=True)
        if level:
            settings = page.locator(".round-settings:not([open]) > summary")
            if settings.count():
                settings.click()
            page.locator("#graded-level").select_option(str(level))
            page.locator('[data-graded="start"]').click()
            expect(page.locator(".graded-definition")).to_be_visible()
            expect(page.locator("#graded-level")).to_have_value(str(level))

        def snapshot():
            return page.evaluate("studyCloudLocal.snapshot()")

        def round_state():
            return page.evaluate("""() => {const db=studyCloudLocal.snapshot();
              const p=db.profiles.find(p=>p.id===db.active)||db.profiles[0];
              return GradedVocab.current(p,p.studyLang)}""")

        def graded_next():
            previous = round_state()
            assert previous and previous["phase"] in ("teach","feedback"), previous
            page.locator('[data-graded="next"]').click()
            wait_until(page, """previous => {const db=studyCloudLocal.snapshot();
              const p=db.profiles.find(p=>p.id===db.active)||db.profiles[0];
              return JSON.stringify(GradedVocab.current(p,p.studyLang))!==JSON.stringify(previous)}""",
                       arg=previous)

        def entry_screenshot(tag):
            page.set_viewport_size({"width": 360, "height": 800})
            page.locator("[data-recall]").first.scroll_into_view_if_needed()
            page.screenshot(path=ROOT / "output" / f"play-{lang}{level}-{tag}.png")

        game = page.locator("dialog.recall-game[open]")

        def launch():
            button = page.locator("[data-recall]").first
            expect(button).to_be_visible()
            button.focus()
            page.keyboard.press("Enter")
            expect(game).to_be_visible()
            return button

        def layout(tag):
            for theme in ["light", "dark"]:
                page.evaluate("theme=>document.documentElement.dataset.theme=theme", theme)
                for width, height in SIZES:
                    page.set_viewport_size({"width": width, "height": height})
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (tag, theme, width)
                    assert game.evaluate("e=>e.scrollWidth<=e.clientWidth"), (tag, theme, width)
                    assert game.locator("button:visible").evaluate_all(
                        "bs=>bs.every(b=>b.offsetHeight>=44 && b.offsetWidth>=44)"), (tag, theme, width)
                    if height<400:
                        # A dialog can fit horizontally and still hide all the playable tiles.
                        clipped=game.evaluate("""d=>{
                            d.scrollTop=0;
                            const box=d.getBoundingClientRect();
                            return [...d.querySelectorAll(".recall-tiles button,.recall-pictures button,.recall-actions [data-recall-continue],.recall-actions [data-recall-retry]")].filter(b=>{
                                const a=b.getBoundingClientRect();
                                return a.height && (a.top<box.top-1 || a.bottom>box.bottom+1 ||
                                  !b.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2)));
                            }).map(b=>b.textContent);
                        }""")
                        assert not clipped,(tag,theme,width,clipped)
            page.set_viewport_size({"width": 360, "height": 800})
            page.screenshot(path=ROOT / "output" / f"play-{tag}.png")
            page.evaluate("document.documentElement.dataset.theme='light'")

        def include_hints(expected):
            if lang=="ko":return
            include=game.locator("[data-recall-include]")
            expect(include).not_to_be_checked()
            expect(game.locator("[data-recall-retry]")).to_have_text("틀린 1개만 다시")
            include.check()
            expect(game.locator("[data-recall-retry]")).to_have_text(f"선택한 {expected}개 다시")

        last_picture_positions={}
        def finish_game(*, wrong=False, hint=False):
            seen, missed = [], []
            while not game.locator("[data-recall-summary]").count():
                stage = game.locator("[data-recall-id]")
                expect(stage).to_be_visible()
                ident = stage.get_attribute("data-recall-id")
                assert ident not in seen, ("repeated question", ident, seen)
                seen.append(ident)
                card = page.evaluate("id=>GradedVocab.getEntry(id)", ident)
                pictures = game.locator("[data-picture-id]")
                if pictures.count():
                    if game.locator(".shadow-question").count():
                        ids=pictures.evaluate_all("bs=>bs.map(b=>b.dataset.pictureId)")
                        assert len(ids)==len(set(ids))==3
                        assert ids.index(ident)!=last_picture_positions.get(ident), "Same picture position on the retry"
                        last_picture_positions[ident]=ids.index(ident)
                    expect(game.locator("[data-recall-audio]")).to_be_visible()
                    game.locator("[data-recall-audio]").click()
                    # Layout checks use a silent voice stub. Choose the explicit
                    # visual route rather than claiming independent listening.
                    if game.locator("[data-recall-picture-hint]").count():
                        game.locator("[data-recall-picture-hint]").click()
                    expect(game.locator(".recall-picture-cue")).to_be_visible()
                    expect(game.locator("[data-recall-picture-hint]")).to_have_count(0)
                    if wrong and len(seen) == 1:
                        bad = next(i for i, value in enumerate(pictures.evaluate_all(
                            "bs=>bs.map(b=>b.dataset.pictureId)")) if value != ident)
                        pictures.nth(bad).click()
                        expect(stage).to_have_attribute("data-recall-id", ident)
                        expect(game.locator("[data-recall-next]")).to_have_count(0)
                        missed.append(ident)
                    pictures.evaluate_all("(bs,id)=>bs.find(b=>b.dataset.pictureId===id).click()", ident)
                else:
                    target = (card.get("reading") or card["term"]) if lang == "ja" else card["term"]
                    field = game.locator(".recall-form input")
                    if field.count():
                        if wrong and len(seen) == 1:
                            field.fill(target + "x")
                            field.press("Enter")
                            expect(game.locator("[role=status]")).to_contain_text("한 번 더")
                            expect(game.locator("[data-recall-next]")).to_have_count(0)
                            missed.append(ident)
                        if hint and len(seen) == 2:
                            field.fill("")
                            game.locator("[data-hint]").click()
                            expect(field).to_have_value("")
                            assert game.locator(".recall-slots").inner_text().strip()
                            expect(game.locator("[data-recall-next]")).to_have_count(0)
                            missed.append(ident)
                        field.fill(target)
                        field.press("Enter")
                        expect(game.locator("[data-recall-next]")).to_be_visible()
                        game.locator("[data-recall-next]").click()
                        continue
                    remaining = target
                    if hint and len(seen) == 1:
                        pieces_before = game.locator("[data-piece]:enabled").all_inner_texts()
                        game.locator("[data-hint]").click()
                        assert game.locator("[data-piece]:enabled").all_inner_texts() == pieces_before
                        expect(game.locator("[data-piece].guided")).to_have_count(1)
                        assert not game.locator(".recall-slots").inner_text().strip()
                        expect(game.locator("[data-recall-next]")).to_have_count(0)
                        missed.append(ident)
                    if lang in ("ja", "en") and wrong and len(seen) == 3:
                        game.locator("[data-recall-audio]").click()
                        expect(game.locator("[data-recall-next]")).to_have_count(0)
                        expect(game.locator("[role=status]")).to_contain_text("읽는 소리",timeout=12000)
                        missed.append(ident)
                    if wrong and len(seen) == (2 if hint else 1):
                        pieces = game.locator("[data-piece]:enabled")
                        labels = pieces.all_inner_texts()
                        bad = next((i for i, label in enumerate(labels)
                                    if label and not remaining.startswith(label)), None)
                        assert bad is not None, ("no distractor", ident, labels)
                        pieces.nth(bad).click()
                        expect(stage).to_have_attribute("data-recall-id", ident)
                        expect(game.locator("[data-recall-next]")).to_have_count(0)
                        missed.append(ident)
                    for piece_index in range(len(target) + 1):
                        if game.locator("[data-recall-next]").count():
                            break
                        labels = game.locator("[data-piece]:enabled").all_inner_texts()
                        # 趣旨 is しゅ + し. The standalone し belongs at the end.
                        fitting = next((i for i, label in enumerate(labels)
                                        if label and remaining.startswith(label) and
                                        remaining[len(label):len(label)+1] not in
                                        list("ゃゅょぁぃぅぇぉャュョァィゥェォ")), None)
                        assert fitting is not None, (ident, remaining, labels)
                        part = labels[fitting]
                        game.locator("[data-piece]:enabled").nth(fitting).click()
                        remaining = remaining[len(part):]
                        if piece_index==0 and remaining and hint:
                            state="els=>els.map(b=>[b.textContent,b.disabled])"
                            tiles=game.locator("[data-piece]")
                            sequence=tiles.evaluate_all(state)
                            saved=game.locator(".recall-slots b").all_inner_texts()
                            assert saved[0]==part
                            game.locator("[data-switch]").click()
                            if len(seen)>1:
                                expect(game.locator(".recall-form input")).to_have_value("")
                                assert not any(game.locator(".recall-slots b").all_inner_texts())
                            game.locator("[data-switch]").click()
                            assert tiles.evaluate_all(state)==sequence
                            assert game.locator(".recall-slots b").all_inner_texts()==saved
                            assert game.locator("[data-piece].guided").count()==0
                    assert not remaining, (ident, remaining)
                    if lang=="en":
                        ipa=page.evaluate("card=>Spelling.pronunciation(card.term,card.meaning)",card)
                        assert ipa,ident
                        expect(game.locator(".recall-solved .us-ipa")).to_have_text("/"+ipa+"/")
                expect(game.locator("[data-recall-next]")).to_be_visible()
                game.locator("[data-recall-next]").click()
            expect(game.locator("[data-recall-summary]")).to_be_visible()
            return seen, missed

        # The optional activity is absent before two words have been introduced.
        expect(page.locator("[data-recall]")).to_have_count(0)
        graded_next()
        before = snapshot()
        second = round_state()
        assert second["taught"] == 1 and second["phase"] == "teach"
        expect(page.locator(".teach-actions [data-recall] small")).to_have_text("방금 본 2개만")
        entry_screenshot("entry")
        opener = launch()
        # Reopen before the browser delivers the previous dialog's close event.
        # Wait for that event before checking focus and progress.
        game.evaluate("""dialog => new Promise(resolve => {
          dialog.addEventListener("close", () => resolve(), {once:true});
          dialog.querySelector("[data-recall-close]").click();
          document.querySelector("[data-recall]").click();
        })""")
        expect(game).to_have_count(1)
        expect(game.locator("[data-recall-id]")).to_be_visible()
        assert game.evaluate("dialog => dialog.contains(document.activeElement)")
        assert snapshot() == before
        layout(f"{lang}{level}")
        page.keyboard.press("Escape")
        expect(game).to_have_count(0)
        expect(opener).to_be_focused()
        assert snapshot() == before
        # A request that produced no sound is not a hint. Neither is a late
        # callback after the learner has changed the input mode.
        if lang=="en" and level==0:
            launch()
            page.evaluate("""()=>{
              const clip=hangulAudio.play, tts=window.speechSynthesis, device=tts?.speak;
              window.hintTest={calls:[],restore(){
                hangulAudio.play=clip;
                if(tts)tts.speak=device;
              }};
              hangulAudio.play=(button,lang,text,options)=>{
                hintTest.calls.push(options);
                if(hintTest.calls.length===1)options.failed();
                return true;
              };
              if(tts)tts.speak=()=>{throw Error("No voice");};
            }""")
            try:
                sound=game.locator("[data-recall-audio]")
                sound.click()
                assert page.evaluate("hintTest.calls.length")==1
                expect(game.locator("[role=status]")).to_contain_text("재생하지 못했어요")
                sound.click()
                assert page.evaluate("hintTest.calls.length")==2
                game.locator("[data-switch]").click()
                page.evaluate("hintTest.calls[1].started();hintTest.calls[1].ended()")
                expect(game.locator("[role=status]")).to_have_text("")
                passed,_=finish_game()
                assert len(passed)==2
                expect(game.locator("[data-recall-retry]")).to_have_count(0)
                expect(game.locator("[data-recall-summary] h3")).to_have_text("모두 한 번에 맞혔어요!")
                assert snapshot()==before
            finally:
                page.evaluate("hintTest.restore()")
            page.keyboard.press("Escape")
            expect(game).to_have_count(0)
        launch()
        if lang != "ko":
            game.locator("[data-switch]").click()
            expect(game.locator(".recall-form input")).to_be_visible()
            expect(game.locator("[data-piece]")).to_have_count(0)
            field=game.locator(".recall-form input")
            draft="いき · A<em> · ㄱ "
            field.fill(draft)
            game.locator("[data-hint]").click()
            clue=game.locator(".recall-slots b").all_inner_texts()
            assert clue[0]
            pieces=game.locator("[data-piece]")
            game.locator("[data-switch]").click()
            order=pieces.all_inner_texts()
            assert not game.locator(".recall-slots").inner_text().strip()
            game.locator("[data-switch]").click()
            expect(field).to_have_value(draft)
            assert game.locator(".recall-slots b").all_inner_texts()==clue
            assert not game.locator(".recall-form em").count()
            assert snapshot()==before
            previous_size=page.viewport_size
            field.focus()
            page.set_viewport_size({"width":320,"height":282})
            wait_until(page, """()=>{
              const fields=document.querySelectorAll(".recall-form input,.recall-form button");
              return document.documentElement.classList.contains("study-input-short") &&
                fields.length===2 && Array.from(fields).every(field=>{
                  const r=field.getBoundingClientRect();
                  return r.top>=0 && r.bottom<=innerHeight && r.height>=44 &&
                    field.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                });
            }""")
            page.set_viewport_size(previous_size)
            game.locator("[data-switch]").click()
            expect(game.locator(".recall-form")).to_have_count(0)
            expect(pieces.first).to_be_visible()
            assert pieces.all_inner_texts()==order
            assert not game.locator(".recall-slots").inner_text().strip()
        seen, missed = finish_game(wrong=True, hint=lang != "ko")
        include_hints(len(missed))
        assert set(seen) == set(second["fresh"][:2]), seen
        assert missed
        expect(game.locator("[data-recall-retry]")).to_be_visible()
        expect(game.locator("[data-scene-open]")).to_have_count(0)
        game.locator("[data-recall-retry]").click()
        retried, _ = finish_game()
        assert set(retried) == set(missed), (retried, missed)
        expect(game.locator("[data-recall-retry]")).to_have_count(0)
        assert snapshot() == before
        # Once the missed words are resolved, returning from the optional
        # situation must restore this summary rather than restart a round.
        game.locator("[data-recall-summary] [data-scene-open]").click()
        game.locator("[data-scene-choice]").first.click()
        game.locator("[data-scene-return]").click()
        expect(game.locator("[data-recall-summary]")).to_be_visible()
        assert snapshot() == before
        game.locator("[data-recall-continue]").click()
        expect(game).to_have_count(0)
        expect(page.locator(".graded-definition")).to_be_visible()
        wait_until(page, """() => {const db=studyCloudLocal.snapshot(),p=db.profiles[0];
          return GradedVocab.current(p,p.studyLang)?.taught===2}""")

        # Finish the real graded round using only normal study actions.
        while round_state()["phase"] == "teach":
            graded_next()
        n = round_state()["size"]
        for _ in range(n):
            ident = round_state()["queue"][round_state()["pos"]]
            page.locator(f'[data-graded="answer"][data-value="{ident}"]').click()
            expect(page.locator(".graded-feedback")).to_be_visible()
            graded_next()
        assert round_state()["phase"] == "done"
        expect(page.locator("[data-harvest]")).to_be_visible()
        before = snapshot()
        completed = round_state()
        entry_screenshot("result")
        launch()
        seen, missed = finish_game(wrong=True, hint=lang != "ko")
        include_hints(len(missed))
        assert set(seen) == set(completed["queue"][:n]), seen
        assert set(missed) < set(seen), (missed, seen)
        game.locator("[data-recall-retry]").click()
        retried, _ = finish_game()
        assert set(retried) == set(missed), (retried, missed)
        expect(game.locator("[data-recall-retry]")).to_have_count(0)
        game.locator("[data-recall-again]").click()
        if lang != "ko":
            expect(game.locator(".recall-form input")).to_be_visible()
        replayed, typed_missed = finish_game(wrong=lang != "ko", hint=lang != "ko")
        assert set(replayed) == set(seen)
        if lang != "ko":
            assert len(typed_missed) == 2
            expect(game.locator("[data-recall-include]")).not_to_be_checked()
            expect(game.locator("[data-recall-retry]")).to_have_text("틀린 1개만 다시")
            game.locator("[data-recall-retry]").click()
            typed_retried, _ = finish_game()
            assert typed_retried == [typed_missed[0]], "A hint-only answer should be opt-in"
            expect(game.locator("[data-recall-retry]")).to_have_count(0)
            assert snapshot() == before
            game.locator("[data-recall-again]").click()
            expect(game.locator("[data-piece]").first).to_be_visible()
            tiled_again, _ = finish_game()
            assert set(tiled_again) == set(seen)
        expect(game.locator("[data-recall-retry]")).to_have_count(0)
        layout(f"{lang}{level}-summary")
        assert snapshot() == before
        game.locator("[data-recall-continue]").click()
        expect(game).to_have_count(0)
        expect(page.locator(".graded-definition")).to_be_visible()
        wait_until(page, """() => {const db=studyCloudLocal.snapshot(),p=db.profiles[0];
          return GradedVocab.current(p,p.studyLang)?.phase==='teach'}""")
        assert snapshot()["profiles"][0]["answered"] == before["profiles"][0]["answered"]

        # Self-rated cards also offer optional recall when the batch ends.
        page.goto(url + "#flash")
        if lang == "ko":
            # Reuse the production audio callbacks, including timeout and cancellation.
            page.evaluate("""()=>{
              const bind=RecallPlay.bind;
              RecallPlay.bind=(root,vm,helpers)=>{
                window.flashHelpers=helpers;
                return bind(root,vm,helpers);
              };
            }""")
        for _ in range(5):
            page.locator('[data-flash="flip"]').click()
            page.locator('[data-flash="know"]').click()
            expect(page.locator('[data-flash="know"]')).to_have_count(0)
        expect(page.locator(".flash-finish")).to_be_visible()
        expect(page.locator("[data-harvest]")).to_be_visible()
        # The last self-rating paints optimistically. Start the comparison
        # after its own locked write so game activity is the only variable.
        wait_until(page, """() => {const p=studyCloudLocal.snapshot().profiles[0];
          return Flash.info(p,p.studyLang).run?.pos===5}""")
        before = snapshot()
        opener = launch()
        seen, _ = finish_game()
        assert len(seen) == 5
        expect(game.locator("[data-recall-retry]")).to_have_count(0)
        page.keyboard.press("Escape")
        expect(game).to_have_count(0)
        expect(opener).to_be_focused()
        assert snapshot() == before
        if lang == "ko":
            picture_sound(page)
        if lang == "ja" and level:
            expanded_gloss(page)
        print("RECALL_LANGUAGE_OK", lang, level, flush=True)
        ctx.close()
    assert not failures, failures
    print("RECALL_PLAY_OK 3 languages, Japanese N1, hints/errors/subset retry, typing/tile replay and draft, focus, score integrity, flash, 96 layouts")


def expanded_gloss(page):
    """Keep the answer, audio and hints usable while reading a long definition."""
    before = page.evaluate("studyCloudLocal.snapshot()")
    page.evaluate("""async()=>{
      // The five JLPT levels load the core list. These two longer definitions
      // come from the separate extended dictionary used by self-rated cards.
      await GradedVocab.load("ja");
      const profile=structuredClone(studyCloudLocal.snapshot().profiles[0]);
      const ids=["ja/背任","ja/新陳代謝"];
      for(const id of ids){
        if(!GradedVocab.getEntry(id)?.definition)throw Error("missing full definition for "+id);
      }
      const root=document.createElement("section");
      root.id="long-gloss";
      root.innerHTML=RecallPlay.launchLabel("ja",false,ids.length);
      document.querySelector("#app").append(root);
      RecallPlay.bind(root,{profile,studyLang:"ja"},{
        ids,round:{source:"flash",phase:"done",queue:ids,size:ids.length},
        esc:s=>String(s).replace(/[&<>"]/g,""),
        icon:()=>'<svg class="icon" width="20" height="20" aria-hidden="true"></svg>',speak(){}
      });
      const launch=root.querySelector("[data-recall]");
      if(!launch) throw Error("Both extended words must be eligible for this practice board");
      launch.click();
    }""")
    game = page.locator("#long-gloss dialog[open]")
    try:
        for _ in range(2):
            card = game.locator("[data-recall-id]").get_attribute("data-recall-id")
            if not game.locator(".recall-tiles").count():
                game.locator("[data-switch]").click()
            game.locator(".recall-clue summary").click()
            for selector in (".recall-tiles", ".recall-form"):
                if selector == ".recall-form":
                    game.locator("[data-switch]").click()
                expect(game.locator(selector)).to_be_visible()
                expect(game.locator(".recall-clue details[open] p")).to_be_visible()
                for w, h in ((568, 320), (667, 375)):
                    page.set_viewport_size({"width": w, "height": h})
                    hits = game.evaluate("""d=>{
                        d.scrollTop=0;
                        const box=d.getBoundingClientRect();
                        return [...d.querySelectorAll("button,summary,input")].filter(el=>{
                          const b=el.getBoundingClientRect();
                          return b.height && (b.top<box.top-1 || b.bottom>box.bottom+1 ||
                            !el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)));
                        }).map(el=>el.textContent || el.outerHTML.slice(0,100));
                    }""")
                    assert not hits, (card, selector, w, hits)
            answer = page.evaluate("id=>GradedVocab.getEntry(id).reading", card)
            game.locator(".recall-form input").fill(answer)
            game.locator(".recall-form button").click()
            game.locator("[data-recall-next]").click()
        expect(game.locator("[data-recall-summary]")).to_be_visible()
        assert page.evaluate("studyCloudLocal.snapshot()") == before
    finally:
        page.evaluate("""()=>{
          const root=document.querySelector("#long-gloss");
          root.querySelector("[data-recall-close]")?.click();
          root.remove();
        }""")
    print("RECALL_GLOSS_OK 2 advanced words, tiles and text entry, both landscape sizes")


def picture_sound(page):
    """Real muted noun, visual fallback, stale callback and automatic-sound preference."""
    before = page.evaluate("studyCloudLocal.snapshot()")
    page.set_viewport_size({"width":320,"height":568})
    page.evaluate("""()=>{
      window.recallSound={mode:'real',jobs:[],players:[]};
      const qa=recallSound, original=hangulAudio.play, play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){this.muted=true;qa.players.push(this);return play.call(this);};
      hangulAudio.play=(button,lang,text,options)=>{
        if(qa.mode==='real')return original(button,lang,text,options);
        qa.jobs.push(options);return true;
      };
      if(window.speechSynthesis) speechSynthesis.speak=u=>u.onerror?.();
      qa.restore=()=>{hangulAudio.play=original;HTMLMediaElement.prototype.play=play;};
      const profile=structuredClone(studyCloudLocal.snapshot().profiles[0]);
      profile.gradedVocab.readAloud=true;
      const ids=GradedVocab.deck('ko',0).slice(0,3).map(e=>e.id);
      const root=document.createElement('section');root.id='recall-sound-fixture';
      root.innerHTML=RecallPlay.launchLabel('ko',true,ids.length);
      document.querySelector('#app').append(root);
      qa.mount=(aloud)=>{
        profile.gradedVocab.readAloud=aloud;
        RecallPlay.bind(root,{profile,studyLang:'ko'},{esc:s=>String(s).replace(/[&<>\"]/g,''),
          icon:()=>'',speak:flashHelpers.speak,playPictureWord:flashHelpers.playPictureWord,stopYoungAudio:flashHelpers.stopYoungAudio,
          ids,child:true,round:{source:'flash',phase:'done',queue:ids,size:ids.length}});
      };
      qa.mount(true);root.querySelector('[data-recall]').click();
    }""")
    game = page.locator('#recall-sound-fixture dialog[open]')

    def right():
        ident = game.locator('[data-recall-id]').get_attribute('data-recall-id')
        return game.locator(f'[data-picture-id="{ident}"]')

    try:
        wait_until(page, "recallSound.players.length===1 && recallSound.players[0].ended && recallSound.players[0].currentTime>0")
        term = game.locator('[data-recall-id]').get_attribute('data-recall-id')[3:]
        assert verify_korean_picture_clip(page, 'recallSound.players[0]', term, no_web_audio=False) == (True, None)
        expect(game.locator('.recall-picture-cue')).to_be_hidden()
        right().click()
        page.evaluate("recallSound.mode='late'")
        game.locator('[data-recall-next]').click()
        expect(game.locator('[data-recall-audio]')).to_have_attribute('aria-busy','true')
        page.evaluate('window.oldRecallJob=recallSound.jobs.at(-1)')
        game.locator('[data-recall-picture-hint]').click()
        expect(game.locator('.recall-picture-cue .picnic-picture')).to_be_visible()
        right().click()
        expect(game.locator('[role=status]')).to_have_text('같은 그림을 찾았어요!')
        game.locator('[data-recall-next]').click()
        page.evaluate('oldRecallJob.failed();oldRecallJob.ended()')
        expect(game.locator('.recall-picture-cue')).to_be_hidden()
        # The current recording and device voice both fail.
        page.evaluate('recallSound.jobs.at(-1).failed()')
        expect(game.locator('.recall-picture-cue .picnic-picture')).to_be_visible()
        expect(game.locator('[role=status]')).to_contain_text('소리가 안 나요')
        expect(game.locator('[data-recall-picture-hint]')).to_have_count(0)
        expect(game.locator('.recall-picture-cue')).to_be_in_viewport(ratio=1)
        expect(game.locator('[data-picture-id]').last).to_be_in_viewport(ratio=1)
        assert game.locator('.recall-picture-cue svg').inner_html() == right().locator('svg').inner_html()
        right().click()
        game.locator('[data-recall-next]').click()
        expect(game.locator('[data-recall-retry]')).to_have_count(0)
        expect(game.locator('.recall-picture-result')).to_contain_text('한 번에 찾은 그림 1개')
        expect(game.locator('.recall-picture-result')).to_contain_text('짝지은 그림 2개')
        expect(game.locator('[data-recall-summary]')).not_to_contain_text('연속 정답')
        game.locator('[data-recall-close]').click()
        page.evaluate("recallSound.jobs=[];recallSound.mount(false);document.querySelector('#recall-sound-fixture [data-recall]').click()")
        assert page.evaluate('recallSound.jobs.length') == 0
        game.locator('[data-recall-picture-hint]').click()
        expect(game.locator('.recall-picture-cue')).to_be_visible()
        assert page.evaluate('recallSound.jobs.length') == 0
        game.locator('[data-recall-close]').click()
        page.evaluate("recallSound.mount(true);document.querySelector('#recall-sound-fixture [data-recall]').click()")
        expect(game.locator('[data-recall-audio]')).to_have_attribute('aria-busy','true')
        page.evaluate("window.interrupted=recallSound.jobs.at(-1)")
        question=game.locator('[data-recall-id]').get_attribute("data-recall-id")
        game.locator('[data-scene-open]').click()
        game.locator('[data-scene-return]').click()
        page.evaluate("interrupted.failed();interrupted.ended()")
        expect(game.locator('[data-recall-id]')).to_have_attribute("data-recall-id",question)
        expect(game.locator('[data-recall-audio][aria-busy]')).to_have_count(0)
        expect(game.locator('.recall-picture-cue')).to_be_hidden()
        assert page.evaluate('studyCloudLocal.snapshot()') == before
    finally:
        page.evaluate("""()=>{
          const root=document.querySelector('#recall-sound-fixture');
          root.querySelector('dialog[open] [data-recall-close]')?.click();
          recallSound.restore();root.remove();
        }""")


if __name__ == "__main__":
    with serving() as local, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser, sys.argv[1] if len(sys.argv) > 1 else local)
        browser.close()
