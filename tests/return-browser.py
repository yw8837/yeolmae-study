"""Returning from a break, across languages and across the midnight boundary."""
from datetime import datetime, timedelta, timezone
import sys
from browser import BROWSER_CHANNEL, choose_language, expect, serving, sync_playwright, wait_until


def verify(browser, url):
    page=browser.new_page(viewport=dict(width=360,height=800),has_touch=True,is_mobile=True,
                          reduced_motion="reduce",color_scheme="light",service_workers="block")
    failures=[]
    page.on("pageerror",lambda e:failures.append(str(e)))
    start=datetime(2026,12,10,3,tzinfo=timezone.utc)
    page.clock.set_fixed_time(start)
    page.goto(url)
    def tap(selector):
        page.locator(selector).tap()
    def rate(op):
        term=page.locator(".flash-sheet h2").inner_text()
        tap("[data-flash=flip]")
        expect(page.locator(".flash-answer")).to_be_visible()
        tap(f"[data-flash={op}]")
        return term
    def stable():
        return page.evaluate("""()=>{const {answered,xp,gradedVocab,cards,result}=studyCloudLocal.snapshot().profiles[0];
                                return {answered,xp,gradedVocab,cards,result}}""")
    def fit():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),page.viewport_size
    def main():
        tap(".wordmark")
        expect(page.locator("#lobby-title")).to_be_visible()
    choose_language(page,"ja")
    page.select_option("#desk-level","4")
    expect(page.locator("#desk-level")).to_have_value("4")
    tap("#trial-round [type=submit]")
    expect(page.locator("#graded-level")).to_have_value("4")
    tap("[data-graded=next]")
    expect(page.locator(".graded-step")).to_contain_text("2 / 5")
    main()
    expect(page.locator("#lobby-title")).to_contain_text("4개")
    before=stable()
    tap("[data-quick][data-entry-view=flash]")
    expect(page.locator(".flash-head select")).to_have_value("4")
    terms=[rate("again") for _ in range(4)]
    rate("know")
    expect(page.locator(".flash-finish .study-week .ripe")).to_have_count(1)
    tap("[data-harvest]")
    expect(page.locator("dialog[open] [data-pair]")).to_have_count(10)
    for i in range(5):
        for side in ["term","clue"]:
            tap(f'[data-side="{side}"][data-pair="{i}"]')
    expect(page.locator(".fruit-done")).to_contain_text("열매 5개")
    tap(".fruit-done [data-close]")
    main()
    tap("[data-action=nextFlash]")
    expect(page.locator(".flash-progress")).to_contain_text("6–10")
    terms.append(rate("again"))
    current=page.locator(".flash-sheet h2").inner_text()
    # Previous clients have only the per-level run. Restore saved words from it.
    main()
    choose_language(page,"en")
    expect(page.locator("[data-go=marked]")).to_have_count(0)
    tap("[data-quick][data-entry-view=flash]")
    old=rate("again")
    wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.en.saved?.length===1")
    page.evaluate("""()=>{
        const db=JSON.parse(localStorage.getItem('malssi-garden-v2')), p=db.profiles[0];
        for(const [lang,state] of Object.entries(p.flashCards))
          for(const [field,value] of Object.entries(state))
            if(!(lang==='en' && field==='saved')) localStorage.setItem(
              'flash-v1:'+p.id+':'+lang+(field==='level'?'':':'+field),JSON.stringify(value));
        delete p.flashCards;
        localStorage.setItem('malssi-garden-v2',JSON.stringify(db));
    }""")
    page.reload()
    main()
    tap("[data-go=marked]")
    expect(page.locator(".flash-sheet h2")).to_have_text(old)
    main()
    choose_language(page,"ja")
    tap(".desk-links [data-go=review]")
    expect(page.locator(".review-saved")).to_contain_text(f"다시 볼 단어 {len(terms)}개")
    tap(".review-saved [data-go=marked]")
    assert rate("know")==terms[0]
    assert rate("again")==terms[1]
    main()
    expect(page.locator(".desk-review")).to_contain_text("1개")
    page.reload()
    tap("[data-go=marked]")
    assert rate("know")==terms[2]
    main()
    page.clock.set_fixed_time(start+timedelta(days=1))
    page.reload()
    expect(page.locator(".desk-review")).to_contain_text("3개")
    expect(page.locator("#lobby-title")).to_contain_text("4개")
    for theme in ["light","dark"]:
        if theme=="dark":
            tap("[data-action=theme]")
        expect(page.locator("html")).to_have_attribute("data-theme",theme)
        for w,h in [(320,568),(360,800),(390,844),(768,1024),(1280,800)]:
            page.set_viewport_size(dict(width=w,height=h))
            fit()
            box=page.locator("#trial-round [data-go=flash]").bounding_box()
            assert box["y"]+box["height"]<=h
            assert page.locator(".desk-tabs button,.quick-study a,.desk-review,.lobby-mast button").evaluate_all(
                "bs=>bs.every(b=>b.offsetHeight>=44 && b.offsetWidth>=44)")
    page.set_viewport_size(dict(width=360,height=800))
    tap("[data-go=marked]")
    assert rate("know")==terms[1]  # the word flagged twice goes first
    page.reload()
    assert {rate("know"),rate("know")}==set(terms[3:])
    expect(page.locator(".flash-finish .study-week .ripe")).to_have_count(2)
    fit()
    main()
    expect(page.locator("[data-go=marked]")).to_have_count(0)
    tap("#trial-round [data-go=flash]")
    expect(page.locator(".flash-sheet h2")).to_have_text(current)
    assert stable()==before
    assert not failures,failures
    page.context.close()
    print("RETURN_OK N1, five saved words across sets, prior storage, language isolation, priority, daily growth, matching, progress and scores")


