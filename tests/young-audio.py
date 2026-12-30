"""Muted real-media regression for beginner Korean recordings.

Default: disposable local browser. Optional arguments: anonymous site base URLs.
No personal profile or login is used; device speech synthesis is intercepted.
"""
import json
import re
import sys
import time
from urllib.parse import urlsplit, urlunsplit

from playwright.sync_api import expect, sync_playwright
from browser import BROWSER_CHANNEL, ROOT, serving, wait_until


PROBE = """(() => {
  window.youngAudioProbe={events:[],players:[],spoken:[],serial:0};
  const probe=window.youngAudioProbe;
  const play=HTMLMediaElement.prototype.play;
  const key=el=>Object.entries(window.youngClips || window.youngStarterClips || {})
    .find(([,uri])=>uri===el.src)?.[0] || null;
  const record=(el,type)=>probe.events.push({type,id:el.__youngProbeId,
    key:key(el),at:performance.now(),paused:el.paused,ended:el.ended,
    error:el.error?.code||null});
  HTMLMediaElement.prototype.play=function() {
    this.muted=true;
    if(!this.__youngProbeId) {
      this.__youngProbeId=++probe.serial;
      probe.players.push(this);
      for(const type of ['playing','ended','pause','error'])
        this.addEventListener(type,()=>record(this,type));
    }
    record(this,'play');
    return play.call(this);
  };
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
    cancel(){},getVoices(){return []},addEventListener(){},removeEventListener(){},
    speak(u){probe.spoken.push({text:u.text,at:performance.now()});
      setTimeout(()=>u.onend?.({type:'end'}),0);}
  }});
})();"""


def events(page):
    return page.evaluate("youngAudioProbe.events")


def plays(page):
    return [event for event in events(page) if event["type"] == "play"]


def ended(page, played):
    wait_until(page, "p=>youngAudioProbe.events.some(e=>e.type==='ended'&&e.id===p.id&&e.at>=p.at)",
               arg=played, timeout=8)


def start_after_click(page, target, expected):
    before = len(plays(page))
    target.click()
    wait_until(page, "n=>youngAudioProbe.events.filter(e=>e.type==='play').length>n", arg=before)
    played = plays(page)[before:]
    assert len(played) == 1 and played[0]["key"] == expected, played
    return played[0]


def wait_quiet(page):
    wait_until(page, "youngAudioProbe.players.every(e=>e.paused||e.ended)", timeout=8)


def shadow_round(page, automatic):
    """A quiet task until a picture is chosen. Never auto-repeat an already heard name."""
    before=page.evaluate("studyCloudLocal.snapshot()")
    assert (before["profiles"][0]["gradedVocab"].get("readAloud") is not False)==automatic
    opening=page.locator(".young-result [data-shadow]")
    original=page.viewport_size
    count=len(plays(page))
    opening.click()
    game=page.locator("dialog.recall-game[open]")
    if not automatic:
        page.set_viewport_size({"width":568,"height":320})
    for i in range(3):
        expect(game.locator(".shadow-question")).to_be_in_viewport(ratio=1)
        expect(game.locator("[data-recall-picture-hint]")).to_be_in_viewport(ratio=1)
        choices=game.locator("[data-picture-id]")
        expect(choices).to_have_count(3)
        for choice in choices.all():
            expect(choice).to_be_in_viewport(ratio=1)
        key=game.locator("[data-recall-id]").get_attribute("data-recall-id")
        term=key.split("/",1)[1]
        assert len(plays(page))==count
        button=game.locator(f'[data-picture-id="{key}"]')
        if i==1:
            heard=start_after_click(page,game.locator("[data-recall-audio]"),term)
            ended(page,heard)
            count+=1
        if i==2:
            # The visual hint is separate from hearing the name.
            game.locator("[data-recall-picture-hint]").click()
            expect(game.locator(".recall-picture-cue")).to_contain_text(term)
            expect(game.locator(".shadow-question")).to_have_count(0)
            expect(game.locator(".recall-picture-cue")).to_be_in_viewport(ratio=1)
            for choice in choices.all():
                expect(choice).to_be_in_viewport(ratio=1)
        if automatic and i!=1:
            played=start_after_click(page,button,term)
            ended(page,played)
            count+=1
        else:
            button.click()
        expect(game.locator(".shadow-reveal")).to_be_visible()
        expect(game.locator(".recall-solved h3")).to_have_text(term)
        assert len(plays(page))==count
        expect(game.locator("[data-recall-next]")).to_be_in_viewport(ratio=1)
        game.locator("[data-recall-next]").click()
    if not automatic:
        page.set_viewport_size(original)
    expect(game.locator(".recall-picture-result")).to_have_text("한 번에 찾은 그림 1개 · 힌트로 찾은 그림 2개")
    expect(game.locator("[data-recall-retry]")).to_have_count(0)
    page.keyboard.press("Escape")
    expect(opening).to_be_focused()
    assert page.evaluate("studyCloudLocal.snapshot()")==before
    print("YOUNG_SHADOW_OK",automatic,"visual, name hint, color hint, score unchanged",flush=True)


