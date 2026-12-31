"""Real UI + audio with disposable local profiles only, including the offline HTML edition."""
import argparse
from contextlib import nullcontext
from datetime import datetime, timedelta, timezone
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, KEY, check_listening_covers, choose_language, serving, wait_until

START = datetime(2026, 12, 15, 3, tzinfo=timezone.utc)
OBSERVE = """window.hearEnded=[];window.hearPlaying=[];
// Check the same label against its actual transport, not the player under test.
window.expectedPictureAudio=term=>{
  if(window.letterSources && !window.AudioContext && !window.webkitAudioContext && /^https?:$/.test(location.protocol)){
    const slug=Array.from(term,c=>c.codePointAt(0).toString(16)).join("-");
    return new URL("picture-audio/ko-"+slug+".mp3",location.href).href;
  }
  return window.youngClips?.[term] || window.youngStarterClips?.[term];
};
const oldPlay=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){
  const uri=window.lastHeardSource=this.src;
  const info=()=>({file:uri.startsWith('data:')?Object.keys(window.portablePhraseSounds || {}).find(
    id=>window.portablePhraseSounds[id]===uri)||Object.keys(window.portableWordSounds || {}).find(
    id=>window.portableWordSounds[id]===uri)||"inline":new URL(uri).pathname.split('/').pop().split('.')[0],
    pair:window.pairClips?.indexOf(uri),speed:this.playbackRate, pitch:this.preservesPitch, sample:uri===window.expectedSample});
  this.addEventListener("playing",()=>hearPlaying.push(info()),{once:true});
  this.addEventListener("ended",()=>hearEnded.push(info()),{once:true});
  return oldPlay.call(this);
};"""


def tap_result(summary):
    # Inspect the tap itself. Waiting for the next frame can miss a transient
    # opacity change on the parent that also fades its small score label.
    summary.evaluate("""el=>el.addEventListener('click',()=>{
      const tag=el.querySelector('small');
      el.inkOnClick=[el,tag].map(e=>getComputedStyle(e).opacity);
    },{capture:true,once:true})""")
    summary.tap()
    assert summary.evaluate("el=>el.inkOnClick")==["1","1"]


def decode_parts(page, *, padding_ms=1):
    """Decode the reviewed phrases, one at a time, without playing them."""
    import json
    source = Path(__file__).resolve().parents[1] / "tools/data/listening-parts-audio.json"
    clips = json.loads(source.read_text(encoding="utf8"))["clips"].values()
    expected = {c["file"][:-4]: [c["ms"],c["sha256"]] for c in clips}
    result = page.evaluate("""async ([expected,padding])=>{
      const local=location.protocol==="file:";
      // On Windows the Playwright WebKit build can play media without
      // exposing Web Audio. It can still verify every bundled file.
      const ctx=window.AudioContext?new AudioContext({sampleRate:24000}):null;
      const names=new Set();
      let used=0;
      try{
        for(const levels of Object.values(ListeningScenes)){
          for(const scene of levels.flat())for(const line of [...scene.lines,scene.changedLine]){
            if(line.parts.length!==line.cues.length)throw Error(line.display);
            if(line.extra.length!==line.contrasts.length)throw Error(line.display);
            for(const cue of line.cues.concat(line.contrasts)){
              used++;
              const {file}=cue;
              if(names.has(file))continue;
              const name=file.split("/").pop();
              const bank=file.startsWith("voices/")?window.portableWordSounds:window.portablePhraseSounds;
              let data;
              if(local){
                data=Uint8Array.from(atob(bank[name].split(",")[1]),x=>x.charCodeAt(0)).buffer;
              }else{
                const request=await fetch(file+".mp3");
                if(!request.ok)throw Error(file+" returned "+request.status);
                data=await request.arrayBuffer();
              }
              const hash=await crypto.subtle.digest("SHA-256",data);
              const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
              const [ms,digest]=expected[file];
              if(hex!==digest)throw Error("Bundled audio differs for "+file);
              names.add(file);
              if(!ctx)continue;
              const sound=await ctx.decodeAudioData(data);
              const peak=sound.getChannelData(0).reduce((p,x)=>Math.max(p,Math.abs(x)),0);
              // WebKit may keep MP3 encoder padding at either end.
              if(sound.numberOfChannels!==1 || !(peak>.15 && peak<1) ||
                 !(Math.abs(sound.duration*1000-ms)<=padding)){
                throw Error([file,sound.duration,ms,peak].join(" "));
              }
            }
          }
        }
        return [used,names.size,!!ctx];
      }finally{
        if(ctx)await ctx.close();
      }
    }""", [expected,padding_ms])
    assert result[:2] == [1338,1206] and len(expected)==1206, result
    if not result[2]:
        assert page.context.browser.browser_type.name=="webkit"
    print("LISTEN_PARTS_DECODED" if result[2] else "LISTEN_PARTS_BYTES_OK",*result[:2])


