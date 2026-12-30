"use strict";
const assert=require("node:assert/strict");
const {readFileSync,readdirSync}=require("node:fs");
const {createHash}=require("node:crypto");
const {join}=require("node:path");
global.window={};
global.location={href:"https://study.example/?lang=en#words"};
for(const file of ["english","japanese","conversation","words","word-deck","core-en","core-ja",
    "korean","word-memory","word-round","ipa-en","spelling","sound-pairs","course-sounds",
    "letter-sources","graded-ko","graded-en","graded-ja","word-sounds","sound-guide","listening-deck"]){
  require("../site/"+file+".js");
}
const S=window.SoundPairs, audio=window.WordSounds;
window.hangulAudio={clipFor(word,lang){
  const bank=window.letterSources[lang];
  return bank && Object.hasOwn(bank,word)?new URL(bank[word],location.href).href:null;
}};
const course=require("../tools/data/course-voices.json").clips;
const clips=require("../tools/data/word-voices.json").clips;
const extra=require("../tools/data/graded-ja-voices.json");
const dir=join(__dirname,"../site/voices"), ids=new Set();
function verify(id,entry,contrast=false,alternate=false){
  const spoken=entry.reading || entry.term;
  const clip=clips[id];
  assert.ok(clip,id);
  assert.equal(clip.style || "F1",alternate?"F3":"F1",id);
  assert.deepEqual([clip.term,clip.lang,clip.spoken],[entry.term,entry.lang,spoken],id);
  assert.ok(!ids.has(id) && /^[a-z0-9-]+$/i.test(id));
  ids.add(id);
  assert.equal(audio.clip(spoken,entry.lang,contrast,alternate),"https://study.example/voices/"+id+".mp3");
  const data=readFileSync(join(dir,id+".mp3"));
  assert.equal(createHash("sha256").update(data).digest("hex"),clip.sha256,id);
  assert.ok(clip.ms>=350 && clip.ms<=4000 && data.length>2000,id);
}
const terms=new Set();
for(const entry of window.MALSSI_WORDS){
  if(!window.WordRound.entry(entry.id))continue;
  verify(entry.id,entry);
  if(entry.lang==="en")terms.add(entry.term);
}
assert.equal(ids.size,628);

