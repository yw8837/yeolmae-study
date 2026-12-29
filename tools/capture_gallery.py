"""Capture the live layout of the local checkout in new, isolated profiles."""
import sys
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests"))
from browser import BROWSER_CHANNEL, check_listening_covers, choose_language, serving, show_reading_contrast, wait_until

DEST = ROOT / "output" / "gallery"
START = datetime(2026, 12, 15, 3, tzinfo=timezone.utc)


def capture(browser, url, lang, width, height, theme, level=0):
    ctx=browser.new_context(viewport={"width":width,"height":height}, has_touch=width<=768,
        is_mobile=width<=768, reduced_motion="reduce", service_workers="block",
        color_scheme=theme, locale="ko-KR", timezone_id="Asia/Seoul")
    page=ctx.new_page()
    fail=[]
    page.on("pageerror",lambda err:fail.append(str(err)))
    page.clock.set_fixed_time(START)
    page.set_default_timeout(16000)
    f=page.locator
    label=f"{lang}{level}-{width}-{theme}"

    def snap(tag):
        page.evaluate("document.fonts.ready")
        page.evaluate("Promise.all(Array.from(document.images,im=>im.decode().catch(()=>null)))")
        assert not fail, fail
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),label
        page.screenshot(path=DEST/f"{tag}-{label}.png", animations="disabled")

    try:
        page.goto(url, wait_until="domcontentloaded", timeout=60000)
        choose_language(page,lang)
        if level:
            f("#desk-level").select_option(str(level))
            expect(f("#desk-level")).to_be_enabled()
            expect(f("#desk-level")).to_have_value(str(level))
        expect(f("#trial-round .primary")).to_be_enabled()
        expect(f("[data-listen-start=shelf]")).to_have_count(1)
        expect(f("[data-postcard]")).to_have_count(1)
        page.evaluate("window.scrollTo(0,0)")
        assert page.url==url, page.url
        snap("home")
        if level==0:
            # The same help links must remain reachable without a keyboard
            # or an account, including the letter row on a small screen.
            help_button=f(".lobby-help > summary")
            help_button.click()
            expect(f(".guide-start .guide-link")).to_be_visible()
            expect(f(".guide-topic")).to_have_count(7)
            help_button.evaluate("e=>e.scrollIntoView({block:'start'})")
            snap("guide")
            help_button.click()
            page.evaluate("window.scrollTo(0,0)")
        f("[data-postcard]").click()
        expect(f(".postal-board")).to_be_visible()
        wait_until(page, """async()=>{
          const board=document.querySelector(".postal-board");
          const img=new Image();
          img.src=getComputedStyle(board,"::before").backgroundImage.slice(5,-2);
          await img.decode();
          return img.naturalWidth===1344 && img.naturalHeight===896;
        }""")
        snap("postcard")
        page.keyboard.press("Escape")
        expect(f("dialog.postcards")).to_have_count(0)
        f("[data-listen-start=shelf]").click()
        story_levels={"ko":(0,4,5,6,9),"en":(4,5,6),"ja":(2,3,4)}
        mode="story" if level in story_levels[lang] else "scene"
        expect(f(f".ear-line[data-ear={mode}]")).to_have_count(3)
        if level>=2 and (lang,level)!=("ko",7):
            assert f(".ear-story").bounding_box()["y"] < f("[data-ear=counter]").bounding_box()["y"]
            assert f(".ear-story").bounding_box()["y"] < f("[data-ear=words]").bounding_box()["y"]
        check_listening_covers(page)
        snap("listen-menu")
        f("[data-ear=auto]").click()
        f("[data-ear=format][data-mode=story]").click()
        f("[data-ear=story]").last.click()
        expect(f("[data-ear=story-pick]")).to_have_count(3)
        assert f(".ear-sheet").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        snap("story")
        f("[data-ear=story-help]").click()
        expect(f(".meaning-lines li")).to_have_count(3)
        f("[data-ear=story-pick]").last.click()
        f("[data-ear=story-submit]").click()
        expect(f(".meaning-evidence")).to_be_visible()
        snap("story-result")
        if level==4 and lang=="ja":
            page.keyboard.press("Escape")
            expect(f("dialog[open]")).to_have_count(0)
            f(".voca-invite").click()
            expect(f("#word-level option:checked")).to_contain_text("N1")
            expect(f("[data-word-study] h2")).to_have_text("経緯")
            page.evaluate("document.fonts.ready")
            assert f("[data-word-round=cover]").evaluate("""e=>{
              const box=e.getBoundingClientRect(), bar=document.querySelector(".mobile-nav");
              return box.height>=44 && box.bottom<=bar.getBoundingClientRect().top+1 &&
                e.contains(document.elementFromPoint(box.x+box.width/2,box.bottom-3));
            }""")
            snap("first-n1")
            f("[data-word-round=cover]").tap()
            expect(f(".voca-page")).not_to_contain_text("いきさつ")
            f("#word-input").fill("イキサツ")
            f("#word-answer [type=submit]").tap()
            expect(f(".word-feedback-status")).to_have_text("가리고 써서 맞혔어요!")
            expect(f("[data-word-feedback] .jp-audio")).to_have_text(["けいい","いきさつ"])
            snap("readings")
        print("GALLERY_OK",label,flush=True)
    except Exception:
        page.screenshot(path=DEST/f"failed-{label}.png")
        print("GALLERY_FAILURE",label,fail,flush=True)
        raise
    finally:
        ctx.close()