def scenario(browser, url, lang, width, height, theme, dest, full=False):
    ctx = browser.new_context(viewport={"width": width, "height": height}, has_touch=True,
                              is_mobile=True, reduced_motion="reduce", service_workers="block",
                              color_scheme=theme, locale="ko-KR", timezone_id="Asia/Seoul")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda ex: errors.append(str(ex)))
    page.set_default_timeout(13500)
    page.clock.set_fixed_time(START)
    page.add_init_script(OBSERVE)
    page.goto(url, wait_until="domcontentloaded", timeout=60000)
    f = page.locator
    # Reuse this fresh browser for both release formats. Check the remote
    # deployment separately in verify_deployment, never preload these clips
    # while observing real network traffic.
    if lang=="ja" and url.startswith(("file:", "http://127.0.0.1:")):
        decode_parts(page, padding_ms=90 if browser.browser_type.name=="webkit" else 1)
    choose_language(page, lang)
    expect(f('[data-listen-start="shelf"]')).to_be_visible()

    def snap(name):
        if dest:
            page.evaluate("document.fonts.ready")
            page.screenshot(path=dest / f"{name}-{lang}-{width}.png", animations="disabled")

    def profile():
        return page.evaluate("""key=>{
          const db=JSON.parse(localStorage.getItem(key));
          return db?.profiles.find(p=>p.id===db.active) || db?.profiles[0] || {};
        }""", KEY)

    def geometry():
        bad = page.evaluate("""()=>{
          const d=document.querySelector('.listening[open]');
          if(!d || d.scrollWidth>d.clientWidth+1 || document.documentElement.scrollWidth>innerWidth+1)
            return ['document',innerWidth,d?.scrollWidth,document.documentElement.scrollWidth];
          const s=d.querySelector('.ear-sheet');
          if(s.scrollWidth>s.clientWidth+1)return ['sheet',s.scrollWidth,s.clientWidth];
          const errors=[];
          for(const b of d.querySelectorAll('button:not([hidden]),summary')){
            const r=b.getBoundingClientRect();
            if(r.width && (r.height<43.9 || r.width<43.9 || r.left<-.5 || r.right>innerWidth+.5))
              errors.push([b.outerHTML.slice(0,110),r.toJSON()]);
          }
          return errors;
        }""")
        assert not bad, (lang, width, bad)

    def op(name):
        return f('.listening [data-ear="'+name+'"]')

    def tap(name):
        if name in ("exit", "menu") and op(name).count()>1:
            f('.ear-actions [data-ear="'+name+'"]').tap()
        else:
            op(name).tap()

    def hear(key, speed=None):
        assert not errors, errors
        wait_until(page, """([id,speed])=>hearEnded.some(e=>e.file===id &&
          (speed===null || Math.abs(e.speed-speed)<0.005))""", arg=[key, speed], timeout=16.5)
        if speed and speed != 1:
            assert page.evaluate("hearEnded.at(-1).pitch!==false")

    def tiles(parts):
        for part in parts:
            f(".ear-bank button").filter(has_text=re.compile("^"+re.escape(part)+"$")).tap()

    def phrase(n=0, group=0):
        return page.evaluate("([l,g,n])=>ListeningScenes[l][0][g].lines[n]", [lang, group, n])

    def closed():
        page.keyboard.press("Escape")
        expect(f("dialog.listening")).to_have_count(0)

    def home(by_situation=False):
        f('[data-listen-start="shelf"]').tap()
        expect(f(".ear-hello")).to_be_visible()
        if lang=="ko" or by_situation:
            expect(op("story")).to_have_count(3)
            f('[data-ear=format][data-mode=pieces]').tap()
        expect(op("scene")).to_have_count(3)
        check_listening_covers(page)
        geometry()

    def done(needle):
        expect(f('.ear-sheet[data-screen="result"]')).to_be_visible()
        expect(f(".ear-cheer h2")).to_contain_text(needle)
        geometry()

    def check():
        expect(op("check")).to_be_enabled(timeout=14000)
        tap("check")
        expect(f('.ear-sheet[data-screen="feedback"]')).to_be_visible()
        geometry()

    try:
        base = profile()
        snap("front")
        home()
        snap("menu")
        assert not page.evaluate("hearPlaying.length")
        expect(op("auto")).to_have_attribute("aria-checked","true")
        tap("auto")
        expect(op("auto")).to_have_attribute("aria-checked","false")
        tap("words")
        expect(f(".ear-glance button")).to_have_count(3 if lang=="ko" else 5)
        geometry()
        snap("preview")
        preview=f(".ear-glance strong").all_text_contents()
        planned=page.evaluate("""([p,lang])=>ListeningDeck.wordBatch(p,lang,0,"words","2026-12-15").batch.map(e=>e.term)""",
                              [profile(),lang])
        assert preview==planned
        if full:
            # The cards stay in teaching order. Only the next listening prompts move.
            # Compare each displayed word with the media file that really ended.
            for index,term in enumerate(preview):
                target=page.evaluate("""([lang,term])=>{
                  const word=GradedVocab.deck(lang,0).find(e=>e.term===term);
                  const ipa=lang==="en"?Spelling.pronunciation(term,word.meaning):undefined;
                  window.expectedSample=lang==="ko"?expectedPictureAudio(term):
                    WordSounds.clip(word.reading || term,lang,false,false,ipa);
                  return Boolean(expectedSample);
                }""",[lang,term])
                assert target,(lang,term)
                op("sample").nth(index).tap()
                wait_until(page,"n=>hearEnded.length>n",arg=index)
                assert page.evaluate("hearEnded.at(-1).sample"),(lang,term)
            assert page.evaluate("hearPlaying.length===hearEnded.length") and len(preview)==len(planned)
            page.evaluate("()=>{hearEnded.length=hearPlaying.length=0;delete window.expectedSample}")
            print("LISTEN_PREVIEW_OK",lang,len(planned),"samples match the displayed words",flush=True)
        tap("ask")
        expect(op("choice")).to_have_count(3)
        expect(op("check")).to_be_disabled()
        geometry()
        # Quiet mode is local to the browser tab. A manual play never changes the setting.
        expect(f(".ear-note")).to_contain_text("듣기를 누르면")
        assert not page.evaluate("hearPlaying.length")
        tap("play")
        wait_until(page, "hearEnded.length>0", timeout=15.5)
        expect(op("auto")).to_have_attribute("aria-checked","false")
        if lang=="ko":
            expect(f(".ear-option .picnic-picture")).to_have_count(3)
        op("choice").first.tap()
        expect(op("check")).to_be_enabled()
        snap("word")
        if lang=="ko":
            expect(op("read")).to_contain_text("그림 힌트")
            tap("read")
            expect(f(".ear-hint-picture .picnic-picture")).to_be_visible()
            expect(f(".listening h2")).to_have_text("같은 그림을 찾아요")
            geometry()
            snap("hint")
        closed()
        assert profile().get("listenPractice")==base.get("listenPractice")
        assert profile().get("gradedVocab")==base.get("gradedVocab")

        home()
        expect(op("auto")).to_have_attribute("aria-checked","false")
        tap("auto")
        expect(op("auto")).to_have_attribute("aria-checked","true")
        op("scene").first.tap()
        target = phrase()
        first = f"phrase-{lang}0-00"
        hear(first,1)
        assert not f(".ear-help").is_visible()
        expect(f(".ear-tip")).to_have_count(0)
        expect(f(".ear-term")).to_have_count(0)
        geometry()
        pictures=op("tile").locator(".ear-picture")
        expect(pictures).to_have_count(4 if lang=="ko" else 0)
        if lang=="ko":
            assert len(set(pictures.evaluate_all("items=>items.map(s=>s.innerHTML)")))==4
        snap("question")
        # The character also replays the current sentence wherever the
        # illustration fits. It cannot insert a tile or start a different clip.
        actor=op("buddy-replay")
        expect(actor).to_be_in_viewport()
        before=page.evaluate("hearEnded.length")
        actor.tap()
        wait_until(page,"n=>hearEnded.length>n",arg=before,timeout=16.5)
        assert page.evaluate("hearEnded.at(-1).file")==first
        assert not op("remove").count()
        tap("slow")
        hear(first,.76)
        # A second tap at the same coordinates must not choose a different chip.
        def positions():
            return op("tile").evaluate_all("""buttons=>buttons.map(b=>{
              const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
            })""")
        origin=positions()
        tiles(target["parts"][:1])
        assert all(abs(x-y)<1.1 for a,b in zip(origin,positions()) for x,y in zip(a,b)),lang
        first_chip=op("tile").all_text_contents().index(target["parts"][0])
        if lang=="ko":
            expect(pictures.nth(first_chip)).to_be_hidden()
            expect(op("remove").locator(".ear-picture")).to_be_visible()
        page.touchscreen.tap(*origin[first_chip])
        expect(op("remove")).to_have_count(1)
        # Removing an earlier chip must not clear the others.
        tiles(target["parts"][1:2])
        op("remove").first.tap()
        assert op("remove").count()==1
        assert op("remove").inner_text()==target["parts"][1]
        op("remove").tap()
        order = op("tile").all_text_contents()
        # 1 always selects the first remaining word, even after a slot disappears.
        op("tile").first.focus()
        page.keyboard.press("1")
        expect(op("tile").nth(1)).to_have_attribute("aria-keyshortcuts","1")
        page.keyboard.press("1")
        assert op("remove").all_text_contents()==order[:2]
        op("remove").last.tap()
        op("remove").last.tap()
        # One bad chip can be replaced without rebuilding the rest. Switching
        # modes must retain the insertion point and leave the original bank intact.
        correct = target["parts"]
        index = 1 if len(correct)>2 else 0
        draft = list(correct)
        draft[index] = target["extra"][0]
        tiles(draft)
        op("remove").nth(index).tap()
        expect(f(".ear-gap")).to_be_visible()
        expect(f("[data-order-status]")).to_contain_text(f"{index+1}번째")
        expect(op("append")).to_be_visible()
        geometry()
        snap("replace")
        # Enlarging the text used to push the level picker beyond the page
        # underneath the dialog in WebKit. Both surfaces must still fit.
        if width==320:
            original=page.evaluate("document.documentElement.style.fontSize")
            for scale in ("150%", "200%"):
                page.evaluate("v=>document.documentElement.style.fontSize=v",scale)
                geometry()
                assert f("#desk-level").evaluate("n=>n.getBoundingClientRect().right<=innerWidth+0.5")
                expect(op("append")).to_be_visible()
            page.evaluate("v=>document.documentElement.style.fontSize=v",original)
        tap("type")
        tap("type")
        expect(f(".ear-gap")).to_be_visible()
        tiles([correct[index]])
        assert op("remove").all_text_contents()==correct
        expect(f(".ear-gap")).to_have_count(0)
        expect(op("append")).to_be_hidden()
        op("remove").nth(index).tap()
        tap("append")
        tiles([correct[index]])
        assert op("remove").all_text_contents()==correct[:index]+correct[index+1:]+[correct[index]]
        for _ in correct:
            op("remove").last.tap()
        assert op("tile").all_text_contents()==order
        expect(op("check")).to_be_disabled()
        # Pick a plausible wrong answer. Don't flag the shared "of", "お", "を" or "을".
        selection = list(target["parts"])
        selection[0 if lang=="ko" else 1] = target["extra"][0]
        tiles(selection)
        geometry()
        snap("arranged")
        check()
        expect(f(".ear-diff mark")).to_have_count(2)
        assert f(".ear-diff mark").all_text_contents()=={"en":["water","milk"],"ja":["みず","ちゃ"],"ko":["손","발"]}[lang]
        expect(f(".ear-diff dd").last).to_have_text(("" if lang=="ja" else " ").join(selection))
        expect(f(".ear-diff dd").first).to_have_text(target["display"])
        # This button reads just the missed group, never the learner's input.
        missed_slot=0 if lang=="ko" else 1
        cue=target["cues"][missed_slot]
        expect(op("part")).to_have_count(1)
        expect(op("part")).to_have_text(target["parts"][missed_slot])
        expect(op("part").locator(".ear-picture")).to_have_count(int(lang=="ko"))
        expect(f(".ear-tip")).to_have_text(cue["note"])
        expect(f(".ear-tip")).not_to_have_text(target["tip"])
        old=profile()
        expect(op("show-other")).to_have_attribute("aria-expanded","false")
        expect(op("contrast")).to_be_hidden()
        snap("feedback")
        page.evaluate("hearEnded.length=0")
        tap("part")
        hear(cue["file"].split("/")[-1],1)
        assert page.evaluate("hearEnded.length")==1
        assert profile()==old
        # Looking up the chosen word is optional. It cannot change the
        # original cue or trigger any sound until its own Listen is tapped.
        other=target["contrasts"][0]
        starts=page.evaluate("hearPlaying.length")
        tap("show-other")
        expect(op("show-other")).to_have_attribute("aria-expanded","true")
        expect(op("contrast")).to_be_visible()
        expect(op("contrast")).to_contain_text(target["extra"][0])
        expect(op("contrast").locator(".ear-picture")).to_have_count(int(lang=="ko"))
        expect(f(".ear-other")).to_contain_text(other["note"])
        assert page.evaluate("hearPlaying.length")==starts
        geometry()
        snap("other")
        tap("contrast")
        hear(other["file"].split("/")[-1],1)
        assert page.evaluate("hearEnded.length")==2
        expect(f(".ear-coach .ear-tip")).to_have_text(cue["note"])
        tap("show-other")
        expect(op("contrast")).to_be_hidden()
        assert profile()==old
        tap("show-other")
        # Hearing just one of the two groups is an optional listening game.
        # Use actual playback, not the randomizer, as the answer key.
        files = {cue["file"].split("/")[-1]: target["parts"][missed_slot],
                 other["file"].split("/")[-1]: target["extra"][0]}
        previous=None
        draft=page.evaluate("JSON.stringify(sessionStorage)")
        for miss in (True,False):
            page.evaluate("hearEnded.length=0")
            tap("sound-match")
            wait_until(page,"hearEnded.length===1",timeout=16.5)
            file=page.evaluate("hearEnded[0].file")
            assert file in files, (files,file)
            options=op("match-pick")
            expect(options).to_have_count(2)
            expect(options.first).to_be_enabled()
            expect(options.locator(".ear-term-copy>span")).to_have_count(0)
            expect(options.locator(".ear-picture")).to_have_count(2 if lang=="ko" else 0)
            expect(f(".ear-origin")).to_have_count(0)
            expect(op("match-back")).to_be_in_viewport()
            titles=options.locator("strong").all_text_contents()
            assert sorted(titles)==sorted(files.values()), titles
            correct_index=titles.index(files[file])
            assert previous!=(file,correct_index)
            previous=(file,correct_index)
            geometry()
            if miss:
                snap("pair")
                tap("match-slow")
                hear(file,.76)
                options.nth(1-correct_index).tap()
            else:
                page.keyboard.press(str(correct_index+1))
            expect(f(".ear-cheer h2")).to_have_text("이 소리였어요" if miss else "맞혔어요!")
            expect(f(".ear-heard strong")).to_have_text(files[file])
            expect(f(".ear-heard")).to_contain_text(cue["note"] if files[file]==target["parts"][missed_slot] else other["note"])
            expect(f(".ear-origin")).to_contain_text(target["display"])
            expect(op("match-back")).to_be_in_viewport()
            geometry()
            if not miss:
                snap("pair-end")
                tap("play")
                hear(first,1)
        tap("match-back")
        expect(op("part")).to_have_text(target["parts"][missed_slot])
        expect(op("part").locator(".ear-picture")).to_have_count(int(lang=="ko"))
        expect(op("show-other")).to_have_attribute("aria-expanded","false")
        expect(op("sound-match")).to_be_hidden()
        assert page.evaluate("JSON.stringify(sessionStorage)")==draft
        assert profile()==old
        print("PHRASE_PAIR_OK",lang,"slow, miss, hit, original sentence, draft unchanged",flush=True)
        # Restore the feedback itself. The user must not get a second first try.
        closed()
        home()
        expect(op("resume")).to_contain_text("첫 문장 풀이")
        tap("resume")
        expect(op("contrast")).to_be_hidden()
        expect(f(".ear-diff dd").last).to_have_text(("" if lang=="ja" else " ").join(selection))
        expect(op("part")).to_have_text(target["parts"][missed_slot])
        expect(op("part").locator(".ear-picture")).to_have_count(int(lang=="ko"))
        tap("next")
        second = phrase(1)
        hear(f"phrase-{lang}0-01")
        tap("type")
        answer = second.get("display") or "".join(second["parts"])
        f("#ear-input").fill(answer)
        tap("type")
        tap("type")
        expect(f("#ear-input")).to_have_value(answer)
        # Only this tab can resume. No answer, typed text or partial grade goes
        # to the profile. Restoring a draft never unlocks a listening answer.
        tap("auto")
        closed()
        if full:
            page.reload(wait_until="domcontentloaded",timeout=60000)
            expect(f('[data-listen-start="shelf"]')).to_be_visible()
        home()
        expect(op("resume")).to_contain_text("두 번째 문장 이어 듣기")
        assert profile().get("listenPractice")==base.get("listenPractice")
        assert page.evaluate("key=>!localStorage.getItem(key)", "yeolmae-sentence-v1-"+lang)
        snap("resume")
        tap("resume")
        expect(f("#ear-input")).to_have_value(answer)
        expect(f(".ear-position")).to_contain_text("2 / 3")
        expect(op("check")).to_be_disabled()
        page.evaluate("hearEnded.length=0")
        tap("auto")
        hear(f"phrase-{lang}0-01",1)
        check()
        expect(f(".ear-diff")).to_have_count(0)
        tap("next")
        third = phrase(2)
        hear(f"phrase-{lang}0-02")
        tap("type")
        tap("read")
        expect(f(".ear-help")).to_contain_text(third["gloss"])
        if width==320:
            # Turning the phone must move, not copy, the playback controls.
            expect(f(".ear-actions .ear-player")).to_be_visible()
            selected=third["parts"][:1]
            tiles(selected)
            page.set_viewport_size({"width":height,"height":width})
            expect(f(".ear-sheet .ear-player")).to_be_visible()
            expect(op("play")).to_have_count(1)
            assert op("remove").all_text_contents()==selected
            geometry()
            page.set_viewport_size({"width":width,"height":height})
            expect(f(".ear-actions .ear-player")).to_be_visible()
            tap("type")
            expect(f(".ear-sheet .ear-player")).to_be_visible()
            tap("type")
            expect(f(".ear-actions .ear-player")).to_be_visible()
            assert op("remove").all_text_contents()==selected
            snap("quiet")
            op("remove").first.tap()
        tiles(third["parts"])
        op("remove").first.tap()
        closed()
        home()
        tap("resume")
        expect(f(".ear-help")).to_contain_text(third["gloss"])
        expect(f(".ear-gap")).to_be_visible()
        tiles(third["parts"][:1])
        assert op("remove").all_text_contents()==third["parts"]
        check()
        assert page.evaluate("key=>sessionStorage.getItem(key)===null", "yeolmae-sentence-v1-"+lang)
        expect(op("next")).to_be_enabled()
        assert profile()["listenPractice"]["phrases-"+lang+"0"]["serial"]==1
        tap("next")
        done("1 / 2")
        expect(f(".ear-cheer h2")).to_contain_text("첫 답")
        expect(f(".ear-fine")).to_contain_text("글로 푼 1개")
        first_result = profile()
        band = "phrases-"+lang+"0"
        record = first_result["listenPractice"][band]
        assert record["serial"]==1 and record["last"]["heard"]==2 and record["last"]["hits"]==1
        assert len(record["solved"])==1 and set(record["pending"])=={first}
        assert first_result.get("gradedVocab")==base.get("gradedVocab")
        snap("result")
        if full:
            # A lesson can be replayed in order without altering its grade.
            initial_count=page.evaluate("hearEnded.length")
            tap("sequence")
            expect(op("sequence")).to_have_attribute("aria-pressed","true")
            caption = target.get("display") or "".join(target["parts"])
            expect(f(".ear-caption")).to_have_text(caption)
            snap("together")
            expect(op("sequence")).to_have_attribute("aria-pressed","false",timeout=28000)
            assert page.evaluate("n=>hearEnded.slice(n).map(x=>x.file)",initial_count)==[
                f"phrase-{lang}0-0{j}" for j in range(3)]
            assert profile()["listenPractice"][band]==record
            tap("sequence")
            tap("sequence")
            expect(op("sequence")).to_have_attribute("aria-pressed","false")
            expect(f(".ear-caption")).to_be_hidden()
        tap("retry")
        expect(f(".ear-position")).to_contain_text("1 / 1")
        assert op("tile").all_text_contents()!=order
        tiles(target["parts"])
        check()
        expect(f(".ear-cheer")).to_contain_text("이번엔")
        tap("next")
        done("1 / 2")
        expect(f(".ear-result-list")).to_contain_text("다시 맞힘")
        expect(op("retry")).to_have_count(0)
        expect(op("next-scene")).to_contain_text(page.evaluate("l=>ListeningScenes[l][0][1].title",lang))
        assert profile()["listenPractice"][band]==record
        expect(f(".ear-fine")).to_contain_text("글로 푼 1개")
        expect(f(".ear-fine")).to_contain_text("다시 들어 1개")
        # Correct lines are optional. A learner can keep one or practise
        # saying it without touching the score or starting the microphone.
        known=f(".ear-known")
        expect(known).to_have_count(1)
        expect(known.locator(".ear-result-row")).to_be_hidden()
        known.locator(":scope > summary").tap()
        if full:
            known.locator(".ear-pin").tap()
            expect(known.locator(".ear-pin")).to_have_attribute("aria-pressed","true")
            assert profile()["listenPins"][band]["id"]==f"phrase-{lang}0-01"
            known.locator(".ear-pin").tap()
            expect(known.locator(".ear-pin")).to_have_attribute("aria-pressed","false")
        tap_result(known.locator(".ear-result-row summary"))
        expect(known.locator(".ear-answer")).to_have_count(0)
        expect(known.locator('[data-ear="show-other"]')).to_have_count(0)
        pieces=known.locator('[data-ear="part"]')
        expect(pieces).to_have_text(second["parts"])
        expect(pieces.first).to_have_attribute("aria-pressed","true")
        page.evaluate("hearEnded.length=0")
        pieces.last.tap()
        expect(pieces.last).to_have_attribute("aria-pressed","true")
        expect(pieces.first).to_have_attribute("aria-pressed","false")
        expect(known.locator(".ear-tip")).to_have_text(second["cues"][-1]["note"])
        hear(second["cues"][-1]["file"].split("/")[-1],1)
        assert profile()["listenPractice"][band]==record
        snap("segments")
        picked_line=known.locator('[data-ear="recite"]')
        initial=profile()
        page.evaluate("hearEnded.length=0;hearPlaying.length=0")
        picked_line.tap()
        expect(f(".ear-prompt")).to_have_text(second["gloss"])
        expect(f("#ear-target")).to_be_empty()
        assert not page.evaluate("hearPlaying.length")
        geometry()
        snap("speak")
        mic_check=full and lang=="en"
        if mic_check:
            # Use a generated test signal with no physical input or speaker.
            page.evaluate("""()=>{
              const revoke=URL.revokeObjectURL.bind(URL);
              window.released=[];
              URL.revokeObjectURL=url=>{released.push(url);revoke(url)};
              navigator.mediaDevices.getUserMedia=async()=>{
                const ctx=window.testMic=new AudioContext();
                await ctx.resume();
                const tone=ctx.createOscillator();
                const out=ctx.createMediaStreamDestination();
                tone.connect(out);
                tone.start();
                return out.stream;
              };
            }""")
            mic=f(".ear-recite malssi-recorder")
            mic.locator("button").tap()
            expect(mic.locator("button")).to_have_text("녹음 마치기")
            page.wait_for_timeout(400)
        if lang=="ko":
            expect(f(".ear-recite malssi-recorder")).to_have_count(0)
        tap("recite-slow")
        hear(f"phrase-{lang}0-01",.76)
        if mic_check:
            expect(mic.locator("audio")).to_be_visible()
            assert mic.evaluate("el=>el.stream.getTracks().every(t=>t.readyState==='ended')")
            clip=mic.locator("audio").get_attribute("src")
            assert clip.startswith("blob:")
            page.evaluate("testMic.close()")
        tap("reveal-line")
        expect(f(".ear-target p")).to_have_text(answer)
        geometry()
        snap("model")
        tap("reveal-line")
        expect(f("#ear-target")).to_be_empty()
        tap("back-line")
        expect(picked_line).to_be_focused()
        if mic_check:
            assert page.evaluate("clip=>released.includes(clip)",clip)
        expect(known.locator(".ear-result-row")).to_be_visible()
        assert profile()==initial
        known.locator(":scope > summary").tap()
        pick = full and lang=="ja"
        if pick:
            # A review badge and pin used to strand the final い on its own line.
            assert f(".ear-result-row summary span[lang=ja]").first.evaluate("""el=>{
                const range=new Range();
                range.selectNodeContents(el);
                const lines=range.getClientRects();
                return lines.length===1 || lines[lines.length-1].width>parseFloat(getComputedStyle(el).fontSize)*1.4;
            }""")
            pin=op("pin")
            expect(pin).to_have_count(3)
            expect(pin.last).to_be_hidden()
            pin.nth(1).tap()
            expect(pin.nth(1)).to_have_attribute("aria-pressed","true")
            pin.first.tap()
            expect(pin.nth(1)).to_have_attribute("aria-pressed","false")
            expect(pin.first).to_have_attribute("aria-pressed","true")
            pin.first.tap()
            expect(pin.first).to_have_attribute("aria-pressed","false")
            assert "listenPins" not in profile()
            pin.first.tap()
            expect(pin.first).to_have_attribute("aria-pressed","true")
            assert profile()["listenPins"][band]=={"id":first,"day":record["last"]["day"]}
            assert profile()["listenPractice"][band]==record
        snap("retry")
        expect(op("retry-help")).to_have_text("글로 푼 1개 듣기")
        before_guided=profile()
        page.evaluate("hearEnded.length=0")
        tap("retry-help")
        expect(f(".ear-position")).to_contain_text("1 / 1")
        expect(f(".ear-help")).to_be_hidden()
        wait_until(page,"id=>hearEnded.at(-1)?.file===id",arg=f"phrase-{lang}0-02",timeout=16.5)
        tiles(third["parts"])
        check()
        tap("next")
        done("1 / 2")
        expect(f(".ear-result-list")).to_contain_text("듣고 확인")
        expect(f(".ear-result-list")).to_contain_text("다시 맞힘")
        expect(op("retry-help")).to_have_count(0)
        assert profile()==before_guided
        tap("exit")
        f('.desk-links [data-go="records"]').tap()
        last=f('.sound-record [data-listen-start="pieces"]')
        expect(last).to_contain_text("한 문장씩")
        expect(last).to_contain_text("2개 듣고 1개 정답 · 글로 1개")
        expect(f(".record-stats")).to_have_count(0)
        last.tap()
        expect(op("scene")).to_have_count(3)
        closed()
        assert profile()==before_guided
        f('.wordmark[data-go="lobby"]').tap()
        home()
        expect(op("scene-review")).to_have_count(0)
        expect(op("picked")).to_have_count(0)
        closed()
        page.clock.set_fixed_time(START+timedelta(days=1))
        page.reload(wait_until="domcontentloaded",timeout=60000)
        expect(f('[data-listen-start="shelf"]')).to_contain_text("내가 고른 문장" if pick else "놓친 소리 1개")
        home()
        if pick:
            expect(op("picked")).to_contain_text("내가 고른 문장")
            expect(op("scene-review")).to_have_count(0)
        else:
            expect(op("scene-review")).to_contain_text("문장 1개")
        snap("tomorrow")
        tap("picked" if pick else "scene-review")
        hear(first)
        tiles(target["parts"])
        check()
        tap("next")
        done("1 / 1")
        expect(op("sequence")).to_have_count(0)
        later = profile()["listenPractice"][band]
        assert not later["pending"] and first in later["solved"] and later["serial"]==2
        assert "listenPins" not in profile()
        assert record["last"]["day"]!=later["last"]["day"]
        tap("exit")
        if full or lang in ("ko","ja"):
            word_round(page, lang, profile, home, op, tap, check, done, closed, geometry, snap)
        if full and lang=="ja":
            extra_checks(page, profile, home, op, tap, tiles, check, done, phrase, closed, geometry, snap, band)
        # A higher-level learner should land directly on their own material.
        selected={"ko":"6","en":"4","ja":"4"}[lang]
        page.select_option("#desk-level",selected)
        expect(f("#desk-level")).to_have_value(selected)
        shelf=f('[data-listen-start="shelf"]')
        expect(shelf).to_contain_text("내용 맞히기")
        shelf.tap()
        expect(f(".ear-format button").first).to_have_attribute("aria-pressed","true")
        expect(op("story")).to_have_count(3)
        expect(op("story").first).to_contain_text({"ko":"회의 자료 검토","en":"거래처와 통화하기","ja":"계획을 다시 살필 때"}[lang])
        assert op("story").first.bounding_box()["y"] < op("words").bounding_box()["y"] < op("counter").bounding_box()["y"]
        geometry()
        snap("advanced")
        closed()
        assert not errors, errors
        print("LISTEN_UI_OK",lang,width,theme,"guide, real playback, slow, compare, retry, next day",flush=True)
    except Exception:
        snap("failed")
        print(f("body").inner_text()[-550:],errors[-3:],flush=True)
        raise
    finally:
        ctx.close()