// The sentence notebook reuses the same choice rules with the original
// terms, including on a retry where only one target remains.
{
  const groups=new Map();
  for(const e of window.MALSSI_WORDS.filter(item=>window.WordRound.entry(item.id))){
    const band=e.lang+e.level;
    if(!groups.has(band))groups.set(band,[]);
    groups.get(band).push({...e,band});
  }
  const {wordChoices,recallOrder}=window.ListeningDeck;
  const n1=groups.get("ja4").filter(e=>["根拠","論拠"].includes(e.term));
  assert.equal(n1.length,2);
  assert.equal(wordChoices(n1[0],n1,[]).length,0,"주장의 근거 cannot disambiguate these terms");
  let checked=0;
  for(const entries of groups.values()){
    for(let at=0;at<entries.length;at++){
      const target=entries[at], batch=entries.slice(at,at+5).concat(entries.slice(0,at)).slice(0,5);
      for(const draw of [0,.33,.66,.99999]){
        const random=()=>draw;
        const play=recallOrder(batch,random);
        assert.ok(play.some((e,i)=>e!==batch[i]));
        const a=wordChoices(target,batch,[],[],random);
        const b=wordChoices(target,batch,[],a,random);
        assert.ok(a.length>=2 && a.length<=3 && a.includes(target) && b.includes(target),target.id);
        assert.notEqual(a.indexOf(target),b.indexOf(target),target.id);
        for(const choices of [a,b]){
          assert.ok(choices.every(item=>batch.includes(item)));
          assert.equal(new Set(choices.map(e=>e.meaning)).size,choices.length);
          assert.ok(!n1.every(e=>choices.includes(e)));
        }
        checked++;
      }
    }
  }
  console.log("NOTEBOOK_LISTENING_OK",checked,"five-word groups with fixed shuffle and one-target replay");
}
const allIPA=new Set();
for(const [term,value] of Object.entries(window.StudyIPA)){
  const parts=S.pieces(value);
  assert.equal(parts.join(""),value.replace(/[ˈˌ ]/gu,""),term);
  assert.ok(parts.length>0);
  const idx=S.focusIndex(value);
  assert.ok(idx>=0 && idx<parts.length);
  for(const symbol of parts){
    assert.ok(S.cues[symbol],term+" "+symbol);
    allIPA.add(symbol);
  }
  assert.ok(window.Spelling.ipa(term,"en",true).includes('aria-haspopup="dialog"'),term);
}
assert.equal(S.focusIndex("əˈnɑməli"),2);
assert.deepEqual(S.pieces("ˈtʃɔɪs"),["tʃ","ɔɪ","s"]);
assert.deepEqual(S.sample("ʊ").terms,["full","fool"]);
assert.ok(allIPA.size===Object.keys(S.cues).length);
for(const [s,[example,tip]] of Object.entries(S.cues)){
  assert.ok(tip.length>8 && S.pieces(S.words[example].ipa).includes(s),s);
}
for(const word of Object.values(S.words)){
  assert.ok(!terms.has(word.term),word.term+" must not show an unseen notebook answer");
  verify("pair-"+word.term,word,true);
  if(S.pairs.some(p=>p.terms.includes(word.term)))verify("contrast-"+word.term,word,true,true);
  if(window.StudyIPA[word.term])assert.equal(word.ipa,window.StudyIPA[word.term],word.term);
  assert.ok(S.pairs.some(p=>p.terms.includes(word.term)) ||
    Object.values(S.cues).some(([example])=>example===word.term),word.term+" is not used");
}
const J=S.forLanguage("ja");
assert.equal(S.forLanguage("ko"),null);
assert.equal(J.pairs.length,24);
assert.equal(Object.keys(J.words).length,48);
const notebookJA=new Set(window.MALSSI_WORDS.filter(e=>e.lang==="ja" && window.WordRound.entry(e.id)).map(e=>e.reading || e.term));
for(const pair of J.pairs){
  const [a,b]=pair.terms.map(k=>J.words[k]);
  assert.equal(b.beats.length,a.beats.length+1,pair.terms.join(" / "));
  assert.ok(pair.label && pair.tip && pair.sounds.length===1);
  for(const word of [a,b]){
    assert.ok(!notebookJA.has(word.term),word.term+" could reveal a future review answer");
    assert.ok(word.meaning && word.beats.join("")===word.term);
    if(course[word.clip]){
      assert.deepEqual([course[word.clip].lang,course[word.clip].spoken],["ja",word.term]);
      assert.equal(audio.clip(word.term,"ja",true),"https://study.example/voices/"+word.clip+".mp3");
    }else{
      assert.equal(word.clip,"kana-"+word.key);
      verify(word.clip,word,true);
    }
    verify("echo-"+word.key,word,true,true);
    if(Object.hasOwn(extra.reuse,word.term)){
      assert.equal(word.clip,extra.reuse[word.term]);
      assert.equal(audio.clip(word.term,"ja"),audio.clip(word.term,"ja",true));
    }else assert.ok(!audio.clip(word.term,"ja")?.includes("/voices/kana-"));
    assert.notEqual((course[word.clip] || clips[word.clip]).sha256,clips["echo-"+word.key].sha256);
  }
  const group=J.deal(pair);
  assert.equal(group[0],pair);
  assert.equal(new Set(group.map(p=>p.label)).size,3);
  assert.equal(new Set([...group,...J.deal(null,group)].flatMap(p=>p.terms)).size,12);
}
assert.equal(Object.values(J.words).filter(w=>course[w.clip]).length,6);
assert.deepEqual(new Set(Object.keys(clips)),ids);
assert.equal(new Set(Object.values({...clips,...course}).map(x=>x.sha256)).size,5741);
for(const game of [S,J]){
  for(let i=0;i<game.pairs.length;i++){
    const date=d=>new Date(Date.UTC(2026,1,1)+86400000*(i+d)).toISOString().slice(0,10);
    const {first}=game.daily(null,date(0));
    const deck=game.deal(first);
    assert.equal(deck.length,3);
    const p=game.summary(date(0),deck.map((pair,n)=>({pair,win:n===0,heard:n!==1})));
    assert.ok(game.validSet(p));
    assert.equal((game===S?J:S).validSet(p),false);
    assert.deepEqual(p.checks.map(x=>x[1]),["hit","shown","miss"]);
    const retry=game.daily(p,date(1)), another=game.daily(p,date(0));
    assert.equal(retry.first,deck[2]);
    assert.equal(another.done,true);
    const used=new Set(deck.flatMap(pair=>pair.terms));
    for(const r of [retry,another]){
      const next=game.deal(r.first,r.skip);
      assert.equal(next.length,3);
      assert.ok(next.slice(r.done?0:1).every(pair=>pair.terms.every(x=>!used.has(x))));
    }
    for(const invalid of [null,{},[p.checks[0],p.checks[0],p.checks[2]],p.checks.slice(0,1),
         p.checks.map(x=>[x[0],"shown"]),p.checks.map(x=>["unknown",x[1]])]){
      assert.equal(game.validSet({...p,checks:invalid}),false);
    }
  }
}
const covered={en:0,ja:0,ko:0};
const used=new Set();
for(const [lang,bands] of Object.entries({en:window.StudyVocabEN,ja:window.StudyVocabJA,ko:window.StudyVocabKO})){
  for(const [level,words] of bands.entries()){
    if(lang==="ko" && !level) continue; // separate, syllable-aware young bank
    for(const [term,meaning,reading] of words){
      const spoken=reading || term;
      const ipa=lang==="en"?window.Spelling.pronunciation(term,meaning):undefined;
      const path=audio.clip(spoken,lang,false,false,ipa);
      assert.ok(path,[lang,level,term,spoken,ipa].join(" "));
      const filename=new URL(path).pathname;
      if(filename.startsWith("/alphabet/")){
        assert.equal(lang,"en");
        assert.ok(["I","yes","ten","box","red","up"].includes(term));
        assert.equal(path,new URL(window.letterSources.en[term],location.href).href);
      }else{
        const id=filename.slice("/voices/".length,-4);
        const recording=course[id] || clips[id];
        assert.ok(recording,id);
        assert.equal(recording.lang,lang,id);
        assert.equal(recording.spoken,spoken,id);
        if(lang==="en"){
          const source=window.WordRound.entry(id);
          const expected=recording.ipa || S.words[term]?.ipa ||
            window.Spelling.pronunciation(source.term,source.meaning);
          assert.equal(expected,ipa,id);
        }
        if(course[id])used.add(id);
      }
      covered[lang]++;
    }
  }
}
assert.deepEqual(covered,{en:1457,ja:3449,ko:645});
assert.equal(used.size,4875);
assert.deepEqual(used,new Set(Object.keys(course)));
for(const [id,clip] of Object.entries(course)){
  assert.ok(!ids.has(id) && /^core-(en|ja|ko)[0-9]-[0-9]{3}$/.test(id),id);
  ids.add(id);
  const data=readFileSync(join(dir,id+".mp3"));
  assert.equal(createHash("sha256").update(data).digest("hex"),clip.sha256,id);
  assert.ok(clip.ms>350 && clip.ms<4000 && data.length>2000,id);
}
const byKana={...extra.reuse};
assert.deepEqual(extra.reuse,{"みな":"kana-22","みんな":"kana-23","じゅう":"kana-12"});
for(const [id,row] of Object.entries(extra.clips)){
  assert.ok(!ids.has(id) && /^read-ja-[0-9]{3}$/.test(id));
  assert.equal(row.lang,"ja");
  assert.equal(row.listening,"checked");
  assert.ok(!Object.hasOwn(byKana,row.spoken));
  byKana[row.spoken]=id;
  const data=readFileSync(join(dir,id+".mp3"));
  assert.equal(createHash("sha256").update(data).digest("hex"),row.sha256,id);
  assert.ok(row.ms>350 && row.ms<4000 && data.length>2000,id);
  ids.add(id);
}
assert.deepEqual(window.StudyReadingSounds,byKana);
assert.equal(Object.keys(byKana).length,137);
assert.equal(new Set(Object.values({...clips,...course,...extra.clips}).map(x=>x.sha256)).size,5875);
for(const [kana,id] of Object.entries(byKana)){
  assert.equal(audio.clip(kana,"ja"),"https://study.example/voices/"+id+".mp3");
  for(const lang of ["en","ko"])assert.equal(audio.clip(kana,lang),null);
}
for(const [text,hex] of [["し","3057"],["く","304f"]]){
  assert.equal(audio.clip(text,"ja"),"https://study.example/kana/"+hex+".mp3");
}
assert.equal(audio.clip("__proto__","ja"),null);
assert.equal(audio.clip("book","en",false,false,"incorrect ipa"),null);
assert.equal(audio.clip("ten","en",false,false,"incorrect ipa"),null);
assert.equal(audio.clip("かぜ","ko"),null);
assert.equal(audio.clip("でんしゃ","ja")===audio.clip("いなか","ja"),false);
assert.equal(audio.clip("きのう","ja"),"https://study.example/voices/core-ja0-240.mp3");
assert.equal(audio.clip("めがね","ja"),"https://study.example/voices/core-ja0-158.mp3");
assert.equal(audio.clip("がんきょう","ja"),null);
assert.equal(audio.clip("book","__proto__"),null);
const usage=require("../tools/data/reading-sentences.json");
const spokenLines=require("../tools/data/reading-voices.json").clips;
assert.equal(usage.length,85);
assert.equal(Object.keys(window.StudyReadingScenes.byTerm).length,19);
const sentences=new Map();
for(const {id,term,role,text,ko,prompt,reading} of usage){
  const take=spokenLines[id];
  assert.ok(!ids.has(id) && !sentences.has(text));
  assert.ok(take && take.listening==="checked" && take.lang==="ja");
  assert.ok(take.ms>=600 && take.ms<=12500 && take.spoken===text);
  assert.ok(prompt.includes(reading) && (take.prompt||prompt).includes(reading) && text.split(term).length===2);
  assert.deepEqual(window.StudyReadingScenes.clips[text],[id,prompt]);
  const data=readFileSync(join(dir,id+".mp3"));
  assert.equal(createHash("sha256").update(data).digest("hex"),take.sha256,id);
  ids.add(id);
  if(role!=="probe" && role!=="notebook"){
    const sample=window.StudyReadingScenes.byTerm[term][role];
    assert.deepEqual(sample,{text,ko,reading});
  }
  sentences.set(text,{ko,reading});
}
assert.equal(new Set(Object.values({...clips,...course,...extra.clips,...spokenLines}).map(x=>x.sha256)).size,ids.size);
assert.equal(Object.keys(window.StudyReadingScenes.clips).length,sentences.size);
assert.equal(audio.example({},"__proto__"),false);
const workbook=window.MALSSI_WORDS.filter(e=>e.lang==="ja" && window.WordRound.entry(e.id) &&
  ["行く","経緯","免れる","行き違い","共存"].includes(e.term));
