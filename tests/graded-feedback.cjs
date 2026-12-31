"use strict";
const assert=require("node:assert/strict");
global.window=global;
const languages=["ko","en","ja"];
for(const lang of languages) for(const prefix of ["graded-","graded-ref-","recall-"]) require("../site/"+prefix+lang);
require("../site/picnic");
require("../site/ja-answers");
require("../site/graded-practice");
require("../site/scene-play");
require("../site/graded-view");
// Shared by the quiz explanation and the optional example on a flash card.
// Medicine contains "me", but the learner needs to find the separate word.
const escapeText=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
assert.equal(gradedExample("Medicine for ME.", "me", escapeText), "Medicine for <mark>ME</mark>.");
assert.equal(gradedExample("Meeting a friend.", "me", escapeText), "Meeting a friend.");
assert.equal(gradedExample("질문 & <답변>", "답변", escapeText), "질문 &amp; &lt;<mark>답변</mark>&gt;");
assert.equal(gradedExample("質問の趣旨を確認", "趣旨", escapeText), "質問の<mark>趣旨</mark>を確認");
assert.equal(gradedExample("one < two", "<", escapeText), "one <mark>&lt;</mark> two");
assert.equal(gradedExample("<one>", "", escapeText), "&lt;one&gt;");
const blank=()=>"";
window.Harvest={fruit:blank};
const view={esc:String,go:blank,icon:blank,number:String};

