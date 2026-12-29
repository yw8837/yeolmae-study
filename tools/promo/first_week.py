"""Export first-week layouts and bundle the post drafts with local media."""
from pathlib import Path
from shutil import copyfile
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "marketing" / "first-week"
PREVIEW = ROOT / "output" / "promo"


def render():
    from playwright.sync_api import sync_playwright
    KIT.mkdir(parents=True, exist_ok=True)
    PREVIEW.mkdir(parents=True, exist_ok=True)
    for scene in ("cafe", "postcard"):
        copyfile(PREVIEW / "captures" / (scene + ".png"), KIT / (scene + ".png"))
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1080, "height": 1920})
        page.goto(Path(__file__).with_name("first-week.html").as_uri())
        page.evaluate("document.fonts.ready")
        assert page.locator("article").count() == 6
        assert page.locator("header img").count() == 6
        page.evaluate("Promise.all([...document.images].map(el=>el.decode()))")
        for panel in page.locator("article").all():
            name = panel.get_attribute("id")
            assert panel.evaluate("""el => el.scrollWidth===1080 && el.scrollHeight===el.clientHeight &&
              Array.from(el.children).every(c=>c.offsetLeft>=0 && c.offsetLeft+c.offsetWidth<=1080)"""), name
            panel.screenshot(path=KIT / (name + ".png"))
        page.add_style_tag(content="""body{display:grid;grid-template-columns:repeat(3,1080px);
          width:3240px;transform:scale(.34);transform-origin:top left;gap:8px}
          article{outline:4px solid #bbb}""")
        page.set_viewport_size({"width":1108,"height":1115})
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=PREVIEW / "first-week-proof.png")
        browser.close()


def bundle():
    extras = [ROOT / "marketing" / (stem + ext) for stem in ("review-24", "sounds-8")
              for ext in (".mp4", ".srt")]
    extras.extend(KIT / f"{name}.png" for name in ("cafe", "postcard"))
    assets = [KIT / f"feed-{i}.png" for i in range(1,5)] + [KIT / f"story-{i}.png" for i in (1,2)]
    sources = assets + extras + [KIT / "첫주게시안.md", KIT / "복사용.txt"]
    archive = ROOT / "output" / "열매스터디-첫주-스레드-인스타.zip"
    with ZipFile(archive, "w", ZIP_DEFLATED) as package:
        for item in sources:
            package.write(item, item.name)
    with ZipFile(archive) as package:
        assert package.testzip() is None and len(package.namelist()) == len(sources)
        for item in sources:
            assert package.read(item.name) == item.read_bytes()
    print("FIRST_WEEK_OK", archive, len(sources))


if __name__ == "__main__":
    render()
    bundle()
