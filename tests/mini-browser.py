"""Integrated picnic/cafe checks in fresh, disposable application profiles.

python -X utf8 tests/mini-browser.py                 # local serving(), no build
python -X utf8 tests/mini-browser.py --portable      # existing single HTML
python -X utf8 tests/mini-browser.py https://study.studioyeolmae.com/
URLs and local HTML paths may be passed together. Never opens a personal profile.
"""
import argparse
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urldefrag

from browser import BROWSER_CHANNEL, KEY, ROOT, choose_language, serving, wait_until
from playwright.sync_api import expect, sync_playwright


PRIVATE_DRAFT = 'MINI_PRIVATE_DRAFT_6d26882a Two teas, please.'
PRIVATE_TOKEN = PRIVATE_DRAFT.split()[0]
ALLOWED_PROGRESS = {'days', 'picnicDays', 'cafePractice', 'cafeHistory'}


def verify(browser, target):
    ctx = browser.new_context(viewport={'width': 320, 'height': 568}, has_touch=True,
                              is_mobile=True, reduced_motion='reduce', service_workers='block',
                              timezone_id='Asia/Seoul')
    page = ctx.new_page()
    errors, outbound = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: outbound.append((request.url, request.post_data or '')))
    page.on('dialog', lambda dialog: dialog.accept())
    page.set_default_timeout(6500)
    now = datetime(2026, 12, 15, 3, tzinfo=timezone.utc)
    page.clock.set_fixed_time(now)
    page.goto(urldefrag(target)[0], wait_until='domcontentloaded', timeout=45000)

    def profile():
        return page.evaluate('''key=>{
          const db=JSON.parse(localStorage.getItem(key));
          const id=sessionStorage.getItem('malssi-active-profile')||db.active;
          return db.profiles.find(p=>p.id===id)||db.profiles[0];
        }''', KEY)

    def select_level(level):
        # Web Locks can defer the saved level until after select_option returns.
        page.select_option('#desk-level', level)
        wait_until(page, """([key,level])=>{
          const db=JSON.parse(localStorage.getItem(key));
          const p=db.profiles.find(v=>v.id===db.active);
          return p.gradedVocab?.levels[p.studyLang]===level;
        }""",arg=[KEY,int(level)])

    def stable(value):
        return {key: field for key, field in value.items() if key not in ALLOWED_PROGRESS}

    def unchanged(before):
        after = profile()
        assert stable(before) == stable(after), [k for k in set(stable(before)) | set(stable(after))
                                                  if before.get(k) != after.get(k)]
        return after

    def private():
        saved = page.evaluate('''()=>JSON.stringify({
          local:Object.fromEntries(Object.entries(localStorage)),
          session:Object.fromEntries(Object.entries(sessionStorage))})''')
        assert PRIVATE_TOKEN not in saved, 'A practice draft was persisted'
        assert not any(PRIVATE_TOKEN in url or PRIVATE_TOKEN in body for url, body in outbound), \
            'A practice draft appeared in an outgoing request'

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'Page overflows 320px viewport'
        dialog = page.locator('dialog.mini-dialog[open]')
        if dialog.count():
            assert dialog.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), 'Mini dialog has horizontal overflow'
            box = dialog.bounding_box()
            assert box and box['x'] >= -1 and box['x'] + box['width'] <= page.viewport_size['width'] + 1, box
            expect(dialog.locator('[data-mini-close]')).to_be_visible()

    def opener(kind):
        return page.locator(f'.desk-start [data-mini="{kind}"]')

    def opened(kind):
        opener(kind).click()
        expect(page.locator('dialog.mini-dialog[open]')).to_be_visible()
        fits()

    def closed(*, escape=False, kind=None):
        if escape:
            page.keyboard.press('Escape')
        else:
            page.locator('dialog.mini-dialog[open] [data-mini-close]').click()
        expect(page.locator('dialog.mini-dialog[open]')).to_have_count(0)
        if kind:
            expect(opener(kind)).to_be_focused()
        private()
        fits()

    def learn_picnic():
        for _ in range(3):
            page.locator('[data-picnic-action=learn-next]').click()
        expect(page.locator('[data-picnic-choice]')).to_have_count(3)

    def finish_picnic(reward='saved'):
        # Use the real visible help path: no internal target or learner state is injected.
        for index in range(4):
            # Playback failure may already have opened the visual prompt.
            page.locator('.picnic-controls').evaluate("e=>e.querySelector('[data-picnic-action=hint]')?.click()")
            target = page.locator('.picnic-sample').get_attribute('aria-label')
            page.get_by_role('button', name=target, exact=True).click()
            fits()
            if index < 3:
                page.locator('[data-picnic-action=more]').click()
        expect(page.locator('[data-picnic-action=again]')).to_be_visible()
        expect(page.locator('[data-picnic-reward]')).to_have_attribute('data-picnic-reward', reward)

    def cafe_action(action):
        return page.locator(f'dialog.mini-dialog[open] [data-cafe="{action}"]')

    def finish_cafe(saved=True):
        for step in range(4):
            expect(page.locator('.cafe-eyebrow')).to_contain_text(f'{step+1} / 4')
            page.locator('#cafe-draft').fill(PRIVATE_DRAFT)
            if step:
                expect(page.locator('.cafe-example')).to_be_hidden()
                cafe_action('compare').click()
            expect(page.locator('.cafe-example')).to_be_visible()
            fits()
            private()
            cafe_action('next').click()
        expect(cafe_action('close')).to_be_visible()
        # Web Locks may still be waiting to commit when the result first appears.
        expect(page.locator('.cafe-save-status')).to_contain_text('내일은' if saved else '저장하지 못했어요')

    choose_language(page, 'ko')
    page.select_option('#desk-level', '0')
    expect(opener('picnic')).to_be_visible()
    expect(opener('cafe')).to_have_count(0)
    before = profile()
    opened('picnic')
    expect(page.locator('.picnic-caption')).to_contain_text('그림 1 / 3')
    page.locator('[data-picnic-action=learn-next]').click()
    closed(escape=True, kind='picnic')
    assert profile() == before, 'Abandoning the picnic saved progress'
    opened('picnic')
    expect(page.locator('.picnic-caption')).to_contain_text('그림 1 / 3')
    learn_picnic()
    finish_picnic()
    after = unchanged(before)
    assert after.get('picnicDays') == ['2026-12-15'], after.get('picnicDays')
    assert '2026-12-15' in after.get('days', []), after.get('days')
    assert after.get('cafePractice') == before.get('cafePractice')
    page.locator('[data-picnic-action=again]').click()
    finish_picnic()
    assert profile() == after, 'A same-day second picnic duplicated its sticker or day'
    closed(kind='picnic')
    page.reload()
    expect(opener('picnic')).to_be_visible()
    assert profile().get('picnicDays') == ['2026-12-15']

    # Entry visibility follows language and level, without borrowing another language's flow.
    select_level('1')
    expect(opener('picnic')).to_have_count(0)
    expect(opener('cafe')).to_have_count(0)
    choose_language(page, 'ja')
    expect(page.locator('.desk-start [data-mini]')).to_have_attribute('data-mini','signs')
    choose_language(page, 'en')
    levels = page.locator('#desk-level option').evaluate_all('items=>items.map(item=>item.value)')
    for level in levels:
        select_level(level)
        expect(opener('cafe')).to_be_visible()
        expect(opener('picnic')).to_have_count(0)
    select_level('0')

    before = profile()
    opened('cafe')
    cafe_action('start').click()
    assert page.locator('[data-cafe=example]').evaluate('''e=>{
      const r=e.getBoundingClientRect(),field=document.querySelector("#cafe-draft").getBoundingClientRect();
      return r.top>=0 && r.bottom<=innerHeight && r.bottom<field.top;
    }'''), 'The first model and its audio must precede the optional input on a small phone'
    page.locator('#cafe-draft').fill(PRIVATE_DRAFT)
    private()
    closed(escape=True, kind='cafe')
    assert profile() == before, 'Closing an unfinished cafe lesson saved progress'
    opened('cafe')
    cafe_action('start').click()
    expect(page.locator('#cafe-draft')).to_have_value('')
    finish_cafe()
    after = unchanged(before)
    assert after.get('cafePractice') == {'day': '2026-12-15', 'lesson': 0}, after.get('cafePractice')
    assert after.get('picnicDays') == before.get('picnicDays')
    assert after.get('days', []).count('2026-12-15') == 1
    def shot(name):
        if not target.startswith('file:'):
            folder=ROOT/'output'
            if browser.browser_type.name=='webkit':
                folder=folder/'webkit'
            folder.mkdir(exist_ok=True,parents=True)
            page.screenshot(path=folder/f'cafe19-{name}.png')

    def visible_button(locator):
        expect(locator).to_be_in_viewport(ratio=1)
        assert locator.evaluate("""el=>{
          const r=el.getBoundingClientRect();
          return r.height>=44 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }""")

    expect(page.locator('.cafe-save-status')).to_contain_text('베이글 두 개')
    expect(cafe_action('more')).to_contain_text('오트밀크')
    visible_button(cafe_action('more'))
    visible_button(cafe_action('close'))
    shot('after-done')
    cafe_action('more').click()
    expect(page.locator('.cafe-title')).to_contain_text('오트밀크')
    finish_cafe()
    expect(page.locator('.cafe-save-status')).to_contain_text('치즈')
    second = unchanged(before)
    assert second['cafePractice']=={'day':'2026-12-15','lesson':1}
    assert second['cafeHistory']=={str(i):{'day':'2026-12-15'} for i in range(2)}
    cafe_action('close').click()
    expect(page.locator('dialog.mini-dialog[open]')).to_have_count(0)
    private()
    opened('cafe')
    expect(cafe_action('start')).to_contain_text('케이크')
    expect(page.locator('.cafe-recall-note')).to_have_count(0)
    closed(kind='cafe')

    # A new day offers both transfers without making them prerequisites.
    page.clock.set_fixed_time(now + timedelta(days=1))
    page.reload()
    before = profile()
    opened('cafe')
    review=lambda i:page.locator(f'.cafe-stops [data-cafe-review="{i}"]')
    expect(page.locator('.cafe-stops button')).to_have_count(2)
    visible_button(review(0))
    visible_button(review(1))
    visible_button(cafe_action('start'))
    shot('after-offer')
    review(0).click()
    expect(page.locator('.cafe-recall-note')).to_contain_text('어제')
    expect(page.locator('.cafe-example')).to_be_hidden()
    expect(page.locator('.cafe-previous')).not_to_have_attribute('open', '')
    visible_button(cafe_action('compare'))
    shot('after-prompt')
    visible_button(cafe_action('home'))
    page.locator('.cafe-previous>summary').click()
    expect(page.locator('.cafe-previous')).to_contain_text('bagels')
    page.locator('.cafe-previous>summary').click()
    page.locator('.cafe-write>summary').click()
    expect(page.locator('#cafe-draft')).to_have_value('')
    page.locator('#cafe-draft').fill(PRIVATE_DRAFT)
    cafe_action('compare').click()
    expect(page.locator('.cafe-example')).to_be_visible()
    expect(page.locator('.cafe-own p')).to_have_text(PRIVATE_DRAFT)
    expect(page.locator('.cafe-prep')).to_be_hidden()
    private()
    cafe_action('hide').click()
    expect(page.locator('#cafe-draft')).to_have_value(PRIVATE_DRAFT)
    expect(page.locator('.cafe-own p')).to_be_empty()
    closed(kind='cafe')
    assert profile()==before, 'Viewing an example alone cannot finish a review'
    opened('cafe')
    review(0).click()
    expect(page.locator('#cafe-draft')).to_have_value('')
    page.locator('.cafe-write>summary').click()
    page.locator('#cafe-draft').fill('Two bagels, please.')
    cafe_action('compare').click()
    expect(page.locator('.cafe-own p')).to_have_text('Two bagels, please.')
    visible_button(cafe_action('next'))
    shot('after-check')
    # A rejected write must leave the review pending, both on disk and in memory.
    page.evaluate('''key=>{
      const save=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k===key){
          Storage.prototype.setItem=save;
          throw new DOMException('Full','QuotaExceededError');
        }
        return save.call(this,k,v);
      };
    }''', KEY)
    cafe_action('next').click()
    expect(cafe_action('next')).to_have_text('다시 저장')
    expect(page.locator('.cafe-save-status')).to_contain_text('저장하지 못했어요')
    assert profile()==before
    memory=page.evaluate('studyCloudLocal.snapshot().profiles[0]')
    assert memory['cafeHistory']==before['cafeHistory'] and memory['days']==before['days']
    cafe_action('next').click()
    expect(page.locator('.cafe-complete')).to_contain_text('빵집')
    expect(page.locator('.cafe-stops button')).to_have_count(1)
    shot('after-one')
    firstReview = unchanged(before)
    assert firstReview['cafePractice']==before['cafePractice']
    assert firstReview['cafeHistory']=={'0':{'day':'2026-12-15','reviewed':'2026-12-16'},'1':{'day':'2026-12-15'}}
    assert firstReview['days'].count('2026-12-16')==1
    closed(kind='cafe')
    page.reload()
    opened('cafe')
    expect(review(0)).to_have_count(0)
    review(1).click()
    expect(page.locator('.cafe-title')).to_contain_text('치즈')
    cafe_action('compare').click()
    cafe_action('next').click()
    expect(page.locator('.cafe-complete')).to_have_text('오늘 복습을 모두 마쳤어요.')
    expect(page.locator('.cafe-eyebrow')).to_contain_text('새 수업')
    expect(page.locator('.cafe-stops button')).to_have_count(0)
    after = unchanged(before)
    assert after['cafePractice']==before['cafePractice']
    assert after['cafeHistory']=={str(i):{'day':'2026-12-15','reviewed':'2026-12-16'} for i in range(2)}
    assert after['days'].count('2026-12-16')==1
    shot('after-both')
    closed(kind='cafe')
    page.reload()
    opened('cafe')
    expect(cafe_action('start')).to_contain_text('케이크')
    expect(page.locator('.cafe-stops')).to_have_count(0)
    page.locator('.cafe-repeat>summary').click()
    page.locator('.cafe-repeat [data-cafe-review="0"]').click()
    expect(page.locator('#cafe-draft')).to_have_value('')
    cafe_action('compare').click()
    cafe_action('next').click()
    expect(cafe_action('start')).to_be_visible()
    assert profile()==after, 'Optional replay must not change progress'
    closed(kind='cafe')

    choose_language(page, 'ko')
    select_level('0')
    before = profile()
    opened('picnic')
    learn_picnic()
    finish_picnic()
    after = unchanged(before)
    assert after.get('picnicDays') == ['2026-12-15', '2026-12-16'], after.get('picnicDays')
    assert after.get('days', []).count('2026-12-16') == 1
    assert after.get('cafePractice') == before.get('cafePractice')
    expect(page.locator('.picnic-sticker')).to_have_text('🌼')
    closed(kind='picnic')

    # Check the real composed dialog in both themes, with the host close button visible.
    for width, height in [(320, 568), (360, 800), (1280, 800)]:
        page.set_viewport_size({'width': width, 'height': height})
        for theme in ['light', 'dark']:
            page.evaluate('theme=>document.documentElement.dataset.theme=theme', theme)
            opened('picnic')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            closed(kind='picnic')
            choose_language(page, 'en')
            opened('cafe')
            page.locator('.cafe-repeat>summary').click()
            page.locator('.cafe-repeat [data-cafe-review="0"]').click()
            expect(page.locator('.cafe-example')).to_be_hidden()
            cafe_action('compare').click()
            fits()
            closed(kind='cafe')
            choose_language(page, 'ko')
    # A full device must not show an earned sticker or replace the last saved lesson.
    page.clock.set_fixed_time(now + timedelta(days=3))
    for lang, kind in [('ko','picnic'), ('en','cafe')]:
        page.reload(wait_until='domcontentloaded', timeout=45000)
        choose_language(page, lang)
        opened(kind)
        if kind == 'cafe':
            expect(page.locator('.cafe-stops')).to_have_count(0)
            cafe_action('start').click()
        else:
            learn_picnic()
        memory = page.evaluate('studyCloudLocal.snapshot().profiles[0]')
        before = profile()
        page.evaluate('''key=>{
          const save=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){
            if(k===key)throw new DOMException('Full','QuotaExceededError');
            return save.call(this,k,v);
          };
        }''', KEY)
        if kind == 'cafe':
            finish_cafe(saved=False)
        else:
            finish_picnic('failed')
        assert profile() == before
        current = page.evaluate('studyCloudLocal.snapshot().profiles[0]')
        for field in ALLOWED_PROGRESS:
            assert current.get(field) == memory.get(field), field
        closed(kind=kind)
    # This disposable profile now simulates a backup from before per-lesson history.
    page.reload(wait_until='domcontentloaded',timeout=45000)
    choose_language(page,'en')
    page.evaluate('''key=>{
      const db=JSON.parse(localStorage.getItem(key));
      const p=db.profiles.find(x=>x.id===db.active);
      delete p.cafeHistory;
      p.cafePractice={lesson:0,day:'2026-12-15'};
      localStorage.setItem(key,JSON.stringify(db));
    }''',KEY)
    page.reload(wait_until='domcontentloaded',timeout=45000)
    opened('cafe')
    expect(review(0)).to_be_visible()
    page.locator('.cafe-picker>summary').click()
    page.locator('[data-cafe-lesson="0"]').click()
    for i in range(4):
        if i:
            cafe_action('compare').click()
        cafe_action('next').click()
    expect(cafe_action('review')).to_contain_text('빵집')
    expect(page.locator('.cafe-save-status')).not_to_contain_text('내일')
    assert profile()['cafePractice']=={'day':'2026-12-18','lesson':0}
    assert profile()['cafeHistory']=={'0':{'day':'2026-12-15'}}
    closed(kind='cafe')
    page.reload(wait_until='domcontentloaded',timeout=45000)
    opened('cafe')
    review(0).click()
    expect(page.locator('.cafe-recall-note')).to_contain_text('지난번')
    cafe_action('compare').click()
    cafe_action('next').click()
    expect(page.locator('.cafe-complete')).to_be_visible()
    assert profile()['cafeHistory']=={'0':{'day':'2026-12-15','reviewed':'2026-12-18'}}
    closed(kind='cafe')
    private()
    assert not errors, errors
    ctx.close()
    print('MINI_BROWSER_OK', target, 'home entry, restart/close, daily stickers, two cafe reviews, rollback, legacy replay, progress isolation, draft privacy, 320px/dark', flush=True)


