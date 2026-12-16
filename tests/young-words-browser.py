"""Guided first-stage Korean vocabulary, with real picture assets and saved records."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect
from browser import serving, wait_until, BROWSER_CHANNEL, ROOT


def verify(browser, base):
    start = datetime(2026, 12, 11, 3, tzinfo=timezone.utc)
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    ctx.add_init_script("""window.youngSpoken=[];
      Object.defineProperty(window,'speechSynthesis',{value:{
        cancel(){},getVoices(){return []},speak(utterance){window.youngSpoken.push(utterance.text);}
      }});""")
    page = ctx.new_page()
    page.set_default_timeout(7000)
    page.clock.set_fixed_time(start)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # Wait for the exercise itself. The picture below must still decode successfully.
    page.goto(base + "?lang=ko#words", wait_until="domcontentloaded")

    def action(name):
        return page.locator(f'[data-action="{name}"]:visible').first

    def profile():
        return page.evaluate("""() => {
          const db=JSON.parse(localStorage.getItem('malssi-garden-v2'));
          const id=sessionStorage.getItem('malssi-active-profile')||db.active;
          return db.profiles.find(p=>p.id===id)||db.profiles[0];
        }""")

    def stats():
        return page.evaluate("""() => {
          const db=JSON.parse(localStorage.getItem('malssi-garden-v2'));
          const id=sessionStorage.getItem('malssi-active-profile')||db.active;
          return WordMemory.stats(db.profiles.find(p=>p.id===id)||db.profiles[0],MALSSI_WORDS,'ko');
        }""")

    expect(page.locator('[data-young-phase="ready"]')).to_be_visible()
    expect(page.locator("#word-input,.word-blank")).to_have_count(0)
    action("startYoungWord").click()
    expected = ["나비", "모자", "우산", "바다", "사자", "하마", "이마", "파도"]
    output = ROOT / "output"
    output.mkdir(exist_ok=True)
    for index, term in enumerate(expected):
        expect(page.locator('[data-young-phase="teach"]')).to_be_visible()
        expect(page.locator(".young-term")).to_have_text(term)
        picture = page.locator(".young-teaching-picture .picture-tile")
        expect(picture).to_have_attribute("role", "img")
        assert len(picture.get_attribute("aria-label")) > 8
        background = picture.evaluate("e=>getComputedStyle(e).backgroundImage")
        assert "early-pictures.webp" in background or "data:image/" in background
        assert picture.evaluate("""e=>new Promise(resolve=>{
          const image=new Image();image.onload=()=>resolve(image.naturalWidth>0);
          image.onerror=()=>resolve(false);image.src=getComputedStyle(e).backgroundImage.slice(5,-2);
        })"""), term + " picture loads"
        assert page.evaluate("youngSpoken.length") > 0
        expect(page.locator("#word-input,.word-blank")).to_have_count(0)
        if index == 0:
            assert page.evaluate("youngSpoken") == [term]
            action("hearExample").click()
            wait_until(page, "youngSpoken.length>=2")
            assert page.evaluate("youngSpoken") == [term, page.locator(".young-example").text_content()]
            page.screenshot(path=str(output / "young-words-teach-mobile.png"), full_page=True)
        action("findYoungWord").click()
        choices = page.locator(".young-choice")
        expect(choices).to_have_count(3)
        assert all(not text.strip() for text in choices.all_text_contents()), "No printed answer labels on picture choices"
        for image in choices.locator('[role="img"]').all():
            assert image.get_attribute("aria-label") not in expected
        if index == 0:
            wrong = page.locator('.young-choice:not([data-young-choice="ko-word-0-0"])').first
            wrong.click()
            expect(page.locator(".young-choice-help")).to_contain_text("한 번 더")
            assert stats()["tested"] == 0
            page.screenshot(path=str(output / "young-words-choice-mobile.png"), full_page=True)
        page.locator(f'.young-choice[data-young-choice="ko-word-0-{index}"]').click()
        expect(page.locator("[data-word-feedback]")).to_be_visible()
        expect(page.locator(".young-term")).to_have_text(term)
        expect(page.locator(".young-feedback-line")).to_be_visible()
        assert stats()["tested"] == 0
        action("nextWord").click()
    expect(page.locator(".young-word h2")).to_have_text("여덟 낱말을 함께 봤어요!")
    saved = profile()
    records = saved["wordMemory"]["records"]
    assert len(records) == 8 and all("baseline" not in r and r["firstCheck"] is None for r in records)
    assert saved["answered"] == saved["correct"] == saved["xp"] == 0

    # Writing is a deliberate extra after teaching, and never a blind result.
    page.locator('[data-go="home"]:visible').first.click()
    page.locator('[data-go="words"]:visible').first.click()
    action("startYoungWord").click()
    page.locator(".young-write-option summary").click()
    action("writeYoungWord").click()
    expect(page.locator('[data-young-phase="write"]')).to_be_visible()
    expect(page.locator(".young-writing-model")).to_have_text("나비")
    page.locator("#word-input").fill("나비")
    page.locator('#word-answer [type="submit"]').click()
    expect(page.locator("[data-word-feedback]")).to_be_visible()
    assert stats()["tested"] == 0
    assert "baseline" not in profile()["wordMemory"]["records"][0]

    # A seven-day check stays behind an explicit no-help choice.
    page.clock.set_fixed_time(start + timedelta(days=8))
    page.reload()
    expect(page.locator('[data-young-phase="ready"]')).to_be_visible()
    page.locator(".young-write-option summary").click()
    expect(action("writeYoungWord")).to_have_text("도움 없이 떠올리기")
    action("writeYoungWord").click()
    expect(page.locator("#word-input")).to_be_visible()
    expect(page.locator(".word-exercise")).not_to_contain_text("나비")
    expect(page.locator(".word-exercise")).to_contain_text("꽃잎 위에")
    expect(page.locator(".word-exercise .picture-tile")).to_have_count(0)
    page.locator("#word-input").fill("나비")
    page.locator('#word-answer [type="submit"]').click()
    expect(page.locator("[data-word-feedback]")).to_be_visible()
    assert stats()["tested"] == 1 and stats()["paired"] == 0
    action("nextWord").click()
    pending = stats()["pendingChecks"]
    page.locator(".young-write-option summary").click()
    action("writeYoungWord").click()
    page.locator("#word-input").fill("아직 못 쓴 답")
    action("startYoungWord").click()
    expect(page.locator(".young-term")).to_have_text("모자")
    assert stats()["pendingChecks"] == pending - 1 and stats()["tested"] == 1
    assert profile()["wordMemory"]["records"][1]["omitted"] == 1

    # The old picture-only route uses the same assets, not emoji or answer names.
    page.goto(base + "?lang=ko#pictures")
    expect(page.locator("picture-words .picture-tile")).to_have_count(3)
    assert page.locator("[data-picture-choice]").all_text_contents() == ["", "", ""]
    for picture in page.locator("picture-words .picture-tile").all():
        assert picture.get_attribute("aria-label") not in expected
    for width in [320, 390, 768, 1280]:
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    assert not errors, errors
    ctx.close()


if __name__ == "__main__":
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser, base)
        if "--portable" in sys.argv:
            verify(browser, (ROOT / "열매스터디.html").as_uri())
        browser.close()
    print("YOUNG_WORDS_BROWSER_OK 8 guided words, real pictures, retry, optional writing, delayed recall, legacy picture route")
