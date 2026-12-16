"use strict";
const assert=require("node:assert/strict");
global.window=global;
const languages=["ko","en","ja"];
for(const lang of languages){
  for(const prefix of ["graded-","graded-ref-","recall-"]) require("../site/"+prefix+lang);
}
require("../site/graded-practice");
require("../site/scene-play");

(async()=>{
  const counts={};
  const overlap=[{term:"a",meaning:"배"},{term:"b",meaning:"배 한 척"}];
  assert.deepEqual(ScenePlay.reverse(overlap),[]);
  let decks=0, rounds=0;
  for(const lang of languages){
    await GradedVocab.load(lang);
    const names=new Set(), sentences=new Set(), entries=new Map();
    const sets=RecallScenes[lang];
    for(const level of GradedVocab.labels[lang].keys()){
      const deck=GradedVocab.deck(lang,level);
      if(lang==="ko" && !level) continue;
      decks++;
      for(const c of deck) {
        const bands=entries.get(c.term) || [];
        bands.push(c);
        entries.set(c.term,bands);
      }
      for(let offset=0;offset<20;offset+=5){
        const batch=deck.slice(offset,offset+5);
        const scenes=ScenePlay.pairs(lang,batch);
        assert.ok(scenes.length>=2,lang+" "+level+" "+offset);
        const rotation=ScenePlay.rotation(scenes);
        const drawn=new Set();
        // Reopen after the first question. Merely previewing a title must not
        // exhaust that question, even at the end of a cycle.
        for(let n=0;n<scenes.length;n++){
          const [first,second]=rotation.plan();
          assert.ok(second && first!==second && !drawn.has(first));
          if(n<scenes.length-1) assert.ok(!drawn.has(second));
          rotation.show(first);
          drawn.add(first);
          assert.notEqual(rotation.plan()[0],first);
        }
        assert.ok(!ScenePlay.pairs(lang,batch.slice(0,1)).length);
        if(!offset) assert.ok(ScenePlay.pairs(lang,batch.slice(0,2)).length>=4);
        rounds++;
      }
      for(const r of ScenePlay.reverse(deck.slice(-5))){
        assert.equal(r.options.length,2);
        assert.ok(r.options.includes(r.answer));
        assert.notEqual(r.options[0].meaning,r.options[1].meaning);
        assert.ok(!r.sentence);
      }
    }
    for(const [a,b,...items] of sets){
      assert.notEqual(a,b);
      const card=entries.get(a)?.find(c=>entries.get(b)?.some(d=>d.band===c.band));
      assert.ok(card,lang+" "+a+"/"+b+" unpaired");
      assert.deepEqual(new Set(items.map(i=>i[3])),new Set([0,1]),a);
      for(const row of items){
        if(lang==="ja" && row[0]==="기획서 첫 줄") assert.deepEqual(row.slice(6),[1]);
        else assert.equal(row.length,6,a);
        const [title,cue,sentence,index,after,why]=row;
        assert.ok(!names.has(title) && title.length<=12,title);
        assert.ok(!sentences.has(sentence),sentence);
        names.add(title); sentences.add(sentence);
        for(const text of [title,cue,sentence,after,why]) assert.ok(text.trim() && !/[<>]/.test(text),title);
        assert.equal(sentence.split("＿").length,2,sentence);
        const word=[a,b][index];
        const result=ScenePlay.fill({sentence,answer:{term:word}},lang);
        assert.equal(result.text.includes("＿"),false);
        assert.ok(result.text.toLowerCase().includes(word.toLowerCase()));
        if(lang==="en" && !result.before) assert.match(result.text,/^[A-Z]/);
      }
    }
    counts[lang]=names.size;
  }
  console.log("SCENE_CATALOG_OK",counts,decks,"decks",rounds,"five-word batches");
})().catch(e=>{console.error(e);process.exitCode=1;});
