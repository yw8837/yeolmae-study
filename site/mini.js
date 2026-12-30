// One optional activity per language. The host owns sound, storage and focus.
(() => {
  "use strict";
  const cup='<svg viewBox="0 0 52 52" aria-hidden="true" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" stroke="#724530" fill="none"><path d="M16 14c-6-5 5-7 0-11m9 11c-6-5 5-7 0-11" stroke="#ae6636"/><path d="M36 21h6c11 0 6 14-5 13" stroke-width="4"/><path fill="#edab55" d="M5 18h34v8c0 21-34 21-34 0Z"/><path fill="#ffefcd" d="M2 42h44q-2 6-12 6H14Q4 48 2 42Z"/><path stroke="#fff3cf" d="M11 24q0 6 4 9"/></svg>';
  const stickers=["🍊","🌼","🦋","🌿","🌈"];
  const foods="사과 바나나 포도 딸기 수박 귤 복숭아 배 체리 레몬 밥 빵 우유 달걀 치즈 아이스크림 국 물 주스 과자 오이 당근 감자".split(" ");
  let active;
  function collection(vm) {
    const n=vm.profile.picnicDays?.length;
    if(!n || vm.studyLang!=="ko") return "";
    const recent=Array.from({length:Math.min(5,n)},(_,i)=>stickers[(Math.max(0,n-5)+i)%5]);
    return '<div class="mini-collection">소풍 스티커 · '+n+'일<span aria-hidden="true">'+recent.join(" ")+'</span></div>';
  }
  function invite(vm,icon,esc,compact=false) {
    const p=vm.profile, level=window.GradedVocab.levelFor(p,vm.studyLang);
    if(vm.studyLang==="ja") return window.Signs.invite(level,vm.today,p.signTrips,icon,compact);
    const picnic=vm.studyLang==="ko" && level===0;
    if(!picnic && vm.studyLang!=="en") return "";
    const name=picnic?"곰의 소풍":"카페 영어";
    const hint=picnic?(p.picnicDays?.includes(vm.today)?"오늘도 도시락 완성!":"바로 도시락 싸기"):
      window.Cafe.label(level,vm.today,p.cafePractice,p.cafeHistory);
    return '<button type="button" class="mini-invite" data-mini="'+(picnic?"picnic":"cafe")+'" aria-haspopup="dialog">'+
      (compact?(picnic?window.Picnic.icon():cup):'<i class="sleeve" aria-hidden="true"></i>')+
      '<span>'+name+'</span>'+(compact?"":'<small>'+esc(hint)+'</small>')+'</button>';
  }
  function picnicCards(p,fromResult,today) {
    const api=window.GradedVocab, days=p.picnicDays || [];
    const offset=(days.length-Number(days.includes(today)))*3;
    const menu=foods.map((_,i)=>api.getEntry("ko/"+foods[(offset+i)%foods.length])).filter(c=>c?.picture);
    const run=fromResult && api.current(p,"ko");
    // Include edible words from the round. A bus or a pet never goes into the lunchbox.
    const recent=run?.phase==="done"?run.queue.slice(0,run.size).map(api.getEntry).filter(c=>menu.includes(c)):[];
    return [...new Set([...recent,...menu])].slice(0,3);
  }
  function dispose() { active?.end(false); }
  function open(trigger,vm,actions) {
    if(active || !trigger.isConnected) return;
    const kind=trigger.dataset.mini, picnic=kind==="picnic";
    let p=vm.profile, day=actions.today();
    const dialog=document.createElement("dialog");
    dialog.className="mini-dialog";
    dialog.setAttribute("aria-labelledby","mini-title");
    const title={picnic:"곰의 소풍",cafe:"카페 영어",signs:"표지판 여행"}[kind];
    dialog.innerHTML='<div class="mini-bar"><strong id="mini-title">'+title+
      '</strong><button type="button" data-mini-close aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div><div class="mini-content"></div>';
    const root=dialog.querySelector(".mini-content");
    let cleanup,updated=false,closed=false,voice=0;
    function stop(){
      voice++;
      actions.stopYoungAudio();
      window.hangulAudio?.stop();
      window.speechSynthesis?.cancel();
    }
    function end(restore=true) {
      if(active!==session) return;
      active=null;
      closed=restore;
      cleanup?.();
      stop();
      dialog.close();
      dialog.remove();
      if(!restore) return;
      if(updated || day!==actions.today()) actions.refreshMini();
      document.querySelector('[data-mini="'+kind+'"]')?.focus({preventScroll:true});
    }
    // A picnic has no draft in the shared language state. Keep the open
    // lunchbox while adopting this learner's latest record from another tab.
    const session=active={
      end,
      ownsPicnic:owner=>picnic && dialog.open && p===owner,
      keepPicnic(previous,next) {
        if(!session.ownsPicnic(previous) || previous.id!==next.id || day!==actions.today() ||
            window.GradedVocab.levelFor(next,"ko")!==0 ||
            JSON.stringify(previous.picnicDays || [])!==JSON.stringify(next.picnicDays || [])) return false;
        p=next;
        updated=true;
        return true;
      }
    };
    function say(text,failed,ended) {
      if(picnic) return actions.playPictureWord(text,failed,ended);
      const token=++voice;
      const signs=kind==="signs";
      actions.speak(text,signs?"ja-JP":"en-US",signs?0.84:0.92,false,()=>{},()=>{
        if(session===active && voice===token) failed();
      });
    }
    async function onFinish(data) {
      const result=await actions.finishMini(p,kind,data);
      updated=true;
      if(closed && !active && trigger.isConnected) actions.refreshMini();
      if(!result?.ok) throw Error("Practice could not be saved");
      if(kind==="cafe") {
        const record=p.cafeHistory[data.lesson];
        return {day:data.review===undefined?p.cafePractice.day:record.reviewed,history:p.cafeHistory};
      }
      if(picnic) {
        const current=actions.today(), days=p.picnicDays || [];
        return {earned:result.earned,day:days.includes(current)?current:days.at(-1) || current};
      }
      return p.signTrips;
    }
    function close(){end();}
    const common={root,day,say,stop,close,onFinish};
    async function loadPicnic(fromResult=!!trigger.closest(".round-play")){
      cleanup?.();cleanup=undefined;
      day=actions.today();
      root.innerHTML='<p role="status">그림을 꺼내고 있어요.</p>';
      const api=window.GradedVocab;
      try {
        // A new picnic day can feature words beyond the three starter fruits
        // even if no vocabulary round has been played on this profile.
        const firstMenu=!p.picnicDays?.length && !fromResult;
        await api.loadLevel("ko",0,firstMenu?p:undefined);
        if(active!==session) return;
        const cards=picnicCards(p,fromResult,day);
        if(cards.length<2) throw Error("Missing pictures");
        cleanup=window.Picnic.mount({...common,day,cards,today:actions.today,onNewDay:()=>loadPicnic(false),
          earned:p.picnicDays?.length||0,aloud:p.gradedVocab?.readAloud!==false});
      } catch {
        if(active!==session) return;
        root.innerHTML='<p role="alert">그림을 열지 못했어요. 인터넷 연결을 확인해 주세요.</p><button type="button" class="button primary">다시 열기</button>';
        root.querySelector("button").onclick=()=>{api.retry("ko");loadPicnic(fromResult);};
      }
    }
    document.body.append(dialog);
    dialog.querySelector("[data-mini-close]").onclick=close;
    dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
    dialog.addEventListener("close",close,{once:true});
    dialog.showModal();
    stop();
    if(picnic) loadPicnic();
    else if(kind==="signs") cleanup=window.Signs.mount({...common,level:window.GradedVocab.levelFor(p,"ja"),previous:p.signTrips,owner:p,today:actions.today});
    else cleanup=window.Cafe.mount({...common,level:window.GradedVocab.levelFor(p,"en"),previous:p.cafePractice,history:p.cafeHistory,today:actions.today});
  }
  window.addEventListener("pagehide",dispose);
  window.StudyMini={invite,collection,open,dispose,
    keepPicnic:(previous,next)=>active?.keepPicnic(previous,next),
    ownsPicnic:owner=>active?.ownsPicnic(owner)
  };
})();
