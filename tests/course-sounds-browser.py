"""Play the same isolated words from actual study screens using no personal browser state."""
import sys
from browser import ROOT, BROWSER_CHANNEL, sync_playwright, serving, expect, wait_until, choose_language

# Record which built-in player reached its end, never a lone TTS callback.
RECORD = """() => {
  window.plays=[];
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function() {
    const uri=this.src;
    const got=uri.startsWith("data:") ? window.alphabetClips.I===uri?"letter-I":
      Object.keys(window.portableWordSounds).find(id=>window.portableWordSounds[id]===uri) :
      new URL(uri).pathname.split("/").pop().replace(".mp3","");
    window.plays.push({id:got,player:this});
    return play.call(this);
  };
}"""


def verify(browser, base, lang):
    ctx=browser.new_context(viewport={"width":360,"height":760},has_touch=True,is_mobile=True,
                            reduced_motion="reduce",service_workers="block")
    if base.startswith("file:"):
        ctx.set_offline(True)
    page=ctx.new_page()
    page.set_default_timeout(15000)
    page.set_default_navigation_timeout(60000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    f=page.locator
    art=f(".course-art")
    first,second=("I","you") if lang=="en" else ("一","二")
    key="core-"+lang+"0-001"
    def tap(sel):
        f(sel).first.tap()
    def listen(sel,expected):
        n=page.evaluate("plays.length")
        tap(sel)
        wait_until(page,"n=>plays.length===n+1 && plays[n].player.ended && !plays[n].player.error",arg=n)
        assert page.evaluate("plays.at(-1).id")==expected,(expected,page.evaluate("plays.map(p=>p.id)"))
    def layout(w,h,label):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("document.fonts.ready")
        page.evaluate("scrollTo(0,0)")
        expect(art).to_be_visible()
        assert art.evaluate("""a=>{
           const r=a.getBoundingClientRect();
           const text=document.querySelector('.graded-term, .flash-answer p').getBoundingClientRect();
           return r.width>=54 && r.height>=54 && r.right<=text.left+.1 &&
             r.left>=0 && r.right<=innerWidth && document.documentElement.scrollWidth<=innerWidth;
        }"""),(lang,label,w,h,art.bounding_box())
        if lang=="ja":
            assert art.locator("svg").count()==(1 if label=="first" else 2)
        else:
            assert art.evaluate("""async a=>{
              const url=getComputedStyle(a).backgroundImage.slice(5,-2);
              const img=new Image();img.src=url;await img.decode();
              return img.naturalWidth>=1024 && img.naturalWidth===img.naturalHeight;
            }""")
        if label and w in {320,360,1024}:
            out=ROOT/"output"/"word-evidence"
            out.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=out/f"course-{lang}-{label}-{w}.png")
    try:
        page.goto(base)
        choose_language(page,lang)
        expect(f("#trial-round .primary")).to_be_visible()
        assert not page.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('/voices/'))")
        page.evaluate(RECORD)
        tap("#trial-round .primary")
        expect(f(".graded-term h2")).to_have_text(first,timeout=15000)
        layout(360,760,"first")
        expect(f(".voice-credit")).to_contain_text("AI 합성 음성")
        listen("[data-graded=sound]","letter-I" if lang=="en" else "core-ja0-000")
        tap("[data-graded=next]")
        expect(f(".graded-term h2")).to_have_text(second)
        for w,h in ((320,568),(390,844),(740,360),(768,1024),(1024,720),(1280,860)):
            layout(w,h,"second")
        listen("[data-graded=sound]",key)
        if lang=="en":
            tap(".ipa-key")
            listen('[data-sound="hear"]',key)
            tap("[data-sound-close]")
        page.goto(base+"?lang="+lang+"#flash")
        page.set_viewport_size({"width":320,"height":568})
        expect(f(".flash-sheet>h2")).to_have_text(first)
        expect(f(".voice-credit")).to_contain_text("AI 합성 음성")
        page.evaluate(RECORD)
        expect(art).to_have_count(0)
        tap("[data-flash=flip]")
        expect(art).to_be_visible()
        tap("[data-flash=know]")
        expect(f(".flash-sheet>h2")).to_have_text(second)
        expect(art).to_have_count(0)
        listen("[data-flash=say]",key)
        expect(art).to_have_count(0)
        tap("[data-flash=flip]")
        layout(320,568,"flash")
        page.evaluate("document.documentElement.dataset.theme='dark'")
        layout(360,730,"dark")
        if lang=="ja":
            f(".flash-head select").select_option("1")
            expect(f(".flash-sheet>h2")).to_have_text("息子")
            listen("[data-flash=say]","core-ja1-000")
        else:
            f(".flash-head select").select_option("1")
            expect(f(".flash-sheet>h2")).to_have_text("eleven")
            listen("[data-flash=say]","core-en1-000")
        assert not errors,errors
    finally:
        ctx.close()


if __name__=="__main__":
    with serving() as url,sync_playwright() as pw:
        b=pw.chromium.launch(channel=BROWSER_CHANNEL)
        for code in ("en","ja"):
            verify(b,sys.argv[1] if len(sys.argv)>1 else url,code)
        b.close()
    print("COURSE_SOUNDS_OK first lesson, audio from IPA and cards, hidden clues, 7 viewports, dark")
