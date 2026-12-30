"use strict";
// This measures which items were offered. There are no human responses or
// estimates of learning in this simulation. A visit is a single completed set.
const assert=require("node:assert/strict");
global.window=global;
global.FSRS=require("../site/vendor/ts-fsrs-6.0.1.js");
for(const lang of ["ko","en","ja"])for(const prefix of ["","ref-"])require("../site/graded-"+prefix+lang);
require("../site/graded-practice");
const api=window.GradedVocab;
const day=86400000, startTime=Date.UTC(2026,6,2,7);
const patterns={
  miss:()=>false,
  retry:(_visit,r)=>r.pos>=r.size,
  pass:()=>true,
  firstTwo:(_visit,r)=>r.pos<2,
  alternate:(visit,r)=>(visit+r.pos)%4!==0
};

function checkInterruption(p,lang,level,now,due){
  const r=api.current(p,lang);
  const left=due.filter(e=>!r.queue.includes(e.id));
  assert.equal(api.dueCount(p,lang,now),left.length,"Do not count cards reserved by the open lesson");
  const other=structuredClone(p), nextLevel=level===0?1:0;
  const outsider=api.deck(lang,nextLevel)[0].id;
  const firstReserved=other.gradedVocab.cards[r.queue[0]];
  other.gradedVocab.cards[outsider]=[0,firstReserved[1]-1];
  firstReserved[1]-=2;
  assert.equal(api.dueLevel(other,lang,now),nextLevel,"Skip occupied cards across levels too");
  const saved=structuredClone(p);
  api.start(saved,lang,now,true);
  const review=api.current(saved,lang);
  assert.deepEqual(review.queue,left.slice(0,r.size).map(e=>e.id));
  assert.deepEqual(saved.gradedVocab.paused[lang+level],r);
  assert.equal(api.dueCount(saved,lang,now),left.length);
  assert(api.valid(saved.gradedVocab));
}

function simulate(lang,level,step,pattern){
  let p={};
  api.select(p,lang,level);
  const size=api.batchSize(p,lang);
  const first=[], seen=new Set(), revisited=new Set();
  let consecutive=0, longest=0;
  for(let visit=0;visit<28;visit++){
    let now=startTime+visit*day;
    const entries=p.gradedVocab.cards;
    const before=structuredClone(entries);
    const due=api.deck(lang,level).filter(e=>before[e.id]?.[1]<=now).sort((a,b)=>before[a.id][1]-before[b.id][1]);
    if(due.length){
      const only=structuredClone(p);
      api.start(only,lang,now,true);
      const review=api.current(only,lang);
      assert.equal(review.phase,"ask");
      assert.deepEqual(review.queue,due.slice(0,size).map(e=>e.id),"An explicit review must stay review-only");
    }
    api.start(p,lang,now);
    const r=api.current(p,lang);
    assert.equal(r.size,size);
    if(visit===0)first.push(...r.queue);
    if(visit===1 && !step)assert.deepEqual(r.queue,first,"Keep the first delayed review intact");
    assert.deepEqual(r.queue.slice(0,size-r.fresh.length),due.slice(0,size-r.fresh.length).map(e=>e.id));
    for(const id of r.fresh)assert(!before[id]);
    if(due.length>=size)assert(r.fresh.length<=1);
    if(!step && visit>=2 && pattern==="retry"){
      assert.equal(r.fresh.length,1);
      checkInterruption(p,lang,level,now,due);
    }
    if(r.fresh.length)consecutive=0;
    else longest=Math.max(longest,++consecutive);
    let steps=0;
    while(r.phase!=="done"){
      assert(++steps<=3*size,"A missed answer can add only one retry");
      if(r.phase==="teach"){api.advance(p,lang); continue;}
      const e=api.entryFor(r);
      if(r.pos<r.size){
        if(seen.has(e.id))revisited.add(e.id);
        seen.add(e.id);
      }
      const yes=patterns[pattern](visit,r);
      assert.equal(api.assess(p,lang,yes?e.id:"",false,now).correct,yes);
      api.advance(p,lang);
      now+=step;
    }
    if(pattern==="retry"){
      assert.equal(r.missed.length,size);
      assert.equal(r.recalled.length,size);
      assert.equal(api.harvestProgress(p,lang).earned,0,"No credit for a same-round correction");
    }
    for(const {id} of due)if(!r.queue.includes(id))assert.deepEqual(entries[id],before[id]);
    assert.equal(seen.size,Object.keys(entries).length);
    assert(api.valid(p.gradedVocab));
    p=JSON.parse(JSON.stringify(p));
  }
  assert(longest<=1,lang+level+" repeated practice with no new words for "+longest+" sessions");
  assert(first.every(id=>revisited.has(id)));
  return {lang,level,step,pattern,seen:seen.size,revisited:revisited.size,longest};
}

