"""Exercise collectible outfits without using an account or advancing a real lesson."""
import argparse
import hashlib
from contextlib import nullcontext
from datetime import date, timedelta
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser import BROWSER_CHANNEL, KEY, ROOT, choose_language, serving, wait_until

DAYS = [1, 2, 4, 7, 10, 14, 20, 28, 40, 60, 80, 100]
FILES = {
    "ko": [f"site/picture-audio/ko-{slug}.mp3" for slug in
           ("af43", "c6b0-c0b0", "baa8-c790", "be75", "bc30", "bcc4", "adf8-b9bc", "b208", "ce74-ba54-b77c")],
    "en": [f"site/voices/{name}.mp3" if "/" not in name else name for name in
           ("core-en0-129", "core-en1-139", "deck-en-hat", "deck-en-bread", "pair-boat",
            "tools/data/postcards/en-5581a046ff9c4ece.mp3", "core-en1-121", "core-en0-134")],
    "ja": [f"site/voices/core-ja{code}.mp3" if "/" not in code else code for code in
           ("0-288", "0-155", "0-159", "0-312", "0-370", "1-243", "site/kana/3048.mp3", "0-281", "0-054")],
}
for code, paths in FILES.items():
    paths.extend(f"site/listen/looks/look-{code}-{key}.mp3"
                 for key in (["photo"] if code == "en" else []) + ["dino", "magic", "crown"])

OBSERVE = """() => {
  const oldPlay=HTMLMediaElement.prototype.play;
  window.playedLooks=[];
  HTMLMediaElement.prototype.play=function(){
    const src=this.src, rate=this.playbackRate;
    this.addEventListener("ended",async ()=>{
      const data=src.startsWith("data:")?Uint8Array.from(atob(src.split(",")[1]),c=>c.charCodeAt(0)):
        new Uint8Array(await (await fetch(src)).arrayBuffer());
      const hash=await crypto.subtle.digest("SHA-256",data);
      playedLooks.push([rate,Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("")]);
    },{once:true});
    return oldPlay.call(this);
  };
}"""


def seed(page, count, outfit=None):
    # Make a sparse calendar. The gaps are deliberate, as rewards are cumulative.
    days = [(date(2026, 10, 8) - timedelta(days=i * 2)).isoformat() for i in range(count)]
    page.evaluate("""([key,days,outfit])=>{
      const db=JSON.parse(localStorage.getItem(key)),p=db.profiles[0];
      if(studyCloudLocal.ownerKey() || db.owner || db.profiles.length!==1 || db.active!==p.id)
        throw Error("Expected a disposable local profile");
      p.days=days;
      if(outfit===null)delete p.deskOutfit;
      else p.deskOutfit=outfit;
      localStorage.setItem(key,JSON.stringify(db));
    }""", [KEY, days, outfit])
    page.reload(wait_until="domcontentloaded", timeout=60000)
    expect(page.locator(".suit-shelf")).to_have_count(1)


def check_size(page, *, inside=True):
    page.evaluate("document.fonts.ready")
    issues = page.evaluate("""inside=>{
      const bad=[],box=document.querySelector("dialog.suit-room[open]");
      if(document.documentElement.scrollWidth>innerWidth)bad.push(["page",innerWidth,document.documentElement.scrollWidth]);
      const art=document.querySelector(".suit-open .traveler");
      if(art?.offsetWidth){
        const a=art.getBoundingClientRect(),b=art.parentElement.getBoundingClientRect();
        if(a.left<b.left-.5 || a.right>b.right+.5 || a.width<44)bad.push(["portrait",a.toJSON(),b.toJSON()]);
      }
      if(!box)return bad;
      const b=box.getBoundingClientRect();
      if(box.scrollWidth>box.clientWidth+1)bad.push(["width",box.scrollWidth,box.clientWidth]);
      if(inside && box.scrollHeight>box.clientHeight+2)bad.push(["height",box.scrollHeight,box.clientHeight]);
      for(const e of box.querySelectorAll("button:not([hidden])")){
        const r=e.getBoundingClientRect(), hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        if(r.width<43.9 || r.height<43.9 || r.left<b.left-1 || r.right>b.right+1 ||
           (inside && (r.bottom>b.bottom+1 || !e.contains(hit))))bad.push([e.className,r.width,r.height,r.x,r.y]);
      }
      return bad;
    }""", inside)
    assert not issues, (page.viewport_size, issues)


