// Exercise every playable word in every applicable recall mode. No remote data.
"use strict";
const assert=require("node:assert/strict");
global.window=global;
for (const lang of ["ko","en","ja"]) {
  require("../site/graded-"+lang);
  require("../site/graded-ref-"+lang);
}
require("../site/graded-practice");
const api=GradedVocab;
async function run() {
  let entries=0, checked=0, taughtOnly=0;
  const modes={};
  for(const lang of ["ko","en","ja"]) {
    await api.load(lang);
    const seen=new Set();
    for(const source of ["StudyVocab","StudyRef"]) {
      const prefix=lang==="ko" && source==="StudyRef"?"learn-ko":lang;
      for(const [term] of window[source+lang.toUpperCase()].flat()) {
        const id=prefix+"/"+term, entry=api.getEntry(id);
        if(!entry || seen.has(id)) continue;
        seen.add(id);
        assert.ok(entry.term.trim() && entry.meaning.trim(),id);
        if(lang==="ja") assert.ok(entry.reading?.trim(),id);
        const level=Number(entry.band.slice(lang.length));
        const deck=api.deck(lang,level), size=entry.band==="ko0"?3:5;
        const start=Math.floor(deck.indexOf(entry)/size)*size;
        const batch=deck.slice(start,start+size).map(x=>x.id);
        const known=Object.fromEntries(deck.slice(Math.max(0,start-12),start).map(x=>[x.id,[1,1]]));
        const tested=new Set();
        for(const box of [0,1,2,3]) {
          const round={phase:"ask",pos:0,size:1,seed:entries,queue:[id],missed:[],errors:{}};
          const p={gradedVocab:{levels:{[lang]:level},runs:{[entry.band]:round},cards:{[id]:[box,0]}}};
          const mode=api.modeFor(p,lang,round,entry);
          if(tested.has(mode)) continue;
          tested.add(mode);
          const options=api.choices(p,lang,round,entry,mode);
          assert.equal(options.length,4,id);
          const labels=options.map(x=>api.optionValue(x,mode));
          assert.ok(labels.every(s=>s?.trim()),id);
          assert.equal(new Set(labels).size,4,id);
          assert.equal(options.filter(x=>x.id===id).length,1,id);
          const current={...round,format:2,queue:batch,pos:batch.indexOf(id),size:batch.length};
          const taught=api.choices({gradedVocab:{cards:known}},lang,current,entry,mode);
          assert.ok(taught.length>=2 && taught.length<=4,id);
          assert.ok(taught.every(x=>batch.includes(x.id) || known[x.id]),id);
          assert.equal(new Set(taught.map(x=>api.optionValue(x,mode))).size,taught.length,id);
          assert.equal(taught.filter(x=>x.id===id).length,1,id);
          taughtOnly++;
          const typed=!["meaning","picture"].includes(mode);
          const answer=typed?api.optionValue(entry,mode):id;
          assert.equal(api.assess(p,lang,answer,typed,100).correct,true,id);
          assert.equal(api.assess(p,lang,answer,typed,100),undefined,id);
          modes[mode]=(modes[mode]||0)+1;
          checked++;
        }
        entries++;
      }
    }
    const total=api.labels[lang].reduce((n,_,level)=>n+api.summary({},lang,level).total,0);
    assert.equal(seen.size,total,lang+" coverage");
  }
  console.log("CATALOG_RECALL_OK",JSON.stringify({entries,checked,taughtOnly,modes}));
}
run().catch(error=>{console.error(error);process.exitCode=1;});
