"""Review invitations follow the saved due instant in disposable local profiles."""
from datetime import datetime, timedelta, timezone
import sys
from browser import BROWSER_CHANNEL, ROOT, expect, serving, sync_playwright, wait_until


def verify(browser, base):
    ctx=browser.new_context(viewport={"width":320,"height":680}, timezone_id="Asia/Seoul",
                            reduced_motion="reduce", service_workers="block")
    ctx.add_init_script("if(window.speechSynthesis) speechSynthesis.speak=()=>{}")
    page=ctx.new_page()
    page.on("dialog",lambda dialog:dialog.accept())
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    start=datetime(2026,12,15,13,30,tzinfo=timezone.utc)  # 22:30 KST
    due=start+timedelta(days=1)
    page.clock.set_fixed_time(start)
    page.goto(base+"?lang=ko#lobby",wait_until='domcontentloaded')
    assert page.evaluate("!GradedVocab.ready('ko')")
    assert not page.evaluate("performance.getEntriesByType('resource').some(e=>e.name.endsWith('/graded-ko.js'))")
    fixture=page.evaluate("""async ()=>{
      await GradedVocab.load('ko');
      const db=studyCloudLocal.snapshot(), p=db.profiles[0], api=GradedVocab;
      api.select(p,'ko',0); api.start(p,'ko',Date.now());
      const r=api.current(p,'ko');
      while(r.phase!=='done') {
        if(r.phase==='ask') api.assess(p,'ko',r.pos===0?'':api.entryFor(r).id,false,Date.now());
        else api.advance(p,'ko');
      }
      if(!(await studyCloudLocal.restore(db)).ok) throw Error('fixture');
      return {db,cards:p.gradedVocab.cards};
    }""")
    page.goto(base+'?lang=ko#graded',wait_until='domcontentloaded')
    expect(page.locator('.round-return')).to_have_text('그림 1개를 내일 22:30부터 다시 봐요.')
    assert page.evaluate("GradedVocab.dueCount(studyCloudLocal.snapshot().profiles[0],'ko')")==0
    assert {row[1] for row in fixture['cards'].values()}=={int(due.timestamp()*1000)}
    for at in [start+timedelta(hours=10),due-timedelta(milliseconds=1)]:
        page.clock.set_fixed_time(at)
        page.reload(wait_until='domcontentloaded')
        expect(page.locator('.round-return')).to_have_text('그림 1개를 오늘 22:30부터 다시 봐요.')
        assert page.evaluate("GradedVocab.dueCount(studyCloudLocal.snapshot().profiles[0],'ko')")==0
        page.locator('.wordmark').click()
        expect(page.locator('#trial-round')).to_contain_text('다음 어휘 복습은 오늘 22:30부터 시작해요.')
        expect(page.locator('[data-graded=due]')).to_have_count(0)
        page.reload(wait_until='domcontentloaded')
        assert page.evaluate("!GradedVocab.ready('ko')"),'future cards must not preload a catalog'
        expect(page.locator('#trial-round')).to_contain_text('다음 어휘 복습은 오늘 22:30부터 시작해요.')
        page.goto(base+'?lang=ko#graded',wait_until='domcontentloaded')
    page.clock.set_fixed_time(due)
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('.round-return')).to_have_text('그림 1개를 지금 다시 봐요.')
    assert page.evaluate("GradedVocab.dueCount(studyCloudLocal.snapshot().profiles[0],'ko')")==3
    assert page.evaluate("studyCloudLocal.snapshot().profiles[0].gradedVocab.cards")==fixture['cards']
    page.locator('.wordmark').click()
    expect(page.locator('#lobby-title')).to_have_text('헷갈렸던 1개, 기억나요?')
    expect(page.locator('#trial-round [type=submit]')).to_contain_text('복습 한 판 시작')

    # The latest completed round has no due cards; an earlier round still does.
    page.evaluate("""async ()=>{
      const db=studyCloudLocal.snapshot(), p=db.profiles[0], api=GradedVocab, earlier=Date.now()-86400000+300000;
      api.start(p,'ko',earlier);
      const r=api.current(p,'ko');
      while(r.phase!=='done') {
        if(r.phase==='ask') api.assess(p,'ko',api.entryFor(r).id,false,earlier);
        else api.advance(p,'ko');
      }
      const saved=await studyCloudLocal.restore(db);
      if(!saved.ok) throw Error('second fixture '+JSON.stringify(saved)+' graded valid='+api.valid(p.gradedVocab));
    }""")
    page.clock.set_fixed_time(start+timedelta(minutes=10))
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#trial-round')).to_contain_text('다음 어휘 복습은 내일 22:30부터 시작해요.')
    assert page.evaluate("!GradedVocab.ready('ko')"),'older future cards must not preload a catalog'
    page.clock.set_fixed_time(due)
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#lobby-title')).to_have_text('헷갈렸던 1개, 기억나요?')
    expect(page.locator('#trial-round [type=submit]')).to_contain_text('복습 한 판 시작')

    # An interrupted new round must be resumed before this level can start review.
    pending=page.evaluate("""async ()=>{
      const db=studyCloudLocal.snapshot(), p=db.profiles[0], api=GradedVocab;
      api.start(p,'ko',Date.now()-86400000+600000);
      if(!(await studyCloudLocal.restore(db)).ok) throw Error('pending fixture');
      return p.gradedVocab;
    }""")
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('[data-graded=due] b')).to_have_text('단계별 어휘 복습')
    expect(page.locator('[data-graded=due] small')).to_have_text('3개 복습하기')
    page.locator('[data-graded=due]').click()
    expect(page.locator('.graded-step')).to_contain_text('떠올리기 1 / 3')
    vocab=lambda: page.evaluate("studyCloudLocal.snapshot().profiles[0].gradedVocab")
    assert vocab()['paused']['ko0']==pending['runs']['ko0']
    assert vocab()['cards']==pending['cards']
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('.graded-step')).to_contain_text('떠올리기 1 / 3')
    # A reload has no playback gesture. Request the prompt before picking a picture.
    expect(page.locator(".graded-emoji").first).to_be_disabled()
    page.locator(".young-replay").click()
    expect(page.locator(".graded-emoji").first).to_be_enabled()
    for i in range(3):
        run=vocab()['runs']['ko0']
        assert not run['fresh'] and run['queue'][i] in fixture['cards']
        page.locator(f'[data-graded=answer][data-value="{run["queue"][i]}"]').click()
        page.locator('[data-graded=next]').click()
    expect(page.locator('.graded-exits .primary')).to_have_text('풀던 한 판 이어가기')
    page.reload(wait_until='domcontentloaded')
    page.locator('.graded-exits .primary').click()
    expect(page.locator('.graded-step')).to_contain_text('새 단어 1 / 3')
    assert 'paused' not in vocab() and vocab()['runs']==pending['runs']
    # Restore the unmodified fixture for the delayed catalog scenario.
    assert page.evaluate("""async data=>{
      const db=studyCloudLocal.snapshot(); db.profiles[0].gradedVocab=data;
      return (await studyCloudLocal.restore(db)).ok;
    }""",pending)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors

    # A delayed optional catalog load must not replace a learner's open dialog.
    held=[]
    guard=ctx.new_page()
    guard.clock.set_fixed_time(due)
    guard.route('**/graded-ko.js',lambda route:held.append(route),times=1)
    guard.goto(base+'?lang=ko#lobby',wait_until='domcontentloaded')
    wait_until(guard,"document.querySelector('#lobby-title')!==null")
    guard.locator('[data-action=studyOptions]').click()
    guard.locator('.start-choices input[value=flash]').focus()
    guard.evaluate("window.reviewDialog=document.querySelector('.plan-dialog')")
    assert len(held)==1,'due cards load exactly their language catalog'
    held[0].fulfill(body=(ROOT/'site/graded-ko.js').read_text(encoding='utf8'),content_type='application/javascript')
    wait_until(guard,"GradedVocab.ready('ko')")
    expect(guard.locator('.plan-dialog')).to_be_visible()
    assert guard.evaluate("reviewDialog===document.querySelector('.plan-dialog') && document.activeElement.value==='flash'")
    guard.close()

    # Cards answered minutes apart cannot all be promised at the first due instant.
    page.clock.set_fixed_time(start)
    page.evaluate("""async ()=>{
      const db=studyCloudLocal.snapshot(), p=db.profiles[0], r=p.gradedVocab.runs.ko0;
      r.queue=r.queue.slice(0,r.size); r.pos=r.size; r.taught=r.fresh.length;
      r.phase='done'; r.missed=[]; r.errors={}; delete r.recalled;
      r.queue.forEach((id,i)=>p.gradedVocab.cards[id]=[1,Date.now()+86400000+i*60000]);
      if(!(await studyCloudLocal.restore(db)).ok) throw Error('staggered fixture');
    }""")
    page.goto(base+'?lang=ko#graded',wait_until='domcontentloaded')
    expect(page.locator('.round-return')).to_have_text('그림 3개를 내일 22:32부터 다시 봐요.')
    page.clock.set_fixed_time(due)
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('.round-return')).to_have_text('그림 1개를 지금 다시 봐요.')
    ctx.close()

    # A timestamp has the learner's local calendar/clock, including DST changes.
    for zone,at,target,expected in [
        ('UTC','2026-12-31T23:59:00Z','2027-01-01T00:01:00Z','내일 00:01부터'),
        ('America/Los_Angeles','2026-03-08T07:59:00Z','2026-03-08T17:00:00Z','내일 10:00부터'),
        ('Asia/Seoul','2026-12-15T14:59:00Z','2026-12-15T15:01:00Z','내일 00:01부터'),
        ('Asia/Seoul','2026-12-15T14:58:00Z','2026-12-15T14:59:10Z','내일 00:00부터'),
    ]:
        local=browser.new_context(timezone_id=zone,service_workers='block')
        tab=local.new_page()
        tab.goto(base+'?lang=ko#lobby',wait_until='domcontentloaded')
        actual=tab.evaluate('([at,target])=>gradedReviewTime(Date.parse(target),Date.parse(at))',[at,target])
        assert actual==expected,(zone,actual)
        local.close()
    print('REVIEW_TIMING_OK KST 22:30, next morning, due instant, immutable timestamps, older due round, pending round, UTC/KST/DST, conditional catalog load, open dialog preserved')


