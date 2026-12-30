"""Illustrated teaching and picture rounds on the website and offline portable file."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, ROOT, serving


def verify(browser, base, portable=False):
    context = browser.new_context(viewport={"width": 360, "height": 800})
    if portable:
        context.set_offline(True)
    page = context.new_page()
    page.add_init_script("if (window.speechSynthesis) speechSynthesis.speak=()=>{}")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    moment = datetime(2026, 12, 11, 3, tzinfo=timezone.utc)
    page.clock.set_fixed_time(moment)
    suffix = "portable" if portable else "web"
    cache = ROOT / ".cache"
    cache.mkdir(exist_ok=True)

    def profile():
        return page.evaluate("""() => {const d=JSON.parse(localStorage.getItem('malssi-garden-v2'));
            return d.profiles.find(p=>p.id===(sessionStorage.getItem('malssi-active-profile')||d.active))||d.profiles[0];}""")

    def model():
        return page.evaluate("""() => {const d=JSON.parse(localStorage.getItem('malssi-garden-v2'));
            const p=d.profiles.find(p=>p.id===(sessionStorage.getItem('malssi-active-profile')||d.active))||d.profiles[0];
            return PictureCards.model(p,p.studyLang);}""")

    def decode(tile):
        dimensions = tile.evaluate(r"""async e => {
            const image=new Image();image.src=getComputedStyle(e).backgroundImage.match(/url\(["']?(.*?)["']?\)$/)[1];
            await image.decode();return [image.naturalWidth,image.naturalHeight];
        }""")
        assert min(dimensions) > 100, dimensions

    # Teaching pictures are visible only at an explanation or after a submitted answer.
    page.goto(base + "?lang=en#basics")
    lesson = page.locator("foundation-reading")
    expect(lesson.locator(".tile-apple")).to_be_visible()
    decode(lesson.locator(".tile-apple"))
    lesson.locator("[data-foundation-try]").click()
    expect(lesson.locator(".foundation-picture")).to_have_count(0)
    lesson.locator('[data-foundation-pick="1"]').click()
    expect(lesson.locator(".tile-apple")).to_be_visible()
    page.goto(base + "?lang=ja#basics")
    expect(lesson.locator(".foundation-picture img")).to_be_visible()
    assert lesson.locator(".foundation-picture img").evaluate("e=>e.complete&&e.naturalWidth>100")
    lesson.locator("[data-foundation-try]").click()
    expect(lesson.locator(".foundation-picture")).to_have_count(0)
    expect(lesson.locator("[data-foundation-pick]:enabled")).to_have_count(0)
    lesson.locator("[data-kana-text] summary").click()
    lesson.locator('[data-foundation-pick="1"]').click()
    lesson.locator("[data-foundation-next]").click()
    expect(lesson.locator(".tile-우산")).to_be_visible()
    decode(lesson.locator(".tile-우산"))
    lesson.screenshot(path=str(cache / f"foundation-picture-{suffix}.png"))
    for lang, identifier, tile in (("en", "deck-en-book", "book"), ("ja", "deck-ja-n5-01", "water")):
        page.goto(base + "?lang=" + lang + "#words")
        expect(page.locator("#word-answer")).to_have_attribute("data-id", identifier)
        # A first lesson can show a picture by the translated clue. Its
        # accessible name must not say the target or link to the answer.
        learn=page.locator('[data-word-mode="learn"] .voca-clue')
        art=learn.locator(f'.word-picture .tile-{tile}[role="img"]')
        expect(art).to_be_visible()
        decode(art)
        label=art.get_attribute("aria-label")
        assert label and all(v not in label for v in ("book","水","みず")),label
        expect(learn.locator("[data-word-picture],.ipa-key,.us-ipa")).to_have_count(0)
        page.locator("[data-unknown]").click()
        expect(page.locator(f"[data-word-feedback] .tile-{tile}")).to_be_visible()
        decode(page.locator(f"[data-word-feedback] .tile-{tile}"))
        page.locator("[data-word-feedback]").screenshot(path=str(cache / f"word-picture-{lang}-{suffix}.png"))

    page.goto(base + "?lang=en#courses")
    page.locator("[data-course-begin]").click()
    expect(page.locator(".page-quiz")).to_be_visible()
    saved_run = profile()["run"]
    page.goto(base + "#picturecards")
    expect(page.locator('.picture-round-preview[aria-hidden="true"] .picture-tile')).to_have_count(3)
    # A taller line of text used to push the only action behind the fixed tabs.
    page.set_viewport_size({"width": 320, "height": 568})
    page.evaluate("() => {document.documentElement.style.fontSize='150%'; window.scrollTo(0,0)}")

    def unobstructed(action):
        control = page.locator(f'[data-action="{action}"]')
        assert control.evaluate("""async e=>{
          await document.fonts.ready;
          const r=e.getBoundingClientRect(), nav=document.querySelector('.mobile-nav').getBoundingClientRect();
          const main=document.querySelector('.page-picturecards').getBoundingClientRect();
          return r.height>=44 && r.bottom<=nav.top+1 && main.bottom<=nav.top+1 &&
            (r.bottom>innerHeight || e.contains(document.elementFromPoint(r.x+r.width/2,r.bottom-4)));
        }"""), (action, suffix)
        return control

    start = unobstructed("startPictureRound")
    expect(start).to_be_in_viewport(ratio=1)
    start.click()
    expect(page.locator(".picture-study")).to_be_visible()
    unobstructed("tryPictureCard").focus()
    page.evaluate("document.documentElement.style.removeProperty('font-size')")
    page.set_viewport_size({"width": 360, "height": 800})
    page.keyboard.press("Enter")
    expect(page.locator(".picture-card-question h2")).to_be_focused()
    expect(page.locator(".picture-example")).to_have_count(0)
    question = model()
    right = next(i for i, entry in enumerate(question["choices"]) if entry["id"] == question["current"]["id"])
    page.locator(f'[data-picture-choice="{(right+1)%3}"]').click()
    expect(page.locator(".picture-card-feedback")).to_be_visible()
    answered = profile()["answered"]
    page.reload()
    expect(page.locator(".picture-card-feedback")).to_be_visible()
    assert profile()["answered"] == answered
    page.locator('[data-action="nextPictureCard"]').click()
    expect(page.locator(".picture-card-feedback")).to_have_count(0)
    retried = False
    for _ in range(8):
        current = model()
        if current["round"]["phase"] == "done":
            break
        if current["round"]["position"] >= 3:
            assert current["round"]["phase"] == "question"
            retried = True
        if current["round"]["phase"] == "teach":
            page.locator('[data-action="tryPictureCard"]').click()
        expect(page.locator("[data-picture-choice]").first).to_be_visible()
        current = model()
        correct = next(i for i, entry in enumerate(current["choices"]) if entry["id"] == current["current"]["id"])
        page.locator(f'[data-picture-choice="{correct}"]').click()
        expect(page.locator(".picture-card-feedback")).to_be_visible()
        page.locator('[data-action="nextPictureCard"]').click()
        expect(page.locator(".picture-card-feedback")).to_have_count(0)
    assert model()["round"]["phase"] == "done", (suffix, model()["round"])
    expect(page.locator(".picture-round-result")).to_be_visible()
    assert retried
    expect(page.locator(".corrections article")).to_have_count(1)
    page.locator(".picture-check summary").click()
    page.locator("[data-redo=start]").click()
    page.get_by_role("button",name=question["current"]["term"],exact=True).click()
    expect(page.locator(".corrections")).to_contain_text("맞혔어요")
    assert profile()["answered"] == answered + 2
    assert profile()["run"] == saved_run
    reward = (profile()["sessions"], profile()["xp"])
    page.reload()
    expect(page.locator(".picture-round-result")).to_be_visible()
    assert (profile()["sessions"], profile()["xp"]) == reward
    page.clock.set_fixed_time(moment + timedelta(days=1, minutes=1))
    page.reload()
    previous = page.locator(".prior-round > summary")
    expect(previous).to_contain_text("지난 그림 한 판")
    expect(page.locator(".picture-extras")).to_be_hidden()
    assert page.locator(".picture-round .picture-tile:visible").count() == 0
    expect(page.locator(".picture-round-result h2")).to_be_focused()
    previous.click()
    expect(page.locator(".picture-extras")).to_be_visible()
    expect(page.locator(".picture-check")).to_be_visible()
    previous.click()
    assert (profile()["sessions"], profile()["xp"]) == reward
    page.locator('[data-action="startPictureRound"]').click()
    expect(page.locator(".picture-card-question")).to_be_visible()
    expect(page.locator(".picture-study")).to_have_count(0)
    expect(page.locator(".picture-round-position")).to_contain_text("익힌 낱말 복습")
    page.locator('[data-action="relearnPictureCard"]').click()
    expect(page.locator(".picture-study")).to_be_visible()
    page.locator('[data-action="tryPictureCard"]').click()
    current = model()
    correct = next(i for i, entry in enumerate(current["choices"]) if entry["id"] == current["current"]["id"])
    page.locator(f'[data-picture-choice="{correct}"]').click()
    expect(page.locator(".picture-card-feedback")).to_be_visible()
    record = next(record for record in profile()["pictureCards"]["records"] if record["id"] == current["current"]["id"])
    assert record["streak"] == 0

    for lang in ("ja", "ko"):
        page.locator(f'[data-lang="{lang}"]').click()
        expect(page.locator('[data-action="startPictureRound"]')).to_be_visible()
        page.locator('[data-picture-direction="word-picture"]').click()
        expect(page.locator('[data-picture-direction="word-picture"]')).to_have_attribute("aria-pressed", "true")
        page.locator('[data-action="startPictureRound"]').click()
        expect(page.locator(".picture-study")).to_be_visible()
        page.locator('[data-action="tryPictureCard"]').click()
        expect(page.locator(".picture-card-options .picture-tile")).to_have_count(3)
        buttons = page.locator("[data-picture-choice]")
        assert all(buttons.nth(i).get_attribute("aria-label") or buttons.nth(i).locator('[role="img"][aria-label]').count() for i in range(3))
        decode(page.locator(".picture-card-options .picture-tile").first)
        for width in (320, 1180):
            page.set_viewport_size({"width": width, "height": 800})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (lang, width)
        page.screenshot(path=str(cache / f"picture-round-{lang}-{suffix}.png"), full_page=True)
        target = model()["current"]
        for step in range(4):
            # A click queues an asynchronous write. Wait for the next render before
            # reading its choices, especially on the transition to a new word.
            expect(page.locator(".picture-card-feedback")).to_have_count(0)
            if model()["round"]["phase"] == "teach":
                page.locator('[data-action="tryPictureCard"]').click()
            expect(page.locator(".picture-card-options .picture-tile")).to_have_count(3)
            current = model()
            assert current["round"]["position"] == step
            index = next(i for i, item in enumerate(current["choices"]) if item["id"] == current["current"]["id"])
            page.locator(f'[data-picture-choice="{(index + (step == 0)) % 3}"]').click()
            expect(page.locator(".picture-card-feedback")).to_be_visible()
            page.locator('[data-action="nextPictureCard"]').click()
        page.set_viewport_size({"width": 320, "height": 640})
        page.locator('.picture-check summary').click()
        page.locator('[data-redo=start]').click()
        expect(page.locator(".corrections .picture-term")).to_have_text(target["term"])
        expect(page.locator(".redo-choices .picture-tile")).to_have_count(3)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.locator(".redo-choices .tile-" + target["tile"]).click()
        expect(page.locator(".corrections")).to_contain_text("맞혔어요")
    page.locator('[data-lang="en"]').click()
    expect(page.locator(".picture-card-feedback")).to_be_visible()
    assert profile()["run"] == saved_run
    before = profile()["pictureCards"]
    restored = page.evaluate("async()=>studyCloudLocal.restore(studyCloudLocal.snapshot())")
    assert restored["ok"]
    assert profile()["pictureCards"] == before
    page.goto(base + "#picturecards")
    expect(page.locator(".picture-card-feedback")).to_be_visible()
    assert not errors, (suffix, errors)
    context.close()


if __name__ == "__main__":
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser, base)
        verify(browser, (ROOT / "열매스터디.html").as_uri(), portable=True)
        browser.close()
    print("PICTURE_CARDS_BROWSER_OK web/offline portable; three languages; two directions; exact images; hidden recall; retry/due; keyboard; resume/restore; no duplicate reward")