def decode_bank(page):
    result = page.evaluate("""async () => {
      const terms=GradedVocab.deck('ko',0).map(e=>e.term);
      const required=[...new Set(terms.flatMap(term=>[term,...term]))];
      const missing=required.filter(key=>!window.youngClips?.[key]);
      const bad=[],ctx=new AudioContext();
      try {
        for(const key of required.filter(key=>!missing.includes(key))) {
          try {
            const src=youngClips[key];
            if(!src.startsWith('data:audio/')) throw Error('not an embedded audio clip');
            const bytes=Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),c=>c.charCodeAt(0));
            const clip=await ctx.decodeAudioData(bytes.buffer);
            if(!(clip.duration>0.05&&clip.duration<20&&clip.numberOfChannels>0))
              throw Error('invalid duration or channels');
            const samples=clip.getChannelData(0);
            if(!samples.some(sample=>Math.abs(sample)>0.0001)) throw Error('silent clip');
          } catch(error) {bad.push({key,error:String(error)});}
        }
      } finally {await ctx.close();}
      return {terms:terms.length,clips:required.length,missing,bad};
    }""")
    assert result["terms"] >= 110, result
    assert not result["missing"] and not result["bad"], result
    return result


def verify(browser, base):
    context = browser.new_context(viewport={"width": 390, "height": 844},
                                  reduced_motion="reduce")
    context.add_init_script(PROBE)
    page = context.new_page()
    page.set_default_timeout(7000)
    errors, connection_errors = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("requestfailed", lambda request: connection_errors.append(request.url)
            if "young-bank" in request.url else None)
    page.on("response", lambda response: connection_errors.append(
        f"{response.status} {response.url}")
        if "young-bank" in response.url and response.status >= 400 else None)
    parts = urlsplit(base)
    target = urlunsplit((parts.scheme, parts.netloc, parts.path or "/", "lang=ko", "lobby"))
    try:
        navigation = time.monotonic()
        page.goto(target, wait_until="domcontentloaded", timeout=30000)
        print("YOUNG_DOCUMENT_MS", round((time.monotonic()-navigation)*1000), flush=True)
        expect(page.locator("#desk-level")).to_have_value("0")
        # Keep the cold network load separate from the playback deadlines.
        started = time.monotonic()
        page.locator("#trial-round .primary").click()
        expect(page.locator(".graded-phase-teach")).to_be_visible(timeout=15000)
        print("YOUNG_CARD_OPEN_MS", round((time.monotonic()-started)*1000), flush=True)
        expect(page.locator(".graded-term h2")).to_have_text("사과")
        wait_until(page, "youngAudioProbe.spoken.length || youngAudioProbe.events.some(e=>e.type==='play')")
        assert not page.evaluate("youngAudioProbe.spoken"), ("First word used device TTS", connection_errors)
        automatic = plays(page)
        assert len(automatic) == 1 and automatic[0]["key"] == "사과", automatic
        ended(page, automatic[0])
        page.wait_for_timeout(400)
        assert len(plays(page)) == 1, "An example or syllable started without a learner action"
        assert page.evaluate("youngAudioProbe.spoken.length") == 0, "Automatic device TTS requested"

        # Only the complete library is needed for the decoding audit. The
        # automatic word above must already have played, with no TTS.
        wait_until(page, "!!window.youngClips", timeout=20)
        decoded = decode_bank(page)
        word = page.locator('.graded-term [data-graded="sound"]')
        picture = page.locator('button.graded-picture, .graded-picture[role="button"]')
        for target_button in (picture, word):
            expect(target_button).to_be_visible()
            assert target_button.bounding_box()["height"] >= 44
            played = start_after_click(page, target_button, "사과")
            ended(page, played)
        for index, sound in enumerate(("사", "과")):
            syllable = page.locator(f'[data-graded="syllable"][data-value="{index}"]')
            assert syllable.bounding_box()["height"] >= 44
            played = start_after_click(page, syllable, sound)
            expect(syllable).to_have_class(re.compile(r"\bis-playing\b"))
            ended(page, played)
            expect(syllable).not_to_have_class(re.compile(r"\bis-playing\b"))

        split = page.locator('[data-graded="split"]')
        first = start_after_click(page, split, "사")
        expect(page.locator('[data-graded="syllable"][data-value="0"]')).to_have_class(
            re.compile(r"\bis-playing\b"))
        ended(page, first)
        wait_until(page, "t=>youngAudioProbe.events.some(e=>e.type==='play'&&e.at>t&&e.key==='과')",
                   arg=first["at"])
        second = next(event for event in plays(page) if event["at"] > first["at"] and event["key"] == "과")
        first_end = next(event for event in events(page)
                         if event["type"] == "ended" and event["id"] == first["id"] and event["at"] >= first["at"])
        assert second["at"] - first_end["at"] >= 295, (first_end, second)
        expect(page.locator('[data-graded="syllable"][data-value="1"]')).to_have_class(
            re.compile(r"\bis-playing\b"))
        ended(page, second)
        expect(page.locator(".is-playing")).to_have_count(0)

        # A new sound cancels both the current clip and the pending second syllable.
        interrupted = start_after_click(page, split, "사")
        replacement = start_after_click(page, word, "사과")
        ended(page, replacement)
        page.wait_for_timeout(400)
        assert [event["key"] for event in plays(page) if event["at"] >= interrupted["at"]] == ["사", "사과"]
        assert page.evaluate("id=>youngAudioProbe.players.find(p=>p.__youngProbeId===id).paused",
                             interrupted["id"]), "Interrupted syllable kept playing"

        # Also cancel while the first syllable has ended but its 300ms timer is pending.
        interrupted = start_after_click(page, split, "사")
        ended(page, interrupted)
        replacement = start_after_click(page, word, "사과")
        ended(page, replacement)
        page.wait_for_timeout(400)
        assert [event["key"] for event in plays(page) if event["at"] >= interrupted["at"]] == ["사", "사과"], \
            "Changing sound during the split pause did not cancel the pending syllable"

        # A card change cancels the split queue; the next card may auto-read its own word.
        interrupted = start_after_click(page, split, "사")
        page.locator('[data-graded="next"]').click()
        expect(page.locator(".graded-term h2")).not_to_have_text("사과")
        wait_quiet(page)
        page.wait_for_timeout(400)
        assert all(event["key"] != "과" for event in plays(page)
                   if event["at"] > interrupted["at"]), "Old card's second syllable leaked"
        assert page.evaluate("id=>youngAudioProbe.players.find(p=>p.__youngProbeId===id).paused",
                             interrupted["id"])
        expect(page.locator(".is-playing")).to_have_count(0)

        auto = page.locator('[data-graded="auto"]')
        auto.click()
        expect(auto).to_have_attribute("aria-pressed", "false")
        # Opening a game must cancel the next scheduled sound, even if the
        # game itself is silent and won't start a replacement recording.
        first = start_after_click(page, split, "바")
        ended(page, first)
        page.locator("[data-recall]").click()
        expect(page.locator("dialog.recall-game[open]")).to_be_visible()
        page.wait_for_timeout(420)
        assert [e["key"] for e in plays(page) if e["at"] >= first["at"]] == ["바"]
        page.locator("[data-recall-close]").click()
        expect(page.locator("dialog.recall-game[open]")).to_have_count(0)
        before = len(plays(page))
        page.locator('[data-graded="next"]').click()
        page.wait_for_timeout(500)
        assert len(plays(page)) == before, "Auto-read off still started a word"
        term = page.locator(".graded-term h2").text_content()
        manual = start_after_click(page, page.locator('.graded-term [data-graded="sound"]'), term)
        ended(page, manual)

        # The only allowed speech request is an explicit example click; it stays muted.
        assert page.evaluate("youngAudioProbe.spoken.length") == 0, "A word or syllable fell back to device TTS"
        before = page.evaluate("youngAudioProbe.spoken.length + youngAudioProbe.events.filter(e=>e.type==='play').length")
        page.locator('[data-graded="example"]').click()
        wait_until(page, "n=>youngAudioProbe.spoken.length+youngAudioProbe.events.filter(e=>e.type==='play').length>n",
                   arg=before)
        assert page.evaluate("youngAudioProbe.spoken.at(-1)?.text") == page.locator(".graded-example p").first.text_content()
        # No automatic speech on the result page. Each image replays only its own clip.
        page.locator('[data-graded="next"]').click()
        for _ in range(3):
            expect(page.locator(".graded-phase-ask")).to_be_visible()
            answer=page.evaluate("""()=>{const p=studyCloudLocal.snapshot().profiles[0];
              return GradedVocab.entryFor(GradedVocab.current(p,"ko")).id}""")
            option=page.locator(f'[data-graded="answer"][data-value="{answer}"]')
            expect(option).to_be_disabled()
            played=start_after_click(page,page.locator(".young-replay"),answer.split("/",1)[1])
            expect(option).to_be_enabled()
            ended(page,played)
            option.click()
            page.locator('[data-graded="next"]').click()
        expect(page.locator(".young-result")).to_be_visible()
        snapshot=page.evaluate("studyCloudLocal.snapshot()")
        for idx, word in enumerate(["사과","바나나","포도"]):
            item=page.locator(".picture-replay button").nth(idx)
            expect(item).to_have_attribute("aria-label",word+" 다시 듣기")
            played=start_after_click(page,item,word)
            ended(page,played)
        assert page.evaluate("studyCloudLocal.snapshot()")==snapshot
        assert page.evaluate("youngAudioProbe.spoken.length")==1
        shadow_round(page,False)
        # From the result, the optional picnic uses the same single-word clips
        # and leaves the user's automatic-reading preference untouched.
        page.locator('.round-play [data-mini="picnic"]').click()
        for word in ("사과","바나나","포도"):
            expect(page.locator(".picnic-learn-card strong")).to_have_text(word)
            clip = start_after_click(page, page.locator('[data-picnic-action="learn-sound"]'), word)
            ended(page, clip)
            page.locator('[data-picnic-action="learn-next"]').click()
        expect(page.locator(".picnic-choice")).to_have_count(3)
        page.locator("[data-mini-close]").click()
        wait_quiet(page)
        assert page.evaluate("studyCloudLocal.snapshot()")==snapshot
        assert page.evaluate("youngAudioProbe.spoken.length")==1
        assert not [event for event in events(page) if event["type"] == "error"], events(page)
        # This fixture is the just-completed guest session in an empty context.
        # Only its automatic playback preference changes between the two checks.
        assert page.evaluate("studyCloudLocal.ownerKey()===''")
        page.once("dialog",lambda d:d.accept() if d.type=="confirm" and
                  d.message.startswith("이 기기의 진도를") else d.dismiss())
        result=page.evaluate("""async () => {
            const data=studyCloudLocal.snapshot();
            data.profiles[0].gradedVocab.readAloud=true;
            const {ok,reason}=await studyCloudLocal.restore(data);
            return {ok,reason};
        }""")
        assert result["ok"],result
        page.reload(wait_until="domcontentloaded")
        expect(page.locator(".young-result [data-shadow]")).to_be_visible()
        shadow_round(page,True)
        assert not page.evaluate("youngAudioProbe.spoken.length")
        assert not [event for event in events(page) if event["type"] == "error"], events(page)
        assert not connection_errors, connection_errors
        assert not errors, errors
        print(f"YOUNG_AUDIO_OK {base} {decoded['terms']} words; {decoded['clips']} decoded clips; "
              "automatic word only; manual word/syllables; split gap; cancellation; auto-off replay; picnic", flush=True)
    finally:
        context.close()


