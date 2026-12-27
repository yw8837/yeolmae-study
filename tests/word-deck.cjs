'use strict';
// Content-contract checks for the dedicated deck. No browser or network needed.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const zlib=require('node:zlib');
const root=path.resolve(__dirname,'..');
const sandbox={window:{MALSSI_COURSES:[]}};
for(const file of ['words.js','word-deck.js']) {
  const source=fs.readFileSync(path.join(root,'site',file),'utf8');
  new vm.Script(source,{filename:file}).runInNewContext(sandbox);
}
const deck=sandbox.window.MALSSI_WORDS;
assert.ok(Array.isArray(deck),'MALSSI_WORDS must be an array');
const vocab=sandbox.window.MALSSI_COURSES.find(c=>c.id==='vocab');
const english=deck.filter(w=>w.lang==='en');
const japanese=deck.filter(w=>w.lang==='ja');
assert.equal(deck.length,280,'Expected all 180 English and 100 Japanese words');
assert.equal(english.length,180,'English term coverage');
assert.equal(japanese.length,100,'Japanese term coverage');
assert.equal(new Set(deck.map(w=>w.id)).size,deck.length,'IDs must be unique');
assert.equal(new Set(deck.map(w=>w.lang+'|'+w.term)).size,deck.length,'Term/language pairs must be unique');
const escapeRegex=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const clean=text=>text.normalize('NFKC').replace(/\s+/g,' ').trim();
for(const word of deck) {
  for(const key of ['id','term','meaning','example','gap','probe','translation','probeTranslation'])
    assert.ok(typeof word[key]==='string' && word[key].trim(),`${word.id}: missing ${key}`);
  assert.ok(['en','ja'].includes(word.lang),`${word.id}: unknown language`);
  assert.ok(Number.isInteger(word.level)&&word.level>=0,`${word.id}: bad level`);
  assert.equal((word.gap.match(/___/g)||[]).length,1,`${word.id}: gap must have one blank`);
  assert.equal((word.probe.match(/___/g)||[]).length,1,`${word.id}: probe must have one blank`);
  assert.notEqual(clean(word.gap),clean(word.probe),`${word.id}: transfer must differ from teaching`);
  assert.equal(word.example,word.gap.replace('___',word.term),`${word.id}: exact term must complete the example`);
  assert.ok(!word.example.includes('___'),`${word.id}: unresolved teaching blank`);
  assert.ok(/[가-힣]/.test(word.meaning)&&/[가-힣]/.test(word.translation),`${word.id}: Korean gloss and translation required`);
  assert.ok(!word.translation.includes('___'),`${word.id}: translation should be a full teaching sentence`);
  const answer=word.lang==='en'?new RegExp(`\\b${escapeRegex(word.term)}\\b`,'i'):new RegExp(escapeRegex(word.term));
  assert.ok(!answer.test(word.gap),`${word.id}: answer leaks in gap`);
  assert.ok(!answer.test(word.probe),`${word.id}: answer leaks in transfer`);
  if(word.lang==='ja') {
    assert.ok(word.level<5,`${word.id}: Japanese tier outside N5..N1`);
    assert.ok(typeof word.reading==='string'&&/^[\p{Script=Hiragana}ー]+$/u.test(word.reading),`${word.id}: kana reading required`);
    assert.ok(!word.gap.includes(word.reading)&&!word.probe.includes(word.reading),`${word.id}: kana spelling must not leak the answer`);
    assert.ok(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(word.example),`${word.id}: Japanese example required`);
  } else {
    assert.ok(word.level<vocab.levels.length,`${word.id}: English level outside source curriculum`);
    assert.match(word.term,/^[a-z]+$/,`${word.id}: exact source spelling`);
    assert.ok(/[A-Za-z]/.test(word.example)&&/[A-Za-z]/.test(word.probe),`${word.id}: English contexts required`);
  }
}
for(const lang of ['en','ja']) {
  const words=deck.filter(w=>w.lang===lang);
  assert.equal(new Set(words.map(w=>clean(w.probe))).size,words.length,`${lang}: transfer contexts must not be recycled`);
  assert.equal(new Set(words.map(w=>clean(w.gap))).size,words.length,`${lang}: teaching contexts must be distinct`);
  const examples=new Set(words.map(w=>clean(w.example)));
  for(const word of words)
    assert.ok(!examples.has(clean(word.probe.replace('___',word.term))),`${word.id}: transfer already seen in teaching deck`);
}
let sourceCount=0;
for(const [level,tier] of vocab.levels.entries()) {
  const recalls=tier.items.filter(item=>item.id.endsWith('-recall'));
  assert.equal(recalls.length,30,`Source tier ${level} changed; review word coverage`);
  for(const original of recalls) {
    sourceCount++;
    const word=english.find(w=>w.term===original.model);
    const recognition=tier.items.find(item=>item.id===`word-${original.model}-meaning`);
    assert.ok(word,`Missing source word ${original.model}`);
    assert.equal(word.sourceId,original.id,'Source item provenance');
    assert.equal(word.level,level,'English pedagogical tier must be preserved');
    assert.equal(word.meaning,recognition.options[0],'Original sense must be preserved');
    assert.equal(word.gap,original.context.split('\n')[0],'Original authored teaching gap must be preserved');
    assert.equal(word.example,recognition.context,'Original authored teaching example must be preserved');
  }
}
assert.equal(sourceCount,english.length,'No extra English terms outside original course');
const jaCounts=Array.from({length:5},(_,level)=>japanese.filter(w=>w.level===level).length);
assert.ok(jaCounts.every(count=>count>=20),'Each Japanese tier needs at least 20 words');
console.log(JSON.stringify({result:'WORD_DECK_OK',total:deck.length,english:english.length,
  englishLevels:vocab.levels.map((_,level)=>english.filter(w=>w.level===level).length),
  japanese:japanese.length,japaneseLevels:jaCounts,translations:deck.filter(w=>w.translation).length,
  originalEnglishCorrespondence:sourceCount,distinctTransferContexts:deck.length},null,2));

