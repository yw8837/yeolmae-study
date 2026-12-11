'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../site'),read=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
const host={window:{}};vm.createContext(host);vm.runInContext(read('picture-cards'),host);
const P=host.window.PictureCards,DAY=86400000,NOW=Date.UTC(2026,11,11,3);
assert.equal(P.entries.length,48);
assert.equal(new Set(P.entries.map(e=>e.id)).size,48);
for(const lang of ['ko','en','ja']){
  const entries=P.entries.filter(e=>e.lang===lang);
  assert.equal(entries.length,16);assert.equal(new Set(entries.map(e=>e.tile)).size,16);
  for(const entry of entries)assert.ok(entry.term&&entry.example&&entry.meaning&&entry.alt);
}
const h={esc:value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;'),button:(text,action)=>`<button data-action="${action}">${text}</button>`,go:text=>`<a>${text}</a>`};
const profile={};
assert.ok(P.render(P.model(profile,'en',NOW),h).includes('picture-round-preview'));
assert.equal(P.start(profile,'en',NOW),true);
assert.equal(P.model(profile,'en',NOW).round.phase,'teach');
const first=P.model(profile,'en',NOW).current.id;
const right=(p=profile,now=NOW)=>{const m=P.model(p,'en',now);return m.choices.findIndex(e=>e.id===m.current.id);};
P.learn(profile,'en');
const question=P.render(P.model(profile,'en',NOW),h);
assert.ok(!question.includes('picture-study')&&!question.includes('picture-example'),'Recall question has no worked answer or example');
P.choose(profile,'en',(right()+1)%3,NOW);
assert.equal(P.model(profile,'en',NOW).round.queue.length,4,'Incorrect word returns later');
assert.equal(P.choose(profile,'en',right(),NOW),null,'A recorded choice cannot count twice');
P.next(profile,'en');
for(let i=0;i<2;i++){assert.equal(P.model(profile,'en',NOW).round.phase,'teach');P.learn(profile,'en');P.choose(profile,'en',right(),NOW);P.next(profile,'en');}
assert.equal(P.model(profile,'en',NOW).current.id,first);
assert.equal(P.model(profile,'en',NOW).round.phase,'question','Same-day retry starts with recall, not the answer');
P.choose(profile,'en',right(),NOW);P.next(profile,'en');
assert.equal(P.model(profile,'en',NOW).round.phase,'done');
assert.equal(profile.pictureCards.records.find(r=>r.id===first).streak,0,'Same-day retry never earns a longer interval');
assert.ok(profile.pictureCards.records.every(r=>r.due===NOW+DAY));
assert.equal(P.next(profile,'en'),null);
assert.ok(P.valid(profile.pictureCards));
const fresh=JSON.parse(JSON.stringify(profile));
P.setDirection(fresh,'en','word-picture');P.start(fresh,'en',NOW);
assert.ok(!fresh.pictureCards.rounds.en.ids.includes(first),'Another round introduces other words');
P.learn(fresh,'en');
const inverse=P.render(P.model(fresh,'en',NOW),h);
assert.equal((inverse.match(/data-picture-choice=/g)||[]).length,3);
assert.equal((inverse.match(/role="img"/g)||[]).length,3,'Word-to-picture choices remain described images');
P.start(profile,'en',NOW+DAY+1);
assert.equal(P.model(profile,'en',NOW+DAY+1).round.phase,'question','Due review does not teach the answer first');
P.choose(profile,'en',right(profile,NOW+DAY+1),NOW+DAY+1);
assert.equal(profile.pictureCards.records.find(r=>r.id===first).streak,1);
assert.equal(profile.pictureCards.records.find(r=>r.id===first).due,NOW+4*DAY+1,'A spaced unassisted recognition earns the three-day interval');
P.next(profile,'en');P.relearn(profile,'en');P.learn(profile,'en');
const helped=P.model(profile,'en',NOW+DAY+1).current.id;
P.choose(profile,'en',right(profile,NOW+DAY+1),NOW+DAY+1);
assert.equal(profile.pictureCards.records.find(r=>r.id===helped).streak,0,'Revealing the word does not advance its interval');
assert.equal(profile.pictureCards.records.find(r=>r.id===helped).due,NOW+2*DAY+1);
const invalid=JSON.parse(JSON.stringify(profile.pictureCards));invalid.records[0].id='unrelated';assert.equal(P.valid(invalid),false);

let now=NOW,screen,data,actions;
class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
const stored=new Map(),memory={getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,String(value))};
const context={Date:Clock,Map,Set,console,confirm:()=>true,localStorage:memory,sessionStorage:memory,navigator:{},setInterval:()=>0,
  location:{hash:'#home'},history:{pushState:(_,__,hash)=>context.location.hash=hash},
  window:{addEventListener:()=>{},scrollTo:()=>{},MalssiUI:{render:(view,model,api)=>{screen=view;data=model;actions=api;}}}};
