// Model checks with curriculum ids and a controlled clock. No saved learner data.
"use strict";
const assert=require("node:assert/strict");
global.window={};
for(const file of ["english","japanese","conversation","words","word-deck","core-en","core-ja",
  "korean","topik","word-memory","word-round","ipa-en","spelling"])require("../site/"+file+".js");
const W=window.WordMemory, R=window.WordRound, deck=Object.freeze(window.MALSSI_WORDS);
const DAY=86400000, START=Date.UTC(2026,2,1,2);
const time=offset=>START+offset*DAY;
const day=offset=>new Date(time(offset)).toISOString().slice(0,10);
const from=(p,d=0)=>R.plan(p,deck,day(d),time(d));
const create=(lang="en",level=0)=>({wordPrefs:{lang,level}});
const round=p=>p.wordRounds[p.wordPrefs.lang+p.wordPrefs.level];
const find=(p,id)=>p.wordMemory.records.find(x=>x.id===id);
const hint=(p,d=0)=>R.showChoices(p,from(p,d).task,day(d));
const op=(p,name,d=0)=>R.command(p,day(d),name,from(p,d).task,time(d));
const clone=p=>JSON.parse(JSON.stringify(p));
function answer(p,kind,d=0) {
  if(kind==="picked" || kind==="mix" || kind==="aided")hint(p,d);
  if(kind==="aided")op(p,"type",d);
  const t=from(p,d).task;
  const e=t.entry;
  let text=kind==="seen"?"":kind==="wrong"?"?":kind==="mix"?t.offers.find(word=>word!==e.term):e.term;
  assert.equal(t.withHelp,kind==="picked" || kind==="mix",e.id);
  const ok=W.matches(e,text);
  if(t.mode==="learn")W.teach(p,e.id,time(d),t.assisted?undefined:ok);
  else if(t.mode!=="again")assert.ok(W.submit(p,e,t.mode,text,time(d)).accepted);
  const a=R.mark(p,t,day(d),ok,text);
  assert.equal(a.mark,kind);
  assert.ok(W.valid(p.wordMemory) && R.valid(clone(p)),e.id);
  return e;
}
// A set can be closed after exactly five different first attempts even without a win.
const p=create();
const first=["solo","wrong","picked","seen","aided"].map(name=>answer(p,name));
const done=from(p);
assert.equal(done.result,true);
assert.equal(done.missed,4);
assert.equal(done.remaining,4);
assert.equal(done.number,1);
assert.equal(done.canContinue,true);
assert.deepEqual(first.map(x=>find(p,x.id).baseline),[true,false,undefined,false,undefined]);
assert.equal(R.invitation(p,day(0),time(0)).op,"mistakes");
assert.equal(done.wrongLeft,2);
// Marking one word only sets a priority. It neither creates a correct
// answer nor permits an immediate repeat, even at two minutes past midnight.
const chosen=clone(p),fav=first[4];
assert.equal(R.pin(chosen,day(0),first[3].id,START),true);
assert.equal(R.pin(chosen,day(0),"deck-ja-n5-01",START),false);
assert.equal(R.pin(chosen,day(0),fav.id,START),true);
assert.equal(round(chosen).pin.id,fav.id);
assert.deepEqual(chosen.wordMemory,p.wordMemory);
assert.equal(W.submit(chosen,fav,"practice",fav.term,START+3600000).accepted,false);
assert.equal(R.invitation(chosen,day(1),time(1)).cta,"골라 둔 단어부터");
assert.equal(W.dueEntry(chosen,deck,"en",time(1)).id,fav.id);
const pinCheck=clone(chosen);
assert.equal(from(pinCheck,7).task.mode,"check");
assert.equal(from(pinCheck,7).task.entry.id,fav.id);
assert.equal(from(pinCheck,7).task.canPick,false);
assert.equal(answer(pinCheck,"solo",7).id,fav.id);
assert.equal(round(pinCheck).pin,undefined);
assert.equal(find(pinCheck,fav.id).firstCheck.correct,true);
op(chosen,"more");
assert.equal(round(chosen).pin.id,fav.id);
assert.equal(from(chosen).task.mode,"learn");
assert.equal(from(chosen,1).task.entry.id,fav.id);
assert.equal(from(chosen,1).task.pinned,true);
assert.equal(answer(chosen,"solo",1).id,fav.id);
assert.equal(round(chosen).pin,undefined);
assert.equal(find(chosen,fav.id).baseline,undefined);
const unpick=clone(p);
R.pin(unpick,day(0),fav.id,START);
R.pin(unpick,day(0),fav.id,START);
assert.equal(round(unpick).pin,undefined);
const night=create("ja",4);
const endOfDay=new Date(2026,1,20,23,59).getTime();
for(let i=0;i<5;i++){
  const t=R.plan(night,deck,"2026-02-20",endOfDay).task;
  W.teach(night,t.entry.id,endOfDay);
  R.mark(night,t,"2026-02-20",false,"");
}
const finalPin=round(night).rows[0].id;
assert.equal(R.pin(night,"2026-02-20",finalPin,endOfDay),true);
const midnightProbe=R.plan(night,deck,"2026-02-21",endOfDay+120000).task;
assert.notEqual(midnightProbe.entry.id,finalPin);
assert.equal(R.plan(night,deck,"2026-02-21",endOfDay+610000).task.entry.id,finalPin);
assert.ok(R.valid(night));
for(const bad of [{id:finalPin,from:-1},{id:"deck-en-book",from:1},null]){
  const broken=clone(night);
  round(broken).pin=bad;
  assert.equal(R.valid(broken),false);
}
const interrupted=clone(p);
op(interrupted,"mistakes");
op(interrupted,"letter");
const hinted=from(interrupted).task.entry;
interrupted.wordDraft={id:hinted.id,mode:"again",text:"w"};
op(interrupted,"stop");
assert.ok(R.valid(interrupted));
op(interrupted,"again");
assert.equal(from(interrupted).task.entry.id,hinted.id);
assert.equal(from(interrupted).task.assisted,true);
answer(interrupted,"aided");
assert.equal(from(interrupted).task.assisted,false);
assert.deepEqual(interrupted.wordMemory,p.wordMemory);
const mistakes=clone(p);
op(mistakes,"mistakes");
assert.equal(from(mistakes).size,2);
assert.equal(answer(mistakes,"wrong").id,first[1].id);
assert.equal(from(mistakes).retryDone,1);
assert.equal(answer(mistakes,"solo").id,first[3].id);
assert.equal(from(mistakes).result,true);
assert.equal(from(mistakes).remaining,2);
assert.equal(from(mistakes).wrongLeft,0);
assert.equal(R.invitation(mistakes,day(0),time(0)).op,"more");
assert.deepEqual(mistakes.wordMemory,p.wordMemory);
const practice=create();
op(practice,"study");
assert.equal(from(practice).task.studying,true);
op(practice,"cover");
assert.equal(from(practice).task.studying,false);
assert.equal(from(practice).task.studied,true);
const taught=answer(practice,"studied");
assert.ok(!("baseline" in find(practice,taught.id)));
assert.ok(from(practice).task.studying);
op(practice,"remember");
assert.equal(from(practice).task.preview,false);
op(practice,"cover");
answer(practice,"studied");
assert.ok(!from(practice).task.studying);
assert.ok(!from(practice,8).task.studying);
assert.equal(from(practice,8).task.mode,"check");
const mixedHelp=create();
op(mixedHelp,"voice");
answer(mixedHelp,"heard");
const history=clone(p.wordMemory);
op(p,"again");
assert.equal(from(p).task.mode,"again");
assert.equal(from(p).task.entry.id,first[1].id);
answer(p,"solo");
op(p,"stop");
assert.equal(from(p).remaining,3);
assert.ok(from(p).result);
op(p,"again");
for(const a of ["wrong","picked","seen"])answer(p,a);
assert.deepEqual(p.wordMemory,history);
assert.equal(from(p).result,true);
assert.equal(from(p).remaining,0);
assert.equal(from(p).waiting,2);
op(p,"again");
assert.equal(from(p).result,true,"no infinite retest of the same word");
const afterRetry=clone(p);
op(p,"more");
const second=Array.from({length:5},()=>answer(p,"solo"));
assert.equal(from(p).number,2);
assert.equal(new Set([...first,...second].map(x=>x.id)).size,10,"the second set should not repeat the first");
assert.equal(new Set(second.map(x=>x.id)).size,5);
assert.equal(from(p,1).task.entry.id,first[2].id,"unresolved before a successful bonus");
assert.equal(from(p,1).task.mode,"practice");
assert.equal(from(p,1).task.canPick,false);
assert.ok(from(p,1).task.returning);
assert.ok(R.invitation(p,day(1),time(1)).note.includes("4"));
const prior=answer(p,"solo",1);
assert.equal(prior.id,first[2].id);
assert.equal(from(p,1).task.entry.id,first[4].id);
assert.equal(find(p,prior.id).firstCheck,null);
assert.equal(find(p,prior.id).stage,"hold");
assert.equal(from(p,8).task.mode,"check");
assert.equal(from(p,8).task.prompt,from(p,8).task.entry.probe);
assert.equal(from(p,8).task.canPick,false);
assert.deepEqual(from(p,8).task.offers,[]);
const missed=answer(p,"wrong",8);
const fixed=clone(find(p,missed.id).firstCheck);
assert.equal(fixed.correct,false);
for(let i=0;i<4;i++)answer(p,"solo",8);
op(p,"again",8);
assert.equal(from(p,8).task.entry.id,missed.id);
answer(p,"solo",8);
assert.deepEqual(find(p,missed.id).firstCheck,fixed,"bonus never changes transfer");
assert.equal(W.stats(p,deck,"en",time(8)).failed,1);
// A changed language or level may never surface a pending answer from another deck.
p.wordPrefs={lang:"ja",level:4};
assert.equal(from(p,8).task.entry.id,"deck-ja-n1-01");
answer(p,"picked",8);
p.wordPrefs={lang:"en",level:5};
assert.equal(from(p,8).task.entry.term,"ambiguous");
p.wordPrefs={lang:"ko",level:0};
assert.equal(from(p,8),null);
p.wordPrefs={lang:"en",level:6};
assert.equal(from(p,8),null);
p.wordPrefs={lang:"ja",level:4};
assert.equal(from(p,8).rows.length,1);
// Seeing options and switching back to typing survives reload; crossing midnight
// must not turn it into a solo answer. A later item starts unassisted.
const reveal=create("ja",0);
hint(reveal);
assert.ok(R.valid(reveal));
assert.deepEqual(from(reveal).task.offers,from(clone(reveal)).task.offers);
op(reveal,"type");
assert.equal(from(reveal).task.assisted,true);
assert.equal(from(reveal).task.withHelp,false);
assert.equal(from(reveal,1).task.assisted,true);
const rec=from(reveal,1).task;
W.teach(reveal,rec.entry.id,time(1));
assert.equal(R.mark(reveal,rec,day(1),true,"みず").mark,"aided");
assert.equal(from(reveal,1).task.assisted,false);
assert.ok(!("baseline" in reveal.wordMemory.records[0]));
// A playable clue changes only the type of attempt. It must remain
// assisted on reload and never be an option in a delayed check.
const spoken=create();
op(spoken,"voice");
assert.ok(from(clone(spoken)).task.heard);
op(spoken,"letter");
assert.equal(from(spoken).task.prefix,"b");
assert.equal(from(spoken).task.heard,true);
const withSound=answer(spoken,"aided");
assert.equal(find(spoken,withSound.id).baseline,undefined);
assert.equal(from(spoken).task.heard,false);
const late=from(spoken,8);
assert.equal(late.task.mode,"check");
op(spoken,"voice",8);
assert.equal(from(spoken,8).task.assisted,false);
assert.equal(from(spoken,8).task.heard,false);
const waiting=create();
for(const e of deck.filter(x=>x.lang==="en" && !x.level).slice(5,27)){
  W.teach(waiting,e.id,START-DAY);
  W.submit(waiting,e,"practice",e.term,START);
}
hint(waiting);
assert.ok(from(waiting).task.offers.every(term=>!waiting.wordMemory.records.some(r=>R.entry(r.id).term===term)));
const single=create("ko",1);
const band=deck.filter(x=>x.lang==="ko" && x.level===1);
for(const e of band.slice(1)){
  W.teach(single,e.id,START-DAY);
  W.submit(single,e,"practice",e.term,START);
}
assert.equal(from(single).size,1);
assert.equal(from(single).task.canPick,false);
answer(single,"wrong");
assert.equal(from(single).result,true);
assert.equal(from(single).canContinue,false);
assert.equal(from(single).canLevelUp,true);
op(single,"again");
answer(single,"wrong");
assert.equal(from(single).remaining,0);
const review=clone(afterRetry);
op(review,"review");
assert.equal(from(review).task.mode,"practice");
assert.equal(from(review).size,2);
for(let i=0;i<2;i++)answer(review,"solo");
assert.ok(from(review).result);
assert.deepEqual(W.dueEntry(review,deck,"ja",START),null);
assert.equal(W.dueEntry(review,deck,"en",START).level,0);
// A review started from the review tab must surface a due item, but it may
// not replace an in-progress word, its assistance flag or its typed draft.
const mixed=create();
const known=deck.filter(x=>x.lang==="en" && !x.level).at(-1);
W.teach(mixed,known.id,START-500000);
answer(mixed,"solo");
op(mixed,"letter");
const partial=from(mixed).task;
assert.equal(partial.prefix,"w");
mixed.wordDraft={id:partial.entry.id,mode:"learn",text:"wat"};
const later=START+120000;
const getLater=()=>R.plan(mixed,deck,day(0),later);
assert.equal(getLater().task.entry.id,partial.entry.id);
R.command(mixed,day(0),"review",null,later);
assert.equal(getLater().task.entry.id,known.id);
assert.equal(getLater().task.mode,"practice");
assert.equal(getLater().size,1);
assert.ok(R.valid(clone(mixed)));
// Consuming or replacing a saved review in a temporary set must not
// resurrect an older pin from the exercise waiting underneath it.
const suspended=clone(mixed);
const beforePause={id:known.id,from:later};
round(suspended).pin=beforePause;
round(suspended).paused.pin=beforePause;
assert.equal(W.submit(suspended,known,"practice",known.term,later).accepted,true);
R.mark(suspended,getLater().task,day(0),true,known.term);
assert.equal(round(suspended).pin,undefined);
const consumed=clone(suspended);
R.command(consumed,day(0),"resume",null,later);
assert.equal(round(consumed).pin,undefined);
assert.equal(consumed.wordDraft.text,"wat");
assert.ok(R.valid(consumed));
assert.equal(R.pin(suspended,day(0),known.id,later),true);
const replacedPin=clone(round(suspended).pin);
assert.ok(replacedPin.from>later);
R.command(suspended,day(0),"resume",null,later);
assert.deepEqual(round(suspended).pin,replacedPin);
assert.ok(R.valid(suspended));
const midnight=clone(mixed);
const priorDraft=clone(round(midnight).pausedDraft);
assert.ok(from(midnight,1).review && from(midnight,1).resume);
answer(midnight,"solo",1);
op(midnight,"resume",1);
assert.deepEqual(midnight.wordDraft,priorDraft);
assert.equal(from(midnight,1).task.entry.id,priorDraft.id);
assert.equal(from(midnight,1).task.prefix,"w");
assert.ok(R.valid(midnight));
assert.equal(mixed.wordDraft,null);
const activeReview=getLater().task;
assert.ok(W.submit(mixed,known,"practice",known.term,later).accepted);
R.mark(mixed,activeReview,day(0),true,known.term);
assert.ok(getLater().resume && getLater().result);
assert.equal(R.invitation(mixed,day(0),later).op,"resume");
const lateVisit=clone(mixed);
const dueWeek=from(lateVisit,8);
assert.equal(dueWeek.rows.length,0);
assert.equal(dueWeek.task.mode,"check");
assert.equal(dueWeek.task.entry.id,first[0].id);
assert.ok(!dueWeek.result && dueWeek.review && dueWeek.resume);
assert.ok(!dueWeek.task.studying && !dueWeek.task.canPick && !dueWeek.task.assisted);
answer(lateVisit,"solo",8);
assert.equal(from(lateVisit,8).task.mode,"check");
assert.equal(from(lateVisit,8).task.entry.id,known.id);
answer(lateVisit,"solo",8);
assert.ok(from(lateVisit,8).result);
op(lateVisit,"resume",8);
assert.equal(lateVisit.wordDraft.text,"wat");
assert.equal(from(lateVisit,8).task.prefix,"w");
assert.ok(R.valid(lateVisit));
R.command(mixed,day(0),"resume",null,later);
assert.equal(getLater().task.entry.id,partial.entry.id);
assert.equal(getLater().task.prefix,"w");
assert.equal(getLater().task.assisted,true);
assert.equal(mixed.wordDraft.text,"wat");
assert.equal(getLater().rows.length,1);
assert.ok(R.valid(mixed));
// A stale review link must not wipe the current round or leave an empty screen.
const noDue=create();
hint(noDue);
const savedChoices=clone(noDue);
op(noDue,"review");
assert.deepEqual(noDue,savedChoices);
assert.equal(from(noDue).task.assisted,true);
const answeredAll=create();
for(let i=0;i<5;i++)answer(answeredAll,"solo");
assert.equal(R.invitation(answeredAll,day(0),START).op,"more");
// The regular home button starts with a due item, then leaves space
// for a new one. Explicit review remains review-only, all five questions.
for(const when of [1,7]){
  const card=R.invitation(answeredAll,day(when),time(when));
  assert.equal(card.op,"open");
  assert.ok(card.title.includes("새 단어"));
  const returning=clone(answeredAll),focused=clone(answeredAll);
  const expected=when===7?"check":"practice";
  assert.equal(from(returning,when).task.mode,expected);
  op(focused,"review",when);
  for(let i=0;i<5;i++){
    assert.equal(from(focused,when).task.mode,expected);
    answer(focused,"solo",when);
  }
  assert.ok(from(focused,when).review && from(focused,when).result);
  assert.equal(focused.wordMemory.records.length,5);
  for(let i=0;i<5;i++)answer(returning,"solo",when);
  assert.ok(from(returning,when).result);
  assert.ok(returning.wordMemory.records.length>5);
}
// Even after three fast rounds, failed words do not take over the next game.
const fast=create(), rapid=[];
for(let i=0;i<3;i++){
  rapid.push(...Array.from({length:5},()=>answer(fast,"wrong").id));
  if(i<2)op(fast,"more");
}
assert.equal(new Set(rapid).size,15);
assert.ok(from(fast,1).task.returning);
assert.ok(R.invitation(fast,day(1),time(1)).cta.includes("5개"));
// Validate every eligible deck at both ends and verify full coverage of the
// recognition choices without contaminating scheduling metadata.
let words=0,english=0;
for(const e of deck){
  if(e.lang==="ko" && !e.level)continue;
  const q=create(e.lang,e.level);
  const group=deck.filter(x=>e.lang===x.lang && e.level===x.level);
  const prev=group.slice(0,group.indexOf(e));
  // Last few fresh terms may not have two safe distractors left.
  for(const other of prev){
    W.teach(q,other.id,START-DAY);
    W.submit(q,other,"practice",other.term,START);
  }
  const t=from(q).task;
  assert.equal(t.entry.id,e.id);
  assert.equal(t.mode,"learn");
  assert.equal(t.prompt,e.gap);
  assert.notEqual(t.prompt,e.probe);
  if(t.canPick){
    const old=JSON.stringify(q.wordMemory);
    hint(q);
    const shown=from(q).task;
    assert.equal(shown.offers.length,3);
    assert.equal(new Set(shown.offers).size,3);
    assert.equal(shown.offers.filter(x=>W.matches(e,x)).length,1);
    assert.ok(shown.offers.every(x=>group.some(y=>y.term===x)));
    assert.equal(JSON.stringify(q.wordMemory),old);
  }
  if(e.lang==="en"){
    english++;
    assert.ok(window.Spelling.ipa(e.term,"en",true,e.meaning).includes("us-ipa"),e.term);
  }
  words++;
}
assert.equal(words,628);
assert.equal(english,300);
for(const change of [
  r=>r.day="2026-02-30", r=>r.day="2026-13-01",
  r=>r.heard=true, r=>r.heard="yes", r=>r.seed=-1, r=>r.picking="yes", r=>r.rest.push("unknown"),
  r=>r.rows[0].id="deck-ja-n1-01",r=>r.rows[0].again="solo",
  r=>r.rows[2].first="almost",r=>r.rows[1]=r.rows[0],
  r=>r.phase="again",r=>r.phase="play",r=>r.number=0,
  r=>r.help=r.rows[0].id, r=>r.carry=Array(4).fill(r.rows[1].id)
]){
  const q=clone(afterRetry);change(round(q));
  assert.equal(R.valid(q),false,String(change));
}
assert.ok(R.valid({}));
console.log("WORD_ROUND_OK",words,"terms, typed and assisted, retry/stop, changed cues, return, deferred checks, tier isolation, imports");

