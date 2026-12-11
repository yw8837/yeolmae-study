'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../site');
const host={URL,window:{MALSSI_WORDS:[],wordViews:()=>({}),addEventListener:()=>{}},location:{protocol:'file:',href:'file:///E:/fixture.html'},
 document:{documentElement:{dataset:{}},querySelector:()=>null},localStorage:{getItem:()=> 'light'}};
for(const file of ['english','japanese','korean'])vm.runInNewContext(fs.readFileSync(path.join(root,file+'.js'),'utf8'),host);
const courses=host.window.MALSSI_COURSES;
const totals={english:14,japanese:46,korean:133};
for(const [courseId,count] of Object.entries(totals)){
 const course=courses.find(c=>c.id===courseId);
 assert.equal(course.levels[0].items.length,count);
 for(const q of course.levels[0].items){
   const h=q.lessonHelp;assert.ok(h,q.id+' has teaching support');
   for(const key of ['concept','title','rule','example','hint','feedback'])assert.ok(typeof h[key]==='string'&&h[key].trim(),q.id+' '+key);
   assert.ok(!h.example.includes('___'),'Examples teach a complete idea, not another unexplained blank');
   if(q.options)for(const option of q.options.slice(1))assert.ok(h.choiceNotes[option],q.id+' explains shuffled wrong choice '+option);
 }
 assert.ok(course.levels.slice(1).every(l=>l.items.every(q=>!q.lessonHelp)),'Do not add beginner notes to advanced stages');
}
assert.ok(courses.filter(c=>!Object.keys(totals).includes(c.id)).every(c=>c.levels.every(l=>l.items.every(q=>!q.lessonHelp))),'Exam banks remain unchanged');
let source=fs.readFileSync(path.join(root,'ui.js'),'utf8').replace('window.MalssiUI = { render };','window.MalssiUI = { render, renderQuiz:quiz };');
vm.runInNewContext(source,host);
const english=courses.find(c=>c.id==='english'),japanese=courses.find(c=>c.id==='japanese');
const base=(course,q,extra={})=>({course,level:course.levels[0],question:{...q,options:Array.from(q.options||[])},
 run:{mode:'lesson',position:0,length:3,queue:[q.id],grade:null,draft:'',...extra}});
const render=state=>host.window.MalssiUI.renderQuiz(state);
const iam=english.levels[0].items[1];
let state=base(english,iam,{queue:[iam.id,'english-3','english-4'],practice:{shortRound:true}});
let html=render(state);
assert.ok(html.includes('먼저 예시로 배워요')&&html.includes('I am happy.'));
assert.ok(html.indexOf('lesson-example')<html.indexOf('<h1>'),'Teach before asking');
assert.ok(html.includes('잘 모르겠어요 · 도움 받기'));
assert.ok(html.includes('1 / 3')&&html.includes('입문 한 판'));
assert.ok(!html.includes('choice-explanation'),'Wrong-answer comparison is not shown before answering');
state.question.options=['are','be','am','is'];state.run.grade={index:0,correctIndex:2,correct:false};
html=render(state);
assert.ok(html.includes('You are kind.')&&html.includes('I am Joon.'),'Explanation follows the actual chosen shuffled option');
assert.ok(!html.includes('먼저 예시로 배워요'),'Do not repeat the introductory card after grading');
state.run.mode='exam';state.run.paper='A';html=render(state);
assert.ok(!html.includes('lesson-example')&&!html.includes('question-help')&&!html.includes('I am Joon.'),'No teaching/answer leak in assessment');
const a=japanese.levels[0].items[0],i=japanese.levels[0].items[1];
state=base(japanese,i,{queue:[a.id,i.id],position:1,length:2});
html=render(state);assert.ok(!html.includes('먼저 예시로 배워요')&&html.includes('question-help'),'A repeated concept stays available without repeating its introduction');
state.run.mode='review';state.run.position=0;html=render(state);
assert.ok(!html.includes('먼저 예시로 배워요')&&html.includes('question-help'),'Review retains help without a new teaching step');
const morning=english.levels[0].items[0];
state=base(english,morning,{position:2,length:3,queue:['english-2','english-3',morning.id],practice:{shortRound:true},grade:{index:1,correctIndex:0,correct:true}});
html=render(state);
assert.ok(html.includes('spread illustrated')&&html.includes('3 / 3')&&html.includes('한 판 마치기'),'Illustrated morning page has round progress and final action');
state.run.practice={};html=render(state);
assert.ok(!html.includes('한 판 마치기'),'Ordinary sessions keep their normal next action');
console.log(JSON.stringify({result:'BEGINNER_HELP_OK',supported:193,totals,checked:['first concept example','native help','shuffled feedback','review','exam isolation','illustrated short round']},null,2));