def capture_contrast(browser, url):
    # Create one overdue card in an empty, isolated profile. No existing user
    # progress, account session or real-world score is used in the gallery.
    ctx=browser.new_context(viewport={"width":390,"height":844}, has_touch=True,
        is_mobile=True, reduced_motion="reduce", service_workers="block",
        color_scheme="light", locale="ko-KR", timezone_id="Asia/Seoul")
    try:
        p=ctx.new_page()
        fail=[]
        p.on("pageerror",lambda err:fail.append(str(err)))
        p.clock.set_fixed_time(START)
        def capture_keyboard(page):
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            page.screenshot(path=DEST/"kana-input-ja-390-light.png", animations="disabled")
        show_reading_contrast(p,url,on_keyboard=capture_keyboard)
        p.evaluate("document.fonts.ready")
        assert not fail and p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),fail
        p.screenshot(path=DEST/"contrast-ja-390-light.png", animations="disabled")
        summary=p.locator(".jp-usage summary")
        # Use a pointer so a transient Android tap highlight is not captured.
        summary.click()
        expect(p.locator(".jp-usage[open]")).to_contain_text("이사하는 데 하루 걸렸어요.")
        p.screenshot(path=DEST/"contrast-example-ja-390-light.png", animations="disabled")
        summary.tap()
        p.locator("[data-graded=next]").tap()
        expect(p.locator(".retry-line")).to_contain_text("店は毎月一日に休みます。")
        assert not fail and p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),fail
        p.screenshot(path=DEST/"contrast-retry-ja-390-light.png", animations="disabled")
        print("GALLERY_CONTRAST_OK",flush=True)
    finally:
        ctx.close()


if __name__=="__main__":
    DEST.mkdir(parents=True,exist_ok=True)
    with serving() as url, sync_playwright() as pw:
        client=pw.chromium.launch(channel=BROWSER_CHANNEL)
        for layout in [("ja",390,844,"light"),("ko",320,568,"light"),("en",1360,900,"light"),
                       ("ja",320,568,"light",4),("ko",360,780,"dark",9),("en",768,1024,"light",5),
                       ("ko",640,360,"light",6),("ja",412,915,"dark",3)]:
            capture(client,url,*layout)
        capture_contrast(client,url)
        client.close()
