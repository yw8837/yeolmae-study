"""Independent recall, language changes and retired daily timer compatibility."""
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
        p.goto(url,timeout=30000)
        def tap(sel): p.locator(sel).tap()
        def flash(op): tap(f'[data-flash="{op}"]')
        def profile(): return p.evaluate("studyCloudLocal.snapshot().profiles[0]")
        retired_controls = "[data-clock],[data-clock-label],.clock-row,.session-clock,.time-panel,#clock-min"
        def no_daily_timer():
            expect(p.locator(retired_controls)).to_have_count(0)
            expect(p.get_by_text("하루 타이머", exact=False)).to_have_count(0)
            expect(p.get_by_text("하루 제한", exact=False)).to_have_count(0)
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
                expect(select).to_be_enabled()
                select.select_option(str(i))
                expect(select).to_be_enabled()
                expect(select).to_have_value(str(i))
                assert p.locator(".flash-sheet h2").inner_text()
                # An already selected first card has no saved override yet.
                assert profile()["gradedVocab"]["levels"].get(lang,0)==i,(lang,i)
                assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            select.select_option("0")
            expect(select).to_be_enabled()
        expect(p.locator(".flash-progress")).to_contain_text("6–10")
        after=profile()
        # All three selectors were deliberately reset to the first level.
        # Flipping and rating flashcards must not add quiz results or points.
        assert "gradedVocab" not in before
        assert after["gradedVocab"]=={"version":1,"levels":{"ko":0,"en":0,"ja":0},"cards":{},"runs":{}}
        for key in ["xp","cards","result","answered","correct"]:
            assert after.get(key)==before.get(key),key
        # A formerly exhausted stop setting must remain untouched and never block learning.
        legacy=p.evaluate("""() => {
            const key='study-clock-v1:'+studyCloudLocal.snapshot().profiles[0].id;
            const value=JSON.stringify({day:new Date().toDateString(),limit:1,rest:true,elapsed:61000,notified:true});
            localStorage.setItem(key,value);
            return {key,value};
        }""")
        p.reload()
        no_daily_timer()
        p.clock.fast_forward(30*60*1000)
        no_daily_timer()
        expect(p.locator(".flash-sheet h2")).to_be_visible()
        flash("flip")
        expect(p.locator(".flash-answer")).to_be_visible()
        flash("know")
        for screen in ["lobby","account","settings","home","basics"]:
            p.goto(url+"#"+screen)
            expect(p.locator(".page-"+screen)).to_be_visible()
            no_daily_timer()
            p.clock.run_for(61000)
            no_daily_timer()
            expect(p.locator(".page-"+screen)).to_be_visible()
            expect(p.locator(".time-panel[open]")).to_have_count(0)
            if screen in ["account","settings"]:
                expect(p.locator("study-account")).to_be_visible()
        assert p.evaluate("key=>localStorage.getItem(key)",legacy["key"])==legacy["value"]
        tap(".wordmark")
        choose_language(p,"ja")
        tap('[data-quick][data-entry-view=courses]')
        expect(p.locator("[data-exam-course=jlpt]")).to_have_attribute("open","")
        assert not errors,errors
        b.close()
    print("DESK_OK 33 bands, retry, resume, no score change, retired timer absent, legacy stop setting ignored and preserved")

if __name__=="__main__":
    if len(sys.argv)>1: verify(sys.argv[1])
    else:
        with serving() as url: verify(url)
