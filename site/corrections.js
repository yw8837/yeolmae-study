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

  window.createCorrectionSheet = ({esc,icon,speak,lang,playPictureWord,stopYoungAudio}) => {
    let rows=[];
    function audio(row,i) {
      if(row.letterSound) return `<button type="button" class="button secondary" data-action="letterSound" data-sound="${esc(row.letterSound)}">${icon("sound")} ${/^[ぁ-ゖァ-ヶ]$/.test(row.letterSound)?"발음":"글자 이름"} 듣기</button><p data-letter-status aria-live="polite"></p>`;
      if(row.recording) return `<audio controls preload="none" aria-label="문제 듣기" src="${esc(window.portableAudio?.[row.recording] || "audio/"+row.recording+".mp3")}"></audio>`;
      return row.voice ? `<button type="button" class="button secondary" data-hear="${i}">${icon("sound")} 듣기</button>` : "";
    }
    function hint(text) {
      return text?`<small class="choice-hint">${esc(text)}</small>`:"";
    }
    function comparison(row,practice=false) {
      const [mine,answer]=row.spelling ? window.spellingComparison(...row.spelling(row.mine),esc) :
        row.typed && row.mine ? contrast(row.mine,row.answer,esc) : [esc(row.mine),esc(row.answer)];
      const similar=mine.includes("<mark>") || answer.includes("<mark>");
      const withName=(value,html)=>row.labels && row.labels[value] && !String(value).includes(row.labels[value]) ?
        `<span class="correction-picture" aria-hidden="true">${row.optionPictures?.get(value) || html}</span> ${esc(row.labels[value])}` : html;
      const mineHint=practice?row.hints?.get(row.mine):row.firstHint;
      const label=row.hints || row.spelling?(practice?"이번 답":"첫 답"):"내 답";
      const why=row.explain?`<p class="why">${esc(row.explain)}</p>`:"";
      return `${row.spelling && similar?'<p class="spelling-hint">이 부분만 달라요.</p>':""}<dl>${mine && (!row.spelling || similar)?`<div><dt>${label}</dt><dd>${withName(row.mine,mine)}${hint(mineHint)}</dd></div>`:""}
        <div><dt>정답</dt><dd>${withName(row.answer,answer)}${hint(row.hints?.get(row.answer))}</dd></div></dl>
        ${row.hints && why?`<details class="redo-example"><summary>예문 보기</summary>${why}</details>`:why}`;
    }
    function sheet(items) {
      rows=items;
      if(!rows.length) return "";
      const pending=rows.filter(row=>!row.recovered).length;
      const vocab=rows.some(row=>row.hints || row.spelling);
      if(rows.length===1 && !pending) {
        const row=rows[0];
        return `<section class="corrections" aria-label="다시 맞힌 단어">
          <h3>${esc(row.prompt)}</h3>
          <article>${row.picture||""}${audio(row,0)}${comparison(row)}</article>
          <p>한 번 더 풀어도 첫 점수는 그대로예요.</p>
          <button type="button" class="button secondary" data-redo="start">지금 한 번 더 풀기</button>
        </section>`;
      }
      return `<section class="corrections" aria-label="이번 판 오답">
        <h3>${vocab || pending<rows.length?"첫 시도 오답":"틀린 것만"} <span>${rows.length}개</span></h3>
        <p>${vocab?"원하는 문제만 골라서 연습할 수 있어요.":"다시 풀 문제만 체크하세요. 점수는 그대로예요."}</p>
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
      const vocab=root.closest(".vocab-result:not(.young-result)");
      const mistakes=root.closest(".round-mistakes");
      const summary=mistakes?.querySelector("summary");
      const summaryHTML=summary?.innerHTML;
      const initialLabel=root.getAttribute("aria-label");
      // A recap is a study aid on the result, but an answer key inside a question.
      function setQuestion(active) {
        if(!vocab) return;
        vocab.toggleAttribute("data-answering",active);
        const recap=vocab.querySelector(".all-answers");
        if(active) {
          recap.open=false;
          vocab.querySelector(".practice-goal").open=false;
        }
        recap.hidden=active;
        const retry=vocab.querySelector("#round-retry");
        if(retry) {
          retry.hidden=active;
          const heading=vocab.querySelector(".round-celebration h2");
          // The recovered word can be part of the title. A hidden answer
          // must not remain reachable as a screen reader description.
          if(active || heading.contains(retry)) heading.removeAttribute("aria-describedby");
          else heading.setAttribute("aria-describedby",retry.id);
        }
      }
      const young=!!root.closest(".young-result") && rows.every(row=>row.labels && row.optionPictures);
      const trackPractice=!!vocab || young || !!root.closest(".picture-check");
      let guided=false;
      const answerFor=row=>young?`<span class="redo-picture">${row.optionPictures.get(row.answer)}${esc(row.labels[row.answer])}</span>`:esc(row.answer);
      // Optional practice is local to this open result. Never amend first attempts.
      const solved=new Set(), checked=new Set();
      let selected=[], queue=[], pos=0, remaining=[], options=[], locked=false;
      const button=(op,label,cls="primary")=>`<button type="button" class="button ${cls}" data-redo="${op}">${label}</button>`;
      const back=button("back",vocab?"내 답과 정답 비교":"오답 목록으로","quiet");
      function show(html,practicing=true) {
        if(vocab) {
          root.toggleAttribute("data-practicing",practicing);
          root.setAttribute("aria-label",practicing?"오답 연습":initialLabel);
          summary.innerHTML=practicing?`연습 닫고 결과 보기 ${icon("close")}`:summaryHTML;
        }
        root.innerHTML=html;
        if(vocab && !mistakes.open) return;
        const title=root.querySelector("h3");
        title.tabIndex=-1;
        title.focus({preventScroll:true});
        const target=vocab && !practicing?mistakes:root;
        target.scrollIntoView({block:"start"});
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
      function finish(lastCorrect) {
        setQuestion(false);
        const count=trackPractice?selected.length:queue.length;
        let title=remaining.length?"조금 더 연습해 볼까요?":"다시 다 맞혔어요!";
        const score=`${count}개 중 ${count-remaining.length}개를 맞혔어요`;
        let description=score+".";
        if(young) {
          if(!remaining.length && guided) title=count===1?"그림을 보고 찾았어요!":"그림 힌트도 써서 다 찾았어요!";
          description="첫 점수와 복습 시간은 그대로예요.";
        }
        if(vocab) {
          title=remaining.length?"고른 "+score:
            count===1?"고른 문제를 맞혔어요!":`고른 ${count}개를 모두 맞혔어요!`;
          description="첫 점수와 복습 시간은 그대로예요.";
        }
        const answer=lastCorrect?`<div class="redo-word"><strong>${answerFor(lastCorrect)}</strong>${hint(lastCorrect.hints?.get(lastCorrect.answer))}</div>`:"";
        show(`<h3>${title}</h3>${answer}<p>${description}</p>
          ${remaining.length?button("again","남은 "+remaining.length+"개만 다시 풀기"):""}${back}`);
      }
      function picturePractice(row,i) {
        const box=root.querySelector(".redo-help"), prompt=root.querySelector(".redo-prompt");
        const audio=box.querySelector("[data-hear]"), hint=box.querySelector("[data-show-picture]");
        const unlock=()=>root.querySelectorAll("[data-pick-redo]").forEach(b=>b.disabled=false);
        const live=()=>box.isConnected && !locked && queue[pos]===i;
        const reveal=()=>{
          if(!live() || !hint.isConnected) return;
          stopYoungAudio();
          prompt.textContent="같은 그림을 골라요.";
          const cue=box.querySelector(".redo-sample");
          cue.innerHTML=row.optionPictures.get(row.answer)+esc(row.labels[row.answer]);
          cue.hidden=false;
          if(document.activeElement===hint) cue.focus({preventScroll:true});
          hint.remove();
          unlock();
        };
        hint.onclick=reveal;
        audio.onclick=event=>{
          event.stopPropagation();
          audio.setAttribute("aria-busy","true");
          const clear=()=>audio.removeAttribute("aria-busy");
          playPictureWord(row.voice,()=>{clear();reveal();},()=>{clear();if(live()) unlock();},clear);
        };
      }
      function ask() {
        if(pos===queue.length) return finish();
        locked=false;
        setQuestion(true);
        const i=queue[pos], row=rows[i];
        options=shuffle(row.options || []);
        const input=options.length ? `<div class="redo-choices">${options.map((value,j)=>
          `<button class="button secondary" type="button" data-pick-redo="${j}" ${young?"disabled":""} ${row.labels?`aria-label="${esc(row.labels[value])}"`:""}>${row.optionPictures?.get(value) || esc(value)}</button>`).join("")}</div>` :
          `<form><label>${esc(row.entryLabel || "내 답")}<input required maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button class="button primary">답 확인</button></form>`;
        const help=young?`<div class="redo-help"><span class="redo-sample" hidden tabindex="-1"></span>${audio(row,i)}
          <button type="button" class="button secondary" data-show-picture>${icon("picture")} 그림 힌트</button></div>`:audio(row,i);
        show(`<h3>다시 풀기 · ${pos+1} / ${queue.length}</h3><p class="redo-prompt">${esc(row.prompt)}</p>
          ${row.picture||""}${help}${row.voice && !row.labels?`<details><summary>글로 보기</summary><p>${esc(row.voice)}</p></details>`:""}${input}<div role="status"></div>${back}`);
        if(young) picturePractice(row,i);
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
        if(trackPractice) {
          if(correct) {
            if(young && root.querySelector(".redo-sample:not([hidden])")) guided=true;
            solved.add(queue[pos]);
            checked.delete(queue[pos]);
            // Don't ask for an extra tap between the last success and the result.
            if(pos+1===queue.length && !remaining.length) return finish(row);
          } else solved.delete(queue[pos]);
          root.querySelector(".redo-choices,form")?.remove();
        }
        root.querySelectorAll("[data-pick-redo],form input,form button").forEach(b=>b.disabled=true);
        if(young) root.querySelector(".redo-help")?.remove();
        const answer=answerFor(row);
        const status=root.querySelector('[role="status"]');
        status.innerHTML=`<strong>${correct?"맞혔어요!":"여기를 다시 봐요"}</strong>
          ${correct?answer+hint(row.hints?.get(row.answer)):comparison({...row,mine:value},true)}
          ${button("next",pos+1===queue.length?"결과 보기":"다음 문제")}`;
        status.tabIndex=-1;
        status.focus({preventScroll:true});
        status.scrollIntoView({block:vocab?"center":"nearest"});
      }
      function returnToList() {
        setQuestion(false);
        show(initial,false);
        if(trackPractice && solved.size && !checked.size && root.querySelector(".correction-list") && rows.every((row,i)=>solved.has(i) || row.recovered)) {
          root.querySelector("h3").textContent="첫 오답 "+rows.length+"개, 다시 맞혔어요";
        }
        root.querySelectorAll("input").forEach(e=>{
          const i=Number(e.value);
          e.checked=checked.has(i);
          if(solved.has(i)) {
            const label=e.parentElement.querySelector("span");
            label.textContent=rows[i].prompt;
            const note=document.createElement("small");
            note.textContent="연습에서 맞힘";
            label.append(note);
          }
        });
        update();
      }
      if(vocab) mistakes.addEventListener("toggle",()=>{
        if(!mistakes.open && root.hasAttribute("data-practicing")) returnToList();
      });
      root.onclick=event=>{
        const b=event.target.closest("button");
        if(!b || b.disabled) return;
        const {redo,hear,pickRedo}=b.dataset;
        if(hear!==undefined) speak(rows[hear].voice,locale[lang]);
        if(redo || pickRedo!==undefined) {
          if(young) stopYoungAudio();
          window.speechSynthesis?.cancel();
          window.hangulAudio?.stop();
        }
        if(pickRedo!==undefined) check(options[pickRedo]);
        if(redo==="start" || redo==="quick" || redo==="again") {
          if(redo!=="again") {
            guided=false;
            checked.clear();
            selected.forEach(i=>checked.add(i));
          }
          queue=redo==="again"?remaining:selected;
          remaining=[]; pos=0; ask();
        } else if(redo==="next") {pos++;ask();}
        else if(redo==="back") returnToList();
      };
      update();
    }
    return {sheet,bind};
  };
})();
