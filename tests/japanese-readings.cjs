'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'../site');
const storage=new Map();
const memory={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))};
let now=Date.UTC(2026,11,11,3),screen,data,actions;
class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
const context={Date:Clock,Map,Set,console,confirm:()=>true,localStorage:memory,sessionStorage:memory,
  navigator:{},setInterval:()=>0,location:{hash:'#kanji'},history:{pushState:(_,__,hash)=>{context.location.hash=hash;}},
  window:{addEventListener:()=>{},scrollTo:()=>{},MalssiUI:{render:(view,model,api)=>{screen=view;data=model;actions=api;}}}};
vm.createContext(context);
const read=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
for(const name of ['english','japanese','ja-readings','conversation','reading-lab','words','word-deck','core-en','core-ja','korean','topik','recordings','word-lexicon','word-memory','legacy'])vm.runInContext(read(name),context,{filename:name+'.js'});
vm.runInContext(read('vendor/wanakana-5.3.1.min'),context);
context.window.wanakana=context.wanakana;
vm.runInContext(read('engine'),context,{filename:'engine.js'});
const deck=context.window.MALSSI_COURSES.find(c=>c.id==='ja-readings');
assert.equal(deck.levels.length,3);
assert.deepEqual(Array.from(deck.levels,l=>l.items.length),[1200,1200,1200]);
const entries=deck.levels.flatMap(l=>l.items);
assert.equal(crypto.createHash('sha256').update(JSON.stringify(entries.map(q=>[q.id,q.headword,q.model,q.gloss]))).digest('hex'),
  '1f3e263974f5cb7c0fe19b8cfbc20352a9aa78b59a1f5ea470b8e0773e08bc49',
  'All 3600 original IDs, headwords, readings, English senses and their order remain unchanged');
