/* A short reading trip. Core and extension vocabulary share the same five routes. */
(() => {
  "use strict";
  const routes=window.SignPosts;
  const basics=[
    [["出口","でぐち","출구"],["左","ひだり","왼쪽"],["右","みぎ","오른쪽"]],
    [["時","じ","시"],["から","から","부터"],["まで","まで","까지"]],
    [["1かい","いっかい","1층"],["2かい","にかい","2층"],["3かい","さんがい","3층"]]
  ];
  const esc=text=>String(text).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const isDay=day=>typeof day==="string" && /^\d{4}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day;
  const valid=records=>!!records && typeof records==="object" && !Array.isArray(records) &&
    Object.entries(records).every(([key,r])=>/^(?:[0-9]|1[0-4])$/.test(key) && r && isDay(r.day) &&
      typeof r.help==="boolean" && typeof r.review==="boolean" &&
      (Object.hasOwn(r,"retry")?Object.keys(r).length===4 && r.retry===true && r.review && r.help:Object.keys(r).length===3));
  const key=(level,id)=>level%5*3+id;
  // Alternate two transfer scenes only while the learner still needs help.
  const useRetry=last=>!!(last?.review && last.help && !last.retry);
  const nextScene=(lesson,last)=>useRetry(last)?lesson.retry:lesson.recall;
  function advance(records={},level,day,data) {
    if(!data || !Number.isInteger(data.id) || !routes[level%5]?.[data.id] || !isDay(day) ||
       typeof data.help!=="boolean" || typeof data.review!=="boolean") return null;
    const k=key(level,data.id), last=records[k];
    // Don't overwrite the first day's evidence when replaying or after a clock change.
    if(last && last.day>=day) return records;
    // Finishing yesterday's replay after midnight counts as practice, never as today's recall.
    if(last && data.opened===last.day && !data.review) return records;
    if(data.review!==!!(last && (!last.review || last.help))) return null;
    const result={day,help:data.help,review:data.review};
    if(data.help && useRetry(last)) result.retry=true;
    return {...records,[k]:result};
  }
  function plan(level,day,records={}) {
    return routes[level%5].map((lesson,id)=>{
      const last=records[key(level,id)];
      const due=last && last.day<day && (!last.review || last.help);
      const priority=due?(last.help?0:1):!last?2:last.day<day?3:4;
      return {lesson,id,last,priority,review:!!due,destination:due?nextScene(lesson,last):lesson.study};
    }).sort((a,b)=>a.priority-b.priority || (a.last?.day||"").localeCompare(b.last?.day||"") || a.id-b.id);
  }
  const train=`<svg aria-hidden="true" viewBox="0 0 52 52" stroke="#193f41" stroke-width="2.5" stroke-linejoin="round">
    <path d="M14 40 6 50m32-10 8 10M11 46h30" fill="none"/><rect x="8" y="4" width="36" height="37" rx="9" fill="#ec8255"/>
    <rect x="12" y="13" width="28" height="15" rx="3" fill="#e2f6f3"/><path d="M26 13v15m-6-19h12"/>
    <g fill="#fff6b8"><circle cx="16" cy="34" r="3"/><circle cx="36" cy="34" r="3"/></g></svg>`;
  const landscape=`<svg class="signs-landscape" aria-hidden="true" viewBox="0 0 360 98" fill="none">
    <defs><clipPath id="signs-frame"><rect width="360" height="98" rx="12"/></clipPath></defs>
    <g clip-path="url(#signs-frame)"><path fill="#ffebcd" d="M0 0h360v98H0z"/>
    <circle cx="277" cy="35" r="24" fill="#fa8957"/>
    <path fill="#91b6b0" d="m-20 73 82-30 20 3 63-37h22l112 64Z"/>
    <path fill="#fffcf0" d="m145 9-37 22 27-8-3 6 18-9 22 8-4-6 26 3-27-16z"/>
    <path fill="#568e82" d="m0 43 71 26 87-25 42 7 43 8 117-30v72H0z"/>
    <path fill="#29595a" d="m0 61 89-9 53 22h48l109-29 61 12v44H0z"/>
    <g fill="#fff7df"><path d="M245 60h17v16h-17zm19-6h12v22h-12zm20 8h16v14h-16z"/><path stroke="#24494d" stroke-width="3" d="M248 64h9m10-5h6m12 8h12"/></g>
    <path stroke="#214247" stroke-width="2" d="M0 38h360M23 31v53m-6-51h30m268 0h30m-25 0v51M0 83h360"/>
    <g class="signs-car"><path stroke="#203d3f" stroke-width="2" d="m105 48-6-5 9-5 9 5-6 5"/>
    <rect x="44" y="48" width="136" height="32" rx="5" fill="#fff6d9"/>
    <path fill="#d45431" d="M44 68h136v9H44zm2-18h132v3H46z"/>
    <path stroke="#26474c" stroke-width="10" stroke-dasharray="12 4" d="M50 60h126"/>
    <path stroke="#203d3f" stroke-width="2" d="M72 52v28m75-28v28"/><circle cx="175" cy="72" r="3" fill="#fffacb"/></g>
    <path fill="#173d40" d="M0 81h360v18H0z"/><path stroke="#638d6d" stroke-width="4" stroke-dasharray="2 9" d="M0 90h360"/></g></svg>`;
  function invite(level,day,records,icon,compact) {
    const {lesson,review,last,destination}=plan(level,day,records)[0];
    const hint=review?destination.place+"에서 복습":last?.day===day?"다시 여행하기":lesson.title;
    return `<button type="button" class="mini-invite" data-mini="signs" aria-haspopup="dialog">${compact?train:'<i class="sleeve" aria-hidden="true"></i>'}<span>표지판 여행</span>${compact?"":"<small>"+esc(hint)+"</small>"}</button>`;
  }
  function shuffle() {
    const ids=[0,1,2];
    for(let i=2;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [ids[i],ids[j]]=[ids[j],ids[i]];
    }
    return ids;
  }
  // Unfinished work belongs to this tab, not the saved profile. Never store an answer.
  const assisted=new WeakMap();
  function attempts(owner,level,today) {
    if(!assisted.has(owner)) assisted.set(owner,new Map());
    const memory=assisted.get(owner);
    const scope="malssi-signs:"+JSON.stringify([window.studyCloudLocal?.ownerKey(),owner.id])+":";
    return entry=>{
      const id=scope+key(level,entry.id);
      const phase=entry.review?(useRetry(entry.last)?"retry":"recall"):"try";
      // The quiz can straddle midnight. Use the day of the hint or miss, not the opening day.
      const marker=type=>[today(),entry.last?.day || "",phase,type].join(":");
      let value=memory.get(id);
      if(!value) {
        try { value=sessionStorage.getItem(id); } catch { /* storage may be blocked */ }
      }
      const reason=value===marker("miss")?"miss":value===marker("hint")?"hint":"";
      return {
        reason,
        mark(type) {
          const value=marker(type);
          memory.set(id,value);
          try { sessionStorage.setItem(id,value); } catch { /* keep the in-page marker */ }
        },
        clear() {
          memory.delete(id);
          try { sessionStorage.removeItem(id); } catch { /* nothing else to clear */ }
        }
      };
    };
  }
  function mount({root,level,day,previous={},owner,today,say,stop,close,onFinish}) {
    const band=level%5, route=routes[band];
    const attemptFor=attempts(owner,level,today);
    let records=previous, current, scene, phase, choices, attempt, reason, hint, missed, dead=false;
    root.classList.add("signs-root");
    const button=(action,text,cls="",extra="")=>`<button type="button" class="signs-btn ${cls}" data-sign="${action}" ${extra}>${text}</button>`;
    const result=()=>({id:current.id,review:current.review,help:!!reason,opened:day});
    const word=s=>`<span class="signs-word"><b lang="ja">${esc(s.word)}</b> <span lang="ja">${esc(s.kana)}</span> · ${esc(s.meaning)}</span>`;
    function readings() {
      if(band!==0) return word(scene);
      return `<div class="signs-basics" role="group" aria-label="누르면 한 단어씩 들려요">${basics[current.id].map(([term,kana,meaning],i)=>
        button("kana",`<b lang="ja">${term}</b><span lang="ja">${kana}</span><span>${meaning}</span>`,
          "",`data-id="${i}" aria-label="${term} ${kana} ${meaning} 듣기"`)).join("")}</div>`;
    }
    function render(html,focus=".signs-title") {
      stop();
      root.innerHTML=html;
      root.querySelector(focus)?.focus({preventScroll:true});
      root.scrollTop=0;
    }
    function rail(title) {
      const stamps=route.map((l,i)=>{
        const visited=records[key(level,i)];
        return `<span class="${visited?"visited":""} ${current.id===i?"current":""}" aria-label="${esc(l.title)}${visited?", 방문함":""}">${visited?"✓":i+1}</span>`;
      }).join("");
      return `<div class="signs-top"><span>N${5-band} · ${title}</span><div class="signs-stamps">${stamps}</div></div>`;
    }
    function ticket() {
      const stopNumber=String(key(level,current.id)+1).padStart(2,"0");
      return `<div class="signs-route">${landscape}<svg class="signs-stamp" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="37" stroke-width="3"/><circle cx="40" cy="40" r="32"/>
        <path d="M13 39h54M16 55h48M18 35l15-15 8 8 6-5 15 12zm10-9 5 2 4-3" stroke-width="2"/>
        <circle cx="49" cy="17" r="4" fill="currentColor" stroke="none"/>
        <text x="40" y="51" fill="currentColor" stroke="none" text-anchor="middle" font-size="13" font-weight="850">N${5-band} · ${stopNumber}</text>
        <path d="M28 60h24m-19 4h14" stroke-width="2"/></svg></div>`;
    }
    function describe(entry) {
      const continuing=!!attemptFor(entry).reason;
      const {place}=continuing && !entry.review?entry.lesson.try:entry.destination;
      const title=entry.review || continuing?entry.lesson.skill:entry.lesson.title;
      const status=continuing?"이어서":entry.review?"복습":entry.last?.day===day?"오늘 완료":entry.last?"다시 보기":"새 수업";
      const action=continuing?"이어 풀기":entry.review?"복습하기":"한 판 더";
      return {place,title,status,action};
    }
    function moreButton(entry) {
      if(!entry) return "";
      const {place,action}=describe(entry);
      return button("more",esc(place+"에서 "+action),"main",`data-id="${entry.id}"`);
    }
    function picker(inQuiz=false) {
      const title=inQuiz?`<span>N${5-band} · ${current.review?"복습":"직접 해 보기"}</span><span>다른 여행지</span>`:"다른 여행지 고르기";
      const entries=plan(level,day,records).sort((a,b)=>a.id-b.id);
      return `<details class="signs-picker${inQuiz?" signs-switch":""}"><summary>${title}</summary>`+
        entries.filter(e=>phase==="done" || e.id!==current.id).map(e=>{
          const {place,title,status}=describe(e);
          return button("pick",`<span>${esc(place)} · ${esc(title)}</span><small>${status}</small>`,"",`data-id="${e.id}"`);
        }).join("")+"</details>";
    }
    function start(entry) {
      current=entry;
      hint=false;
      attempt=attemptFor(entry);
      reason=attempt.reason;
      missed=new Set();
      choices=shuffle();
      if(entry.review || reason) return quiz();
      phase="study";
      scene=entry.lesson.study;
      read(false);
    }
    function marked(term) {
      const pos=scene.text.indexOf(term);
      const html=!term || pos<0?esc(scene.text):
        esc(scene.text.slice(0,pos))+"<mark>"+esc(term)+"</mark>"+esc(scene.text.slice(pos+term.length));
      // Keep each short direction together on narrow phones, including after a tap.
      return band===0?html.replace(/。(?!$)/g,"。<br>"):html;
    }
    function board(open) {
      const s=scene;
      const notice=marked(open && (band!==0 || phase!=="study")?s.word:"");
      const tools=button("listen",'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg> 듣기',"signs-listen");
      return `<div class="signs-notice"><div class="signs-place">${esc(s.place)}${tools}</div>
        <p lang="ja" class="${s.text.length>35?"long":""}">${notice}</p></div><div class="signs-error" role="status"></div>`;
    }
    function read(open) {
      render(rail("먼저 읽어 보기")+`<h2 class="signs-title" tabindex="-1">${esc(current.lesson.title)}</h2>`+
        landscape+board(open)+(open?
          `<div class="signs-hint" tabindex="-1">${readings()}<p>${esc(scene.translation)}</p></div>`+
          button("try",esc(current.lesson.try.place)+"에서 해 보기","main"):
          button("read","읽는 법과 뜻 보기","main"))+picker(),open?".signs-hint":".signs-title");
    }
    function quiz() {
      phase="quiz";
      scene=current.review?current.destination:current.lesson.try;
      const resumed=reason && !hint && !missed.size;
      const question=`<h2 class="signs-title" tabindex="-1"${resumed?' aria-describedby="signs-resume"':""}>${esc(scene.question)}</h2>`;
      const cue=resumed?`<p id="signs-resume">${reason==="miss"?"아까 헷갈린 문제예요.":"힌트를 본 문제예요."} 다시 골라 보세요.</p>`:"";
      const feedback=missed.size?`<p class="signs-why" tabindex="-1">${esc(scene.why)} 다시 골라 보세요.</p>`:"";
      const answers=choices.map((i,n)=>button("pick-answer",`<span>${n+1}</span>${esc(scene.options[i])}`,"signs-answer",
        `data-id="${i}" ${missed.has(i)?"disabled":""}`)).join("");
      render(picker(true)+question+board(hint || missed.size)+cue+
        (hint?`<div class="signs-hint" tabindex="-1">${word(scene)}</div>`:"")+feedback+answers+
        (!hint && !missed.size?button("hint","단어 힌트","signs-link"):""),
        missed.size?".signs-why":hint?".signs-hint":".signs-title");
    }
    async function finish() {
      phase="saving";
      stop();
      root.querySelectorAll("button").forEach(b=>b.disabled=true);
      const data=result();
      let saved=false;
      try {
        const next=await onFinish(data);
        if(dead) return;
        saved=true;
        records=next;
        attempt.clear();
        day=today();
      } catch { if(dead) return; }
      phase="done";
      const count=route.filter((_,i)=>records[key(level,i)]).length;
      const again=current.last?.day===data.opened;
      const headline=reason==="miss"?"다시 읽고 찾았어요":reason?"힌트를 보고 찾았어요":again?"한 번 더 찾았어요":"한 번에 찾았어요!";
      const upcoming=nextScene(current.lesson,records[key(level,current.id)]);
      const direction=upcoming===current.lesson.retry?"계산대를 찾아요.":"버스 타는 곳을 찾아요.";
      const activity=band===0?[direction,"영업시간을 읽어 봐요.","층별 안내를 읽어 봐요."][current.id]:"다시 연습해요.";
      const note=!saved?"저장하지 못했어요.":again?"첫 기록은 그대로예요.":
        current.review && !reason?"도움 없이 안내문을 읽었어요.":"내일은 "+upcoming.place+"에서 "+activity;
      const more=plan(level,day,records).find(item=>item.last?.day!==day);
      render(rail("여행 도장 "+count+" / 3")+`<h2 class="signs-title" tabindex="-1">${headline}</h2>`+
        `<div class="signs-ticket">${saved?ticket():""}<b>${esc(scene.place)} · ${esc(scene.options[0])}</b><p>${esc(scene.why)}</p></div>`+
        `<div class="signs-hint">${word(scene)}<p>${esc(scene.translation)}</p></div>`+
        `<p class="signs-note" role="status">${esc(note)}</p>`+
        (saved?moreButton(more):button("save","다시 저장","main"))+
        button("close","여행 마치기",saved && !more?"main":"signs-link")+picker());
    }
    function act(event) {
      const el=event.target.closest("button[data-sign]");
      if(!el || !root.contains(el) || dead || phase==="saving" || el.disabled) return;
      const id=Number(el.dataset.id);
      switch(el.dataset.sign) {
        case "close":return close();
        case "pick":
        case "more":{
          day=today();
          return start(plan(level,day,records).find(item=>item.id===id));
        }
        case "read":return read(true);
        case "try":return quiz();
        case "hint":
          reason=reason || "hint";
          attempt.mark(reason);
          hint=true;
          return quiz();
        case "save":return finish();
        case "kana":
        case "listen":{
          const status=root.querySelector(".signs-error");
          status.textContent="";
          stop();
          if(band===0 && phase==="study") {
            const term=el.dataset.sign==="kana"?basics[current.id][id][0]:"";
            root.querySelector(".signs-notice p").innerHTML=marked(term);
            root.querySelectorAll('[data-sign="kana"]').forEach(b=>b.classList.toggle("chosen",b===el));
          }
          say(el.dataset.sign==="kana"?basics[current.id][id][1]:scene.text,()=>{
            if(!dead && status.isConnected) status.textContent="소리가 안 나면 글을 보고 읽어 보세요.";
          });
          return;
        }
        case "pick-answer":
          if(id===0) return finish();
          missed.add(id);
          reason="miss";
          attempt.mark(reason);
          return quiz();
      }
    }
    root.addEventListener("click",act);
    start(plan(level,day,records)[0]);
    return ()=>{dead=true;root.removeEventListener("click",act);};
  }
  window.Signs={invite,mount,advance,valid,plan};
})();
