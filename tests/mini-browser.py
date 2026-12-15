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
ALLOWED_PROGRESS = {'days', 'picnicDays', 'cafePractice'}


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
            page.locator('[data-picnic-action=hint]').click()
            page.locator('.picnic-hinted').click()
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
        expect(page.locator('.cafe-save-status')).to_contain_text('다음 날,' if saved else '저장하지 못했어요')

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
    cafe_action('close').click()
    expect(page.locator('dialog.mini-dialog[open]')).to_have_count(0)
    private()
    opened('cafe')
    expect(cafe_action('start')).to_be_visible()
    expect(page.locator('.cafe-recall-note')).to_have_count(0)
    closed(kind='cafe')

    # A new Korean calendar day opens retrieval in a new setting before the example.
    page.clock.set_fixed_time(now + timedelta(days=1))
    page.reload()
    before = profile()
    opened('cafe')
    expect(page.locator('.cafe-recall-note')).to_contain_text('어제')
    expect(page.locator('.cafe-example')).to_be_hidden()
    expect(page.locator('.cafe-previous')).not_to_have_attribute('open', '')
    expect(page.locator('#cafe-draft')).to_have_value('')
    page.locator('#cafe-draft').fill(PRIVATE_DRAFT)
    cafe_action('compare').click()
    expect(page.locator('.cafe-example')).to_be_visible()
    cafe_action('next').click()
    expect(cafe_action('start')).to_be_visible()
    assert profile() == before, 'Recalling an old expression completed an unstarted new lesson'
    closed(kind='cafe')
    page.reload()
    opened('cafe')
    expect(page.locator('#cafe-draft')).to_have_value('')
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
            cafe_action('compare').click()
            cafe_action('next').click()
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
    private()
    assert not errors, errors
    ctx.close()
    print('MINI_BROWSER_OK', target, 'home entry, restart/close, daily stickers, cafe recall, progress isolation, draft privacy, 320px/dark', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('targets', nargs='*', help='HTTP(S)/file URL or existing local HTML path')
    parser.add_argument('--portable', action='store_true', help='Check the existing portable HTML, without building it')
    args = parser.parse_args()
    with serving() as local, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        targets = args.targets[:]
        if args.portable:
            targets.append((ROOT / '열매스터디.html').as_uri())
        for target in targets or [local]:
            if '://' not in target and Path(target).is_file():
                target = Path(target).resolve().as_uri()
            verify(browser, target)
        browser.close()


if __name__ == '__main__':
    main()
