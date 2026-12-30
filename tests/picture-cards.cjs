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
const completed=P.model(profile,'en',NOW);
assert.equal(completed.riddleCount,1);
assert.equal(completed.returning,false);
assert.match(P.render(completed,h),/수수께끼 1개/);
const tomorrow=P.model(profile,'en',NOW+DAY+1);
assert.equal(tomorrow.returning,true);
assert.equal(tomorrow.dueInPreview,3);
assert.match(P.render(tomorrow,h),/지난 그림 한 판/);
assert.match(P.render(tomorrow,h),/세 낱말 복습하기/);
const returning=P.render(tomorrow,h);
assert(returning.indexOf("세 낱말 복습하기")<returning.indexOf("지난 그림 한 판"));
assert.match(returning,/<details class="prior-round"><summary>지난 그림 한 판/);
assert(!returning.split('<details class="prior-round">')[0].includes("picture-tile"),
  "Do not display yesterday's answer pictures before today's check");
{
  const extended=structuredClone(profile);
  const record=(id,due)=>extended.pictureCards.records.push({id,due,streak:0,seen:1,lastAt:NOW-1});
  record('picturecard-ja-train',NOW+1);
  record('picturecard-en-train',NOW);
  assert.equal(P.model(extended,'en',NOW).riddleCount,1,'Exclude other languages and old pictures due for review');
  for(let [n,k] of ['bread','water','book','milk','wave'].entries()){
    record('picturecard-en-'+k,NOW+1);
    const round=P.model(extended,'en',NOW);
    assert.equal(round.riddleIds.length,Math.min(4+n,6));
    assert.equal(round.riddleCount,Math.min(2+n,3));
    assert(!round.riddleIds.some(id=>id.endsWith('-train')));
  }
}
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

