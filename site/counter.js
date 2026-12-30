// Three short counter orders. A saved answer is a drink, never a screen position.
(() => {
  "use strict";
  const titles=["첫 주문","주문 변경","두 사람"];
  const greetings=["첫 손님이 왔어요","주문이 바뀔 수도 있어요","두 사람의 주문을 들어요"];
  const prompts=["무엇을 시켰나요?","결국 뭘 시켰나요?","말하는 사람의 음료는?"];
  const advice=["음료를 눌러 이름부터 들어 봐요.","마지막으로 정한 음료를 골라요.","친구 말고, 말하는 사람이 마실 음료를 골라요."];
  const drink=id=>Math.floor(id/3);
  function missed(row){
    return row.ids.filter((id,i)=>i<row.picks.length?row.picks[i]!==drink(id):row.read && i===row.picks.length);
  }
  // Revisit the meaning, not the sound file or the button. For two-drink
  // requests the correct drink occurs both before and after the distractor.
  function next(lang,stage,day,last,practice=0){
    const art=last?(last.art+1)%3:0;
    const fresh=ids=>({day,art,ids,picks:[],read:false,...(last?{previous:last.ids.slice()}:{})});
    if(!last)return fresh([[4,0,8],[1,5,8],[3,6,2]][stage].slice());
    let seed=Number(day.replaceAll("-",""))+stage*103+lang.charCodeAt(0)+practice;
    const pool=[];
    for(let n=0;n<9;n++){
      if(last.ids.includes(n))continue;
      seed=(seed*1664525+1013904223)>>>0;
      pool.splice(Math.floor((seed/4294967296)*(pool.length+1)),0,n);
    }
    const lines=window.CounterLines[lang].slice(3+9*stage,12+9*stage);
    // A legacy import can leave only one sentence order available.
    const mix=stage && pool.some(id=>lines[id].lead!==lines[pool[0]].lead);
    const revisit=missed(last);
    const focus=[...new Set(revisit.map(drink))];
    const wrong=revisit.filter(id=>last.picks[last.ids.indexOf(id)]>=0);
    const priority=wrong.length?wrong:revisit;
    const cue=priority.length?priority[seed%priority.length]:undefined;
    let best=-1, chosen;
    for(const a of pool)for(const b of pool)for(const c of pool){
      if(a===b || a===c || b===c)continue;
      const ids=[a,b,c], cups=ids.map(drink);
      if(cups.every(cup=>cup===cups[0]))continue;
      if(mix && ids.every(id=>lines[id].lead===lines[a].lead))continue;
      // First recover the missed drinks. Among equally good sets, check
      // the same language cue with another drink. With several misses rotate
      // one cue so the same three sentences do not keep coming back.
      const coverage=focus.filter(cup=>cups.includes(cup)).length;
      const matches=cue===undefined?[]:ids.filter(id=>
        drink(id)!==drink(cue) && lines[id].pattern===lines[cue].pattern);
      const exact=matches.some(id=>lines[id].signals.some(s=>lines[cue].signals.includes(s)));
      // Avoid bouncing between the same two sets, even in extra practice.
      const repeat=last.previous?.every(id=>ids.includes(id));
      const score=coverage*8+Number(!repeat)*4+Number(matches.length>0)*2+Number(exact);
      if(!repeat && coverage===focus.length && (cue===undefined || exact))return fresh(ids);
      if(score>best){best=score;chosen=ids;}
    }
    return fresh(chosen);
  }
  const plan=(p,lang,stage,day)=>{
    const saved=p.counterDays?.[lang+stage];
    return saved?.day===day?saved:next(lang,stage,day,saved);
  };
  function review(p,lang,day){
    for(const [stage,title] of titles.entries()){
      const row=p.counterDays?.[lang+stage];
      if(row?.day===day && row.picks.length<3)return {stage,title,position:row.picks.length+1};
    }
    return titles.flatMap((title,stage)=>{
      const row=p.counterDays?.[lang+stage];
      return row?.day<day && missed(row).length?[{stage,title,day:row.day}]:[];
    }).sort((a,b)=>a.day.localeCompare(b.day))[0];
  }
  function recommend(p,lang,day){
    const rows=titles.map((_,i)=>p.counterDays?.[lang+i]);
    const due=review(p,lang,day);
    if(due)return {stage:due.stage,title:due.position?due.position+"번째 주문부터 이어서":"헷갈린 음료를 새 주문으로"};
    // Keep a learner who can already follow two speakers at that level.
    const best=rows.findLastIndex(r=>r?.picks.length===3 && !missed(r).length);
    const next=Math.min(best+1,titles.length-1);
    const fresh=rows.findIndex((r,i)=>i>=next && (!r || r.day<day));
    const stage=fresh<0?next:fresh;
    return {stage,title:rows[stage]?.day===day?"오늘 받은 주문 보기":stage?titles[stage]+" · 세 잔":""};
  }
  // Each stage keeps only its most recent answers. A transcript on its
  // own does not count as an answer, and practice never changes this list.
  function recent(p,lang){
    return titles.flatMap((title,stage)=>{
      const row=p.counterDays?.[lang+stage];
      if(!row?.picks.length)return [];
      const hits=row.picks.filter((pick,i)=>pick===drink(row.ids[i])).length;
      const heard=row.picks.filter(pick=>pick!==-1).length;
      return [{title,stage,day:row.day,hits,heard,read:row.picks.length-heard}];
    });
  }
  function mount(host){
    const {p,lang,icon,esc,sheet,bottom,position,button,main,link,focus,
      stop,listen,status,readingGroups,autoplay,save,today,buddy}=host;
    const lines=window.CounterLines[lang], names=lines.slice(0,3);
    const cups=art=>[art,(art+1)%3,(art+2)%3];
    const find=op=>sheet.querySelector(`[data-ear="order-${op}"]`);
    const line=id=>lines[3+9*stage+id];
    const title=text=>`<h2 tabindex="-1">${text}</h2>`;
    const attr=i=>`data-i="${i}"`;
    let stage,phase="",row,round,at,art,heard,assisted,practice=false,again=false,serial=0;
    let closed=false,saving=false,readRetried=false,error="",selected=-1;
    const fixed=new Set();
    function open(state){
      silence();
      phase=state;
      sheet.dataset.order=state;
      sheet.replaceChildren();
      bottom.replaceChildren();
      sheet.scrollTop=0;
    }
    function label(i,teach){
      const item=names[i];
      const ipa=teach && lang==="en" && window.Spelling?.pronunciation(item.term,item.gloss);
      const reading=teach && (ipa?"/"+ipa+"/":item.reading);
      return `<span lang="${lang}">${esc(item.term)}</span>${reading?`<small lang="${lang}">${esc(reading)}</small>`:""}`;
    }
    function table(mode){
      const options=cups(art).map((cup,i)=>{
        const teach=mode==="sample";
        const mark=mode!=="served"?"":cup===drink(round[at])?"correct":cup===selected?"incorrect":"";
        const badge=mark?`<i aria-hidden="true">${icon(mark==="correct"?"check":"close")}</i>`:"";
        const body=badge+`<b>${mode==="pick"?"":icon("sound")}${label(cup,teach)}</b>`;
        // Keep both the written name and its reading in the sample's accessible name.
        if(teach)return button("order-sample",body+'<span class="sr-only"> 이름 듣기</span>',"counter-cup",attr(i));
        const text=mode==="pick"?"고르기":(mark==="correct"?"정답, ":mark?"내가 고른 음료, ":"")+"이름 듣기";
        return button("order-"+mode,body,"counter-cup "+mark,`${attr(i)} aria-label="${esc(names[cup].term)} ${text}"${mode==="pick"?" disabled":""}`);
      }).join("");
      return `<div class="counter-table" data-art="${art}" role="group" aria-label="음료 세 가지">
        <div class="counter-scene" aria-hidden="true"></div><div class="counter-cups">${options}</div></div>`;
    }
    function intro(which){
      open("intro");
      stage=which;
      row=plan(p,lang,stage,today());
      art=row.art;
      const complete=row.picks.length===3;
      const partial=!complete && (row.read || row.picks.length>0);
      position.textContent="귤 카페";
      const tabs=titles.map((name,i)=>button("order-stage",name,"",`${attr(i)} aria-pressed="${stage===i}"`)).join("");
      const tip=partial?"남은 주문부터 이어서 들어요.":complete?"오늘의 첫 기록은 그대로 남아요.":advice[stage];
      sheet.innerHTML=`<div class="counter-tabs" role="group" aria-label="주문 단계">${tabs}</div>
        <div class="counter-heading">${title(complete?"세 잔 모두 나갔어요":partial?"다시 오셨네요":greetings[stage])}<p>${tip}</p></div>
        ${table("sample")}${status()}`;
      if(complete)bottom.innerHTML=main("order-result","오늘 기록 보기")+link("order-practice","새 주문 3개로 연습");
      else bottom.innerHTML=main("order-start",partial?(row.picks.length+1)+"번째 주문부터 계속":(autoplay()?"주문 듣기":"주문 받기"));
      focus();
    }
    function begin(extra=false){
      fixed.clear();
      readRetried=false;
      error="";
      practice=extra;
      again=false;
      if(extra)row=next(lang,stage,today(),row,++serial);
      else row=plan(p,lang,stage,today());
      art=row.art;
      round=row.ids;
      at=row.picks.length;
      if(at===3)return result();
      ask();
    }
    function playback(item,btn,slow,onEnd,onFail){
      silence();
      listen(item,btn,slow,onEnd,onFail);
    }
    function message(text){
      const note=sheet.querySelector("[data-voice-status]");
      if(note)note.textContent=text;
    }
    function play(slow=false){
      if(phase!=="ask" && phase!=="feedback")return;
      playback(line(round[at]),find(slow?"slow":"play"),slow,()=>{
        if(phase==="ask"){
          heard=true;
          unlock();
        }
      },()=>message(phase==="ask" && !assisted?"다시 듣거나 글로 풀어 보세요.":"소리가 안 나요. 음량과 연결을 확인해 주세요."));
    }
    function unlock(){
      sheet.querySelectorAll('[data-ear="order-pick"]').forEach(el=>{el.disabled=false;});
      message(assisted?"글로 푼 주문은 듣기 점수에서 빼요.":"주문한 음료를 눌러 주세요.");
    }
    function controls(){
      return `<div class="ear-player counter-player">
        ${button("order-play",icon("sound")+"듣기","ear-play")}
        ${button("order-slow",icon("sound")+"천천히","ear-slow")}</div>${status()}`;
    }
    function textLine(item,answer){
      const [before,after]=item.term.split(item.cue);
      const content=answer?esc(before)+"<mark>"+esc(item.cue)+"</mark>"+esc(after):esc(item.term);
      const written=lang==="ja"?content.replace(/[。、]/gu,mark=>mark+"<wbr>"):content;
      return `<div class="counter-line"><p lang="${lang}">${written}</p>
        ${answer && item.groups?`<small lang="ja">${readingGroups(item.groups)}</small>`:""}
        ${answer && item.gloss?`<p>${esc(item.gloss)}</p>`:""}</div>`;
    }
    // The same order now has two sound-only answers. The attempt stays in
    // memory; the score and tomorrow's prompt still use the first choice.
    let pair, gap;
    const samples=new Set();
    function silence(){
      clearTimeout(gap);
      stop();
    }
    function contrast(id){
      const prior=row.picks[row.ids.indexOf(id)];
      const correct=drink(id);
      if(prior===-1 || prior===correct)return false;
      pair=Math.random()<.5?[prior,correct]:[correct,prior];
      samples.clear();
      open("compare");
      const choices=pair.map((_,i)=>{
        const wave='<span class="counter-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
        return `<div>${button("order-sound",wave+"<b>"+icon("sound")+(i+1)+"번 듣기</b>","counter-sample",attr(i))}
          ${button("order-answer",(i+1)+"번 고르기","button primary",attr(i)+" disabled")}</div>`;
      });
      const cue=prompts[stage];
      sheet.innerHTML=`<div class="counter-listen">
        ${buddy("listen")}${title(cue)}
        <div class="counter-sequence"><span>주문</span> → <span>1번</span> → <span>2번</span></div>
        <div class="ear-player counter-player">
          ${button("order-all",icon("sound")+"모두 듣기","ear-play")}
          ${button("order-careful","주문 천천히","ear-slow")}
        </div>${status()}</div>
        <div class="counter-pair">${choices.join("")}</div>`;
      bottom.innerHTML=link("order-picture",icon("picture")+"그림으로 풀기");
      focus();
      if(autoplay())compare(-1,true);
      else message("모두 듣기를 눌러 차례로 들어요.");
      return true;
    }
    function compare(i,chain=false,slow=false){
      if(phase!=="compare" || closed)return;
      const order=i===-1;
      const clip=order?line(round[at]):names[pair[i]];
      const btn=order?find(slow?"careful":"all"):sheet.querySelectorAll(".counter-sample")[i];
      playback(clip,btn,slow,()=>{
        if(order)heard=true;
        else{
          samples.add(i);
          btn.dataset.heard="";
        }
        const ready=heard && samples.size===2;
        if(ready)sheet.querySelectorAll('[data-ear="order-answer"]').forEach(b=>{b.disabled=false;});
        if(chain && i<1){
          message((i+2)+"번 소리가 나와요.");
          gap=setTimeout(()=>compare(i+1,true),430);
        }else if(ready)message("주문에 맞는 번호를 골라요.");
        else if(!heard)message("위에서 주문을 들어 보세요.");
        else message([0,1].filter(n=>!samples.has(n)).map(n=>n+1+"번").join(", ")+" 소리도 들어 봐요.");
      },()=>message("다시 듣거나 아래에서 그림으로 풀어요."));
    }
    function ask(picturesOnly=false){
      selected=-1;
      heard=false;
      assisted=!again && row.read;
      position.textContent=(again?"다시 ":practice?"연습 ":"주문 ")+(at+1)+" / "+round.length;
      if(again && !picturesOnly && contrast(round[at]))return;
      open("ask");
      sheet.innerHTML=`<div class="counter-heading">${title(prompts[stage])}</div>
        ${table("pick")}<div class="counter-sound">${controls()}
        ${assisted?textLine(line(round[at]),false):""}</div>`;
      if(!assisted)bottom.innerHTML=link("order-read","글로 풀기");
      focus();
      if(assisted)unlock();
      else if(autoplay())play();
      else message("듣기를 누른 뒤 음료를 고르세요.");
    }
    async function record(pick){
      if(practice || again || error)return;
      saving=true;
      try{
        const response=await save({lang,stage,day:row.day,id:round[at],index:at,pick});
        if(!response?.ok)error=row.day!==today()?"날짜가 바뀌어 이번 주문은 저장하지 않아요.":
          response?.reason==="changed"?"다른 화면에서 기록이 바뀌어 연습으로 계속해요.":"기록을 저장하지 못했어요. 이번 판은 연습으로 계속해요.";
      }finally{saving=false;}
    }
    async function read(){
      if(phase!=="ask" || saving || assisted)return;
      stop();
      await record("read");
      if(closed)return;
      if(!again)row={...row,read:true};
      assisted=true;
      bottom.replaceChildren();
      sheet.querySelector(".counter-sound").insertAdjacentHTML("beforeend",textLine(line(round[at]),false));
      unlock();
      if(error)message(error);
      focus();
    }
    async function choose(i){
      if(saving || closed || !Number.isInteger(i) || i<0 || i>2)return;
      if(phase==="compare" && (i>1 || !heard || samples.size!==2))return;
      const cup=phase==="compare"?pair[i]:cups(art)[i];
      if(phase==="intro" || phase==="feedback"){
        // Number keys also reach this function without a click on the cup.
        const btn=sheet.querySelectorAll(".counter-cup")[i];
        if(btn.dataset.speaking==="waiting")return;
        const item=names[cup];
        const name=item.gloss && item.gloss!==item.term?item.term+" · "+item.gloss:item.term;
        return playback(item,btn,false,
          ()=>message(name),()=>message(name+" · 음량과 연결을 확인해 주세요."));
      }
      if((phase!=="ask" && phase!=="compare") || !(heard || assisted))return;
      silence();
      selected=cup;
      await record(cup);
      if(closed)return;
      const id=round[at], answer=drink(id), correct=cup===answer;
      if(!again)row={...row,read:false,picks:[...row.picks,assisted?-1:cup]};
      else if(!assisted && correct)fixed.add(id);
      open("feedback");
      const target=names[answer].gloss || names[answer].term;
      const why=line(id).why;
      const hint=why?`<p class="counter-why">${esc(why)}</p>`:"";
      const say=correct?(assisted?"글로 찾았어요":again?"다시 듣고 맞혔어요":"주문대로 나왔어요!"):"주문은 "+target+(target==="물"?"이에요":"예요");
      sheet.innerHTML=`<div class="counter-heading">${title(say)}</div>
        ${table("served")}<div class="counter-sound">${textLine(line(id),true)}${hint}${controls()}</div>`;
      if(error)message(error);
      bottom.innerHTML=main("order-next",at===round.length-1?"결과 보기":"다음 주문");
      focus();
    }
    function result(){
      open("result");
      position.textContent=titles[stage];
      const errors=missed(row);
      const heardCount=row.picks.filter(pick=>pick!==-1).length;
      const hits=3-errors.length;
      const allRead=heardCount===0;
      const mistakes=heardCount-hits;
      const statusTitle=allRead?"세 주문을 글로 풀었어요":(practice || error?"연습":"듣고 푼")+" "+heardCount+"개 중 "+hits+"개 정답";
      const summary=heardCount && heardCount<3?"글로 푼 "+(3-heardCount)+"개는 뺐어요. ":"";
      let detail=errors.length?"다음 날엔 같은 음료를 다른 말로 주문해요.":"다음 주문도 받아 볼까요?";
      if(mistakes && !again)detail="다시 풀어도 첫 점수는 그대로예요.";
      if(practice)detail="연습은 첫 기록에 더하지 않아요.";
      if(error)detail=error;
      const pair=(id,i)=>{
        const answer=drink(id), pick=row.picks[i], item=line(id);
        const tag=pick===-1?"글로 풀기":pick===answer?"정답":"오답";
        const after=fixed.has(id)?(pick===-1?"듣고 확인":"다시 맞힘"):tag;
        return `<li>${button("order-replay",icon("sound"),"",`${attr(i)} aria-label="${i+1}번 주문 듣기"`)}
          <details name="order-note"><summary>
            <span><b lang="${lang}">${esc(names[answer].term)}</b>${pick>=0 && answer!==pick?
            `<small>내 선택 <span lang="${lang}">${esc(names[pick].term)}</span></small>`:""}</span>
            <strong>${after}</strong>${icon("chevron")}</summary>
            ${textLine(item,true)}${item.why?`<p class="counter-why">${esc(item.why)}</p>`:""}
            ${button("order-slow-replay",icon("sound")+"천천히 듣기","counter-again",attr(i))}
          </details></li>`;
      };
      sheet.innerHTML=`<div class="ear-cheer">${buddy(errors.length?"listen":"cheer")}
        <div>${title(statusTitle)}<p>${summary}${detail}</p></div></div>
        <ol class="counter-receipt">${row.ids.map(pair).join("")}</ol>${status()}`;
      const advance=stage<2 && p.counterDays?.[lang+(stage+1)]?.day!==today();
      const forward=advance?["order-level",titles[stage+1]+" 도전"]:["order-practice","새 주문 3개 듣기"];
      const retry=errors.length && !again;
      const retryLabel=mistakes?"틀린 "+mistakes+"개만 소리로 다시 풀기":"글로 푼 "+errors.length+"개 듣기";
      const guided=again && heardCount<3 && !readRetried;
      const extra=retry?link(...forward):guided?link("order-text-retry","글로 푼 "+(3-heardCount)+"개 듣기"):link("order-home","다른 단계");
      bottom.innerHTML=(retry?main("order-retry",retryLabel):main(...forward))+
        `<div class="counter-footer">${extra}${link("exit","여기서 마치기")}</div>`;
      focus();
    }
    function click(op,btn,i){
      if(saving || closed)return;
      if(op==="order-stage" && phase==="intro"){
        intro(i);
        return sheet.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      }
      if(phase==="compare"){
        if(op==="order-all")return compare(-1,true);
        if(op==="order-careful")return compare(-1,false,true);
        if(op==="order-sound")return compare(i);
        if(op==="order-answer")return choose(i);
        if(op==="order-picture")return ask(true);
        return;
      }
      if(op==="order-home")return intro(stage);
      if(op==="order-level")return intro(stage+1);
      if(op==="order-start" || op==="order-result")return begin();
      if(op==="order-practice")return begin(true);
      if(op==="order-sample" || op==="order-pick" || op==="order-served")return choose(i);
      if(op==="order-read")return read();
      if(op==="order-play" || op==="order-slow")return play(op==="order-slow");
      if(op==="order-next" && phase==="feedback"){
        if(at+1===round.length)return result();
        at++;
        return ask();
      }
      if(phase==="result" && (op==="order-replay" || op==="order-slow-replay"))
        return playback(line(row.ids[i]),btn,op==="order-slow-replay",()=>{},()=>message("소리가 안 나요. 다시 들어 보세요."));
      if(phase==="result" && ((!again && op==="order-retry") || (again && !readRetried && op==="order-text-retry"))){
        const wrong=row.ids.filter((id,j)=>row.picks[j]!==-1 && row.picks[j]!==drink(id));
        readRetried=again || !wrong.length;
        round=readRetried?row.ids.filter((_,j)=>row.picks[j]===-1):wrong;
        if(!round.length)return;
        art=(row.art+1)%3;
        again=true;
        at=0;
        return ask();
      }
    }
    intro(titles[host.stage]?host.stage:recommend(p,lang,today()).stage);
    return {click,choose,close(){closed=true;silence();},autoplay(enabled){
      silence();
      if(phase==="compare"){
        if(enabled)return compare(-1,true);
        return message(heard && samples.size===2?"주문에 맞는 번호를 골라요.":"듣기를 누를 때만 소리가 나요.");
      }
      if(phase==="intro"){
        const btn=bottom.querySelector('[data-ear="order-start"]');
        if(btn && !row.read && !row.picks.length)btn.textContent=enabled?"주문 듣기":"주문 받기";
      }
      if(enabled && phase==="ask" && !assisted)play();
      else if(phase==="ask" && (heard || assisted))unlock();
      else message(phase==="ask"?"듣기를 누른 뒤 음료를 고르세요.":"");
    }};
  }
  window.DrinkCounter=Object.freeze({mount,plan,recommend,review,recent});
})();