// Simulate one set per visit. A learner who misses every fourth answer
// used to stay at 28 different words for months, even in the 80-word N1 deck.
// Each tier is independent. A first delayed check is a new prompt, not a win.
{
  let completed=0,delayed=0,attempts=0;
  const tiers=new Set(deck.filter(e=>R.entry(e.id)).map(e=>e.lang+e.level));
  for(const key of tiers){
    const q=create(key.slice(0,2),Number(key.slice(2)));
    const total=deck.filter(e=>R.entry(e.id) && e.lang+e.level===key).length;
    const known=new Set(),probes=new Set();
    for(let d=0;d<total+30 && probes.size<total;d++){
      const launch=R.invitation(q,day(d),time(d));
      if(launch?.op==="review")R.command(q,day(d),"review",null,time(d));
      const started=known.size, batch=new Set();
      let set=from(q,d);
      while(set.task){
        const t=set.task, id=t.entry.id;
        assert.equal(t.entry.lang+t.entry.level,key);
        assert.ok(batch.size<5 && !batch.has(id),id+" repeated in a set");
        batch.add(id);
        if(t.mode==="learn"){
          assert.ok(!known.has(id) && !set.review,id);
          known.add(id);
        }
        if(t.mode==="check"){
          assert.ok(known.has(id) && !t.canPick && !t.heard && !t.studying,id);
          assert.equal(t.prompt,t.entry.probe);
          assert.ok(t.lagMs>=7*DAY);
          probes.add(id);
        }
        answer(q,(++attempts%4===0)?"wrong":"solo",d);
        set=from(q,d);
      }
      if(started<total)assert.ok(known.size>started,key+" stalled on "+d);
    }
    assert.equal(known.size,total,key);
    assert.equal(probes.size,total,key);
    completed+=known.size;
    delayed+=probes.size;
  }
  assert.equal(completed,628);
  console.log("WORD_TIMELINE_OK",tiers.size,"tiers,",completed,"introduced,",delayed,"delayed checks,",attempts,"answers");
}

