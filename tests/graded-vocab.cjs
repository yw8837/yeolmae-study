const assert=require("node:assert/strict");
global.window=global;
global.FSRS=require("../site/vendor/ts-fsrs-6.0.1.js");
for(const lang of ["ko","en","ja"]) for(const prefix of ["","ref-"]) require("../site/graded-"+prefix+lang);
require("../site/graded-practice");
const api=window.GradedVocab;
const day=86400000, startTime=1800000000000;

function verifyContexts(lang) {
  const en=lang==="en";
  const sentences=new Set(), translations=new Set(), blanks=new Set();
  const unique=(seen,text,id)=>{
    const key=text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"");
    assert.ok(key && !seen.has(key),id+" repeated context: "+text);
    seen.add(key);
  };
  let graded=0;
  const byLevel=[];
  for(let level=0;level<api.coreLevels[lang];level++){
    const words=api.deck(lang,level);
    const before=blanks.size;
    if(!en) assert.equal(new Set(words.map(e=>e.meaning)).size,words.length,"Distinct Korean prompts for "+level);
    for(let i=0;i<words.length;i+=5){
      const p={};
      api.select(p,lang,level);
      // A box 2 word is due in context. A Japanese conjugation which cannot
      // be masked safely must still be playable from its meaning.
      const batch=words.slice(i,i+5);
      for(const e of batch) p.gradedVocab.cards[e.id]=[2,startTime-1];
      api.start(p,lang,startTime,true);
      const r=api.current(p,lang);
      assert.equal(r.size,batch.length);
      while(r.phase==="ask"){
        const e=api.entryFor(r), prompt=api.cloze(e,lang), mode=api.modeFor(p,lang,r,e);
        assert.equal(api.contextCue(e),e.translation);
        unique(sentences,e.example,e.id);
        unique(translations,e.translation,e.id);
        if(!en) {
          assert.ok(!e.translation.includes(e.term) && !e.translation.includes(e.reading),e.id);
          assert.ok(api.accepts(e,lang,mode,e.reading),e.id);
        }
        if(en || prompt) {
          assert.equal(mode,"context",e.id);
          assert.equal(prompt.split("＿＿").length,2,e.id);
          assert.equal(prompt.replace("＿＿",e.term).toLowerCase(),e.example.toLowerCase(),e.id);
          unique(blanks,prompt,e.id);
        } else assert.equal(mode,"term",e.id);
        assert.equal(api.accepts(e,lang,mode,""),false,e.id);
        api.assess(p,lang,en?e.term.toUpperCase():graded%2?e.term:e.reading,true,startTime);
        assert.equal(r.correct,true,e.id);
        graded++;
        api.advance(p,lang);
      }
      assert.equal(r.phase,"done");
      assert.deepEqual(r.missed,[]);
    }
    byLevel.push(blanks.size-before);
  }
  if(en) {
    const audit=require("../site/vocab-licenses/GRADED-EN-AUDIT.json");
    assert.equal(graded,1457);
    assert.equal(audit.distinct_context_pairs,sentences.size);
    assert.equal(audit.distinct_cloze_prompts,blanks.size);
  } else {
    const audit=require("../site/vocab-licenses/GRADED-JA-PROVENANCE.json");
    assert.equal(graded,3449);
    assert.equal(graded,audit.examples);
    assert.equal(audit.entries.length,graded);
    assert.deepEqual(byLevel,[561,568,656,826,588]);
    for(const meta of audit.entries){
      const e=api.getEntry("ja/"+meta.term);
      assert.equal(e.band,"ja"+meta.level);
      assert.equal(e.reading,meta.reading);
    }
  }
  console.log(en?"ENGLISH_CONTEXTS_OK":"JAPANESE_CONTEXTS_OK",graded,"distinct situations and translations,",blanks.size,"blanks graded");
}