// The extension is a different data type: genuine dictionary definitions, not
// fabricated blank sentences. The original 280 objects/IDs/senses stay untouched.
const originalJSON=JSON.stringify(deck);
const extensionSource=fs.readFileSync(path.join(root,'site','word-lexicon.js'),'utf8');
new vm.Script(extensionSource,{filename:'word-lexicon.js'}).runInNewContext(sandbox);
const expanded=sandbox.window.MALSSI_WORDS, lexicon=sandbox.window.MALSSI_LEXICON;
const info=sandbox.window.MALSSI_LEXICON_INFO;
assert.equal(expanded.length,deck.length+info.total);
assert.equal(lexicon.length,info.total);
assert.ok(info.counts.en>=2000&&info.counts.ja>=1000);
assert.equal(lexicon.filter(e=>e.lang==='en').length,info.counts.en);
assert.equal(lexicon.filter(e=>e.lang==='ja').length,info.counts.ja);
assert.equal(JSON.stringify(expanded.slice(0,280)),originalJSON);
assert.ok(Object.isFrozen(expanded),'Immutable catalog can be indexed once');
assert.equal(new Set(expanded.map(e=>e.id)).size,expanded.length);
assert.equal(new Set(expanded.map(e=>e.lang+'|'+e.term.normalize('NFKC'))).size,expanded.length);
for(const e of lexicon) {
  assert.equal(e.type,'dictionary');
  assert.equal(e.level,e.lang==='en'?6:5,'Collection index, not an invented difficulty grade');
  assert.equal(e.example,undefined);
  assert.equal(e.gap,undefined);
  assert.equal(e.probe,undefined);
  assert.equal(e.translation,undefined);
  assert.ok(/[가-힣]/.test(e.meaning));
  assert.match(e.synset,/^\d{8}-[anrv]$/);
  assert.ok(Array.isArray(e.answers)&&e.answers.length>0);
  assert.equal(e.answers[0],e.term);
  assert.equal(new Set(e.answers).size,e.answers.length);
  assert.equal(e.reading,undefined,'Readings are not guessed from synonyms');
  assert.ok(Object.isFrozen(e)&&Object.isFrozen(e.answers));
  for(const answer of e.answers) {
    assert.ok(e.lang==='en'?!new RegExp('\\b'+escapeRegex(answer)+'\\b','i').test(e.definition):!e.definition.includes(answer),
      e.id+': dictionary cue must not reveal an accepted answer');
  }
}
const manifest=JSON.parse(fs.readFileSync(path.join(root,'site','vocab-licenses','SOURCE-MANIFEST.json'),'utf8'));
assert.equal(manifest.output.total,lexicon.length);
assert.equal(manifest.selection.noProficiencyAssigned,true);
assert.equal(crypto.createHash('sha256').update(originalJSON).digest('hex'),manifest.selection.authoredEntriesSha256);
assert.equal(crypto.createHash('sha256').update(extensionSource).digest('hex'),manifest.output.sha256);
assert.equal(manifest.sourceCommit,info.commit);
for(const file of ['README.txt','CC-BY-SA-3.0.txt','OMW-WIKTIONARY-LICENSE.txt','PRINCETON-WORDNET-LICENSE.txt','JAPANESE-WORDNET-LICENSE.txt']) {
  const text=fs.readFileSync(path.join(root,'site','vocab-licenses',file),'utf8');
  assert.ok(text.length>500);
  if(file!=='README.txt'&&file!=='CC-BY-SA-3.0.txt')assert.ok(extensionSource.replace(/\s+/g,' ').includes(text.trim().replace(/\s+/g,' ')),
    'Full source notices survive distribution of JS alone');
}
assert.match(info.notice,/Creative Commons Legal Code/);
assert.match(info.notice,/Copyright 2006 by Princeton University/);
assert.match(info.notice,/Copyright 2009 by the National Institute/);
assert.match(info.notice,/Francis Bond and Ryan Foster/);
const audit=JSON.parse(fs.readFileSync(path.join(root,'site','vocab-licenses','QUALITY-AUDIT.json'),'utf8'));
assert.equal(audit.sampleSize,108);
assert.equal(audit.sample.length,108);
assert.equal(Object.keys(audit.findings.semanticSenseOrCalqueExclusions).length,18);
for(const [synset] of Object.entries(manifest.selection.semanticExclusions))
  assert.ok(!lexicon.some(e=>e.synset===synset),'Known semantic mismatch must not ship: '+synset);
for(const [synset] of Object.entries(manifest.selection.japaneseSemanticExclusions))
  assert.ok(!lexicon.some(e=>e.lang==='ja'&&e.synset===synset));
assert.ok(!lexicon.some(e=>e.term==='腓腹'));
assert.ok(!lexicon.some(e=>e.meaning.split(' · ').some(g=>['보지','자지','씹','계집','계집애','놈','년'].includes(g))));
assert.match(info.notice,/not|않습니다/);
assert.ok(Buffer.byteLength(extensionSource)<1.2*1024*1024);
console.log(JSON.stringify({result:'LEXICON_DECK_OK',total:expanded.length,authoredPreserved:280,
  englishDictionary:info.counts.en,japaneseDictionary:info.counts.ja,rawBytes:Buffer.byteLength(extensionSource),
  gzipBytes:zlib.gzipSync(extensionSource).length,sourceCommit:info.commit,licensed:true},null,2));