// An audio tap must keep the current prompt and all original options.
// Enumerate every subset of three mistakes, including three misses in a row.
function verifyReplay(cards){
  let retried=0;
  for(const lang of ['ko','en','ja']) for(const direction of ['picture-word','word-picture']){
    for(let mask=0;mask<8;mask++){
      const p={},current=()=>cards.model(p,lang,NOW);
      cards.setDirection(p,lang,direction);
      cards.start(p,lang,NOW);
      const first=new Map(),last=new Map();
      let count=0;
      while(current().round.phase!=='done'){
        assert(++count<=6,"Only one return per missed word");
        const m=current(),id=m.current.id,i=m.round.position;
        if(m.round.phase==='teach')cards.learn(p,lang);
        const items=m.choices.map(e=>e.id),right=items.indexOf(id),wrong=(right+1)%3;
        assert(right>=0);
        assert.equal(new Set(items).size,3);
        const copy=JSON.parse(JSON.stringify(p));
        assert(cards.valid(copy.pictureCards));
        assert.deepEqual(cards.model(copy,lang,NOW).choices.map(e=>e.id),items,"Resume must keep the same options");
        if(i<3)first.set(id,{items,right,wrong:items[wrong]});
        else{
          const old=first.get(id);
          assert.notEqual(right,old.right);
          assert(items.includes(old.wrong));
          assert(items.some(x=>!old.items.includes(x)));
          retried++;
        }
        last.set(id,right);
        const miss=i>=3 || !!(mask&(1<<i));
        assert.equal(cards.choose(p,lang,miss?wrong:right,NOW).correct,!miss);
        cards.next(p,lang);
      }
      const due=JSON.parse(JSON.stringify(p));
      cards.start(p,lang,NOW+1000);
      assert(current().round.ids.every(id=>!first.has(id)),"One more opens different pictures");
      cards.start(due,lang,NOW+DAY+1);
      const next=cards.model(due,lang,NOW+DAY+1).round;
      next.ids.forEach((id,i)=>{
        assert(first.has(id),"Original due words still return");
        assert.notEqual(next.slots[i],last.get(id));
      });
    }
  }
  assert.equal(retried,72);
}
for(const value of [0,.5,.999999,null]){
  const sandbox={window:{},Math:Object.create(Math)};
  if(value!==null)sandbox.Math.random=()=>value;
  vm.runInNewContext(read('picture-cards'),sandbox);
  verifyReplay(sandbox.window.PictureCards);
}
// Keep taking another set, especially after missing every question twice.
// A tied clock covers fast taps and restored records with the same timestamp.
let routes=0;
for(const lang of ["ko","en","ja"])for(const mode of ["word-picture","picture-word"]){
  for(const tick of [0,1000])for(let masks=0;masks<64;masks++){
    const learner={};
    P.setDirection(learner,lang,mode);
    const introduced=new Set();
    let previous=[];
    for(let set=0;set<6;set++){
      const time=NOW+set*tick;
      P.start(learner,lang,time);
      const {ids}=P.model(learner,lang,time).round;
      assert(ids.every(id=>!previous.includes(id)));
      for(const id of ids)introduced.add(id);
      previous=ids;
      for(let turn=0;turn<=6;turn++){
        const m=P.model(learner,lang,time);
        if(m.round.phase==="done")break;
        if(m.round.phase==="teach")P.learn(learner,lang);
        const correct=m.choices.indexOf(m.current);
        const bit=ids.indexOf(m.current.id)+(turn<3?0:3);
        P.choose(learner,lang,masks&(1<<bit)?(correct+1)%3:correct,time);
        P.next(learner,lang);
      }
      assert.equal(introduced.size,Math.min(16,3*(set+1)),"Same-day misses blocked new pictures");
    }
    if(masks===63){
      assert(learner.pictureCards.records.every(r=>r.due<=NOW+6*tick));
      const sameDay=P.model(learner,lang,NOW+6*tick);
      assert.equal(sameDay.due,0,"Do not promise a review the planner postpones until tomorrow");
      assert.equal(sameDay.dueInPreview,0);
      assert.equal(sameDay.nextDue,new Date(NOW).setHours(24,0,0,0));
      const later=P.model(learner,lang,NOW+DAY+6000);
      assert.equal(later.due,16);
      assert.equal(later.dueInPreview,3,"No daily review was dropped");
    }
    routes++;
  }
}
assert.equal(routes,768);
// One short session on each visit must also make progress. The first return
// still reviews the original three, even after missing everything twice.
const dailyStart=new Date(2026,6,2,16).getTime();
let dailyPaths=0;
for(const lang of ["ko","en","ja"])for(const direction of ["word-picture","picture-word"]){
  for(const offset of [0,-8*3600000])for(const mask of [0,1,3,7,63]){
    let p={};
    P.setDirection(p,lang,direction);
    const daily=[];
    for(let day=0;day<28;day++){
      const now=dailyStart+day*DAY+(day%2?offset:0);
      const planned=P.model(p,lang,now);
      const active=planned.preview.map(e=>e.id);
      const records=p.pictureCards.records;
      const pending=records.filter(r=>r.due<=now).sort((a,b)=>a.due-b.due);
      const unseen=active.filter(id=>!records.some(r=>r.id===id));
      const waiting=pending.filter(r=>!active.includes(r.id));
      const old=JSON.stringify(waiting);
      const waitingIds=new Set(waiting.map(r=>r.id));
      const previous=planned.round;
      if(day===1 && !offset)assert.deepEqual(active,daily[0],"Preserve the first due review");
      for(const record of pending.slice(0,2))assert(active.includes(record.id),"Oldest due first");
      if(pending.length>=3 && records.length<16 && previous?.newIds.length<2){
        assert.equal(unseen.length,1,"One new picture after a review-heavy session");
        assert.equal(planned.dueInPreview,2);
        assert(P.render(planned,h).includes("복습 2개 · 새 낱말 1개"));
      }
      daily.push(active);
      assert(P.start(p,lang,now));
      assert.deepEqual(P.model(p,lang,now).round.ids,active);
      while(true){
        const m=P.model(p,lang,now);
        if(m.round.phase==="done")break;
        const index=m.round.position;
        if(index<3)assert.equal(m.round.phase,unseen.includes(m.current.id)?"teach":"question");
        if(m.round.phase==="teach")assert(P.learn(p,lang));
        const target=m.choices.indexOf(m.current);
        assert(target>=0);
        const bit=active.indexOf(m.current.id)+(index<3?0:3);
        const miss=Boolean(mask&(1<<bit));
        assert.equal(P.choose(p,lang,miss?(target+1)%3:target,now).correct,!miss);
        P.next(p,lang);
      }
      assert.equal(JSON.stringify(p.pictureCards.records.filter(r=>waitingIds.has(r.id)).sort((a,b)=>a.due-b.due)),old,
        "Skipped reviews retain their original schedules");
      assert(P.valid(p.pictureCards));
      p=JSON.parse(JSON.stringify(p));
    }
    assert.equal(new Set(daily.flat()).size,16,"A daily visitor was stuck on the same pictures");
    if(mask===63){
      assert.equal(new Set(daily.slice(0,15).flat()).size,16);
      assert(p.pictureCards.records.every(r=>r.streak===0 && r.seen>=4),"No forgotten picture or false mastery");
    }
    dailyPaths++;
  }
}
assert.equal(dailyPaths,60);
console.log("PICTURE_DAILY_OK",dailyPaths,"28-day paths, one round per day, original due queue and retry limits");
const early={};
for(const e of P.entries.filter(e=>e.lang==="en")){
  early.pictureCards??={version:1,serial:1,records:[],directions:{},rounds:{}};
  early.pictureCards.records.push({id:e.id,lastAt:NOW+DAY,due:NOW+4*DAY,seen:2,streak:1});
}
P.start(early,"en",NOW+2*DAY);
P.choose(early,"en",right(early,NOW+2*DAY),NOW+2*DAY);
assert(early.pictureCards.records.every(r=>r.streak===1 && r.due===NOW+4*DAY),
  "An optional early game must not turn a three-day interval into a seven-day one");
