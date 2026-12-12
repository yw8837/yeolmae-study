const assert=require("node:assert/strict");
global.window=global;
for(const lang of ["ko","en","ja"]) for(const prefix of ["","ref-"]) require("../site/graded-"+prefix+lang);
require("../site/graded-practice");
const api=window.GradedVocab;
const day=86400000, startTime=1800000000000;

async function main() {
  const counts={}, unique={};
  for(const lang of ["ko","en","ja"]) {
    await api.load(lang);
    const profile={};
    counts[lang]=[]; unique[lang]=new Set();
    for(const [level,name] of api.labels[lang].entries()) {
      api.select(profile,lang,level);
      const {total}=api.summary(profile,lang,level,startTime);
      assert.ok(total>=50,name+" needs a usable curriculum");
      counts[lang].push(total);
      api.start(profile,lang,startTime);
      const r=api.current(profile,lang);
      assert.equal(r.fresh.length,5,name);
      for(let i=0;i<5;i++){
        const e=api.entryFor(r);
        assert.ok(e.meaning.trim() && e.term.trim());
        if(lang==="ja")assert.ok(e.reading,e.term);
        api.advance(profile,lang);
      }
      const first=r.queue[0];
      for(let i=0;i<5;i++){
        assert.equal(r.phase,"ask");
        const e=api.entryFor(r), mode=api.modeFor(profile,lang,r,e);
        const choices=api.choices(profile,lang,r,e,mode);
        assert.equal(choices.length,4,name);
        assert.equal(new Set(choices.map(item=>api.optionValue(item,mode))).size,4);
        const answer=i===0?"":e.id;
        assert.equal(api.assess(profile,lang,answer,false,startTime).correct,i!==0);
        assert.equal(api.assess(profile,lang,answer,false,startTime),undefined,"do not grade twice");
        assert.equal(api.valid(JSON.parse(JSON.stringify(profile.gradedVocab))),true);
        api.advance(profile,lang);
      }
      assert.equal(r.queue.length,6);
      assert.equal(api.entryFor(r).id,first);
      assert.deepEqual(api.assess(profile,lang,first,false,startTime),{first:false,correct:true});
      assert.equal(api.advance(profile,lang),true);
      assert.equal(r.phase,"done");
      assert.equal(profile.gradedVocab.cards[first][0],0,"same-round retry must not promote");
      assert.equal(api.valid(profile.gradedVocab),true);
      assert.equal(api.summary(profile,lang,level,startTime+day-1).due,0);
      assert.equal(api.summary(profile,lang,level,startTime+day).due,5);
      const copy=structuredClone(profile);
      api.start(copy,lang,startTime+day);
      assert.equal(api.current(copy,lang).fresh.length,0,"due first");
      assert.equal(api.current(copy,lang).phase,"ask","review from memory");
      assert.ok(api.current(copy,lang).queue.includes(first));
      const retry=api.current(copy,lang), target=api.entryFor(retry);
      if (api.modeFor(copy,lang,retry,target)==="term") {
        assert.deepEqual(api.visibleWords(copy,lang),[],"typed review keeps target hidden");
        api.setWriting(copy,lang,false);
        assert.ok(api.visibleWords(copy,lang).some(e=>e.id===target.id),"opening choices exposes the target");
      }
      api.start(profile,lang,startTime+1);
      assert.ok(api.current(profile,lang).queue.every(id=>!r.queue.includes(id)));
    }
    const dataset=global["StudyVocab"+lang.toUpperCase()].flat().concat(global["StudyRef"+lang.toUpperCase()].flat());
    for(const [term] of dataset) unique[lang].add(term.normalize("NFKC").toLowerCase());
  }
  assert.equal(api.cloze({term:"art",example:"They signed the charter."},"en"),"");
  assert.equal(api.cloze({term:"apple",example:"I bought an apple."},"en"),"I bought an ＿＿.");
  assert.equal(api.cloze({term:"국",example:"한국에 갔어요."},"ko"),"");
  assert.equal(api.valid({version:1,levels:{},runs:{},cards:{garbage:[1,2]}}),false);
  const child={};
  api.start(child,"ko",startTime);
  const round=api.current(child,"ko");
  for(let i=0;i<round.fresh.length;i++) api.advance(child,"ko");
  api.pictureHint(child,"ko");
  assert.equal(api.assess(child,"ko",round.queue[0],false,startTime).correct,false);
  assert.equal(child.gradedVocab.cards[round.queue[0]][0],0,"picture hint is guided practice");
  console.log("GRADED_VOCAB_OK", JSON.stringify({counts,unique:Object.fromEntries(Object.entries(unique).map(([k,v])=>[k,v.size]))}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
