// Original dialogue structure, language separation, and actual UI model/audio isolation.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.resolve(__dirname,"../site/"+file+".js"),"utf8");
const context = {window:{}};
vm.createContext(context);
for (const file of ["english","japanese","words"]) vm.runInContext(read(file),context,{filename:file+".js"});
const previous = context.window.MALSSI_COURSES.slice();
const previousIds = new Set(previous.flatMap(c=>c.levels.flatMap(l=>l.items.map(q=>q.id))));
vm.runInContext(read("conversation"),context,{filename:"conversation.js"});
const courses = context.window.MALSSI_COURSES.filter(c=>/^conv-/.test(c.id));
assert.equal(courses.length,2);
assert.equal(context.window.MALSSI_COURSES.length,previous.length+2,"Registration preserves existing curricula");
assert.deepEqual(Array.from(courses,c=>c.id),["conv-en","conv-ja"]);
const prompts = new Set(), ids = new Set(previousIds);
let speaking=0, listening=0, scenarios=0, branches=0;
const originalScenarios = {
  "conv-en":["1-cafe","1-shop","1-bus","1-neighbor","2-hotel","2-train","2-appointment","2-food","3-repair","3-deadline","3-bill","3-neighbors"],
  "conv-ja":["1-cafe","1-store","1-direction","1-class","2-hotel","2-phone","2-parcel","2-friend","3-repair","3-work","3-counter","3-refund"]
};
const averages=[];
for (const course of courses) {
  assert.equal(course.lang,course.id==="conv-en"?"en-US":"ja-JP");
  assert.ok(course.levels.length>=3);
  assert.match(course.description,/자가 점검|스스로 점검/);
  const spokenLanguage=course.lang.startsWith("ja")?/[ぁ-んァ-ヶ]/u:/[A-Za-z]{2}/;
  const sizes=[];
  for (const level of course.levels) {
    assert.equal(level.items.length,30,"Each tier has ten complete three-turn situations");
    const groups=new Map();
    let length=0,count=0;
    for (const q of level.items) {
      assert.ok(!ids.has(q.id),q.id); ids.add(q.id);
      assert.ok(!prompts.has(q.prompt),q.prompt); prompts.add(q.prompt);
      assert.ok(q.id.startsWith(course.id+"-"));
      assert.match(q.prompt,/[가-힣]/u);
      assert.match(q.context,/상황: .*\n내 역할: .*\n이번 대화의 목표:/u);
      assert.ok(q.role.length>1 && q.intent.length>10 && q.scenarioTitle.length>5);
      assert.match(q.audio,spokenLanguage);
      assert.ok(!/[가-힣]/u.test(q.audio),"Partner audio uses the selected target language");
      assert.ok(q.explain.length>=35,"Every turn has a substantive Korean explanation");
      assert.match(q.explain,/[가-힣]/u);
      const group=groups.get(q.scenario)||[]; group.push(q); groups.set(q.scenario,group);
      if(q.kind==="speak") {
        speaking++; count++;
        assert.equal(q.options,undefined,"Productive responses are not disguised multiple choice");
        assert.match(q.model,spokenLanguage);
        assert.ok(!/[가-힣]/u.test(q.model));
        assert.ok(q.model.trim(),"A beginner's short but complete reply is a valid model");
        assert.ok(q.criteria.length>=3 && new Set(q.criteria).size===q.criteria.length);
        assert.ok(q.criteria.every(c=>typeof c==="string" && !!c.trim() && /[가-힣]/u.test(c)));
        assert.ok(q.criteria.every(c=>!["잘 말했다.","자연스럽게 말했다.","올바르게 말했다."].includes(c)),
          "Self-checks describe the turn's communicative actions, not a generic fluency verdict");
        assert.ok(!q.audio.includes(q.model),"Partner audio never includes the current learner model");
        assert.ok(!q.context.includes(q.model),"The task setup does not pre-fill the current model");
        length+=course.lang==="en-US"?q.model.split(/\s+/).length:q.model.length;
      } else {
        listening++;
        assert.equal(q.kind,"listen");
        assert.equal(q.options.length,4);
        assert.equal(new Set(q.options).size,4);
        assert.ok(q.options.every(o=>typeof o==="string" && o.length>1));
        assert.equal(q.model,undefined);
      }
      if(q.help) assert.ok(q.context.includes(q.help));
      if(q.before) assert.ok(q.context.includes(q.before));
    }
    assert.equal(groups.size,10,"Each tier contains ten distinct situations");
    for(const group of groups.values()) {
      scenarios++;
      assert.deepEqual(Array.from(group,q=>q.turn),[1,2,3]);
      assert.deepEqual(Array.from(group,q=>q.kind),["speak","listen","speak"]);
      assert.equal(group[0].intent,group[2].intent);
      assert.equal(group[0].role,group[2].role);
      assert.ok(group[2].before.length>30,"Follow-up/repair turns retain the prior situation: "+group[2].id);
      assert.ok(group[0].audio!==group[2].audio);
      assert.ok(group[0].model!==group[2].model);
      const final=group[2];
      assert.equal(final.branches.length,2,"Every situation offers two learner intents: "+final.id);
      for(const field of ["label","audio","prompt","model","explain"]) {
        assert.notEqual(final.branches[0][field],final.branches[1][field],"Branches change "+field+": "+final.id);
      }
      for(const variant of final.branches) {
        branches++;
        for(const field of ["label","prompt","explain"]) assert.match(variant[field],/[가-힣]/u,final.id+" "+field);
        assert.ok(variant.explain.length>=35,final.id+" branch explanation");
        for(const field of ["audio","model"]) {
          assert.match(variant[field],spokenLanguage);
          assert.ok(!/[가-힣]/u.test(variant[field]),final.id+" "+field);
        }
        assert.ok(variant.criteria.length>=3 && new Set(variant.criteria).size===variant.criteria.length);
        assert.ok(variant.criteria.every(c=>/[가-힣]/u.test(c) && c.length>5));
        assert.ok(!variant.audio.includes(variant.model),"Variant audio does not disclose model: "+final.id);
        assert.ok(!final.context.includes(variant.model),"Variant context does not disclose model: "+final.id);
        assert.ok(!variant.label.includes(variant.model),"Choice label does not disclose model: "+final.id);
      }
      for(const field of ["audio","prompt","model","explain"]) assert.equal(final[field],final.branches[0][field],"Default intent retains original third turn");
    }
    sizes.push(length/count);
  }
  assert.ok(sizes[1]>sizes[0] && sizes[2]>sizes[1],"Later tasks require more developed responses");
  averages.push(sizes);
  const items=course.levels.flatMap(l=>l.items);
  assert.equal(items.length,90);
  assert.equal(items.filter(q=>q.kind==="speak").length,60);
  assert.equal(items.filter(q=>q.kind==="listen").length,30);
  for(const suffix of originalScenarios[course.id]) for(let turn=1;turn<=3;turn++) {
    const id=course.id+"-"+suffix+"-"+turn;
    const retained=items.find(q=>q.id===id);
    assert.ok(retained,"Original saved item ID remains available: "+id);
    assert.equal(retained.scenario,course.id+"-"+suffix);
    assert.equal(retained.turn,turn);
  }
}
assert.equal(prompts.size,180);
assert.equal(scenarios,60);
assert.equal(branches,120);

