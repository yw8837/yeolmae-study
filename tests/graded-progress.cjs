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

async function main(){
  const paths=[];
  for(const lang of ["ko","en","ja"]){
    await api.load(lang);
    for(const level of api.labels[lang].keys())for(const step of [0,2100]){
      for(const pattern of Object.keys(patterns))paths.push(simulate(lang,level,step,pattern));
    }
  }
  if(process.argv.includes("--details"))console.log(JSON.stringify(paths));
  console.log("GRADED_DAILY_OK",paths.length,"28-day paths; full first review, ordinary mix, due-only and resumed lessons");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