def word_round(page, lang, profile, home, op, tap, check, done, closed, geometry, snap):
    """The first sound result is immutable. Tomorrow's turn is a fresh check."""
    f=page.locator
    young=lang=="ko"
    size=3 if young else 5
    band=lang+"0"
    if young:
        # Start from the real toddler vocabulary round rather than a seeded score.
        f("#trial-round .primary").tap()
        expect(f(".graded-definition")).to_be_visible(timeout=18000)
        def graded(op, answer=None):
            control=f(f'[data-graded="{op}"]:visible').first if answer is None else f(f'[data-graded="answer"][data-value="{answer}"]')
            before=page.evaluate("key=>localStorage.getItem(key)", KEY)
            control.tap()
            wait_until(page, "([key,before])=>localStorage.getItem(key)!==before",arg=[KEY,before])
        for _ in range(size):
            graded("next")
        for _ in range(size):
            expect(f(".graded-emoji")).to_have_count(3)
            target=page.evaluate("p=>{const r=GradedVocab.current(p,'ko');return r.queue[r.pos]}",profile())
            graded("answer",target)
            graded("next")
        expect(f(".graded-recap li")).to_have_count(3)
        terms=page.evaluate("p=>ListeningDeck.finished(p,'ko').map(x=>x.term)",profile())
        start=f('[data-listen-start="round"]')
        expect(start).to_contain_text("그림")
        snap("after")
        start.tap()
    else:
        home()
        tap("words")
        expect(f(".ear-glance strong")).to_have_count(size)
        terms=f(".ear-glance strong").all_text_contents()
        tap("ask")
    assert len(terms)==len(set(terms))==size
    before=profile()
    keys=page.evaluate("""([lang,terms])=>terms.map(term=>{
      const e=GradedVocab.deck(lang,0).find(x=>x.term===term);
      return {label:lang==="ko"?term:e.meaning,id:e.id};
    })""",[lang,terms])

    def hear_pair(action, n=1):
        offset=page.evaluate("hearEnded.length")
        action()
        wait_until(page,"length=>hearEnded.length>=length",arg=offset+n,timeout=18)
        return page.evaluate("i=>hearEnded.slice(i).map(x=>x.pair)",offset)

    def check_pair():
        # Use media that really reached 'ended', including inline files.
        entries=f(".ear-term strong").all_text_contents()
        assert page.evaluate("""([lang,entries])=>{
          window.pairClips=entries.map(term=>{
            const w=GradedVocab.deck(lang,0).find(e=>e.term===term);
            return lang==="ko"?expectedPictureAudio(term):
              WordSounds.clip(w.reading || term,lang,false,false,
                lang==="en"?Spelling.pronunciation(term,w.meaning):undefined);
          });
          return pairClips.every(Boolean) && new Set(pairClips).size===2 && pairClips[0]===lastHeardSource;
        }""",[lang,entries])
        prior=profile()
        for i in (1,0):
            row=op("compare-word").nth(i)
            expect(row).to_have_accessible_name(re.compile("듣기"))
            expect(row.locator("strong")).to_have_attribute("lang",lang)
            assert hear_pair(row.tap)==[i]
        if lang=="en":
            expect(f('.ear-term small[lang=en]')).to_have_count(2)
        if young:
            expect(f('.ear-term .picnic-picture')).to_have_count(2)
        assert hear_pair(op("compare-slow").tap,2)==[0,1]
        assert page.evaluate("hearEnded.slice(-2).every(e=>Math.abs(e.speed-.76)<.005 && e.pitch!==false)")
        expect(op("compare-slow")).to_have_attribute("aria-pressed","false")
        previous=None
        for miss in (True,False):
            heard,=hear_pair(op("sound-match").tap)
            assert heard in (0,1)
            geometry()
            expect(op("next")).to_be_in_viewport()
            expect(op("next")).to_have_accessible_name("연습 끝내고 다음 문제")
            choices=op("match-pick")
            expect(choices).to_have_count(2)
            options=choices.locator("strong").all_text_contents()
            assert sorted(options)==sorted(entries)
            expect(f(".ear-heard")).to_have_count(0)
            expect(f(".ear-match+.ear-fine")).to_contain_text("점수는 그대로예요")
            expect(choices.first).to_be_enabled()
            answer=options.index(entries[heard])
            assert previous!=(heard,answer)
            previous=(heard,answer)
            if miss:
                assert hear_pair(op("match-slow").tap)==[heard]
                snap("sound-match")
                choices.nth(1-answer).tap()
            else:
                page.keyboard.press(str(answer+1))
            expect(f(".ear-cheer h2")).to_have_text("이 소리였어요" if miss else "맞혔어요!")
            expect(f(".ear-heard strong")).to_have_text(entries[heard])
            expect(op("next")).to_have_accessible_name("연습 끝내고 다음 문제")
            assert hear_pair(f(".ear-heard").tap)==[heard]
            geometry()
        snap("sound-match-won")
        tap("match-back")
        expect(op("next")).to_have_accessible_name("다음")
        assert f(".ear-term strong").all_text_contents()==entries
        assert profile()==prior
        print("WORD_PAIR_OK",lang,"two real clips, slow pair, optional miss and hit, no grade change",flush=True)

    asked=[]
    def choose(wanted=None, miss=False):
        expect(op("choice")).to_have_count(3)
        # Solve from the actual audio source. The on-screen teaching order
        # must no longer be sufficient to pass.
        i=page.evaluate("""([lang,terms])=>terms.findIndex(term=>{
          const word=GradedVocab.deck(lang,0).find(e=>e.term===term);
          const ipa=lang==="en"?Spelling.pronunciation(term,word.meaning):undefined;
          const src=lang==="ko"?expectedPictureAudio(term):
            WordSounds.clip(word.reading || term,lang,false,false,ipa);
          return src && src===window.lastHeardSource;
        })""",[lang,terms])
        assert i>=0 and (wanted is None or i==wanted),(lang,terms,i,wanted)
        asked.append(i)
        choices=op("choice").evaluate_all("els=>els.map(e=>e.getAttribute('aria-label')||e.textContent.trim())")
        assert len(set(choices))==3, choices
        correct=choices.index(keys[i]["label"])
        op("choice").nth((correct+1)%3 if miss else correct).tap()
        check()
        expect(f(".ear-term strong").first).to_have_text(terms[i])
        if miss:
            expect(f(".ear-term")).to_have_count(2)
            expect(f(".ear-term").last).to_contain_text("내가 고른 말")
            snap("word-difference")
            check_pair()
        else:
            expect(op("sound-match")).to_have_count(0)
        tap("next")
        return correct

    first=choose(miss=True)
    missed=asked[0]
    for _ in range(1,size):
        choose()
    assert sorted(asked)==list(range(size)) and asked!=sorted(asked)
    print("LISTEN_RECALL_ORDER_OK",lang,size,"sound questions differ from lesson",flush=True)
    score=f"{size-1} / {size}"
    done(score)
    snap("word-result")
    record=profile()["listenPractice"][band]
    assert record["last"]["ids"]==[key["id"] for key in keys]
    assert record["last"]["hits"]==size-1 and record["last"]["heard"]==size
    assert record["serial"]==1 and list(record["pending"])==[keys[missed]["id"]]
    assert profile().get("gradedVocab")==before.get("gradedVocab")
    tap_result(f(".ear-result-row summary"))
    expect(op("compare-word")).to_have_count(2)
    assert hear_pair(op("compare-word").last.tap)==[1]
    expect(op("sound-match")).to_have_count(0)
    geometry()
    assert profile()["listenPractice"][band]==record
    tap("retry")
    expect(f(".ear-position")).to_contain_text("1 / 1")
    assert choose(missed)!=first
    done(score)
    expect(f(".ear-result-list")).to_contain_text("다시 맞힘")
    expect(op("retry")).to_have_count(0)
    assert profile()["listenPractice"][band]==record
    tap("more")
    expect(f(".ear-glance strong")).to_have_count(size)
    assert set(terms).isdisjoint(f(".ear-glance strong").all_text_contents())
    geometry()
    closed()
    if young:
        expect(f('[data-listen-start="next"]')).to_contain_text("문장")
        f(".wordmark").first.tap()
    home()
    expect(op("word-review")).to_have_count(0)
    closed()
    page.clock.set_fixed_time(START+timedelta(days=2))
    page.reload(wait_until="domcontentloaded",timeout=60000)
    home()
    expect(op("word-review")).to_contain_text("단어 1개")
    tap("words")
    expect(f(".ear-glance strong")).to_have_count(size)
    next_words=f(".ear-glance strong").all_text_contents()
    assert set(terms).isdisjoint(next_words), (terms,next_words)
    tap("menu")
    expect(op("word-review")).to_contain_text("단어 1개")
    assert profile()["listenPractice"][band]==record
    tap("word-review")
    expect(f(".ear-position")).to_contain_text("1 / 1")
    choose(missed)
    done("1 / 1")
    later=profile()["listenPractice"][band]
    assert later["serial"]==2 and not later["pending"] and later["last"]["ids"]==[keys[missed]["id"]]
    assert later["last"]["day"]!=record["last"]["day"]
    assert profile()["listenResume"][band]==record["last"]["ids"][-1]
    tap("more")
    expect(f(".ear-glance strong")).to_have_count(size)
    assert f(".ear-glance strong").all_text_contents()==next_words
    closed()
    page.reload(wait_until="domcontentloaded",timeout=60000)
    expect(f(".page-lobby")).to_be_visible()
    f('.desk-links [data-go="records"]').tap()
    summary=f('.sound-record [data-listen-start="words"]')
    expect(summary).to_contain_text("듣고 그림 찾기" if young else "듣고 뜻 찾기")
    expect(summary).to_contain_text("1개 듣고 1개 정답")
    expect(f('.sound-record [data-listen-start="pieces"]')).to_have_count(1)
    expect(summary.locator("time")).to_have_text("오늘")
    snap("history")
    summary.tap()
    expect(op("sample")).to_have_count(size)
    assert f(".ear-glance strong").all_text_contents()==next_words
    print("WORD_RESUME_OK",band,"new preview preserved across one-word review, reload and records",flush=True)
    if young:
        # Skip the optional sound choice on the last card of an all-picture set.
        # The fixed bottom button exits practice. It must not submit an answer.
        tap("ask")
        for i in range(size):
            tap("read")
            label=f(".ear-hint-picture strong").inner_text()
            choices=op("choice").evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
            target=choices.index(label)
            last=i==size-1
            op("choice").nth((target+int(last))%len(choices)).tap()
            check()
            if last:
                expect(op("next")).to_have_text("결과 보기")
                tap("sound-match")
                expect(op("next")).to_have_accessible_name("연습 끝내고 결과 보기")
                geometry()
                snap("practice-exit")
            tap("next")
        expect(f(".ear-cheer h2")).to_have_text("그림으로 연습했어요")
        expect(op("match-pick")).to_have_count(0)
        assert profile()["listenPractice"][band]==later
        print("WORD_PAIR_EXIT_OK",band,"last card, practice skipped, no listening credit",flush=True)
    closed()
    assert profile()["listenPractice"][band]==later
    f('.wordmark[data-go="lobby"]').tap()
    expect(f(".page-lobby")).to_be_visible()
    print("HEARD_WORDS_OK",band,size,"miss, single retry, new set, next-day retest",flush=True)


