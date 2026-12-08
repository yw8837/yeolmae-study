const assert=require("node:assert/strict");
const exams={toeic:6,toefl:6,jlpt:5};
global.window={MALSSI_COURSES:Object.entries(exams).map(([id,n])=>({id, levels:Array.from({length:n},()=>({}))}))};
require("../site/reading-lab.js");
const ids=new Set();
for (const course of window.MALSSI_COURSES) {
  for (const [tier,l] of course.levels.entries()) {
    const sets=new Set();
    for (const q of l.appliedReading) {
      assert(!ids.has(q.id)); ids.add(q.id);
      assert(q.context && q.prompt && q.explain && q.options.length===4);
      assert.equal(new Set(q.options).size,4,q.id);
      assert(!sets.has(q.context+"|"+q.prompt),q.id);
      sets.add(q.context+"|"+q.prompt);
      if(q.exercise==="schedule") {
        const lines=q.context.split("\n");
        const minutes=clock=>Number(clock.slice(0,2))*60+Number(clock.slice(-2));
        const times=lines[1].match(/\d\d:\d\d/g).map(minutes);
        const stops=lines.slice(3,7);
        const stop=stops.find(line=>q.prompt.includes(line.split(/ · |　/)[0]));
        const offset=Number(stop.match(/\d+/)[0]);
        const deadline=minutes(q.prompt.match(/\d\d:\d\d/)[0]);
        if (tier===0) assert.equal(minutes(q.options[0]),deadline+offset,q.id);
        else {
          const cancel=lines[7]?.match(/\d\d:\d\d/);
          const valid=times.filter(t=>t+offset<=deadline && (!cancel||t!==minutes(cancel[0])));
          assert.equal(minutes(q.options[0]),Math.max(...valid),q.id);
        }
      }
      if(q.exercise==="order") {
        const rows=q.context.replaceAll(",","").split("\n").slice(1);
        const n=row=>Number(row.match(/\d+/)[0]);
        const quantity=n(rows[0]), price=n(rows[1]), shipping=n(rows[2]);
        const returned=rows[3]?n(rows[3]):0;
        const free=rows[4] && quantity*price>=n(rows[4]);
        assert.equal(n(q.options[0].replaceAll(",","")),(quantity-returned)*price+(free?0:shipping),q.id);
      }
      if(q.exercise==="booking") {
        const data=q.context.split("\n").slice(2).map(r=>r.split(" / "));
        if (tier<2) {
          const room=data.find(row=>q.prompt.includes(row[0]));
          assert.equal(q.options[0],room[4]);
        } else {
          const [_,clock,people]=q.prompt.match(/(\d\d:\d\d)부터 (\d+)명이/);
          const fits=data.filter(row=>Number(row[1])>=Number(people) && ["yes","あり"].includes(row[2]) && row[3]<=clock);
          assert.deepEqual(fits.map(r=>r[0]),[q.options[0]],q.id);
        }
      }
    }
    assert.equal(sets.size,36);
  }
}
require("../site/dictation.js");
const compare=window.MalssiDictation.compare;
assert.deepEqual(compare("We'll leave at noon.","well leave at noon!",false),{matched:4,total:4,exact:true});
assert.equal(compare("また、明日。","また明日",true).exact,true);
assert.equal(compare("I said I would.","I would.",false).matched,2);
assert.equal(compare("A B","B A",false).exact,false);
console.log("APPLIED_READING_OK",ids.size,"deterministic variants; dictation order and punctuation");