function checkLastWord(lang,level) {
  const p={};
  api.select(p,lang,level);
  const deck=api.deck(lang,level), size=api.batchSize(p,lang);
  const cards=p.gradedVocab.cards;
  for(const e of deck.slice(0,-1))cards[e.id]=[3,startTime+4*day];
  assert.deepEqual(api.moreWords(p,lang,startTime),[]);
  api.start(p,lang,startTime);
  const r=api.current(p,lang);
  assert.equal(r.size,1);
  api.advance(p,lang);
  assert(api.assess(p,lang,api.entryFor(r).id,false,startTime).correct);
  assert.equal(api.caughtUp(p,lang,startTime),false,"Finish feedback before offering more play");
  api.advance(p,lang);
  assert.equal(r.phase,"done");
  assert(api.caughtUp(p,lang,startTime));
  const saved=structuredClone(p), introduced=new Set(r.queue);
  let previous=new Set(r.queue);
  for(let n=0;introduced.size<deck.length;n++){
    assert(n<Math.ceil((deck.length-r.size)/size));
    const more=api.moreWords(p,lang,startTime);
    assert.equal(more.length,size);
    const ids=new Set(more.map(e=>e.id));
    assert.equal(ids.size,more.length);
    for(const e of more){
      assert.equal(e.band,lang+level);
      assert(cards[e.id] && !previous.has(e.id) && !r.queue.includes(e.id));
      if(introduced.size<deck.length)assert(!introduced.has(e.id),"Do not repeat a word before rotation");
      introduced.add(e.id);
    }
    previous=ids;
  }
  assert.deepEqual(p,saved,"Extra play must not change the record or due time");
  const due=cards[r.queue[0]][1];
  assert(api.caughtUp(p,lang,due-1));
  assert.deepEqual(api.moreWords(p,lang,due),[]);
  api.start(p,lang,due);
  assert.deepEqual(api.current(p,lang).queue,r.queue);
  assert.equal(api.current(p,lang).phase,"ask");
}

