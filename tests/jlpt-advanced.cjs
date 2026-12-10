'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const sandbox={window:{MALSSI_COURSES:[]}};
new vm.Script(fs.readFileSync(path.join(__dirname,'..','site','japanese.js'),'utf8'),{filename:'japanese.js'}).runInNewContext(sandbox);
const course=sandbox.window.MALSSI_COURSES.find(c=>c.id==='jlpt');
const all=course.levels.flatMap(l=>l.items);
const advanced=all.filter(q=>q.advancedPaper);
assert.equal(advanced.length,28,'Each N1 paper contains nine reading, four language and one listening question');
assert.equal(new Set(all.map(q=>q.id)).size,all.length,'IDs remain unique');
const original=all.filter(q=>!q.id.startsWith('exam-'));
assert.equal(crypto.createHash('sha256').update(original.map(q=>q.id).join('\n')).digest('hex'),'9edcde2519bfa49244ccf9fd97db96bb44954ff97dcfd495657a943f2a836dba','Preserve every original JLPT ID and its order');
assert.equal(course.levels.slice(0,4).flatMap(l=>l.items).filter(q=>q.advancedPaper).length,0,'Advanced forms belong only to N1');
const n1=course.levels.find(l=>l.name==='N1');
assert.equal(n1.items.findIndex(q=>q.advancedPaper),48,'New forms follow all pre-existing N1 items');
const forms=new Map();
for(const q of advanced){
  assert.ok(['choice','listen'].includes(q.kind));
  assert.ok(['A','B'].includes(q.advancedPaper));
  assert.ok(['독해 추론','독해 세부 정보','문법·어법','청해 맥락 이해'].includes(q.skill),'Existing skill selection remains compatible');
  assert.ok(q.id.startsWith(q.setId+'-'));
  assert.ok(q.setTitle&&q.readingType&&q.prompt);
  assert.ok(!/[가-힣]/.test(q.prompt+q.options.join('')+q.setTitle),'Directions, choices and task titles stay in Japanese');
  assert.equal(q.options.length,4);
  assert.equal(new Set(q.options.map(s=>s.normalize('NFKC').trim())).size,4);
  const source=q.audio||q.context;
  if(q.kind==='listen'){
    assert.ok(q.audio&&!q.context,'Listening uses the existing device speech path without a visible transcript');
    assert.ok(q.audio.length>=200,'Listening has a substantive independent dialogue');
    assert.ok(!q.prompt.includes(q.audio),'Transcript is not exposed in the question');
  }else assert.ok(q.context&&!q.audio,'Written tasks have written sources');
  if(!['어휘·문법','청해'].includes(q.readingType))assert.ok(source.length>=400,'Substantive N1 reading passage');
  assert.ok(/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(source));
  assert.ok(!/[가-힣]/.test(source),'Source itself remains Japanese');
  assert.ok(q.explain.includes('근거:')&&q.explain.includes('오답:'),'Evidence and distractor explanations are available after grading');
  assert.ok(q.explain.length>=100,'Explain the reasoning rather than repeating the answer');
  assert.ok(!source.includes(q.explain),'Source must not expose the explanation');
  const form=forms.get(q.setId)||{source,title:q.setTitle,type:q.readingType,paper:q.advancedPaper,questions:[]};
  assert.equal(source,form.source,'Source stays stable within a task group');
  for(const [field,value] of [['setTitle',form.title],['readingType',form.type],['advancedPaper',form.paper]])assert.equal(q[field],value,'Passage group has stable '+field);
  form.questions.push(q);forms.set(q.setId,form);
}
assert.equal(forms.size,10);
assert.equal(new Set([...forms.values()].map(f=>f.source)).size,10,'Retry forms use completely different contexts');
for(const form of forms.values()){
  const count=form.type==='어휘·문법'?4:form.type==='청해'?1:3;
  assert.equal(form.questions.length,count);
  assert.equal(new Set(form.questions.map(q=>q.prompt)).size,count);
}
for(const paper of ['A','B']){
  const paperForms=[...forms.values()].filter(f=>f.paper===paper);
  assert.equal(paperForms.length,5);
  assert.equal(new Set(paperForms.map(f=>f.type)).size,5,'Each paper includes three reading types, vocabulary/grammar and listening');
  const questions=advanced.filter(q=>q.advancedPaper===paper);
  assert.equal(questions.length,14);
  assert.equal(questions.filter(q=>q.kind==='listen').length,1);
  assert.equal(questions.filter(q=>q.readingType==='어휘·문법').length,4);
}
for(const type of ['대조 종합독해','주장 이해','정보검색'])assert.equal([...forms.values()].filter(f=>f.type===type).length,2,'Every reading function has a fresh retry context');
const answer=id=>advanced.find(q=>q.id.endsWith(id)).options[0];
// Calculate the numerical answer separately from the authored explanation.
const payable=Math.min(90000,Math.floor(125000*0.75/1000)*1000);
assert.equal(payable,90000);
assert.equal(answer('search-a-2'),'九万円。');
// Submission day and requested day are excluded; Sunday and Monday are closed.
const betweenOpenDays=(sent,visit)=>Array.from({length:visit-sent-1},(_,i)=>sent+i+1).filter(day=>![0,1].includes(new Date(Date.UTC(2026,10,day)).getUTCDay()));
assert.deepEqual(betweenOpenDays(13,19),[14,17,18]);
assert.equal(betweenOpenDays(14,19).length,2);
assert.equal(answer('search-b-1'),'十三日金曜日の十六時。');
assert.equal(answer('search-b-3'),'当日十六時までに複写を申し込み、郵送の実費を先払いする。');
assert.equal(answer('language-a-1'),'せっしょう');
assert.equal(answer('language-b-1'),'ふんきゅう');
assert.ok(answer('listening-a-1').includes('返事を待って'));
assert.ok(answer('listening-b-1').includes('二館で続け'));
console.log(JSON.stringify({result:'JLPT_ADVANCED_OK',papers:2,taskGroups:forms.size,readingPassages:6,questions:advanced.length,language:8,listening:2}));
