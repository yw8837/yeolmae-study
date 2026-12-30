"""Open a saved picture lesson without a network and verify both decoded atlases."""
import sys
from playwright.sync_api import expect, sync_playwright
from browser import wait_until, BROWSER_CHANNEL, ROOT, serving


def play(page, role, suffix):
    page.evaluate("""() => {
      if (window.mediaPath) return;
      window.mediaPath=[];
      const old=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(...args){
        const path=new URL(this.src).pathname;
        this.addEventListener('ended',() => {
          if(!this.error && this.ended && this.currentTime>0) mediaPath.push(path);
        },{once:true});
        return old.apply(this,args);
      };
    }""")
    prev = page.evaluate("mediaPath.length")
    page.locator(f'[data-picture-voice="{role}"]').click()
    wait_until(page, "n=>mediaPath.length>n", arg=prev)
    assert page.evaluate("mediaPath.at(-1)").endswith(suffix)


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
        sample_url = "/picture-lines/card-ja-butterfly.mp3"
        untouched = "/picture-lines/card-ja-hat.mp3"
        assert not page.evaluate("async url=>!!await caches.match(url)", sample_url)
        play(page, "example", sample_url)
        wait_until(page, "async url=>!!await caches.match(url)", arg=sample_url)
        ctx.set_offline(True)
        page.reload()
        expect(page.locator(".picture-term")).to_have_text("蝶")
        play(page, "example", sample_url)
        assert not page.evaluate("async url=>!!await caches.match(url)", untouched)
        assert page.evaluate("""async url => {
          const r=await fetch(url,{headers:{Range:'bytes=50-99'}});
          return r.status===206 && (await r.arrayBuffer()).byteLength===50;
        }""", sample_url)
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
        for term in ("帽子", "傘"):
            page.locator("[data-action=nextPictureCard]").click()
            expect(page.locator(".picture-study .picture-term")).to_have_text(term)
            page.locator("[data-action=tryPictureCard]").click()
            page.get_by_role("button", name=term, exact=True).click()
            expect(page.locator(".picture-card-feedback")).to_contain_text("찾았어요")
        page.locator("[data-action=nextPictureCard]").click()
        expect(page.locator(".picture-riddle")).to_be_visible()
        assert page.locator(".riddle-guide").evaluate("""async e=>{
          const img=new Image();
          img.src=getComputedStyle(e).backgroundImage.slice(5,-2);await img.decode();
          return img.naturalWidth>100 && img.naturalHeight===img.naturalWidth;
        }""")
        ctx.set_offline(False)
        n = page.evaluate("mediaPath.length")
        page.locator(".picture-riddle").click()
        wait_until(page, "n=>mediaPath.length>n", arg=n)
        selected = page.evaluate("mediaPath.at(-1)")
        assert selected.startswith("/picture-lines/riddle-ja-")
        wait_until(page, "async url=>!!await caches.match(url)", arg=selected)
        ctx.set_offline(True)
        page.locator(".riddle-game .voca-audio").click()
        wait_until(page, "n=>mediaPath.length>n", arg=n + 1)
        assert page.evaluate("mediaPath.at(-1)") == selected
        assert not page.evaluate("async ()=>!!await caches.match('/picture-lines/riddle-ja-train.mp3')")
        ctx.close()
        page = browser.new_page()
        page.goto((ROOT / "열매스터디.html").as_uri() + "?lang=en#picturecards")
        page.locator("[data-action=startPictureRound]").click()
        expect(page.locator(".picture-term")).to_have_text("butterfly")
        assert "data:image/webp;base64," in page.locator(".picture-study .picture-tile").evaluate(
            "e => getComputedStyle(e).backgroundImage")
        browser.close()
    print("PICTURE_OFFLINE_OK offline resume, selected example and riddle replay, unused absent, range request, both decoded atlases, answer feedback; portable image")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        with serving() as url:
            verify(url)
