"""Touch tests in Chromium, not a substitute for listening on a real phone."""
import sys
from browser import BROWSER_CHANNEL, expect, serving, sync_playwright, wait_until

def verify(url):
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel=BROWSER_CHANNEL)
        for width,ua in [(360,"Chrome/136.0.0.0"),(390,"SamsungBrowser/28.0 Chrome/130.0.0.0")]:
            p=b.new_page(viewport=dict(width=width,height=800),has_touch=True,is_mobile=True,
                user_agent=f"Mozilla/5.0 (Linux; Android 15; SM-S931N) AppleWebKit/537.36 (KHTML, like Gecko) {ua} Mobile Safari/537.36")
            p.set_default_timeout(8000)
            errors=[]
            p.on("pageerror",lambda e:errors.append(str(e)))
            p.add_init_script("""window.log=[]; window.buffers=[];window.rejectPlay=false;
              const play=HTMLMediaElement.prototype.play;
              HTMLMediaElement.prototype.play=function(){
                log.push(this);return rejectPlay?Promise.reject(Error("test")):play.call(this);
              };
              const start=AudioBufferSourceNode.prototype.start;
              AudioBufferSourceNode.prototype.start=function(...args){buffers.push(this.buffer.duration);return start.apply(this,args)};
              Object.defineProperty(window,'speechSynthesis',{value:undefined});""")
            def tap(selector, lang, text):
                loc=p.locator(selector)
                expect(loc).to_have_attribute("data-sound",text)
                n=p.evaluate("log.length")
                loc.tap()
                wait_until(p,"n=>log.length===n+1 && log[n].currentTime>0",arg=n,timeout=6)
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
                  for(const uri of new Set([...Object.values(portableJamo),...Object.values(alphabetClips)])){
                    const bytes=Uint8Array.from(atob(uri.split(",")[1]),c=>c.charCodeAt(0));
                    const b=await ctx.decodeAudioData(bytes.buffer);
                    const peak=b.getChannelData(0).reduce((m,x)=>Math.max(m,Math.abs(x)),0);
                    rows.push([b.duration,peak]);
                  }
                  await ctx.close();return rows;
                }""")
                assert len(rows)==97 and all(0.4<d<4 and 0.08<peak<1.1 for d,peak in rows),rows
            assert not errors,errors
            p.context.close()
        b.close()
    print("TOUCH_AUDIO_OK 97 distinct recordings decoded, 26 pairs, Hangul taps and fallback, Android UA simulation")

if __name__=="__main__":
    if len(sys.argv)>1: verify(sys.argv[1])
    else:
        with serving() as url: verify(url)
