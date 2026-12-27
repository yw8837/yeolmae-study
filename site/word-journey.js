// The same sentence notebook works in a browser and in the portable edition.
(() => {
  "use strict";
  const ui=({esc,icon,button,go})=>{
    const fruit=full=>window.Harvest.fruit(full);
    const act=(op,text,cls="button secondary")=>`<button type="button" class="${cls}" data-word-round="${op}">${text}</button>`;
    const title=entry=>esc(entry.term);
    const labels={en:"영어",ja:"일본어",ko:"우리말"};
    const tag={solo:"직접 맞힘",studied:"익힌 뒤 맞힘",aided:"힌트 보고 씀",heard:"소리 듣고 맞힘",picked:"보기로 맞힘",mix:"보기에서 헷갈림",seen:"답 확인",wrong:"다시 보기"};
    function dots(count,position) {
      return `<span class="voca-trail" aria-hidden="true">${Array.from({length:count},(_,i)=>fruit(i<position)).join("")}</span>`;
    }
    function status(fallback,f) {
      if(!f.session)return fallback;
      if(f.mode==="check" && f.correct)return "정답! 새 문장에서 떠올렸어요.";
      if(f.session.mark==="studied")return "가리고 써서 맞혔어요!";
      if(f.session.mark==="heard")return "소리 듣고 맞혔어요. 다음엔 혼자 써 봐요.";
      if(f.session.mark==="aided")return "힌트를 보고 직접 써서 맞혔어요.";
      if(f.mode==="again")return f.correct ? f.picked?"보기에서 찾았어요.":"다시 써서 맞혔어요!" :
        "한 번 더 읽어 봐요. 첫 기록은 그대로예요.";
      if(f.session.mark==="picked")return "보기에서 찾았어요. 다음엔 직접 써 봐요.";
      if(f.session.mark==="mix")return "고른 단어와 뜻을 비교해 보세요.";
      if(f.correct && f.mode==="learn")return "정답! 혼자 떠올렸어요.";
      if(f.correct && f.mode==="practice" && f.returning)return "정답! 지난번에 헷갈린 단어를 이번엔 혼자 맞혔어요.";
      if(f.correct && f.mode==="practice")return "정답! 다시 떠올렸어요.";
      return fallback;
    }
    function ribbon(round,feedback) {
      if(!round || (feedback && !feedback.session) || (!feedback && !round.task))return "";
      const task=feedback || round.task, again=task.mode==="again";
      const count=again?(feedback?.session?.size || round.size):round.size;
      const n=again?(feedback?.session?.position || round.retryDone):round.rows.length;
      const mode=again?"다시 도전":task.mode==="check"?"7일 확인":task.pinned?"내가 고른 단어":task.returning?"지난 단어":
        task.mode==="practice"?"복습":round.number+"판";
      return `<div class="voca-ribbon"><strong>${mode}<span>${Math.min(count,n+(feedback?0:1))} / ${count}</span></strong>${dots(count,n)}</div>`;
    }
    function letterHint(task) {
      if(!task.round || task.withHelp || (!task.canReveal && !task.prefix))return "";
      const label=task.revealed?"한 글자 더":"첫 글자 보기";
      const slot=task.prefix?`<span role="status" lang="${task.entry.lang}">${esc(task.prefix)}<span aria-hidden="true">…</span></span>`:"";
      return `<div class="voca-help">${slot}${task.canReveal?act("letter",label,"voca-reveal"):""}</div>`;
    }
    function entryTools(task) {
      if(!task?.round)return "";
      if(task.mode==="learn"){
        const write=task.withHelp?act("type","직접 쓰기","voca-toggle"):
          task.canPick?act("hint",icon("choices","choices")+"보기로 풀기","voca-toggle"):"";
        return act("study",icon("cards")+(task.studied?"다시 익히기":"먼저 익히기"),"voca-toggle")+write;
      }
      if(task.withHelp)return act("type","직접 쓰기","voca-toggle");
      if(task.canPick)return act("hint",icon("choices","choices")+"보기로 풀기","voca-toggle");
      return "";
    }
    function preview(task,picture) {
      const {entry:e}=task;
      const jp=e.reading && e.reading!==e.term?`<span lang="ja">${esc(e.reading)}</span> · `:"";
      const example=e.gap.split("___").map(esc).join(`<mark>${title(e)}</mark>`);
      return `<article class="word-exercise voca-study" data-word-study>
        <div class="voca-study-top"><strong>먼저 익히기</strong>
          <button type="button" role="switch" aria-checked="${task.preview}" data-word-round="remember">다음 단어도 먼저 보기<i></i></button>
        </div>
        <div class="word-meaning">
          <div><div class="word-head"><h2 lang="${e.lang}">${title(e)}</h2>
          <button type="button" data-preview-voice class="button word-listen" aria-label="단어 발음 듣기">${icon("sound")}</button></div>
          ${window.Spelling?.ipa(e.term,e.lang,true,e.meaning) || ""}
          <p class="word-gloss">${jp}${esc(e.meaning)}</p></div>${picture}
        </div>
        <div class="word-context">
          <div><blockquote lang="${e.lang}">${example}</blockquote>
          ${e.translation?`<p class="word-translation">${esc(e.translation)}</p>`:""}</div>
          <button type="button" data-preview-sentence class="button word-listen" aria-label="예문 듣기">${icon("sound")}</button>
        </div>
        <div class="word-actions">${act("cover","가리고 쓰기 "+icon("arrow"),"button primary")}
          ${task.canPick?act("hint","보기로 풀기"):""}</div>
        <small class="voca-audio-note" data-voice-status aria-live="polite">먼저 본 단어는 따로 기록해요. <span>AI 합성 음성</span></small>
      </article>`;
    }
    function options(task) {
      return `<div class="voca-pick" role="group" aria-label="빈칸에 맞는 단어">${task.offers.map((v,i)=>
        `<button type="button" data-word-pick="${i}"><span aria-hidden="true">${i+1}</span><b lang="${task.entry.lang}">${esc(v)}</b></button>`).join("")}
        <button class="button quiet" type="button" data-unknown="${esc(task.entry.id)}">모르겠어요 · 답 보기</button></div>`;
    }
    function prior(f) {
      if(!f.picked || f.correct || !f.input)return "";
      const picked=window.MALSSI_WORDS.find(e=>e.term===f.input && e.level===f.entry.level && e.lang===f.entry.lang && e.type!=="dictionary");
      return `<p class="voca-other">내가 고른 <b lang="${f.entry.lang}">${esc(f.input)}</b>${picked?" · "+esc(picked.meaning):""}</p>`;
    }
    function cart(){
      // A hand-drawn handcart. The same fruit motif marks a completed turn.
      return `<svg class="voca-cart" aria-hidden="true" viewBox="0 0 175 125" fill="none">
        <ellipse cx="88" cy="111" rx="74" ry="7" fill="#6a905e" opacity=".19"/>
        <g stroke="#625236" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M58 93L49 51L16 38" stroke-width="5"/>
          <path d="M12 37L30 44" stroke="#296048" stroke-width="9"/>
          <path d="M61 97H148"/><circle cx="72" cy="99" r="13" fill="#335e4e"/><circle cx="137" cy="99" r="13" fill="#335e4e"/>
          <circle cx="72" cy="99" r="5" fill="#ffd595"/><circle cx="137" cy="99" r="5" fill="#ffd595"/>
        </g>
        <g class="voca-load">
          <path d="M92 34Q65 35 65 13Q85 10 92 34M93 32Q102 9 127 15Q113 35 93 32" fill="#548745" stroke="#3e703c" stroke-width="2.6"/>
          <path d="M101 32C131 27 141 48 131 69Q124 87 97 85Q66 87 60 62C53 37 76 27 94 32Z" fill="#ffaf35" stroke="#bf6523" stroke-width="2.8"/>
          <path d="M71 46Q74 40 80 40" stroke="#ffe1a5" stroke-width="4" stroke-linecap="round"/>
          <g fill="#543420"><circle cx="81" cy="53" r="3"/><circle cx="107" cy="53" r="3"/></g>
          <path d="M88 58Q94 65 100 58" stroke="#543420" stroke-width="2.7" stroke-linecap="round"/>
          <path d="M67 72Q50 66 48 50M122 70Q145 70 143 45" stroke="#c36d25" stroke-width="5" stroke-linecap="round"/>
          <path d="M136 42L141 29M148 44L160 38M43 40L35 29" stroke="#e58d22" stroke-width="3.5" stroke-linecap="round"/>
        </g>
        <path d="M44 67H159L150 94H54Z" fill="#b77346" stroke="#7b4b2c" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M44 68H160L157 77H47Z" fill="#edb779" stroke="#844d30" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M57 85H147" stroke="#754e2e" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M66 69L70 93M138 69L135 93" stroke="#ffce88" stroke-width="6"/>
        <path d="M26 102h17M20 93h15M11 84h25" stroke="#98ad71" stroke-width="3" stroke-linecap="round"/>
      </svg>`;
    }
    const reportTitle=pin=>pin?"골라 둔 단어 1개 · 이번 판 결과":"이번 판 결과 · 복습할 단어 고르기";
    function pickLabel(pin){
      if(!pin)return "다음에 먼저 풀고 싶은 단어 하나에 표시해 두세요.";
      const d=new Date(pin.from);
      return (d.getMonth()+1)+"월 "+d.getDate()+"일부터 복습할 때 먼저 나와요. 7일 확인이 있으면 그다음이에요.";
    }
    function sameSound(a,b) {
      if(a.lang==="en")return window.Spelling.pronunciation(a.term,a.meaning)===window.Spelling.pronunciation(b.term,b.meaning);
      return (a.reading || a.term)===(b.reading || b.term);
    }
    function listeningEntries(rows) {
      const all=rows.map(row=>window.WordRound.entry(row.id));
      // A deck can end after one word. Never offer a one-button "quiz".
      return all.every(e=>all.some(other=>other.meaning!==e.meaning && !sameSound(e,other))) ? all : [];
    }
    function finish(round) {
      const {rows,missed,remaining,wrongLeft,waiting}=round;
      const direct=rows.length-missed, recovered=missed-waiting;
      const tried=rows.filter(x=>x.again).length, picked=rows.filter(row=>row.first==="picked").length;
      const firstTry=!tried, practice=firstTry && remaining;
      const header=tried?(recovered?"다시 풀어 "+recovered+"개를 맞혔어요":"다시 도전했어요"):
        direct===rows.length?rows.length+"개 모두 혼자 맞혔어요":
        direct?direct+"개를 혼자 떠올렸어요":picked===rows.length?"보기에서 모두 찾았어요":
          rows.every(x=>x.first==="studied")?rows.length+"개 다 가리고 썼어요":"한 판을 마쳤어요";
      const note=wrongLeft?"놓친 단어 "+wrongLeft+"개"+(remaining>wrongLeft?" · 도움받아 맞힘 "+(remaining-wrongLeft)+"개":""):
        firstTry && remaining?"이번에는 도움 없이 써 볼까요?":
        waiting?"아직 낯선 단어는 복습할 때 먼저 만나요.":tried?"처음에 혼자 맞힌 단어는 "+direct+"개예요.":
          "소리만 듣고도 뜻을 찾을 수 있을까요?";
      const listening=listeningEntries(rows).length>1;
      const launch=(style)=>round.resume?act("resume","풀던 판 이어가기",style):
        round.canContinue?act("more","한 판 더 "+icon("arrow"),style):
        round.canLevelUp?act("level","다음 단계 "+icon("arrow"),style):"";
      const retry=style=>wrongLeft?act("mistakes","놓친 "+wrongLeft+"개만 다시 풀기",style):
        act("again",remaining+"개만 다시 풀기",style);
      const primary="button primary", secondary="button secondary";
      const lead=firstTry && !remaining && listening && !round.resume;
      const other=launch(practice || lead ? secondary : primary);
      const again=remaining?retry(practice || !other ? primary : secondary):"";
      return `<section class="word-exercise voca-end" data-word-finish>
        <div class="voca-arrived"><div><p>${round.review?"복습":round.number+"판"} 완료 · 단어 ${rows.length}개</p><h2 tabindex="-1">${header}</h2>
        <p>${rows.length===1 && !remaining && !tried?"이 단어는 복습할 때 다시 만나요.":note}</p></div>${cart()}</div>
        <div class="voca-next">
          ${lead?act("listen",icon("sound")+"듣고 뜻 찾기","button primary"):""}${practice?again+other:other+again}
        </div>
        <div class="voca-summary">
          ${wrongLeft && remaining>wrongLeft?act("again","힌트 쓴 단어까지 "+remaining+"개 다시 풀기","text-link voca-all-retry"):""}
          ${listening && !lead?act("listen",icon("sound")+"<span>듣고 뜻 찾기</span><small>방금 배운 "+rows.length+"개</small>"+icon("chevron"),"voca-listen"):""}
          ${go("여기서 마치기","lobby","text-link voca-finish-link")}
          <details class="voca-report"><summary>${reportTitle(round.pin)}</summary>
          <div class="voca-pin-note"><p role="status">${pickLabel(round.pin)}</p>
            <button type="button" data-clear-pin ${round.pin?"":"hidden"}>선택 풀기</button></div>
          <ul>${rows.map((row,i)=>{
            const e=window.WordRound.entry(row.id);
            const again=row.again==="solo"?"다시 써서 맞힘":row.again==="picked"?"다시 골라 맞힘":row.again==="heard"?"듣고 써서 맞힘":row.again==="aided"?"보고 써서 맞힘":row.again?"복습 예정":"";
            const sound=e.reading && e.reading!==e.term?`<span lang="ja">${esc(e.reading)}</span>`:
              window.Spelling?.ipa(e.term,e.lang,true,e.meaning) || "";
            return `<li><button type="button" data-word-audio="${i}" aria-label="${title(e)} 발음 듣기">${icon("sound")}</button>
              <div><b lang="${e.lang}">${title(e)}</b>${sound}<small>${esc(e.meaning)}</small></div>
              <span class="voca-mark" data-credited="${row.first==="solo"}">${tag[row.first]}${again?`<strong>${again}</strong>`:""}</span>
              <button type="button" data-word-pin="${esc(row.id)}" aria-pressed="${round.pin?.id===row.id}"
                aria-label="${title(e)} 먼저 복습하기">${icon("bookmark")}</button></li>`;
          }).join("")}</ul>
          <p class="voca-notice" role="status"></p>
          <small class="voca-audio-note">AI 합성 음성</small>
          <p class="word-caption">첫 시도에서 직접 맞힌 단어는 ${rows.length}개 중 ${direct}개예요. 보기와 재도전은 7일 뒤 확인 점수에 들어가지 않아요.</p>
          </details>
        </div>
      </section>`;
    }
    function prompt(task) {
      if(task.mode==="again")return task.withHelp?"뜻에 맞는 단어를 골라요.":"뜻만 보고 단어를 써 봐요.";
      if(task.withHelp)return "빈칸에 맞는 단어를 골라요.";
      if(task.mode==="check")return "처음 보는 문장을 완성해 보세요.";
      if(task.prefix)return task.entry.lang==="ja"?"읽는 법을 힌트로 써 보세요.":"이 글자로 시작해요.";
      if(task.studied)return "방금 익힌 단어를 써 봐요.";
      if(task.heard)return "소리를 듣고 직접 써 봐요.";
      if(task.assisted)return "보기를 가렸어요. 써 볼까요?";
      return task.entry.lang==="ja"?"히라가나로 써도 돼요.":"빈칸에 들어갈 "+labels[task.entry.lang]+" 단어는?";
    }
    function clue(task,before,after,picture) {
      const {entry,mode}=task;
      const blank='<span class="word-blank" aria-label="빈칸">___</span>';
      const canHear=mode==="learn" || mode==="again";
      const hint=canHear?`<button class="voca-voice" lang="ko" type="button" data-word-voice
        aria-label="단어 소리 힌트" data-heard="${!!task.heard}">${icon("sound")}소리 힌트</button>`:"";
      const note=canHear?'<span class="voca-hint-note" aria-live="polite" data-hint-note></span>':"";
      // Change the retrieval cue for a retry. The transfer sentence stays hidden.
      if(mode==="again")return `<div class="voca-clue retry-clue"><div class="voca-retry-head"><h2 class="word-prompt">${esc(entry.meaning)}</h2>${hint}</div>${note}
        <details class="voca-reminder"><summary>처음 문장 보기</summary>
          <p lang="${entry.lang}">${before}<span class="word-blank" aria-label="빈칸">___</span>${after}</p>
        </details></div>`;
      return `<div class="voca-clue"><div><h2 class="word-prompt" lang="${entry.lang}">${before}${blank}${after}</h2>
        <div class="voca-gloss-line"><p class="word-gloss"><span>뜻</span> ${esc(entry.meaning)}</p>${hint}</div>${note}</div>${picture}</div>`;
    }
    function start(card) {
      const call=esc(card?.cta || "단어장 열기");
      return `<button type="button" data-notebook-link="${card?.op || "open"}" class="button primary">${call} ${icon("arrow")}</button>`;
    }
    function invite(card) {
      if(!card)return "";
      return `<button type="button" data-notebook-link="${card.op}" class="mini-invite voca-invite">
        <svg viewBox="0 0 52 52" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
          <g transform="rotate(-7 26 26)" stroke="#573e26" stroke-width="2.3">
            <path d="M14 6H42V47H13Q7 47 7 41V12Q7 6 14 6Z" fill="#c76b35"/>
            <path d="M13 38H41V46H13C6 46 6 38 13 38Z" fill="#fff3c8"/>
            <path d="M7 41V12Q7 6 14 6H42V37H14Q7 37 7 41Z" fill="#ffbd54"/>
            <path d="M13 9V34" stroke="#cf7933"/>
            <rect x="18" y="12" width="19" height="13" rx="2" fill="#fffae5" stroke-width="1.6"/>
            <path d="M22 16H33M22 21H28" stroke-width="1.6"/>
            <path d="M31 41V50L34.5 47L38 50V41" fill="#208262"/>
          </g>
        </svg><span>${esc(card.title)}</span><small>${esc(card.note)}</small>${icon("chevron")}</button>`;
    }

    function play(actions,e,fail) {
      window.WordSounds.play(actions,e,{failed:fail});
    }
    // One answer per word. This optional listening round never calls a scoring action.
    function listen(panel,round,actions) {
      const mixed=list=>{
        list=list.slice();
        for(let i=list.length-1;i>0;i--){
          const j=Math.floor(Math.random()*(i+1));
          [list[i],list[j]]=[list[j],list[i]];
        }
        return list;
      };
      const pool=listeningEntries(round.rows);
      if(pool.length<2)return;
      let deck=mixed(pool), first=null;
      const trigger=panel.querySelector('[data-word-round="listen"]');
      const game=document.createElement("section");
      game.className="voca-ear";
      panel.classList.add("voca-playing");
      panel.append(game);
      const scores=[];
      let pos=0,wins=0, byEar=0;
      function close() {
        window.WordSounds.stop();
        panel.classList.remove("voca-playing");
        game.remove();
        trigger.focus({preventScroll:true});
        panel.scrollIntoView({block:"nearest",behavior:"instant"});
      }
      function show() {
        const e=deck[pos];
        // In a one-word replay the other words still make good distractors.
        const rest=mixed(pool.filter(item=>item.meaning!==e.meaning && !sameSound(item,e)));
        const candidates=mixed([e,...rest.filter((item,i)=>rest.findIndex(x=>x.meaning===item.meaning)===i).slice(0,2)]);
        // A missing picture can identify the right answer. Mix like with like.
        const tiles=candidates.map(window.WordPictures.forEntry);
        const pictures=tiles.every(Boolean) && new Set(tiles.map(t=>t.css)).size===tiles.length;
        game.innerHTML=`<header><b>${first?"다시 듣기":"듣고 뜻 찾기"} · ${pos+1} / ${deck.length}</b>
           <button type="button" data-close>결과로 돌아가기</button></header>
          <div class="voca-ear-progress">${dots(deck.length,pos)}</div>
          <h2 tabindex="-1">어떤 뜻일까요?</h2>
          <div class="voca-cue"><button type="button" class="voca-audio">${icon("sound")} 다시 듣기</button>
            <button type="button" class="text-link" data-cue>글자로 보기</button></div>
          <p role="status"></p>
          <div class="voca-pick${pictures?" voca-gallery":""}">${candidates.map((choice,i)=>`<button type="button" data-meaning="${i}">
            <span aria-hidden="true">${i+1}</span>
            ${pictures?`<i class="picture-tile ${tiles[i].css}" aria-hidden="true"></i>`:""}<b>${esc(choice.meaning)}</b></button>`).join("")}</div>
          <div class="voca-after"></div><small class="voca-audio-note">AI 합성 음성</small>`;
        const cue=game.querySelector("[data-cue]"),sound=game.querySelector(".voca-audio");
        const status=game.querySelector("[role=status]"),titleEl=game.querySelector("h2");
        titleEl.focus({preventScroll:true});
        game.scrollIntoView({block:"nearest",behavior:"instant"});
        game.querySelector("[data-close]").onclick=close;
        let revealed=false,settled=false,heard=false;
        const buttons=game.querySelectorAll("[data-meaning]");
        const enable=()=>buttons.forEach(b=>{b.disabled=false;});
        buttons.forEach(b=>{b.disabled=true;});
        function reveal(){
          revealed=true;
          titleEl.lang=e.lang;
          titleEl.textContent=e.term;
          cue.hidden=true;
          if(!settled)enable();
        }
        const replay=()=>window.WordSounds.play(actions,e,{
          started(){
            if(!titleEl.isConnected || settled)return;
            heard=true;
            enable();
          },
          failed(){
            if(!titleEl.isConnected)return;
            if(!settled)reveal();
            status.textContent="소리가 나오지 않아 글자로 보여 드려요.";
          }
        });
        sound.onclick=replay;
        cue.onclick=()=>{window.WordSounds.stop();reveal();};
        buttons.forEach((b,i)=>b.onclick=()=>{
          if(settled || (!heard && !revealed))return;
          settled=true;
          const hit=candidates[i]===e;
          if(hit)wins++;
          if(hit && heard && !revealed)byEar++;
          scores.push({entry:e, hit, revealed});
          game.querySelector(".voca-ear-progress").innerHTML=dots(deck.length,pos+1);
          status.textContent=hit?(revealed?"뜻을 찾았어요!":"듣고 맞혔어요!"):"정답 · "+e.meaning;
          if(!hit){
            const chosen=candidates[i];
            const compare=document.createElement("button");
            compare.type="button";
            compare.className="voca-compare";
            compare.innerHTML=icon("sound")+`내가 고른 <b lang="${chosen.lang}">${title(chosen)}</b> · ${esc(chosen.meaning)}`;
            compare.setAttribute("aria-label","내가 고른 "+chosen.term+" 듣기 · "+chosen.meaning);
            compare.onclick=()=>play(actions,chosen,()=>{
              if(compare.isConnected)status.textContent="소리를 재생할 수 없어요. 정답은 "+e.meaning+"예요.";
            });
            game.querySelector(".voca-after").append(compare);
          }
          reveal();
          buttons.forEach((other,j)=>{
            other.disabled=true;
            if(candidates[j]===e || j===i){
              const yes=candidates[j]===e;
              other.classList.add(yes?"ear-hit":"ear-miss");
              other.firstElementChild.textContent=yes?"✓":"×";
            }
          });
          const next=document.createElement("button");
          next.type="button";
          next.className="button primary";
          next.dataset.earNext="";
          const last=pos===deck.length-1;
          next.textContent=last?"뜻 찾기 결과":"다음 소리";
          next.onclick=()=>{
            if(last)report();
            else{pos++;show();}
          };
          game.querySelector(".voca-after").append(next);
          next.focus({preventScroll:true});
          next.scrollIntoView({block:"nearest",behavior:"instant"});
        });
        replay();
      }
      function report() {
        const missed=scores.filter(item=>!item.hit);
        const withText=scores.filter(item=>item.revealed).length;
        window.WordSounds.stop();
        game.innerHTML=`<section class="voca-arrived">
          <div><p>${first?"첫 시도 "+first.wins+" / "+pool.length+"개 정답":"듣고 뜻 찾기 완료"}</p>
          <h2 tabindex="-1">${first?(wins?"다시 풀어 "+wins+"개를 맞혔어요":"다시 들어 봤어요"):deck.length+"개 중 "+wins+"개를 맞혔어요"}</h2>
          <p>${withText===scores.length?"모두 글자를 보고 풀었어요. 듣기 기록에는 넣지 않아요.":withText?"소리만 듣고 "+byEar+"개 · 글자를 보고 "+(wins-byEar)+"개":missed.length?"헷갈린 소리를 다시 들어 보세요.":"소리만으로 모두 찾았어요."}</p></div>${cart()}</section>
          <p role="status"></p>
          <div class="voca-review-audio">${missed.map(({entry})=>`<button type="button" data-sound-missed>
            ${icon("sound")}<b lang="${entry.lang}">${title(entry)}</b>${entry.reading && entry.reading!==entry.term?`<span lang="ja">${esc(entry.reading)}</span>`:window.Spelling?.ipa(entry.term,entry.lang,false,entry.meaning) || ""}<span>${esc(entry.meaning)}</span>
          </button>`).join("")}</div>
          <div class="voca-next">
          ${!first && missed.length?`<button type="button" class="button primary" data-ear-replay>놓친 ${missed.length}개만 다시 듣기</button>`:""}
          <button type="button" data-close class="button ${first || !missed.length?"primary":"secondary"}">단어장 결과로</button></div><small class="voca-audio-note">AI 합성 음성</small>`;
        game.querySelector("h2").focus();
        game.querySelector("[data-close]").onclick=close;
        game.querySelectorAll("[data-sound-missed]").forEach((button,i)=>button.onclick=()=>play(actions,missed[i].entry,()=>{
          if(button.isConnected)game.querySelector("[role=status]").textContent="소리가 안 나면 기기 음성 설정을 확인해 주세요.";
        }));
        const replay=game.querySelector("[data-ear-replay]");
        if(replay)replay.onclick=()=>{
          first={wins};
          deck=mixed(missed.map(x=>x.entry));
          scores.length=0;
          pos=wins=byEar=0;
          show();
        };
      }
      show();
    }
    function bind(app,vm,actions) {
      const invite=app.querySelector("[data-notebook-link]");
      if(invite)invite.onclick=()=>actions.visitNotebook(invite.dataset.notebookLink);
      const data=vm.wordPage;
      if(!data?.round)return;
      const round=data.round;
      if(data.task?.studying){
        const term=app.querySelector("[data-preview-voice]");
        if(term){
          const e=data.task.entry;
          const note=app.querySelector("[data-voice-status]");
          const failed=()=>{if(note?.isConnected)note.textContent="소리를 재생하지 못했어요. 기기 음량과 음성 설정을 확인해 주세요.";};
          term.onclick=()=>play(actions,e,failed);
          app.querySelector("[data-preview-sentence]").onclick=()=>{
            window.WordSounds.stop();
            actions.speak(e.example,{en:"en-US",ja:"ja-JP",ko:"ko-KR"}[e.lang],.84,false,undefined,failed);
          };
        }
      }
      const hint=app.querySelector("[data-word-voice]");
      if(hint){
        const note=app.querySelector("[data-hint-note]");
        hint.onclick=()=>{
          if(hint.hasAttribute("aria-busy"))return;
          note.textContent="";
          hint.setAttribute("aria-busy","true");
          actions.listenForClue(()=>{
            if(!hint.isConnected)return;
            hint.removeAttribute("aria-busy");
            hint.dataset.heard="true";
            const line=app.querySelector(".voca-instruction");
            if(line && !data.task.prefix && !data.task.studied && data.task.mode==="learn")line.textContent="소리를 듣고 직접 써 봐요.";
          },()=>{
            if(!hint.isConnected)return;
            hint.removeAttribute("aria-busy");
            note.textContent="소리가 안 나요. 다른 힌트를 써도 돼요.";
          });
        };
      }
      if(data.task?.prefix) {
        const again=app.querySelector('[data-word-round="letter"]');
        if(again)again.setAttribute("aria-label",data.task.prefix+"로 시작해요. 한 글자 더 보기");
      }
      app.querySelectorAll("[data-word-round]").forEach(b=>b.onclick=()=>{
        const op=b.dataset.wordRound;
        if(op==="level")return actions.wordFilter(data.lang,round.nextLevel);
        if(op==="listen")return listen(b.closest("[data-word-finish]"),round,actions);
        actions.wordRound(op);
      });
      app.querySelectorAll("[data-word-pick]").forEach((b,index)=>b.onclick=()=>{
        if(!data.task?.withHelp)return;
        actions.answerWord(data.task.offers[index],data.task.entry.id);
      });
      const report=app.querySelector(".voca-report");
      if(report){
        const pins=report.querySelectorAll("[data-word-pin]");
        const clear=report.querySelector("[data-clear-pin]");
        const hint=report.querySelector(".voca-pin-note p");
        const summary=report.querySelector("summary");
        async function select(id){
          if(report.hasAttribute("aria-busy"))return;
          report.setAttribute("aria-busy","true");
          const result=await actions.pinWord(round.key,id);
          if(!report.isConnected)return;
          report.removeAttribute("aria-busy");
          if(!result?.ok){
            hint.textContent="선택을 저장하지 못했어요. 단어장을 다시 열어 주세요.";
            return;
          }
          const pin=result.pin;
          for(const b of pins)b.setAttribute("aria-pressed",String(b.dataset.wordPin===pin?.id));
          summary.textContent=reportTitle(pin);
          hint.textContent=pickLabel(pin);
          clear.hidden=!pin;
          if(!id)summary.focus({preventScroll:true});
        }
        for(const b of pins)b.onclick=()=>select(b.dataset.wordPin);
        clear.onclick=()=>select(null);
      }
      app.querySelectorAll("[data-word-audio]").forEach((b,index)=>b.onclick=()=>{
        const note=app.querySelector(".voca-notice");
        note.textContent="";
        play(actions,window.WordRound.entry(round.rows[index].id),()=>{
          if(note.isConnected)note.textContent="소리를 재생할 수 없어요. 기기 음성 설정을 확인해 주세요.";
        });
      });
    }
    return {clue,letterHint,entryTools,preview,ribbon,finish,options,act,prior,status,start,invite,bind,prompt};
  };
  window.wordJourney=ui;
})();
