"""Touch tests in Chromium, not a substitute for listening on a real phone."""
import sys
from browser import BROWSER_CHANNEL, expect, serving, sync_playwright, wait_until

def quiz_speeds(p,url,width):
    # Start an ordinary Japanese lesson on an empty profile.
    p.goto(url+'?lang=ja#home')
    p.locator('.learner-paths > summary').tap()
    p.locator('[data-path-level="japanese"]').select_option("0")
    p.locator('[data-start-path="japanese"]:not([data-path-mode])').tap()
    glyph=p.locator('.kana-question-glyph').inner_text()
    assert glyph=="あ",glyph
    before=p.evaluate("studyCloudLocal.snapshot().profiles[0].run")
    def play(action,reject=False):
        n=p.evaluate('log.length')
        p.evaluate("reject=>{rejectPlay=reject;stallPlay=false}",reject)
        p.locator(f'[data-action="{action}"]').tap()
        if reject:
            wait_until(p,"n=>fallbacks.some(f=>f.tap===n && f.elapsed>0)",arg=n,timeout=8)
            return p.evaluate("""n=>{
               const matches=fallbacks.filter(f=>f.tap===n);
               if(matches.length!==1 || !log[n].paused) throw Error("overlapping playback");
               const {elapsed,buffer}=matches[0];
               if(elapsed<buffer.duration-0.05)throw Error("incomplete fallback");
               return [log[n].src,buffer.duration];
            }""",n)
        wait_until(p,"n=>log.length===n+1 && log[n].ended",arg=n,timeout=8)
        return p.evaluate("n=>[log[n].src,log[n].duration]",n)
    normal=play("speak")
    slow=play("speakSlow")
    print("KANA_PLAY_SECONDS",width,glyph,normal[1],slow[1],flush=True)
    assert slow[1]>normal[1]*1.2 and slow[0]!=normal[0],(normal,slow)
    other=play("speakSlow",True)
    assert other[0]==slow[0] and abs(other[1]-slow[1])<.06,other
    assert play("speak")==normal
    assert before==p.evaluate("studyCloudLocal.snapshot().profiles[0].run")
    p.evaluate("rejectPlay=false")


