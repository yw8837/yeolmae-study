"""Direct entry, TOPIK language isolation and full foundation recordings."""
from playwright.sync_api import expect, sync_playwright
from browser import wait_until, BROWSER_CHANNEL, ROOT, serving


def greeting_layout(page):
    # Phone portrait used to put the translated phrase over the illustration.
    # Short landscape screens placed the Korean link and first action under bars.
    root=page.locator(".morning-greeting")
    expect(root).to_be_visible()
    assert root.locator("img").evaluate("async img=>{await img.decode();return img.naturalWidth>300}")
    page.evaluate("document.fonts.ready")
    for width,height in ((320,568),(390,844),(480,320),(568,320),(667,375),(844,390),(901,570)):
        page.set_viewport_size({"width":width,"height":height})
        issues=page.evaluate("""()=>{
          window.scrollTo({top:0,behavior:'instant'});
          const problems=[],get=s=>document.querySelector(s);
          const area=s=>get(s).getBoundingClientRect();
          const mast=area('.masthead'),nav=area('.mobile-nav');
          if(document.documentElement.scrollWidth>innerWidth)problems.push('horizontal scroll');
          const hit=b=>{
            const r=b.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && b.contains(document.elementFromPoint(
              r.left+r.width/2,r.top+r.height/2));
          };
          for(const b of document.querySelectorAll(".mast-inner a,.mast-inner button")){
            if(!b.offsetHeight || !b.offsetWidth)continue;
            if(!hit(b) || b.getBoundingClientRect().bottom>mast.bottom+1)
              problems.push('header: '+b.textContent);
          }
          const img=area('.morning-greeting img'),line=area('.morning-greeting strong');
          if(innerWidth<=900 && (innerWidth<=640 || innerHeight<=520)
             && img.right>line.left+1 && img.bottom>line.top+1)problems.push('obscured art');
          for(const b of document.querySelectorAll('.lesson-invite .invite-actions .button')){
            if(!hit(b) || b.getBoundingClientRect().bottom>(nav.height?nav.top:innerHeight)+1)
              problems.push('lesson action: '+b.textContent);
          }
          return problems;
        }""")
        assert not issues,(width,height,issues)
    page.set_viewport_size({"width":390,"height":844})


