'use strict';
// Content invariants only: no browser, account, network, or learning history.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../site/sign-posts.js'), 'utf8');
const window = {};
vm.runInNewContext(source, { window }, { timeout: 1000 });
assert.deepEqual(Object.keys(window), ['SignPosts'], 'data file only exports SignPosts');
const levels = window.SignPosts;
assert.equal(levels.length, 5, 'N5 through N1');
const notices = new Set();
const titles = new Set();
const means = [];
let scenes = 0;
let questions = 0;
function nonempty(value, label) {
  assert.equal(typeof value, 'string', label);
  assert.ok(value.trim().length > 0, label);
}
levels.forEach((lessons, level) => {
  assert.ok(Array.isArray(lessons) && lessons.length >= 3, 'three lessons per level');
  let characters = 0;
  lessons.forEach((lesson, index) => {
    const label = 'N' + (5 - level) + '/' + index;
    assert.equal(Object.keys(lesson).sort().join(','), 'recall,skill,study,title,try');
    nonempty(lesson.title, label + ' title');
    nonempty(lesson.skill, label + ' skill');
    assert.ok(!titles.has(lesson.title), label + ' unique title');
    titles.add(lesson.title);
    ['study', 'try', 'recall'].forEach(phase => {
      const scene = lesson[phase];
      const keys = ['place', 'text', 'word', 'kana', 'meaning', 'translation'];
      if (phase !== 'study') keys.push('question', 'options', 'why');
      assert.equal(Object.keys(scene).sort().join(','), keys.sort().join(','), label + '/' + phase + ' schema');
      keys.filter(key => key !== 'options').forEach(key => nonempty(scene[key], label + '/' + key));
      assert.ok(scene.text.includes(scene.word), label + ' word occurs in notice');
      assert.match(scene.kana, /^[ぁ-ゖー・\s]+$/, label + ' kana reading');
      assert.match(scene.text, /[ぁ-ゖァ-ヺ一-龯]/, label + ' Japanese notice');
      ['place', 'meaning', 'translation'].forEach(key => assert.match(scene[key], /[가-힣]/, label + '/' + key + ' Korean'));
      const length = [...scene.text].length;
      assert.ok(length <= 80, label + ' notice at most 80 characters');
      if (level === 0) assert.ok(length <= 35, 'short beginner notices');
      const normalized = scene.text.replace(/\s/g, '');
      assert.ok(!notices.has(normalized), label + '/' + phase + ' distinct notice');
      notices.add(normalized);
      characters += length;
      scenes++;
      if (phase !== 'study') {
        assert.ok(Array.isArray(scene.options), label + ' options array');
        assert.equal(scene.options.length, 3, label + ' three actions');
        assert.equal(new Set(scene.options).size, 3, label + ' distinct actions');
        scene.options.forEach(option => {
          nonempty(option, label + ' action');
          assert.match(option, /[가-힣]/, label + ' Korean action');
          assert.ok([...option].length <= 38, label + ' compact action');
        });
        assert.match(scene.question, /[가-힣]/);
        assert.match(scene.why, /[가-힣]/);
        questions++;
      }
    });
    assert.notEqual(lesson.study.place, lesson.recall.place, label + ' transfer to another place');
    assert.notEqual(lesson.try.place, lesson.recall.place, label + ' next-day scene differs');
    assert.notEqual(lesson.try.question, lesson.recall.question, label + ' new recall decision');
  });
  means.push(characters / (lessons.length * 3));
});
for (let level = 1; level < means.length; level++) {
  assert.ok(means[level] > means[level - 1], 'notice length grows with level');
}
// Semantic anchors for the especially error-prone directional, time and exception cases.
assert.match(levels[0][0].try.text, /出口は左/);
assert.equal(levels[0][0].try.options[0], '왼쪽으로 간다');
assert.match(levels[0][0].recall.text, /バスは右/);
assert.equal(levels[0][0].recall.options[0], '오른쪽으로 간다');
assert.match(levels[0][2].recall.text, /2かい：ふく/);
assert.equal(levels[0][2].recall.options[0], '2층으로 간다');
assert.match(levels[1][0].try.text, /ただし、祝日は開いて/);
assert.equal(levels[1][0].try.options[0], '문을 여니 방문한다');
assert.match(levels[2][0].try.text, /雨の場合はホール/);
assert.equal(levels[2][0].try.options[0], '실내 홀로 이동한다');
assert.match(levels[3][0].try.text, /午後5時.*30分前/);
assert.equal(levels[3][0].try.options[0], '입장 마감이 지나 들어갈 수 없다');
assert.equal(levels[3][2].try.options[0], '100엔을 낸다');
assert.equal(levels[3][2].recall.options[0], '300엔을 낸다');
const filming = levels[4][0];
['study', 'try', 'recall'].forEach(phase => {
  assert.match(filming[phase].text, /撮影可の表示.*に限り.*個人利用/);
  assert.match(filming[phase].text, /フラッシュ・動画撮影は一切不可/);
});
assert.equal(filming.try.options[0], '개인 감상용 사진을 플래시 없이 찍는다');
assert.ok(filming.try.options.some(s=>s.includes('판매용') && s.includes('플래시 없이')));
assert.ok(levels[0][0].try.options.every(s=>!s.includes('화장실')));
assert.equal(filming.recall.options[0], '촬영하지 않고 관람한다');
assert.match(levels[4][1].try.text, /未使用券と購入明細/);
assert.equal(levels[4][1].try.options[0], '미사용 표와 구매 내역을 함께 제시한다');
assert.equal(levels[4][2].try.options[0], '거주 조건이 안 돼 신청할 수 없다');
assert.equal(levels[4][2].recall.options[0], '정원이 차서 신청할 수 없다');
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../site/signs.js'),'utf8'), {window}, {timeout:1000});
const {advance,valid,plan}=window.Signs;
const first='2026-12-15', other='2026-12-16';
let saved={};
for (let level=0;level<5;level++) {
  for(let id=0;id<3;id++) {
    const entry=plan(level,first,saved)[0];
    assert.equal(entry.id,id);
    saved=advance(saved,level,first,{id,opened:first,help:id===2,review:false});
    assert.ok(valid(saved));
    assert.equal(advance(saved,level+5,first,{id,opened:first,help:false,review:false}),saved);
  }
  const follow=plan(level+5,other,saved);
  assert.ok(follow.every(e=>e.review));
  assert.equal(follow[0].id,2,'the assisted trip is offered first');
}
assert.equal(Object.keys(saved).length,15);
for(const bad of [null,[],{'15':saved[0]},{'00':saved[0]},{'0':{...saved[0],help:'true'}},
                  {'0':{...saved[0],day:'2026-02-30'}},{'1':{...saved[1],extra:42}}]) {
  assert.equal(valid(bad),false,'reject invalid trip state');
}
console.log('sign-posts: ' + titles.size + ' lessons, ' + scenes + ' unique notices, ' + questions + ' questions passed');
console.log('mean notice characters N5→N1: ' + means.map(value => value.toFixed(1)).join(', '));
