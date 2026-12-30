/* Small letter sets use the same symbols and readings as the graded lessons. */
(() => {
  function shuffled(items) {
    const result = [...items];
    for (let i=result.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  // The same isolated clip is used on the example, the card and the retry.
  let current, context;
  function discardStandby(job){
    const player=job.standby;
    if(!player) return;
    job.standby=null;
    player.oncanplay=player.onerror=null;
    player.removeAttribute("src");
    player.load();
  }
  function clearWaiting(job) {
    discardStandby(job);
    const {button,timer,notice,deadline,message}=job;
    clearTimeout(job.rescue);
    job.reader?.abort();
    clearTimeout(timer);
    clearTimeout(notice);
    clearTimeout(deadline);
    if(message?.hasAttribute("data-preparing")) {
      message.removeAttribute("data-preparing");
      message.textContent="";
    }
    button?.removeAttribute("aria-busy");
  }
  function stopLetter() {
    if(!current) return;
    const {audio,source,button}=current;
    clearWaiting(current);
    current=null;
    audio?.pause();
    if(source) source.stop();
    button?.classList.remove("playing");
  }
  // A few media engines can play HTTP MP3s but reject inline and blob
  // sources and have no Web Audio decoder. The single-file version must
  // stay self-contained, even when served over HTTP.
  function pictureSource(lang,label,data){
    if(!data || !window.letterSources || window.AudioContext || window.webkitAudioContext ||
       !/^https?:$/.test(location.protocol)) return data;
    const slug=Array.from(label,c=>c.codePointAt(0).toString(16)).join("-");
    return new URL("picture-audio/"+lang+"-"+slug+".mp3",location.href).href;
  }
  function youngClip(label){
    return pictureSource("ko",label,window.youngClips?.[label] || window.youngStarterClips?.[label]);
  }
  function clipFor(sound,lang,slow=false) {
    if(lang==="en") {
      const clips=window.alphabetClips || window.letterSources?.en;
      const clip=clips && Object.hasOwn(clips,sound) ? clips[sound] : null;
      return clip ? new URL(clip,location.href).href : null;
    }
    if(lang==="ja") {
      // These introductory words have a dedicated file and can be cached offline.
      if(sound==="あさ" || sound==="あめ" || sound==="かさ")
        return window.WordSounds?.clip(sound,"ja") || null;
      // Each basic kana pair shares one pronunciation. Leave phrases to the sentence reader.
      if(!/^[ぁ-ゖァ-ヶ]$/.test(sound)) return null;
      const key=sound>="ァ"?String.fromCodePoint(sound.codePointAt(0)-0x60):sound;
      // Keep the pitch on both players, even if the device falls back to Web Audio.
      const clips=slow ? window.slowKanaClips || window.letterSources?.slowKana : window.kanaClips || window.letterSources?.ja;
      const clip=clips?.[key];
      return clip ? new URL(clip,location.href).href : null;
    }
    if(lang!=="ko") return null;
    const key=Array.from(sound,c=>c.codePointAt(0).toString(16)).join("-");
    const clip=window.portableJamo?.[key] || window.letterSources?.ko[key];
    return clip ? new URL(clip,location.href).href : null;
  }
  // Web Audio changes pitch if we simply turn down source.playbackRate.
  // For short speech clips, splice matching waveform periods (WSOLA) and
  // play the expanded buffer at its original sampling frequency.
  function stretchSpeech(context,input,rate){
    if(!(rate>=.6 && rate<1))return input;
    const hz=input.sampleRate, n=input.length;
    const hop=Math.round(.022*hz), fade=Math.round(.014*hz), radius=Math.round(.008*hz);
    if(n<hop+fade || n>hz*12 || !input.getChannelData || !context.createBuffer)return input;
    const frames=Math.round(n/rate), tracks=input.numberOfChannels;
    const expanded=context.createBuffer(tracks,frames,hz);
    const src=Array.from({length:tracks},(_,i)=>input.getChannelData(i));
    const out=src.map((channel,i)=>expanded.getChannelData(i));
    const stride=Math.max(1,Math.round(hz/8000));
    for(let pos=0;pos<frames;pos+=hop){
      const count=Math.min(hop+fade,frames-pos);
      const center=Math.min(n-count,Math.round(pos*rate));
      let pick=center;
      if(pos && count>=fade){
        const low=Math.max(0,center-radius),high=Math.min(n-count,center+radius);
        const choose=(start,end,step)=>{
          let best=-Infinity;
          for(let candidate=start;candidate<=end;candidate+=step){
            let prod=0,energy=1e-9;
            for(let j=0;j<fade;j+=stride){
              const a=out[0][pos+j],b=src[0][candidate+j];
              prod+=a*b;
              energy+=a*a+b*b;
            }
            const fit=2*prod/energy-.045*Math.abs(candidate-center)/radius;
            if(fit>best){pick=candidate;best=fit;}
          }
        };
        choose(low,high,stride);
        if(stride>1)choose(Math.max(low,pick-stride),Math.min(high,pick+stride),1);
      }
      for(let c=0;c<tracks;c++){
        const target=out[c],source=src[c];
        const mix=pos?Math.min(fade,count):0;
        for(let j=0;j<mix;j++)target[pos+j]+=(source[pick+j]-target[pos+j])*j/fade;
        target.set(source.subarray(pick+mix,pick+count),pos+mix);
      }
    }
    return expanded;
  }
  function playLetter(button,lang="ko",sound=button.dataset.sound,options={}) {
    const uri=options.clip || clipFor(sound,lang,options.slow);
    if(!uri) return false;
    // A second tap during buffering must not send us back to the start.
    if(button && current?.button===button && current.uri===uri && !current.started) return true;
    stopLetter();
    window.speechSynthesis?.cancel();
    document.querySelectorAll("audio").forEach(a=>{if(!a.paused)a.pause();});
    const message=button?.closest("study-letters, .hangul-demo, .alphabet-demo, foundation-reading, .lesson-cover, .corrections")?.querySelector("[data-letter-status]") ||
      document.querySelector(".notice");
    if(message) message.textContent="";
    const job=current={button,uri,message};
    if(button) {
      button.setAttribute("aria-busy","true");
      job.notice=setTimeout(()=>{
        if(current!==job || job.started || !message?.hasAttribute("data-letter-status")) return;
        message.setAttribute("data-preparing","");
        message.textContent="소리 준비 중";
      },300);
    }
    const started=()=>{
      if(current!==job || job.started) return;
      if(button && !button.isConnected) return stopLetter();
      job.started=true;
      clearWaiting(job);
      button?.classList.add("playing");
      options.started?.();
    };
    const done=()=>{
      if(current!==job) return;
      stopLetter();
      options.ended?.();
    };
    const fail=()=>{
      if(current!==job) return;
      stopLetter();
      if(options.failed) return options.failed();
      if(message) message.textContent="소리가 안 나요. 다시 눌러 주세요.";
    };
    // Do not leave a silent button busy if the connection or decoder hangs.
    job.deadline=setTimeout(fail,9600);
    // Prime the second decoder during the same user gesture on mobile.
    try {
      const AudioCtx=window.AudioContext || window.webkitAudioContext;
      if(AudioCtx && (!context || context.state==="closed")) context=new AudioCtx();
      if(context?.state==="suspended") context.resume().catch(()=>{});
    } catch { context=null; }
    // A browser that is still waiting for the first bytes can recover without
    // abandoning the native player. Both paths share one backup transfer.
    let pendingCopy;
    function waitingForData(){
      const a=job.audio;
      return !a.paused && a.networkState===a.NETWORK_LOADING && a.readyState<a.HAVE_CURRENT_DATA && !a.currentTime;
    }
    function waitingForDecoder(){
      const a=job.audio;
      // The download may finish several event-loop turns before 'playing',
      // especially on a busy phone. Keep that working player until a copy
      // is actually ready, or until the original deadline is reached.
      return !a.paused && !a.error && !a.currentTime &&
        (a.networkState===a.NETWORK_IDLE || a.readyState>=a.HAVE_CURRENT_DATA);
    }
    async function prepareCopy(racing){
      if(!racing && context?.state==="suspended") {
        job.timer=setTimeout(fail,1800);
        await context.resume();
        clearTimeout(job.timer);
        if(current!==job) return;
      }
      if(context?.state!=="running") throw Error("Audio context unavailable");
      let bytes;
      if(uri.startsWith("data:")) {
        bytes=Uint8Array.from(atob(uri.slice(uri.indexOf(",")+1)),c=>c.charCodeAt(0)).buffer;
      } else {
        if(!racing) job.timer=setTimeout(fail,8000);
        if(window.AbortController) job.reader=new AbortController();
        const response=await fetch(uri,{signal:job.reader?.signal,cache:racing?"no-store":"default"});
        if(!response.ok) throw Error("Clip unavailable");
        bytes=await response.arrayBuffer();
        job.reader=null;
        if(!racing) clearTimeout(job.timer);
        if(current!==job || job.started) return;
      }
      return context.decodeAudioData(bytes);
    }
    function takeOver(){
      job.fallback=true;
      clearTimeout(job.timer);
      clearTimeout(job.rescue);
      job.audio?.pause();
    }
    async function playCopy(racing){
      if(!racing) takeOver();
      let copy;
      try {
        copy=await (pendingCopy ||= prepareCopy(racing));
      } catch {
        // A failed second request must not silence a slow, working first one.
        if(!racing) fail();
        return;
      }
      if(current!==job || job.started) return;
      if(racing) {
        if(job.fallback || !(waitingForData() || waitingForDecoder())) return;
        takeOver();
      }
      try {
        const source=job.source=context.createBufferSource();
        source.buffer=stretchSpeech(context,copy,options.rate);
        source.connect(context.destination);
        source.onended=done;
        source.start();
        started();
      } catch { fail(); }
    }
    function fallback(){
      if(current!==job || job.fallback) return;
      if(job.started) return fail();
      if(job.mediaRetry){
        if(!job.standby) return fail();
        job.mediaFailed=true;
        return;
      }
      return playCopy(false);
    }
    // A media-only browser may support MP3 over HTTP but reject blob and
    // data URLs. Keep the original until a second player can actually start.
    function retryMedia(url){
      job.mediaRetry=true;
      url.search="?playback=retry";
      const player=job.standby=new Audio();
      player.onerror=()=>{
        discardStandby(job);
        if(job.mediaFailed) fail();
      };
      player.oncanplay=()=>{
        if(current!==job || job.standby!==player) return;
        if(job.started || (!job.mediaFailed && !waitingForData())) return discardStandby(job);
        player.oncanplay=null;
        job.standby=null;
        takeOver();
        job.audio=player;
        startMedia(player,true);
      };
      player.preload="auto";
      player.src=url.href;
    }
    function rescue(){
      if(current!==job || job.started || job.fallback) return;
      if(!waitingForData() && !waitingForDecoder()) return;
      const url=new URL(uri,location.href);
      if(url.origin===location.origin && /^https?:$/.test(url.protocol) &&
          /^\/(?:jamo|alphabet|kana|audio|voices|listen|orders|picture-audio|picture-lines)\/.+\.mp3$/.test(url.pathname)){
        if(context?.state==="running") playCopy(true);
        else if(!url.search && waitingForData()) retryMedia(url);
      }
    }
    function startMedia(audio,retry=false){
      if(options.rate && options.rate!==1) {
        audio.preservesPitch=true;
        audio.playbackRate=options.rate;
      }
      const active=()=>current===job && (retry || !job.fallback);
      const rejected=retry?fail:fallback;
      audio.onended=()=>{if(active()) done();};
      audio.onerror=rejected;
      audio.onplaying=()=>{if(active()) started();else audio.pause();};
      audio.play().catch(rejected);
    }
    try {
      const audio=job.audio=new Audio(uri);
      // onLine alone is unreliable after an offline reload. Use the cache
      // as a hint, and fetch through the active worker for the current version.
      let checkedCache=false;
      async function tryStoredCopy(){
        if(!context || checkedCache)return;
        checkedCache=true;
        if(navigator.onLine===false || uri.startsWith("data:"))return fallback();
        try {
          if(!navigator.serviceWorker?.controller || !window.caches)return;
          const url=new URL(uri,location.href);
          const letter=/^\/(?:jamo|alphabet|kana)\//.test(url.pathname);
          const match=await caches.match(letter?"./letter-bank.js":url.href);
          if(match?.ok && !job.started && waitingForData())fallback();
        } catch { /* A restricted cache must not interrupt the original request. */ }
      }
      const check=()=>{
        if(current!==job || job.started || job.fallback || audio.currentTime>0) return;
        if(waitingForData() || waitingForDecoder()) {
          job.timer=setTimeout(check,400);
          // A short delay needs no second download. If still stuck at ~3.2s,
          // race the same local clip without extending the original deadline.
          job.rescue ||= setTimeout(rescue,1600);
          if(waitingForData())tryStoredCopy();
        } else fallback();
      };
      job.timer=setTimeout(check,1600);
      startMedia(audio);
    } catch { fallback(); }
    return true;
  }
  function readingButtons(lang,items) {
    return `<div class="alphabet-demo${lang==="ja"?" kana-demo":""}"><p>한 칸씩 눌러 들어 보세요.</p>
      <div class="alphabet-sounds">${items.map(([sound,label])=>
        `<button type="button" data-action="letterSound" data-sound="${sound}"><b lang="${lang}">${sound}</b><span>${label}</span><span class="sr-only"> 듣기</span></button>`).join("")}</div>
      <small>AI 합성 음성</small><p role="status" data-letter-status></p></div>`;
  }
  function englishDemo(position=0) {
    const sets=[["A","apple","ant"],["G","Z"],["G","goat","Z","zebra"]];
    const labels={A:"에이",apple:"사과",ant:"개미",G:"/dʒiː/",Z:"/ziː/",goat:"염소",zebra:"얼룩말"};
    return readingButtons("en",sets[position].map(sound=>[sound,labels[sound]]));
  }
  function kanaDemo(position=0) {
    return readingButtons("ja",position?
      [["め","메"],["あめ","비"],["か","카"],["かさ","우산"]]:
      [["あ","아"],["さ","사"],["あさ","아침"]]);
  }
  function kanaSeries(player) {
    return `<details class="kana-series"><summary>다른 목소리로 이어 듣기</summary>${player}</details>`;
  }
  function bindSeries(root) {
    const series=root.querySelector(".kana-series");
    if(!series)return;
    const audio=series.querySelector("audio");
    audio.onplay=stopLetter;
    const pause=()=>{if(!series.open || series.parentElement.closest("details:not([open])"))audio.pause();};
    series.addEventListener("toggle",pause);
    series.parentElement.closest("details")?.addEventListener("toggle",pause);
  }
  function demo(second=false) {
    const parts=second?[["ㄴ","니은"],["ㅏ","아"],["나","나"]]:[["ㄱ","기역"],["ㅏ","아"],["가","가"]];
    return `<div class="hangul-demo"><p>듣고 싶은 글자를 눌러요.</p>
      <div class="hangul-sounds">${parts.map(([glyph,sound],i)=>
        `${i?`<span aria-hidden="true">${i===1?"+":"="}</span>`:""}<button type="button" data-action="letterSound" data-sound="${sound}"><b>${glyph}</b><span>${i===2?"읽기":sound}</span><span class="sr-only">${i===2?" 예시 듣기":" 듣기"}</span></button>`).join("")}</div>
      <small>AI 합성 음성</small><p role="status" data-letter-status></p></div>`;
  }
  window.hangulAudio={play:playLetter,stop:stopLetter,demo,englishDemo,kanaDemo,kanaSeries,bindSeries,clipFor,youngClip,pictureSource};
  class StudyLetters extends HTMLElement {
    static get observedAttributes() {return ["data-completed"];}
    attributeChangedCallback() {
      const index=this.querySelector(".letter-index");
      if(this.decks && index) index.outerHTML=this.indexMarkup(index.open);
    }
    connectedCallback() {
      this.decks=window.studyLetters[this.dataset.code];
      this.deckIndex=Number(this.dataset.deck||0);
      this.groupIndex=Number(this.dataset.group||0);
      this.showCards();
      this.onchange=event=>{
        if (event.target.matches('[name="alphabet"]')) {
          this.deckIndex=Number(event.target.value);
          this.groupIndex=0;
        } else if (event.target.matches('[name="letter-set"]')) {
          this.groupIndex=Number(event.target.value);
        } else return;
        this.showCards();
      };
      this.onclick=event=>{
        const button=event.target.closest("button");
        if (!button) return;
        if (button.hasAttribute("data-letter-group")) {
          const [deck,group]=button.dataset.letterGroup.split("-").map(Number);
          if(!this.decks[deck]?.groups[group]) return;
          this.deckIndex=deck;
          this.groupIndex=group;
          this.showCards();
          this.querySelector('[data-action="letterSound"]')?.focus({preventScroll:true});
          this.closest(".letter-table")?.scrollIntoView({block:"start",behavior:"instant"});
          return;
        }
        if (button.hasAttribute("data-learn")) this.showCards();
        if (button.hasAttribute("data-recall")) {
          this.reverse=button.dataset.recall==="reverse";
          this.queue=shuffled(this.group.cards);
          this.remembered=new Set();
          this.misses=new Map();
          this.ask();
        }
        if (button.hasAttribute("data-pick-letter")) this.answer(button);
        if (button.hasAttribute("data-next-letter")) this.ask();
      };
    }
    get deck() {return this.decks[this.deckIndex];}
    get group() {return this.deck.groups[this.groupIndex];}
    options(items,selected) {
      return items.map((item,i)=>`<option value="${i}" ${selected===i?"selected":""}>${item.name}</option>`).join("");
    }
    indexMarkup(open=false) {
      const completed=new Set((this.dataset.completed || "").split(/[,\s]+/).filter(key=>{
        if(!/^(0|[1-9]\d*)-(0|[1-9]\d*)$/.test(key)) return false;
        const [deck,group]=key.split("-").map(Number);
        return Boolean(this.decks[deck]?.groups[group]);
      }));
      const total=this.decks.reduce((count,deck)=>count+deck.groups.length,0);
      return `<details class="letter-index" ${open?"open":""}>
        <summary><span>전체 글자 보기</span><small data-letter-index-total>${completed.size}/${total}묶음 완료</small></summary>
        <p class="letter-index-note">배울 글자가 있는 줄을 눌러요. 마친 묶음에는 체크 표시가 있어요.</p>
        <div class="letter-index-decks">${this.decks.map((deck,d)=>{
          const count=deck.groups.filter((_,g)=>completed.has(d+"-"+g)).length;
          return `<section aria-label="${deck.name} 묶음"><h3>${deck.name}<small>${count}/${deck.groups.length}묶음 완료</small></h3>
            <ul>${deck.groups.map((group,g)=>{
              const key=d+"-"+g,done=completed.has(key),current=d===this.deckIndex && g===this.groupIndex;
              return `<li><button type="button" data-letter-group="${key}" data-complete="${done}" ${current?'aria-current="true"':""}>
                <span class="letter-index-row"><strong>${group.name}</strong><span class="letter-index-state">${done?'<span aria-hidden="true">✓ </span>묶음 완료':"기록 전"}</span></span>
                <span class="letter-index-glyphs" data-letter-index-glyphs lang="${this.dataset.code}">${group.cards.map(card=>card.glyph).join(" ")}</span>
                <small>${group.cards.length}자${current?" · 지금 보는 묶음":""}</small></button></li>`;
            }).join("")}</ul></section>`;
        }).join("")}</div></details>`;
    }
    showCards() {
      const indexOpen=this.querySelector(".letter-index")?.open || false;
      const locale=this.dataset.code;
      const title=this.closest(".letter-table")?.querySelector("h2");
      if(title) {
        title.textContent=this.deck.name+" · "+this.group.name;
        const jump=this.closest(".page-basics")?.querySelector(".page-heading [data-basics-jump=letters]");
        if(jump) jump.firstChild.textContent=this.group.name+" 글자표 ";
      }
      const tip=locale==="en"?"위는 글자 이름, 아래는 낱말이에요. 하나씩 눌러 들어 보세요.":locale==="ja"?"눌러서 듣고, 소리가 같은 히라가나와 가타카나를 짝지어 봐요.":"글자를 누르면 이름만 들려요. 듣고 따라 해 보세요.";
      stopLetter();
      this.innerHTML=`<p class="letter-tip">${tip}</p><div class="letter-select"><label>문자<select name="alphabet">${this.options(this.decks,this.deckIndex)}</select></label><label>묶음<select name="letter-set">${this.options(this.deck.groups,this.groupIndex)}</select></label></div>
        ${locale==="en"?`<div class="alphabet-pairs">${this.group.cards.map(card=>`<div>
          <button type="button" data-action="letterSound" data-sound="${card.sound}"><b lang="en">${card.glyph}</b><span>${card.reading}</span><span class="sr-only"> 이름 듣기</span></button>
          <button type="button" data-action="letterSound" data-sound="${card.word}"><b lang="en">${card.word}</b><span>${card.meaning} · ${card.phoneme}</span><span class="sr-only"> 듣기</span></button>
        </div>`).join("")}</div>`:`<div class="letter-cards">${this.group.cards.map(card=>`<button type="button" data-action="letterSound" data-sound="${card.sound}"><b lang="${locale}">${card.glyph}</b><span>${card.reading}</span>${locale==="ko"?"":`<small>${card.note}</small>`}<span class="sr-only"> 듣기</span></button>`).join("")}</div>`}
        <small>AI 합성 음성</small><p role="status" data-letter-status></p>
        <div class="letter-actions"><button type="button" class="button secondary" data-recall="forward">글자 보고 ${locale==="ko"?"이름":locale==="ja"?"로마자":"읽기"} 맞히기</button><button type="button" class="button secondary" data-recall="reverse">${locale==="ko"?"이름":locale==="ja"?"로마자":"읽기"} 보고 글자 찾기</button></div>${this.indexMarkup(indexOpen)}`;
    }
    ask() {
      stopLetter();
      const card=this.queue.shift();
      if (!card) {
        this.innerHTML=`<p class="letter-finish" role="status">${this.group.cards.length}자를 모두 맞혔어요.${this.misses.size?`<span>놓친 ${this.misses.size}자도 다시 맞혔어요.</span>`:""}</p><div class="letter-actions"><button type="button" class="button primary" data-finish-letters>완료하고 기록하기</button><button type="button" class="button secondary" data-learn>글자표로 돌아가기</button></div>`;
        if(this.misses.size) {
          this.insertAdjacentHTML("beforeend",'<details class="round-mistakes"><summary>내 답과 정답 비교</summary></details>');
          this.showCorrections(this.querySelector("details"),[...this.misses.values()].map(row=>({...row,recovered:true})));
        }
        this.insertAdjacentHTML("beforeend",this.indexMarkup());
        this.querySelector("button").focus({preventScroll:true});
        this.closest(".letter-table")?.scrollIntoView({block:"start",behavior:"instant"});
        return;
      }
      this.current=card;
      const sameSet=shuffled(this.group.cards.filter(c=>c!==card));
      const remaining=shuffled(this.deck.groups.flatMap(g=>g.cards).filter(c=>c!==card && !sameSet.includes(c)));
      this.choices=shuffled([card,...[...sameSet,...remaining].slice(0,3)]);
      this.innerHTML=`<div class="letter-test"><button type="button" class="button quiet" data-learn>글자표</button>
        <p class="recall-count">기억한 글자 ${this.remembered.size} / ${this.group.cards.length}</p><progress aria-label="기억한 글자" value="${this.remembered.size}" max="${this.group.cards.length}"></progress><h3 tabindex="-1">${this.reverse?"어떤 글자일까요?":this.dataset.code==="ko"?"이 글자의 이름은?":this.dataset.code==="ja"?"로마자로 어떻게 쓸까요?":"어떻게 읽을까요?"}</h3>
        <strong class="letter-prompt">${this.reverse?card.reading:card.glyph}</strong>
        <div class="letter-actions">${this.choices.map((c,i)=>`<button type="button" class="button secondary" data-pick-letter="${i}">${this.reverse?c.glyph:c.reading}</button>`).join("")}</div>
        <p role="status"></p><p data-letter-status aria-live="polite"></p></div>`;
      this.querySelector("h3").focus({preventScroll:true});
      this.querySelector(".letter-test").scrollIntoView({block:"start",behavior:"instant"});
    }
    answer(button) {
      if (button.disabled) return;
      const card=this.current;
      const correct=this.choices[Number(button.dataset.pickLetter)]===card;
      if (correct) this.remembered.add(card);
      else {
        this.queue.push(card);
        if(!this.misses.has(card)) {
          const label=c=>this.reverse?c.glyph:c.reading;
          this.misses.set(card,{prompt:this.reverse?card.reading:card.glyph,
            letterSound:card.sound,
            mine:button.textContent,answer:label(card),options:this.choices.map(label),explain:card.note});
        }
      }
      this.querySelectorAll("[data-pick-letter]").forEach(b=>b.disabled=true);
      this.querySelector('[role="status"]').textContent=(correct?"맞았어요. ":"다시 기억해 봐요. ")+card.glyph+" · "+card.reading+" · "+card.note;
      this.querySelector(".letter-test").insertAdjacentHTML("beforeend",`<div class="letter-actions"><button type="button" class="button quiet" data-action="letterSound" data-sound="${card.sound}">다시 듣기</button><button type="button" class="button primary" data-next-letter>계속</button></div>`);
      const next=this.querySelector("[data-next-letter]");
      next.focus({preventScroll:true});
      next.scrollIntoView({block:"nearest",behavior:"instant"});
    }
  }
  customElements.define("study-letters",StudyLetters);

  // Keep this short reading lesson separate from the existing letter recall queue.
  class FoundationReading extends HTMLElement {
    connectedCallback() {
      this.locale=this.dataset.code;
      this.material=window.foundationReading?.[this.locale];
      if (!this.material) return;
      this.position=0;
      this.misses=new Map();
      const escape=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
      this.escape=escape;
      const source=window.portableAudio?.["foundation-"+this.locale] || window.foundationAudio?.[this.locale];
      const recording=this.locale!=="ja"?"":`<div class="audio-block"><audio controls preload="metadata" src="${escape(source)}" aria-label="기초 글자와 낱말 발음 · elevenlabs.io" title="기초 글자와 낱말 발음 · elevenlabs.io"></audio><div class="letter-actions"><button type="button" class="button quiet" data-foundation-replay>처음부터 다시 듣기</button></div><p data-foundation-audio-status role="status"></p><details><summary>발음 원문 보기</summary><p lang="${this.locale}">${escape(this.material.transcript)}</p></details></div>`;
      this.innerHTML=`<section class="foundation-reading" aria-label="글자에서 낱말로 읽기"><h2 tabindex="-1">글자에서 낱말로</h2><div data-foundation-panel></div>${recording?kanaSeries(recording):""}</section>`;
      this.onclick=event=>{
        const button=event.target.closest("button");
        if (!button || !this.contains(button)) return;
        if (button.hasAttribute("data-foundation-replay")) {
          stopLetter();
          const audio=this.querySelector("audio");
          this.querySelector("[data-foundation-audio-status]").textContent="";
          audio.currentTime=0;
          audio.play().catch(()=>{
            this.querySelector("[data-foundation-audio-status]").textContent="재생하지 못했어요. 오디오 재생 버튼으로 다시 들어 보세요.";
          });
        }
        if (button.hasAttribute("data-foundation-try")) this.render(true);
        if (button.hasAttribute("data-foundation-pick")) this.answer(button);
        if (button.hasAttribute("data-foundation-next")) {this.position++;this.render();}
        if (button.hasAttribute("data-foundation-restart")) {this.position=0;this.misses.clear();this.render();}
      };
      this.render();
    }
    picture(lesson,compare=false) {
      const picture=lesson.picture, escape=this.escape;
      if (!picture) return "";
      const visual=picture.scene==="morning" ? `<img src="morning.webp" width="920" height="613" alt="${escape(picture.alt)}">` :
        ["apple","우산"].includes(picture.tile) ? `<span class="picture-tile tile-${picture.tile}" role="img" aria-label="${escape(picture.alt)}"></span>` : "";
      if(compare && lesson.compare) {
        const word=escape(lesson.compare);
        return `<figure class="foundation-picture"><button type="button" data-action="letterSound" data-sound="${word}">${visual}<span>${word} 듣기</span></button></figure>`;
      }
      return visual ? `<figure class="foundation-picture">${visual}<figcaption>${escape(picture.label)}</figcaption></figure>` : "";
    }
    // Only a completed sound or an explicit text reveal unlocks the choices.
    listenFirst(panel,lesson) {
      const speaker=panel.querySelector("[data-kana-prompt]");
      const written=panel.querySelector("[data-kana-text]");
      const status=panel.querySelector("[data-letter-status]");
      const unlock=()=>{
        if(!speaker.isConnected || panel.querySelector("[data-foundation-feedback]"))return;
        panel.querySelectorAll("[data-foundation-pick]").forEach(b=>b.disabled=false);
      };
      const show=()=>{
        if(!speaker.isConnected)return;
        written.querySelector("strong").textContent=lesson.listen;
        unlock();
      };
      const fallback=()=>{
        if(!speaker.isConnected)return;
        status.textContent="소리가 안 나서 글자를 보여 드릴게요.";
        written.open=true;
        show();
      };
      written.ontoggle=()=>{
        if(written.open && speaker.isConnected){
          if(speaker.matches(".playing,[aria-busy=true]"))stopLetter();
          show();
        }
      };
      speaker.onclick=()=>{
        if(!playLetter(speaker,"ja",lesson.listen,{ended:unlock,failed:fallback}))fallback();
      };
    }
    render(trying=false) {
      const panel=this.querySelector("[data-foundation-panel]");
      const lesson=this.material.lessons[this.position], escape=this.escape;
      if(!trying)this.attempt=0;
      const series=this.querySelector(".kana-series");
      if(series) {
        series.querySelector("audio").pause();
        series.open=false;
        series.hidden=trying || !lesson;
      }
      stopLetter();
      if (!lesson) {
        panel.innerHTML=`<p role="status">읽기 연습을 마쳤어요.</p>
          <button type="button" class="button primary" data-basics-jump="letters">글자표에서 연습하기</button>
          <button type="button" class="text-link" data-foundation-restart>읽기 예시 다시 보기</button>`;
        if(this.misses.size) {
          panel.insertAdjacentHTML("beforeend",'<details class="round-mistakes"><summary>내 답과 정답 비교</summary></details>');
          this.showCorrections(panel.querySelector(".round-mistakes"),[...this.misses.values()].map(row=>({...row,recovered:true})));
        }
        panel.querySelector("button").focus();
        return;
      }
      const step=`<p class="lesson-position">${trying?"연습":"읽기 예시"} ${this.position+1} / ${this.material.lessons.length}</p>`;
      if(trying) {
        // A fresh prompt cannot show the worked example or name an audio-only answer.
        const listenFirst=this.locale==="ja" && lesson.listen;
        const sound=listenFirst?`<div class="listen-prompt kana-prompt">
          <button type="button" class="button quiet" data-kana-prompt>낱말 듣기</button>
          <details data-kana-text><summary>글자로 보기</summary><strong lang="ja"></strong></details>
          <p role="status" data-letter-status></p></div>`:lesson.listen?`<div class="listen-prompt">
          <button type="button" class="button quiet" data-action="letterSound" data-sound="${escape(lesson.listen)}">${lesson.hint?"글자 이름":escape(lesson.listen)} 듣기</button>
          ${lesson.hint?`<details><summary>소리 대신 글로 보기</summary>${escape(lesson.hint)}</details>`:""}
          <p role="status" data-letter-status></p></div>`:"";
        const choices=lesson.choices.map((_,i)=>{
          const index=(i+this.attempt)%lesson.choices.length;
          return `<button type="button" class="button secondary" data-foundation-pick="${index}"${listenFirst?" disabled":""}>${escape(lesson.choices[index])}</button>`;
        }).join("");
        panel.innerHTML=step+`<div data-foundation-question><h3 tabindex="-1">${escape(lesson.prompt)}</h3>
          ${sound}<div class="letter-actions">${choices}</div>
          <div data-foundation-followup></div></div>`;
        if(listenFirst)this.listenFirst(panel,lesson);
      } else {
        const sounds=this.locale==="ko"?demo(this.position===1):this.locale==="en"?englishDemo(this.position):kanaDemo(this.position);
        panel.innerHTML=step+`<h3 tabindex="-1">${escape(lesson.title)}</h3>${sounds}
          <div class="worked-example">${this.picture(lesson)}<div><p>${escape(lesson.explain)}</p>
          <strong>${escape(lesson.worked)}</strong></div></div>
          <button type="button" class="button primary" data-foundation-try>읽어 보고 연습하기</button>`;
      }
      if(trying || this.position) {
        panel.querySelector("h3").focus({preventScroll:true});
        this.querySelector(".foundation-reading").scrollIntoView({block:"start",behavior:"instant"});
      }
    }
    answer(button) {
      if (button.disabled) return;
      stopLetter();
      const lesson=this.material.lessons[this.position], escape=this.escape;
      const picked=Number(button.dataset.foundationPick);
      const correct=picked===lesson.answer;
      if(!correct)this.attempt++;
      if(!correct && !this.misses.has(lesson)) this.misses.set(lesson,{
        prompt:lesson.hint?lesson.prompt+" "+lesson.hint:lesson.prompt,mine:button.textContent,answer:lesson.choices[lesson.answer],
        options:lesson.choices,explain:lesson.feedback
      });
      this.querySelectorAll("[data-foundation-pick]").forEach(item=>item.disabled=true);
      button.classList.add(correct?"picked-right":"picked-wrong");
      const followup=this.querySelector("[data-foundation-followup]");
      const label=this.position+1===this.material.lessons.length?"읽기 연습 마치기":"다음 예시 배우기";
      const comparison=!correct && lesson.readings?`<div class="kana-difference alphabet-demo">
        ${[lesson.answer,picked].map((id,i)=>{
          const sound=escape(lesson.readings[id]);
          return `<button type="button" data-action="letterSound" data-sound="${sound}" aria-label="${i?"내 선택":"정답"} ${sound} 듣기">
            <span>${i?"내 선택":"정답"}</span> <b lang="ja">${sound}</b><span> 듣기</span></button>`;
        }).join("")}<p role="status" data-letter-status></p></div>`:"";
      followup.innerHTML=`<div class="worked-example">${this.picture(lesson,true)}
        <p tabindex="-1" data-foundation-feedback role="status"><strong>${correct?"맞았어요.":"정답 · "+escape(lesson.choices[lesson.answer])}</strong> ${escape(lesson.feedback)}</p></div>${comparison}
        ${correct?`<button type="button" class="button primary" data-foundation-next>${label}</button>`:'<button type="button" class="button primary" data-foundation-try>다시 고르기</button>'}`;
      followup.querySelector("[data-foundation-feedback]").focus({preventScroll:true});
      followup.scrollIntoView({block:"nearest",behavior:"instant"});
    }
  }
  customElements.define("foundation-reading",FoundationReading);

  const pictures = new Map(Object.entries(window.MalssiYoungWords).map(([term,material])=>[term,material.description]));
  let pictureSheet="early-pictures.webp";
  class PictureWords extends HTMLElement {
    connectedCallback() {
      this.words = window.MALSSI_WORDS.filter(word => word.lang === "ko" && word.level === 0 && pictures.has(word.term));
      const ordered = this.dataset.order.split(",");
      this.round = this.words.slice().sort((a,b) => ordered.indexOf(a.id) - ordered.indexOf(b.id)).slice(0,3);
      this.index = 0;
      this.targets = this.round;
      this.missed = new Set();
      this.finished = false;
      this.draw();
      this.onclick = event => {
        const choice = event.target.closest("[data-picture-choice]");
        if (choice) {
          // This component owns ID-valued choices. The separate picture-card
          // screen delegates numeric choices at the app root.
          event.stopPropagation();
          this.choose(choice);
          return;
        }
        if (event.target.closest("[data-picture-redo]")) {
          this.targets = [...this.missed];
          this.missed.clear();
          this.index = 0;
          this.finished = false;
          this.draw();
          this.querySelector("[data-picture-sound]").focus();
          return;
        }
        if (event.target.closest("[data-picture-next]")) {
          this.index++;
          this.draw();
          this.querySelector("[data-picture-sound]").focus();
        }
      };
    }
    bindAudio(play,stop) {
      this.playWord=play;
      this.stopWord=stop;
      const lesson=this.closest(".picture-lesson");
      if(!lesson) window.GradedVocab.loadYoungAudio();
      else lesson.ontoggle=()=>{
        if(lesson.open) window.GradedVocab.loadYoungAudio();
        else this.cancel();
      };
    }
    disconnectedCallback() { this.cancel(); }
    cancel() {
      if(this.playing) this.stopWord?.();
    }
    draw() {
      this.cancel();
      this.dataset.waiting="";
      this.solved=false;
      this.loaded=false;
      const word = this.targets[this.index];
      const others = shuffled(this.words.filter(w => w !== word)).slice(0,2);
      this.innerHTML = `<div class="picture-heading"><h2>${this.targets===this.round?"듣고 그림 찾기":"다시 찾기"}</h2><b>${this.index + 1} / ${this.targets.length}</b></div>
        <div class="picture-controls">
          <button class="button primary picture-listen" type="button" data-picture-sound><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></svg><span>낱말 듣기</span></button>
          <button class="button secondary" type="button" data-picture-hint><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 18 5-4 3 2 5-6 6 7"/></svg>그림 힌트</button>
        </div>
        <p role="status">그림을 꺼내고 있어요.</p>
        <div class="picture-options">${shuffled([word,...others]).map(w => `<button type="button" data-picture-choice="${w.id}" aria-label="${pictures.get(w.term)} 고르기"><span class="picture-tile tile-${w.term}" role="img" aria-label="${pictures.get(w.term)}"></span></button>`).join("")}</div>
        <div class="picture-next"></div><details><summary>글자로 보기</summary><p>${word.term}</p></details>`;
      const sound=this.querySelector("[data-picture-sound]");
      const hint=this.querySelector("[data-picture-hint]");
      const status=this.querySelector('[role="status"]');
      const detail=this.querySelector("details");
      const showHint=failed=>{
        if(this.solved)return;
        this.cancel();
        delete this.dataset.waiting;
        sound.classList.replace("primary","secondary");
        if(hint.isConnected) {
          const focused=document.activeElement===hint;
          hint.outerHTML=`<span class="picture-sample"><span class="picture-tile tile-${word.term}" role="img" aria-label="${pictures.get(word.term)}"></span></span>`;
          if(focused) this.querySelector("[data-picture-choice]:enabled")?.focus({preventScroll:true});
        }
        status.textContent=(failed?"소리가 안 나요. ":"")+"같은 그림을 찾아요.";
      };
      const ready=()=>{
        delete this.dataset.waiting;
        if(!this.solved && hint.isConnected)status.textContent="어떤 그림일까요?";
      };
      detail.ontoggle=()=>{if(detail.open)ready();};
      hint.onclick=()=>showHint(false);
      sound.onclick=()=>{
        this.cancel();
        this.playing=true;
        sound.setAttribute("aria-busy","true");
        sound.lastElementChild.textContent="듣는 중";
        const reset=()=>{
          this.playing=false;
          sound.removeAttribute("aria-busy");
          sound.lastElementChild.textContent="다시 듣기";
        };
        this.playWord(word.term,()=>{
          reset();
          if(this.solved) return;
          showHint(true);
        },()=>{reset();ready();},reset);
      };
      const image=new Image();
      image.onload=()=>{
        if(!sound.isConnected) return;
        // On retry the stylesheet may still hold the failed request. Point
        // all tiles (including later hints and retries) at the image that loaded.
        this.style.setProperty("--picture-sheet",'url("'+image.src+'")');
        this.loaded=true;
        if(this.hasAttribute("data-waiting"))status.textContent="소리를 듣고 그림을 골라요.";
      };
      image.onerror=()=>{
        if(!sound.isConnected) return;
        status.textContent="그림을 열지 못했어요.";
        const box=this.querySelector(".picture-options");
        box.innerHTML='<button type="button" class="button secondary" data-picture-reload>그림 다시 열기</button>';
        box.firstElementChild.onclick=()=>{
          if(!pictureSheet.startsWith("data:")) {
            const retry=new URL(pictureSheet,location.href);
            retry.searchParams.set("retry",String(Date.now()));
            pictureSheet=retry.href;
          }
          this.draw();
        };
      };
      image.src=pictureSheet;
    }
    choose(choice) {
      const word = this.targets[this.index], status = this.querySelector('[role="status"]');
      if(!this.loaded || this.solved || choice.disabled) return;
      if(this.hasAttribute("data-waiting") && !this.querySelector("details").open) {
        const sound=this.querySelector("[data-picture-sound]");
        sound.focus({preventScroll:true});
        if(!this.playing) sound.click();
        else status.textContent="다 듣고 골라요.";
        return;
      }
      if (choice.dataset.pictureChoice !== word.id) {
        this.missed.add(word);
        choice.disabled = true;
        status.textContent = "다른 그림을 골라 봐요.";
        return;
      }
      this.querySelectorAll("[data-picture-choice]").forEach(b => {b.disabled = true;});
      this.solved=true;
      delete this.dataset.waiting;
      choice.dataset.found = "true";
      status.textContent = word.example;
      this.querySelector("[data-picture-hint]")?.replaceWith(Object.assign(document.createElement("strong"),{textContent:word.term}));
      this.finished = this.index === this.targets.length - 1;
      this.querySelector(".picture-next").innerHTML = this.finished
        ? '<button type="button" class="button primary" data-action="finishPictures">단어장에 담고 마치기 <span aria-hidden="true">✓</span></button>'
        : '<button type="button" class="button primary" data-picture-next>다음 낱말 <span aria-hidden="true">→</span></button>';
      if(this.finished && this.missed.size) {
        this.querySelector(".picture-next").insertAdjacentHTML("afterbegin",
          `<button type="button" class="button secondary" data-picture-redo>
          ${[...this.missed].map(w=>`<span class="picture-tile tile-${w.term}" role="img" aria-label="${w.term}"></span>`).join("")}
          이 그림만 다시 찾기</button>`);
      }
      this.querySelector(".picture-next button").focus();
    }
  }
  customElements.define("picture-words",PictureWords);
})();
