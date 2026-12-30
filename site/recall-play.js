/* A practice board. Never write a grade, review interval, study day or account record.
   Each launch gets only the words visible so far. Closing it discards the board. */
(() => {
  "use strict";
  const locales={ko:"ko-KR",en:"en-US",ja:"ja-JP"};
  const shuffle=items=>{
    const out=[...items];
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  };
  const target=e=>e.reading || e.term;
  const gameNameFor=(lang,picture)=>picture?"그림 찾기":lang==="ja"?"가나 맞추기":"단어 조립";
  // Keep small kana with their base, and never turn punctuation into an empty button.
  function piecesOf(text) {
    const words=text.match(/\S+\s*/gu);
    if(words?.length>1 && words.length<=6) return words;
    const units=Array.from(text).reduce((list,c)=>{
      if(list.length && /[\s’'‐-]|[ゃゅょぁぃぅぇぉャュョァィゥェォ]|[\u0300-\u036f]/u.test(c)) list[list.length-1]+=c;
      else list.push(c);
      return list;
    },[]);
    const result=[];
    while(units.length) result.push(units.splice(0,Math.ceil(units.length/(6-result.length))).join(""));
    return result;
  }
  function tiles(word,deck,lang) {
    const parts=piecesOf(word);
    const spare=shuffle([...new Set(deck.flatMap(e=>piecesOf(target(e))))]);
    const fallback=Array.from(({en:"aeioutnr",ko:"가다나라",ja:"あいうえお"})[lang]);
    const extra=[];
    for(const part of [...spare,...fallback]) {
      if(extra.length>=Math.max(1,4-parts.length)) break;
      if(!word.includes(part.trim()) && !extra.some(x=>x.trim()===part.trim()) && part.trim()) extra.push(part);
    }
    const pool=shuffle([...parts,...extra]);
    if(pool.slice(0,parts.length).join("")===word && extra.length) pool.unshift(pool.pop());
    return {parts,pool};
  }
  const symbol=`<svg aria-hidden="true" viewBox="0 0 48 48" class="recall-symbol" fill="none" stroke-width="1.8" stroke="#354434">
    <g transform="rotate(-13 18 25)"><rect x="3" y="10" width="26" height="30" rx="6" fill="#95c6a9"/>
    <path d="M10 20h12m-6 0v10m-7-3q6 1 7-6m0 0q1 5 7 6" stroke-linecap="round"/></g>
    <g transform="rotate(9 31 26)"><rect x="18" y="12" width="27" height="30" rx="6" fill="#ffe3a4"/>
    <path d="M25 30l4 4 9-11" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/></g></svg>`;
  function launchLabel(lang,picture,n,early=false) {
    const title=gameNameFor(lang,picture);
    const subtitle=early?`방금 본 ${n}개만`:picture?"소리를 듣고 골라요":lang==="ja"?"가나로 읽어요":"뜻을 보고 맞혀요";
    return `<button type="button" data-recall>${early?"":symbol}<span>${title}<small>${subtitle}</small></span></button>`;
  }
  // Without a player there is no listening evidence. Offer the visual task immediately.
  const noPlayback=(_term,failed)=>failed();
  function bind(root,vm,{esc,icon,speak,playPictureWord=noPlayback,stopYoungAudio,ids,next,child,early=false,round,refresh}) {
    const launch=root.querySelector("[data-recall]");
    if(!launch) return;
    const lang=vm.studyLang;
    const shadowBoard=child && launch.hasAttribute("data-shadow");
    // A first-reader round has three pictures, even with a long learning history.
    const allowed=new Set(window.Harvest.practiceIds(vm.profile,lang,round,shadowBoard?3:5));
    const all=[...new Set(ids)].filter(id=>allowed.has(id)).map(id=>window.GradedVocab.getEntry(id)).filter(Boolean);
    if(all.length<2) {launch.remove();return;}
    const picture=child && all.every(card=>card.picture);
    // The result already offers a listening quiz. This board works by
    // shape alone. Hearing a label here never counts as a listening test.
    const shadow=picture && shadowBoard;
    let audioToken=0,heard=false,soundPending=false;
    function stop() {
      audioToken++;
      if(soundPending) find("[data-recall-audio]")?.removeAttribute("aria-busy");
      soundPending=false;
      stopYoungAudio?.();
      window.WordSounds?.stop();
      window.hangulAudio?.stop();
      window.speechSynthesis?.cancel();
    }
    const artwork=card=>window.Picnic.picture(card);
    function sound(card) {
      if(!picture) return window.WordSounds.exercise(speak,card,lang);
      stop();
      const token=audioToken;
      const live=()=>token===audioToken && game.open && queue[pos]===card;
      soundPending=true;
      const finish=()=>{
        if(!live()) return;
        soundPending=false;heard=true;
        find("[data-recall-audio]")?.removeAttribute("aria-busy");
        if(phase==="ask") message("");
      };
      const failed=()=>{
        if(!live()) return;
        soundPending=false;
        find("[data-recall-audio]")?.removeAttribute("aria-busy");
        if(phase==="ask") pictureHint(true);
        else message("그림을 보며 같이 말해 봐요.");
      };
      find("[data-recall-audio]")?.setAttribute("aria-busy","true");
      playPictureWord(card.term,failed,finish,failed);
    }
    const fruit=window.Harvest.fruit;
    const game=document.createElement("dialog");
    game.className="recall-game";
    game.setAttribute("aria-labelledby","recall-title");
    const gameName=shadow?"그림자 찾기":gameNameFor(lang,picture);
    const scene=window.ScenePlay?.create({game,lang,cards:all,picture,esc,icon,stop,
      say:(text,word)=>picture?playPictureWord(text,()=>{
        const tip=find(".bag-tip");
        if(tip) tip.textContent="소리가 안 나요. 그림자를 보고 찾아요.";
      }):word?window.WordSounds.exercise(speak,word,lang):speak(text,locales[lang]),aloud:vm.profile.gradedVocab?.readAloud!==false});
    const missed=new Set(),helped=new Set();
    let queue,pos,parts,pool,cursor,used,mode,phase,combo,best,lastScore;
    const find=selector=>game.querySelector(selector);
    const focus=selector=>find(selector)?.focus({preventScroll:true});
    const message=text=>{find("[role=status]").textContent=text;};
    const progress=()=>`<div class="recall-track" aria-hidden="true">${queue.map((_,i)=>fruit(i<pos || i===pos && phase==="solved")).join("")}</div>`;
    const credit='<small class="voice-credit" data-voice-status aria-live="polite">AI 합성 음성</small>';
    const title=()=>`<header><h2 id="recall-title">${gameName}</h2>${progress()}<button aria-label="닫기" data-recall-close>${icon("close")}</button></header>`;
    const listen=()=>`<button type="button" data-recall-audio>${icon("sound")} ${picture?"이름 듣기":phase==="ask"?"소리 힌트":"발음 듣기"}</button>`;
    const action=(op,label,style="primary")=>`<button type="button" class="button ${style}" data-recall-${op}>${label}</button>`;
    const clue=card=>shadow?
      `<h3>그림자의 짝은?</h3><div class="shadow-question" aria-hidden="true">${artwork(card)}</div>`:picture?'<h3>어떤 그림일까요?</h3>':
      `<h3>${lang==="ja" && card.reading && card.reading!==card.term?'<span lang="ja">'+esc(card.term)+'</span>':""}${esc(card.meaning)}</h3>`;
    function start(list,retry=false) {
      stop();
      queue=shuffle(list);
      pos=combo=best=0;
      missed.clear();
      helped.clear();
      if(retry) lastScore=undefined;
      ask();
    }
    const positions=new Map();
    function pictureOptions(card){
      const row=shuffle(all), index=row.indexOf(card);
      if(positions.get(card)===index){
        const next=(index+1+Math.floor(Math.random()*(row.length-1)))%row.length;
        [row[next],row[index]]=[row[index],row[next]];
      }
      positions.set(card,row.indexOf(card));
      return row.map(item=>`<button data-picture-id="${esc(item.id)}" aria-label="${esc(item.term)}">${artwork(item)}</button>`).join("");
    }
    function ask() {
      stop();heard=false;
      const card=queue[pos];
      phase="ask";
      used=new Set();
      cursor=0;
      ({parts,pool}=tiles(target(card),all,lang));
      const choices=picture?pictureOptions(card):"";
      game.innerHTML=title()+`<section class="recall-stage" data-recall-id="${esc(card.id)}">
        <p class="recall-count">${pos+1} / ${queue.length} · ${shadow?"같은 모양을 찾아요":picture?"그림 찾기":mode==="write"?(lang==="ja"?"가나로 써 보세요":"보기 없이 직접 써 보세요"):lang==="ja"?"읽는 순서대로 눌러요":target(card).includes(" ")?"순서대로 이어 보세요":"글자를 순서대로 눌러요"}</p>
        ${clue(card)}
        ${picture?`<div class="recall-picture-tools"><div class="recall-picture-cue" tabindex="-1" hidden></div>${listen()}<button type="button" data-recall-picture-hint>${icon("picture")} ${shadow?"색깔 힌트":"그림 힌트"}</button></div><div class="recall-pictures">${choices}</div>`:
        `<div class="recall-slots" lang="${lang}">${parts.map(()=>"<b></b>").join("")}</div>
        ${mode==="write"?`<form class="recall-form"><input aria-label="${lang==="ja"?"가나 읽기":"단어"} 입력" lang="${lang}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="160" required>
          <button class="button primary">확인</button></form>`:
          `<div class="recall-tiles" lang="${lang}">${pool.map((v,i)=>`<button type="button" data-piece="${i}">${esc(v)}</button>`).join("")}</div>`}`}
        <p role="status"></p>
        ${picture?"":`<footer><button data-hint>${icon("leaf")} 힌트</button>${lang==="ja"?listen():""}<button data-switch>${mode==="write"?"글자 보기":"보기 없이 쓰기"}</button></footer>`}
        ${pos===0 && !cursor && mode==="tiles" && queue.length===all.length && scene?scene.launch():""}
        </section>${picture || lang==="ja"?credit:""}`;
      game.scrollTop=0;
      if(picture && !shadow && vm.profile.gradedVocab?.readAloud!==false) sound(card);
      focus(picture?"[data-recall-audio]":mode==="write"?"input":"[data-piece]");
      if(!picture) find("form")?.addEventListener("submit",event=>{
        event.preventDefault();
        const value=find("input").value.trim();
        if(!value || phase!=="ask") return;
        const clean=s=>{
          const normalized=s.normalize("NFKC").toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ");
          return lang==="ja"?normalized.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)):normalized;
        };
        if(clean(value)===clean(target(card))) solve();
        else {mark();message("한 번 더 써 보세요. 힌트로 앞 글자를 볼 수 있어요.");focus("input");}
      });
    }
    function mark() {
      missed.add(queue[pos]);
      combo=0;
    }
    function pictureHint(failed=false) {
      if(!picture || phase!=="ask") return;
      stop();
      const card=queue[pos];helped.add(card);combo=0;
      const cue=find(".recall-picture-cue");
      find(".shadow-question")?.remove();
      cue.hidden=false;
      cue.innerHTML=artwork(card)+"<span>"+esc(card.term)+"</span>";
      find("h3").textContent="같은 그림을 찾아요.";
      const hint=find("[data-recall-picture-hint]");
      const moveFocus=hint && document.activeElement===hint;
      hint?.remove();
      if(moveFocus) focus(".recall-picture-cue");
      message(failed?"소리가 안 나요. 그림으로 놀아요.":"");
    }
    function hint(){
      mark();
      if(mode==="write"){
        cursor=Math.min(parts.length,cursor+1);
        const prefix=parts.slice(0,cursor).join("");
        find(".recall-slots").querySelectorAll("b")[cursor-1].textContent=parts[cursor-1];
        message("여기까지 써 볼까요? "+prefix);
        focus("input");
      } else {
        const i=pool.findIndex((t,k)=>!used.has(k) && t.trim()===parts[cursor].trim());
        find(`[data-piece="${i}"]`).classList.add("guided");
        message("다음 글자는 ‘"+parts[cursor]+"’예요.");
      }
    }
    function choose(b){
      const card=queue[pos], i=Number(b.dataset.piece);
      if(picture && !shadow && !heard && !helped.has(card)) {
        if(soundPending) {message("소리를 다 듣고 골라요.");focus("[data-recall-audio]");}
        else pictureHint();
        return;
      }
      const right=picture?b.dataset.pictureId===card.id:pool[i].trim()===parts[cursor].trim();
      if(!right){
        mark();
        b.classList.add("try-again");
        b.onanimationend=()=>b.classList.remove("try-again");
        if(picture){
          find(`[data-picture-id="${CSS.escape(card.id)}"]`).classList.add("guided");
          pictureHint();
          message("그림을 보고 다시 찾아요.");
        } else message("지금은 다른 글자가 들어가요.");
        return;
      }
      if(picture) {solve();return;}
      used.add(i);
      b.disabled=true;
      b.classList.remove("guided","try-again");
      const slot=find(".recall-slots").querySelectorAll("b")[cursor];
      slot.textContent=parts[cursor++];
      if(cursor===parts.length) solve();
      else {message("");focus("[data-piece]:enabled");}
    }
    function solve(){
      if(phase!=="ask") return;
      phase="solved";
      stop();
      const card=queue[pos], clean=!missed.has(card) && !helped.has(card);
      if(clean) best=Math.max(best,++combo);
      const label=shadow && clean?"그림자의 짝을 찾았어요!":picture && helped.has(card)?"같은 그림을 찾았어요!":!clean?"끝까지 맞혔어요!":combo>1?combo+"개 연속으로 맞혔어요!":"맞혔어요!";
      const nextLabel=pos+1===queue.length?"결과 보기":picture?"다음 그림":"다음 단어";
      game.innerHTML=title()+`<section class="recall-solved">
        <p role="status">${label}</p>
        ${picture?`<div class="recall-icon${shadow?" shadow-reveal":""}">${artwork(card)}</div>`:""}
        <h3 lang="${lang}">${esc(card.term)}</h3>
        ${card.reading && card.term!==card.reading?`<p lang="ja">${esc(card.reading)}</p>`:""}
        <p>${esc(card.meaning)}</p>${listen()}${action("next",nextLabel)}</section>${credit}`;
      game.scrollTop=0;
      if(shadow && !heard && vm.profile.gradedVocab?.readAloud!==false) sound(card);
      focus("[data-recall-next]");
    }
    function finish(){
      phase="done";
      const num=queue.filter(card=>!missed.has(card) && !helped.has(card)).length;
      const matched=picture?queue.filter(card=>helped.has(card)).length:0;
      const compare=!picture && lastScore!==undefined && num>lastScore?`지난 판보다 ${num-lastScore}개 더 맞혔어요.`:
        best>=2?`최고 연속 정답 ${best}개`:"";
      lastScore=num;
      const detail=missed.size?[...missed].map(e=>esc(e.term)).join(" · "):"";
      const bonus=scene && !missed.size && !scene.played;
      game.innerHTML=title()+`<section data-recall-summary>
        <div class="recall-trophy">${fruit(true)}</div>
        <h3 tabindex="-1">${shadow?"그림자를 다 찾았어요!":matched?"그림 찾기를 마쳤어요!":!num?"끝까지 풀었어요!":missed.size?`${queue.length}개 중 ${num}개를 한 번에!`:"모두 한 번에 맞혔어요!"}</h3>
        ${shadow?`<p class="recall-picture-result">한 번에 찾은 그림 ${num}개${matched?` · 힌트로 찾은 그림 ${matched}개`:""}</p>`:
          matched?`<p class="recall-picture-result">${num?`소리를 듣고 한 번에 찾은 그림 ${num}개<br>그림을 보고 짝지은 그림 ${matched}개`:`그림을 보고 ${matched}개를 짝지었어요.`}</p>`:""}
        ${compare?`<p>${compare}</p>`:""}
        ${missed.size?`<p class="again-list">${detail}</p>${action("retry",`헷갈린 ${missed.size}개만 다시`)}`:""}
        ${bonus?scene.launch(true):""}
        ${next?action("continue",early?"이어서 배우기":"다음 한 판",missed.size || bonus?"secondary":"primary"):""}
        ${action("again",picture?"섞어서 한 번 더":mode==="write"?"글자로 다시 조립하기":"보기 없이 도전",next || missed.size || bonus?"scene-back":"primary")}
        <small>연습 결과는 학습 점수에 더하지 않아요.</small></section>`;
      game.scrollTop=0;
      focus("h3");
    }
    function close(advance){
      stop();
      game.close();
      if(advance && next?.isConnected) next.click();
    }
    game.addEventListener("click",event=>{
      const b=event.target.closest("button");
      if(!b || b.disabled) return;
      if(b.hasAttribute("data-recall-close") || (opener===invite && b.hasAttribute("data-scene-return"))) return close(false);
      if(opener===invite && b.matches("[data-scene-choice],[data-scene-listen]") && !available().length)
        return close(false);
      if(scene?.handle(b)) {
        // Advance while the modal still owns focus. The native close event may
        // arrive after a fast second press on the invitation.
        if(opener===invite && b.hasAttribute("data-scene-choice") && scene.played) {
          remaining.pop();
          present();
        }
        return;
      }
      if(b.hasAttribute("data-recall-picture-hint")) return pictureHint();
      if(b.hasAttribute("data-recall-audio")){
        if(shadow && phase==="ask"){helped.add(queue[pos]);combo=0;}
        if(!picture && phase==="ask"){
          mark();
          message("읽는 소리를 듣고 맞혀 보세요.");
        }
        return sound(queue[pos]);
      }
      if(phase==="done"){
        if(b.hasAttribute("data-recall-again")){
          if(!picture) mode=mode==="write"?"tiles":"write";
          if(!picture || queue.length!==all.length) lastScore=undefined;
          start(all);
        } else if(b.hasAttribute("data-recall-retry")) start([...missed],true);
        else if(b.hasAttribute("data-recall-continue")) close(true);
      } else if(phase==="solved" && b.hasAttribute("data-recall-next")){
        stop();
        if(++pos===queue.length) finish(); else ask();
      } else if(phase==="ask"){
        if(b.hasAttribute("data-piece") || b.hasAttribute("data-picture-id")) choose(b);
        else if(b.hasAttribute("data-hint")) hint();
        else if(b.hasAttribute("data-switch")){
          mode=mode==="tiles"?"write":"tiles";
          ask();
        }
      }
    });
    const invite=root.querySelector("[data-followup]");
    let opener=launch;
    const available=()=>window.GradedVocab.followupScenes(lang,round,Date.now(),vm.profile.gradedVocab.cards);
    const offers=invite && scene && available();
    const showDue=()=>{
      refresh();
      root.querySelector(".graded-exits .primary")?.focus();
    };
    const remaining=offers?.length?shuffle(offers).map(item=>({...item,options:shuffle(item.options)})):[];
    function present(){
      const item=remaining.at(-1);
      if(!item) {invite.hidden=true;return;}
      invite.innerHTML=`<span>한 장면 더</span><strong>${esc(item.title)}</strong>${icon("arrow")}`;
    }
    if(remaining.length) {
      present();
      invite.hidden=false;
      invite.onclick=()=>{
        if(game.open) return;
        const item=remaining.at(-1);
        if(!item) return;
        if(!available().some(s=>s.title===item.title)) return showDue();
        opener=invite;
        scene.reset();
        game.replaceChildren();
        root.append(game);
        game.showModal();
        scene.open(invite,item);
      };
      game.addEventListener("close",()=>{
        if(game.open || opener!==invite || !invite.isConnected) return;
        if(!available().length) return showDue();
        if(invite.hidden) opener=next || launch;
      });
    }
    game.onclose=()=>{
      // The same dialog can reopen before its previous close event arrives.
      if(game.open) return;
      game.remove();
      if(opener.isConnected) opener.focus({preventScroll:true});
    };
    game.oncancel=stop;
    launch.onclick=()=>{
      if(game.open) return;
      opener=launch;
      positions.clear();
      scene?.reset();
      root.append(game);
      mode="tiles";lastScore=undefined;
      game.showModal();
      start(all);
    };
  }
  window.RecallPlay={bind,launchLabel,tiles};
})();
