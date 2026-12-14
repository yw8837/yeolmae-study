'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),store=new Map(),spoken=[];
const storage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,String(value))};
const DAY=86400000,START=Date.UTC(2026,11,11,3);
let now=START,screen,data,actions;
class Clock extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
class Utterance {constructor(text){this.text=text;}}
const context={Date:Clock,Map,Set,console,confirm:()=>true,localStorage:storage,sessionStorage:storage,
  navigator:{},setInterval:()=>0,SpeechSynthesisUtterance:Utterance,location:{hash:'#words'},
  history:{pushState:(_,__,hash)=>{context.location.hash=hash;}},
  window:{addEventListener(){},scrollTo(){},speechSynthesis:{cancel(){},speak:u=>spoken.push(u)},
    MalssiUI:{render:(view,model,api)=>{screen=view;data=model;actions=api;}}}};
vm.createContext(context);
const read=name=>fs.readFileSync(path.join(root,'site',name+'.js'),'utf8');
for(const name of ['english','japanese','conversation','words','word-deck','core-en','core-ja','korean','topik','word-lexicon','word-memory','legacy','word-view'])
  vm.runInContext(read(name),context,{filename:name+'.js'});
const reload=()=>vm.runInContext(read('engine'),context,{filename:'engine.js'});
reload();
const esc=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const views=context.window.wordViews({esc,icon:()=>'',number:String,
  button:(text,action,cls='button primary')=>'<button data-action="'+action+'" class="'+cls+'">'+text+'</button>',
  go:(text,view)=>'<a data-go="'+view+'">'+text+'</a>'});
const html=()=>views.page(data);
const state=()=>JSON.parse(store.get('malssi-garden-v2')).profiles.find(p=>p.id===data.profile.id);
const record=id=>state().wordMemory.records.find(r=>r.id===id);
const W=context.window.WordMemory;
const stats=()=>W.stats(state(),context.window.MALSSI_WORDS,'ko',now);

