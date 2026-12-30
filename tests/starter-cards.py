"""Anonymous phone regressions for starter flash cards, recordings and reading hints."""
import argparse
from datetime import datetime, timedelta, timezone
from time import perf_counter
from urllib.parse import urlsplit

from browser import BROWSER_CHANNEL, expect, serving, sync_playwright, wait_until


START = datetime(2026, 12, 16, 2, tzinfo=timezone.utc)
PROBE = """window.starterMedia=[];window.failStarterSound=false;
  const starterPlay=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){
    this.muted=true;starterMedia.push(this);
    return failStarterSound?Promise.reject(Error('deliberately unavailable')):starterPlay.call(this);
  };
  for(const key of ['speechSynthesis','AudioContext','webkitAudioContext'])
    Object.defineProperty(window,key,{value:undefined,configurable:true});"""


def visible(page, selector):
    target = page.locator(selector)
    expect(target).to_be_visible()
    assert target.evaluate("""el=>{
      const r=el.getBoundingClientRect(),nav=document.querySelector('.mobile-nav');
      const mast=document.querySelector('.masthead');
      const shown=e=>e && e.getClientRects().length && getComputedStyle(e).visibility!=='hidden';
      const top=shown(mast)?Math.max(0,mast.getBoundingClientRect().bottom):0;
      const bottom=shown(nav)?Math.min(innerHeight,nav.getBoundingClientRect().top):innerHeight;
      return r.width>0 && r.height>0 && r.top>=top-1 && r.bottom<=bottom+1 &&
        r.left>=0 && r.right<=innerWidth+1 &&
        el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }"""), (selector, target.bounding_box(), page.viewport_size)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')


def score(page):
    return page.evaluate("""()=>{
      const {answered,correct,xp,gradedVocab,cards,result}=studyCloudLocal.snapshot().profiles[0];
      return {answered,correct,xp,gradedVocab,cards,result};
    }""")


def settled(page):
    wait_until(page, "!document.querySelector('.flash-room[aria-busy=true]') && "
               "sessionStorage.getItem('malssi-flash-pending')===null")


def tap(page, action):
    settled(page)
    page.locator(f'[data-flash={action}]').tap()


def front(page, reading=False):
    for selector in ['.flash-sheet>h2', '[data-flash=say]', '[data-flash=flip]']:
        visible(page, selector)
    if reading:
        visible(page, '[data-flash=reading]')
    expect(page.locator('.flash-answer')).to_have_count(0)


def back(page):
    for selector in ['[data-flash=say]', '.flash-answer', '[data-flash=again]', '[data-flash=know]']:
        visible(page, selector)


