// One keepsake per milestone. Study days belong to the learner, not a course.
// Browsing the twelve spoken words never changes a lesson or a score.
(() => {
  "use strict";
  const looks=[
    ["flower",1,"꽃 소풍","꽃","flower","ˈflaʊɚ","花","はな"],
    ["rain",2,"비 오는 날","우산","umbrella","əmˈbɹɛlə","傘","かさ"],
    ["trail",4,"숲 탐험가","모자","hat","hæt","帽子","ぼうし"],
    ["bread",7,"빵집 주인","빵","bread","bɹɛd","パン","パン"],
    ["sail",10,"꼬마 선장","배","boat","boʊt","船","ふね"],
    ["space",14,"우주 비행사","별","star","stɑɹ","星","ほし"],
    ["paint",20,"화실에서","그림","picture","ˈpɪktʃɚ","絵","え"],
    ["winter",28,"눈 오는 날","눈","snow","snoʊ","雪","ゆき"],
    ["photo",40,"사진 여행","카메라","camera","ˈkæmɹə","カメラ","カメラ"],
    ["dino",60,"꼬마 공룡","공룡","dinosaur","ˈdaɪnəˌsɔɹ","恐竜","きょうりゅう"],
    ["magic",80,"마술사","마법","magic","ˈmædʒɪk","魔法","まほう"],
    ["crown",100,"귤 왕국","왕관","crown","kɹaʊn","王冠","おうかん"]
  ].map(([id,day,title,ko,en,ipa,ja,kana],index)=>Object.freeze({id,day,title,ko,en,ipa,ja,kana,index}));
  const hints={
    flower:"향기가 나요. 벌과 나비가 찾아와요.",
    rain:"비가 올 때 머리 위에 펼쳐요.",
    trail:"햇빛을 가리려고 머리에 써요.",
    bread:"밀가루로 반죽해서 구워요.",
    sail:"사람을 태우고 물 위를 다녀요.",
    space:"밤하늘에서 반짝여요.",
    paint:"붓과 물감으로 그려요.",
    winter:"추운 날 하늘에서 하얗게 내려요.",
    photo:"찰칵! 사진을 찍어요.",
    dino:"아주 먼 옛날에 살던 동물이에요.",
    magic:"지팡이를 휘두르니 토끼가 나타나요.",
    crown:"임금님이 머리에 쓰는 거예요."
  };
  const days=p=>new Set(p.days).size;
  const earned=p=>{const count=days(p);return looks.filter(item=>item.day<=count);};
  const eligible=(p,id)=>id==="" || earned(p).some(item=>item.id===id);
  const worn=p=>earned(p).find(item=>item.id===p.deskOutfit);
  const sprite=item=>`<span aria-hidden="true" class="suit-cut suit-sheet-${item.index<6?1:2} suit-pos-${item.index%6}"></span>`;
  function portrait(p,lang) {
    const item=worn(p);
    return item?`<span class="traveler in-costume" aria-hidden="true">${sprite(item)}</span>`:
      `<span class="traveler travel-${lang}" aria-hidden="true"></span>`;
  }
  function shortcut(p,lang) {
    const hanger=`<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><path d="M9 7a3 3 0 1 1 4.5 2.6L12 10.5V12L2.8 18a1 1 0 0 0 .6 1.8h17.2a1 1 0 0 0 .6-1.8L12 12"/></svg>`;
    return `<button type="button" class="suit-open" data-action="wardrobe" aria-haspopup="dialog" aria-label="귤이 옷장 열기">
      ${portrait(p,lang)}<span class="suit-hanger">${hanger}<b>옷장</b></span></button>`;
  }
  function shelf(p,icon) {
    return `<button type="button" class="suit-shelf" data-action="wardrobe" aria-haspopup="dialog">${shelfContent(p,icon)}</button>`;
  }
  function shelfContent(p,icon) {
    const list=earned(p), next=looks[list.length], item=worn(p) || list.at(-1) || looks[0];
    const note=next?`${next.day-days(p)}일 더 공부하면 ‘${next.title}’`:"열두 벌을 다 모았어요";
    return `${sprite(item)}<span>귤이 옷장 <b>${list.length}/${looks.length}</b><span>${note}</span></span>${icon("chevron")}`;
  }
  function entry(item,lang) {
    const term=item[lang], reading=lang==="ja"?item.kana:null;
    const label=reading || term;
    let source;
    if(item.index>=9 || (lang==="en" && item.id==="photo")) {
      const file=`look-${lang}-${item.id}`;
      source=window.portablePhraseSounds?.[file] || "listen/looks/"+file+".mp3";
    } else if(lang==="ko") {
      const slug=Array.from(term,c=>c.codePointAt(0).toString(16)).join("-");
      source=window.hangulAudio.youngClip(term) || "picture-audio/ko-"+slug+".mp3";
    } else if(lang==="en" && term==="star") {
      source=window.PostcardAudio.clip(lang,{en:{term}});
    } else if(lang==="ja" && label==="え") {
      source=window.hangulAudio.clipFor(label,lang);
    } else {
      source=window.WordSounds.clip(label,lang);
    }
    return {lang,term,reading,source};
  }
  let dismiss;
  function open(trigger,vm,actions,{icon,esc}) {
    if(dismiss)return;
    const p=vm.profile, lang=vm.studyLang, studied=days(p), list=earned(p);
    let selected=worn(p) || list.at(-1) || looks[0], saving=false;
    // Recall is an explicit, temporary choice. Open the next visit in study mode.
    let practice=false, revealed=true;
    const box=document.createElement("dialog");
    const current=()=>box.open && box.isConnected && trigger.isConnected;
    function close() {
      if(dismiss!==close)return;
      dismiss=null;
      window.WordSounds.stop();
      if(box.open)box.close();
      box.remove();
      if(trigger.isConnected)trigger.focus({preventScroll:true});
    }
    dismiss=close;
    window.WordSounds.stop();
    window.hangulAudio.stop();
    actions.stopYoungAudio?.();
    box.className="suit-room";
    box.setAttribute("aria-labelledby","suit-title");
    box.innerHTML=`<header><h2 id="suit-title">귤이 옷장</h2>
      <span>공부한 날 <b>${studied}일</b></span>
      <button type="button" data-suit-close aria-label="닫기" autofocus>${icon("close")}</button></header>
      <div class="suit-body">
        <div class="suit-scene">
          <div class="suit-art"><div></div>
            <button type="button" class="suit-mask" role="switch" aria-checked="false">
              <span aria-hidden="true"></span>낱말 가리기
            </button>
          </div>
          <div class="suit-info" aria-live="polite" aria-atomic="true"></div>
        </div>
        <div class="suit-rack" role="group" aria-label="공부한 날에 따라 모으는 옷">
          ${looks.map(item=>`<button type="button" data-look="${item.id}" class="${item.day>studied?"waiting":""}">
            ${sprite(item)}<span>${item.day}일</span></button>`).join("")}
        </div>
      </div>
      <footer><p class="suit-status" role="status"></p>
        <div><button type="button" class="suit-original">기본 모습</button>
          <p class="suit-goal"></p>
          <button type="button" class="suit-wear">이 옷 입기</button></div>
      </footer>`;
    const scene=box.querySelector(".suit-info"), status=box.querySelector(".suit-status");
    const art=box.querySelector(".suit-art>div"), mask=box.querySelector(".suit-mask");
    const note=box.querySelector(".suit-goal");
    const wear=box.querySelector(".suit-wear"), reset=box.querySelector(".suit-original");
    const tiles=[...box.querySelectorAll("[data-look]")];
    function showWord() {
      const term=selected[lang];
      const guide=lang==="en"?"/"+selected.ipa+"/":lang==="ja" && selected.kana!==term?selected.kana:"";
      if(!revealed) {
        scene.innerHTML=`<p>${esc(hints[selected.id])}</p>
          <button type="button" data-uncover>낱말 보기</button>
          <button type="button" data-suit-sound>${icon("sound")}소리 듣기</button>`;
        return;
      }
      scene.innerHTML=`<h3>${esc(selected.title)}</h3>
        <button type="button" data-suit-sound>
          <strong lang="${lang}">${esc(term)}</strong>${icon("sound")}<span class="sr-only">발음 듣기</span>
        </button>
        ${guide?`<span lang="${lang}">${esc(guide)}</span>`:""}
        ${lang==="ko"?"":`<b>${esc(selected.ko)}</b>`}`;
    }
    function show() {
      const left=selected.day-studied, active=worn(p);
      art.innerHTML=sprite(selected);
      mask.setAttribute("aria-checked",String(practice));
      revealed=!practice;
      showWord();
      for(const [i,tile] of tiles.entries()) {
        const item=looks[i], got=item.day<=studied, on=active===item;
        tile.setAttribute("aria-pressed",String(selected===item));
        tile.setAttribute("aria-label",`${practice?hints[item.id]:item.title}, ${item.day}일, ${on?"입고 있는 옷":got?"모은 옷":"미리 보기"}`);
        tile.toggleAttribute("data-wearing",on);
      }
      status.textContent="";
      wear.hidden=left>0 || active===selected;
      note.hidden=!wear.hidden;
      const firstGoal=selected.day===1?"첫 공부를 마치면 입어요":`${selected.day}일 공부하면 입어요`;
      const goal=studied?`${left}일 더 공부하면 입어요`:firstGoal;
      note.textContent=left>0?goal:"입고 있는 옷이에요";
      reset.hidden=!active;
    }
    async function save(id) {
      if(saving || !current() || !eligible(p,id))return;
      saving=true;
      const result=await actions.wear(id,{owner:p,active:current});
      saving=false;
      if(!current())return;
      if(!result?.ok) {
        status.textContent=result?.reason==="storage"?"옷을 저장하지 못했어요. 기기의 저장 공간을 확인해 주세요.":"기록이 바뀌었어요. 옷장을 다시 열어 주세요.";
        return;
      }
      const desk=document.querySelector(".desk-lesson .traveler"), row=document.querySelector(".suit-shelf");
      if(desk)desk.outerHTML=portrait(p,lang);
      if(row)row.innerHTML=shelfContent(p,icon);
      close();
    }
    box.addEventListener("click",event=>{
      const button=event.target.closest("button");
      if(!button || saving)return;
      if(button.hasAttribute("data-suit-close"))return close();
      if(button.hasAttribute("data-suit-sound")) {
        const piece=entry(selected,lang);
        status.textContent="";
        return window.WordSounds.play(actions,piece,{source:piece.source,button,
          failed:()=>{status.textContent="기기의 미디어 음량과 음성 언어를 확인해 주세요.";}});
      }
      window.WordSounds.stop();
      if(button===mask) {
        practice=!practice;
        show();
      } else if(button.hasAttribute("data-uncover")) {
        revealed=true;
        status.textContent="";
        showWord();
        scene.querySelector("button").focus({preventScroll:true});
      } else if(button.dataset.look) {
        selected=looks[tiles.indexOf(button)];
        show();
      } else if(!button.hidden && (button===wear || button===reset)) {
        save(button===wear?selected.id:"");
      }
    });
    box.addEventListener("close",close,{once:true});
    show();
    document.body.append(box);
    box.showModal();
  }
  window.Wardrobe=Object.freeze({looks:Object.freeze(looks),eligible,entry,portrait,shortcut,shelf,open,dispose:()=>dismiss?.()});
})();