assert.equal(new Set(entries.map(q=>q.id)).size,3600);
assert.equal(new Set(entries.map(q=>q.headword)).size,3600);
for(const q of entries){
  assert.ok(/^jmdict-reading-\d+$/.test(q.id));
  assert.ok(/^\p{Script=Han}{2,4}$/u.test(q.headword));
  assert.ok(/^[ぁ-ゖー]+$/.test(q.model));
  assert.equal(q.kind,'type');
  assert.ok(q.readingWord&&q.gloss&&q.pronunciation===q.model);
  assert.equal(q.context,q.headword,'Question source must not give away the reading');
  assert.ok(!q.prompt.includes(q.model));
}
const koInfo=context.window.MALSSI_JA_READING_KO_INFO;
const tablePath=path.join(root,'vocab-licenses/JMDICT-KOREAN-GLOSSES.json');
const mappingBytes=fs.readFileSync(tablePath);
const mapping=JSON.parse(mappingBytes);
assert.equal(crypto.createHash('sha256').update(mappingBytes).digest('hex'),koInfo.mappingSha256);
assert.equal(koInfo.total,1050);
assert.equal(koInfo.remainingEnglish,2550);
assert.deepEqual(JSON.parse(JSON.stringify(koInfo.counts)),{authored:44,'omw-wordnet':21,kowiktionary:985});
assert.equal(mapping.upstream.sha256,'7ce75eec9ac9d198a510eb9db57e1831810bba941099d3580ae59a7b026aaec1');
assert.equal(mapping.upstream.rawSnapshotRequiredForBuild,false,'Rebuild uses the shipped reviewed mapping, not a moving dump');
const koById=new Map(mapping.entries.map(row=>[row.id,row]));
assert.equal(koById.size,1050);
for(const q of entries) {
  const row=koById.get(q.id);
  if(!row) {
    assert.equal(q.koGloss,'');
    assert.equal(q.koGlossSource,null);
    assert.match(q.explain,/사전 뜻\(영어\)/,'Unmatched entries are not claimed to have Korean meanings');
    continue;
  }
  assert.equal(q.headword,row.term);
  assert.equal(q.model,row.reading);
  assert.equal(q.gloss,row.englishGloss);
  assert.equal(q.koGloss,row.koGloss);
  assert.match(q.koGloss,/[가-힣]/);
  assert.ok(!q.koGloss.includes('___'));
  assert.equal(q.koGlossSource.kind,row.sourceKind);
  assert.equal(q.koGlossSource.id,row.sourceId);
  if(row.sourceKind==='kowiktionary') {
    assert.equal(q.koGlossSource.url,'https://ko.wiktionary.org/wiki/'+encodeURIComponent(q.headword));
    assert.equal(q.koGlossSource.license,'CC BY-SA 4.0');
    assert.ok(row.rawKoGloss&&/^[0-9a-f]{64}$/.test(row.sourceRecordSha256),'Raw source gloss and source record fingerprint retained');
  }
  assert.ok(q.explain.includes(q.koGloss),'Answer feedback uses the reviewed Korean meaning');
}
for(const term of Object.keys(mapping.withheld)) {
  const q=entries.find(q=>q.headword===term);
  if(q)assert.equal(q.koGloss,'',term+' rejected sense/source mismatch must not be joined');
}
const word=term=>entries.find(q=>q.headword===term);
assert.equal(word('時間').koGloss,'시간','Previously authored meaning reused');
assert.equal(word('会合').koGloss,'회합, 집회','Narrow WordNet 회기 is not blindly copied');
assert.equal(word('国情').koGloss,'나라의 사정');
assert.equal(word('国政').koGloss,'나라의 정치·행정');
assert.equal(word('債権').model,word('債券').model,'Homophones are present');
assert.notEqual(word('債権').koGloss,word('債券').koGloss,'Same pronunciation does not merge distinct meanings');
assert.match(word('債権').koGloss,/권리/);
assert.match(word('債券').koGloss,/증서/);
assert.equal(screen,'kanji');
assert.equal(data.studyLang,'ja','Direct reading URL selects Japanese');
assert.equal(data.readingLessons.length,3);
const first=Array.from(data.readingLessons[0].next,w=>w.term);
assert.equal(first.length,8);
assert.ok(data.readingLessons[0].next.every(w=>w.term&&w.reading&&w.gloss));
async function main(){
  await actions.startReading(0);
  assert.equal(screen,'quiz');
  assert.equal(data.course.id,'ja-readings');
  assert.equal(data.run.length,8);
  for(let index=0;index<8;index++){
    const q=data.question;
    assert.equal(q.readingWord,true);
    const input=index===0?context.wanakana.toRomaji(q.model):index===1?context.wanakana.toKatakana(q.model):index===2?'wrong-reading':q.model;
    await actions.type(input);
    assert.equal(data.run.grade.correct,index!==2,'Kana and romaji accepted; wrong readings rejected');
    await actions.next();
  }
  assert.equal(screen,'result');
  context.location.hash='#kanji';
  vm.runInContext(read('engine'),context,{filename:'engine.js'});
  assert.equal(screen,'kanji','Reopening the screen restores the saved record');
  assert.equal(data.readingLessons[0].seen,8);
  const next=Array.from(data.readingLessons[0].next,w=>w.term);
  assert.ok(next.some(term=>!first.includes(term)),'Next batch includes new words');
  assert.equal(next.length,8);
  await actions.startReading(1);
  assert.equal(data.level.name,deck.levels[1].name);
  const answer=data.question.model;
  const full='アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンァィゥェォャュョッー';
  const half='ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜｦﾝｧｨｩｪｫｬｭｮｯｰ';
  const halfwidth=[...context.wanakana.toKatakana(answer).normalize('NFD')].map(c=>c==='\u3099'?'ﾞ':c==='\u309a'?'ﾟ':full.includes(c)?half[full.indexOf(c)]:c).join('');
  assert.notEqual(halfwidth,answer);
  await actions.type(halfwidth);
  assert.equal(data.run.grade.correct,true);
  await actions.go('kanji');
  await actions.switchLanguage('en');
  assert.equal(screen,'home','Switching away from Japanese leaves the Japanese-only screen');
  const license=fs.readFileSync(path.join(root,'vocab-licenses/JMDICT-READINGS.txt'),'utf8');
  assert.ok(license.includes('CC BY-SA 4.0')&&license.includes('EDRDG')&&license.includes('3.6.2+20261208010459'));
  assert.ok(license.includes('Korean Wiktionary contributors')&&license.includes('JMDICT-KOREAN-GLOSSES.json'));
  console.log('JAPANESE_READINGS_OK 3600 preserved entries; 1050 reviewed Korean glosses (44 authored, 21 WordNet, 985 Korean Wiktionary); 2550 English-only; eight-word batches; kana/romaji grading; persistence');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
