"""Notebook entry, help, late dictionary responses and saved work in anonymous profiles."""
import argparse
import base64
from datetime import datetime, timezone, timedelta
import hashlib

from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until

START = datetime(2026, 3, 1, 12, tzinfo=timezone.utc)
PROFILE = "studyCloudLocal.snapshot().profiles[0]"
SEARCH = "malssi-lexicon[data-mode=catalog]"
RETRY = "[data-dictionary] .secondary"


def above_menu(page, *selectors):
    page.evaluate("document.fonts.ready")
    for selector in selectors:
        target = page.locator(selector)
        expect(target).to_be_visible()
        bounds = target.evaluate("""el => {
          const r=el.getBoundingClientRect(), bar=document.querySelector('.mobile-nav');
          return {top:r.top,bottom:r.bottom,limit:bar.getBoundingClientRect().top,scroll:scrollY};
        }""")
        assert 0 <= bounds["top"] < bounds["bottom"] <= bounds["limit"], (selector,bounds)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")


def first(page, lang, requests):
    f = page.locator
    expect(f("#word-level")).to_have_attribute("data-lang-code",lang)
    if lang == "ko":
        above_menu(page,".young-start")
        f(".young-start").tap()
        expect(f(".young-term")).to_have_text("나비")
        above_menu(page,"[data-action=findYoungWord]")
        expect(f("[data-action=findYoungWord] .choices")).to_have_count(1)
        f("[data-action=findYoungWord]").tap()
        above_menu(page,".young-choices")
        right = '[data-young-choice="ko-word-0-0"]'
        f(".young-choice:not("+right+")").first.tap()
        expect(f(".young-choice-help")).to_contain_text("한 번 더")
        f(right).tap()
    else:
        above_menu(page,"#word-input","[data-unknown]","#word-answer .primary")
        expect(f("[data-unknown]")).to_contain_text("답 보기")
        f("[data-unknown]").tap()
        expect(f("[data-word-feedback]")).to_contain_text("정답 수는 그대로예요")
        above_menu(page,".word-picture","[data-action=hearWord]","[data-action=hearExample]")
    above_menu(page,"[data-action=nextWord]")
    current = page.evaluate(PROFILE)
    record, = current["wordMemory"]["records"]
    assert current["correct"] == current["answered"] == record["checks"] == 0
    assert record["firstCheck"] is None
    if lang == "ko":
        assert "baseline" not in record
    else:
        assert record["baseline"] is False
    assert not requests and page.evaluate("!window.MALSSI_LEXICON")
    f("[data-action=nextWord]").tap()
    expect(f(".young-term" if lang=="ko" else "#word-input")).to_be_visible()
    assert not requests
    print("FIRST_WORD_OK",lang,"320x568","no dictionary request, no independent credit")


def saved(page, base, requests):
    f = page.locator
    page.goto(base+"?lang=en#words")
    f("#word-input").fill("bo")
    wait_until(page,PROFILE+".wordDraft?.text==='bo'")
    f(".word-catalog>summary").tap()
    expect(f(RETRY)).to_be_visible()
    assert len(requests) == 1
    expect(f("#word-input")).to_have_value("bo")
    # A second failure (e.g. stale digest) offers a user-initiated reload.
    f(RETRY).tap()
    expect(f("[data-reload-words]")).to_be_visible()
    assert page.evaluate("!window.badDictionary")
    with page.expect_navigation():
        f("[data-reload-words]").tap()
    expect(f("#word-input")).to_have_value("bo")
    assert len(requests) == 2
    f(".word-catalog>summary").tap()
    expect(f(RETRY)).to_be_visible()
    f(RETRY).tap()
    search = f(SEARCH+" input")
    expect(search).to_be_visible()
    expect(f("#word-input")).to_have_value("bo")
    assert len(requests) == 4
    assert page.evaluate("""() => MALSSI_LEXICON.length===Object.keys(MALSSI_WORD_INDEX).length &&
        MALSSI_LEXICON.every(e=>MALSSI_WORD_INDEX[e.id]===e.term && e.id.startsWith('lex-'+e.lang+'-'))""")
    digest = hashlib.sha256((ROOT/"site"/"word-lexicon.js").read_bytes()).digest()
    assert page.evaluate("MALSSI_WORD_INTEGRITY") == "sha256-"+base64.b64encode(digest).decode()
    word = page.evaluate("MALSSI_LEXICON.find(e=>e.lang==='en' && e.term==='zipper').id")
    search.fill("zipper")
    f(f'{SEARCH} [data-lookup="{word}"]').tap()
    expect(f("[data-word-feedback] h2")).to_have_text("zipper")
    f("[data-action=nextWord]").tap()
    page.clock.set_fixed_time(START+timedelta(minutes=10))
    page.reload()
    expect(f("#word-answer")).to_have_attribute("data-id",word)
    f("#word-input").fill("zip")
    wait_until(page,PROFILE+".wordDraft?.text==='zip'")
    before = page.evaluate(PROFILE)
    page.goto(base)
    expect(f("#lobby-title")).to_be_visible()
    page.goto(base+"#review")
    due = f("[data-open-words=en]")
    expect(due).to_contain_text("1개")
    assert len(requests)==5
    due.tap()
    expect(f(RETRY)).to_be_visible()
    expect(f("#word-answer")).to_have_count(0)
    for go in ["flash","graded"]:
        expect(f(".word-jumps [data-go="+go+"]")).to_be_visible()
    assert page.evaluate("studyCloudLocal.canSave()")
    failed = page.evaluate(PROFILE)
    for key in ["wordMemory","wordDraft","answered","correct"]:
        assert before[key] == failed[key], key
    f(RETRY).tap()
    expect(f("#word-answer")).to_have_attribute("data-id",word)
    expect(f("#word-input")).to_have_value("zip")
    assert len(requests)==7
    assert page.evaluate(PROFILE+".wordMemory") == before["wordMemory"]
    print("DICTIONARY_DRAFT_OK",word,"1 due, SRI, explicit retry, preserved draft")


