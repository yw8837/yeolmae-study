"""Review invitations follow the saved due instant in disposable local profiles."""
from datetime import datetime, timedelta, timezone
import argparse
from pathlib import Path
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
    expect(page.locator('.round-return')).to_have_text('그림 3개를 내일 22:30부터 다시 봐요.')
    assert page.evaluate("GradedVocab.dueCount(studyCloudLocal.snapshot().profiles[0],'ko')")==0
    assert {row[1] for row in fixture['cards'].values()}=={int(due.timestamp()*1000)}
    for at in [start+timedelta(hours=10),due-timedelta(milliseconds=1)]:
        page.clock.set_fixed_time(at)
        page.reload(wait_until='domcontentloaded')
        expect(page.locator('.round-return')).to_have_text('그림 3개를 오늘 22:30부터 다시 봐요.')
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
    expect(page.locator('.round-return')).to_have_text('그림 3개를 지금 다시 봐요.')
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

    def delayed_home(width):
        held=[]
        home=ctx.new_page()
        home.set_viewport_size({"width":width,"height":740})
        home.clock.set_fixed_time(due)
        home.route('**/graded-ko.js',lambda route:held.append(route),times=1)
        home.goto(base+'?lang=ko#lobby',wait_until='domcontentloaded')
        expect(home.locator('#lobby-title')).to_be_visible()
        def release():
            assert len(held)==1,'due cards load exactly their language catalog'
            held.pop().fulfill(body=(ROOT/'site/graded-ko.js').read_text(encoding='utf8'),content_type='application/javascript')
            wait_until(home,"GradedVocab.ready('ko')")
        return home,release

    # A late invitation must preserve the learner's preferred journal state,
    # including the desktop case where the journal was intentionally closed.
    for width in (320,1050):
        home,release=delayed_home(width)
        home.evaluate("""()=>{
          window.seed=document.querySelector('.seed-path');
          window.startButton=document.querySelector('#trial-round .primary');
        }""")
        journal=home.locator('details.seed-path')
        summary=journal.locator('summary').first
        assert journal.evaluate('e=>e.open')==(width==1050)
        summary.focus()
        home.keyboard.press("Enter")
        assert journal.evaluate('e=>e.open')==(width==320)
        release()
        expect(home.locator('#lobby-title')).to_have_text('헷갈렸던 1개, 기억나요?')
        expect(home.locator('#trial-round [type=submit]')).to_contain_text('복습 한 판 시작')
        expect(summary).to_be_focused()
        assert journal.evaluate('e=>e.open')==(width==320)
        assert home.evaluate("seed.isConnected && startButton.isConnected")
        home.close()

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
    expect(page.locator('.graded-step')).to_contain_text('새 낱말 1 / 3')
    assert 'paused' not in vocab() and vocab()['runs']==pending['runs']
    # Restore the unmodified fixture for the delayed catalog scenario.
    assert page.evaluate("""async data=>{
      const db=studyCloudLocal.snapshot(); db.profiles[0].gradedVocab=data;
      return (await studyCloudLocal.restore(db)).ok;
    }""",pending)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors

    # A delayed optional catalog load must not replace a learner's open dialog.
    guard,release=delayed_home(320)
    guard.locator('[data-action=studyOptions]').click()
    guard.locator('.start-choices input[value=flash]').focus()
    guard.evaluate("window.reviewDialog=document.querySelector('.plan-dialog')")
    release()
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
    # Three earlier pictures are due too. The very next set should give them
    # priority, not suggest it will contain the latest set's one due card.
    expect(page.locator('.round-return')).to_have_text('다시 볼 그림 4개 중 3개부터 풀어요.')
    assert page.evaluate("""()=>{
      const p=studyCloudLocal.snapshot().profiles[0],api=GradedVocab,r=api.current(p,'ko');
      const plan=api.nextBatch(p,'ko');
      return api.dueCount(p,'ko')===4 && !plan.fresh.length &&
        plan.due.length===3 && plan.due.every(e=>!r.queue.includes(e.id));
    }""")
    # Now isolate the staggered batch. Its last two due times are in the future.
    assert page.evaluate("""async ()=>{
      const db=studyCloudLocal.snapshot(),p=db.profiles[0],v=p.gradedVocab;
      for(const [id,record] of Object.entries(v.cards)){
        if(!v.runs.ko0.queue.includes(id))record[1]=Date.now()+86400000;
      }
      return (await studyCloudLocal.restore(db)).ok;
    }""")
    page.goto(base+'?lang=ko#graded',wait_until='domcontentloaded')
    expect(page.locator('.round-return')).to_have_text('그림 1개를 지금 다시 봐요.')
    assert page.evaluate("GradedVocab.dueCount(studyCloudLocal.snapshot().profiles[0],'ko')")==1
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