def first_picnic(browser, base):
    # The introductory game uses only Korean picture words. Neither the
    # foreign-language extension nor the full voice library is required.
    with browser.new_context(service_workers="block", viewport={"width":320,"height":568}) as ctx:
        ctx.add_init_script(PROBE)
        page = ctx.new_page()
        blocked = []
        def unavailable(route):
            blocked.append(route.request.url.rsplit("/",1)[1])
            route.fulfill(status=503)
        for resource in ("graded-ref-ko.js", "young-bank.js"):
            page.route("**/"+resource, unavailable)
        page.goto(base+"?lang=ko")
        page.locator(".desk-start [data-mini=picnic]").click()
        expect(page.locator(".picnic-learn-card strong, .mini-content [role=alert]")).to_have_text("사과")
        wait_until(page, "youngAudioProbe.spoken.length || youngAudioProbe.events.some(e=>e.type==='play')")
        assert not page.evaluate("youngAudioProbe.spoken")
        assert [event["key"] for event in plays(page)] == ["사과"]
        ended(page, plays(page)[0])
        assert blocked == ["young-bank.js"], blocked
        page.locator("[data-mini-close]").click()
        assert page.evaluate("studyCloudLocal.snapshot().profiles[0].answered===0")
        print("YOUNG_PICNIC_OK first apple without extension or full library", flush=True)