def n1_interruption(browser,base):
    ctx=browser.new_context(viewport={"width":360,"height":780}, timezone_id="Asia/Seoul",
                            reduced_motion="reduce", service_workers="block",is_mobile=True,has_touch=True)
    page=ctx.new_page()
    page.on("dialog",lambda dialog:dialog.accept())
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    start=datetime(2026,12,15,13,30,tzinfo=timezone.utc)
    page.clock.set_fixed_time(start)
    page.goto(base+"?lang=ja#graded",wait_until="domcontentloaded",timeout=45000)
    expect(page.locator("#graded-level")).to_be_visible(timeout=20000)
    page.locator("#graded-level").select_option("4")
    expect(page.locator(".graded-preview")).to_contain_text("趣旨")
    # Prepare a single reading due tomorrow. No account or server writes.
    page.evaluate("""async ()=>{
      const db=studyCloudLocal.snapshot(), p=db.profiles[0];
      p.gradedVocab.cards['ja/趣旨']=[0,Date.now()+86400000];
      p.gradedVocab.readingReviews={'ja/趣旨':true};
      if(!(await studyCloudLocal.restore(db)).ok) throw Error('N1 fixture');
    }""")
    page.clock.set_fixed_time(start+timedelta(hours=10))
    page.locator('[data-graded="start"]').click()
    expect(page.locator(".graded-step")).to_contain_text("새 단어 1 / 5")
    page.locator('[data-graded="next"]').click()
    expect(page.locator(".graded-step")).to_contain_text("새 단어 2 / 5")
    word=page.locator(".graded-term h2").inner_text()
    profile=lambda:page.evaluate("studyCloudLocal.snapshot().profiles[0]")
    before=profile()
    page.clock.set_fixed_time(start+timedelta(hours=25))
    page.goto(base+"?lang=ja#review",wait_until="domcontentloaded")
    page.locator('[data-graded="due"]').click()
    expect(page.locator(".graded-clue")).to_have_text("趣旨")
    expect(page.locator(".graded-step")).to_contain_text("떠올리기 1 / 1")
    page.reload(wait_until="domcontentloaded")
    expect(page.locator("#graded-input")).to_be_visible()
    page.locator("#graded-input").fill("しゅし")
    page.locator("#graded-answer button").click()
    expect(page.locator(".graded-feedback")).to_contain_text("지난번엔")
    page.locator('[data-graded="next"]').click()
    expect(page.locator(".graded-exits .primary")).to_have_text("풀던 한 판 이어가기")
    page.locator(".graded-exits .secondary").click()
    page.reload(wait_until="domcontentloaded")
    page.get_by_role("button",name="풀던 한 판 이어가기").click()
    expect(page.locator(".graded-step")).to_contain_text("새 단어 2 / 5")
    expect(page.locator(".graded-term h2")).to_have_text(word)
    after=profile()
    assert after["gradedVocab"]["runs"]==before["gradedVocab"]["runs"]
    assert "paused" not in after["gradedVocab"]
    assert after["answered"]==before["answered"]+1 and after["correct"]==before["correct"]+1
    assert not errors,errors
    ctx.close()
    print("N1_INTERRUPTION_OK teach 2/5, review only 趣旨, reload, しゅし, resume same word 2/5, one grade")


if __name__=='__main__':
    with serving() as base, sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        if len(sys.argv)==1:
            verify(browser,base)
        n1_interruption(browser,sys.argv[1] if len(sys.argv)>1 else base)
        browser.close()
