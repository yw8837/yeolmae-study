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
      const phase=task.studying?mode+" · 먼저 익히기":mode;
      return `<div class="voca-ribbon"><strong>${phase}<span>${Math.min(count,n+(feedback?0:1))} / ${count}</span></strong>${dots(count,n)}</div>`;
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
        <button type="button" class="voca-remember" role="switch" aria-checked="${task.preview}" data-word-round="remember">다음 단어도 먼저 보기<i></i></button>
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
    function celebration(){
      return '<div class="voca-cart traveler travel-win" aria-hidden="true"></div>';
    }
    const reportTitle=pin=>pin?"골라 둔 단어 1개 · 이번 판 결과":"이번 판 결과 · 복습할 단어 고르기";
    function pickLabel(pin){
      if(!pin)return "다음에 먼저 풀고 싶은 단어 하나에 표시해 두세요.";
      const d=new Date(pin.from);
      return (d.getMonth()+1)+"월 "+d.getDate()+"일부터 복습할 때 먼저 나와요. 7일 확인이 있으면 그다음이에요.";
    }
    function reading(e,help=false) {
      return e.reading && e.reading!==e.term?`<span lang="ja">${esc(e.reading)}</span>`:
        window.Spelling?.ipa(e.term,e.lang,help,e.meaning) || "";
    }
    function listeningEntries(rows) {
      const pool=rows.map(row=>{
        const e=window.WordRound.entry(row.id);
        return {...e,band:e.lang+e.level};
      });
      // Some glosses overlap (e.g. 根拠 and 論拠). Ask the same selector
      // as the listening lessons, without consuming a random draw at render.
      const valid=e=>window.ListeningDeck.wordChoices(e,pool,[],[],()=>0).length>=2;
      return pool.every(valid)?pool:[];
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
        <p>${rows.length===1 && !remaining && !tried?"이 단어는 복습할 때 다시 만나요.":note}</p></div>${celebration()}</div>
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
            const sound=reading(e,true);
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
      if(task.studied)return "방금 본 단어를 빈칸에 써요.";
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
        <i class="sleeve" aria-hidden="true"></i><span>${esc(card.title)}</span><small>${esc(card.note)}</small></button>`;
    }

    function play(actions,e,fail,control) {
      window.WordSounds.play(actions,e,{source:e.pictureSource,failed:fail,button:control});
    }
    function showClue(line,answered){
      const start=line.spoken.indexOf(line.anchor);
      const end=start+line.anchor.length;
      const phrase=answered && start>=0?
        esc(line.spoken.slice(0,start))+"<mark>"+esc(line.anchor)+"</mark>"+esc(line.spoken.slice(end)):esc(line.spoken);
      return `<b lang="${line.lang}">${phrase}</b>`+
        (line.reading?`<small lang="ja">${esc(line.reading)}</small>`:"")+
        (line.translation?`<span>${esc(line.translation)}</span>`:"");
    }
    // One answer per word. This optional listening round never calls a scoring action.
    function listen(panel,pool,actions,{mode="word",automatic=true,recent,limit}={}) {
      const {wordChoices,recallOrder,shuffled}=window.ListeningDeck;
      const riddle=mode==="riddle",byPicture=mode!=="word";
      if(pool.length<(riddle?3:2) || panel.classList.contains("voca-playing"))return;
      const label=riddle?"수수께끼":byPicture?"듣고 그림 찾기":"듣고 뜻 찾기";
      const translation=e=>e.meaning===e.term?"":`<span>${esc(e.meaning)}</span>`;
      const previous=new Map();
      // When the learner asks for another riddle, let unused clues go first.
      const initial=riddle?shuffled(pool).sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id))
        .slice(0,limit || window.PictureCards.riddleCount(pool)):recallOrder(pool);
      let deck=initial, first=null;
      const trigger=panel.querySelector(riddle?'[data-word-round="riddle"]':'[data-word-round="listen"]');
      const game=document.createElement("section");
      game.className=byPicture?"voca-ear voca-page picture-sounds":"voca-ear";
      if(riddle)game.classList.add("riddle-game");
      panel.classList.add("voca-playing");
      panel.append(game);
      const scores=[];
      let pos=0,wins=0,byEar=0,watchdog;
      function close() {
        clearTimeout(watchdog);
        window.WordSounds.stop();
        panel.classList.remove("voca-playing");
        game.remove();
        trigger.focus({preventScroll:true});
        panel.scrollIntoView({block:"nearest",behavior:"instant"});
      }
      function show() {
        // Stop any answer comparison before a quiet question or a retry.
        clearTimeout(watchdog);
        window.WordSounds.stop();
        const e=deck[pos];
        // In a one-word replay the other words still make good distractors.
        const prompt=riddle?e.riddle:e;
        // Never show a solved riddle as a distractor in the next question.
        const available=riddle?pool.filter(x=>!scores.some(row=>row.entry===x)):pool;
        const candidates=wordChoices(e,available,[],previous.get(e));
        previous.set(e,candidates);
        // A missing picture can identify the right answer. Mix like with like.
        const tiles=byPicture?candidates.map(choice=>({css:"tile-"+choice.tile})):
          candidates.map(window.WordPictures.forEntry);
        const pictures=tiles.every(Boolean) && new Set(tiles.map(t=>t.css)).size===tiles.length;
        game.innerHTML=`<header><b>${first?"다시 듣기":label} · ${pos+1} / ${deck.length}</b>
           <button type="button" data-close>결과로 돌아가기</button></header>
          <div class="voca-ear-progress">${dots(deck.length,pos)}</div>
          <h2 tabindex="-1">${riddle?'<i class="riddle-guide" aria-hidden="true"></i>어떤 그림일까요?':byPicture?"들은 낱말의 그림은?":"어떤 뜻일까요?"}</h2>
          <div class="voca-cue"><button type="button" class="voca-audio">${icon("sound")} ${riddle?"설명 듣기":"다시 듣기"}</button>
            ${riddle?'<button type="button" class="text-link" data-slow-clue>천천히</button>':""}
            <button type="button" class="text-link" data-cue>글자로 보기</button></div>
          <p role="status"></p>
          <div class="voca-pick${pictures?" voca-gallery":""}">${candidates.map((choice,i)=>`<button type="button" data-meaning="${i}">
            <span aria-hidden="true">${i+1}</span>
            ${pictures?`<i class="picture-tile ${tiles[i].css}" aria-hidden="true"></i>`:""}${byPicture?`<b class="sr-only">${esc(choice.alt)}</b>`:`<b>${esc(choice.meaning)}</b>`}</button>`).join("")}</div>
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
        function reveal(compared){
          clearTimeout(watchdog);
          if(byPicture && (!riddle || settled)){
            const shown=(revealed && !riddle)?[]:[e.id];
            if(compared)shown.push(compared.id);
            if(shown.length)actions.pictureSoundShown(shown);
          }
          revealed=true;
          if(riddle){
            titleEl.className="riddle-line";
            titleEl.innerHTML=showClue(prompt,settled);
          }else{
            titleEl.lang=e.lang;
            titleEl.textContent=e.term;
            sound.innerHTML=icon("sound")+(compared?"정답 듣기 ":"다시 듣기 ")+reading(e);
          }
          cue.hidden=true;
          if(!settled)enable();
        }
        const slow=game.querySelector("[data-slow-clue]");
        const replay=(control)=>{
          if(control.hasAttribute("aria-busy"))return;
          clearTimeout(watchdog);
          if(!settled && !revealed && !heard)status.textContent="소리 준비 중";
          let played=false;
          window.WordSounds.play(actions,prompt,{
            button:control, slow:control===slow, source:prompt.pictureSource,
            started(){
              played=true;
              if(!titleEl.isConnected || settled || revealed)return;
              status.textContent="듣는 중";
              // A device can start speaking and never signal completion.
              watchdog=setTimeout(()=>{
                if(!titleEl.isConnected || settled || revealed)return;
                window.WordSounds.stop();
                unavailable();
              },12000);
            },
            ended(){
              clearTimeout(watchdog);
              if(!titleEl.isConnected || settled || revealed)return;
              if(!played)return unavailable();
              heard=true;
              if(!automatic && !riddle)sound.innerHTML=icon("sound")+" 다시 듣기";
              status.textContent="";
              enable();
            },
            failed:unavailable
          });
        };
        function unavailable(){
          clearTimeout(watchdog);
          if(!titleEl.isConnected)return;
          if(!settled)reveal();
          status.textContent=settled?"소리가 안 나요. 음량과 연결을 확인해 주세요.":"소리가 나오지 않아 글자로 보여 드려요.";
        }
        sound.onclick=()=>replay(sound);
        if(slow)slow.onclick=()=>replay(slow);
        cue.onclick=()=>{window.WordSounds.stop();status.textContent="";reveal();};
        buttons.forEach((b,i)=>b.onclick=()=>{
          if(settled || (!heard && !revealed))return;
          settled=true;
          window.WordSounds.stop();
          const hit=candidates[i]===e;
          if(hit)wins++;
          if(hit && heard && !revealed)byEar++;
          scores.push({entry:e, hit, revealed});
          game.querySelector(".voca-ear-progress").innerHTML=dots(deck.length,pos+1);
          if(riddle){
            const seen=recent.indexOf(e.id);
            if(seen>=0)recent.splice(seen,1);
            recent.push(e.id);
          }
          if(hit)status.textContent=!revealed?"듣고 맞혔어요!":byPicture?"그림을 찾았어요!":"뜻을 찾았어요!";
          else status.textContent=riddle?"밑줄 친 말이 단서예요.":e.meaning===e.term?"두 소리를 비교해 봐요.":"정답 · "+e.meaning;
          function addWord(chosen,correct){
            const compare=document.createElement("button");
            compare.type="button";
            compare.className="voca-compare"+(correct?" riddle-answer":"");
            compare.innerHTML=icon("sound")+`${correct?"정답":"내가 고른"} <b lang="${chosen.lang}">${title(chosen)}</b>
              ${reading(chosen)}${translation(chosen)}<span class="sr-only">듣기</span>`;
            compare.onclick=()=>play(actions,chosen,()=>{
              if(compare.isConnected)status.textContent="소리가 안 나요. 음량과 연결을 확인해 주세요.";
            },compare);
            game.querySelector(".voca-after").append(compare);
          }
          if(riddle)addWord(e,true);
          if(!hit)addWord(candidates[i],false);
          reveal(hit?null:candidates[i]);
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
          next.textContent=last?(riddle?"수수께끼 결과":byPicture?"그림 찾기 결과":"뜻 찾기 결과"):(riddle?"다음 수수께끼":"다음 소리");
          next.onclick=()=>{
            if(last)report();
            else{pos++;show();}
          };
          game.querySelector(".voca-after").append(next);
          next.focus({preventScroll:true});
          next.scrollIntoView({block:"nearest",behavior:"instant"});
          if(riddle)titleEl.scrollIntoView({block:"nearest",behavior:"instant"});
        });
        if(automatic)replay(sound);
        else{
          if(!riddle)sound.innerHTML=icon("sound")+" 듣기";
          status.textContent="누르면 소리가 나요.";
        }
      }
      function report() {
        const missed=scores.filter(item=>!item.hit);
        const more=riddle && !missed.length?
          Math.min(window.PictureCards.riddleCount(pool),pool.filter(e=>!recent.includes(e.id)).length):0;
        const speak=riddle && !missed.length && !more;
        const withText=scores.filter(item=>item.revealed).length;
        window.WordSounds.stop();
        const original=first?.wins ?? wins;
        const score=(first || riddle)?"첫 시도 "+original+" / "+initial.length+"개 정답":label+" 완료";
        let heading=first?(wins?"다시 풀어 "+wins+"개를 맞혔어요":"다시 들어 봤어요"):deck.length+"개 중 "+wins+"개를 맞혔어요";
        if(riddle){
          if(missed.length)heading=missed.length===1?"이 말이 단서예요":"단서 "+missed.length+"개를 다시 볼까요?";
          else if(deck.length===1)heading=first?"다시 찾아냈어요!":"그림을 찾았어요!";
        }
        const detail=withText===scores.length?(scores.length>1?"모두 ":"")+"글자를 보고 풀었어요. 듣기 기록에는 넣지 않아요.":
          withText?"소리만 듣고 "+byEar+"개 · 글자를 보고 "+(wins-byEar)+"개":
          missed.length?(riddle?"이름과 설명을 따로 들어 보세요.":"헷갈린 소리를 다시 들어 보세요."):
          deck.length===1?"소리만 듣고 맞혔어요.":"소리만으로 모두 찾았어요.";
        const guide=riddle && missed.length?'<i class="riddle-guide" aria-hidden="true"></i>':celebration();
        function reviewRow({entry}){
          const name=`<b lang="${entry.lang}">${title(entry)}</b>${reading(entry)}${translation(entry)}`;
          const word=byPicture?
            `<button type="button" data-sound-missed class="picture-missed">
             <i class="picture-tile tile-${entry.tile}" aria-hidden="true"></i>
             <span class="missed-word">${name}</span>${icon("sound")}</button>`:
            `<button type="button" data-sound-missed>${icon("sound")}${name}</button>`;
          if(!riddle)return word;
          const clue=entry.riddle;
          return word+`<div class="riddle-insight">
            <strong lang="${entry.lang}">${esc(clue.anchor)}</strong>
            ${clue.hintKana?`<small lang="ja">${esc(clue.hintKana)}</small>`:""}
            <span>${esc(clue.hint)}</span>
            <button type="button" data-clue-missed>${icon("sound")} 설명 듣기<span class="sr-only"> · ${esc(entry.meaning)}</span></button>
          </div>`;
        }
        game.innerHTML=`<section class="voca-arrived">
          <div><p>${score}</p><h2 tabindex="-1">${heading}</h2><p>${detail}</p></div>${guide}</section>
          <p role="status"></p>
          <div class="voca-review-audio">${missed.map(reviewRow).join("")}</div>
          <div class="voca-next">
          ${!first && missed.length?`<button type="button" class="button primary" data-ear-replay>놓친 ${missed.length}개만 다시 듣기</button>`:""}
          ${more?`<button type="button" class="button primary" data-more-riddles>다른 수수께끼 ${more}개</button>`:""}
          ${speak?'<button type="button" class="button primary" data-describe>그림 보고 말하기</button>':""}
          <button type="button" data-close class="button ${!speak && !more && (first || !missed.length)?"primary":"secondary"}">${byPicture?"그림 한 판으로":"단어장 결과로"}</button></div><small class="voca-audio-note">AI 합성 음성</small>`;
        game.querySelector("h2").focus();
        game.querySelector("[data-close]").onclick=close;
        function replayReview(control,entry){
          play(actions,entry,()=>{
            if(control.isConnected)game.querySelector("[role=status]").textContent="소리가 안 나면 기기 음성 설정을 확인해 주세요.";
          },control);
        }
        game.querySelectorAll("[data-sound-missed]").forEach((button,i)=>
          button.onclick=()=>replayReview(button,missed[i].entry));
        game.querySelectorAll("[data-clue-missed]").forEach((button,i)=>
          button.onclick=()=>replayReview(button,missed[i].entry.riddle));
        if(speak)game.querySelector("[data-describe]").onclick=()=>{
          const earlier=pool.slice().sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id)).slice(0,3);
          window.PictureCards.describe(game,earlier,actions,{icon,esc,clue:showClue,back:report,exit:close});
        };
        const another=game.querySelector("[data-more-riddles]");
        if(another)another.onclick=()=>{
          close();
          listen(panel,pool,actions,{mode,automatic,recent,limit:more});
        };
        const replay=game.querySelector("[data-ear-replay]");
        if(replay)replay.onclick=()=>{
          first={wins};
          deck=recallOrder(missed.map(x=>x.entry));
          scores.length=0;
          pos=wins=byEar=0;
          show();
        };
      }
      show();
    }
    const recentClues=new WeakMap();
    function startRiddle(app,model,actions,automatic){
      const panel=app.querySelector(".picture-round");
      if(!model.riddleCount || !panel)return;
      const recent=recentClues.get(model.round) || [];
      recentClues.set(model.round,recent);
      listen(panel,window.PictureCards.riddleSet(model),actions,{mode:"riddle",automatic,recent});
    }
    function bind(app,vm,actions) {
      const automatic=window.Listening?.automaticOn?.(vm.profile) ?? true;
      const invite=app.querySelector("[data-notebook-link]");
      if(invite)invite.onclick=()=>actions.visitNotebook(invite.dataset.notebookLink);
      const bonus=app.querySelector('.picture-round [data-word-round="listen"]');
      if(bonus && vm.pictureCards?.round?.phase==="done"){
        const panel=bonus.closest(".picture-round");
        bonus.onclick=()=>listen(panel,window.PictureCards.listeningSet(vm.pictureCards.round),actions,{mode:"picture",automatic});
        const riddle=panel.querySelector('[data-word-round="riddle"]');
        if(riddle)riddle.onclick=()=>startRiddle(app,vm.pictureCards,actions,automatic);
        return;
      }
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
          app.querySelector("[data-preview-sentence]").onclick=event=>{
            if(e.lang==="ja" && window.WordSounds.example(actions,e.example,event.currentTarget))return;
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
        if(op==="listen")return listen(b.closest("[data-word-finish]"),listeningEntries(round.rows),actions,{automatic});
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
    return {clue,letterHint,entryTools,preview,ribbon,finish,options,act,prior,status,start,invite,bind,prompt,startRiddle};
  };
  window.wordJourney=ui;
})();