// Leaving after one or two answers must not reset the mix each morning.
// Reload the saved profile between visits without finishing the round.
{
  for(const [key,quota,gap,missEvery] of [["ja4",2,1,4],["ko1",1,1,4],["en0",2,8,1]]){
    let q=create(key.slice(0,2),Number(key.slice(2)));
    const total=deck.filter(e=>R.entry(e.id) && e.lang+e.level===key).length;
    const seen=new Set(),checked=new Set();
    let reviews=0, attempts=0, longest=0,visits=0;
    while(checked.size<total && visits<total*6+15){
      const d=visits++*gap;
      if(R.invitation(q,day(d),time(d))?.op==="review")op(q,"review",d);
      let state=from(q,d);
      for(let i=0;i<quota && state.task;i++){
        const t=state.task;
        if(t.mode==="learn"){
          assert.ok(!state.review && !seen.has(t.entry.id));
          seen.add(t.entry.id);
          reviews=0;
        }else{
          assert.ok(seen.has(t.entry.id));
          if(seen.size<total){
            longest=Math.max(longest,++reviews);
            assert.ok(reviews<=4,key+" only reviews after "+seen.size+" words, visit "+visits);
          }
          if(t.mode==="check"){
            assert.ok(t.lagMs>=7*DAY && !t.assisted && !t.canPick);
            checked.add(t.entry.id);
          }
        }
        answer(q,(++attempts%missEvery===0)?"wrong":"solo",d);
        state=from(q,d);
      }
      q=clone(q);
    }
    assert.equal(seen.size,total,key);
    assert.equal(checked.size,total,key);
    console.log("SHORT_VISITS_OK",key,"per visit",quota,"visits",visits,"introduced",seen.size,
      "checked",checked.size,"longest review run with fresh words",longest);
  }
}

