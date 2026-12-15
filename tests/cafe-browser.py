"""Cafe component checks. Uses browser.py's disposable Chromium context/local server.

No personal accounts or saved user data. No production build or deployment needed.
"""
from browser import serving, BROWSER_CHANNEL
from playwright.sync_api import sync_playwright, expect

FIXTURE = '''<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/cafe.css">
<style>body{margin:0;background:#fffaf0;font:16px/1.5 sans-serif}
dialog{box-sizing:border-box;margin:auto;border:0;padding:16px;width:min(460px,100%);max-width:100%;max-height:100dvh;overflow:auto;background:#fffaf0}
html[data-theme=dark] dialog{background:#1b3029}button{font:inherit}
</style><dialog open><button id="fixture-close">닫기</button><div id="fixture"></div></dialog>
<script src="/cafe.js"></script></html>'''

# Expected material in the four prompts, followed by next-day transfer.
SCENE_PROPS = [
    ['☕', '🧊 🥤 🥤', '🧊 🥤', '🍴 🍴', '🥯 🥯'],
    ['☕ 🥛', '🧊 🥤 🥤', '☕ ☕ 🥛', '🥗 🫙', '🥪'],
    ['🍰 🚫', '🍰 🍽️', '🍫 🍰', '🍝 🥬', '🥣 🍽️'],
    ['🥐 🌰', '🥛 ❓', '📋 ❓', '🫙 🥜', '🥖 📋'],
    ['🧾 💳', '🥤 🥤 🧾', '🧾 ❓', '💳 💵', '📚 🧾'],
    ['🛍️ ⏱️', '🛍️ 🛍️', '🥤 ⏱️', '🥡 🫙', '🚕 ⏱️'],
]
SCENE_DETAILS = [
    ['따뜻한 차 한 잔', '아이스티 두 잔', '한 잔만 받은', '포크 두 개', '베이글 두 개'],
    ['오트밀크 라테', '차가운 오트 라테 두 잔', '따뜻한 일반 우유', '드레싱', '치즈를 빼'],
    ['품절', '덜 단 디저트', '초콜릿 케이크를 받은', '채식 메뉴', '유제품 없는 메뉴'],
    ['견과류 성분', '교차 접촉', '주방의 재료', '땅콩', '참깨 성분'],
    ['각자 계산', '자기 음료 값', '세 잔이 청구', '카드와 현금', '두 번 청구'],
    ['10분 안에 포장', '각각 다른 봉투', '15분 걸리는 주문', '소스를 따로 포장', '10분 안에 택시'],
]
RECALL_SIGNS = ['BAGELS', 'SANDWICH', 'BREAKFAST', 'BAKERY', 'BOOKS', 'HOTEL']