console.log("PICTURE_PROGRESS_OK",routes,"six-round paths, including all misses and early practice");
const mixed={};
P.start(mixed,"ko",NOW);
for(let turn=0;turn<6;turn++){
  const m=P.model(mixed,"ko",NOW);
  if(m.round.phase==="teach")P.learn(mixed,"ko");
  const right=m.choices.indexOf(m.current);
  P.choose(mixed,"ko",turn===3?right:(right+1)%3,NOW);
  P.next(mixed,"ko");
}
let rows;
P.render(P.model(mixed,"ko",NOW),{...h,sheet:items=>{rows=items;return "";}});
assert.equal(rows.length,3);
assert.equal(rows.filter(x=>!x.recovered).length,2);
assert.equal(rows[0].recovered,true);
const forged=JSON.parse(JSON.stringify(mixed.pictureCards));
forged.rounds.ko.recovered.push(forged.rounds.ko.ids[1]);
assert(!P.valid(forged),"A second recovery cannot appear without another correct response");
const oldProfile={};
P.start(oldProfile,'ja',NOW);
delete oldProfile.pictureCards.rounds.ja.slots;
delete oldProfile.pictureCards.rounds.ja.recovered;
assert(P.valid(oldProfile.pictureCards),"Pre-position backups are compatible");
assert.equal(P.model(oldProfile,'ja',NOW).choices[1].term,'蝶');
oldProfile.pictureCards.rounds.ja.slots=[0,1,8];
assert(!P.valid(oldProfile.pictureCards));
console.log("PICTURE_RETURN_OK 192 round patterns, 288 retries, 576 next-day prompts, previous backup");

