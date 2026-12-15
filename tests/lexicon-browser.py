"""Real search/enroll/answer/save/delayed-check flow, plus full-catalog storage."""
from datetime import datetime, timezone, timedelta
import gzip
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from browser import BROWSER_CHANNEL, serving


def verify(base, browser, lang):
    start = datetime(2026, 3, 1, 12, tzinfo=timezone.utc)
    ctx = browser.new_context(viewport={"width":390,"height":844}, reduced_motion="reduce")
    page = ctx.new_page()
    page.set_default_timeout(8000)
    errors=[]
    page.on("pageerror", lambda e:errors.append(str(e)))
    page.clock.set_fixed_time(start)
    page.goto(base+"#words")
    page.bring_to_front()
    if lang=="ja":
        page.locator('[data-lang="ja"]').click()
    expect(page.locator('#word-level')).to_have_attribute('data-lang-code',lang)
    page.locator('#word-level').select_option('6' if lang=='en' else '5')
    expect(page.locator('.word-exercise')).to_contain_text('원하는 사전 항목')
    entry=page.evaluate("""lang => MALSSI_LEXICON.find(e=>e.lang===lang&&e.term===(lang==='en'?'zipper':'冷蔵庫'))""",lang)
    assert entry, lang
    expect(page.locator('#word-answer')).to_have_count(0)
    catalog=page.locator('.word-catalog')
    expect(catalog).to_have_attribute('open','')
    component=catalog.locator('malssi-lexicon')
    expect(component).to_have_attribute('lang','ko')
    expect(component.locator('[data-lookup]')).to_have_count(0)
    search=component.locator('input')
    search.fill('a' if lang=='en' else '기')
    assert component.locator('[data-lookup]').count()==30
    first=component.locator('[data-lookup]').first.get_attribute('data-lookup')
    component.locator('[data-lex-page="1"]').click()
    assert component.locator('[data-lookup]').count()<=30
    assert first!=component.locator('[data-lookup]').first.get_attribute('data-lookup')
    search.fill(entry['meaning'].split(' · ')[0])
    expect(component.locator(f'[data-lookup="{entry["id"]}"]')).to_be_visible()
    search.fill(entry['term'])
    result=component.locator(f'[data-lookup="{entry["id"]}"]')
    expect(result).to_be_visible()
    result.click()
    expect(page.locator('[data-word-feedback] h2')).to_have_text(entry['term'])

    def state():
        return page.evaluate("""lang=>{
          const db=JSON.parse(localStorage.getItem('malssi-garden-v2')),p=db.profiles[0];
          return {records:p.wordMemory.records,prefs:p.wordPrefs,stats:WordMemory.stats(p,MALSSI_WORDS,lang)};
        }""",lang)

    saved=state()
    assert len(saved['records'])==1 and saved['records'][0]['id']==entry['id']
    assert 'baseline' not in saved['records'][0]
    assert saved['stats']['dictionarySeen']==1 and saved['stats']['sentenceSeen']==0
    page.locator('[data-action="nextWord"]').click()
    page.clock.set_fixed_time(start+timedelta(minutes=10))
    page.reload();page.bring_to_front()
    expect(page.locator('[data-word-mode]')).to_have_attribute('data-word-mode','practice')

    def answer():
        form=page.locator('#word-answer')
        expect(form).to_have_attribute('data-id',entry['id'])
        expect(page.locator('.word-prompt')).to_have_text(entry['definition'])
        form.locator('input').fill(entry['answers'][-1])
        form.locator('[type="submit"]').click()
        expect(page.locator('[data-word-feedback] [role="status"]')).to_contain_text('정답')

    answer()
    page.clock.set_fixed_time(start+timedelta(days=1,minutes=10))
    page.reload();page.bring_to_front();answer()
    page.clock.set_fixed_time(start+timedelta(days=8,minutes=10))
    page.reload();page.bring_to_front()
    expect(page.locator('[data-word-mode]')).to_have_attribute('data-word-mode','check')
    answer()
    saved=state()
    assert saved['stats']['dictionaryTested']==saved['stats']['dictionaryRecalled']==1
    assert saved['stats']['sentenceTested']==saved['stats']['dictionaryGained']==0
    assert saved['records'][0]['firstCheck']['lag']==7*86400000
    measure=page.locator('.word-measure:not(.word-lookup)')
    measure.locator('summary').click()
    expect(measure).to_contain_text('같은 뜻풀이로 7일 뒤 확인한 1개 중 1개')
    for width in [320,390,768,1280]:
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(lang,width)
    # Runtime carries full notices even in portable/offline distribution.
    ctx.set_offline(True)
    licenses=page.locator('.word-licenses')
    licenses.locator('summary').click()
    expect(licenses.locator('pre')).to_contain_text('Creative Commons Legal Code')
    expect(licenses.locator('pre')).to_contain_text('Copyright 2006 by Princeton University')
    ctx.set_offline(False)
    assert not errors, errors
    print(json.dumps({'result':'LEXICON_BROWSER_OK','lang':lang,'id':entry['id'],
                      'dictionaryTested':1,'dictionaryRecalled':1,'sentenceTested':0}))

    if lang=='en':
        # Actual current DB shape, all authored+dictionary mature records, all course cards.
        bulk=page.evaluate("""() => {
          const db=JSON.parse(localStorage.getItem('malssi-garden-v2')),p=db.profiles[0];
          const sample=p.wordMemory.records[0];
          p.wordMemory.records=MALSSI_WORDS.map((e,i)=>({...sample,id:e.id,lastSeq:i+1,
            firstCheck:{...sample.firstCheck}}));
          p.wordMemory.sequence=MALSSI_WORDS.length;p.wordMemory.recent=[];
          for(const c of MALSSI_COURSES)for(const l of c.levels)
            for(const q of [...l.items,...(l.appliedReading||[])])p.cards[q.id]={streak:12,due:Date.now()+86400000,seen:40};
          if(!WordMemory.valid(p.wordMemory))throw Error('Invalid fixture');
          const text=JSON.stringify(db);localStorage.setItem('malssi-garden-v2',text);
          return {bytesUTF16:text.length*2,records:p.wordMemory.records.length,cards:Object.keys(p.cards).length};
        }""")
        assert bulk['bytesUTF16']<5*1024*1024,bulk
        page.reload();page.bring_to_front()
        assert len(state()['records'])==bulk['records']
        assert not page.get_by_text('기기에 기록을 저장할 공간이 없어요.',exact=False).count()
        assert not page.get_by_text('저장된 기록을 읽지 못했어요.',exact=False).count()
        page.locator('[data-go="settings"]:visible').first.click()
        with page.expect_download() as download:
            page.locator('[data-action="export"]').click()
        exported=Path(download.value.path()).read_bytes()
        backup=json.loads(exported)
        assert len(backup['profiles'][0]['wordMemory']['records'])==bulk['records']
        assert len(backup['profiles'][0]['cards'])==bulk['cards']
        page.on('dialog',lambda dialog:dialog.accept())
        page.locator('input[type=file]').set_input_files({'name':'full-vocabulary-backup.json',
            'mimeType':'application/json','buffer':exported})
        expect(page.get_by_text('백업의 개인 기록을 복원했어요. 이전 기록도 다음 백업 파일에 함께 보관됩니다.',exact=True)).to_be_visible()
        page.reload();page.bring_to_front()
        assert len(state()['records'])==bulk['records']
        assert not errors,errors
        bulk['exportUTF8Bytes']=len(exported)
        snapshot=page.evaluate("studyCloudLocal.snapshot()")
        payload=json.dumps(snapshot,ensure_ascii=False,separators=(',',':')).encode()
        bulk['accountGzipBytes']=len(gzip.compress(payload,compresslevel=6))
        assert len(payload) < 8*1024*1024 and bulk['accountGzipBytes'] < 1900000,bulk
        print(json.dumps({'result':'FULL_CATALOG_STORAGE_RELOAD_OK',**bulk}))
    ctx.close()


if __name__=='__main__':
    with serving() as base,sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        for lang in ['en','ja']: verify(base,browser,lang)
        browser.close()
