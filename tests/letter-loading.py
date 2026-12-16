"""Muted disposable-profile checks for light hosted loading and original offline clips."""
import hashlib

from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, ROOT, serving, wait_until


KANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'
PROBE = """window.letterPlays=[];window.decodedLetters=[];window.rejectLetterPlay=false;
const originalPlay=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){
  this.muted=true;letterPlays.push(this);
  return rejectLetterPlay?Promise.reject(Error('test media rejection')):originalPlay.call(this);
};
const originalStart=AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start=function(...args){
  decodedLetters.push({duration:this.buffer.duration,ended:false});
  const row=decodedLetters.at(-1);this.addEventListener('ended',()=>row.ended=true);
  return originalStart.apply(this,args);
};"""


def verify(browser, base):
    # No installed worker and no embedded bank: a rapid first tap uses a small
    # original MP3 and calls play in the original gesture, with no async loader.
    ctx=browser.new_context(service_workers="block", viewport={"width":390,"height":844})
    ctx.add_init_script(PROBE)
    page=ctx.new_page()
    page.goto(base+"?lang=en#basics")
    expect(page.locator('.alphabet-demo [data-sound="A"]')).to_be_visible()
    assert page.evaluate("!window.alphabetClips&&!window.portableJamo&&!window.kanaClips")
    assert page.evaluate("!performance.getEntriesByType('resource').some(e=>e.name.endsWith('/letter-bank.js'))")
    manifest=ROOT/"site/letter-sources.js"
    assert manifest.stat().st_size < 10000
    kana_sources=page.evaluate('letterSources.ja')
    assert kana_sources=={letter:f'./kana/{ord(letter):04x}.mp3' for letter in KANA},kana_sources
    assert len(set(kana_sources.values()))==46
    assert page.evaluate("""()=>Object.keys(letterSources.ja).every(hira=>{
      const kata=String.fromCharCode(hira.charCodeAt(0)+0x60);
      return hangulAudio.clipFor(hira,'ja')===new URL(letterSources.ja[hira],location.href).href &&
        hangulAudio.clipFor(kata,'ja')===hangulAudio.clipFor(hira,'ja');
    })""")
    first=page.locator('.alphabet-demo [data-sound="A"]')
    first.click()
    wait_until(page,"letterPlays.length===1&&letterPlays[0].currentTime>0")
    assert page.evaluate("letterPlays[0].src===hangulAudio.clipFor('A','en')")
    page.evaluate("rejectLetterPlay=true")
    first.click()
    wait_until(page,"decodedLetters.length===1&&decodedLetters[0].ended",timeout=8)
    assert page.evaluate("decodedLetters[0].duration>0.4&&letterPlays.every(a=>a.paused)")
    ctx.close()

    # Both decoders can be denied. A visible status and usable card remain.
    ctx=browser.new_context(service_workers="block", viewport={"width":390,"height":844})
    ctx.add_init_script(PROBE+"window.AudioContext=undefined;window.webkitAudioContext=undefined;rejectLetterPlay=true;")
    page=ctx.new_page()
    page.goto(base+"?lang=en#basics")
    first=page.locator('.alphabet-demo [data-sound="A"]')
    first.click()
    expect(page.locator('.alphabet-demo [data-letter-status]')).to_contain_text("소리가 안 나요")
    expect(first).not_to_have_class("playing")
    expect(first).to_be_enabled()
    expect(page.locator('study-letters [data-recall="forward"]')).to_be_enabled()
    ctx.close()

    # A fresh installation stores one bank, not 143 network precache requests.
    ctx=browser.new_context(viewport={"width":390,"height":844})
    ctx.add_init_script(PROBE)
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(base+"?lang=en#basics")
    wait_until(page,"!!navigator.serviceWorker.controller",timeout=45)
    assert page.evaluate("""async()=>{
      const keys=await caches.keys();const cache=await caches.open(keys.find(k=>k.startsWith('malssi-')));
      const urls=(await cache.keys()).map(r=>new URL(r.url).pathname);
      return urls.includes('/letter-bank.js')&&!urls.some(p=>p.startsWith('/alphabet/')||p.startsWith('/jamo/')||p.startsWith('/kana/'));
    }""")
    ctx.set_offline(True)
    page.reload()
    expect(page.locator('.alphabet-demo [data-sound="A"]')).to_be_visible()
    page.locator('.alphabet-demo [data-sound="A"]').click()
    wait_until(page,"letterPlays.length===1&&letterPlays[0].currentTime>0")
    page.evaluate("rejectLetterPlay=true")
    page.locator('.alphabet-demo [data-sound="apple"]').click()
    wait_until(page,"decodedLetters.length===1&&decodedLetters[0].ended",timeout=8)
    # Every clip, including clips never used online, must match the source bytes.
    hashes=page.evaluate("""async()=>{
      const rows={}, context=new AudioContext();
      for(const clips of Object.values(letterSources))for(const url of Object.values(clips)){
        const response=await fetch(url);if(!response.ok)throw Error(url);
        const bytes=await response.arrayBuffer();
        const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
          n=>n.toString(16).padStart(2,'0')).join('');
        const buffer=await context.decodeAudioData(bytes);
        const peak=buffer.getChannelData(0).reduce((m,x)=>Math.max(m,Math.abs(x)),0);
        rows[url]={hash,duration:buffer.duration,peak};
      }
      await context.close();
      return rows;
    }""")
    assert len(hashes)==143,len(hashes)
    for url,row in hashes.items():
        source=ROOT/"site"/url.removeprefix("./")
        assert hashlib.sha256(source.read_bytes()).hexdigest()==row['hash'],url
        assert 0.4<row['duration']<4 and 0.08<row['peak']<1.1,(url,row)
    page.goto(base+'?lang=ja#basics')
    kana=page.locator('study-letters .letter-cards [data-sound="あ"]')
    kana.click()
    wait_until(page,"letterPlays.length===1&&letterPlays[0].currentTime>0")
    assert page.evaluate("letterPlays[0].src===hangulAudio.clipFor('あ','ja')")
    page.locator('study-letters [name=alphabet]').select_option('1')
    page.evaluate('rejectLetterPlay=true')
    kana.click()
    wait_until(page,"decodedLetters.length===1&&decodedLetters[0].ended",timeout=8)
    assert page.evaluate("letterPlays.length===2&&letterPlays[1].src===hangulAudio.clipFor('ア','ja')&&letterPlays.every(a=>a.paused)")
    # This is a separate sentence clip, not one of the kana in the bank.
    page.evaluate("rejectLetterPlay=false")
    page.locator('foundation-reading [data-foundation-replay]').click()
    wait_until(page,"letterPlays.length===3 && letterPlays[2].ended",timeout=12)
    assert page.evaluate("""() => {
      const a=letterPlays[2];
      return a.currentSrc.endsWith('/audio/foundation-ja.mp3') && a.currentTime>0 && !a.error;
    }""")
    # Range requests have the same bytes, including previously uncached clips.
    ranged=page.evaluate("""async()=>{
      for(const url of [letterSources.en.Z,letterSources.ja['ん']]){
        const full=await (await fetch(url)).arrayBuffer();
        const r=await fetch(url,{headers:{Range:'bytes=10-29'}});
        const data=new Uint8Array(await r.arrayBuffer());
        if(r.status!==206||data.length!==20||!data.every((b,i)=>b===new Uint8Array(full)[i+10]))return false;
      }
      return true;
    }""")
    assert ranged
    assert not errors,errors
    ctx.close()

    # The standalone edition embeds exactly the same 46 original recordings.
    ctx=browser.new_context(service_workers='block',viewport={'width':390,'height':844})
    ctx.add_init_script(PROBE)
    page=ctx.new_page()
    page.goto((ROOT/'열매스터디.html').as_uri()+'?lang=ja#basics')
    portable=page.evaluate("""async()=>{
      const rows={};
      for(const [hira,uri] of Object.entries(kanaClips)){
        const kata=String.fromCharCode(hira.charCodeAt(0)+0x60);
        if(!uri.startsWith('data:audio/mpeg;base64,') || hangulAudio.clipFor(hira,'ja')!==uri ||
          hangulAudio.clipFor(kata,'ja')!==uri)throw Error('Portable kana mismatch: '+hira);
        const bytes=Uint8Array.from(atob(uri.split(',')[1]),c=>c.charCodeAt(0));
        rows[hira]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
          n=>n.toString(16).padStart(2,'0')).join('');
      }
      return rows;
    }""")
    assert set(portable)==set(KANA),portable.keys()
    for letter,digest in portable.items():
        assert digest==hashes[kana_sources[letter]]['hash'],letter
    page.locator('study-letters .letter-cards [data-sound="あ"]').click()
    wait_until(page,"letterPlays.length===1&&letterPlays[0].currentTime>0")
    assert page.evaluate("letterPlays[0].src===kanaClips['あ']")
    ctx.close()


if __name__=="__main__":
    with serving() as base, sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL,args=["--mute-audio"])
        verify(browser,base)
        browser.close()
    print("LETTER_LOADING_OK small manifest, immediate first tap, rejection fallback, visible denial status, 143 byte-identical offline decoded clips, ranges, offline Japanese first reading to end, 46 portable kana")