def verify(url):
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel=BROWSER_CHANNEL,args=["--mute-audio"])
        recovered=[]
        for width,ua in [(360,"Chrome/136.0.0.0"),(390,"SamsungBrowser/28.0 Chrome/130.0.0.0")]:
            p=b.new_page(viewport=dict(width=width,height=800),has_touch=True,is_mobile=True,
                user_agent=f"Mozilla/5.0 (Linux; Android 15; SM-S931N) AppleWebKit/537.36 (KHTML, like Gecko) {ua} Mobile Safari/537.36")
            p.set_default_timeout(8000)
            if url.startswith("https://"):
                # Separate uncached document navigation from tap-to-audio timing.
                p.set_default_navigation_timeout(30000)
            errors=[]
            p.on("pageerror",lambda e:errors.append(str(e)))
            p.add_init_script("""window.log=[]; window.fallbacks=[];window.rejectPlay=false;window.stallPlay=false;
              const play=HTMLMediaElement.prototype.play;
              HTMLMediaElement.prototype.play=function(){
                log.push(this);
                if(stallPlay) return new Promise(()=>{});
                return rejectPlay?Promise.reject(Error("test")):play.call(this);
              };
              const start=AudioBufferSourceNode.prototype.start;
              AudioBufferSourceNode.prototype.start=function(...args){
                const startAt=this.context.currentTime;
                const entry={tap:log.length-1,buffer:this.buffer,context:this.context,elapsed:null};
                fallbacks.push(entry);
                this.addEventListener('ended',()=>entry.elapsed=this.context.currentTime-startAt);
                return start.apply(this,args);
              };
              Object.defineProperty(window,'speechSynthesis',{value:undefined});""")
            def tap(selector, lang, text, force=None):
                loc=p.locator(selector)
                expect(loc).to_have_attribute("data-sound",text)
                n=p.evaluate("log.length")
                p.evaluate("mode=>{rejectPlay=mode==='reject';stallPlay=mode==='stall'}",force)
                loc.tap()
                try:
                    # The main player can stall naturally. A buffer from a previous tap
                    # never qualifies, nor does starting a buffer without finishing it.
                    wait_until(p,"n=>log.length===n+1 && (log[n].currentTime>0 || fallbacks.some(f=>f.tap===n))",arg=n,timeout=6)
                    backup=p.evaluate("n=>fallbacks.some(f=>f.tap===n)",n)
                    if force:
                        assert backup,"forced fallback did not run"
                    if backup:
                        wait_until(p,"n=>fallbacks.find(f=>f.tap===n)?.elapsed>0",arg=n,timeout=6)
                        assert p.evaluate("""async n=>{
                          const used=fallbacks.filter(f=>f.tap===n);
                          if(used.length!==1 || !log[n].paused) return false;
                          const {elapsed,buffer,context}=used[0];
                          if(buffer.duration<0.4 || elapsed<buffer.duration-0.05) return false;
                          const response=await fetch(log[n].src);
                          if(!response.ok) return false;
                          const reference=await context.decodeAudioData(await response.arrayBuffer());
                          if(reference.length!==buffer.length || reference.numberOfChannels!==buffer.numberOfChannels) return false;
                          for(let i=0;i<buffer.numberOfChannels;i++){
                            const samples=reference.getChannelData(i);
                            if(!buffer.getChannelData(i).every((value,j)=>Math.abs(value-samples[j])<0.000001)) return false;
                          }
                          return true;
                        }""",n),"incomplete or mismatched recording"
                        if not force:
                            recovered.append((width,text))
                except AssertionError as exc:
                    details=p.evaluate("""() => ({
                      plays:log.length, current:log.at(-1)?.currentTime, paused:log.at(-1)?.paused,
                      ready:log.at(-1)?.readyState, error:log.at(-1)?.error?.code,
                      fallback:fallbacks.map(f=>[f.tap,f.buffer.duration,f.elapsed]),
                      visible:document.visibilityState, status:document.querySelector('[data-letter-status]')?.textContent
                    })""")
                    raise AssertionError((width,selector,text,n,force,details,errors)) from exc
                assert p.evaluate("""([lang,text])=>log.at(-1).src===hangulAudio.clipFor(text,lang)
                  && !log.at(-1).error && log.slice(0,-1).every(a=>a.paused)""",[lang,text]),text
            p.goto(url+"?lang=ko#home")
            tap(".cover-listen","ko","기역")
            tap(".cover-listen","ko","기역")
            p.locator('.lesson-cover [data-go="basics"]').tap()
            tap('.hangul-sounds [data-sound="기역"]',"ko","기역")
            tap('study-letters [data-sound="기역"]',"ko","기역")
            tap('study-letters [data-sound="기역"]',"ko","기역","reject")
            tap('study-letters [data-sound="기역"]',"ko","기역","stall")
            assert p.evaluate("log.every(a=>a.paused)")
            p.goto(url+"?lang=en#basics")
            for sound in ["A","apple","ant"]:
                tap(f'.alphabet-demo [data-sound="{sound}"]',"en",sound)
            # Check the reported slow A path independently of the normal tap.
            tap('.alphabet-demo [data-sound="A"]',"en","A","stall")
            tap('.alphabet-demo [data-sound="apple"]',"en","apple","reject")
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
                  const ja=window.kanaClips||window.letterSources.ja;
                  if(Object.keys(ko).length!==42 || Object.keys(en).length!==55 || Object.keys(ja).length!==46)
                    throw Error('Incomplete letter recordings');
                  for(const uri of new Set([...Object.values(ko),...Object.values(en),...Object.values(ja)])){
                    const bytes=uri.startsWith('data:')?
                      Uint8Array.from(atob(uri.split(",")[1]),c=>c.charCodeAt(0)).buffer:
                      await (await fetch(uri)).arrayBuffer();
                    const b=await ctx.decodeAudioData(bytes);
                    const peak=b.getChannelData(0).reduce((m,x)=>Math.max(m,Math.abs(x)),0);
                    rows.push([b.duration,peak]);
                  }
                  await ctx.close();return rows;
                }""")
                assert len(rows)==143 and all(0.4<d<4 and 0.08<peak<1.1 for d,peak in rows),rows
            p.goto(url+'?lang=ja#basics')
            for script,glyph in [('0','あ'),('1','ア')]:
                p.locator('study-letters [name=alphabet]').select_option(script)
                kana='study-letters .letter-cards [data-sound="あ"]'
                expect(p.locator(kana+' b')).to_have_text(glyph)
                assert p.evaluate("hangulAudio.clipFor('あ','ja')===hangulAudio.clipFor('ア','ja')")
                tap(kana,'ja','あ')
                tap(kana,'ja','あ','reject')
                if width==360:
                    p.locator('study-letters [name=letter-set]').select_option('9')
                    last='study-letters .letter-cards [data-sound="ん"]'
                    expect(p.locator(last+' b')).to_have_text('ン' if script=='1' else 'ん')
                    tap(last,'ja','ん')
            quiz_speeds(p,url,width)
            assert not errors,errors
            p.context.close()
        b.close()
    print("TOUCH_AUDIO_OK 143 recordings, 26 pairs, 기역/A/apple/あ/ア fallback through end and decoded sample match, hiragana/katakana/ん/ン touch, regular and slower kana quiz with fallback, Android UA simulation, unforced fallback",recovered)

if __name__=="__main__":
    if len(sys.argv)>1: verify(sys.argv[1])
    else:
        with serving() as url: verify(url)
