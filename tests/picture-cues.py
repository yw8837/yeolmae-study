"""Check the cue before the choice in two Korean picture games. No existing profile."""
from base64 import b64encode
import sys
from datetime import datetime, timedelta, timezone
from browser import verify_korean_picture_clip, BROWSER_CHANNEL, ROOT, KEY, expect, serving, sync_playwright, wait_until


def verify(browser, base):
    webkit=browser.browser_type.name=="webkit"
    ctx=browser.new_context(viewport={"width":320,"height":568},is_mobile=True,has_touch=True,
        reduced_motion="reduce",timezone_id="Asia/Seoul",service_workers="block")
    # First use a real single-word recording on Chromium. Then deliberately delay
    # the fallback voice, including events arriving after cancellation or navigation.
    ctx.add_init_script("""window.pending=[];window.media=[];window.mode="real";
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        media.push(this);
        this.muted=true;
        return mode==="real"?play.call(this):Promise.reject(new Error("blocked"));
      };
      for(const k of ["AudioContext","webkitAudioContext"])
        Object.defineProperty(window,k,{value:undefined,configurable:true});
      window.SpeechSynthesisUtterance ??= class {constructor(text){this.text=text;}};
      Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
        cancel(){},getVoices(){return []},speak(u){
          pending.push(u);
          if(mode==="off")u.onerror?.({error:"voice-unavailable"});
        }
      }});""")
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))
    now=datetime(2026,12,15,2,tzinfo=timezone.utc)
    page.clock.set_fixed_time(now)
    loc=page.locator
    game=loc("picture-words")
    out=ROOT/"output"/("cues-webkit" if webkit else "cues-live" if base.startswith("https:")
                       else "cues-file" if base.startswith("file:") else "cues-web")
    out.mkdir(parents=True,exist_ok=True)

    def shot(name,controls):
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),name
        assert loc(controls).evaluate_all("""els=>els.length>0 && els.every(e=>{
          const r=e.getBoundingClientRect();
          return r.height>=44 && r.width>=44 && r.top>=0 && r.bottom<=innerHeight &&
            e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })"""),name
        page.screenshot(path=out/(name+".png"))

    def painted(tile):
        # A successful Image.onload alone did not guarantee CSS painted a
        # previously failed sprite. Verify colour variation inside the tile.
        png=b64encode(tile.screenshot()).decode("ascii")
        assert page.evaluate("""async data=>{
          const image=new Image();
          image.src="data:image/png;base64,"+data;
          await image.decode();
          const ctx=document.createElement("canvas").getContext("2d");
          ctx.drawImage(image,0,0,48,48);
          const pixels=ctx.getImageData(6,6,36,36).data;
          const colours=new Set();
          for(let i=0;i<pixels.length;i+=4) colours.add((pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]);
          return colours.size>16;
        }""",png),"The picture tile is blank"

    def stats():
        return page.evaluate("""k=>{const db=JSON.parse(localStorage.getItem(k));
          const p=db.profiles.find(p=>p.id===db.active);
          const {seen,tested}=WordMemory.stats(p,MALSSI_WORDS,"ko");
          return [seen,tested,p.correct,p.answered,p.picnicDays||[]]}""",KEY)

    def target():
        wait_until(page,"document.querySelector('picture-words')?.loaded",timeout=10)
        word=game.evaluate("e=>e.targets[e.index].id")
        return game.locator(f'[data-picture-choice="{word}"]')

    def pending():
        wait_until(page,"pending.length>0",timeout=10)
        return page.evaluate("pending.at(-1).text")

    def finish_voice():
        page.evaluate("pending.at(-1).onend()")

    def early():
        assert game.evaluate("e=>!e.solved && e.missed.size===0")
        expect(game.locator("[data-picture-next]")).to_have_count(0)

    def picnic_right():
        return page.get_by_role("button",name=pending(),exact=True)

    try:
        simulate_loss=base.startswith("http://127.0.0.1")
        if simulate_loss:
            page.route("**/early-pictures.webp",lambda route:route.abort())
        page.goto(base+"?lang=ko#pictures",wait_until="domcontentloaded")
        expect(game).to_be_visible()
        if simulate_loss:
            expect(loc("[data-picture-reload]")).to_be_visible()
            expect(loc("[data-picture-choice]")).to_have_count(0)
            page.unroute("**/early-pictures.webp")
            loc("[data-picture-reload]").click()
        wait_until(page,"!!window.youngClips?.나비",timeout=20)
        first=target()
        painted(first.locator(".picture-tile"))
        assert game.evaluate("e=>e.round.map(w=>w.term)")==["나비","모자","우산"]
        area=".picture-controls button,[data-picture-choice]"
        shot("start",area)
        if not webkit:
            first.tap()
            early()
            wait_until(page,"media[0]?.ended && media[0].currentTime>0",timeout=10)
            assert verify_korean_picture_clip(page, 'media[0]', '나비', no_web_audio=True) == (True, None)
            assert page.evaluate("pending.length===0")
            expect(game.locator(".picture-sample")).to_have_count(0)
        else:
            page.evaluate("mode='late'")
            first.tap()
            assert pending()=="나비"
            early()
            finish_voice()
        first.tap()
        page.evaluate("mode='late';pending=[]")
        loc("[data-picture-next]").tap()
        second=target()
        second.tap()
        assert pending()=="모자"
        page.evaluate("pending[0].onstart?.()")
        second.tap()
        early()
        loc("[data-picture-sound]").tap()
        wait_until(page,"pending.length===2")
        page.evaluate("pending[0].onend();pending[0].onerror({error:'voice-unavailable'})")
        second.tap()
        early()
        expect(game.locator(".picture-sample")).to_have_count(0)
        hint=loc("[data-picture-hint]")
        hint.focus()
        hint.press("Enter")
        expect(loc("[data-picture-choice]").first).to_be_focused()
        expect(game.locator(".picture-sample .tile-모자")).to_be_visible()
        second.tap()
        loc("[data-picture-next]").tap()
        third=target()
        finish_voice()
        early()
        page.evaluate("mode='off'")
        loc("[data-picture-sound]").tap()
        expect(game.locator(".picture-sample .tile-우산")).to_be_visible()
        painted(game.locator(".picture-sample .tile-우산"))
        shot("match",area)
        wrong=loc('[data-picture-choice]:not(:has(.tile-우산))').first
        wrong.tap()
        expect(wrong).to_be_disabled()
        third.tap()
        expect(game.locator("[data-picture-redo]")).to_be_visible()
        shot("retry","[data-picture-redo],[data-action=finishPictures]")
        assert stats()[:4]==[0,0,0,0]
        loc("[data-picture-redo]").tap()
        expect(game).to_contain_text("1 / 1")
        target()
        loc("[data-picture-hint]").tap()
        target().tap()
        loc("[data-action=finishPictures]").tap()
        expect(loc(".page-home")).to_be_visible()
        assert stats()[:4]==[3,0,0,0]
        loc(".wordmark").click()
        page.evaluate("mode='late';pending=[]")
        loc("[data-mini=picnic]").first.tap()
        for i in range(3):
            expect(loc(".picnic-caption")).to_contain_text(f"{i+1} / 3")
            # A rapid multi-tap on the same spot is deliberately ignored.
            loc("[data-picnic-action=learn-next]").click()
        wait_until(page,"pending.length>0 && !!document.querySelector('.picnic-listen[aria-busy]')")
        page.evaluate("window.firstPrompt=pending.at(-1)")
        picnic_right().tap()
        expect(loc(".picnic-miss,.picnic-packed-word")).to_have_count(0)
        expect(loc(".picnic-caption")).to_contain_text("1 / 4")
        loc("[data-picnic-action=replay]").tap()
        wait_until(page,"pending.at(-1)!==firstPrompt")
        page.evaluate("firstPrompt.onend();firstPrompt.onerror({error:'voice-unavailable'})")
        picnic_right().tap()
        expect(loc(".picnic-miss,.picnic-packed-word,.picnic-sample")).to_have_count(0)
        finish_voice()
        picnic_right().tap()
        expect(loc(".picnic-packed-word")).to_be_visible()
        for step in range(2,5):
            page.evaluate("pending=[]")
            loc("[data-picnic-action=more]").tap()
            right=picnic_right()
            if step==2:
                loc("[data-picnic-action=hint]").tap()
                finish_voice()
                expect(loc(".picnic-sample")).to_have_attribute("aria-label",pending())
                expect(loc("[data-picnic-action=hint]")).to_have_count(0)
                shot("picnic",".picnic-controls button,.picnic-choice")
            elif step==3:
                # A speech engine that never signals start, failure or end.
                expect(loc(".picnic-sample")).to_be_visible(timeout=8500)
                expect(loc("[data-picnic-status]")).to_contain_text("소리가 안 들려요")
            else:
                finish_voice()
                other=next(c for c in loc(".picnic-choice").all() if c.get_attribute("aria-label")!=pending())
                other.tap()
                expect(other).to_be_disabled()
            right.tap()
        expect(loc('[data-picnic-reward=saved]')).to_be_visible()
        loc(".picnic-receipt summary").tap()
        receipt=loc(".picnic-receipt")
        for part in ["한 번에 담은 음식 1개","짝지은 음식 2개","다시 골라 담은 음식 1개"]:
            expect(receipt).to_contain_text(part)
        loc("[data-picnic-action=again]").scroll_into_view_if_needed()
        page.screenshot(path=out/"receipt.png")
        assert stats()==[3,0,0,0,["2026-12-15"]]
        loc("[data-mini-close]").tap()
        page.clock.set_fixed_time(now+timedelta(days=1))
        page.goto(base+"?lang=ko#pictures",wait_until="domcontentloaded")
        expect(game).to_be_visible()
        target()
        assert game.evaluate("e=>e.round.map(w=>w.term)")==["바다","사자","하마"]
        page.evaluate("mode='late';pending=[]")
        loc("[data-picture-sound]").tap()
        assert pending()=="바다"
        finish_voice()
        target().tap()
        assert stats()==[3,0,0,0,["2026-12-15"]]
        assert not errors,errors
        print("PICTURE_CUES_OK",browser.browser_type.name,"late, silent, replay, hint, redo, counts, next day")
    finally:
        ctx.close()


if __name__=="__main__":
    args=[a for a in sys.argv[1:] if a!="--webkit"]
    with serving() as url,sync_playwright() as pw:
        browser=pw.webkit.launch() if "--webkit" in sys.argv else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            verify(browser,args[0] if args else url)
        finally:
            browser.close()
