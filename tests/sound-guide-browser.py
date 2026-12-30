"""New anonymous browser, real audio and a separate unavailable-voice exercise."""
import json
import sys
from datetime import datetime, timedelta, timezone
from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until


OBSERVE = """() => {
  window.testAudio=[];
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){
    const url=this.src;
    const key=url.startsWith('data:')?Object.keys(window.portableWordSounds).find(k=>window.portableWordSounds[k]===url)
                                     :new URL(url).pathname.split('/').pop().replace('.mp3','');
    window.testAudio.push({key,player:this});
    return play.call(this);
  };
}"""
DECODE = """async sentences => {
  const ctx=new AudioContext({sampleRate:24000});
  const pairs=Object.entries(window.portableWordSounds);
  let counter=0, examples=0;
  const jobs=Array.from({length:4},async ()=>{
    while(counter<pairs.length){
      const [id,url]=pairs[counter++];
      const bytes=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0));
      const audio=await ctx.decodeAudioData(bytes.buffer);
      const pcm=audio.getChannelData(0);
      const peak=pcm.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
      const expected=sentences[id], ms=audio.duration*1000;
      // Compare sentences against their individual master lengths, including
      // the long N1 examples. Keep the original limits for every word.
      const sentence=Object.hasOwn(sentences,id);
      const validLength=sentence
        ? expected>=600 && expected<=12500 && Math.abs(ms-expected)<=1
        : ms>350 && ms<4000;
      if(!validLength || !(peak<1 && peak>.15) || id.startsWith("usage-ja-")!==sentence)
        throw Error(`${id} decoded ${ms}ms, expected ${expected ?? "word"}; peak ${peak}`);
      if(sentence) examples++;
    }
  });
  await Promise.all(jobs);
  await ctx.close();
  return [counter-examples,examples];
}"""


