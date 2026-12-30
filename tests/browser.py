"""End-to-end checks in a disposable browser profile. No personal browser data is opened."""
import errno
import os
import secrets
import socket
import time
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import re
from playwright.sync_api import sync_playwright, expect

CHANNEL = os.getenv("MALSSI_BROWSER_CHANNEL", "msedge")
BROWSER_CHANNEL = None if CHANNEL == "headless-shell" else CHANNEL
ROOT = Path(__file__).resolve().parents[1]
KEY = 'malssi-garden-v2'

class StudyServer(ThreadingHTTPServer):
    """Keep QA on its own port even if another local app is already listening."""
    allow_reuse_address = False
    # HTTP/1.0 opens fresh connections for the page's parallel styles and scripts.
    # Keep pending connections in the kernel until the test runner can accept them.
    request_queue_size = 64

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

class QuietHandler(SimpleHTTPRequestHandler):
    header_lines=(ROOT/"site"/"_headers").read_text(encoding="utf8").splitlines()
    def end_headers(self):
        active=False
        for line in self.header_lines:
            if line.startswith("/"):
                active=line in ("/*",self.path.partition("?")[0])
            elif active and line.startswith("  "):
                key, value = line.strip().split(": ",1)
                self.send_header(key,value)
        super().end_headers()
    def log_message(self, *args): pass
    def copyfile(self, source, outputfile):
        # A page closing or switching clips may cancel an active media fetch.
        # Only ignore peer disconnects while streaming the response.
        try:
            super().copyfile(source, outputfile)
        except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
            self.close_connection = True
    def send_error(self, code, message=None, explain=None):
        # This static server has no /api/account. A closed tab may also
        # disconnect while Python is writing the normal 404 response.
        try:
            super().send_error(code,message,explain)
        except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
            self.close_connection = True
    def do_GET(self):
        if self.path == '/index.html':
            self.send_response(307)
            self.send_header('Location','/')
            self.end_headers()
        else:
            super().do_GET()
@contextmanager
def serving():
    # Some Windows ephemeral ranges include browser-blocked ports (e.g. 6669).
    # Bind the server directly, avoiding a check-then-bind race across QA workers.
    handler=partial(QuietHandler,directory=ROOT/'site')
    for _ in range(24):
        try:
            srv=StudyServer(('127.0.0.1',20000+secrets.randbelow(20000)),handler)
            break
        except OSError as error:
            if error.errno not in (errno.EADDRINUSE,errno.EACCES):
                raise
    else:
        raise RuntimeError("Unable to bind the local study test server")
    worker=Thread(target=srv.serve_forever,daemon=True)
    worker.start()
    try: yield 'http://127.0.0.1:'+str(srv.server_port)+'/'
    finally:
        srv.shutdown()
        srv.server_close()
        worker.join(5)
def wait_until(page, expression, *, arg=None, timeout=15):
    """Poll through Playwright without in-page eval under the production CSP."""
    deadline=time.monotonic()+timeout
    while not page.evaluate(expression,arg):
        if time.monotonic()>=deadline:
            raise AssertionError("Timed out waiting for "+expression)
        page.wait_for_timeout(50)

def check_listening_covers(page):
    """Check the pixels can load, including in the self-contained edition."""
    covers = page.evaluate("""async () => {
      const nodes=[...document.querySelectorAll('.ear-story .ear-illus')];
      const images=new Map();
      const cards=await Promise.all(nodes.map(async el=>{
        const s=getComputedStyle(el,'::before');
        const src=s.backgroundImage.slice(5,-2);
        if(!src) throw Error("Missing scene image");
        const img=new Image();
        img.src=src;
        await img.decode();
        if(!images.has(src)) images.set(src,images.size);
        const cell=images.get(src)+'|'+s.backgroundPosition;
        return [cell, img.naturalWidth, img.naturalHeight, el.getBoundingClientRect().width];
      }));
      return cards;
    }""")
    assert len(covers)==3 and len({row[0] for row in covers})==3, covers
    assert all(width>=300 and height>=300 and box>=46 for _,width,height,box in covers), covers


