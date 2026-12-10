'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const sandbox={window:{MALSSI_COURSES:[]}};
for(const name of ['english','japanese'])new vm.Script(fs.readFileSync(path.join(__dirname,'..','site',name+'.js'),'utf8'),{filename:name+'.js'}).runInNewContext(sandbox);
const baseline={
  toeic:{levels:6,count:84,perLevel:14,hash:'e37f171fcfe5511b6b29c75d874346ad6ff4816f4f138adc7b1f212a40f823e7',added:96},
  toefl:{levels:6,count:90,perLevel:15,hash:'d277297349b09bd84b6deb588e7da46b19406e5e32b505c52e34f2bb8e391222',added:110},
  jlpt:{levels:5,count:160,perLevel:32,hash:'9edcde2519bfa49244ccf9fd97db96bb44954ff97dcfd495657a943f2a836dba',added:80}
};
const all=sandbox.window.MALSSI_COURSES.flatMap(c=>c.levels.flatMap(l=>l.items));
assert.equal(new Set(all.map(q=>q.id)).size,all.length,'All existing and added IDs stay globally unique');
const normalize=text=>text.normalize('NFKC').replace(/\s+/g,' ').trim();
const summary={}; let total=0, productive=0;
for(const [courseId,expected] of Object.entries(baseline)) {
  const course=sandbox.window.MALSSI_COURSES.find(c=>c.id===courseId);
  assert.equal(course.levels.length,expected.levels,'Existing level order/length is preserved');
  const original=course.levels.flatMap(l=>l.items).filter(q=>!q.id.startsWith('exam-')&&!q.advancedPaper);
  assert.equal(original.length,expected.count,courseId+' original item count');
  assert.equal(crypto.createHash('sha256').update(original.map(q=>q.id).join('\n')).digest('hex'),expected.hash,courseId+' preserves every original ID and its level/order');
  let added=0; const sets=new Map(), stages=[];
  for(const [levelIndex,level] of course.levels.entries()) {
    assert.equal(level.items.filter(q=>!q.id.startsWith('exam-')&&!q.advancedPaper).length,expected.perLevel,courseId+' stage '+levelIndex+' preserves its original items');
    const fresh=level.items.filter(q=>q.id.startsWith('exam-')&&!q.advancedPaper);
    const objective=fresh.filter(q=>q.options?.length);
    assert.equal(objective.length,16,courseId+' stage '+levelIndex+' has 16 new objective questions');
    const expectedSkills=courseId==='toefl'?['문맥 어휘','독해 세부 정보','독해 추론','청해 맥락 이해']:['문법·어법','독해 세부 정보','독해 추론','청해 맥락 이해'];
    const bySkill=new Map();
    for(const q of fresh) {
      total++; added++;
      for(const field of ['id','prompt','skill','setId','explain'])assert.ok(typeof q[field]==='string'&&q[field].trim(),q.id+' missing '+field);
      assert.ok(/[가-힣]/.test(q.skill),q.id+' skill must have a Korean functional label');
      assert.ok(q.setId.startsWith(`exam-${courseId}-${levelIndex+1}-`),q.id+' set scope is stable and explicit');
      assert.ok(q.id.startsWith(q.setId+'-'),q.id+' belongs to the declared set');
      assert.ok(!/TODO|PLACEHOLDER|lorem ipsum/i.test(q.prompt+' '+q.context+' '+q.audio),q.id+' unfinished content');
      const source=q.audio||q.context;
      assert.ok(typeof source==='string'&&source.trim().length>=35,q.id+' requires a substantive independent context');
      assert.ok(courseId==='jlpt'?/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(source):/[A-Za-z]/.test(q.options?.length?source:q.model),q.id+' source language');
      if(q.options?.length) {
        assert.equal(q.options.length,4,q.id+' four choices');
        assert.equal(new Set(q.options.map(normalize)).size,4,q.id+' unique distractors');
        assert.ok(q.options.every(x=>typeof x==='string'&&x.trim()),q.id+' nonempty choices');
        assert.ok(expectedSkills.includes(q.skill),q.id+' objective function is classified');
        if(q.kind==='listen')assert.ok(q.audio&&!q.context,q.id+' listening source is not repeated as reading text');
        else assert.ok(q.context&&!q.audio,q.id+' reading has a passage');
      } else {
        productive++;
        assert.equal(courseId,'toefl',q.id+' additional production belongs to TOEFL practice');
        assert.ok(['write','speak'].includes(q.kind),q.id+' valid productive mode');
        assert.ok(q.model?.trim()&&Array.isArray(q.criteria)&&q.criteria.length>=3,q.id+' model and substantive criteria');
        assert.ok(!q.prompt.includes(q.model)&&!q.context.includes(q.model),q.id+' productive answer is not given away in the task');
        const range=q.prompt.match(/(\d+)~(\d+)단어/);
        if(range) {
          const words=q.model.trim().split(/\s+/).length;
          assert.ok(words>=Number(range[1])&&words<=Number(range[2]),`${q.id}: model length ${words} outside stated ${range[1]}–${range[2]}`);
        }
        if(q.skill==='따라 말하기')assert.equal(q.audio,q.model,q.id+' repetition uses the exact target audio');
      }
      const group=bySkill.get(q.skill)||new Set(); group.add(q.setId); bySkill.set(q.skill,group);
      const set=sets.get(q.setId)||{source:normalize(source),questions:[],skill:q.skill,level:levelIndex};
      assert.equal(set.source,normalize(source),q.id+' source is constant within one set');
      assert.equal(set.skill,q.skill,q.id+' set has one coherent practice function');
      assert.equal(set.level,levelIndex,q.id+' set never spans stages');
      set.questions.push(q);sets.set(q.setId,set);
    }
    for(const skill of expectedSkills)assert.equal(objective.filter(q=>q.skill===skill).length,4,courseId+' stage '+levelIndex+' '+skill+' has two parallel two-question sets');
    for(const [skill,ids] of bySkill)assert.ok(ids.size>=2,courseId+' stage '+levelIndex+' '+skill+' needs fresh alternate sets');
    stages.push({level:level.name,questions:fresh.length,sets:new Set(fresh.map(q=>q.setId)).size});
  }
  assert.equal(added,expected.added,courseId+' authored additions');
  assert.equal(new Set([...sets.values()].map(s=>s.source)).size,sets.size,courseId+' alternate sets use distinct source passages/scenarios');
  for(const [id,set] of sets) {
    assert.equal(new Set(set.questions.map(q=>q.prompt)).size,set.questions.length,id+' questions within a set are distinct');
    assert.equal(set.questions.length,set.questions[0].options?.length?2:1,id+' bounded passage/task set');
  }
  summary[courseId]={added,sets:sets.size,stages};
}
assert.equal(total,286);
assert.equal(productive,14);
const production=sandbox.window.MALSSI_COURSES.find(c=>c.id==='toefl').levels.flatMap(l=>l.items).filter(q=>q.id.startsWith('exam-')&&!q.advancedPaper&&!q.options);
for(const skill of ['따라 말하기','이메일 쓰기','인터뷰 응답','학술 토론'])assert.ok(production.filter(q=>q.skill===skill).length>=2,skill+' needs alternate original topics');
console.log(JSON.stringify({result:'EXAM_CONTENT_OK',added:total,objective:total-productive,productive,summary},null,2));