def check(browser, base):
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "#lobby")
    expect(page).to_have_title("열매스터디")
    for view in ("papers", "words", "settings", "account"):
        page.goto(base + "#" + view)
        expect(page.locator('audio[title$="elevenlabs.io"]')).to_have_count(0)
        assert "elevenlabs.io" not in page.title(), (view, page.title())

    def profile():
        return page.evaluate("""() => {
          const db=JSON.parse(localStorage.getItem('malssi-garden-v2'));
          return db.profiles.find(p=>p.id===(sessionStorage.getItem('malssi-active-profile')||db.active));
        }""")

    def home():
        page.locator('[data-go="home"]:visible').first.click()

    # A new learner may start at any tier without completing a letter exercise.
    for lang, course in (("en", "english"), ("ja", "japanese"), ("ko", "topik")):
        page.goto(base + "?lang=" + lang + "#home")
        expect(page.locator(".learn-korean-link")).to_be_visible()
        if lang=="en":
            greeting_layout(page)
        page.locator(".learner-paths > summary").click()
        selector = page.locator(f'[data-path-level="{course}"]')
        last = selector.locator("option").count() - 1
        assert last >= 2, (lang, course, last)
        selector.select_option(str(last))
        page.locator(f'[data-start-path="{course}"]:not([data-path-mode])').click()
        expect(page.locator(".page-quiz")).to_be_visible()
        current = profile()
        assert current["courseId"] == course and current["levelIndex"] == last
        assert current["studyLang"] == lang
        assert not current.get("foundation", {}).get(lang)
        if page.locator("[data-answer]").count():
            page.locator("[data-answer]").first.click()
        elif page.locator('[data-action="reveal"]').count():
            page.locator('[data-action="reveal"]').click()
            page.locator('[data-action="self-yes"]').click()
        else:
            page.locator('[data-action="unknownType"]').click()
        expect(page.locator(".answer-feedback")).to_be_visible()
        saved = profile()["run"]
        home()
        page.locator('[data-action="resume"]').click()
        expect(page.locator(".page-quiz .answer-feedback")).to_be_visible()
        assert profile()["run"] == saved
        page.reload()
        assert profile()["run"] == saved
        home()
        page.locator(".listen-example > summary").click()
        if lang=="ko":
            demo=page.locator(".foundation-audio")
            expect(demo.locator("audio")).to_have_count(0)
            assert demo.locator(".hangul-sounds button").evaluate_all("els=>els.map(el=>el.dataset.sound)")==["기역","아","가"]
            demo.locator(".hangul-sounds button").first.click()
            expect(demo.locator("[data-letter-status]")).to_be_empty()
        elif lang=="en":
            expect(page.locator(".foundation-audio audio")).to_have_count(0)
            expect(page.locator(".foundation-audio [data-sound=apple]")).to_be_visible()
        else:
            audio = page.locator(".foundation-audio audio")
            expect(audio).to_be_hidden()
            assert page.locator(".foundation-audio .kana-demo button").evaluate_all("bs=>bs.map(b=>b.dataset.sound)")==["あ","さ","あさ"]
            page.locator(".foundation-audio .kana-series > summary").click()
            expect(audio).to_be_visible()
            expect(audio).to_have_attribute("controls", "")
            expect(page.locator(".foundation-audio")).not_to_contain_text("음성 제작")
            expect(audio).to_have_attribute("title", "예문 전체 녹음 · elevenlabs.io")
            assert audio.get_attribute("aria-label").endswith(" · elevenlabs.io")
            assert page.title().endswith(" · elevenlabs.io")
            wait_until(page, "document.querySelector('.foundation-audio audio').duration > 1")
            audio.evaluate("a=>a.play()")
            wait_until(page, "document.querySelector('.foundation-audio audio').currentTime > 0")
            source = audio.get_attribute("src")
            assert source.startswith("data:audio/") or f"foundation-{lang}.mp3" in source
            page.locator(".listen-example > summary").click()
            wait_until(page, "document.querySelector('.foundation-audio audio').paused")

    expect(page.locator(".learner-paths > summary")).to_contain_text("Learn Korean / TOPIK")
    page.locator(".learner-paths > summary").click()
    page.locator('[data-path-level="topik"]').select_option("2")
    page.locator('[data-start-path="topik"][data-path-mode="exam"]').click()
    expect(page.locator(".topik-directions")).to_contain_text("Answers are reviewed after the practice")
    assert profile()["run"]["mode"] == "exam"
    expect(page.locator('[data-action="finishRun"]')).to_contain_text("Finish here")
    page.locator("[data-answer]").first.click()
    expect(page.locator(".answer-feedback")).to_contain_text("Answer saved")
    topik = profile()["run"]
    page.locator('[data-lang="en"]').click()
    expect(page.locator('[data-lang="en"]')).to_have_attribute("aria-pressed", "true")
    assert profile()["studyLang"] == "en"
    page.locator('[data-lang="ko"]').click()
    expect(page.locator('[data-lang="ko"]')).to_have_attribute("aria-pressed", "true")
    assert profile()["run"] == topik
    if page.locator('[data-action="resume"]').count():
        page.locator('[data-action="resume"]').click()
    page.locator('[data-action="finishRun"]').click()
    page.locator("details").filter(has=page.locator(".skill-scores")).locator("summary").click()
    expect(page.locator(".skill-scores")).to_be_visible()
    assert profile()["result"]["skillScores"]
    home()
    for width in (320, 390, 768, 1280):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    # Cloud snapshots exclude archives; a rejected restore must stay rejected.
    snapshot = page.evaluate("studyCloudLocal.snapshot()")
    assert len(snapshot["profiles"]) == 1
    assert snapshot["backup"]["archivedRecords"] == 0
    assert page.evaluate("""() => {
      const x=studyCloudLocal.snapshot(); x.profiles[0].name='mutation';
      return studyCloudLocal.snapshot().profiles[0].name !== 'mutation';
    }""")
    changed = page.evaluate("""() => {
      const x=studyCloudLocal.snapshot(); x.profiles[0].xp+=10;
      x.profiles[0].id='untrusted-remote-id'; x.profiles[0].identity='untrusted'; return x;
    }""")
    page.evaluate("window.confirm=()=>false")
    assert page.evaluate("x=>studyCloudLocal.restore(x)", changed) == {"ok": False, "reason": "cancelled"}
    assert page.evaluate("studyCloudLocal.snapshot()") == snapshot
    page.evaluate("window.confirm=()=>true")
    assert page.evaluate("x=>studyCloudLocal.restore(x)", changed) == {"ok": True}
    restored = page.evaluate("studyCloudLocal.snapshot()")
    assert restored["active"] == snapshot["active"]
    assert restored["profiles"][0]["xp"] == snapshot["profiles"][0]["xp"] + 10
    assert "identity" not in restored["profiles"][0]
    assert page.evaluate("JSON.parse(localStorage.getItem('malssi-garden-v2')).profiles.length") >= 2
    assert page.evaluate("studyCloudLocal.restore({version:2,profiles:[]})") == {"ok": False, "reason": "invalid"}
    assert not errors, errors
    ctx.close()


if __name__ == "__main__":
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        check(browser, base)
        check(browser, (ROOT / "열매스터디.html").as_uri())
        browser.close()
    print("PATHWAYS_BROWSER_OK advanced entry, TOPIK exam metrics/resume, full recordings; web and portable")