def verify_korean_picture_clip(page, player, word, *, no_web_audio):
    """Require the exact word, MP3 bytes and playback state in both editions."""
    audio = page.evaluate_handle(player)
    try:
        ended, error, matched = audio.evaluate("""async (a, [word, noWebAudio]) => {
          if (noWebAudio && (window.AudioContext || window.webkitAudioContext))
            throw new Error('Expected a browser without Web Audio');
          const data=window.youngClips?.[word] || window.youngStarterClips?.[word];
          let matches=Boolean(data) && a.src===data;
          if (noWebAudio && /^https?:$/.test(location.protocol)) {
            const slug=Array.from(word,c=>c.codePointAt(0).toString(16)).join('-');
            const url=new URL('picture-audio/ko-'+slug+'.mp3',location.href);
            const response=await fetch(url);
            const bytes=new Uint8Array(await response.arrayBuffer());
            let binary='';
            for (let i=0;i<bytes.length;i+=8192)
              binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
            matches=a.src===url.href && response.ok && bytes.length>0 &&
              btoa(binary)===data?.split(',')[1];
          }
          return [a.ended && a.currentTime>0,a.error?.code,matches];
        }""", [word, no_web_audio])
    finally:
        audio.dispose()
    assert matched, (word, error)
    return ended, error


def choose_language(page, lang, *, enter=False):
    tab=page.locator(f'.desk-tabs [data-lang="{lang}"]')
    tab.click()
    expect(tab).to_have_attribute("aria-pressed","true")
    expect(page.locator(".desk-room")).to_contain_text({"ko":"한글","en":"영어","ja":"일본어"}[lang])
    if enter:
        page.locator(".desk-room").click()

def show_reading_contrast(p, url, on_keyboard=None):
    """Set a single Japanese card due in a new anonymous test profile."""
    p.goto(url+"?lang=ja")
    f=p.locator
    expect(f("#desk-level")).to_be_enabled()
    p.evaluate("""async ()=>{
      const db=studyCloudLocal.snapshot(), profile=db.profiles[0], g=GradedVocab;
      if(db.profiles.length!==1 || profile.studyLang!=="ja" || studyCloudLocal.ownerKey())
        throw Error("Expected a fresh anonymous profile");
      await g.load("ja");
      const entry=g.getEntry("ja/一日");
      g.select(profile,"ja",+entry.band.slice(2));
      profile.gradedVocab.cards[entry.id]=[1, Date.now()-1000];
      if(!(await studyCloudLocal.restore(db)).ok)throw Error("Cannot stage reading exercise");
    }""")
    p.reload()
    f(".quick-study [data-graded=due]").tap()
    expect(f(".graded-panel .graded-clue")).to_have_text("一日")
    expect(f(".graded-panel")).not_to_contain_text("ついたち")
    field=f("#graded-input")
    expect(f(".kana-pad")).to_have_count(0)
    field.fill("tsuitachi")
    f('[data-action="convertRomaji"]').tap()
    expect(field).to_have_value("ついたち")
    expect(f(".graded-feedback")).to_have_count(0)
    field.fill("")
    f("[data-kana-open]").tap()
    expect(f("dialog.kana-board[open]")).to_be_visible()
    expect(f("#kana-prompt")).to_contain_text("一日")
    expect(f("[data-kana-send]")).to_be_disabled()
    # Every model reading and accepted variant must be enterable without
    # installing another mobile keyboard. Katakana has a hiragana equivalent.
    count,missing=p.evaluate("""async ()=>{
      const keys=new Set(Array.from(document.querySelectorAll(".kana-pad [data-kana]"),b=>b.dataset.kana));
      const g=GradedVocab, missing=new Set();
      await g.load("ja");
      const words=g.labels.ja.flatMap((_,i)=>g.deck("ja",i));
      for(const e of words){
        for(const sound of [e.reading,...JapaneseAnswers.others(e)]){
          for(const c of g.matchReadingScript(sound||"","あ"))
            if(!keys.has(c))missing.add(c);
        }
      }
      return [words.length,[...missing]];
    }""")
    assert count==11581 and not missing,(count,missing)
    for i,c in enumerate("いちにち"):
        f(f'[data-kana="{c}"]').tap()
        expect(field).to_have_value("いちにち"[:i+1])
    expect(f(".kana-board output")).to_have_text("いちにち")
    if on_keyboard:
        on_keyboard(p)
    f("[data-kana-send]").tap()
    expect(f("dialog.kana-board")).to_have_count(0)
    expect(f(".reading-contrast .jp-audio")).to_have_text(["ついたち","いちにち"])


