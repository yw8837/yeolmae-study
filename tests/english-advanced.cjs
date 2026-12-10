'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const sandbox = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../site/english.js'),'utf8'),sandbox);
const courses = sandbox.window.MALSSI_COURSES;
const words = text => text.trim().split(/\s+/).length;
const normalized = text => text.normalize('NFKC').replace(/\s+/g,' ').trim();
const tokens = text => (text.toLowerCase().match(/[a-z]+/g)||[]).sort().join(' ');
const summary = {};
const sources = new Map();
const originals = {
  toeic:{count:84, hash:'e37f171fcfe5511b6b29c75d874346ad6ff4816f4f138adc7b1f212a40f823e7'},
  toefl:{count:90, hash:'d277297349b09bd84b6deb588e7da46b19406e5e32b505c52e34f2bb8e391222'}
};
for (const courseId of ['toeic','toefl']) {
  const course = courses.find(c=>c.id===courseId);
  const original = course.levels.flatMap(l=>l.items).filter(q=>!q.id.startsWith('exam-'));
  assert.equal(original.length, originals[courseId].count);
  assert.equal(crypto.createHash('sha256').update(original.map(q=>q.id).join('\n')).digest('hex'), originals[courseId].hash, 'Persisted original IDs/order must survive');
  assert.ok(course.levels.slice(0,5).every(l=>!l.items.some(q=>q.advancedPaper)), 'Advanced papers must not leak into early levels');
  summary[courseId] = {};
  for (const paper of ['A','B']) {
    const items = course.levels[5].items.filter(q=>q.advancedPaper===paper);
    const objective = items.filter(q=>q.options);
    const productive = items.filter(q=>!q.options);
    assert.equal(objective.length,courseId==='toeic'?24:22);
    assert.equal(productive.length,courseId==='toeic'?0:8);
    const sets = new Map();
    for (const q of items) {
      assert.ok(q.id.startsWith('exam-'+courseId+'-6-adv-'+paper.toLowerCase()+'-'));
      assert.ok(q.id.startsWith(q.setId+'-'));
      assert.ok(q.prompt && q.explain && q.skill);
      assert.ok(!/TODO|PLACEHOLDER|lorem ipsum/i.test(JSON.stringify(q)));
      const set = sets.get(q.setId)||[];
      set.push(q);sets.set(q.setId,set);
      if (q.options) {
        assert.equal(q.options.length,4);
        assert.equal(new Set(q.options.map(normalized)).size,4,'Distinct distractors '+q.id);
        assert.ok(/[가-힣]/.test(q.explain),'Korean explanation '+q.id);
        if(q.kind==='listen') assert.ok(q.audio && !q.context);
        else assert.ok(q.context && !q.audio);
        if(q.skill.includes('배열 판단')) {
          assert.ok(q.context.includes('선택형 보조'),'Do not misrepresent arrangement recognition as the actual typing task');
          const marker=q.prompt.match(/\(([AB])\)/)?.[1];
          const chunks=q.context.split('\n').find(line=>line.startsWith('('+marker+') '));
          assert.ok(chunks,'Sentence-building chunks exist '+q.id);
          assert.equal(tokens(chunks.replace(/^\([AB]\) /,'').replaceAll('/',' ')),tokens(q.options[0]),'The model must use exactly the supplied words '+q.id);
        }
        if(q.skill.includes('단어 완성'))assert.ok(q.context.includes('선택형 보조'),'Typing adaptation must be explicit');
      } else {
        assert.ok(['write','speak'].includes(q.kind));
        assert.ok(q.model && q.criteria?.length>=3);
        assert.ok(q.criteria.every(c=>c.includes('0=')&&c.includes('1=')&&c.includes('2=')),'Anchored self-assessment '+q.id);
        assert.ok(q.explain.includes('공식 배점이나 환산 점수'));
        const range=q.prompt.match(/(\d+)~(\d+)단어/);
        if(range) assert.ok(words(q.model)>=Number(range[1])&&words(q.model)<=Number(range[2]),'Model meets stated word target '+q.id);
        assert.ok(!q.context.includes(q.model),'Task must not disclose model '+q.id);
        if(q.skill==='따라 말하기')assert.equal(q.audio,q.model);
        if(q.skill==='인터뷰 응답')assert.ok(q.prompt.includes('45초'));
      }
    }
    for(const [setId,set] of sets) {
      const first=set[0];
      const source=normalized(first.audio||first.context);
      assert.ok(source.length>=50);
      assert.ok(set.every(q=>normalized(q.audio||q.context)===source),'One complete source per set');
      assert.equal(new Set(set.map(q=>q.prompt)).size,set.length);
      assert.ok(!sources.has(source),'Every advanced set needs an independent passage, even across papers: '+setId);
      sources.set(source,setId);
      if(first.skill==='연계 문서·조건 추론') {
        for(const n of [1,2,3])assert.ok(first.context.includes('DOCUMENT '+n),'Three linked documents '+setId);
        assert.ok(words(first.context)>=120,'Substantive cross-document reading '+setId);
      }
      if(first.skill==='학술 독해·근거 추론')assert.ok(words(first.context)>=180 && words(first.context)<=230,'2026-scale substantive academic passage '+setId);
      if(first.kind==='listen')assert.ok(words(first.audio)>=(courseId==='toefl'?130:85),'Substantive listening source '+setId);
    }
    if(courseId==='toefl')for(const skill of ['이메일 쓰기','학술 토론','인터뷰 응답','따라 말하기'])assert.equal(productive.filter(q=>q.skill===skill).length,2);
    summary[courseId][paper]={objective:objective.length,productive:productive.length,sets:sets.size};
  }
}
const all = courses.flatMap(c=>c.levels.flatMap(l=>l.items));
assert.equal(new Set(all.map(q=>q.id)).size,all.length,'No ID collisions');
console.log(JSON.stringify({result:'ENGLISH_ADVANCED_OK',added:108,summary},null,2));