def verify_interrupted_flash(browser, url):
    # An external tab owns the real storage lock: the rating cannot commit before reload.
    for conflict in [None, "tab", "account"]:
        ctx=browser.new_context(service_workers="block")
        page=ctx.new_page()
        page.goto(url)
        choose_language(page,"en")
        page.locator("[data-quick][data-entry-view=flash]").click()
        wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.en?.last==='flash'")
        first=page.locator(".flash-sheet h2").inner_text()
        holder=ctx.new_page()
        holder.goto(url)
        holder.evaluate("""()=>{navigator.locks.request('malssi-garden-v2',()=>{
            window.held=true;return new Promise(r=>window.unlock=r)});}""")
        wait_until(holder,"window.held===true")
        page.locator("[data-flash=flip]").click()
        # Synchronous dispatch exposes the exact interruption boundary, without a timing delay.
        page.evaluate("document.querySelector('[data-flash=again]').click()")
        assert page.evaluate("JSON.parse(sessionStorage.getItem('malssi-flash-pending')).term")==first
        assert page.evaluate("JSON.parse(localStorage.getItem('malssi-garden-v2')).profiles[0].flashCards.en['0'].pos")==0
        if conflict=="account":
            page.evaluate("""()=>{const key='malssi-flash-pending',r=JSON.parse(sessionStorage.getItem(key));
                r.owner='another-disposable-account';sessionStorage.setItem(key,JSON.stringify(r))}""")
        page.reload(wait_until="domcontentloaded")
        if conflict=="tab":
            holder.evaluate("""()=>{const key='malssi-garden-v2',db=JSON.parse(localStorage.getItem(key));
                db.profiles[0].name='다른 탭';localStorage.setItem(key,JSON.stringify(db))}""")
        holder.evaluate("window.unlock()")
        expect(page.locator(".flash-sheet h2")).to_be_visible()
        wait_until(page,"sessionStorage.getItem('malssi-flash-pending')===null")
        state=page.evaluate("studyCloudLocal.snapshot().profiles[0]")
        if conflict:
            expect(page.locator(".flash-sheet h2")).to_have_text(first)
            assert state["flashCards"]["en"]["0"]["pos"]==0
            assert not state["flashCards"]["en"].get("saved")
            if conflict=="tab": assert state["name"]=='다른 탭'
        else:
            assert state["flashCards"]["en"]["0"]["pos"]==1
            assert state["flashCards"]["en"]["history"]["en/"+first]==1
            second=page.locator(".flash-sheet h2").inner_text()
            assert second!=first
            page.reload()
            expect(page.locator(".flash-sheet h2")).to_have_text(second)
            state=page.evaluate("studyCloudLocal.snapshot().profiles[0]")
            assert state["flashCards"]["en"]["0"]["pos"]==1
            assert state["flashCards"]["en"]["history"]["en/"+first]==1
        ctx.close()
    print("FLASH_INTERRUPTION_OK locked reload, exactly-once replay, stale tab and account rejection")


if __name__=="__main__":
    with serving() as local, sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser,sys.argv[1] if len(sys.argv)>1 else local)
        verify_interrupted_flash(browser,sys.argv[1] if len(sys.argv)>1 else local)
        browser.close()
