/* A result sheet owns its own unscored practice. No second submission to the course. */
(() => {
  "use strict";
  const locale = {ko:"ko-KR",en:"en-US",ja:"ja-JP"};
  const normalize = s => s.normalize("NFKC").trim().toLowerCase().replace(/[.!?]+$/, "");
  function shuffle(options) {
    const result = [...new Set(options)];
    for (let i=result.length-1; i>0; i--) {
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  // Highlight the differing span in a short spelling answer, keeping shared ends intact.
  function contrast(typed, answer, esc) {
    const a=Array.from(typed), b=Array.from(answer);
    let i=0, j=0;
    while(i<a.length && a[i]===b[i]) i++;
    while(j<Math.min(a.length,b.length)-i && a.at(-1-j)===b.at(-1-j)) j++;
    const mark=x=>esc(x.slice(0,i).join(""))+"<mark>"+esc(x.slice(i,x.length-j).join("") || "＿")+"</mark>"+esc(x.slice(x.length-j).join(""));
    return [mark(a),mark(b)];
  }

  // A small spelling hint shared by typed-answer activities. Keep original casing.
  window.spellingComparison = (typed, answer, esc) => {
    typed=String(typed ?? ""); answer=String(answer ?? "");
    const plain=[esc(typed),esc(answer)];
    // Keep sentences and unrelated answers readable, and bound segmentation work.
    if(typed.length>120 || answer.length>120) return plain;
    const segmenter=typeof Intl.Segmenter==="function" ? new Intl.Segmenter(undefined,{granularity:"grapheme"}) : null;
    // Without grapheme support, complex clusters are safer to leave unmarked.
    if(!segmenter && /[\p{Mark}\u200d\u1100-\u11ff]/u.test(typed+answer)) return plain;
    const split=s=>segmenter ? Array.from(segmenter.segment(s),part=>part.segment) : Array.from(s);
    const a=split(typed), b=split(answer);
    if(Math.max(a.length,b.length)>32 || Math.abs(a.length-b.length)>1) return plain;
    const ak=a.map(c=>c.toLowerCase()), bk=b.map(c=>c.toLowerCase());
    let i=0, j=0;
    while(i<Math.min(a.length,b.length) && ak[i]===bk[i]) i++;
    while(j<Math.min(a.length,b.length)-i && ak.at(-1-j)===bk.at(-1-j)) j++;
    const am=ak.slice(i,a.length-j), bm=bk.slice(i,b.length-j);
    const single=am.length<=1 && bm.length<=1 && am.length+bm.length>0;
    const swapped=am.length===2 && bm.length===2 && am[0]===bm[1] && am[1]===bm[0];
    if(!single && !swapped) return plain;
    // A completely different one-letter word is not a spelling neighbour.
    if(a.length && b.length && i+j===0 && !swapped) return plain;
    const mark=x=>esc(x.slice(0,i).join(""))+"<mark>"+esc(x.slice(i,x.length-j).join("") || "＿")+"</mark>"+esc(x.slice(x.length-j).join(""));
    return [mark(a),mark(b)];
  };

  window.createCorrectionSheet = ({esc,icon,speak,lang}) => {
    let rows=[];
    function audio(row,i) {
      if(row.letterSound) return `<button type="button" class="button secondary" data-action="letterSound" data-sound="${esc(row.letterSound)}">${icon("sound")} 글자 이름 듣기</button><p data-letter-status aria-live="polite"></p>`;
      if(row.recording) return `<audio controls preload="none" aria-label="문제 듣기" src="${esc(window.portableAudio?.[row.recording] || "audio/"+row.recording+".mp3")}"></audio>`;
      return row.voice ? `<button type="button" class="button secondary" data-hear="${i}">${icon("sound")} 듣기</button>` : "";
    }
    function comparison(row) {
      const [mine,answer]=row.spelling ? window.spellingComparison(...row.spelling(row.mine),esc) :
        row.typed && row.mine ? contrast(row.mine,row.answer,esc) : [esc(row.mine),esc(row.answer)];
      const similar=mine.includes("<mark>") || answer.includes("<mark>");
      const withName=(value,html)=>row.labels && row.labels[value] && !String(value).includes(row.labels[value]) ?
        `<span class="correction-picture" aria-hidden="true">${html}</span> ${esc(row.labels[value])}` : html;
      return `${row.spelling && similar?'<p class="spelling-hint">이 부분만 달라요.</p>':""}<dl>${mine && (!row.spelling || similar)?`<div><dt>내 답</dt><dd>${withName(row.mine,mine)}</dd></div>`:""}
        <div><dt>정답</dt><dd>${withName(row.answer,answer)}</dd></div></dl>
        ${row.explain?`<p class="why">${esc(row.explain)}</p>`:""}`;
    }
    function sheet(items) {
      rows=items;
      if(!rows.length) return "";
      const pending=rows.filter(row=>!row.recovered).length;
      if(rows.length===1 && !pending) {
        const row=rows[0];
        return `<section class="corrections" aria-label="다시 맞힌 단어">
          <h3>${esc(row.prompt)}</h3>
          <article>${audio(row,0)}${comparison(row)}</article>
          <p>한 번 더 풀어도 첫 점수는 그대로예요.</p>
          <button type="button" class="button secondary" data-redo="start">지금 한 번 더 풀기</button>
        </section>`;
      }
      return `<section class="corrections" aria-label="이번 판 오답">
        <h3>${rows.some(row=>row.recovered)?"첫 시도 오답":"틀린 것만"} <span>${rows.length}개</span></h3>
        <p>다시 풀 문제만 체크하세요. 점수는 그대로예요.</p>
        ${rows.length>1?'<button type="button" class="button primary" data-redo="quick"></button>':""}
        <div class="correction-list">${rows.map((row,i)=>`<article>
          <label><input type="checkbox" ${row.recovered?"":"checked"} value="${i}"><span>${esc(row.prompt)}${row.recovered?" · 다시 맞힘":""}</span></label>
          ${row.picture||""}${audio(row,i)}${row.voice && !row.labels?`<p>${esc(row.voice)}</p>`:""}${comparison(row)}</article>`).join("")}</div>
        <button type="button" class="button primary" data-redo="start">체크한 ${pending}개 다시 풀기</button>
      </section>`;
    }
    function bind(app) {
      const root=app.querySelector(".corrections");
      if(!root || !rows.length) return;
      const initial=root.innerHTML;
      let selected=[], queue=[], pos=0, remaining=[], options=[], locked=false;
      const button=(op,label,cls="primary")=>`<button type="button" class="button ${cls}" data-redo="${op}">${label}</button>`;
      const back=button("back","오답 목록으로","quiet");
      function show(html) {
        root.innerHTML=html;
        const title=root.querySelector("h3");
        title.tabIndex=-1;
        title.focus({preventScroll:true});
        root.scrollIntoView({block:"start"});
      }
      function update() {
        if(rows.length===1 && rows[0].recovered) {selected=[0]; return;}
        selected=Array.from(root.querySelectorAll("input:checked"),e=>Number(e.value));
        root.querySelectorAll("[data-redo=start],[data-redo=quick]").forEach(start=>{
          start.disabled=!selected.length;
          start.textContent=selected.length?"체크한 "+selected.length+"개 다시 풀기":"문제를 골라 주세요";
        });
      }
      root.onchange=event=>{if(event.target.type==="checkbox") update();};
      function ask() {
        locked=false;
        if(pos===queue.length) {
          show(`<h3>${remaining.length?"조금 더 연습해 볼까요?":"다시 다 맞혔어요!"}</h3>
            <p>${queue.length}개 중 ${queue.length-remaining.length}개를 맞혔어요.</p>
            ${remaining.length?button("again","남은 "+remaining.length+"개만 다시 풀기"):""}${back}`);
          return;
        }
        const i=queue[pos], row=rows[i];
        options=shuffle(row.options || []);
        const input=options.length ? `<div class="redo-choices">${options.map((value,j)=>
          `<button class="button secondary" type="button" data-pick-redo="${j}" ${row.labels?`aria-label="${esc(row.labels[value])}"`:""}>${row.optionPictures?.get(value) || esc(value)}</button>`).join("")}</div>` :
          `<form><label>내 답<input required maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button class="button primary">답 확인</button></form>`;
        show(`<h3>다시 풀기 · ${pos+1} / ${queue.length}</h3><p class="redo-prompt">${esc(row.prompt)}</p>
          ${row.picture||""}${audio(row,i)}${row.voice && !row.labels?`<details><summary>글로 보기</summary><p>${esc(row.voice)}</p></details>`:""}${input}<div role="status"></div>${back}`);
        const form=root.querySelector("form");
        if(form) form.onsubmit=e=>{
          e.preventDefault();
          const value=form.querySelector("input").value.trim();
          if(value) check(value);
        };
      }
      function check(value) {
        if(locked) return;
        locked=true;
        const row=rows[queue[pos]];
        const correct=options.length ? value===row.answer : row.accept ? row.accept(value) : normalize(value)===normalize(row.answer);
        if(!correct) remaining.push(queue[pos]);
        root.querySelectorAll("[data-pick-redo],form input,form button").forEach(b=>b.disabled=true);
        const status=root.querySelector('[role="status"]');
        status.innerHTML=`<strong>${correct?"맞혔어요!":"여기를 다시 봐요"}</strong>
          ${correct?esc(row.answer):comparison({...row,mine:value})}
          ${button("next",pos+1===queue.length?"결과 보기":"다음 문제")}`;
        status.tabIndex=-1;
        status.focus();
        status.scrollIntoView({block:"nearest"});
      }
      root.onclick=event=>{
        const b=event.target.closest("button");
        if(!b || b.disabled) return;
        const {redo,hear,pickRedo}=b.dataset;
        if(hear!==undefined) speak(rows[hear].voice,locale[lang]);
        if(redo || pickRedo!==undefined) {window.speechSynthesis?.cancel(); window.hangulAudio?.stop();}
        if(pickRedo!==undefined) check(options[pickRedo]);
        if(redo==="start" || redo==="quick" || redo==="again") {
          queue=redo==="again"?remaining:selected;
          remaining=[]; pos=0; ask();
        } else if(redo==="next") {pos++;ask();}
        else if(redo==="back") {
          show(initial);
          root.querySelectorAll("input").forEach(e=>e.checked=selected.includes(Number(e.value)));
          update();
        }
      };
      update();
    }
    return {sheet,bind};
  };
})();
