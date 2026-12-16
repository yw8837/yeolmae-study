"use strict";
// Listed Korean senses must not make two English answer choices defensible.
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
global.window=global;
require("../site/graded-en");
require("../site/graded-ref-en");
require("../site/graded-practice");
require("../site/graded-view");
require("../site/recall-en");
require("../site/scene-play");

const senses=entry=>entry.meaning.normalize("NFKC").split(/[,;·/\n]+/u)
  .map(value=>value.trim().replace(/\s+/gu," ")).filter(Boolean);
function disjoint(options) {
  const seen=new Set();
  for(const entry of options) for(const sense of new Set(senses(entry))) {
    assert.ok(!seen.has(sense),options.map(e=>e.term+": "+e.meaning).join(" / "));
    seen.add(sense);
  }
}

async function main() {
  const api=GradedVocab;
  await api.load("en");
  const fixtures=[
    ["say","speak",["speak","you","I","say"]],
    ["photo","picture",["picture","twelve","eleven","photo"]],
    ["include","contain",["contain","suggestion","advice","include"]],
  ];
  for(const [left,right,golden] of fixtures) {
    const first=api.getEntry("en/"+left),second=api.getEntry("en/"+right);
    const rows=api.deck("en",Number(first.band.slice(2)));
    assert.equal(first.band,second.band);
    const queue=[first,second,...rows.filter(e=>![left,right].includes(e.term)).slice(0,3)].map(e=>e.id);
    const profile={gradedVocab:{cards:{}}};
    const saved=JSON.stringify(profile);
    // An already issued seed retains its exact pre-change ordering, including
    // its old ambiguity, rather than silently changing a submitted selection.
    const legacy={format:2,queue,size:5,pos:0,seed:42};
    assert.deepEqual(api.choices(profile,"en",legacy,first,"term").map(e=>e.term),golden);
    for(const target of [first,second]) for(const mode of ["term","meaning","context"])
      for(let seed=0;seed<64;seed++) {
        const round={...legacy,choiceVersion:1,seed};
        const result=api.choices(profile,"en",round,target,mode);
        assert.equal(result.length,4,left+" / "+right+" / "+mode);
        assert.ok(result.includes(target));
        assert.ok(!result.includes(target===first?second:first));
        assert.ok(result.every(entry=>queue.includes(entry.id)),"Do not invent an untaught distractor");
        disjoint(result);
        const restored=JSON.parse(JSON.stringify(round));
        assert.deepEqual(api.choices(profile,"en",restored,target,mode),result,"Reload preserves new choices");
      }
    assert.equal(JSON.stringify(profile),saved,"Generating choices never writes learning records");
  }
  // Walk real first-time batches with only earlier words available as fallback.
  // Coverage includes every core/extension level, short tails and 16 seeds.
  let checked=0;
  for(let level=0;level<api.labels.en.length;level++) {
    const deck=api.deck("en",level),profile={gradedVocab:{cards:{}}};
    for(let offset=0;offset<deck.length;offset+=5) {
      const batch=deck.slice(offset,offset+5),queue=batch.map(e=>e.id);
      for(let pos=0;pos<batch.length;pos++) for(let seed=0;seed<16;seed++) {
        const legacy={format:2,queue,size:queue.length,pos,seed};
        const old=api.choices(profile,"en",legacy,batch[pos],"term");
        const current=api.choices(profile,"en",{...legacy,choiceVersion:1},batch[pos],"term");
        assert.equal(current.length,old.length,`en${level} batch ${offset}, question ${pos}, seed ${seed}`);
        disjoint(current);checked++;
      }
      for(const entry of batch) profile.gradedVocab.cards[entry.id]=[1,1800000000000];
    }
  }
  // Run the actual review, not just the example generator. Every core word
  // should fit one blank, including compounds and short function words.
  const now=1800000000000;
  let contexts=0;
  for(let level=0;level<api.coreLevels.en;level++) {
    const learner={};
    api.select(learner,"en",level);
    const deck=api.deck("en",level);
    for(const entry of deck) learner.gradedVocab.cards[entry.id]=[2,now];
    for(let i=0;i<deck.length;i+=5) {
      api.start(learner,"en",now,true);
      const run=api.current(learner,"en");
      while(run.phase==="ask") {
        const e=api.entryFor(run);
        assert.equal(api.modeFor(learner,"en",run,e),"context",e.term);
        const clue=api.cloze(e,"en");
        assert.equal(clue.split("＿＿").length,2,e.term);
        if(e.term.length>=3) assert.ok(!clue.toLowerCase().includes(e.term.toLowerCase()),clue);
        assert.equal(api.contextCue(e),e.translation);
        const options=api.choices(learner,"en",run,e,"context");
        assert.ok(options.includes(e) && options.length>=2,e.term);
        disjoint(options);
        assert.equal(api.assess(learner,"en",e.id,false,now).correct,true,e.term);
        api.advance(learner,"en");
        contexts++;
      }
      assert.equal(run.phase,"done");
    }
  }
  assert.equal(contexts,1457);
  for(const [term,cue] of [["your","네 이름"],["get","편지를 받"],["leave of absence","휴직"],
      ["contract","납품"],["agreement","합의"]]) {
    assert.ok(api.contextCue(api.getEntry("en/"+term)).includes(cue),term);
  }
  // Restoring just two interchangeable words must never leave one
  // self-answering button. Typing and skipping remain possible on retries.
  window.Harvest={fruit:()=>""};
  const blank=()=>"";
  for(const box of [0,1,2]) {
    const sparse={gradedVocab:{version:1,levels:{en:0},runs:{},cards:{"en/say":[box,0],"en/speak":[box,0]}}};
    assert.ok(api.valid(sparse.gradedVocab));
    api.start(sparse,"en",now,true);
    const r=api.current(sparse,"en");
    for(const answer of ["","speak","say"]) {
      const e=api.entryFor(r);
      api.setWriting(sparse,"en",false);
      const html=renderGradedVocab({profile:sparse,studyLang:"en"},{esc:String,go:blank,icon:blank,number:String});
      assert.match(html,/id="graded-input"/);
      assert.match(html,/잘 모르겠어요/);
      assert.doesNotMatch(html,/graded-options|보기에서 고르기|class="graded-sound"/);
      assert.deepEqual(api.visibleWords(sparse,"en"),[]);
      assert.equal(api.speech(sparse,"en"),"");
      assert.equal(api.assess(sparse,"en",e.id,false,now),undefined);
      assert.equal(api.assess(sparse,"en",answer,!!answer,now).correct,!!answer);
      api.advance(sparse,"en");
    }
    assert.equal(r.phase,"done");
    assert.equal(sparse.gradedVocab.cards["en/say"][0],0);
    assert.ok(api.valid(sparse.gradedVocab));
  }
  const profile={};api.select(profile,"en",0);api.start(profile,"en",1800000000000);
  const round=api.current(profile,"en");
  assert.equal(round.choiceVersion,1);
  assert.equal(api.valid(profile.gradedVocab),true);
  const pending=JSON.parse(JSON.stringify(profile));
  api.start(pending,"en",1800000000001);
  assert.deepEqual(pending,profile,"An unfinished round is not migrated on resume");
  round.choiceVersion=2;assert.equal(api.valid(profile.gradedVocab),false);
  delete round.choiceVersion;assert.equal(api.valid(profile.gradedVocab),true,"Old backups remain valid");

  // Punctuation and whitespace may separate whole senses, but a shorter word
  // contained inside a different sense must remain an eligible distractor.
  const fixture={window:{StudyVocabEN:[[
    ["alpha","말하다","","Alpha."],
    ["beta","행동하다 /  말하다 ","","Beta."],
    ["gamma","말","","Gamma."],
    ["delta","그림，사진","","Delta."],
    ["epsilon","사진","","Epsilon."],
  ]]}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../site/graded-practice.js"),"utf8"),fixture);
  const other=fixture.window.GradedVocab;await other.loadCore("en");
  const data=other.deck("en",0),r={format:2,choiceVersion:1,queue:data.map(e=>e.id),size:5,pos:0,seed:7};
  for(const target of [data[0],data[3]]) {
    const options=other.choices({gradedVocab:{cards:{}}},"en",r,target,"term");
    disjoint(options);
    if(target===data[0]) {
      assert.ok(options.some(e=>e.term==="gamma"),"Do not reject mere substring overlap");
      assert.ok(!options.some(e=>e.term==="beta"));
    } else assert.ok(!options.some(e=>e.term==="epsilon"));
  }
  console.log("GRADED_CHOICE_MEANINGS_OK",contexts,"contexts,",checked,"real word/seed pairs; overlapping senses, stable issued choices and backups");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
