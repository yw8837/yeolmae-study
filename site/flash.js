/* Personal recall, included in profile backups. Self ratings never change a quiz score. */
(() => {
  "use strict";
  const size=5;
  const dailySize=3;
  let temporary=false;
  const plain=v=>v!==null && typeof v==="object" && !Array.isArray(v);
  const idFor=(id,lang)=>typeof id==="string" && id.length<=155 &&
    !/[\u0000-\u001f]/u.test(id) &&
    ((id.startsWith(lang+"/") && id.length>lang.length+1) ||
     (lang==="ko" && id.startsWith("learn-ko/") && id.length>9));
  function valid(data) {
    if(!plain(data) || Object.keys(data).some(lang=>!["ko","en","ja"].includes(lang))) return false;
    return Object.entries(data).every(([lang,state])=>plain(state) &&
      Object.entries(state).every(([key,value])=>{
        if(key==="level") return Number.isInteger(value) && !!window.GradedVocab?.labels[lang][value];
        if(key==="last") return ["flash","graded","quiz","trip","basics","words"].includes(value);
        if(key==="saved") return Array.isArray(value) && value.length<=30000 &&
          new Set(value).size===value.length && value.every(id=>idFor(id,lang));
        if(key==="daily") return plain(value) && typeof value.day==="string" &&
          /^\d{4}-\d\d-\d\d$/.test(value.day) && Array.isArray(value.ids) &&
          value.ids.length<=dailySize && new Set(value.ids).size===value.ids.length &&
          value.ids.every(id=>idFor(id,lang)) && typeof value.done==="boolean";
        if(key==="history") return plain(value) && Object.keys(value).length<=30000 &&
          Object.entries(value).every(([id,n])=>idFor(id,lang) && Number.isSafeInteger(n) && n>0);
        return (key==="practice" || /^(0|[1-9][0-9]?)$/.test(key) &&
          !!window.GradedVocab?.labels[lang][Number(key)]) && validRun(value) &&
          [...value.queue,...value.again].every(id=>idFor(id,lang)) &&
          (value.review===undefined || typeof value.review==="boolean") &&
          (key!=="practice" || (
            (value.day===undefined || typeof value.day==="string" && /^\d{4}-\d\d-\d\d$/.test(value.day)) &&
            (value.extra===undefined || typeof value.extra==="boolean") &&
            (value.past===undefined || Array.isArray(value.past) && value.past.length<=30000 &&
              new Set(value.past).size===value.past.length && value.past.every(id=>idFor(id,lang)))));
      }));
  }
  function normalize(p,{migrate=false}={}) {
    if(p.flashCards!==undefined) return;
    p.flashCards={};
    if(!migrate) return;
    for(const lang of ["ko","en","ja"]) {
      const state={}, key="flash-v1:"+p.id+":"+lang;
      for(const suffix of ["","saved","history","last","practice",
          ...window.GradedVocab.labels[lang].map((_,i)=>String(i))]) {
        try {
          const raw=localStorage.getItem(key+(suffix?":"+suffix:""));
          if(raw===null) continue;
          const field=suffix || "level", value=JSON.parse(raw);
          if(valid({[lang]:{[field]:value}})) state[field]=value;
        } catch { temporary=true; }
      }
      if(!Object.hasOwn(state,"saved")) state.saved=[...new Set(
        Object.values(state).filter(validRun).flatMap(r=>[...r.again,...(r.review?r.queue.slice(r.pos):[])]))];
      if(!state.saved.length) delete state.saved;
      if(Object.keys(state).length) p.flashCards[lang]=state;
    }
  }
  function read(p,lang,field="level") { return p.flashCards?.[lang]?.[field]; }
  function save(p,lang,field,value) {
    p.flashCards ??= {}; p.flashCards[lang] ??= {};
    p.flashCards[lang][field]=JSON.parse(JSON.stringify(value));
  }
  function validRun(r) {
    const ids=v=>Array.isArray(v) && v.length<=size && new Set(v).size===v.length &&
      v.every(id=>typeof id==="string" && id.length<=155);
    return Number.isSafeInteger(r?.offset) && r.offset>=0 && ids(r.queue) && r.queue.length>0 &&
      Number.isInteger(r.pos) && r.pos>=0 && r.pos<=r.queue.length && ids(r.again) &&
      r.again.every(id=>r.queue.slice(0,r.pos).includes(id));
  }
  function saved(p,lang) {
    let ids=read(p,lang,"saved");
    if(!Array.isArray(ids)) {
      // Keep the previous release's pending retries when a learner returns.
      ids=[];
      window.GradedVocab.labels[lang].forEach((_,i)=>{
        const r=read(p,lang,String(i));
        if(validRun(r)) ids.push(...r.again,...(r.review?r.queue.slice(r.pos):[]));
      });
    }
    return [...new Set(ids.filter(id=>typeof id==="string" && id.length<=155 &&
      (id.startsWith(lang+"/") || (lang==="ko" && id.startsWith("learn-ko/")))))];
  }
  // A rating moves a difficult word to the tail. Reserve one slot for the
  // most recent repeated miss and keep the rest oldest-first to avoid starvation.
  function reviewPlan(p,lang,today,ids) {
    const previous=read(p,lang,"daily");
    const daily=previous && previous.day===today?previous:{day:today,ids:[],done:false};
    const available=daily.done?ids:ids.filter(id=>!daily.ids.includes(id));
    const history=read(p,lang,"history");
    const recent=available.findLast(id=>history?.[id]>1);
    const ordered=recent?[recent,...available.filter(id=>id!==recent)]:available;
    const limit=daily.done?dailySize:dailySize-daily.ids.length;
    const practice=read(p,lang,"practice");
    const pending=validRun(practice)?practice.queue.slice(practice.pos):[];
    // Carry unfinished words across midnight, never yesterday's counter.
    const sameDay=(practice?.day || previous?.day)===today;
    const remaining=pending.filter(id=>available.includes(id));
    const resume=sameDay && pending.length>0 && pending.length<=limit && remaining.length===pending.length;
    const queue=resume?pending:[...remaining,...ordered.filter(id=>!remaining.includes(id))].slice(0,limit);
    return {daily,resume,sameDay,queue};
  }
  function info(p,lang,today) {
    const labels=window.GradedVocab.labels[lang];
    let level=read(p,lang) ?? p.gradedVocab?.levels[lang] ?? 0;
    if(!Number.isInteger(level) || !labels[level]) level=0;
    const r=read(p,lang,String(level));
    const ids=saved(p,lang), {daily,queue}=reviewPlan(p,lang,today,ids);
    return {level,label:labels[level],run:validRun(r)?r:null,count:ids.length,
      batch:daily.done?0:queue.length,reviewed:daily.done?daily.ids.length:0,last:read(p,lang,"last")};
  }
  function remember(p,lang,mode) {
    if(read(p,lang,"last")!==mode) save(p,lang,"last",mode);
  }
  function bind(app,vm,actions,{icon,esc,go,studyWeek,changed,advanceFlash,marked}) {
    const p={id:vm.profile.id,gradedVocab:vm.profile.gradedVocab,flashCards:JSON.parse(JSON.stringify(vm.profile.flashCards||{}))};
    const root=app.querySelector(".flash-room"), api=window.GradedVocab, lang=vm.studyLang;
    const locale=({ko:"ko-KR",en:"en-US",ja:"ja-JP"})[lang];
    const labels=api.labels[lang];
    let {level}=info(p,lang,vm.today);
    let deck,run,revealed=false,markedIds,saving=false,audioBusy=false;
    const runKey=()=>marked?"practice":String(level);
    const newRun=offset=>({offset,queue:deck.slice(offset,offset+size).map(e=>e.id),pos:0,again:[],review:false});
    const practiceRun=(queue,day,extra=false,past=[],review=false)=>({
      offset:0,queue,pos:0,again:[],review,day,extra,past
    });
    // "More" always means different cards. The study list is deliberately
    // independent: a card marked again must still be there tomorrow.
    function otherCards() {
      const seen=new Set([...(run.past||[]),...run.queue]);
      return markedIds.filter(id=>!seen.has(id));
    }
    function silence() {
      window.WordSounds?.stop();
      actions.stopYoungAudio();
      window.hangulAudio.stop();
      window.speechSynthesis?.cancel();
    }
    function writing(value) {
      saving=value;
      root.setAttribute("aria-busy",String(value));
      for(const control of root.querySelectorAll("select,[data-flash]:not([data-flash=say],[data-flash=example])"))
        control.disabled=value;
    }
    // An unseen extension word can still be on tomorrow's review list.
    const savedIds=()=>saved(p,lang).filter(id=>!api.ready(lang) || api.getEntry(id)?.band.startsWith(lang));
    function open(selected=false) {
      silence();
      markedIds=savedIds();
      const plan=marked && reviewPlan(p,lang,vm.today,markedIds);
      if(!marked) deck=api.deck(lang,level);
      run=read(p,lang,runKey());
      if(marked) {
        // Finishing a chosen subset must leave its result on screen. On
        // re-entry from home, resume today's unfinished daily cards instead.
        if(validRun(run) && run.pos===run.queue.length && plan.sameDay &&
          (plan.daily.done || (!changed && run.extra)) &&
          run.queue.every(id=>api.getEntry(id)?.band.startsWith(lang))) {
          run.again=run.again.filter(id=>markedIds.includes(id));
          draw();
          return;
        }
        if(!plan.queue.length) {
          root.innerHTML=`<h1>다시 볼 단어</h1><div class="flash-empty">${window.Harvest.fruit(true)}<h2>지금은 모아 둔 단어가 없어요.</h2>
            <p>단어 카드에서 ‘다시 볼래요’를 누르면 여기에 모여요.</p>${go("단어 보러 가기","flash","button primary")}</div>`;
          return;
        }
        if(!plan.resume || !run.queue.every(id=>api.getEntry(id)?.band.startsWith(lang))) {
          run=practiceRun(plan.queue,vm.today,plan.daily.done,plan.daily.ids);
        } else run.day=vm.today;
      } else if(!validRun(run) || !deck[run.offset] ||
          !run.queue.every(id=>api.getEntry(id)?.band===lang+level)) run=newRun(0);
      if(!marked) {
        if(advanceFlash && run.pos===run.queue.length) {
          run=newRun(run.offset+size>=deck.length?0:run.offset+size);
          save(p,lang,runKey(),run);
        }
        advanceFlash=false;
        run.again=run.again.filter(id=>markedIds.includes(id));
        remember(p,lang,"flash");
      }
      save(p,lang,runKey(),run);
      draw();
      if(JSON.stringify(p.flashCards)!==JSON.stringify(vm.profile.flashCards)) {
        // A fresh screen may itself have been opened as part of a commit.
        // A deliberate level change can be saved immediately, before leaving.
        writing(true);
        const rememberLevel=async()=>{
          if(!root.isConnected) return;
          try { await actions.flashSeen(lang,null,p.flashCards,p.id); }
          finally {
            writing(false);
            if(selected && root.isConnected && document.activeElement===document.body)
              root.querySelector("select")?.focus({preventScroll:true});
          }
        };
        if(selected) rememberLevel();
        else setTimeout(rememberLevel,0);
      }
    }
    const isNumeral=card=>card?.band==="ja0" && /^[一二三四五六七八九十零]$/u.test(card.term);
    function starterCue(card) {
      if(!card || marked || run.review) return "";
      if(card.band==="en0" && ["I","you","he","she","we","they"].includes(card.term))
        return "사람을 가리키는 말";
      if(isNumeral(card))
        return "숫자를 나타내는 한자";
      return "";
    }
    function draw(focus=false) {
      const card=api.getEntry(run.queue[run.pos]);
      const count=run.again.length;
      const more=marked && !card?otherCards():[];
      const button=(op,label,style="primary")=>`<button class="button ${style}" type="button" data-flash="${op}">${label}</button>`;
      const isLast=!marked && run.offset+size>=deck.length;
      const young=card?.band==="ko0", picture=young && card.picture;
      const cue=starterCue(card);
      const audioNote=young?'<p class="flash-audio-note" role="status"></p>':"";
      const example=card?.example ? `<details class="flash-context"><summary>예문 보기</summary><p lang="${lang}">${window.gradedExample(card.example,card.term,esc)}</p>
        ${card.translation && card.translation!==card.example?`<p>${esc(card.translation)}</p>`:""}<button type="button" data-flash="example">${icon("sound")} 예문 듣기</button></details>`:"";
      const art=revealed && card ? picture ? window.Picnic?.picture?.(card) :
        window.WordPictures?.courseArt(card,esc) : "";
      const answer=card && revealed ? `<div class="flash-answer${art?" flash-illustrated":""}">${art || (card.picture?`<span aria-hidden="true">${esc(card.picture)}</span>`:"")}
        <p>${esc(card.meaning)}</p>${card.gloss?`<small lang="en">${esc(card.gloss)}</small>`:""}</div>`:"";
      const nextCount=marked?Math.min(more.length,dailySize):Math.min(size,deck.length-run.offset-size);
      const next=marked ? (more.length?button("next","다른 "+nextCount+"장 더 보기"):"") :
        button("next",isLast?"처음부터 보기":"다음 "+nextCount+"장 보기");
      const restart=marked && !more.length && markedIds.length>count?
        button("restart","저장 카드 다시 보기","secondary"):"";
      const onlyRepeat=marked && !next && !restart;
      const repeat=count?button("repeat","표시한 "+count+"개 다시 보기",onlyRepeat?"secondary":"text-link"):"";
      const leave=go("오늘은 여기까지","lobby",next?"button secondary":"button primary");
      const summary=marked?(run.review?"다시 확인했어요":run.extra?"추가 복습 완료":"이번 복습 "+run.queue.length+"장 완료"):
        run.queue.length+"장 확인했어요";
      const details=markedIds.length?"이번에 표시한 단어 "+count+"개 · 총 "+markedIds.length+"개 보관 중":
        marked?"저장한 단어를 모두 확인했어요.":"이번에는 표시한 단어가 없어요.";
      const left=run.queue.length-run.pos;
      const hasReading=card?.reading && card.reading!==card.term;
      const hideReading=hasReading && lang==="ja" && !revealed;
      const giveHint=hideReading && card.band==="ja0" && !marked && !run.review;
      const knowLabel=young?"알아요":"먼저 떠올렸어요";
      const flipLabel=picture?icon("picture")+" 그림 보기":hideReading?"읽기와 뜻 보기":"뜻 보기";
      const hintTip="힌트가 필요했다면 ‘다시 볼래요’로 남겨요.";
      const tip=marked?"‘"+knowLabel+"’를 누르면 복습에서 빠져요.":
        picture?"낱말을 듣고 그림을 떠올려 봐요.":
        hideReading?"읽는 법과 뜻을 먼저 떠올려 보세요.":"뜻을 먼저 떠올린 뒤 확인해 보세요.";
      const deckLink=!marked && markedIds.length?
        go("저장한 단어 "+markedIds.length+"개","marked"):go("단계별 어휘 퀴즈","graded");
      root.innerHTML=`${header()}
        <div class="flash-progress"><span>${marked?(run.review?"다시 보기 ":run.extra?"추가 복습 ":"이번 복습 ")+run.pos+" / "+run.queue.length:run.review?"다시 보는 단어":(run.offset+1)+"–"+Math.min(deck.length,run.offset+size)+" / "+deck.length+"단어"}</span>
        <span aria-label="${run.pos}개 확인">${run.queue.map((_,i)=>window.Harvest.fruit(i<run.pos)).join("")}</span></div>
        ${card?`<article class="flash-sheet${young?" flash-young":""}${revealed?" is-open":""}">
          <small>${cue?cue+" · ":""}${left===1?"마지막 카드":run.pos+1+" / "+run.queue.length}</small>
          <h2 tabindex="-1" lang="${lang}"${card.id==="en/I"?' class="flash-capital-i"':isNumeral(card)?' class="flash-numeral"':""}>${esc(card.term)}</h2>
          ${hasReading && !hideReading?`<p lang="${lang}">${esc(card.reading)}</p>`:""}
          <div class="flash-tools">
            ${window.Spelling?.ipa(card.term,lang,true,card.meaning) || ""}
            <button type="button" data-flash="say"${audioBusy?' aria-busy="true"':""}>
              <span>${icon("sound")} ${young?"낱말 듣기":"듣기"}</span>
              <small class="voice-credit">AI 합성 음성</small>
            </button>
            ${giveHint?'<button type="button" data-flash="reading" aria-expanded="false">읽기 힌트</button>':""}
            ${revealed?audioNote:""}
          </div>
          ${revealed?"":audioNote}
          <div aria-live="polite">${answer}</div></article>
          <div class="flash-buttons">${revealed ?
            button("again",(young?icon("bookmark"):"")+"다시 볼래요","secondary")+button("know",(young?icon("check"):"")+knowLabel,"secondary")
            : button("flip",flipLabel,young?"secondary":"primary")}</div>
          <small class="flash-audio-notice" data-voice-status aria-live="polite"></small>
          ${revealed?example:""}`:
        `<article class="flash-sheet flash-finish">
          <h2 tabindex="-1">${summary}</h2>
          <p>${details}</p>
          <div class="flash-buttons">${next || restart || repeat}${leave}</div>
          ${onlyRepeat?"":repeat}
          ${run.queue.length>=2?`<div class="round-play">${window.RecallPlay.launchLabel(lang,run.queue.every(id=>api.getEntry(id).band==="ko0"),run.queue.length)}
            <button type="button" data-harvest>${window.Harvest.fruit(true)}<span>열매 따기<small>방금 본 단어로 짝 맞추기</small></span></button></div>`:""}
          ${studyWeek(vm)}</article>`}
        ${card && !revealed && !run.review && (giveHint || (run.pos===0 && !run.offset))?`<p class="flash-tip" aria-live="polite">${run.pos || run.offset?"":tip}</p>`:""}
        <footer>${deckLink}${card?go("메인으로","lobby"):""}</footer>
        ${temporary?"<p>이 탭에서만 이어 볼 수 있어요.</p>":""}`;
      const context=root.querySelector(".flash-context");
      if(context) context.ontoggle=()=>{
        if(context.open) context.scrollIntoView({block:"nearest",behavior:"instant"});
      };
      if(!card) {
        const round={source:"flash",phase:"done",queue:run.queue,size:run.queue.length};
        window.Harvest.bind(root,vm,{esc,icon,speak:actions.speak,round});
        window.RecallPlay.bind(root,vm,{esc,icon,speak:actions.speak,playPictureWord:actions.playPictureWord,stopYoungAudio:actions.stopYoungAudio,ids:run.queue,round,
          child:run.queue.every(id=>api.getEntry(id).band==="ko0"),next:marked?null:root.querySelector("[data-flash=next]")});
      }
      if(focus) {
        root.querySelector(".flash-sheet>h2").focus({preventScroll:true});
        window.scrollTo({top:0,behavior:"instant"});
      }
      bindLevel();
      root.onclick=e=>{
        const control=e.target.closest("[data-flash]");
        const op=control?.dataset.flash;
        if(!op) return;
        if(op==="say" && young) {
          if(audioBusy) return;
          audioBusy=true;
          root.querySelector("[data-flash=say]").setAttribute("aria-busy","true");
          root.querySelector(".flash-audio-note").textContent="";
          // Flipping the card replaces both elements during playback.
          const finish=()=>{
            audioBusy=false;
            root.querySelector("[data-flash=say]")?.removeAttribute("aria-busy");
          };
          return actions.playPictureWord(card.term,()=>{
            finish();
            const note=root.querySelector(".flash-audio-note");
            if(note) note.textContent=picture && !revealed?"소리가 안 나요. 그림을 봐요.":"소리가 안 나요.";
          },finish,finish);
        }
        if(op==="say")return window.WordSounds.play(actions,{...card,lang});
        if(op==="example"){
          if(lang==="ja" && window.WordSounds.example(actions,card.example,control))return;
          window.WordSounds.stop();
          return actions.speak(card.example,locale);
        }
        if(op==="reading" && giveHint) {
          const hint=root.querySelector("[data-flash=reading]");
          const show=hint.getAttribute("aria-expanded")!=="true";
          hint.setAttribute("aria-expanded",String(show));
          hint.innerHTML=show?'<span lang="ja">'+esc(card.reading)+'</span><span class="sr-only"> 읽기 힌트 접기</span>':"읽기 힌트";
          const guide=root.querySelector(".flash-tip");
          if(guide && show) guide.textContent=hintTip;
          root.querySelector("[data-flash=flip]").textContent=show?"뜻 보기":flipLabel;
          return;
        }
        if(saving) return;
        if(op==="flip") {
          revealed=true;draw();
          const rate=root.querySelector('[data-flash="again"]');
          rate.focus({preventScroll:true});
          rate.scrollIntoView({block:"nearest",behavior:"instant"});
          return;
        }
        if(op==="again" || op==="know") {
          if(!revealed || !card) return;
          markedIds=savedIds().filter(id=>id!==card.id);
          const history=read(p,lang,"history");
          const counts=history && typeof history==="object" && !Array.isArray(history)?history:{};
          if(op==="again") {
            run.again.push(card.id);
            markedIds.push(card.id);
            counts[card.id]=Math.min(Number.MAX_SAFE_INTEGER,(Number.isSafeInteger(counts[card.id])?counts[card.id]:0)+1);
          } else delete counts[card.id];
          save(p,lang,"history",counts);
          save(p,lang,"saved",markedIds);
          run.pos++;
          if(marked) {
            const daily=read(p,lang,"daily");
            const day=actions.today();
            if(run.day!==day) {
              // A tab may stay on the last card until after midnight.
              const ids=savedIds();
              const pending=run.queue.slice(run.pos).filter(id=>ids.includes(id));
              const rest=ids.filter(id=>id!==card.id && !pending.includes(id));
              run=practiceRun([card.id,...pending,...rest].slice(0,dailySize),day);
              run.pos=1;
              run.again=op==="again"?[card.id]:[];
            }
            if(daily?.day!==day || !daily.done) {
              const ids=daily?.day===day?daily.ids.slice():[];
              if(!ids.includes(card.id)) ids.push(card.id);
              const finished=run.pos===run.queue.length && !markedIds.some(id=>!ids.includes(id));
              save(p,lang,"daily",{day,ids,done:ids.length>=dailySize || finished});
            }
          }
        } else if(op==="repeat" || op==="next" || op==="restart") {
          if(card) return;
          if(marked) {
            const kept=new Set(markedIds), day=actions.today();
            const past=run.day===day?[...new Set([...(run.past||[]),...run.queue])].filter(id=>kept.has(id)):[];
            const queue=op==="repeat"?run.again:(op==="restart"?markedIds:more).slice(0,dailySize);
            if(!queue.length) return;
            run=practiceRun(queue,day,true,op==="restart"?[]:past,op==="repeat");
          } else if(op==="repeat") {
            run={offset:run.offset,queue:run.again,pos:0,again:[],review:true};
          } else run=newRun(isLast?0:run.offset+size);
        } else return;
        revealed=false;
        if(!marked) {save(p,lang,"level",level);remember(p,lang,"flash");}
        save(p,lang,runKey(),run);
        silence();
        const persisted=actions.flashSeen(lang,card?.term,p.flashCards,p.id);
        draw(true);
        writing(true);
        Promise.resolve(persisted).then(()=>{
          writing(false);
          app.querySelector(".flash-room .flash-sheet>h2")?.focus({preventScroll:true});
        });
      };
    }
    function header() {
      return `<div class="flash-head"><h1>${marked?"다시 볼 단어":"단어 카드"}</h1>${marked?go("카드로 돌아가기","flash"):`<select aria-label="단어 단계">${labels.map((s,i)=>`<option value="${i}" ${i===level?"selected":""}>${esc(s)}</option>`).join("")}</select>`}</div>`;
    }
    function bindLevel() {
      if(marked) return;
      root.querySelector("select").onchange=e=>{
        if(saving) return;
        advanceFlash=false;
        level=Number(e.target.value);
        revealed=false;
        start(true);
      };
    }
    async function loadMarked() {
      if(lang==="ko") api.loadYoungAudio();
      await api.loadCore(lang);
      // A mastered card leaves saved but can still appear in the previous
      // result and its games. A valid run's "again" is a subset of its queue.
      const practice=read(p,lang,"practice");
      const ids=saved(p,lang);
      if(validRun(practice)) ids.push(...practice.queue);
      if(!ids.every(id=>api.getEntry(id)?.band.startsWith(lang))) return api.load(lang);
      if(lang==="ko" && ids.some(id=>api.getEntry(id).band==="ko0")) await api.loadLevel(lang,0);
    }
    let request=0;
    function start(selected=false) {
      const ticket=++request;
      const show=()=>{
        if(!root.isConnected || ticket!==request) return;
        if(selected) save(p,lang,"level",level);
        open(selected);
      };
      const core=!marked && level<api.coreLevels[lang];
      if(core && lang==="ko" && level===0) api.loadYoungAudio();
      if(core?api.deck(lang,level):api.ready(lang)) return show();
      silence();
      root.onclick=null;
      root.innerHTML=header()+'<p role="status">단어장을 여는 중이에요.</p>';
      bindLevel();
      if(selected) root.querySelector("select").focus({preventScroll:true});
      const loading=marked?loadMarked():core?api.loadCore(lang):api.load(lang);
      loading.then(show,()=>{
        if(!root.isConnected || ticket!==request) return;
        root.innerHTML=header()+'<p role="status">단어장을 열지 못했어요.</p><button class="button secondary">다시 열기</button>';
        bindLevel();
        root.querySelector(".button.secondary").onclick=()=>start(selected);
      });
    }
    start();
  }
  window.Flash={bind,info,remember,valid,normalize};
})();
