"""Touch tests in Chromium, not a substitute for listening on a real phone."""
import sys
from browser import BROWSER_CHANNEL, expect, serving, sync_playwright, wait_until

def verify(url):
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel=BROWSER_CHANNEL,args=["--mute-audio"])
        for width,ua in [(360,"Chrome/136.0.0.0"),(390,"SamsungBrowser/28.0 Chrome/130.0.0.0")]:
            p=b.new_page(viewport=dict(width=width,height=800),has_touch=True,is_mobile=True,
                user_agent=f"Mozilla/5.0 (Linux; Android 15; SM-S931N) AppleWebKit/537.36 (KHTML, like Gecko) {ua} Mobile Safari/537.36")
            p.set_default_timeout(8000)
            if url.startswith("https://"):
                # Separate uncached document navigation from tap-to-audio timing.
                p.set_default_navigation_timeout(30000)
            errors=[]
            p.on("pageerror",lambda e:errors.append(str(e)))
            p.add_init_script("""window.log=[]; window.buffers=[];window.bufferEnds=[];window.rejectPlay=false;window.stallPlay=false;
              const play=HTMLMediaElement.prototype.play;
              HTMLMediaElement.prototype.play=function(){
                log.push(this);
                if(stallPlay) return new Promise(()=>{});
                return rejectPlay?Promise.reject(Error("test")):play.call(this);
              };
              const start=AudioBufferSourceNode.prototype.start;
              AudioBufferSourceNode.prototype.start=function(...args){
                const startAt=this.context.currentTime;
                buffers.push(this.buffer.duration);
                this.addEventListener('ended',()=>bufferEnds.push(this.context.currentTime-startAt));
                return start.apply(this,args);
              };
              Object.defineProperty(window,'speechSynthesis',{value:undefined});""")
            def tap(selector, lang, text):
                loc=p.locator(selector)
                expect(loc).to_have_attribute("data-sound",text)
                n=p.evaluate("log.length")
                loc.tap()
                try:
                    wait_until(p,"n=>log.length===n+1 && log[n].currentTime>0",arg=n,timeout=6)
                except AssertionError as exc:
                    details=p.evaluate("""() => ({
                      plays:log.length, current:log.at(-1)?.currentTime, paused:log.at(-1)?.paused,
                      ready:log.at(-1)?.readyState, error:log.at(-1)?.error?.code, buffers,
                      visible:document.visibilityState, status:document.querySelector('[data-letter-status]')?.textContent
                    })""")
                    raise AssertionError((width,selector,text,n,details,errors)) from exc
                assert p.evaluate("""([lang,text])=>log.at(-1).src===hangulAudio.clipFor(text,lang)
                  && !log.at(-1).error && log.slice(0,-1).every(a=>a.paused)""",[lang,text]),text
            p.goto(url+"?lang=ko#home")
            tap(".cover-listen","ko","기역")
            tap(".cover-listen","ko","기역")
            p.locator('.lesson-cover [data-go="basics"]').tap()
            tap('.hangul-sounds [data-sound="기역"]',"ko","기역")
            tap('study-letters [data-sound="기역"]',"ko","기역")
            p.evaluate("rejectPlay=true")
            p.locator('study-letters [data-sound="기역"]').tap()
            wait_until(p,"buffers.length===1 && buffers[0]>0.4")
            wait_until(p,"bufferEnds.length===1 && bufferEnds[0]>=buffers[0]-0.05",timeout=6)
            # A player can resolve neither success nor failure. Exercise the
            # real 1.6s watchdog and require full output from the second decoder.
            p.evaluate("rejectPlay=false;stallPlay=true")
            p.locator('study-letters [data-sound="기역"]').tap()
            wait_until(p,"bufferEnds.length===2 && bufferEnds[1]>=buffers[1]-0.05",timeout=6)
            assert p.evaluate("buffers.length===2 && buffers[1]===buffers[0] && log.every(a=>a.paused)")
            p.goto(url+"?lang=en#basics")
            for sound in ["A","apple","ant"]:
                tap(f'.alphabet-demo [data-sound="{sound}"]',"en",sound)
            if width==360:
                expected="apple bag cat dog egg fish goat hat ink jam kite lamp map net ox pen queen red sun ten up van web box yes zip".split()
                for idx,word in enumerate(expected):
                    if idx%5==0: p.locator('[name=letter-set]').select_option(str(idx//5))
                    for n,text in enumerate([chr(65+idx),word],1):
                        tap(f".alphabet-pairs>div:nth-child({idx%5+1}) button:nth-child({n})","en",text)
                rows=p.evaluate("""async()=>{
                  const ctx=new AudioContext(), rows=[];
                  const ko=window.portableJamo||window.letterSources.ko;
                  const en=window.alphabetClips||window.letterSources.en;
                  for(const uri of new Set([...Object.values(ko),...Object.values(en)])){
                    const bytes=uri.startsWith('data:')?
                      Uint8Array.from(atob(uri.split(",")[1]),c=>c.charCodeAt(0)).buffer:
                      await (await fetch(uri)).arrayBuffer();
                    const b=await ctx.decodeAudioData(bytes);
                    const peak=b.getChannelData(0).reduce((m,x)=>Math.max(m,Math.abs(x)),0);
                    rows.push([b.duration,peak]);
                  }
                  await ctx.close();return rows;
                }""")
                assert len(rows)==97 and all(0.4<d<4 and 0.08<peak<1.1 for d,peak in rows),rows
            assert not errors,errors
            p.context.close()
        b.close()
    print("TOUCH_AUDIO_OK 97 distinct recordings decoded, 26 pairs, Hangul taps, rejection and stall fallback through end, Android UA simulation")

if __name__=="__main__":
    if len(sys.argv)>1: verify(sys.argv[1])
    else:
        with serving() as url: verify(url)
