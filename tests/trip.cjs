const assert = require("node:assert/strict");
global.window = global;
require("../site/trip-scenes");
require("../site/trip");
const api = StudyTrip;
const validDate = n => "2026-12-" + String(n).padStart(2,"0");
for (const lang of ["ko","en","ja"]) {
  const p = {studyLang:lang,days:[],daily:{},xp:0,answered:0,correct:0,sessions:0};
  let day = validDate(1);
  function play(action,value) {
    const token = api.turn(api.state(p,day));
    api.act(p,day,token,action,value);
    const state = api.state(p,day);
    assert.ok(api.valid(structuredClone(p.trips)));
    const html = api.render({profile:p,today:day,studyLang:lang},{esc:String,icon:()=>"",go:()=>"",growingSeed:()=>""});
    assert.ok(!html.includes("undefined") && !html.includes("[object Object]"));
    return state;
  }
  for (let topic=0;topic<7;topic++) {
    day = validDate(topic+1);
    assert.equal(api.state(p,day).topic,topic);
    const t = play("begin",topic);
    if (topic) {
      assert.equal(t.phase,"review");
      assert.ok(t.review.includes((topic-1)*10+1));
      assert.ok(t.review.includes((topic-1)*10+2));
      while (t.review.length) play("next");
    }
    assert.equal(t.phase,"learn");
    for (let i=0;i<5;i++) {
      play("swap");
      play(i===0?"again":"next");
    }
    assert.equal(t.phase,"match");
    play("pick",1);
    play("pair",2);
    assert.deepEqual(t.matched,[]);
    for (let i=0;i<5;i++) {
      play("pick",i);
      play("pair",i);
    }
    assert.equal(t.phase,"listen");
    for (let i=0;i<5;i++) {
      const previous = api.turn(t);
      play("answer",i===3?0:i);
      api.act(p,day,previous,"answer",i);
      play("next");
    }
    assert.equal(t.phase,"explain");
    play("finish");
    play("finish");
    assert.equal(t.phase,"done");
    assert.equal(p.xp,(topic+1)*5);
    assert.equal(p.answered,(topic+1)*5);
    assert.equal(p.correct,(topic+1)*4);
    assert.equal(t.days.length,topic+1);
    assert.equal(p.daily[day],5);
  }
  day = validDate(8);
  assert.equal(api.state(p,day).topic,0);
  const next = play("begin",0);
  while (next.review.length) play("next");
  const repeat = api.render({profile:p,today:day,studyLang:lang},{esc:String,icon:()=>"",go:()=>"",growingSeed:()=>""});
  assert.ok(repeat.includes("버스를 타요."),"the second visit reverses the speaking prompt");
  assert.equal(api.valid({[lang]:{...p.trips[lang],topic:-1}}),false);
  assert.equal(api.valid({[lang]:{...p.trips[lang],review:[900]}}),false);
}
console.log("TRIP_OK 3 languages, 7 scenes, both variants, exact retry, 21 completions, duplicate actions, scoring");
