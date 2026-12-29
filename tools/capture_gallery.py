"""Capture the live layout of the local checkout in new, isolated profiles."""
import sys
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests"))
from browser import BROWSER_CHANNEL, check_listening_covers, choose_language, serving, wait_until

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
        print("GALLERY_OK",label,flush=True)
    except Exception:
        page.screenshot(path=DEST/f"failed-{label}.png")
        print("GALLERY_FAILURE",label,fail,flush=True)
        raise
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
        client.close()