vm.createContext(context);
for(const name of ['english','japanese','conversation','reading-lab','words','word-deck','core-en','core-ja','korean','topik','recordings','word-lexicon','word-memory','legacy','picture-cards','engine'])vm.runInContext(read(name),context,{filename:name+'.js'});
const state=()=>JSON.parse(stored.get('malssi-garden-v2')).profiles.find(p=>p.id===data.profile.id);
async function integration(){
  await actions.startPath('english',0,'lesson');
  const originalRun=JSON.stringify(state().run),originalResult=JSON.stringify(state().result);
  context.window.WordMemory.teach(data.profile,'deck-en-book',now);
  await actions.go('picturecards');await actions.startPictureRound();await actions.tryPictureCard();
  const model=data.pictureCards,index=model.choices.findIndex(e=>e.id===model.current.id);
  await actions.pictureChoice(index);
  const answered=state().answered;
  await actions.pictureChoice(index);assert.equal(state().answered,answered);
  assert.equal(JSON.stringify(state().run),originalRun,'Picture round preserves the active lesson');
  assert.equal(JSON.stringify(state().result),originalResult);
  assert.equal(state().wordMemory.records.length,1,'Picture words do not enroll new productive-recall records');
  assert.ok(state().wordMemory.records[0].exposures>1,'Visible known written choices invalidate delayed recall through exposure');
  const cloud=context.window.studyCloudLocal.snapshot();
  assert.ok(cloud.profiles[0].pictureCards,'Manual cloud snapshot retains the separate picture state');
  const saved=JSON.stringify(cloud.profiles[0].pictureCards);
  context.location.hash='#picturecards';vm.runInContext(read('engine'),context);
  assert.equal(JSON.stringify(state().pictureCards),saved,'Refresh resumes exactly at feedback');
  const result=await context.window.studyCloudLocal.restore(cloud);assert.equal(result.ok,true);
  await actions.go('picturecards');assert.equal(JSON.stringify(state().pictureCards),saved,'Backup restore retains round and scheduling');
  const answeredAfterRestore=state().answered;await actions.pictureChoice(index);assert.equal(state().answered,answeredAfterRestore);
  while(data.pictureCards.round.phase!=='done'){
    if(data.pictureCards.round.phase==='teach')await actions.tryPictureCard();
    if(data.pictureCards.round.phase==='question'){
      const current=data.pictureCards;await actions.pictureChoice(current.choices.findIndex(e=>e.id===current.current.id));
    }
    await actions.nextPictureCard();
  }
  const sessions=state().sessions,xp=state().xp;assert.equal(sessions,1);
  await actions.nextPictureCard();assert.equal(state().sessions,sessions);assert.equal(state().xp,xp);
  vm.runInContext(read('engine'),context);await actions.nextPictureCard();assert.equal(state().sessions,sessions,'Refresh cannot repeat the completion reward');
  assert.equal(JSON.stringify(state().run),originalRun);assert.equal(JSON.stringify(state().result),originalResult);
  assert.equal(state().wordMemory.records[0].checks,0);
  console.log('PICTURE_CARDS_OK 48 entries; directions; delayed retry; true due retrieval; aided/same-day interval protection; resume/backup/cloud payload; run preservation; no duplicate reward');
}
integration().catch(error=>{console.error(error);process.exitCode=1;});
