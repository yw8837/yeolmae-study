"""Check both game boards against synthetic completed rounds in a fresh muted profile."""
from browser import BROWSER_CHANNEL, serving, sync_playwright, expect


def verify(browser, url):
    context = browser.new_context(viewport={"width": 360, "height": 800}, service_workers="block")
    page = context.new_page()
    page.add_init_script("if(window.speechSynthesis) speechSynthesis.speak=()=>{}")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_function("()=>window.GradedVocab && window.RecallPlay && window.Harvest")
    for lang in ("ko", "en", "ja"):
        page.evaluate("lang=>GradedVocab.load(lang)", lang)
        for size, learned in ((5, 8), (1, 4), (1, 1)):
            before = page.evaluate("JSON.stringify(studyCloudLocal.snapshot())")
            result = page.evaluate("""({lang,size,learned})=>{
              document.querySelector('[data-game-vocabulary-test]')?.remove();
              const deck=GradedVocab.deck(lang,0), recent=deck.slice(0,size).map(e=>e.id);
              const round={phase:'done',queue:recent,size,pos:size,fresh:[],taught:0};
              const profile={gradedVocab:{levels:{[lang]:0},runs:{[lang+'0']:round},
                cards:Object.fromEntries(deck.slice(0,learned).map(e=>[e.id,[1,1800000000000]]))}};
              const root=document.createElement('div');root.dataset.gameVocabularyTest='';
              root.style.cssText='position:fixed;inset:0;z-index:9999;background:white;overflow:auto';
              root.innerHTML='<button data-harvest>열매 따기</button><button data-recall>단어 조립</button>';
              document.body.append(root);
              const ids=Harvest.practiceIds(profile,lang,round), vm={studyLang:lang,profile};
              const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
              const opts={esc,icon:()=>'',speak:()=>{}};
              // Exercise both an unavailable player and a rejected playback request.
              if(size===1) opts.playPictureWord=(_term,failed)=>failed();
              Harvest.bind(root,vm,opts);
              RecallPlay.bind(root,vm,{...opts,ids,child:lang==='ko'});
              return {ids,terms:ids.map(id=>GradedVocab.getEntry(id).term),recent};
            }""", {"lang": lang, "size": size, "learned": learned})
            root = page.locator("[data-game-vocabulary-test]")
            if learned == 1:
                expect(root.locator("[data-harvest],[data-recall]")).to_have_count(0)
                assert len(result["ids"]) == 1
                continue
            assert result["ids"][:size] == result["recent"]
            root.locator("[data-harvest]").click()
            harvest = root.locator("dialog.harvest[open]")
            expect(harvest).to_be_visible()
            terms = harvest.locator('[data-side="term"]').all_inner_texts()
            assert terms and set(terms).issubset(result["terms"]), (lang, size, terms)
            harvest.locator("[data-close]").click()
            root.locator("[data-recall]").click()
            recall = root.locator("dialog.recall-game[open]")
            seen = []
            while not recall.locator("[data-recall-summary]").count():
                stage = recall.locator("[data-recall-id]")
                ident = stage.get_attribute("data-recall-id")
                assert ident in result["ids"] and ident not in seen
                seen.append(ident)
                picture = recall.locator(f'[data-picture-id="{ident}"]')
                if picture.count():
                    all_choices = recall.locator("[data-picture-id]").evaluate_all("bs=>bs.map(b=>b.dataset.pictureId)")
                    assert set(all_choices).issubset(result["ids"])
                    assert not errors, errors
                    sample=recall.locator(".recall-picture-cue svg.picnic-picture")
                    expect(sample).to_be_visible()
                    assert sample.inner_html()==picture.locator("svg.picnic-picture").inner_html()
                    expect(recall.locator("[data-recall-picture-hint]")).to_have_count(0)
                    picture.click()
                    expect(recall.get_by_role("status")).to_have_text("같은 그림을 찾았어요!")
                else:
                    if not recall.locator("input").count():
                        recall.locator("[data-switch]").click()
                    answer = page.evaluate("id=>{const e=GradedVocab.getEntry(id);return e.reading||e.term}", ident)
                    recall.locator("input").fill(answer)
                    recall.locator("input").press("Enter")
                recall.locator("[data-recall-next]").click()
            assert set(seen) == set(result["ids"])
            if lang=="ko":
                expect(recall.locator(".recall-picture-result")).to_contain_text(f"그림을 보고 {len(seen)}개를 짝지었어요.")
                expect(recall.locator("[data-recall-retry]")).to_have_count(0)
            recall.locator("[data-recall-close]").click()
            assert page.evaluate("JSON.stringify(studyCloudLocal.snapshot())") == before
    assert not errors, errors
    context.close()
    print("ROUND_GAME_VOCABULARY_BROWSER_OK 3 languages, complete and single-word review boards, no unseen words or profile writes")


if __name__ == "__main__":
    with serving() as local, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        verify(browser, local)
        browser.close()
