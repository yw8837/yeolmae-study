"use strict";
const assert=require("node:assert/strict");
global.window=global;
for(const lang of ["en","ja"]) for(const prefix of ["graded-","graded-ref-","recall-"]) require("../site/"+prefix+lang);
require("../site/corrections");
require("../site/ja-answers");
require("../site/course-sounds");
global.wanakana=require("../site/vendor/wanakana-5.3.1.min");
require("../site/kana-input");
require("../site/graded-practice");
require("../site/scene-play");
require("../site/graded-view");
window.Harvest={fruit:()=>""};
window.RecallPlay={launchLabel:()=>""};
window.StudyTrip={label:()=>""};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const api=GradedVocab, now=1800000000000;
const render=(p,lang)=>renderGradedVocab({profile:p,studyLang:lang},{esc,go:()=>"",icon:()=>"",number:String,growingSeed:()=>"",studyWeek:()=>"",refresh(){},sheet:()=>""});
function firstMiss(lang,level,typed) {
  const p={}; api.select(p,lang,level); api.start(p,lang,now);
  const r=api.current(p,lang); while(r.phase==="teach") api.advance(p,lang);
  const e=api.entryFor(r); api.assess(p,lang,typed,true,now);
  return {p,r,e};
}
function toRetry({p,r},lang) {
  api.advance(p,lang);
  while(r.pos<r.size) {api.assess(p,lang,api.entryFor(r).id,false,now); api.advance(p,lang);}
}
function questionDrafts() {
  for(const [lang,level,part] of [["ja",4,"しゅ"],["en",1,"ab"]]) {
    const p={}; api.select(p,lang,level); api.start(p,lang,now);
    const r=api.current(p,lang);
    assert.equal(api.setDraft(r,part),false);
    while(r.phase==="teach") api.advance(p,lang);
    api.setWriting(p,lang,true);
    const score=structuredClone(p.gradedVocab.cards);
    assert.ok(api.setDraft(r,part));
    assert.equal(api.draftText(r),part);
    assert.equal(api.setDraft(r,part),false);
    assert.ok(api.valid(p.gradedVocab));
    assert.deepEqual(p.gradedVocab.cards,score);
    const saved=structuredClone(p), restored=api.current(saved,lang);
    assert.equal(api.draftText(restored),part);
    assert.ok(api.setDraft(restored,""));
    assert.ok(!restored.answerDraft);
    for(const bad of [null,{},15,"x".repeat(121),"a\nb"]) {
      assert.equal(api.setDraft(r,bad),false);
      const test=structuredClone(p);
      api.current(test,lang).answerDraft.text=bad;
      assert.equal(api.valid(test.gradedVocab),false);
    }
    const draft=structuredClone(r.answerDraft);
    api.assess(p,lang,"",false,now);
    assert.ok(!r.answerDraft);
    toRetry({p,r},lang);
    assert.equal(r.queue[r.pos],draft.id);
    // An older client may have ignored the field as it advanced.
    r.answerDraft=draft;
    assert.equal(api.draftText(r),"");
    assert.ok(api.valid(p.gradedVocab));
    assert.ok(api.setDraft(r,part));
    api.assess(p,lang,api.entryFor(r).reading || api.entryFor(r).term,true,now);
    assert.ok(!r.answerDraft);
    assert.equal(api.setDraft(r,part),false);
  }
  console.log("QUESTION_DRAFT_OK local and restored fragment, bounded text, no carry into retry");
}
function japaneseVariants() {
  const hira=value=>api.matchReadingScript(value,"あ");
  const kata=value=>api.matchReadingScript(value,"ア");
  const due=(e,box=1)=>{
    const p={};
    api.select(p,"ja",Number(e.band.slice(2)));
    p.gradedVocab.cards[e.id]=[box,now-1];
    api.start(p,"ja",now,true);
    const r=api.current(p,"ja");
    assert.equal(api.entryFor(r),e);
    return {p,r};
  };
  for(const [s,k] of [
    ["nippOn","にっぽん"],["Ｔｓｕｉｔａｃｈｉ","ついたち"],["水をnomu","水をのむ"],
    ["kin'you","きんよう"],["go-ru","ごーる"],["きkoえる","きこえる"],["チカラ","チカラ"]
  ])assert.equal(KanaInput.convert(s),k);
  // Fully typed Japanese only. Never accept any of these as the reading
  // of a kanji card or infer another spelling from kana alone.
  const spellings=[
    ["ご飯","御飯"],["お茶","御茶"],["お金","御金"],["こじれる","拗れる"],
    ["朝ご飯","朝ごはん","朝御飯"],["昼ご飯","昼ごはん","昼御飯"],["晩ご飯","晩ごはん","晩御飯"],
    ["ありがとう","有難う","有り難う","有りがとう"],["かばん","鞄"],["いろいろ","色々"]
  ];
  let acceptedForms=0;
  for(const [term,...forms] of spellings){
    const e=api.getEntry("ja/"+term);
    for(const form of forms){
      assert.equal(api.accepts(e,"ja","context",form),true,form);
      assert.equal(api.accepts(e,"ja","term",form),!["かばん","いろいろ"].includes(term),term);
      assert.equal(api.accepts(e,"ja","reading",form),false);
      assert.equal(JapaneseAnswers.written({...e,reading:"ほか"},"context",form),false);
      acceptedForms++;
    }
  }
  assert.equal(acceptedForms,15);
  for(const value of ["下番","加番","革包","ご丼"])assert.equal(api.accepts(api.getEntry("ja/かばん"),"ja","context",value),false);
  for(const [correct,other] of [["保証","補償"],["補償","保障"],["保障","保証"],["暑い","熱い"],["清算","精算"]]){
    const e=api.getEntry("ja/"+correct), wrong=api.getEntry("ja/"+other);
    const {p,r}=due(e,2);
    assert.equal(api.assess(p,"ja",other,true,now).correct,false);
    assert.equal(api.writtenContrast(e,"reading",other),null);
    assert.equal(api.writtenContrast(e,"term","<"+other+">"),null);
    const html=render(p,"ja");
    assert.ok(html.includes("둘 다 가나로 쓰면") && html.includes("내가 쓴 단어") && html.includes(wrong.meaning),correct);
    assert.ok(!html.includes('class="answer-compare"'));
    const correction=api.corrections(p,"ja",r)[0];
    assert.ok(correction.explain.includes(wrong.meaning) && correction.accept(e.reading) && !correction.accept(other));
  }
  const school=api.getEntry("ja/学校");
  for(const value of ["がつこう","ガツコウ","ｶﾞﾂｺｳ"]){
    const {p,r}=due(school);
    assert.equal(api.assess(p,"ja",value,true,now).correct,false);
    assert.ok(render(p,"ja").includes("작은 っ도 한 박"),value);
    assert.ok(api.corrections(p,"ja",r)[0].explain.includes("작은 っ도 한 박"));
  }
  assert.match(api.writingHint({term:"図書",reading:"としょ"},"ja","トシヨ"),/작은 ょ/);
  assert.match(api.kanaSizeHint({reading:"じゆう"},"じゅう"),/ゆ 한 글자/);
  assert.match(api.kanaSizeHint({reading:"チケット"},"ちけつと"),/작은 ッ/);
  for(const v of ["がっこう","かつこう","がこう","がつ","<script>"])assert.equal(api.kanaSizeHint(school,v),"");
  console.log("JA_SPELLING_OK",acceptedForms,"written variants, sound-alike meanings and small kana");
  const audible=new Set();
  let senses=0, accepted=0, prompts=0;
  for(let level=0;level<api.labels.ja.length;level++){
    const cards=api.deck("ja",level);
    for(const e of cards){
      if(!e.reading || e.term===e.reading)continue;
      prompts++;
      assert.ok(e.meaning && !/[ぁ-ゖァ-ヺ]/u.test(e.meaning),e.term+" no kana in the reading prompt");
      const alt=JapaneseAnswers.others(e);
      if(!alt.length)continue;
      senses++;
      for(const spoken of JapaneseAnswers.sounds(e))audible.add(spoken);
      assert.equal(JapaneseAnswers.others({...e,reading:"?"}).length,0);
      assert.equal(JapaneseAnswers.others({...e,id:"ja/?"}).length,0);
      for(const a of alt){
        accepted++;
        for(const input of new Set([hira(a),kata(a)])){
          const {p,r}=due(e);
          assert.equal(api.modeFor(p,"ja",r,e),"reading");
          const prompt=render(p,"ja");
          assert.ok(prompt.includes(esc(e.meaning)),e.term+" sense should accompany the reading task");
          assert.ok(!prompt.includes(esc(a)) || e.term.includes(a),e.term+" no alternative hinted");
          assert.equal(api.choices(p,"ja",r,e,"reading").length,0,e.term+" no trivial single option");
          assert.equal(api.accepts(e,"ja","reading",input),true,e.term+" "+input);
          assert.equal(api.assess(p,"ja",input,true,now).correct,true,e.term+" "+input);
          const answer=render(p,"ja");
          assert.ok(answer.includes(a));
          assert.ok(!prompt.includes("읽기 모두 정답"));
          assert.ok(answer.includes(alt.length===1?"두 읽기 모두 정답":"세 읽기 모두 정답"),e.term);
          assert.equal(r.missed.length,0);
          assert.ok(api.valid(p.gradedVocab));
        }
        const {p}=due(e,0);
        assert.ok(api.assess(p,"ja",a,true,now).correct,e.term+" valid reading in written vocabulary");
      }
    }
  }
  assert.deepEqual([senses,accepted],[73,77]);
  for(const [term,other] of [
      ["一日","いちにち"],
      ["一月","ひとつき"],
      ["何時","いつ"],
      ["分","ぶん"],
      ["十","じゅう"],
      ["月","がつ"],
      ["空","から"],
      ["辛い","つらい"],
      ["角","つの"],
      ["市場","いちば"],
      ["人事","ひとごと"],
      ["分別","ぶんべつ"],
      ["経緯","たてよこ"],
      ["金","きん"],
      ["目下","もっか"],
      ["表","ひょう"],
      ["仮名","かな"],
      ["金星","きんぼし"],
      ["大勢","おおぜい"]]) {
    const e=api.getEntry("ja/"+term);
    const {p,r}=due(e);
    const clue=render(p,"ja");
    assert.ok(clue.includes(e.meaning));
    assert.ok(!clue.includes("reading-contrast"));
    const uses=StudyReadingScenes.byTerm[term];
    assert.deepEqual(new Set(Object.keys(uses)),new Set(["example","retry","review","other"]));
    if(term==="一日")assert.ok(clue.includes("달력에서 가장 흔한 읽기"));
    if(term==="分")assert.ok(clue.includes("5분을 말할 때"));
    for(const {text} of Object.values(uses))assert.ok(!clue.includes(text));
    assert.equal(uses.example.reading,e.reading);
    if(e.example)assert.equal(uses.example.text,e.example,term);
    assert.equal(uses.other.reading,other);
    assert.equal(api.accepts(e,"ja","reading",kata(other)),false,term);
    assert.equal(api.assess(p,"ja",kata(other),true,now).correct,false,term);
    const comparison=JapaneseAnswers.contrast(e,kata(other));
    const sounds=JapaneseAnswers.sounds(e,comparison);
    assert.equal(sounds.at(-1),other);
    for(const spoken of sounds)audible.add(spoken);
    const explanation=render(p,"ja");
    assert.equal(explanation.split('class="jp-audio"').length-1,sounds.length);
    assert.ok(explanation.includes("reading-contrast") && explanation.includes(other),term+" explain the other meaning");
    assert.ok(explanation.includes(uses.other.text) && explanation.includes("내 답은 언제 쓸까요?"),term);
    assert.equal(api.speech(p,"ja",true),uses.example.text);
    const interval=[...p.gradedVocab.cards[e.id]];
    const row=api.corrections(p,"ja",r)[0];
    assert.ok(row.prompt.includes(e.meaning) && row.accept(e.reading) && !row.accept(other),term+" correction");
    function checkScene(profile,role){
      const view=render(profile,"ja"), phrase=uses[role];
      assert.ok(view.includes(phrase.ko),term+" "+role);
      if(role==="retry")assert.ok(view.includes("새 문장으로 재도전"),term);
      if(term==="一日")assert.ok(view.includes("달력에서 가장 흔한 읽기"));
      if(term==="十")assert.ok(view.includes("일본 고유어"));
      if(term==="分")assert.ok(!view.includes("5분을 말할 때"));
      const parts=phrase.text.split(term);
      assert.ok(view.includes(parts.join('<strong class="retry-word">'+term+'</strong>')),term);
      assert.ok(!view.includes("data-reading-usage") && !view.includes("data-reading-index"));
      assert.equal(api.speech(profile,"ja",true),"");
      assert.ok(!view.includes(uses.other.text));
    }
    api.advance(p,"ja");
    checkScene(p,"retry");
    const retry=structuredClone(p);
    assert.ok(api.valid(retry.gradedVocab));
    checkScene(retry,"retry");
    assert.equal(api.assess(p,"ja",e.reading,true,now).correct,true,term);
    assert.equal(api.speech(p,"ja",true),uses.retry.text);
    assert.ok(!render(p,"ja").includes(uses.other.text));
    assert.deepEqual(p.gradedVocab.cards[e.id],interval,term+" preserve first answer");
    assert.equal(r.missed.length,1);
    api.advance(p,"ja");
    assert.equal(r.phase,"done");
    const at=interval[1]+1;
    api.start(p,"ja",at,true);
    assert.equal(api.current(p,"ja").phase,"ask");
    checkScene(p,"review");
    assert.ok(api.assess(p,"ja",e.reading,true,at).correct);
    assert.equal(api.speech(p,"ja",true),uses.review.text);
    assert.ok(!p.gradedVocab.readingReviews?.[e.id]);
  }
  const bank=require("../tools/data/graded-ja-voices.json");
  const linked=new Set([...Object.keys(bank.reuse),...Object.values(bank.clips).map(c=>c.spoken)]);
  const known=new Set(["く","し"]);
  for(const name of ["word","course"]){
    for(const [id,c] of Object.entries(require("../tools/data/"+name+"-voices.json").clips)){
      if(c.lang==="ja" && !/^(?:echo|kana)-/.test(id))known.add(c.spoken);
    }
  }
  assert.equal(audible.size,185);
  assert.deepEqual(new Set([...audible].filter(s=>!known.has(s))),linked);
  for(const [a,b] of [["零","ゼロ"],["空地","空き地"]]){
    const e=api.getEntry("ja/"+a);
    const {p,r}=due(e);
    r.queue.push("ja/"+b);
    r.size++;
    assert.equal(api.choices(p,"ja",r,e,"reading").length,0);
  }
  const e=api.getEntry("ja/経緯");
  const {p,r}=due(e);
  assert.equal(api.assess(p,"ja","イキサ",true,now).correct,false);
  assert.ok(api.corrections(p,"ja",r)[0].accept("イキサツ"));
  assert.ok(!render(p,"ja").includes("reading-contrast"));
  console.log("READING_VARIANTS_OK",prompts,"prompts",senses,"senses",accepted,"alternate readings, 19 contrasts with retry and due-date examples");
}
(async()=>{
  await Promise.all([api.load("en"),api.load("ja")]);
  questionDrafts();
  japaneseVariants();
  const kana=firstMiss("ja",4,"しゅじ"), initial=structuredClone(kana.p.gradedVocab.cards[kana.e.id]);
  let html=render(kana.p,"ja");
  assert.match(html,/이 부분만 달라요/);
  assert.match(html,/しゅ<mark>じ<\/mark>/);
  assert.match(html,/しゅ<mark>し<\/mark>/);
  assert.equal((html.match(/class="answer-compare"/g)||[]).length,1);
  toRetry(kana,"ja");
  html=render(kana.p,"ja");
  assert.match(html,/새 문장으로 재도전 · 1 \/ 1/);
  assert.match(html,/밑줄 친 말은 어떻게 읽을까요/);
  assert.ok(api.retryScene("ja",kana.r,kana.e));
  assert.notEqual(ScenePlay.fill(api.retryScene("ja",kana.r,kana.e),"ja").text,kana.e.example);
  api.assess(kana.p,"ja","シュシ",true,now);
  assert.deepEqual(kana.p.gradedVocab.cards[kana.e.id],initial,"Retry preserves first score and due date");
  assert.equal(kana.r.missed.length,1);
  html=render(kana.p,"ja");
  assert.match(html,/이번엔 읽기를 맞혔어요/);
  assert.match(html,/しゅ<mark>し<\/mark>/);
  assert.ok(!html.includes("しゅじ") && !html.includes("シュシ"));
  assert.ok(html.includes("趣旨의 마지막 し에는 탁점(゛)이 없어요."));
  assert.ok(!html.includes("趣向"),"Keep the reading correction focused on the sound");
  const language=api.getEntry("ja/外国語");
  assert.equal(api.writingHint(language,"ja","ガイゴクゴ"),"外国語의 3번째 こ에는 탁점(゛)이 없어요.");
  assert.equal(api.writingHint(api.getEntry("ja/経緯"),"ja","いきさつ"),"");
  assert.match(api.writingHint(api.getEntry("ja/経緯"),"ja","いぎさつ"),/2번째 き/);
  assert.match(api.writingHint({term:"apple"},"en","aple"),/3번째 자리에/);
  assert.match(api.writingHint({term:"ice cream"},"en","icecream"),/띄어쓰기/);
  assert.match(api.writingHint({term:"lunch"},"en","lunhc"),/4번째와 5번째/);
  assert.match(api.writingHint({term:"사과"},"ko","사과아"),/3번째 글자를 빼고/);
  assert.match(api.writingHint({term:"사과"},"ko","사가"),/2번째 글자만/);
  for(const typed of ["apple","APPLE","  ","peach","<script>"])assert.equal(api.writingHint({term:"apple"},"en",typed),"");
  assert.equal(api.readingMarkHint({term:"学校",reading:"がっこう"},"かっこう"),"学校의 밑줄 친 が에는 탁점(゛)이 있어요.");
  assert.equal(api.readingMarkHint({term:"散歩",reading:"さんぽ"},"さんぼ"),"散歩의 마지막 ぽ에는 반탁점(゜)이 있어요.");
  for(const other of ["しゅし","しゅ","しゅち","じゅじ","<x>"])
    assert.equal(api.readingMarkHint(kana.e,other),"");
  const meaning=api.retryScene("ja",kana.r,kana.e).after;
  assert.equal(html.split(esc(meaning)).length,2,"Keep the new sentence's meaning once, after the reading");
  const pick=firstMiss("ja",4,"シュジ");
  toRetry(pick,"ja");
  api.setWriting(pick.p,"ja",false);
  api.assess(pick.p,"ja",pick.e.id,false,now);
  const viaChoice=render(pick.p,"ja");
  assert.match(viaChoice,/しゅ<mark>し<\/mark>/);
  assert.ok(!viaChoice.includes("シュジ") && !viaChoice.includes("직접"));
  assert.ok(viaChoice.includes("탁점(゛)이 없어요."));
  const different=firstMiss("ja",4,"趣向");
  toRetry(different,"ja");
  api.assess(different.p,"ja","しゅし",true,now);
  assert.doesNotMatch(render(different.p,"ja"),/recovered-reading|읽기를 맞혔어요/);
  assert.ok(render(different.p,"ja").includes(esc(api.retryScene("ja",different.r,different.e).after)));
  const missedTwice=firstMiss("ja",4,"しゅじ");
  toRetry(missedTwice,"ja");
  api.assess(missedTwice.p,"ja","しゅじ",true,now);
  assert.doesNotMatch(render(missedTwice.p,"ja"),/recovered-reading|읽기를 맞혔어요/);
  // A finished round may offer a new use of a word, never its previous sentence.
  const repaired=api.retryScene("ja",kana.r,kana.e);
  api.advance(kana.p,"ja");
  const frozen=structuredClone(kana.p);
  const offers=api.followupScenes("ja",kana.r,now,kana.p.gradedVocab.cards);
  assert.ok(offers.length);
  for(const item of offers){
    assert.ok(item.options.some(o=>o.id===kana.e.id));
    assert.equal(item.cueOnly,false);
    assert.notEqual(item.sentence,repaired.sentence);
    assert.notEqual(ScenePlay.fill(item,"ja").text,kana.e.example);
    assert.ok(item.options.every(e=>kana.r.queue.slice(0,kana.r.size).includes(e.id)));
  }
  assert.ok(offers.some(item=>item.answer.id===kana.e.id));
  assert.ok(offers.some(item=>item.answer.id!==kana.e.id));
  assert.deepEqual(api.followupScenes("ja",kana.r,initial[1],kana.p.gradedVocab.cards),[]);
  assert.deepEqual(kana.p,frozen);
  assert.equal(kana.r.phase,"done","Only one retry is queued");
  assert.equal(api.valid(kana.p.gradedVocab),true);

  // A pre-update N1 round used this order. Reconstruct both an in-progress
  // question and its completed backup from the same seed.
  const legacy=firstMiss("ja",4,"しゅじ");
  toRetry(legacy,"ja");
  assert.equal(legacy.r.sceneVersion,1);
  assert.ok(Array.from({length:5},(_,seed)=>api.retryScene("ja",{...legacy.r,seed},legacy.e).title).includes("기획서 첫 줄"));
  const prior=["모금 안내문","질문의 핵심","토론회 소개","공모의 목적"];
  for(let seed=0;seed<8;seed++){
    const p=structuredClone(legacy.p);
    const r=api.current(p,"ja");
    delete r.sceneVersion;
    r.seed=seed;
    assert.ok(api.valid(p.gradedVocab));
    const before=prior[(seed+5)%4];
    const retry=api.retryScene("ja",r,legacy.e);
    assert.equal(retry.title,before);
    assert.deepEqual(retry.options.map(c=>c.term),["趣旨",prior.indexOf(before)<2?"趣向":"意向"]);
    api.assess(p,"ja","しゅし",true,now);
    api.advance(p,"ja");
    const bonus=api.followupScenes("ja",r,now,p.gradedVocab.cards);
    assert.ok(bonus.every(s=>s.title!==before));
    assert.ok(bonus.some(s=>s.title==="기획서 첫 줄"));
  }
  const unrelated=firstMiss("en",0,"<unrelated-answer>");
  html=render(unrelated.p,"en");
  assert.ok(!html.includes("answer-compare"),"Unrelated input does not repeat the wrong answer or answer comparison");
  assert.ok(!html.includes("&lt;unrelated-answer&gt;"));
  assert.match(html,/정답을 확인해요/);
  assert.equal((html.match(/class="graded-term"/g)||[]).length,1);

  toRetry(unrelated,"en");
  api.assess(unrelated.p,"en","I",true,now);
  assert.doesNotMatch(render(unrelated.p,"en"),/unrelated-answer/);
  for(const [original,answer] of [["ii","i"],["vindacate","VINDICATE"]]){
    const near=firstMiss("en",answer==="i"?0:12,original);
    toRetry(near,"en");
    api.assess(near.p,"en",answer,true,now);
    const result=render(near.p,"en");
    assert.doesNotMatch(result,/＿|vindacate|대문자/);
    if(answer==="i") assert.match(result,/lang="en">I<\/h2>/);
    else assert.match(result,/vind<mark>i<\/mark>cate/);
  }

  const chooseTerm=firstMiss("en",12,"vindacate");
  toRetry(chooseTerm,"en");
  api.setWriting(chooseTerm.p,"en",false);
  api.assess(chooseTerm.p,"en",chooseTerm.e.id,false,now);
  const selected=render(chooseTerm.p,"en");
  assert.match(selected,/vind<mark>i<\/mark>cate/);
  assert.match(selected,/새 문장에서 맞혔어요!/);
  assert.doesNotMatch(selected,/밑줄 친 부분도 맞혔어요|직접 썼|vindacate/);
  api.advance(chooseTerm.p,"en");
  const english=api.followupScenes("en",chooseTerm.r,now,chooseTerm.p.gradedVocab.cards);
  assert.deepEqual(new Set(english.map(s=>s.answer.term)),new Set(["agile","vindicate"]));
  assert.ok(english.every(s=>s.cueOnly && s.options.some(e=>e.term==="vindicate")));
  const grammar=firstMiss("en",3,"advicee");
  toRetry(grammar,"en");
  api.assess(grammar.p,"en","advice",true,now);
  api.advance(grammar.p,"en");
  const advice=api.followupScenes("en",grammar.r,now,grammar.p.gradedVocab.cards);
  assert.ok(advice.length && advice.every(s=>!s.cueOnly),"Countability requires the article in the prompt");
  const saved=RecallScenes.en;
  try {
    const retry=firstMiss("en",0,"ii"); toRetry(retry,"en");
    const batch=retry.r.queue.slice(0,retry.r.size).map(api.getEntry), other=batch[1];
    RecallScenes.en=[[retry.e.term,other.term,["같은 예문","단서",retry.e.example.replace(retry.e.term,"＿"),0,"결과","해설"]]];
    assert.equal(api.retryScene("en",retry.r,retry.e),null,"Identical teaching sentence is not another situation");
    assert.equal(api.modeFor(retry.p,"en",retry.r,retry.e),"term");
    assert.equal(api.writing(retry.r,retry.e),false,"No new sentence defaults to a choice variation");
    html=render(retry.p,"en");
    assert.doesNotMatch(html,/새 문장으로 재도전 ·|retry-prompt/);
    assert.ok(!html.includes(esc(retry.e.example)));
    assert.match(html,/배운 단어와 뜻을 보기에서 한 번 더 골라요/);
    assert.ok(api.choices(retry.p,"en",retry.r,retry.e,"term").length>=2);
    RecallScenes.en=[[retry.e.term,other.term,["빈칸 없음","","No blank",0],["빈칸 둘","","＿ and ＿",0],["잘못된 정답","","＿",3]]];
    assert.deepEqual(ScenePlay.pairs("en",batch),[],"Malformed authored situations cannot become retry prompts");
  } finally {RecallScenes.en=saved;}

  const n1={}; api.select(n1,"ja",4); api.start(n1,"ja",now);
  const r=api.current(n1,"ja"), e=api.entryFor(r);
  for(let seed=0;seed<100;seed++) {
    r.seed=seed;
    const choices=api.choices(n1,"ja",r,e,"term");
    assert.ok(choices.some(x=>x.term==="趣向"),"Keep a comparable same-prefix taught distractor");
    assert.ok(!choices.some(x=>x.term==="意図的"),"Prefer available noun forms to a distinct 的 ending");
    assert.ok(choices.every(x=>r.queue.includes(x.id)),"Choice balancing never introduces untaught words");
  }
  const sheet=createCorrectionSheet({esc,icon:()=>"",speak(){},lang:"en"});
  html=sheet.sheet([{prompt:"나",answer:"I",mine:"unrelated",typed:true,spelling:value=>[value,"I"]}]);
  assert.ok(!html.includes("내 답") && !html.includes("unrelated"),"Correction sheet also keeps unrelated answers concise");
  console.log("TYPED_RETRY_OK kana contrast, unrelated input, fresh situations, honest fallback, first-score preservation, 8 saved retry seeds, 100 N1 choice seeds");
})().catch(error=>{console.error(error);process.exitCode=1;});
