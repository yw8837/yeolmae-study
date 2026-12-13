/* Self assessment stays separate from graded attempts and exam scores. */
(() => {
  const cache=new Map(), size=5;
  let temporary=false;
  function read(key) {
    try { if(!temporary) return JSON.parse(localStorage.getItem(key)); } catch { temporary=true; }
    return cache.get(key);
  }
  function save(key,value) {
    cache.set(key,value);
    try { localStorage.setItem(key,JSON.stringify(value)); } catch { temporary=true; }
  }
  function bind(app,vm,actions,{icon,esc,go}) {
    const root=app.querySelector(".flash-room"), api=window.GradedVocab, lang=vm.studyLang;
    const key="flash-v1:"+vm.profile.id+":"+lang;
    const labels=api.labels[lang];
    let level=read(key) ?? vm.profile.gradedVocab?.levels[lang] ?? 0;
    if(!Number.isInteger(level) || !labels[level]) level=0;
    let deck,run,revealed=false;
    const newRun=offset=>({offset,queue:deck.slice(offset,offset+size).map(e=>e.id),pos:0,again:[],review:false});
    function open() {
      window.hangulAudio.stop();
      window.speechSynthesis?.cancel();
      deck=api.deck(lang,level);
      run=read(key+":"+level);
      const valid=ids=>Array.isArray(ids) && ids.length<=size && ids.every(id=>deck.some(e=>e.id===id));
      if(!Number.isInteger(run?.offset) || !deck[run.offset] || !valid(run.queue) || !run.queue.length ||
        !valid(run.again) || !Number.isInteger(run.pos) || run.pos<0 || run.pos>run.queue.length) run=newRun(0);
      draw();
    }
    function draw(focus=false) {
      const card=deck.find(e=>e.id===run.queue[run.pos]);
      const count=run.again.length;
      const button=(op,label,style="primary")=>`<button class="button ${style}" type="button" data-flash="${op}">${label}</button>`;
      const answer=card && revealed ? `<div class="flash-answer">${card.picture?`<span aria-hidden="true">${esc(card.picture)}</span>`:""}
        <p>${esc(card.meaning)}</p>${card.gloss?`<small lang="en">${esc(card.gloss)}</small>`:""}</div>`:"";
      root.innerHTML=`<div class="flash-head"><h1>단어만</h1><select aria-label="단어 단계">${labels.map((s,i)=>`<option value="${i}" ${i===level?"selected":""}>${esc(s)}</option>`).join("")}</select></div>
        <div class="flash-progress"><span>${run.review?"다시 보는 단어":(run.offset+1)+"–"+Math.min(deck.length,run.offset+size)+" / "+deck.length+"단어"}</span>
        <span>${run.queue.map((_,i)=>window.Harvest.fruit(i<run.pos)).join("")}</span></div>
        ${card?`<article class="flash-sheet">
          <h2 tabindex="-1" lang="${lang}">${esc(card.term)}</h2>
          ${card.reading && card.reading!==card.term?`<p lang="${lang}">${esc(card.reading)}</p>`:""}
          <button type="button" data-flash="say">${icon("sound")} 듣기</button>
          <div aria-live="polite">${answer}</div></article>
          <div class="flash-buttons">${revealed ? button("again","다시 볼래요","secondary")+button("know","알아요") : button("flip","뜻 보기")}</div>`:
        `<article class="flash-sheet"><h2 tabindex="-1">${count?count+"개만 더 볼까요?":"모두 기억했어요!"}</h2>
          <p>${count?run.again.map(id=>esc(deck.find(e=>e.id===id).term)).join(" · "):"다음 묶음도 같은 단계로 이어져요."}</p></article>
          <div class="flash-buttons">${count?button("repeat","다시 볼 단어 "+count+"개"):""}
          ${button("next",run.offset+size>=deck.length?"처음부터":"다음 단어",count?"secondary":"primary")}</div>`}
        ${card && !revealed && run.pos===0 && !run.offset && !run.review?'<p class="flash-tip">뜻을 떠올려 보세요. 헷갈리면 ‘다시 볼래요’를 눌러요.</p>':""}
        <footer>${go("단계별 어휘 퀴즈","graded")}${go("공부방으로","home")}</footer>
        ${temporary?"<p>이 탭에서만 이어 볼 수 있어요.</p>":""}`;
      if(focus) root.querySelector("h2").focus({preventScroll:true});
      root.querySelector("select").onchange=e=>{
        level=Number(e.target.value);save(key,level);revealed=false;open();
        root.querySelector("select").focus({preventScroll:true});
      };
      root.onclick=e=>{
        const op=e.target.closest("[data-flash]")?.dataset.flash;
        if(!op) return;
        if(op==="say") return actions.speak(card.reading || card.term,({ko:"ko-KR",en:"en-US",ja:"ja-JP"})[lang]);
        if(op==="flip") {
          revealed=true;draw();
          root.querySelector('[data-flash="again"]').focus({preventScroll:true});
          return;
        }
        if(op==="again" || op==="know") {
          if(!revealed || !card) return;
          if(op==="again") run.again.push(card.id);
          run.pos++;
        } else if(op==="repeat") {
          run={offset:run.offset,queue:run.again,pos:0,again:[],review:true};
        } else if(op==="next") run=newRun(run.offset+size>=deck.length?0:run.offset+size);
        else return;
        revealed=false;
        save(key+":"+level,run);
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
  window.Flash={bind};
})();
