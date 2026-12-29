"""Disposable browser only. Verify the card remains playable if storage goes away."""
import json
import sys
from browser import BROWSER_CHANNEL, KEY, ROOT, expect, serving, sync_playwright, wait_until

FAULT="""({key,mode})=>{
    const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
    window.readCount=0;
    window.before=localStorage.getItem(key);
    window.stored=()=>get.call(localStorage,key);
    Storage.prototype.getItem=function(k){
      if(k===key && this===localStorage){
        window.readCount++;
        if(mode==='missing')return null;
        if(mode==='invalid')return 'invalid';
        if(mode==='denied')throw new DOMException("Blocked","SecurityError");
      }
      return get.call(this,k);
    };
    Storage.prototype.setItem=function(k,v){
      if(k===key && this===localStorage && mode==='quota')throw new DOMException("Full","QuotaExceededError");
      return set.call(this,k,v);
    };
    if(mode==='locked')navigator.locks.request=async()=>{throw new DOMException('Denied','SecurityError')};
}"""
SNAPSHOT="studyCloudLocal.snapshot().profiles[0]"

def visible(page,selector):
    assert page.locator(selector).evaluate_all("""els=>els.length>0 && els.every(e=>{
      const r=e.getBoundingClientRect(),x=r.left+r.width/2;
      return r.width>=44 && r.height>=44 && r.top>=0 && r.bottom<=innerHeight &&
        [r.top+3,r.bottom-3].every(y=>e.contains(document.elementFromPoint(x,y)));
    })"""),selector
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")


