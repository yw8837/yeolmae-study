// Dictionary enrollment, registered aliases, delayed recall, import, and scale.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {performance}=require('node:perf_hooks');
const root=path.resolve(__dirname,'..'),context={window:{MALSSI_COURSES:[]}};
vm.createContext(context);
const loadStart=performance.now();
for(const name of ['words.js','word-deck.js','core-en.js','core-ja.js','word-lexicon.js','word-memory.js'])
  vm.runInContext(fs.readFileSync(path.join(root,'site',name),'utf8'),context,{filename:name});
const loadMs=performance.now()-loadStart,W=context.window.WordMemory,entries=context.window.MALSSI_WORDS;
const lexicon=context.window.MALSSI_LEXICON,DAY=86400000,WEEK=7*DAY,START=Date.UTC(2026,10,28,9);
assert.equal(entries.length-lexicon.length,500,'Original280 plus new220 authored context entries');
assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
assert.equal(new Set(entries.map(e=>e.lang+'|'+e.term.normalize('NFKC'))).size,entries.length);
for(const lang of ['en','ja']) {
  const level=lang==='en'?6:5;
  assert.equal(W.next({},entries,lang,level,START),null,'Dictionary order never becomes a teaching progression');
  assert.equal(W.next({},entries,lang,level,START,{extraNew:true}),null);
  const entry=lexicon.find(e=>e.lang===lang&&e.answers.length>1);
  const profile={cards:{legacy:{streak:3}},xp:42};
  W.teach(profile,entry.id,START);
  assert.equal(profile.wordMemory.records[0].baseline,undefined,'Opening a search result cannot invent blind baseline');
  assert.equal(W.stats(profile,entries,lang,START).dictionarySeen,1);
  assert.equal(W.stats(profile,entries,lang,START).sentenceSeen,0);
  assert.equal(W.submit(profile,entry,'practice',entry.term,START+599999).accepted,false);
  let task=W.next(profile,entries,lang,level,START+600000);
  assert.equal(task.measurement,'same-definition');assert.equal(task.prompt,entry.definition);
  assert.equal(task.mode,'practice');
  assert.equal(W.submit(profile,entry,task.mode,entry.answers[1],START+600000).correct,true);
  const nextDay=START+600000+DAY;
  assert.equal(W.next(profile,entries,lang,level,nextDay).mode,'practice');
  assert.equal(W.submit(profile,entry,'practice',entry.term,nextDay).accepted,true);
  assert.equal(W.next(profile,entries,lang,level,nextDay+WEEK-1),null);
  task=W.next(profile,entries,lang,level,nextDay+WEEK);
  assert.equal(task.mode,'check');assert.equal(task.measurement,'same-definition');
  assert.equal(W.submit(profile,entry,'check',entry.answers[1],nextDay+WEEK).correct,true);
  const stats=W.stats(profile,entries,lang,nextDay+WEEK);
  assert.equal(stats.dictionaryTested,1);assert.equal(stats.dictionaryRecalled,1);
  assert.equal(stats.sentenceTested,0);assert.equal(stats.dictionaryPaired,0);
  assert.equal(stats.dictionaryGained,0,'No baseline means no claimed gain');
  const imported=JSON.parse(JSON.stringify(profile));
  assert.equal(W.valid(imported.wordMemory),true);
  assert.equal(JSON.stringify(W.stats(imported,entries,lang,nextDay+WEEK)),JSON.stringify(stats));
  assert.equal(profile.xp,42);assert.equal(profile.cards.legacy.streak,3);
  assert.ok(!JSON.stringify(imported).includes(entry.definition),'Save state references IDs and schedules, never dictionary text');
  assert.equal(W.matches(entry,'unregistered-answer'),false);
  // Looking up again is a new exposure, never retroactively improves first check.
  W.noteExposure(imported,entry.id,nextDay+WEEK+1);
  assert.equal(imported.wordMemory.records[0].firstCheck.correct,true);
}
// Worst practical active profile: every available word has reached delayed check.
const bulk={};
W.teach(bulk,entries[0].id,START,false);
W.submit(bulk,entries[0],'check',entries[0].term,START+WEEK);
const template=JSON.parse(JSON.stringify(bulk.wordMemory.records[0]));
bulk.wordMemory.records=entries.map((entry,i)=>({...template,id:entry.id,lastSeq:i+1,
  firstCheck:{...template.firstCheck}}));
bulk.wordMemory.sequence=entries.length;bulk.wordMemory.recent=[];
assert.equal(W.valid(bulk.wordMemory),true);assert.ok(entries.length<10000);
const storageBytes=JSON.stringify(bulk).length*2;
assert.ok(storageBytes<5*1024*1024,'All mature word records fit a five MiB UTF-16 localStorage budget');
W.stats(bulk,entries,'en',START+WEEK);W.next(bulk,entries,'en',0,START+WEEK);
const benchmarkStart=performance.now();
for(let i=0;i<30;i++){W.stats(bulk,entries,'en',START+WEEK);W.next(bulk,entries,'ja',0,START+WEEK);}
console.log(JSON.stringify({result:'WORD_LEXICON_MEMORY_OK',authored:entries.length-lexicon.length,dictionary:lexicon.length,
  total:entries.length,allMatureWordUTF16Bytes:storageBytes,catalogLoadMs:+loadMs.toFixed(2),
  cachedStatsAndNextMeanMs:+((performance.now()-benchmarkStart)/30).toFixed(2)},null,2));
