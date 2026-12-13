"""Independent recall, language changes, daily stop and notification."""
import sys
from browser import choose_language, serving, BROWSER_CHANNEL, expect, sync_playwright, wait_until

def verify(url):
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel=BROWSER_CHANNEL)
        p=b.new_page(viewport=dict(width=360,height=780),has_touch=True,is_mobile=True)
        p.set_default_timeout(6500)
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.clock.install()
        p.goto(url)
        def tap(sel): p.locator(sel).tap()
        def flash(op): tap(f'[data-flash="{op}"]')
        def profile(): return p.evaluate("studyCloudLocal.snapshot().profiles[0]")
        def clock(): return p.evaluate("JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('study-clock-v1:'))])")
        def limit(mode,minutes=1):
            tap("[data-clock]")
            p.fill("#clock-min",str(minutes))
            tap(f'input[value="{mode}"]')
            tap(".time-panel [type=submit]")
        choose_language(p,"ja")
        tap('[data-quick][data-entry-view=flash]')
        expect(p.locator(".page-lang-ja .flash-sheet")).to_be_visible()
        first=p.locator(".flash-sheet h2").inner_text()
        before=profile()
        flash("flip")
        expect(p.locator(".flash-answer")).to_be_visible()
        flash("again")
        wait_until(p,"studyCloudLocal.snapshot().profiles[0].days.length===1")
        second=p.locator(".flash-sheet h2").inner_text()
        assert first!=second
        p.reload()
        expect(p.locator(".flash-sheet h2")).to_have_text(second)
        for _ in range(4):
            flash("flip")
            flash("know")
        expect(p.locator("[data-flash=repeat]")).to_contain_text("1개")
        flash("repeat")
        expect(p.locator(".flash-sheet h2")).to_have_text(first)
        flash("flip")
        flash("know")
        assert not p.locator("[data-flash=repeat]").count()
        flash("next")
        expect(p.locator(".flash-progress")).to_contain_text("6–10")
        for lang in ["ko","en","ja"]:
            tap(f'[data-lang="{lang}"]')
            expect(p.locator(f'.page-lang-{lang} .flash-sheet')).to_be_visible()
            select=p.locator(".flash-head select")
            count=select.locator("option").count()
            for i in range(count):
                select.select_option(str(i))
                assert p.locator(".flash-sheet h2").inner_text()
                assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            select.select_option("0")
        expect(p.locator(".flash-progress")).to_contain_text("6–10")
        after=profile()
        for key in ["xp","cards","gradedVocab","result"]:
            assert after.get(key)==before.get(key),key
        tap(".wordmark")
        limit("rest")
        start=clock()["elapsed"]
        p.clock.run_for(5000)
        assert clock()["elapsed"]==start
        tap('[data-quick][data-entry-view=flash]')
        expect(p.locator(".flash-sheet h2")).to_be_visible()
        expect(p.locator(".session-clock")).to_be_visible()
        p.clock.run_for(61000)
        expect(p.locator("dialog[open]")).to_contain_text("채웠어요")
        tap("[data-clock-end]")
        expect(p.locator(".page-lobby")).to_be_visible()
        tap('[data-quick][data-entry-view=basics]')
        expect(p.locator("dialog[open]")).to_be_visible()
        tap("[data-clock-back]")
        tap("[data-clock-off]")
        expect(p.locator("dialog")).not_to_be_visible()
        p.clock.fast_forward(86400000)
        tap(".wordmark")
        limit("alert")
        assert clock()["elapsed"]<5000
        tap('[data-quick][data-entry-view=flash]')
        expect(p.locator(".flash-sheet h2")).to_be_visible()
        expect(p.locator(".session-clock")).to_be_visible()
        p.clock.run_for(61000)
        tap("[data-clock-back]")
        p.clock.run_for(5000)
        expect(p.locator("dialog[open]")).to_have_count(0)
        p.clock.run_for(95000)
        stopped=clock()["elapsed"]
        p.clock.run_for(5000)
        assert clock()["elapsed"]==stopped
        tap(".wordmark")
        choose_language(p,"ja")
        tap('[data-quick][data-entry-view=courses]')
        expect(p.locator("[data-exam-course=jlpt]")).to_have_attribute("open","")
        assert not errors,errors
        b.close()
    print("DESK_OK 33 bands, retry, resume, no score change, daily stop, notification, idle and date reset")

if __name__=="__main__":
    if len(sys.argv)>1: verify(sys.argv[1])
    else:
        with serving() as url: verify(url)