function verifyJapaneseChoices() {
  for(const [level,group] of [[0,["鞄","かばん"]],[0,["いろいろ","色々"]],[0,["零","ゼロ"]],
    [0,["皿","お皿"]],[1,["用意","準備","支度"]],[2,["幸せ","幸福"]],[2,["突然","急に"]],[4,["こじれる","拗れる"]]]) {
    const p={};
    api.select(p,"ja",level);
    for(const term of group) p.gradedVocab.cards["ja/"+term]=[2,startTime-1];
    api.start(p,"ja",startTime,true);
    const r=api.current(p,"ja");
    assert.equal(r.size,group.length);
    for(const id of r.queue) {
      const e=api.getEntry(id);
      for(const mode of ["meaning","context","term"])
        assert.deepEqual(api.choices(p,"ja",r,e,mode),[],group.join("/"));
    }
  }
  const p={};
  api.select(p,"ja",3);
  for(const term of ["保証","保障","補償"]) p.gradedVocab.cards["ja/"+term]=[2,startTime-1];
  api.start(p,"ja",startTime,true);
  const r=api.current(p,"ja");
  const e=api.entryFor(r);
  assert.equal(api.choices(p,"ja",r,e,"context").length,3);
  assert.deepEqual(api.choices(p,"ja",r,e,"reading"),[],"Three ways to write one sound never become three readings");
  assert.equal(api.cloze({term:"ゆっくり",example:"ゆっくり話してください。"},"ja"),"＿＿話してください。");
  assert.equal(api.cloze({term:"期限",example:"提出期限を守ってください。"},"ja"),"");
  console.log("JP_VARIANTS_OK equivalent choices separated, same-sound contrasts use context");
}

function verifyRetrySlots(){
  // Change the answer position, not the score. Reopening a retry must not
  // shuffle it again, even after the learner has seen the other answers.
  let count=0;
  for(const lang of ["ko","en","ja"]){
    for(let seed=0;seed<120;seed++){
      const p={};
      api.select(p,lang,0);
      api.start(p,lang,startTime);
      const r=api.current(p,lang);
      r.seed=seed;
      while(r.phase==="teach") api.advance(p,lang);
      const target=r.queue[seed%r.size];
      let first,miss;
      for(let i=0;i<r.size;i++){
        const e=api.entryFor(r);
        const options=api.choices(p,lang,r,e,api.modeFor(p,lang,r,e));
        if(e.id===target){
          first=options.indexOf(e);
          miss=options.find(item=>item!==e).id;
        }
        api.assess(p,lang,e.id===target?miss:e.id,false,startTime);
        api.advance(p,lang);
      }
      assert.equal(r.pos,r.size);
      assert.deepEqual(r.missed,[target]);
      assert.ok(api.valid(p.gradedVocab));
      const read=state=>{
        const round=api.current(state,lang),e=api.entryFor(round);
        assert.equal(e.id,target);
        return api.choices(state,lang,round,e,api.modeFor(state,lang,round,e)).map(x=>x.id);
      };
      const ids=read(p), restored=JSON.parse(JSON.stringify(p));
      assert.ok(ids.length>=3 && ids.includes(target));
      assert.notEqual(ids.indexOf(target),first,"retry must not reuse the first correct position");
      assert.equal(r.firstSlots?.[target],first);
      assert.deepEqual(read(restored),ids);
      assert.ok(ids.includes(miss),"keep the actual distractor when it fits the retry");
      if(lang==="ko") assert.equal(ids.length,3);
      if(!seed){
        const copy=structuredClone(p.gradedVocab);
        const round=copy.runs[lang+"0"];
        for(const invalid of [null,[],{[target]:-1},{[target]:1.5},{[target]:lang==="ko"?3:4},{[miss]:0}]){
          round.firstSlots=invalid;
          assert.equal(api.valid(copy),false);
        }
        delete round.firstSlots;
        assert.ok(api.valid(copy),"accept an in-progress round from the previous build");
        assert.ok(read({gradedVocab:copy}).includes(target));
      }
      const before=structuredClone(p.gradedVocab.cards);
      api.assess(p,lang,target,false,startTime+1000);
      api.advance(p,lang);
      assert.equal(r.phase,"done");
      assert.equal(r.firstSlots,undefined);
      assert.deepEqual(r.missed,[target]);
      assert.equal(r.errors[target].pick,miss);
      assert.deepEqual(p.gradedVocab.cards,before);
      assert.ok(api.valid(p.gradedVocab));
      count++;
    }
  }
  // A valid sparse backup used to show the only known picture by itself.
  // Distractors are just illustrations. They must not become learnt words.
  const children=api.deck("ko",0);
  for(const e of children){
    const p={gradedVocab:{version:1,levels:{ko:0},cards:{[e.id]:[1,startTime-1]},runs:{}}};
    assert.ok(api.valid(p.gradedVocab));
    api.start(p,"ko",startTime,true);
    const r=api.current(p,"ko");
    assert.equal(r.size,1);
    assert.deepEqual(r.fresh,[]);
    const choices=api.choices(p,"ko",r,e,"picture");
    assert.equal(new Set(choices.map(x=>x.picture)).size,3);
    assert.ok(choices.every(x=>x.picture));
    api.assess(p,"ko",choices.find(x=>x!==e).id,false,startTime);
    api.advance(p,"ko");
    const retry=api.choices(p,"ko",r,e,"picture");
    assert.notEqual(retry.indexOf(e),choices.indexOf(e));
    assert.deepEqual(new Set(retry),new Set(choices));
    api.assess(p,"ko",e.id,false,startTime+1000);
    api.advance(p,"ko");
    assert.deepEqual(Object.keys(p.gradedVocab.cards),[e.id]);
    assert.equal(p.gradedVocab.cards[e.id][0],0);
    assert.ok(api.valid(p.gradedVocab));
  }
  console.log("RETRY_SLOTS_OK",count,"reopened rounds;",children.length,"single-picture backups");
}

