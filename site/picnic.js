/* A self-contained picture-and-listening picnic. Progress belongs to the host. */
(()=>{
  "use strict";
  const escape=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const speaker='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>';
  const bear='<svg class="picnic-bear" viewBox="0 0 140 135" aria-hidden="true"><g stroke="#603c29" stroke-width="3" fill="#bc753e"><circle cx="30" cy="28" r="18"/><circle cx="110" cy="28" r="18"/><circle cx="30" cy="28" r="10" fill="#8f4a28"/><circle cx="110" cy="28" r="10" fill="#8f4a28"/><path d="M20 131Q21 80 70 80Q119 80 120 131Z" fill="#508474"/><path d="M14 64C14 1 126 1 126 64C126 115 14 115 14 64Z"/><circle cx="30" cy="107" r="13"/><circle cx="110" cy="107" r="13"/></g><ellipse cx="70" cy="75" rx="25" ry="19" fill="#ffe5bc"/><g fill="#472d1b"><ellipse cx="70" cy="65" rx="7" ry="5"/><circle cx="44" cy="55" r="4"/><circle cx="96" cy="55" r="4"/></g><path d="M70 69v5m-11 0q11 14 22 0" stroke="#5e3c29" stroke-linecap="round" stroke-width="3" fill="none"/><path d="M25 68h9m72 0h9" stroke="#f4996b" stroke-linecap="round" stroke-width="7"/></svg>';
  const art={
    딸기:'<path d="M45 82C29 76 7 39 16 26Q24 14 45 20Q67 13 75 27C82 43 60 78 45 82Z" fill="#ee544b" stroke="#a22f2b" stroke-width="2.5"/><path d="M44 21Q41 14 45 7" fill="none" stroke="#49712d" stroke-width="5" stroke-linecap="round"/><path d="M45 18Q34 10 23 13L32 21L21 29Q35 30 41 25L45 35L52 25L70 29L59 20L66 12Q56 11 45 18" fill="#51853d"/><path d="M27 37v3m17 4v3m18-10v3M35 54v3m17-3v3m-8 9v2" stroke="#ffdf91" stroke-width="3" stroke-linecap="round"/>',
    수박:'<path d="M45 12L7 60Q42 93 83 60Z" fill="#5eab5d" stroke="#2c683a" stroke-linejoin="round" stroke-width="2.6"/><path d="M45 12L12 54Q44 84 78 54Z" fill="#ffefd5"/><path d="M45 12L15 50Q46 78 75 50Z" fill="#eb5447" stroke="#b83630" stroke-width="2.2" stroke-linejoin="round"/><path d="M45 33v4M29 48l2-3m29 3l-2-3M40 54l1-4m10 4l-1-4" fill="none" stroke="#48291e" stroke-width="3" stroke-linecap="round"/>',
    사과:'<path fill="#df4836" stroke="#8f3125" stroke-width="2.6" d="M45 27C4 3 3 69 31 79Q38 81 45 77C80 94 93 11 56 23Z"/><path d="M44 29Q46 17 39 11" stroke="#633e22" fill="none" stroke-width="5" stroke-linecap="round"/><path d="M45 23Q50 1 72 10Q64 26 45 23" fill="#47893e"/><path d="M21 44Q22 33 30 33" stroke="#ffc1a5" stroke-width="6" fill="none" stroke-linecap="round"/>',
    바나나:'<path d="M13 57Q60 69 60 20L57 11L65 8L70 20Q91 60 49 74Q27 81 10 63Z" stroke="#9c611d" stroke-width="2.8" fill="#ffca43"/><path d="M17 63Q59 77 69 34" fill="none" stroke="#ffeb8d" stroke-width="6" stroke-linecap="round"/><path fill="#76502d" d="M55 9L66 6L68 13L58 16ZM9 56L16 59L12 66L6 62Z"/>',
    포도:'<path d="M44 29Q51 14 63 10" stroke="#684126" stroke-width="4" fill="none"/><path d="M48 21Q32 0 15 13Q22 30 48 21Z" fill="#579549"/><g fill="#8856af" stroke="#592e78" stroke-width="2"><circle cx="45" cy="69" r="12"/><circle cx="34" cy="52" r="13"/><circle cx="56" cy="52" r="13"/><circle cx="23" cy="35" r="13"/><circle cx="67" cy="35" r="13"/><circle cx="45" cy="34" r="14"/><circle cx="45" cy="50" r="12"/></g><g fill="#e7c7f9"><circle cx="18" cy="31" r="3"/><circle cx="40" cy="29" r="3.5"/><circle cx="62" cy="30" r="3"/><circle cx="41" cy="46" r="3"/></g>'
  };
  const picture=card=>art[card.term]?'<svg class="picnic-picture" viewBox="0 0 90 90" aria-hidden="true">'+art[card.term]+'</svg>':'<span class="picnic-picture picnic-emoji" aria-hidden="true">'+escape(card.picture||"🌼")+'</span>';
  const shuffle=items=>{const result=items.slice();for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;};
  function mount({root,cards,say=()=>{},stop=()=>{},close=()=>{},aloud=false,day="",earned=0,onFinish=()=>earned}){
    const deck=(cards||[]).filter((c,i,a)=>c&&c.id!=null&&c.term&&a.findIndex(x=>x&&x.id===c.id)===i).slice(0,3);
    if(!root||deck.length<2)return;
    let dead=false,phase="learn",learnIndex=0,step=0,independent=0,matched=0,helped=false,heard=false,waiting=false,packed=[],targets=[],order=[],version=0,soundVersion=0,submitted=false,runs=0,stamps=Math.max(0,Number(earned)||0);
    const button=(action,label,classes="")=>'<button type="button" data-picnic-action="'+action+'" class="picnic-button '+classes+'">'+label+'</button>';
    const status=message=>{const node=root.querySelector('[data-picnic-status]');if(node)node.textContent=message;};
    const stopSound=()=>{soundVersion++;waiting=false;stop();};
    function play(card){
      stopSound();const token=soundVersion,current=version;
      const live=()=>!dead && current===version && token===soundVersion;
      const listenButton=root.querySelector('[data-picnic-action=replay]');
      if(phase==="listen" && !heard && !helped){
        waiting=true;
        status("이름을 들어 봐요.");
        listenButton.setAttribute("aria-busy","true");
      }
      const ended=()=>{
        if(!live() || phase!=="listen")return;
        heard=true;
        waiting=false;
        listenButton.removeAttribute("aria-busy");
        listenButton.classList.remove("picnic-listen-needed");
        if(!helped)status("어떤 그림일까요?");
      };
      const failed=()=>{
        if(!live())return;
        waiting=false;
        listenButton?.removeAttribute("aria-busy");
        if(phase==="listen")hint(true);
        else status("소리가 안 들려요. 그림을 보며 같이 말해 봐요.");
      };
      try{const pending=say(card.term,failed,ended);if(pending&&typeof pending.catch==="function")pending.catch(failed);}catch(_){failed();}
    }
    function scene(){
      const slots=Array.from({length:targets.length||deck.length+1},(_,i)=>'<span class="picnic-slot'+(i===packed.length-1?' picnic-new':'')+'" role="img" aria-label="'+escape(packed[i]?.term||"빈 도시락 칸")+'">'+(packed[i]?picture(packed[i]):'<span aria-hidden="true">·</span>')+'</span>').join("");
      return '<div class="picnic-scene">'+bear+'<div class="picnic-blanket"></div><div class="picnic-tray" aria-label="곰의 도시락">'+slots+'</div></div>';
    }
    function render(title,caption,body){
      version++;stopSound();
      root.innerHTML='<section class="picnic-game" aria-label="곰의 소풍"><div class="picnic-caption">'+escape(caption)+'</div><h2 class="picnic-title" tabindex="-1">'+escape(title)+'</h2>'+body+'</section>';
      root.querySelector('.picnic-title').focus({preventScroll:true});
      root.scrollTop=0;
    }
    function learning(){
      phase="learn";const card=deck[learnIndex];
      render("그림 이름을 같이 말해요","그림 "+(learnIndex+1)+" / "+deck.length,
        scene()+'<button type="button" class="picnic-learn-card" data-picnic-action="learn-sound" aria-label="'+escape(card.term)+' 듣기">'+picture(card)+'<strong>'+escape(card.term)+'</strong><span class="picnic-learn-sound">'+speaker+' 이름 듣기</span></button><p class="picnic-status" role="status" data-picnic-status>'+(!aloud?'그림을 누르면 이름이 들려요.':'듣고 함께 말해 봐요.')+'</p>'+button("learn-next",learnIndex+1===deck.length?'🧺 곰의 도시락 싸기 →':'다음 그림 →','picnic-primary picnic-wide'));
      if(aloud)play(card);
    }
    function begin(){
      submitted=false;independent=0;matched=0;packed=[];step=0;
      // Every learned word appears; one returns so filling a slot cannot remove a choice.
      targets=shuffle(deck);targets.push(targets[Math.floor(Math.random()*targets.length)]);
      listen();
    }
    function listen(){
      phase="listen";helped=false;heard=false;
      const previous=order.map(c=>c.id).join("|");order=shuffle(deck);
      if(order.map(c=>c.id).join("|")===previous)order.push(order.shift());
      render("곰이 찾는 그림은?","도시락 · "+(step+1)+" / "+targets.length,
        scene()+'<p class="picnic-status" role="status" data-picnic-status>'+(aloud?'소리를 듣고 하나를 눌러요.':'🔊 이름 듣기를 눌러 주세요.')+'</p><div class="picnic-controls">'+button("replay",speaker+"이름 듣기","picnic-primary picnic-listen"+(!aloud?' picnic-listen-needed':''))+button("hint",'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 18 5-4 3 2 5-6 6 7"/></svg>그림 힌트',"picnic-hint")+'</div><div class="picnic-choices">'+order.map(c=>'<button type="button" class="picnic-choice" data-picnic-choice="'+escape(c.id)+'" aria-label="'+escape(c.term)+'">'+picture(c)+'</button>').join("")+'</div><p class="picnic-note">같은 그림을 또 담을 수도 있어요.</p>');
      if(aloud)play(targets[step]);
    }
    function hint(failed=false){
      if(phase!=="listen")return;
      if(waiting)stopSound();
      helped=true;
      const target=targets[step];
      const replay=root.querySelector('[data-picnic-action=replay]');
      replay.removeAttribute("aria-busy");
      replay.classList.remove("picnic-listen-needed","picnic-primary");
      const clue=root.querySelector('[data-picnic-action=hint]');
      const focused=clue && document.activeElement===clue;
      clue?.remove();
      if(focused)root.querySelector("[data-picnic-choice]:enabled")?.focus({preventScroll:true});
      if(!root.querySelector(".picnic-sample")){
        root.querySelector(".picnic-scene").insertAdjacentHTML("beforeend",
          '<span class="picnic-sample" role="img" aria-label="'+escape(target.term)+'">'+picture(target)+'</span>');
      }
      status((failed?'소리가 안 들려요. ':'')+"같은 그림을 담아요.");
    }
    function choose(node){
      if(phase!=="listen")return;
      if(!heard&&!helped){
        if(!waiting){hint();return;}
        status("이름을 다 듣고 골라요.");
        root.querySelector('[data-picnic-action=replay]').focus({preventScroll:true});return;
      }
      const target=targets[step];
      if(node.dataset.picnicChoice!==String(target.id)){
        helped=true;
        node.classList.add('picnic-miss');
        node.disabled=true;
        if(root.querySelector(".picnic-sample"))status("곰 옆의 그림을 찾아요.");
        else {
          status("다른 그림을 골라 봐요.");
          if(aloud)play(target);
        }
        return;
      }
      if(root.querySelector(".picnic-sample"))matched++;
      else if(heard && !helped)independent++;
      packed.push(target);step++;phase="packed";stopSound();
      if(step===targets.length){finish();return;}
      render("도시락에 쏙!","곰의 소풍 · "+step+" / "+targets.length,
        scene()+'<p class="picnic-packed-word">'+picture(target)+'<strong>'+escape(target.term)+'</strong></p><p class="picnic-status" data-picnic-status role="status">잘 찾았어요. 다음에는 무엇을 담을까요?</p>'+button("more","다음 그림 찾기 →","picnic-primary picnic-wide"));
      if(aloud)play(target);
    }
    function stampMessage(before){
      const label=root.querySelector('[data-picnic-stamps]');if(!label)return;
      root.querySelector('[data-picnic-reward]').dataset.picnicReward='saved';
      root.querySelector('.picnic-sticker').textContent=stamps?['🍊','🌼','🦋','🌿','🌈'][(stamps-1)%5]:'🧺';
      label.textContent=stamps>before?'스티커를 받았어요! 모은 날 '+stamps+'일':(stamps?'오늘도 소풍 완성! 모은 날 '+stamps+'일':'곰과 소풍을 완성했어요!');
    }
    function finish(){
      phase="done";runs++;
      const before=stamps;
      render("곰이 소풍을 떠나요!","도시락 완성 · "+(day?escape(day):"오늘의 소풍"),
        scene()+'<p class="picnic-status" data-picnic-status role="status">담은 그림을 누르면 이름이 들려요.</p><div class="picnic-collection">'+deck.map(c=>'<button type="button" class="picnic-collected" data-picnic-collected="'+escape(c.id)+'" aria-label="'+escape(c.term)+' 듣기">'+picture(c)+'<span>'+escape(c.term)+'</span></button>').join("")+'</div><div class="picnic-reward" data-picnic-reward="pending"><span class="picnic-sticker" aria-hidden="true">🧺</span><p data-picnic-stamps>소풍 스티커를 챙기는 중이에요.</p></div><details class="picnic-receipt"><summary>어떻게 찾았나요?</summary><p>힌트 없이 한 번에 담은 음식 '+independent+'개<br>힌트 없이 다시 골라 담은 음식 '+(targets.length-independent-matched)+'개<br>그림 힌트를 보고 짝지은 음식 '+matched+'개</p><p>소풍 놀이는 학습 점수와 따로 기록해요. 스티커는 하루에 한 번 모아요.</p></details>'+button("again",runs>1?'🧺 이번에도 다른 순서로!':'🧺 한 번 더 싸기','picnic-primary picnic-wide')+button("close","소풍 마치기","picnic-wide"));
      if(!submitted){
        submitted=true;
        const current=version;
        try{
          Promise.resolve(onFinish({independent,total:targets.length})).then(value=>{
            if(dead)return;
            if(Number.isInteger(value)&&value>=0)stamps=Math.max(stamps,value);
            if(current===version)stampMessage(before);
          }).catch(()=>{if(!dead&&current===version){root.querySelector('[data-picnic-reward]').dataset.picnicReward='failed';const label=root.querySelector('[data-picnic-stamps]');if(label)label.textContent="소풍 완성! 스티커를 저장하지 못했어요.";}});
        }catch(_){root.querySelector('[data-picnic-reward]').dataset.picnicReward='failed';const label=root.querySelector('[data-picnic-stamps]');if(label)label.textContent="소풍 완성! 스티커를 저장하지 못했어요.";}
      }
    }
    function click(event){
      const node=event.target.closest('button');
      if(dead||!node||!root.contains(node))return;
      // Only the learn-next button repeats in place. The same tap after
      // listening finishes is a valid answer, even with a multi-tap count.
      if(event.detail>1 && node.dataset.picnicAction==="learn-next")return;
      if(node.hasAttribute('data-picnic-choice')){choose(node);return;}
      if(node.hasAttribute('data-picnic-collected')){const card=deck.find(c=>String(c.id)===node.dataset.picnicCollected);if(card)play(card);return;}
      switch(node.dataset.picnicAction){
        case 'learn-sound':if(phase==='learn')play(deck[learnIndex]);break;
        case 'learn-next':if(phase==='learn'){if(++learnIndex<deck.length)learning();else begin();}break;
        case 'replay':if(phase==='listen')play(targets[step]);break;
        case 'hint':hint();break;
        case 'more':if(phase==='packed')listen();break;
        case 'again':if(phase==='done')begin();break;
        case 'close':stopSound();close();break;
      }
    }
    root.addEventListener('click',click);
    learning();
    return ()=>{dead=true;version++;stopSound();root.removeEventListener('click',click);root.replaceChildren();};
  }
  window.Picnic={mount,icon:()=>bear,picture};
})();
