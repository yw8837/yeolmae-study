"""Disposable profile tests for personal flash backups and legacy isolation."""
from browser import BROWSER_CHANNEL, choose_language, expect, serving, sync_playwright, wait_until


def verify(browser, url):
    ctx=browser.new_context(service_workers="block")
    page=ctx.new_page()
    page.on("dialog",lambda d:d.accept())
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url)
    choose_language(page,"en")
    page.locator("[data-quick][data-entry-view=flash]").click()
    first=page.locator(".flash-sheet h2").inner_text()
    wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.en?.last==='flash'")
    assert page.evaluate("""()=>{const before=JSON.stringify(localStorage);studyCloudLocal.snapshot();
        studyCloudLocal.snapshot();return JSON.stringify(localStorage)===before}""")
    page.locator("[data-flash=flip]").click()
    page.locator("[data-flash=again]").click()
    second=page.locator(".flash-sheet h2").inner_text()
    wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.en['0']?.pos===1")
    original=page.evaluate("studyCloudLocal.snapshot()")
    state=original["profiles"][0]["flashCards"]["en"]
    assert state["saved"]==["en/"+first] and state["history"]["en/"+first]==1
    assert state["0"]["pos"]==1 and state["last"]=="flash"
    assert page.evaluate("JSON.stringify(studyCloudLocal.snapshot())") == page.evaluate("JSON.stringify(studyCloudLocal.snapshot())")
    page.locator("[data-flash=flip]").click()
    page.locator("[data-flash=again]").click()
    wait_until(page,"studyCloudLocal.snapshot().profiles[0].flashCards.en['0']?.pos===2")
    assert page.evaluate("async p=>(await studyCloudLocal.restore(p)).ok",original)
    page.goto(url+"#flash")
    expect(page.locator(".flash-sheet h2")).to_have_text(second)
    assert page.evaluate("studyCloudLocal.snapshot().profiles[0].flashCards.en.saved")==["en/"+first]
    # A previous backup has no flash state. Legacy device keys must never refill it.
    empty=page.evaluate("studyCloudLocal.snapshot()")
    del empty["profiles"][0]["flashCards"]
    page.evaluate("""p=>localStorage.setItem('flash-v1:'+p.id+':en:saved',JSON.stringify(['en/foreign']))""",original["profiles"][0])
    assert page.evaluate("async p=>(await studyCloudLocal.restore(p)).ok",empty)
    page.reload()
    assert page.evaluate("studyCloudLocal.snapshot().profiles[0].flashCards.en?.saved || []")==[]
    # Invalid language keys and cross-language card IDs are rejected before replacement.
    invalid={"offset":0,"queue":["en/word"],"pos":0,"again":[]}
    invalid_cases=[{"xx":{}},{"en":{"saved":["ja/foreign"]}},{"en":{"history":{"en/a":-1}}}]
    invalid_cases.extend({"en":{"practice":{**invalid,**change}}} for change in
        [{"day":"yesterday"},{"extra":2},{"past":["ja/foreign"]},{"past":["en/a","en/a"]}])
    for bad in invalid_cases:
        payload=page.evaluate("studyCloudLocal.snapshot()")
        payload["profiles"][0]["flashCards"]=bad
        assert page.evaluate("async p=>(await studyCloudLocal.restore(p)).reason",payload)=="invalid"
    assert not errors,errors
    ctx.close()
    print("FLASH_BACKUP_OK progress, retries, counts, restore replacement, old-backup isolation, validation")


if __name__=="__main__":
    with serving() as url, sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser,url)
        browser.close()
