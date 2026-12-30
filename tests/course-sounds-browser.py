"""Play the same isolated words from actual study screens using no personal browser state."""
import sys
from browser import ROOT, BROWSER_CHANNEL, sync_playwright, serving, expect, wait_until, choose_language, show_reading_contrast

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
            # The flash card must play the same verified reading as the quiz.
            # Finish the first ten cards from the test session, starting at 二.
            for index in range(2,11):
                if index!=2:
                    tap("[data-flash=flip]")
                tap("[data-flash=know]")
                if index in (5,10):
                    tap("[data-flash=next]")
            expect(f(".flash-sheet>h2")).to_have_text("一日")
            tap("[data-flash=flip]")
            tap(".flash-context summary")
            expect(f(".flash-context mark")).to_have_text("一日")
            listen("[data-flash=example]","usage-ja-000")
            print("FLASH_EXAMPLE_OK 一日 ついたち usage-ja-000",flush=True)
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


def verify_readings(browser, url, notebook):
    ctx=browser.new_context(viewport={"width":320,"height":568},has_touch=True,is_mobile=True,
                            reduced_motion="reduce",service_workers="block")
    try:
        if url.startswith("file:"):
            ctx.set_offline(True)
        page=ctx.new_page()
        page.set_default_timeout(15000)
        page.set_default_navigation_timeout(60000)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        f=page.locator
        state="studyCloudLocal.snapshot().profiles[0]"
        if notebook:
            page.goto(url+"?lang=ja")
            f("#desk-level").select_option("4")
            expect(f("#desk-level")).to_have_value("4")
            f(".voca-invite").tap()
            expect(f("[data-word-study] h2")).to_have_text("経緯")
            f("[data-word-round=cover]").tap()
            f("#word-input").fill("イキサツ")
            f("#word-answer [type=submit]").tap()
            expect(f("[data-word-feedback] .jp-audio")).to_have_text(["けいい","いきさつ"])
            score=state+".wordRounds.ja4.rows[0].first"
            expected=["deck-ja-n1-01","read-ja-023"]
        else:
            show_reading_contrast(page,url)
            expect(f(".wordmark")).to_have_accessible_name("메인 화면으로 돌아가기")
            score=state+".gradedVocab.cards['ja/一日']"
            expected=["core-ja0-010","read-ja-112"]
        before=page.evaluate(score)
        page.evaluate(RECORD)
        buttons=f(".jp-audio")
        for i,key in enumerate(expected):
            button=buttons.nth(i)
            assert button.bounding_box()["height"]>=44
            button.tap()
            wait_until(page,"i=>plays.length===i+1 && plays[i].player.ended && !plays[i].player.error",arg=i)
            assert page.evaluate("plays.at(-1).id")==key
            expect(button).not_to_have_attribute("aria-busy","true")
        # Pressing the other label should silence the first voice immediately.
        buttons.first.tap()
        wait_until(page,"plays.length===3")
        buttons.last.tap()
        wait_until(page,"plays.length===4 && plays.at(-1).player.ended")
        assert page.evaluate("plays[2].player.paused && plays[3].id===plays[1].id")
        assert page.evaluate(score)==before

        def hear_sentence(selector, key):
            control=f(selector)
            count=page.evaluate("plays.length")
            control.tap()
            wait_until(page,"i=>plays.length===i+1 && plays[i].player.ended && !plays[i].player.error",arg=count)
            assert page.evaluate("plays.at(-1).id")==key
            assert page.evaluate(score)==before

        if notebook:
            expect(f(".jp-allowed")).to_have_text("두 읽기 모두 정답")
            expect(f("[data-reading-usage]")).to_have_count(0)
            # A control can be inside the viewport yet underneath the bottom bar.
            for selector in (".voca-finish-link", "[data-action=nextWord]"):
                control=f("[data-word-feedback] .word-actions "+selector)
                expect(control).to_be_in_viewport(ratio=1)
                assert control.evaluate("""el=>{
                    const r=el.getBoundingClientRect(), x=r.x+r.width/2;
                    return r.height>=44 && r.width>=44 &&
                        [r.top+2,r.bottom-2].every(y=>el.contains(document.elementFromPoint(x,y)));
                }"""),selector
            hear_sentence("[data-action=hearExample]","usage-ja-048")
        else:
            expect(f(".graded-feedback")).to_contain_text("달력")
            expect(f(".jp-usage summary")).to_have_text("내 답은 언제 쓸까요?")
            expect(f("[data-reading-usage]")).to_be_hidden()
            f(".jp-usage summary").tap()
            expect(f(".jp-usage")).to_contain_text("이사하는 데 하루 걸렸어요.")
            hear_sentence("[data-reading-usage]","usage-ja-003")
            f(".jp-usage summary").tap()
            hear_sentence("[data-graded=example]","usage-ja-000")
            expect(f("[data-graded=next]")).to_have_text("1개 다시 풀기")
            results=f("[data-graded=results]")
            expect(results).to_have_text("결과만 보기")
            assert results.bounding_box()["height"]>=44
            def totals():
                return page.evaluate("(()=>{const p="+state+";return [p.sessions,p.xp,p.answered,p.correct]})()")
            actions=totals()
            results.tap()
            expect(f(".vocab-result h2")).to_contain_text("첫 시도 0 / 1개 정답")
            expect(f(".vocab-result")).not_to_contain_text("다시 맞혔어요")
            session,xp,answered,correct=actions
            def verify_result():
                assert page.evaluate(score)==before
                assert totals()==[
                    session+1,xp+5,answered,correct]
            verify_result()
            # Voice controls need the same label as the current visible
            # button, including the shortened text used on a small phone.
            for w,h in [(320,568),(1280,768)]:
                page.set_viewport_size({"width":w,"height":h})
                invitation=f(".hear-after")
                expect(invitation).to_be_visible()
                label=" ".join(invitation.inner_text().split())
                assert "1개 듣고 풀기" in label
                expect(invitation).to_have_accessible_name(label)
            page.reload()
            expect(f(".vocab-result h2")).to_contain_text("첫 시도 0 / 1개 정답")
            verify_result()
        assert not errors,errors
        print("READING_AUDIO_OK",expected,flush=True)
    finally:
        ctx.close()


if __name__=="__main__":
    with serving() as url,sync_playwright() as pw:
        b=pw.chromium.launch(channel=BROWSER_CHANNEL)
        for code in ("en","ja"):
            verify(b,sys.argv[1] if len(sys.argv)>1 else url,code)
        for notebook in (False,True):
            verify_readings(b,sys.argv[1] if len(sys.argv)>1 else url,notebook)
        b.close()
    print("COURSE_SOUNDS_OK first lesson, audio from IPA and cards, hidden clues, 7 viewports, dark")