def late(page, base, requests):
    f = page.locator
    page.goto(base+"?lang=en#words")
    f(".word-catalog>summary").tap()
    expect(f("[data-dictionary]")).to_have_attribute("aria-busy","true")
    f('[data-lang=ko]:visible').tap()
    expect(f(".young-start")).to_be_visible()
    f(".young-caregiver>summary").tap()
    f(".word-catalog>summary").tap()
    expect(f(SEARCH+" input")).to_be_visible()
    assert len(requests)==1
    requests[0].continue_()
    wait_until(page,"!!window.MALSSI_LEXICON")
    f(SEARCH+" input").fill("나비")
    expect(f(SEARCH+' [data-lookup="ko-word-0-0"]')).to_be_visible()
    expect(f("#word-level")).to_have_attribute("data-lang-code","ko")
    print("LATE_DICTIONARY_OK","Korean search after English response")


def run(browser,base,case):
    ctx = browser.new_context(viewport={"width":320,"height":568},is_mobile=True,has_touch=True,
                              reduced_motion="reduce",service_workers="block")
    page = ctx.new_page()
    page.clock.set_fixed_time(START)
    errors,requests = [],[]
    page.on("pageerror",lambda e:errors.append(str(e)))

    def intercept(route):
        requests.append(route)
        if case=="late":
            return
        if case=="saved" and len(requests) in [4,5,7]:
            route.continue_()
        elif case=="saved" and len(requests)==2:
            route.fulfill(content_type="application/javascript",body="window.badDictionary=true;")
        else:
            route.abort()
    page.route("**/word-lexicon.js",intercept)
    try:
        if case=="portable":
            # WebKit's offline emulator also rejects file: navigations on Windows.
            # Deny every HTTP(S) request while still allowing the local document.
            if browser.browser_type.name=="webkit":
                ctx.route("http://**",lambda r:r.abort())
                ctx.route("https://**",lambda r:r.abort())
            else:
                ctx.set_offline(True)
            page.goto(base+"?lang=en#words")
            page.locator("#word-level").select_option("6")
            page.locator(SEARCH+" input").fill("zipper")
            expect(page.locator('[data-lookup="lex-en-04238321-n-5827d8b6"]')).to_be_visible()
            assert not requests
            print("PORTABLE_DICTIONARY_OK","built-in definitions, offline")
        elif case=="saved":
            saved(page,base,requests)
        elif case=="late":
            late(page,base,requests)
        else:
            if case=="en":
                page.goto(base)
                expect(page.locator("#lobby-title")).to_be_visible()
                page.goto(base+"?lang=en#flash")
                expect(page.locator(".flash-sheet h2")).to_be_visible()
            page.goto(base+"?lang="+case+"#words")
            first(page,case,requests)
        assert not errors,errors
    finally:
        ctx.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("url",nargs="?")
    parser.add_argument("--webkit",action="store_true")
    args=parser.parse_args()
    with serving() as local, sync_playwright() as pw:
        browser=pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        if not args.url:
            run(browser,(ROOT/"열매스터디.html").as_uri(),"portable")
        for case in ["en","ja","ko","saved","late"]:
            run(browser,args.url or local,case)
        browser.close()
        print("DICTIONARY_ENTRY_OK","webkit" if args.webkit else "chromium")
