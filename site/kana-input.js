/* Shared by the sentence notebook and the graded Japanese exercises.
 * Only the visible input is edited. This module never reads the answer key. */
(() => {
  "use strict";
  const latin=/[a-zａ-ｚ]/i;
  function convert(text) {
    return text.replace(/[a-zａ-ｚ][a-zａ-ｚ'’＇-]*/gi, part=>
      window.wanakana.toHiragana(part.normalize("NFKC").replace(/’/g,"'")));
  }
  function controls(target) {
    if(!["graded-input","word-input"].includes(target))return "";
    return `<div class="kana-input" data-kana-for="${target}">
      <button type="button" class="button quiet" data-action="convertRomaji" hidden>로마자를 히라가나로 바꾸기</button>
      <button type="button" class="kana-open" data-kana-open aria-haspopup="dialog">
        <svg aria-hidden="true" viewBox="0 0 22 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
          <rect x="1" y="1" width="20" height="14" rx="3"/>
          <path d="M5 5h.1M9 5h.1M13 5h.1M17 5h.1M5 8h.1M9 8h.1M13 8h.1M17 8h.1M8 11h6"/>
        </svg>히라가나 자판</button>
    </div>`;
  }
  // Mount the keys only on demand: a closed pad must not contribute letters
  // to the prompt or multiply the number of focus targets on the page.
  function keyboard() {
    const layouts = [
      ["basic","기본 글자","あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもや ゆ よらりるれろわ を ん"],
      ["voiced","탁음·반탁음","がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゔ"],
      ["small","작은 글자·장음","ぁぃぅぇぉゃゅょっーゎゕゖ"]
    ];
    const panels = layouts.map(([id,label,letters]) => {
      const keys = Array.from(letters, ch => ch === " " ? '<span aria-hidden="true"></span>' :
        `<button type="button" lang="ja" data-kana="${ch}">${ch}</button>`).join("");
      return `<div class="kana-pad" data-kana-panel="${id}" role="group" aria-label="${label}"${id==="basic"?"":" hidden"}>${keys}</div>`;
    }).join("");
    const tabs=layouts.map(([id,label])=>
      `<button type="button" data-kana-layout="${id}" aria-pressed="${id==="basic"}">${label}</button>`).join("");
    return `<div class="kana-heading">
        <h3 id="kana-prompt" tabindex="-1" autofocus></h3>
        <button type="button" data-kana-close>자판 접기</button>
      </div>
      <div class="kana-row">
        <output lang="ja" aria-label="지금 쓴 답"></output>
        <button type="button" data-kana-back aria-label="한 글자 지우기">지우기</button>
      </div>
      <div class="kana-layouts" role="group" aria-label="글자 종류">${tabs}</div>
      ${panels}
      <button type="button" class="kana-send" data-kana-send disabled>답 확인</button>`;
  }
  // Read only clues already on the screen. Never pass a card object or
  // the solution to the keyboard, even on a delayed, unassisted check.
  function promptFor(input) {
    const graded=input.closest(".graded-phase-ask");
    if(graded){
      const prompt=graded.querySelector(".retry-word, .graded-clue:not(.retry-line)") ||
        graded.querySelector(".graded-clue");
      return [prompt?.textContent,graded.querySelector(".retry-cue")?.textContent]
        .filter(Boolean).join(" · ");
    }
    const round=input.closest(".word-exercise");
    return round?.querySelector(".word-gloss, .voca-retry-head h2")?.textContent.trim() || "";
  }
  function insert(input,el,cursor) {
    const value=input.value;
    // Chrome can move the caret of a blurred field back to its pre-tap
    // location after setRangeText. Keep it only between virtual key presses.
    const at=cursor?.value===value ? cursor.at : null;
    let start=at ?? input.selectionStart ?? value.length;
    let end=at ?? input.selectionEnd ?? start;
    const insidePair=pos=>pos>0 && pos<value.length && /[\uD800-\uDBFF]/.test(value[pos-1]) && /[\uDC00-\uDFFF]/.test(value[pos]);
    if (insidePair(start)) start--;
    if (insidePair(end)) end++;
    const erase=el.hasAttribute("data-kana-back");
    if (erase && start===end && start>0) {
      if (typeof Intl.Segmenter==="function") {
        const segments=Array.from(new Intl.Segmenter("ja",{granularity:"grapheme"}).segment(value.slice(0,start)));
        start=segments.at(-1)?.index ?? start;
      } else start-=Array.from(value.slice(0,start)).at(-1)?.length || 1;
    }
    const text=erase?"":el.dataset.kana;
    if(input.maxLength>=0 && value.length-(end-start)+text.length>input.maxLength)return cursor;
    input.setRangeText(text,start,end,"end");
    input.dispatchEvent(new Event("input",{bubbles:true}));
    return {value:input.value,at:start+text.length};
  }
  function mount(root,actions) {
    const host=root.querySelector("[data-kana-for]");
    if(!host)return;
    const input=document.getElementById(host.dataset.kanaFor);
    if(!input || !root.contains(input))return;
    const open=host.querySelector("[data-kana-open]");
    const roman=host.querySelector("[data-action=convertRomaji]");
    let cursor=null, board=null;
    function sync() {
      roman.hidden=!latin.test(input.value);
      if(!board)return;
      const answer=board.querySelector("output");
      answer.textContent=input.value;
      answer.scrollLeft=answer.scrollWidth;
      board.querySelector("[data-kana-send]").disabled=!input.value.trim();
    }
    function close(submit=false){
      if(!board)return;
      board.close();
      board.remove();
      board=null;
      if(!input.isConnected)return;
      if(submit && input.value.trim()){
        input.form.requestSubmit();
        return;
      }
      open.focus({preventScroll:true});
      input.scrollIntoView({block:"center",behavior:"instant"});
    }
    function changeLayout(id){
      for(const tab of board.querySelectorAll("[data-kana-layout]"))
        tab.setAttribute("aria-pressed",String(tab.dataset.kanaLayout===id));
      for(const pad of board.querySelectorAll("[data-kana-panel]")){
        pad.hidden=pad.dataset.kanaPanel!==id;
        if(!pad.hidden)pad.scrollTop=0;
      }
    }
    open.onclick=()=>{
      if(board || !input.isConnected)return;
      board=document.createElement("dialog");
      board.className="kana-keys kana-board";
      board.setAttribute("aria-label","히라가나 자판");
      board.setAttribute("aria-describedby","kana-prompt");
      board.innerHTML=keyboard();
      board.querySelector("h3").textContent=promptFor(input) || "히라가나 자판";
      host.appendChild(board);
      sync();
      board.oncancel=e=>{e.preventDefault();close();};
      board.onclick=e=>{
        const key=e.target.closest("button");
        if(!key || !board?.open)return;
        if(key.hasAttribute("data-kana-close"))return close();
        if(key.hasAttribute("data-kana-send"))return close(true);
        if(key.hasAttribute("data-kana-layout"))return changeLayout(key.dataset.kanaLayout);
        if(key.matches("[data-kana],[data-kana-back]"))cursor=insert(input,key,cursor);
      };
      board.showModal();
    };
    roman.onclick=async e=>{
      e.stopPropagation();
      const original=input.value, kana=convert(original);
      if(kana===original || (input.maxLength>=0 && kana.length>input.maxLength))return;
      // A notebook draft may be restored immediately after conversion.
      if(input.id==="word-input"){
        const saved=await actions.wordDraft(kana);
        if(!saved || !input.isConnected || input.value!==original)return;
        cursor=null;
        input.value=kana;
        sync();
      }else{
        input.value=kana;
        input.dispatchEvent(new Event("input",{bubbles:true}));
      }
      input.focus();
    };
    input.addEventListener("focus",()=>{cursor=null;});
    input.addEventListener("input",()=>{cursor=null;sync();});
    sync();
  }
  window.KanaInput=Object.freeze({controls,mount,convert});
})();
