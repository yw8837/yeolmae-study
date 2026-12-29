"use strict";
// Exercise real menu ordering and audio manifests with no user data.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const {createHash}=require("node:crypto");
const root=path.join(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const data=name=>JSON.parse(read("tools/data/counter-"+name+".json"));
const source=data("lines"), manifest=data("voices").clips;
const win={};
for(const file of ["counter-lines","counter"])vm.runInNewContext(read("site/"+file+".js"),{window:win});
const {plan,recommend,recent}=win.DrinkCounter;
const hashes=new Set(), used=new Set();
const day=i=>new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
const same=x=>JSON.parse(JSON.stringify(x));
const answer=id=>Math.floor(id/3);

function first(lang,stage,term){
  const words={ko:["물","차","우유"],en:["water","tea","milk"],ja:["水","茶","牛乳"]}[lang];
  const text=term.toLowerCase().replace(/\binstead\b/g,"");
  const list=words.map((v,i)=>[text.indexOf(v),i]).filter(pair=>pair[0]>=0).sort((a,b)=>a[0]-b[0]);
  assert.equal(list.length,stage?2:1,term);
  return list[0][1];
}

let transfers=0, shared=0;
for(const lang of ["ko","en","ja"]){
  const rows=win.CounterLines[lang];
  assert.equal(rows.length,30);
  assert.equal(new Set(rows.map(e=>e.term)).size,30);
  assert.equal(recommend({},lang,day(0)).stage,0);
  const high=plan({},lang,2,day(0));
  const twoPeople={counterDays:{[lang+2]:{...high,picks:high.ids.map(answer)}}};
  assert.equal(recommend(twoPeople,lang,day(1)).stage,2);
  assert.equal(win.DrinkCounter.review(twoPeople,lang,day(1)),undefined);
  twoPeople.counterDays[lang+2].picks[0]=-1;
  assert.equal(win.DrinkCounter.review(twoPeople,lang,day(0)),undefined);
  assert.equal(win.DrinkCounter.review(twoPeople,lang,day(1)).stage,2);
  const record=(picks,read=false)=>({day:day(0),ids:[4,0,8],picks,art:0,read});
  for(const row of [record([],true),record([0]),record([0,-1])]){
    const partial={counterDays:{[lang+1]:row}};
    const due=win.DrinkCounter.review(partial,lang,day(0));
    assert.equal(due.stage,1);
    assert.equal(due.position,row.picks.length+1);
    assert.equal(recommend(partial,lang,day(0)).stage,due.stage);
  }
  const sample={counterDays:{[lang+0]:record([2,-1,2]),[lang+1]:record([-1]),[lang+2]:record([],true)}};
  assert.deepEqual(same(recent(sample,lang)),[
    {title:"첫 주문",stage:0,day:day(0),hits:1,heard:2,read:1},
    {title:"주문 변경",stage:1,day:day(0),hits:0,heard:0,read:1}
  ]);
  assert.equal(recent(sample,lang==="en"?"ja":"en").length,0);
  for(let i=0;i<rows.length;i++){
    const row=rows[i], script=source[lang][i];
    assert.equal(row.term,script.term);
    assert.equal(row.term.split(row.cue).length,2);
    const target=i<3?i:answer((i-3)%9);
    const word=rows[target].term;
    assert.ok(row.cue.toLowerCase().includes(word.toLowerCase()),[row.cue,word]);
    assert.ok(lang==="ko" || row.gloss.includes(rows[target].gloss),[row.gloss,rows[target].gloss]);
    if(lang==="ja")assert.match(row.reading,/^[ぁ-ゖァ-ヶー、。]+$/u);
    assert.match(row.sound,/^(?:voices|listen|orders)\/[a-z0-9-]+$/);
    const bytes=fs.readFileSync(path.join(root,"site",row.sound+".mp3"));
    const hash=createHash("sha256").update(bytes).digest("hex");
    assert.ok(!hashes.has(hash),row.sound);
    hashes.add(hash);
    if(script.reuse)assert.equal(row.sound,script.reuse);
    else{
      assert.equal(row.sound,"orders/order-"+script.key);
      const clip=manifest[script.key];
      assert.equal(clip.listening,"checked");
      assert.equal(clip.spoken,row.reading || row.term);
      assert.equal(clip.sha256,hash);
      used.add(script.key);
    }
  }
  for(let stage=0;stage<3;stage++){
    const key=lang+stage, bag=new Set(), counts=new Set(), p={counterDays:{}};
    const choices=rows.slice(3+stage*9,12+stage*9);
    const leads=choices.map(row=>first(lang,stage,row.term));
    for(const [i,row] of choices.entries()){
      assert.equal(row.lead,leads[i]===answer(i));
      if(lang==="ja"){
        assert.equal(row.groups.join(""),row.reading);
        assert.ok(row.groups.every(g=>!/[ぁぃぅぇぉっゃゅょー、。]/u.test(g[0])));
      }
      assert.equal(row.pattern,source[lang][3+stage*9+i].pattern);
      for(const clue of row.signals)assert.ok(row.term.toLowerCase().includes(clue),[key,row.term,clue]);
    }
    const firstSet=plan({},lang,stage,day(0)).ids;
    assert.equal(new Set(firstSet.map(id=>choices[id].pattern)).size,3);
    // Consider every legal unordered set and each possible single miss.
    // A matching construction must demand a different answer when available.
    for(let a=0;a<9;a++)for(let b=a+1;b<9;b++)for(let c=b+1;c<9;c++){
      const ids=[a,b,c],correct=ids.map(answer);
      if(new Set(correct).size<2 || (stage && new Set(ids.map(id=>choices[id].lead)).size<2))continue;
      for(const [j,miss] of ids.entries()){
        const picks=correct.slice();
        picks[j]=(picks[j]+1)%3;
        const previous={day:day(0),ids,art:0,picks,read:false};
        const later=plan({counterDays:{[key]:previous}},lang,stage,day(1)).ids;
        assert.ok(later.every(id=>!ids.includes(id)) && later.some(id=>answer(id)===correct[j]));
        const alternate=id=>!ids.includes(id) && answer(id)!==correct[j] && choices[id].pattern===choices[miss].pattern;
        if(!choices.some((_,id)=>alternate(id)))continue;
        assert.ok(later.some(alternate),[key,ids,miss,later]);
        // The round before yesterday can have the same three ids a naive
        // scheduler would pick. Break that cycle without losing the pattern.
        const visited={...previous,previous:later.slice().reverse()};
        const varied=plan({counterDays:{[key]:visited}},lang,stage,day(1)).ids;
        assert.ok(varied.some(id=>!later.includes(id)) && varied.some(alternate));
        assert.ok(varied.some(id=>answer(id)===correct[j]));
        transfers++;
        const sameCue=id=>alternate(id) && choices[id].signals.some(s=>choices[miss].signals.includes(s));
        if(choices.some((_,id)=>sameCue(id))){
          assert.ok(later.some(sameCue),[key,ids,miss,later]);
          shared++;
        }
      }
    }
    if(stage===1 && lang!=="en"){
      const old={ids:[1,4,7],day:day(0),art:0,picks:[0,1,2],read:false};
      const available=plan({counterDays:{[key]:old}},lang,stage,day(1));
      assert.ok(available.ids.every(id=>!old.ids.includes(id)));
    }
    // Always missing item one used to force the same first answer forever.
    const recurring={counterDays:{}}, firstCups=new Set();
    for(let n=0;n<120;n++){
      const row=plan(recurring,lang,stage,day(n)), picks=row.ids.map(answer);
      firstCups.add(picks[0]);
      picks[0]=(picks[0]+1)%3;
      recurring.counterDays[key]={...row,picks};
    }
    assert.equal(firstCups.size,3,key);
    for(let i=0;i<365;i++){
      const current=plan(p,lang,stage,day(i));
      const ids=same(current.ids), answers=ids.map(answer);
      assert.equal(ids.length,3);
      assert.equal(new Set(ids).size,3);
      assert.ok(new Set(answers).size>1);
      if(stage)assert.equal(new Set(ids.map(id=>leads[id]===answer(id))).size,2,JSON.stringify({lang,stage,ids}));
      for(const id of ids)bag.add(id);
      counts.add(new Set(answers).size);
      const previous=p.counterDays[key];
      if(previous){
        assert.notEqual(previous.art,current.art);
        assert.deepEqual(same(current.previous),same(previous.ids));
        if(previous.previous)assert.ok(ids.some(id=>!previous.previous.includes(id)),[key,i,ids]);
        assert.ok(ids.every(id=>!previous.ids.includes(id)));
        const focus=previous.ids.filter((id,j)=>previous.picks[j]!==answer(id)).map(answer);
        for(const missed of focus)assert.ok(answers.includes(missed),[key,day(i),previous.ids,ids,missed]);
      }
      const picks=answers.map((n,j)=>(i+j)%5===0?-1:(i*j)%4===2?(n+1)%3:n);
      p.counterDays[key]={...current,picks};
      assert.deepEqual(same(plan(p,lang,stage,day(i))),same(p.counterDays[key]));
    }
    assert.equal(bag.size,9);
    assert.equal(counts.size,2,"do not make the third drink mechanically predictable");
  }
}
assert.equal(transfers,1820);
assert.equal(shared,1359);
console.log("COUNTER_TRANSFER_OK",transfers,"eligible changes,",shared,"shared phrases, 9 repeated-miss sequences of 120 days");
assert.equal(used.size,81);
assert.deepEqual(used,new Set(Object.keys(manifest)));
assert.equal(hashes.size,90);
console.log("COUNTER_DECK_OK 81 orders, 9 words, 90 distinct clips, 3 languages × 3 levels × 365 simulated study days");