def verify(browser, base):
    portable=base.startswith("file:")
    ctx=browser.new_context(viewport={"width":360,"height":740},has_touch=True,is_mobile=True,
                            reduced_motion="reduce",service_workers="block")
    if portable:
        ctx.set_offline(True)
    page=ctx.new_page()
    page.set_default_timeout(13000)
    page.set_default_navigation_timeout(60000)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    find=page.locator
    def tap(selector):
        find(selector).tap()
    def op(action):
        tap(f'.sound-guide [data-sound="{action}"]')
    previous=0
    def wait_clip(key=None):
        nonlocal previous
        wait_until(page,"n=>testAudio.length>n && testAudio.at(-1)?.player.ended && !testAudio.at(-1).player.error",arg=previous)
        previous=page.evaluate("testAudio.length")
        actual=page.evaluate("testAudio.at(-1).key")
        if key:
            assert actual==key,(actual,key)
        return actual
    path=ROOT/"output"/"word-evidence"
    path.mkdir(parents=True,exist_ok=True)
    def save(name):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=path/(name+".png"))
    def size(w,h):
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("document.fonts.ready")
        assert page.evaluate("""() => {
          const el=document.querySelector('dialog.sound-guide');
          return document.documentElement.scrollWidth<=innerWidth &&
            el.scrollWidth<=el.clientWidth && Array.from(el.querySelectorAll('button')).every(b=>{
              if(!b.offsetHeight)return true;
              const r=b.getBoundingClientRect();
              return r.height>=43.99 && r.width>=43.99 && r.left>=0 && r.right<=innerWidth;
            });
        }"""),(w,h)
    def active():
        return find("dialog.sound-guide[open]")
    def pairs():
        return find(".sound-guide [data-pair]").evaluate_all("els=>els.map(e=>e.dataset.pair)")
    def choose(word):
        tap(f'.sound-guide [data-pair="{word}"]')
    def saved():
        return page.evaluate("JSON.stringify(studyCloudLocal.snapshot().profiles[0])")
    try:
        page.goto(base+"?lang=en#words")
        expect(find("#word-answer")).to_have_attribute("data-id","deck-en-book")
        assert not page.evaluate("performance.getEntriesByType('resource').some(v=>v.name.includes('/voices/'))")
        if portable:
            manifest=json.loads((ROOT/"tools/data/reading-voices.json").read_text(encoding="utf8"))
            times={key:row["ms"] for key,row in manifest["clips"].items()}
            words, sentences=page.evaluate(DECODE,times)
            assert words==5875 and sentences==len(times)==85, (words,sentences)
            print("OFFLINE_WORD_AUDIO_OK",words+sentences,"decoded with Web Audio,",sentences,"sentences matched master lengths")
        page.evaluate(OBSERVE)
        expect(find(".ipa-key")).to_have_count(0)
        tap("[data-word-voice]")
        wait_clip("deck-en-book")
        expect(find("[data-word-voice]")).to_have_attribute("data-heard","true")
        wait_until(page,"studyCloudLocal.snapshot().profiles[0].wordRounds.en0.heard===true")
        page.reload()
        expect(find("[data-word-voice]")).to_have_attribute("data-heard","true")
        expect(find(".voca-instruction")).to_contain_text("소리")
        page.evaluate(OBSERVE)
        previous=0
        find("#word-input").fill("book")
        tap("#word-answer button[type=submit]")
        expect(find(".ipa-key")).to_contain_text("/bʊk/")
        expect(find(".word-feedback-status")).to_contain_text("소리")
        assert page.evaluate("studyCloudLocal.snapshot().profiles[0].wordRounds.en0.rows[0].first")== "heard"
        assert "baseline" not in page.evaluate("studyCloudLocal.snapshot().profiles[0].wordMemory.records[0]")
        tap("[data-action=hearWord]")
        wait_clip("deck-en-book")
        before=saved()
        tap(".ipa-key")
        expect(active()).to_be_visible()
        expect(find("[data-part][aria-pressed=true]")).to_have_text("ʊ")
        assert pairs()==["full","fool"]
        expect(find(".sound-tip")).to_contain_text("입술")
        for w,h in [(320,568),(390,844),(768,1024),(1366,900),(568,320),(360,740)]:
            size(w,h)
            if w==320 or w==360:
                save("ipa-"+str(w))
                assert find('[data-sound="start"]').evaluate("b=>b.getBoundingClientRect().bottom<=innerHeight")
        tap('[data-part="0"]')
        expect(find(".sound-tip")).to_contain_text("두 입술")
        tap('[data-part="1"]')
        op("hear")
        wait_clip("deck-en-book")
        for key in pairs():
            choose(key)
            wait_clip("pair-"+key)
        op("start")
        asked=[]
        for i in range(3):
            answer=wait_clip().removeprefix("pair-")
            options=pairs()
            assert len(options)==2 and answer in options and not set(options).intersection(asked)
            asked.extend(options)
            if not i:
                assert sorted(options)==["fool","full"]
                save("ipa-quiz")
                op("again")
                wait_clip("pair-"+answer)
                choose(next(v for v in options if v!=answer))
                expect(find(".sound-miss")).to_have_count(1)
                expect(find(".sound-win")).to_contain_text(answer)
                save("ipa-difference")
                choose(answer)
                wait_clip("pair-"+answer)
            else:
                choose(answer)
                expect(find("#sound-heading")).to_have_text("맞았어요!")
            op("next")
        expect(find("#sound-heading")).to_contain_text("3개 중 2개")
        save("ipa-result")
        n=page.evaluate("testAudio.length")
        tap('[data-sound-compare="0"]')
        wait_until(page,"n=>testAudio.length===n+2 && testAudio.at(-1).player.ended",arg=n)
        assert page.evaluate("testAudio.slice(-2).map(o=>o.key)")==["pair-full","pair-fool"]
        # Skip the second word if a learner starts another activity during the gap.
        tap('[data-sound-compare="0"]')
        wait_clip("pair-full")
        expect(find('[data-sound="retry"]')).to_contain_text("1쌍")
        op("retry")
        expect(find(".sound-count")).to_contain_text("1 / 1")
        assert sorted(pairs())==["fool","full"]
        answer=wait_clip().removeprefix("pair-")
        assert page.evaluate("testAudio.length")==n+4  # second comparison interrupted
        op("show")
        expect(find("[data-sound-notice]")).to_contain_text("답은")
        choose(answer)
        op("next")
        expect(find("#sound-heading")).to_contain_text("글자")
        expect(find(".sound-hint")).to_contain_text("1개")
        expect(find(".sound-guide .primary")).to_have_attribute("data-sound","more")
        expect(find('[data-sound="retry"]')).to_have_count(0)
        op("other")
        expect(find(".sound-count")).to_contain_text("다른 목소리")
        alternate=wait_clip()
        assert alternate in ("contrast-full","contrast-fool"),alternate
        choose(alternate.removeprefix("contrast-"))
        op("next")
        expect(find("#sound-heading")).to_contain_text("1개 중 1개")
        expect(find('[data-sound="other"]')).to_have_count(0)
        expect(find('[data-sound="retry"]')).to_have_count(0)
        n=page.evaluate("testAudio.length")
        tap('[data-sound-compare="0"]')
        wait_until(page,"n=>testAudio.length===n+2 && testAudio.at(-1).player.ended",arg=n)
        assert page.evaluate("testAudio.slice(-2).map(o=>o.key)")==["contrast-full","contrast-fool"]
        expect(find('.sound-list [data-playing]')).to_have_count(0)
        op("more")
        assert not set(pairs()).intersection({"fool","full"})
        page.keyboard.press("Escape")
        expect(active()).to_have_count(0)
        wait_until(page,"document.activeElement.matches('.ipa-key')")
        assert before==saved()
        expect(find(".word-head h2")).to_have_text("book")
        # A rejected recording and absent synthesis must not strand the user.
        page.evaluate("""() => {
          window.hangulAudio.play=()=>false;
          Object.defineProperty(window,'speechSynthesis',{configurable:true,value:null});
        }""")
        tap(".ipa-key")
        op("start")
        expect(find("[data-sound-notice]")).to_contain_text("글자")
        choose(pairs()[0])
        expect(find("#sound-heading")).to_contain_text("글자")
        tap("[data-sound-close]")
        assert before==saved()
        # Long stress and alternate layouts, including one-handed portrait.
        find("#word-level").select_option("5")
        expect(find("#word-answer")).to_have_attribute("data-id","deck-en-ambiguous")
        tap("[data-unknown]")
        tap("[data-action=nextWord]")
        expect(find("#word-answer")).to_have_attribute("data-id","deck-en-anomaly")
        tap("[data-unknown]")
        tap(".ipa-key")
        expect(find("[data-part][aria-pressed=true]")).to_have_text("ɑ")
        expect(find(".sound-hint").first).to_contain_text("힘주어")
        page.evaluate("document.documentElement.dataset.theme='dark'")
        size(320,568)
        save("ipa-anomaly-dark")
        tap("[data-sound-close]")
        page.reload()
        page.goto(base+"?lang=en#flash")
        find(".flash-head select").select_option("12")
        expect(find(".flash-sheet>h2")).to_have_text("vindicate")
        before=saved()
        tap(".flash-tools .ipa-key")
        expect(find("#sound-heading")).to_have_text("vindicate")
        size(320,568)
        tap("[data-sound-close]")
        assert before==saved()
        expect(find(".flash-answer")).to_have_count(0)
        assert not errors,errors
    finally:
        ctx.close()