// Returning learners shouldn't be able to guess by choosing the only picture
// or word they have ever seen. Starting a review freezes its pool for reloads.
let reviews=0;
for(const lang of ["ko","en","ja"])for(const direction of ["picture-word","word-picture"]){
  const learned=P.entries.filter(e=>e.lang===lang);
  for(let size=3;size<=16;size++){
    const ids=learned.slice(0,size).map(e=>e.id);
    const records=ids.map((id,i)=>({id,due:i<3?NOW:NOW+DAY,lastAt:NOW-DAY,seen:1,streak:0}));
    const p={pictureCards:{version:1,serial:size,records,directions:{[lang]:direction},rounds:{}}};
    assert(P.start(p,lang,NOW));
    for(let i=0;i<3;i++){
      const m=P.model(p,lang,NOW);
      assert.equal(m.round.phase,"question");
      assert.equal(m.choices.length,3);
      assert(m.choices.every(x=>ids.includes(x.id)),"Only one familiar word gave away the answer");
      if(size>=5)assert(m.choices.every(x=>x===m.current || !m.round.ids.includes(x.id)),
        "Do not give away a later answer when other pictures are available");
      const copy=JSON.parse(JSON.stringify(p));
      assert(P.valid(copy.pictureCards));
      const reopened=P.model(copy,lang,NOW+3*DAY);
      assert.deepEqual(reopened.choices.map(x=>x.id).join(),m.choices.map(x=>x.id).join());
      assert.equal(new Set(m.choices).size,3);
      P.choose(p,lang,(m.choices.indexOf(m.current)+1)%3,NOW);
      P.next(p,lang);
      reviews++;
    }
    for(let i=0;i<3;i++){
      const m=P.model(p,lang,NOW);
      assert(m.choices.some(o=>o.id===m.round.errors[m.current.id]));
      if(size>=4)assert(m.choices.every(x=>ids.includes(x.id)));
      P.choose(p,lang,m.choices.indexOf(m.current),NOW);
      P.next(p,lang);
    }
    assert(P.valid(p.pictureCards));
    const saved=JSON.parse(JSON.stringify(p.pictureCards));
    saved.rounds[lang].familiar[0]="picturecard-"+(lang==="ko"?"en":"ko")+"-butterfly";
    assert(!P.valid(saved),"A foreign or unknown distractor must be rejected");
    const legacy=JSON.parse(JSON.stringify(p.pictureCards));
    delete legacy.rounds[lang].familiar;
    assert(P.valid(legacy),"A previous round need not have frozen distractors");
  }
}
assert.equal(reviews,252);
console.log("FAMILIAR_REVIEW_OK",reviews,"prompts and retries, two directions, three languages");
function checkAudio() {
  const location={href:"https://study.example/"};
  const env={window:{}, URL,location};
  vm.createContext(env);
  for(const file of ["ipa-en","spelling","course-sounds","listening-deck","picture-cards"])
    vm.runInContext(read(file),env);
  const {PictureCards:cards,Spelling,ListeningDeck,StudyPictureSounds}=env.window;
  const {clips:catalog,riddles}=JSON.parse(fs.readFileSync(path.join(root,"../tools/data/card-voices.json"),"utf8"));
  assert.equal(Object.keys(riddles).length,48);
  assert.equal(Object.keys(env.window.StudyPictureRiddles).length,48);
  assert.equal(new Set(Object.values({...catalog,...riddles}).map(row=>row.sha256)).size,144);
  assert.equal(Object.keys(catalog).length,96);
  assert.equal(Object.keys(StudyPictureSounds).length,96);
  assert.equal(new Set(Object.values(catalog).map(row=>row.sha256)).size,96);
  let count=0;
  for(const lang of ["ko","en","ja"]){
    const entries=cards.entries.filter(e=>e.lang===lang);
    for(const e of entries){
      if(lang==="en")assert(Spelling.pronunciation(e.term,e.meaning),e.term);
      const clue=riddles["riddle-"+lang+"-"+e.key];
      assert.equal(clue.lang,lang);
      assert(!clue.spoken.toLowerCase().includes(e.term.toLowerCase()),"Clue names the answer: "+e.id);
      assert(!(clue.translation || "").includes(e.meaning),"Translation names the answer: "+e.id);
      assert.equal(clue.spoken.split(clue.anchor).length,2);
      if(lang==="ja")assert(clue.reading && !clue.reading.includes(e.reading),e.id);
      for(const sentence of [false,true]){
        const key="card-"+lang+"-"+e.key+(sentence?"":"-word");
        const audio=catalog[key];
        assert.equal(audio.lang,lang);
        assert.equal(audio.spoken,sentence?e.example:e.reading || e.term);
        assert.equal(cards.source(e,sentence),new URL(audio.file,location.href).href);
      }
    }
    // Every possible set of three is playable by ear without an ambiguous picture.
    for(let a=0;a<14;a++)for(let b=a+1;b<15;b++)for(let c=b+1;c<16;c++){
      const ids=[entries[a].id,entries[b].id,entries[c].id];
      const batch=cards.listeningSet({ids,phase:"done"});
      const quiz=cards.riddleSet({riddleIds:ids,riddleCount:1});
      assert.equal(quiz.length,3);
      for(const e of quiz){
        const row=riddles["riddle-"+lang+"-"+e.key];
        assert.equal(e.riddle.term,row.spoken);
        assert.equal(e.riddle.anchor,row.anchor);
        assert.equal(e.riddle.hint,row.hint);
        assert.ok(row.hint && row.hint!==row.anchor);
        if(lang==="ja"){
          assert.equal(e.riddle.hintKana,row.hintKana);
          assert.ok(e.riddle.reading.includes(row.hintKana));
        }
        assert.equal(e.riddle.pictureSource,new URL(row.file,location.href).href);
        assert.notEqual(e.pictureSource,e.riddle.pictureSource);
      }
      assert.equal(new Set(batch.map(e=>e.pictureSource)).size,3);
      for(const e of batch){
        const choices=ListeningDeck.wordChoices(e,batch,[],[],()=>.5);
        assert.equal(new Set(choices.map(q=>q.tile)).size,3,e.id);
        assert(choices.includes(e));
        const retry=ListeningDeck.wordChoices(e,batch,[],choices,()=>.5);
        assert.notEqual(choices.indexOf(e),retry.indexOf(e));
        count++;
      }
    }
  }
  assert.equal(count,5040);
  console.log("PICTURE_AUDIO_MAP_OK",count,"possible audio targets, 96 source texts, 48 riddles, 16 IPA");
}
checkAudio();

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
