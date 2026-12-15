'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/cafe.js');
const {history,label,valid}=Cafe;
const day='2026-12-15', next='2026-12-16', later='2026-12-17';
const old={lesson:0,day};
assert.deepEqual(history(old),{0:{day}});
assert.match(label(0,next,old),/베이글/);
assert.equal(valid({}),true);
for(const invalid of [null,[],{6:{day}},{'01':{day}},{0:{day,draft:'text'}},
  {0:{day:'2026-02-29'}},{0:{day,reviewed:day}},{0:{day:next,reviewed:day}},
  {0:{day,reviewed:null}},{0:{day,reviewed:next,score:1}}]) assert.equal(valid(invalid),false);
const reviewed={0:{day,reviewed:next}};
assert.deepEqual(history(old,reviewed),reviewed);
assert.deepEqual(history({lesson:0,day:later},reviewed),{0:{day:later}});
assert.deepEqual(history({lesson:0,day:later},{0:{day}}),{0:{day}});
assert.deepEqual(reviewed,{0:{day,reviewed:next}});
// Each of six lessons can be unseen, in the current day, due, or reviewed.
for(let n=0;n<4096;n++){
  const rows={};
  let due=0;
  for(let id=0;id<6;id++){
    const phase=(n>>(2*id))&3;
    if(phase===1) rows[id]={day:next};
    if(phase===2){rows[id]={day};due++;}
    if(phase===3) rows[id]={day,reviewed:next};
  }
  assert.ok(valid(rows));
  const saved=JSON.stringify(rows);
  const text=label(n%13,next,null,rows);
  assert.equal(text.includes('복습'),due>0);
  if(due>1) assert.ok(text.endsWith(due+'개'));
  assert.equal(JSON.stringify(rows),saved);
}
console.log('CAFE_HISTORY_OK legacy replay, 4096 six-lesson combinations, invalid dates and extra fields rejected');
