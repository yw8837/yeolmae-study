"""Picnic contract checks, using only a disposable browser and generated fixture.

Run after integration: python -X utf8 tests/picnic-browser.py
The HTTP server and browser channel match tests/browser.py; no real profiles open.
"""
from browser import BROWSER_CHANNEL, serving
from playwright.sync_api import sync_playwright, expect


def fixture(page, base, *, aloud=True, cards=None, earned=0):
    cards = cards or [
        {'id': 'apple', 'term': '사과', 'picture': '🍎'},
        {'id': 'banana', 'term': '바나나', 'picture': '🍌'},
        {'id': 'grape', 'term': '포도', 'picture': '🍇'},
    ]
    markup = ('<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
                     '<dialog open style="padding:12px;width:calc(100% - 20px);max-width:460px;'
                     'max-height:calc(100dvh - 20px);overflow:auto;box-sizing:border-box">'
                     '<button data-mini-close style="min-height:48px">닫기</button>'
                     '<div id="fixture"></div></dialog>')
    page.route(base + 'picnic-fixture', lambda route: route.fulfill(content_type='text/html', body=markup))
    page.goto(base + 'picnic-fixture')
    page.add_style_tag(url=base + 'picnic.css')
    page.add_script_tag(url=base + 'picnic.js')
    page.evaluate('''(options)=>{
      window.picnicQA={calls:[],results:[],fails:false,stops:0,closed:0,current:'',earned:options.earned,rewarded:false};
      const qa=window.picnicQA;
      window.cleanupPicnic=Picnic.mount({root:document.querySelector('#fixture'),
        cards:options.cards,aloud:options.aloud,day:'2026-12-15',earned:options.earned,
        say:(term,onFail,onEnd)=>{qa.calls.push(term);qa.current=term;qa.failure=onFail;
          if(qa.fails)onFail();else onEnd();},
        stop:()=>qa.stops++,close:()=>qa.closed++,onFinish:result=>{
          qa.results.push(result);if(qa.saveFails)throw Error('fixture save failure');
          if(!qa.rewarded){qa.earned++;qa.rewarded=true;}return qa.earned;
        }});
    }''', {'cards': cards, 'aloud': aloud, 'earned': earned})


def learn(page, count=3):
    for _ in range(count):
        page.locator('[data-picnic-action=learn-next]').click()
    expect(page.locator('[data-picnic-choice]')).to_have_count(count)


def right(page):
    target = page.evaluate('picnicQA.current')
    page.get_by_role('button', name=target, exact=True).click()


def finish(page, *, remaining):
    for i in range(remaining):
        right(page)
        if i + 1 < remaining:
            page.locator('[data-picnic-action=more]').click()
    expect(page.locator('[data-picnic-action=again]')).to_be_visible()