def delayed_library(browser, base):
    # Withhold the full library through all three first words. Restore it
    # during replay to catch a duplicate or interrupted clip.
    with browser.new_context(service_workers="block", viewport={"width":320,"height":568}) as ctx:
        ctx.add_init_script(PROBE)
        page = ctx.new_page()
        held = []
        page.route("**/young-bank.js", lambda route: held.append(route))
        page.goto(base + "?lang=ko")
        assert not page.evaluate("!!window.youngStarterClips")
        page.locator("#trial-round .primary").click()
        for pos, word in enumerate(("사과","바나나","포도")):
            if pos:
                page.locator('[data-graded="next"]').click()
            expect(page.locator(".graded-term h2")).to_have_text(word, timeout=6500)
            wait_until(page, "youngAudioProbe.spoken.length || youngAudioProbe.events.some(e=>e.type==='play')")
            assert not page.evaluate("youngAudioProbe.spoken"), ("Unexpected device TTS",word)
            wait_until(page, "word=>youngAudioProbe.events.some(e=>e.type==='play'&&e.key===word)",arg=word)
            if pos==0:
                ready=page.evaluate("""performance.getEntriesByType('resource')
                  .find(r=>r.name.endsWith('/graded-ko.js')).responseEnd""")
                print("YOUNG_CORE_TO_PLAY_MS", round(plays(page)[0]["at"]-ready),flush=True)
            ended(page, plays(page)[-1])
            assert not page.evaluate("!!window.youngClips")
            for i, letter in enumerate(word):
                tile = page.locator(f'[data-graded="syllable"][data-value="{i}"]')
                ended(page, start_after_click(page, tile, letter))
        expected = ["사과","사","과","바나나","바","나","나","포도","포","도"]
        assert [e["key"] for e in plays(page)] == expected
        assert len(held)==1
        manual = start_after_click(page, page.locator('.graded-term [data-graded="sound"]'), "포도")
        held[0].fulfill(path=ROOT/"site/young-bank.js", content_type="application/javascript")
        wait_until(page, "!!window.youngClips")
        ended(page,manual)
        assert page.evaluate("""Object.keys(youngStarterClips).length===9 &&
            Object.keys(youngClips).length===212 &&
            Object.entries(youngStarterClips).every(([key,src])=>youngClips[key]===src)""")
        assert [e["key"] for e in plays(page)] == expected+["포도"]
        assert not page.evaluate("youngAudioProbe.spoken")
        print("YOUNG_STARTER_OK three words and syllables, same 9 clips, no duplicate on arrival",flush=True)