def korean(page, webkit):
    unsupported = 0
    term = page.locator('.flash-sheet>h2')
    for pos in range(5):
        settled(page)
        expect(term).to_be_visible()
        word = term.inner_text()
        front(page)
        expect(page.locator('.flash-sheet .picnic-picture')).to_have_count(0)
        if pos == 0:
            # On a flipped card the original player must still own the tap.
            page.evaluate("""()=>{window.lateCalls=0;const play=hangulAudio.play;
              hangulAudio.play=(button,lang,word,opts)=>{
                lateCalls++;window.failLate=()=>{hangulAudio.play=play;opts.failed()};return true;
              };
            }""")
            tap(page, 'say')
            tap(page, 'flip')
            expect(page.locator('[data-flash=say]')).to_have_attribute('aria-busy', 'true')
            tap(page, 'say')
            assert page.evaluate('lateCalls') == 1
            page.evaluate('failLate()')
            expect(page.locator('.flash-audio-note')).to_contain_text('소리가 안 나요')
            visible(page, '.flash-audio-note')
            back(page)
            page.reload()
            expect(term).to_have_text('사과')
            front(page)
        if pos < 3:
            assert word == ('사과', '바나나', '포도')[pos]
            count = page.evaluate('starterMedia.length')
            tap(page, 'say')
            wait_until(page, "n=>starterMedia.length>n && "
                       "(starterMedia.at(-1).ended || starterMedia.at(-1).error!==null)", arg=count)
            # With both Web Audio and speech synthesis disabled, a hosted
            # lesson must use the MP3 for this word. Verify its actual bytes
            # against the embedded copy as well as the resource location.
            played, code, matches = page.evaluate("""async word=>{
              const a=starterMedia.at(-1), data=youngStarterClips[word];
              const served=location.protocol==='https:' || location.protocol==='http:';
              let matches=a.src===data;
              if(served){
                const slug=Array.from(word,c=>c.codePointAt(0).toString(16)).join('-');
                const url=new URL('picture-audio/ko-'+slug+'.mp3',location.href);
                const response=await fetch(url);
                const bytes=new Uint8Array(await response.arrayBuffer());
                matches=a.src===url.href && response.ok && bytes.length>0 &&
                  btoa(String.fromCharCode(...bytes))===data.split(',')[1];
              }
              return [a.ended && a.currentTime>0,a.error?.code,matches];
            }""",word)
            assert matches, (word,code)
            expect(page.locator('[data-flash=say][aria-busy=true]')).to_have_count(0)
            if webkit and page.url.startswith("file:") and code == 4:
                # Windows Playwright WebKit may have no MP3 decoder. This run
                # verifies its visible recovery, never counts it as audio.
                unsupported += 1
                expect(page.locator('.flash-audio-note')).to_contain_text('그림을 봐요')
                visible(page, '.flash-audio-note')
            else:
                assert played and code is None, (word, code)
            assert page.evaluate('starterMedia.length') == count + 1, word
            assert page.evaluate('!window.youngClips && !window.speechSynthesis')
        elif pos == 3:
            page.evaluate('failStarterSound=true')
            tap(page, 'say')
            expect(page.locator('.flash-audio-note')).to_contain_text('소리가 안 나요')
            front(page)
        tap(page, 'flip')
        back(page)
        visible(page, '.flash-illustrated .picnic-picture')
        if pos == 0:
            visible(page, '.flash-illustrated small')
        tap(page, 'know')
    expect(page.locator('.flash-finish')).to_be_visible()
    assert page.evaluate('starterMedia.length') == 3, 'No duplicate or unsolicited recordings'
    print('Korean clips completed', 3 - unsupported, 'unsupported format', unsupported, flush=True)


def english(page):
    term = page.locator('.flash-sheet>h2')
    expect(term).to_have_text('I')
    expect(term).to_have_attribute('lang', 'en')
    assert term.evaluate("e=>getComputedStyle(e).fontFamily.split(',').some(f=>f.trim().toLowerCase()==='serif')")
    assert term.evaluate("e=>e.textContent==='I'"), 'The actual capital I must remain selectable text'
    front(page)
    meaning = page.evaluate("GradedVocab.getEntry('en/I').meaning")
    assert meaning not in page.locator('.flash-sheet').text_content()
    tap(page, 'flip')
    back(page)
    expect(page.locator('.flash-answer')).to_contain_text(meaning)


def japanese(page, base):
    term = page.locator('.flash-sheet>h2')
    expect(term).to_have_text('一')
    front(page, reading=True)
    sheet = page.locator('.flash-sheet')
    assert 'いち' not in sheet.text_content(), 'Reading must be absent even from hidden front text'
    meaning = page.evaluate("GradedVocab.getEntry('ja/一').meaning")
    assert meaning not in sheet.text_content()
    for shown in (True, False, True):
        tap(page, 'reading')
        expect(page.locator('[data-flash=reading]')).to_have_attribute('aria-expanded', str(shown).lower())
        expect(page.locator('.flash-tip')).to_contain_text('다시 볼래요')
        assert ('いち' in sheet.text_content()) == shown
        expect(page.locator('.flash-answer')).to_have_count(0)
        assert meaning not in sheet.text_content()
    tap(page, 'flip')
    back(page)
    expect(page.locator('.flash-answer')).to_contain_text(meaning)
    tap(page, 'again')
    settled(page)
    expect(term).not_to_have_text('一')
    assert 'いち' not in sheet.text_content(), 'A reading hint must not carry to the next card'
    hint = page.locator('[data-flash=reading]')
    if hint.count():
        expect(hint).to_contain_text('읽기 힌트')
    page.clock.set_fixed_time(START + timedelta(days=1))
    page.goto(base + '?lang=ja#marked')
    expect(term).to_have_text('一')
    front(page)
    expect(page.locator('[data-flash=reading]')).to_have_count(0)
    assert 'いち' not in sheet.text_content()
    tap(page, 'flip')
    tap(page, 'know')
    settled(page)
    expect(page.locator('.flash-finish')).to_be_visible()
    assert page.evaluate('studyCloudLocal.snapshot().profiles[0].flashCards.ja.saved') == []