def check_loss(ctx,base,out,mode):
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    loc=page.locator
    page.set_default_timeout(9000)
    if base.startswith("http://"):
        page.route("**/api/account",lambda route:route.fulfill(json={"user":None,"providers":{"google":True,"kakao":True}}))
    page.goto(base+"?lang=ja#flash",timeout=45000)
    wait_until(page,SNAPSHOT+".flashCards.ja?.last==='flash'")
    first=page.evaluate(SNAPSHOT)
    page.evaluate(FAULT,{"key":KEY,"mode":mode})
    loc(".flash-head select").select_option("4")
    expect(loc(".temporary-progress")).to_be_visible()
    expect(loc(".flash-sheet h2")).to_have_text("趣旨")
    expect(loc(".flash-head select")).to_have_value("4")
    selected=page.evaluate(SNAPSHOT)
    assert selected["flashCards"]["ja"]["level"]==4
    # Selecting a level in cards also sets the listening level. Storage
    # loss must allow this choice in memory, without awarding any answers.
    assert "gradedVocab" not in first
    assert selected["gradedVocab"]=={"version":1,"levels":{"ja":4},"cards":{},"runs":{}}
    assert page.evaluate("stored()===before")
    assert page.evaluate("readCount")<4
    if mode=="missing":
        visible(page,".temporary-progress button,.flash-buttons>button")
        page.screenshot(path=out/"front.png")
    loc("[data-flash=flip]").tap()
    expect(loc(".flash-sheet")).to_contain_text("しゅし")
    if mode=="missing":
        visible(page,".flash-buttons>button,.flash-context summary")
        page.screenshot(path=out/"back.png")
        page.set_viewport_size({"width":568,"height":320})
        visible(page,".temporary-progress button,.flash-buttons>button,.flash-context summary")
        assert loc(".flash-sheet p").evaluate_all("""els=>els.length>0 && els.every(e=>{
          const r=e.getBoundingClientRect();
          return r.top>=document.querySelector('.masthead').getBoundingClientRect().bottom &&
            r.bottom<=document.querySelector('.mobile-nav').getBoundingClientRect().top;
        })""")
        page.screenshot(path=out/"wide.png")
        page.set_viewport_size({"width":320,"height":568})
    loc("[data-flash=again]").tap()
    expect(loc(".flash-sheet h2")).to_have_text("趣向")
    wait_until(page,SNAPSHOT+".flashCards.ja.saved?.[0]==='ja/趣旨'")
    assert page.evaluate("stored()===before")
    assert not page.evaluate('sessionStorage.getItem("malssi-flash-pending")')
    current=page.evaluate(SNAPSHOT)
    for k in ("xp","correct","answered","cards"):
        assert current.get(k)==selected.get(k)==first.get(k), (mode,k)
    assert current["gradedVocab"]==selected["gradedVocab"], mode
    assert not page.evaluate("async()=>await studyCloudLocal.useAccount('a'.repeat(64))")
    assert page.evaluate("stored()===before")
    if mode=="missing":
        # A restricted WebView can deny object URLs. A retry must still
        # export this tab's in-memory answers without a reload.
        page.evaluate("""() => {
          const create=URL.createObjectURL;
          URL.createObjectURL=function(){
            URL.createObjectURL=create;
            throw new DOMException("download blocked","NotAllowedError");
          };
        }""")
        loc(".temporary-progress [data-action=export]").tap()
        expect(loc(".temporary-progress [role=status]")).to_contain_text("닫지 말고")
        assert page.evaluate(SNAPSHOT)["flashCards"]["ja"]==current["flashCards"]["ja"]
        with page.expect_download() as export:
            loc(".temporary-progress [data-action=export]").tap()
        expect(loc(".temporary-progress [role=status]")).to_contain_text("다운로드 목록")
        data=json.loads(export.value.path().read_text("utf8"))
        assert data["profiles"][0]["flashCards"]["ja"]==current["flashCards"]["ja"]
        assert not ({"owner","parked"} & set(data))
        loc(".settings-link").tap()
        expect(loc(".settings-backup [data-action=export]")).to_have_count(1)
        expect(loc("#import-data")).to_have_count(0)
        visible(page,".settings-backup [data-action=export]")
        page.screenshot(path=out/"settings.png")
        assert page.evaluate("stored()===before")
        if base.startswith("http://"):
            # A new tab writes its own record. It must not displace work that
            # the original tab can only keep in memory.
            other=ctx.new_page()
            other.goto(base+"?lang=en#flash")
            wait_until(other,SNAPSHOT+".flashCards.en?.last==='flash'")
            assert page.evaluate("stored()!==before")
            assert page.evaluate(SNAPSHOT+".flashCards.ja")==current["flashCards"]["ja"]
            other.close()
            # Open the exported file in a separate blank profile through
            # the normal import control. A reset must not be needed.
            clean=ctx.browser.new_context(service_workers="block")
            try:
                restored=clean.new_page()
                restored.goto(base+"#settings")
                restored.locator("#import-data").set_input_files(export.value.path())
                wait_until(restored,SNAPSHOT+".flashCards.ja?.level===4")
                restored.goto(base+"?lang=ja#flash")
                expect(restored.locator(".flash-sheet h2")).to_have_text("趣向")
                assert restored.evaluate(SNAPSHOT+".flashCards.ja.saved")==["ja/趣旨"]
            finally:
                clean.close()
    assert not errors,errors
    print("TEMPORARY_CARD_OK",mode,page.evaluate("readCount"))
    page.close()


def check_lock(ctx,base):
    page=ctx.new_page()
    page.goto(base+"?lang=ja#flash",timeout=45000)
    wait_until(page,SNAPSHOT+".flashCards.ja?.last==='flash'")
    page.locator("[data-flash=flip]").tap()
    holder=ctx.new_page()
    holder.goto(base,timeout=45000)
    holder.evaluate("""key=>{navigator.locks.request(key,()=>{window.locked=true;
      return new Promise(resolve=>window.release=resolve)})}""",KEY)
    wait_until(holder,"window.locked===true")
    page.locator("[data-flash=know]").tap()
    select=page.locator(".flash-head select")
    expect(select).to_be_disabled()
    expect(page.locator(".flash-sheet h2")).not_to_have_text("一")
    holder.evaluate("window.release()")
    expect(select).to_be_enabled()
    select.select_option("4")
    wait_until(page,SNAPSHOT+".flashCards.ja?.level===4")
    page.reload()
    expect(page.locator(".flash-sheet h2")).to_have_text("趣旨")
    print("CARD_LOCK_OK level selector waits for rating, N1 survives reload")


