// A meaning check uses a three-line scene, never the learner's dictation score.
(() => {
  "use strict";
  function mount(host,scene){
    const {lang,young,guestKorean,esc,icon,artwork,sheet,bottom,position,button,
      main,link,focus,stop,listen,status,autoplay,save,another,practice}=host;
    const {question:quiz,lines}=scene;
    const label=guestKorean?"en":"ko";
    const order=host.order;
    const heard=new Set();
    const find=s=>sheet.querySelector(s);
    const action=k=>find(`[data-ear="story-${k}"]`);
    let selected, assisted=false, slow=false, playing=null, pause=0;
    let done=false, busy=false, closed=false, state="";
    const transcript=(item,i)=>`<li>
      ${button("story-line",icon("sound")+`<span>${i+1}</span>`,"",`data-i="${i}" aria-label="${i+1}번 문장 듣기"`)}
      <span lang="${lang}">${esc(item.display || item.term)}
      <small lang="${label}">${esc(item.gloss)}</small></span></li>`;
    const script=()=>`<ol class="meaning-lines">${lines.map(transcript).join("")}</ol>`;
    function draw(){
      position.textContent="내용 듣기";
      const options=order.map((key,i)=>{
        const text=quiz.choices[key];
        const contents=young?artwork({term:text}):esc(text);
        return button("story-pick",contents,"ear-option",`data-i="${i}" aria-pressed="false" aria-label="${esc(text)}"`);
      }).join("");
      sheet.innerHTML=`<div class="meaning-prompt"><p class="ear-topic">${esc(scene.title)}${scene.variant===2?" · 달라진 내용 찾기":""}</p>
        <h2 tabindex="-1" lang="${label}">${esc(quiz.prompt)}</h2></div>
        <section class="meaning-audio" aria-label="세 문장 듣기">
          <div class="meaning-play">
            ${button("story-play",icon("sound")+"<b>모두 듣기</b>","ear-all",'aria-pressed="false"')}
            ${button("story-tempo","천천히","ear-tempo",'aria-pressed="false"')}
          </div>
          <div class="meaning-track">${lines.map((line,i)=>button("story-part",icon("sound")+(i+1),"",
            `data-i="${i}" aria-label="${i+1}번 문장만 듣기"`)).join("")}</div>
          ${status()}
        </section>
        <div class="meaning-script" hidden></div>
        <div class="ear-choices${young?" hear-pictures":""}" lang="${label}" role="group" aria-label="보기">${options}</div>`;
      bottom.innerHTML=main("story-submit","확인","disabled")+link("story-help","대본 보고 풀기");
      ready();
      focus();
      if(autoplay())play(0,true);
      else note("모두 듣기를 누르면 시작해요.");
    }
    function ready(){
      const submit=bottom.querySelector('[data-ear="story-submit"]');
      if(!submit)return;
      const waiting=!assisted && heard.size!==3;
      submit.disabled=selected===undefined || waiting;
      submit.textContent=selected!==undefined && waiting?"세 문장을 끝까지 들어요":"확인";
    }
    function note(message){
      const node=find("[data-voice-status]");
      if(node)node.textContent=message;
    }
    function cancel(){
      clearTimeout(pause);
      playing=null;
      stop();
      const play=action("play");
      if(play){
        play.setAttribute("aria-pressed","false");
        play.querySelector("b").textContent="모두 듣기";
      }
      sheet.querySelectorAll("[data-current]").forEach(b=>b.removeAttribute("data-current"));
    }
    function play(index,through){
      cancel();
      const controls=Array.from(sheet.querySelectorAll('[data-ear="story-part"]'));
      const control=controls[index];
      if(!control)return;
      const token=playing={index,through};
      control.dataset.current="";
      if(through){
        action("play").setAttribute("aria-pressed","true");
        action("play").querySelector("b").textContent="멈추기";
      }
      listen(lines[index],control,slow,()=>{
        if(closed || playing!==token)return;
        heard.add(index);
        control.dataset.heard="";
        control.removeAttribute("data-current");
        control.setAttribute("aria-label",`${index+1}번 문장 다시 듣기`);
        ready();
        if(through && index+1<lines.length){
          pause=setTimeout(()=>play(index+1,true),slow?750:450);
        }else{
          cancel();
          note(heard.size===3?"번호를 누르면 그 문장만 다시 들어요.":`${[0,1,2].filter(n=>!heard.has(n)).map(n=>n+1).join(", ")}번도 들어 보세요.`);
        }
      },()=>{
        if(playing!==token)return;
        cancel();
        note("소리가 안 나요. 대본을 보고 풀 수 있어요.");
      });
    }
    async function show(){
      cancel();
      let recorded=true;
      if(!assisted){
        busy=true;
        try{recorded=!["error","date"].includes(await save(null));}
        catch{recorded=false;}
        finally{busy=false;}
        if(closed)return;
      }
      assisted=true;
      const box=find(".meaning-script");
      box.hidden=!box.hidden;
      if(!box.hidden)box.innerHTML=script();
      const help=bottom.querySelector('[data-ear="story-help"]');
      help.textContent=box.hidden?"대본 다시 보기":"대본 접기";
      help.setAttribute("aria-expanded",String(!box.hidden));
      ready();
      note(recorded?"대본을 본 문제는 오늘 듣기 점수에서 빼요.":"저장할 수 없어 지금은 연습으로 풀어요.");
      if(!box.hidden)box.scrollIntoView({block:"nearest"});
    }
    function choose(i){
      if(busy || done || closed || i<0 || i>=order.length || !Number.isInteger(i))return;
      selected=order[i];
      sheet.querySelectorAll('[data-ear="story-pick"]').forEach((b,n)=>b.setAttribute("aria-pressed",String(n===i)));
      ready();
    }
    async function finish(){
      if(busy || selected===undefined || !assisted && heard.size!==3)return;
      cancel();
      done=true;
      busy=true;
      if(!assisted){
        bottom.innerHTML='<p role="status">듣기 기록을 남기고 있어요.</p>';
        try{state=await save(selected);}catch{state="error";}
      }
      busy=false;
      if(closed)return;
      report();
    }
    function report(){
      host.report();
      const line=lines[quiz.evidence], right=selected===0;
      const text=line.display || line.term, start=text.indexOf(quiz.cue);
      const evidence=start<0?esc(text):esc(text.slice(0,start))+"<mark>"+esc(quiz.cue)+
        "</mark>"+esc(text.slice(start+quiz.cue.length));
      const reading=line.kana?.slice(0,line.parts.length).join("");
      const headline=right?assisted?"내용을 잘 읽었어요":"이야기를 잘 들었어요!":`${quiz.evidence+1}번째 문장을 들어 봐요`;
      const answer=i=>young?`<span>${artwork({term:quiz.choices[i]})}${esc(quiz.choices[i])}</span>`:esc(quiz.choices[i]);
      const message=assisted?"대본과 함께 연습했어요.":
        state==="assisted"?"오늘 대본을 본 이야기예요. 듣기 점수에는 넣지 않았어요.":state==="practice"?"오늘의 첫 답은 그대로예요.":
        state==="error"?"저장하지 못했어요.":state==="date"?"날짜가 바뀌어 어제 시작한 문제는 저장하지 않았어요.":
        right?"내일은 같은 이야기에서 다른 걸 물어볼게요.":"내일 이 이야기를 다시 들어 보세요.";
      sheet.dataset.screen="meaning-result";
      position.textContent="";
      sheet.innerHTML=`<div class="ear-cheer">${host.buddy(right?"cheer":"listen")}<h2 tabindex="-1">${headline}</h2></div>
        <div class="meaning-answers">
          ${right?"":`<div><small>내 답</small><s lang="${label}">${answer(selected)}</s></div>`}
          <div><small>정답</small><strong lang="${label}">${answer(0)}</strong></div>
        </div>
        <p class="ear-gloss" lang="${label}">${esc(quiz.why)}</p>
        <div class="meaning-evidence">
          <p lang="${lang}">${evidence}</p>
          ${reading && reading!==line.term?`<small lang="ja">${esc(reading)}</small>`:""}
          ${button("story-key",icon("sound")+(quiz.evidence+1)+"번 다시 듣기","ear-text")}
          ${button("story-slow","천천히","ear-text")}
        </div>
        ${status()}<details class="meaning-full"><summary>세 문장과 뜻</summary>${script()}</details>
        ${message?`<p class="ear-fine" role="status">${message}</p>`:""}`;
      const needsPractice=!right || assisted || state==="assisted";
      const drill=young?"이 문장만 듣고 그림 찾기":"이 문장만 연습하기";
      const more="새 이야기 듣기";
      const primary=state==="error"?main("story-save","저장 다시 시도"):
        needsPractice?main("story-spell",drill):main("story-more",more+" "+icon("arrow"));
      const other=needsPractice && state!=="error"?link("story-more",more):link("story-spell",drill);
      bottom.innerHTML=primary+`<div class="ear-finish">${other}${link("exit","여기서 마치기")}</div>`;
      focus();
    }
    function click(op,btn,i){
      if(busy || closed)return;
      if(op==="story-line"){
        cancel();
        return listen(lines[i],btn,slow);
      }
      if(done){
        if(op==="story-key" || op==="story-slow")listen(lines[quiz.evidence],btn,op==="story-slow");
        if(op==="story-save" && state==="error")return finish();
        if(op==="story-more")return another();
        if(op==="story-spell")return practice();
        return;
      }
      if(op==="story-pick")return choose(i);
      if(op==="story-play"){
        if(playing?.through){cancel();note("멈췄어요. 번호로 골라 들을 수 있어요.");}
        else play(0,true);
      }else if(op==="story-part")play(i,false);
      else if(op==="story-tempo"){
        slow=!slow;
        btn.setAttribute("aria-pressed",String(slow));
        if(playing)play(playing.index,playing.through);
        else note(slow?"다음에 누르면 천천히 들려요.":"보통 빠르기로 들려요.");
      }else if(op==="story-help")show();
      else if(op==="story-submit")return finish();
    }
    draw();
    return {
      click, choose,
      autoplay(on){
        if(done)return;
        if(on && !assisted)return play(0,true);
        cancel();
        note(on?"다음 문제부터 소리가 나요.":"듣기를 누를 때만 소리가 나요.");
      },
      close(){closed=true;cancel();}
    };
  }
  window.MeaningGame=Object.freeze({mount});
})();
