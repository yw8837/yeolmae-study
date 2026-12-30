(() => {
  "use strict";
  const api = window.GradedVocab;
  const names = {ko:"한글·국어",en:"영어",ja:"일본어"};
  window.gradedExample = (text,term,esc) => {
    const source=String(text), target=String(term || "");
    const folded=source.toLowerCase(), lookup=target.toLowerCase();
    let start=target?folded.indexOf(lookup):-1;
    while(start>=0 && ((/^[a-z]/i.test(target) && /[a-z]/i.test(source[start-1] || "")) || (/[a-z]$/i.test(target) && /[a-z]/i.test(source[start+target.length] || "")))) {
      start=folded.indexOf(lookup,start+target.length);
    }
    if(start<0) return esc(source);
    return esc(source.slice(0,start))+`<mark>${esc(source.slice(start,start+target.length))}</mark>`+esc(source.slice(start+target.length));
  };
  // Scheduling stays timestamp-based; show its date and clock in the device timezone.
  window.gradedReviewTime = (timestamp,now=Date.now()) => {
    if(timestamp<=now) return "지금";
    const when=new Date(Math.ceil(timestamp/60000)*60000), today=new Date(now), tomorrow=new Date(now);
    tomorrow.setDate(tomorrow.getDate()+1);
    const day=when.toDateString()===today.toDateString()?"오늘":
      when.toDateString()===tomorrow.toDateString()?"내일":`${when.getMonth()+1}월 ${when.getDate()}일`;
    const clock=String(when.getHours()).padStart(2,"0")+":"+String(when.getMinutes()).padStart(2,"0");
    return `${day} ${clock}부터`;
  };
  // Recall covers the entire retry queue. The comparison below is narrower:
  // only submitted wrong answers have an original response to compare.
  function retrySummary(r,shortRound,lang,word,reading) {
    const corrected=r.recalled?.length || 0;
    const missed=r.missed.length;
    if(!corrected) return missed===r.size?"다시 볼 단어를 아래에 모았어요.":"";
    if(shortRound) return `다시 도전해 ${corrected}개를 더 맞혔어요.`;
    if(reading) return `이번엔 읽기를 맞혔어요 <strong class="retry-reading" lang="ja">${word} <span>${reading}</span></strong>`;
    if(word) return `다시 맞혔어요 · <strong lang="${lang}">${word}</strong>`;
    if(corrected<missed) return `다시 푼 ${missed}개 중 ${corrected}개를 맞혔어요.`;
    if(missed===r.size) return missed===1?"다시 풀어서 맞혔어요.":`다시 풀어 ${missed}개 모두 맞혔어요.`;
    return `놓친 ${corrected}개도 다시 맞혔어요.`;
  }
  // Count scheduled first attempts, not the extra entries appended for retries.
  // Cards due today can have different unlock times. Promise the group only
  // when all its members are available, or count the ones already due now.
  function reviewNotice(ids,cards,shortRound,now) {
    const dates=ids.map(id=>cards[id]?.[1]).filter(Number.isFinite);
    if(!dates.length) return "";
    const due=dates.filter(t=>t<=now);
    const day=new Date(Math.min(...dates)).toDateString();
    const group=due.length?due:dates.filter(t=>new Date(t).toDateString()===day);
    const when=window.gradedReviewTime(Math.max(...group),now);
    if(shortRound) return `그림 ${group.length}개를 ${when} 다시 봐요.`;
    const scope=group.length<ids.length?`이번 판 중 ${group.length}개`:
      ids.length===1?"이번 단어":`이번 판 ${ids.length}개 모두`;
    return `${scope} · ${due.length?"지금 복습 가능":when+" 복습"}`;
  }

  function inputFeedback(p,r,e,lang,esc) {
    const typed=r.pos<r.size?r.errors?.[e.id]?.typed:r.retryInput;
    if(r.correct || !typed) return "";
    const mode=r.pos<r.size?r.errors[e.id].mode:api.modeFor(p,lang,r,e);
    const [mine,expected]=api.spelling(e,lang,mode,typed);
    const [a,b]=window.spellingComparison(mine,expected,esc);
    const similar=a.includes("<mark>") || b.includes("<mark>");
    if(!similar) return "";
    return `<dl class="answer-compare"><div><dt>내 답</dt><dd dir="auto" lang="${lang}">${a}</dd></div>
      <div><dt>정답</dt><dd lang="${lang}">${b}</dd></div></dl>`;
  }
  window.gradedMixLabel = ({due,fresh},lang) => due.length && fresh.length?
    `복습 ${due.length} · 새 ${lang==="ko"?"낱말":"단어"} ${fresh.length}`:"";
  let renderVersion=0;
  window.renderGradedVocab = (vm,{esc,go,icon,number,seedProgress,refresh,sheet}) => {
    const p=vm.profile, lang=vm.studyLang, level=api.levelFor(p,lang), r=api.current(p,lang);
    const version=++renderVersion;
    const levelSelect=`<label for="graded-level">${names[lang]} 학습 단계</label>
      <select id="graded-level">${api.labels[lang].map((title,i)=>{
        const group=i===0?"단계별 학습":i===api.coreLevels[lang]?(lang==="ko"?"외국인을 위한 한국어":"확장 어휘"):"";
        const count=api.deck(lang,i)?.length;
        return (group?(i?"</optgroup>":"")+'<optgroup label="'+group+'">':"")+`<option value="${i}" ${level===i?"selected":""}>${esc(title)}${count?" · "+number(count)+"단어":""}</option>`;
      }).join("")}</optgroup></select>`;
    if (!api.deck(lang,level)) {
      const header=`<h1>단계별 어휘</h1><div class="graded-level">${levelSelect}</div>`;
      if(api.failed(lang,level)) return `${header}
        <p role="status">이 단계의 단어장을 열지 못했어요.</p><button class="button primary" data-graded="retry">다시 열기</button>`;
      const update=()=>{if(version===renderVersion) refresh();};
      api.loadLevel(lang,level,p).then(update,update);
      return header+'<p role="status">단어장을 열고 있어요…</p>';
    }
    const stats=api.summary(p,lang,level), active=r && r.phase!=="done";
    const button=(label,action,style="secondary",value="") =>
      `<button type="button" class="button ${style}" data-graded="${action}" data-value="${esc(value)}">${label}</button>`;
    const speak=(example=false)=>`<button type="button" class="button graded-sound" data-graded="${example?"example":"sound"}" aria-label="${example?"예문 듣기":"소리 듣기"}">${icon("sound")}</button>`;
    function retryFeedback(e,scene) {
      const mode=api.modeFor(p,lang,r,e), reading=mode==="reading";
      const message=reading?"이번엔 읽기를 맞혔어요!":
        scene && lang!=="ko"?"새 문장에서 맞혔어요!":esc(scene?.after || "다시 떠올렸어요!");
      const first=r.errors?.[e.id]?.typed;
      // Only the first error and the fact of recovery are known. Never replay
      // free text or imply the learner typed a particular spelling on retry.
      const spelling=lang==="en" && ["term","context"].includes(mode);
      if(!first || !(reading || spelling)) return {message};
      const canonical=reading?e.reading:e.term;
      const [mine]=api.spelling(e,lang,mode,first);
      const original=reading?api.matchReadingScript(mine,canonical):mine;
      const [,correct]=window.spellingComparison(original,canonical,esc);
      if(!correct.includes("<mark>") || correct.includes("<mark>＿</mark>")) return {message};
      return reading?{message,reading:correct,hint:api.readingMarkHint(e,original)}:{message,term:correct};
    }
    const artwork=card=>window.Picnic?.picture(card) || esc(card.picture);
    function details(e,scene=null,recovery=null,sense=null) {
      const young=lang==="ko" && level===0;
      const illustration=!young && window.WordPictures?.courseArt(e,esc);
      const picture=young ?
        `<button type="button" class="graded-picture" data-graded="sound" aria-label="${esc(e.term)} 듣기">${artwork(e)}</button>` :
        e.picture?`<span class="graded-picture" aria-hidden="true">${esc(e.picture)}</span>`:"";
      const letters=Array.from(e.term);
      const title=young ? letters.map((letter,index)=>
        `<button type="button" data-graded="syllable" data-value="${index}" aria-label="${esc(letter)} 듣기">${esc(letter)}</button>`
      ).join("") : (recovery?.term || esc(e.term));
      const sounds=young ? `<div class="young-sounds">
        ${button(icon("sound")+"전체 듣기","sound","word-listen")}
        ${letters.length>1?button(icon("sound")+"한 글자씩 듣기","split","syllable-listen"):""}
      </div>${r.phase==="teach"?'<span role="status" data-young-status></span>':""}` : speak();
      const buttons=lang==="ja" && r.phase==="feedback" ? window.JapaneseAnswers?.controls(e,sense,esc,icon) : "";
      const phonetic=buttons?`<div class="graded-reading">${buttons}</div>`:
        e.reading && e.reading!==e.term?`<p lang="ja" class="graded-reading${recovery?.reading?" recovered-reading":""}">${recovery?.reading || esc(e.reading)}</p>`:"";
      const context=scene?null:api.readingExample(r,e);
      const exampleText=scene?window.ScenePlay.fill(scene,lang).text:context?.text || e.example;
      const translation=scene?(recovery?.hint || scene.why):context?.ko || e.translation;
      const count=buttons && !sense?window.JapaneseAnswers.alternatives(e):"";
      const meaning=scene?.after && recovery && lang!=="ko"?
        `<p class="scene-outcome">${esc(scene.after)}</p>`:"";
      const example=exampleText?`<div class="graded-example${scene?" scene-reason":""}"><div class="graded-example-head"><span>${scene?"다른 문장으로 익히기":"예문"}</span>${speak(true)}</div><p lang="${lang}">${window.gradedExample(exampleText,e.term,esc)}</p>${meaning}${translation && translation!==exampleText?`<p>${esc(translation)}</p>`:""}</div>`:"";
      // On a successful retry the new sentence is the lesson. Keep the full
      // bilingual dictionary entry available without repeating it above the example.
      const split=scene && recovery && e.definition ? e.meaning.indexOf(" · ") : -1;
      const brief=split>0?e.meaning.slice(0,split):e.meaning;
      const dictionary=split>0?`<details class="retry-dictionary"><summary>사전 풀이</summary>
        <p>${esc(e.meaning.slice(split+3))}</p><p lang="${lang}">${esc(e.definition)}</p></details>`:"";
      const definition=e.definition && !dictionary?`<p class="graded-example graded-definition-note" lang="${lang}">${esc(e.definition)}</p>`:"";
      return `<div class="graded-definition${young?" young-definition":illustration?" with-course-art":""}">${illustration || picture}
        <div class="graded-term"><h2 tabindex="-1"${r.phase==="teach"?" data-graded-focus":""}${e.id==="en/I"?' class="graded-capital-i"':""} lang="${lang}">${title}</h2>${count?`<small class="jp-allowed">${count}</small>`:""}${buttons?"":sounds}</div>${phonetic}${window.Spelling?.ipa(e.term,lang,true,e.meaning) || ""}${sense?"":`<p class="graded-meaning">${esc(brief)}</p>`}
        ${e.gloss?`<p lang="en" class="graded-reading">${esc(e.gloss)}</p>`:""}</div>${definition}${example}${dictionary}`;
    }
    const heading=r?'<h1 class="round-title">단계별 어휘</h1>':`<div class="page-heading"><h1>단계별 어휘</h1>${go("단어장","words")}</div>`;
    const auto=lang==="ko" && level===0?`<button class="text-link" type="button" data-graded="auto" aria-label="자동 읽기" aria-pressed="${p.gradedVocab?.readAloud!==false}">자동 읽기 ${p.gradedVocab?.readAloud===false?"켜기":"끄기"}</button>`:"";
    const controls=`<div class="graded-level">${levelSelect}${auto}</div>`;
    const shelf=`<div class="graded-shelf"><span>연습한 단어 <b>${number(stats.seen)} / ${number(stats.total)}</b></span>
        <span>오늘 복습 <b>${number(stats.due)}</b></span></div>`;
    let panel, adultSettings="";
    const shortRound=lang==="ko" && level===0;
    const perDay=api.batchSize(p,lang);
    const available=stats.total-stats.seen+stats.due;
    const nextCount=Math.min(perDay,available);
    const finish=r?.phase==="done";
    const resume=finish && p.gradedVocab?.paused?.[lang+level];
    if(finish) {
      // Show the preselected questions first without reordering the saved attempts.
      const errors=api.corrections(p,lang,r).sort((a,b)=>Number(a.recovered)-Number(b.recovered));
      const regained=r.previousMisses?.filter(id=>!r.missed.includes(id)).length;
      const harvested=r.harvested || 0;
      const win=regained?`<p class="memory-win">지난번에 헷갈린 ${regained}개를 한 번에 맞혔어요.</p>`:
        harvested && !shortRound?`<p class="memory-win">복습에서 기억 열매 ${harvested}개를 모았어요.</p>`:"";
      const first=r.size-r.missed.length;
      const perfect=r.size===1?"한 번에 맞혔어요!":`${r.size}개 모두 한 번에 맞혔어요!`;
      const score=first===r.size?perfect:`첫 시도 ${first} / ${r.size}개 정답`;
      const now=Date.now(), ids=r.queue.slice(0,r.size), cards=p.gradedVocab.cards;
      // A scheduled test should start without showing its answer on the way in.
      const id=r.recalled?.[0];
      const recovered=!shortRound && r.missed.length===1 && id && cards[id]?.[1]>now ? api.getEntry(id) : null;
      const reading=recovered && lang==="ja" && r.format===2 && api.modeFor(p,lang,r,recovered)==="reading";
      const retry=retrySummary(r,shortRound,lang,recovered && esc(recovered.term),reading && esc(recovered.reading));
      const {days,stages,index,next,portrait}=seedProgress(vm);
      const goal=p.gradedVocab.practiceDays || 3;
      const week=vm.week.filter(d=>d.studied).length;
      const growth=next?`${next[0]-days}일 더 공부하면 ${next[1]}`:`지금까지 ${number(days)}일 공부했어요`;
      const plan=api.nextBatch(p,lang,now);
      const reminder=!resume && plan.due.length && stats.due>plan.due.length?
        `다시 볼 ${shortRound?"그림":"단어"} ${number(stats.due)}개 중 ${plan.due.length}개부터 풀어요.`:
        reviewNotice(ids,cards,shortRound,now);
      const reviewOnly=!resume && plan.fresh.length && stats.due>plan.due.length;
      const reviewLabel=stats.due>perDay?`복습할 ${number(stats.due)}개 중 ${perDay}개만 풀기`:
        `새 ${shortRound?"그림":"단어"} 없이 ${stats.due}개 복습하기`;
      const follow=reviewOnly?`<button type="button" class="round-return review-only" data-graded="review-level">
        ${icon("repeat")}<span>${reviewLabel}</span>${icon("chevron")}</button>`:
        reminder?`<p class="round-return">${icon("repeat")}${reminder}</p>`:"";
      const nextKind=stats.due>=nextCount?"복습":(stats.due || shortRound)?"다음":"새 단어";
      const nextLabel=window.gradedMixLabel(plan,lang) || nextKind+" "+nextCount+"개";
      const unknown=r.missed.filter(id=>r.errors?.[id]?.pick===null).length;
      const scope=unknown && !shortRound?`<p class="round-scope">‘잘 모르겠어요’를 고른 ${unknown}개는 ‘이번 판 단어’에 있어요.</p>`:"";
      const correction=errors.length?`<details class="round-mistakes"><summary>내 답과 정답 비교 ${icon("chevron")}</summary>${scope}${sheet(errors)}</details>`:"";
      const recap=`<details class="all-answers"><summary>이번 판 단어 ${r.size}개 ${icon("chevron")}</summary><ul class="graded-recap">${ids.map(id=>{
        const e=api.getEntry(id);
        const attempt=r.errors?.[id];
        const reason=!r.errors?"":r.quietMatches?.includes(id)?"소리 대신 그림으로 찾음":!attempt?"힌트로 맞힘":attempt.pick===null?"모르겠어요":"첫 시도 오답";
        const result=r.recalled?.includes(id)?(attempt?.pick===null?"모르겠어요 → 다시 맞힘":"다시 맞힘"):reason || "복습 예정";
        const kana=lang==="ja" && e.reading && e.reading!==e.term ? ` <span lang="ja" class="recap-kana">${esc(e.reading)}</span>` : "";
        return `<li><strong lang="${lang}">${esc(e.term)}</strong>${kana}<span class="recap-meaning">${esc(e.meaning)}</span>${r.missed.includes(id)?`<small>${result}</small>`:""}</li>`;}).join("")}</ul></details>`;
      const pictureReplay=shortRound?`<div class="picture-replay" role="group" aria-label="그림을 누르면 낱말을 다시 들어요">
        ${ids.map((id,i)=>{
          const e=api.getEntry(id);
          return `<button type="button" data-graded="recap-sound" data-value="${i}" aria-label="${esc(e.term)} 다시 듣기">
            <span aria-hidden="true">${artwork(e)}</span><b>${icon("sound")}${esc(e.term)}</b></button>`;
        }).join("")}</div><span role="status" data-young-status></span>`:"";
      const gameIds=window.Harvest.practiceIds(p,lang,r);
      const play=gameIds.length<2?"":shortRound?
        '<button type="button" data-recall data-shadow><i class="riddle-guide" aria-hidden="true"></i><span>그림자 찾기</span></button>':
        window.RecallPlay.launchLabel(lang,false,gameIds.length);
      const games=play?`${play}
          <button type="button" data-harvest>${window.Harvest.fruit(true)}<span>열매 따기</span></button>`:"";
      const replay=shortRound && ids.some(id=>cards[id]?.[1]<=now)?
        `<details class="prior-round"><summary>지난 그림과 소리 ${icon("chevron")}</summary>${pictureReplay}</details>`:
        pictureReplay;
      const target=`<details class="practice-goal"><summary>
        <span class="growing-seed">${stages[index][1]} · ${growth}</span>
        <span class="study-week" aria-label="최근 7일 중 ${week}일 공부, 목표 주 ${goal}일"><span>${window.Harvest.fruit(!!vm.week.at(-1)?.studied)}${week>=goal?"목표 달성":`주 ${week}/${goal}일`}</span>${icon("pencil")}</span>
        </summary><section class="practice-plan" aria-label="주간 목표">
        <label>하루 한 판씩 <select id="practice-days">${[3,5,7].map(n=>`<option value="${n}" ${n===goal?"selected":""}>주 ${n}일</option>`).join("")}</select></label>
        <p>52주 동안 <strong>낱말 연습 약 ${number(perDay*goal*52)}회</strong></p>
        <small>한 판 ${perDay}개 기준이에요. 같은 낱말을 다시 푸는 횟수도 들어가요.</small></section></details>`;
      const account=location.protocol==="file:"?go("기록을 파일로 보관하기","settings","backup-link"):
        go(shortRound?"보호자용 · 계정에 기록 보관하기":"계정에 기록 보관하기","account","backup-link");
      if(shortRound) adultSettings=`<h3>보호자용</h3>${account}${target}${recap}`;
      const matched=shortRound && r.errors?r.missed.filter(id=>!r.errors[id] && !r.recalled?.includes(id)).length:0;
      const showRetry=retry && (!matched || r.recalled?.length);
      const foundAgain=!first && !matched && r.recalled?.length===r.size;
      const youngScore=foundAgain?(r.size===1?"다시 찾았어요!":"다 찾았어요!") : matched && !first?`${matched<r.size?"처음엔 ":""}그림으로 ${matched}개 찾았어요!`:first===r.size?(r.size===1?"한 번에 찾았어요!":`${first}개 다 맞혔어요!`):`처음에 ${first}개 맞혔어요`;
      // Credit an independent retry without replacing the first score. The
      // optional quiz hides this span, including any term or reading in it.
      const regainedTitle=!shortRound && showRetry && r.recalled?.length;
      const recovery=regainedTitle?`<span id="round-retry">${retry}</span> `:"";
      const detail=showRetry && !regainedTitle;
      panel=`<section class="graded-panel vocab-result${shortRound?" young-result":""}">
        <div class="round-celebration">${shortRound?'<span class="buddy buddy-cheer ripe" aria-hidden="true"></span>':portrait(index)}
          <div><h2 data-graded-focus tabindex="-1"${detail?' aria-describedby="round-retry"':""}>${recovery}<span class="round-score">${shortRound?youngScore:score}</span></h2>
          ${matched && first?`<p>그림을 보고 ${matched}개 더 찾았어요.</p>`:""}
          ${detail?`<p id="round-retry">${shortRound && foundAgain?`첫 시도 0개 · 다시 도전해 ${r.size}개`:retry}</p>`:""}${win}</div></div>
        ${replay}${follow}${shortRound?"":target}
        ${!shortRound || correction?`<div class="round-notes">${correction}${shortRound?"":recap}</div>`:""}
        <div class="round-apply">
          ${window.Listening?.invite(vm,icon,esc,"round") || ""}
          ${!shortRound && games?'<button type="button" class="scene-invite" data-followup hidden></button>':""}
        </div>
        <div class="round-play">${games}${window.StudyMini?.invite(vm,icon,esc,true)||go(icon("chat")+"<span>말하기 여행</span>","trip","trip-invite")}</div>
        ${!available && !resume?`<p>이 단계의 ${shortRound?"낱말":"단어"} ${number(stats.total)}개를 다 봤어요.</p>`:""}
        <footer class="round-bottom"><div class="graded-exits">
          ${resume?button("풀던 한 판 이어가기","start","primary"):available?button(nextLabel+" "+icon("arrow"),"start","primary"):
            `<button type="button" class="button primary" data-more-words>${shortRound?"다른 그림으로 놀기":"다른 단어로 한 판"} ${icon("arrow")}</button>`}
          ${go("오늘은 여기까지","lobby","button secondary")}
        </div>${shortRound?"":account}</footer></section>`;
    } else if(!active) {
      const preview=api.preview(lang,level).slice(0,shortRound?3:4).map(e=>esc(e.term)).join(" · ");
      const intro=shortRound?"세 낱말을 듣고 그림을 찾아요.":"새 단어를 먼저 익혀요. 퀴즈는 복습할 단어부터 풀어요.";
      panel=`<section class="graded-panel"><h2 data-graded-focus tabindex="-1">${esc(api.labels[lang][level])}</h2>
        <p class="graded-preview" lang="${lang}">${preview}</p>
        <p>${available?intro:"이 단계의 단어를 모두 연습했어요. 복습 날짜가 되면 여기에 다시 나와요."}</p>
        ${available?`<div class="graded-exits">${button(shortRound?"그림 세 개 찾기":"단어 공부 시작","start","primary")}</div>`:""}</section>`;
    } else {
      const e=api.entryFor(r), scene=api.retryScene(lang,r,e);
      const stepInfo=api.roundProgress(r);
      const retryReading=r.format===2 && r.pos>=r.size && lang==="ja" && !scene &&
        api.modeFor(p,lang,r,e)==="reading" && api.readingExample(r,e);
      const step=r.phase==="teach"?`${shortRound?"새 낱말":"새 단어"} ${r.taught+1} / ${r.fresh.length}`:
        r.pos>=r.size?`${scene||retryReading?"새 문장으로 재도전":"재도전"} · ${stepInfo.pos-r.size+1} / ${stepInfo.total-r.size}`:`떠올리기 ${r.pos+1} / ${r.size}`;
      const teaching=r.phase==="teach";
      // The retry counter and its fruit track the same subset. Keep the
      // picture round's full trail so children can still see guided matches.
      const retrying=!shortRound && r.pos>=r.size;
      const trailItems=teaching?r.fresh:retrying?r.missed:r.queue.slice(0,r.size);
      const trail=`<span class="graded-trail" aria-hidden="true">${trailItems.map((id,i)=>{
        if(teaching) return window.Harvest.fruit(i<=r.taught);
        if(r.quietMatches?.includes(id)) return icon("picture","guided-match");
        if(r.missed.includes(id) && !r.recalled?.includes(id)) return icon("repeat","pending-retry");
        return window.Harvest.fruit(i<r.pos || (i===r.pos && r.phase==="feedback"));
      }).join("")}</span>`;
      const tag=`<p class="graded-step">${esc(step)}${trail}</p>`;
      let contents;
      if(r.phase==="teach") {
        const next=button((r.taught+1===r.fresh.length?"기억해 보기":shortRound?"다음 낱말":"다음 단어")+(shortRound?icon("arrow"):""),"next","primary");
        const play=r.taught>=1?window.RecallPlay.launchLabel(lang,lang==="ko" && level===0,r.taught+1,true):"";
        contents=details(e)+`<div class="teach-actions">${play}${next}</div>`;
      }
      else if(r.phase==="feedback") {
        const typedMiss=r.pos<r.size?r.errors?.[e.id]?.typed:r.retryInput;
        const option=api.getEntry(r.chosen);
        const homophone=lang==="ja" && !r.correct?
          api.writtenContrast(e,api.modeFor(p,lang,r,e),typedMiss || option?.term):null;
        const chosen=option || homophone;
        const contrast=chosen && shortRound?
          `<p class="graded-mixup">고른 그림　${artwork(chosen)} <strong>${esc(chosen.term)}</strong>　·　정답 <strong>${esc(e.term)}</strong></p>`:
          chosen?`<p class="graded-mixup">${option?"내가 고른 단어":"내가 쓴 단어"} · ${chosen.picture?esc(chosen.picture)+" ":""}<strong lang="${lang}">${esc(chosen.term)}${chosen.reading && chosen.reading!==chosen.term?" ("+esc(chosen.reading)+")":""}</strong> · ${esc(chosen.meaning)}</p>`:"";
        let streak=0;
        if(r.pos<r.size) for(let j=r.pos;j>=0 && !r.missed.includes(r.queue[j]);j--) streak++;
        const comparison=homophone?"":inputFeedback(p,r,e,lang,esc);
        const sizeHint=lang==="ja" && !r.correct?api.kanaSizeHint(e,typedMiss):"";
        const sense=lang==="ja" && !r.correct && typedMiss ? window.JapaneseAnswers?.contrast(e,typedMiss) : null;
        const recovery=r.correct && !r.hint && r.pos>=r.size?retryFeedback(e,scene):null;
        let feedback;
        if(!r.correct){
          if(sense)feedback=e.term==="一日"?"달력에선 보통 이렇게 읽어요.":"뜻에 따라 읽기가 달라요.";
          else if(homophone)feedback=`둘 다 가나로 쓰면 <span lang="ja">${esc(e.reading)}</span>예요.`;
          else if(sizeHint)feedback=esc(sizeHint);
          else if(comparison)feedback="이 부분만 달라요.";
          else if(typedMiss || r.pos>=r.size)feedback="정답을 확인해요.";
          else feedback=shortRound?"끝에 한 번 더 나와요.":"한 번 더 풀 수 있어요.";
        }else if(r.hint)feedback="그림을 보고 찾았어요.";
        else if(recovery)feedback=recovery.message;
        else if(r.previousMisses?.includes(e.id))feedback="지난번엔 헷갈렸던 단어, 이번엔 맞혔어요!";
        else feedback=streak>1?`${streak}개 연속으로 맞혔어요!`:"맞혔어요.";
        const ready=api.canFinish(p,lang);
        const last=stepInfo.next===r.queue.length;
        let next=last?"한 판 마치기":"다음으로";
        if(ready)next=(r.missed.length===r.size?"":"놓친 ")+r.missed.length+"개 다시 풀기";
        const action=button(next+(shortRound?icon(last?"check":"arrow"):""),"next","primary");
        const finish=ready?button("결과만 보기","results","graded-results"):"";
        contents=`<p role="status" class="graded-feedback" tabindex="-1" data-graded-focus><span class="buddy ${r.correct?"buddy-cheer ripe":"buddy-look"}" aria-hidden="true"></span> ${feedback}</p>`+
          (sense?"":comparison)+contrast+details(e,scene,recovery,sense)+action+finish;
      }
      else {
        const mode=api.modeFor(p,lang,r,e), options=api.choices(p,lang,r,e,mode);
        // Reloading a question cannot start sound without a user gesture.
        // readYoung changes this instruction when the prompt actually plays.
        const picturePrompt=r.hint?"같은 그림을 찾아요.":"듣기를 눌러요.";
        const words=lang==="en"?e.term.trim().split(/\s+/u).length:1;
        const prompt=mode==="picture"?picturePrompt:mode==="meaning"?"어떤 뜻일까요?":mode==="reading"?"어떻게 읽을까요?":mode==="definition"?"이 풀이에 맞는 단어는?":mode==="context"?"빈칸에 들어갈 말은?":words>1?"이 뜻을 가진 표현은?":"이 뜻을 가진 단어는?";
        const pictureClue=mode!=="picture"?"":`<div class="young-listen${r.hint?" matching":""}">
          ${r.hint?`<span class="young-match"><span class="graded-picture" aria-hidden="true">${artwork(e)}</span>${esc(e.term)}</span>`:""}
          ${button(icon("sound")+(r.hint?"다시 듣기":"듣기"),"sound","young-replay")}
          ${r.hint?"":button(icon("picture")+"그림 힌트","hint","young-hint")}</div>`;
        const clue=mode==="picture"?pictureClue:mode==="meaning"?esc(e.term)+" "+speak():mode==="reading"?esc(e.term):mode==="definition"?esc(e.definition):esc(e.meaning)+(lang==="ko" && level>=api.coreLevels.ko && e.gloss?`<p lang="en">${esc(e.gloss)}</p>`:"");
        const canWrite=!["picture","meaning"].includes(mode);
        const writing=canWrite && (!options.length || api.writing(r,e));
        const switchMode=canWrite && options.length?button(writing?icon("book")+" 보기에서 고르기":icon("pencil")+" 직접 입력하기","writing","graded-write",String(!writing)):"";
        const entryLabel=mode==="reading"?"히라가나 또는 가타카나로 입력":
          words>1?"영어 "+words+"단어로 입력":
          lang==="ja" && e.reading && /[一-鿿]/u.test(e.term)?"한자나 가나로 입력":"단어 입력";
        const answerInput=writing?`<form id="graded-answer"><label for="graded-input">${entryLabel}</label>
            <input id="graded-input" lang="${lang}" name="answer" enterkeyhint="done" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" required>
            <button class="button secondary">답 확인</button></form>`+
            (lang==="ja" ? window.KanaInput?.controls("graded-input") || "" : ""):"";
        const context=retryReading || (mode==="reading" && !scene && r.previousMisses?.includes(e.id)?
          api.readingExample(r,e):null);
        const line=scene?window.ScenePlay.fill(scene,lang):null;
        const reading=(line || context) && mode==="reading";
        const meaning=mode==="reading"?(window.JapaneseAnswers?.cue(e,context?.ko) || e.meaning):"";
        const cue=scene?(reading?"":scene.cue):meaning || (mode==="context"?api.contextCue(e):"");
        const task=reading?"밑줄 친 말은 어떻게 읽을까요?":scene?"빈칸에 들어갈 말은?":prompt;
        const gap=reading?`<strong class="retry-word">${esc(e.term)}</strong>`:'<span class="scene-gap" role="img" lang="ko" aria-label="빈칸"></span>';
        const parts=context?context.text.split(e.term):line?[line.before,line.after]:
          mode==="context"?api.cloze(e,lang).split("＿＿"):null;
        const question=(cue?`<p class="retry-cue">${esc(cue)}</p>`:"")+(parts?`<div class="graded-clue retry-line" lang="${lang}">${esc(parts[0])}${gap}${esc(parts[1])}</div>`:`<div class="graded-clue${mode==="picture"?" young-question":""}">${clue}</div>`);
        const answers=writing?answerInput:`<div class="graded-options${mode==="picture" && options.length===3?" picture-trio":""}">${options.map((item,index)=>{
          const picture=mode==="picture";
          const value=picture?artwork(item):esc(line && !reading?line.show(item.term):api.optionValue(item,mode));
          const badge=picture?"":`<span class="graded-option-number" data-number="${index+1}" aria-hidden="true"></span>`;
          return `<button type="button" data-graded="answer" data-value="${esc(item.id)}" ${picture?`class="graded-emoji" aria-label="${esc(item.term)}"${r.hint?"":" disabled"}`:""}>${badge}<span>${value}</span></button>`;
        }).join("")}</div>`;
        const skip=button("잘 모르겠어요","answer","graded-skip");
        const retry=r.format===2 && r.pos>=r.size;
        const retryNote=retry && !writing && !scene && !context && mode!=="picture"?`<p class="retry-cue">${mode==="reading"?"읽기를 보기에서 한 번 더 골라요.":"배운 단어와 뜻을 보기에서 한 번 더 골라요."}</p>`:"";
        contents=`<h2 class="graded-prompt${scene||context?" retry-prompt":""}" data-graded-focus tabindex="-1">${task}</h2>${retryNote}${question}`+
          answers+`<div class="retry-tools">${switchMode}${skip}</div>`;
      }
      panel=`<section class="graded-panel graded-phase-${r.phase}">${tag}${contents}</section>`;
    }
    const extension=lang==="ja" && level<api.coreLevels.ja && !active
      ?button("이 수준의 한자어 더 익히기","level","secondary",level+api.coreLevels.ja):"";
    const sources=level>=api.coreLevels[lang]?`<p>국립국어원 한국어기초사전 · <a href="https://creativecommons.org/licenses/by-sa/2.0/kr/">CC BY-SA 2.0 KR</a>. 표제어와 뜻을 선별해 재구성했습니다.${lang==="en"?" 영어 난도 자료는 도쿄외국어대학교 토노 연구실의 CEFR-J와 Octanove Labs의 C1/C2 등급(CC BY-SA 4.0)을 사용했습니다.":lang==="ja"?" JMdict의 일반 표기와 읽기를 대조하고 KANJIDIC2의 한자 난도와 빈도를 이용해 읽기 단계를 정했습니다.":""}</p>`:lang==="ja"?`<p>일본어 표기와 읽기는 JMdict(EDRDG), 일부 뜻은 위키낱말사전과 OMW 자료를 사용했습니다. <a href="https://study.studioyeolmae.com/vocab-licenses/GRADED-JA-LICENSE.txt">출처와 이용 조건</a></p>`:"";
    const info=!active && sources?`<details class="graded-credit"><summary>어휘 자료</summary>${sources}</details>`:"";
    const voice=shortRound?`<small class="young-voice-note">${r?.phase==="teach"?"":'<span role="status" data-young-status></span>'}AI 합성 음성</small>`:
      active && ["teach","feedback"].includes(r?.phase)?'<small class="voice-credit" data-voice-status aria-live="polite">AI 합성 음성</small>':"";
    if(finish) return `<div class="graded finished">${heading}
      <div class="graded-level">${levelSelect}${adultSettings}${shelf}${extension}${info}${go("무료·플러스 이용 안내","plans","text-link")}</div>${panel}</div>`;
    return `<div class="graded${active?" in-round":""}">${heading}${controls}${panel}${voice}${active?"":shelf}${extension}${info}</div>`;
  };
})();