def fallback(browser, base):
    # Simulate an older core catalog without any starter recordings and
    # withhold the optional library. A missing clip must retain device TTS.
    with browser.new_context(service_workers="block") as ctx:
        ctx.add_init_script(PROBE)
        page = ctx.new_page()
        held = []
        page.route("**/young-bank.js", lambda route: held.append(route))
        page.goto(base + "?lang=ko#lobby")
        page.evaluate("async()=>{await GradedVocab.loadCore('ko'); delete window.youngStarterClips}")
        page.locator("#trial-round .primary").click()
        expect(page.locator(".graded-term h2")).to_have_text("사과", timeout=6500)
        assert held, "The test must intercept the audio download"
        wait_until(page, "youngAudioProbe.spoken.length>0")
        assert page.evaluate("youngAudioProbe.spoken.map(e=>e.text)") == ["사과"]
        held[0].abort()
        page.locator("[data-graded=split]").click()
        wait_until(page, "youngAudioProbe.spoken.length===3")
        assert page.evaluate("youngAudioProbe.spoken.map(e=>e.text)") == ["사과","사","과"]
        print("YOUNG_AUDIO_FALLBACK_OK delayed download, TTS word and split", flush=True)


def media_only(browser, base):
    """An HTTP MP3 can play even when a browser cannot decode inline media."""
    ctx = browser.new_context(viewport={"width": 320, "height": 568}, has_touch=True,
                              is_mobile=True, service_workers="block", reduced_motion="reduce")
    try:
        ctx.add_init_script(PROBE)
        ctx.add_init_script("""for(const key of ['AudioContext','webkitAudioContext']) {
          Object.defineProperty(window,key,{value:undefined,configurable:true});
        }""")
        page = ctx.new_page()
        requested = []
        page.on("request", lambda request: requested.append(urlsplit(request.url).path)
                if "/picture-audio/" in request.url else None)
        page.goto(base+"?lang=ko", wait_until="domcontentloaded", timeout=60000)
        expect(page.locator("#trial-round .primary")).to_be_visible()
        assert not requested
        page.locator("#trial-round .primary").tap()
        expect(page.locator(".graded-term h2")).to_have_text("사과", timeout=15000)
        wait_until(page, "youngAudioProbe.players[0]?.ended", timeout=10)
        assert requested == ["/picture-audio/ko-c0ac-acfc.mp3"], requested
        assert not page.evaluate("youngAudioProbe.spoken.length")
        wait_until(page, "!!window.youngClips", timeout=20)

        # Collect the actual links for every syllable and postcard. Compare
        # the hosted payloads with the reviewed originals, not only the names.
        found = page.evaluate("""() => {
          const files=Object.entries(youngClips).map(([k])=>["ko|"+k,hangulAudio.youngClip(k)]);
          for(const card of PostcardDeck.cards)for(const item of card.items)
            for(const lang of ["en","ja","ko"]){
              const url=PostcardAudio.clip(lang,item);
              const spoken=lang==="ja"?item.ja.reading:item[lang].term;
              if(new URL(url,location.href).pathname.startsWith("/picture-audio/"))
                files.push([lang+"|"+spoken,url]);
            }
          return files;
        }""")
        source = ROOT / "tools/data"
        original = {"ko|"+p.stem: p for p in (source/"young-audio").glob("*.mp3")}
        metadata = json.loads((source/"postcard-voices.json").read_text("utf8"))
        original.update({k: ROOT/v["path"] for k,v in metadata["clips"].items() if v["kind"]=="generated"})
        assert len(original) == 256
        assert {k for k,_ in found} == original.keys(), set(original).difference(k for k,_ in found)
        for key, url in found:
            path = urlsplit(url)
            assert path.netloc == urlsplit(base).netloc and re.fullmatch(r"/picture-audio/(?:ko|en|ja)-[0-9a-f-]+\.mp3", path.path), path
            assert (ROOT/"site"/path.path[1:]).read_bytes() == original[key].read_bytes(), key
        print("PICTURE_MEDIA_OK", len(original), "matching MP3s, one request for the first word, no TTS")
    finally:
        ctx.close()


def main():
    with serving() as local, sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=BROWSER_CHANNEL, timeout=30000)
        try:
            for base in sys.argv[1:] or [local]:
                verify(browser, base)
            if len(sys.argv)==1:
                media_only(browser, local)
                first_picnic(browser, local)
                delayed_library(browser, local)
                fallback(browser, local)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