def main():
    with serving() as base, sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        ctx=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
        page=ctx.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda dialog:dialog.accept())
        page.set_default_timeout(4500)
        page.set_default_navigation_timeout(45000)
        page.goto(base)
        choose_language(page,"en",enter=True)
        def action(name):return page.locator(f'[data-action="{name}"]:visible').first
        def go(name):page.locator(f'[data-go="{name}"]:visible').first.click()
        def state():return page.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',KEY)
        def active():
            db=state()
            ident=page.evaluate("sessionStorage.getItem('malssi-active-profile')") or db.get('active')
            return next((p for p in db['profiles'] if p['id']==ident),db['profiles'][0])
        def correct_idx():
            return page.evaluate("""() => {const d=JSON.parse(localStorage.getItem('malssi-garden-v2'));const p=d.profiles.find(p=>p.id===(sessionStorage.getItem('malssi-active-profile')||d.active))||d.profiles[0];const r=p.run,q=window.MALSSI_COURSES.flatMap(c=>c.levels.flatMap(l=>l.items)).find(q=>q.id===r.queue[r.position]);return r.options.indexOf(q.options[0]);}""")
        def choice(ok=True):
            expect(page.locator('[data-answer]').first).to_be_enabled()
            k=correct_idx()
            page.locator('[data-answer]').nth(k if ok else (k+1)%4).click()
            expect(action('next')).to_be_visible()
        def preview_answer(ok=False, correct=None):
            expect(page.locator('[data-begin-answer]')).to_have_count(0)
            action('start').click()
            options=page.locator('[data-answer]:visible')
            expect(options).to_have_count(4)
            expect(page.locator('[data-action="start"]:visible')).to_have_count(0)
            if correct is None:
                correct=page.evaluate('MALSSI_COURSES[0].levels[0].items[0].options[0]')
            labels=options.all_inner_texts()
            matching=[i for i,label in enumerate(labels) if label.strip().endswith(correct)]
            assert len(matching)==1,(correct,labels)
            index=matching[0] if ok else (matching[0]+1)%4
            submitted=int(options.nth(index).get_attribute('data-answer'))
            options.nth(index).click()
            expect(action('next')).to_be_visible()
            assert active()['run']['grade']['index']==submitted
            assert active()['run']['grade']['correct'] is ok
        def finish():
            action('finishRun').click()
            wait_until(page, "location.hash==='#result'")
            assert active()['run'] is None
        def start_selected(course,level):
            go('home')
            if page.locator('[data-begin-answer]:visible').count():
                answer=page.evaluate('(v)=>MALSSI_COURSES.find(c=>c.id===v.course).levels[v.level].items[0].options[0]',{'course':course,'level':level})
                preview_answer(True,answer)
                action('next').click()
            elif action('resume').is_visible():action('resume').click()
            else:action('start').click()
        def choose_course(course, level):
            go('courses')
            lang='ja' if course in ['japanese','jlpt'] else 'en'
            language=page.locator(f'[data-lang="{lang}"]')
            if language.get_attribute('aria-pressed')!='true':
                language.click()
                expect(language).to_have_attribute('aria-pressed','true')
            selector=f'[data-course="{course}"][data-level="{level}"]'
            item=page.locator(selector).first
            if not item.is_visible():
                parent=item.locator('xpath=ancestor::details[1]')
                if parent.count(): parent.locator('summary').click()
            item.click()
            expect(page.locator('main h1')).to_be_visible()
        expect(page.locator('[data-duration],.exam-timer,#exam-timer')).to_have_count(0)
        preview_answer(False)
        assert active()['answered']==1
        first_correct=page.evaluate('MALSSI_COURSES[0].levels[0].items[0].options[0]')
        first_explain=page.evaluate('MALSSI_COURSES[0].levels[0].items[0].lessonHelp.feedback')
        expect(page.locator('.answer-feedback')).to_contain_text(first_correct)
        expect(page.locator('.answer-feedback')).to_contain_text(first_explain)
        r=active()['run']
        go('home')
        expect(action('resume')).to_contain_text('해설')
        expect(page.locator('main h1')).not_to_have_text('인사하고 이름 말하기')
        action('resume').click()
        expect(page.locator('.answer-feedback')).to_be_visible()
        page.reload()
        expect(action('next')).to_be_visible()
        assert r==active()['run']
        action('next').click()
        choice()
        assert active()['answered']==2
        action('next').click()
        expect(page.locator('[data-answer]').first).to_be_enabled()
        assert active()['run']['grade'] is None
        finish()
        assert active()['sessions']==1 and active()['result']['score']==1
        assert active()['result']['length']==2
        expect(page.locator('.round-heading')).to_contain_text('2문제 중 1개를 맞혔어요')
        expect(page.locator('.round-receipt details')).to_have_count(2)
        expect(page.locator('.round-receipt details[open]')).to_have_count(1)
        note=page.locator(".corrections")
        expect(note.locator("article")).to_have_count(1)
        expect(note.locator("dd").last).to_have_text(first_correct)
        expect(note.locator("dd").first).not_to_have_text(first_correct)
        original=active()
        note.locator("input").uncheck()
        expect(note.locator("[data-redo=start]")).to_be_disabled()
        note.locator("input").check()
        note.locator("[data-redo=start]").click()
        note.get_by_role("button",name=first_correct,exact=True).click()
        expect(note.locator("[role=status]")).to_contain_text("맞혔어요")
        note.locator("[data-redo=next]").click()
        assert active()==original
        go('records')
        shown=page.locator('.record-stats strong').all_inner_texts()
        assert [int(re.search(r'\d+',v).group()) for v in shown[:3]]==[1,2,50],shown
        expect(page.locator('.record-week .study-week')).to_be_visible()
        expect(page.locator('.sound-record')).to_have_count(0)
        go('review')
        assert first_correct not in page.locator('main').inner_text()
        action('review').click()
        expect(page.locator('[data-answer]').first).to_be_visible()
        assert active()['run']['mode']=='review'
        choice(); finish()
        expect(page.locator('main h1')).to_be_visible()
        assert active()['sessions']==2 and active()['result']['length']==1
        print('preview wrong answer, explanation, refresh, early finish, graded-only result, due review passed')
        go('settings')
        with page.expect_download() as d: action('export').click()
        backup=Path(d.value.path()).read_bytes()
        before=active()
        expect(page.locator('[name="profile-name"],[data-profile]')).to_have_count(0)
        inp=page.locator('input[type=file]')
        inp.set_input_files({'name':'broken.json','mimeType':'application/json','buffer':b'{"version":2}'})
        expect(page.locator('[role=status]').last).to_contain_text('백업')
        assert active()==before
        ctx.close()
        ctx=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda dialog:dialog.accept())
        page.goto(base+'#settings')
        assert active()['answered']==0
        page.locator('input[type=file]').set_input_files({'name':'good.json','mimeType':'application/json','buffer':backup})
        wait_until(page, """id => {
          const db=JSON.parse(localStorage.getItem('malssi-garden-v2'));
          return db.active===id && db.profiles.find(p=>p.id===id)?.answered>0;
        }""",arg=before['id'])
        page.reload()
        assert active()['answered']==before['answered'] and active()['cards']==before['cards']
        print('personal settings, exported snapshot, invalid/valid import passed')
        choose_course('vocab',0)
        start_selected('vocab',0)
        for _ in range(20):
            page.wait_for_selector('[data-action="continueLearning"], [data-answer]:enabled, #response-draft')
            if action('continueLearning').is_visible():
                action('continueLearning').click()
            expect(page.locator('[data-answer]:enabled, #response-draft').first).to_be_visible()
            if page.locator('#response-draft').count():break
            choice();action('next').click()
        input_box=page.locator('#response-draft')
        input_box.fill('  BOOK  ')
        input_box.press('Enter')
        expect(action('next')).to_be_visible()
        assert active()['run']['grade']['correct']
        action('next').click()
        page.wait_for_selector('[data-action="continueLearning"], [data-action="unknownType"]:visible')
        if action('continueLearning').is_visible():
            action('continueLearning').click()
        expect(action('unknownType')).to_be_visible()
        action('unknownType').click()
        expect(page.locator('.answer-feedback')).to_contain_text('정답')
        assert active()['run']['grade']['correct'] is False
        saved_run=active()['run']
        go('home')
        expect(page.locator('[data-begin-answer]:visible')).to_have_count(0)
        action('resume').click()
        expect(action('next')).to_be_visible()
        assert active()['run']==saved_run
        answered=active()['answered']
        go('review')
        card=page.locator('[data-review-id="word-water-recall"]')
        expect(card.locator("summary")).to_contain_text('___')
        expect(card.locator('[data-review-answer]')).to_be_hidden()
        card.locator("summary").click()
        expect(card.locator('[data-review-answer]')).to_contain_text('water')
        action('finishAndReview').click()
        expect(action('unknownType')).to_be_visible()
        assert active()['run']['mode']=='review' and active()['answered']==answered
        page.locator('#response-draft').fill('water')
        page.locator('#response-draft').press('Enter')
        expect(action('next')).to_be_visible()
        finish()
        choose_course('jlpt',4)
        go('home')
        action('exam').click()
        choice(False)
        assert not page.locator('.answer-option.correct,.answer-option.incorrect').count()
        expect(page.locator('.answer-feedback')).to_contain_text('답을 기록')
        expect(page.locator('[data-duration],.exam-timer,#exam-timer')).to_have_count(0)
        exam_run=active()['run']
        assert not exam_run.get('deadline')
        page.clock.install()
        page.clock.fast_forward(61*60*1000)
        assert active()['run']==exam_run and page.evaluate('location.hash')!='#result'
        action('next').click()
        expect(action('next')).to_be_hidden()
        assert active()['run']['grade'] is None
        finish()
        assert active()['result']['length']==1 and active()['result']['score']==0
        assert not active()['result'].get('expired')
        print('word recall, saved session, highest JLPT level, unlimited practice, graded-only exam result passed')
        for width in [320,390,768,1280]:
            page.set_viewport_size({'width':width,'height':844})
            for screen in ['home','courses','review','records','settings']:
                page.goto(base+'#'+screen)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,screen)
        go('home')
        original_theme=page.locator('html').get_attribute('data-theme')
        action('theme').click()
        assert page.locator('html').get_attribute('data-theme')!=original_theme
        action('theme').click()
        assert page.locator('html').get_attribute('data-theme')==original_theme
        page.set_viewport_size({'width':390,'height':844})
        page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
        page.reload()
        wait_until(page, 'navigator.serviceWorker.controller!==null')
        ctx.set_offline(True);page.reload()
        if page.locator('[data-begin-answer]:visible').count():
            page.locator('[data-begin-answer]:visible').first.click()
            expect(action('next')).to_be_visible()
        else:
            action('start').click()
            expect(page.locator('main.page-quiz')).to_be_visible()
        assert active()['run'] is not None
        expect(page.locator('main h1')).to_be_visible()
        ctx.set_offline(False)
        print('20 responsive layouts at 320-1280px, alternate theme, offline reload and answering passed')
        ctx.close()
        ctx=browser.new_context()
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda dialog:dialog.accept())
        page.add_init_script("localStorage.getItem('malssi-garden-v1')||localStorage.setItem('malssi-garden-v1',JSON.stringify({id:0,users:[{name:'이전 가족',c:0,m:10,xp:65,days:['2026-1-1'],cards:{'0-0':1},run:{c:0,queue:[0,1,2],i:1,score:1,pick:null}}]}))")
        page.goto((ROOT/'열매스터디.html').as_uri())
        if page.locator('.desk-tabs [data-lang="en"]').is_visible():
            choose_language(page,"en",enter=True)
        expect(page.locator('[data-action=resume]:visible').first).to_be_visible()
        page.locator('[data-action=resume]:visible').first.click()
        assert state()['profiles'][0]['xp']==65 and active()['run']['position']==1
        assert page.locator('[data-answer]').count()==4
        ctx.close()
        ctx=browser.new_context()
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda dialog:dialog.accept())
        page.add_init_script("localStorage.setItem('malssi-garden-v2','invalid')")
        page.goto(base)
        expect(page.locator('[role=status]').last).to_contain_text('저장')
        assert page.evaluate("localStorage.getItem('malssi-garden-v2')")== 'invalid'
        ctx.close();browser.close()
        assert not errors,errors
    print('portable edition, legacy migration, preserved corrupt original passed')
    print('BROWSER_OK')
if __name__=='__main__':main()

