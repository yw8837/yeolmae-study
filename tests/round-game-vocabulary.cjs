"use strict";
const assert=require("node:assert/strict");
global.window=global;
for(const lang of ["ko","en","ja"])
  for(const prefix of ["graded-","graded-ref-","recall-"]) require("../site/"+prefix+lang);
require("../site/graded-practice");
require("../site/harvest");
require("../site/scene-play");
require("../site/recall-play");

(async()=>{
  let bands=0, cases=0;
  for(const lang of ["ko","en","ja"]) {
    await GradedVocab.load(lang);
    for(const level of GradedVocab.labels[lang].keys()) {
      const deck=GradedVocab.deck(lang,level), ids=deck.slice(0,12).map(e=>e.id);
      const round={phase:"done",queue:ids.slice(0,5),size:5,pos:5,fresh:[],taught:0};
      const profile={gradedVocab:{levels:{[lang]:level},runs:{[lang+level]:round},
        cards:Object.fromEntries(ids.slice(0,9).reverse().map(id=>[id,[1,1800000000000]]))}};
      const before=JSON.stringify(profile);
      assert.deepEqual(Harvest.practiceIds(profile,lang),ids.slice(0,5),"recent five take priority over older records");
      for(const size of [1,2,4]) {
        const short={...round,queue:[...ids.slice(0,size),ids[0]],size,pos:size+1};
        const allowed=Harvest.practiceIds(profile,lang,short);
        assert.deepEqual(allowed.slice(0,size),ids.slice(0,size));
        assert.equal(allowed.length,5);
        assert.equal(new Set(allowed).size,5,"retry queue cannot duplicate a word");
        assert.ok(allowed.every(id=>profile.gradedVocab.cards[id]),"supplements have learning records");
        const cards=allowed.map(GradedVocab.getEntry);
        for(const scene of [...ScenePlay.pairs(lang,cards),...ScenePlay.reverse(cards)]) {
          assert.ok(scene.options.every(e=>allowed.includes(e.id)));
          assert.ok(allowed.includes(scene.answer.id));
        }
        assert.ok(Harvest.pairs(null,allowed).every(e=>allowed.includes(e.id)));
        cases++;
      }
      assert.equal(JSON.stringify(profile),before,"game selection writes no grade, interval or progress");

      const small={...round,queue:[ids[0]],size:1,pos:1};
      const newProfile={gradedVocab:{levels:{[lang]:level},runs:{[lang+level]:small},cards:{[ids[0]]:[0,0]}}};
      assert.deepEqual(Harvest.practiceIds(newProfile,lang),[ids[0]],"a single learned word stays a single word");
      assert.equal(Harvest.pairs(null,Harvest.practiceIds(newProfile,lang)).length,1);
      newProfile.gradedVocab.cards["invalid/unknown"]=[1,0];
      const other=GradedVocab.deck(lang,(level+1)%GradedVocab.labels[lang].length)[0];
      newProfile.gradedVocab.cards[other.id]=[1,0];
      assert.deepEqual(Harvest.practiceIds(newProfile,lang),[ids[0]],"unknown and other-band records cannot fill a board");
      const flash={source:"flash",phase:"done",queue:[ids[4],other.id],size:2};
      assert.deepEqual(Harvest.practiceIds(newProfile,lang,flash),flash.queue,
        "completed flash cards keep their independent level and exact queue");
      assert.deepEqual(Harvest.practiceIds(newProfile,lang,{...flash,phase:"ask"}),[],
        "unfinished flash queues cannot supply games");
      const teaching={...round,phase:"teach",fresh:ids.slice(0,5),taught:1};
      assert.deepEqual(Harvest.practiceIds(profile,lang,teaching),ids.slice(0,2),"early games contain only displayed cards");
      assert.ok(!Harvest.practiceIds(newProfile,lang,{...teaching,phase:"ask",pos:0}).includes(ids[4]),
        "unanswered fresh queue entries are not automatically learned");
      // RecallPlay independently intersects callers' ids with the whitelist.
      let sceneCards;
      const originalScene=ScenePlay;
      global.ScenePlay={create:options=>{sceneCards=options.cards;}};
      global.document={createElement:()=>({setAttribute(){},addEventListener(){}})};
      const launch={remove(){throw Error("known words unexpectedly removed");}};
      RecallPlay.bind({querySelector:()=>launch},{studyLang:lang,profile},{
        ids:[...ids,ids[0]],esc:String,icon:()=>"",speak:()=>{}});
      assert.deepEqual(sceneCards.map(e=>e.id),ids.slice(0,5));
      global.ScenePlay=originalScene;
      bands++;
    }
  }
  assert.equal(bands,33);
  console.log("ROUND_GAME_VOCABULARY_OK",bands,"bands",cases,"short rounds; recent-first, learned-only, no writes");
})().catch(error=>{console.error(error);process.exitCode=1;});
