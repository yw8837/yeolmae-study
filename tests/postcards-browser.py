"""Exercise only disposable learners. Includes real hit targets and mobile sound routing."""
from datetime import datetime, timezone, timedelta
from contextlib import nullcontext
import argparse
import re

from playwright.sync_api import sync_playwright, expect
from browser import BROWSER_CHANNEL, KEY, choose_language, serving, wait_until

NOW = datetime(2026, 12, 15, 3, tzinfo=timezone.utc)


def check(browser, url, lang, scheme, width, height, exhaustive):
    context = browser.new_context(viewport=dict(width=width, height=height), has_touch=True,
                                  is_mobile=True, reduced_motion="reduce", service_workers="block",
                                  color_scheme=scheme, locale="ko-KR", timezone_id="Asia/Seoul")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(9500)
    page.clock.set_fixed_time(NOW)
    page.add_init_script("""window.played=[];window.ended=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          const uri=this.src;
          this.addEventListener("playing",()=>played.push(uri),{once:true});
          this.addEventListener("ended",()=>ended.push(uri),{once:true});
          return play.call(this);
        };""")
    page.goto(url, wait_until="domcontentloaded", timeout=45000)
    f = page.locator

    def tap(selector):
        f(selector).tap()

    def profile():
        return page.evaluate("""key=>{
          const db=JSON.parse(localStorage.getItem(key));
          return db?.profiles.find(p=>p.id===db.active) || db?.profiles[0] || {};
        }""", KEY)

    def geometry():
        assert page.evaluate("""()=>{
          const d=document.querySelector('dialog[open]');
          return document.documentElement.scrollWidth<=innerWidth+1 &&
            d && d.scrollWidth<=d.clientWidth+1 &&
            [...d.querySelectorAll('button:not([hidden])')].every(b=>{
              const r=b.getBoundingClientRect();
              return !r.width || (r.width>=43.9 && r.height>=43.9 && r.left>=-1 && r.right<=innerWidth+1);
            });
        }"""), (lang, page.evaluate("""()=>[...document.querySelectorAll('dialog button')].map(b=>[b.outerHTML.slice(0,75),b.offsetWidth,b.offsetHeight])""")[:12])

    def board():
        expect(f(".postal-board")).to_be_visible()
        return f(".postal-board").evaluate("el=>Number(el.className.match(/scene-([0-9]+)/)[1])")

    def expected():
        return page.evaluate("""([i,lang])=>{
          const w=document.querySelector('.postal-target b').textContent;
          return PostcardDeck.cards[i].items.findIndex(x=>x[lang].term===w);
        }""", [board(), lang])

    def answer(id_):
        spot = f(f'[data-spot="{id_}"]')
        spot.scroll_into_view_if_needed()
        box = spot.bounding_box()
        assert box and box["height"] >= 44 and box["width"] >= 44
        x, y = box["x"]+box["width"]/2, box["y"]+box["height"]/2
        assert page.evaluate("""([x,y,n])=>document.elementFromPoint(x,y)?.closest("button")?.dataset.spot===String(n)""", [x, y, id_])
        page.touchscreen.tap(x, y)

    def complete(mistake=False, practice=False):
        seen = []
        n = 1 if practice else 3
        for turn in range(n):
            id_ = expected()
            assert id_ >= 0 and (practice or id_ not in seen)
            seen.append(id_)
            if mistake and not turn:
                before = profile()
                answer((id_+1) % 4)
                expect(f(".post-spot.missed")).to_have_count(1)
                expect(f(".postal-feedback")).to_contain_text("다른 그림")
                expect(f(".postal-question .buddy-look")).to_be_visible()
                assert before == profile()
                assert expected() == id_
            answer(id_)
            expect(f(".post-spot.found")).to_have_count(1)
            expect(f(".postal-question .buddy-cheer")).to_be_visible()
            if not turn and lang != "ko":
                meaning = f(".post-meaning")
                expect(meaning.locator("p")).not_to_be_visible()
                meaning.locator("summary").tap()
                expect(meaning.locator("p")).to_have_text(page.evaluate(
                    "([i,n])=>PostcardDeck.cards[i].items[n].ko.hint", [board(), id_]))
                meaning.locator("summary").tap()
            geometry()
            tap("[data-next]")
        expect(f(".postal-result")).to_be_visible()
        expect(f(".postal-list li")).to_have_count(3)
        geometry()
        return seen

    choose_language(page, lang)
    expect(f("[data-postcard]")).to_have_count(1)
    before = profile()
    initial = f("[data-postcard] .postal-art").get_attribute("class").split()
    tap("[data-postcard]")
    index = board()
    assert "scene-"+str(index) in initial
    expect(f(".postal-marks")).to_have_role("img")
    expect(f(".postal-marks")).to_have_accessible_name("3개 중 0개 찾음")
    geometry()
    expect(f(".post-spot")).to_have_count(4)
    expect(f("dialog.postcards")).to_have_accessible_name({"ko":"한글", "ja":"일본어", "en":"영어"}[lang]+" 엽서")
    assert page.evaluate("""async()=>{
        const node=document.querySelector('.postal-board');
        const u=getComputedStyle(node,'::before').backgroundImage;
        const img=new Image();
        img.src=u.slice(5,-2);
        await img.decode();
        return img.naturalWidth===1344 && img.naturalHeight===896;
    }""")
    first = expected()
    if lang == "en":
        expect(f(".postal-target .us-ipa")).to_have_text(re.compile(r"^/.+/$"))
    tap("[data-help]")
    expect(f(".postal-board.text-mode [data-spot] span")).to_have_count(4)
    tap("[data-help]")
    assert first == expected()
    tap("[data-say]")
    wait_until(page, """([i,id,lang])=>{
        const entry=PostcardDeck.cards[i].items[id],url=PostcardAudio.clip(lang,entry);
        return url && ended.includes(new URL(url,location.href).href);
    }""", arg=[index, first, lang])
    page.keyboard.press("Escape")
    expect(f("dialog.postcards")).to_have_count(0)
    expect(f("[data-postcard]")).to_be_focused()
    assert before == profile()
    tap("[data-postcard]")
    assert board() == index
    tap("[data-album]")
    expect(f("#postcard-album [data-scene]")).to_have_count(12)
    geometry()
    tap("[data-album]")
    assert first == expected()
    played = complete(mistake=True)
    expect(f(".postal-result")).to_contain_text("첫 도전에 2개")
    expect(f(".postal-stamp .postal-art")).to_have_class(re.compile(r"\bscene-"+str(index)+r"\b"))
    expect(f("[data-retry]")).to_contain_text("1개만")
    assert profile()["postcards"] == {lang: {str(index): "2026-12-15"}}
    updated = profile()
    missed_key = str(index * 4 + first)
    assert updated["postcardRecall"] == {lang: {missed_key: "2026-12-15"}}
    expect(f(".postal-tomorrow")).to_be_visible()
    assert {k:v for k,v in updated.items() if k not in {"postcards","postcardRecall","days"}} == {
        k:v for k,v in before.items() if k not in {"postcards","postcardRecall","days"}}
    tap("[data-retry]")
    assert complete(practice=True) == [played[0]]
    expect(f(".postal-list")).to_contain_text("다시 찾음")
    expect(f(".postal-result")).to_contain_text("첫 도전에 2개")
    expect(f("[data-retry]")).to_have_count(0)
    assert updated == profile()
    tap("[data-again]")
    replay = complete()
    assert replay != played and len(set(played+replay)) == 4
    assert updated == profile()
    tap("[data-view-album]")
    expect(f("#postcard-album [data-scene] .icon")).to_have_count(1)
    tap("[data-album]")
    tap(".postal-more [data-exit]")
    expect(f("[data-postcard] .postal-seal")).to_contain_text("완료")
    page.reload(wait_until="domcontentloaded", timeout=45000)
    expect(f("[data-postcard]")).to_contain_text("1/12")
    expect(f("[data-post-review]")).to_have_count(0)
    tap('.desk-links [data-go="records"]')
    expect(f(".album-record")).to_contain_text("모은 엽서 1 / 12장")
    expect(f(".record-stats,.week-chart")).to_have_count(0)
    page.evaluate("played.length=0")
    tap(".album-record")
    expect(f("#postcard-album")).to_be_visible()
    expect(f("#postcard-album [data-scene] .icon")).to_have_count(1)
    expect(f(".postal-board")).to_have_count(0)
    assert not page.evaluate("played.length")
    tap("[data-album]")
    assert board() == index
    page.keyboard.press("Escape")
    expect(f(".album-record")).to_be_focused()
    assert updated == profile()
    tap('.wordmark[data-go="lobby"]')
    tap("[data-postcard]")
    assert board() == index
    if exhaustive:
        # Each art target is distinct, including the cat's ears in the short upper-right cell.
        for i in range(12):
            tap("[data-album]")
            tap(f'#postcard-album [data-scene="{i}"]')
            assert board() == i
            geometry()
            if i == 6:
                assert f(".postal-board").evaluate("""el=>{
                  const r=el.getBoundingClientRect();
                  const at=(u,v)=>document.elementFromPoint(r.left+u*r.width,r.top+v*r.height).closest('[data-spot]').dataset.spot;
                  return at(.68,.39)==='3' && at(.74,.19)==='1';
                }""")
            complete()
        expect(f("[data-album]")).to_contain_text("12/12")
        assert len(profile()["days"]) == 1
    page.keyboard.press("Escape")
    page.clock.set_fixed_time(NOW+timedelta(days=1))
    page.reload(wait_until="domcontentloaded", timeout=45000)
    tap("[data-postcard]")
    assert board() == (index+1)%12
    page.keyboard.press("Escape")
    # New play remains independent of yesterday's optional recall.
    def return_to_picture():
        expect(f("[data-post-review]")).to_contain_text("어제 놓친 그림 찾기")
        expect(f("[data-post-review]")).to_contain_text("1개")
        tap("[data-post-review]")
        expect(f("[data-tile]")).to_have_count(4)
        expect(f(".postal-target b,.postal-target .us-ipa,.post-meaning")).to_have_count(0)
        assert f("[data-tile]").evaluate_all("""(nodes,index)=>{
          const seq=nodes.map(el=>Number(el.dataset.tile));
          return new Set(seq).size===4 && seq.every((v,i)=>i!==v && v>=0 && v<4) &&
            nodes.every(el=>{
              const cut=el.querySelector('.post-frame'), img=cut.firstElementChild;
              const pieces=[cut,img].map(el=>el.getBoundingClientRect());
              return cut.classList.contains('crop-'+el.dataset.tile) &&
                img.classList.contains('scene-'+index) &&
                getComputedStyle(img,'::before').backgroundImage!=='none' &&
                pieces.every(r=>r.width>=44 && r.height>=44);
            });
        }""", index)
        geometry()

    tap('.desk-links [data-go="review"]')
    expect(f(".page-review [data-post-review]")).to_contain_text("어제 놓친 그림 찾기")
    expect(f(".page-review .review-empty")).to_have_count(0)
    return_to_picture()
    page.keyboard.press("Escape")
    tap('.wordmark[data-go="lobby"]')
    page.evaluate("()=>{window.ended=[];}")
    return_to_picture()
    tap("[data-listen-review]")
    wait_until(page, """([i,id,lang])=>{
        const url=PostcardAudio.clip(lang,PostcardDeck.cards[i].items[id]);
        return url && ended.includes(new URL(url,location.href).href);
    }""", arg=[index, first, lang])
    tap(f'[data-tile="{(first+1)%4}"]')
    expect(f("[data-tile].missed")).to_have_count(1)
    expect(f(f'[data-tile="{first}"].found')).to_be_visible()
    expect(f(".postal-feedback")).to_contain_text("내일")
    expect(f("[data-tile]:disabled")).to_have_count(4)
    assert profile()["postcardRecall"] == {lang: {missed_key: "2026-12-16"}}
    geometry()
    tap(".postal-actions [data-scene]")
    assert board() == (index+1)%12
    page.keyboard.press("Escape")
    expect(f("[data-post-review]")).to_have_count(0)
    page.clock.set_fixed_time(NOW+timedelta(days=2))
    page.reload(wait_until="domcontentloaded", timeout=45000)
    return_to_picture()
    tap("[data-read]")
    expect(f(".postal-target b")).to_have_text(page.evaluate(
        "([i,n,l])=>PostcardDeck.cards[i].items[n][l].term", [index, first, lang]))
    tap(f'[data-tile="{first}"]')
    expect(f(".post-spot.found")).to_have_count(1)
    expect(f(".post-spot.missed")).to_have_count(0)
    expect(f(".postal-feedback")).to_contain_text("찾았어요")
    assert not profile().get("postcardRecall")
    assert len(profile()["days"]) == 3
    assert profile()["postcards"][lang][str(index)]=="2026-12-15"
    page.keyboard.press("Escape")
    expect(f("[data-post-review]")).to_have_count(0)
    other = "ja" if lang != "ja" else "en"
    choose_language(page, other)
    f("#desk-level").select_option("4")
    wait_until(page,"document.querySelector('#desk-level')?.value==='4' && !document.querySelector('#trial-round[aria-busy]')")
    tap("[data-postcard]")
    expect(f(".postal-clue")).to_be_visible()
    expect(f("[data-say]")).to_have_count(0)
    expect(f("[data-album]")).to_contain_text("0/12")
    tap("[data-hint]")
    expect(f(".postal-target b")).to_be_visible()
    expect(f(".postal-clue")).to_have_count(0)
    page.keyboard.press("Escape")
    assert list(profile()["postcards"]) == [lang]
    assert not errors, errors
    context.close()
    print(f"postcards {lang} {width}x{height} {scheme} passed", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("url", nargs="?")
    parser.add_argument("--webkit", action="store_true")
    args = parser.parse_args()
    with (nullcontext(args.url) if args.url else serving()) as site, sync_playwright() as pw:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        for case in [("ko","light",320,568), ("ja","dark",390,844), ("en","light",412,915)]:
            check(browser, site, *case, exhaustive=case[0]=="ja" and not args.url and not args.webkit)
        browser.close()