// Longer, optional check with changing study hours and breaks. These patterns
// exercise the scheduler, not what a real person might learn or remember.
function simulateTerm(lang,level,pace,pattern){
  const p={};
  api.select(p,lang,level);
  const deck=api.deck(lang,level), count=deck.length, size=api.batchSize(p,lang);
  const hours=[7,21,0,21,13,19,0], monday=Date.UTC(2026,5,28,15); // local KST
  const seen=new Set(), repeated=new Set();
  const result={lang,level,count,pace,pattern,days:0,sets:0,answered:0,retry:0,short:0,bonus:0,maxWaitDays:0,maxPending:0};
  for(let d=0;d<84;d++){
    const hour=hours[d%7];
    if(!hour)continue;
    const today=new Set();
    result.days++;
    for(let n=0;n<pace;n++){
      let now=monday+d*day+hour*3600000+n*240000;
      const {cards}=p.gradedVocab, previous=api.current(p,lang);
      const due=deck.filter(e=>cards[e.id]?.[1]<=now).sort((a,b)=>cards[a.id][1]-cards[b.id][1]);
      result.maxPending=Math.max(result.maxPending,due.length);
      if(due.length)result.maxWaitDays=Math.max(result.maxWaitDays,(now-cards[due[0].id][1])/day);
      api.start(p,lang,now);
      const r=api.current(p,lang);
      if(r===previous){
        assert.equal(seen.size,count);
        assert.equal(due.length,0);
        assert.equal(api.moreWords(p,lang,now).length,size);
        result.bonus++;
        break;
      }
      assert.equal(r.size,Math.min(size,due.length+count-seen.size));
      assert.deepEqual(r.queue.slice(0,r.size-r.fresh.length),due.slice(0,r.size-r.fresh.length).map(e=>e.id));
      if(seen.size<count && previous?.fresh.length<=1)assert.ok(r.fresh.length);
      result.sets++;
      if(r.size<size)result.short++;
      let steps=0;
      while(r.phase!=="done"){
        assert(++steps<=3*r.size);
        if(r.phase==="teach"){api.advance(p,lang);continue;}
        const e=api.entryFor(r);
        if(r.pos<r.size){
          assert(!today.has(e.id),"Another scheduled first attempt on the same date");
          today.add(e.id);
          if(seen.has(e.id))repeated.add(e.id);
          seen.add(e.id);
          result.answered++;
        }else{
          assert(r.missed.includes(e.id));
          result.retry++;
        }
        if(lang==="ko" && level===0){
          const ids=new Set(api.choices(p,lang,r,e,"picture").map(item=>item.id));
          assert(ids.size===3 && ids.has(e.id));
        }
        const yes=pattern==="all" || (pattern==="split" && (result.answered%4!==0 || r.pos>=r.size));
        assert.equal(api.assess(p,lang,yes?e.id:"",false,now).correct,yes);
        api.advance(p,lang);
        now+=12000;
      }
      assert.equal(Object.keys(cards).length,seen.size);
      if(pattern==="miss")assert.equal(api.harvestProgress(p,lang).earned,0);
    }
    assert(api.valid(p.gradedVocab));
    p.gradedVocab=JSON.parse(JSON.stringify(p.gradedVocab));
  }
  return {...result,distinct:seen.size,reviewed:repeated.size,maxWaitDays:+result.maxWaitDays.toFixed(2)};
}

async function terms(){
  const paths=[];
  for(const lang of ["ko","ja","en"]){
    await api.load(lang);
    for(const level of api.labels[lang].keys())for(const pace of [1,3])
      for(const pattern of ["miss","split","all"])paths.push(simulateTerm(lang,level,pace,pattern));
  }
  const total=key=>paths.reduce((sum,row)=>sum+row[key],0);
  if(process.argv.includes("--details"))console.log(JSON.stringify(paths));
  console.log("GRADED_TERM_OK",paths.length,"paths",total("days"),"days",total("sets"),"sets",total("answered"),
    "first attempts",total("retry"),"retries",total("short"),"short sets",total("bonus"),"bonus invitations");
}

async function main(){
  if(process.argv.includes("--term"))return terms();
  let levels=0;
  const paths=[];
  for(const lang of ["ko","en","ja"]){
    await api.load(lang);
    for(const level of api.labels[lang].keys()){
      levels++;
      checkLastWord(lang,level);
      for(const e of api.deck(lang,level)){
        const mode=lang==="ja" && e.reading?"reading":"term";
        assert(api.accepts(e,lang,mode,e.reading || e.term),e.id);
      }
    }
    for(const level of api.labels[lang].keys())for(const step of [0,2100]){
      for(const pattern of Object.keys(patterns))paths.push(simulate(lang,level,step,pattern));
    }
  }
  if(process.argv.includes("--details"))console.log(JSON.stringify(paths));
  console.log("LAST_WORD_OK",levels,"levels, full extra rotation, next review on time");
  console.log("GRADED_DAILY_OK",paths.length,"28-day paths; full first review, ordinary mix, due-only and resumed lessons");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
