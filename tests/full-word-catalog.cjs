const assert=require("node:assert/strict");
global.window={MALSSI_COURSES:[]};
for(const name of ["words","word-deck","core-en","core-ja","word-lexicon","word-memory"])
  require("../site/"+name+".js");
const words=window.MALSSI_WORDS, core=words.filter(e=>e.type!=="dictionary");
assert.equal(core.length,520);
assert.equal(words.length,core.length+window.MALSSI_LEXICON.length);
assert.equal(new Set(words.map(e=>e.id)).size,words.length);
const normalize=s=>s.normalize("NFKC").trim().toLowerCase();
assert.equal(new Set(words.map(e=>e.lang+"|"+normalize(e.term))).size,words.length,"A term belongs to only one collection per language");
for(const lang of ["en","ja"]) {
  const group=core.filter(e=>e.lang===lang);
  assert.equal(group.length,lang==="en"?300:220);
  const gaps=new Set(),probes=new Set();
  for(const e of group) {
    assert.equal((e.gap.match(/___/g)||[]).length,1,e.id);
    assert.equal((e.probe.match(/___/g)||[]).length,1,e.id);
    assert.equal(e.example,e.gap.replace("___",e.term),e.id);
    assert.notEqual(normalize(e.gap),normalize(e.probe),e.id);
    assert.ok(e.meaning && e.translation && /[가-힣]/.test(e.translation),e.id);
    if(lang==="ja") assert.match(e.reading,/^[\p{Script=Hiragana}ー]+$/u,e.id);
    assert.ok(!gaps.has(normalize(e.gap)) && !probes.has(normalize(e.probe)),e.id);
    gaps.add(normalize(e.gap));probes.add(normalize(e.probe));
    const escaped=e.term.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    const term=new RegExp(lang==="en"?"\\b"+escaped+"\\b":escaped,"i");
    assert.ok(!term.test(e.gap)&&!term.test(e.probe),e.id+" answer already in context");
  }
  const levels=lang==="en"?6:5;
  for(let level=0;level<levels;level++) {
    assert.equal(group.filter(e=>e.level===level).length,lang==="en" || level>=3?50:40);
    const now=Date.now(), profile={};
    const prev=group.filter(e=>e.level===level).slice(0,lang==="en"?30:20);
    for(const entry of prev) window.WordMemory.teach(profile,entry.id,now);
    let task;
    for(let turn=0;turn<=prev.length;turn++){
      task=window.WordMemory.next(profile,words,lang,level,now,{extraNew:true});
      if(task.mode==="learn") break;
      window.WordMemory.submit(profile,task.entry,task.mode,task.entry.term,now);
    }
    assert.equal(task.mode,"learn",lang+level);
    assert.ok(!prev.some(e=>e.id===task.entry.id));
    assert.equal(task.entry.type=== "dictionary",false);
    assert.ok(window.WordMemory.matches(task.entry,task.entry.term));
    assert.ok(task.entry.probeTranslation && /[가-힣]/.test(task.entry.probeTranslation));
  }
}
console.log("FULL_WORD_CATALOG_OK",core.length,"sentence-based words with 1040 distinct learning/transfer slots;",window.MALSSI_LEXICON.length,"dictionary entries");