async function main() {
  const counts={}, unique={};
  // Common everyday readings may carry JMdict's gikun marker.
  const spoken=Object.fromEntries(StudyVocabJA.flat().map(([term,,kana])=>[term,kana]));
  for(const [word,kana] of Object.entries({眼鏡:"めがね",今朝:"けさ",昨日:"きのう",
    風邪:"かぜ",田舎:"いなか",浴衣:"ゆかた",一日:"ついたち",何時:"なんじ",市場:"しじょう"}))
    assert.equal(spoken[word],kana,word);
  assert.notEqual(spoken["田舎"],spoken["電車"]);
  for(const lang of ["ko","en","ja"]) {
    await api.load(lang);
    const profile={};
    counts[lang]=[]; unique[lang]=new Set();
    for(const [level,name] of api.labels[lang].entries()) {
      api.select(profile,lang,level);
      const {total}=api.summary(profile,lang,level,startTime);
      assert.ok(total>=50,name+" needs a usable curriculum");
      counts[lang].push(total);
      for(const e of api.deck(lang,level)){
        assert.ok(!e.meaning.toLowerCase().includes(e.term.toLowerCase()),"Answer in prompt: "+e.id);
        if(e.id.startsWith("learn-ko/")){
          assert.ok(e.gloss?.trim() && !/no equivalent expression/i.test(e.gloss),e.id);
          assert.ok(e.example?.trim(),e.id);
        }
        if(["開発途上国","発展途上国"].includes(e.term)){
          assert.equal(e.meaning,"개발도상국");
          assert.ok(e.example.includes(e.term) && e.translation.includes("개발도상국"));
        }
      }
      api.start(profile,lang,startTime);
      const r=api.current(profile,lang);
      const size=lang==="ko" && level===0?3:5;
      assert.equal(r.fresh.length,size,name);
      for(let i=0;i<size;i++){
        const e=api.entryFor(r);
        assert.ok(e.meaning.trim() && e.term.trim());
        if(lang==="ja")assert.ok(e.reading,e.term);
        api.advance(profile,lang);
      }
      const first=r.queue[0];
      for(let i=0;i<size;i++){
        assert.equal(r.phase,"ask");
        const e=api.entryFor(r), mode=api.modeFor(profile,lang,r,e);
        const choices=api.choices(profile,lang,r,e,mode);
        assert.equal(choices.length,Math.min(size,4),name);
        assert.ok(choices.every(item=>r.fresh.includes(item.id)),name+" only taught words on the first round");
        assert.equal(new Set(choices.map(item=>api.optionValue(item,mode))).size,choices.length);
        const answer=i===0?"":e.id;
        assert.equal(api.assess(profile,lang,answer,false,startTime).correct,i!==0);
        assert.equal(api.assess(profile,lang,answer,false,startTime),undefined,"do not grade twice");
        assert.equal(api.valid(JSON.parse(JSON.stringify(profile.gradedVocab))),true);
        api.advance(profile,lang);
      }
      assert.equal(r.queue.length,size+1);
      assert.equal(api.entryFor(r).id,first);
      assert.deepEqual(api.assess(profile,lang,first,false,startTime),{first:false,correct:true});
      assert.deepEqual(r.recalled,[first],"retry success recorded separately");
      assert.equal(api.advance(profile,lang),true);
      assert.equal(r.phase,"done");
      assert.equal(profile.gradedVocab.cards[first][0],0,"same-round retry must not promote");
      assert.equal(api.valid(profile.gradedVocab),true);
      assert.equal(api.summary(profile,lang,level,startTime+day-1).due,0);
      assert.equal(api.summary(profile,lang,level,startTime+day).due,size);
      const copy=structuredClone(profile);
      api.start(copy,lang,startTime+day);
      assert.equal(api.current(copy,lang).fresh.length,0,"due first");
      assert.equal(api.current(copy,lang).phase,"ask","review from memory");
      assert.ok(api.current(copy,lang).queue.includes(first));
      const retry=api.current(copy,lang), target=api.entryFor(retry);
      assert.deepEqual(retry.previousMisses,[first],"same-day second try isn't next-day recall");
      const old=structuredClone(copy.gradedVocab);
      delete old.runs[lang+level].previousMisses;
      assert.equal(api.valid(old),true,"legacy rounds remain available");
      old.runs[lang+level].previousMisses=[first,first];
      assert.equal(api.valid(old),false);
      if (api.modeFor(copy,lang,retry,target)==="term") {
        assert.deepEqual(api.visibleWords(copy,lang),[],"typed review keeps target hidden");
        api.setWriting(copy,lang,false);
        assert.ok(api.visibleWords(copy,lang).some(e=>e.id===target.id),"opening choices exposes the target");
      }
      api.start(profile,lang,startTime+1);
      assert.ok(api.current(profile,lang).queue.every(id=>!r.queue.includes(id)));
    }
    const dataset=global["StudyVocab"+lang.toUpperCase()].flat().concat(global["StudyRef"+lang.toUpperCase()].flat());
    for(const [term] of dataset) unique[lang].add(term.normalize("NFKC").toLowerCase());
  }
  verifyContexts("en");
  verifyContexts("ja");
  verifyJapaneseChoices();
  verifyRetrySlots();
  assert.equal(api.cloze({term:"art",example:"They signed the charter."},"en"),"");
  assert.equal(api.cloze({term:"apple",example:"I bought an apple."},"en"),"I bought an ＿＿.");
  assert.equal(api.cloze({term:"you",example:"You are my friend."},"en"),"＿＿ are my friend.");
  assert.equal(api.cloze({term:"you",example:"You know you can."},"en"),"");
  assert.equal(api.cloze({term:"we",example:"We're leaving."},"en"),"");
  assert.equal(api.cloze({term:"market",example:"A market by a supermarket."},"en"),"A ＿＿ by a supermarket.");
  assert.equal(api.cloze({term:"偏る",example:"判断が偏る可能性があります。"},"ja"),"判断が＿＿可能性があります。");
  assert.equal(api.cloze({term:"会",example:"会社に行きます。"},"ja"),"");
  assert.equal(api.cloze({term:"국",example:"한국에 갔어요."},"ko"),"");
  assert.equal(api.valid({version:1,levels:{},runs:{},cards:{garbage:[1,2]}}),false);
  const retryProfile={};
  api.start(retryProfile,"en",startTime);
  const retryRound=api.current(retryProfile,"en");
  while(retryRound.phase==="teach") api.advance(retryProfile,"en");
  const target=api.entryFor(retryRound);
  while(retryRound.pos<retryRound.size) {
    api.assess(retryProfile,"en",retryRound.pos===0?"":api.entryFor(retryRound).id,false,startTime);
    api.advance(retryProfile,"en");
  }
  assert.ok(api.cloze(target,"en"));
  assert.equal(api.modeFor(retryProfile,"en",retryRound,target),"meaning","Without another authored sentence, retry changes to meaning choices");
  const child={};
  for(const [lang,level] of [["ko",0],["en",6],["ja",4],["ja",9]]) {
    const p={};
    api.select(p,lang,level);
    api.start(p,lang,startTime);
    const r=api.current(p,lang);
    while(r.phase!=="done") {
      if(r.phase==="ask") api.assess(p,lang,api.entryFor(r).id,false,startTime);
      else api.advance(p,lang);
    }
    api.start(p,lang,startTime+3600000);
    api.advance(p,lang);
    const suspended=JSON.stringify(api.current(p,lang));
    const later=startTime+86400001;
    api.start(p,lang,later,true);
    const review=api.current(p,lang);
    assert.equal(review.phase,"ask");
    assert.equal(review.fresh.length,0);
    assert.equal(JSON.stringify(review.queue),JSON.stringify(r.queue));
    assert.ok(api.valid(p.gradedVocab));
    assert.ok(!api.valid({...p.gradedVocab,paused:{invalid:r}}));
    while(review.phase!=="done") {
      api.start(p,lang,later,true);
      assert.equal(api.current(p,lang),review);
      if(review.phase==="ask") api.assess(p,lang,api.entryFor(review).id,false,later);
      else api.advance(p,lang);
    }
    const reloaded=JSON.parse(JSON.stringify(p));
    const cards=JSON.stringify(reloaded.gradedVocab.cards);
    api.start(reloaded,lang,later);
    assert.equal(JSON.stringify(api.current(reloaded,lang)),suspended);
    assert.equal(JSON.stringify(reloaded.gradedVocab.cards),cards);
    assert.ok(!reloaded.gradedVocab.paused);
  }
  api.start(child,"ko",startTime);
  const round=api.current(child,"ko");
  for(let i=0;i<round.fresh.length;i++) api.advance(child,"ko");
  api.pictureHint(child,"ko");
  assert.equal(api.assess(child,"ko",round.queue[0],false,startTime).correct,false);
  assert.equal(child.gradedVocab.cards[round.queue[0]][0],0,"picture hint is guided practice");
  assert.deepEqual(api.corrections(child,"ko",round),[],"assisted correct is not a wrong choice");
  assert.equal(api.roundProgress(round).total,round.size+1,"intentional hint keeps retry");
  api.advance(child,"ko");
  api.pictureHint(child,"ko",true);
  const assisted=api.entryFor(round).id;
  assert.equal(api.assess(child,"ko",assisted,false,startTime).correct,false);
  assert.equal(api.roundProgress(round).total,round.size+1,"automatic match adds no retry");
  api.advance(child,"ko");
  api.pictureHint(child,"ko",true);
  const miss=api.entryFor(round).id;
  api.assess(child,"ko","",false,startTime);
  assert.equal(api.roundProgress(round).total,round.size+2);
  assert.ok(api.valid(child.gradedVocab));
  for(const invalid of [[assisted,assisted],[miss]]) {
    const copy=JSON.parse(JSON.stringify(child.gradedVocab));
    copy.runs.ko0.quietMatches=invalid;
    assert.ok(!api.valid(copy));
  }
  const badLanguage=JSON.parse(JSON.stringify(retryProfile.gradedVocab));
  Object.values(badLanguage.runs)[0].quietMatches=[target.id];
  assert.ok(!api.valid(badLanguage));
  api.advance(child,"ko");
  assert.equal(api.entryFor(round).id,round.queue[0]);
  assert.equal(api.roundProgress(round).next,round.size+2);
  assert.deepEqual(api.corrections(retryProfile,"en",retryRound),[],"unknown is not an incorrect submission");
  // Order matters: automatic picture matches may be interleaved with real retries.
  const outcomes=["unaided","manual","silent","wrong","skip"];
  for(const first of outcomes) for(const second of outcomes) for(const third of outcomes) {
    const trial={}, order=[first,second,third], repeat=[], errors=[], assisted=[];
    api.start(trial,"ko",startTime);
    const run=api.current(trial,"ko");
    while(run.phase==="teach") api.advance(trial,"ko");
    for(const kind of order) {
      const e=api.entryFor(run);
      if(kind==="silent" || kind==="manual") {
        api.pictureHint(trial,"ko",kind==="silent");
        assisted.push(e.id);
      }
      if(kind==="wrong" || kind==="skip") errors.push(e.id);
      if(kind!=="silent" && kind!=="unaided") repeat.push(e.id);
      const picked=kind==="skip"?"":kind==="wrong"?run.queue[(run.pos+1)%run.size]:e.id;
      const result=api.assess(trial,"ko",picked,false,startTime);
      assert.equal(result.correct,kind==="unaided");
      assert.equal(api.roundProgress(run).total,run.size+repeat.length);
      api.advance(trial,"ko");
    }
    const stored=JSON.stringify(trial.gradedVocab.cards);
    assert.deepEqual(Object.keys(trial.gradedVocab.pictureMatches||{}),assisted);
    for(const [index,id] of repeat.entries()) {
      assert.equal(api.entryFor(run).id,id);
      assert.equal(api.roundProgress(run).pos,run.size+index);
      assert.equal(api.assess(trial,"ko",id,false,startTime+60000).first,false);
      api.advance(trial,"ko");
    }
    assert.equal(run.phase,"done");
    assert.equal(JSON.stringify(trial.gradedVocab.cards),stored);
    assert.ok(api.valid(trial.gradedVocab));
    api.start(trial,"ko",startTime+day);
    const review=api.current(trial,"ko");
    assert.deepEqual(review.previousMisses,errors);
    while(review.phase!=="done") {
      api.assess(trial,"ko",api.entryFor(review).id,false,startTime+day);
      api.advance(trial,"ko");
    }
    assert.deepEqual(Object.keys(trial.gradedVocab.pictureMatches||{}),[]);
    assert.ok(api.valid(trial.gradedVocab));
  }
  // Compare against a separate instance, including delayed recall and a lapse.
  const model=FSRS.fsrs({enable_fuzz:false,enable_short_term:false,maximum_interval:60});
  for(const lang of ["en","ja","ko"]){
    const profile={};
    api.start(profile,lang,startTime);
    const r=api.current(profile,lang);
    while(r.phase==="teach") api.advance(profile,lang);
    for(let i=0;i<r.size;i++){
      api.assess(profile,lang,api.entryFor(r).id,false,startTime);
      api.advance(profile,lang);
    }
    const id=r.queue[0], data=profile.gradedVocab;
    assert.equal(data.cards[id][1],startTime+day);
    assert.equal(api.harvestProgress(profile,lang).earned,0);
    const initial=model.next(FSRS.createEmptyCard(startTime),new Date(startTime),
      lang==="ko"?FSRS.Rating.Good:FSRS.Rating.Hard).card;
    assert.equal(data.memory[id][1],initial.stability);
    initial.scheduled_days=1;
    initial.due=new Date(startTime+day);
    for(const delay of [1,9]){
      const at=startTime+delay*day, copy=JSON.parse(JSON.stringify(profile));
      api.start(copy,lang,at,true);
      const run=api.current(copy,lang), e=api.entryFor(run);
      assert.equal(e.id,id);
      const before=structuredClone(copy);
      api.assess(copy,lang,lang==="ko"?id:(e.reading || e.term),lang!=="ko",at);
      const expected=model.next(initial,new Date(at),FSRS.Rating.Good).card;
      assert.equal(copy.gradedVocab.cards[id][1],at+day*expected.scheduled_days);
      assert.equal(copy.gradedVocab.memory[id][1],expected.stability);
      assert.equal(api.harvestProgress(copy,lang).earned,1);
      assert.equal(api.harvestProgress(copy,lang==="ko"?"ja":"ko").earned,0);
      assert.ok(api.valid(copy.gradedVocab));
      api.assess(before,lang,"",false,at);
      assert.equal(before.gradedVocab.cards[id][1],at+day);
      assert.equal(api.harvestProgress(before,lang).earned,0);
      assert.equal(before.gradedVocab.memory[id][4],1);
    }
    const legacy=structuredClone(profile);
    delete legacy.gradedVocab.memory;
    assert.ok(api.valid(legacy.gradedVocab));
    api.start(legacy,lang,startTime+day,true);
    api.assess(legacy,lang,id,false,startTime+day);
    assert.ok(api.valid(legacy.gradedVocab));
    data.memory[id][1]=Infinity;
    assert.equal(api.valid(data),false);
  }
  console.log("FSRS_OK three languages, first day, delayed recall, lapse, isolated fruit, legacy");
  console.log("GRADED_VOCAB_OK", JSON.stringify({counts,unique:Object.fromEntries(Object.entries(unique).map(([k,v])=>[k,v.size]))}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
