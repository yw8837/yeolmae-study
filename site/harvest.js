/* Optional retrieval game. Completed-round words come before previously studied cards.
   The game has no write path to scores, review intervals or league results. */
(() => {
  "use strict";
  function fruit(full) {
    return `<svg viewBox="0 0 48 50" aria-hidden="true" class="orchard-fruit ${full?"ripe":""}">
      <path d="M24 16Q24 6 14 6Q15 12 24 16M24 16Q26 2 41 4Q40 14 24 16" fill="${full?"#56814b":"currentColor"}"/>
      <path d="M24 15C12 12 4 20 5 31C6 43 15 47 25 46C37 47 43 40 43 29C43 20 35 12 24 15Z"
        fill="${full?"#ffa737":"none"}" stroke="${full?"#be641e":"currentColor"}" stroke-width="1.8" ${full?"":'stroke-dasharray="3 3"'}/>
      ${full?'<path d="M11 25Q12 21 16 20" fill="none" stroke="#ffdf8b" stroke-width="3" stroke-linecap="round"/><g fill="#58381c"><circle cx="18" cy="30" r="1.8"/><circle cx="31" cy="30" r="1.8"/><path d="M21 33Q24 38 28 33" stroke="#58381c" fill="none" stroke-width="1.5" stroke-linecap="round"/></g>':""}</svg>`;
  }
  // Share the whitelist with both games. Short reviews can use older studied
  // words, but must never fill their boards from unlearned catalog entries.
  function practiceIds(profile,lang,round=window.GradedVocab.current(profile,lang),limit=5) {
    const api=window.GradedVocab;
    const band=lang+api.levelFor(profile,lang);
    const flash=round?.source==="flash";
    const ids=[], seen=new Set();
    const add=id=>{
      const entry=api.getEntry(id);
      if(ids.length>=limit || seen.has(id) || !entry || (flash?!entry.band.startsWith(lang):entry.band!==band)) return;
      seen.add(id);
      ids.push(id);
    };
    // Self-rated cards have their own level and review queue, independent of
    // the quiz level. Their completed board stays within that exact queue.
    if(flash) {
      if(round.phase==="done") round.queue.slice(0,round.size).forEach(add);
      return ids;
    }
    if(round?.phase==="teach") {
      round.fresh.slice(0,round.taught+1).forEach(add);
      return ids;
    }
    const completed=round?.phase==="done";
    const shown=completed?round.size:Math.min(round?.size || 0,(round?.pos || 0)+(round?.phase==="feedback"?1:0));
    round?.queue.slice(0,shown).forEach(add);
    Object.keys(profile.gradedVocab?.cards || {}).forEach(add);
    return ids;
  }
  function pairs(round,ids=round?.queue.slice(0,round.size) || []) {
    const cards=[];
    for(const id of ids) {
      const entry=window.GradedVocab.getEntry(id);
      if(!entry) continue;
      const image=entry.band==="ko0" && entry.picture;
      const clue=image || entry.meaning;
      if(!clue || clue===entry.term || cards.some(c=>c.clue===clue || c.term===entry.term)) continue;
      cards.push({id:entry.id,term:entry.term,sound:entry.reading||entry.term,image,clue});
    }
    return cards;
  }
  function shuffle(order) {
    const copy=order.slice();
    for(let i=copy.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function basket(profile,lang) {
    const progress=window.GradedVocab.harvestProgress?.(profile,lang);
    if(!progress?.total) return "";
    const {earned}=progress, filled=earned ? (earned-1)%5+1 : 0;
    const goal=earned-filled+5;
    const message=filled===5?`${goal/5}번째 바구니를 채웠어요!`:
      earned?`다음 바구니까지 ${goal-earned}개`:"복습할 때 첫 답을 맞혀 보세요.";
    return `<details class="word-basket"><summary>
      <span>기억 열매 <b>${earned}개</b></span>
      <span class="basket-row" aria-hidden="true">${Array.from({length:5},(_,i)=>fruit(i<filled)).join("")}</span>
      <small>${message}</small></summary>
      <p>어제까지 배운 단어를 복습할 때 힌트 없이 한 번에 맞히면 열매가 열려요. 한 단어에 하나씩, 모은 열매는 그대로 남아요.</p>
      <p>처음 배운 단어는 다음 날 다시 나와요. 그다음부터는 정답을 떠올린 방식과 지난 복습 날짜에 따라 간격이 달라져요.</p></details>`;
  }
  function bind(app,vm,{esc,icon,speak,round}) {
    const launch=app.querySelector("[data-harvest]");
    if(!launch) return;
    const lang=vm.studyLang;
    const cards=pairs(null,practiceIds(vm.profile,lang,round || window.GradedVocab.current(vm.profile,lang)));
    if(cards.length<2) {launch.remove();return;}
    const game=document.createElement("dialog");
    game.className="harvest";
    game.setAttribute("aria-labelledby","harvest-title");
    app.append(game);
    const order=cards.map((_,i)=>i);
    let selected, count;
    const missed=new Set();
    const pictures=cards.every(card=>card.image);
    const read=(i,explicit=false)=>{
      if(explicit || lang!=="ko" || vm.profile.gradedVocab?.readAloud!==false)
        window.WordSounds.exercise(speak,window.GradedVocab.getEntry(cards[i].id),lang,!explicit);
    };
    const clueFor=card=>card.image?window.Picnic.picture({term:card.term,picture:card.image}):esc(card.clue);
    const pairLabel=card=>esc(card.term)+" · "+clueFor(card);
    const canFlip=()=>cards.every(card=>!((vm.profile.gradedVocab?.cards[card.id]?.[1] ?? Infinity)<=Date.now()));
    const credit='<small class="voice-credit" data-voice-status aria-live="polite">AI 합성 음성</small>';
    const flipInvite=()=>canFlip()?'<button type="button" data-flip-start class="flip-switch">뒤집기 놀이</button>':"";
    let spots, targets, slips;
    function flipBoard(){
      spots=shuffle(order);
      targets=shuffle(order);
      slips=new Set();
      game.innerHTML=`<header><h2 id="harvest-title">열매 뒤집기</h2>
        <button type="button" data-close aria-label="결과로 돌아가기">${icon("close")}</button></header>
        <div class="flip-prompt" role="status">낱말이 어디 있는지 기억해요.<br>누르면 소리를 들을 수 있어요.</div>
        <div class="flip-grid">${spots.map((i,n)=>`<button type="button" data-spot="${n}">
          <small>${n+1}</small><span lang="${lang}">${esc(cards[i].term)}</span></button>`).join("")}</div>
        <button class="button primary" type="button" data-hide-words>다 외웠어요 · 뒤집기</button>
        <button class="button quiet" type="button" data-again>짝 맞추기로 돌아가기</button>${credit}`;
      game.querySelector("[data-spot]").focus();
    }
    function flipPrompt(feedback=""){
      const prompt=game.querySelector(".flip-prompt");
      const left=targets.length;
      const card=cards[targets[0]];
      const clue=card.image?`<button type="button" data-read="${targets[0]}" aria-label="그림 이름 듣기">${clueFor(card)}${icon("sound")}</button>`:
        `<b>${esc(card.clue)}</b>`;
      prompt.innerHTML=`${feedback?'<span class="flip-note">'+feedback+'</span>':""}
        ${clue}<span class="flip-question">${card.image?"어디에 숨었을까요?":"이 뜻을 가진 단어는?"} <small>${cards.length-left} / ${cards.length}</small></span>`;
    }
    function hideWords(){
      game.querySelector("[data-hide-words]").remove();
      game.querySelectorAll("[data-spot]").forEach((button,n)=>{
        button.setAttribute("aria-label",(n+1)+"번 열매");
        button.querySelector("span").innerHTML=fruit(true);
        button.classList.add("covered");
      });
      flipPrompt();
      game.querySelector("[data-spot]").focus();
    }
    function turn(button){
      const n=Number(button.dataset.spot), i=spots[n], card=cards[i];
      if(game.querySelector("[data-hide-words]")) return read(i,true);
      if(i!==targets[0]) {
        slips.add(targets[0]);
        flipPrompt(`${n+1}번 · ${esc(card.term)} ${clueFor(card)}`);
        return;
      }
      read(i);
      button.disabled=true;
      button.removeAttribute("aria-label");
      button.classList.remove("covered");
      button.querySelector("span").textContent=card.term;
      targets.shift();
      if(targets.length){
        flipPrompt(esc(card.term)+" 찾았어요!");
        game.querySelector("[data-spot]:enabled").focus({preventScroll:true});
        return;
      }
      game.querySelector(".flip-prompt").innerHTML=`<b>${slips.size?"끝까지 다 찾았어요!":"한 번에 다 찾았어요!"}</b>
        <span class="flip-note">${slips.size?"헷갈린 낱말을 눌러 다시 들어 보세요.":"다시 하면 낱말 자리가 바뀌어요."}</span>`;
      game.querySelector(".flip-grid").outerHTML=`<div class="fruit-done">
        ${[...slips].map(j=>`<button type="button" class="pair-review" data-read="${j}">${icon("sound")}${pairLabel(cards[j])}</button>`).join("")}
        <button type="button" class="button primary" data-flip-start>자리를 바꿔 한 번 더</button></div>`;
      game.querySelector("[data-flip-start]").focus();
    }
    function tile(i,side) {
      const {term,image}=cards[i];
      const attr=side==="term"?`lang="${lang}"`:image?`class="fruit-image" aria-label="${esc(term)} 그림"`:"";
      return `<button type="button" data-pair="${i}" data-side="${side}" aria-pressed="false" ${attr}>${side==="term"?esc(term):clueFor(cards[i])}</button>`;
    }
    function start(){
      count=0;
      missed.clear();
      selected=null;
      const left=shuffle(order), right=shuffle(order);
      if(right.every((n,i)=>n===left[i])) right.push(right.shift());
      game.innerHTML=`<header><h2 id="harvest-title">열매 따기</h2>${flipInvite()}
        <button type="button" data-close aria-label="결과로 돌아가기">${icon("close")}</button></header>
        <div class="fruit-branch" aria-hidden="true">${order.map(()=>fruit(false)).join("")}</div>
        <p role="status">낱말과 ${pictures?"그림":"뜻"}을 하나씩 눌러 짝을 찾아요.</p>
        <div class="fruit-tiles">${left.map((n,i)=>tile(n,"term")+tile(right[i],"clue")).join("")}</div>`;
      game.insertAdjacentHTML("beforeend",credit);
      if(game.open) game.querySelector("[data-pair]").focus();
    }
    function finish(){
      const review=[...missed].map(i=>{
        const card=cards[i];
        return `<button type="button" class="pair-review" data-read="${i}">
          ${icon("sound")}<span lang="${lang}">${esc(card.term)}</span> · ${clueFor(card)}</button>`;
      }).join("");
      const next=app.querySelector(".graded-exits [data-graded=start]");
      game.querySelector(".fruit-tiles").innerHTML=`<div class="fruit-done">
        <h3 tabindex="-1">${missed.size?"끝까지 다 찾았어요!":"한 번에 다 찾았어요!"}</h3>
        <p>${count}쌍을 맞춰 열매 ${count}개를 땄어요.</p>
        ${review?`<section><h4>헷갈린 짝 다시 듣기</h4>${review}</section>`:""}
        <button type="button" class="button primary" data-again>섞어서 한 번 더</button>
        ${next?'<button type="button" class="button secondary" data-continue>다음 한 판</button>':""}
        <button type="button" class="button secondary" data-close>결과로 돌아가기</button></div>`;
      game.querySelector("h3").focus();
    }
    function pick(b) {
      const i=Number(b.dataset.pair), status=game.querySelector("[role=status]");
      const other=selected;
      if(other) other.setAttribute("aria-pressed","false");
      if(other===b) {selected=null;status.textContent="다른 짝을 골라 보세요.";return;}
      if(b.dataset.side==="term") read(i);
      if(!other || other.dataset.side===b.dataset.side) {
        selected=b;
        b.setAttribute("aria-pressed","true");
        status.textContent=b.dataset.side==="term"?cards[i].term+" · "+(pictures?"그림":"뜻")+"을 찾아요.":"어울리는 낱말을 찾아요.";
        return;
      }
      selected=null;
      if(other.dataset.pair!==b.dataset.pair) {
        missed.add(i);
        missed.add(Number(other.dataset.pair));
        const term=cards[Number((b.dataset.side==="term"?b:other).dataset.pair)];
        status.innerHTML="다시 봐요. "+pairLabel(term);
        return;
      }
      b.disabled=other.disabled=true;
      game.querySelectorAll(".orchard-fruit")[count++].outerHTML=fruit(true);
      status.innerHTML=pairLabel(cards[i])+"  ("+count+"/"+cards.length+")";
      if(count===cards.length) finish();
      else game.querySelector("[data-pair]:enabled").focus({preventScroll:true});
    }
    game.onclick=e=>{
      const b=e.target.closest("button");
      if(!b || b.disabled) return;
      if(b.hasAttribute("data-close")) game.close();
      else if(!canFlip() && (b.hasAttribute("data-flip-start") || game.querySelector(".flip-prompt"))) {
        game.close();
        app.querySelector(".graded-exits .primary")?.focus();
      }
      else if(b.hasAttribute("data-flip-start")) flipBoard();
      else if(b.hasAttribute("data-hide-words")) hideWords();
      else if(b.hasAttribute("data-spot")) turn(b);
      else if(b.hasAttribute("data-again")) start();
      else if(b.hasAttribute("data-read")) read(Number(b.dataset.read),true);
      else if(b.hasAttribute("data-continue")) {
        game.close();
        app.querySelector(".graded-exits [data-graded=start]")?.click();
      }
      else if(b.hasAttribute("data-pair")) pick(b);
    };
    game.onclose=()=>{window.WordSounds.stop();window.hangulAudio?.stop();window.speechSynthesis?.cancel();launch.focus({preventScroll:true});};
    launch.onclick=()=>{start();game.showModal();game.querySelector("[data-pair]").focus();};
  }
  window.Harvest={bind,fruit,practiceIds,pairs,basket};
})();