def completed_level(browser,base,output=None):
    """One fresh word remains. Finish, play other words, then come back when it is due."""
    for lang,level,count in [("ko",0,3),("ja",4,5),("en",12,5)]:
        ctx=browser.new_context(viewport={"width":320,"height":568},timezone_id="Asia/Seoul",
                                reduced_motion="reduce",service_workers="block",is_mobile=True,has_touch=True)
        try:
            page=ctx.new_page()
            page.on("dialog",lambda dialog:dialog.accept())
            errors=[]
            page.on("pageerror",lambda error:errors.append(str(error)))
            now=datetime(2026,12,21,0,12,tzinfo=timezone.utc)
            page.clock.set_fixed_time(now)
            page.goto(base+"?lang="+lang+"#graded",wait_until="domcontentloaded",timeout=45000)
            loc=page.locator
            expect(loc("#graded-level")).to_be_visible(timeout=20000)
            if level:
                loc("#graded-level").select_option(str(level))
                wait_until(page,"([l,n])=>studyCloudLocal.snapshot().profiles[0].gradedVocab?.levels?.[l]===n",
                           arg=[lang,level])
            result=page.evaluate("""async ([lang,level])=>{
              const s=studyCloudLocal.snapshot(),p=s.profiles[0],a=GradedVocab,now=Date.now();
              a.select(p,lang,level);
              p.gradedVocab.readAloud=false;
              await a.loadLevel(lang,level,p);
              const deck=a.deck(lang,level);
              for(const e of deck.slice(0,-1))p.gradedVocab.cards[e.id]=[2,now+172800000];
              a.start(p,lang,now);
              const r=a.current(p,lang);
              if(r.size!==1 || r.phase!=="teach")throw Error("One word expected");
              if(!(await studyCloudLocal.restore(s)).ok)throw Error("Last word fixture");
              return {n:deck.length,id:r.queue[0]};
            }""",[lang,level])
            page.reload(wait_until="domcontentloaded")
            expect(loc(".graded-phase-teach")).to_be_visible(timeout=20000)
            loc("[data-graded=next]").tap()
            expect(loc(".graded-phase-ask")).to_be_visible()
            answer=loc(f'[data-graded="answer"][data-value="{result["id"]}"]')
            if lang=="ko":loc(".young-replay").tap()
            expect(answer).to_be_enabled(timeout=20000)
            answer.tap()
            expect(loc(".graded-feedback")).to_be_visible()
            loc("[data-graded=next]").tap()
            expect(loc(".vocab-result")).to_be_visible(timeout=20000)
            expect(loc(".vocab-result h2")).to_have_text("한 번에 찾았어요!" if lang=="ko" else "한 번에 맞혔어요!")
            expect(loc(".vocab-result")).to_contain_text(f'{result["n"]}개를 다 봤어요')
            expect(loc(".graded-exits [data-graded=start]")).to_have_count(0)
            extra=loc(".graded-exits [data-more-words]")
            board=loc("dialog.recall-game[open]")
            current=board.locator("[data-recall-id]")
            def save(name):
                if output:
                    page.evaluate("document.fonts.ready")
                    if name=="home":
                        page.evaluate("""async ()=>{
                          const el=document.querySelector("[data-postcard] .postal-art");
                          if(!el)throw Error("No postcard on study desk");
                          const url=getComputedStyle(el,'::before').backgroundImage.match(/url\\("([^"]+)"\\)/);
                          if(!url)throw Error("Postcard art not found");
                          const img=new Image();
                          img.src=url[1];
                          await img.decode();
                        }""")
                    page.screenshot(path=output/f"{lang}-complete-{name}.png",animations="disabled")
            def score():
                return page.evaluate("""()=>{
                  const p=studyCloudLocal.snapshot().profiles[0];
                  return [p.gradedVocab,p.answered,p.correct,p.xp,p.days];
                }""")
            before=score()
            assert before[1:3]==[1,1] and before[4]==["2026-12-21"]
            save("result")
            extra.tap()
            seen={result["id"]}
            for n in range(count):
                task=current.get_attribute("data-recall-id")
                assert task not in seen and task in before[0]["cards"],task
                seen.add(task)
                entry=page.evaluate("id=>GradedVocab.getEntry(id)",task)
                assert entry["band"]==lang+str(level)
                if n==0:
                    assert board.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
                    save("play")
                if lang=="ko":
                    expect(board.locator(".shadow-question")).to_be_visible()
                    button=board.locator("[data-picture-id]")
                    pos=button.evaluate_all("(bs,id)=>bs.findIndex(b=>b.dataset.pictureId===id)",task)
                    assert pos>=0
                    button.nth(pos).tap()
                else:
                    if board.locator("[data-piece]").count():board.locator("[data-switch]").tap()
                    board.locator("input").fill(entry.get("reading") or entry["term"])
                    board.locator("form button").tap()
                board.locator("[data-recall-next]").tap()
            save("end")
            board.locator("[data-recall-continue]").tap()
            wait_until(page,"ids=>!ids.includes(document.querySelector('dialog[open] [data-recall-id]')?.dataset.recallId || '')",
                       arg=["",*seen])
            board.locator("[data-recall-close]").tap()
            expect(board).to_have_count(0)
            expect(extra).to_be_focused()
            assert score()==before
            loc(".graded-exits [data-go=lobby]").tap()
            button=loc("#trial-round .primary")
            expect(loc("#lobby-title")).to_contain_text(f'{result["n"]}개를 다 봤어요')
            expect(button).to_be_in_viewport(ratio=1)
            save("home")
            page.reload(wait_until="domcontentloaded")
            expect(button).to_be_enabled(timeout=20000)
            button.tap()
            expect(current).to_be_visible(timeout=20000)
            assert current.get_attribute("data-recall-id")!=result["id"]
            board.locator("[data-recall-close]").tap()
            expect(board).to_have_count(0)
            expect(button).to_be_focused()
            assert score()==before
            page.clock.set_fixed_time(now+timedelta(days=1))
            page.reload(wait_until="domcontentloaded")
            expect(button).to_contain_text("복습 한 판 시작",timeout=20000)
            button.tap()
            expect(loc(".graded-phase-ask")).to_be_visible(timeout=20000)
            assert score()[0]["runs"][lang+str(level)]["queue"]==[result["id"]]
            assert not errors,errors
            print("LEVEL_RETURN_OK",lang,level,"bonus from result and home, fresh set, unchanged record, due word")
        finally:
            ctx.close()


