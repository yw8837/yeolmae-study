(() => {
  "use strict";
  const api = window.GradedVocab;
  const names = {ko:"한글·국어",en:"영어",ja:"일본어"};
  window.renderGradedVocab = (vm,{esc,go,icon,number,refresh}) => {
    if (!api.ready(vm.studyLang)) {
      if(api.failed(vm.studyLang)) return '<h1>단계별 어휘</h1><p>단어장을 열지 못했어요.</p><button class="button primary" data-graded="retry">다시 열기</button>';
      api.load(vm.studyLang).then(refresh,refresh);
      return '<h1>단계별 어휘</h1><p role="status">단어장을 열고 있어요…</p>';
    }
    const p=vm.profile, lang=vm.studyLang, level=api.levelFor(p,lang), r=api.current(p,lang);
    const stats=api.summary(p,lang,level), active=r && r.phase!=="done";
    const button=(label,action,style="secondary",value="") =>
      `<button type="button" class="button ${style}" data-graded="${action}" data-value="${esc(value)}">${label}</button>`;
    const speak=(example=false)=>button(icon("sound")+(example?" 예문 듣기":" 소리 듣기"),example?"example":"sound","secondary");
    const levelSelect=`<label for="graded-level">${names[lang]} 학습 단계</label>
      <select id="graded-level">${api.labels[lang].map((title,i)=>{
        const group=i===0?"단계별 학습":i===api.coreLevels[lang]?(lang==="ko"?"외국인을 위한 한국어":"확장 어휘"):"";
        return (group?(i?"</optgroup>":"")+'<optgroup label="'+group+'">':"")+`<option value="${i}" ${level===i?"selected":""}>${esc(title)} · ${number(api.summary(p,lang,i).total)}단어</option>`;
      }).join("")}</optgroup></select>`;
    function details(e) {
      const phonetic=e.reading && e.reading!==e.term?`<p lang="ja" class="graded-reading">${esc(e.reading)}</p>`:"";
      const example=e.example?`<div class="graded-example"><p lang="${lang}">${esc(e.example)}</p>${e.translation && e.translation!==e.example?`<p>${esc(e.translation)}</p>`:""}${speak(true)}</div>`:"";
      return `<div class="graded-definition">${e.picture?`<span class="graded-picture" aria-hidden="true">${esc(e.picture)}</span>`:""}
        <h2 tabindex="-1" data-graded-focus lang="${lang}">${esc(e.term)}</h2>${phonetic}<p>${esc(e.meaning)}</p>
        ${e.gloss?`<p lang="en" class="graded-reading">${esc(e.gloss)}</p>`:""}${speak()}</div>${e.definition?`<p class="graded-example" lang="${lang}">${esc(e.definition)}</p>`:""}${example}`;
    }
    const heading=`<div class="page-heading"><h1>단계별 어휘</h1>${go("단어장","words")}</div>`;
    const auto=lang==="ko" && level===0?`<button class="text-link" type="button" data-graded="auto" aria-pressed="${p.gradedVocab?.readAloud!==false}">자동 읽기 ${p.gradedVocab?.readAloud===false?"꺼짐":"켜짐"}</button>`:"";
    const controls=`<div class="graded-level">${levelSelect}${auto}</div>`;
    const shelf=`<div class="graded-shelf"><span>연습한 단어 <b>${number(stats.seen)} / ${number(stats.total)}</b></span>
        <span>오늘 복습 <b>${number(stats.due)}</b></span></div>`;
    let panel;
    if (!active) {
      const finish=r?.phase==="done";
      const more=(stats.total>stats.seen || stats.due>0);
      const preview=api.preview(lang,level).map(e=>esc(e.term)).join(" · ");
      const recent=finish ? `<ul class="graded-recap">${r.queue.slice(0,r.size).map(id=>{
        const e=api.getEntry(id);
        return `<li><strong lang="${lang}">${esc(e.term)}</strong><span>${esc(e.meaning)}</span>${r.missed.includes(id)?'<small>내일 다시</small>':""}</li>`;}).join("")}</ul>`:"";
      panel=`<section class="graded-panel"><h2 data-graded-focus tabindex="-1">${finish?"이번에 연습한 단어":esc(api.labels[lang][level])}</h2>
        ${finish?recent:`<p class="graded-preview" lang="${lang}">${preview}</p>`}
        <p>${more?"복습할 단어를 먼저 만나고, 한 판에 최대 다섯 단어를 연습해요.":"이 단계의 단어를 모두 연습했어요. 복습 날짜가 되면 여기에 다시 나와요."}</p>
        ${more?button(finish?"다음 한 판":"단어 공부 시작","start","primary"):""}</section>`;
    } else {
      const e=api.entryFor(r), step=r.phase==="teach"?`새 단어 ${r.taught+1} / ${r.fresh.length}`:
        r.pos>=r.size?`틀린 단어 다시 보기 · ${r.pos-r.size+1} / ${r.missed.length}`:`떠올리기 ${r.pos+1} / ${r.size}`;
      const tag=`<p class="graded-step">${esc(step)}</p>`;
      let contents;
      if(r.phase==="teach") contents=details(e)+button(r.taught+1===r.fresh.length?"기억해 보기":"다음 단어","next","primary");
      else if(r.phase==="feedback") contents=`<p role="status" class="graded-feedback">${r.correct?"맞혔어요.":"이 단어를 기억해 두세요."}</p>`+details(e)+button(r.pos+1===r.queue.length?"한 판 마치기":"다음으로","next","primary");
      else {
        const mode=api.modeFor(p,lang,r,e), options=api.choices(p,lang,r,e,mode);
        const prompt=mode==="picture"?"소리를 듣고 그림을 골라요.":mode==="meaning"?"어떤 뜻일까요?":mode==="reading"?"어떻게 읽을까요?":mode==="definition"?"이 풀이에 맞는 단어는?":mode==="context"?"빈칸에 들어갈 단어는?":"이 뜻을 가진 단어는?";
        const clue=mode==="picture"?(r.hint?`<span class="graded-picture">${esc(e.picture)}</span>${esc(e.term)} · 같은 그림을 골라요.`:speak()+" "+button("그림 힌트","hint")):mode==="meaning"?esc(e.term)+" "+speak():mode==="reading"?esc(e.term):mode==="definition"?esc(e.definition):mode==="context"?esc(api.cloze(e,lang)):esc(e.meaning)+(lang==="ko" && level>=api.coreLevels.ko && e.gloss?`<p lang="en">${esc(e.gloss)}</p>`:"");
        const answerInput=["picture","meaning"].includes(mode)?"":`<details class="graded-write" ${api.writing(r,e)?"open":""}><summary>${api.writing(r,e)?"직접 입력 · 접으면 보기":"직접 입력하기"}</summary>
          <form id="graded-answer"><label for="graded-input">${mode==="reading"?"가나 읽기":"단어"} 입력</label>
            <input id="graded-input" name="answer" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" required>
            <button class="button secondary">답 확인</button></form></details>`;
        contents=`<h2 data-graded-focus tabindex="-1">${prompt}</h2><div class="graded-clue">${clue}</div>${answerInput}
          <div class="graded-options">${options.map(item=>`<button type="button" data-graded="answer" data-value="${esc(item.id)}" class="${mode==="picture"?"graded-emoji":""}" ${mode==="picture"?`aria-label="${esc(item.term)}"`:""}>${esc(api.optionValue(item,mode))}</button>`).join("")}</div>
          ${button("잘 모르겠어요","answer","secondary")}`;
      }
      panel=`<section class="graded-panel">${tag}${contents}</section>`;
    }
    return `<div class="graded">${heading}${controls}${panel}${shelf}${lang==="ja" && level<api.coreLevels.ja && !active?button("이 수준의 한자어 더 익히기","level","secondary",level+api.coreLevels.ja):""}${level>=api.coreLevels[lang]?`<details class="graded-credit"><summary>어휘 자료</summary><p>국립국어원 한국어기초사전 · <a href="https://creativecommons.org/licenses/by-sa/2.0/kr/">CC BY-SA 2.0 KR</a>. 표제어와 뜻을 선별해 재구성했습니다.${lang==="en"?" 영어 난도 자료는 도쿄외국어대학교 토노 연구실의 CEFR-J와 Octanove Labs의 C1/C2 등급(CC BY-SA 4.0)을 사용했습니다.":lang==="ja"?" JMdict의 일반 표기와 읽기를 대조하고 KANJIDIC2의 한자 난도와 빈도를 이용해 읽기 단계를 정했습니다.":""}</p></details>`:lang==="ja"?`<details class="graded-credit"><summary>어휘 자료</summary><p>일본어 표기와 읽기는 JMdict(EDRDG), 일부 뜻은 위키낱말사전과 OMW 자료를 사용했습니다. <a href="https://study.studioyeolmae.com/vocab-licenses/GRADED-JA-LICENSE.txt">출처와 이용 조건</a></p></details>`:""}</div>`;
  };
})();
