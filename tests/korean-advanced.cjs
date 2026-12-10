'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const sandbox={window:{MALSSI_COURSES:[],MALSSI_WORDS:[]}};
for(const file of ['korean','topik']) {
  new vm.Script(fs.readFileSync(path.join(__dirname,'..','site',file+'.js'),'utf8'),{filename:file+'.js'}).runInNewContext(sandbox);
}
const baseline={
  korean:{lengths:[133,17,12,12,12,13,13],hash:'a7ef0fe3f9444ffc551066b739feb2e9481a3c50562a2129280cf3bc513c99fd',start:4,perLevel:15,read:3},
  topik:{lengths:[40,40,40,40,40,40],hash:'5b6316c551d6f7564cf62c8fa9c2bbd418ffcf0d7ae8587d7209b126d345374b',start:3,perLevel:12,read:2}
};
const ids=new Set(),summary={};
for(const course of sandbox.window.MALSSI_COURSES) {
  const expected=baseline[course.id],old=course.levels.flatMap(l=>l.items.filter(q=>!q.id.includes('-deep-')));
  assert.equal(crypto.createHash('sha256').update(old.map(q=>q.id).join('\n')).digest('hex'),expected.hash,course.id+' preserves original ID order');
  const sources=new Set();let added=0,writes=0,transfers=0;
  for(const [i,level] of course.levels.entries()) {
    const fresh=level.items.filter(q=>q.id.includes('-deep-'));
    assert.equal(level.items.length,expected.lengths[i]+(i>=expected.start?expected.perLevel:0));
    assert.ok(level.items.slice(0,expected.lengths[i]).every(q=>!q.id.includes('-deep-')),'original items remain a contiguous prefix');
    if(i<expected.start) {assert.equal(fresh.length,0);continue;}
    const groups=new Map();
    for(const q of fresh) {
      added++;
      assert.ok(!ids.has(q.id),q.id+' globally unique');ids.add(q.id);
      assert.ok(q.id.startsWith(q.setId+'-'),q.id+' source group');
      assert.ok(q.context&&q.prompt&&q.explain,q.id+' complete task and feedback');
      assert.ok(!/TODO|PLACEHOLDER|lorem ipsum/i.test(JSON.stringify(q)));
      if(q.options) {
        assert.equal(q.kind,'choice');assert.equal(q.options.length,4);
        assert.equal(new Set(q.options).size,4,q.id+' distinct distractors');
        assert.ok(['A','B'].includes(q.advancedPaper),q.id+' selectable assessment paper');
        assert.ok(q.explain.length>=70,q.id+' reasoning, rather than a bare answer');
      } else {
        writes++;assert.equal(q.kind,'write');
        assert.ok(q.criteria.length>=3&&q.model.length>=90,q.id+' substantive model and self-review');
        assert.ok(!q.context.includes(q.model)&&!q.prompt.includes(q.model),q.id+' hidden model');
        assert.match(q.explain,/충족·부분 충족·미충족/,'usable self-review scale');
      }
      if(course.id==='topik') {
        assert.match(q.prompt,/English support:/);assert.match(q.explain,/English support:/);
        if(q.criteria)assert.ok(q.criteria.every(c=>/[가-힣]/.test(c)&&/[A-Za-z]/.test(c)));
      }
      const group=groups.get(q.setId)||[];group.push(q);groups.set(q.setId,group);
    }
    assert.equal(groups.size,6,'three core and three separate transfer sources per stage');
    for(const [setId,group] of groups) {
      assert.equal(new Set(group.map(q=>q.context)).size,1,setId+' coherent source');
      assert.ok(!sources.has(group[0].context),setId+' original passage');sources.add(group[0].context);
      if(group[0].transferOf) {
        transfers++;assert.equal(group.length,1);
        const source=groups.get(group[0].transferOf);
        assert.ok(source,'transfer points to a core set');
        assert.notEqual(group[0].context,source[0].context,'transfer has an independent new situation');
        assert.ok(group[0].context.length>=65,'transfer source supplies its own facts');
      } else {
        assert.equal(group.length,expected.read+1);
        assert.ok(group[0].context.length>=230,setId+' extended reading');
        assert.equal(group.filter(q=>q.kind==='write').length,1);
        assert.equal(new Set(group.filter(q=>q.options).map(q=>q.advancedPaper)).size,1,'same passage stays in one paper');
      }
    }
    assert.deepEqual([...new Set(fresh.filter(q=>q.options).map(q=>q.advancedPaper))].sort(),['A','B'],'both papers are present at every advanced stage');
  }
  assert.equal(added,course.id==='korean'?45:36);assert.equal(writes,9);assert.equal(transfers,9);
  summary[course.id]={added,writing:writes,independentTransfer:transfers,independentSources:sources.size};
}
// Independent numerical/logic anchors; these are calculated from supplied facts.
const bank=new Map(sandbox.window.MALSSI_COURSES.flatMap(c=>c.levels.flatMap(l=>l.items)).map(q=>[q.id,q]));
const anchors={
  'ko-high-deep-risk-denominator-read-1':'2건에서 3건으로 증가했다.',
  'ko-high-deep-risk-denominator-transfer-1':'누락 총량은 줄었지만 비율은 5%에서 10%로 늘어 인과 효과도 확정하기 어렵다.',
  'ko-high-deep-notice-scope-transfer-1':'출구 설문 응답자 250명 중 200명이 만족했으며 전체 방문객의 만족률은 추가 확인이 필요하다.',
  'ko-exam-deep-evidence-rule-transfer-1':'사용 심사는 받을 수 있으나 해당 장비를 사용할 수는 없다.',
  'ko-exam-deep-price-response-read-1':'2이다.',
  'ko-exam-deep-price-response-read-2':'매출은 8만 원 늘고 이익은 12만 원 줄었다.',
  'ko-exam-deep-price-response-transfer-1':'60만 원에서 53만 원으로 7만 원 줄었다.',
  'ko-exam-deep-threshold-model-read-2':'높은 기준은 12/16, 낮은 기준은 18/34이다.',
  'ko-exam-deep-threshold-model-transfer-1':'놓친 스팸은 10통에서 4통으로 줄고 잘못 차단한 정상 편지는 2통에서 10통으로 늘었다.',
  'topik-4-deep-return-rate-read-1':'반납 수는 늘었지만 반납률은 10%포인트 낮아졌다.',
  'topik-4-deep-return-rate-transfer-1':'만족자 수는 늘었지만 만족률은 90%에서 80%로 낮아졌다.',
  'topik-6-deep-evidence-revision-transfer-1':'12와 4는 비교 대상이 다르고 환자·기간도 달라 치료 우열을 곧바로 확정할 수 없다.'
};
for(const [id,answer] of Object.entries(anchors))assert.equal(bank.get(id)?.options[0],answer,id+' reference answer');
console.log(JSON.stringify({result:'KOREAN_ADVANCED_OK',summary,referenceAnswers:Object.keys(anchors).length},null,2));