def goto_flash(page, url, lang, width, height):
    """Observe the existing navigation deadline without a timeout-time browser call."""
    started = perf_counter()
    lifecycle = {}
    pending = {}
    origin = urlsplit(url).netloc

    def elapsed():
        return round((perf_counter() - started) * 1000)

    def requested(request):
        try:
            parsed = urlsplit(request.url)
            path = parsed.path
            # Only public static paths; never emit query strings or API paths.
            static = path == '/' or path.endswith(('.js', '.css', '.woff2', '.png',
                '.jpg', '.jpeg', '.webp', '.svg', '.mp3', '.webmanifest'))
            safe_path = path if parsed.netloc == origin and static and not path.startswith('/api/') else '[redacted]'
            pending[request] = (safe_path, request.resource_type, elapsed())
        except Exception:
            pass

    def finished(request):
        pending.pop(request, None)

    def dom_ready():
        lifecycle['domcontentloaded_ms'] = elapsed()

    def loaded():
        lifecycle['load_ms'] = elapsed()

    listeners = [('request', requested), ('requestfinished', finished),
        ('requestfailed', finished), ('domcontentloaded', dom_ready), ('load', loaded)]
    for event, handler in listeners:
        page.on(event, handler)
    try:
        page.goto(url)
    except Exception:
        try:
            now = elapsed()
            unfinished = [{'path': path, 'type': kind, 'age_ms': now - when}
                for path, kind, when in list(pending.values())[:8]]
            print('FLASH_NAVIGATION_FAILED', lang, width, height,
                {'elapsed_ms': now, 'lifecycle': lifecycle, 'unfinished': unfinished,
                 'unfinished_count': len(pending)}, flush=True)
        except Exception:
            pass
        raise
    finally:
        for event, handler in listeners:
            try:
                page.remove_listener(event, handler)
            except Exception:
                pass


def run(browser, base):
    for width, height in [(320, 568), (568, 320)]:
        for lang in ['ko', 'en', 'ja']:
            ctx = browser.new_context(viewport={'width': width, 'height': height},
                is_mobile=True, has_touch=True, reduced_motion='reduce',
                timezone_id='Asia/Seoul', service_workers='block')
            try:
                ctx.add_init_script(PROBE)
                ctx.route('**/young-bank.js', lambda route: route.abort())
                page = ctx.new_page()
                page.set_default_timeout(12000)
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.clock.set_fixed_time(START)
                goto_flash(page, base + '?lang=' + lang + '#flash', lang, width, height)
                expect(page.locator('.flash-sheet>h2')).to_be_visible()
                page.evaluate('document.fonts.ready')
                before = score(page)
                if lang == 'ko':
                    korean(page, browser.browser_type.name == 'webkit')
                elif lang == 'en':
                    english(page)
                else:
                    japanese(page, base)
                settled(page)
                assert score(page) == before, (lang, width, height, 'Quiz credit changed')
                assert not errors, errors
            finally:
                ctx.close()
    print('STARTER_CARDS_OK', browser.browser_type.name,
          'two phone orientations, pictures, reading toggle and separate quiz scores')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('url', nargs='?')
    parser.add_argument('--webkit', action='store_true')
    args = parser.parse_args()
    with serving() as local, sync_playwright() as pw:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            run(browser, args.url or local)
        finally:
            browser.close()