def daily_game(browser,base):
    ctx=browser.new_context(viewport={"width":320,"height":568},is_mobile=True,has_touch=True,
                            reduced_motion="reduce",service_workers="block")
    if base.startswith("file:"):
        ctx.set_offline(True)
    page=ctx.new_page()
    errors=[]
    page.on("pageerror", lambda error:errors.append(str(error)))
    page.set_default_timeout(12000)
    page.set_default_navigation_timeout(60000)
    today=datetime(2026,7,15,9,tzinfo=timezone.utc)
    profile="studyCloudLocal.snapshot().profiles[0]"
    get=lambda: page.evaluate(profile)
    f=page.locator
    tap=lambda selector:f(selector).tap()
    start=f("[data-daily-sound]")
    match=f(".sound-guide")
    def close():
        tap("[data-sound-close]")
        expect(match).to_have_count(0)
        expect(start).to_be_focused()
    def play(status,compare=False,voice=None):
        choices=match.locator("[data-pair]")
        japanese=match.get_attribute("data-language")=="ja"
        expect(match.locator(".sound-beats, .sound-tip, .sound-win")).to_have_count(0)
        expect(choices).to_have_count(2)
        if status=="shown":
            tap('[data-sound="show"]')
            choices.first.tap()
        else:
            wait_until(page,"testAudio.length && testAudio.at(-1).player.ended")
            key=page.evaluate("testAudio.at(-1).key")
            if japanese:
                sound=page.evaluate("""([key,voice])=>Object.values(SoundPairs.forLanguage('ja').words)
                  .find(w=>(voice==='echo'?'echo-'+w.key:w.clip)===key)?.term""",[key,voice])
                assert sound,key
            else:
                if voice:
                    assert key.startswith(voice+"-"),key
                sound=key.split('-')[-1]
            buttons=choices.all()
            assert sound in [b.get_attribute("data-pair") for b in buttons]
            next(b for b in buttons if (b.get_attribute("data-pair")==sound)==(status=="hit")).tap()
        expect(match.locator(".sound-count svg.ripe")).to_have_count(int(match.locator(".sound-count").inner_text().split("/")[0].split("·")[-1]))
        if japanese:
            expect(match.locator(".sound-beats")).to_have_count(2)
            counts=match.locator(".sound-beats").all_inner_texts()
            assert abs(int(counts[0][-2])-int(counts[1][-2]))==1,counts
            expect(match.locator(".sound-kind")).to_have_count(1)
        if compare:
            if japanese:
                page.screenshot(path=ROOT/"output"/"word-evidence"/"kana-difference.png")
            terms=choices.evaluate_all("buttons=>buttons.map(b=>b.dataset.pair)")
            expected=page.evaluate("""([terms,ja]) => terms.map(t=>ja?
               SoundPairs.forLanguage('ja').words[t].clip:'pair-'+t)""",[terms,japanese])
            count=page.evaluate("testAudio.length")
            tap('[data-sound="both"]')
            wait_until(page,"n=>testAudio.length===n+2 && testAudio.at(-1).player.ended",arg=count)
            assert page.evaluate("testAudio.slice(-2).map(t=>t.key)")==expected
            expect(match.locator("[data-playing]")).to_have_count(0)
            assert page.evaluate("""() => {
              const d=document.querySelector('.sound-guide');
              return d.clientWidth>=d.scrollWidth && [...d.querySelectorAll('button')].filter(b=>b.offsetHeight)
                .every(b=>b.clientWidth>=42 && b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1);
            }"""),terms
        tap('[data-sound="next"]')
    def terms():
        return set(match.locator("[data-pair]").evaluate_all("a=>a.map(b=>b.dataset.pair)"))
    try:
        page.clock.set_fixed_time(today)
        page.goto(base+"?lang=en")
        expect(start).to_be_visible()
        expect(f("[data-notebook-link]")).to_have_attribute("data-notebook-link","preview")
        page.evaluate(OBSERVE)
        home=get()
        for w,h in [(320,568),(360,740),(412,915),(768,1024),(1280,800)]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            for control in f(".desk-start .mini-invite").all():
                r=control.bounding_box()
                assert r["height"]>=44 and r["y"]+r["height"]<h-51 and r["width"]<=w,(w,control.inner_text(),r)
            if w in (320,360,1280):
                page.screenshot(path=ROOT/"output"/"word-evidence"/("main-"+str(w)+".png"))
        page.set_viewport_size({"width":360,"height":740})
        start.tap()
        expect(match).to_be_visible()
        first=terms()
        assert first==set(start.locator("small").inner_text().split(" · "))
        close()
        assert get()==home
        # Viewing every answer cannot count as a listening day.
        start.tap()
        for _ in range(3):
            play("shown")
        expect(match.locator("#sound-heading")).to_contain_text("글자")
        close()
        assert get()==home
        start.tap()
        assert terms()==first
        play("miss",compare=True,voice="pair")
        play("shown")
        play("hit")
        expect(match.locator("[role=status]")).to_contain_text("첫 기록")
        expect(match.locator("#sound-heading")).to_contain_text("2개 중 1개")
        before=get()
        assert len(before["days"])==1
        assert [v[1] for v in before["soundDay"]["checks"]]==["miss","shown","hit"]
        assert before["answered"]==home["answered"] and before["correct"]==home["correct"]
        assert before.get("wordMemory")==home.get("wordMemory")
        old=set("/".join(x[0] for x in before["soundDay"]["checks"]).split("/"))
        tap('[data-sound="retry"]')
        play("hit")
        play("hit")
        expect(match.locator(".sound-list strong")).to_have_text(["다시 맞힘","다시 맞힘"])
        tap('[data-sound="return"]')
        expect(start).to_contain_text("오늘 1개 맞힘")
        expect(start).to_be_focused()
        assert get()==before
        start.tap()
        for _ in range(3):
            assert not terms() & old
            play("hit")
        close()
        assert get()==before
        page.clock.set_fixed_time(today+timedelta(days=1))
        page.reload()
        page.evaluate(OBSERVE)
        expect(start).to_contain_text("헷갈린 소리부터")
        start.tap()
        assert terms()==first
        play("hit",voice="contrast")
        for _ in range(2):
            assert not terms() & old
            play("hit")
        expect(match.locator("[role=status]")).to_contain_text("첫 기록")
        close()
        assert len(get()["days"])==2
        expect(start).to_contain_text("오늘 3개 맞힘")
        english=get()["soundDay"]
        tap("[data-lang=ko]")
        expect(start).to_have_count(0)
        tap("[data-lang=ja]")
        expect(start).to_have_attribute("data-daily-sound","ja")
        page.set_viewport_size({"width":320,"height":568})
        page.evaluate("document.fonts.ready")
        page.screenshot(path=ROOT/"output"/"word-evidence"/"main-ja-320.png")
        start.tap()
        first=terms()
        assert first==set(start.locator("small").inner_text().split(" · "))
        wait_until(page,"""Object.values(SoundPairs.forLanguage('ja').words)
            .some(w=>w.clip===testAudio.at(-1)?.key) && testAudio.at(-1).player.ended""")
        page.screenshot(path=ROOT/"output"/"word-evidence"/"kana-quiz.png")
        play("miss",compare=True,voice="kana")
        play("hit",voice="kana")
        play("shown")
        expect(match.locator("[role=status]")).to_contain_text("첫 기록")
        page.screenshot(path=ROOT/"output"/"word-evidence"/"kana-result.png")
        expect(match.locator(".sound-list small")).to_have_text("내일 먼저")
        for action in ("return","retry","more"):
            assert match.locator(f'[data-sound="{action}"]').evaluate("""button=>{
              const d=button.closest("dialog").getBoundingClientRect(),r=button.getBoundingClientRect();
              return r.height>=44 && r.bottom<=d.bottom && r.top>=d.top &&
                button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
            }"""),action
        first_day=get()
        assert first_day["soundDay"]==english and len(first_day["days"])==2
        assert [v[1] for v in first_day["kanaSoundDay"]["checks"]]==["miss","hit","shown"]
        tap('[data-sound="other"]')
        for _ in range(3):
            play("hit",voice="echo")
        close()
        assert get()==first_day
        tap('.desk-links [data-go="records"]')
        expect(start).to_contain_text("2개 듣고 1개 정답 · 답 확인 1개")
        expect(f(".record-stats")).to_have_count(0)
        page.clock.set_fixed_time(today+timedelta(days=2))
        page.goto(base+"?lang=ja")
        page.evaluate(OBSERVE)
        expect(start).to_contain_text("헷갈린 소리부터")
        tap('.desk-links [data-go="review"]')
        expect(start).to_contain_text("헷갈린 소리부터")
        expect(f(".page-review .review-empty")).to_have_count(0)
        tap('[data-go="records"]:visible')
        expect(start).to_contain_text("소리 맞히기")
        start.tap()
        assert terms()==first
        play("hit",voice="echo")
        for _ in range(2):
            play("hit",voice="kana")
        expect(match.locator("[role=status]")).to_contain_text("첫 기록")
        close()
        assert get()["soundDay"]==english and len(get()["days"])==3
        expect(start).to_contain_text("3개 듣고 3개 정답")
        tap('.wordmark[data-go="lobby"]')
        expect(start).to_contain_text("오늘 3개 맞힘")
        tap("[data-notebook-link]")
        expect(f("[data-word-study] h2")).to_have_text("水")
        assert not get().get("wordMemory")
        tap("[data-word-round=cover]")
        expect(f("#word-input")).to_be_visible()
        assert not errors,errors
    finally:
        ctx.close()


if __name__=="__main__":
    with serving() as local,sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser,sys.argv[1] if len(sys.argv)>1 else local)
        daily_game(browser,sys.argv[1] if len(sys.argv)>1 else local)
        browser.close()
    print("DAILY_SOUND_OK 5 viewports, 3 pairs, no silent wins, no retry inflation, next-day alternate voice, independent English and Japanese marks, two-clip comparisons")
    print("SOUND_GUIDE_OK first sound, contrast, replay, revealed, unavailable, focus, unchanged recall and cards, 6 layouts")