def extra_checks(page, profile, home, op, tap, tiles, check, done, phrase, closed, geometry, snap, band):
    f = page.locator
    original = profile()
    home()
    op("scene").nth(1).tap()
    info = phrase(0,1)
    wait_until(page, "hearEnded.at(-1)?.file==='phrase-ja0-10'")
    tap("type")
    f("#ear-input").fill("<img src=x onerror=alert(1)>")
    check()
    expect(f(".ear-diff img")).to_have_count(0)
    expect(op("show-other")).to_have_count(0)
    expect(f(".ear-diff")).to_contain_text("<img")
    tap("next")
    tap("type")
    tap("read")
    tiles(phrase(1,1)["parts"])
    check()
    tap("next")
    tap("read")
    tiles(phrase(2,1)["parts"])
    page.evaluate("""key=>{
      window.oldSet=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,value){
        if(k===key)throw new DOMException('test','QuotaExceededError');
        return oldSet.call(this,k,value);
      };
    }""", KEY)
    check()
    tap("next")
    done("0 / 1")
    expect(op("save")).to_be_visible()
    assert profile()["listenPractice"]==original["listenPractice"]
    tap("retry")
    tiles(info["parts"])
    check()
    tap("next")
    page.evaluate("()=>{ Storage.prototype.setItem=oldSet; }")
    tap("save")
    # The old report remains visible while the asynchronous write is pending.
    expect(f(".ear-actions [role=status]")).to_have_count(0)
    done("0 / 1")
    expect(op("save")).to_have_count(0)
    record=profile()["listenPractice"][band]
    assert record["last"]["hits"]==0 and record["serial"]==3 and list(record["pending"])==["phrase-ja0-10"],record
    tap("exit")
    home()
    # Simulate a device without a working decoder or speech engine.
    page.evaluate("""()=>{
      window.oldMedia=window.WordSounds;
      window.WordSounds={stop:()=>{},play:(actions,entry,opts)=>opts.failed()};
    }""")
    op("scene").nth(2).tap()
    for i in range(3):
        expect(f(".ear-note")).to_contain_text("소리가 안 나요")
        tiles(phrase(i,2)["parts"])
        expect(op("check")).to_be_disabled()
        tap("read")
        check()
        tap("next")
    done("글로 연습")
    expect(op("retry-help")).to_have_text("글로 푼 3개 듣기")
    assert profile()["listenPractice"][band]==record
    page.evaluate("window.WordSounds=oldMedia")
    tap("retry-help")
    expect(f(".ear-position")).to_have_text("다시 1 / 3")
    expect(f(".ear-help")).to_be_hidden()
    tap("exit")
    assert profile()["listenPractice"][band]==record
    # N1 mixed kanji and kana; no meaning or written reading appears before help.
    page.select_option("#desk-level","4")
    expect(f("#desk-level")).to_have_value("4")
    home(by_situation=True)
    op("scene").first.tap()
    expect(f(".ear-bank ruby")).to_have_count(0)
    tap("kana")
    expect(f(".ear-bank ruby").first).to_be_visible()
    geometry()
    snap("n1")
    tap("type")
    f("#ear-input").fill(page.evaluate("ListeningScenes.ja[4][0].lines[0].kana.slice(0,-2).join('')"))
    check()
    expect(f(".ear-diff")).to_have_count(0)
    expect(f(".ear-reading")).to_be_visible()
    units=page.evaluate("()=>{const l=ListeningScenes.ja[4][0].lines[0];return l.kana.slice(0,l.parts.length)}")
    expect(f(".ear-reading .ear-kana")).to_have_text(units)
    written=f(".ear-answer .ear-unit")
    expect(written).to_have_text(["急な方針転換を","余儀なくされました。"])
    assert written.evaluate_all("nodes=>nodes.every(el=>el.offsetHeight<=parseFloat(getComputedStyle(el).lineHeight)+1)")
    geometry()
    snap("kana-groups")
    closed()
    assert "phrases-ja4" not in profile()["listenPractice"]


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("url",nargs="?")
    parser.add_argument("--webkit",action="store_true")
    parser.add_argument("--output",type=Path)
    args=parser.parse_args()
    if args.output:
        args.output.mkdir(parents=True,exist_ok=True)
    with (nullcontext(args.url) if args.url else serving()) as url, sync_playwright() as pw:
        client=pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        for settings in [("ko",320,568,"light"),("ja",390,844,"dark"),("en",412,915,"light")]:
            scenario(client,url,*settings,dest=args.output,full=not args.url and not args.webkit)
        client.close()
