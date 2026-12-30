// A short listening round. Heard, read and retried answers are deliberately separate.
(() => {
  "use strict";
  const deck=window.ListeningDeck, vocab=window.GradedVocab;
  const names={ko:"한글",en:"영어",ja:"일본어"};
  const keyOf=trigger=>trigger.dataset.listenStart==="guide"?"shelf":trigger.dataset.listenStart;
  const amount=(p,lang,level,day,phrase)=>deck.pending(p,lang,level,phrase,day).length;
  const showMeaning=e=>e.band?.startsWith("ko") && Number(e.band.slice(2))>=7 && e.gloss?e.gloss:e.meaning;
  const voicePath=id=>window.portablePhraseSounds?.[id] || new URL("listen/"+id+".mp3",location.href).href;
  function orderPath(path){
    const key=path.slice(path.lastIndexOf("/")+1);
    return window.portablePhraseSounds?.[key] || window.portableWordSounds?.[key] ||
      new URL(path+".mp3",location.href).href;
  }
  function journal(vm,icon,esc){
    const {profile:p,studyLang:lang,today}=vm, level=vocab.levelFor(p,lang);
    const young=lang==="ko" && !level;
    const rows=deck.recent(p,lang,level,today);
    const courses=rows.length;
    for(const row of window.DrinkCounter?.recent(p,lang) || [])rows.push({...row,kind:"counter"});
    const game=window.SoundPairs?.forLanguage(lang);
    const pair=game && p[game.slot];
    if(pair){
      const hits=pair.checks.filter(([,v])=>v==="hit").length;
      const read=pair.checks.filter(([,v])=>v==="shown").length;
      rows.push({kind:"pairs",day:pair.day,hits,heard:pair.checks.length-read,read});
    }
    if(!rows.length)return "";
    const titles={words:young?"듣고 그림 찾기":"듣고 뜻 찾기",pieces:"한 문장씩",story:"내용 맞히기",pairs:"소리 맞히기"};
    const help={words:young?"그림 힌트":"글로",story:"대본 연습",pairs:"답 확인"};
    const heading=courses?esc(vocab.labels[lang][level])+" · 활동별 최근 기록":"활동별 최근 기록";
    const entries=rows.sort((a,b)=>b.day.localeCompare(a.day)).map(row=>{
      const {kind,day,hits,heard,read,stage}=row;
      const showDay=day===today?"오늘":day.slice(0,4)===today.slice(0,4)?day.slice(5).replace("-","/"):day.replaceAll("-",".");
      const title=kind==="counter"?"귤 카페 · "+row.title:titles[kind];
      const score=heard?heard+"개 듣고 "+hits+"개 정답":"";
      const assisted=read?(help[kind] || "글로")+" "+read+"개":"";
      const attr=kind==="pairs"?`data-daily-sound="${lang}"`:
        `data-listen-start="${kind}"`+(kind==="counter"?` data-stage="${stage}"`:"");
      return `<li><button type="button" ${attr} aria-haspopup="dialog">
        <span><b>${esc(title)}</b><small>${[score,assisted].filter(Boolean).join(" · ")}</small></span>
        <time datetime="${esc(day)}">${esc(showDay)}</time>${icon("chevron")}</button></li>`;
    });
    return `<section class="sound-record"><header><span class="buddy buddy-listen" aria-hidden="true"></span>
      <h2>${names[lang]} 듣기<small>${heading}</small></h2>
      <button type="button" data-listen-start="shelf" aria-haspopup="dialog">듣고 풀기 ${icon("arrow")}</button></header>
      <ul>${entries.join("")}</ul></section>`;
  }
  function invite(vm,icon,esc,where,cardLevel=null){
    const {profile:p,studyLang:lang,today}=vm, level=vocab.levelFor(p,lang);
    const words=amount(p,lang,level,today,false), phrases=amount(p,lang,level,today,true);
    const checks=deck.stories(p,lang,level,today);
    const stories=checks.due.length;
    const pick=deck.picked(p,lang,level,today);
    const due=words+phrases+stories;
    const {next}=deck.episodes(p,lang,level);
    const young=lang==="ko" && !level;
    if(where==="round"){
      const batch=deck.finished(p,lang);
      if(!batch.length)return "";
      const last=deck.record(p,lang,level,false).last;
      const listened=last?.day===today && batch.every(e=>last.ids.includes(e.id));
      const title=listened?"문장으로 듣기":young?"듣고 그림 찾기":`방금 배운 ${batch.length}개 듣고 풀기`;
      return `<button type="button" class="hear-after" data-listen-start="${listened?"next":"round"}" aria-haspopup="dialog">
        <span class="buddy buddy-listen" aria-hidden="true"></span><span><b>${title}</b><span class="hear-compact">${listened?"문장 듣기":young?"듣고 그림 찾기":`${batch.length}개 듣고 풀기`}</span>
        <small>${listened?esc(next.title)+" · 3문장":young?"무슨 소리가 들릴까요?":"글자를 가리고 뜻을 찾아요"}</small></span>${icon("arrow")}</button>`;
    }
    if(where==="review"){
      const order=window.DrinkCounter?.review(p,lang,today);
      const cafe=order?`<button type="button" class="desk-line listen-due" data-listen-start="counter" data-stage="${order.stage}" aria-haspopup="dialog">
        <span class="counter-cover" aria-hidden="true"></span><b>귤 카페 · ${esc(order.title)}</b><small>${order.position?order.position+"번째부터 이어서":"바뀐 주문 듣기"}</small>${icon("chevron")}</button>`:"";
      if(!due && !pick)return cafe;
      return cafe+`<button type="button" class="desk-line listen-due" data-listen-start="review" aria-haspopup="dialog">
        ${icon(pick?"bookmark":"sound")}<b>${pick?"내가 고른 문장":"놓친 소리 다시 듣기"}</b><small>${[pick?esc(pick.title):"",words?"단어 "+words+"개":"",phrases?"문장 "+phrases+"개":"",stories?"이야기 "+stories+"개":""].filter(Boolean).join(" · ")}</small>${icon("chevron")}</button>`;
    }
    const {situations,meaningFirst}=deck.shelf(lang,level);
    const cafe=!situations || window.DrinkCounter?.review(p,lang,today);
    const suggestion=cafe?window.DrinkCounter?.recommend(p,lang,today).title || (young?"그림 · 주문 받기":"단어 · 주문 받기"):
      meaningFirst?"내용 맞히기":"상황별 문장";
    const hint=pick?"내가 고른 문장":due?"놓친 소리 "+due+"개":checks.list.some(s=>s.alternate && s.variant===2)?"달라진 내용 듣기":checks.list.some(s=>s.alternate)?"다른 질문 듣기":suggestion;
    const separate=cardLevel!==null && cardLevel!==level;
    const prefix=separate?esc(vocab.labels[lang][level])+" · ":"";
    return `<button type="button" class="mini-invite" data-listen-start="shelf" aria-haspopup="dialog">
      <i class="sleeve" aria-hidden="true"></i><span>듣고 풀기</span><small>${prefix}${hint}</small></button>`;
  }
  const draftKey=lang=>"yeolmae-sentence-v1-"+lang;
  function clearDrafts(){
    try{for(const lang of Object.keys(names))sessionStorage.removeItem(draftKey(lang));}catch{}
  }
  const quietKey="yeolmae-listening-quiet";
  function automaticOn(profile){
    if(profile?.gradedVocab?.readAloud===false)return false;
    try{return sessionStorage.getItem(quietKey)!=="1";}catch{return true;}
  }
  let current;
  function dispose(){current?.close(false);}
  function open(trigger,vm,actions,{esc,icon,levelOptions,startPictures}){
    if(current || !trigger.isConnected)return;
    const {profile:p,studyLang:lang}=vm;
    let level,label,young,guestKorean,situations,meaningFirst,meaning;
    // A quiet train ride can span several rounds. Never enable the speaker
    // in another tab or overwrite the profile's vocabulary preference here.
    let automatic=automaticOn(p);
    const started=actions.today(), start=keyOf(trigger);
    const editable=start==="shelf" && !!levelOptions;
    const account=()=>window.studyCloudLocal?.ownerKey?.() || "";
    const owner=account();
    const dialog=document.createElement("dialog");
    dialog.className="mini-dialog listening";
    dialog.setAttribute("aria-labelledby","ear-title");
    dialog.innerHTML=`<header class="mini-bar">
      <button type="button" data-ear="menu" class="ear-back" aria-label="듣기 목록으로" hidden>${icon("arrow")}</button>
      <strong id="ear-title">${names[lang]} 듣기</strong>
      <button type="button" class="ear-auto" data-ear="auto" role="switch" aria-checked="${automatic}">
        자동 재생<i aria-hidden="true"></i>
      </button>
      <span class="ear-position"></span>
      <button type="button" data-ear="exit" aria-label="듣기 닫기">${icon("close")}</button>
    </header><div class="ear-track" hidden></div>
    <section class="mini-content ear-sheet"></section><footer class="ear-actions"></footer>`;
    const q=s=>dialog.querySelector(s), all=s=>dialog.querySelectorAll(s);
    const sheet=q(".ear-sheet"), bottom=q(".ear-actions"), position=q(".ear-position");
    const trail=q(".ear-track"), back=q(".ear-back"), auto=q(".ear-auto");
    function autoplay(enabled){
      automatic=enabled;
      try{
        if(enabled)sessionStorage.removeItem(quietKey);
        else sessionStorage.setItem(quietKey,"1");
      }catch{ /* Private mode can still turn sound off for this dialog. */ }
      auto.setAttribute("aria-checked",String(enabled));
      if(story)return story.autoplay(enabled);
      if(view!=="question")return;
      if(!enabled){
        stop();
        q("[data-voice-status]").textContent="듣기를 누를 때만 소리가 나요.";
      }else if(!turn.read)listen(turn.item,q('[data-ear="play"]'));
      else q("[data-voice-status]").textContent="다음 문제부터 소리가 나요.";
    }
    const buddy=pose=>`<span class="buddy buddy-${pose}" aria-hidden="true"></span>`;
    const button=(op,text,skin="",attrs="")=>`<button type="button" data-ear="${op}" class="${skin}" ${attrs}>${text}</button>`;
    const main=(op,text,attrs="")=>button(op,text,"button primary",attrs);
    const link=(op,text,attrs="")=>button(op,text,"ear-text",attrs);
    const readingGroups=parts=>parts.map(part=>`<span class="ear-kana">${esc(part)}</span>`).join("<wbr>");
    function written(item){
      if(lang!=="ja" || !item.parts)return esc(item.display || item.term);
      const marks=deck.marksAfter(item);
      return item.parts.map((part,i)=>`<span class="ear-unit">${esc(part+marks[i])}</span>`).join("<wbr>");
    }
    function readingOf(item){
      const kana=item.kana?.slice(0,item.parts.length);
      return kana && kana.join("")!==item.term?readingGroups(kana):"";
    }
    const status=()=>`<p class="ear-note" data-voice-status role="status" aria-live="polite"></p>`;
    let view="", changed=false, closed=false, busy=false, generation=0, voice=0;
    let run, turn, showKana=false, typeMode=false;
    let voiceTimeout, pauseTimer, playlist, story;
    function useLevel(day){
      level=vocab.levelFor(p,lang);
      label=vocab.labels[lang][level];
      young=lang==="ko" && !level;
      guestKorean=lang==="ko" && level>=vocab.coreLevels.ko;
      ({situations,meaningFirst}=deck.shelf(lang,level));
      const followUp=deck.stories(p,lang,level,day);
      meaning=start==="story" || start==="shelf" && (meaningFirst || (!followUp.due.length && followUp.list.some(s=>s.alternate)
        && !amount(p,lang,level,day,false) && !amount(p,lang,level,day,true)));
    }
    useLevel(started);
    const storySlots=new Map();
    function endSequence(){
      clearTimeout(pauseTimer);
      if(!playlist)return;
      const {button,label}=playlist;
      playlist=null;
      button.setAttribute("aria-pressed","false");
      button.querySelector("b").textContent=label;
      const caption=q(".ear-caption");
      if(caption)caption.hidden=true;
    }
    function stop(){
      endSequence();
      clearTimeout(voiceTimeout);
      ++voice;
      window.WordSounds.stop();
      all("[data-speaking]").forEach(el=>el.removeAttribute("data-speaking"));
      all(".ear-pair-note:not(:empty)").forEach(el=>el.textContent="");
      sheet.removeAttribute("data-playing");
    }
    function close(restore=true){
      if(current!==session)return;
      closed=true;
      shortScreen.removeEventListener("change",placeReadingControls);
      sizes?.disconnect();
      if(jumpFrame)cancelAnimationFrame(jumpFrame);
      current=null;
      story?.close();
      stop();
      dialog.close();
      dialog.remove();
      if(!restore)return;
      if(changed || started!==actions.today())actions.refreshMini();
      const stage=start==="counter"?`[data-stage="${Number(trigger.dataset.stage)}"]`:"";
      const target=trigger.isConnected?trigger:document.querySelector(`[data-listen-start="${start}"]${stage}`) ||
        document.querySelector("[data-listen-start], .page-heading h1, #main");
      target?.focus({preventScroll:true});
    }
    const session=current={close};
    let jumpFrame=0;
    function checkJumpSoon(){
      if(jumpFrame)return;
      jumpFrame=requestAnimationFrame(()=>{jumpFrame=0;updateJump();});
    }
    const sizes=window.ResizeObserver?new ResizeObserver(checkJumpSoon):null;
    sheet.addEventListener("scroll",updateJump);
    function reset(next){
      sizes?.disconnect();
      story?.close();
      story=null;
      stop();
      generation++;
      view=next;
      back.hidden=next==="menu";
      back.setAttribute("aria-label",next==="recite"?"듣기 결과로":"듣기 목록으로");
      auto.hidden=!["menu","preview","question","story","counter"].includes(next);
      q("#ear-title").classList.toggle("ear-accessible",next==="question" || next==="preview" || next==="story" || next==="counter");
      delete sheet.dataset.order;
      sheet.classList.remove("ear-quiet");
      bottom.replaceChildren();
      trail.hidden=true;
      position.textContent="";
      sheet.dataset.screen=next;
      sheet.scrollTop=0;
    }
    function focus(sel="h2"){
      const node=q(sel);
      node?.focus({preventScroll:true});
      sheet.scrollTop=0;
    }
    const data=phrases=>deck.record(p,lang,level,phrases);

    // One unfinished three-line exercise per language, only in this tab.
    // Do not include these answers in the learner's profile or account export.
    function pausedScene(lessons){
      try{
        const key=draftKey(lang), raw=sessionStorage.getItem(key);
        if(!raw)return null;
        const saved=raw.length<=12000?JSON.parse(raw):null;
        if(!saved || saved.profile!==p.id || saved.owner!==account() || saved.day!==actions.today()){
          sessionStorage.removeItem(key);
          return null;
        }
        if(saved.level!==level)return null;
        const lesson=Number.isInteger(saved.scene) && lessons.list[saved.scene];
        const draft=saved.serial===(data(true).serial || 0) && deck.interrupted(lesson,saved);
        if(!draft)sessionStorage.removeItem(key);
        return draft || null;
      }catch{return null;}
    }
    function saveScene(){
      if(run?.mode!=="scene" || run.retry || closed || owner!==account() || run.day!==actions.today())return;
      const key=draftKey(lang);
      try{
        if(run.first.length===run.items.length || (!run.first.length && !turn.picked.length && !turn.text && !turn.read)){
          const old=sessionStorage.getItem(key);
          if(old && old.length<=12000){
            const s=JSON.parse(old);
            if(s?.level===level && s.scene===run.scene)sessionStorage.removeItem(key);
          }
          return;
        }
        const rows=run.items.slice(0,run.pos+1).map((item,i)=>{
          const row=run.first[i], order=run.orders.get(item.id), words=item.parts.concat(item.extra);
          const bank=order.map(part=>words.indexOf(part)), source=JSON.stringify([item.parts,item.extra]);
          if(row)return {source,bank,picked:row.selection.map(part=>order.indexOf(part)),typing:!!row.typed,
            read:row.answer==="read",text:row.typed};
          const {picked,insert,read,text}=turn;
          return {source,bank,picked,insert,read,text,typing:typeMode};
        });
        sessionStorage.setItem(key,JSON.stringify({owner,profile:p.id,level,day:run.day,serial:run.serial,
          scene:run.scene,feedback:view==="feedback",rows,kana:showKana}));
      }catch{ /* Playback and checking still work when session storage is unavailable. */ }
    }
    function resumeLine(draft){
      if(!draft)return "";
      const line=["첫","두 번째","세 번째"][draft.pos];
      return lessonLine("resume",line+(draft.feedback?" 문장 풀이 다시 보기":" 문장 이어 듣기"),
        esc(draft.scene.title)+" · 이 탭에서만","",cover(draft.scene));
    }
    function resumeScene(){
      const paused=pausedScene(deck.episodes(p,lang,level));
      if(!paused)return menu();
      begin(paused.scene.lines,{phrases:true,mode:"scene"});
      Object.assign(run,{scene:paused.scene.scene,pos:paused.pos,first:paused.first,orders:paused.orders});
      typeMode=paused.typing;
      showKana=paused.kana;
      ask(paused);
    }
    function lessonLine(action,heading,sub,attr="",art=""){
      return `<button type="button" class="ear-line" data-ear="${action}" ${attr}>${art}
        <span><b>${heading}</b><small>${sub}</small></span>${icon("chevron")}</button>`;
    }
    function cover(s){
      return `<span aria-hidden="true" class="ear-illus ${s.cover}"><i>${s.scene+1}</i>${s.count===3?icon("check"):""}</span>`;
    }
    function pictureLine(){
      if(!editable || situations || !startPictures)return "";
      const m=window.PictureCards.model(p,lang);
      const playing=m.round && m.round.phase!=="done";
      const ready=m.riddleCount && !m.returning;
      const title=playing?"그림 한 판 이어서":ready?"그림 수수께끼 "+m.riddleCount+"개":"그림 한 판";
      const sub=playing?"세 낱말을 마치면 수수께끼가 나와요":ready?"설명을 듣고 아는 그림을 찾아요":
        m.dueInPreview?"그림 세 장으로 다시 떠올려요":"세 낱말을 배우고 수수께끼를 풀어요";
      return lessonLine("pictures",title,sub,"",'<i class="riddle-guide" aria-hidden="true"></i>');
    }
    function menu(){
      reset("menu");
      run=null;
      turn=null;
      const day=actions.today(), lessons=deck.episodes(p,lang,level);
      const stories=deck.stories(p,lang,level,day), pending=stories.due.length;
      const readout=data(true), words=data(false);
      const wp=amount(p,lang,level,day,false), sp=amount(p,lang,level,day,true);
      const delayed=[words,readout].flatMap(s=>Object.values(s.pending || {})).filter(t=>t===day).length;
      const wrecent=words.last, size=vocab.batchSize(p,lang);
      const pick=deck.picked(p,lang,level,day);
      const saved=pick?lessonLine("picked","내가 고른 문장",esc(pick.title),"",icon("bookmark")):"";
      const due=wp || sp || pending?`<section class="ear-missed"><h3>놓친 소리부터</h3>
        ${wp?lessonLine("word-review","단어 "+Math.min(wp,size)+"개","어제까지 어려웠던 단어"):""}
        ${sp?lessonLine("scene-review","문장 "+Math.min(sp,3)+"개","헷갈린 부분 다시 듣기"):""}
        ${pending?lessonLine("story-due","이야기 "+pending+"개",esc(stories.due[0].title)):""}</section>`:"";
      const counter=window.DrinkCounter?.recommend(p,lang,day);
      const cafe=counter?lessonLine("counter","귤 카페에서 주문 받기",counter.title || "손님 말을 듣고 음료를 골라요","",
        '<span aria-hidden="true" class="counter-cover"></span>'):"";
      const ongoingOrder=window.DrinkCounter?.review(p,lang,day);
      const wordTitle=young?"듣고 그림 찾기":"듣고 뜻 찾기";
      const wordHelp=wrecent?`지난번 ${wrecent.hits} / ${wrecent.heard}개 정답 · ${young?"다른 그림":"다른 단어"} 듣기`:
        young?"그림 세 장으로 시작해요":"단어를 먼저 볼 수 있어요";
      const renderStory=s=>{
        const heard=s.attempt?.pick===0;
        const desc=s.helped?"오늘은 대본으로 연습":s.alternate?(s.variant===2?"달라진 내용 듣기":"다른 질문으로 듣기"):heard?"내용을 맞혔어요":s.due?"다시 들어 봐요":s.attempt?"내일 한 번 더":
          young?"듣고 그림을 골라요":stories.next===s?"세 문장 듣고 한 문제":"이야기 하나";
        return lessonLine("story",esc(s.title),desc,`data-scene="${s.scene}"`,cover({...s,count:heard?3:0}));
      };
      const renderScene=s=>{
        const marks=s.lines.map(line=>`<i class="${readout.solved?.includes(line.id)?"earned":""}"></i>`).join("");
        const next=s===lessons.next && s.count<3;
        const bits=cover(s);
        const sub=(s.count===3?"세 문장 완료":s.count?`${s.count}문장 성공`:next?"여기부터 들어요":"문장 3개");
        return lessonLine("scene",esc(s.title),`<span aria-hidden="true" class="ear-dots">${marks}</span>${sub}`,`data-scene="${s.scene}"`,bits);
      };
      const progress=meaning?stories.list.filter(s=>s.attempt?.pick===0).length:readout.solved?.length || 0;
      const format=(id,text)=>button("format",text,"",`data-mode="${id}" aria-pressed="${meaning===(id==="story")}"`);
      const vocabLine=lessonLine("words",wordTitle,wordHelp,"",icon("sound"));
      const picker=editable?`<label class="ear-level"><select aria-label="듣기와 어휘 단계">
        ${levelOptions(lang,level)}</select>${icon("chevron")}</label>`:`<p>${esc(label)}</p>`;
      sheet.innerHTML=`<div class="ear-hello">${buddy("listen")}
        <div>${picker}<h2 tabindex="-1">${situations?"어떤 상황을 들을까요?":"어떤 소리를 들을까요?"}</h2></div></div>
        ${resumeLine(pausedScene(lessons))}${saved}${due}${!situations || ongoingOrder?cafe:""}${situations?"":vocabLine}${pictureLine()}
        <section class="ear-story"><h3>상황 듣기 <small>${progress} / ${meaning?"3개":"9문장"}</small></h3>
        <div class="ear-format" role="group" aria-label="듣기 방법">
          ${meaningFirst?format("story","내용 맞히기")+format("pieces","한 문장씩"):format("pieces","한 문장씩")+format("story","내용 맞히기")}
        </div>
        ${meaning?stories.list.map(renderStory).join(""):lessons.list.map(renderScene).join("")}</section>
        ${situations?vocabLine:""}${situations && !ongoingOrder?cafe:""}
        ${delayed?`<p class="ear-tomorrow">오늘 놓친 ${delayed}개는 내일 다시 나와요.</p>`:""}
        <p class="ear-credits">합성 음성 · 소리를 못 들을 때는 글로 풀 수 있어요.</p>`;
      focus();
    }
    function openCounter(stage){
      reset("counter");
      run=null;
      async function save(data){
        busy=true;
        try{
          const result=await actions.finishMini(p,"counter",data);
          if(result?.ok)changed=true;
          if(changed && closed && !current && trigger.isConnected)actions.refreshMini();
          return result;
        }finally{busy=false;}
      }
      story=window.DrinkCounter.mount({p,lang,icon,esc,sheet,bottom,position,button,main,link,focus,
        stop,listen,status,readingGroups,autoplay:()=>automatic,save,today:actions.today,buddy,stage});
    }
    async function beginStory(index){
      const day=actions.today(), selected=deck.stories(p,lang,level,day).list[index];
      if(!selected)return menu();
      meaning=true;
      run=null;
      turn=null;
      reset("loading");
      const ticket=generation;
      if(young && !window.youngPictures){
        sheet.innerHTML=`<h2 tabindex="-1">그림을 불러오고 있어요.</h2>`;
        focus();
        try{await vocab.loadLevel(lang,level,p);}catch{ /* show an explicit retry below */ }
        if(closed || ticket!==generation)return;
      }
      if(young && selected.question.choices.some(t=>!window.youngPictures?.[t])){
        sheet.innerHTML=`<h2 tabindex="-1">그림을 불러오지 못했어요.</h2>`;
        bottom.innerHTML=main("story","그림 다시 열기",`data-scene="${index}"`)+link("menu","듣기 목록");
        return focus();
      }
      reset("story");
      async function save(pick){
        if(day!==actions.today())return "date";
        if(selected.attempt?.day===day)return "practice";
        if(selected.helped)return "assisted";
        busy=true;
        try{
          const result=await actions.finishMini(p,pick===null?"story-help":"story",{
            lang,level,day,scene:index,pick,slot:order.indexOf(0),variant:selected.variant
          });
          if(result?.reason==="assisted")return "assisted";
          if(!result?.ok)return day===actions.today()?"error":"date";
          changed=true;
          if(closed && !current && trigger.isConnected)actions.refreshMini();
          return "saved";
        }finally{busy=false;}
      }
      const order=deck.shuffled([0,1,2]);
      // Don't let yesterday's button position give away an answer, even on
      // another device. Also vary the position for in-session replays.
      const avoid=[selected.hint?.slot ?? selected.attempt?.slot,storySlots.get(selected.key)];
      while(avoid.includes(order.indexOf(0)))order.push(order.shift());
      storySlots.set(selected.key,order.indexOf(0));
      story=window.MeaningGame.mount({order,
        lang,young,guestKorean,esc,icon,artwork,sheet,bottom,position,button,main,link,focus,stop,
        listen,status,buddy,readingOf,written,autoplay:()=>automatic,save,
        report(){auto.hidden=true;q("#ear-title").classList.remove("ear-accessible");},
        another:()=>beginStory(deck.stories(p,lang,level,actions.today(),index).next.scene),
        practice:()=>focusLine(selected,order)
      },selected);
    }
    function begin(items,{phrases=false,mode="words",available=[]}={}){
      if(!items.length)return menu();
      // A learner can predict 一, 二, 三 without listening. Keep the order of
      // the lesson separate from the order of the sound-only questions.
      const plan=!phrases && mode!=="focus"?items:null;
      run={items:plan?deck.recallOrder(plan):items,plan,phrases,mode,available,
        keepPlace:!!plan && (mode==="review" || mode==="round"),
        serial:data(phrases).serial || 0,day:actions.today(),
        pos:0,first:[],fixed:new Set(),retry:false,orders:new Map(),saved:false};
      turn=null;
    }
    // Practise only the clue that explains the answer. No grade, no extra
    // participation day and no changes to dictation or vocabulary scheduling.
    function focusLine(scene,order){
      const line=scene.lines[scene.question.evidence];
      const pictures=young?scene.question.choices.map((term,id)=>({term,id})):null;
      begin([pictures?pictures[0]:line],{phrases:!pictures,mode:"focus"});
      run.scene=scene.scene;
      run.utterance=line;
      run.pictures=pictures;
      run.previousPicture=order.indexOf(0);
      ask();
    }
    function beginScene(index){
      const {list,next}=deck.episodes(p,lang,level);
      const scene=index===undefined?next:list[index];
      if(!scene)return menu();
      begin(scene.lines,{phrases:true,mode:"scene"});
      run.scene=scene.scene;
      ask();
    }
    function pickedLine(){
      const item=deck.picked(p,lang,level,actions.today());
      if(!item)return menu();
      begin([item],{phrases:true,mode:"picked"});
      ask();
    }
    function sceneReview(){
      const items=deck.pending(p,lang,level,true,actions.today())
        .map(id=>deck.sentence(lang,level,id)).filter(Boolean).slice(0,3);
      if(!items.length)return menu();
      begin(items,{phrases:true,mode:"review"});
      ask();
    }
    const pictureTurn=()=>young && !run.phrases;
    function wordSound(item){
      if(!young)return null;
      return window.hangulAudio.youngClip(item.term);
    }
    function term(item){
      const ipa=lang==="en"?window.Spelling?.pronunciation(item.term,item.meaning):"";
      const reading=lang==="ja" && item.reading!==item.term?item.reading:"";
      return `<strong lang="${lang}">${esc(item.term)}</strong>${ipa?`<small lang="en">/${esc(ipa)}/</small>`:
        reading?`<small lang="ja">${esc(reading)}</small>`:""}`;
    }
    function artwork(item){
      return window.Picnic?.picture(item) || (item.picture?`<span aria-hidden="true">${esc(item.picture)}</span>`:"");
    }
    function wordMeaning(item){
      return `<span lang="${guestKorean?"en":"ko"}">${esc(showMeaning(item))}</span>`;
    }
    async function words(mode){
      const previous=run?.keepPlace?[]:run?.plan?.map(item=>item.id) || [];
      reset("loading");
      const job=generation;
      sheet.innerHTML=`<h2 tabindex="-1">단어를 불러오고 있어요.</h2>`;
      focus();
      try{
        await vocab.loadLevel(lang,level,p);
        // loadLevel already requests the full preschool audio bank. Its
        // first three recordings are embedded, even on a slow network.
      }catch{
        if(closed || job!==generation)return;
        sheet.innerHTML=`<h2 tabindex="-1">단어를 불러오지 못했어요.</h2><p>연결을 확인하고 다시 열어 주세요.</p>`;
        bottom.innerHTML=main("reload","다시 열기",`data-mode="${mode}"`)+link("menu","문장 듣기로");
        return focus();
      }
      if(closed || job!==generation)return;
      const {batch,available}=deck.wordBatch(p,lang,level,mode,actions.today(),previous);
      if(!batch.length || available.length<2){
        sheet.innerHTML=`<h2 tabindex="-1">지금은 문장부터 들어 보세요.</h2><p>풀던 단어 문제는 마친 뒤에 들을 수 있어요.</p>`;
        bottom.innerHTML=main("next-scene","문장 듣기")+link("exit","여기서 마치기");
        return focus();
      }
      begin(batch,{mode,available});
      if(["review","round"].includes(mode))return ask();
      preview();
    }
    function preview(){
      reset("preview");
      sheet.innerHTML=`<h2 tabindex="-1">먼저 들어 볼까요?</h2>
        <p class="ear-fine">${young?"그림을 눌러 봐요. 다음엔 순서가 바뀌어요.":"단어를 눌러 들어 보세요. 다음엔 순서를 바꾸고 글자를 가려요."}</p>
        <div class="ear-glance">${run.plan.map((item,i)=>`<button type="button" data-ear="sample" data-i="${i}">
        ${young?artwork(item):""}<span>${term(item)}${young?"":wordMeaning(item)}</span>${icon("sound")}</button>`).join("")}</div>${status()}`;
      bottom.innerHTML=main("ask",young?"그림 찾기 시작":"가리고 듣기 "+icon("arrow"));
      focus();
    }
    function progress(){
      trail.hidden=false;
      const index=run.pos, steps=run.items;
      position.textContent=run.mode==="focus"?"한 문장 연습":`${run.retry?"다시 ":""}${index+1} / ${steps.length}`;
      trail.setAttribute("aria-hidden","true");
      trail.innerHTML=steps.map((item,i)=>`<i class="${i<index?"complete":i===index?"now":""}"></i>`).join("");
    }
    function player(){
      return `<div class="ear-player">
        ${buddy("listen")}
        ${button("play",icon("sound")+`<span>듣기</span><i aria-hidden="true"></i>`,"ear-play")}
        ${button("slow",icon("sound")+"천천히","ear-slow")}
        </div>${status()}`;
    }
    function sequenceControl(scene){
      return `<div class="ear-sequence">
        ${cover(scene)}<div><b>${esc(scene.title)}</b>
        ${button("sequence",icon("sound")+"<b>세 문장 이어 듣기</b>","ear-text",'aria-pressed="false"')}
        </div>
        ${run.unsaved?"":link("story","내용 맞히기",`data-scene="${scene.scene}"`)}
        <p class="ear-caption" lang="${lang}" hidden></p></div>`;
    }
    function sequence(btn){
      const active=!!playlist;
      stop();
      q("[data-voice-status]").textContent="";
      if(active)return;
      const label=btn.querySelector("b").textContent;
      const caption=q(".ear-caption");
      const session=playlist={button:btn,label};
      btn.setAttribute("aria-pressed","true");
      function line(i){
        if(playlist!==session || closed || view!=="result")return;
        const item=run.first[i].item;
        btn.querySelector("b").textContent=`멈추기 · ${i+1} / ${run.first.length}`;
        caption.hidden=false;
        caption.textContent=item.display || item.term;
        listen(item,btn,false,()=>{
          if(playlist!==session)return;
          if(i+1===run.first.length)return endSequence();
          pauseTimer=setTimeout(()=>line(i+1),450);
        });
      }
      line(0);
    }
    function listen(item,btn,slow=false,advance,onError){
      if(!advance)stop();
      else ++voice;
      const id=voice;
      const live=()=>!closed && id===voice;
      const challenge=view==="question";
      const note=btn.closest(".ear-compare,.ear-coach,.ear-other")?.querySelector(".ear-pair-note") || q("[data-voice-status]");
      const part=item.isPart;
      if(part)q("[data-voice-status]")?.replaceChildren();
      if(run?.mode==="focus" && !part)item=run.utterance;
      const phrase=!!item.parts;
      let began=false;
      const message=value=>{if(note)note.textContent=value;};
      const clear=()=>{
        if(!live())return;
        clearTimeout(voiceTimeout);
        btn.removeAttribute("data-speaking");
        sheet.removeAttribute("data-playing");
        if(challenge)checkEnabled();
      };
      btn.dataset.speaking="waiting";
      message("소리 준비 중");
      voiceTimeout=setTimeout(()=>{
        if(!live())return;
        stop();
        if(onError)return onError();
        message(!challenge?"소리가 멈췄어요. 다시 눌러 주세요.":pictureTurn()?
          "소리가 멈췄어요. 그림 힌트를 눌러 봐요.":"재생이 멈췄어요. 다시 듣거나 글로 풀어 보세요.");
      },20000);
      window.WordSounds.play(actions,{...item,lang},{
        source:view==="counter" || part?orderPath(item.sound):phrase?voicePath(item.id):wordSound(item),slow,
        started(){
          if(!live())return;
          began=true;
          sheet.dataset.playing="true";
          btn.dataset.speaking="yes";
          message(slow?"천천히 듣는 중":"듣는 중");
        },
        ended(){
          if(!live())return;
          if(began && challenge)turn.heard=true;
          clear();
          message(began?"":"재생을 확인하지 못했어요. 다시 눌러 주세요.");
          if(began)advance?.();
          else if(onError)onError();
          else endSequence();
        },
        failed(){
          if(!live())return;
          clear();
          endSequence();
          if(onError)return onError();
          message(!challenge?"음량과 연결을 확인하고 다시 눌러 주세요.":pictureTurn()?
            "소리가 안 나요. 그림 힌트를 눌러 봐요.":"소리가 안 나요. 다시 누르거나 글로 풀어 보세요.");
        }
      });
    }
    function ask(paused){
      reset("question");
      const item=run.items[run.pos], previous=run.orders.get(item.id) || [];
      const order=paused?paused.current.order:run.pictures?deck.shuffled(run.pictures):
        run.phrases?deck.tiles(item,previous):deck.wordChoices(item,run.items,run.available,previous);
      if(run.pictures){
        if(order.indexOf(item)===run.previousPicture)order.push(order.shift());
        run.previousPicture=order.indexOf(item);
      }
      if(order.length<2)return menu();
      run.orders.set(item.id,order);
      turn={item,order,picked:[],text:"",heard:false,read:false,...paused?.current};
      if(paused?.feedback)return feedback(run.first[run.pos]);
      progress();
      const scene=run.mode==="focus"?"이 문장만 연습해요":run.mode==="picked"?"내가 고른 문장":run.phrases?item.title:label;
      sheet.innerHTML=`<p class="ear-topic">${esc(scene)}</p><h2 tabindex="-1"></h2>
        ${player()}<div class="ear-help" hidden></div><div class="ear-puzzle"></div>`;
      const jump=run.phrases?button("jump","","ear-jump","hidden"):"";
      bottom.innerHTML=main("check","확인","disabled")+jump+link("read",run.phrases?"소리 없이 풀기":young?icon("picture")+"그림 힌트":"글로 보기");
      if(turn.read)return read();
      puzzle();
      focus();
      if(run.first.length)saveScene();
      if(automatic)listen(item,q('[data-ear="play"]'));
      else q("[data-voice-status]").textContent="듣기를 누르면 소리가 나요.";
    }
    // With large text a bank can continue below the fixed action bar.
    // Offer a two-way jump only when there are choices beyond the fold.
    function updateJump(){
      if(closed || view!=="question")return;
      const jump=q('[data-ear="jump"]');
      if(!jump)return;
      const floor=sheet.getBoundingClientRect().bottom;
      const last=Math.max(...Array.from(all(".ear-bank button:enabled"),b=>b.getBoundingClientRect().bottom));
      const down=last>floor+1;
      jump.hidden=last+sheet.scrollTop<=floor+1;
      if(jump.hidden || jump.dataset.to===(down?"bank":"start"))return;
      jump.dataset.to=down?"bank":"start";
      jump.setAttribute("aria-label",down?"화면 아래 낱말 보기":"문장 위로 돌아가기");
      jump.innerHTML=(down?"보기":"위로")+icon("chevron");
    }
    function scrollTiles(btn,keyPress){
      const down=btn.dataset.to==="bank";
      const bank=q(".ear-bank");
      if(down && bank){
        const shift=bank.getBoundingClientRect().bottom-sheet.getBoundingClientRect().bottom;
        sheet.scrollTop+=Math.max(0,shift+8);
      }else sheet.scrollTop=0;
      if(keyPress){
        const top=sheet.getBoundingClientRect().top;
        const first=down?Array.from(all(".ear-bank button:enabled")).find(b=>b.getBoundingClientRect().top>=top-1):q("h2");
        first?.focus({preventScroll:true});
      }
      updateJump();
    }
    function checkEnabled(){
      if(view!=="question")return;
      const ready=turn.heard || turn.read;
      const answer=run.phrases && typeMode?turn.text.trim().length:turn.picked.length;
      const confirm=q('[data-ear="check"]');
      confirm.disabled=!answer || !ready;
      confirm.textContent=answer && !ready?"먼저 들어요":"확인";
    }
    // Illustrate all choices, including distractors, so the drawing never
    // singles out the correct answer. The same picture follows a moved tile.
    const partPicture=text=>young && run.phrases?window.ListeningPictures.render(text):"";
    function tile(value){
      if(young)return partPicture(value)+esc(value);
      const item=turn.item;
      if(lang==="ja" && showKana && item.kana){
        const index=item.parts.concat(item.extra).indexOf(value);
        const kana=item.kana[index];
        if(kana && kana!==value)return `<ruby>${esc(value)}<rt>${esc(kana)}</rt></ruby>`;
      }
      return esc(value);
    }
    // In quiet mode the Reading button frees a place in the footer. Keep
    // the same audio controls available there on short portrait screens.
    const shortScreen=matchMedia("(max-height:805px) and (orientation:portrait)");
    function placeReadingControls(){
      if(view!=="question" || !run.phrases || !turn.read)return;
      const player=q(".ear-player");
      if(!player)return;
      const compact=!typeMode && shortScreen.matches;
      sheet.classList.toggle("ear-quiet",compact);
      if(compact===bottom.contains(player))return;
      const focused=player.querySelector(":focus");
      if(compact)bottom.append(player);
      else sheet.querySelector("[data-voice-status]").before(player);
      focused?.focus({preventScroll:true});
    }
    shortScreen.addEventListener("change",placeReadingControls);
    function puzzle(){
      const area=q(".ear-puzzle");
      const item=turn.item;
      if(!run.phrases){
        q("h2").textContent=young?"무슨 그림일까요?":"어떤 뜻일까요?";
        area.innerHTML=`<div class="ear-choices${young?" hear-pictures":""}" role="group" aria-label="${young?"그림":"뜻"} 고르기">
          ${turn.order.map((e,i)=>button("choice",young?artwork(e):wordMeaning(e),"ear-option",`data-i="${i}" aria-pressed="false"${young?' aria-label="'+esc(e.term)+'"':""}`)).join("")}</div>`;
      }else{
        q("h2").textContent=typeMode?turn.read?"알맞은 문장을 써 보세요":"들리는 대로 써 보세요":
          turn.read?"뜻에 맞게 이어 보세요":"들은 대로 눌러요";
        const type=link("type",typeMode?"낱말로 고르기":"직접 쓰기");
        const kana=lang==="ja" && item.kana && !typeMode && item.parts.concat(item.extra).some((t,i)=>item.kana[i]!==t)?
          link("kana",showKana?"읽기 숨기기":"읽기 보기",`aria-pressed="${showKana}"`):"";
        const compose=typeMode?
          `<label class="ear-dictate"><span>${lang==="ja"?"가나로만 적어도 돼요.":lang==="en"?"대문자와 마침표는 달라도 돼요.":"받아쓰기는 낱말의 소리와 표기를 함께 확인해요."}</span>
            <textarea id="ear-input" rows="3" maxlength="160" autocapitalize="off" autocomplete="off" spellcheck="false" autocorrect="off" lang="${lang}" aria-label="받아쓰기">${esc(turn.text)}</textarea></label>`:
          `<div class="ear-spread">
           <div class="ear-stage">${button("buddy-replay","<i></i>"+buddy("listen")+"<i></i>","ear-chorus",'aria-label="문장 다시 듣기"')}</div>
           <div class="ear-arrange" role="group" aria-label="내가 고른 순서" lang="${lang}"></div>
           <div class="ear-bank" role="group" aria-label="낱말 보기" lang="${lang}">
           ${turn.order.map((part,i)=>button("tile",tile(part),"ear-tile",`data-i="${i}"`)).join("")}</div></div>`;
        const append=typeMode?"":link("append","맨 뒤에 붙이기",'hidden aria-label="다음 낱말을 맨 뒤에 붙이기"');
        area.innerHTML=compose+`<div class="ear-modes">${append}${type}${kana}</div>
          <span class="sr-only" role="status" data-order-status></span>`;
        sizes?.disconnect();
        placeReadingControls();
        q('[data-ear="jump"]').hidden=true;
        if(!typeMode){
          arrange();
          sizes?.observe(sheet);
          sizes?.observe(q(".ear-spread"));
          sizes?.observe(q(".ear-bank"));
          sizes?.observe(q("[data-voice-status]"));
        }
      }
      checkEnabled();
    }
    function arrange(added=-1){
      const {picked,order,insert}=turn;
      const pieces=picked.map((n,i)=>button("remove",tile(order[n]),i===added?"ear-tile ear-added":"ear-tile",
        `data-i="${i}" aria-label="${i+1}번째 ${esc(order[n])} 빼기"`));
      const replacing=insert!==undefined;
      if(replacing)pieces.splice(insert,0,'<span class="ear-gap" lang="ko" aria-hidden="true">여기</span>');
      q(".ear-arrange").innerHTML=pieces.length?pieces.join(""):'<span lang="ko">낱말을 고르면 여기 놓여요.</span>';
      q('[data-ear="append"]').hidden=!replacing;
      q("[data-order-status]").textContent=replacing?`다음 낱말은 ${insert+1}번째에 들어가요.`:
        added>=0?`${order[picked[added]]}, ${added+1}번째에 넣었어요.`:"";
      let key=1;
      all('[data-ear="tile"]').forEach(b=>{
        b.disabled=picked.includes(Number(b.dataset.i));
        if(b.disabled)b.removeAttribute("aria-keyshortcuts");
        else b.setAttribute("aria-keyshortcuts",String(key++));
      });
      checkJumpSoon();
      checkEnabled();
    }
    function mark(i){
      turn.picked=[i];
      all('[data-ear="choice"]').forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.i)===i)));
      checkEnabled();
    }
    function read(){
      stop();
      turn.read=true;
      const box=q(".ear-help");
      box.hidden=false;
      if(pictureTurn()){
        q("h2").textContent="같은 그림을 찾아요";
        box.innerHTML=`<div class="ear-hint-picture">${artwork(turn.item)}
          <div>${term(turn.item)}<small>그림으로 연습해요.</small></div></div>`;
      }else{
        box.innerHTML=`<p${run.phrases?` lang="${guestKorean?"en":"ko"}"`:""}>${run.phrases?esc(turn.item.gloss):term(turn.item)}</p><small>듣기 점수에서 빼요.</small>`;
      }
      q("[data-voice-status]").textContent="";
      q('[data-ear="read"]').hidden=true;
      if(run.phrases)puzzle();
      checkEnabled();
      focus();
    }
    function check(){
      if(view!=="question" || q('[data-ear="check"]').disabled || !(turn.heard || turn.read))return;
      const {item,picked,order}=turn;
      const selection=picked.map(i=>order[i]);
      const correct=selection[0]?.id===item.id;
      const result=run.phrases?deck.phraseAnswer(item,selection,typeMode?turn.text.trim():"",turn.read):
        {item,selection,typed:"",correct,answer:turn.read?"read":correct?"hit":"miss"};
      if(run.mode==="focus")return feedback(result);
      if(!run.retry)run.first.push(result);
      else if(result.answer==="hit")run.fixed.add(item.id);
      feedback(result);
      saveScene();
      // The last confirmed answer completes the round. Looking at the
      // report is optional and must not decide whether the work is saved.
      if(!run.retry && run.pos===run.items.length-1)persist(false);
    }
    function markedDiff(item,selection,typed,read){
      const diff=deck.corrections(item,selection,typed,read);
      function render(key){
        return diff[key].map(p=>p.mark?`<mark>${esc(p.text)}</mark>`:esc(p.text)).join("");
      }
      return `<dl class="ear-diff"><div><dt>${read?"예문":"들린 말"}</dt><dd lang="${lang}">${render("need")}</dd></div>
        <div class="ear-got"><dt>내 답</dt><dd lang="${lang}">${render("got")}</dd></div></dl>`;
    }
    // These are the exact two entries from this attempt. A retry may use
    // different distractors, while the report always refers to the first try.
    const canCompare=row=>!run.phrases && !run.pictures && !row.correct && !!row.selection[0];
    const compared=row=>[row.item,row.selection[0]];
    function partOption(item,index,other=false){
      const cue=other?item.contrasts[index]:item.cues[index];
      const term=other?item.extra[index]:item.parts[index];
      const kana=item.kana?.[other?item.parts.length+index:index];
      return {term,kana,reading:cue.say,sound:cue.file,meaning:cue.note,isPart:true};
    }
    function contrastPair(row){
      const pair=deck.singleContrast(row);
      if(!pair)return null;
      return [partOption(row.item,pair.slot),partOption(row.item,pair.other,true)];
    }
    function pairRow(item,role,index,pick=false){
      // A spoken form like おちゃお is a cue for the voice, not an acceptable
      // written form. Show the original tile and only its printed reading.
      const reading=item.kana && item.kana!==item.term?`<small lang="ja">${esc(item.kana)}</small>`:"";
      const label=item.isPart?`<strong lang="${lang}">${esc(item.term)}</strong>${reading}`:term(item);
      const hint=item.isPart?pick?"":`<span lang="${guestKorean?"en":"ko"}">${esc(item.meaning)}</span>`:
        young?"":wordMeaning(item);
      const detail=`<span class="ear-term-copy">${role?`<small>${esc(role)}</small>`:""}
        ${label}${hint}</span>`;
      const mark=pick?`<b aria-hidden="true">${index+1}</b>`:
        `<span class="ear-speaker">${icon("sound")}<span class="sr-only">듣기</span></span>`;
      return button(pick?"match-pick":"compare-word",(pictureTurn()?artwork(item):partPicture(item.term))+detail+mark,
        pick?"ear-term ear-option":"ear-term ear-hear",`data-i="${index}"${pick?" disabled":""}`);
    }
    function compareWords(row){
      const read=row.answer==="read";
      const roles=read && young?["문제의 그림","내가 고른 그림"]:[read?"문제의 단어":"들린 말","내가 고른 말"];
      return `<div class="ear-compare"${view==="result"?` data-row="${run.first.indexOf(row)}"`:""}>
        ${compared(row).map((item,i)=>pairRow(item,roles[i],i)).join("")}
        ${view==="result"?'<p class="ear-pair-note" role="status"></p>':""}</div>`;
    }
    function slowPair(btn){
      const active=playlist?.button===btn;
      stop();
      q("[data-voice-status]").textContent="";
      if(active)return;
      const entries=compared(turn.feedback);
      const rows=all('[data-ear="compare-word"]');
      const session=playlist={button:btn,label:btn.querySelector("b").textContent};
      btn.setAttribute("aria-pressed","true");
      btn.querySelector("b").textContent="멈추기";
      function play(i){
        if(session!==playlist)return;
        listen(entries[i],rows[i],true,()=>{
          if(session!==playlist)return;
          if(i===1)return endSequence();
          pauseTimer=setTimeout(()=>play(1),460);
        });
      }
      play(0);
    }
    // An optional, unscored sound check. It never changes the main question,
    // the first result, the retry list or the next day's review.
    function matchSound(){
      stop();
      const last=turn.match;
      const pair=last?.pair || (run.phrases?contrastPair(turn.feedback):compared(turn.feedback));
      if(!pair)return;
      const choices=deck.shuffled(pair);
      const answer=Math.floor(Math.random()*2);
      // Do not repeat the same recording in the same spot on "one more".
      if(last && last.answer===answer && last.choices[answer]===choices[answer])choices.reverse();
      turn.match={pair,choices,answer,heard:false};
      bottom.innerHTML=run.phrases?main("match-back","문장 풀이로 돌아가기"):
        main("next",run.pos===run.items.length-1?
          "연습 끝내고 결과 보기":"연습 끝내고 다음 문제 "+icon("arrow"));
      sheet.innerHTML=`<div class="ear-cheer">${buddy("listen")}<h2 tabindex="-1">어느 쪽이 들렸나요?</h2></div>
        <div class="ear-replay">${button("match-play",icon("sound")+"다시 듣기")+button("match-slow","천천히 듣기")}</div>
        ${status()}<div class="ear-choices ear-match">${choices.map((item,i)=>pairRow(item,"",i,true)).join("")}</div>
        <p class="ear-fine">틀려도 괜찮아요. 점수는 그대로예요.</p>
        ${run.phrases?"":link("match-back","두 단어로 돌아가기")}`;
      focus();
      playMatch(q('[data-ear="match-play"]'));
    }
    function playMatch(btn){
      const match=turn.match;
      stop();
      listen(match.choices[match.answer],btn,btn.dataset.ear==="match-slow",()=>{
        match.heard=true;
        all('[data-ear="match-pick"]').forEach(el=>el.disabled=false);
        q("[data-voice-status]").textContent=pictureTurn()?"소리에 맞는 그림을 골라요.":"들은 말을 골라요.";
      });
    }
    function resolveMatch(i){
      const match=turn.match;
      if(!match.heard || match.done)return;
      stop();
      match.done=true;
      const hit=i===match.answer;
      sheet.innerHTML=`<div class="ear-cheer">${buddy(hit?"cheer":"look")}
        <h2 tabindex="-1">${hit?"맞혔어요!":"이 소리였어요"}</h2></div>
        <div class="ear-compare ear-reveal">
        ${match.choices.map((item,n)=>pairRow(item,n===match.answer?"방금 들은 말":hit?"다른 말":"내가 고른 말",n)).join("")}</div>
        ${run.phrases?`<div class="ear-origin"><span>처음 들은 문장</span>
          ${button("play",icon("sound")+`<span lang="${lang}">${esc(turn.item.display || turn.item.term)}</span>`,"ear-text")}</div>`:""}
        ${status()}<div class="ear-match-actions">${(run.phrases?"":link("match-back","비교로 돌아가기"))+
          button("sound-match",icon("repeat")+"한 번 더","ear-text ear-match-start")}</div>`;
      q(`[data-ear="compare-word"][data-i="${match.answer}"]`).classList.add("ear-heard");
      focus();
    }
    function compareAction(op,btn,i){
      if(op==="compare-word"){
        const entries=view==="result"?compared(run.first[Number(btn.closest(".ear-compare").dataset.row)]):
          turn.match?.choices || compared(turn.feedback);
        return listen(entries[i],btn);
      }
      if(op==="compare-slow")return slowPair(btn);
      if(op==="sound-match")return matchSound();
      if(op==="match-slow" || op==="match-play")return playMatch(btn);
      if(op==="match-pick")return resolveMatch(i);
      if(op==="match-back")return feedback(turn.feedback);
    }
    // Opening the explanation never plays the learner's choice. Only reviewed
    // clips are addressable here, even when the answer came from the keyboard.
    function otherWords(row,slots,rowId,locale){
      if(!slots.length || !row.item.contrasts)return "";
      const id="ear-other-"+(rowId<0?"now":rowId);
      const label=guestKorean?"My answer · sound and meaning":row.typed?"내가 쓴 말의 뜻과 소리":"내가 고른 말의 뜻과 소리";
      const choices=slots.map(i=>{
        const {item}=row, term=esc(item.extra[i]);
        const kana=item.kana?.[item.parts.length+i];
        const reading=kana && kana!==item.extra[i]?`<small lang="ja">${esc(kana)}</small>`:"";
        const play=partPicture(item.extra[i])+icon("sound")+`<span lang="${lang}">${term}</span>${reading}<span lang="${locale}">${guestKorean?"Listen":"듣기"}</span>`;
        return `<div>${button("contrast",play,"ear-other-play",`data-i="${i}"`)}
          <p lang="${locale}">${esc(item.contrasts[i].note)}</p></div>`;
      }).join("");
      const game=view==="feedback" && deck.singleContrast(row)?
        button("sound-match",icon("sound")+(guestKorean?"Which one did you hear?":"소리 듣고 맞히기"),
          "ear-text ear-match-start",`lang="${locale}"`):"";
      return `<div class="ear-other" data-row="${rowId}">
        ${button("show-other",label+icon("chevron"),"ear-other-show",
          `lang="${locale}" aria-expanded="false" aria-controls="${id}"`)}
        <div id="${id}" hidden>${choices}<p class="ear-pair-note" role="status"></p>${game}</div>
      </div>`;
    }
    function toggleOther(btn){
      const panel=btn.nextElementSibling;
      if(panel.querySelector("[data-speaking]"))stop();
      panel.hidden=!panel.hidden;
      btn.setAttribute("aria-expanded",String(!panel.hidden));
      if(panel.hidden)return;
      // Keep the opener reachable and reveal as much as fits above Next.
      const frame=sheet.getBoundingClientRect();
      const extra=panel.getBoundingClientRect().bottom-frame.bottom+8;
      sheet.scrollTop+=Math.max(0,Math.min(extra,btn.getBoundingClientRect().top-frame.top));
    }
    function phraseHints(row){
      const {item}=row, locale=guestKorean?"en":"ko";
      const all=view==="result" && row.correct;
      const {extras,reordered}=deck.selectedChoices(row);
      const rowId=view==="result"?run.first.indexOf(row):-1;
      const comparison=otherWords(row,extras,rowId,locale);
      const {slots,repeat}=all || reordered?{slots:item.parts.map((_,i)=>i)}:deck.reviewParts(row);
      if(!row.correct && item.cues && !slots.length){
        const trim=guestKorean?"Leave out the highlighted extra words and listen again.":
          row.answer==="read"?"내 답에 더 들어간 부분을 빼고 읽어 보세요.":"내 답에 더 들어간 부분을 빼고 들어 보세요.";
        return `<p class="ear-tip" lang="${locale}">${trim}</p>${comparison}`;
      }
      if(!slots.length || !item.cues){
        return `<p class="ear-tip" lang="${locale}">${esc(item.tip)}</p>`;
      }
      const cues=slots.map((slot,k)=>{
        const text=esc(item.parts[slot]);
        const state=slots.length===1?"":` aria-pressed="${!k}"`;
        const step=reordered?`<b>${k+1}</b>`:"";
        return button("part",step+partPicture(item.parts[slot])+icon("sound")+`<span lang="${lang}">${text}</span>`,"ear-part",
          `data-i="${slot}" aria-label="${reordered?(k+1)+'번째 ':""}${text} 부분만 듣기"${state}`);
      }).join("");
      const order=row.answer==="read"?"예문과 순서가 달라요":"낱말은 맞고, 들린 순서가 달라요";
      const hint=reordered?order:all?"나눠 듣기":repeat?"이어지는 두 부분":"놓친 부분만 듣기";
      const boundary=repeat==="は"?"같은 は가 이어져요. 앞은 조사라 ‘와’, 뒤는 判断의 첫소리 ‘하’예요.":
        repeat?`앞말 끝과 뒷말 첫머리에 ‘${repeat}’가 한 번씩 들어가요.`:"";
      return `<section class="ear-coach" data-row="${rowId}" aria-label="${hint}">
        ${boundary?`<p class="ear-boundary">${esc(boundary)}</p>`:""}
        <div class="ear-parts"><span>${hint}</span>${cues}</div>
        <p class="ear-tip" aria-live="polite" lang="${locale}">${esc(item.cues[slots[0]].note)}</p>
        <p class="ear-pair-note" role="status"></p>
      </section>${comparison}`;
    }
    function playPart(btn,slot){
      const group=btn.closest("[data-row]");
      const row=view==="result"?run.first[Number(group.dataset.row)]:turn.feedback;
      const {item}=row;
      const choice=partOption(item,slot,btn.dataset.ear==="contrast");
      if(btn.dataset.ear==="part"){
        group.querySelectorAll("button[aria-pressed]").forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
        group.querySelector(".ear-tip").textContent=choice.meaning;
      }
      return listen(choice,btn);
    }
    function explanation(row){
      const {item,selection,correct,typed}=row;
      if(run.pictures){
        const line=run.utterance;
        return `<div class="ear-picture-reply">${artwork(item)}
          <strong lang="ko">${esc(line.display || line.term)}</strong></div>
          ${correct?"":`<p class="ear-chosen">내가 고른 그림 · ${esc(selection[0].term)}</p>`}`;
      }
      if(run.phrases){
        const guide=readingOf(item);
        // A correct line is already printed in its result summary.
        const answer=correct?(view==="result"?"":`<p lang="${lang}" class="ear-answer">${written(item)}</p>`):
          markedDiff(item,selection,typed,row.answer==="read");
        return `${answer}
          ${guide?`<p class="ear-reading" lang="ja">${guide}</p>`:""}
          <p class="ear-gloss" lang="${guestKorean?"en":"ko"}">${esc(item.gloss)}</p>
          ${phraseHints(row)}`;
      }
      const words=canCompare(row)?compareWords(row):
        `<div class="ear-term">${young?artwork(item):""}<div>${term(item)}${young?"":wordMeaning(item)}</div></div>`;
      return `${words}
        ${item.example?`<p class="ear-tip" lang="${lang}">${esc(item.example)}
        ${item.translation?`<small lang="${guestKorean?"en":"ko"}">${esc(item.translation)}</small>`:""}</p>`:""}`;
    }
    function feedback(row){
      reset("feedback");
      turn.feedback=row;
      turn.match=null;
      progress();
      const guided=row.answer==="read";
      const again=run.retry && !guided;
      let streak=0;
      for(let i=run.first.length-1;i>=0 && run.first[i].answer==="hit";i--)streak++;
      const title=guided && pictureTurn()?row.correct?"같은 그림을 찾았어요!":"두 그림을 볼까요?":
        guided?row.correct?"뜻을 잘 찾았어요":"글로 확인했어요":
        row.correct?again?"이번엔 들었어요!":streak>=2?streak+"개 연속 정답!":"맞았어요!":run.phrases?"다른 부분을 볼까요?":"두 단어를 비교해 봐요";
      const replay=canCompare(row)?
        `<div class="ear-match-actions">${button("compare-slow",icon("sound")+"<b>둘 다 천천히</b>","ear-text",'aria-pressed="false"')+
          button("sound-match",icon("choices")+"소리 맞히기","ear-text ear-match-start")}</div>`:
        `<div class="ear-replay">${button("play",icon("sound")+"다시 듣기") + button("slow","천천히 듣기")}</div>`;
      sheet.innerHTML=`<div class="ear-cheer">${buddy(row.correct?"cheer":"look")}
        <h2 tabindex="-1">${title}</h2></div>${explanation(row)}${replay}${status()}`;
      if(run.mode==="focus"){
        const again="이 문장 다시 듣기", more="새 이야기 듣기";
        const primary=row.correct?main("focus-next",more+" "+icon("arrow")):main("focus-again",again);
        const other=row.correct?link("focus-again",again):link("focus-next",more);
        bottom.innerHTML=primary+`<div class="ear-finish">${other}${link("exit","여기서 마치기")}</div>`;
        sheet.insertAdjacentHTML("beforeend",'<p class="ear-fine">연습한 답은 첫 기록에 넣지 않아요.</p>');
      }else bottom.innerHTML=main("next",run.pos===run.items.length-1?"결과 보기":"다음 "+icon("arrow"));
      focus();
    }
    const savedLine=()=>p.listenPins?.["phrases-"+lang+level]?.id;
    function pinLine(row){
      const selected=savedLine()===row.item.id;
      const title=esc(row.item.display || row.item.term);
      return button("pin",icon("bookmark"),"ear-pin",
        `data-i="${run.first.indexOf(row)}" aria-pressed="${selected}" aria-label="내일 먼저 듣기 · ${title}"`);
    }
    async function togglePin(row){
      if(!row || !run.saved || !run.phrases)return;
      const id=row.item.id, pin=savedLine()!==id, had=!!savedLine();
      busy=true;
      let ok=false;
      try{
        const result=await actions.finishMini(p,"listen-pin",{id,lang,level,pin,serial:run.serial+1,day:run.day});
        ok=!!result?.ok;
        if(ok)changed=true;
      }catch{ /* keep the previous selection */ }
      finally{busy=false;}
      if(closed){
        if(ok && !current && trigger.isConnected)actions.refreshMini();
        return;
      }
      if(ok){
        all("[data-ear=pin]").forEach(btn=>{
          const picked=savedLine()===run.first[Number(btn.dataset.i)].item.id;
          btn.setAttribute("aria-pressed",String(picked));
        });
      }
      q(".ear-pin-note").textContent=!ok?"저장하지 못했어요. 다시 눌러 주세요.":
        pin?had?"내일 먼저 들을 문장을 바꿨어요.":"내일 이 문장부터 들어요.":"책갈피를 뺐어요.";
    }
    function recite(i){
      const row=run.first[i];
      if(!run.phrases || !row)return;
      reset("recite");
      const item=row.item;
      const prompt=young?"듣고 따라 말해요":lang==="ko"?(guestKorean?"한국어로 말해 봐요":"뜻에 맞게 말해 봐요"):names[lang]+"로 말해 봐요";
      position.textContent="말하기";
      sheet.innerHTML=`<div class="ear-recite">
        ${buddy("read")}<h2 tabindex="-1">${prompt}</h2>
        <p class="ear-prompt" lang="${guestKorean?"en":"ko"}">${esc(item.gloss)}</p>
        <div class="ear-target" id="ear-target" aria-live="polite"></div>
        <div class="ear-replay">
        ${button("recite-audio",icon("sound")+"예문 듣기","",`data-i="${i}"`)}
        ${button("recite-slow","천천히 듣기","",`data-i="${i}"`)}</div>${status()}
        ${young?"":'<malssi-recorder></malssi-recorder>'}
      </div>`;
      bottom.innerHTML=main("reveal-line","예문 보기",`data-i="${i}" aria-expanded="false" aria-controls="ear-target"`)+
        link("back-line","결과로 돌아가기");
      const mic=q("malssi-recorder");
      if(mic?.status){
        mic.status.textContent="녹음은 선택이에요. 이 문장을 나가면 사라져요.";
        mic.addEventListener("click",e=>{if(e.target.closest("button"))stop();},true);
        mic.addEventListener("play",stop,true);
      }
      focus();
    }
    function speechAction(op,btn,i){
      const mic=q("malssi-recorder");
      if(op==="menu" || op==="back-line"){
        const index=Number(q('[data-ear="reveal-line"]').dataset.i);
        result();
        const source=q(`[data-ear="recite"][data-i="${index}"]`);
        if(!source)return;
        const row=source.closest("details");
        const known=source.closest(".ear-known");
        if(known)known.open=true;
        row.open=true;
        source.focus({preventScroll:true});
        source.scrollIntoView({block:"nearest"});
        return;
      }
      const item=run.first[i]?.item;
      if(!item)return;
      if(op==="recite-audio" || op==="recite-slow"){
        mic?.beforeExample?.();
        return listen(item,btn,op==="recite-slow");
      }
      if(op==="reveal-line"){
        const box=q(".ear-target");
        const reveal=btn.getAttribute("aria-expanded")==="false";
        const kana=readingOf(item);
        box.innerHTML=reveal?`<p lang="${lang}">${written(item)}</p>
          ${kana?`<small lang="ja">${kana}</small>`:""}`:"";
        btn.setAttribute("aria-expanded",String(reveal));
        btn.textContent=reveal?"다시 가리기":"예문 보기";
        if(reveal)box.scrollIntoView({block:"nearest"});
      }
    }
    function result(){
      reset("result");
      const heard=run.first.filter(r=>r.answer!=="read");
      const misses=heard.filter(r=>r.answer==="miss");
      const guided=run.first.length-heard.length;
      const count=heard.length-misses.length;
      const helper=pictureTurn()?"그림으로":"글로";
      const score=heard.length?`첫 답 ${count} / ${heard.length}`:helper+" 연습했어요";
      const badge=row=>run.fixed.has(row.item.id)?(row.answer==="read"?"듣고 확인":"다시 맞힘"):
        row.answer==="read"?helper+" 연습":row.answer==="miss"?"첫 오답":"첫 정답";
      const errors=run.first.filter(row=>row.answer!=="hit");
      const show=errors.length?errors:run.first;
      const canPin=run.phrases && run.saved;
      const pinned=run.first.some(row=>savedLine()===row.item.id);
      const known=run.phrases && errors.length?run.first.filter(r=>r.answer==="hit"):[];
      const detail=row=>`<div class="ear-result-row"><details><summary><span lang="${lang}">${written(row.item)}</span>
          <small>${badge(row)}</small>${icon("chevron")}</summary>
          ${explanation(row)}
          ${canCompare(row)?"":button("again",icon("sound")+"다시 듣기","ear-text",`data-i="${run.first.indexOf(row)}"`)}${run.phrases?
            link("recite",young?"듣고 따라 말하기":"가리고 말하기",`data-i="${run.first.indexOf(row)}"`):""}</details>${canPin?pinLine(row):""}</div>`;
      const fixed=run.fixed.size, {next,list}=deck.episodes(p,lang,level,run.scene);
      const episode=list[run.scene];
      const ongoing=run.saved && misses.some(r=>data(run.phrases).pending?.[r.item.id]);
      const again=misses.length && !run.retry;
      const revisit=guided && !again && run.retry!=="read";
      const names=run.phrases?"문장":"단어";
      const nextLine=run.phrases?"다른 상황 듣기":"문장도 들어 보기";
      const storyProgress=data(true).solved?.length || 0;
      const progressNote=fixed?`다시 들어 ${fixed}개를 확인했어요.`:
        ongoing?"오늘 놓친 소리는 내일 다시 들어요.":run.phrases && run.saved && !guided?
        `이 단계에서 ${storyProgress}문장을 듣고 맞혔어요.`:"";
      const note=[progressNote,guided?`${helper} 푼 ${guided}개는 듣기 점수에서 뺐어요.`:""].filter(Boolean).join(" ");
      sheet.innerHTML=`<div class="ear-cheer">${buddy(count?"cheer":"read")}<h2 tabindex="-1">${score}</h2></div>
        ${note?`<p class="ear-fine">${note}</p>`:""}
        ${run.unsaved?`<p role="alert" class="ear-error">${run.day===actions.today()?"저장되지 않았어요. 다른 탭에서 공부 중이라면 그곳의 기록을 먼저 확인해 주세요.":"날짜가 바뀌어 어제 시작한 판은 저장하지 않았어요."}</p>`:""}
        ${episode?sequenceControl(episode):""}
        <div class="ear-result-list">
         <h3>${errors.length?"짚고 갈 "+names:"이번 판 "+names} <small>${show.length}개</small></h3>
         ${canPin?`<p class="ear-pin-note" role="status">${pinned?"내일 이 문장부터 들어요.":"책갈피를 누르면 내일 그 문장부터 들어요."}</p>`:""}
         ${show.map(detail).join("")}
         ${known.length?`<details class="ear-known"><summary>맞힌 문장 ${known.length}개도 보기 ${icon("chevron")}</summary>
           ${known.map(detail).join("")}</details>`:""}
        </div>${status()}`;
      const advance=button("next-scene",`<span>${nextLine}<small>${esc(next.title)}</small></span>${icon("arrow")}`,"ear-continue");
      const save=run.unsaved && run.day===actions.today()?main("save","저장 다시 시도"):"";
      const secondary=revisit?link("retry-help",helper+" 푼 "+guided+"개 듣기"):
        run.phrases?link("menu","듣기 목록"):link("more","다른 단어 듣기");
      bottom.innerHTML=save+(again?main("retry",`틀린 ${misses.length}개만 다시 듣기`):run.phrases?
        main("next-scene",`다음 상황 · ${esc(next.title)} ${icon("arrow")}`):advance)+
        `<div class="ear-finish">${secondary}${link("exit","여기서 마치기")}</div>`;
      focus();
    }
    async function persist(resave){
      if(busy || run.saved || !run.first.some(x=>x.answer!=="read"))return;
      busy=true;
      const batch=run;
      // The saved list is used to resume the bank. The result screen keeps
      // the actual order in which the learner heard and answered the words.
      const rows=run.first.map(({item,answer})=>({id:item.id,answer}));
      if(run.plan){
        const ids=run.plan.map(item=>item.id);
        rows.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
      }
      const next=q('[data-ear="next"]');
      if(next)next.disabled=true;
      if(resave){
        stop();
        bottom.innerHTML=`<p role="status">듣기 기록을 남기고 있어요.</p>`;
      }
      try{
        const response=await actions.finishMini(p,"listen",{lang,level,serial:batch.serial,day:batch.day,rows,
          ...(batch.keepPlace?{keepPlace:true}:{})});
        batch.saved=!!response?.ok;
        if(batch.saved)changed=true;
      }catch{
        batch.saved=false;
      }finally{
        busy=false;
        batch.unsaved=!batch.saved;
        if(!closed && run===batch){
          if(resave)result();
          else if(next){
            next.disabled=false;
            if(!batch.saved)q("[data-voice-status]").textContent="저장이 안 됐어요. 결과에서 확인해 주세요.";
          }
        }
        if(closed && batch.saved && !current && trigger.isConnected)actions.refreshMini();
      }
    }
    function retry(kind){
      if(run.retry==="read" || (run.retry && kind==="miss"))return;
      const items=run.first.filter(r=>r.answer===kind).map(r=>r.item);
      if(!items.length)return;
      run.items=deck.shuffled(items);
      run.retry=kind;
      run.pos=0;
      ask();
    }
    dialog.addEventListener("input",event=>{
      if(event.target.id==="ear-input" && view==="question"){
        turn.text=event.target.value;
        saveScene();
        checkEnabled();
      }
    });
    dialog.addEventListener("change",async event=>{
      const picker=event.target;
      if(!editable || view!=="menu" || busy || !picker.matches(".ear-level select"))return;
      const next=Number(picker.value);
      if(next===level)return;
      busy=true;
      picker.disabled=true;
      sheet.setAttribute("aria-busy","true");
      const active=()=>!closed && picker.isConnected && p.studyLang===lang;
      try{
        await actions.deskLevel(next,false,{owner:p,active});
        if(!active())return;
        if(vocab.levelFor(p,lang)===next){
          changed=true;
          useLevel(actions.today());
          menu();
          q(".ear-level select")?.focus({preventScroll:true});
        }else{
          picker.value=String(level);
          const note=document.createElement("p");
          note.setAttribute("role","alert");
          note.textContent="단계를 바꾸지 못했어요. 다시 골라 주세요.";
          sheet.querySelector(".ear-hello").after(note);
        }
      }finally{
        busy=false;
        picker.disabled=false;
        sheet.removeAttribute("aria-busy");
      }
    });
    dialog.addEventListener("keydown",event=>{
      if(event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.repeat)return;
      if(story && /^[1-3]$/.test(event.key)){
        event.preventDefault();
        return story.choose(Number(event.key)-1);
      }
      if(view==="feedback" && turn.match && /^[12]$/.test(event.key)){
        const choice=q(`[data-ear="match-pick"][data-i="${Number(event.key)-1}"]`);
        if(choice && !choice.disabled){event.preventDefault();choice.click();}
        return;
      }
      if(view!=="question")return;
      if(event.key==="Enter" && event.target.id==="ear-input"){
        event.preventDefault();
        check();
      }else if(event.target.id!=="ear-input" && /^[1-7]$/.test(event.key)){
        const option=run.phrases?q(`[data-ear="tile"][aria-keyshortcuts="${event.key}"]`):
          q(`[data-ear="choice"][data-i="${Number(event.key)-1}"]`);
        if(option && !option.disabled){event.preventDefault();option.click();}
      }
    });
    dialog.addEventListener("click",event=>{
      const btn=event.target.closest("button[data-ear]");
      if(!btn || !dialog.contains(btn) || btn.disabled || btn.hidden || closed)return;
      const op=btn.dataset.ear, i=Number(btn.dataset.i);
      if(op==="exit")return close();
      // Keep the original request on a repeated tap. The playlist button
      // is also a stop control, even before its first clip has started.
      if(busy || (btn.dataset.speaking==="waiting" && btn!==playlist?.button))return;
      if(view==="recite")return speechAction(op,btn,i);
      if(op==="menu")return menu();
      if(op==="jump")return scrollTiles(btn,!event.detail);
      if(op==="auto")return autoplay(!automatic);
      if(op==="resume" && view==="menu")return resumeScene();
      if(op==="format"){
        meaning=btn.dataset.mode==="story";
        menu();
        return q('[data-ear="format"][aria-pressed="true"]').focus({preventScroll:true});
      }
      if(op==="pictures" && view==="menu" && editable && !situations && startPictures){
        const m=window.PictureCards.model(p,lang);
        close(false);
        return startPictures(m,automatic);
      }
      if(op==="counter")return openCounter();
      if(op==="story")return beginStory(Number(btn.dataset.scene));
      if(op==="story-due")return beginStory(deck.stories(p,lang,level,actions.today()).due[0]?.scene);
      if(story)return story.click(op,btn,i);
      if(op==="words" || op==="more")return words(op);
      if(op==="reload")return words(btn.dataset.mode);
      if(op==="word-review")return words("review");
      if(op==="scene-review")return sceneReview();
      if(op==="picked")return pickedLine();
      if(view==="result" && op==="pin")return togglePin(run.first[i]);
      if(view==="result" && op==="recite")return recite(i);
      if(op==="scene")return beginScene(Number(btn.dataset.scene));
      if(op==="next-scene")return beginScene(view==="result"?deck.episodes(p,lang,level,run.scene).next.scene:undefined);
      if(op==="sample" && view==="preview")return listen(run.plan[i],btn);
      if(op==="ask")return ask();
      if(op==="compare-word" || (view==="feedback" &&
        (op==="compare-slow" || op==="sound-match" || op.startsWith("match-"))))return compareAction(op,btn,i);
      if(view==="feedback" || view==="result"){
        if(op==="show-other")return toggleOther(btn);
        if(op==="part" || op==="contrast")return playPart(btn,i);
      }
      if(op==="again")return listen(run.first[i].item,btn);
      if(view==="result" && op==="sequence")return sequence(btn);
      if(op==="play" || op==="slow" || op==="buddy-replay")return listen(turn.item,btn,op==="slow");
      if(view==="feedback" && run.mode==="focus"){
        if(op==="focus-again")return ask();
        if(op==="focus-next")return beginStory(deck.stories(p,lang,level,actions.today(),run.scene).next.scene);
        return;
      }
      if(view==="result" && op==="retry")return retry("miss");
      if(view==="result" && op==="retry-help")return retry("read");
      if(view==="result" && op==="save" && run.unsaved)return persist(true);
      if(view==="feedback" && op==="next"){
        if(run.pos===run.items.length-1)return result();
        run.pos++;
        return ask();
      }
      if(view!=="question")return;
      if(op==="read"){read();return saveScene();}
      if(op==="check")return check();
      if(op==="choice")return mark(i);
      if(op==="type" || op==="kana"){
        if(op==="type")typeMode=!typeMode;
        else showKana=!showKana;
        puzzle();
        q(typeMode?'#ear-input':`[data-ear="${op}"]`)?.focus({preventScroll:true});
      }
      if(op==="tile" && !turn.picked.includes(i)){
        const at=turn.insert ?? turn.picked.length;
        turn.picked.splice(at,0,i);
        delete turn.insert;
        arrange(at);
        if(!event.detail)(q('[data-ear="tile"]:not(:disabled)') || q('[data-ear="check"]'))?.focus();
      }
      if(op==="remove"){
        const [n]=turn.picked.splice(i,1);
        // Replace in place while there are words to the right. The gap isn't a submitted token.
        if(i<turn.picked.length)turn.insert=i;
        else delete turn.insert;
        arrange();
        if(!event.detail)q(`[data-ear="tile"][data-i="${n}"]`)?.focus();
      }
      if(op==="append"){
        delete turn.insert;
        arrange();
        q("[data-order-status]").textContent="다음 낱말은 맨 뒤에 붙어요.";
        if(!event.detail)q('[data-ear="tile"]:not(:disabled)')?.focus();
      }
      saveScene();
    });
    dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
    document.body.append(dialog);
    dialog.showModal();
    if(start==="counter")openCounter(Number(trigger.dataset.stage));
    else if(start==="words" || start==="round")words(start);
    else if(start==="next")beginScene();
    else if(start==="review"){
      const wp=amount(p,lang,level,started,false), sp=amount(p,lang,level,started,true);
      const due=deck.stories(p,lang,level,started).due;
      const pick=deck.picked(p,lang,level,started);
      if(pick && !wp && !sp && !due.length)pickedLine();
      else if(pick)menu();
      else if(wp && !sp && !due.length)words("review");
      else if(sp && !wp && !due.length)sceneReview();
      else if(!wp && !sp && due.length===1)beginStory(due[0].scene);
      else menu();
    }
    else menu();
  }
  window.Listening=Object.freeze({invite,journal,open,dispose,automaticOn,clearDrafts});
})();
