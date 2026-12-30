"""Anonymous phone checks for the first reading example and the next letter group."""
import re
import sys
from datetime import datetime, timedelta, timezone
from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until


def check(browser, base):
    out = ROOT / "output"
    if browser.browser_type.name == "webkit":
        out /= "webkit"
    elif base.startswith("file:"):
        out /= "portable"
    out.mkdir(exist_ok=True)
    for lang, following in (("en", "F ~ J"), ("ko", "ㅂ ~ ㅊ"), ("ja", "か행")):
        ctx = browser.new_context(viewport={"width":320,"height":568}, is_mobile=True, has_touch=True,
                                  reduced_motion="reduce", timezone_id="Asia/Seoul", service_workers="block")
        page = ctx.new_page()
        find = page.locator
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("dialog", lambda dialog: dialog.accept())
        ctx.add_init_script("""window.clips=[];
          const play=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){ this.muted=true; clips.push(this); return play.call(this); };""")
        now = datetime(2026,12,14,7,30,tzinfo=timezone.utc)
        page.clock.set_fixed_time(now)
        page.goto(base+"?lang="+lang)
        main = find("#trial-round .primary")
        expect(main).to_be_visible()

        def snapshot():
            return page.evaluate("studyCloudLocal.snapshot()")

        def shot(name):
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (name, lang)
            page.screenshot(path=out/f"letters-{lang}-{name}.png")

        def readable(locator):
            # Being in the viewport is insufficient under the fixed shell.
            assert locator.evaluate("""el=>{
              const r=el.getBoundingClientRect(),top=document.querySelector('.masthead').getBoundingClientRect().bottom;
              const bottom=document.querySelector('.mobile-nav').getBoundingClientRect().top;
              return r.top>=top-1 && r.bottom<=bottom+1 &&
                el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
            }"""), (lang, locator, locator.bounding_box())

        # Large text must not turn かさ or the three columns of the comparison
        # (whose answer, word and action) into broken vertical syllables.
        def unbroken_kana():
            assert page.evaluate("""()=>{
              const doc=document.documentElement;
              const original=doc.style.fontSize;
              try {
                doc.style.fontSize='200%';
                const pieces=[...document.querySelectorAll(
                  '.kana-demo button b, .kana-difference button :is(b,span)')];
                return pieces.length>=4 && doc.scrollWidth<=innerWidth && pieces.every(el=>{
                  const range=document.createRange();
                  range.selectNodeContents(el);
                  const boxes=[...range.getClientRects()];
                  const first=boxes[0];
                  return first && boxes.every(r=>r.left>=0 && r.right<=innerWidth+1 &&
                    r.top<first.bottom && r.bottom>first.top);
                });
              } finally {doc.style.fontSize=original;}
            }""")

        if lang=="en":
            find('[data-quick][data-entry-view=flash]').tap()
            find('[data-flash=flip]').tap()
            find('[data-flash=know]').tap()
            wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.en['0'].pos===1")
            second = find(".flash-sheet h2").inner_text()
            find(".wordmark").tap()
            expect(main).to_contain_text("단어 카드 이어 보기")
        before = snapshot()["profiles"][0]
        find('[data-quick][data-entry-view=basics]').tap()
        lesson = find("foundation-reading")
        panel = lesson.locator("[data-foundation-panel]")
        start = panel.locator("[data-foundation-try]")
        expect(start).to_be_visible()
        page.evaluate("document.fonts.ready")
        # Fonts can settle before the hosted illustration arrives. Verify the
        # actual asset before capturing it, including CSS-backed sprite tiles.
        if lang=="en":
            tile=panel.locator(".foundation-picture .tile-apple")
            assert tile.evaluate(r"""async el=>{
              const img=new Image();
              img.src=getComputedStyle(el).backgroundImage.match(/url\(["']?(.*?)["']?\)$/)[1];
              await img.decode();
              return img.naturalWidth>100 && img.naturalHeight>100;
            }""")
        if lang=="ja":
            expect(lesson.locator("audio")).to_be_hidden()
            assert panel.locator(".kana-demo button").evaluate_all("bs=>bs.map(b=>b.dataset.sound)")==["あ","さ","あさ"]
            wait_until(page, "document.querySelector('foundation-reading audio').duration>1")
            assert panel.locator(".foundation-picture img").evaluate("async img=>{await img.decode();return img.naturalWidth>100}")
        for audio in lesson.locator(".hangul-sounds button,.alphabet-sounds button").all():
            readable(audio)
        # An accessible name must include the letter, the visible reading and the
        # meaning (for example, both あさ and 아침) in the order shown.
        samples = find("foundation-reading .hangul-sounds button, foundation-reading .alphabet-sounds button, "
                       "study-letters .letter-cards button, study-letters .alphabet-pairs button")
        labels = samples.evaluate_all("""els=>els.map(e=>Array.from(
          e.querySelectorAll(':scope > b, :scope > span:not(.sr-only), :scope > small'),
          child=>child.textContent.trim()).filter(Boolean))""")
        assert len(labels) >= 6 and all(len(row) >= 2 for row in labels)
        for n, row in enumerate(labels):
            pattern = r"\s*".join(re.escape(value) for value in row)
            expect(samples.nth(n)).to_have_accessible_name(re.compile(pattern + r".*듣기$"))
        assert page.evaluate("scrollY===0")
        readable(start)
        shot("intro")
        start.tap()
        prompt = panel.locator("h3")
        readable(prompt)
        expect(panel.locator(".worked-example")).to_have_count(0)
        expect(lesson.locator(".audio-block")).to_be_hidden()
        picks = panel.locator("[data-foundation-pick]")
        for pick in picks.all():
            readable(pick)
        if lang=="en":
            expect(picks).to_have_text(["A의 이름","apple의 첫소리"])
            expect(panel).not_to_contain_text("/æ/")
            expect(panel).not_to_contain_text("에이")
        if lang=="ja":
            assert "あさ" not in panel.inner_text()
            expect(panel.locator("[data-foundation-pick]:enabled")).to_have_count(0)
            readable(panel.locator("[data-kana-prompt]"))
            panel.locator("[data-kana-prompt]").tap()
            expect(panel.locator("[data-foundation-pick]:enabled")).to_have_count(3,timeout=12000)
            expect(panel.locator("[data-kana-text] strong")).to_be_empty()
            assert page.evaluate("clips.at(-1)?.src===WordSounds.clip('あさ','ja')")
        shot("prompt")
        order=picks.all_text_contents()
        wrong, right = (1,0) if lang=="ko" else (0,1)
        picks.nth(wrong).tap()
        feedback = panel.locator("[data-foundation-feedback]")
        expect(feedback).to_contain_text("정답 · ")
        readable(feedback)
        readable(start)
        expect(panel.locator("[data-foundation-next]")).to_have_count(0)
        shot("help")
        if lang=="en":
            for sound in ("ant","apple","ant"):
                button=panel.locator(f'[data-sound="{sound}"]')
                readable(button)
                button.tap()
                if browser.browser_type.name=="chromium":
                    wait_until(page, """word=>clips.at(-1)?.src===hangulAudio.clipFor(word,'en') &&
                       clips.at(-1).currentTime>0 && clips.slice(0,-1).every(c=>c.paused)""",arg=sound)
        if lang=="ja":
            pair=panel.locator(".kana-difference button")
            assert pair.evaluate_all("bs=>bs.map(b=>b.dataset.sound)")==["あ","さ"]
            for n in [0,1]:
                readable(pair.nth(n))
                pair.nth(n).tap()
            expect(panel.locator("[data-foundation-pick]:enabled")).to_have_count(0)
        start.tap()
        expect(feedback).to_have_count(0)
        assert picks.all_text_contents()==order[1:]+order[:1]
        if lang=="ja":
            expect(panel.locator("[data-foundation-pick]:enabled")).to_have_count(0)
            panel.locator("[data-kana-text] summary").tap()
            expect(panel.locator("[data-kana-text] strong")).to_have_text("あさ")
        panel.locator(f'[data-foundation-pick="{right}"]').tap()
        expect(feedback).to_contain_text("맞았어요")
        panel.locator("[data-foundation-next]").tap()
        if lang=="ja":
            second=panel.locator(".kana-demo button")
            assert second.evaluate_all("bs=>bs.map(b=>b.dataset.sound)")==["め","あめ","か","かさ"]
            for item in second.all():readable(item)
            readable(start)
            shot("second")
            unbroken_kana()
            start.tap()
            expect(panel.locator("[data-foundation-pick]:enabled")).to_have_count(0)
            panel.locator("[data-kana-prompt]").tap()
            expect(panel.locator("[data-foundation-pick]:enabled")).to_have_count(3,timeout=12000)
            assert page.evaluate("clips.at(-1)?.src===WordSounds.clip('かさ','ja')")
            panel.locator('[data-foundation-pick="0"]').tap()
            expect(feedback).to_contain_text("우산")
            assert panel.locator(".kana-difference button").evaluate_all("bs=>bs.map(b=>b.dataset.sound)")==["かさ","あめ"]
            shot("compare")
            unbroken_kana()
            start.tap()
            panel.locator("[data-kana-text] summary").tap()
            expect(panel.locator("[data-kana-text] strong")).to_have_text("かさ")
            panel.locator('[data-foundation-pick="1"]').tap()
            panel.locator("[data-foundation-next]").tap()
            expect(panel.locator(".corrections article")).to_have_count(2)
        if lang=="en":
            start.tap()
            expect(panel.locator(".listen-prompt button")).to_have_text("글자 이름 듣기")
            expect(panel.locator(".listen-prompt button")).to_have_attribute("data-sound","Z")
            assert "/ziː/" not in panel.inner_text()
            panel.locator("summary").tap()
            expect(panel.locator("details")).to_contain_text("/ziː/")
        # Reading and opening a letter table alone do not mark a group as complete.
        find(".page-heading [data-basics-jump=letters]").tap()
        title = find(".letter-table h2")
        expect(title).to_be_focused()
        readable(title)
        letters = find("study-letters")
        letters.locator("[data-recall=forward]").tap()
        first = True
        while letters.locator("[data-pick-letter]").count():
            choices = letters.locator("[data-pick-letter]")
            target = letters.evaluate("el=>el.choices.indexOf(el.current)")
            choices.nth((target+1)%choices.count() if first else target).tap()
            first = False
            letters.locator("[data-next-letter]").tap()
        expect(letters.locator(".letter-finish")).to_contain_text("놓친 1자도 다시 맞혔어요.")
        expect(letters.locator(".corrections")).to_be_hidden()
        finish = letters.locator("[data-finish-letters]")
        readable(finish)
        shot("completed")
        pending = snapshot()["profiles"][0]
        for key in ("foundation","days","xp","answered","correct","flashCards"):
            assert pending.get(key)==before.get(key), (lang,key)
        finish.tap()
        expect(find(".page-home .lesson-position")).to_contain_text("1/")
        expect(find(".page-home [data-go=basics]")).to_contain_text(following)
        saved = snapshot()
        profile = saved["profiles"][0]
        assert profile["foundation"][lang]==["0-0"]
        assert profile["flashCards"][lang]["last"]=="basics"
        assert len(profile["days"])==1
        for key in ("xp","answered","correct","gradedVocab"):
            assert profile.get(key)==before.get(key)
        # New day, main URL, language change, and a reload with no account.
        page.clock.set_fixed_time(now+timedelta(days=1))
        page.goto("about:blank")
        page.goto(base)
        expect(main).to_contain_text(following)
        shot("return")
        other = "en" if lang!="en" else "ja"
        find(f".desk-tabs [data-lang={other}]").tap()
        expect(find("#desk-level")).to_be_visible()
        find(f".desk-tabs [data-lang={lang}]").tap()
        expect(main).to_contain_text(following)
        main.tap()
        expect(title).to_contain_text(following)
        readable(title)
        assert page.evaluate("scrollY===0")
        expect(letters.locator("[name=letter-set]")).to_have_value("1")
        shot("group")
        page.reload()
        expect(title).to_contain_text(following)
        assert snapshot()["profiles"][0]["days"]==profile["days"]
        find(".page-heading [data-basics-jump=reading]").tap()
        expect(lesson.locator("h2")).to_be_focused()
        readable(lesson.locator("h2"))
        if lang=="en":
            find(".wordmark").tap()
            find('[data-quick][data-entry-view=flash]').tap()
            expect(find(".flash-sheet h2")).to_have_text(second)
            find(".wordmark").tap()
            expect(main).to_contain_text("단어 카드 이어 보기")
            assert page.evaluate("async p=>(await studyCloudLocal.restore(p)).ok",saved)
            page.goto(base)
            expect(main).to_contain_text(following)
            # A pinned default takes precedence over automatic suggestions.
            find("[data-action=studyOptions]").tap()
            find('input[name=first][value="flash"]').tap()
            find('#study-options [type=submit]').tap()
            expect(main).to_contain_text("단어 카드 이어 보기")
            page.reload()
            expect(main).to_contain_text("단어 카드 이어 보기")
        # Exercise the transition between writing systems, the last group,
        # and the final state using only the temporary profile.
        groups = page.evaluate("lang=>studyLetters[lang].flatMap((d,i)=>d.groups.map((g,j)=>[i+'-'+j,d.name,g.name]))",lang)
        for count in sorted({len(groups)-1, len(groups), 10 if lang=="ja" else 1}):
            profile["foundation"][lang]=[entry[0] for entry in groups[:count]]
            assert page.evaluate("async p=>(await studyCloudLocal.restore(p)).ok",saved)
            page.goto(base)
            if count==len(groups):
                expect(main).to_contain_text("글자표 다시 보기")
                expect(find("#lobby-title")).to_contain_text("모든 묶음")
            else:
                expect(main).to_contain_text(" ".join(groups[count][1:]))
                if lang=="ja" and count==10:
                    expect(main).to_contain_text("가타카나 ア행")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        ctx.close()


if __name__=="__main__":
    with serving() as local, sync_playwright() as pw:
        browser = pw.webkit.launch() if "--webkit" in sys.argv else pw.chromium.launch(channel=BROWSER_CHANNEL)
        check(browser, next((a for a in sys.argv[1:] if not a.startswith("--")),local))
        browser.close()
    print("LETTERS_RETURN_OK three languages, mobile intro with decoded pictures, hidden examples, feedback, separate audio controls, confirmed progress, next day, language switch, flash resume and restore")
