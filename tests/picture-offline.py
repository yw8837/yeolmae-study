"""Open a saved picture lesson without a network and verify both decoded atlases."""
import sys
from playwright.sync_api import expect, sync_playwright
from browser import wait_until, BROWSER_CHANNEL, ROOT, serving


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
        page = ctx.new_page()
        page.goto(base + "?lang=ja#picturecards")
        page.evaluate("navigator.serviceWorker.ready.then(() => true)")
        wait_until(page, "!!navigator.serviceWorker.controller")
        page.locator("[data-action=startPictureRound]").click()
        expect(page.locator(".picture-term")).to_have_text("蝶")
        ctx.set_offline(True)
        page.reload()
        expect(page.locator(".picture-term")).to_have_text("蝶")
        for sample in ("tile-나비", "tile-water"):
            dimensions = page.evaluate("""async sample => {
              const e=document.createElement('span');e.className='picture-tile '+sample;
              document.body.append(e);
              const url=getComputedStyle(e).backgroundImage.slice(5,-2); e.remove();
              const image=new Image();image.src=url;await image.decode();
              return [image.naturalWidth,image.naturalHeight];
            }""", sample)
            assert dimensions[0] >= 400 and dimensions[1] >= 200, (sample, dimensions)
        page.locator("[data-action=tryPictureCard]").click()
        expect(page.locator(".picture-card-options button")).to_have_count(3)
        page.get_by_role("button", name="蝶", exact=True).click()
        expect(page.locator(".picture-card-feedback")).to_contain_text("찾았어요")
        ctx.close()
        page = browser.new_page()
        page.goto((ROOT / "열매스터디.html").as_uri() + "?lang=en#picturecards")
        page.locator("[data-action=startPictureRound]").click()
        expect(page.locator(".picture-term")).to_have_text("butterfly")
        assert "data:image/webp;base64," in page.locator(".picture-study .picture-tile").evaluate(
            "e => getComputedStyle(e).backgroundImage")
        browser.close()
    print("PICTURE_OFFLINE_OK offline resume, both decoded atlases, answer feedback; portable image")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as url:
            verify(url)
