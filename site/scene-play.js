/* Short, optional applications of a pair the learner has already seen.
   The board owns no profile or storage. Exiting restores the original exercise. */
(() => {
  "use strict";
  const pick = list => list[Math.floor(Math.random()*list.length)];
  // Remember only scenes actually opened on this card. A preview is not a play.
  function rotation(pool) {
    const seen=new Set();
    return {
      plan() {
        const fresh=pool.filter(item=>!seen.has(item));
        const first=pick(fresh.length?fresh:pool);
        const more=(fresh.length>1?fresh:pool).filter(item=>item!==first);
        return more.length?[first,pick(more)]:[first];
      },
      show(item) {
        seen.add(item);
        if(seen.size===pool.length) {
          seen.clear();
          seen.add(item); // avoid a repeat at the boundary between cycles
        }
      }
    };
  }
  const pairs = (lang, cards, learnedMate) => {
    const byTerm=new Map(cards.map(c=>[c.term,c]));
    return (window.RecallScenes?.[lang] || []).flatMap(([a,b,...scenes])=>{
      const options=[byTerm.get(a),byTerm.get(b)];
      if(!options.every(Boolean)) {
        // The optional bonus may reunite a split pair. It must be about a
        // word from this round and may never introduce an unfamiliar mate.
        if(!learnedMate || lang!=="ja" || !options.some(Boolean)) return [];
        const missing=options[0]?1:0;
        const anchor=options[1-missing];
        const other=learnedMate(missing?b:a);
        if(!anchor.reading || anchor.reading!==other?.reading || anchor.band!==other.band) return [];
        options[missing]=other;
      }
      if(options[0].id===options[1].id) return [];
      const kana=lang==="ja" && options[0].reading===options[1].reading?options[0].reading:null;
      return scenes.filter(([, ,sentence,index])=>typeof sentence==="string" && sentence.split("＿").length===2 &&
        [0,1].includes(index)).map(([title,cue,sentence,index,after,why,since=0])=>
        ({title,cue,sentence,options,answer:options[index],after,why,since,kana}));
    });
  };
  // For words without authored situations, turn the question around. Never
  // infer a missing translation or make up a sentence from a dictionary gloss.
  function reverse(cards) {
    const result=[];
    const overlaps=(a,b)=>a.meaning.split(/[,;·]/).some(s=>b.meaning.includes(s.trim()));
    for(const answer of cards) {
      const other=cards.find(c=>c!==answer && c.term!==answer.term &&
        !overlaps(c,answer) && !overlaps(answer,c));
      if(other) result.push({title:"뜻 맞히기",answer,options:[answer,other],reverse:true});
    }
    return result;
  }
  function fill(item,lang) {
    const [before,after]=item.sentence.split("＿");
    const show=word=>lang==="en" && !before.trim()?word[0].toUpperCase()+word.slice(1):word;
    return {before,after,show,text:before+show(item.answer.term)+after};
  }
  const bear=happy=>`<svg class="bag-bear" viewBox="0 0 144 128" aria-hidden="true" fill="#c27c44" stroke="#603c2a" stroke-width="3" stroke-linejoin="round">
    <path fill="#588472" d="M24 121Q26 63 72 66T120 121Z"/>
    <g><circle cx="34" cy="30" r="16"/><circle cx="110" cy="30" r="16"/><circle cx="34" cy="30" r="8" fill="#915429" stroke="none"/><circle cx="110" cy="30" r="8" fill="#915429" stroke="none"/></g>
    <path d="M21 60C21 31 44 16 72 16s51 15 51 44C123 103 21 103 21 60Z"/>
    <path fill="#ffe1b0" stroke="none" d="M48 70c0-24 48-24 48 0s-48 24-48 0Z"/>
    <g fill="#3c281e" stroke="none"><ellipse cx="72" cy="59" rx="7" ry="5"/>
      ${happy?'<path d="M43 54q6-11 12 0m34 0q6-11 12 0" fill="none" stroke="#38211b" stroke-linecap="round" stroke-width="4"/>':'<ellipse cx="49" cy="51" rx="3.7" ry="5"/><ellipse cx="95" cy="51" rx="3.7" ry="5"/>'}
      <ellipse cx="40" cy="62" rx="7" ry="4" fill="#eb976d"/><ellipse cx="104" cy="62" rx="7" ry="4" fill="#eb976d"/></g>
    <path d="M72 64v5m-9 1q5 6 9-1 4 7 9 1" fill="none" stroke-linecap="round"/>
    <path fill="#ffce6c" d="M40 121V97q0-7 7-7h50q7 0 7 7v24Z"/><path d="M40 98h64" fill="none"/>
    <circle cx="36" cy="100" r="11"/><circle cx="108" cy="100" r="11"/>
    <rect x="66" y="97" width="12" height="10" rx="2" fill="#fff4bf" stroke-width="2"/>
  </svg>`;
  function vignette(title) {
    let art;
    if(/우산|소나기/.test(title)) art=`<path d="M28 5v39q0 12 9 7l2-5" fill="none"/>
      <path d="M3 31Q4 10 28 9q23 1 25 22-8-6-16 0-9-6-18 0-8-6-16 0Z" fill="#e76b43"/>
      <path d="M19 31Q19 16 28 9q9 7 9 22-9-6-18 0Z" fill="#ffca66"/><path d="m9 5-3 6m44-6-3 6M10 37l-3 6" stroke="#4ea0b7"/>`;
    else if(/안내문|도서관|독서|책방|책장/.test(title)) art=`<path d="M8 19h40v29H8Z" fill="#fff6cf"/>
      <path d="M3 19 28 5l25 14ZM6 44h44v6H6Z" fill="#93c5ae"/>
      <path d="M15 23v17m9-17v17m9-17v17m9-17v17" stroke-width="4"/><circle cx="28" cy="13" r="2" fill="#fcaa52"/>`;
    else if(/초대|편지|메일|연락|엽서/.test(title)) art=`<path d="M4 20 28 4l24 16v29H4Z" fill="#df795a"/>
      <rect x="12" y="9" width="32" height="32" rx="3" fill="#fff8dc"/><path d="M19 17h18m-18 6h12"/>
      <path d="M4 20 28 36 52 20v29H4Z" fill="#ffd88a"/><path d="m4 49 20-16m28 16L32 33"/>`;
    else if(/비밀|단서|범인|수사|추리|관찰|사건|탐정|실험/.test(title)) art=`<path d="m33 34 15 16" stroke-width="9"/>
      <circle cx="22" cy="22" r="17" fill="#fbbe55"/><circle cx="22" cy="22" r="12" fill="#c8ebe3"/>
      <path d="M15 22q0-5 6-7" fill="none" stroke="white" stroke-width="3"/>`;
    else art=`<path d="M18 23h28q6 0 6 6v11q0 6-6 6h-2v6l-8-6H18q-6 0-6-6V29q0-6 6-6Z" fill="#9ad1bb"/>
      <path d="M10 6h25q6 0 6 6v14q0 6-6 6H21l-10 7v-7q-7 0-7-6V12q0-6 6-6Z" fill="#ffd580"/>
      <path d="M13 19h.3m9 0h.3m9 0h.3" stroke-width="4"/>`;
    return `<svg aria-hidden="true" viewBox="0 0 56 56" stroke="#294338" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" class="scene-stamp">${art}</svg>`;
  }
  function create({game,lang,cards,picture,esc,icon,say,stop,aloud}) {
    const original=pairs(lang,cards);
    const pool=picture?[]:original.length?original:reverse(cards);
    if(!picture && !pool.length) return;
    const label=picture?"곰의 가방":original.length?"실전 한 장면":"뜻 맞히기";
    const deck=picture?null:rotation(pool);
    let list, item, panel, opener, step, mistakes, done, turn, played=false;
    const choices=values=>Math.random()<.5?[...values]:[...values].reverse();
    function plan() {
      if(picture) {
        const order=choices(cards.slice(0,2));
        const other=cards.length>2?[cards[2],order[0]]:[...order].reverse();
        return [order,other].map((items,i)=>({title:i?"다음 가방을 채워요":"무엇을 담을까요?",options:items}));
      }
      return deck.plan();
    }
    const button=(kind,txt,cls="secondary")=>`<button type="button" class="button ${cls}" data-scene-${kind}>${txt}</button>`;
    const listen=text=>`<button type="button" data-scene-listen>${icon("sound")}${text}</button>`;
    const focusHeading=()=>{game.scrollTop=0;panel.querySelector("[data-scene-title]").focus({preventScroll:true});};
    function open(trigger,single) {
      stop();
      opener=trigger;
      list=single?[single]:plan();
      turn=0;
      for(const el of game.children) el.hidden=true;
      panel=document.createElement("section");
      panel.setAttribute("data-scene-panel","");
      game.append(panel);
      game.setAttribute("aria-labelledby","scene-heading");
      render();
    }
    function back() {
      stop();
      panel.remove();
      panel=null;
      for(const el of game.children) el.hidden=false;
      game.setAttribute("aria-labelledby","recall-title");
      const summary=opener.closest("[data-recall-summary]");
      if(summary && played) {
        const next=summary.querySelector("[data-recall-continue]") || summary.querySelector("[data-recall-again]");
        next.className="button primary";
        opener.remove();
        next.focus();
      } else opener.focus();
    }
    function request() {
      const target=item.options[step];
      if(target) say(target.term);
    }
    function render() {
      item=list[turn];
      const followup=opener.hasAttribute("data-followup");
      panel.toggleAttribute("data-followup-panel",followup);
      if(!followup) deck?.show(item);
      step=0;
      mistakes=false;
      done=false;
      const line=item.sentence && fill(item,lang);
      const spelling=item.kana?`<span class="scene-kana"><b lang="ja">${esc(item.kana)}</b>에 맞는 한자는?</span>`:"";
      const card=picture?`<div class="bag-order">${bear(false)}<div>
        <div class="bag-list">${item.options.map((c,i)=>`<span data-bag-target="${esc(c.id)}" role="img" class="${i?"waiting":"silhouette"}" aria-label="${i?"다음 물건":esc(c.term)}">${i?"?":window.Picnic.picture(c)}</span>`).join("")}</div>
        ${listen("다시 듣기")}</div></div>
        <p class="bag-tip">그림자와 같은 그림을 눌러요.</p>`:
        item.reverse?`<p class="scene-cue">이 단어는 무슨 뜻일까요?</p><div class="scene-line" lang="${lang}">${esc(item.answer.term)}</div>`:
        item.cueOnly?`<p class="scene-cue scene-situation">${esc(item.cue)}</p><p class="scene-ask">이 상황에 어울리는 단어는?</p>`:
        `<p class="scene-cue">${esc(item.cue)}${spelling}</p><div class="scene-line" lang="${lang}">${esc(line.before)}<span class="scene-gap" role="img" lang="ko" aria-label="빈칸"></span>${esc(line.after)}</div>`;
      panel.innerHTML=`<header><span>${followup?"한 장면 더 · 첫 점수는 그대로예요":label+" · "+(turn+1)+" / "+list.length}</span><button aria-label="${followup?"닫고 결과로 돌아가기":"놀이 닫고 단어 카드로"}" data-recall-close>${icon("close")}</button></header>
        <div class="scene-body${picture?" bag-scene":""}"><div class="scene-heading">${picture?"":vignette(item.title)}<h3 id="scene-heading" data-scene-title tabindex="-1">${esc(item.title)}</h3></div>
        ${card}
        <div class="scene-choices${followup && item.options.every(c=>c.term.length<=5)?" short-pair":""}">${(followup?item.options:choices(item.options)).map(c=>`<button type="button" data-scene-choice="${esc(c.id)}" lang="${item.reverse?"ko":lang}" ${picture?'aria-label="'+esc(c.term)+'"':""}>${picture?window.Picnic.picture(c):esc(item.reverse?c.meaning:item.cueOnly?c.term:line.show(c.term))}</button>`).join("")}</div>
        <p role="status"></p></div>${button("return",opener.hasAttribute("data-followup") || opener.closest("[data-recall-summary]")?"결과로 돌아가기":"연습으로 돌아가기","scene-back")}`;
      focusHeading();
      if(picture && aloud) request();
    }
    function choose(b) {
      if(done) return;
      const target=picture?item.options[step]:item.answer;
      const status=panel.querySelector("[role=status]");
      const followup=opener.hasAttribute("data-followup");
      const wrong=b.dataset.sceneChoice!==target.id && item.options.find(c=>c.id===b.dataset.sceneChoice);
      // A two-choice bonus has no more retrieval value once the answer is visible.
      // Finish with an example instead of requiring a tap on the remaining word.
      if(wrong && !followup) {
        mistakes=true;
        b.classList.add("scene-miss");
        if(picture) status.innerHTML=window.Picnic.picture(target)+" "+esc(target.term)+"부터 찾아요.";
        else status.textContent=item.reverse?
          "그건 ‘"+wrong.term+"’의 뜻이에요.":item.why;
        if(picture && aloud) request();
        return;
      }
      if(picture) {
        const targets=panel.querySelectorAll("[data-bag-target]");
        targets[step].className="packed";
        b.disabled=true;
        status.textContent=target.term+" ✓";
        if(++step<item.options.length) {
          targets[step].className="silhouette";
          targets[step].innerHTML=window.Picnic.picture(item.options[step]);
          targets[step].setAttribute("aria-label",item.options[step].term);
          const next=panel.querySelector("[data-scene-choice]:enabled");
          next.classList.remove("scene-miss");
          next.focus({preventScroll:true});
          if(aloud) request();
          return;
        }
      }
      stop();
      done=true;
      played=true;
      const another=list[turn+1];
      const line=item.sentence && fill(item,lang);
      const result=picture?`<div class="bag-order">${bear(true)}<div class="bag-full">${item.options.map(c=>`<span>${window.Picnic.picture(c)}<small>${esc(c.term)}</small></span>`).join("")}</div></div>`:
        `<p class="scene-line" lang="${lang}">${line?esc(line.before):""}<strong>${esc(line?line.show(target.term):target.term)}</strong>${line?esc(line.after):""}</p>
         <p class="scene-after">${esc(item.after || target.meaning)}</p>
         ${item.why?`<p class="scene-why">${esc(item.why)}</p>`:""}
         ${listen(line?"문장 듣기":"발음 듣기")}`;
      const heading=wrong?`여기서는 <strong lang="${lang}">${esc(target.term)}</strong>`:
        picture?(another?"첫 가방 완성!":"두 가방을 다 챙겼어요!"):
        followup?"상황에 맞게 골랐어요!":mistakes?"다시 골라 맞혔어요!":"맞혔어요!";
      const selection=wrong?`<p id="scene-picked" class="scene-picked">고른 답 <strong lang="${lang}">${esc(wrong.term)}</strong> · ${esc(wrong.meaning)}</p>`:"";
      panel.querySelector(".scene-body").innerHTML=`<div data-scene-solved>
        <h3 id="scene-heading" data-scene-title tabindex="-1"${wrong?' aria-describedby="scene-picked"':""}>${heading}</h3>
        ${selection}${result}<p role="status"></p>${another?button("more",picture?"다음 가방 채우기 "+icon("arrow"):item.reverse?"다른 단어 맞히기":"다음 장면 · "+esc(another.title),"primary"):""}</div>`;
      // Keep both controls together so they share a row on a short screen.
      if(followup) panel.querySelector("[data-scene-solved]").append(panel.querySelector("[data-scene-return]"));
      focusHeading();
    }
    function handle(b) {
      if(b.hasAttribute("data-scene-open")) {open(b);return true;}
      if(!panel || b.hasAttribute("data-recall-close")) return false;
      if(b.hasAttribute("data-scene-return")) back();
      else if(b.hasAttribute("data-scene-more") && done && list[turn+1]) {stop();turn++;render();}
      else if(b.hasAttribute("data-scene-choice")) choose(b);
      else if(b.hasAttribute("data-scene-listen")){
        if(picture) request();
        else if(item.sentence) say(fill(item,lang).text);
        else say(item.answer.reading || item.answer.term,item.answer);
      }
      return true;
    }
    return {handle,open,get played(){return played;},reset(){panel=null;opener=null;played=false;game.setAttribute("aria-labelledby","recall-title");},
      launch:(prominent=false)=>button("open",label,prominent?"primary":"scene-open")};
  }
  window.ScenePlay={create,pairs,reverse,fill,rotation};
})();