def check_owner(ctx,base,logout):
    # Simulate the account endpoint locally. Never use a learner's account.
    page=ctx.new_page()
    page.set_default_timeout(12000)
    calls=[]
    signed_in=True
    user={"provider":"kakao","localKey":"b"*64,"viewTag":"mock-view","revision":0,"joined":False}
    def respond(route):
        nonlocal signed_in
        path=route.request.url.rsplit("/",1)[-1]
        calls.append(path)
        if path=="logout":
            assert route.request.method=="POST"
            assert route.request.headers["x-study-view"]==user["viewTag"]
            signed_in=False
            route.fulfill(json={})
            return
        assert path=="account" and route.request.method=="GET"
        route.fulfill(json={"user":user if signed_in else None,"providers":{"google":True,"kakao":True}})
    ctx.route("**/api/**",respond)
    page.goto(base+"?lang=ja#settings",timeout=45000)
    wait_until(page,"studyCloudLocal.ownerKey()==='b'.repeat(64)")
    page.goto(base+"?lang=ja#flash",timeout=45000)
    wait_until(page,SNAPSHOT+".flashCards.ja?.last==='flash'")
    owner=page.evaluate(SNAPSHOT+".id")
    page.evaluate(FAULT,{"key":KEY,"mode":"missing"})
    page.locator(".flash-head select").select_option("4")
    expect(page.locator(".temporary-progress")).to_be_visible()
    assert page.evaluate("studyCloudLocal.ownerKey()")==user["localKey"]
    if logout:
        page.locator(".settings-link").tap()
        expect(page.locator("[data-account=logout]")).to_be_visible()
        expect(page.locator("[data-account=save],[data-account=restore]")).to_have_count(0)
        page.locator("[data-account=logout]").tap()
    else:
        signed_in=False
        page.evaluate("dispatchEvent(new Event('online'))")
    wait_until(page,"!studyCloudLocal.ownerKey()")
    expect(page.locator(".page-lobby")).to_be_visible()
    expect(page.locator(".session-check")).to_have_count(0)
    assert page.evaluate(SNAPSHOT+".id")!=owner
    assert not page.evaluate(SNAPSHOT+".flashCards.ja?.level")
    assert page.evaluate("stored()===before")
    assert calls.count("logout")==int(logout)
    print("TEMPORARY_OWNER_OK","logout" if logout else "session end")


def run(browser,base):
    live=base.startswith("https://")
    engine=browser.browser_type.name
    out=ROOT/"output"/("temporary-"+("live" if live else "file" if base.startswith("file:") else engine))
    out.mkdir(exist_ok=True,parents=True)
    def fresh():
        return browser.new_context(viewport={"width":320,"height":568},is_mobile=True,has_touch=True,
            timezone_id="Asia/Seoul",reduced_motion="reduce",service_workers="block")
    for mode in (["missing"] if live or base.startswith("file:") else ["missing","denied","invalid","quota","locked"]):
        ctx=fresh()
        try:
            check_loss(ctx,base,out,mode)
        finally:
            ctx.close()
    if base.startswith("http://") and engine=="chromium":
        for logout in (True,False):
            ctx=fresh()
            try:
                check_owner(ctx,base,logout)
            finally:
                ctx.close()
        ctx=fresh()
        try:
            check_lock(ctx,base)
        finally:
            ctx.close()


if __name__=="__main__":
    with serving() as url,sync_playwright() as pw:
        browser=pw.webkit.launch() if "--webkit" in sys.argv else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            run(browser,next((arg for arg in sys.argv[1:] if not arg.startswith("--")),url))
        finally:
            browser.close()
