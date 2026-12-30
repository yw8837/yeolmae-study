"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const crypto=require("node:crypto");
const path=require("node:path");
global.window=global;
require("../site/listening-pictures");
// These first-visit controls must also work before graded-ko.js is loaded.
const hand=ListeningPictures.render("손을");
assert.match(hand,/^<svg[\s\S]*<path/);
assert.equal(ListeningPictures.render("__proto__"),"");
assert.equal(ListeningPictures.render("toString"),"");
for(const lang of ["ko","en","ja"])for(const prefix of ["","ref-"])require("../site/graded-"+prefix+lang);
assert.ok(hand.includes(youngPictures["손"]));
require("../site/graded-practice");
require("../site/ipa-en");
require("../site/spelling");
require("../site/listening-scenes");
require("../site/listening-deck");
const api=window.GradedVocab, game=window.ListeningDeck;
const day="2026-11-07", before="2026-11-06";
const base=path.join(__dirname,"..");
// Build the expected positions from the original tiles independently of the
// grader. A keyboard can convert just one of several kana chunks into kanji.
function checkSpokenAlignment(ids){
  const counts={forms:0,mutations:0,repeated:0,accepted:0};
  for(const id of ids){
    const lang=id.slice(7,9), english=lang==="en";
    const item=game.sentence(lang,Number(id[9]),id);
    const orders=[item.parts.map((_,i)=>i),...(item.alsoRead || [])];
    for(const [n,order] of orders.entries()){
      let variants=[[]];
      for(const slot of order){
        const words=new Set([item.parts[slot],...(item.forms?.[slot] || [])]);
        if(item.kana)words.add(item.kana[slot]);
        variants=variants.flatMap(v=>Array.from(words,word=>v.concat(word)));
      }
      for(const parts of variants){
        const split=s=>english?s.split(/[ -]+/u):Array.from(s.replace(/\s/gu,""));
        const slots=parts.flatMap((word,i)=>split(word).map(()=>order[i]));
        const letters=parts.flatMap(split);
        const read=n>0;
        assert(game.accepts(item,game.join(lang,parts),read),id);
        counts.forms++;
        for(const [i,slot] of slots.entries()){
          for(const change of [[],[english?"typo":lang==="ja"?"ヶ":"힣"]]){
            const edit=letters.slice();
            edit.splice(i,1,...change);
            const answer=edit.join(english?" ":"");
            const row=game.phraseAnswer(item,[],answer,read);
            const review=game.reviewParts(row);
            if(row.correct){
              assert(!change.length && lang==="ja" && !review.slots.length,id);
              counts.accepted++;
              continue;
            }
            if(review.repeat){
              // Even a deleted 出 in みんなで出かける can produce the
              // same input as a missing で from みんなででかける.
              const [a,b]=review.slots;
              assert(lang==="ja" && !change.length && review.slots.includes(slot),id);
              assert.equal(order.indexOf(a)+1,order.indexOf(b),id);
              assert(item.kana[a].endsWith(review.repeat) && item.kana[b].startsWith(review.repeat),id);
              counts.repeated++;
            }else assert.deepEqual(review.slots,[slot],id+" "+answer);
            counts.mutations++;
          }
        }
      }
    }
  }
  assert.deepEqual(counts,{forms:1024,mutations:35486,repeated:30,accepted:8});
  console.log("LISTEN_ALIGNMENT_OK",JSON.stringify(counts));
}
// Match the feedback for the same answer from the keyboard and the
// choice bank. Do not reassign a right word between two mistakes.
function checkTwoMisses(ids){
  let total=0;
  for(const id of ids){
    const lang=id.slice(7,9),item=game.sentence(lang,Number(id[9]),id);
    const {parts,extra:[a,b]}=item;
    for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
      for(const [left,right] of [[a,b],[b,a],[a,""],[b,""],["",a],["",b],["",""]]){
        const edited=parts.slice();
        edited[i]=left;
        edited[j]=right;
        const picked=edited.filter(Boolean);
        if(!picked.length)continue;
        const written=game.join(lang,picked);
        const label=id+" "+written;
        for(const [tiles,text] of [[picked,""],[[],written]]){
          const answer=game.phraseAnswer(item,tiles,text,false);
          assert(!answer.correct,label);
          assert.deepEqual(game.reviewParts(answer).slots,[i,j],label);
        }
        const feedback=game.corrections(item,[],written);
        assert.deepEqual(feedback,game.corrections(item,picked,""),label);
        for(const [slot,part] of parts.entries()){
          if(slot===i || slot===j)continue;
          assert(feedback.got.some(piece=>!piece.mark && piece.text.includes(part)),label);
        }
        total++;
      }
    }
  }
  assert.equal(total,6152);
  console.log("LISTEN_MULTI_OK",total,"two-part corrections");
}
function checkParts(ids){
  const catalog=JSON.parse(fs.readFileSync(path.join(base,"tools/data/listening-parts-audio.json"),"utf8"));
  const seen=new Map(), unique=new Set();
  let typed=0,swaps=0,omitted=0,added=0,reordered=0,otherForms=0,multiple=0;
  const alternatives=new Set();
  for(const id of ids){
    const lang=id.slice(7,9);
    const item=game.sentence(lang,Number(id[9]),id);
    const {parts,extra,cues}=item;
    assert.equal(cues.length,parts.length,id);
    const noPunctuation=s=>s.toLowerCase().replace(/[,!?，.。？、]/gu,"");
    assert.equal(noPunctuation(game.join(lang,parts)),noPunctuation(item.display),id+" spelling");
    const result=(selection,text="")=>game.reviewParts(game.phraseAnswer(item,selection,text,false)).slots;
    assert.deepEqual(result(parts),[],id);
    assert.equal(extra.length,item.contrasts.length,id);
    const choices=(array,text="")=>game.selectedChoices(game.phraseAnswer(item,array,text,false));
    const match=(array,text="",read=false)=>game.singleContrast(game.phraseAnswer(item,array,text,read));
    const checkChoices=(array,extras=[],reordered=false,pair=null)=>{
      const text=game.join(lang,array);
      assert.deepEqual(choices(array),{extras,reordered},id+" "+array);
      assert.deepEqual(choices([],text),{extras,reordered},id+" typed "+array);
      assert.deepEqual(match(array),pair,id+" match "+array);
      assert.deepEqual(match([],text),pair,id+" typed match "+array);
    };
    checkChoices(parts);
    for(const [slot,term] of parts.concat(extra).entries()){
      const cue=slot<parts.length?cues[slot]:item.contrasts[slot-parts.length];
      const written=lang+"|"+term;
      if(slot>=parts.length)alternatives.add(written);
      const label=written==="ja|一人で"?"ja|ひとりで":written, info=catalog.clips[label];
      assert.equal(cue.file+".mp3",info.file,label);
      assert.equal(info.spoken,cue.say || term,label);
      if(label==="ko|첫인상을")assert.equal(cue.say,"처딘상을");
      assert.equal(info.listening,"checked");
      assert.equal(info.style,"F1");
      assert.match(cue.note,lang==="ko" && Number(id[9])>=7?/[a-z]{2}/i:/[가-힣]/);
      if(!seen.has(label)){
        const hash=crypto.createHash("sha256").update(fs.readFileSync(path.join(base,"site",info.file))).digest("hex");
        assert.equal(hash,info.sha256,label);
        assert(!unique.has(hash),"duplicate spoken group "+label);
        unique.add(hash);
        seen.set(label,cue.file);
      }
      assert.equal(seen.get(label),cue.file);
    }
    for(const [slot,term] of parts.entries()){
      for(let j=slot+1;j<parts.length;j++){
        const flipped=parts.slice();
        flipped[slot]=parts[j];flipped[j]=term;
        checkChoices(flipped,[],true);
        reordered++;
        for(const k of [0,1]){
          const both=parts.slice();
          both[slot]=extra[k];both[j]=extra[1-k];
          checkChoices(both,[k,1-k]);
          multiple++;
        }
      }
      for(const word of extra){
        const changed=parts.slice();
        changed[slot]=word;
        const n=extra.indexOf(word), idx=parts.length+n;
        checkChoices(changed,[n],false,{slot,other:n});
        assert.equal(match(changed,"",true),null);
        assert.equal(match(changed,"..."),null);
        assert.equal(match([],game.join(lang,changed)+"xyz"),null);
        // An old set of tapped tiles cannot override a new typed answer.
        assert.deepEqual(choices(changed,"..."),{extras:[],reordered:false});
        assert.deepEqual(choices([],game.join(lang,changed)+"xyz").extras,[]);
        const otherSpellings=item.forms?.[idx] || [];
        for(const spelling of otherSpellings){
          const alternate=changed.slice(); alternate[slot]=spelling;
          const text=game.join(lang,alternate);
          assert.equal(game.accepts(item,text),false,text);
          assert.deepEqual(result([],text),[slot],text);
          assert.deepEqual(choices([],text),{extras:[n],reordered:false},text);
          assert.deepEqual(match([],text),{slot,other:n},text);
          otherForms++;
        }
        assert.deepEqual(result(changed),[slot],id+" buttons "+slot);
        assert.deepEqual(result([],game.join(lang,changed)),[slot],id+" typed "+slot);
        swaps++; typed++;
      }
      const left=parts.filter((_,i)=>i!==slot);
      checkChoices(left);
      assert.deepEqual(result(left),[slot],id);
      assert.deepEqual(result([],game.join(lang,left)),[slot],id+" missing "+slot);
      omitted++; typed++;
    }
    for(const word of extra){
      for(let slot=0;slot<=parts.length;slot++){
        const addedWord=parts.slice();
        addedWord.splice(slot,0,word);
        checkChoices(addedWord,[extra.indexOf(word)]);
        assert.deepEqual(result(addedWord),[],id+" extra "+slot);
        assert.deepEqual(result([],game.join(lang,addedWord)),[],id+" typed extra "+slot);
        added++;
      }
    }
  }
  assert.equal(unique.size,1206);
  assert.equal(reordered,884);
  assert.equal(multiple,1768);
  assert.equal(otherForms,180);
  assert.equal(alternatives.size,512);
  console.log("LISTEN_CHOICES_OK",alternatives.size,"choices",reordered,"orders",multiple,"double swaps",otherForms,"alternate spellings");
  assert.equal(unique.size,Object.keys(catalog.clips).length);
  assert.equal(omitted,810);
  assert.equal(swaps,1620);
  assert.equal(typed,2430);
  assert.equal(added,2148);
  const hear=(lang,n,g)=>game.sentence(lang,n,"phrase-"+lang+n+"-"+g);
  for(const compound of ["long-term","long term"]){
    const text="Even so, its "+compound+" benefits remain uncertain.";
    assert(game.accepts(hear("en",6,"01"),text,false),text);
  }
  for(const [lang,n,g,text,slots] of [
    ["en",4,"11","Will the meeting still begin at 8:30?",[2]],
    ["en",0,"00","A glass of coffee, please!",[0,1]],
    ["en",0,"00","A glass of water, thanks.",[0,2]],
    ["en",0,"00","A very big cup of water please",[]],
    ["ja",2,"11","工事が終わるまで台所は閉めます。",[0,3]],
    ["ko",2,"13","모둠마다 사회자를 두 명 정하세요.",[1,3]],
    ["ko",7,"10","사과 5개 주세요.",[1]],
    ["ja",0,"10","明日、駅に会いましょう。",[1]],
    ["ja",4,"00","急なほうしんてんかんが余儀なくされました。",[0]]
  ])assert.deepEqual(game.reviewParts(game.phraseAnswer(hear(lang,n,g),[],text,false)).slots,slots,text);
  const coffee=game.corrections(hear("en",0,"00"),[],"A glass of coffee, please!");
  assert.deepEqual(marked(coffee.got),["glass","coffee"]);
  assert.deepEqual(marked(coffee.need),["cup","water"]);
  const contracted=hear("ja",2,"03");
  const typo="代わりに打つ合せの内容を聞いておいてもらえませんか？";
  assert.deepEqual(marked(game.corrections(contracted,[],typo).need),["ち"]);
  assert.deepEqual(game.reviewParts(game.phraseAnswer(contracted,[],typo,false)).slots,[1]);
  for(const [level,g,text,read,slots,repeat] of [
    [2,"22","今度こそみんなでかけられるといいですね。",false,[1,2],"で"],
    [3,"12","念のため、不足がないかくにんしましょう。",true,[0,2],"か"],
    [3,"21","人数だけでは負担はんだんできません。",false,[1,2],"は"],
    [3,"21","負担は人数だけではんだんできません。",true,[0,2],"は"]
  ]){
    const row=game.phraseAnswer(hear("ja",level,g),[],text,read);
    assert.deepEqual(game.reviewParts(row),{slots,repeat},text);
  }
  assert.notEqual(hear("ko",7,"20").cues.at(-1).note,hear("ko",8,"12").cues.at(-1).note);
  const omission=game.corrections(hear("ja",2,"01"),[],"代わりにもらえませんか");
  assert.deepEqual(marked(omission.need),["会議に出て"]);
  console.log("LISTEN_CUES_OK",unique.size,"clips",typed+added,"typed",swaps,"substitutions",omitted,"omissions",added,"insertions");
}
function interruptedSentences(){
  let count=0;
  for(const lang of ["ko","en","ja"]){
    for(let level=0;level<api.labels[lang].length;level++){
      for(const scene of game.episodes({},lang,level).list){
        const rows=scene.lines.map((item,i)=>{
          const {parts,extra}=item,words=parts.concat(extra);
          const bank=words.map((_,n)=>n).reverse();
          const selected=parts.map((part,n)=>i===0 && n===0?extra[0]:part);
          return {source:JSON.stringify([parts,extra]),bank,picked:selected.map(s=>bank.indexOf(words.indexOf(s))),
            text:i===1?item.term:"",typing:i===1,read:i===2};
        });
        const stored={rows,kana:lang==="ja",feedback:false};
        const result=game.interrupted(scene,structuredClone(stored));
        assert.equal(result.pos,2);
        assert.deepEqual(result.first.map(r=>r.answer),["miss","hit"]);
        assert.equal(result.current.read,true);
        assert.equal(result.current.order[result.current.picked[0]],scene.lines[2].parts[0]);
        const feedback=game.interrupted(scene,{...stored,rows:rows.slice(0,2),feedback:true});
        assert.equal(feedback.pos,1);
        assert.equal(feedback.typing,true);
        assert.equal(feedback.first[1].typed,scene.lines[1].term);
        assert.equal(game.interrupted(scene,{...stored,feedback:true}),null);
        const old=rows[0];
        const failed={...old,answer:"hit",correct:true};
        const only={...stored,rows:[failed],feedback:true};
        assert.equal(game.interrupted(scene,only).first[0].answer,"miss");
        assert.equal(game.interrupted(scene,{...only,rows:[{...failed,read:true}]}).first[0].answer,"read");
        const invalid=[{source:"earlier version"},{picked:[0,0]},{picked:[old.bank.length]},
          {bank:[...old.bank,1]},{bank:old.bank.map(()=>0)},{typing:true,text:" "},{text:"x".repeat(161)},
          {read:0},{insert:-1},{insert:old.picked.length},{picked:[]},{bank:null},{typing:undefined}];
        for(const patch of invalid)
          assert.equal(game.interrupted(scene,{...only,rows:[{...old,...patch}]}),null);
        for(const bad of [null,{},true,{...only,rows:[]},{...only,rows:[null]},{...only,kana:null}])
          assert.equal(game.interrupted(scene,bad),null);
        count++;
      }
    }
  }
  assert.equal(count,99);
  console.log("LISTEN_INTERRUPTION_OK",count,"level/scene pairs, position, first answers, stale inputs");
}
interruptedSentences();