def main():
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        ctx = browser.new_context(viewport={'width': 320, 'height': 568}, reduced_motion='reduce')
        page = ctx.new_page()
        page.set_default_timeout(4500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))

        fixture(page, base)
        expect(page.locator('.picnic-learn-card')).to_contain_text('사과')
        expect(page.locator('.picnic-learn-card svg').first).to_be_visible()
        learn(page)
        # First answer is wrong, followed by a correct retry: never independent.
        target = page.evaluate('picnicQA.current')
        wrong = page.locator('[data-picnic-choice]')
        for item in wrong.all():
            if item.get_attribute('aria-label') != target:
                item.click()
                break
        expect(page.locator('.picnic-miss')).to_have_count(1)
        right(page)
        page.locator('[data-picnic-action=more]').click()
        # Explicit picture help is separate from a first independent answer.
        page.locator('[data-picnic-action=hint]').click()
        expect(page.locator('.picnic-sample')).to_have_count(1)
        right(page)
        page.locator('[data-picnic-action=more]').click()
        finish(page, remaining=2)
        assert page.evaluate('picnicQA.results') == [{'independent': 2, 'total': 4}]
        expect(page.locator('[data-picnic-stamps]')).to_contain_text('모은 날 1일')
        page.locator('[data-picnic-collected]').first.click()
        assert page.evaluate('picnicQA.results.length') == 1
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.evaluate("document.documentElement.dataset.theme='dark'")
        assert page.locator('.picnic-primary').evaluate("el=>getComputedStyle(el).color") == 'rgb(255, 255, 255)'
        page.evaluate("delete document.documentElement.dataset.theme")

        # Retrying reshuffles a fresh complete round; same-day stamps do not increase.
        page.locator('[data-picnic-action=again]').click()
        finish(page, remaining=4)
        assert page.evaluate('picnicQA.results')[-1] == {'independent': 4, 'total': 4}
        assert page.evaluate('picnicQA.results.length') == 2
        expect(page.locator('[data-picnic-stamps]')).to_contain_text('모은 날 1일')
        page.locator('[data-picnic-action=close]').click()
        assert page.evaluate('picnicQA.closed') == 1

        # Two arbitrary words, no automatic sound, failed manual sound gets a picture hint.
        fixture(page, base, aloud=False, cards=[
            {'id': 'cat', 'term': '고양이', 'picture': '🐱'},
            {'id': 'dog', 'term': '강아지', 'picture': '🐶'},
        ])
        assert page.evaluate('picnicQA.calls.length') == 0
        page.locator('[data-picnic-action=learn-sound]').click()
        assert page.evaluate('picnicQA.calls') == ['고양이']
        learn(page, count=2)
        assert page.evaluate('picnicQA.calls.length') == 1
        page.locator('[data-picnic-choice]').first.click()
        expect(page.locator('.picnic-sample')).to_have_count(1)
        expect(page.locator('[data-picnic-choice]')).to_have_count(2)
        assert page.evaluate('picnicQA.calls.length') == 1
        page.evaluate('picnicQA.fails=true')
        page.locator('[data-picnic-action=replay]').click()
        expect(page.locator('.picnic-sample')).to_have_count(1)
        expect(page.locator('[data-picnic-status]')).to_contain_text('소리가 안 들려요')
        right(page)
        page.locator('[data-picnic-action=more]').click()
        for _ in range(2):
            page.locator('[data-picnic-action=replay]').click()
            right(page)
            if page.locator('[data-picnic-action=more]').count():
                page.locator('[data-picnic-action=more]').click()
        assert page.evaluate('picnicQA.results') == [{'independent': 0, 'total': 3}]
        page.evaluate('cleanupPicnic()')
        expect(page.locator('#fixture')).to_be_empty()

        # Two queued clicks from one DOM button cannot skip the next learning card.
        fixture(page, base)
        page.locator('[data-picnic-action=learn-next]').evaluate('(b)=>{b.click();b.click();}')
        expect(page.locator('.picnic-learn-card')).to_contain_text('바나나')
        page.locator('[data-picnic-action=learn-next]').click()
        page.locator('[data-picnic-action=learn-next]').click()
        # A double click cannot carry over to the next question or submit twice.
        target = page.evaluate('picnicQA.current')
        page.get_by_role('button', name=target, exact=True).evaluate('(b)=>{b.click();b.click();}')
        expect(page.locator('[data-picnic-action=more]')).to_be_visible()
        assert page.evaluate('picnicQA.results.length') == 0
        page.locator('[data-picnic-action=more]').click()
        finish(page, remaining=3)
        assert page.evaluate('picnicQA.results') == [{'independent': 4, 'total': 4}]
        # An old sound failure may not leak a clue into a newer screen.
        page.locator('[data-picnic-action=again]').click()
        page.evaluate('picnicQA.oldFailure=picnicQA.failure')
        right(page)
        page.locator('[data-picnic-action=more]').click()
        page.evaluate('picnicQA.oldFailure()')
        expect(page.locator('.picnic-sample')).to_have_count(0)
        page.evaluate('cleanupPicnic();picnicQA.failure()')
        expect(page.locator('#fixture')).to_be_empty()

        # The returned cumulative day count determines the visible sticker.
        fixture(page, base, earned=1)
        learn(page)
        finish(page, remaining=4)
        expect(page.locator('.picnic-sticker')).to_have_text('🌼')
        expect(page.locator('[data-picnic-reward]')).to_have_attribute('data-picnic-reward', 'saved')
        expect(page.locator('[data-picnic-stamps]')).to_contain_text('모은 날 2일')
        fixture(page, base, earned=1)
        page.evaluate('picnicQA.saveFails=true')
        learn(page)
        finish(page, remaining=4)
        expect(page.locator('[data-picnic-reward]')).to_have_attribute('data-picnic-reward', 'failed')
        expect(page.locator('.picnic-sticker')).to_have_text('🧺')
        expect(page.locator('[data-picnic-stamps]')).to_contain_text('저장하지 못했어요')
        assert not errors, errors
        ctx.close()
        browser.close()
    print('Picnic: first attempts, hints, silent mode, failures, two words, replay, double clicks, cleanup passed')


if __name__ == '__main__':
    main()