assert.equal(workbook.length,5);
for(const e of workbook){
  assert.deepEqual(sentences.get(e.example),{ko:e.translation,reading:e.reading});
  assert.deepEqual(sentences.get(e.probe.replace("___",e.term)),{ko:e.probeTranslation,reading:e.reading});
}
console.log("JAPANESE_EXAMPLES_OK",sentences.size,"recordings, 19 context sets, 5 workbook pairs");
assert.deepEqual(new Set(readdirSync(dir)),new Set(Array.from(ids,id=>id+".mp3")));
assert.equal(audio.clip("not-from-the-course","en",true),null);
assert.equal(audio.clip("../unrecognized","en",true),null);
assert.equal(audio.clip("constructor","en",true),null);
for(const p of S.pairs){
  const [a,b]=p.terms.map(k=>S.pieces(S.words[k].ipa));
  assert.ok(a.length===b.length && p.pos>=0);
  assert.equal(a.filter((s,i)=>s!==b[i]).length,1,p.terms.join("/"));
  assert.deepEqual(p.sounds,[a[p.pos],b[p.pos]]);
  for(let i=0;i<12;i++){
    const first=S.deal(p);
    assert.equal(first[0],p);
    const second=S.deal(null,first);
    for(const group of [first,second]){
      assert.equal(group.length,3);
      assert.equal(new Set(group.map(q=>q.sounds.slice().sort().join("/"))).size,3);
    }
    assert.equal(new Set(first.concat(second).flatMap(q=>q.terms)).size,12);
  }
}
console.log("WORD_SOUNDS_OK",ids.size,"MP3s",covered,"core words",S.pairs.length,"English pairs",J.pairs.length,"Japanese pairs",allIPA.size,"IPA keys",Object.keys(window.StudyIPA).length,"headwords");

