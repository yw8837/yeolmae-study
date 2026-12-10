'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const storage=new Map(), memory={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))};
let view,data,actions,allow=true;
const host={console,Map,Set,localStorage:memory,sessionStorage:memory,navigator:{},
  confirm:()=>allow,setInterval:()=>{},location:{hash:'#papers'},
  history:{pushState(a,b,hash){host.location.hash=hash;}},
  window:{addEventListener:()=>{},scrollTo:()=>{},MalssiUI:{render(v,d,a){view=v;data=d;actions=a;}}}};
vm.createContext(host);
const load=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../site',name+'.js'),'utf8'),host,{filename:name+'.js'});
for(const file of ['english','japanese','conversation','reading-lab','words','word-deck','core-en','core-ja','korean','topik','recordings','word-memory','legacy','engine'])load(file);
const state=()=>JSON.parse(storage.get('malssi-garden-v2')).profiles.find(p=>p.id===data.profile.id);
const summary={};
for(const [language,expected] of [['en',{toefl:16}],['ko',{korean:9,topik:9}],['ja',{}]]) {
  actions.switchLanguage(language);actions.go('papers');
  const tasks=Array.from(data.productionTasks);
  summary[language]={};
  for(const [course,count] of Object.entries(expected)) {
    assert.equal(tasks.filter(q=>q.courseId===course).length,count);
    summary[language][course]=count;
  }
  assert.equal(tasks.length,Object.values(expected).reduce((a,b)=>a+b,0),'Only advanced production appears');
  assert.ok(tasks.every(q=>!('model'in q)&&!('criteria'in q)),'Do not reveal models in task picker');
  for(const task of tasks) {
    actions.startProduction(task.id);
    assert.equal(view,'quiz');
    let run=state().run;
    assert.equal(run.mode,'lesson');
    assert.deepEqual(run.queue,[task.id],'The chosen task runs alone');
    assert.equal(run.paper,undefined);
    assert.equal(run.deadline,undefined,'Untimed self-review');
    assert.equal(run.practice.production,task.id);
    assert.equal(data.question.id,task.id);
    assert.equal(data.question.options.length,0);
    actions.draft('A draft that must survive reload');
    load('engine');
    assert.equal(data.run.draft,'A draft that must survive reload');
    assert.equal(data.question.id,task.id);
    actions.reveal();
    assert.ok(data.question.model&&data.question.criteria.length>=3);
    actions.self(true);actions.next();
    assert.equal(view,'result');
    assert.equal(data.result.length,1);
    assert.equal(data.result.practice.production,task.id);
    actions.go('papers');
    assert.equal(data.productionTasks.find(q=>q.id===task.id).seen,true);
  }
}
actions.switchLanguage('en');actions.go('papers');
const [first,second]=data.productionTasks;
actions.startProduction(first.id);actions.draft('keep this draft');
const firstRun=state().run.id;
actions.go('papers');allow=false;actions.startProduction(second.id);
assert.equal(state().run.id,firstRun,'Declining replacement preserves active task');
assert.equal(state().run.draft,'keep this draft');
allow=true;actions.startProduction(second.id);
assert.equal(data.question.id,second.id);
assert.notEqual(state().run.id,firstRun);
actions.go('papers');const before=JSON.stringify(state().run);
actions.startProduction('not-a-question');
actions.startProduction('korean-deep-unknown-write');
assert.equal(JSON.stringify(state().run),before,'Invalid task does not replace a run');
const koreanTask=host.window.MALSSI_COURSES.find(c=>c.id==='korean').levels.flatMap(l=>l.items).find(q=>q.kind==='write'&&q.id.includes('-deep-'));
actions.startProduction(koreanTask.id);
assert.equal(JSON.stringify(state().run),before,'Language boundary is enforced');
const ordinary=host.window.MALSSI_COURSES.find(c=>c.id==='english').levels[0].items.find(q=>q.kind==='write');
actions.startProduction(ordinary.id);
assert.equal(JSON.stringify(state().run),before,'Ordinary production does not enter the advanced picker route');
console.log(JSON.stringify({result:'ADVANCED_PRODUCTION_OK',summary,exercised:34},null,2));