// Guard decisive pragmatic distinctions, rather than giving two defensible quiz answers.
const all=new Map(courses.flatMap(c=>c.levels.flatMap(l=>l.items.map(q=>[q.id,q]))));
for(const [id,answer] of [
  ["conv-en-2-hotel-2","3시 이후 안뜰 쪽 방을 추가 요금 없이 받을 수 있다."],
  ["conv-en-2-train-2","역 뒤편 장거리 버스 승강장으로 가야 한다."],
  ["conv-en-2-food-2","조리 중 땅콩과 접촉하지 않는다는 보장"],
  ["conv-en-3-bill-2","앞으로의 자동 갱신을 중단했다."],
  ["conv-ja-2-hotel-2","같은 이름의 예약이 두 건 있어 예약 번호를 확인해야 한다."],
  ["conv-ja-2-parcel-2","내일 18~20시 사이이며 부재중이면 다시 가져간다."],
  ["conv-ja-3-counter-2","신청 전에 제출처가 어떤 종류를 받는지 확인해야 한다."],
  ["conv-ja-3-refund-2","3영업일 이내에 처리 상황을 이메일로 안내한다."],
  ["conv-en-1-laundry-2","1달러 동전 네 개"],
  ["conv-en-2-cinema-2","8시 상영 앞줄"],
  ["conv-en-3-rebooking-2","오후 1시 도착 연결편"],
  ["conv-en-3-training-2","결제 전 상사 승인 후 수료 30일 내 영수증·수료증 제출"],
  ["conv-ja-1-ticket-2","2번 승강장 보통열차"],
  ["conv-ja-2-wifi-2","500엔 추가 호텔 배송은 빨라도 다음 날 오후"],
  ["conv-ja-3-invoice-2","2영업일 내 확인 결과 연락, 납부 연장은 미승인"],
  ["conv-ja-3-festival-2","5천 엔 이내라도 구매 전 회계 승인 필요"],
]) assert.equal(all.get(id).options[0],answer,id);

