/* One local clock per learner. Never interrupt a timed paper. */
(() => {
  "use strict";
  const learning = new Set(["basics","flash","marked","graded","trip","picturecards","pictures","words","quiz","kanji"]);
  const localDay = () => new Date().toDateString();
  const memo = new Map();
  let key, state, active=false, last=Date.now(), touched=last, actions, dialog, temporary=false;
  function read() {
    let value=memo.get(key);
    try { if(!temporary) value=JSON.parse(localStorage.getItem(key)); } catch { temporary=true; }
    const today=localDay();
    const limit=Number.isInteger(value?.limit) && value.limit>0 && value.limit<=180 ? value.limit : 0;
    return {day:today, limit, rest:value?.rest===true,
      elapsed:value?.day===today && Number.isFinite(value.elapsed) ? Math.max(0,value.elapsed) : 0,
      notified:value?.day===today && value.notified===true};
  }
  function save() {
    memo.set(key,state);
    try { localStorage.setItem(key,JSON.stringify(state)); } catch { temporary=true; }
  }
  function duration(ms) {
    const sec=Math.floor(ms/1000);
    return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
  }
  function display() {
    const {elapsed,limit}=state;
    for(const el of document.querySelectorAll("[data-clock-label]")) {
      const text=limit ? duration(elapsed)+" / "+limit+"분" : "하루 타이머";
      if(el.textContent!==text) el.textContent=text;
      el.closest("button").classList.toggle("met",!!limit && elapsed>=limit*60000);
    }
    const live=document.querySelector(".session-clock");
    if(live) live.hidden=!limit;
  }
  function tick(check=true) {
    if(!state) return;
    const now=Date.now(), delta=now-last;
    last=now;
    if(state.day!==localDay()) {
      state=read();
      if(dialog?.dataset.goal) dialog.close();
    } else if(active && !document.hidden && !dialog?.open && now-touched<=90000 && delta>0 && delta<4000) {
      state.elapsed+=delta;
      save();
    }
    display();
    if(check && active && !document.hidden && !dialog?.open && state.limit &&
       state.elapsed>=state.limit*60000 && (state.rest || !state.notified)) show(true);
  }
  function show(goal=false) {
    if(goal) {
      state.notified=true;
      save();
      window.hangulAudio?.stop();
      window.speechSynthesis?.cancel();
      document.querySelectorAll("audio").forEach(el=>el.pause());
    }
    dialog?.remove();
    dialog=document.createElement("dialog");
    dialog.className="time-panel";
    dialog.setAttribute("aria-labelledby","clock-title");
    if(goal) dialog.dataset.goal="1";
    const locked=goal && state.rest;
    dialog.innerHTML=goal ? `<h2 id="clock-title">오늘 ${state.limit}분을 채웠어요!</h2>
      <p>${locked?"내일 다시 시작해요. 더 공부하려면 하루 제한을 바꿔 주세요.":"잠깐 쉬어도 좋아요. 내일은 시간이 다시 0분부터 시작해요."}</p>
      <button class="button primary" data-clock-end>오늘은 여기까지</button>
      <button class="button secondary" data-clock-back>${locked?"하루 제한 바꾸기":"계속 공부하기"}</button>` :
      `<form><h2 id="clock-title" tabindex="-1" autofocus>하루 타이머</h2><p>오늘 공부한 시간 <strong>${duration(state.elapsed)}</strong></p>
      <label for="clock-min">하루 목표 (1~180분)</label>
      <input type="number" inputmode="numeric" id="clock-min" min="1" max="180" required value="${state.limit||15}">
      <label><input type="radio" name="mode" value="alert" ${!state.rest?"checked":""}>시간이 되면 알려 주기</label>
      <label><input type="radio" name="mode" value="rest" ${state.rest?"checked":""}>목표를 채우면 오늘 공부 멈추기</label>
      <p>이 기기에서 세 언어를 합쳐요. 다른 화면을 보거나 90초 동안 조작이 없으면 멈춰요. 시간을 재는 시험과 실전 연습은 제외해요.</p>
      ${temporary?"<p>이 탭을 닫으면 설정이 사라져요.</p>":""}
      <button class="button primary" type="submit">저장하기</button>
      <div>${state.limit?'<button type="button" data-clock-off>타이머 끄기</button>':""}<button type="button" data-clock-back>닫기</button></div></form>`;
    document.body.append(dialog);
    function close() { dialog.close(); last=touched=Date.now(); tick(); }
    function end() { dialog.close(); actions.go("lobby"); }
    dialog.oncancel=e=>{ e.preventDefault(); locked ? end() : close(); };
    dialog.querySelector("[data-clock-back]").onclick=()=>locked ? show() : close();
    if(goal) dialog.querySelector("[data-clock-end]").onclick=end;
    else {
      const off=dialog.querySelector("[data-clock-off]");
      if(off) off.onclick=()=>{ state.limit=0;state.rest=state.notified=false;save();close(); };
      dialog.querySelector("form").onsubmit=e=>{
        e.preventDefault();
        state.limit=e.target.querySelector("input").valueAsNumber;
        state.rest=e.target.elements.mode.value==="rest";
        state.notified=false;
        save(); close();
      };
    }
    dialog.showModal();
  }
  function mount(app,view,vm,api) {
    tick(false);
    const nextKey="study-clock-v1:"+vm.profile.id;
    if(key!==nextKey) {
      dialog?.close();
      key=nextKey;
      state=read();
    }
    actions=api;
    if(!learning.has(view)) dialog?.close();
    active=learning.has(view) && !(view==="quiz" && (vm.run?.paper || vm.run?.mode==="exam"));
    last=touched=Date.now();
    if(active || view==="settings" || view==="home") {
      const main=app.querySelector("main");
      const row=document.createElement("div");
      row.className=active?"session-clock":"clock-row";
      row.innerHTML=button();
      if(active || view==="settings") main.prepend(row);
      else main.querySelector(".lesson-cover").after(row);
    }
    app.querySelectorAll("[data-clock]").forEach(el=>el.onclick=()=>show());
    tick();
  }
  function button() {
    return `<button type="button" data-clock aria-label="하루 타이머 설정"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 13V8m-3-6h6m-3 0v3m6 2 2-2"/></svg><span data-clock-label>하루 타이머</span></button>`;
  }
  for(const name of ["pointerdown","keydown","wheel","touchmove"]) document.addEventListener(name,()=>{ touched=Date.now(); },{passive:true});
  document.addEventListener("visibilitychange",()=>{ last=touched=Date.now();tick(); });
  window.addEventListener("storage",e=>{if(e.key===key){state=read();last=Date.now();tick();}});
  setInterval(tick,1000);
  window.StudyTime={mount,button};
})();
