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
const {plan,recommend}=win.DrinkCounter;
const hashes=new Set(), used=new Set();
const day=i=>new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
const same=x=>JSON.parse(JSON.stringify(x));
const answer=id=>Math.floor(id/3);

function first(lang,stage,term){
  const words={ko:["물","차","우유"],en:["water","tea","milk"],ja:["水","茶","牛乳"]}[lang];
  const text=term.toLowerCase();
  const list=words.map((v,i)=>[text.indexOf(v),i]).filter(pair=>pair[0]>=0).sort((a,b)=>a[0]-b[0]);
  assert.equal(list.length,stage?2:1,term);
  return list[0][1];
}

for(const lang of ["ko","en","ja"]){
  const rows=win.CounterLines[lang];
  assert.equal(rows.length,30);
  assert.equal(new Set(rows.map(e=>e.term)).size,30);
  assert.equal(recommend({},lang,day(0)).stage,0);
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
        assert.ok(ids.every(id=>!previous.ids.includes(id)));
        const focus=previous.ids.filter((id,j)=>previous.picks[j]!==answer(id)).map(answer);
        if(focus.length)assert.equal(answers[0],focus[0]);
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
assert.equal(used.size,81);
assert.deepEqual(used,new Set(Object.keys(manifest)));
assert.equal(hashes.size,90);
console.log("COUNTER_DECK_OK 81 orders, 9 words, 90 distinct clips, 3 languages × 3 levels × 365 simulated study days");