const journal={
  listenPractice:{en0:{last:{day:before,heard:2,hits:1,ids:["a","b","c"]}},
    "phrases-en0":{last:{day,heard:1,hits:1,ids:["line"]}}},
  storyChecks:{"en0-0":{day:before,pick:0},"en0-1":{day,pick:1}},
  storyHints:{"en0-0":{day,variant:1}}
};
const recent=game.recent(journal,"en",0,day);
assert.deepEqual(recent,[
  {kind:"words",day:before,hits:1,heard:2,read:1},
  {kind:"pieces",day,hits:1,heard:1,read:0},
  {kind:"story",day,hits:0,heard:1,read:1}
]);
assert.deepEqual(game.recent(journal,"ja",0,day),[]);
assert.deepEqual(game.recent(journal,"en",1,day),[]);
assert.deepEqual(game.recent({storyHints:journal.storyHints},"en",0,day),
  [{kind:"story",day,hits:0,heard:0,read:1}]);
let seed=41891;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const combine=parts=>parts.map(p=>p.text).join("");
const marked=parts=>parts.filter(p=>p.mark).map(p=>p.text);
let wrongChoices=0, singleEdits=0;
const writtenCounts={ko:0,en:0,ja:0};
function checkSpellings(item){
  let forms=[item.term,...(item.numbers || [])];
  if(item.lang==="ja"){
    forms=[""];
    for(const [i,chunk] of item.parts.entries()){
      const options=new Set([chunk,item.kana[i],...(item.forms?.[i] || [])]);
      forms=forms.flatMap(prefix=>Array.from(options,word=>prefix+word));
    }
  }
  assert.equal(new Set(forms).size,forms.length,item.id);
  for(const text of forms){
    assert(game.accepts(item,text),item.id+" "+text);
    assert(game.accepts(item,text,true),item.id);
    assert(!game.accepts(item,text+"z"),item.id);
    assert.deepEqual(game.typedDiff(item,text).filter(x=>!x.same),[],item.id+" "+text);
  }
  writtenCounts[item.lang]+=forms.length;
}
function checkCorrections(item){
  checkSpellings(item);
  const {lang,parts,extra,display,term,kana,id}=item;
  assert(display,id);
  if(lang==="ja"){
    const marks=game.marksAfter(item);
    assert.equal(parts.map((p,i)=>p+marks[i]).join(""),display,id);
    assert.match(display,/[。？]$/u);
  }
  for(const text of [display,term,...(kana?[kana.slice(0,parts.length).join("")]:[])]){
    const {got,need}=game.corrections(item,[],text);
    assert.equal(combine(got),text,id);
    assert.deepEqual(marked(got.concat(need)),[],id);
  }
  // One missing word or syllable shouldn't move the rest of the highlights.
  const en=lang==="en", units=en?term.split(/[ -]+/u):Array.from(term.replace(/\s/gu,""));
  for(let i=0;i<units.length;i++){
    for(const replacement of ["",en?"test":lang==="ja"?"を":"를"]){
      const edit=units.slice();
      if(replacement)edit[i]=replacement;
      else edit.splice(i,1);
      const answer=edit.join(en?" ":"");
      if(game.accepts(item,answer))continue;
      const {got,need}=game.corrections(item,[],answer);
      assert.equal(combine(got),answer,id);
      assert(marked(need).length+marked(got).length>0,id);
      assert(marked(need).length<=1 && marked(got).length<=1,id);
      singleEdits++;
    }
  }
  // Exercise both decoys in every position. An insertion can be wrong
  // even if nothing needs to be added to the reference line.
  for(let i=0;i<parts.length;i++)for(const decoy of extra){
    const picked=parts.slice();
    picked[i]=decoy;
    const answer=game.join(lang,picked);
    assert(!game.accepts(item,answer),id);
    const {got,need}=game.corrections(item,picked,"");
    assert.equal(combine(got),answer,id);
    assert.equal(combine(need),display,id);
    assert(marked(got.concat(need)).length,id);
    const typed=game.corrections(item,[],answer);
    assert.equal(combine(typed.got),answer,id);
    assert(marked(typed.got.concat(typed.need)).length,id);
    wrongChoices++;
  }
}
function exerciseLines(lang,level,unique){
  const {list,next}=game.episodes({},lang,level);
  assert.equal(next.scene,0);
  assert.equal(list.length,3);
  assert.equal(new Set(list.map(scene=>scene.cover)).size,3);
  assert(list.every(s=>/^art-(life|work|city) col-[0-2] row-[0-2]$/.test(s.cover)));
  const completed={storyChecks:Object.fromEntries(list.map(s=>[lang+level+"-"+s.scene,{day,pick:0}]))};
  for(const s of list){
    assert.equal(game.stories(completed,lang,level,day,s.scene).next.scene,(s.scene+1)%3);
  }
  const sentences=[];
  for(const scene of list){
    assert.equal(scene.lines.length,3);
    const {question,followUp,twist,changedLine}=scene;
    const quizzes=[question,followUp,twist];
    assert.equal(new Set(quizzes.map(q=>q.evidence)).size,3);
    assert.equal(new Set(quizzes.map(q=>q.choices[0])).size,3);
    assert.equal(new Set(quizzes.map(q=>q.prompt)).size,3);
    assert.notEqual(changedLine.term,scene.lines[twist.evidence].term);
    for(const quiz of quizzes){
      assert(quiz?.prompt && quiz.why && quiz.choices.length===3);
      assert.equal(new Set(quiz.choices).size,3);
      const clue=quiz===twist?changedLine:scene.lines[quiz.evidence];
      assert(clue && quiz.cue);
      assert.equal((clue.display || clue.term).split(quiz.cue).length,2);
      if(lang==="ko" && level===0)for(const key of quiz.choices){
        assert(window.youngPictures[key],"missing art for "+key);
      }
    }
    assert.notEqual(question.prompt,followUp.prompt);
    assert.notEqual(question.choices[0],followUp.choices[0]);
    assert.notEqual(question.evidence,followUp.evidence);
    const initial=game.stories({},lang,level,day).list[scene.scene];
    const extended=(lang==="ja" && level>=5) || (lang==="en" && level>=7);
    assert.equal(initial.variant,extended?1:0);
    assert.deepEqual(initial.question,extended?followUp:question);
    for(const variant of [0,1,2]){
      for(const pick of [0,1,2]){
        const saved={storyChecks:{[initial.key]:{day:before,pick,variant,slot:2}}};
        const again=game.stories(saved,lang,level,before).list[scene.scene];
        assert.equal(again.variant,variant);
        assert(!again.due && !again.alternate);
        const nextDay=game.stories(saved,lang,level,day).list[scene.scene];
        assert.equal(nextDay.due,pick!==0);
        assert.equal(nextDay.alternate,pick===0);
        assert.equal(nextDay.variant,pick===0?(variant+1)%3:variant);
        assert.deepEqual(nextDay.question,quizzes[nextDay.variant]);
        for(const attempt of [again,nextDay]){
          assert.equal(attempt.lines.length,3);
          assert.deepEqual(attempt.lines,scene.lines.map((l,i)=>
            attempt.variant===2 && i===twist.evidence?changedLine:l));
        }
      }
    }
    for(const item of [...scene.lines,changedLine]){
      const {id,parts,extra,term,kana}=item;
      assert.deepEqual(game.sentence(lang,level,id),item);
      assert.equal(new Set(parts.concat(extra)).size,parts.length+2);
      assert.equal(game.accepts(item,term),true);
      assert.equal(game.accepts(item,item.display || term),true);
      if(!unique.has(id))checkCorrections(item);
      assert.equal(game.accepts(item,term+" x"),false);
      assert.equal(game.accepts(item,""),false);
      if(lang==="ja"){
        assert.equal(kana.length,parts.length+extra.length);
        assert.equal(new Set(kana).size,kana.length,id);
        assert(game.accepts(item,kana.slice(0,parts.length).join("")),id);
        assert(game.accepts(item,parts[0]+kana.slice(1,parts.length).join("")),id);
      }
      for(const order of item.alsoRead || []){
        const other=order.map(i=>item.parts[i]).join("");
        assert(!game.accepts(item,other),id);
        assert(game.accepts(item,other,true),id);
        const alternative=order.map(i=>parts[i]);
        const accepted=game.corrections(item,alternative,"",true);
        assert.deepEqual(marked(accepted.got.concat(accepted.need)),[],id);
        const miss=alternative.slice(0,-1).concat(extra[0]);
        assert.equal(game.tileDiff(item,miss,true).filter(x=>!x.same).length,1,id);
        assert(game.tileDiff(item,miss).filter(x=>!x.same).length>1,id);
        const nearly=other.slice(0,-1)+"ぬ";
        assert.equal(game.typedDiff(item,nearly,true).filter(x=>!x.same).length,1,id);
        assert(game.typedDiff(item,nearly).filter(x=>!x.same).length>1,id);
      }
      const edits=parts.slice();
      edits.splice(1,1);
      const marks=game.difference(parts,edits).filter(row=>!row.same);
      assert.deepEqual(marks,[{need:parts[1]}],id);
      assert.equal(game.difference(parts,[extra[0],...parts]).filter(row=>!row.same).length,1);
      assert.equal(game.difference(parts,parts).filter(row=>!row.same).length,0);
      let previous=[];
      for(let n=0;n<60;n++){
        const tiles=game.tiles(item,previous,random);
        assert.notDeepEqual(previous,tiles,id);
        assert.deepEqual(tiles.slice().sort(),parts.concat(extra).sort());
        assert.notDeepEqual(tiles.filter(t=>parts.includes(t)),parts,"answer shown in order "+id);
        previous=tiles;
      }
      sentences.push(term);
      unique.add(id);
    }
  }
  assert.equal(new Set(sentences).size,12);
  const record={solved:list[0].lines.map(t=>t.id),last:{ids:[list[0].lines[0].id]}};
  const profile={listenPractice:{["phrases-"+lang+level]:record}};
  const view=game.episodes(profile,lang,level);
  assert.equal(view.next.scene,1);
  assert.equal(view.list[0].count,3);
  assert.equal(game.sentence(lang,level,"phrase-ja0-33"),null);
  assert.equal(game.sentence(lang,level,"toString"),null);
}
// A learner with just one completed vocabulary set must be able to keep
// listening, through the menu or the result screen, without an A/B loop.
function rotation(lang,level,all,size){
  const band=lang+level;
  const seed=all.slice(0,size).map(e=>e.id);
  const group=all.slice(0,size);
  for(const source of [()=>0,()=>0.99999,random]){
    const test=game.recallOrder(group,source);
    assert.notDeepEqual(test,group);
    assert.deepEqual(new Set(test),new Set(group));
    assert.deepEqual(group.map(e=>e.id),seed,"the preview order changed");
  }
  const p={};
  api.select(p,lang,level);
  p.gradedVocab.runs[band]={phase:"done",queue:seed,missed:[],size};
  for(const mode of ["words","more"]){
    const seen=new Set();
    let prev=[];
    p.listenPractice={};
    for(let i=0;i<=Math.ceil(all.length/size);i++){
      const from=mode==="more" && prev.length?prev:[];
      const result=game.wordBatch(p,lang,level,i?mode:"words",day,from);
      const ids=result.batch.map(e=>e.id);
      assert.equal(ids.length,size,band);
      assert.equal(new Set(ids).size,size);
      assert(!ids.some(id=>prev.includes(id)),band+" repeated its previous set in "+mode);
      for(const id of ids){
        if(seen.size<all.length)assert(!seen.has(id),band+" repeated too soon: "+id);
        seen.add(id);
      }
      p.listenPractice[band]={serial:i+1,last:{day,ids,hits:size,heard:size},pending:{}};
      prev=ids;
    }
    assert.equal(seen.size,all.length,band);
  }
  // Yesterday's miss is checked by ear. Today's miss is not due yet.
  // Neither may be revealed on a free-play preview or used as a distractor.
  const blocked=[seed[0],seed[1]];
  p.listenPractice[band]={serial:1,last:{day:before,ids:seed,hits:size-2,heard:size},
    pending:{[seed[0]]:before,[seed[1]]:day}};
  const hold=all.slice(size,size+2).map(e=>e.id);
  p.gradedVocab.paused={[band]:{queue:hold}};
  const snapshot=JSON.stringify(p);
  for(const mode of ["words","more"]){
    const {batch,available}=game.wordBatch(p,lang,level,mode,day);
    assert.equal(batch.length,size);
    assert(available.concat(batch).every(e=>![...blocked,...hold].includes(e.id)),band);
  }
  const retry=game.wordBatch(p,lang,level,"review",day);
  assert.deepEqual(retry.batch.map(e=>e.id),[blocked[0]]);
  assert.equal(snapshot,JSON.stringify(p));
}
async function main(){
  let bands=0, total=0;
  const unique=new Set();
  for(const lang of ["ko","en","ja"]){
    await api.load(lang);
    for(let level=0;level<api.labels[lang].length;level++){
      const p={};
      api.select(p,lang,level);
      const all=api.deck(lang,level), band=lang+level;
      const shelf=game.shelf(lang,level);
      assert.equal(shelf.situations,{ko:[2,3,4,5,6,8,9],en:[2,3,4,5,6,8,9,10,11,12],ja:[2,3,4,7,8,9]}[lang].includes(level),band);
      assert.equal(shelf.meaningFirst,{ko:[0,4,5,6,9],en:[4,5,6,10,11,12],ja:[2,3,4,7,8,9]}[lang].includes(level),band);
      rotation(lang,level,all,api.batchSize(p,lang));
      const first=game.wordBatch(p,lang,level,"words",day);
      assert(first.batch.length===api.batchSize(p,lang));
      assert.deepEqual(first.batch,all.slice(0,first.batch.length));
      const ids=first.batch.map(e=>e.id);
      const next=game.wordBatch(p,lang,level,"more",day,ids);
      assert(next.batch.every(e=>!ids.includes(e.id)),"no new entries "+band);
      exerciseLines(lang,level,unique);
      api.start(p,lang,Date.now());
      const run=api.current(p,lang);
      const held=game.wordBatch(p,lang,level,"words",day);
      assert(held.available.every(e=>!run.queue.includes(e.id)),band);
      p.listenPractice={[band]:{pending:{[ids[0]]:before,[ids[1]]:day}}};
      assert.equal(game.pending(p,lang,level,false,day).length,0);
      run.missed=[ids[1]];run.phase="done";
      assert.deepEqual(game.pending(p,lang,level,false,day),[ids[0]]);
      assert.deepEqual(game.wordBatch(p,lang,level,"review",day).batch.map(e=>e.id),[ids[0]]);
      assert.equal(game.wordBatch(p,lang,level,"round",day).batch[0].id,ids[1]);
      const snapshot=JSON.stringify(p);
      for(const target of all){
        const options=game.wordChoices(target,[target],all,[],random);
        assert.equal(options.length,3,target.id);
        const normalized=e=>(e.reading || e.term).normalize("NFKC").toLowerCase();
        assert.equal(new Set(options.map(normalized)).size,3,target.id);
        assert.equal(new Set(options.map(e=>e.meaning)).size,3,target.id);
        assert.ok(options.includes(target));
        assert(options.every(e=>e.band===band));
        const again=game.wordChoices(target,[target],all,options,random);
        assert.notEqual(again.indexOf(target),options.indexOf(target),target.id);
      }
      assert.equal(game.wordChoices(all[0],[all[0]],[]).length,0);
      assert.equal(snapshot,JSON.stringify(p),"preview mutated a learner");
      bands++;
      total+=all.length;
    }
  }
  assert.equal(bands,33);
  console.log("LISTEN_ROTATION_OK",bands,"levels, full cycles from menu and result, pending words hidden");
  assert.equal(unique.size,264);
  checkParts(unique);
  checkTwoMisses(unique);
  checkSpokenAlignment(unique);
  const here=api.getEntry("en/here"),hear=api.getEntry("en/hear");
  assert(here && hear);
  assert.deepEqual(game.wordChoices(here,[here,hear],[]),[],"here and hear sound the same");
  assert(!game.wordChoices(here,[hear],api.deck("en",0)).includes(hear));
  for(const [a,b] of [["おお","オウ"],["みず","ミズ"],["ばれい","バレー"]]){
    const pair=[a,b].map((reading,i)=>({reading,term:String(i),band:"ja0",meaning:String(i)}));
    assert.equal(game.wordChoices(pair[0],pair,[]).length,0);
  }
  assert.equal(game.accepts(game.sentence("ja",0,"phrase-ja0-01"),"これわあまいですか"),false);
  assert.equal(game.accepts(game.sentence("ja",0,"phrase-ja0-01"),"これはあまいですか？"),true);
  assert.equal(game.accepts(game.sentence("ja",0,"phrase-ja0-00"),"すみません、おみずおください"),false);
  assert.equal(game.accepts(game.sentence("en",0,"phrase-en0-00"),"A CUP OF WATER please!"),true);
  assert.equal(game.accepts(game.sentence("en",0,"phrase-en0-00"),"a cup of waterplease"),false);
  assert.deepEqual(game.typedDiff(game.sentence("ja",0,"phrase-ja0-01"),"これわあまいですか？")
    .filter(row=>!row.same),[{need:"は",got:"わ"}]);
  assert.deepEqual(game.typedDiff(game.sentence("en",0,"phrase-en0-00"),"A CUP of tea, please!")
    .filter(row=>!row.same),[{need:"water",got:"tea"}]);
  assert.deepEqual(game.typedDiff(game.sentence("ko",0,"phrase-ko0-00"),"발을씻어요.")
    .filter(row=>!row.same),[{need:"손",got:"발"}]);
  for(const [lang,id,answer,bad,expected,full] of [
    ["en","00","A CUP of tea, please!","tea","water","A cup of water, please."],
    ["ja","01","これわあまいですか？","わ","は","これはあまいですか？"],
    ["ja","00","すみません、おちゃをください！","ちゃ","みず","すみません、おみずをください。"],
    ["ko","00","발을씻어요.","발","손","손을 씻어요."],
    ["ko","01","손수건으로 닦아요.","손","","수건으로 닦아요."]
  ]){
    const item=game.sentence(lang,0,"phrase-"+lang+"0-"+id);
    const {got,need}=game.corrections(item,[],answer);
    assert.equal(combine(got),answer);
    assert.equal(combine(need),full);
    assert.deepEqual(marked(got),[bad]);
    assert.deepEqual(marked(need),expected?[expected]:[]);
  }
  assert.deepEqual(writtenCounts,{ko:124,en:96,ja:764});
  for(const [lang,level,id,right,wrong,got,need] of [
    ["ja",0,"00","すみません、お水をください。","すみません、お水おください。","お","を"],
    ["ja",0,"00","すみません、お水を下さい。","すみません、お茶をください。","茶","水"],
    ["ja",0,"10","明日駅で会いましょう。","明日駅に会いましょう。","に","で"],
    ["ja",0,"12","９時にそこへ行きます。","5時にそこへ行きます。","5","9"],
    ["ja",4,"00","急なほうしんてんかんを余儀なくされました。","急なほうしんてんかんが余儀なくされました。","が","を"],
    ["ko",7,"10","사과 3개 주세요.","사과 2개 주세요.","2","3"],
    ["en",1,"00","I would like 2 rolls, please.","I would like 3 rolls, please.","3","2"],
    ["en",1,"03","I would like ３ rolls,please.","I would like -3 rolls, please.","-3","3"],
    ["en",3,"01","A plumber can come between 10 and noon.","A plumber can come between 1.0 and noon.","1.0","10"],
    ["en",6,"13","Supporting documents must arrive within １０ business days.","Supporting documents must arrive within １．０ business days.","１．０","10"],
    ["en",4,"11","Will the meeting still begin at 9:30?","Will the meeting still begin at 9:3.0?","9:3.0","9:30"],
    ["en",4,"11","Will the meeting still begin at 09:30?","Will the meeting still begin at 8:30?","8:30","9:30"]
  ]){
    const item=game.sentence(lang,level,"phrase-"+lang+level+"-"+id);
    assert(game.accepts(item,right),right);
    assert(!game.accepts(item,wrong),wrong);
    const diff=game.corrections(item,[],wrong);
    assert.deepEqual(marked(diff.got),[got],wrong);
    assert.deepEqual(marked(diff.need),[need],wrong);
  }
  for(const [level,id] of [[5,"23"],[6,"01"]]){
    const item=game.sentence("en",level,"phrase-en"+level+"-"+id);
    for(const dash of [" "," - ","‐","‑","–","－"]){
      const variant=item.display.replace("-",dash);
      assert(game.accepts(item,variant),variant);
      assert(game.typedDiff(item,variant).every(d=>d.same),variant);
    }
  }
  const meet=game.sentence("ja",0,"phrase-ja0-10");
  assert(game.accepts(meet,"駅で明日会いましょう。",true));
  assert(!game.accepts(meet,"駅で明日会いましょう。"));
  assert(!game.accepts(meet,"明日駅で合いましょう。"));
  console.log("DICTATION_FORMS_OK",writtenCounts);
  assert.equal(wrongChoices,1620);
  console.log("LISTEN_DECK_OK",total,"words,",bands,"bands,",unique.size,"sentences,",wrongChoices,"tile changes,",singleEdits,"typing changes");
  const file=path.join(base,"tools/data/listening-voices.json");
  const clips=JSON.parse(fs.readFileSync(file,"utf8")).clips;
  const audio=path.join(base,"site/listen");
  assert.equal(fs.readdirSync(audio).filter(name=>name.endsWith(".mp3")).length,264);
  const hashes=new Set();
  for(const id of unique){
    const short=id.slice(7), info=clips[short];
    assert.equal(info.listening,"checked");
    assert.equal(info.style,"F1");
    assert(info.ms>=550 && info.ms<=8500,short);
    assert(info.peak>.18 && info.peak<.99,short);
    assert.equal(info.sample_rate,24000);
    assert.equal(info.channels,1);
    const digest=crypto.createHash("sha256").update(fs.readFileSync(path.join(audio,id+".mp3"))).digest("hex");
    assert.equal(digest,info.sha256,short);
    assert(!hashes.has(digest),"duplicate audio "+short);
    hashes.add(digest);
    if(info.lang==="ja"){
      const item=game.sentence("ja",Number(short[2]),id);
      const spelling=item.kana.slice(0,-2).join("");
      const sounds=info.spoken.replace(/、/gu,"");
      assert.equal(spelling.length,sounds.length,short);
      for(let i=0;i<spelling.length;i++){
        assert(spelling[i]===sounds[i] || ["はわ","へえ","をお"].includes(spelling[i]+sounds[i]),short);
      }
    }
  }
  console.log("LISTEN_SPEECH_OK",hashes.size,"individual reviewed recordings");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
