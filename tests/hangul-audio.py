"""Check actual Hangul clip playback, isolation, replay and offline caching."""
import sys
from playwright.sync_api import expect, sync_playwright
from browser import wait_until, BROWSER_CHANNEL, ROOT, serving


def check(browser, url):
    ctx=browser.new_context(viewport={"width":320,"height":700}, reduced_motion="reduce")
    page=ctx.new_page()
    page.set_default_timeout(9000)
    if url.startswith("file:"):
        # Match the portable browser test's budget for loading the entire
        # embedded library from disk. Audio and interaction limits stay short.
        page.set_default_navigation_timeout(45000)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""window.players=[]; window.spoken=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
            players.push(this);return play.call(this);
        };
        speechSynthesis.speak=msg=>spoken.push(msg.text);""")
    page.goto(url+"?lang=ko#basics")
    if url.startswith("file:"):
        print("HANGUL_PORTABLE_OPEN_MS",page.evaluate("Math.round(performance.now())"))
    panel=page.locator("foundation-reading")
    expect(panel.locator("audio")).to_have_count(0)
    expect(panel.locator(".hangul-sounds button")).to_have_count(3)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    def tap(loc,sound):
        expect(loc).to_have_attribute("data-sound",sound)
        n=page.evaluate("players.length")
        loc.click()
        wait_until(page, "n=>players.length===n+1 && players[n].currentTime>0", arg=n)
        stem="-".join(format(ord(c),"x") for c in sound)
        assert page.evaluate("""stem=>{
            const el=players.at(-1);
            return el.src===(window.portableJamo?.[stem]||new URL('jamo/'+stem+'.mp3',location.href).href)
              && el.duration>0.25 && el.duration<1.6 && !el.error && spoken.length===0
              && players.slice(0,-1).every(e=>e.paused);
        }""",stem),sound
    for i,sound in enumerate(["기역","아","가"]):
        tap(panel.locator(".hangul-sounds button").nth(i),sound)
    wait_until(page, "players.at(-1).ended")
    assert page.evaluate("players.length===3")
    panel.locator("[data-foundation-try]").click()
    panel.locator('[data-foundation-pick="0"]').click()
    panel.locator("[data-foundation-next]").click()
    tap(panel.locator(".hangul-sounds button").first,"니은")
    tap(panel.locator(".hangul-sounds button").last,"나")
    if not url.startswith("file:"):
        page.evaluate("navigator.serviceWorker.ready")
        wait_until(page, "!!navigator.serviceWorker.controller")
        ctx.set_offline(True)
        page.reload()
    box=page.locator("study-letters")
    expect(box.locator(".letter-cards button").first).to_have_attribute("data-sound","기역")
    expect(box.locator(".letter-cards button").first).not_to_contain_text("가방")
    seen=set()
    for deck in range(4):
        box.locator("[name=alphabet]").select_option(str(deck))
        for group in range(box.locator("[name=letter-set] option").count()):
            box.locator("[name=letter-set]").select_option(str(group))
            for card in box.locator(".letter-cards button").all():
                glyph=card.locator("b").inner_text()
                name=card.locator("span:not(.sr-only)").inner_text()
                expect(card).to_have_accessible_name(f"{glyph} {name} 듣기")
                expect(card).to_have_attribute("data-sound",name)
                seen.add(name)
                tap(card,name)
    assert len(seen)==40
    box.locator("[data-recall=forward]").click()
    name=box.evaluate("e=>e.current.reading")
    box.locator("[data-pick-letter]").first.click()
    tap(box.locator("[data-action=letterSound]"),name)
    page.goto(url+"?lang=ko#home")
    page.locator(".listen-example summary").click()
    tap(page.locator(".foundation-audio .hangul-sounds button").first,"기역")
    assert not errors,errors
    ctx.close()


if __name__=="__main__":
    with serving() as local, sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL,args=["--mute-audio"])
        for target in sys.argv[1:] or [local,(ROOT/"열매스터디.html").as_uri()]:
            check(browser,target)
        browser.close()
    print("HANGUL_AUDIO_OK 40 isolated letter names, two syllables, no queued speech, offline, replay, home")
