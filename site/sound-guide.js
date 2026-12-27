// Pronunciation practice is deliberately local to the open card. Leaving it
// never submits an answer, moves the queue or marks a word as mastered.
(() => {
  "use strict";
  const {cues,pieces,focusIndex,sample,mix,forLanguage}=window.SoundPairs;
  function open(app,origin,actions,{icon,esc},owner){
    if(app.querySelector(".sound-guide"))return;
    const game=forLanguage(owner?.studyLang || "en");
    if(!game)return;
    const {lang,words,deal}=game;
    const ja=lang==="ja";
    const daily=owner && game.daily(owner[game.slot],actions.today());
    const term=daily?"":decodeURIComponent(origin.dataset.ipaWord);
    const ipa=daily?"":origin.querySelector(".us-ipa").textContent.slice(1,-1);
    const parts=pieces(ipa);
    if(!daily && (!parts.length || parts.some(s=>!cues[s])))return;
    let selected=focusIndex(ipa),saved=false,closed=false;
    function refresh(){
      if(!origin.isConnected)return;
      actions.refreshMini();
      app.querySelector("[data-daily-sound]")?.focus({preventScroll:true});
    }
    const dialog=document.createElement("dialog");
    dialog.className="sound-guide";
    dialog.dataset.language=lang;
    dialog.setAttribute("aria-labelledby","sound-heading");
    dialog.innerHTML=`<div class="sound-top"><span>${ja?"일본어 · 한 박 차이":"미국식 영어"}</span>
      <button type="button" data-sound-close aria-label="발음 연습 닫기">${icon("close")}</button></div>
      <div class="sound-body"></div><small class="sound-credit">AI 합성 음성</small>`;
    const body=dialog.querySelector(".sound-body");
    const find=q=>body.querySelector(q);
    const action=(name,label,css="button secondary")=>`<button type="button" class="${css}" data-sound="${name}">${label}</button>`;
    const on=(name,fn)=>{find(`[data-sound="${name}"]`).onclick=fn;};
    const audio=window.WordSounds;
    const sound=icon("sound");
    const sym=x=>`<span class="sound-symbol" lang="en-US">/${esc(x)}/</span>`;
    const note=()=>find("[data-sound-notice]");
    const notice='<p class="sound-note" role="status" data-sound-notice></p>';
    function reset(){
      body.classList.toggle("sound-resolved",!!find(".sound-win"));
      dialog.scrollTop=0;
      find("#sound-heading").focus({preventScroll:true});
    }
    const resetPlaying=()=>body.querySelectorAll("[data-playing]").forEach(b=>b.removeAttribute("data-playing"));
    const playbackError=()=>{note().textContent=ja?
      "소리를 재생하지 못했어요. 두 단어의 글자와 박자를 비교해 보세요.":
      "소리를 재생하지 못했어요. 발음기호를 보고 비교해 보세요.";};
    function playBoth(button,targets,terms,alternate){
      note().textContent="";
      resetPlaying();
      audio.compare(actions,terms.map(t=>words[t]),{
        alternate,
        started(i){
          resetPlaying();
          button.dataset.playing="";
          targets[i].dataset.playing="";
        },
        ended:resetPlaying,
        failed(){resetPlaying();playbackError();}
      });
    }
    function speak(entry,button,callbacks={}){
      resetPlaying();
      note().textContent="";
      audio.play(actions,entry,{
        contrast:true,alternate:!!callbacks.alternate,
        started(){
          if(!button.isConnected)return;
          button.dataset.playing="";
          callbacks.started?.();
        },
        ended(){button.removeAttribute("data-playing");},
        failed(){
          if(!button.isConnected)return;
          button.removeAttribute("data-playing");
          if(callbacks.failed)callbacks.failed();
          else playbackError();
        }
      });
    }
    function pairCard(key,symbol,play=true){
      const {meaning,ipa}=words[key];
      const mark=ja?"":esc(ipa).replace(symbol,`<mark>${esc(symbol)}</mark>`);
      const soundLabel=ja?"":`<span class="sound-symbol" lang="en-US">/${mark}/</span>`;
      const label=play?`aria-label="${esc(key)} 발음 듣기"`:"";
      return `<button type="button" class="sound-card" data-pair="${key}" ${label}>
        <span><b lang="${lang}">${esc(key)}</b>${play?sound:""}</span>
        ${soundLabel}
        <span>${esc(meaning)}</span></button>`;
    }
    function playExamples(alternate=false){
      body.querySelectorAll("[data-pair]").forEach(b=>b.onclick=()=>speak(words[b.dataset.pair],b,{alternate}));
    }
    function explain(){
      const symbol=parts[selected];
      const [anchor,tip]=cues[symbol];
      const pair=sample(symbol);
      const group=pair?pair.terms.map((k,i)=>[k,pair.sounds[i]]):[[anchor,symbol]];
      if(group[0][1]!==symbol)group.reverse();
      find(".sound-info").innerHTML=`<div class="sound-tip" aria-live="polite">${sym(symbol)}<p>${esc(tip)}</p></div>
        <p class="sound-hint">${pair?"두 단어를 눌러 소리를 비교해 보세요.":"같은 소리가 나는 단어를 들어 보세요."}</p>
        <div class="sound-cards">${group.map(([key,mark])=>pairCard(key,mark)).join("")}</div>
        ${notice}${action("start","비슷한 소리 맞히기 · 3쌍 "+icon("arrow"),"button primary")}`;
      playExamples();
      on("start",()=>quiz(deal(pair)));
    }
    function guide(){
      audio.stop();
      const connected={
        "a":"단독으로는 /eɪ/, a pen처럼 문장 속에서는 보통 /ə/로 짧게 읽어요.",
        "the":"여기서는 /ði/로 읽어요. 자음 소리 앞에서는 보통 /ðə/, 모음 소리 앞에서는 /ði/예요.",
        "and":"또렷이 읽으면 /ænd/, 이어 말할 때는 /ənd/나 /ən/으로 줄어들어요.",
        "of":"강조하면 /ʌv/, 문장 속에서는 보통 /əv/로 약하게 읽어요.",
        "to":"강조하면 /tu/, 이어 말할 때는 /tə/로 짧게 들리기도 해요.",
        "for":"강조하면 /fɔɹ/, 문장 속에서는 /fɚ/로 들리기도 해요."
      };
      const context=Object.hasOwn(connected,term)?connected[term]:"";
      const stress=ipa.includes("ˈ")?"ˈ 뒤 음절을 힘주어 읽어요."+(ipa.includes("ˌ")?" ˌ 뒤는 조금 약하게 읽어요.":""):"";
      body.innerHTML=`<div class="sound-word">
        <h2 id="sound-heading" tabindex="-1" lang="en">${esc(term)}</h2>
        ${action("hear",sound+'<span class="sr-only">이 단어 듣기</span>',"sound-speaker")}
      </div>${sym(ipa)}<p class="sound-hint">${context || stress} 기호를 누르면 입 모양과 발음 요령이 나와요.</p>
      <div class="sound-parts" role="group" aria-label="발음기호">
        ${parts.map((s,i)=>`<button type="button" class="sound-symbol" data-part="${i}" aria-pressed="${i===selected}" lang="en-US">${esc(s)}</button>`).join("")}
      </div><div class="sound-info"></div>`;
      on("hear",e=>speak({term,ipa,lang:"en"},e.currentTarget));
      body.querySelectorAll("[data-part]").forEach(b=>b.onclick=()=>{
        audio.stop();
        find(".sound-speaker").removeAttribute("data-playing");
        find('[data-part][aria-pressed="true"]').setAttribute("aria-pressed","false");
        selected=Number(b.dataset.part);
        b.setAttribute("aria-pressed","true");
        explain();
      });
      explain();
      reset();
    }
    function quiz(deck,alternate=false,previous=deck,retry=false,firstDaily=false){
      const answers=[];
      function round(){
        audio.stop();
        const index=answers.length;
        const pair=deck[index];
        const order=mix([0,1]);
        const correct=pair.terms[Math.floor(Math.random()*2)];
        // Use another voice for yesterday's difficult pair. In the optional
        // second pass switch each one back, including the difficult pair.
        const voice=!!(daily?.review && pair===daily.first)!==alternate;
        let heard=false,revealed=false,done=false;
        const trail=Array.from(deck,(_,i)=>window.Harvest.fruit(i<index)).join("");
        body.innerHTML=`<div class="sound-count">${alternate?"다른 목소리":"소리 구별하기"} · ${index+1} / ${deck.length}<span aria-hidden="true">${trail}</span></div>
          <h2 id="sound-heading" tabindex="-1">어떤 단어가 들렸나요?</h2>
          <div class="sound-replay">${action("again",sound+"다시 듣기")}</div>
          ${notice}<div class="sound-cards">${order.map(i=>pairCard(pair.terms[i],pair.sounds[i],false)).join("")}</div>
          <div class="sound-answer">${action("show","소리 없이 답 보기","text-link")}</div>`;
        const cards=Array.from(body.querySelectorAll("[data-pair]"));
        const canPick=()=>cards.forEach(b=>{b.disabled=false;});
        const reveal=()=>{
          if(done || revealed)return;
          audio.stop();
          find('[data-sound="again"]').removeAttribute("data-playing");
          revealed=true;
          note().textContent="답은 "+correct+"예요. 글자를 보고 골라 보세요.";
          find('[data-sound="show"]').hidden=true;
          canPick();
        };
        function prompt(){
          if(done)return;
          const hint=note().textContent;
          speak(words[correct],find('[data-sound="again"]'),{
            alternate:voice,
            started(){heard=true;canPick();},
            failed(){if(!revealed)reveal();}
          });
          if(hint && revealed)note().textContent=hint;
        }
        cards.forEach(b=>{
          b.disabled=true;
          b.onclick=()=>{
            if(done || (!heard && !revealed))return;
            done=true;
            audio.stop();
            const win=b.dataset.pair===correct;
            answers.push({pair,win,heard:heard && !revealed});
            const answer=find(".sound-answer");
            const title=revealed?"글자로 확인했어요.":win?"맞았어요!":"헷갈린 소리를 들어 봐요.";
            const difference=pair.sounds[pair.terms.indexOf(correct)];
            const hint=ja?`<strong class="sound-kind">${esc(pair.label)}</strong><p>${esc(pair.tip)}</p>`:
              `${sym(difference)}<p>${esc(cues[difference][1])}</p>`;
            find(".sound-count span").children[index].outerHTML=window.Harvest.fruit(true);
            note().textContent="";
            find(".sound-replay").hidden=true;
            find("#sound-heading").textContent=title;
            for(const card of cards){
              const ok=card.dataset.pair===correct;
              card.classList.toggle("sound-win",ok);
              card.classList.toggle("sound-miss",!ok && card===b);
              const status=ok?"정답":card===b?"내 선택":"비교";
              card.querySelector("span").insertAdjacentHTML("beforeend",sound);
              card.insertAdjacentHTML("afterbegin",`<small>${status}</small>`);
              const {beats,meaning}=words[card.dataset.pair];
              if(ja){
                card.querySelector("span").insertAdjacentHTML("afterend",
                  `<span class="sound-beats"><b lang="ja">${beats.map(esc).join("·")}</b> ${beats.length}박</span>`);
              }
              card.setAttribute("aria-label",[status,card.dataset.pair,meaning,ja?beats.length+"박":"", "발음 듣기"].join(" "));
            }
            playExamples(voice);
            answer.innerHTML=`<div class="sound-tip">${hint}</div>
              <div class="sound-actions">${action("both",sound+"이어 듣기")}
              ${action("next",answers.length===deck.length?"결과 보기":"다음 소리 "+icon("arrow"),"button primary")}</div>`;
            on("both",e=>playBoth(e.currentTarget,cards,cards.map(c=>c.dataset.pair),voice));
            on("next",answers.length===deck.length?result:round);
            reset();
          };
        });
        on("show",reveal);
        on("again",prompt);
        reset();
        prompt();
      }
      function result(){
        audio.stop();
        const heard=answers.filter(a=>a.heard), right=heard.filter(a=>a.win).length;
        const missed=answers.filter(a=>!a.heard || !a.win).map(a=>a.pair);
        const canRetry=missed.length && !retry;
        const score=heard.length?"들은 "+heard.length+"개 중 "+right+"개를 맞혔어요":"글자로 소리를 비교했어요";
        const finish=action("return",daily?"여기서 마치기":"발음기호로","button secondary");
        const next=action("more","새 3쌍 듣기",canRetry?"button secondary":"button primary");
        const nextReview=answers.find(a=>a.heard && !a.win) || answers.find(a=>!a.heard);
        const extra=answers.length-heard.length;
        body.innerHTML=`<div class="sound-result">
          <div class="sound-count">${retry?"다시 듣기":alternate?"다른 목소리":"소리 구별하기"} · 완료</div>
          <h2 id="sound-heading" tabindex="-1">${score}</h2>
          ${extra?`<p class="sound-hint">답을 본 ${extra}개는 듣기 점수에서 뺐어요.</p>`:""}
          <ul class="sound-list">${answers.map(({pair,win,heard},i)=>`<li>
            <button type="button" data-sound-compare="${i}" aria-label="${pair.terms.map(esc).join(", ")} 이어 듣기">
              ${sound}<span lang="${lang}">${pair.terms.map(key=>`<b>${esc(key)}</b>`).join(" · ")}</span>
            </button>
            <strong>${!heard?"답 확인":win?retry?"다시 맞힘":"맞힘":"헷갈림"}</strong>
          </li>`).join("")}</ul>${notice}
          ${canRetry?action("retry",missed.length+"쌍만 다시 듣기","button primary"):""}
          <div class="sound-actions">${next}${finish}</div>
          ${!alternate?action("other","다른 목소리로 같은 "+deck.length+"쌍","text-link"):""}
        </div>`;
        if(firstDaily && heard.length){
          const feedback=note();
          const day=game.summary(daily.day,answers);
          actions.saveSoundDay(owner,day).then(result=>{
            saved=!!result?.ok;
            if(closed && saved)return refresh();
            if(!feedback.isConnected)return;
            feedback.textContent=saved?"다시 풀어도 첫 기록은 그대로예요.":"오늘의 첫 기록을 저장하지 못했어요.";
            if(saved && nextReview){
              const row=find(`[data-sound-compare="${answers.indexOf(nextReview)}"]`).closest("li");
              row.querySelector("strong").insertAdjacentHTML("beforeend","<small>내일 먼저</small>");
            }
          });
        }
        body.querySelectorAll("[data-sound-compare]").forEach((b,i)=>{
          const {pair}=answers[i];
          const voice=!!(daily?.review && pair===daily.first)!==alternate;
          b.onclick=()=>playBoth(b,b.querySelectorAll("b"),pair.terms,voice);
        });
        if(missed.length && !retry)on("retry",()=>quiz(missed,alternate,previous,true));
        if(!alternate)on("other",()=>quiz(mix(deck),true,previous,retry));
        on("more",()=>quiz(deal(null,previous)));
        on("return",daily?()=>dialog.close():guide);
        reset();
      }
      round();
    }
    dialog.querySelector("[data-sound-close]").onclick=()=>dialog.close();
    dialog.addEventListener("close",()=>{
      closed=true;
      audio.stop();
      dialog.remove();
      if(saved)refresh();
      else if(origin.isConnected)origin.focus({preventScroll:true});
    },{once:true});
    window.hangulAudio?.stop();
    window.speechSynthesis?.cancel();
    app.append(dialog);
    dialog.showModal();
    if(daily){
      const deck=deal(daily.first,daily.skip);
      quiz(deck,false,deck,false,!daily.done);
    }else guide();
  }
  function invite(vm,icon,esc){
    const game=forLanguage(vm.studyLang);
    if(!game)return "";
    const session=game.daily(vm.profile[game.slot],vm.today);
    const language=!session.done && !session.review?` lang="${game.lang}"`:"";
    return `<button type="button" class="mini-invite" data-daily-sound="${game.lang}" aria-haspopup="dialog">
      <svg viewBox="0 0 52 52" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M7 32V23C7 1 45 1 45 23V32" stroke="#453b32" stroke-width="8"/>
        <path d="M7 31V23C7 1 45 1 45 23V31" stroke="#7fb69c" stroke-width="4"/>
        <g stroke="#453b32" stroke-width="2.3" fill="#179278">
          <rect x="4" y="25" width="12" height="18" rx="5"/><rect x="36" y="25" width="12" height="18" rx="5"/>
          <rect x="11" y="23" width="8" height="22" rx="3.5" fill="#ffb556"/><rect x="33" y="23" width="8" height="22" rx="3.5" fill="#ffb556"/>
        </g>
        <path d="M14 27V34M36 27V34" stroke="#ffe4ad" stroke-width="2"/>
        <path d="M23 31V37M26 28V40M29 32V36" stroke="#e18023" stroke-width="1.7"/>
      </svg><span>소리 맞히기</span><small${language}>${esc(session.text)}</small>${icon("chevron")}</button>`;
  }
  window.SoundGuide=Object.freeze({open,invite});
})();