def main():
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        ctx = browser.new_context(viewport={'width': 320, 'height': 568}, reduced_motion='reduce')
        page = ctx.new_page()
        errors, requests = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: requests.append((r.url, r.post_data)))
        page.route('**/__cafe_test__', lambda route: route.fulfill(body=FIXTURE, content_type='text/html'))
        page.goto(base+'__cafe_test__')
        page.wait_for_function('window.Cafe')

        def mount(level=0, previous=None, finish_mode='success'):
            page.evaluate('''opts => {
              window.disposeCafe?.(); window.receipts=[]; window.voices=[]; window.stops=0; window.cafeClosed=0;
              window.disposeCafe = Cafe.mount({root:document.querySelector('#fixture'),
                level:opts.level,day:'2026-12-15',previous:opts.previous,
                say:(text,fail)=>{voices.push(text);window.voiceFail=fail},
                stop:()=>{stops++},close:()=>{cafeClosed++},onFinish:r=>{
                  receipts.push(r);
                  if(opts.finishMode==='throw')throw new Error('Synthetic storage failure');
                  if(opts.finishMode==='pending')return new Promise((resolve,reject)=>{
                    window.finishResolve=resolve;window.finishReject=reject;
                  });
                  return opts.finishMode!=='false';
                }});
            }''', {'level': level, 'previous': previous, 'finishMode':finish_mode})

        def action(name):
            return page.locator(f'[data-cafe="{name}"]')

        def no_overflow():
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

        def scene_matches(lesson, step):
            expect(page.locator('.cafe-props')).to_have_text(SCENE_PROPS[lesson][step])
            expect(page.locator('.cafe-scene')).to_have_attribute('role', 'img')
            description = page.locator('.cafe-scene').get_attribute('aria-label')
            assert SCENE_DETAILS[lesson][step] in description, description
            sign = RECALL_SIGNS[lesson] if step == 4 else 'BISTRO' if step == 3 else 'CAFÉ'
            expect(page.locator('.cafe-menu')).to_contain_text(sign)
            no_overflow()

        mount()
        scene_matches(0, 0)
        expect(action('start')).to_be_visible()
        assert page.evaluate('voices.length') == 0
        assert '차 주문' in page.evaluate("Cafe.label(0,'2026-12-15',null)")
        assert page.evaluate("Cafe.label(7,'2026-12-15',null) === Cafe.label(0,'2026-12-15',null)")
        assert page.evaluate("Cafe.label(0,'2026-12-15',{lesson:5,day:'2026-12-14'})") == '호텔 복습 · 10분 안에 택시 부탁하기'
        assert page.evaluate('localStorage.length') == 0
        action('start').click()
        expect(page.locator('.cafe-example')).to_be_visible()
        action('listen').click()
        assert page.evaluate('voices') == ['What can I get you?']
        page.evaluate('voiceFail()')
        expect(page.locator('.cafe-status')).to_contain_text('음성을 들을 수 없어요')
        action('next').click()
        expect(page.locator('.cafe-title')).to_contain_text('친구 두 명')
        expect(page.locator('.cafe-example')).to_be_hidden()
        expect(action('next')).to_be_hidden()
        page.locator('#cafe-draft').fill('<img src=x onerror=alert(1)> Two teas, please.')
        action('compare').click()
        expect(page.locator('.cafe-example')).to_contain_text('two iced teas')
        expect(page.locator('#cafe-draft')).to_have_value('<img src=x onerror=alert(1)> Two teas, please.')
        assert page.locator('#fixture img').count() == 0
        action('hide').click()
        expect(page.locator('.cafe-example')).to_be_hidden()
        action('compare').click()
        action('next').click()
        expect(page.locator('#cafe-draft')).to_have_value('')
        action('compare').click()
        rows = page.locator('.cafe-contrast>div')
        expect(rows).to_have_count(2)
        expect(rows.nth(0)).to_contain_text('Could we have')
        expect(rows.nth(1)).to_contain_text('I ordered')
        action('next').click()
        expect(page.locator('.cafe-title')).to_contain_text('식당')
        action('compare').click()
        action('next').click()
        assert page.evaluate('receipts') == [{'lesson': 0}]
        expect(page.locator('.cafe-save-status')).to_contain_text('내일은')
        expect(action('close')).to_have_text('오늘은 여기까지')
        action('close').click()
        assert page.evaluate('cafeClosed') == 1

        # Every lesson has independent production text, two structure rows and four scenes.
        for lesson in range(6):
            mount(level=lesson*2)
            page.locator('.cafe-picker>summary').click()
            page.locator(f'[data-cafe-lesson="{lesson}"]').click()
            for step in range(4):
                expect(page.locator('.cafe-eyebrow')).to_contain_text(f'{step+1} / 4')
                scene_matches(lesson, step)
                if step:
                    expect(page.locator('.cafe-example')).to_be_hidden()
                    page.locator('.cafe-hint>summary').click()
                    expect(page.locator('.cafe-hint p')).to_be_visible()
                    page.locator('#cafe-draft').fill('My own words.')
                    action('compare').click()
                expect(page.locator('.cafe-contrast>div')).to_have_count(2)
                no_overflow()
                action('next').click()
            assert page.evaluate('receipts') == [{'lesson': lesson}]
            scene_matches(lesson, 3)
            assert page.evaluate('voices.length') == 0

        # Async persistence cannot promise next-day recall before saving succeeds.
        def complete(mode):
            mount(finish_mode=mode)
            action('start').click()
            for step in range(4):
                if step:
                    action('compare').click()
                action('next').click()

        complete('pending')
        expect(page.locator('.cafe-save-status')).to_have_text('연습 기록을 저장하고 있어요.')
        page.evaluate('finishReject(new Error("Synthetic storage failure"))')
        expect(page.locator('.cafe-save-status')).to_contain_text('저장하지 못했어요')
        expect(page.locator('.cafe-save-status')).not_to_contain_text('내일은')
        complete('pending')
        page.evaluate('finishResolve(true)')
        expect(page.locator('.cafe-save-status')).to_contain_text('내일은')
        for mode in ['throw','false']:
            complete(mode)
            expect(page.locator('.cafe-save-status')).to_contain_text('저장하지 못했어요')
        complete('pending')
        expect(action('more')).to_have_count(0)
        page.evaluate('disposeCafe()')
        page.evaluate('finishReject(new Error("Late synthetic storage failure"))')
        expect(page.locator('.cafe-save-status')).to_have_count(0)

        # The integration root can scroll independently inside its parent dialog.
        mount()
        page.locator('#fixture').evaluate("el=>{el.style.maxHeight='300px';el.style.overflow='auto';el.scrollTop=el.scrollHeight}")
        action('start').click()
        assert page.locator('#fixture').evaluate('el=>el.scrollTop') == 0
        page.locator('#fixture').evaluate("el=>{el.style.maxHeight='';el.style.overflow=''}")

        # Next day begins with retrieval in a different place, with optional prior-expression help.
        for last in range(6):
            mount(previous={'day': '2026-12-14', 'lesson': last})
            page.locator(f'.cafe-stops [data-cafe-review="{last}"]').click()
            scene_matches(last, 4)
            expect(page.locator('.cafe-recall-note')).to_contain_text('어제')
            expect(page.locator('.cafe-example')).to_be_hidden()
            expect(page.locator('.cafe-previous')).not_to_have_attribute('open', '')
            page.locator('.cafe-previous>summary').click()
            expect(page.locator('.cafe-previous .cafe-contrast')).to_be_visible()
            action('compare').click()
            action('next').click()
            expect(action('start')).to_be_visible()
            assert page.evaluate('receipts') == [{'lesson':last,'review':'2026-12-14'}]
            expect(page.locator('.cafe-stops')).to_have_count(0)
        mount(previous={'day':'2026-12-14','lesson':0},finish_mode='pending')
        page.locator('[data-cafe-review="0"]').click()
        action('compare').click()
        action('next').click()
        expect(action('next')).to_be_disabled()
        page.evaluate('finishReject(new Error("Synthetic storage failure"))')
        expect(action('next')).to_have_text('다시 저장')
        expect(page.locator('.cafe-save-status')).to_contain_text('저장하지 못했어요')
        action('next').click()
        page.evaluate('finishResolve(true)')
        expect(page.locator('.cafe-complete')).to_be_visible()
        expect(page.locator('.cafe-stops')).to_have_count(0)
        mount(previous={'day':'2026-12-15','lesson':0})
        expect(action('start')).to_be_visible()
        mount(previous={'day':'2026-12-14','lesson':99})
        expect(action('start')).to_be_visible()
        for width,height in [(320,568),(360,800),(1280,800)]:
            page.set_viewport_size({'width':width,'height':height})
            for theme in ['light','dark']:
                page.evaluate('(theme)=>document.documentElement.dataset.theme=theme',theme)
                mount(10)
                action('start').click()
                no_overflow()
                action('next').click()
                action('compare').click()
                no_overflow()
                action('example').click()
                page.evaluate('window.lateFailure=voiceFail; disposeCafe(); lateFailure()')
                expect(page.locator('#fixture')).to_be_empty()
        assert page.evaluate('localStorage.length') == 0
        assert not any(body for _,body in requests), requests
        assert all(url.startswith(base) for url,_ in requests), requests
        assert not errors, errors
        ctx.close()
        browser.close()
    print('CAFE_BROWSER_OK: six lessons, 30 matching scene props/signs/descriptions, transfer recall, hints, manual voice/failure, cleanup, no draft storage/network, light/dark 320–1280px')


if __name__ == '__main__':
    main()