{
  // Four real answers in the same tier count across days, regardless of
  // extra card views and activity in other languages. A pin still comes first.
  const q=create();
  for(let i=0;i<4;i++)answer(q,"solo");
  for(const d of [7,8]){
    if(d===8)op(q,"review",d);
    for(let i=0;i<2;i++){
      assert.equal(from(q,d).task.mode,"check");
      answer(q,d===7?"solo":"wrong",d);
    }
  }
  assert.ok(from(q,8).result);
  const id=round(q).rows[1].id;
  const saved=clone(q);
  assert.equal(R.pin(saved,day(8),id,time(8)),true);
  assert.equal(from(saved,9).task.entry.id,id);
  assert.equal(from(saved,9).task.pinned,true);
  const earlier=clone(q);
  op(earlier,"review",9);
  assert.ok(from(earlier,9).review);
  assert.equal(from(earlier,9).task.mode,"practice");
  const oldDraft=clone(q);
  const practiceId=from(earlier,9).task.entry.id;
  oldDraft.wordDraft={id:practiceId,mode:"practice",text:"b"};
  assert.equal(from(oldDraft,9).task.mode,"practice");
  assert.equal(from(oldDraft,9).task.entry.id,practiceId);
  W.teach(q,"deck-ja-n5-01",time(8),true);
  W.noteExposure(q,id,time(8));
  const next=from(q,9).task;
  assert.equal(next.mode,"learn");
  assert.equal(next.entry.term,"apple");
  assert.equal(R.invitation(q,day(9),time(9)).note,"이번엔 새 단어부터");
  const split=clone(q);
  W.teach(split,"deck-en-apple",time(8),true);
  assert.notEqual(from(split,9).task.mode,"learn");
}
