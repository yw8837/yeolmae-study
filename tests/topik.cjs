'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const sandbox={window:{MALSSI_COURSES:[]}};
new vm.Script(fs.readFileSync(path.join(__dirname,'..','site','topik.js'),'utf8'),{filename:'topik.js'}).runInNewContext(sandbox);
const course=sandbox.window.MALSSI_COURSES.find(c=>c.id==='topik');
assert.ok(course,'TOPIK course registered');
assert.equal(course.lang,'ko-KR');
assert.equal(course.levels.length,6);
assert.match(course.description,/not official/);
assert.match(course.description,/TOPIK I covers listening and reading; TOPIK II also includes writing/,'test sections distinguished from the teaching activities');
assert.match(course.description,/do not map to official levels 1–6/,'teaching tiers never imply official certification');
// The original four scenarios remain first in each tier; extensions have their
// own deeper content checks in korean-advanced.cjs.
const originalLevels=course.levels.map(level=>({...level,items:level.items.filter(q=>!q.id.includes('-deep-'))}));
const items=originalLevels.flatMap(l=>l.items), ids=new Set(), sets=new Map();
assert.equal(items.length,240);
for(const [index,level] of originalLevels.entries()) {
  assert.equal(level.items.length,40,`tier ${index+1}: bounded substantial workload`);
  assert.match(level.goal,/[A-Za-z]/);
  assert.equal(new Set(level.items.map(q=>q.setId)).size,4);
  const expected={'어휘':12,'문법':4,'듣기':8,'읽기':8,'말하기':4,'쓰기':4};
  for(const [skill,n] of Object.entries(expected))assert.equal(level.items.filter(q=>q.skill===skill).length,n,`tier ${index+1} ${skill}`);
  for(const item of level.items) {
    assert.ok(!ids.has(item.id),`duplicate ${item.id}`); ids.add(item.id);
    assert.ok(item.id.startsWith(`topik-${index+1}-`));
    assert.ok(item.id.startsWith(item.setId+'-'));
    assert.match(item.prompt,/English support:/,item.id+' accessible English task scaffold');
    assert.match(item.prompt,/[가-힣]/,item.id+' Korean task');
    assert.match(item.explain,/English support:/,item.id+' bilingual feedback');
    assert.ok(!/TODO|PLACEHOLDER|lorem ipsum/i.test(JSON.stringify(item)));
    if(item.options) {
      assert.equal(item.options.length,4,item.id);
      assert.equal(new Set(item.options).size,4,item.id+' unique options');
      assert.ok(item.options.every(s=>typeof s==='string'&&s.trim()));
      if(item.kind==='listen') {
        assert.ok(item.audio.length>=40,item.id+' substantial listening source');
        assert.match(item.audio,/[가-힣]/);
        assert.ok(!/[A-Za-z]/.test(item.audio),item.id+' synthesis reads only Korean');
        assert.ok(!item.context,item.id+' transcript not forced into reading context');
      } else assert.ok(item.context,item.id+' supplied source');
      if(item.skill==='읽기')assert.match(item.context,/Word support/);
    } else {
      assert.ok(['speak','write'].includes(item.kind));
      assert.match(item.model,/[가-힣]/);
      assert.ok(item.criteria.length>=3);
      assert.ok(item.criteria.every(s=>/[가-힣]/.test(s)&&/[A-Za-z]/.test(s)),item.id+' bilingual self-review');
      assert.ok(!item.prompt.includes(item.model)&&!item.context.includes(item.model),item.id+' model hidden from task');
      assert.match(item.explain,/not represent official exam grades/);
      if(item.kind==='speak')assert.match(item.context,/not an I\/II test section/,'supplementary speaking is identified before attempting task');
    }
    const set=sets.get(item.setId)||[];set.push(item);sets.set(item.setId,set);
  }
}
assert.equal(sets.size,24);
const audio=new Set(), passages=new Set();
for(const [id,set] of sets) {
  assert.equal(set.length,10,id);
  const listen=set.filter(q=>q.kind==='listen');
  assert.equal(listen[0].audio,listen[1].audio,id+' coherent listening pair');
  assert.notEqual(listen[0].prompt,listen[1].prompt,id+' distinct listening purposes');
  assert.ok(!audio.has(listen[0].audio),id+' original alternative audio');audio.add(listen[0].audio);
  const read=set.filter(q=>q.skill==='읽기');
  assert.equal(read[0].context,read[1].context,id+' coherent reading pair');
  assert.ok(!passages.has(read[0].context),id+' independent scenario');passages.add(read[0].context);
}
// Independent answer anchors: numerical reasoning, conditions, scope and nuanced inference.
const anchors={
  'topik-1-market-bag-grammar':'두',
  'topik-2-train-plan-listen-1':'8시 반',
  'topik-2-clinic-visit-listen-1':'오후 3시',
  'topik-3-hiking-weather-listen-2':'오늘 정오까지 불참 의사를 알린다.',
  'topik-3-library-loan-read-1':'한 번 7일 연장할 수 있다.',
  'topik-4-reuse-cups-read-1':'반납 건수는 늘었지만 반납 비율은 낮아졌다.',
  'topik-4-workshop-survey-read-2':'이번 응답자 100명 중 68명이 찬성했다.',
  'topik-4-delivery-locker-read-1':'두 기간의 배송량 조건이 다를 수 있다.',
  'topik-5-local-news-listen-2':'5% 감소',
  'topik-5-night-bus-read-2':'대안 없는 지역의 최소 운행을 보장한 뒤 증편 수요를 비교한다.',
  'topik-6-digital-archive-listen-1':'검색 실패를 기록상 부재의 증거로 단정하기',
  'topik-6-algorithm-review-listen-2':'최종 결정을 바꿀 권한',
  'topik-6-research-release-read-2':'참여자 평균이 9점 올랐지만 수업의 독립적 효과는 확정하기 어렵다.'
};
for(const [id,answer] of Object.entries(anchors))assert.equal(items.find(q=>q.id===id)?.options[0],answer,id+' reference answer');
assert.equal(new Set(items.filter(q=>q.skill==='어휘').map(q=>q.prompt.match(/‘(.+)’/)[1])).size,72,'72 distinct vocabulary targets');
assert.equal(audio.size,24);assert.equal(passages.size,24);
// Sources become longer and reasoning more qualified beyond the beginner tiers.
const readingSize=level=>level.items.filter(q=>q.skill==='읽기').reduce((n,q)=>n+q.context.split('\n\n')[0].length,0)/8;
assert.ok(readingSize(originalLevels[5])>readingSize(originalLevels[0])*2);
console.log(JSON.stringify({result:'TOPIK_CONTENT_OK',levels:6,scenarios:24,activities:240,vocabulary:72,grammar:24,listening:48,reading:48,speaking:24,writing:24,independentAudio:audio.size,independentReading:passages.size,referenceAnswers:Object.keys(anchors).length},null,2));
