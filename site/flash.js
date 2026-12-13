/* Device-local recall. Self ratings never change a quiz score. */
(() => {
  "use strict";
  const cache=new Map(), size=5;
  const prefix=(p,lang)=>"flash-v1:"+p.id+":"+lang;
  let temporary=false, completedPractice;
  function read(key) {
    try { if(!temporary) return JSON.parse(localStorage.getItem(key)); } catch { temporary=true; }
    return cache.get(key);
  }
  function save(key,value) {
    cache.set(key,value);
    try { localStorage.setItem(key,JSON.stringify(value)); } catch { temporary=true; }
  }
  function validRun(r) {
    const ids=v=>Array.isArray(v) && v.length<=size && new Set(v).size===v.length &&
      v.every(id=>typeof id==="string" && id.length<=155);
    return Number.isInteger(r?.offset) && r.offset>=0 && ids(r.queue) && r.queue.length>0 &&
      Number.isInteger(r.pos) && r.pos>=0 && r.pos<=r.queue.length && ids(r.again) &&
      r.again.every(id=>r.queue.slice(0,r.pos).includes(id));
  }
  function saved(p,lang) {
    const key=prefix(p,lang);
    let ids=read(key+":saved");
    if(!Array.isArray(ids)) {
      // Keep the previous release's pending retries when a learner returns.
      ids=[];
      window.GradedVocab.labels[lang].forEach((_,i)=>{
        const r=read(key+":"+i);
        if(validRun(r)) ids.push(...r.again,...(r.review?r.queue.slice(r.pos):[]));
      });
    }
    const history=read(key+":history");
    const misses=id=>Number.isSafeInteger(history?.[id])?history[id]:0;
    return [...new Set(ids.filter(id=>typeof id==="string" && id.length<=155 &&
      (id.startsWith(lang+"/") || (lang==="ko" && id.startsWith("learn-ko/")))))].sort((a,b)=>misses(b)-misses(a));
  }
  function info(p,lang) {
    const key=prefix(p,lang), labels=window.GradedVocab.labels[lang];
    let level=read(key) ?? p.gradedVocab?.levels[lang] ?? 0;
    if(!Number.isInteger(level) || !labels[level]) level=0;
    const r=read(key+":"+level);
    const ids=saved(p,lang), practice=read(key+":practice");
    const pending=validRun(practice)?practice.queue.slice(practice.pos):[];
    const batch=pending.length && pending.every(id=>ids.includes(id))?pending.length:Math.min(3,ids.length);
    return {level,label:labels[level],run:validRun(r)?r:null,count:ids.length,batch,last:read(key+":last")};
  }
  function remember(p,lang,mode) {
    const key=prefix(p,lang)+":last";
    if(read(key)!==mode) save(key,mode);
  }
  function bind(app,vm,actions,{icon,esc,go,studyWeek,changed,advanceFlash,marked}) {
    if(changed) completedPractice=undefined;
    const root=app.querySelector(".flash-room"), api=window.GradedVocab, lang=vm.studyLang;
    const key=prefix(vm.profile,lang), locale=({ko:"ko-KR",en:"en-US",ja:"ja-JP"})[lang];
    const labels=api.labels[lang];
    let {level}=info(vm.profile,lang);
    let deck,run,revealed=false,markedIds;
    const runKey=()=>key+":"+(marked?"practice":level);
    const newRun=offset=>({offset,queue:deck.slice(offset,offset+(marked?3:size)).map(e=>e.id),pos:0,again:[],review:false});
    function open() {
      window.hangulAudio.stop();
      window.speechSynthesis?.cancel();
      markedIds=saved(vm.profile,lang).filter(id=>api.getEntry(id)?.band.startsWith(lang));
      deck=marked ? markedIds.map(id=>api.getEntry(id)) : api.deck(lang,level);
      run=read(runKey());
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
        if(!validRun(run) || run.pos===run.queue.length || !run.queue.slice(run.pos).every(id=>markedIds.includes(id)) ||
          !run.queue.every(id=>api.getEntry(id)?.band.startsWith(lang))) run=newRun(0);
      } else if(!validRun(run) || !deck[run.offset] ||
          !run.queue.every(id=>api.getEntry(id)?.band===lang+level)) run=newRun(0);
      if(!marked) {
        if(advanceFlash && run.pos===run.queue.length) {
          run=newRun(run.offset+size>=deck.length?0:run.offset+size);
          save(runKey(),run);
        }
        advanceFlash=false;
        run.again=run.again.filter(id=>markedIds.includes(id));
        remember(vm.profile,lang,"flash");
      }
      draw();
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
      const next=marked ? (more.length?button("next","다음 복습",count?"secondary":"primary"):go("단어로 돌아가기","flash","button "+(count?"secondary":"primary"))) :
        button("next",isLast?"처음부터":"다음 단어",count?"secondary":"primary");
      const left=run.queue.length-run.pos;
      root.innerHTML=`<div class="flash-head"><h1>${marked?"다시 볼 단어":"단어만"}</h1>${marked?go("단어로 돌아가기","flash"):`<select aria-label="단어 단계">${labels.map((s,i)=>`<option value="${i}" ${i===level?"selected":""}>${esc(s)}</option>`).join("")}</select>`}</div>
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
          <h2 tabindex="-1">${count?count+"개만 더 볼까요?":marked && !markedIds.length?"다시 볼 단어를 다 봤어요!":"한 묶음 끝!"}</h2>
          <p>${count?run.again.map(id=>esc(api.getEntry(id).term)).join(" · "):run.queue.length+"개를 모두 떠올렸어요."}</p>
          ${run.queue.length>=2?`<button type="button" data-harvest>${icon("leaf")} 방금 본 단어로 짝 맞추기 ${icon("arrow")}</button>`:""}</article>
          <div class="flash-buttons">${count?button("repeat","다시 볼 단어 "+count+"개"):""}${next}</div>`}
        ${card && !revealed && run.pos===0 && !run.offset && !run.review?`<p class="flash-tip">${marked?"‘알아요’를 누르면 복습 목록에서 빠져요.":"뜻을 떠올려 보세요. 헷갈리면 ‘다시 볼래요’를 눌러요."}</p>`:""}
        <footer>${!marked && markedIds.length?go("다시 볼 단어 "+markedIds.length+"개","marked"):go("단계별 어휘 퀴즈","graded")}${go("메인으로","lobby")}</footer>
        ${temporary?"<p>이 탭에서만 이어 볼 수 있어요.</p>":""}`;
      if(!card) window.Harvest.bind(root,vm,{esc,icon,speak:actions.speak,round:{queue:run.queue,size:run.queue.length}});
      if(focus) {
        root.querySelector("h2").focus({preventScroll:true});
        window.scrollTo({top:0,behavior:"instant"});
      }
      if(!marked) root.querySelector("select").onchange=e=>{
        level=Number(e.target.value);
        save(key,level);remember(vm.profile,lang,"flash");
        revealed=false;open();
        root.querySelector("select").focus({preventScroll:true});
      };
      root.onclick=e=>{
        const op=e.target.closest("[data-flash]")?.dataset.flash;
        if(!op) return;
        if(op==="say" || op==="example") return actions.speak(op==="example"?card.example:card.reading || card.term,locale);
        if(op==="flip") {
          revealed=true;draw();
          root.querySelector('[data-flash="again"]').focus({preventScroll:true});
          return;
        }
        if(op==="again" || op==="know") {
          if(!revealed || !card) return;
          markedIds=saved(vm.profile,lang).filter(id=>id!==card.id && api.getEntry(id)?.band.startsWith(lang));
          const history=read(key+":history");
          const counts=history && typeof history==="object" && !Array.isArray(history)?history:{};
          if(op==="again") {
            run.again.push(card.id);
            markedIds.push(card.id);
            counts[card.id]=(Number.isSafeInteger(counts[card.id])?counts[card.id]:0)+1;
          } else delete counts[card.id];
          save(key+":history",counts);
          save(key+":saved",markedIds);
          run.pos++;
        } else if(op==="repeat") {
          run={offset:run.offset,queue:run.again,pos:0,again:[],review:true};
        } else if(op==="next") {
          if(marked) deck=saved(vm.profile,lang).filter(id=>more.includes(id)).map(id=>api.getEntry(id));
          run=newRun(marked || isLast?0:run.offset+size);
        } else return;
        revealed=false;
        if(!marked) {save(key,level);remember(vm.profile,lang,"flash");}
        completedPractice=marked && run.pos===run.queue.length ? key : undefined;
        save(runKey(),run);
        window.hangulAudio.stop();
        window.speechSynthesis?.cancel();
        draw(true);
        if(card) actions.flashSeen(lang,card.term);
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
  window.Flash={bind,info,remember};
})();