def verify_midnight(browser, target):
    """A completed or unfinished picnic survives sleep without borrowing yesterday's menu."""
    ctx = browser.new_context(viewport={'width': 320, 'height': 568}, has_touch=True,
                              is_mobile=True, reduced_motion='reduce', service_workers='block',
                              timezone_id='Asia/Seoul')
    try:
        page = ctx.new_page()
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        start = datetime(2026, 12, 19, 14, 58, tzinfo=timezone.utc)
        page.clock.set_fixed_time(start)
        page.goto(urldefrag(target)[0], wait_until='domcontentloaded', timeout=45000)
        choose_language(page, 'ko')
        page.select_option('#desk-level', '0')
        opener = page.locator('.desk-start [data-mini=picnic]')
        opener.click()

        def profile():
            return page.evaluate('studyCloudLocal.snapshot().profiles[0]')

        def learn():
            words = []
            for _ in range(3):
                words.append(page.locator('.picnic-learn-card strong').inner_text())
                page.locator('[data-picnic-action=learn-next]').click()
            return words

        def finish():
            for i in range(4):
                page.locator('.picnic-controls').evaluate("e=>e.querySelector('[data-picnic-action=hint]')?.click()")
                word = page.locator('.picnic-sample').get_attribute('aria-label')
                page.get_by_role('button', name=word, exact=True).click()
                if i < 3:
                    page.locator('[data-picnic-action=more]').click()
            expect(page.locator('[data-picnic-reward]')).to_have_attribute('data-picnic-reward', 'saved')
            expect(page.locator('[data-picnic-action=again]')).to_be_enabled()

        def remember_dialog():
            page.evaluate("window.keptMini=document.querySelector('dialog.mini-dialog[open]');window.keptGame=keptMini.querySelector('.picnic-game')")

        def return_next_day(at):
            page.clock.set_fixed_time(at)
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            assert page.evaluate("keptMini===document.querySelector('dialog.mini-dialog[open]') && keptGame===keptMini.querySelector('.picnic-game')"), 'Returning at midnight replaced the active game'

        before = profile()
        first_words = learn()
        finish()
        expect(page.locator('.picnic-caption')).to_contain_text('2026-12-19')
        assert page.locator('.picnic-finish-actions').evaluate("""e=>{
            const [a,b]=Array.from(e.children,x=>x.getBoundingClientRect());
            const content=e.closest('.mini-content').getBoundingClientRect();
            return Math.abs(a.top-b.top)<1 && a.right<=b.left && [a,b].every((r,i)=>
                r.top>=content.top && r.bottom<=Math.min(innerHeight,content.bottom) && r.left>=0 && r.right<=innerWidth &&
                e.children[i].contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)));
        }"""), 'Both result actions must fit one visible row on a small phone'
        assert page.locator('.picnic-finish-actions').evaluate("e=>!!(e.compareDocumentPosition(e.nextElementSibling)&Node.DOCUMENT_POSITION_FOLLOWING) && e.nextElementSibling.matches('.picnic-receipt')")
        remember_dialog()
        return_next_day(start + timedelta(minutes=3))
        expect(page.locator('.picnic-caption')).to_contain_text('2026-12-19')
        page.locator('[data-picnic-action=again]').click()
        expect(page.locator('.picnic-caption')).to_contain_text('그림 1 / 3')
        second_words = learn()
        assert second_words != first_words, (first_words, second_words)
        finish()
        expect(page.locator('.picnic-caption')).to_contain_text('2026-12-20')
        assert profile()['picnicDays'] == ['2026-12-19', '2026-12-20']
        after = profile()
        page.locator('[data-picnic-action=again]').click()
        expect(page.locator('.picnic-learn-card')).to_have_count(0)
        finish()
        assert profile() == after, 'Same-day replay changed the reward or learning record'

        # Keep an unanswered round overnight. Its completion belongs to the new date.
        page.locator('[data-picnic-action=again]').click()
        remember_dialog()
        return_next_day(start + timedelta(days=1, minutes=3))
        expect(page.locator('.picnic-controls')).to_be_visible()
        finish()
        expect(page.locator('.picnic-caption')).to_contain_text('2026-12-21')
        assert profile()['picnicDays'] == ['2026-12-19', '2026-12-20', '2026-12-21']
        for field in set(before) | set(profile()):
            if field not in {'days', 'picnicDays'}:
                assert before.get(field) == profile().get(field), field
        page.locator('[data-picnic-action=again]').click()
        expect(page.locator('.picnic-caption')).to_contain_text('그림 1 / 3')
        assert page.locator('.picnic-learn-card strong').inner_text() not in second_words
        page.locator('[data-mini-close]').click()
        expect(opener).to_be_focused()
        expect(opener).to_contain_text('오늘도 도시락 완성!')
        if target.startswith(('http://', 'https://')):
            # A second language may update the shared profile without ending
            # this picnic. Neither language selection nor a second sticker may
            # be written from the older tab's snapshot.
            page.clock.set_fixed_time(start + timedelta(days=2, minutes=3))
            opener.click()
            learn()
            remember_dialog()
            peer = ctx.new_page()
            peer.on('pageerror', lambda error: errors.append(str(error)))
            peer.goto(urldefrag(target)[0] + '?lang=ja#flash', timeout=45000)
            peer.locator('.flash-head select').select_option('4')
            expect(peer.locator('.flash-sheet h2')).to_have_text('趣旨')
            peer.locator('[data-flash=flip]').click()
            wait_until(page, "studyCloudLocal.snapshot().profiles[0].flashCards.ja?.level===4")
            assert page.evaluate("keptGame===document.querySelector('.picnic-game')")
            up_to_date = profile()
            assert up_to_date['studyLang'] == 'ja'
            finish()
            updated = profile()
            assert updated['picnicDays'] == up_to_date['picnicDays'] + ['2026-12-22']
            for field in set(updated) | set(up_to_date):
                if field not in {'days', 'picnicDays'}:
                    assert updated.get(field) == up_to_date.get(field), field
            wait_until(peer, "studyCloudLocal.snapshot().profiles[0].picnicDays?.length===4")
            expect(peer.locator('.flash-sheet h2')).to_have_text('趣旨')
            page.locator('[data-mini-close]').click()
            expect(page.locator('.desk-start [data-mini=signs]')).to_be_visible()
            choose_language(page, 'ko')
            opener.click()
            wait_until(peer, "studyCloudLocal.snapshot().profiles[0].studyLang==='ko'")
            # Synthetic first sign-in carries over this profile's ID. Its
            # ownership has still changed and must close the former dialog.
            assert peer.evaluate("studyCloudLocal.useAccount('a'.repeat(64))")
            expect(page.locator('.mini-dialog')).to_have_count(0)
            assert profile()['id'] == updated['id']
            assert peer.evaluate("studyCloudLocal.useAccount('')")
            wait_until(page, "!studyCloudLocal.ownerKey()")
            assert not profile().get('picnicDays')
            peer.close()
            print('MINI_SHARED_PROFILE_OK', target, 'N1 retained, one sticker, sign-in closed picnic, guest clear')
        assert not errors, errors
    finally:
        ctx.close()
    print('MINI_MIDNIGHT_OK', target, 'preserved result/question, new menu learning, completion dates, daily reward, visible actions')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('targets', nargs='*', help='HTTP(S)/file URL or existing local HTML path')
    parser.add_argument('--webkit', action='store_true', help='Use WebKit in an isolated context')
    parser.add_argument('--portable', action='store_true', help='Check the existing portable HTML, without building it')
    args = parser.parse_args()
    with serving() as local, sync_playwright() as pw:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        targets = args.targets[:]
        if args.portable:
            targets.append((ROOT / '열매스터디.html').as_uri())
        for target in targets or [local]:
            if '://' not in target and Path(target).is_file():
                target = Path(target).resolve().as_uri()
            verify(browser, target)
            verify_midnight(browser, target)
        browser.close()


if __name__ == '__main__':
    main()