def daily_mix(browser,base,output=None):
    # Two completed days, correct only on retries. Start today through the
    # main invitation, then interrupt it for a review-only session.
    for lang,level,size in [("ko",0,3),("ja",4,5),("en",12,5)]:
        ctx=browser.new_context(viewport={"width":320,"height":568}, timezone_id="Asia/Seoul",
                                reduced_motion="reduce", service_workers="block",is_mobile=True,has_touch=True)
        try:
            page=ctx.new_page()
            page.on("dialog",lambda dialog:dialog.accept())
            errors=[]
            page.on("pageerror",lambda error:errors.append(str(error)))
            page.add_init_script("""{
                const request=window.fetch;
                window.accountLookups=0;
                window.fetch=function(url,options) {
                  if(url==='/api/account')window.accountLookups++;
                  return request.call(this,url,options);
                };
            }""")
            page.clock.set_fixed_time(datetime(2026,12,29,9,tzinfo=timezone.utc))
            page.goto(base+"?lang="+lang+"#graded",wait_until="domcontentloaded",timeout=45000)
            loc=page.locator
            def shot(name):
                if output:
                    page.evaluate("document.fonts.ready")
                    # Capture the settled page after the native touch ripple.
                    page.wait_for_timeout(280)
                    page.screenshot(path=output/f"{lang}-{name}.png",animations="disabled")
            expect(loc("#graded-level")).to_be_visible(timeout=20000)
            if level:
                # Follow the UI so a new notebook starts at the selected level, too.
                loc("#graded-level").select_option(str(level))
                wait_until(page,"([l,n])=>studyCloudLocal.snapshot().profiles[0].gradedVocab?.levels?.[l]===n",
                           arg=[lang,level])
            data=page.evaluate("""async ([lang,level])=>{
              const db=studyCloudLocal.snapshot(),p=db.profiles[0],a=GradedVocab;
              a.select(p,lang,level);
              p.gradedVocab.readAloud=false;
              await a.loadLevel(lang,level,p);
              const expected=a.deck(lang,level).slice(0,a.batchSize(p,lang)+1).map(e=>e.id);
              for(let d=2;d;d--){
                const t=Date.now()-d*86400000;
                // This fixture bypasses the UI when setting up two completed
                // sessions. Show those two study days in the gallery, too.
                p.days.push(new Date(t).toISOString().slice(0,10));
                PictureCards.start(p,lang,t);
                for(let step=0;step<20;step++){
                  const m=PictureCards.model(p,lang,t);
                  if(m.round.phase==="done")break;
                  if(m.round.phase==="teach")PictureCards.learn(p,lang);
                  else if(m.round.phase==="feedback")PictureCards.next(p,lang);
                  else {
                    const right=m.choices.indexOf(m.current), miss=m.round.position<3;
                    PictureCards.choose(p,lang,miss?(right+1)%3:right,t);
                  }
                }
                a.start(p,lang,t);
                const r=a.current(p,lang);
                while(r.phase!=="done"){
                  if(r.phase==="ask")a.assess(p,lang,r.pos>=r.size?a.entryFor(r).id:"",false,t);
                  a.advance(p,lang);
                }
              }
              if(!(await studyCloudLocal.restore(db)).ok)throw Error("daily fixture "+lang);
              return {expected,cards:p.gradedVocab.cards};
            }""",[lang,level])
            page.reload(wait_until="domcontentloaded")
            label=f"복습 {size-1} · 새 "+("낱말" if lang=="ko" else "단어")+" 1"
            expect(loc(".graded-exits .primary")).to_contain_text(label)
            only=loc('.round-return[data-graded=review-level]')
            expect(only).to_have_text(("새 그림 없이 " if lang=="ko" else "새 단어 없이 ")+f"{size}개 복습하기")
            assert only.evaluate("b=>b.getBoundingClientRect().height>=44 && b.scrollWidth<=b.clientWidth+1")
            expect(loc("#graded-level")).to_have_value(str(level))
            shot("result")
            if lang=="ko":
                expect(loc(".young-result h2")).to_contain_text("다 찾았어요")
                expect(loc("#round-retry")).to_contain_text("첫 시도 0개")
                expect(loc("#round-retry")).to_contain_text("다시 도전해 3개")
                expect(loc(".young-result [data-listen-start=round]")).to_contain_text("듣고 그림 찾기")
                assert loc(".young-result .hear-after").bounding_box()["height"] <= 80
                shadow=loc(".round-play [data-shadow]")
                expect(shadow).to_contain_text("그림자 찾기")
                before=page.evaluate("studyCloudLocal.snapshot()")
                shadow.tap()
                game=loc("dialog.recall-game[open]")
                expect(game.locator(".shadow-question")).to_be_visible()
                expect(game.locator(".recall-picture-cue")).to_be_hidden()
                first=game.locator("[data-recall-id]").get_attribute("data-recall-id")
                correct=game.locator(f'[data-picture-id="{first}"]')
                assert game.locator(".shadow-question .picnic-picture").evaluate("e=>getComputedStyle(e).filter!=='none'")
                shot("shadow")
                # A short landscape screen needs both the shape and all choices
                # before the first tap, without having to remember either off-screen.
                page.set_viewport_size({"width":568,"height":320})
                expect(game.locator(".shadow-question")).to_be_in_viewport(ratio=1)
                choices=game.locator("[data-picture-id]")
                expect(choices).to_have_count(3)
                for item in choices.all():
                    expect(item).to_be_in_viewport(ratio=1)
                shot("shadow-wide")
                correct.tap()
                expect(game.locator(".recall-solved")).to_be_visible()
                expect(game.locator(".recall-solved h3")).to_have_text(first.split("/",1)[1])
                expect(game.locator("[data-recall-next]")).to_be_in_viewport(ratio=1)
                page.set_viewport_size({"width":320,"height":568})
                shot("shadow-answer")
                game.locator("[data-recall-close]").tap()
                expect(shadow).to_be_focused()
                assert page.evaluate("studyCloudLocal.snapshot()")==before
                expect(loc(".picture-replay")).to_be_hidden()
                loc(".prior-round > summary").tap()
                expect(loc(".picture-replay button").first).to_be_visible()
                loc(".prior-round > summary").tap()
            # The ordinary action keeps one new word. The other action must
            # stay in this same level, begin with no preview and write no answer.
            ready=page.evaluate("studyCloudLocal.snapshot()")
            only.tap()
            expect(loc(".graded-step")).to_contain_text(f"떠올리기 1 / {size}")
            separate=page.evaluate("studyCloudLocal.snapshot().profiles[0].gradedVocab")
            preview=separate["runs"][lang+str(level)]
            assert preview["fresh"]==[] and preview["queue"]==data["expected"][:size]
            assert separate["cards"]==data["cards"]
            assert page.evaluate("async s=>(await studyCloudLocal.restore(s)).ok",ready)
            page.reload(wait_until="domcontentloaded")
            expect(only).to_be_visible(timeout=20000)
            loc(".wordmark").tap()
            invite=loc("#trial-round [type=submit]")
            expect(invite).to_contain_text(label)
            account=loc("study-account-label")
            expect(account).to_be_attached()
            expect(account).not_to_have_attribute("aria-busy","true")
            page.reload(wait_until="domcontentloaded")
            expect(invite).to_contain_text(label)
            assert invite.evaluate("""el=>{
              const b=el.getBoundingClientRect();
              return b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1;
            }""")
            def saved():
                return page.evaluate("studyCloudLocal.snapshot().profiles[0].gradedVocab")
            sid=lang+str(level)
            expect(loc("#lobby-title")).to_contain_text(f"헷갈렸던 {size-1}개")
            expect(loc(".journal-goal .study-week")).to_contain_text("2 / 3일")
            if lang=="ja":
                assert page.evaluate("studyCloudLocal.snapshot().profiles[0].wordPrefs.level===4")
                expect(loc(".activity-shelf")).not_to_contain_text("N5")
            expect(account).not_to_have_attribute("aria-busy","true")
            assert page.evaluate("window.accountLookups")==1,"One account request per home load"
            shot("home")
            invite.tap()
            expect(loc(".graded-step")).to_contain_text(("새 낱말" if lang=="ko" else "새 단어")+" 1 / 1")
            shot("learn")
            mixed=saved()["runs"][sid]
            expected=data["expected"]
            assert mixed["fresh"]==expected[-1:]
            assert mixed["queue"]==expected[:size-1]+expected[-1:]
            page.goto(base+"?lang="+lang+"#review",wait_until="domcontentloaded")
            expect(loc("[data-graded=due]")).to_contain_text("단계별 어휘 복습 · 1단어")
            loc("[data-graded=due]").tap()
            expect(loc(".graded-step")).to_contain_text("떠올리기 1 / 1")
            page.reload(wait_until="domcontentloaded")
            expect(loc(".graded-step")).to_contain_text("떠올리기 1 / 1")
            run=saved()["runs"][sid]
            assert run["fresh"]==[] and run["queue"]==[expected[size-1]]
            assert saved()["paused"][sid]==mixed
            assert saved()["cards"]==data["cards"]
            shot("review")
            page.goto(base+"?lang="+lang+"#picturecards",wait_until="domcontentloaded")
            start=loc('[data-action="startPictureRound"]')
            expect(start).to_have_text("복습 2개 · 새 낱말 1개")
            expect(loc(".picture-extras")).to_be_hidden()
            assert loc(".picture-round .picture-tile:visible").count()==0
            assert start.evaluate("""el=>{
              const b=el.getBoundingClientRect();
              return b.y>=0 && b.bottom<=innerHeight &&
                el.contains(document.elementFromPoint(b.x+b.width/2,b.bottom-3));
            }""")
            shot("pictures")
            history=loc(".prior-round > summary")
            history.tap()
            expect(loc(".picture-extras")).to_be_visible()
            shot("history")
            loc(".picture-riddle").tap()
            expect(loc(".riddle-game")).to_be_visible()
            loc(".riddle-game [data-close]").tap()
            expect(loc(".picture-riddle")).to_be_focused()
            history.tap()
            start.tap()
            expect(loc(".picture-card-question")).to_be_visible()
            assert saved()["paused"][sid]==mixed
            assert not errors,errors
        finally:
            ctx.close()
    print("DAILY_MIX_OK 320px, KO first pictures, JLPT N1, English C2, third visit, ordinary batch and isolated review")


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url",nargs="?")
    parser.add_argument("--output",type=Path,help="capture the daily review gallery only")
    parser.add_argument("--webkit",action="store_true")
    args=parser.parse_args()
    if args.output:
        args.output.mkdir(exist_ok=True,parents=True)
    with serving() as base, sync_playwright() as pw:
        browser=pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        try:
            target=args.url or base
            if not args.output:
                if not args.url:
                    verify(browser,base)
                n1_interruption(browser,target)
            daily_mix(browser,target,args.output)
            completed_level(browser,target,args.output)
        finally:
            browser.close()
