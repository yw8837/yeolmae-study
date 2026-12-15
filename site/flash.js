/* Personal recall, included in profile backups. Self ratings never change a quiz score. */
(() => {
  "use strict";
  const size=5;
  const dailySize=3;
  let temporary=false, completedPractice;
  const plain=v=>v!==null && typeof v==="object" && !Array.isArray(v);
  const idFor=(id,lang)=>typeof id==="string" && id.length<=155 &&
    !/[\u0000-\u001f]/u.test(id) &&
    ((id.startsWith(lang+"/") && id.length>lang.length+1) ||
     (lang==="ko" && id.startsWith("learn-ko/") && id.length>9));
  function valid(data) {
    if(!plain(data) || Object.keys(data).some(lang=>!["ko","en","ja"].includes(lang))) return false;
    return Object.entries(data).every(([lang,state])=>plain(state) &&
      Object.entries(state).every(([key,value])=>{
        if(key==="level") return Number.isInteger(value) && !!window.GradedVocab?.labels[lang][value];
        if(key==="last") return ["flash","graded","quiz","trip","basics"].includes(value);
        if(key==="saved") return Array.isArray(value) && value.length<=30000 &&
          new Set(value).size===value.length && value.every(id=>idFor(id,lang));
        if(key==="daily") return plain(value) && typeof value.day==="string" &&
          /^\d{4}-\d\d-\d\d$/.test(value.day) && Array.isArray(value.ids) &&
          value.ids.length<=dailySize && new Set(value.ids).size===value.ids.length &&
          value.ids.every(id=>idFor(id,lang)) && typeof value.done==="boolean";
        if(key==="history") return plain(value) && Object.keys(value).length<=30000 &&
          Object.entries(value).every(([id,n])=>idFor(id,lang) && Number.isSafeInteger(n) && n>0);
        return (key==="practice" || /^(0|[1-9][0-9]?)$/.test(key) &&
          !!window.GradedVocab?.labels[lang][Number(key)]) && validRun(value) &&
          [...value.queue,...value.again].every(id=>idFor(id,lang)) &&
          (value.review===undefined || typeof value.review==="boolean");
      }));
  }
  function normalize(p,{migrate=false}={}) {
    if(p.flashCards!==undefined) return;
    p.flashCards={};
    if(!migrate) return;
    for(const lang of ["ko","en","ja"]) {
      const state={}, key="flash-v1:"+p.id+":"+lang;
      for(const suffix of ["","saved","history","last","practice",
          ...window.GradedVocab.labels[lang].map((_,i)=>String(i))]) {
        try {
          const raw=localStorage.getItem(key+(suffix?":"+suffix:""));
          if(raw===null) continue;
          const field=suffix || "level", value=JSON.parse(raw);
          if(valid({[lang]:{[field]:value}})) state[field]=value;
        } catch { temporary=true; }
      }
      if(!Object.hasOwn(state,"saved")) state.saved=[...new Set(
        Object.values(state).filter(validRun).flatMap(r=>[...r.again,...(r.review?r.queue.slice(r.pos):[])]))];
      if(!state.saved.length) delete state.saved;
      if(Object.keys(state).length) p.flashCards[lang]=state;
    }
  }
  function read(p,lang,field="level") { return p.flashCards?.[lang]?.[field]; }
  function save(p,lang,field,value) {
    p.flashCards ??= {}; p.flashCards[lang] ??= {};
    p.flashCards[lang][field]=JSON.parse(JSON.stringify(value));
  }
  function validRun(r) {
    const ids=v=>Array.isArray(v) && v.length<=size && new Set(v).size===v.length &&
      v.every(id=>typeof id==="string" && id.length<=155);
    return Number.isSafeInteger(r?.offset) && r.offset>=0 && ids(r.queue) && r.queue.length>0 &&
      Number.isInteger(r.pos) && r.pos>=0 && r.pos<=r.queue.length && ids(r.again) &&
      r.again.every(id=>r.queue.slice(0,r.pos).includes(id));
  }
  function saved(p,lang) {
    let ids=read(p,lang,"saved");
    if(!Array.isArray(ids)) {
      // Keep the previous release's pending retries when a learner returns.
      ids=[];
      window.GradedVocab.labels[lang].forEach((_,i)=>{
        const r=read(p,lang,String(i));
        if(validRun(r)) ids.push(...r.again,...(r.review?r.queue.slice(r.pos):[]));
      });
    }
    return [...new Set(ids.filter(id=>typeof id==="string" && id.length<=155 &&
      (id.startsWith(lang+"/") || (lang==="ko" && id.startsWith("learn-ko/")))))];
  }
  // A rating moves a difficult word to the tail. Reserve one slot for the
  // most recent repeated miss and keep the rest oldest-first to avoid starvation.
  function reviewPlan(p,lang,today,ids) {
    const previous=read(p,lang,"daily");
    const daily=previous && previous.day===today?previous:{day:today,ids:[],done:false};
    const available=daily.done?ids:ids.filter(id=>!daily.ids.includes(id));
    const history=read(p,lang,"history");
    const recent=available.findLast(id=>history?.[id]>1);
    const ordered=recent?[recent,...available.filter(id=>id!==recent)]:available;
    const limit=daily.done?dailySize:dailySize-daily.ids.length;
    const practice=read(p,lang,"practice");
    const pending=validRun(practice)?practice.queue.slice(practice.pos):[];
    const resume=pending.length>0 && pending.length<=limit && pending.every(id=>available.includes(id));
    return {daily,resume,queue:resume?pending:ordered.slice(0,limit)};
  }
  function info(p,lang,today) {
    const labels=window.GradedVocab.labels[lang];
    let level=read(p,lang) ?? p.gradedVocab?.levels[lang] ?? 0;
    if(!Number.isInteger(level) || !labels[level]) level=0;
    const r=read(p,lang,String(level));
    const ids=saved(p,lang), {daily,queue}=reviewPlan(p,lang,today,ids);
    return {level,label:labels[level],run:validRun(r)?r:null,count:ids.length,
      batch:daily.done?0:queue.length,reviewed:daily.done?daily.ids.length:0,last:read(p,lang,"last")};
  }
  function remember(p,lang,mode) {
    if(read(p,lang,"last")!==mode) save(p,lang,"last",mode);
  }
  function bind(app,vm,actions,{icon,esc,go,studyWeek,changed,advanceFlash,marked}) {
    const p={id:vm.profile.id,gradedVocab:vm.profile.gradedVocab,flashCards:JSON.parse(JSON.stringify(vm.profile.flashCards||{}))};
    if(changed) completedPractice=undefined;
    const root=app.querySelector(".flash-room"), api=window.GradedVocab, lang=vm.studyLang;
    const key=p.id+":"+lang, locale=({ko:"ko-KR",en:"en-US",ja:"ja-JP"})[lang];
    const labels=api.labels[lang];
    let {level}=info(p,lang,vm.today);
    let deck,run,revealed=false,markedIds,saving=false;
    const runKey=()=>marked?"practice":String(level);
    const newRun=offset=>({offset,queue:deck.slice(offset,offset+(marked?dailySize:size)).map(e=>e.id),pos:0,again:[],review:false});
    function open() {
      window.hangulAudio.stop();
      window.speechSynthesis?.cancel();
      markedIds=saved(p,lang).filter(id=>api.getEntry(id)?.band.startsWith(lang));
      const plan=marked && reviewPlan(p,lang,vm.today,markedIds);
      deck=marked ? plan.queue.map(id=>api.getEntry(id)) : api.deck(lang,level);
      run=read(p,lang,runKey());
      if(marked) {
        if(validRun(run) && run.pos===run.queue.length && completedPractice===key &&
          run.queue.every(id=>api.getEntry(id)?.band.startsWith(lang))) {
          draw();
          return;
        }
        if(!deck.length) {
          root.innerHTML=`<h1>다시 볼 단어</h1><div class="flash-empty">${window.Harvest.fruit(true)}<h2>지금은 모아 둔 단어가 없어요.</h2>
            <p>단어 카드에서 ‘다시 볼래요’를 누르면 여기에 모여요.</p>${go("단어 보러 가기","flash","button primary")}</div>`;
          return;
        }
        if(!plan.resume || !run.queue.every(id=>api.getEntry(id)?.band.startsWith(lang))) run=newRun(0);
      } else if(!validRun(run) || !deck[run.offset] ||
          !run.queue.every(id=>api.getEntry(id)?.band===lang+level)) run=newRun(0);
      if(!marked) {
        if(advanceFlash && run.pos===run.queue.length) {
          run=newRun(run.offset+size>=deck.length?0:run.offset+size);
          save(p,lang,runKey(),run);
        }
        advanceFlash=false;
        run.again=run.again.filter(id=>markedIds.includes(id));
        remember(p,lang,"flash");
      }
      save(p,lang,runKey(),run);
      draw();
      if(JSON.stringify(p.flashCards)!==JSON.stringify(vm.profile.flashCards))
        setTimeout(()=>{
          if(root.isConnected) actions.flashSeen(lang,null,p.flashCards,p.id);
        },0);
    }
    function draw(focus=false) {
      const card=api.getEntry(run.queue[run.pos]);
      const count=run.again.length;
      const more=markedIds.filter(id=>!run.queue.includes(id));
      const button=(op,label,style="primary")=>`<button class="button ${style}" type="button" data-flash="${op}">${label}</button>`;
      const isLast=run.offset+size>=deck.length;
      const example=card?.example ? `<details class="flash-context"><summary>예문 보기</summary><p lang="${lang}">${esc(card.example)}</p>
        ${card.translation && card.translation!==card.example?`<p>${esc(card.translation)}</p>`:""}<button type="button" data-flash="example">${icon("sound")} 예문 듣기</button></details>`:"";
      const answer=card && revealed ? `<div class="flash-answer">${card.picture?`<span aria-hidden="true">${esc(card.picture)}</span>`:""}
        <p>${esc(card.meaning)}</p>${card.gloss?`<small lang="en">${esc(card.gloss)}</small>`:""}${example}</div>`:"";
      const next=marked ? go("오늘은 여기까지","lobby","button primary") :
        button("next",isLast?"처음부터":"다음 단어",count?"secondary":"primary");
      const left=run.queue.length-run.pos;
      root.innerHTML=`<div class="flash-head"><h1>${marked?"다시 볼 단어":"단어 카드"}</h1>${marked?go("카드로 돌아가기","flash"):`<select aria-label="단어 단계">${labels.map((s,i)=>`<option value="${i}" ${i===level?"selected":""}>${esc(s)}</option>`).join("")}</select>`}</div>
        <div class="flash-progress"><span>${marked?"이번 복습 "+run.pos+" / "+run.queue.length:run.review?"다시 보는 단어":(run.offset+1)+"–"+Math.min(deck.length,run.offset+size)+" / "+deck.length+"단어"}</span>
        <span aria-label="${run.pos}개 확인">${run.queue.map((_,i)=>window.Harvest.fruit(i<run.pos)).join("")}</span></div>
        ${card?`<article class="flash-sheet">
          <small>${left===1?"마지막 카드":run.pos+1+" / "+run.queue.length}</small>
          <h2 tabindex="-1" lang="${lang}">${esc(card.term)}</h2>
          ${card.reading && card.reading!==card.term?`<p lang="${lang}">${esc(card.reading)}</p>`:""}
          <button type="button" data-flash="say">${icon("sound")} 듣기</button>
          <div aria-live="polite">${answer}</div></article>
          <div class="flash-buttons">${revealed ? button("again","다시 볼래요","secondary")+button("know","알아요") : button("flip","뜻 보기")}</div>`:
        `<article class="flash-sheet flash-finish">
          ${studyWeek(vm)}
          <h2 tabindex="-1">${marked?"오늘 카드 복습 완료":count?count+"개만 더 볼까요?":"한 묶음 끝!"}</h2>
          <p>${marked && count?"헷갈린 단어는 다음에도 볼 수 있어요.":count?run.again.map(id=>esc(api.getEntry(id).term)).join(" · "):run.queue.length+"개를 모두 떠올렸어요."}</p>
          ${run.queue.length>=2?`<div class="round-play">${window.RecallPlay.launchLabel(lang,run.queue.every(id=>api.getEntry(id).band==="ko0"),run.queue.length)}
            <button type="button" data-harvest>${window.Harvest.fruit(true)}<span>열매 따기<small>방금 본 단어로 짝 맞추기</small></span></button></div>`:""}</article>
          <div class="flash-buttons">${count?button("repeat",marked?"한 번 더 연습":"다시 볼 단어 "+count+"개",marked?"secondary":"primary"):""}${next}</div>
          ${marked && more.length?button("next","다른 단어도 연습하기","text-link"):""}`}
        ${card && !revealed && run.pos===0 && !run.offset && !run.review?`<p class="flash-tip">${marked?"‘알아요’를 누르면 복습 목록에서 빠져요.":"뜻을 떠올려 보세요. 헷갈리면 ‘다시 볼래요’를 눌러요."}</p>`:""}
        <footer>${!marked && markedIds.length?go("다시 볼 단어 "+markedIds.length+"개","marked"):go("단계별 어휘 퀴즈","graded")}${go("메인으로","lobby")}</footer>
        ${temporary?"<p>이 탭에서만 이어 볼 수 있어요.</p>":""}`;
      if(!card) {
        const round={source:"flash",phase:"done",queue:run.queue,size:run.queue.length};
        window.Harvest.bind(root,vm,{esc,icon,speak:actions.speak,round});
        window.RecallPlay.bind(root,vm,{esc,icon,speak:actions.speak,ids:run.queue,round,
          child:run.queue.every(id=>api.getEntry(id).band==="ko0"),next:root.querySelector("[data-flash=next]")});
      }
      if(focus) {
        root.querySelector(".flash-sheet>h2").focus({preventScroll:true});
        window.scrollTo({top:0,behavior:"instant"});
      }
      if(!marked) root.querySelector("select").onchange=e=>{
        if(saving) return;
        level=Number(e.target.value);
        save(p,lang,"level",level);remember(p,lang,"flash");
        revealed=false;open();
        root.querySelector("select")?.focus({preventScroll:true});
      };
      root.onclick=e=>{
        const op=e.target.closest("[data-flash]")?.dataset.flash;
        if(!op || saving) return;
        if(op==="say" || op==="example") return actions.speak(op==="example"?card.example:card.reading || card.term,locale);
        if(op==="flip") {
          revealed=true;draw();
          root.querySelector('[data-flash="again"]').focus({preventScroll:true});
          return;
        }
        if(op==="again" || op==="know") {
          if(!revealed || !card) return;
          markedIds=saved(p,lang).filter(id=>id!==card.id && api.getEntry(id)?.band.startsWith(lang));
          const history=read(p,lang,"history");
          const counts=history && typeof history==="object" && !Array.isArray(history)?history:{};
          if(op==="again") {
            run.again.push(card.id);
            markedIds.push(card.id);
            counts[card.id]=Math.min(Number.MAX_SAFE_INTEGER,(Number.isSafeInteger(counts[card.id])?counts[card.id]:0)+1);
          } else delete counts[card.id];
          save(p,lang,"history",counts);
          save(p,lang,"saved",markedIds);
          run.pos++;
          if(marked) {
            const daily=read(p,lang,"daily");
            const day=actions.today();
            if(daily?.day!==day || !daily.done) {
              const ids=daily?.day===day?daily.ids.slice():[];
              if(!ids.includes(card.id)) ids.push(card.id);
              save(p,lang,"daily",{day,ids,done:ids.length>=dailySize || run.pos===run.queue.length});
            }
          }
        } else if(op==="repeat") {
          run={offset:run.offset,queue:run.again,pos:0,again:[],review:true};
        } else if(op==="next") {
          if(marked) deck=saved(p,lang).filter(id=>more.includes(id)).map(id=>api.getEntry(id));
          run=newRun(marked || isLast?0:run.offset+size);
        } else return;
        revealed=false;
        if(!marked) {save(p,lang,"level",level);remember(p,lang,"flash");}
        completedPractice=marked && run.pos===run.queue.length ? key : undefined;
        save(p,lang,runKey(),run);
        window.hangulAudio.stop();
        window.speechSynthesis?.cancel();
        saving=true;
        const persisted=actions.flashSeen(lang,card?.term,p.flashCards,p.id);
        draw(true);
        Promise.resolve(persisted).then(()=>{
          saving=false;
          app.querySelector(".flash-room .flash-sheet>h2")?.focus({preventScroll:true});
        });
      };
    }
    function start() {
      root.innerHTML="<p>단어장을 여는 중이에요.</p>";
      if(api.ready(lang)) return open();
      api.load(lang).then(()=>{if(root.isConnected) open();},()=>{
        if(!root.isConnected) return;
        root.innerHTML='<button class="button secondary">연결을 확인하고 단어장 다시 열기</button>';
        root.querySelector("button").onclick=start;
      });
    }
    start();
  }
  window.Flash={bind,info,remember,valid,normalize};
})();
