"""Disposable, local-only high resolution promo captures. No real account data."""
import argparse
import json
from datetime import datetime, timezone
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests'))
from browser import serving, BROWSER_CHANNEL, wait_until
from playwright.sync_api import sync_playwright, expect

OUT = ROOT / 'output/promo/captures'

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--word', help='Prepare an anonymous learner at a real Japanese vocabulary card')
    args = parser.parse_args()
    out = ROOT / 'output/promo/story' if args.word else OUT
    out.mkdir(parents=True, exist_ok=True)
    steps = {'viewport': {'width': 390, 'height': 844}, 'dpr': 3, 'synthetic': True, 'steps': []}
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        ctx = browser.new_context(viewport=steps['viewport'], device_scale_factor=3,
            color_scheme='light', locale='ko-KR', timezone_id='Asia/Seoul',
            reduced_motion='reduce', service_workers='block')
        ctx.route('**/api/account', lambda r: r.fulfill(status=200, content_type='application/json',
            body=json.dumps({'user': None, 'providers': {'google': True, 'kakao': True},
                             'access': {'tier': 'free'}})))
        page = ctx.new_page()
        page.set_default_timeout(15000)
        page.set_default_navigation_timeout(45000)
        page.clock.set_fixed_time(datetime(2026, 12, 15, 3, tzinfo=timezone.utc))
        page.goto(base + '?lang=en')

        def snap(name, target=None, label=None):
            page.evaluate('document.fonts.ready')
            assert page.evaluate('document.fonts.check("16px SUIT")')
            page.mouse.move(1,1)
            page.evaluate('window.scrollTo(0,0)')
            page.wait_for_timeout(150)
            box = page.locator(target).first.bounding_box() if target else None
            page.screenshot(path=str(out / (name + '.png')), animations='disabled')
            steps['steps'].append({'image': name + '.png', 'target': target, 'action': label, 'box': box})
            (out / 'steps.json').write_text(json.dumps(steps, ensure_ascii=False, indent=2), encoding='utf8')
            print(name, flush=True)

        def click(selector):
            page.locator(selector).first.click()

        if not args.word:
            snap('en', '.desk-tabs [data-lang="ko"]', '한글 유아 선택')
            click('.desk-tabs [data-lang="ko"]')
            snap('ko', '[data-postcard]', '오늘의 엽서')
            click('[data-postcard]')
            expect(page.locator('.postal-board')).to_be_visible()
            wait_until(page, """async () => {
              const image = new Image();
              image.src=getComputedStyle(document.querySelector('.postal-board'), '::before').backgroundImage.slice(5,-2);
              await image.decode();
              return image.naturalWidth===1344;
            }""")
            expect(page.locator('dialog.postcards')).to_contain_text('고요한 밤')
            snap('postcard')
            page.keyboard.press('Escape')
            expect(page.locator('dialog.postcards')).to_have_count(0)
            click('.picture-entry')
            expect(page.locator('picture-words [data-picture-sound]')).to_be_visible()
            snap('picture')
            page.goto(base + '?lang=en#basics')
            sounds=page.locator('.alphabet-demo .alphabet-sounds button')
            expect(sounds.locator("b")).to_have_text(["A","apple","ant"])
            snap('alphabet', '.alphabet-demo [data-sound="A"]', 'A, apple, ant를 한 칸씩 듣기')
            steps['sounds']=[b.bounding_box() for b in sounds.all()]
            assert all(b and b["y"]+b["height"]<=844 for b in steps["sounds"])
            (out / 'steps.json').write_text(json.dumps(steps,ensure_ascii=False,indent=2),encoding='utf8')
        # A separate anonymous browser context ensures an untouched Japanese learner.
        ctx.close()
        ctx = browser.new_context(viewport=steps['viewport'], device_scale_factor=3,
            color_scheme='light', locale='ko-KR', timezone_id='Asia/Seoul',
            reduced_motion='reduce', service_workers='block')
        ctx.route('**/api/account', lambda r: r.fulfill(status=200, content_type='application/json',
            body=json.dumps({'user': None, 'providers': {'google': True, 'kakao': True}, 'access': {'tier': 'free'}})))
        page = ctx.new_page()
        page.set_default_timeout(15000)
        page.set_default_navigation_timeout(45000)
        page.clock.set_fixed_time(datetime(2026, 12, 15, 3, tzinfo=timezone.utc))
        page.goto(base + '?lang=ja')
        if not args.word:
            snap('ja', '[data-entry-view="flash"]', '단어 카드 열기')
            click('[data-listen-start=shelf]')
            click('[data-ear=counter]')
            expect(page.locator('.counter-table')).to_have_attribute('data-art','0')
            wait_until(page, """async () => {
              const image = new Image();
              image.src=new URL('counter-day.webp',location.href).href;
              await image.decode();
              return image.naturalWidth===1536;
            }""")
            snap('cafe')
            click('[data-ear=exit]')
            expect(page.locator('.listening')).to_have_count(0)
        click('[data-entry-view="flash"]')
        expect(page.locator('[data-flash="flip"]')).to_be_visible()
        if args.word:
            steps['preparation'] = page.evaluate("""async term => {
                const api=GradedVocab;
                await api.loadCore('ja');
                let match;
                for(let level=0;level<api.labels.ja.length;level++) {
                    const deck=api.deck('ja',level);
                    if(!deck) continue;
                    const index=deck.findIndex(e=>e.term===term);
                    if(index>=0) {match={level,deck,index};break;}
                }
                if(!match) throw Error('No original Japanese card: '+term);
                const {level,deck,index}=match,offset=Math.floor(index/5)*5;
                const db=JSON.parse(localStorage.getItem('malssi-garden-v2'));
                const p=db.profiles.find(p=>p.id===(sessionStorage.getItem('malssi-active-profile')||db.active))||db.profiles[0];
                p.flashCards ??= {};
                p.flashCards.ja={level,last:'flash',saved:[],[String(level)]:{
                    offset,queue:deck.slice(offset,offset+5).map(e=>e.id),
                    pos:index-offset,again:[],review:false
                }};
                localStorage.setItem('malssi-garden-v2',JSON.stringify(db));
                return {level,label:api.labels.ja[level],index,offset,
                    earlierCards:deck.slice(0,index).map(e=>e.term),
                    note:'Synthetic anonymous prepared learner; earlier cards treated as already known.',
                    word:deck[index]};
            }""",args.word)
            page.reload(wait_until='domcontentloaded')
            expect(page.locator('.flash-sheet h2')).to_have_text(args.word)
            steps['word']=steps['preparation']['word']
        else:
            steps['word'] = page.evaluate('GradedVocab.deck("ja",0)[0]')
        print('WORD', json.dumps(steps['word'], ensure_ascii=False), flush=True)
        flip=page.locator('[data-flash="flip"]').inner_text()
        snap('front', '[data-flash="flip"]', flip)
        click('[data-flash="flip"]')
        snap('answer', '[data-flash="again"]', '다시 볼래요')
        click('[data-flash="again"]')
        snap('next', '.flash-room [data-go="lobby"]', '메인으로')
        click('.flash-room [data-go="lobby"]')
        expect(page.locator('.desk-review')).to_contain_text('다시 볼 단어 1개')
        assert page.locator('.desk-review').evaluate("""el=>
          document.querySelector('.activity-shelf').getBoundingClientRect().top-el.getBoundingClientRect().bottom>=12""")
        snap('marked', '.desk-review', '복습하기')
        click('.desk-review')
        expect(page.locator('.flash-sheet h2')).to_have_text(steps['word']['term'])
        snap('review', '[data-flash="flip"]', page.locator('[data-flash="flip"]').inner_text())
        click('[data-flash="flip"]')
        snap('reveal', '[data-flash="know"]', '먼저 떠올렸어요')
        click('[data-flash="know"]')
        expect(page.locator('.flash-finish')).to_contain_text('저장한 단어를 모두 확인했어요.')
        snap('done')
        ctx.close()
        browser.close()

if __name__ == '__main__':
    main()
