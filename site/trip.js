(() => {
  "use strict";
  const scenes = window.tripScenes;
  const column = {ko:1, en:2, ja:3};
  const souvenirs = ["🚂","🥖","🐘","🍎","⚽","🎸","🔑"];
  const phases = ["intro","review","learn","match","listen","explain","done"];
  const index = (n, length) => Number.isInteger(n) && n >= 0 && n < length;
  const listOf = (items, length) => Array.isArray(items) && new Set(items).size === items.length &&
    items.every(n => index(n,length));
  const dateKey = day => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day);
  const encodeVariant=(topic,step,side)=>(topic*5+step)*2+side;
  const decodeVariant=id=>({lineId:Math.floor(id/2),side:id%2});
  function valid(trips) {
    if (trips === undefined) return true;
    if (!trips || typeof trips !== "object" || Array.isArray(trips)) return false;
    return Object.entries(trips).every(([lang,t]) => {
      if (!Object.hasOwn(column,lang) || !t || !index(t.topic,scenes.length) ||
        !phases.includes(t.phase) || !index(t.step,5) || !index(t.side,2) ||
        !Array.isArray(t.days) || !t.days.every(dateKey) || !Array.isArray(t.visits) ||
        t.visits.length !== t.days.length || !t.visits.every(n => index(n,scenes.length)) ||
        !listOf(t.matched,5) ||
        !listOf(t.missed,scenes.length*10) || !listOf(t.review,scenes.length*10)) return false;
      if (t.errors!==undefined && (!Array.isArray(t.errors) || t.errors.length>10 ||
        t.errors.some(x=>!x || !["pair","answer"].includes(x.op) || !t.missed.includes(x.id) ||
          Math.floor(x.id/10)!==t.topic || !index(x.pick,5) || x.pick===decodeVariant(x.id).lineId%5))) return false;
      if (t.phase === "review" && !t.review.length) return false;
      if (t.phase === "done" && !t.days.length) return false;
      return (t.pick === null || index(t.pick,5)) && (t.answer === null || index(t.answer,5));
    });
  }
  function state(p, day) {
    const last = p.trips?.[p.studyLang];
    if (last && (last.phase !== "done" || last.days.at(-1) >= day)) return last;
    return {
      topic:last ? (last.topic+1)%scenes.length : 0,
      days:last?.days || [], visits:last?.visits || [], review:last?.missed || [], missed:[], matched:[], errors:[],
      phase:"intro", step:0, side:0, pick:null, answer:null
    };
  }
  function line(id, lang, side) {
    const topic = Math.floor(id/5);
    const row = scenes[topic].lines[id%5];
    function phrase(text) {
      const [,start,left,right,end] = text.match(/^(.*?)\[([^/]+)\/([^\]]+)\](.*)$/);
      const word = side ? right : left;
      return {start,word,end,full:start+word+end};
    }
    const reading = lang === "ja" ? phrase(window.tripKana[topic][id%5]) : null;
    return {...phrase(row[column[lang]]), kana:reading?.full || "", reading:reading?.word || "",
      ko:phrase(row[1]), picture:row[0].split("/")[side]};
  }
  // Save both the line and the exact variant the learner struggled with.
  function firstSide(t) {
    const visits = t.visits.filter(topic => topic === t.topic).length;
    return visits%2;
  }
  function current(t) {
    if (t.phase === "review") return t.review[0];
    const side = t.phase === "listen" ? (t.days.length+t.step+1)%2 : (t.side+firstSide(t))%2;
    return encodeVariant(t.topic,t.step,side);
  }
  function remember(t,id) {
    if (!t.missed.includes(id)) t.missed.push(id);
  }
  function recordMistake(t,op,id,pick) {
    remember(t,id);
    const errors=t.errors ??= [];
    if(!errors.some(x=>x.op===op && x.id===id)) errors.push({op,id,pick});
  }
  // The persisted turn guards rapid taps and stale actions from another tab.
  function turn(t) {
    return [t.days.length,t.topic,t.phase,t.step,t.side,t.pick,t.answer,t.matched.length,t.review.length].join(".");
  }
  function act(p, day, token, op, value) {
    const t = state(p,day);
    if (token !== turn(t)) return;
    const id = current(t);
    const item = index(value,5);
    if (t.phase === "intro" && op === "begin" && index(value,scenes.length)) {
      t.topic = value;
      t.phase = t.review.length ? "review" : "learn";
    } else if (t.phase === "learn" && op === "swap" && !t.side) {
      t.side = 1;
    } else if (["learn","review"].includes(t.phase) && ["again","next"].includes(op)) {
      if (!t.side && t.phase === "learn") return;
      if (op === "again") remember(t,id);
      if (t.phase === "review") {
        t.review.shift();
        if (!t.review.length) t.phase = "learn";
      } else {
        if (t.step === 4) { t.step = 0; t.phase = "match"; }
        else t.step++;
        t.side = 0;
      }
    } else if (t.phase === "match" && op === "pick" && item && !t.matched.includes(value)) {
      t.pick = value;
      t.answer = null;
    } else if (t.phase === "match" && op === "pair" && item && t.pick !== null && !t.matched.includes(value)) {
      if (value === t.pick) {
        t.matched.push(value);
        t.pick = t.answer = null;
        if (t.matched.length === 5) t.phase = "listen";
      } else {
        t.answer = value;
        recordMistake(t,op,encodeVariant(t.topic,t.pick,firstSide(t)),value);
      }
    } else if (t.phase === "listen" && op === "answer" && item && t.answer === null) {
      t.answer = value;
      if (value !== t.step) recordMistake(t,op,id,value);
      p.answered++;
      if (value === t.step) p.correct++;
      p.daily[day] = (p.daily[day] || 0)+1;
    } else if (t.phase === "listen" && op === "next" && t.answer !== null) {
      t.answer = null;
      if (t.step === 4) t.phase = "explain";
      else t.step++;
    } else if (t.phase === "explain" && op === "finish" && !t.days.includes(day)) {
      t.days.push(day);
      t.visits.push(t.topic);
      t.phase = "done";
      p.sessions++;
      p.xp += 5;
    } else return;
    if (!["begin","pick","swap"].includes(op) && !p.days.includes(day)) p.days.push(day);
    (p.trips ??= {})[p.studyLang] = t;
  }

  function label(p,day) {
    const t = state(p,day);
    if (t.phase === "done") return "오늘의 여행 완료 · 도장 "+t.days.length+"개";
    if (t.phase === "intro") return t.review.length ? "지난 표현 "+t.review.length+"개부터 복습" : "오늘의 말하기 여행";
    return scenes[t.topic].name+" 이어서";
  }

  function render(vm,{go,icon,esc,growingSeed,sheet=()=>""}) {
    const p = vm.profile, lang = vm.studyLang, young = lang === "ko";
    const t = state(p,vm.today), scene = scenes[t.topic];
    const base = t.topic * 5;
    const id = current(t);
    const words = (i,side) => line(base+i,lang,side);
    const {lineId,side:variantSide}=decodeVariant(id);
    const item = line(lineId,lang,variantSide);
    function corrections() {
      return sheet((t.errors || []).map(x=>{
        const {lineId,side}=decodeVariant(x.id);
        const target=line(lineId,lang,side), listen=x.op==="answer";
        const pool=[0,1,2,3,4].map(i=>words(i,side));
        const display=e=>e.picture+(young?"":" "+e.ko.word);
        return {prompt:listen?"무슨 말이 들렸나요?":"짝 찾기 · "+target.word,
          mine:display(pool[x.pick]),answer:display(target),voice:listen?target.full:target.word,
          options:pool.map(display), labels:Object.fromEntries(pool.map(e=>[display(e),e.ko.word])),
          explain:[target.full,target.kana,young?"":target.ko.full].filter(Boolean).join("\n")};
      }));
    }
    const button = (op,text,value="",cls="button primary",attrs="") =>
      `<button type="button" class="${cls}" data-trip="${op}" data-value="${value}" ${attrs}>${text}</button>`;
    const say = (entry,slow=false) => button("say",icon("sound")+(slow?" 천천히":" 듣기"),"", "button secondary",
      `data-voice="${esc(entry.full)}" data-rate="${slow?0.72:0.92}"`);
    const sentence = (e,help=false) => {
      const helpId = "trip-word-help-"+id;
      const target = help ? `<button type="button" class="trip-word-trigger" data-trip-word aria-controls="${helpId}" aria-expanded="false" aria-label="${esc(e.word)} 뜻${e.reading && e.reading!==e.word?"과 읽기":""} 보기">${esc(e.word)}</button>` : `<mark>${esc(e.word)}</mark>`;
      const note = help ? `<aside id="${helpId}" class="trip-word-help" hidden>
        <span class="buddy buddy-read" aria-hidden="true"></span><div><p>문장 속 뜻 <strong>${esc(e.ko.word)}</strong></p>
        ${e.reading && e.reading!==e.word?`<p>읽는 법 <span lang="ja">${esc(e.reading)}</span></p>`:""}</div></aside>` : "";
      return `<p class="trip-sentence" lang="${lang}">${esc(e.start)}${target}${esc(e.end)}</p>${e.kana && e.kana!==e.full?`<p class="trip-note" lang="ja">${esc(e.kana)}</p>`:""}${note}`;
    };
    const clue = e => `<span class="trip-picture" aria-hidden="true">${e.picture}</span><p>${esc(e.ko.full)}</p>`;
    const recorder = key => `<malssi-recorder data-question="trip-${lang}-${key}"></malssi-recorder>`;
    const previewLines = topic => {
      const side = firstSide({...t,topic});
      return `<ol class="trip-preview-list">${scenes[topic].lines.map((_,i)=>{
        const entry = line(topic*5+i,lang,side);
        return `<li><div><p lang="${lang}">${esc(entry.full)}</p>
          ${entry.kana && entry.kana!==entry.full?`<p class="trip-preview-reading" lang="ja">${esc(entry.kana)}</p>`:""}
          <p class="trip-preview-meaning">${esc(entry.ko.full)}</p></div>${say(entry)}</li>`;
      }).join("")}</ol>`;
    };
    const preview = young || t.phase!=="intro" ? "" : `<details class="trip-preview"><summary>
      <span class="buddy buddy-listen" aria-hidden="true"></span><span>이번에 쓸 표현 5개<span class="trip-preview-hint">미리 듣고 보기</span></span></summary>
      <div class="trip-preview-lines">${previewLines(t.topic)}</div>
      ${scenes.map((_,topic)=>`<template data-trip-preview-topic="${topic}">${previewLines(topic)}</template>`).join("")}</details>`;
    const path = ["learn","match","listen","explain"];
    const progress = path.includes(t.phase) ? `<ol class="trip-path">${["말 바꾸기","짝 찾기","듣기","설명하기"].map((name,i)=>
      `<li ${path[i]===t.phase?'aria-current="step"':""} class="${i<path.indexOf(t.phase)?"past":""}">${name}</li>`).join("")}</ol>` : "";
    const banner = '<img class="trip-banner" alt="" src="trip.webp" width="2172" height="724">';
    const stampCount = t.days.length;
    const visited = [...new Set(t.visits)].reverse();
    const album = visited.length ? `<details class="travel-album"><summary>내 여행 수첩 · ${visited.length}곳 / 7곳</summary>
      ${visited.map(topic=>`<details><summary>${souvenirs[topic]} ${scenes[topic].name}</summary>
        ${scenes[topic].lines.map((_,i)=>[0,1].map(side=>{
          const phrase = line(topic*5+i,lang,side);
          return `<div class="album-line"><div><strong lang="${lang}">${esc(phrase.full)}</strong>
            ${young?"":`<p>${esc(phrase.ko.full)}</p>`}</div>${say(phrase)}</div>`;
        }).join("")).join("")}</details>`).join("")}</details>` : "";
    const stamps = `<section class="travel-stamps"><h2>여행 도장 · 총 ${stampCount}개</h2><div>${Array.from({length:7},(_,i)=>{
      const offset = Math.max(0,Math.ceil(stampCount/7)-1)*7+i;
      const date = t.days[offset];
      return `<span role="img" class="${date?"earned":""}${date && offset===stampCount-1?" latest":""}" aria-label="${date?date+" "+scenes[t.visits[offset]].name:"빈 자리"}">${date?souvenirs[t.visits[offset]]:""}</span>`;
    }).join("")}</div></section>${album}`;
    let body;
    if (t.phase === "intro") {
      body = `${banner}<div class="trip-content"><h1>오늘은 어디로 갈까요?</h1>
        <p>${young?"다섯 문장을 듣고 바꿔 말해요. 짝 찾기와 듣기를 마치면 내 말로 이야기해 봐요.":"다섯 문장을 듣고 내 말로 바꿔 봐요."}</p>
        <label for="trip-choice">오늘의 장면</label>
        <select id="trip-choice">${scenes.map((s,i)=>`<option value="${i}" ${t.topic===i?"selected":""}>${s.name}</option>`).join("")}</select>
        <p id="trip-goal" aria-live="polite">${scene.goal}</p>
        ${button("begin",t.review.length?"지난 표현 "+t.review.length+"개 먼저 떠올리기":"여행 시작 "+icon("arrow"))}
        ${preview}<p class="trip-note">언제든 쉬었다가 멈춘 곳부터 이어갈 수 있어요.</p>${stamps}</div>`;
    } else if (t.phase === "learn" || t.phase === "review") {
      const recall = t.side || t.phase==="review";
      const title = t.phase==="review" ? "지난번에 막힌 표현" : t.side ? "이번엔 이렇게 말해 볼까요?" : "듣고 따라 말해요";
      const model = sentence(item,!young)+`<div class="trip-actions${young?"":" trip-listen-actions"}">${say(item)}${say(item,true)}</div>`;
      body = `<div class="trip-content"><small>${t.phase==="review"?t.review.length+"개 남았어요":scene.name+" · "+(t.step+1)+" / 5"}</small>
        <h1>${title}</h1>${recall&&young?`<span class="trip-picture" role="img" aria-label="${esc(item.ko.word)}">${item.picture}</span><p>그림을 보고 한 문장으로 말해 봐요.</p>`:clue(item)}
        ${recall?`<details class="trip-reveal"><summary>표현 확인하고 듣기</summary>${model}</details>`:young?`<div class="trip-actions">${say(item)}${say(item,true)}</div>`:model}
        ${recall ? recorder("practice-"+id)+`<div class="trip-actions${young?"":" trip-decisions"}">${button("next","말했어요")}${button("again","다음에 또 연습","", "button secondary")}</div>`
          : button("swap",words(t.step,1-firstSide(t)).picture+" "+esc(words(t.step,1-firstSide(t)).ko.word)+" · 바꿔 말하기")}</div>`;
    } else if (t.phase === "match") {
      const order = [0,1,2,3,4];
      const arrangements = [[2,4,1,0,3],[4,2,0,1,3],[3,0,4,2,1],[1,4,3,0,2]];
      const rotated = arrangements[(t.topic+stampCount)%arrangements.length];
      const tile = (i,left) => {
        const e = words(i,firstSide(t)), done = t.matched.includes(i);
        const text = left ? esc(e.word) : e.picture+(young?"":" "+esc(e.ko.word));
        const attrs = left ? `aria-pressed="${t.pick===i}" data-voice="${esc(e.word)}"` : `aria-label="${esc(e.ko.word)}"`;
        return button(left?"pick":"pair",done?"✓ "+text:text,i,"trip-tile"+(done?" matched":""),attrs+(done||(!left&&t.pick===null)?" disabled":""));
      };
      body = `<div class="trip-content"><h1>짝을 찾아요 · ${t.matched.length} / 5</h1>
        <p role="status">${t.answer!==null?"다른 짝이에요. 같은 뜻의 그림을 찾아요.":t.pick===null?"왼쪽 낱말을 눌러 들어요.":"오른쪽에서 어울리는 그림을 눌러요."}</p>
        <div class="trip-pairs">${order.map(i=>tile(i,true)+tile(rotated[i],false)).join("")}</div></div>`;
    } else if (t.phase === "listen") {
      const options = [t.step,(t.step+1)%5,(t.step+3)%5];
      const offset = (stampCount+t.topic+2*t.step)%3;
      const answered = t.answer !== null;
      const feedback = answered ? `<p role="status">${t.answer===t.step?"맞혔어요!":"고른 말은 ‘"+esc(words(t.answer,variantSide).ko.word)+"’, 들린 말은 ‘"+esc(item.ko.word)+"’예요."}</p>
        ${sentence(item)}${!young?`<p>${esc(item.ko.full)}</p>`:""}${button("next",t.step===4?"이야기하러 가기":"다음 소리")}` : "";
      body = `<div class="trip-content"><h1>듣고 골라요 · ${t.step+1} / 5</h1>
        <div class="trip-actions">${say(item)}${say(item,true)}</div>
        ${answered?"":`<details><summary>글로 보기</summary><p lang="${lang}">${esc(item.full)}</p></details>`}
        <div class="trip-listen">${options.slice(offset).concat(options.slice(0,offset)).map(i=>{
          const e = words(i,variantSide);
          return button("answer",e.picture+(young?"":" "+esc(e.ko.word)),i,"trip-tile"+(answered&&i===t.step?" matched":""),
            `aria-label="${esc(e.ko.word)}" ${answered?"disabled":""}`);
        }).join("")}</div>${feedback}</div>`;
    } else if (t.phase === "explain") {
      body = `<div class="trip-content"><h1>30초 동안 이야기해요</h1>
        <p>${young?"그림을 짚으며 오늘 배운 말을 가족에게 들려주세요.":"오늘 있었던 일을 친구에게 들려주세요."}</p>
        <p class="trip-story">${scene.lines.map((_,i)=>words(i,1-firstSide(t)).picture).join(" ")}</p>
        <details><summary>다섯 문장 다시 보기</summary>${scene.lines.map((_,i)=>`<p lang="${lang}">${esc(words(i,1-firstSide(t)).full)}</p>`).join("")}</details>
        ${recorder("story-"+t.topic)}<p class="trip-note">녹음은 선택이에요. 이 화면을 떠나면 녹음이 사라져요.</p>
        ${button("finish","여행 도장 받기")}</div>`;
    } else {
      const tomorrow = scenes[(t.topic+1)%scenes.length];
      body = `${banner}<div class="trip-content"><h1>오늘 여행을 마쳤어요!</h1><p>${scene.name} · 다섯 문장을 연습했어요.</p>
        ${corrections()}${stamps}<h2>다음 여행은 ‘${tomorrow.name}’</h2>
        <p>${t.missed.length?"오늘 막힌 표현 "+t.missed.length+"개부터 다시 시작해요.":tomorrow.goal}</p>
        ${growingSeed(vm)}<div class="trip-actions">${go("단어 한 판 더","graded","button primary")}${go("오늘은 여기까지","lobby","button secondary")}</div></div>`;
    }
    return `<section class="trip${young?"":" trip-guide-enabled"}" data-trip-phase="${t.phase}" data-turn="${turn(t)}">${go("← 메인으로","lobby","course-change")}${progress}<article>${body}</article></section>`;
  }
  window.StudyTrip = {valid,state,turn,act,render,label};
  // Optional help changes only the current DOM, never the saved learning turn.
  if (typeof document !== "undefined") {
    document.addEventListener("click",event=>{
      const trigger = event.target?.closest?.(".trip-guide-enabled [data-trip-word]");
      if (!trigger) return;
      const note = document.getElementById(trigger.getAttribute("aria-controls"));
      if (!note || !trigger.closest(".trip").contains(note)) return;
      const open = trigger.getAttribute("aria-expanded") !== "true";
      trigger.setAttribute("aria-expanded",String(open));
      note.hidden = !open;
    });
    document.addEventListener("change",event=>{
      const choice = event.target;
      if (choice?.id !== "trip-choice") return;
      const preview = choice.closest(".trip-guide-enabled")?.querySelector(".trip-preview");
      const source = preview?.querySelector(`template[data-trip-preview-topic="${choice.value}"]`);
      const target = preview?.querySelector(".trip-preview-lines");
      if (source && target) target.replaceChildren(source.content.cloneNode(true));
    });
  }
})();
