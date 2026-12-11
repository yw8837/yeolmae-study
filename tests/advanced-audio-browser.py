"""Verify all shipped exam recordings against the referenced scripts, then really play each one."""
import hashlib
import sys
from playwright.sync_api import sync_playwright
from browser import ROOT, BROWSER_CHANNEL, serving


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        page = browser.new_page()
        page.goto(base)
        items = page.evaluate("""() => MALSSI_COURSES.flatMap(c=>c.levels.flatMap(l=>l.items))
            .filter(q=>q.advancedPaper && q.kind==='listen')
            .map(q=>({id:q.id,script:q.audio,clip:q.recording}))""")
        assert len(items) == len({q["id"] for q in items}) == 26
        for q in items:
            assert q["clip"] == "advanced-"+hashlib.sha256(q["script"].encode()).hexdigest()[:24]
        clips = sorted({q["clip"] for q in items})
        assert len(clips) == 10
        # A real click supplies the user activation needed by media playback policies.
        page.locator("body").click(position={"x": 2, "y": 2})
        result = page.evaluate("""async clips => {
          const seconds=[];
          for (const clip of clips){
            const a = new Audio(window.portableAudio?.[clip] || 'audio/'+clip+'.mp3');
            await a.play();
            await new Promise((resolve,reject)=>{
              const timeout=setTimeout(()=>reject(Error('No playback: '+clip)),5000);
              a.ontimeupdate=()=>{if(a.currentTime>0){clearTimeout(timeout);resolve()}};
            });
            seconds.push(a.duration);a.pause();a.removeAttribute('src');a.load();
          } return seconds;
        }""",clips)
        assert min(result)>20 and 535<sum(result)<545,result
        print("ADVANCED_AUDIO_PLAYED",len(items),"questions",len(result),"recordings",round(sum(result)),"seconds")
        browser.close()


if __name__ == "__main__":
    if len(sys.argv)>1:
        verify(sys.argv[1])
    else:
        with serving() as base:
            verify(base)
        verify((ROOT/"열매스터디.html").as_uri())