// Render the production UI: input stays empty, partner replay cannot speak the model,
// and the learner's model is inserted only after an explicit reveal.
const focusTarget={focus(){},scrollIntoView(){},dataset:{},classList:{contains:()=>false}};
const app={innerHTML:"",contains:()=>true,querySelector:()=>focusTarget,querySelectorAll:()=>[]};
const document={documentElement:{dataset:{}},activeElement:null,
  querySelector:()=>null,getElementById:id=>id==="app"?app:focusTarget};
const uiContext={document,URL,location:{protocol:"file:",href:"file:///E:/practice/index.html"},navigator:{},
  localStorage:{getItem:()=>null,setItem(){}},
  window:{wordViews:()=>({}),matchMedia:()=>({matches:false}),addEventListener(){},scrollTo(){},scrollY:0}};
vm.createContext(uiContext);
vm.runInContext(read("corrections"),uiContext,{filename:"corrections.js"});
vm.runInContext(read("ui"),uiContext,{filename:"ui.js"});
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function click(action) {
  const button={dataset:{action},hasAttribute:key=>key==="data-action"};
  // Only [data-action] matches this button. IPA and daily listening are
  // separate controls with their own event delegation.
  const closest=selector=>selector.split(",").some(part=>part.trim()==="[data-action]")?button:null;
  app.onclick({target:{closest},preventDefault(){}});
}
let rendered=0;
for(const course of courses) for(const level of course.levels) for(const base of level.items.filter(q=>q.kind==="speak")) {
 for(const q of [base,...(base.branches||[]).map((b,branchIndex)=>({...base,...b,branchIndex}))]) {
  const spoken=[];
  const actions={speak:(...args)=>spoken.push(args)};
  const model={studyLang:course.lang==="ja-JP"?"ja":"en",course,level,courses:[course],
    profile:{levelIndex:0},question:q,run:{mode:"lesson",position:0,length:1,grade:null,revealed:false,draft:""}};
  uiContext.window.MalssiUI.render("quiz",model,actions);
  assert.ok(app.innerHTML.includes(escape(q.audio)));
  assert.ok(!app.innerHTML.includes(escape(q.model)),"Initial UI contains no hidden or visible current model: "+q.id);
  assert.ok(!app.innerHTML.includes('data-action="modelSpeak"'));
  if(q.branches) {
    assert.ok(app.innerHTML.includes('data-branch="0"'));
    assert.ok(app.innerHTML.includes('data-branch="1"'));
    for(const variant of q.branches) assert.ok(!app.innerHTML.includes(escape(variant.model)),"No alternate model leaks before reveal");
  }
  assert.match(app.innerHTML,/<textarea[^>]*><\/textarea>/);
  click("speak");
  assert.equal(spoken[0][0],q.audio);
  assert.equal(spoken[0][1],course.lang);
  assert.notEqual(spoken[0][0],q.model);
  model.run.revealed=true;
  uiContext.window.MalssiUI.render("quiz",model,actions);
  assert.ok(app.innerHTML.includes(escape(q.model)));
  assert.ok(app.innerHTML.includes('data-action="modelSpeak"'));
  assert.ok(!app.innerHTML.includes('data-branch="'),"Intent selection is locked after reveal");
  click("modelSpeak");
  assert.equal(spoken[1][0],q.model);
  assert.equal(spoken[1][1],course.lang);
  rendered++;
 }
}
assert.equal(rendered,240);
console.log("CONVERSATION_OK",prompts.size,"unique turns",scenarios,"situations",branches,"intent variants",speaking,"speaking",listening,"listening",rendered,"UI audio/model isolation checks",JSON.stringify(averages));
