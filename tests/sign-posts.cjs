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
  assert.ok(Array.isArray(lessons) && lessons.length === 3, 'three lessons per level');
  let characters = 0;
  lessons.forEach((lesson, index) => {
    const label = 'N' + (5 - level) + '/' + index;
    assert.equal(Object.keys(lesson).sort().join(','), 'recall,retry,skill,study,title,try');
    nonempty(lesson.title, label + ' title');
    nonempty(lesson.skill, label + ' skill');
    assert.ok(!titles.has(lesson.title), label + ' unique title');
    titles.add(lesson.title);
    ['study', 'try', 'recall', 'retry'].forEach(phase => {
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
    for (const phase of ['study', 'try', 'recall']) {
      assert.notEqual(lesson[phase].place, lesson.retry.place, label + ' retry transfers to a new place');
    }
    assert.notEqual(lesson.recall.question, lesson.retry.question, label + ' new retry decision');
    assert.notEqual(lesson.recall.options[0], lesson.retry.options[0], label + ' retry changes the correct action');
    assert.ok([...lesson.retry.question].length <= 65, label + ' compact retry question');
    assert.ok([...lesson.retry.why].length <= 65, label + ' concise retry explanation');
  });
  means.push(characters / (lessons.length * 4));
});
assert.equal(scenes, 60, 'four scenes for each of fifteen lessons');
assert.equal(questions, 45, 'three decisions for each of fifteen lessons');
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
['study', 'try', 'recall', 'retry'].forEach(phase => {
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
// Retry answers stay at index zero; each anchor checks the new decision against its notice.
const retryCases = [
  [0, 0, /レジは左.*入口は右/, /계산대.*レジ/, "왼쪽으로 간다"],
  [0, 1, /あさ11時から.*よる9時まで/, /열려 있는 때/, "오후 2시에 간다"],
  [0, 2, /1かい：カフェ.*2かい：ほん.*3かい：ふく/, /카페.*カフェ/, "1층으로 간다"],
  [1, 0, /木曜日は休み.*ただし、祝日は開いています/, /공휴일인 목요일/, "문을 여니 이용할 수 있다"],
  [1, 1, /前日の午後2時までに電話/, /수요일 체험/, "화요일 오후 1시에 전화한다"],
  [1, 2, /食べ物を持ち込まない.*水は持ち込んでもいい/, /빵과 물/, "빵을 맡기고 물을 챙긴다"],
  [2, 0, /晴れの場合は校庭.*雨の場合は体育館/, /비가 내리는 날/, "체육관에서 모인다"],
  [2, 1, /まず受付で申込書.*その後、貸出窓口/, /신청서를 냈어요/, "대여 창구로 간다"],
  [2, 2, /午後4時までに.*時間を過ぎるとキャンセル/, /오후 4시 15분/, "기한이 지나 취소된다"],
  [3, 0, /閉館は午後8時.*閉館の1時間前/, /오후 7시 10분/, "오후 7시 마감이 지나 입장할 수 없다"],
  [3, 1, /地下通路は通行できません.*地上通路をご利用/, /지하 통로/, "지상 통로로 간다"],
  [3, 2, /4,000円以上.*1時間まで無料.*30分ごとに250円/, /4,500엔.*2시간/, "500엔을 낸다"],
  [4, 0, /撮影可の表示.*個人利用.*フラッシュ・動画撮影は一切不可/, /촬영 가능 표시.*개인 기록/, "플래시 없이 사진을 찍는다"],
  [4, 1, /主催者都合の中止に限り.*未使用券と領収書の提示を条件/, /주최 측.*취소.*영수증은 집/, "영수증을 가져와 표와 함께 제시한다"],
  [4, 2, /町内在住.*在勤のみ.*対象外.*先着10名.*期間内でも締め切り/, /기간 중.*9명/, "마을에 살고 다른 지역에서 일하는 사람"]
];
retryCases.forEach(([level, id, notice, question, answer]) => {
  const scene = levels[level][id].retry;
  assert.match(scene.text, notice, 'retry Japanese condition');
  assert.match(scene.question, question, 'retry asks about the specified situation');
  assert.equal(scene.options[0], answer, 'retry correct answer is index zero');
});
assert.equal(levels[0][0].retry.question, '계산대(レジ)는 어느 쪽인가요?');
assert.ok(filming.retry.options.slice(1).every(action => /동영상|플래시를 켜고/.test(action)),
  'both photography distractors violate an explicit restriction');
assert.equal((120 - 60) / 30 * 250, Number(levels[3][2].retry.options[0].match(/\d+/)[0]),
  'retry parking fee uses the changed free period and unit rate');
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
// An incorrect or assisted transfer alternates locations. A clean one ends the sequence.
// All lessons start with the same legacy record shape, including after a gap.
let chains=0;
for (let level=0;level<5;level++) {
  levels[level].forEach((lesson,id)=>{
    const key=3*level+id;
    for (let bits=0;bits<64;bits++) {
      let records={[key]:saved[key]}, expected=lesson.recall;
      for (let n=0;n<6;n++) {
        const date="2026-12-"+(16+2*n), help=!!(bits & (1<<n));
        const active=level+5*(n%2);
        const trip=plan(active,date,records).find(t=>t.id===id);
        assert.equal(trip.review,expected!==lesson.study);
        assert.equal(trip.destination,expected);
        const event={id,help,review:trip.review,opened:date};
        records=advance(records,active,date,event);
        assert.ok(valid(records),"new or legacy saved record");
        assert.equal(advance(records,active,date,{...event,help:!help}),records,"same-day replay cannot change the result");
        assert.equal(advance(records,active,first,event),records,"clock rollback cannot replace a newer record");
        records=JSON.parse(JSON.stringify(records));
        expected=!trip.review?lesson.recall:!help?lesson.study:expected===lesson.recall?lesson.retry:lesson.recall;
      }
      chains++;
    }
  });
}
assert.equal(chains,960);
assert.equal(advance(saved,0,other,{opened:first,id:0,help:false,review:false}),saved);
assert.equal(advance(saved,0,other,{opened:other,id:0,help:false,review:false}),null);
for (const fields of [{retry:true,help:false,review:true},{retry:true,help:true,review:false},
                      {retry:false,help:true,review:true},{retry:1,help:true,review:true},
                      {retry:true,help:true,review:true,extra:42}]) {
  assert.equal(valid({0:{day:first,...fields}}),false);
}
console.log('sign-posts: '+chains+' six-day help, independent recall, replay and gap sequences passed');
for(const bad of [null,[],{'15':saved[0]},{'00':saved[0]},{'0':{...saved[0],help:'true'}},
                  {'0':{...saved[0],day:'2026-02-30'}},{'1':{...saved[1],extra:42}}]) {
  assert.equal(valid(bad),false,'reject invalid trip state');
}
console.log('sign-posts: ' + titles.size + ' lessons, ' + scenes + ' unique notices, ' + questions + ' questions passed');
console.log('mean notice characters N5→N1: ' + means.map(value => value.toFixed(1)).join(', '));
