(() => {
  "use strict";
  const api = window.GradedVocab;
  const names = {ko:"한글·국어",en:"영어",ja:"일본어"};
  function inputFeedback(p,r,e,lang,esc) {
    const typed=r.pos<r.size?r.errors?.[e.id]?.typed:r.retryInput;
    if(r.correct || !typed) return "";
    const mode=r.pos<r.size?r.errors[e.id].mode:api.modeFor(p,lang,r,e);
    const [mine,expected]=api.spelling(e,lang,mode,typed);
    const [a,b]=window.spellingComparison(mine,expected,esc);
    return `<dl class="answer-compare"><div><dt>내 답</dt><dd dir="auto" lang="${lang}">${a}</dd></div>
      <div><dt>정답</dt><dd lang="${lang}">${b}</dd></div></dl>`;
  }
  window.renderGradedVocab = (vm,{esc,go,icon,number,growingSeed,studyWeek,refresh,sheet}) => {
    if (!api.ready(vm.studyLang)) {
      if(api.failed(vm.studyLang)) return '<h1>단계별 어휘</h1><p>단어장을 열지 못했어요.</p><button class="button primary" data-graded="retry">다시 열기</button>';
      api.load(vm.studyLang).then(refresh,refresh);
      return '<h1>단계별 어휘</h1><p role="status">단어장을 열고 있어요…</p>';
    }
    const p=vm.profile, lang=vm.studyLang, level=api.levelFor(p,lang), r=api.current(p,lang);
    const stats=api.summary(p,lang,level), active=r && r.phase!=="done";
    const button=(label,action,style="secondary",value="") =>
      `<button type="button" class="button ${style}" data-graded="${action}" data-value="${esc(value)}">${label}</button>`;
    const speak=(example=false)=>`<button type="button" class="button graded-sound" data-graded="${example?"example":"sound"}" aria-label="${example?"예문 듣기":"소리 듣기"}">${icon("sound")}</button>`;
    function highlighted(text,term) {
      const source=String(text), target=String(term || "");
      const folded=source.toLowerCase(), lookup=target.toLowerCase();
      let start=target?folded.indexOf(lookup):-1;
      while(start>=0 && ((/^[a-z]/i.test(target) && /[a-z]/i.test(source[start-1] || "")) || (/[a-z]$/i.test(target) && /[a-z]/i.test(source[start+target.length] || "")))) {
        start=folded.indexOf(lookup,start+target.length);
      }
      if(start<0) return esc(source);
      return esc(source.slice(0,start))+`<mark>${esc(source.slice(start,start+target.length))}</mark>`+esc(source.slice(start+target.length));
    }
    const levelSelect=`<label for="graded-level">${names[lang]} 학습 단계</label>
      <select id="graded-level">${api.labels[lang].map((title,i)=>{
        const group=i===0?"단계별 학습":i===api.coreLevels[lang]?(lang==="ko"?"외국인을 위한 한국어":"확장 어휘"):"";
        return (group?(i?"</optgroup>":"")+'<optgroup label="'+group+'">':"")+`<option value="${i}" ${level===i?"selected":""}>${esc(title)} · ${number(api.summary(p,lang,i).total)}단어</option>`;
      }).join("")}</optgroup></select>`;
    function details(e,scene=null) {
      const young=lang==="ko" && level===0;
      const picture=young ?
        `<button type="button" class="graded-picture" data-graded="sound" aria-label="${esc(e.term)} 듣기">${esc(e.picture)}</button>` :
        e.picture?`<span class="graded-picture" aria-hidden="true">${esc(e.picture)}</span>`:"";
      const letters=Array.from(e.term);
      const title=young ? letters.map((letter,index)=>
        `<button type="button" data-graded="syllable" data-value="${index}" aria-label="${esc(letter)} 듣기">${esc(letter)}</button>`
      ).join("") : esc(e.term);
      const sounds=young ? `<div class="young-sounds">
        ${button(icon("sound")+"전체 듣기","sound","word-listen")}
        ${letters.length>1?button(icon("sound")+"한 글자씩 듣기","split","syllable-listen"):""}
      </div>` : speak();
      const phonetic=e.reading && e.reading!==e.term?`<p lang="ja" class="graded-reading">${esc(e.reading)}</p>`:"";
      const exampleText=scene?window.ScenePlay.fill(scene,lang).text:e.example;
      const translation=scene?scene.why:e.translation;
      const example=exampleText?`<div class="graded-example${scene?" scene-reason":""}"><div class="graded-example-head"><span>${scene?"다른 문장으로 익히기":"예문"}</span>${speak(true)}</div><p lang="${lang}">${highlighted(exampleText,e.term)}</p>${translation && translation!==exampleText?`<p>${esc(translation)}</p>`:""}</div>`:"";
      return `<div class="graded-definition${young?" young-definition":""}">${picture}
        <div class="graded-term"><h2 tabindex="-1" ${r.phase==="teach"?"data-graded-focus":""} lang="${lang}">${title}</h2>${sounds}</div>${phonetic}<p class="graded-meaning">${esc(e.meaning)}</p>
        ${e.gloss?`<p lang="en" class="graded-reading">${esc(e.gloss)}</p>`:""}</div>${e.definition?`<p class="graded-example graded-definition-note" lang="${lang}">${esc(e.definition)}</p>`:""}${example}`;
    }
    const heading=active?'<h1 class="round-title">단계별 어휘</h1>':`<div class="page-heading"><h1>단계별 어휘</h1>${go("단어장","words")}</div>`;
    const auto=lang==="ko" && level===0?`<button class="text-link" type="button" data-graded="auto" aria-pressed="${p.gradedVocab?.readAloud!==false}">자동 읽기 ${p.gradedVocab?.readAloud===false?"꺼짐":"켜짐"}</button>`:"";
    const controls=`<div class="graded-level">${levelSelect}${auto}</div>`;
    const shelf=`<div class="graded-shelf"><span>연습한 단어 <b>${number(stats.seen)} / ${number(stats.total)}</b></span>
        <span>오늘 복습 <b>${number(stats.due)}</b></span></div>`;
    let panel;
    if (!active) {
      const finish=r?.phase==="done";
      const more=(stats.total>stats.seen || stats.due>0);
      const shortRound=lang==="ko" && level===0;
      const preview=api.preview(lang,level).slice(0,shortRound?3:4).map(e=>esc(e.term)).join(" · ");
      const roundIntro=shortRound?"세 낱말을 듣고 그림을 찾아요.":"한 판에 최대 다섯 단어를 연습해요. 복습할 단어부터 시작해요.";
      const errors=finish?api.corrections(p,lang,r):[];
      const correction=errors.length?`<details class="round-mistakes"><summary>처음 틀린 ${errors.length}개 다시 보기</summary>${sheet(errors)}</details>`:"";
      const exits=`<div class="graded-exits">${more?button(finish?"다음 한 판":shortRound?"그림 세 개 찾기":"단어 공부 시작","start","primary"):""}${finish?go("오늘은 여기까지","home","button secondary"):""}</div>`;
      const game=finish && r.size>1?`<div class="round-play">${window.RecallPlay.launchLabel(lang,shortRound,r.size)}
        <button type="button" data-harvest>${window.Harvest.fruit(true)}<span>열매 따기<small>${shortRound?"낱말과 그림 짝짓기":"단어와 뜻 짝짓기"}</small></span></button></div>`:"";
      const regained=finish?r.previousMisses?.filter(id=>!r.missed.includes(id)):[];
      const win=regained?.length?`<p class="memory-win">${window.Harvest.fruit(true)} 지난번에 헷갈린 ${regained.length}개를 이번엔 한 번에 맞혔어요.</p>`:"";
      const recent=finish ? `<p>첫 시도에 ${number(r.size-r.missed.length)}개를 혼자 맞혔어요.${r.recalled?.length?` 다시 도전해 ${number(r.recalled.length)}개를 더 떠올렸어요.`:""}</p>${win}${exits}${correction}${game}<details class="all-answers"><summary>이번 판 낱말 전체</summary><ul class="graded-recap">${r.queue.slice(0,r.size).map(id=>{
        const e=api.getEntry(id);
        const due=p.gradedVocab.cards[id]?.[1];
        const attempt=r.errors?.[id];
        const reason=!r.errors?"":!attempt?"힌트로 맞힘 · ":attempt.pick===null?"모르겠어요 · ":"";
        const reviewLabel=reason+(due<=Date.now()?"복습할 차례":"복습 예정");
        return `<li><strong lang="${lang}">${esc(e.term)}</strong><span>${esc(e.meaning)}</span>${r.missed.includes(id)?`<small>${reviewLabel}</small>`:""}</li>`;}).join("")}</ul></details>`:"";
      const days=p.gradedVocab?.practiceDays || 3;
      const perDay=shortRound?3:5;
      const projection=finish?`<details class="practice-goal"><summary>주 ${days}일 목표 바꾸기</summary><section class="practice-plan" aria-label="주간 목표">
        <label>하루 한 판씩 <select id="practice-days">${[3,5,7].map(n=>`<option value="${n}" ${n===days?"selected":""}>주 ${n}일</option>`).join("")}</select></label>
        <p>52주 동안 <strong>낱말 연습 약 ${number(perDay*days*52)}회</strong></p>
        <small>한 판 ${perDay}개 기준이에요. 같은 낱말을 다시 푸는 횟수도 들어가요.</small></section></details>`:"";
      const accountLinks=finish?`<details class="after-round"><summary>${shortRound?"보호자용 · 기록 저장과 이용권":"내 기록 저장과 이용권"}</summary>
        <p>오늘 공부한 기록은 이 기기에 있어요. 계정에 보관하려면 로그인 후 ‘이 기기 진도를 계정에 저장’을 눌러 주세요.</p>
        ${go("학습 계정 열기","account","button secondary")} ${go("무료·플러스 이용 안내","plans","text-link")}</details>`:"";
      panel=`<section class="graded-panel"><h2 data-graded-focus tabindex="-1">${finish?`낱말 ${r.size}개를 연습했어요`:esc(api.labels[lang][level])}</h2>
        ${finish?recent:`<p class="graded-preview" lang="${lang}">${preview}</p>`}
        ${finish?studyWeek(vm)+growingSeed(vm):""}${projection}
        ${!finish || !more?`<p>${more?roundIntro:"이 단계의 단어를 모두 연습했어요. 복습 날짜가 되면 여기에 다시 나와요."}</p>`:""}
        ${finish?"":exits}${finish?go(icon("leaf")+" "+window.StudyTrip.label(p,vm.today),"trip","trip-invite"):""}${accountLinks}</section>`;
    } else {
      const e=api.entryFor(r), scene=api.retryScene(lang,r,e);
      const step=r.phase==="teach"?`새 단어 ${r.taught+1} / ${r.fresh.length}`:
        r.pos>=r.size?`한 번 더 떠올리기 · ${r.pos-r.size+1} / ${r.missed.length}`:`떠올리기 ${r.pos+1} / ${r.size}`;
      const teaching=r.phase==="teach";
      const trailItems=teaching?r.fresh:r.queue.slice(0,r.size);
      const trail=`<span class="graded-trail" aria-hidden="true">${trailItems.map((id,i)=>{
        if(teaching) return window.Harvest.fruit(i<=r.taught);
        if(r.missed.includes(id) && !r.recalled?.includes(id)) return icon("repeat","pending-retry");
        return window.Harvest.fruit(i<r.pos || (i===r.pos && r.phase==="feedback"));
      }).join("")}</span>`;
      const tag=`<p class="graded-step">${esc(step)}${trail}</p>`;
      let contents;
      if(r.phase==="teach") {
        const next=button(r.taught+1===r.fresh.length?"기억해 보기":"다음 단어","next","primary");
        const play=r.taught>=1?window.RecallPlay.launchLabel(lang,lang==="ko" && level===0,r.taught+1,true):"";
        contents=details(e)+`<div class="teach-actions${r.taught===1?" first-play":""}">${play}${next}</div>`;
      }
      else if(r.phase==="feedback") {
        const chosen=api.getEntry(r.chosen);
        const contrast=chosen?`<p class="graded-mixup">내가 고른 단어 · ${chosen.picture?esc(chosen.picture)+" ":""}<strong lang="${lang}">${esc(chosen.term)}${chosen.reading && chosen.reading!==chosen.term?" ("+esc(chosen.reading)+")":""}</strong> · ${esc(chosen.meaning)}</p>`:"";
        let streak=0;
        if(r.pos<r.size) for(let j=r.pos;j>=0 && !r.missed.includes(r.queue[j]);j--) streak++;
        const comparison=inputFeedback(p,r,e,lang,esc);
        const feedback=!r.correct?(comparison.includes("<mark>")?"이 부분이 달라요.":r.pos<r.size?"끝에 한 번 더 나와요.":"정답을 확인해요."): r.hint?"그림을 보고 찾았어요.":r.pos>=r.size?esc(scene?.after || "다시 떠올렸어요!"):
          r.previousMisses?.includes(e.id)?"지난번엔 헷갈렸던 단어, 이번엔 맞혔어요!":
          streak>1?`${streak}개 연속으로 맞혔어요!`:"맞혔어요.";
        contents=`<p role="status" class="graded-feedback" tabindex="-1" data-graded-focus>${r.correct?window.Harvest.fruit(true):icon("repeat")} ${feedback}</p>`+comparison+contrast+details(e,scene)+button(r.pos+1===r.queue.length?"한 판 마치기":"다음으로","next","primary");
      }
      else {
        const mode=api.modeFor(p,lang,r,e), options=api.choices(p,lang,r,e,mode);
        const prompt=mode==="picture"?"소리를 듣고 그림을 골라요.":mode==="meaning"?"어떤 뜻일까요?":mode==="reading"?"어떻게 읽을까요?":mode==="definition"?"이 풀이에 맞는 단어는?":mode==="context"?"빈칸에 들어갈 단어는?":"이 뜻을 가진 단어는?";
        const clue=mode==="picture"?(r.hint?`<span class="graded-picture">${esc(e.picture)}</span>${esc(e.term)} · 같은 그림을 골라요.`:speak()+" "+button("그림 힌트","hint")):mode==="meaning"?esc(e.term)+" "+speak():mode==="reading"?esc(e.term):mode==="definition"?esc(e.definition):mode==="context"?esc(api.cloze(e,lang)):esc(e.meaning)+(lang==="ko" && level>=api.coreLevels.ko && e.gloss?`<p lang="en">${esc(e.gloss)}</p>`:"");
        const answerInput=["picture","meaning"].includes(mode)?"":`<details class="graded-write" ${api.writing(r,e)?"open":""}><summary>${api.writing(r,e)?icon("book")+" 보기에서 고르기":icon("pencil")+" 직접 입력하기"}</summary>
          <form id="graded-answer"><label for="graded-input">${mode==="reading"?"히라가나 또는 가타카나로 입력":"단어 입력"}</label>
            <input id="graded-input" name="answer" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" required>
            <button class="button secondary">답 확인</button></form></details>`;
        const line=scene && window.ScenePlay.fill(scene,lang);
        const reading=scene && mode==="reading";
        const cue=reading?"":scene?scene.cue:mode==="context"?api.contextCue(e):"";
        const gap=reading?`<strong class="retry-word">${esc(e.term)}</strong>`:'<span class="scene-gap" role="img" lang="ko" aria-label="빈칸"></span>';
        const question=(cue?`<p class="retry-cue">${esc(cue)}</p>`:"")+(scene?`<div class="graded-clue retry-line" lang="${lang}">${esc(line.before)}${gap}${esc(line.after)}</div>`:`<div class="graded-clue">${clue}</div>`);
        const answers=`<div class="graded-options${mode==="picture" && options.length===3?" picture-trio":""}">${options.map((item,index)=>{
          const value=esc(line && !reading?line.show(item.term):api.optionValue(item,mode));
          const picture=mode==="picture";
          const badge=picture?"":`<span class="graded-option-number" data-number="${index+1}" aria-hidden="true"></span>`;
          return `<button type="button" data-graded="answer" data-value="${esc(item.id)}" ${picture?`class="graded-emoji" aria-label="${esc(item.term)}"`:""}>${badge}<span>${value}</span></button>`;
        }).join("")}</div>`;
        const skip=button("잘 모르겠어요","answer","graded-skip");
        contents=`<h2 class="graded-prompt" data-graded-focus tabindex="-1">${reading?"밑줄 친 말은 어떻게 읽을까요?":scene?"다른 문장으로 한 번 더":prompt}</h2>${question}`+
          answers+`<div class="retry-tools">${answerInput}${skip}</div>`;
      }
      panel=`<section class="graded-panel graded-phase-${r.phase}">${tag}${contents}</section>`;
    }
    const extension=lang==="ja" && level<api.coreLevels.ja && !active
      ?button("이 수준의 한자어 더 익히기","level","secondary",level+api.coreLevels.ja):"";
    const sources=level>=api.coreLevels[lang]?`<p>국립국어원 한국어기초사전 · <a href="https://creativecommons.org/licenses/by-sa/2.0/kr/">CC BY-SA 2.0 KR</a>. 표제어와 뜻을 선별해 재구성했습니다.${lang==="en"?" 영어 난도 자료는 도쿄외국어대학교 토노 연구실의 CEFR-J와 Octanove Labs의 C1/C2 등급(CC BY-SA 4.0)을 사용했습니다.":lang==="ja"?" JMdict의 일반 표기와 읽기를 대조하고 KANJIDIC2의 한자 난도와 빈도를 이용해 읽기 단계를 정했습니다.":""}</p>`:lang==="ja"?`<p>일본어 표기와 읽기는 JMdict(EDRDG), 일부 뜻은 위키낱말사전과 OMW 자료를 사용했습니다. <a href="https://study.studioyeolmae.com/vocab-licenses/GRADED-JA-LICENSE.txt">출처와 이용 조건</a></p>`:"";
    const info=!active && sources?`<details class="graded-credit"><summary>어휘 자료</summary>${sources}</details>`:"";
    const voice=lang==="ko" && level===0?'<small class="young-voice-note">AI 합성 음성</small>':"";
    return `<div class="graded${active?" in-round":""}">${heading}${controls}${panel}${voice}${active?"":shelf}${extension}${info}</div>`;
  };
})();
