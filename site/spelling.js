// A quick reconstruction after revealing a word. Never submits a graded attempt.
(() => {
  const canPlay=e=>e.lang==="en" && e.type!=="dictionary" && /^[a-z][a-z-]{1,23}$/i.test(e.term);
  // Same spelling, different stress or sound. Match the sense shown in
  // this card, including the primary usage in a multi-sense example.
  const variants=new Map([
    ["attribute",["형질","ˈætɹəˌbjut"]],
    ["conduct",["전개","ˈkɑndʌkt"]],
    ["contract",["걸리다","kənˈtɹækt"]],
    ["contrast",["대조하다","kənˈtɹæst"]],
    ["delegate",["대의원","ˈdɛləɡət"]],
    ["estimate",["추산;","ˈɛstəmət"]],
    ["progress",["나가다","pɹəˈɡɹɛs"]],
    ["record",["성적","ˈɹɛkɚd"]],
    ["resume",["이력서","ˈɹɛzəˌmeɪ"]],
    ["transfer",["전근","ˈtɹænsfɚ"]],
    ["transport",["운송","ˈtɹænspɔɹt"]]
  ]);
  function pronunciation(term,meaning=""){
    const key=term.toLowerCase(), alternate=variants.get(key);
    return alternate && meaning.startsWith(alternate[0])?alternate[1]:window.StudyIPA?.[key];
  }
  function ipa(term,lang,help=false,meaning=""){
    if(lang!=="en") return "";
    const value=pronunciation(term,meaning);
    if(typeof value!=="string") return "";
    const label='<span class="us-ipa" lang="en-US">/'+value+'/</span>';
    if(!help || !window.SoundGuide)return label;
    return '<button type="button" class="ipa-key" data-ipa-word="'+encodeURIComponent(term)+'" aria-haspopup="dialog">'+
      label+'<span>발음기호 풀이</span></button>';
  }
  function highlight(text,term,esc){
    const match=new RegExp("\\b"+term+"\\b","i").exec(text);
    if(!match)return esc(text);
    return esc(text.slice(0,match.index))+"<mark>"+esc(match[0])+"</mark>"+esc(text.slice(match.index+term.length));
  }
  function chunks(term){

    const parts=[],size=Math.ceil(term.length/6);
    // Keep the short tile first so the final sound is not a giveaway.
    if(term.length%size)parts.push(term.slice(0,term.length%size));
    for(let i=parts.join("").length;i<term.length;i+=size)parts.push(term.slice(i,i+size));
    return parts;
  }
  function contrast(input,term,esc){
    const typed=input.toLowerCase(),word=term.toLowerCase();
    let a=0,b=0;
    while(a<Math.min(typed.length,word.length) && typed[a]===word[a])a++;
    while(b<Math.min(typed.length,word.length)-a && typed.at(-1-b)===word.at(-1-b))b++;
    const paint=t=>esc(t.slice(0,a))+"<strong>"+(esc(t.slice(a,t.length-b))||"＿")+"</strong>"+esc(t.slice(t.length-b));
    return '<p class="spell-contrast">내 답 <span lang="en">'+paint(input)+'</span> → <span lang="en">'+paint(term)+'</span></p>';
  }
  function bind(app,feedback,actions){
    const start=app.querySelector("[data-assemble]");
    if(!start)return;
    const {term,meaning}=feedback.entry;
    const root=start.closest("[data-word-feedback]"),slot=root.querySelector(".assemble-slot");
    const next=root.querySelector('[data-action="nextWord"]');

    start.onclick=()=>{
      const order=chunks(term),pool=order.slice();
      for(let i=pool.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [pool[i],pool[j]]=[pool[j],pool[i]];
      }
      if(pool.join("")===term)pool.push(pool.shift());
      let pos=0,misses=0;
      root.classList.add("assembling");
      slot.innerHTML='<div class="assemble-top"><strong>단어 조립</strong><button type="button">답 다시 보기</button></div>'+
        '<h2 tabindex="-1"></h2><div class="assemble-line" lang="en"></div>'+
        '<p role="status"></p><div class="assemble-keys"></div><button type="button" class="button secondary replay-term">발음 다시 듣기</button>';
      const title=slot.querySelector("h2"),line=slot.querySelector(".assemble-line"),keys=slot.querySelector(".assemble-keys");
      const status=slot.querySelector("[role=status]");
      title.textContent=meaning;
      status.textContent="소리를 듣고 순서대로 눌러 보세요.";
      const replay=()=>window.WordSounds.play(actions,feedback.entry,{
        failed:()=>{if(status.isConnected)status.textContent="소리 없이도 순서대로 조립할 수 있어요.";}
      });
      slot.querySelector(".replay-term").onclick=replay;
      const finish=won=>{
        window.WordSounds.stop();
        root.classList.remove("assembling");
        slot.replaceChildren();
        if(won){
          const note=root.querySelector(".word-feedback-status");
          note.innerHTML=window.Harvest.fruit(true);
          note.append(misses?"다시 맞춰서 완성했어요!":"한 번에 조립했어요!");
          if(!feedback.correct && feedback.mode!=="browse")note.append(" 첫 점수는 그대로예요.");
          start.textContent="다시 섞기";
          start.className="button secondary";
          next.className="button primary";
          root.querySelector(".word-head h2").tabIndex=-1;
          root.querySelector(".word-head h2").focus();
        } else start.focus();
      };
      slot.querySelector(".assemble-top button").onclick=()=>finish(false);
      const trail=document.createElement("div");
      trail.className="assemble-fruits";
      trail.setAttribute("aria-hidden","true");
      trail.innerHTML=order.map(()=>window.Harvest.fruit(false)).join("");
      title.before(trail);
      for(const value of order){
        const cell=document.createElement("span");
        cell.textContent="·".repeat(value.length);
        line.append(cell);
      }
      for(const value of pool){
        const key=document.createElement("button");
        key.type="button";
        key.textContent=value;
        key.lang="en";
        key.onclick=()=>{
          if(key.disabled || pos===order.length)return;
          if(value!==order[pos]){
            misses++;
            key.classList.add("miss");
            status.textContent=misses>1?"다음 조각은 "+order[pos]+"예요.":"다른 조각을 골라 보세요.";
            setTimeout(()=>key.classList.remove("miss"),500);
            return;
          }
          key.disabled=true;
          const cell=line.children[pos++];
          trail.children[pos-1].outerHTML=window.Harvest.fruit(true);
          cell.textContent=value;
          cell.className="placed";
          status.textContent=pos===order.length?"완성!":pos+" / "+order.length+" 조각";
          if(pos===order.length){
            replay();
            slot.querySelector(".assemble-top button").disabled=true;
            setTimeout(()=>{if(root.isConnected)finish(true);},550);
          }else if(document.activeElement===document.body)keys.querySelector("button:enabled")?.focus({preventScroll:true});
        };
        keys.append(key);
      }
      title.focus();
      replay();
    };
  }
  window.Spelling={ipa,pronunciation,highlight,bind,canPlay,contrast};
})();