async function main(){
  await actions.openWords('ko',0);
  assert.equal(screen,'words');
  assert.equal(data.wordPage.total,8);
  assert.equal(data.wordPage.task.phase,'ready');
  assert.equal(data.wordPage.task.entry.term,'나비');
  assert.ok(!html().includes('id="word-answer"'),'default entry has no typing/cloze exercise');
  assert.ok(!html().includes('word-blank'),'default entry has no yellow blank');
  assert.ok(!html().includes('class="young-term"'),'the first lesson is revealed only by the learn action');
  assert.equal(state().wordMemory,undefined,'a ready screen does not count as exposure');
  const originalCounters={answered:state().answered,correct:state().correct,xp:state().xp};
  actions.answerWord('나비',data.wordPage.task.entry.id);
  assert.equal(state().wordMemory,undefined,'submitting before explicit optional writing cannot invent a baseline');
  await actions.startYoungWord();
  assert.equal(data.wordPage.task.phase,'teach');
  assert.ok(html().includes('class="young-term">나비'));
  assert.ok(html().includes('노란 나비 한 마리가 날아요.'));
  assert.ok(html().includes('picture-tile tile-나비'));
  assert.ok(html().includes('꽃 사이'));
  assert.equal(spoken.at(-1).text,'나비');
  assert.equal(spoken.at(-1).rate,0.72);
  await actions.hearExample();
  assert.equal(spoken.at(-1).text,'노란 나비 한 마리가 날아요.');
  await actions.hearWord();
  assert.equal(spoken.at(-1).text,'나비');
  assert.equal(record('ko-word-0-0').baseline,undefined,'teaching does not fabricate a failed or successful blind baseline');
  const met=[];
  for(let index=0;index<8;index++){
    const entry=data.wordPage.task.entry;
    met.push(entry.term);
    assert.equal(data.wordPage.task.phase,'teach','next word opens its lesson directly');
    await actions.findYoungWord();
    assert.equal(data.wordPage.task.phase,'choice');
    assert.equal(data.wordPage.task.choices.length,3);
    assert.equal(new Set(data.wordPage.task.choices.map(c=>c.id)).size,3);
    const section=html().match(/<section class="word-exercise young-word" data-young-phase="choice">([\s\S]*?)<\/section>/)[1];
    const visible=section.replace(/<[^>]+>/g,'');
    assert.ok(!visible.includes(entry.term),entry.term+' answer spelling is absent from the picture question');
    assert.ok(!section.includes('aria-label="'+entry.term+'"'),'accessible image descriptions do not name the answer');
    const correct=data.wordPage.task.choices.findIndex(c=>c.id===entry.id);
    if(index===0){
      const wrong=(correct+1)%3;
      await actions['youngWordChoice'+wrong]();
      assert.equal(data.wordPage.task.phase,'choice');
      assert.equal(data.wordPage.task.wrong.length,1);
      assert.ok(html().includes('한 번 더 살펴봐요'));
      assert.equal(stats().tested,0);
    }
    await actions['youngWordChoice'+correct]();
    assert.equal(data.wordPage.feedback.young,true);
    assert.equal(data.wordPage.feedback.assisted,true);
    assert.equal(data.wordPage.feedback.mode,'guided');
    assert.equal(record(entry.id).firstCheck,null,'recognition is not delayed recall');
    assert.equal(record(entry.id).baseline,undefined);
    assert.equal(stats().tested,0);
    await actions.nextWord();
  }
  assert.deepEqual(met,['나비','모자','우산','바다','사자','하마','이마','파도']);
  assert.equal(new Set(met).size,8);
  assert.equal(data.wordPage.task,null,'the eight-word round ends without an immediate repeat loop');
  assert.equal(data.wordPage.canAdd,false);
  assert.equal(data.wordPage.youngCompleted,8);
  assert.ok(html().includes('여덟 낱말을 함께 봤어요'));
  assert.equal(stats().seen,8,'the child round can meet all eight words without the adult six-new-word stop');
  assert.deepEqual({answered:state().answered,correct:state().correct,xp:state().xp},originalCounters,
    'guided choices do not inflate answer/correct/XP counters');
  assert.equal(W.valid(state().wordMemory),true);

  // Optional writing after a reveal is assistance, even when its spelling matches.
  await actions.go('home');await actions.openWords('ko',0);
  await actions.startYoungWord();await actions.writeYoungWord();
  assert.equal(data.wordPage.task.phase,'write');
  assert.ok(html().includes('보고 써 봐요'));
  const writingId=data.wordPage.task.entry.id;
  actions.answerWord(data.wordPage.task.entry.term,writingId);
  assert.equal(data.wordPage.feedback.mode,'guided-write');
  assert.equal(record(writingId).firstCheck,null);
  assert.equal(record(writingId).baseline,undefined);
  assert.equal(stats().tested,0);

  // A separate, explicit unassisted choice retains the original seven-day test.
  now+=8*DAY;
  reload();
  assert.equal(data.wordPage.task.mode,'check');
  assert.equal(data.wordPage.task.phase,'ready');
  const checked=data.wordPage.task.entry;
  const exposures=record(checked.id).exposures;
  await actions.writeYoungWord();
  assert.equal(record(checked.id).exposures,exposures,'entering a blind check does not expose the answer');
  assert.equal(data.wordPage.task.assisted,false);
  assert.ok(html().includes('id="word-answer"'));
  assert.ok(html().includes(checked.probe.split('___')[0]),'blind checks use a different recall sentence');
  assert.ok(!html().includes('class="young-term"'),'blind checks hide picture and headword');
  actions.answerWord(checked.term,checked.id);
  assert.equal(record(checked.id).firstCheck.correct,true);
  assert.equal(stats().tested,1);
  assert.equal(stats().paired,0,'a taught-only word has no invented baseline pair');
  await actions.nextWord();
  const assistedDue=data.wordPage.task.entry;
  assert.equal(data.wordPage.task.mode,'check');
  const pending=stats().pendingChecks;
  await actions.startYoungWord();
  assert.equal(record(assistedDue.id).firstCheck,null);
  assert.equal(record(assistedDue.id).omitted,1,'revealing a due answer invalidates that check opportunity');
  assert.equal(stats().pendingChecks,pending-1);
  assert.equal(stats().tested,1);

  // Import-shaped legacy records keep their original baseline and first result.
  const legacy=state();now=START+40*DAY;
  delete legacy.wordMemory;
  const entries=context.window.MALSSI_WORDS.filter(e=>e.lang==='ko'&&e.level===0);
  for(const entry of entries)W.teach(legacy,entry.id,now-20*DAY,false);
  W.submit(legacy,entries[0],'check','wrong',now-12*DAY);
  const savedFirst=JSON.stringify(legacy.wordMemory.records[0].firstCheck);
  store.set('malssi-garden-v2',JSON.stringify({version:2,active:legacy.id,profiles:[legacy]}));
  context.location.hash='#words';reload();
  await actions.startYoungWord();
  assert.equal(record(entries[0].id).baseline,false);
  assert.equal(JSON.stringify(record(entries[0].id).firstCheck),savedFirst);
  await actions.writeYoungWord();
  actions.answerWord(entries[0].term,entries[0].id);
  assert.equal(JSON.stringify(record(entries[0].id).firstCheck),savedFirst,'a later assisted answer cannot improve the first check');
  assert.equal(record(entries[0].id).baseline,false);
  assert.equal(W.valid(state().wordMemory),true);
  await actions.wordFilter('ko',1);
  assert.ok(!data.wordPage.task.young&&html().includes('id="word-answer"'),'other Korean stages retain their own word practice');
  await actions.openWords('en',0);
  assert.ok(!data.wordPage.task.young&&html().includes('id="word-answer"'),'English practice stays unassisted');
  console.log('YOUNG_WORDS_OK all 8 lessons, accessible pictures, optional writing, blind delayed recall and immutable legacy records');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
