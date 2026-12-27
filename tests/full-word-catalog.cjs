const assert=require("node:assert/strict");
global.window={MALSSI_COURSES:[]};
for(const name of ["words","word-deck","core-en","core-ja","word-lexicon","word-memory"])
  require("../site/"+name+".js");
const words=window.MALSSI_WORDS, core=words.filter(e=>e.type!=="dictionary");
assert.equal(core.length,580);
assert.equal(words.length,core.length+window.MALSSI_LEXICON.length);
assert.equal(new Set(words.map(e=>e.id)).size,words.length);
const normalize=s=>s.normalize("NFKC").trim().toLowerCase();
assert.equal(new Set(words.map(e=>e.lang+"|"+normalize(e.term))).size,words.length,"A term belongs to only one collection per language");
for(const lang of ["en","ja"]) {
  const group=core.filter(e=>e.lang===lang);
  assert.equal(group.length,lang==="en"?300:280);
  const gaps=new Set(),probes=new Set();
  for(const e of group) {
    assert.equal((e.gap.match(/___/g)||[]).length,1,e.id);
    assert.equal((e.probe.match(/___/g)||[]).length,1,e.id);
    assert.equal(e.example,e.gap.replace("___",e.term),e.id);
    assert.notEqual(normalize(e.gap),normalize(e.probe),e.id);
    assert.ok(e.meaning && e.translation && /[가-힣]/.test(e.translation),e.id);
    assert.match(e.probeTranslation,/[가-힣]/u,e.id+" needs its own Korean translation");
    assert.doesNotMatch(e.probeTranslation,/___|undefined|null/,e.id);
    assert.notEqual(normalize(e.translation),normalize(e.probeTranslation),e.id+" check and teaching sentences differ");
    if(lang==="ja") assert.match(e.reading,/^[\p{Script=Hiragana}ー]+$/u,e.id);
    assert.ok(!gaps.has(normalize(e.gap)) && !probes.has(normalize(e.probe)),e.id);
    gaps.add(normalize(e.gap));probes.add(normalize(e.probe));
    const escaped=e.term.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    const term=new RegExp(lang==="en"?"\\b"+escaped+"\\b":escaped,"i");
    assert.ok(!term.test(e.gap)&&!term.test(e.probe),e.id+" answer already in context");
  }
  const levels=lang==="en"?6:5;
  for(let level=0;level<levels;level++) {
    assert.equal(group.filter(e=>e.level===level).length,lang==="en"?50:level>=3?80:40);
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
// Preserve every previously shipped Japanese core ID, reading, sense and context.
const crypto=require("node:crypto");
const originalJapanese=core.filter(e=>e.id.startsWith("core-ja-")&&Number(e.id.match(/-(\d+)$/)[1])<=(e.level>=3?30:20));
assert.equal(crypto.createHash("sha256").update(JSON.stringify(originalJapanese)).digest("hex"),"77e41e2e1e28a6fcb7bc82e312c121813a5c910a9ae679902bc678f5341ce711");
const advanced=core.filter(e=>e.id.startsWith("core-ja-")&&e.level>=3&&Number(e.id.match(/-(\d+)$/)[1])>30);
assert.equal(advanced.length,60);
const katakana=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
for(const word of advanced) {
  assert.ok(window.WordMemory.matches(word,word.term),word.id+" dictionary form accepted");
  assert.ok(window.WordMemory.matches(word,word.reading),word.id+" kana accepted");
  assert.ok(window.WordMemory.matches(word,katakana(word.reading)),word.id+" katakana input accepted");
  assert.equal(window.WordMemory.matches(word,word.reading.slice(0,-1)),false,word.id+" incomplete reading rejected");
  assert.ok(/[가-힣]/.test(word.probeTranslation),word.id+" separate recall translation");
  assert.notEqual(word.translation,word.probeTranslation,word.id+" two different contexts");
}
// Full completed sentences independently anchor dictionary forms and complements.
const anchors={
  "引き受ける":["この仕事を引き受ける前に、作業量と期限を確認した。","今の人数では、新しい注文を引き受けるのは難しい。"],
  "追いつく":["前を歩く友達に追いつくため、少し足を速めた。","技術の変化に追いつくには、仕事を始めてからも学び続ける必要がある。"],
  "思い込む":["相手も当然知っていると思い込むと、説明が足りなくなりやすい。","一度失敗しただけで、自分には向いていないと思い込む必要はない。"],
  "振り込む":["指定の口座に代金を振り込む前に、名義と金額を確認してください。","家賃を毎月振り込むのが面倒なので、自動引き落としに変えた。"],
  "貫く":["反対があっても当初の方針を貫くべきか、改めて考えた。","自分の信念を貫くことと、他人の話を聞かないことは同じではない。"],
  "ままならない":["育児と仕事が重なり、十分な睡眠もままならない日が続いた。","予算が足りず、古い設備の点検すらままならないのが現状だ。"]
};
for(const [term,[learning,recall]] of Object.entries(anchors)) {
  const word=advanced.find(e=>e.term===term);
  assert.equal(word.example,learning,term+" learning form");
  assert.equal(word.probe.replace("___",word.term),recall,term+" recall form");
}
console.log("FULL_WORD_CATALOG_OK",core.length,"sentence-based words with",core.length*2,"distinct learning/transfer slots;",window.MALSSI_LEXICON.length,"dictionary entries; Japanese N5..N1: 40,40,40,80,80");
