// Each picture is also a keyboard target. Keep first attempts separate from practice.
(() => {
  "use strict";
  const {cards,order}=window.PostcardDeck;
  const names={ko:"한글",en:"영어",ja:"일본어"};
  const positions=["왼쪽 위","오른쪽 위","왼쪽 아래","오른쪽 아래"];
  const daily=day=>Math.floor(Date.parse(day+"T00:00:00Z")/86400000) % cards.length;
  const collection=(p,lang)=>p.postcards?.[lang] || {};
  const size=(p,lang)=>Object.keys(collection(p,lang)).length;
  const cardClass=i=>`postal-art sheet-${Math.floor(i/4)} scene-${i} print-${i%4}`;
  let session=null;
  // A recall prompt is separate from the new postcard. A missed picture
  // stays on the list even if the learner immediately replays the scene.
  function dueCards(p,lang,day){
    return Object.entries(p.postcardRecall?.[lang] || {}).filter(([,date])=>date<day)
      .map(([id,due])=>({index:Math.floor(id/4),spot:id%4,due}))
      .sort((a,b)=>a.due.localeCompare(b.due) || a.index-b.index || a.spot-b.spot);
  }
  function reviewInvite(vm,icon){
    const due=dueCards(vm.profile,vm.studyLang,vm.today).slice(0,3);
    if(!due.length)return "";
    const yesterday=Date.parse(vm.today)-86400000;
    const title=due.every(row=>Date.parse(row.due)===yesterday)?"어제 놓친 그림 찾기":"놓친 그림 다시 찾기";
    return `<button type="button" class="postal-return" data-post-review aria-haspopup="dialog">
      <span class="buddy buddy-listen" aria-hidden="true"></span><span>${title}<small>낱말 ${due.length}개를 듣고 찾아요.</small></span>
      ${icon("chevron")}</button>`;
  }
  // Every object changes position, not just the correct answer.
  const swaps=[[1,0,3,2],[1,2,3,0],[1,3,0,2],[2,0,3,1],[2,3,0,1],[2,3,1,0],[3,0,1,2],[3,2,0,1],[3,2,1,0]];
  function rearrange(){
    return swaps[Math.floor(Math.random()*swaps.length)];
  }

  function invite(vm,esc,shelf){
    const {profile:p,studyLang:lang,today}=vm, i=daily(today);
    const done=collection(p,lang)[i]===today;
    const label=done?`모은 엽서 ${size(p,lang)}/${cards.length}장`:shelf?"그림 3개 찾기":cards[i].title+" · 3개 찾기";
    return `<button type="button" class="${shelf?"mini-invite":"journal-postcard"}" data-postcard aria-haspopup="dialog">
      <i class="${cardClass(i)}" aria-hidden="true">${done?'<span class="postal-seal">완료</span>':""}</i><span>${shelf?(done?"엽서 다시 보기":"오늘의 엽서"):(done?"오늘 엽서 다시 보기":"오늘의 엽서 열기")}</span><small>${esc(label)}</small>
    </button>`;
  }
  function journal(vm,icon,esc){
    const book=collection(vm.profile,vm.studyLang);
    const recent=Object.keys(book).sort((a,b)=>book[b].localeCompare(book[a]));
    if(!recent.length)return "";
    const i=Number(recent[0]);
    return `<button type="button" class="album-record" data-postcard data-open-album aria-haspopup="dialog">
      <i class="${cardClass(i)}" aria-hidden="true"></i><span>모은 엽서 ${recent.length} / ${cards.length}장
      <small>${esc(names[vm.studyLang])} · ${esc(cards[i].title)}</small></span>${icon("chevron")}</button>`;
  }
  function dispose(){session?.end(false);}
  function open(trigger,vm,actions,{icon,esc}){
    if(session || !trigger.isConnected)return;
    const p=vm.profile, lang=vm.studyLang, opened=actions.today();
    const level=window.GradedVocab.levelFor(p,lang);
    const young=lang==="ko" && level===0, speakFirst=young && p.gradedVocab?.readAloud!==false;
    const dialog=document.createElement("dialog");
    dialog.className="mini-dialog postcards";
    dialog.setAttribute("aria-labelledby","postal-title");
    dialog.innerHTML=`<header class="mini-bar">
      <strong id="postal-title">${names[lang]} 엽서</strong>
      <button type="button" data-album aria-expanded="false" aria-controls="postcard-album"></button>
      <button type="button" data-exit aria-label="닫기">${icon("close")}</button></header>
      <div class="mini-content" id="postcard-album" hidden></div>
      <div class="mini-content" id="postcard-turn"></div>`;
    const album=dialog.querySelector("#postcard-album"), toggle=dialog.querySelector("[data-album]");
    const body=dialog.querySelector("#postcard-turn");
    const attempts=new Map();
    let index, queue, first, pos, practice, answer, wrong, hinted, solved, help;
    const fromReview=trigger.hasAttribute("data-post-review");
    let reviewing=false, recalls=[], choice=null, layout, reading=false;
    let challenge=level>=2, updating=false, changed=false, closed=false, saveFailed=false, lastCard=false;
    const missed=new Set(), fixed=new Set(), aided=new Set();
    const stop=()=>window.WordSounds.stop();
    const current=()=>cards[index].items[queue[pos]];
    function end(restore=true){
      if(active!==session)return;
      session=null;
      closed=restore;
      stop();
      dialog.close();
      dialog.remove();
      if(!restore)return;
      if(changed || opened!==actions.today())actions.refreshMini();
      const target=(fromReview && document.querySelector("[data-post-review]")) || document.querySelector("[data-postcard]") || document.querySelector("#main");
      target?.focus({preventScroll:true});
    }
    const active=session={end};
    function speak(item,btn,onFailure){
      const source=window.PostcardAudio?.clip(lang,item);
      stop();
      dialog.querySelectorAll("[data-speaking]").forEach(b=>b.removeAttribute("data-speaking"));
      const reset=()=>btn?.removeAttribute("data-speaking");
      const status=body.querySelector("[data-voice-status]");
      if(status)status.textContent="";
      window.WordSounds.play(actions,{lang,...item[lang]},{source,
        started(){btn?.setAttribute("data-speaking","");},ended:reset,
        failed(){
          reset();
          onFailure?.();
          const note=body.querySelector("[data-voice-status]");
          if(note)note.textContent="소리가 나지 않아요. 글자를 보고 찾아도 돼요.";
        }
      });
    }
    function soundButton(item,attrs="data-say"){
      return `<button type="button" ${attrs} class="postal-sound" aria-label="${esc(item[lang].term)} 발음 듣기">${icon("sound")}</button>`;
    }
    function word(item,withGloss=false){
      const {term,reading}=item[lang];
      const hint=lang==="ja" && reading!==term?`<small lang="ja">${esc(reading)}</small>`:"";
      return `<b lang="${lang}">${esc(term)}</b>${hint}${withGloss && lang!=="ko"?`<span>${esc(item.ko.term)}</span>`:""}`;
    }
    function target(item,reveal){
      if(lang!=="en")return word(item,reveal);
      const variant=window.Spelling.ipa(item.en.term,"en");
      return `<span class="post-term">${word(item,false)}${variant}</span>${reveal?`<span>${esc(item.ko.term)}</span>`:""}`;
    }
    function example(item){
      if(young || !solved)return "";
      const clue=`<p lang="${lang}" class="postal-example">${esc(item[lang].hint)}</p>`;
      if(lang==="ko")return clue;
      return `${clue}<details class="post-meaning">
        <summary>우리말 단서 보기</summary><p>${esc(item.ko.hint)}</p>
      </details>`;
    }
    function showAlbum(on){
      stop();
      album.hidden=!on;
      body.hidden=on;
      toggle.setAttribute("aria-expanded",String(on));
      toggle.textContent=on?(index===undefined?"오늘의 엽서":"돌아가기"):`모은 엽서 ${size(p,lang)}/${cards.length}`;
      if(!on)return;
      const book=collection(p,lang), today=daily(actions.today());
      album.innerHTML=`<h2 tabindex="-1">모은 엽서 ${size(p,lang)} / ${cards.length}</h2>
        <p>엽서 한 장에서 세 개를 찾으면 도장이 찍혀요.</p>
        <div class="postal-grid">${cards.map(({title},i)=>`<button type="button" data-scene="${i}">
          <i class="${cardClass(i)}" aria-hidden="true">${book[i]?icon("check"):""}</i>
          <b>${esc(title)}</b><small>${i===today?"오늘 · ":""}${book[i]?book[i].slice(5).replace("-","/")+" 완료":"찾아보기"}</small>
        </button>`).join("")}</div>`;
      album.scrollTop=0;
      album.querySelector("h2").focus({preventScroll:true});
    }
    function start(i,retry=false){
      reviewing=false;
      showAlbum(false);
      index=i;
      const day=actions.today();
      practice=retry;
      saveFailed=false;
      if(retry){
        queue=first.filter(id=>missed.has(id));
      }else{
        const key=day+"/"+i, attempt=attempts.get(key) || 0;
        attempts.set(key,attempt+1);
        first=queue=order(i,day,lang,attempt);
        missed.clear();
        aided.clear();
        fixed.clear();
      }
      pos=0;
      ask();
    }
    function ask(){
      stop();
      wrong=null;
      hinted=false;
      solved=false;
      answer=queue[pos];
      help=false;
      showQuestion("start");
    }
    function showQuestion(state){
      const item=current(), card=cards[index], sentence=challenge && !hinted && !solved;
      const guide=sentence?"문장을 읽고 그림에서 찾아요.":young?"이 낱말을 그림에서 찾아요.":"그림에서 이 단어를 찾아요.";
      const count=pos+Number(solved);
      const feedback=wrong!==null?card.items[wrong]:null;
      const head=sentence?`<h2 lang="${lang}" class="postal-clue">${esc(item[lang].hint)}</h2>`:
        `<h2 class="postal-target">${target(item,solved)}${soundButton(item)}</h2>`;
      const onBoard=card.items.map((entry,id)=>{
        const hit=solved && id===answer, miss=id===wrong;
        return `<button class="post-spot${hit?" found":miss?" missed":""}" type="button" data-spot="${id}"
          aria-label="${positions[id]}, ${esc(entry.ko.term)}" ${solved?"disabled":""}>
          ${help?`<span>${esc(entry.ko.term)}</span>`:""}
          ${hit || miss?icon(hit?"check":"close"):""}</button>`;
      }).join("");
      const status=solved?`<span class="postal-right">${icon("check")} ${practice?"다시 찾았어요":missed.has(answer)?"이번엔 찾았어요":"찾았어요!"}</span>`:
        feedback?`<span class="postal-wrong">${word(feedback,true)}</span> · 다른 그림을 찾아봐요.`:guide;
      const pose=solved?"cheer":feedback?"look":sentence?"read":young?"listen":"wave";
      const done=count===queue.length;
      const next=done?(practice?"복습 결과 보기":"도장 받기"):"다음 낱말";
      const easier=sentence?'<button type="button" data-hint>낱말 힌트</button>':"";
      body.innerHTML=`<div class="postal-line"><b>${practice?"다시 찾기":esc(card.title)}</b>
        <span>${pos+1} / ${queue.length}</span>
        <span class="postal-marks" role="img" aria-label="${queue.length}개 중 ${count}개 찾음">${queue.map((_,k)=>k<count?icon("check"):"<i></i>").join("")}</span>
      </div>
      <div class="postal-question" tabindex="-1">
        <span class="buddy buddy-${pose}" aria-hidden="true"></span>${head}
      </div>
      <p class="postal-feedback" role="status">${status}</p>
      <div role="group" aria-label="${esc(card.title)} 그림" class="postal-board ${cardClass(index)}${help?" text-mode":""}">${onBoard}</div>
      <div class="postal-actions">${solved?
        `<button type="button" class="button primary" data-next>${next} ${icon("arrow")}</button>`:
        `${easier}<button type="button" data-help>${help?"그림으로 보기":"글자로 보기"}</button>
          ${!young && !practice?`<button type="button" data-mode>${challenge?"낱말로 풀기":"문장으로 풀기"}</button>`:""}`}
      </div>
      ${example(item)}
      <p class="postal-audio"><span data-voice-status role="status"></span>AI 합성 음성</p>`;
      const autoFocus=state==="wrong"?`[data-spot="${wrong}"]`:solved?"[data-next]":".postal-question";
      body.querySelector(autoFocus).focus({preventScroll:true});
      if(state!=="wrong")body.scrollTop=0;
      if((speakFirst && state==="start") || state==="hint" || (solved && challenge))speak(item,body.querySelector("[data-say]"));
    }
    function pick(id){
      if(solved || updating || !Number.isInteger(id) || !cards[index].items[id])return;
      stop();
      if(id!==answer){
        if(!practice)missed.add(answer);
        wrong=id;
        showQuestion("wrong");
        return;
      }
      if(practice)fixed.add(answer);
      solved=true;
      wrong=null;
      showQuestion("right");
    }
    function nextScene(){
      const saved=collection(p,lang);
      for(let n=1;n<cards.length;n++){
        const i=(index+n)%cards.length;
        if(!saved[i])return i;
      }
      return (index+1)%cards.length;
    }
    async function finish(){
      if(updating)return;
      stop();
      if(!practice){
        updating=true;
        toggle.disabled=true;
        const next=body.querySelector("[data-next],[data-save]");
        if(next){next.disabled=true;next.textContent="저장 중…";}
        const before=size(p,lang);
        try{
          const result=await actions.finishMini(p,"postcard",{lang,index,day:actions.today(),misses:[...missed]});
          saveFailed=!result?.ok;
        }catch{saveFailed=true;}
        changed=changed || !saveFailed;
        lastCard=before<cards.length && size(p,lang)===cards.length;
        updating=false;
        toggle.disabled=false;
        if(session!==active){
          if(closed && !session && trigger.isConnected)actions.refreshMini();
          return;
        }
        showAlbum(false);
      }
      result();
    }
    function result(){
      const card=cards[index], firstHits=first.length-missed.size;
      const title=saveFailed?"세 개를 찾았어요":practice?"다시 찾기 완료":lastCard?"엽서 12장 완성!":"도장을 받았어요!";
      const list=first.map(id=>{
        const item=card.items[id];
        const record=fixed.has(id)?"다시 찾음":aided.has(id)?"힌트 사용":missed.has(id)?"다시 볼 낱말":"한 번에";
        return `<li><div>${word(item,true)}</div><small>${record}</small>${soundButton(item,`data-row="${id}"`)}</li>`;
      }).join("");
      const next=nextScene();
      body.innerHTML=`<div class="postal-result"><div>
          <h2 tabindex="-1">${title}</h2><p>첫 도전에 ${firstHits}개를 찾았어요.</p>
          ${missed.size && !saveFailed?'<p class="postal-tomorrow">내일은 그림 자리가 바뀌어요. 듣고 찾아봐요.</p>':""}</div>
          <span class="buddy buddy-mail" aria-hidden="true"></span></div>
        ${saveFailed?'<p class="postal-fail" role="alert">도장이 저장되지 않았어요. <button type="button" data-save>다시 저장</button></p>':
          `<button class="postal-stamp" type="button" data-view-album aria-label="${esc(card.title)} 엽서 보관함 열기">
            <i class="${cardClass(index)}" aria-hidden="true"></i>
            <span><b>${esc(card.title)}</b><small>모은 엽서 보기 ${icon("chevron")}</small></span>
            <span class="postal-seal" aria-hidden="true">완료</span></button>`}
        <ul class="postal-list">${list}</ul>
        <p class="postal-audio"><span data-voice-status role="status"></span>AI 합성 음성</p>
        <div class="postal-more">
        ${!saveFailed && !practice && missed.size?`<button type="button" class="button primary" data-retry>헷갈린 ${missed.size}개만 다시 찾기</button>`:""}
        ${!saveFailed?`<button type="button" class="button ${!practice && missed.size?"secondary":"primary"}" data-scene="${next}">다음 엽서 · ${esc(cards[next].title)} ${icon("arrow")}</button>`:""}
        <button type="button" data-again>다른 순서로 한 번 더</button>
        <button type="button" data-exit>여기서 마치기</button>
        </div>`;
      body.scrollTop=0;
      body.querySelector("h2").focus({preventScroll:true});
    }
    function begin(){
      if(trigger.hasAttribute("data-open-album"))return showAlbum(true);
      if(fromReview){
        recalls=dueCards(p,lang,actions.today()).slice(0,3);
        if(recalls.length){
          reviewing=true;
          pos=0;
          showAlbum(false);
          return nextReview();
        }
      }
      start(daily(actions.today()));
    }
    function nextReview(){
      const r=recalls[pos];
      index=r.index;
      answer=r.spot;
      choice=null;
      reading=false;
      layout=rearrange();
      saveFailed=false;
      reviewQuestion();
      if(p.gradedVocab?.readAloud!==false)listenReview();
    }
    const reviewItem=()=>cards[index].items[answer];
    function listenReview(){
      const replay=body.querySelector("[data-listen-review]");
      speak(reviewItem(),replay,()=>{
        if(!reviewing || choice!==null || !replay.isConnected)return;
        reading=true;
        reviewQuestion();
      });
    }
    function reviewQuestion(){
      const item=reviewItem(), judged=choice!==null, win=answer===choice;
      const pose=judged?(win?"cheer":"look"):"listen";
      const message=judged?(win?"다른 자리에서도 찾았어요!":"이 낱말은 내일 다시 들어요."):
        reading?"낱말에 맞는 그림을 찾아요.":"소리를 듣고 그림을 골라요.";
      const caption=judged || reading?target(item,judged):"어떤 그림일까요?";
      const tiles=layout.map((id,i)=>{
        const yes=judged && id===answer, no=judged && id===choice && !win;
        const label=positions[i]+", "+cards[index].items[id].ko.term;
        return `<button class="post-spot${yes?" found":no?" missed":""}" data-tile="${id}" type="button"
          aria-label="${esc(label)}" ${judged?"disabled":""}>
          <i class="post-frame scene-${index} crop-${id}" aria-hidden="true"><i class="${cardClass(index)}"></i></i>
          ${yes || no?icon(yes?"check":"close"):""}</button>`;
      }).join("");
      const again=pos+1<recalls.length;
      const control=saveFailed?'<p role="alert" class="postal-fail">복습을 저장하지 못했어요. <button type="button" data-resave>다시 저장</button></p>':
        judged?`<button type="button" class="button primary" ${again?"data-review-next":`data-scene="${daily(actions.today())}"`}>${again?"다음 낱말":"오늘의 엽서 열기"} ${icon("arrow")}</button>`:
        reading?"":'<button type="button" data-read>낱말 보기</button>';
      body.innerHTML=`<div class="postal-line"><b>지난 엽서 다시 듣기</b><span>${pos+1} / ${recalls.length}</span></div>
        <div class="postal-question" tabindex="-1"><span class="buddy buddy-${pose}" aria-hidden="true"></span>
          <h2 class="postal-target">${caption}<button type="button" class="postal-sound" data-listen-review aria-label="낱말 다시 듣기">${icon("sound")}</button></h2></div>
        <p class="postal-feedback" role="status">${message}</p>
        <div class="post-pieces" role="group" aria-label="위치가 바뀐 그림">${tiles}</div>
        <div class="postal-actions">${control}<button type="button" data-exit>여기서 마치기</button></div>
        <p class="postal-audio"><span data-voice-status role="status"></span>AI 합성 음성</p>`;
      body.scrollTop=0;
      body.querySelector(".postal-question").focus({preventScroll:true});
    }
    async function judge(id){
      if(!reviewing || updating || (choice!==null && !saveFailed))return;
      stop();
      choice=id;
      updating=true;
      toggle.disabled=true;
      const {index,spot,due}=recalls[pos];
      try{
        const reply=await actions.finishMini(p,"postcardRecall",{
          lang,index,spot,due,day:actions.today(),correct:choice===spot
        });
        saveFailed=!reply?.ok;
      }catch{saveFailed=true;}
      updating=false;
      toggle.disabled=false;
      changed=changed || !saveFailed;
      if(session!==active){
        if(closed && !session && trigger.isConnected)actions.refreshMini();
        return;
      }
      reviewQuestion();
    }
    dialog.addEventListener("click",e=>{
      const btn=e.target.closest("button");
      if(!btn || btn.disabled || !dialog.contains(btn))return;
      const data=btn.dataset;
      if("exit" in data)return end();
      if(updating)return;
      if("album" in data && index===undefined)return start(daily(actions.today()));
      if("album" in data || "viewAlbum" in data)return showAlbum(album.hidden);
      if("scene" in data)return start(Number(data.scene));
      if(reviewing){
        if("listenReview" in data)return listenReview();
        if("tile" in data)return judge(Number(data.tile));
        if("resave" in data)return judge(choice);
        if("reviewNext" in data){
          stop();
          pos++;
          return nextReview();
        }
        if("read" in data){reading=true;stop();reviewQuestion();}
        return;
      }
      if("again" in data)return start(index);
      if("retry" in data)return start(index,true);
      if("save" in data)return finish();
      if("row" in data)return speak(cards[index].items[data.row],btn);
      if("say" in data)return speak(current(),btn);
      if("spot" in data)return pick(Number(data.spot));
      if("next" in data && solved){
        if(pos+1===queue.length)return finish();
        pos++;
        return ask();
      }
      stop();
      if("hint" in data || ("mode" in data && challenge)){
        if(!practice){
          if(!missed.has(answer))aided.add(answer);
          missed.add(answer);
        }
        hinted=true;
        if("mode" in data)challenge=false;
        return showQuestion("hint");
      }
      if("mode" in data){challenge=true;hinted=false;}
      if("help" in data)help=!help;
      showQuestion("change");
    });
    dialog.addEventListener("cancel",e=>{e.preventDefault();end();});
    document.body.append(dialog);
    dialog.showModal();
    if(lang==="ko" && !window.youngClips){
      body.innerHTML='<p role="status">그림과 소리를 불러오고 있어요.</p>';
      toggle.disabled=true;
      window.GradedVocab.loadLevel("ko",0).catch(()=>{}).then(()=>{
        if(session!==active)return;
        toggle.disabled=false;
        begin();
      });
    }else begin();
  }
  window.addEventListener("pagehide",dispose);
  window.Postcards=Object.freeze({invite,journal,reviewInvite,open,dispose});
})();