def walkthrough(browser, url, lang, width, height, theme, dest, local):
    ctx = browser.new_context(viewport={"width": width, "height": height}, has_touch=True,
                              is_mobile=True, reduced_motion="reduce", service_workers="block",
                              color_scheme=theme, locale="ko-KR", timezone_id="Asia/Seoul")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(12500)
    page.goto(url, wait_until="domcontentloaded", timeout=60000)
    choose_language(page, lang)
    f = page.locator
    box = f("dialog.suit-room")
    tiles = box.locator("[data-look]")
    shelf = f(".suit-shelf")
    wear = box.locator(".suit-wear")
    note = box.locator(".suit-goal")
    shortcut = f(".suit-open")

    def profile():
        return page.evaluate("studyCloudLocal.snapshot().profiles[0]")

    def snap(label):
        if dest:
            page.evaluate("document.fonts.ready")
            page.screenshot(path=dest / f"{label}-{lang}-{page.viewport_size['width']}.png", animations="disabled")

    def journal():
        if not page.evaluate("document.querySelector('.seed-path').open"):
            f(".seed-path summary").tap()
        shelf.tap()
        expect(box).to_be_visible()
        expect(tiles).to_have_count(12)

    expect(f(".desk-lesson .traveler")).to_be_visible()
    original = profile()
    journal()
    expect(wear).to_be_hidden()
    expect(box.locator(".waiting")).to_have_count(12)
    expect(box.locator("[data-suit-close]")).to_be_focused()
    await_ready = """async ()=>{
      for(const i of [0,6]){
        const el=document.querySelectorAll(".suit-rack .suit-cut")[i];
        const img=new Image();
        img.src=getComputedStyle(el).backgroundImage.split('"')[1];
        await img.decode();
        if(img.naturalWidth!==864 || img.naturalHeight!==576)throw Error("sprite atlas");
      }
    }"""
    page.evaluate(await_ready)
    page.evaluate(OBSERVE)
    origins = []
    for i, path in enumerate(FILES[lang]):
        tiles.nth(i).tap()
        expect(tiles.nth(i)).to_have_attribute("aria-pressed", "true")
        expect(wear).to_be_hidden()
        expect(note).to_contain_text(f"{DAYS[i]}일 공부하면" if i else "첫 공부")
        check_size(page)
        origins.append(tiles.first.bounding_box()["y"])
        if i == 9:
            snap("preview")
        box.locator("[data-suit-sound]").tap()
        wait_until(page, "i=>playedLooks.length>i", arg=i)
        heard = page.evaluate("playedLooks.at(-1)")
        assert heard == [1, hashlib.sha256((ROOT / path).read_bytes()).hexdigest()], (lang, i, heard, path)
    assert max(origins) - min(origins) <= 1, (lang, origins)
    # No automatic quiz on first visit. A deliberate switch masks every
    # picture, including the spoken control's accessible name.
    toggle = box.locator(".suit-mask")
    expect(toggle).to_have_attribute("aria-checked", "false")
    toggle.tap()
    expect(toggle).to_have_attribute("aria-checked", "true")
    for i in range(len(FILES[lang])):
        tiles.nth(i).tap()
        prompt = box.locator(".suit-info")
        expect(prompt.locator("strong, span[lang], h3")).to_have_count(0)
        expect(prompt.locator("[data-uncover]")).to_be_visible()
        expect(prompt.locator("[data-suit-sound]")).to_have_accessible_name("소리 듣기")
        check_size(page)
        origins.append(tiles.first.bounding_box()["y"])
        if i == 9:
            snap("recall")
            prompt.locator("[data-suit-sound]").tap()
            wait_until(page, "playedLooks.length===13")
            assert page.evaluate("playedLooks.at(-1)") == [1, hashlib.sha256(
                (ROOT / FILES[lang][i]).read_bytes()).hexdigest()]
            expect(prompt.locator("strong")).to_have_count(0)
        prompt.locator("[data-uncover]").tap()
        expect(prompt.locator("strong")).to_be_visible()
        expect(prompt.locator("[data-suit-sound]")).to_be_focused()
    assert max(origins) - min(origins) <= 1, (lang, origins)
    toggle.tap()
    expect(toggle).to_have_attribute("aria-checked", "false")
    page.keyboard.press("Escape")
    expect(box).to_have_count(0)
    assert profile() == original
    print("WARDROBE_LISTEN_OK", lang, len(FILES[lang]), "ended, matching hashes, locked preview, no score")

    # A malformed or unearned imported id must not cost this learner their study days.
    seed(page, 14, "crown")
    assert len(profile()["days"]) == 14 and not profile().get("deskOutfit")
    expect(shelf).to_contain_text("6/12")
    f("#desk-level").select_option(index=1)
    expect(shortcut).to_be_visible()
    check_size(page)
    before = profile()
    shortcut.tap()
    expect(box.locator(".waiting")).to_have_count(6)
    expect(box.locator(".suit-mask")).to_have_attribute("aria-checked","false")
    tiles.nth(6).tap()
    expect(note).to_have_text("6일 더 공부하면 입어요")
    assert tiles.nth(6).evaluate("e=>getComputedStyle(e).borderTopStyle")== "dashed"
    expect(wear).to_be_hidden()
    tiles.nth(5).tap()
    expect(wear).to_be_visible()
    expect(wear).to_be_enabled()
    check_size(page)
    snap("wear")
    wear.tap()
    expect(box).to_have_count(0)
    expect(f(".desk-lesson .suit-sheet-1.suit-pos-5")).to_be_visible()
    expect(shortcut).to_be_focused()
    assert profile() == {**before, "deskOutfit": "space"}
    page.reload(wait_until="domcontentloaded", timeout=60000)
    expect(f(".desk-lesson .suit-sheet-1.suit-pos-5")).to_be_visible()
    check_size(page)
    snap("desk")
    peer_language = "ko" if lang != "ko" else "ja"
    choose_language(page, peer_language)
    expect(f(".desk-lesson .in-costume")).to_be_visible()
    journal()
    expect(box.locator("[data-suit-sound] strong")).to_have_text("별" if peer_language == "ko" else "星")
    expect(box.locator("[data-wearing]")).to_have_attribute("data-look", "space")
    expect(wear).to_be_hidden()
    page.set_viewport_size({"width": height, "height": width})
    check_size(page)
    snap("landscape")
    box.locator(".suit-original").tap()
    expect(box).to_have_count(0)
    expect(f(".desk-lesson .travel-" + peer_language)).to_be_visible()
    assert "deskOutfit" not in profile()
    page.set_viewport_size({"width": width, "height": height})
    print("WARDROBE_WEAR_OK", lang, width, "sparse days, profile invariant, reload, switch, landscape, reset")
    if local and lang == "ko":
        seed(page, 100, "crown")
        journal()
        expect(box.locator(".waiting")).to_have_count(0)
        expect(box.locator("[data-wearing]")).to_have_attribute("data-look", "crown")
        check_size(page)
        snap("complete")
        page.evaluate("document.documentElement.style.fontSize='200%'")
        snap("large-text")
        check_size(page, inside=False)
        page.evaluate("document.documentElement.style.fontSize=''")
        # Storage errors roll back the selection and do not hide the problem.
        before = profile()
        page.evaluate("""key=>{
          const save=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){
            if(k===key)throw new DOMException("full","QuotaExceededError");
            return save.call(this,k,v);
          };
        }""", KEY)
        tiles.first.tap()
        wear.tap()
        expect(box.locator(".suit-status")).to_contain_text("저장")
        assert profile() == before
        print("WARDROBE_ROLLBACK_OK last reward, text enlargement, quota failure")
    if local and lang == "en":
        # Keep a wardrobe open in one tab as another tab changes account.
        # Synthetic keys only, no provider and no account API writes.
        seed(page, 20, "paint")
        journal()
        peer = ctx.new_page()
        peer.goto(url, wait_until="domcontentloaded", timeout=60000)
        expect(peer.locator(".suit-shelf")).to_have_count(1)
        person = profile()["id"]
        assert peer.evaluate("studyCloudLocal.useAccount('a'.repeat(64))")
        expect(box).to_have_count(0)
        assert profile()["id"] == person and profile()["deskOutfit"] == "paint"
        journal()
        tiles.first.tap()
        assert peer.evaluate("studyCloudLocal.useAccount('b'.repeat(64))")
        expect(box).to_have_count(0)
        assert profile()["id"] != person and "deskOutfit" not in profile()
        expect(f(".desk-lesson .in-costume")).to_have_count(0)
        assert peer.evaluate("studyCloudLocal.useAccount('a'.repeat(64))")
        wait_until(page, "studyCloudLocal.snapshot().profiles[0].deskOutfit==='paint'")
        expect(f(".desk-lesson .suit-sheet-2.suit-pos-0")).to_be_visible()
        assert peer.evaluate("studyCloudLocal.useAccount('')")
        wait_until(page, "!studyCloudLocal.ownerKey()")
        assert "deskOutfit" not in profile()
        peer.close()
        print("WARDROBE_ISOLATION_OK two tabs, two synthetic accounts, fresh guest")
    assert not errors, errors
    ctx.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("url", nargs="?")
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--lang", choices=FILES)
    opts = parser.parse_args()
    if opts.output:
        opts.output.mkdir(parents=True, exist_ok=True)
    with (nullcontext(opts.url) if opts.url else serving()) as origin, sync_playwright() as pw:
        client = pw.webkit.launch() if opts.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        for case in [("ko", 320, 568, "light"), ("ja", 390, 844, "dark"), ("en", 360, 740, "light")]:
            if not opts.lang or opts.lang == case[0]:
                walkthrough(client, origin, *case, opts.output, not opts.url)
        client.close()