// Repeat with a reproducible shuffle. A miss may return first on the next
// visit, but neither of the two fresh comparisons should give away yesterday.
const savedRandom=Math.random;
try{
  let seed=1729;
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(const code of ["ko","en","ja"]){
    const game=window.SoundPairs.forLanguage(code);
    if(code==="ko"){assert.equal(game,null);continue;}
    let prior, due=null, back=0;
    const covered=new Set(), days=365;
    for(let d=0;d<days;d++){
      const date=new Date(Date.UTC(2026,0,d+1)).toISOString().slice(0,10);
      const run=game.daily(prior,date), deck=game.deal(run.first,run.skip);
      assert.equal(run.done,false,date);
      assert.equal(run.review,!!due,date);
      if(due){assert.equal(deck[0],due,date);back++;}
      assert.equal(deck.length,3,date);
      const heard=new Set(run.skip.flatMap(p=>p.terms));
      for(const p of deck){
        covered.add(p);
        if(p!==due)for(const term of p.terms)assert.ok(!heard.has(term),date+" "+term);
      }
      assert.equal(new Set(deck.map(p=>p.sounds.slice().sort().join("/"))).size,3);
      assert.equal(new Set(deck.flatMap(p=>p.terms)).size,6);
      const row=deck.map((pair,i)=>({pair,heard:!(d%5===0 && i===1),win:!(d%3===0 && i===2)}));
      prior=game.summary(date,row);
      assert.ok(game.validSet(prior));
      const again=game.daily(prior,date);
      assert.ok(again.done && !again.review,date);
      assert.equal(new Set([...deck,...game.deal(again.first,again.skip)].flatMap(p=>p.terms)).size,12);
      due=(row.find(a=>a.heard&&!a.win)||row.find(a=>!a.heard))?.pair;
    }
    assert.equal(covered.size,game.pairs.length);
    console.log("SOUND_CALENDAR_OK",code,days,"synthetic days,",back,"first reviews,",covered.size,"different pairs");
  }
}finally{Math.random=savedRandom;}