(async()=>{
  const api=GradedVocab, day=86400000, now=1800000000000;
  let levelCount=0, sceneCases=0, totalScenes=0, retryTypes=0;

  // Every available band starts from previously unseen words. First round
  // distractors must be drawn from the displayed batch, never hidden content.
  for(const lang of languages){
    await api.load(lang);
    if(lang==="ko") {
      const young=api.deck("ko",0);
      assert.equal(young.length,110);
      assert.deepEqual(Object.keys(youngPictures),young.map(e=>e.term));
      assert.equal(new Set(young.map(e=>e.picture)).size,young.length);
      assert.equal(new Set(young.map(Picnic.picture)).size,young.length);
      for(const e of young) {
        const svg=Picnic.picture(e);
        assert.match(svg,/^<svg class="picnic-picture" [^>]+aria-hidden="true"/);
        assert.doesNotMatch(svg,/<(?!\/?(?:svg|path|circle|ellipse|rect|line|polyline|polygon|g)\b)|href|url\(|\bon\w+\s*=/i);
      }
      assert.doesNotMatch(Picnic.picture({term:"constructor",picture:"<i>"}),/<svg|<i>|function/);
    }
    for(const level of api.labels[lang].keys()){
      const p={}; api.select(p,lang,level); api.start(p,lang,now);
      const r=api.current(p,lang), initial=r.queue.slice(0,r.size);
      assert.ok(r.fresh.length>0,`${lang}${level} has a teach-first round`);
      while(r.phase==="teach") api.advance(p,lang);
      for(let i=0;i<r.size;i++){
        r.pos=i;
        const e=api.entryFor(r), mode=api.modeFor(p,lang,r,e), choices=api.choices(p,lang,r,e,mode);
        assert.ok(choices.length>=2,`${lang}${level} first round has at least two choices`);
        assert.ok(choices.every(x=>initial.includes(x.id)),`${lang}${level} first-round distractor is a taught word`);
      }
      // An optional retry may pick a different distractor. The original answer
      // and every practice option must point to their own dictionary entries.
      r.pos=0;
      const target=api.entryFor(r);
      const modes=target.band==="ko0"?["picture"]:["term","meaning"];
      if(lang==="ja" && target.reading && target.reading!==target.term) modes.push("reading");
      for(const mode of modes) {
        const choices=api.choices(p,lang,r,target,mode);
        const wrong=choices.find(o=>o!==target);
        if(!wrong) continue;
        const errors={[target.id]:{mode,pick:wrong.id}};
        const [row]=api.corrections(p,lang,{...r,errors});
        assert.equal(row.mine,api.optionValue(wrong,mode));
        if(mode==="picture") {
          assert.equal(row.labels[row.mine],wrong.term);
          assert.equal(row.optionPictures.get(row.mine),Picnic.picture(wrong));
          assert.equal(row.optionPictures.get(row.answer),Picnic.picture(target));
          continue;
        }
        assert.equal(row.firstHint,row.hints.get(row.mine));
        const previous=mode==="term" && api.deck(lang,level).find(item=>!row.hints.has(item.term));
        if(previous) {
          const oldErrors={[target.id]:{mode,pick:previous.id}};
          const [past]=api.corrections(p,lang,{...r,errors:oldErrors});
          assert.equal(past.mine,previous.term);
          assert.ok(past.firstHint.includes(previous.meaning));
          assert.deepEqual(past.hints,row.hints);
        }
        assert.ok(!row.explain.includes("내가 고른 낱말"));
        for(const item of choices) {
          const value=api.optionValue(item,mode);
          const hint=row.hints.get(value);
          assert.ok(hint.includes(mode==="meaning"?item.term:item.meaning),item.id+" "+mode+" "+value);
          if(item.reading && item.reading!==value) assert.ok(hint.includes(item.reading));
        }
      }
      // Persist/reload preserves both seed-driven options and the selected item.
      r.pos=0; const a=api.choices(p,lang,r,api.entryFor(r),api.modeFor(p,lang,r,api.entryFor(r))).map(x=>x.id);
      const resumed=structuredClone(p), rr=api.current(resumed,lang), ee=api.entryFor(rr);
      assert.deepEqual(api.choices(resumed,lang,rr,ee,api.modeFor(resumed,lang,rr,ee)).map(x=>x.id),a,`${lang}${level} deterministic after reload`);
      assert.equal(api.valid(resumed.gradedVocab),true,`${lang}${level} saved format valid`);
      // Legacy pending rounds without format marker stay readable and valid.
      delete resumed.gradedVocab.runs[lang+level].format;
      delete resumed.gradedVocab.runs[lang+level].choiceVersion;
      if(lang==="ja") assert.equal(api.valid(resumed.gradedVocab),false,"Old format cannot carry new scene versions");
      delete resumed.gradedVocab.runs[lang+level].sceneVersion;
      assert.equal(api.valid(resumed.gradedVocab),true,`${lang}${level} legacy format remains valid`);
      levelCount++;

      // Every deck batch, including a final short tail, must provide usable
      // choices from this batch plus previously learned words only.
      const deck=api.deck(lang,level);
      const size=api.batchSize(p,lang);
      for(let offset=0;offset<deck.length;offset+=size){
        const batch=deck.slice(offset,offset+size), learned=deck.slice(0,offset);
        const cards=Object.fromEntries(learned.map(x=>[x.id,[1,now+day]]));
        const q={format:2,queue:batch.map(x=>x.id),size:batch.length,pos:0,seed:offset+17,
          fresh:batch.map(x=>x.id),missed:[],errors:{}};
        const state={gradedVocab:{levels:{[lang]:level},runs:{[lang+level]:q},cards}};
        const e=batch[0], mode=api.modeFor(state,lang,q,e), choices=api.choices(state,lang,q,e,mode);
        assert.ok(choices.length>=Math.min(2,batch.length+learned.length),`${lang}${level} batch ${offset} has options`);
        assert.ok(choices.every(x=>batch.includes(x)||learned.includes(x)),`${lang}${level} batch ${offset} uses only learned/batch distractors`);
        if(offset+size>=deck.length) assert.ok(choices.length>=2,`${lang}${level} final short batch falls back to known words`);
      }
    }
  }
  assert.equal(levelCount,33,"all 33 language bands covered");

  // These source definitions contain the answer with its final e dropped.
  // A scheduled review must ask from the Korean meaning instead of exposing it.
  for(const [term,inflection] of [["hibernate","hibernating"],["emulate","emulating"],
      ["guide","guiding"],["choke","choking"],["glare","glaring"]]) {
    const e=api.getEntry("en/"+term);
    assert.ok(e,term+" exists in the advanced English catalog");
    assert.match(e.definition,new RegExp(inflection,"i"),term+" source contains its inflected form");
    assert.doesNotMatch(e.definition,new RegExp(term,"i"),term+" tests the dropped-e case");
    assert.equal(api.cloze(e,"en"),"",term+" reaches the definition check");
    const p={gradedVocab:{cards:{[e.id]:[2,now+day]}}};
    const r={format:2,queue:[e.id],size:1,pos:0,fresh:[],seed:7};
    assert.equal(api.modeFor(p,"en",r,e),"term",term+" does not show the leaking definition");
    const old={...r,errors:{[e.id]:{mode:"definition",typed:term+"x"}}};
    assert.equal(api.corrections(p,"en",old)[0].prompt,e.meaning,term+" old practice hides the answer too");
    assert.equal(api.modeFor(p,"en",r,{...e,definition:e.definition.toUpperCase()}),"term",
      term+" detects the inflected answer regardless of case");
    assert.equal(api.modeFor(p,"en",r,{...e,definition:"An action or entity described without its English name."}),
      "definition",term+" can still use a definition that does not reveal the answer");
  }

  // Probe every authored scene against every five-card batch in every band.
  // A retry scene is valid only when ScenePlay actually supplies two distinct
  // options and its answer matches the retried headword.
  for(const lang of languages){
    for(const level of api.labels[lang].keys()){
      const deck=api.deck(lang,level);
      for(let offset=0;offset<deck.length;offset+=5){
        const batch=deck.slice(offset,offset+5);
        if(batch.length<2) continue;
        // Same-kana pairs appear only in the optional spelling game.
        const scenes=ScenePlay.pairs(lang,batch).filter(item=>!item.kana);
        totalScenes+=scenes.length;
        for(let sceneIndex=0;sceneIndex<scenes.length;sceneIndex++){
          const scene=scenes[sceneIndex];
          const sameAnswer=scenes.filter(item=>item.answer.id===scene.answer.id);
          const answerIndex=sameAnswer.findIndex(item=>item.title===scene.title && item.sentence===scene.sentence);
          const seed=(answerIndex+sameAnswer.length-batch.length%sameAnswer.length)%sameAnswer.length;
          const r={format:2,...(lang==="ja"?{sceneVersion:1}:{}),queue:[...batch.map(x=>x.id),scene.answer.id],size:batch.length,pos:batch.length,seed,
            fresh:[],missed:[scene.answer.id],errors:{[scene.answer.id]:{mode:"context",pick:scene.options.find(x=>x.id!==scene.answer.id).id}}};
          const selected=api.retryScene(lang,r,scene.answer);
          assert.ok(selected,`${lang}${level} scene is selected on retry`);
          assert.equal(selected.answer.id,scene.answer.id);
          assert.equal(selected.title,scene.title,`${lang}${level} seed selects expected situation`);
          assert.equal(selected.sentence,scene.sentence,`${lang}${level} seed selects expected sentence`);
          const mode=api.modeFor({gradedVocab:{cards:{}}},lang,r,scene.answer);
          assert.equal(mode,"context");
          const choices=api.choices({gradedVocab:{cards:{}}},lang,r,scene.answer,mode);
          assert.equal(choices.length,2,`${lang}${level} retry scene has two choices`);
          assert.ok(choices.some(x=>x.id===scene.answer.id));
          assert.ok(choices.some(x=>x.id!==scene.answer.id));
          const p={gradedVocab:{levels:{[lang]:level},runs:{[lang+level]:r},cards:{}}};
          assert.equal(api.speech(p,lang,true),ScenePlay.fill(scene,lang).text,`${lang}${level} retry speaks selected scene`);
          r.phase="ask";
          assert.equal(api.assess(p,lang,scene.answer.id,false,now).correct,true);
          const html=renderGradedVocab({profile:p,studyLang:lang},view);
          assert.equal(html.split(scene.after).length,2,`${lang}${level} ${scene.title} keeps the outcome once`);
          assert.ok(html.includes(scene.why),`${lang}${level} ${scene.title} keeps the word explanation`);
          if(scene.answer.definition){
            const [short,meaning]=scene.answer.meaning.split(" · ");
            assert.ok(meaning && html.includes(`class="graded-meaning">${short}</p>`));
            assert.ok(html.includes('<details class="retry-dictionary"><summary>사전 풀이</summary>'));
            assert.ok(html.includes(meaning) && html.includes(scene.answer.definition));
          }
          sceneCases++;
        }
      }
    }
  }
  assert.equal(totalScenes,389,"authored situation count across all five-card batches");
  assert.equal(sceneCases,389,"all graded situations are selectable for retry");

  // Force both kinds of miss, then verify retry is a different task and does
  // not rewrite the original score, interval, or due date.
  for(const lang of ["en","ja"]){
    const p={}; api.select(p,lang,0); api.start(p,lang,now);
    const r=api.current(p,lang); while(r.phase==="teach") api.advance(p,lang);
    const e=api.entryFor(r), mode=api.modeFor(p,lang,r,e), firstChoices=api.choices(p,lang,r,e,mode);
    const firstDate=now+day, firstBox=0;
    const wrong=firstChoices.find(x=>x.id!==e.id); assert.ok(wrong);
    api.assess(p,lang,wrong.id,false,now); api.advance(p,lang);
    for(let i=1;i<r.size;i++){const x=api.entryFor(r); api.assess(p,lang,x.id,false,now); api.advance(p,lang);}
    assert.equal(r.phase,"ask");
    assert.equal(api.entryFor(r).id,e.id);
    const retryMode=api.modeFor(p,lang,r,e);
    assert.notEqual(retryMode,mode,`${lang} retry presents a different mode`);
    assert.equal(p.gradedVocab.cards[e.id][0],firstBox);
    assert.equal(p.gradedVocab.cards[e.id][1],firstDate);
    const retryChoices=api.choices(p,lang,r,e,retryMode);
    assert.ok(retryChoices.length>=2,`${lang} retry has >=2 actual options`);
    assert.equal(api.writing(r,e),false,"retry defaults to choices, not typed input");
    api.assess(p,lang,"intentionally-wrong",true,now);
    assert.ok(r.retryInput,"typed retry miss retained for feedback");
    assert.equal(p.gradedVocab.cards[e.id][0],firstBox,"retry does not alter first score");
    assert.equal(p.gradedVocab.cards[e.id][1],firstDate,"retry does not move first due date");
    api.advance(p,lang);
    assert.equal(Object.hasOwn(r,"retryInput"),false,"retry input cleared on next item");
    retryTypes++;
  }
  assert.equal(retryTypes,2);
  // A learner who typed a reading must practise the reading, even though the
  // original question also accepted the written form. Never reveal it as audio.
  for(const [lang,level,miss] of [["ja",4,"しゅじ"],["ja",4,"シュジ"],["en",0,"ii"]]){
    const p={}; api.select(p,lang,level); api.start(p,lang,now);
    const r=api.current(p,lang);
    while(r.phase==="teach") api.advance(p,lang);
    const e=api.entryFor(r);
    while(r.pos<r.size){
      api.assess(p,lang,r.pos===0?miss:api.entryFor(r).id,r.pos===0,now);
      api.advance(p,lang);
    }
    assert.ok(api.writing(r,e));
    assert.equal(api.speech(p,lang),"");
    const mode=api.modeFor(p,lang,r,e);
    if(lang==="ja"){
      assert.equal(mode,"reading");
      const [row]=api.corrections(p,lang,r);
      assert.equal(row.accept("趣旨"),false);
      assert.equal(row.accept("シュシ"),true);
      assert.equal(row.spelling(miss)[1],miss==="シュジ"?"シュシ":"しゅし");
      assert.equal(api.assess(p,lang,"趣旨",true,now).correct,false);
      assert.equal(r.recalled,undefined);
      api.advance(p,lang);
      assert.equal(p.gradedVocab.readingReviews[e.id],true);
      api.start(p,lang,now+day);
      const review=api.current(p,lang);
      assert.equal(api.modeFor(p,lang,review,e),"reading");
      assert.equal(api.assess(p,lang,"しゅし",true,now+day).correct,true);
      assert.equal(p.gradedVocab.readingReviews[e.id],undefined);
      assert.equal(api.valid(p.gradedVocab),true);
      p.gradedVocab.readingReviews[e.id]=true;
      assert.equal(api.valid(p.gradedVocab),false);
    } else {
      assert.equal(mode,"context");
      assert.ok(api.retryScene(lang,r,e));
      assert.equal(api.assess(p,lang,"I",true,now).correct,true);
    }
  }
  // Render completed rounds with every possible count of skipped answers and
  // successful retries. An unknown has no submitted answer to compare.
  window.location={protocol:"file:"};
  window.Harvest.practiceIds=()=>[];
  const resultView={...view,seedProgress:()=>({days:1,stages:[[1,"새싹"]],index:0,portrait:blank}),sheet:blank};
  const originalNow=Date.now;
  Date.now=()=>now;
  let resultCases=0, optionalResults=0;
  for(const lang of languages){
    for(const level of api.labels[lang].keys()){
      if(lang==="ko" && level===0) continue; // Separate child picture flow.
      const sample={};
      api.select(sample,lang,level);
      const size=api.batchSize(sample,lang);
      for(let missed=0;missed<=size;missed++) for(let regained=0;regained<=missed;regained++){
        const p={};
        api.select(p,lang,level);
        api.start(p,lang,now);
        const r=api.current(p,lang);
        assert.equal(r.size,size);
        while(r.phase==="teach") api.advance(p,lang);
        for(let i=0;i<size;i++){
          api.assess(p,lang,i<missed?"":api.entryFor(r).id,false,now);
          if(!regained){
            const canEnd=i===size-1 && missed>0;
            assert.equal(api.canFinish(p,lang),canEnd);
            const page=renderGradedVocab({profile:p,studyLang:lang,week:[]},resultView);
            assert.equal(page.includes('data-graded="results"'),canEnd);
            const saved=structuredClone(p);
            assert.equal(api.advance(saved,lang,{resultsOnly:true}),canEnd);
            if(!canEnd)assert.deepEqual(saved,p);
            else {
              assert.ok(page.includes(`${missed}개 다시 풀기`));
              assert.equal(api.current(saved,lang).phase,"done");
              assert.ok(api.valid(saved.gradedVocab));
              const finished=renderGradedVocab({profile:saved,studyLang:lang,week:[]},resultView);
              assert.ok(finished.includes(`첫 시도 ${size-missed} / ${size}개 정답`));
              assert.doesNotMatch(finished,/다시 푼|다시 맞혔어요|다시 풀어 |data-graded="results"/);
              assert.deepEqual(saved.gradedVocab.cards,p.gradedVocab.cards);
              assert.deepEqual(saved.gradedVocab.memory,p.gradedVocab.memory);
              assert.deepEqual(api.current(saved,lang).errors,r.errors);
              assert.equal(api.advance(saved,lang,{resultsOnly:true}),false);
              optionalResults++;
            }
          }
          api.advance(p,lang);
        }
        const firstCards=structuredClone(p.gradedVocab.cards);
        for(let i=0;i<missed;i++){
          api.assess(p,lang,i<regained?api.entryFor(r).id:"",false,now);
          api.advance(p,lang);
        }
        assert.equal(r.phase,"done");
        const html=renderGradedVocab({profile:p,studyLang:lang,week:[]},resultView);
        assert.ok(html.includes(missed?`첫 시도 ${size-missed} / ${size}개 정답`:`${size}개 모두 한 번에 맞혔어요!`));
        if(regained && regained<missed) assert.ok(html.includes(`다시 푼 ${missed}개 중 ${regained}개를 맞혔어요.`));
        assert.ok(html.includes(`이번 판 ${size}개 모두`));
        if(regained===missed && regained===1) {
          const again=api.getEntry(r.recalled[0]).term;
          assert.ok(html.includes(`다시 맞혔어요 · <strong lang="${lang}">${again}</strong>`));
        } else if(regained===missed && regained) assert.ok(html.includes(missed===size?
          `다시 풀어 ${size}개 모두 맞혔어요.`:`놓친 ${regained}개도 다시 맞혔어요.`));
        if(!regained) assert.doesNotMatch(html,/다시 푼|다시 맞혔어요|재도전 0개/);
        assert.doesNotMatch(html,/class="round-mistakes"/);
        assert.deepEqual(p.gradedVocab.cards,firstCards);
        resultCases++;
      }
    }
  }
  // A scheduled review may contain just one due word. Older saves need not
  // include the retry outcome. Missing evidence must not invent a win or loss.
  const read={};
  api.select(read,"ja",4);
  const initial=api.deck("ja",4)[0];
  read.gradedVocab.cards[initial.id]=[1,now];
  api.start(read,"ja",now,true);
  const readRun=api.current(read,"ja");
  assert.equal(api.modeFor(read,"ja",readRun,initial),"reading");
  api.assess(read,"ja","しゅじ",true,now);
  api.advance(read,"ja");
  api.assess(read,"ja","しゅし",true,now);
  api.advance(read,"ja");
  const readingResult=()=>renderGradedVocab({profile:read,studyLang:"ja",week:[]},resultView);
  assert.match(readingResult(),/이번엔 읽기를 맞혔어요 [^\n]*趣旨 <span>しゅし<\/span>/);
  assert.match(readingResult(),/class="recap-kana">しゅし<\/span>/);
  Date.now=()=>now+day;
  assert.doesNotMatch(readingResult().split('class="round-notes"')[0],/趣旨|しゅし/);
  Date.now=()=>now;
  const solo={};
  api.select(solo,"ja",4);
  const [term,other]=api.deck("ja",4);
  solo.gradedVocab.cards[term.id]=[0,now];
  solo.gradedVocab.cards[other.id]=[1,now+day];
  api.start(solo,"ja",now,true);
  const single=api.current(solo,"ja");
  assert.equal(single.size,1);
  api.assess(solo,"ja","",false,now);
  api.advance(solo,"ja");
  const firstDue=structuredClone(solo.gradedVocab.cards);
  api.assess(solo,"ja",term.id,false,now);
  api.advance(solo,"ja");
  const renderSingle=()=>renderGradedVocab({profile:solo,studyLang:"ja",week:[]},resultView);
  // The learner sees what they recovered before the unchanged first score.
  // Keep both in the same heading, including when the term is hidden tomorrow.
  function recoveryTitle() {
    const h=renderSingle().match(/<h2 data-graded-focus[^>]*>([\s\S]*?)<\/h2>/)?.[1];
    assert.ok(h,"result heading");
    assert.match(h,/<span class="round-score">첫 시도 0 \/ 1개 정답<\/span>$/);
    assert.ok(h.startsWith('<span id="round-retry">'));
    return h;
  }
  assert.match(recoveryTitle(),/다시 맞혔어요 · <strong lang="ja">趣旨<\/strong>/);
  assert.match(renderSingle(),/이번 단어 · /);
  Date.now=()=>now+day;
  assert.match(recoveryTitle(),/다시 풀어서 맞혔어요\./);
  assert.doesNotMatch(renderSingle(),/다시 맞혔어요 ·/);
  Date.now=()=>now;
  assert.deepEqual(solo.gradedVocab.cards,firstDue);
  delete single.recalled;
  delete single.errors;
  delete single.format;
  delete single.sceneVersion;
  assert.ok(api.valid(solo.gradedVocab));
  const legacy=renderSingle();
  assert.match(legacy,/첫 시도 0 \/ 1개 정답/);
  assert.doesNotMatch(legacy,/다시 풀어서 맞혔어요|재도전 0개|다시 맞힘|힌트로 맞힘/);
  // The review note is scoped to this round. The start button predicts the
  // actual next queue, including fresh words when only one review is open.
  const split={};
  api.select(split,"ja",4);
  api.start(split,"ja",now);
  const batch=api.current(split,"ja");
  while(batch.phase==="teach") api.advance(split,"ja");
  for(let i=0;i<batch.size;i++){
    api.assess(split,"ja",api.entryFor(batch).id,false,now);
    api.advance(split,"ja");
  }
  for(const [index,id] of batch.queue.entries()) split.gradedVocab.cards[id][1]=now+(index?3:1)*day;
  for(const [offset,notice,label,fresh] of [
    [0,"이번 판 중 1개 · 내일","새 단어 5개",5],
    [1,"이번 판 중 1개 · 지금 복습 가능","복습 1 · 새 단어 4",4],
    [3,"이번 판 5개 모두 · 지금 복습 가능","복습 5개",0]
  ]) {
    Date.now=()=>now+offset*day;
    const page=renderGradedVocab({profile:split,studyLang:"ja",week:[]},resultView);
    assert.ok(page.includes(notice),notice);
    assert.ok(page.includes(label),label);
    const next=structuredClone(split);
    api.start(next,"ja",Date.now());
    assert.equal(api.current(next,"ja").fresh.length,fresh);
  }
  Date.now=originalNow;
  console.log("GRADED_FEEDBACK_OK",JSON.stringify({levelCount,sceneCases,retryTypes,resultCases,optionalResults,splitSchedule:true,singleDue:true,legacy:true}));
})().catch(error=>{console.error(error);process.exitCode=1;});
