(function () {
  "use strict";
  const esc = (value) =>
    String(value == null ? "" : value).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const number = (value) =>
    new Intl.NumberFormat("ko-KR").format(Number(value) || 0);
  /* Icons from @tabler/icons 3.31.0.
MIT License

Copyright (c) 2020-2024 Paweł Kuna

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
  */
  const paths = {
    cards: '<path d="M12 5l6-1 3 15-10 2-1-5"/><rect x="3" y="3" width="11" height="14" rx="2" transform="rotate(-10 8 10)"/>',
    chat: '<path d="M7 14l-4 3V6q0-2 2-2h9q2 0 2 2v6q0 2-2 2zm2 4h7l5 3V10q0-2-2-2h-3M7 9h5"/>',
    test: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 3v3h6V3zM8 13l3 3 5-6"/>',
    picture: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="15.5" cy="9" r="1.5"/><path d="M3 16l5-5 9 9m-3-3 4-4 3 3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M9 3h6l.6 2.1 1.8 1 2.1-.1 2 3.5L20 11v2l1.5 1.5-2 3.5-2.1-.1-1.8 1L15 21H9l-.6-2.1-1.8-1-2.1.1-2-3.5L4 13v-2L2.5 9.5l2-3.5 2.1.1 1.8-1L9 3Z"/>',
    pencil: '<path d="M4 20l4.5-1 11-11a2 2 0 0 0-3.5-3.5l-11 11L4 20zM14 6.5l3.5 3.5"/>',
    leaf: '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 21c.5 -4.5 2.5 -8 7 -10" /><path d="M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3z" />',
    home: '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l-2 0l9 -9l9 9l-2 0" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7" /><path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6" />',
    book: '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0" /><path d="M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0" /><path d="M3 6l0 13" /><path d="M12 6l0 13" /><path d="M21 6l0 13" />',
    bookmark: '<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
    repeat:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 12v-3a3 3 0 0 1 3 -3h13m-3 -3l3 3l-3 3" /><path d="M20 12v3a3 3 0 0 1 -3 3h-13m3 3l-3 -3l3 -3" />',
    chart:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M4 20h14" />',
    choices: '<rect x="1" y="2" width="5.5" height="5.5" rx="1.4"/><rect x="9.25" y="2" width="5.5" height="5.5" fill="currentColor" rx="1.4"/><rect x="17.5" y="2" width="5.5" height="5.5" rx="1.4"/><path d="M10.4 21.8l-4.2-5a1.45 1.45 0 0 1 2-2l2.3 1.7v-5a1.5 1.5 0 0 1 3 0V14l4.3 1.1c1.2.3 1.5 1.5 1.3 2.7l-.8 4z"/>',
    arrow:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l14 0" /><path d="M13 18l6 -6" /><path d="M13 6l6 6" />',
    chevron:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M9 6l6 6l-6 6" />',
    sun: '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" /><path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7" />',
    moon: '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z" />',
    sound:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M15 8a5 5 0 0 1 0 8" /><path d="M17.7 5a9 9 0 0 1 0 14" /><path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5" />',
    check:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l5 5l10 -10" />',
    close:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M18 6l-12 12" /><path d="M6 6l12 12" />',
    download:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" /><path d="M7 11l5 5l5 -5" /><path d="M12 4l0 12" />',
    upload:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" /><path d="M7 9l5 -5l5 5" /><path d="M12 4l0 12" />',
    clock:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" /><path d="M12 7v5l3 3" />',
  };
  const icon = (name, cls = "") =>
    `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.leaf}</svg>`;
  const title = (item) => (item ? item.title || item.name || "" : "");
  const button = (text, action, cls = "button primary", extra = "") =>
    `<button type="button" class="${cls}" data-action="${action}" ${extra}>${text}</button>`;
  const mainHref = () => location.protocol==="file:" ? "#lobby" : "./";
  const go = (text, view, cls = "text-link") =>
    `<a class="${cls}" href="${view==="lobby"?mainHref():"#"+view}" data-go="${view}">${text}</a>`;
  const notebook = window.wordViews({esc, icon, button, go, number});
  const navigation = [["home","home","공부방"],["words","pencil","단어장"],["courses","book","과정"],["review","repeat","복습"],["records","chart","기록"]];
  let paperClock = null;
  let lastView="", lastPosition="", focusLanguage="", examPathLanguage="";
  let readingStage=0, advanceFlash=false;
  let lastPicturePosition="", lastGradedPosition="";
  // One unfinished answer, owned by this learner and this exact question only.
  let gradedInputKey="", inputFrame=0, trackingInput=false;
  const studyInputSelector=".voca-page #word-input,#graded-input,.page-graded .corrections form input,.recall-form input";
  function keepStudyInputVisible() {
    inputFrame=0;
    const input=document.activeElement;
    const active=input?.matches(studyInputSelector) && !input.disabled && !input.readOnly;
    trackingInput=!!active;
    const viewport=window.visualViewport, height=viewport?.height || window.innerHeight;
    const page=document.documentElement;
    page.classList.toggle("study-input-short",!!active && height<=440);
    if(!active) {
      page.style.removeProperty("--study-input-height");page.style.removeProperty("--study-input-top");return;
    }
    page.style.setProperty("--study-input-height",height+"px");
    page.style.setProperty("--study-input-top",((viewport?.offsetTop || 0)+8)+"px");
    const form=input.closest("form"), submit=form?.querySelector("button:not([type=button]),input[type=submit]");
    if(!form || !submit) return;
    const dialog=input.closest("dialog[open]");
    const adjust=container=>{
      const a=input.getBoundingClientRect(), b=submit.getBoundingClientRect();
      let top=(viewport?.offsetTop || 0)+8, bottom=(viewport?.offsetTop || 0)+height-8;
      const header=document.querySelector(".masthead")?.getBoundingClientRect();
      if(!dialog && header && header.top<=top && header.bottom>top) top=header.bottom+8;
      if(!dialog && input.id==="word-input"){
        const nav=document.querySelector(".mobile-nav")?.getBoundingClientRect();
        if(nav?.height && nav.top>top)bottom=Math.min(bottom,nav.top-8);
      }
      if(container) {
        const bounds=container.getBoundingClientRect();
        top=Math.max(top,bounds.top+8);bottom=Math.min(bottom,bounds.bottom-8);
      }
      const last=Math.max(a.bottom,b.bottom);
      let first=Math.min(a.top,b.top);
      // Keep the question in sight as well when it fits above the keyboard.
      const previous=form.previousElementSibling;
      const clue=previous?.matches(".voca-instruction")?previous.previousElementSibling:previous;
      if(height<=440 && clue?.matches(".graded-clue,.redo-prompt,.voca-clue")) {
        const start=clue.getBoundingClientRect().top;
        if(last-start<=bottom-top) first=Math.min(first,start);
      }
      // Prefer the input if a very small viewport cannot contain both controls.
      const delta=last-first>bottom-top ? (a.bottom>bottom?a.bottom-bottom:a.top<top?a.top-top:0) :
        last>bottom?last-bottom:first<top?first-top:0;
      if(Math.abs(delta)>1) (container || window).scrollBy({top:delta,behavior:"instant"});
    };
    adjust(dialog);
  }
  function scheduleStudyInput() {
    if(inputFrame || (!trackingInput && !document.activeElement?.matches?.(studyInputSelector))) return;
    inputFrame=window.requestAnimationFrame(keepStudyInputVisible);
  }
  window.addEventListener("focusin",scheduleStudyInput);
  window.addEventListener("focusout",scheduleStudyInput);
  window.addEventListener("resize",scheduleStudyInput);
  window.visualViewport?.addEventListener("resize",scheduleStudyInput);
  window.visualViewport?.addEventListener("scroll",scheduleStudyInput);
  window.addEventListener("pagehide",()=>{
    gradedInputKey="";
    const input=document.querySelector("#graded-input");
    if(input) input.value="";
  });
  const courseLanguage = course => /^ko(?:-|$)/i.test(course?.lang || "") || /^(korean|topik)$/.test(course?.id || "") ? "ko" : /^ja(?:-|$)/i.test(course?.lang || "") || /^(japanese|jlpt)$/.test(course?.id || "") ? "ja" : "en";
  const studyLanguage = vm => vm.studyLang === "ko" ? "ko" : vm.studyLang === "ja" ? "ja" : vm.studyLang === "en" ? "en" : courseLanguage(vm.course);
  const languageName = vm => studyLanguage(vm) === "ko" ? "한국어" : studyLanguage(vm) === "ja" ? "일본어" : "영어";
  const currentCourses = vm => vm.courses.map((course,index)=>({course,index})).filter(({course})=>courseLanguage(course)===studyLanguage(vm));
  function languageControl(vm,first="한글") {
    const lang=studyLanguage(vm);
    return `<div class="study-languages" role="group" aria-label="학습 언어">${[["ko",first],["en","영어"],["ja","일본어"]].map(([id,name])=>`<button type="button" data-lang="${id}" aria-pressed="${lang===id}"><span>${name}</span></button>`).join("")}</div>`;
  }
  const bilingual = (vm, korean, english) => vm.course.id === "topik" ? `${english} · ${korean}` : korean;
  const examAvailable = (vm) => /toeic|toefl|jlpt|topik/i.test(vm.course.id);
  let dark = false, still = false;
  function applyMotion(){
    if(still)document.documentElement.dataset.still="";
    else delete document.documentElement.dataset.still;
  }
  try {
    still=localStorage.getItem("yeolmae-still")==="yes";
    dark =
      localStorage.getItem("malssi-theme") === "dark" ||
      (!localStorage.getItem("malssi-theme") &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
  } catch (_) {}
  function applyTheme() {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    let meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#0e1728" : "#ffffff";
  }
  applyTheme();
  applyMotion();

  function notice(vm) {
    return `<div ${vm.writable===false?'':'role="status"'} aria-live="polite" class="notice">${esc(vm.notice||"")}</div>`;
  }
  function showTemporaryProgress() {
    const main=document.querySelector("#app main");
    if(!main || main.querySelector(".temporary-progress")) return;
    const settings=main.classList.contains("page-settings");
    const note=settings?"오프라인 교재와 진도는 따로 저장돼요. 창을 닫거나 새로고침하기 전에 기록을 파일로 저장하세요.":
      "닫거나 새로고침하기 전에";
    main.insertAdjacentHTML("afterbegin",`<section class="temporary-progress">
      <div role="status"><strong>진도가 자동 저장되지 않아요</strong> ${note}${settings?"":'<span class="sr-only"> 기록을 파일로 저장하세요.</span>'}</div>
      ${settings?"":button("파일로 저장","export","text-link",'aria-label="학습 기록을 파일로 저장"')}</section>`);
  }
  function shell(view, vm, content, round) {
    const active = ["graded","flash","marked"].includes(view) ? "words" : ["quiz","result","picturecards","trip"].includes(view) ? "home" : view;
    const lobby = view === "lobby";
    const nav = navigation.map(([id,glyph,label])=>{
      const room=lobby && id==="home";
      const name=room?`<span class="room-language">${{ko:"한글",en:"영어",ja:"일본어"}[studyLanguage(vm)]} </span>공부방`:
        lobby?label:bilingual(vm,label,({home:"Learn",words:"Words",courses:"Courses",review:"Review",records:"Progress"})[id]);
      return `<a href="#${id}" data-go="${id}" class="nav-link${room?" desk-room":""}" ${id===active?'aria-current="page"':''}>${icon(glyph)}<span>${name}</span></a>`;
    }).join("");
    const settings = `<a class="settings-link" href="#settings" data-go="settings" ${view==="settings"?'aria-current="page"':''}>${icon("settings")}<span>내 설정</span></a>`;
    const theme = button(icon(dark?"sun":"moon"),"theme","icon-button",`aria-label="${dark?"밝은":"어두운"} 화면으로 전환"`);
    const brand = `<a class="wordmark" href="${mainHref()}" data-go="lobby"${lobby?' aria-current="page"':""}><img class="brand-fruit" src="icon-192.png" alt="" width="34" height="34">열매스터디</a>`;
    if (["lobby","pictures","account","plans"].includes(view)) {
      const account = lobby && location.protocol !== "file:"
        ? go("<study-account-label>로그인</study-account-label>","account","lobby-login") : "";
      return `<a class="skip-link" href="#main">본문으로 건너뛰기</a>
        <header class="lobby-mast"><div>${brand}
        ${lobby?`<nav class="desk-links" aria-label="주 메뉴">${nav}</nav>`:""}
        <nav aria-label="개인 메뉴">${account}${theme}${settings}</nav></div></header>
        <main id="main" class="lobby page-${view}" tabindex="-1">${content}</main>
        ${lobby?"":notice(vm)}`;
    }
    if (round) {
      const lang=studyLanguage(vm), api=window.GradedVocab;
      const level=api.levelFor(vm.profile,lang);
      const label=api.labels[lang][level]+(lang==="ko" && level===0 && round.phase==="done"?" · 보호자용":"");
      return `<a class="skip-link" href="#main">본문으로 건너뛰기</a>
        <header class="masthead round-mast"><div>
          <a class="wordmark" href="${mainHref()}" data-go="lobby" aria-label="메인 화면으로 돌아가기">${icon("arrow")} 메인</a>
          <details class="round-settings">
            <summary aria-label="학습 언어와 단계 변경, ${languageName(vm)} ${esc(label)}">${lang==="ko"?"한글":languageName(vm)} · ${esc(label)} ${icon("chevron")}</summary>
            <div>${languageControl(vm)}</div>
          </details>
        </div></header>
        <main id="main" tabindex="-1" class="page page-graded page-lang-${studyLanguage(vm)}">${notice(vm)}${content}</main>`;
    }
    const korean = view==="home" ? '<a class="learn-korean-link" href="?lang=ko#home" lang="en">Learn Korean<span class="topik-link-tail"> / TOPIK</span></a>' : "";
    return `<a class="skip-link" href="#main">본문으로 건너뛰기</a>
      <header class="masthead"><div class="mast-inner">${brand}<nav class="desktop-nav" aria-label="주 메뉴">${nav}</nav>
      ${languageControl(vm)}${korean}<div class="mast-tools">${theme}${settings}</div></div></header>
      <main id="main" tabindex="-1" class="page page-${view} page-lang-${studyLanguage(vm)} ${view==="quiz" && isMorning(vm.question?.prompt) && vm.run?.mode==="lesson" ? "page-illustrated" : ""}">${content}</main>
      <nav class="mobile-nav" aria-label="모바일 주 메뉴">${nav}</nav>${notice(vm)}`;
  }
  function heading(main,aside="") {
    return `<div class="page-heading"><h1>${esc(main)}</h1>${aside}</div>`;
  }
  const isMorning = prompt => prompt === "아침에 만난 사람에게 하는 인사는?";
  const morning = '<figure class="morning"><img src="morning.webp" width="920" height="613" alt="해가 뜰 때 대문 앞에서 손을 흔드는 두 이웃"></figure>';
  const kanaQuestion = prompt => /^(히라가나|가타카나) ([^\s]+?)(에 해당하는 소리는\?|와 같은 소리의 히라가나는\?|를 로마자로 입력하려면 어떤 키를 칠까요\?|를 히라가나로 바꾸면\?)$/.exec(prompt || "");
  const questionTitle = prompt => {
    const kana=kanaQuestion(prompt);
    if (!kana) return isMorning(prompt) ? "아침에 만난 이웃에게<br> 뭐라고 인사할까요?" : esc(prompt);
    const instruction=kana[3].startsWith("를 ") ? kana[3].slice(2) :
      kana[1]==="히라가나" ? "어떤 소리일까요?" : "같은 소리의 히라가나는?";
    return `<span class="kana-question-label">${esc(kana[1])}</span><span class="kana-question-glyph" lang="ja">${esc(kana[2])}</span><span class="kana-question-instruction">${esc(instruction)}</span>`;
  };
  function optionRows(options, attribute, grade=null, exam=false) {
    return `<div class="answer-options" role="group" aria-label="답 선택">${options.map((value,i)=>{
      const right=grade && !exam && i===grade.correctIndex;
      const wrong=grade && !exam && i===grade.index && !grade.correct;
      const picked=grade && exam && i===grade.index;
      return `<button type="button" ${attribute}="${i}" class="answer-option ${right?"correct":wrong?"incorrect":picked?"recorded":""}" ${grade?"disabled":""}><span class="answer-letter" aria-hidden="true">${String.fromCharCode(65+i)}</span><span>${esc(value)}</span>${right||picked?icon("check"):wrong?icon("close"):""}</button>`;
    }).join("")}</div>`;
  }
  function courseLine(vm) {
    return `<span class="course-label">${esc(vm.course.name)}</span>`;
  }
  function letterPractice(vm) {
    const lang=studyLanguage(vm);
    const decks=window.studyLetters?.[lang];
    if (!decks) return "";
    const label=lang==="ko" ? "한글 자모 익히기" : lang==="en" ? "알파벳 익히기" : "히라가나·가타카나 익히기";
    return `<details class="practice-menu letters-menu"><summary>${label}</summary><study-letters data-code="${lang}"></study-letters></details>`;
  }
  function foundation(vm) {
    const lang=studyLanguage(vm), sets=window.studyLetters[lang];
    const groups=sets.flatMap((d,i)=>d.groups.map((g,j)=>({deck:i,group:j,name:d.name+" · "+g.name,range:g.name})));
    const completed=vm.profile.foundation?.[lang] || [];
    return {lang,example:window.foundationExamples[lang],next:groups.find(g=>!completed.includes(g.deck+"-"+g.group)) || groups[0],done:groups.filter(g=>completed.includes(g.deck+"-"+g.group)).length,total:groups.length};
  }
  function pictureGame(vm) {
    const lastSeen = new Map((vm.profile.wordMemory?.records || []).map(r => [r.id, r.lastAt]));
    const order = window.MALSSI_WORDS.filter(w => w.lang === "ko" && w.level === 0)
      .sort((a,b) => (lastSeen.get(a.id) || 0) - (lastSeen.get(b.id) || 0)).map(w => w.id);
    return `<picture-words data-order="${esc(order.join(","))}"></picture-words>`;
  }
  function picturePage(vm) {
    return `<div class="picture-room">${go("← 처음으로","lobby","course-change")}${pictureGame(vm)}${go(icon("picture")+" 세 낱말 배우고 수수께끼 풀기 "+icon("chevron"),"picturecards","picture-story-link")}</div>`;
  }
  function basics(vm) {
    const {lang,next,done}=foundation(vm);
    const pictures=lang==="ko"?`<details class="picture-lesson"><summary>듣고 그림 찾기 · 낱말 3개</summary>${pictureGame(vm)}</details>`:"";
    const reading=`<foundation-reading data-code="${lang}"></foundation-reading>`;
    const letters=`<section class="letter-table" aria-label="글자표"><h2 tabindex="-1">${esc(next.name)}</h2>
      <study-letters data-code="${lang}" data-completed="${esc((vm.profile.foundation?.[lang] || []).join(","))}" data-deck="${next.deck}" data-group="${next.group}"></study-letters></section>`;
    const skip=done?"읽기 예시":esc(next.range)+" 글자표";
    const jump=`<button type="button" class="text-link" data-basics-jump="${done?"reading":"letters"}">${skip} ${icon("chevron")}</button>`;
    return heading("글자와 소리 익히기",jump)+
      (done?letters+reading:reading+letters)+pictures+go("← 공부방","home","course-change");
  }
  const foundationAudioSource = lang => window.portableAudio?.["foundation-"+lang] || window.foundationAudio?.[lang] || "audio/foundation-"+lang+".mp3";
  function learnerPaths(vm) {
    const lang=studyLanguage(vm), korean=lang==="ko";
    const routes=currentCourses(vm).filter(({course})=>course.id!=="vocab");
    if (korean) routes.sort((a,b)=>(b.course.id==="topik")-(a.course.id==="topik"));
    return `<details class="learner-paths practice-menu"><summary>${korean?"단계 선택 · Learn Korean / TOPIK":"내 수준에서 시작 · 과정과 단계 선택"}</summary><div class="pathway-grid">${routes.map(({course})=>`<article class="pathway-card" data-pathway="${esc(course.id)}"><h3>${esc(course.name)}</h3><label for="path-${esc(course.id)}">${korean?"Choose your level · 단계 선택":"단계 선택"}</label><select id="path-${esc(course.id)}" data-path-level="${esc(course.id)}">${course.levels.map((level,index)=>`<option value="${index}" ${course.id===vm.course.id && index===vm.profile.levelIndex?"selected":""}>${esc(title(level))}</option>`).join("")}</select><div class="pathway-actions"><button type="button" class="button secondary" data-start-path="${esc(course.id)}">${korean?"Start practice · 바로 연습":"바로 연습"} ${icon("arrow")}</button>${/toeic|toefl|jlpt|topik/.test(course.id)?`<button type="button" class="text-link" data-start-path="${esc(course.id)}" data-path-mode="exam">${korean?"Exam practice · 실전 연습":"실전 연습"}</button>`:""}${course.id==="jlpt"?'<button type="button" class="text-link" data-start-path="jlpt" data-path-mode="words">이 급수의 연습 어휘</button><button type="button" class="text-link" data-start-path="jlpt" data-path-mode="graded">급수별 단어장</button>':""}</div></article>`).join("")}</div></details>`;
  }
  function plans() {
    return `<section class="plans-page">${go("← 공부로 돌아가기","graded","course-change")}
      <h1>학습 이용권</h1><p>지금은 무료로 공부할 수 있어요. 플러스는 출시 준비 중이에요.</p>
      <article><h2>무료</h2><p>기본 어휘와 그림놀이, 틀린 낱말 복습을 계속 이용할 수 있어요. 로그인하면 직접 누른 시점의 진도를 계정에 저장하고 불러올 수 있어요.</p></article>
      <article><h2>플러스</h2><p>두 이용권에서 같은 기능을 쓸 수 있도록 준비하고 있어요.</p>
      <dl class="billing-terms"><dt>월간</dt><dd>한 달씩 이용하고 매달 결제</dd><dt>연간</dt><dd>1년 이용료를 한 번에 결제</dd></dl>
      <ul><li>AI에게 문맥과 오답 이유를 횟수 제한 없이 질문하기</li><li>JLPT·TOPIK·TOEIC 실전 세트 무제한 연습</li><li>틀린 문제를 모아 PDF로 저장하기</li><li>여러 기기에서 최근 진도 자동으로 이어가기</li></ul>
      <p>가격과 결제 일정은 출시할 때 안내할게요.</p></article>
      ${go("무료 공부 계속하기","graded","button primary")}</section>`;
  }
  function reviewTitle(p,due,unit) {
    const data=p.gradedVocab;
    const missed=due.filter(e=>data.cards[e.id][0]===0 && !data.pictureMatches?.[e.id]).length;
    return missed?`헷갈렸던 ${missed}개, 기억나요?`:`배운 ${unit} ${due.length}개, 기억나요?`;
  }
  // A late catalog should never close a learner's journal, change focus,
  // interrupt a game or start another request for the current account.
  function showLobbyReview(p,lang) {
    const form=document.querySelector("#trial-round");
    const label=form?.querySelector("[data-review-preview]:enabled span");
    if(!label || form.matches("[aria-busy=true]"))return;
    const api=window.GradedVocab, plan=api.nextBatch(p,lang);
    if(!plan.due.length)return;
    const unit=lang==="ko" && api.levelFor(p,lang)===0?"낱말":"단어";
    form.querySelector("#lobby-title").textContent=reviewTitle(p,plan.due,unit);
    label.textContent=trialLabel(p,lang,plan);
  }
  function trialLabel(profile,lang,planned) {
    const data=profile.gradedVocab, level=window.GradedVocab.levelFor(profile,lang);
    const run=data?.runs[lang+level];
    if(window.GradedVocab.caughtUp(profile,lang))
      return lang==="ko" && level===0?"그림자 찾기":lang==="ja"?"가나 맞추기":"단어 조립";
    if(!run) {
      const size=window.GradedVocab.batchSize(profile,lang);
      return (lang==="ko"?"낱말 ":"단어 ")+size+"개 배우기";
    }
    if(run.phase==="teach") return lang==="ko" && level===0?"그림 이어 보기":"퀴즈 준비 이어가기";
    if(run.phase==="feedback") return "풀이 이어 보기";
    if(run.phase!=="done") return "퀴즈 이어 풀기";
    if(data.paused?.[lang+level]) return "풀던 한 판 이어가기";
    const plan=planned || window.GradedVocab.nextBatch(profile,lang);
    if(plan.due.length)return window.gradedMixLabel(plan,lang) || "복습 한 판 시작";
    return "다음 한 판";
  }
  const startChoices={auto:"최근 학습 이어가기",graded:"단계별 어휘 퀴즈",flash:"단어 카드",words:"단어장",basics:"글자·발음",trip:"회화",courses:"시험 준비"};
  function studyOptions(vm) {
    const lang=studyLanguage(vm), name={ko:"한글",en:"영어",ja:"일본어"}[lang];
    const choice=vm.profile.startModes?.[lang] || "auto";
    const goal=vm.profile.gradedVocab?.practiceDays || 3;
    return `<dialog class="plan-dialog" aria-labelledby="options-title">
      <form id="study-options">
        <header><h2 id="options-title">내 공부 설정</h2>
          <button aria-label="닫기" type="button" data-options-close>${icon("close")}</button></header>
        <fieldset><legend>${name}에서 먼저 볼 학습</legend>
          <div class="start-choices">${Object.entries(startChoices).map(([value,text])=>
            `<label><input type="radio" name="first" value="${value}" ${choice===value?"checked":""}><span>${text}</span></label>`).join("")}</div>
          <p>언어마다 따로 고를 수 있어요. 풀던 문제는 그대로 남아요.</p></fieldset>
        <fieldset><legend>일주일에 며칠 공부할까요?</legend>
          <div class="week-choices">${[3,5,7].map(n=>
            `<label><input type="radio" name="days" value="${n}" ${n===goal?"checked":""}><span>${n===7?"매일":"주 "+n+"일"}</span></label>`).join("")}</div>
          <p>세 언어 중 하나라도 공부하면 하루로 세요.</p></fieldset>
        <button class="button primary" type="submit">저장하기</button>
      </form></dialog>`;
  }
  function levelOptions(lang,level) {
    const {labels,coreLevels}=window.GradedVocab, split=coreLevels[lang];
    const headings={
      ko:["한글과 국어","Learn Korean · 영어 풀이"],
      en:["기초와 시험","확장 어휘"],
      ja:["JLPT 단계","한자어 확장"]
    }[lang];
    // Keep the proficiency visible when the native select closes on a phone.
    function option(label,i){
      const compact=label.replace("Learn Korean · ","한국어 ").replace("확장 어휘 · ","확장 ")
        .replace("한자어 확장 · ","한자 ").replace(" · TOE"," TOE");
      return `<option value="${i}" ${i===level?"selected":""} title="${esc(label)}">${esc(compact)}</option>`;
    }
    const choices=labels[lang].map(option);
    const groups=[choices.slice(0,split),choices.slice(split)];
    return groups.map((items,n)=>items.length?`<optgroup label="${headings[n]}">${items.join("")}</optgroup>`:"").join("");
  }
  function levelMenu(lang,level,flash=false) {
    return `<label class="desk-level">
      <select form="trial-round" id="${flash?"flash-level":"desk-level"}" aria-label="${flash?"단어 카드 단계":"오늘의 어휘 단계"}">
        ${levelOptions(lang,level)}
      </select>${icon("chevron")}</label>`;
  }
  function deskLesson(vm,flash) {
    const p=vm.profile, lang=studyLanguage(vm), api=window.GradedVocab;
    const level=api.levelFor(p,lang), run=p.gradedVocab?.runs[lang+level];
    const trip=p.trips?.[lang], graded=run && run.phase!=="done";
    const name={ko:"한글",en:"영어",ja:"일본어"}[lang];
    const meter=(pos,total)=>`<progress aria-label="이번 묶음 진행도" max="${total}" value="${pos}"></progress>`;
    const notebookStart=window.WordRound?.invitation(p,vm.today,Date.now());
    if(notebookStart && lang==="ja" && p.wordPrefs.level<5 && (level || p.wordPrefs.level)){
      const grade="N"+(5-p.wordPrefs.level);
      const note=notebookStart.op==="preview"?"읽고 가리기":notebookStart.note;
      notebookStart.note=grade+" · "+note;
    }
    if(notebookStart?.op==="preview" && lang==="ko" && level>=api.coreLevels.ko)
      notebookStart.note="한국어로 쓰기";
    const modes={
      words:!!notebookStart, quiz:!!vm.run, flash:!!flash.run, graded, basics:!!p.foundation?.[lang]?.length,
      trip:trip && !["done","intro"].includes(trip.phase)
    };
    const choice=p.startModes?.[lang] || "auto";
    const mode=vm.run?.paper?"quiz":choice!=="auto"?choice:modes[flash.last]?flash.last:
      modes.quiz?"quiz":graded?"graded":flash.run && flash.run.pos<flash.run.queue.length?"flash":modes.trip?"trip":"graded";
    let title,meta,cta,planned,progress="",hint="";
    if(mode==="quiz") {
      const r=vm.run;
      meta=esc(vm.course.name)+" · "+(r.position+1)+" / "+r.length;
      title=r.grade?"풀이를 확인해요":"풀던 문제로 돌아가요";
      progress=meter(r.position+Number(!!r.grade),r.length);
      cta=button((r.grade?"해설 이어 보기":"이어서 풀기")+" "+icon("arrow"),"resume","button primary lobby-resume");
    } else if(mode==="basics" || mode==="courses" || (mode==="trip" && !modes.trip)) {
      meta=name+" · "+startChoices[mode];
      title=mode==="basics"?({ko:"자음과 모음",en:"알파벳과 소리",ja:"히라가나와 가타카나"})[lang]:
        mode==="courses"?({ko:"국어와 TOPIK",en:"TOEIC과 TOEFL",ja:"JLPT N5부터 N1까지"})[lang]:esc(window.StudyTrip.label(p,vm.today));
      let label=mode==="basics"?"글자부터 배우기":mode==="courses"?"시험 과정 고르기":"회화 연습하기";
      if(mode==="basics" && modes.basics) {
        const {next,done,total}=foundation(vm);
        meta=`${name} · ${done}/${total}묶음 완료`;
        title=done===total?"모든 묶음을 마쳤어요":"다음은 "+esc(next.range);
        label=done===total?"글자표 다시 보기":esc(next.name.replace(" · "," "))+" 배우기";
      }
      cta=`<a class="button primary" href="?lang=${lang}#${mode}" data-enter-language="${lang}" data-entry-view="${mode}">${label} ${icon("arrow")}</a>`;
    } else if(mode==="trip") {
      meta=name+" · 말하기 여행";
      title=esc(window.tripScenes[trip.topic].name);
      cta=go("여행 이어가기 "+icon("arrow"),"trip","button primary");
    } else if(mode==="words") {
      const first=lang==="ko" && p.wordPrefs.level===0;
      meta=name+" · 단어장";
      title=notebookStart?.title || (first?"그림으로 낱말 배우기":"확장 사전");
      hint=notebookStart?.note || (first?"소리를 듣고 낱말을 찾아요.":"찾아본 단어를 다시 익혀요.");
      cta=notebook.journey.start(notebookStart);
    } else if(mode==="flash") {
      const r=flash.run, left=r?r.queue.length-r.pos:0;
      meta=levelMenu(lang,flash.level,true);
      title=!r?"단어 카드 5장":left?r.queue.length+"장 중 "+(r.pos+1)+"번째 카드":"단어 "+r.queue.length+"개를 봤어요";
      if(!r) hint="뜻을 떠올리고 카드를 뒤집어요.";
      if(r) progress=meter(r.pos,r.queue.length);
      cta=!r?go("단어 카드 보기 "+icon("arrow"),"flash","button primary"):
        left?go("단어 카드 이어 보기 "+icon("arrow"),"flash","button primary"):
        button("다음 묶음 시작 "+icon("arrow"),"nextFlash");
    } else {
      meta=levelMenu(lang,level);
      const firstWords=lang==="ko" && level===0;
      const unit=firstWords?"낱말":"단어";
      title=firstWords?"무슨 그림일까?":lang==="en"?"오늘의 영어 단어":"오늘의 우리말";
      if(!run){
        if(firstWords)hint="듣고 그림을 찾아요.";
        else if(lang==="ko" && level>=api.coreLevels.ko){
          title='<span lang="en">Learn Korean</span>';
          hint='<span lang="en">'+["Beginner","Intermediate","Advanced"][level-api.coreLevels.ko]+' · English hints</span>';
        }else{
          if(lang==="ja")title=level===0?"첫 일본어 단어":"오늘의 일본어 단어";
          hint="먼저 익히고 퀴즈 한 판";
        }
      }
      if(graded) {
        const step=api.roundProgress(run);
        const teach=run.phase==="teach", total=teach?run.fresh.length:step.total;
        const pos=teach?run.taught:step.pos+Number(run.phase==="feedback");
        progress=meter(pos,total);
        title=run.phase==="feedback"?"풀이를 확인해요":(teach?`새 ${unit} `:"남은 문제 ")+(total-pos)+"개";
      } else if(p.gradedVocab?.paused?.[lang+level]) {
        title="복습을 마쳤어요";
        hint="잠시 멈춘 곳부터 이어서 풀어요.";
      } else if(run || api.caughtUp(p,lang)) {
        // Count the words this button actually serves, not the whole backlog.
        planned=api.nextBatch(p,lang);
        const {due}=planned;
        const deck=api.deck(lang,level);
        if(due.length)title=reviewTitle(p,due,unit);
        else if(deck && !planned.fresh.length)title=`${unit} ${number(deck.length)}개를 다 봤어요`;
        else if(!deck)title=firstWords?"무슨 그림일까?":`오늘의 ${lang==="ko"?"우리말":name+" 단어"}`;
        else title=firstWords?"다음 그림을 만나 볼까요?":"다음 단어를 만나 볼까요?";
        if(!due.length && !api.dueCount(p,lang)) {
          const dates=Object.entries(p.gradedVocab.cards).filter(([id])=>id.startsWith(lang+"/") ||
            (lang==="ko" && id.startsWith("learn-ko/"))).map(([,record])=>record[1]);
          if(dates.length) hint=`다음 어휘 복습은 ${window.gradedReviewTime(Math.min(...dates))} 시작해요.`;
        }
      }
      cta=`<button type="submit" class="button primary"${planned?" data-review-preview":""}><span aria-live="polite">${trialLabel(p,lang,planned)}</span> ${icon("arrow")}</button>`;
    }
    const picker=mode==="graded" || mode==="flash"?meta:"";
    const traveler=window.Wardrobe?.portrait(p,lang) || `<span class="traveler travel-${lang}" aria-hidden="true"></span>`;
    // Offer the alphabet on a first visit, without moving an existing lesson.
    const beginner=mode==="graded" && level===0 && !run && !modes.basics && !planned;
    const firstLetter={ko:"ㄱ",en:"A",ja:"あ"}[lang];
    const alphabet=beginner?`<a class="starter-letters" href="?lang=${lang}#basics" data-enter-language="${lang}" data-entry-view="basics">
      ${traveler}<span class="letter-label"><span><span lang="${lang}">${firstLetter}</span>부터 배우기</span></span></a>`:
      (p.days.length && window.Wardrobe?window.Wardrobe.shortcut(p,lang):traveler);
    const lesson=`<form id="trial-round" class="desk-lesson trial-entry">
      <div class="desk-subject">${picker?"":`<div class="desk-meta">${meta}</div>`}
        <h1 id="lobby-title">${title}</h1>${hint?`<p>${hint}</p>`:""}${progress}${cta}
      </div>
      ${alphabet}
    </form>`;
    const resume=mode!=="quiz" && vm.run ? button(esc(vm.course.name)+" 이어서 풀기 "+icon("chevron"),"resume","desk-line lobby-resume"):"";
    const quizHint=graded?trialLabel(p,lang):run?"결과 보기":"자동 채점";
    const gradedLink=mode==="graded"?(run?.phase==="done"?
      go(icon("pencil")+"<b>지난 어휘 결과</b><small>이번 단계</small>"+icon("chevron"),"graded","desk-line"):""):go(icon("pencil")+"<b>단계별 어휘 퀴즈</b><small>"+quizHint+"</small>"+icon("chevron"),"graded","desk-line");
    return {lesson,picker,resume,gradedLink,mode,notebookStart};
  }
  function studyWeek(vm,editable=false) {
    const days=vm.week.filter(d=>d.studied).length;
    const goal=vm.profile.gradedVocab?.practiceDays || 3;
    const progress=days>=goal?"목표 달성":"목표 "+days+" / "+goal+"일";
    return `<section class="study-week" aria-label="최근 7일 학습">
      <header><h2>최근 7일의 열매</h2>${editable?
        `<button type="button" data-action="studyOptions" aria-label="${progress}, 내 공부 설정" aria-description="최근 7일 중 ${days}일 공부, 목표 주 ${goal}일">${progress} ${icon("pencil")}</button>`:
        `<small>${days>=goal?"주 "+goal+"일 목표 달성":days+"일 공부 · 목표 "+goal+"일"}</small>`}</header>
      <div>${vm.week.map((day,i)=>`<span role="img" aria-label="${day.label}요일${i===6?" 오늘":""} ${day.studied?"학습 완료":"학습 전"}">${window.Harvest.fruit(day.studied)}${i===6?"오늘":day.label}</span>`).join("")}</div></section>`;
  }
  function studyHelp(lang,basics,notebookStart) {
    const first={
      ko:"ㄱ을 누르면 ‘기역’만 들려요. 비슷한 글자는 한 줄씩 들어 보세요.",
      en:"A와 apple은 따로 들을 수 있어요. 아는 글자는 건너뛰고 배울 줄을 골라요.",
      ja:"あ부터 한 줄씩 들어 보세요. 히라가나와 가타카나 중 배울 글자를 고를 수 있어요."
    };
    const link=(view,title)=>`<a class="guide-link" href="?lang=${lang}#${view}" data-enter-language="${lang}" data-entry-view="${view}">${title} ${icon("arrow")}</a>`;
    const listen=(to,title)=>`<button type="button" class="guide-link" data-listen-start="${to}" aria-haspopup="dialog"${to==="counter"?' data-stage="0"':""}>${title} ${icon("arrow")}</button>`;
    const notebookLink=notebookStart?.op==="preview"
      ? `<button type="button" class="guide-link" data-action="studyExample">예문 먼저 읽기 ${icon("arrow")}</button>`
      : link("words","단어장");
    const topic=(title,body,items)=>`<details class="guide-topic" name="study-help">
      <summary>${title}</summary><p>${body}</p><div>${items}</div></details>`;
    return `<details class="lobby-help"><summary>처음 쓰시나요? 이용 방법</summary>
      <div class="guide-start">
        <h2>글자부터 배울까요?</h2><p>${first[lang]}</p>
        ${link("basics",basics[lang]+" 열기")}
      </div>
      ${topic("단어만 외우고 싶어요",
        "카드 앞면에서 뜻을 떠올린 뒤 뒤집어 보세요. ‘다시 볼래요’를 누르면 공부방에서 세 장씩 복습할 수 있어요. "+
        (lang==="ko" && !notebookStart?"첫 단계 단어장에선 소리를 듣고 그림을 찾아요.":"단어장에서는 예문 속 단어를 가리고 직접 써 봐요."),
        link("flash","단어 카드")+notebookLink)}
      ${topic("단계를 바꿔도 진도가 남나요?",
        "공부방에서 단계를 바꿔도 보던 카드는 남아요. 듣기와 단계별 어휘는 같이 바뀌어요. 단어장을 처음 열면 그 단계에 맞춘 예문으로 시작해요. 단어장에서 따로 고른 단계나 쓰던 답은 그대로예요.",
        link("graded","단계별 어휘"))}
      ${topic("소리가 빠르거나 안 들려요",
        "‘천천히’를 눌러 보세요. ‘내용 맞히기’에서는 번호를 눌러 한 문장만 다시 들을 수 있어요. 소리를 못 들을 때는 자동 재생을 끄고 그림이나 글로 풀어도 돼요. 그 문제는 듣기 점수에서 빼요.",
        listen("guide","듣기 목록"))}
      ${topic("틀린 것만 다시 풀고 싶어요",
        "어휘 결과에서 ‘내 답과 정답 비교’를 열어요. 듣기 결과에선 틀린 것만 다시 들어요. 다시 맞혀도 첫 점수는 그대로예요. 책갈피를 꽂은 문장은 내일 듣기 목록 맨 위에 나와요.",
        link("review","복습 노트"))}
      ${topic("그림으로 놀고 싶어요",
        "‘그림 한 판’에서 세 낱말을 익힌 뒤 수수께끼를 풀어 보세요. 설명을 듣고 알맞은 그림을 찾는 놀이예요. ‘오늘의 엽서’에서 숨은 물건을 찾아 도장을 모아요. 귤 카페에선 주문을 듣고 음료를 골라요. ‘내 열매’를 열면 공부한 날만큼 귤이 옷이 생겨요.",
        link("picturecards","그림 한 판")+listen("counter","귤 카페")+
        `<button type="button" class="guide-link" data-action="wardrobe" aria-haspopup="dialog">귤이 옷장 ${icon("arrow")}</button>`)}
      ${topic("회화나 시험은 어디서 시작해요?",
        "회화에서 장면을 고르고 예문 속 낱말을 바꿔 말해 보세요. 내 목소리를 녹음해 예시와 비교할 수 있어요. 시험은 과정에서 목표와 단계를 골라 연습해요.",
        link("trip","회화")+link("courses","시험 준비"))}
      ${topic("내 기록과 목표는 어디에 있나요?",
        "공부방에서 주간 목표 옆의 연필을 누르세요. 먼저 볼 활동을 고르고 일주일에 며칠 공부할지 정해요. 이 기기에는 진도가 자동으로 남아요. 다른 기기로 옮기려면 내 계정에서 직접 저장하세요.",
        link("records","기록 보기"))}
    </details>`;
  }
  function lobby(vm) {
    const current=studyLanguage(vm), flash=window.Flash.info(vm.profile,current,vm.today);
    const {lesson,picker,resume,gradedLink,mode,notebookStart}=deskLesson(vm,flash);
    const basics={ko:"자음과 모음",en:"알파벳",ja:"히라가나·가타카나"};
    const exams={ko:"국어 · TOPIK",en:"TOEIC · TOEFL",ja:"JLPT N5–N1"};
    const cardsDone=flash.run && flash.run.pos===flash.run.queue.length;
    const modes=[
      ["basics","글자·발음","sound",basics[current]],
      ["flash","단어 카드","cards",cardsDone?"지난 묶음 보기":flash.run?"카드 이어 보기":"뜻 직접 확인"],
      ["trip","회화","chat",window.StudyTrip.label(vm.profile,vm.today)],
      ["courses","시험 준비","test",exams[current]]
    ];
    // The pinned or most recent activity already has the primary button.
    const shortcuts=modes.filter(([to])=>to!==mode || (to==="flash" && cardsDone)).map(([to,name,glyph,hint])=>{
      const trip=to==="trip";
      return `<a class="desk-line${trip?" trip-invite":""}" href="?lang=${current}#${to}" data-quick data-enter-language="${current}" data-entry-view="${to}">
        ${icon(glyph)}<b>${name}</b><small>${esc(hint)}</small>${icon("chevron")}</a>`;
    }).join("");
    const picture=current==="ko"?"pictures":"picturecards";
    const pictures=current==="ko"?null:window.PictureCards?.model(vm.profile,current);
    const pictureHint=pictures?.round && pictures.round.phase!=="done"?"이어서":
      pictures?.dueInPreview?"복습 "+pictures.dueInPreview+"개":
      pictures?.riddleCount?"수수께끼 "+pictures.riddleCount+"개":pictures?"세 낱말 · 수수께끼":"";
    const due=window.GradedVocab.dueCount(vm.profile,current);
    const review=flash.reviewed?go(icon("check")+"<b>표시한 단어 "+flash.reviewed+"개 복습 완료</b><span>복습 노트 "+icon("chevron")+"</span>","review","desk-review review-done"):
      flash.batch?go(window.Harvest.fruit(true)+"<b>다시 볼 단어 "+flash.batch+"개</b><span>복습하기 "+icon("chevron")+"</span>","marked","desk-review"):"";
    const scheduled=due?`<button type="button" class="desk-line" data-graded="due">${icon("repeat")}<b>단계별 어휘 복습</b><small>${number(due)}개 복습하기</small>${icon("chevron")}</button>`:"";
    const activities=[
      mode!=="words" && notebook.journey?.invite(notebookStart),
      window.Listening?.invite(vm,icon,esc,"shelf",mode==="flash"?flash.level:null),
      window.StudyMini?.invite(vm,icon,esc)
    ].filter(Boolean);
    const onShelf=activities.length<3;
    const postcard=window.Postcards?.invite(vm,esc,onShelf);
    if(onShelf && postcard) activities.push(postcard);
    return `<section class="today-desk study-entry" aria-labelledby="lobby-title">
      <div class="desk-tabs">${languageControl(vm)}${picker}</div>
      <div class="desk-start">${lesson}${notice(vm)}${review}${resume}
        ${activities.length?`<section class="activity-shelf" aria-label="한 판 더">${activities.join("")}</section>`:""}
      </div>
      <aside class="desk-journal${vm.profile.days.length?"":" is-new"}" aria-label="나의 학습">
        <div class="journal-goal">${growingSeed(vm,true)}${studyWeek(vm,true)}</div>
        ${window.Postcards?.reviewInvite(vm,icon) || ""}
        ${onShelf?"":postcard || ""}
        ${window.Harvest.basket?.(vm.profile,current) || ""}
        ${location.protocol!=="file:" && vm.profile.days.length?go("<span>내 진도 확인하고 보관하기</span>"+icon("chevron"),"account","desk-backup"):""}
      </aside>
      <nav class="quick-study" aria-label="학습 선택">
        ${scheduled}${gradedLink}${window.SoundGuide?.invite(vm,icon,esc) || ""}${shortcuts}
        <a class="desk-line picture-entry" href="?lang=${current}#${picture}" data-enter-language="${current}" data-entry-view="${picture}">
          ${icon("picture")}<b>${{ko:"한글 그림 낱말 놀이",en:"영어 그림 단어",ja:"일본어 그림 단어"}[current]}</b>${pictureHint?`<small>${pictureHint}</small>`:""}${icon("chevron")}</a>
      </nav>${studyOptions(vm)}
      ${studyHelp(current,basics,notebookStart)}</section>`;
  }
  function home(vm) {
    const {lang,example,next,done,total}=foundation(vm);
    const clips=(window.studyRecordings || []).filter(r=>vm.courses.some(c=>c.id===r.owner && courseLanguage(c)===lang));
    const paths=lang==="ko"?`<a class="home-path" href="#courses" data-exam-path>${icon("check")} TOPIK · 시험 연습</a>`:`<a class="home-path" href="#courses" data-exam-path>${icon("check")} 시험 연습</a>${button(icon("sound")+" 회화 연습","openConversation","home-path")}`;
    const beginner = vm.profile.levelIndex === 0 && ["english","korean","japanese"].includes(vm.course.id);
    const opening = {
      ko:{glyph:"ㄱ",caption:"기역",title:"가방의 첫소리, ㄱ",line:"‘가방’의 가는 ㄱ과 ㅏ가 만난 글자예요. ㄱ의 이름은 기역이에요."},
      en:{glyph:"Good morning.",caption:"좋은 아침이에요",title:"아침에 만나면 하는 말",line:"그림을 눌러 듣고, 이웃에게 인사하듯 따라 말해 보세요."},
      ja:{glyph:"あ",caption:"아",title:"あ를 소리 내어 읽어요",line:"히라가나 あ는 ‘아’에 가깝게 읽어요. ‘아침’이라는 뜻의 あさ도 あ로 시작해요."}
    }[lang];
    const firstTopic = beginner && !vm.run && !vm.level.items.slice(0,3).some(item=>vm.profile.cards[item.id]);
    const saved=vm.resumeQuestion;
    const special=vm.course.id==="ja-readings" || vm.course.id.startsWith("conv-");
    const roundLabel=vm.course.id.startsWith("conv-") ? "대화 한 장면 연습" : "단계 연습 시작";
    const coverTitle = saved ? (saved.graded ? "지난 문제의 해설부터" : "풀던 곳에서 계속해요") :
      firstTopic ? opening.title : title(vm.level);
    const description = saved ? saved.prompt : firstTopic ? opening.line :
      vm.course.id==="ja-readings" ? "다음에 만날 한자어의 읽기와 뜻을 먼저 살펴보세요." :
      vm.course.id.startsWith("conv-") ? "상대의 말을 듣고 소리 내어 대답해 보세요." : "한 번에 세 문제씩 풀어요. 답을 고르면 이유를 함께 살펴봐요.";
    const startLabel=vm.run ? (vm.run.grade ? bilingual(vm,"해설 이어 보기","Resume explanation") : bilingual(vm,"이어서 풀기","Resume practice")) :
      special ? roundLabel : bilingual(vm,"한 판 시작","Try a short round");
    const startButton=!vm.run && vm.course.id==="ja-readings" ? go("한자어 먼저 보기","kanji","button primary") :
      button(startLabel+" "+icon("arrow"),vm.run?"resume":"start","button primary");
    const sample=firstTopic?opening.glyph:({jlpt:vm.level.name,toeic:"TOEIC",toefl:"TOEFL",topik:"TOPIK"})[vm.course.id] || example.glyph;
    const gloss=firstTopic?opening.caption:({jlpt:"일본어 능력 시험",toeic:"일할 때 쓰는 영어",toefl:"대학에서 쓰는 영어",topik:"한국어 능력 시험"})[vm.course.id] || example.detail;
    const clip=firstTopic && lang==="en"?"Good morning.":lang==="ko" && sample==="ㄱ"?"기역":lang==="en" && sample==="Aa"?"A":lang==="ja" && sample==="あ"?"あ":"";
    const cover = `<section class="foundation-cover daily-practice lesson-cover"><div class="lesson-visual visual-${lang} ${firstTopic && lang==="en"?"morning-greeting":""}">
      ${firstTopic && lang==="en"?'<img src="morning.webp" width="920" height="613" alt="">':""}<div><strong lang="${lang}">${esc(sample)}</strong><span>${esc(gloss)}</span></div>
      ${clip?`<button type="button" class="cover-listen" data-action="letterSound" data-sound="${esc(clip)}" aria-label="${esc(clip)} 듣기">${icon("sound")}</button>`:""}</div>
      <div class="lesson-invite resume-block" data-resume-question="${esc(saved?.id || "")}"><small>${esc(vm.course.name)}</small><h1>${esc(coverTitle)}</h1><p>${esc(description)}</p>
      <div data-letter-status role="status"></div><div class="invite-actions">${startButton}${go(done?(done===total?"글자표 다시 보기":esc(next.range)+" 이어 배우기"):"글자부터 배우기","basics","button secondary")}</div>
      ${lang==="ko"&&beginner ? '<button type="button" class="text-link early-words" data-open-words="ko" data-word-tier="0">그림으로 낱말 배우기 '+icon("arrow")+'</button>' : ""}</div></section>`;
    const practice = `<nav class="home-paths study-options" aria-label="다른 연습">${go(icon("book")+" 단어 카드"+icon("arrow"),"flash","home-path")}${go(icon("leaf")+" "+window.StudyTrip.label(vm.profile,vm.today)+icon("arrow"),"trip","home-path")}${go('<span aria-hidden="true" class="picture-tile tile-나비"></span> 그림 한 판',"picturecards","home-path")}${go(icon("pencil")+" 단계별 어휘 퀴즈","graded","home-path")}${go(icon("book")+" 문장 단어장","words","home-path")}${paths}${go(icon("repeat")+" 과정 바꾸기","courses","home-path")}</nav>`;
    const audio = `<details class="practice-menu listen-example"><summary>글자와 낱말 발음 듣기</summary><div class="foundation-audio"><p>${esc(example.example)}</p>
      ${lang==="ko"?window.hangulAudio.demo():lang==="en"?window.hangulAudio.englishDemo():window.hangulAudio.kanaDemo()+window.hangulAudio.kanaSeries(`<audio controls preload="metadata" src="${esc(foundationAudioSource(lang))}" aria-label="예문 전체 녹음 · elevenlabs.io" title="예문 전체 녹음 · elevenlabs.io"></audio>`)}</div></details>`;
    return `${cover}${practice}${audio}<p class="lesson-position">${esc(next.name)} · ${done}/${total}묶음 완료</p>${growingSeed(vm)}${learnerPaths(vm)}${go("고급 실전 세트 "+icon("arrow"),"papers","button secondary")}
      ${clips.length?`<details class="practice-menu"><summary>상황별 듣기</summary><div class="practice-choices">${clips.map(c=>`<button type="button" class="practice-choice" data-recording="${c.id}">${esc(c.title)}<small>듣고 두 문제 풀기</small></button>`).join("")}</div></details>`:""}
      <div class="ledger"><div class="ledger-item"><span>오늘 푼 문제</span><b>${number(vm.week.at(-1)?.count||0)}<small>개</small></b></div><div class="ledger-item"><span>연속 학습</span><b>${number(vm.streak)}<small>일</small></b></div>${go(languageName(vm)+" 복습 · "+number(vm.due)+"개","review","ledger-item")}</div>
      ${!vm.run && examAvailable(vm)?button("실전 문제 섞어 풀기","exam","button secondary exam-entry"):""}${skillPractice(vm)}${scenarioMenu(currentCourses(vm).map(c=>c.course).find(c=>c.id.startsWith("conv-")),vm.profile.cards)}`;
  }
  function skillPractice(vm) {
    if (!vm.practiceGroups?.length) return "";
    const index = vm.course.levels.indexOf(vm.level);
    const groups = [...vm.practiceGroups].sort((a,b)=>b.missed-a.missed);
    return `<details class="practice-menu" ${groups[0].missed?"open":""}><summary>유형별 연습</summary><div class="practice-choices">${vm.level.appliedReading?.length?`<button type="button" class="practice-choice" data-lab="${esc(vm.course.id)}" data-tier="${index}"><strong>조건 바꿔 자료 읽기</strong><small>시각·금액·조건이 달라지는 응용 3문제</small></button>`:""}${groups.map(g=>`<button class="practice-choice" type="button" data-skill="${esc(g.skill)}" data-owner="${esc(vm.course.id)}" data-tier="${index}"><strong>${esc(g.skill)}</strong><small>${g.missed?`최근 틀린 문제 ${number(g.missed)}개 · `:""}${g.freshSets?`새 문제 묶음 ${number(g.freshSets)}개`:"다시 풀기"}</small></button>`).join("")}</div></details>`;
  }
  function scenarioMenu(course, cards={}) {
    if (!course?.id.startsWith("conv-")) return "";
    return `<details class="practice-menu"><summary>상황 골라 말하기</summary>${course.levels.map(level=>`<details class="practice-tier"><summary>${esc(level.title)}</summary><div class="practice-choices">${level.items.filter(q=>q.turn===1).map(q=>{
      const turns = level.items.filter(turn=>turn.scenario===q.scenario);
      const seen = turns.filter(turn=>cards[turn.id]?.seen).length;
      return `<button class="practice-choice" type="button" data-scenario="${esc(q.id)}">${esc(q.scenarioTitle)}${seen?`<small>${seen}/${turns.length}턴 연습</small>`:""}</button>`;
    }).join("")}</div></details>`).join("")}</details>`;
  }

  const courseCatalog={
    english:{name:"생활 영어",about:"인사 한마디부터 긴 글을 읽고 의견을 나누는 단계까지 연습해요.",levels:[
      ["입문 · 인사 한마디","이름을 말하고 처음 만난 사람에게 인사해요.","Hello. My name is Mina."],
      ["초급 · 하루 일과","시간·위치를 묻고 오늘 한 일을 말해요.","The library opens at nine."],
      ["초중급 · 경험과 계획","해 본 일과 앞으로의 계획을 문장으로 이어요.","I have visited Japan twice."],
      ["중급 · 이유를 덧붙이기","글의 핵심을 찾고 내 생각에 이유를 붙여요.","I agree because it saves time."],
      ["고급 · 주장 살펴보기","글쓴이의 근거가 충분한지, 빠진 조건은 없는지 읽어요.","The numbers tell only part of the story."],
      ["최상급 · 긴 글 비교하기","여러 관점과 반론을 비교하고 내 판단을 정리해요.","What evidence would change this conclusion?"]
    ]},
    toeic:{name:"TOEIC · 일할 때 쓰는 영어",about:"이메일·일정표·공지에서 날짜, 요청, 조건을 찾아요. 업무 상황의 듣기와 문장도 연습해요.",levels:[
      ["입문 · 사무실 첫걸음","안내 표지와 짧은 업무 표현을 익혀요.","Please keep the door closed."],
      ["기초 · 예약과 일정","예약 확인과 일정 변경에서 필요한 정보를 찾아요.","Your appointment is on Friday."],
      ["중급 · 주문과 배송","주문서와 이메일을 함께 보고 바뀐 내용을 확인해요.","The desks will arrive a week later."],
      ["상급 · 공지와 이용 규칙","시설 안내에서 이용 조건과 예외를 구별해요.","The hall is closed except for staff access."],
      ["고급 · 비용과 승인","여러 비용을 비교하고 제안이 성립하는 조건을 찾아요.","Approval is subject to a final inspection."],
      ["최상급 · 여러 업무 자료","계약·수정 공지·답장을 연결해 최종 조건을 판단해요.","Which conditions apply after the amendment?"]
    ]},
    toefl:{name:"TOEFL · 대학에서 쓰는 영어",about:"캠퍼스 대화와 학술 글의 핵심·근거를 이해해요. 배운 내용을 쓰고 말하는 보충 과제도 있어요.",levels:[
      ["입문 · 대학 생활 표현","도서관·수업·학습 지원에 관한 짧은 글을 읽어요.","The writing center helps students."],
      ["기초 · 설명 따라 읽기","자연과 생물을 설명하는 글에서 사실을 찾아요.","Light seeds can travel through the air."],
      ["중급 · 근거 찾기","자료가 어떤 설명을 뒷받침하는지 살펴봐요.","Pottery can provide evidence of trade."],
      ["상급 · 다른 설명 비교","현상의 원인을 설명하는 서로 다른 생각을 비교해요.","Could another factor explain the result?"],
      ["고급 · 연구 결과 읽기","연구에서 확인한 사실과 아직 모르는 부분을 나눠요.","The study does not establish the cause."],
      ["최상급 · 학술 주장 검토","연구의 전제·한계를 살피고 다른 관점과 종합해요.","How strongly does the evidence support the model?"]
    ]},
    japanese:{name:"생활 일본어",about:"가나를 읽는 연습부터 가족·여행·일상에서 쓰는 말로 이어져요.",levels:[
      ["글자 1 · 히라가나","기본 글자를 소리와 연결해 읽어요.","あ · a"],
      ["글자 2 · 가타카나","외래어에 쓰는 글자를 히라가나와 짝지어요.","ア · あ"],
      ["소리 구별하기","짧은 소리·긴 소리·잠깐 막는 소리의 차이를 들어요.","おばさん / おばあさん"],
      ["소리를 넓혀 읽기","が·ぱ·きゃ처럼 점이나 작은 글자가 붙은 소리를 읽어요.","か → が · きゃ"],
      ["입문 · 첫 인사","처음 만나 인사하고 이름을 말해요.","はじめまして。"],
      ["초급 · 가족과 우리 집","가족을 소개하고 물건의 위치를 말해요.","机の下に猫がいます。"],
      ["초급 · 하루와 약속","시각·학교생활·날씨에 관한 말을 주고받아요.","今、何時ですか。"],
      ["초중급 · 여행과 생활","길을 묻고 주문·쇼핑·숙박에 필요한 말을 골라요.","駅はどこですか。"],
      ["중급 · 정중하게 조율하기","일정을 바꾸거나 다른 방법을 공손히 제안해요.","別の日に変更できますか。"],
      ["한 걸음 더 · 직접 표현하기","내 상황에 맞게 짧은 글을 쓰고 소리 내 말해요.","週末の予定を話しましょう。"]
    ]},
    jlpt:{name:"JLPT · 일본어 시험 준비",about:"N5가 가장 기초이고 N1이 가장 어려워요. 글자를 안다면 N5부터, 익숙한 내용이면 원하는 급수부터 골라요.",levels:[
      ["N5 · 짧은 생활 문장","기본 조사·시간 표현을 익히고 짧은 안내를 읽어요.","明日は図書館に行きます。"],
      ["N4 · 일상 이야기","경험·가능 표현과 예약 안내의 순서를 이해해요.","日本へ行ったことがあります。"],
      ["N3 · 문장 사이의 뜻","이유와 글쓴이의 의도를 연결해 읽고 들어요.","なぜ、この方法を選んだのか。"],
      ["N2 · 조건과 의견 비교","공지의 예외와 서로 다른 의견의 공통점을 찾아요.","二人の意見に共通する点は何か。"],
      ["N1 · 복잡한 글과 판단","긴 글의 주장·근거를 검토하고 여러 조건을 함께 판단해요.","筆者が最も言いたいことは何か。"]
    ]},
    "ja-readings":{name:"일본어 한자 어휘 읽기",about:"한자 단어의 가나 읽기를 직접 입력해요. 별도 공부 화면에서 여덟 단어의 읽기와 영어 뜻을 먼저 볼 수 있어요.",levels:[
      ["1단계 · 초등 1~3학년 한자","일본 학교에서 먼저 배우는 한자가 들어간 단어를 읽어요.","大会 → たいかい"],
      ["2단계 · 초등 4~6학년 한자","학교·사회생활에서 만나는 한자 단어의 읽기를 익혀요.","会議 → かいぎ"],
      ["3단계 · 중등 상용한자","일반 글과 뉴스에 쓰이는 한자 단어를 읽어요.","企業 → きぎょう"]
    ]},
    "conv-en":{name:"영어 상황 대화",about:"카페·숙소·직장 상황에서 상대의 말을 듣고, 내 말로 답한 뒤 예시와 비교해요.",levels:[
      ["입문 · 필요한 말 꺼내기","카페 주문과 길 묻기처럼 짧은 대화를 시작해요.","A small hot tea, please."],
      ["중급 · 대화 이어가기","예약을 확인하고 잘못 전달된 내용을 다시 조율해요.","Could I change my reservation?"],
      ["고급 · 함께 해결하기","수리·청구·업무 문제의 조건을 확인하고 해결책을 제안해요.","Could we agree on a repair schedule?"]
    ]},
    "conv-ja":{name:"일본어 상황 대화",about:"주문·예약·문의 상황에서 상대의 말에 답하고, 예시를 보고 다시 말해요.",levels:[
      ["입문 · 필요한 말 꺼내기","크기·가격을 묻고 주문이나 부탁을 해요.","小さい紅茶をお願いします。"],
      ["중급 · 오해 풀기","예약·배송·약속을 확인하고 바뀐 내용을 설명해요.","予約を確認していただけますか。"],
      ["고급 · 함께 해결하기","주거·직장·행정 문제의 조건과 가능한 대안을 말해요.","対応できる範囲を教えてください。"]
    ]},
    vocab:{name:"영어 단어를 문장으로",about:"뜻만 고르는 데서 더 나아가, 문장 속 빈칸에 알맞은 단어를 떠올려요.",levels:[
      ["입문 · 집에서 만나는 말","익숙한 물건과 기본 동작을 문장에서 익혀요.","book · 책"],
      ["초급 · 하루 일과","일어나고 먹고 이동하는 동작을 표현해요.","wake up · 일어나다"],
      ["초중급 · 여행과 약속","예약·교통·일정에 필요한 단어를 익혀요.","appointment · 약속"],
      ["중급 · 일과 학업","과제와 업무를 설명할 단어를 골라 써요.","accurate · 정확한"],
      ["고급 · 자료와 판단","비교·배분·분석에 쓰는 단어를 문장에서 익혀요.","allocate · 배분하다"],
      ["최상급 · 뜻을 정확하게","애매함·반론·조건을 나타내는 단어의 차이를 구별해요.","ambiguous · 여러 뜻으로 해석되는"]
    ]},
    korean:{name:"한글에서 국어 독해까지",about:"소리와 글자부터 이야기·설명문·긴 글의 판단까지, 익숙한 단계에서 시작해요.",levels:[
      ["입문 · 소리와 글자","자모 소리를 구별하고 짧은 낱말을 따라 읽어요.","가 · 나 · 다"],
      ["초급 · 낱말과 짧은 문장","조사를 골라 문장을 완성하고 일상 안내를 읽어요.","동생이 사과를 먹어요."],
      ["초중급 · 이야기 따라 읽기","인물의 마음과 글에 나타난 까닭을 찾아요.","왜 인물의 생각이 달라졌을까요?"],
      ["중급 · 표현과 작품 읽기","시와 이야기의 표현을 살피고 문장의 뜻을 비교해요.","이 표현에서 느껴지는 분위기는 무엇일까요?"],
      ["고급 · 설명과 매체 읽기","기사·설명문의 근거를 살피고 자료를 비교해요.","이 자료로 확인할 수 있는 것은 무엇일까요?"],
      ["수능 준비 · 여러 조건 연결","글과 자료의 조건을 연결해 낯선 상황에 적용해요.","조건이 바뀌면 결과도 같을까요?"],
      ["심화 · 비판하며 읽기","주장의 전제와 빠진 근거를 찾고 다른 설명을 검토해요.","이 결과만으로 원인을 말할 수 있을까요?"]
    ]},
    topik:{name:"TOPIK · 한국어를 배우는 분",about:"Learn Korean with English guidance. 생활 표현부터 긴 글의 이해까지, 영어 도움말과 함께 연습해요.",levels:[
      ["TOPIK I 준비 · 첫 생활 표현","이름·장소·시간에 관한 쉬운 문장을 읽고 들어요.","제 이름은 아미나예요."],
      ["TOPIK I 준비 · 일상과 경험","일정과 경험을 말하고 간단한 이유를 이해해요.","주말에 도예를 배워요."],
      ["TOPIK II 준비 · 문제 해결","생활에서 생긴 문제를 설명하고 요청을 정리해요.","난방이 안 됩니다. 확인해 주세요."],
      ["TOPIK II 준비 · 자료와 의견","자료를 요약하고 서로 다른 관점을 비교해요.","두 의견의 공통점은 무엇입니까?"],
      ["TOPIK II 준비 · 이유와 주장","사회적 쟁점에 관한 주장과 근거를 연결해요.","이 방법의 장점과 한계는 무엇입니까?"],
      ["TOPIK II 준비 · 긴 글 종합","복잡한 글의 뜻과 숨은 전제를 살펴 판단해요.","필자가 이 사례를 든 이유는 무엇입니까?"]
    ]}
  };

  function courses(vm) {
    const lang=studyLanguage(vm);
    const start=lang==="ja"?["japanese",4]:lang==="ko"?["korean",1]:["english",0];
    const quickStart=go("글자·소리부터 (추천)","basics","button secondary")+
      `<button type="button" class="button primary" data-course-begin="${start[0]}" data-level="${start[1]}">짧은 문장부터 연습</button>`;
    const selectedGuide=courseCatalog[vm.course.id];
    const selectedName=selectedGuide?.levels[vm.profile.levelIndex]?.[0] || title(vm.level);
    const shortNames={english:"생활 영어",toeic:"TOEIC",toefl:"TOEFL",japanese:"생활 일본어",jlpt:"JLPT N5~N1","ja-readings":"한자 읽기","conv-en":"상황 대화","conv-ja":"상황 대화",vocab:"단어 연습",korean:"한글·국어",topik:"한국어·TOPIK"};
    const shortcuts=`<nav class="course-shortcuts" aria-label="배우고 싶은 활동">${currentCourses(vm).map(({course})=>`<button type="button" data-course-jump="${esc(course.id)}" aria-controls="course-section-${esc(course.id)}">${esc(shortNames[course.id] || course.name)}</button>`).join("")}</nav>`;
    const examGuide=lang==="en" ? '<section class="course-exam-guide" aria-labelledby="course-exam-heading"><h2 id="course-exam-heading">시험을 준비한다면</h2><dl><div><dt>TOEIC · 회사와 일상 업무</dt><dd>이메일, 공지, 일정에서 필요한 정보를 찾는 연습이에요.</dd></div><div><dt>TOEFL · 대학 생활과 학술 내용</dt><dd>설명과 강의를 이해하고, 근거를 정리해 쓰고 말하는 연습도 해요.</dd></div></dl><p>둘 다 입문 단계부터 있어요. 내게 익숙한 내용부터 원하는 단계를 골라요.</p></section>' : "";
    return heading(bilingual(vm,"학습 과정","Courses"))+
      '<p class="course-intro">아는 내용은 건너뛰고 원하는 단계부터 시작하세요.</p>'+
      `<section class="course-onramp" aria-labelledby="course-onramp-heading"><h2 id="course-onramp-heading">처음이라면 여기부터</h2><p>글자가 낯설면 먼저 소리를 들어 보세요. 읽을 수 있다면 짧은 문장부터 연습해요.</p><div>${quickStart}</div><small>몇 문제만 풀고 멈춰도 제출한 답은 기록에 남아요.</small></section>`+
      letterPractice(vm)+examGuide+
      `<div class="course-catalog-heading"><h2>하고 싶은 활동 고르기</h2>${go("고급 실전 A·B 세트","papers","text-link")}</div>${shortcuts}<p class="course-pick-help">과정을 펼쳐 단계를 누르면 학습 화면으로 이동해요. 원할 때 더 쉬운 단계로 바꿀 수 있어요.</p><div class="course-list">${currentCourses(vm).map(({course,index:ci})=>{
        const guide=courseCatalog[course.id] || {name:course.name,about:course.description,levels:[]};
        const exam=/toeic|toefl|jlpt|topik/i.test(course.id);
        return `<details class="course-section" id="course-section-${esc(course.id)}" data-course-id="${esc(course.id)}" ${exam?`data-exam-course="${esc(course.id)}"`:""} ${course.id===vm.course.id?"open":""}><summary class="course-heading"><div><h2>${esc(guide.name)}</h2><p class="course-overview">${esc(guide.about)}</p></div>${icon("chevron")}</summary><div class="level-list">${course.levels.map((level,li)=>{
          const selected=vm.course.id===course.id && vm.profile.levelIndex===li;
          const n=((vm.mastery || [])[ci] || [])[li] || 0;
          const [label,activity,example]=guide.levels[li] || [title(level),"이 단계의 표현을 읽고 문제를 풀어 보세요.",""];
          return `<button type="button" class="level-row ${selected?"selected":""}" data-course="${esc(course.id)}" data-level="${li}" aria-pressed="${selected}"><span class="level-marker" aria-hidden="true">${n>=(level.items || []).length && n?icon("check"):li+1}</span><span class="level-copy"><strong>${esc(label)}</strong><span class="level-activity">${esc(activity)}</span>${example?`<span class="level-example"><span>예</span> <q lang="${esc(course.lang)}">${esc(example)}</q></span>`:""}<small class="level-progress">학습 기록 · 최근 정답 ${number(n)}개 / 전체 ${number((level.items || []).length)}문항</small></span><span class="level-status">${selected?"선택됨":"고르기"}</span>${icon("chevron")}</button>`;
        }).join("")}</div>${course.id==="ja-readings"?`<p class="course-extra-path">${go("여덟 단어 먼저 공부하고 읽기 연습","kanji","button secondary")}</p>`:""}${exam?'<p class="course-exam-note">독자 제작 연습 과정이에요. 공식 기출문제나 점수 진단이 아닙니다.</p>':""}${scenarioMenu(course,vm.profile.cards)}</details>`;
      }).join("")}</div><div class="course-bottom"><span>${esc(selectedGuide?.name || vm.course.name)} · ${esc(selectedName)}</span>${vm.run?button(bilingual(vm,"저장한 학습 이어서","Resume saved practice")+" "+icon("arrow"),"resume"):button(bilingual(vm,"이 과정으로 학습","Start this course")+" "+icon("arrow"),"start")}${!vm.run && examAvailable(vm)?button(bilingual(vm,"실전 연습","Exam practice"),"exam","button secondary"):""}</div>`;
  }
  const reviewDateFormat=new Intl.DateTimeFormat("ko-KR",{dateStyle:"medium",timeStyle:"short"});
  function reviewDate(value) {
    const date=new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    return `<time datetime="${esc(date.toISOString())}">${esc(reviewDateFormat.format(date))}</time>`;
  }
  function reviewCard(card) {
    const gapPrompt=card.kind==="type" && card.context?.includes("___");
    return `<details class="review-card" data-review-id="${esc(card.id)}" data-review-status="${esc(card.status || (card.due?"due":"scheduled"))}"><summary><span class="review-prompt">${esc(gapPrompt?card.context:card.prompt)}</span><span class="review-card-meta">${reviewDate(card.dueAt)}${icon("chevron")}</span></summary><div class="review-answer" data-review-answer>${card.context && !gapPrompt?`<p class="review-context">${esc(card.context)}</p>`:""}<p><b>정답</b> ${esc(card.answer)}</p>${card.explain?`<p>${esc(card.explain)}</p>`:""}</div></details>`;
  }
  function review(vm) {
    const items=vm.reviewCards || [];
    const due=items.filter(card=>card.status==="due" || (!card.status && card.due));
    const scheduled=items.filter(card=>card.status==="scheduled" || (!card.status && !card.due));
    const runMode=vm.reviewRunMode || vm.run?.mode;
    const resumeLabel=runMode==="exam"?"실전 연습 이어서":vm.run?.grade?"해설 이어 보기":runMode==="review"?"복습 이어서":"풀던 학습 이어서";
    const action=vm.run && (due.length || runMode==="review") ? `<div class="review-action"><p class="review-run-state">${runMode==="review"?"복습 진행 중":runMode==="exam"?"실전 연습 진행 중":"학습 진행 중"}</p><div class="review-action-controls">${button(resumeLabel+" "+icon("arrow"),"resume")}${due.length && runMode!=="review"?button("마치고 복습 시작","finishAndReview","button secondary"):""}</div></div>` : due.length ? button("복습 시작 "+icon("arrow"),"review") : go("학습으로 돌아가기 "+icon("arrow"),"home","text-link");
    const saved=window.Flash?.info(vm.profile,studyLanguage(vm),vm.today);
    const cards=saved?.count?`<section class="review-saved">${go("다시 볼 단어 "+saved.count+"개 "+icon("arrow"),"marked")}<p>한 번에 세 장까지 봐요. 오늘 복습을 마쳤다면 결과에서 더 볼 수 있어요.</p></section>`:"";
    const pictures=window.Postcards?.reviewInvite(vm,icon) || "";
    const sounds=window.SoundGuide?.invite(vm,icon,esc,true) || "";
    const listening=window.Listening?.invite(vm,icon,esc,"review") || "";
    const practice=pictures+listening+sounds;
    return heading("복습 노트") + practice + cards + action +
      (vm.result?.misses?.some(gradedMiss)?go("지난 학습에서 틀린 문제 보기","result","button secondary"):"") +
      (due.length?`<section class="review-group" data-review-group="due"><h2>오늘 복습 <span>${number(due.length)}개</span></h2><div class="review-list">${due.map(reviewCard).join("")}</div></section>`:practice?"":`<p class="empty-message review-empty">${items.length?"오늘 복습할 문제가 없어요.":saved?.count?"문제를 틀리면 아래에 따로 모아 둘게요.":"문제를 풀다가 틀리면 여기에 모아 둘게요."}</p>`) +
      (scheduled.length?`<details class="review-scheduled" data-review-scheduled><summary><span>복습 예정 <small>${number(scheduled.length)}개</small></span>${icon("chevron")}</summary><div class="review-list">${scheduled.map(reviewCard).join("")}</div></details>`:"");
  }
  function seedProgress(vm) {
    const days = new Set(vm.profile.days).size;
    const stages = [[0,"씨앗"],[1,"새싹"],[4,"두 잎"],[10,"꽃봉오리"],[20,"열매"]];
    const index = stages.findLastIndex(([start]) => days >= start);
    const next = stages[index + 1];
    const portrait=i=>`<span class="seed-portrait seed-stage-${i}" aria-hidden="true"><i class="seed-head"></i></span>`;
    return {days,stages,index,next,portrait};
  }
  function growingSeed(vm,showPath=false) {
    const {days,stages,index,next,portrait}=seedProgress(vm);
    const title="내 열매 · "+stages[index][1];
    const newOutfit=showPath && vm.profile.days.includes(vm.today) && window.Wardrobe?.looks.some(item=>item.day===days);
    const progress=newOutfit?" · 오늘 새 옷을 받았어요":next?" · "+(next[0]-days)+"일 더 공부하면 "+next[1]:"";
    const caption=days?"공부한 날 "+number(days)+"일"+progress:
      (showPath?"공부 첫날엔 새싹과 소풍 옷이 생겨요.":"첫 공부를 마치면 싹이 나요.");
    if(!showPath) return `<section class="growing-seed" aria-label="내 열매의 성장">
      ${portrait(index)}<div><h2>${title}</h2><p>${caption}</p></div></section>`;
    return `<details class="growing-seed seed-path" ${matchMedia("(min-width:901px)").matches?"open":""}>
      <summary><h2>${portrait(index)}<span>${title}<small>${caption}</small></span>${icon("chevron")}</h2></summary>
      <ol aria-label="공부한 날에 따른 성장 단계">${stages.map(([day,name],i)=>
        `<li ${index===i?'aria-current="step"':""}>${portrait(i)}<b>${name}</b>${day?day+"일":"시작"}</li>`).join("")}</ol>
      <p>하루 쉬어도 지금까지 키운 열매는 그대로예요.</p>
      ${window.Wardrobe?.shelf(vm.profile,icon)||""}
      ${window.StudyMini?.collection(vm)||""}
    </details>`;
  }
  function scoreHistory(vm) {
    if(!vm.stats.answered)return "";
    const max = Math.max(1, ...vm.week.map((d) => d.count));
    const rate=Math.round(vm.stats.correct / vm.stats.answered * 100);
    return (
      (vm.weakSkills?.length?`<details class="practice-menu" open><summary>${languageName(vm)} 시험에서 다시 풀 유형</summary><div class="practice-choices">${vm.weakSkills.map(g=>`<button class="practice-choice" type="button" data-skill="${esc(g.skill)}" data-owner="${esc(g.courseId)}" data-tier="${g.levelIndex}"><strong>${esc(g.skill)}</strong><small>${esc(g.courseName)} · ${esc(g.levelName)} · 다시 볼 문제 ${number(g.missed)}개${g.freshSets?` · 새 묶음 ${number(g.freshSets)}개`:""}</small></button>`).join("")}</div></details>`:"") +
      `<section class="overall-record"><h2 class="record-scope">퀴즈 기록 <span class="scope-label">모든 언어</span></h2><div class="record-stats">${[
        [vm.stats.sessions, "마친 퀴즈", "회"],
        [vm.stats.answered, "푼 문제", "개"],
        [rate, "정답 비율", "%"],
      ]
        .map(
          ([n, label, unit]) =>
            `<div><span>${label}</span><strong>${number(n)}<small>${unit}</small></strong></div>`,
        )
        .join(
          "",
        )}</div><p class="score-footnote">듣기 놀이와 엽서는 따로 기록해요.</p></section><section class="chart-panel"><div class="section-title"><h2>최근 일주일 <span class="scope-label">퀴즈</span></h2><span class="muted">푼 문제 수</span></div><div class="week-chart" role="img" aria-label="${esc(vm.week.map((d) => `${d.label} ${d.count}문제`).join(", "))}">${vm.week.map((d) => `<div class="chart-day"><span>${number(d.count)}</span><div class="bar-track"><i style="height:${d.count ? Math.max(4, (d.count / max) * 100) : 0}%"></i></div><small>${esc(d.label)}</small></div>`).join("")}</div></section>`
    );
  }
  function records(vm) {
    const journal=window.Listening?.journal(vm,icon,esc) || "";
    const postcards=window.Postcards?.journal(vm,icon,esc) || "";
    return (
      heading("학습 기록",vm.streak?`<span class="record-streak">${number(vm.streak)}일 연속</span>`:"") +
      `<div class="record-week">${growingSeed(vm)}${studyWeek(vm)}</div>` +
      journal + postcards + notebook.summary(vm) + scoreHistory(vm) +
      `<section class="mastery-panel"><div class="section-title"><h2>${languageName(vm)} 과정 진도</h2>${icon("leaf")}</div>${currentCourses(vm)
        .map(
          ({course,index:ci}) =>
            `<div class="mastery-course"><h3>${esc(course.name)}</h3>${course.levels
              .map((level, li) => {
                const n = ((vm.mastery || [])[ci] || [])[li] || 0;
                return `<div class="mastery-row"><span>${esc(title(level))}</span><progress value="${n}" max="${Math.max(1, (level.items || []).length)}">${n}</progress><small>${number(n)} / ${number((level.items || []).length)}</small></div>`;
              })
              .join("")}</div>`,
        )
        .join("")}</section>`
    );
  }
  function offlineState() {
    if (location.protocol==="file:") return "file";
    if (!window.isSecureContext || !("serviceWorker" in navigator)) return "unsupported";
    return window.StudyOffline?.state() || "pending";
  }
  function offlinePanel(state) {
    const sound="일부 소리는 인터넷 연결이나 기기 음성이 필요해요.";
    const [title,detail,retry]={
      file:["파일로 열었어요","이 파일은 인터넷 없이도 열 수 있어요."],
      unsupported:["이 브라우저에서는 오프라인 저장을 쓸 수 없어요."],
      pending:["오프라인 자료를 준비하고 있어요","저장하는 동안에도 공부할 수 있어요."],
      ready:["오프라인 학습 준비 완료","카드와 그림은 인터넷 없이 볼 수 있어요. "+sound],
      slow:["아직 자료를 확인하고 있어요","기다리는 동안에도 공부할 수 있어요."],
      updating:["새 자료를 확인하고 있어요","저장해 둔 카드와 그림은 계속 볼 수 있어요."],
      failed:["오프라인 자료를 저장하지 못했어요","인터넷 연결과 기기의 남은 공간을 확인해 주세요.","오프라인 자료 다시 받기"],
      previous:["새 자료를 받지 못했어요","저장해 둔 카드와 그림은 계속 볼 수 있어요.","새 자료 다시 받기"],
      waiting:["새 자료를 받았어요","공부를 마친 뒤 열매스터디 창을 모두 닫고 다시 열어 주세요."]
    }[state];
    return `<div role="status" aria-live="polite"><strong>${esc(title)}</strong>${detail?`<p>${esc(detail)}</p>`:""}</div>
      ${retry?button(retry,"retryOffline","button secondary"):""}`;
  }
  function installState() {
    if (location.protocol==="file:") return "file";
    return window.MalssiInstall?.state() || "desktop";
  }
  function installOptions() {
    const state=installState();
    if (state==="installed") return '<p class="install-status" role="status">앱이 설치되어 있어요.</p>';
    if (state==="file") return '<p class="install-status">파일에서는 앱 설치를 지원하지 않아요.</p>';
    if (state==="prompt") return button(icon("download")+"앱 설치","installApp","button secondary");
    const steps=state==="ios" ? ["Safari에서 공유 메뉴를 여세요.","홈 화면에 추가를 선택한 뒤 추가를 누르세요."] : state==="android" ? ["Chrome의 메뉴(⋮)를 여세요.","홈 화면에 추가 또는 앱 설치를 선택하세요."] : ["브라우저 주소창의 설치 아이콘이나 메뉴를 여세요.","앱 설치 항목이 있으면 선택하세요."];
    return `<details class="install-help"><summary>홈 화면에 추가</summary><ol>${steps.map(step=>`<li>${esc(step)}</li>`).join("")}</ol></details>`;
  }
  function refreshDevicePanels() {
    const offline=document.querySelector("[data-offline-status]");
    if (offline) {
      const state=offlineState();
      if (offline.dataset.offlineState!==state) {
        const focused=offline.contains(document.activeElement);
        offline.dataset.offlineState=state;
        offline.innerHTML=offlinePanel(state);
        if (focused) offline.focus({preventScroll:true});
      }
    }
    const install=document.querySelector("[data-install-options]");
    if (install && install.dataset.installState!==installState()) {install.innerHTML=installOptions();install.dataset.installState=installState();}
  }
  window.addEventListener("studyofflinechange",refreshDevicePanels);
  window.MalssiInstall?.listen(refreshDevicePanels);
  function settings(vm) {
    const account=location.protocol!=="file:"?"<study-account></study-account>":"";
    const upload=vm.writable===false?"":`<label class="button secondary file-button">${icon("upload")}기록 가져오기<input type="file" id="import-data" accept=".json,application/json" aria-label="학습 기록 JSON 파일 가져오기"></label>`;
    const backup=`<section class="settings-backup" aria-label="학습 기록 백업"><div class="backup-actions">
      ${button(icon("download")+"학습 기록 내보내기","export","button primary")}${upload}</div>
      <div role="status" data-export-status></div></section>`;
    return heading("내 설정") + (vm.writable===false?backup+account:account+backup) +
      `<section class="settings-motion" aria-label="화면 효과">
        <button type="button" role="switch" aria-checked="${still}" data-action="still">
          <span>움직임 줄이기</span><i aria-hidden="true"></i>
        </button>
        <p>이 기기에서 캐릭터와 버튼의 움직임을 줄여요.</p>
      </section><section class="settings-device" aria-label="앱 설치와 오프라인 상태"><div data-install-options data-install-state="${esc(installState())}">${installOptions()}</div><div class="offline-status" data-offline-status data-offline-state="${offlineState()}" tabindex="-1">${offlinePanel(offlineState())}</div></section>`;
  }
  function papers(vm) {
    const courses = [...new Set(vm.papers.map(paper => paper.courseId))];
    const sections = courses.map(course => {
      const papers = vm.papers.filter(paper => paper.courseId === course);
      return `<section class="paper-shelf"><h2>${esc(papers[0].courseName)}</h2>${papers.map(p =>
        `<article><div><h3>${esc(p.level)} · ${p.form}형</h3><p>${esc(p.skills.join(" · "))}</p>
        <small>${p.count}문항 · 제한 ${p.minutes}분 · 답한 적 있는 문제 ${p.seen}개</small>
        ${p.history ? `<p class="paper-history">최근 ${esc(p.history.last.day)} · ${p.history.last.total}문제 중 ${p.history.last.score}개 정답${p.history.last.answered < p.history.last.total ? " · 미응답 "+(p.history.last.total-p.history.last.answered)+"개" : ""}
          ${p.history.attempts > 1 ? `<br>첫 제출 ${p.history.first.score}/${p.history.first.total} · 총 ${p.history.attempts}회` : ""}</p>` : ""}</div>
        <button type="button" class="button secondary" data-paper="${p.form}" data-owner="${esc(course)}" data-tier="${p.index}">시간 재고 풀기</button></article>`).join("")}</section>`;
    });
    const tasks = vm.productionTasks || [];
    const production = [...new Set(tasks.map(task => task.courseId))].map(course => {
      const own = tasks.filter(task => task.courseId === course);
      const groups = new Map();
      for (const task of own) {
        const key = task.index + "/" + task.skill;
        const group = groups.get(key) || [];
        group.push(task); groups.set(key,group);
      }
      return `<section class="paper-shelf" data-production-course="${esc(course)}"><h3>${esc(own[0].courseName)}</h3>${[...groups.values()].map(group =>
        `<details class="practice-tier"><summary>${esc(group[0].level)} · ${esc(group[0].skill)} · ${number(group.length)}과제</summary>${group.map((task,index) =>
          `<article><div><h4>${esc(task.form)}형 · ${esc(task.skill)} ${number(index+1)}</h4><p>${esc(task.label)}</p><small>${task.kind==="speak"?"말하기":"쓰기"} · ${task.seen?"연습한 과제":"새 과제"} · 시간 제한 없음</small></div><button type="button" class="button secondary" data-production="${esc(task.id)}">이 과제 연습하기</button></article>`).join("")}</details>`).join("")}</section>`;
    }).join("");
    return go("← 공부방","home","course-change") + heading("고급 실전 세트") +
      (studyLanguage(vm)==="ja" ? `<p>${go("한자 어휘 읽기부터 연습하기","kanji","button secondary")}</p>` : "") +
      '<p class="lesson-directions">한 단계에 서로 다른 A형과 B형이 있어요. 제한 시간은 연습용으로 한 문제에 2분씩 잡았어요. 시작하면 중간에 나가도 시간이 흐릅니다. 답안을 제출하면 해설을 볼 수 있어요.</p>' +
      (sections.join("") || '<p>이 언어에는 등록된 객관식 세트가 없어요.</p>') +
      (production ? '<section aria-labelledby="production-heading"><h2 id="production-heading">쓰기·말하기 자기평가</h2><p class="lesson-directions">원하는 과제를 골라 시간 제한 없이 한 과제씩 연습해요. 답을 만든 뒤 모범 응답과 기준을 확인하고 스스로 평가하세요. 객관식 실전 세트의 점수에는 포함하지 않아요.</p>' + production + '</section>' : "");
  }
  function kanji(vm) {
    const lessons=vm.readingLessons || [];
    if (lastView!=="kanji" && vm.course.id==="ja-readings") readingStage=vm.profile.levelIndex;
    if (!Number.isInteger(readingStage) || !lessons[readingStage]) readingStage=0;
    const lesson=lessons[readingStage];
    const sources=(lesson?.next || []).filter(word=>word.koGlossSource?.url);
    const sourceList=sources.length ? `<details class="word-licenses"><summary>이번 묶음의 한국어 풀이 출처</summary><ul>${sources.map(word=>
      `<li><a href="${esc(word.koGlossSource.url)}">${esc(word.term)} · ${word.koGlossSource.kind==="kowiktionary"?"위키낱말사전":"Open Multilingual Wordnet"}</a></li>`).join("")}</ul></details>` : "";
    const tabs=lessons.map((entry,index)=>`<button type="button" role="tab" id="reading-stage-${index}" data-reading-stage="${index}" aria-selected="${index===readingStage}" aria-controls="reading-stage-panel" tabindex="${index===readingStage?0:-1}"><span>${index+1}단계</span><strong>${esc(entry.name)}</strong></button>`).join("");
    const panel=lesson ? `<section class="reading-study" role="tabpanel" id="reading-stage-panel" aria-labelledby="reading-stage-${readingStage}" tabindex="0" data-reading-level="${readingStage}"><div class="reading-study-heading"><h2>${esc(lesson.name)}</h2><p>만난 단어 ${number(lesson.seen)} / ${number(lesson.total)}개</p></div>${lesson.next.length ?
      `<table class="reading-words"><caption>이번에 연습할 ${number(lesson.next.length)}단어 · 읽기와 뜻 먼저 공부하기</caption><thead><tr><th scope="col">한자</th><th scope="col">읽기</th><th scope="col">뜻</th></tr></thead><tbody>${lesson.next.map(word=>`<tr><th scope="row" lang="ja">${esc(word.term)}</th><td lang="ja"><button type="button" class="reading-pronunciation" data-action="letterSound" data-sound="${esc(word.reading)}" aria-label="${esc(word.term)} 발음 듣기">${esc(word.reading)} ${icon("sound")}</button></td><td class="reading-gloss" lang="${word.koGloss?"ko":"en"}">${esc(word.koGloss || word.gloss)}</td></tr>`).join("")}</tbody></table><div class="reading-study-actions"><button type="button" class="button primary" data-reading-level-start="${readingStage}">읽기 ${number(lesson.next.length)}단어 연습</button><small>읽기를 가리고 직접 입력해요.</small></div>` :
      '<p class="reading-empty" role="status">지금은 새 단어나 복습할 단어가 없어요. 복습할 때 다시 찾아주세요.</p>'}</section>` : '<p role="status">읽기 자료를 준비하고 있어요.</p>';
    return go("← 단어장","words","course-change") + heading("일본어 한자 어휘 읽기") +
      '<p class="reading-intro">단계를 고르고 여덟 단어씩 공부해요. 가나를 눌러 발음을 듣고, 읽는 법을 기억해서 입력해 보세요.</p>' +
      `<div class="reading-stage-tabs" role="tablist" aria-label="한자 읽기 단계">${tabs}</div>` + panel +
      '<p class="reading-grade-note">단어에 쓰인 한자의 일본 학교 배당 학년으로 나눈 단계예요. JLPT 급수와는 다릅니다. 복습할 단어는 새 단어와 함께 나옵니다.</p>' +
      '<p class="lesson-directions">한국어 풀이가 있는 단어는 한국어로, 나머지는 영어 사전 뜻으로 표시해요.</p>' + sourceList +
      (window.portableReadingNotice ? `<details class="word-licenses"><summary>출처와 이용 조건</summary><pre>${esc(window.portableReadingNotice)}</pre></details>` :
        '<a class="text-link" href="vocab-licenses/JMDICT-READINGS.txt">출처와 이용 조건</a>');
  }
  function quiz(vm) {
    const q = vm.question,
      run = vm.run;
    if (!q || !run)
      return (
        heading("학습을 시작하세요") + go("과정 고르기", "courses", "button primary")
      );
    const typed = q.kind === "type",
      self = !typed && !(q.options && q.options.length),
      grade = run.grade,
      exam = run.mode === "exam";
    const audio = q.audio;
    const firstLevel = ["english","japanese","korean"].includes(vm.course.id) ? vm.course.levels?.[0] : null;
    const help = !exam && firstLevel?.items.some(item=>item.id===q.id) ? q.lessonHelp : null;
    const earlier = new Set(run.queue?.slice(0,run.position) || []);
    const firstConcept = help && !firstLevel.items.some(item=>earlier.has(item.id) && item.lessonHelp?.concept===help.concept);
    const lessonExample = help && run.mode==="lesson" && !grade && firstConcept ?
      `<section class="lesson-example" aria-label="먼저 예시로 배워요"><p class="lesson-example-label">먼저 예시로 배워요</p><h2>${esc(help.title)}</h2><p>${esc(help.rule)}</p><p class="lesson-example-sentence">${esc(help.example)}</p><p class="lesson-example-next">이제 아래 문제에서 같은 방법을 써 보세요.</p></section>` : "";
    const questionHelp = help && !grade ? `<details class="question-help"><summary>잘 모르겠어요 · 도움 받기</summary><p>${esc(help.hint)}</p><p class="question-help-example">다른 예: ${esc(help.example)}</p><p>${esc(help.rule)}</p></details>` : "";
    const shortRound = !!run.practice?.shortRound;
    const questionCount = run.length || run.queue?.length || 1;
    const questionPosition = shortRound ? `${number(run.position+1)} / ${number(questionCount)}` : `${number(run.position+1)}번째 문제${run.paper ? " / "+number(questionCount) : ""}`;
    const finalQuestion = run.position+1>=questionCount;
    const nextLabel = shortRound && finalQuestion ? "한 판 마치기" : finalQuestion ? bilingual(vm,"결과 보기","See results") : bilingual(vm,"다음 문제","Next question");
    const questionType=typed?(q.readingWord?"한자 어휘 읽기":"철자 쓰기"):self?(q.kind==="write"?"쓰기":"말하기"):audio?"듣기":"답 고르기";
    const reading=q.scenario && q.role && q.scenarioTitle ? `<div class="conversation-setting"><span>${esc(q.role)} · ${esc(q.scenarioTitle)}</span>${q.before?`<p>${esc(q.before)}</p>`:""}<details><summary>대화 도움말</summary><p>${esc(q.intent)}</p>${q.help?`<p>${esc(q.help)}</p>`:""}</details></div>` : q.context?`<div class="question-context">${esc(q.context)}</div>`:"";
    const branchChoices=q.branches?.length && !grade && !run.revealed ? `<fieldset class="intent-picker"><legend>어떤 말로 이어갈까요?</legend>${q.branches.map((branch,index)=>`<button type="button" class="button secondary" data-branch="${index}" aria-pressed="${(q.branchIndex??0)===index}">${esc(branch.label)}${q.triedBranches?.includes(index)?" · 연습함":""}</button>`).join("")}</fieldset>` : "";
    const transcript = run.paper || kanaQuestion(q.prompt) ? "" : `<details><summary>원문 보기</summary><p lang="${esc(vm.course.lang)}">${esc(audio)}</p></details>`;
    const recordingTitle=(window.studyRecordings?.find(clip=>clip.id===q.recording)?.title || '듣기 지문') + (q.audioAttributionRequired===false ? '' : ' · elevenlabs.io');
    const listening=q.recording?`<div class="audio-block"><audio controls preload="metadata" src="${esc(window.portableAudio?.[q.recording] || "audio/"+q.recording+".mp3")}" aria-label="${esc(recordingTitle)}" title="${esc(recordingTitle)}"></audio>${transcript}</div>`:audio?`<div class="audio-block"><div class="audio-controls">${button(icon("sound")+(kanaQuestion(q.prompt)?"발음 듣기":"듣기"),"speak","button secondary")}${button("천천히","speakSlow","button quiet")}</div>${transcript}</div>${q.kind==="listen" && !exam && !grade && !kanaQuestion(q.prompt)?`<malssi-dictation data-locale="${esc(vm.course.lang)}" data-transcript="${esc(audio)}"></malssi-dictation>`:""}`:"";
    let response;
    if(typed) {
      response=`<form id="type-answer" class="self-response"><label for="response-draft">${q.readingWord?"일본어 읽기":"영어 단어"}</label>${q.readingWord?'<p id="reading-input-help">히라가나·가타카나·로마자로 입력할 수 있어요.</p>':""}<input name="response-draft" id="response-draft" ${q.readingWord?'lang="ja" aria-describedby="reading-input-help"':""} autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(run.draft||"")}" ${grade?"readonly":""} required>${!grade && q.model && !q.readingWord ? `<details class="spell-hint"><summary>철자 힌트</summary><p>${esc(q.model.trim().at(0))}로 시작하는 ${number(q.model.trim().length)}글자 단어예요.</p></details>` : ""}${grade?"":`<div class="type-actions"><button class="button primary" type="submit">답 확인</button>${button("모르겠어요","unknownType","button quiet")}</div>`}</form>`;
    } else if(self) {
      const model=run.revealed||grade?`<div class="model-answer"><h2>답안 예시</h2><div id="sample-response"><p lang="${esc(vm.course.lang)}">${esc(q.model)}</p>${q.kind==="speak"?button(icon("sound")+"예시 답변 듣기","modelSpeak","button quiet"):""}</div>${q.kind==="speak" && !grade?'<button type="button" class="button quiet" data-action="coverModel" aria-controls="sample-response" aria-expanded="true">예시 가리고 말하기</button>':""}<ul>${(q.criteria||[]).map(c=>`<li>${esc(c)}</li>`).join("")}</ul></div>`:"";
      const controls=grade?"":run.revealed?`<div class="self-actions">${button("다시 연습할래요","self-no","button secondary")}${button("혼자 할 수 있어요","self-yes")}</div>`:button("예시와 비교하기","reveal","button secondary");
      const draft=q.kind==="speak" ? `<details class="speaking-notes" ${run.draft?.trim()?"open":""}><summary>메모 쓰기</summary><textarea id="response-draft" name="response-draft" aria-label="말하기 메모" rows="3" maxlength="6000" ${grade?"readonly":""}>${esc(run.draft||"")}</textarea></details>` : `<label for="response-draft">내 답안</label><textarea id="response-draft" name="response-draft" rows="3" maxlength="6000" ${grade?"readonly":""}>${esc(run.draft||"")}</textarea>`;
      response=`<div class="self-response">${q.kind==="speak"&&!grade?`<malssi-recorder data-question="${esc(q.id)}${q.branchIndex===undefined?"":"-"+q.branchIndex}"></malssi-recorder>`:""}${draft}${model}${controls}</div>`;
    } else response=optionRows(q.options,"data-answer",grade,exam);
    const correctAnswer=typed?q.model:q.options?.[grade?.correctIndex];
    const chosenNote = help && grade && !grade.correct ? help.choiceNotes?.[q.options?.[grade.index]] : "";
    const feedback=grade?`<div class="answer-feedback ${exam||grade.correct?"positive":"practice"}" role="status" tabindex="-1"><h2>${icon(exam||grade.correct?"check":"repeat")}${exam?bilingual(vm,"답을 기록했어요","Answer saved"):self?(grade.correct?"확인했어요":"복습 노트에 넣었어요"):grade.correct?"정답이에요":"다시 기억할 표현"}</h2>${!exam&&!grade.correct&&correctAnswer?`<p><b>정답</b> ${esc(correctAnswer)}</p>`:""}${chosenNote?`<p class="choice-explanation">${esc(chosenNote)}</p>`:""}${!exam?`<p>${esc(help?.feedback || q.explain)}</p>`:""}${help && !grade.correct?`<p class="feedback-example">예로 다시 보기: ${esc(help.example)}</p>`:""}${!exam&&q.pronunciation?button(icon("sound")+"예문 듣기","pronounce","text-link"):""}</div>`:"";
    if (isMorning(q.prompt) && run.mode==="lesson") {
      return `<div class="workbook-line">${courseLine(vm)}${go(bilingual(vm,"잠시 나가기","Save & leave"),"home","course-change")}</div><section class="spread illustrated">${morning}<div class="spread-prompt">${shortRound?`<div class="question-meta"><span>입문 한 판</span><span>${questionPosition}</span></div>`:""}${lessonExample}<h1>${questionTitle(q.prompt)}</h1>${questionHelp}</div><div class="spread-answer">${response}${feedback}<div class="question-next">${button(bilingual(vm,"여기서 마치기","Finish here"),"finishRun","button quiet")}${grade?button(nextLabel+" "+icon("arrow"),"next"):""}</div></div></section>`;
    }
    return `<div class="workbook-line">${courseLine(vm)}${go(bilingual(vm,"잠시 나가기","Save & leave"),"home","course-change")}</div><section class="question-card"><div class="question-meta"><span>${run.mode==="review"?"복습":exam?(run.paper ? run.paper+"형 실전" : "실전 연습"):shortRound?(help?"입문 한 판":"연습 한 판"):questionType}</span><span>${questionPosition}</span>${run.paper?'<time class="paper-clock" role="timer" aria-label="남은 시간"></time>':""}</div>${lessonExample}<h1>${questionTitle(q.prompt)}</h1>${questionHelp}${vm.course.id==="topik"?`<p class="topik-directions" lang="en">${exam?"Choose the best answer. Answers are reviewed after the practice.":"Read the Korean question and choose the best answer. Check the explanation, then continue."}</p>`:""}${branchChoices}${reading}${listening}${response}${feedback}<div class="question-next">${button(bilingual(vm,"여기서 마치기","Finish here"),"finishRun","button quiet")}${grade?button(nextLabel+" "+icon("arrow"),"next"):""}</div></section>`;
  }
  function gradedMiss(q) {
    return !q.unanswered && (q.options?.length || (q.typed && q.mine!==""));
  }
  function result(vm,sheet,matchesAnswer) {
    const r = vm.result;
    const wrong=(r?.misses || []).filter(gradedMiss);
    const extra=(r?.misses || []).filter(q=>!q.unanswered && !gradedMiss(q));
    const correction=sheet(wrong.map(q=>({
      ...q, prompt:q.practicePrompt, explain:[...new Set([q.note,q.explain].filter(Boolean))].join("\n"),
      accept:value=>matchesAnswer(value,q.answer,q.reading)
    })));
    const followup=extra.length ? `<details class="result-misses"><summary>더 연습할 문제 ${extra.length}개</summary>${extra.map(item=>
      `<article><h3>${esc(item.prompt)}</h3><p><strong>${item.typed?"정답":"답안 예시"}</strong> ${esc(item.answer)}</p><p>${esc(item.explain)}</p></article>`).join("")}</details>` : "";
    if (r?.practice?.shortRound && Array.isArray(r.roundItems)) {
      const missed = new Set(r.missed);
      const responses = r.roundItems.map(id => vm.level.items.find(item => item.id === id)).filter(Boolean);
      return `<section class="round-result result-page"><div class="round-heading"><small>${esc(vm.course.name)}</small>
        <h1>${r.length===3?"한 판 마쳤어요":"여기까지 공부했어요"}</h1><p>${r.length}문제 중 ${r.score}개를 맞혔어요.</p></div>${correction}${followup}
        <details class="all-answers" ${correction?"":"open"}><summary>전체 문제와 해설</summary>
        <div class="round-receipt">${responses.map((q,i)=>`<details ${missed.has(q.id)?"open":""}><summary><span>${i+1}</span>
          <strong>${esc(q.prompt)}</strong><small>${missed.has(q.id)?"다시 보기":"맞혔어요"}</small></summary>
          ${q.context?`<p>${esc(q.context)}</p>`:""}<p><b>${q.options || q.kind==="type"?"정답":"답안 예시"}</b> ${esc(q.options?.[0]||q.model)}</p><p>${esc(q.lessonHelp?.feedback || q.explain)}</p></details>`).join("")}</div></details>
        <div class="result-actions">${vm.canAdvance?button("다음 단계 배우기 "+icon("arrow"),"advance","button primary"):""}${button("한 판 더 "+icon("arrow"),"continueLearning",vm.canAdvance?"button secondary":"button primary")}${go("공부방으로","home","button secondary")}</div></section>`;
    }
    if (r?.practice?.production) {
      const task = vm.level.items.find(q => q.id === r.practice.production);
      return `<section class="result-page"><h1>${task?.kind === "speak" ? "말하기" : "쓰기"} 자기점검</h1>
        <p class="result-context">${esc(task?.prompt || "")}</p>
        <h2>${r.score ? "혼자 할 수 있다고 기록했어요" : "다시 연습할 과제로 담았어요"}</h2>
        <ul>${(task?.criteria || []).map(row => `<li>${esc(row)}</li>`).join("")}</ul>
        <div class="result-actions">${go("다른 과제 고르기","papers","button primary")}${go("복습 노트","review","button secondary")}</div></section>`;
    }
    if (r?.paper && Array.isArray(r.paperItems)) {
      const missed = new Set(r.missed);
      const items = new Map(vm.level.items.map(q => [q.id,q]));
      const skills = new Map();
      const review = r.paperItems.map((id,index) => {
        const q = items.get(id);
        if (!q) return "";
        const skill = q.readingType || q.skill || (q.audio ? "청해" : "독해");
        const group = skills.get(skill) || {right:0,count:0};
        const status = index >= r.answeredCount ? "미응답" : missed.has(id) ? "오답" : "정답";
        group.count++;
        if (status === "정답") group.right++;
        skills.set(skill,group);
        const selected = q.options?.[r.paperPicks?.[id]];
        return `<details class="paper-answer"><summary>${index+1}. ${esc(q.prompt)} <b>${status}</b></summary>
          <p lang="${esc(vm.course.lang)}">${esc(q.context || q.audio || "")}</p>
          ${status === "오답" && selected ? `<p><strong>내 답</strong> ${esc(selected)}</p>` : ""}
          <p><strong>정답</strong> ${esc(q.options?.[0])}</p><p>${esc(q.explain)}</p></details>`;
      }).join("");
      return `<section class="result-page"><h1>${esc(vm.course.name)} · ${esc(vm.level.name)} ${esc(r.paper)}형 결과</h1>
        <p>${r.expired ? "제한 시간이 끝났어요." : "답안을 제출했어요."} ${number(r.length)}문제 중 ${number(r.answeredCount)}문제 응답 · 미응답 ${number(r.unansweredCount)}개</p>
        <div class="result-stats"><div><strong>${number(r.score)}<small> / ${number(r.length)}</small></strong><span>맞힌 문제</span></div></div>
        ${correction}<h2>영역별 정답</h2><dl class="skill-scores">${[...skills].map(([name,s]) => `<div><dt>${esc(name)}</dt><dd>${s.right} / ${s.count}</dd></div>`).join("")}</dl>
        <details class="all-answers" ${correction?"":"open"}><summary>전체 문제와 해설</summary>${review}</details><div class="result-actions">${go("다른 실전 세트 보기","papers","button primary")}${go("복습 노트","review","button secondary")}</div></section>`;
    }
    if (!r)
      return (
        heading("아직 마친 학습이 없어요") + go("학습으로 돌아가기", "home", "button primary")
      );
    const skillScores=r.skillScores?.length ? `<details class="practice-menu"><summary>이번 실전 연습에서 맞힌 유형별 문항 수</summary><dl class="skill-scores">${r.skillScores.map(g=>`<div><dt>${esc(g.skill)}</dt><dd>${number(g.correct)} / ${number(g.answered)}</dd></div>`).join("")}</dl></details>` : "";
    let nextPractice="";
    if (r.practice?.readingWords) {
      nextPractice = go("다음 한자어 살펴보기","kanji","button primary");
    } else if (r.practice?.applied) {
      nextPractice=`<button type="button" class="button primary" data-lab="${esc(vm.course.id)}" data-tier="${r.levelIndex}">다른 조건으로 풀기</button>`;
    } else if (r.practice?.scene) {
      const scenes=vm.course.levels.flatMap(l=>l.items.filter(q=>q.turn===1));
      const current=scenes.findIndex(q=>q.scenario===r.practice.scene);
      const next=scenes[current+1];
      if (current>=0 && next) nextPractice=`<button type="button" class="button primary" data-scenario="${esc(next.id)}">다음 상황 · ${esc(next.scenarioTitle)}</button>`;
    } else if (r.practice?.skill && vm.practiceGroups?.some(g=>g.skill===r.practice.skill && g.freshSets)) {
      nextPractice=`<button type="button" class="button primary" data-skill="${esc(r.practice.skill)}" data-owner="${esc(vm.course.id)}" data-tier="${r.levelIndex}">같은 유형 새 문제</button>`;
    }
    return `<section class="result-page"><h1>${bilingual(vm,"학습 결과","Practice results")}</h1>${r.legacyTotals?'<p class="result-scope">이전 영어·일본어 혼합 복습 합계</p>':""}${r.paper?`<p class="result-context">${esc(r.paper)}형 · ${r.expired?"시간 종료":"제출 완료"} · ${number(r.length)}문제 중 ${number(r.answeredCount)}문제 응답</p>`:""}<div class="result-stats"><div><strong>${number(r.score)}<small> / ${number(r.length)}</small></strong><span>맞힌 문제</span></div><div><strong>+${number(r.xp)}</strong><span>배움 점수</span></div></div>${r.unansweredCount ? `<p class="unanswered-note">미응답 ${number(r.unansweredCount)}문제</p>` : ""}<p class="result-context">${r.mode==="review"?"복습":`${r.mode==="exam"?"실전 연습 · ":""}${esc(vm.course.name)} · ${esc(title(vm.level))}`}</p>${correction}${followup}${skillScores}${skillPractice(vm)}<div class="result-actions">${r.paper ? go("다른 실전 세트 보기 "+icon("arrow"),"papers","button primary") : nextPractice || (vm.canAdvance ? button("다음 단계 배우기 " + icon("arrow"), "advance", "button primary") : go("학습으로 돌아가기 " + icon("arrow"), "home", "button primary"))}${button(bilingual(vm,"계속 풀기","Continue practice")+" "+icon("arrow"),"continueLearning","button secondary")}</div>${growingSeed(vm)}</section>`;
  }
  function render(view, vm, actions) {

    const app = document.getElementById("app");
    const {sheet,bind}=window.createCorrectionSheet({esc,icon,speak:actions.speak,lang:vm.studyLang,
      playPictureWord:actions.playPictureWord,stopYoungAudio:actions.stopYoungAudio});
    const screens = { marked:()=>'<section class="flash-room"></section>',flash:()=>'<section class="flash-room"></section>', trip:m=>window.StudyTrip.render(m,{go,icon,esc,growingSeed,sheet}), plans, graded:m=>window.renderGradedVocab(m,{esc,go,icon,number,seedProgress,sheet,refresh:actions.refreshGraded}), lobby, papers, kanji, account:() => go("← 메인으로","lobby","course-change") + heading("내 계정") +
      (location.protocol === "file:" ? '<a class="button secondary" href="https://study.studioyeolmae.com/#account">온라인에서 로그인</a>' : "<study-account></study-account>"),
      pictures:picturePage, picturecards:m=>m.pictureCards?window.PictureCards.render(m.pictureCards,{esc,button,go,sheet,icon}):heading("그림 한 판 준비 중"), home: m => home(m) + notebook.dueLinks(m), basics, courses, quiz,
      review: m => {
        const due=window.GradedVocab?.dueCount(m.profile,m.studyLang) || 0;
        return (due?`<p><button class="button primary" data-graded="due">단계별 어휘 복습 · ${number(due)}단어</button></p>`:"")+notebook.dueLinks(m)+review(m);
      }, records, words: notebook.page, settings, result:m=>result(m,sheet,actions.matchesAnswer) };
    const gradedRound=view==="graded" && window.GradedVocab.current(vm.profile,vm.studyLang);
    const draftKey=gradedRound?.phase==="ask" ? JSON.stringify([vm.profile.id,vm.studyLang,
      window.GradedVocab.levelFor(vm.profile,vm.studyLang),gradedRound.seed,gradedRound.pos,
      gradedRound.queue[gradedRound.pos]]) : "";
    const previousInput=draftKey && app.querySelector("#graded-input");
    const keepInputFocus=!!draftKey && gradedInputKey===draftKey && previousInput===document.activeElement;
    gradedInputKey=draftKey;
    const gradedPosition=gradedRound ?
      [vm.studyLang,gradedRound.seed,gradedRound.phase,gradedRound.pos,gradedRound.taught].join("/") : "";
    // The preceding card may have been scrolled all the way to its bottom button.
    const oldScroll = gradedPosition!==lastGradedPosition ? 0 : window.scrollY;
    lastGradedPosition=gradedPosition;
    const previousExamFocus=document.activeElement?.matches("[data-exam-course]>summary") ? document.activeElement.parentElement.dataset.examCourse : "";
    const expandedExams=previousExamFocus?Array.from(app.querySelectorAll("[data-exam-course][open]"),e=>e.dataset.examCourse):[];
    const previousBranch=document.activeElement?.matches("[data-branch]") ? document.activeElement.dataset.branch : "";
    const previousFeedbackFocus=document.activeElement?.classList.contains("answer-feedback");
    const previousLanguageFocus=document.activeElement?.matches("[data-lang]") ? document.activeElement.dataset.lang : "";
    const restoreLanguageFocus=focusLanguage || previousLanguageFocus;
    const position = vm.run
      ? `${vm.run.position}:${!!vm.run.grade}:${vm.run.revealed}`
      : "";
    const changed = lastView !== view;
    document.documentElement.dataset.studyLang=studyLanguage(vm);
    window.WordSounds?.stop();
    window.hangulAudio?.stop();
    actions.stopYoungAudio?.();
    window.StudyMini?.dispose();
    window.Postcards?.dispose();
    window.Listening?.dispose();
    window.Wardrobe?.dispose();
    app.innerHTML = shell(view, vm, (screens[view] || home)(vm), gradedRound);
    const recorder=app.querySelector("malssi-recorder");
    if(recorder)recorder.bindTurn?.(view==="quiz"?vm.profile.run:vm.profile.trips?.[vm.studyLang]);
    const answerInput=draftKey && app.querySelector("#graded-input");
    if(answerInput) answerInput.value=window.GradedVocab.draftText(gradedRound);
    window.KanaInput?.mount(app,actions);
    if(vm.writable===false) showTemporaryProgress();
    if(view==="pictures" || view==="basics") {
      app.querySelector("picture-words")?.bindAudio(actions.playPictureWord,actions.stopYoungAudio);
    }
    const activity=window.StudyMini && app.querySelector("[data-mini]");
    activity?.addEventListener("click",()=>window.StudyMini.open(activity,vm,actions));
    bind(app);
    if(["lobby","words","picturecards"].includes(view))notebook.journey?.bind(app,vm,actions);
    if(view==="words") {
      notebook.bindDictionary(app,actions);
      window.Spelling?.bind(app,vm.wordPage.feedback,actions);
    }
    if(["flash","marked"].includes(view)) window.Flash.bind(app,vm,actions,{icon,esc,go,studyWeek,changed,advanceFlash,marked:view==="marked"});
    advanceFlash=false;
    function moreWords(control) {
      return window.RecallPlay.bind(app,vm,{esc,icon,speak:actions.speak,
        playPictureWord:actions.playPictureWord,stopYoungAudio:actions.stopYoungAudio,more:control,
        child:vm.studyLang==="ko" && window.GradedVocab.levelFor(vm.profile,"ko")===0});
    }
    if(view==="graded"){
      const extra=app.querySelector("[data-more-words]");
      if(extra)extra.onclick=()=>{if(!moreWords(extra))actions.refreshGraded();};
      const settings=app.querySelector(".round-settings");
      if(settings) {
        const auto=app.querySelector('[data-graded="auto"]');
        if(auto) settings.before(auto);
        settings.querySelector("div").append(app.querySelector(".graded-level"));
        settings.addEventListener("keydown",event=>{
          if(event.key==="Escape") {settings.open=false;settings.querySelector("summary").focus();}
        });
        settings.addEventListener("focusout",event=>{
          if(event.relatedTarget && !settings.contains(event.relatedTarget)) settings.open=false;
        });
      }
      window.Harvest.bind(app,vm,{esc,icon,speak:actions.speak});
      if(app.querySelector("[data-recall]")){
        const run=window.GradedVocab.current(vm.profile,vm.studyLang);
        const early=run.phase==="teach";
        const ids=window.Harvest.practiceIds(vm.profile,vm.studyLang,run);
        window.RecallPlay.bind(app,vm,{esc,icon,speak:actions.speak,playPictureWord:actions.playPictureWord,stopYoungAudio:actions.stopYoungAudio,ids,early,round:run,refresh:actions.refreshGraded,
          child:vm.studyLang==="ko" && window.GradedVocab.levelFor(vm.profile,"ko")===0,
          next:app.querySelector(early?"[data-graded=next]":".graded-exits [data-graded=start]")});
      }
    }
    if(view==="basics") {
      app.querySelector(".page-basics").addEventListener("click",event=>{
        const jump=event.target.closest("[data-basics-jump]");
        if(!jump) return;
        const title=app.querySelector(jump.dataset.basicsJump==="reading"?"foundation-reading h2":".letter-table h2");
        title.focus({preventScroll:true});
        title.scrollIntoView({block:"start",behavior:"instant"});
      });
    }
    app.querySelectorAll("study-letters,foundation-reading").forEach(activity=>{
      activity.showCorrections=(panel,items)=>{
        if(!items.length) return;
        const local=window.createCorrectionSheet({esc,icon,speak:actions.speak,lang:vm.studyLang});
        panel.insertAdjacentHTML("beforeend",local.sheet(items));
        local.bind(panel);
      };
    });
    // Native details queues its toggle event. Position an opened answer on
    // the open attribute change so the first frame is tappable above the bar.
    const help=view==="lobby" && app.querySelector(".lobby-help");
    if(help){
      const observer=new MutationObserver(changes=>{
        if(!help.isConnected || !help.open)return;
        for(const {target:panel} of changes){
          if(!panel.open)continue;
          const box=panel.getBoundingClientRect();
          const bottom=(panel===help?help.querySelector(".guide-start"):panel).getBoundingClientRect().bottom;
          const nav=app.querySelector(".desk-links");
          const limit=nav && getComputedStyle(nav).position==="fixed" ? nav.getBoundingClientRect().top : innerHeight;
          if(box.top<0 || bottom>limit-4){
            const shift=box.top>=0 && panel!==help?Math.min(box.top-4,bottom-limit+8):box.top;
            window.scrollBy({top:shift,behavior:"instant"});
          }
        }
      });
      observer.observe(help,{subtree:true,attributes:true,attributeFilter:["open"]});
    }
    const reveal=app.querySelector(".trip-reveal");
    if(view==="trip" && reveal) reveal.ontoggle=()=>{
      if(reveal.open && reveal.isConnected) reveal.scrollIntoView({block:"nearest"});
    };
    if (paperClock !== null) { clearInterval(paperClock); paperClock = null; }
    const clock = app.querySelector(".paper-clock");
    if (clock && vm.run?.paper) {
      const tick = () => {
        const seconds = Math.max(0, Math.ceil((vm.run.deadline - Date.now()) / 1000));
        clock.textContent = "남은 시간 " + Math.floor(seconds/60) + ":" + String(seconds%60).padStart(2,"0");
        if (!seconds) actions.expirePaper(vm.run.id);
      };
      paperClock = setInterval(tick, 500);
      tick();
    }
    const pageName = ({marked:"다시 볼 단어",flash:"단어 카드",trip:"오늘의 말하기 여행",graded:"단계별 어휘",quiz:"오늘의 학습",settings:"내 설정",account:"내 계정",kanji:"한자 어휘 읽기",picturecards:"그림 한 판",
      papers:"고급 실전 세트",result:"학습 결과",pictures:"그림 낱말 놀이",basics:"기초부터 배우기"})[view]
      || navigation.find(x => x[0] === view)?.[2];
    document.title = pageName && view !== "home" ? pageName + " · 열매스터디" : "열매스터디";
    if((view==="home" || view==="basics") && studyLanguage(vm)==="ja"){
      window.hangulAudio.bindSeries(app);
    }
    if (app.querySelector('audio[title$="elevenlabs.io"]')) document.title += " · elevenlabs.io";
    // A picker changes immediately, while a profile write may still be waiting
    // on another tab. Don't offer the previous round's buttons in that gap.
    async function changeStudyLevel(picker,value) {
      if(!picker || picker.disabled)return;
      const id=picker.id, desk=id!=="graded-level";
      const panel=desk?picker.form:app.querySelector(".graded-panel");
      const controls=desk?"#trial-round button":"button[data-graded], [data-more-words], #graded-answer button, #graded-input";
      const links=desk?panel?.querySelectorAll("a") || []:[];
      picker.disabled=true;
      panel?.setAttribute("aria-busy","true");
      for(const control of app.querySelectorAll(controls))control.disabled=true;
      for(const link of links)link.inert=true;
      const timer=setTimeout(()=>{
        if(!picker.isConnected)return;
        const status=document.createElement("span");
        status.setAttribute("role","status");
        status.textContent="단계를 바꾸고 있어요…";
        (desk?panel:picker).after(status);
      },300);
      try {
        if(desk)await actions.deskLevel(Number(value),id==="flash-level");
        else await actions.gradedAction("level",value);
      } finally {
        clearTimeout(timer);
        // A rejected action has no new render. Restore the saved selection
        // only if the user is still on this exact screen.
        if(picker.isConnected)render(view,vm,actions);
        if(desk)app.querySelector("#"+id)?.focus({preventScroll:true});
      }
    }
    app.onclick = function (event) {
      const listen=event.target.closest("[data-listen-start]");
      if(listen && ["lobby","review","graded","records"].includes(view))
        return window.Listening.open(listen,vm,actions,{icon,esc,levelOptions:view==="lobby"?levelOptions:null,
          startPictures(model,automatic){
            actions.go("picturecards");
            if(model.riddleCount && !model.returning)
              notebook.journey.startRiddle(app,model,actions,automatic);
          }});
      const postcard=event.target.closest("[data-postcard],[data-post-review]");
      if(postcard && ["lobby","review","records"].includes(view)) return window.Postcards.open(postcard,vm,actions,{icon,esc});
      const dailySound=event.target.closest("[data-daily-sound]");
      if(dailySound && ["lobby","review","records"].includes(view) && window.SoundPairs.forLanguage(vm.studyLang))
        return window.SoundGuide.open(app,dailySound,actions,{icon,esc},vm.profile);
      const ipa=event.target.closest("[data-ipa-word]");
      if(ipa && app.contains(ipa))return window.SoundGuide.open(app,ipa,actions,{icon,esc});
      if (event.target.closest(".skip-link")) {
        event.preventDefault();
        document.getElementById("main").focus();
        return;
      }
      const el = event.target.closest(
        "[data-trip],[data-graded],[data-picture-choice],[data-picture-direction],[data-course-begin],[data-course-jump],[data-reading-stage],[data-reading-level-start],[data-production],[data-paper],[data-enter-language],[data-start-path],[data-finish-letters],[data-recording],[data-lab],[data-branch],[data-skill],[data-scenario],[data-exam-path],[data-go],[data-action],[data-course],[data-begin-answer],[data-answer],[data-lang],[data-unknown],[data-open-words],[data-lookup]",
      );
      if (!el || !app.contains(el)) return;
      if (el.hasAttribute("data-trip")) {
        const op = el.dataset.trip;
        const code = {ko:"ko-KR",en:"en-US",ja:"ja-JP"}[vm.studyLang];
        if (op === "say") {
          actions.speak(el.dataset.voice,code,Number(el.dataset.rate));
          return;
        }
        const token = el.closest(".trip").dataset.turn;
        const value = op === "begin" ? app.querySelector("#trip-choice").value : el.dataset.value;
        actions.tripAction(vm.studyLang,token,op,Number(value)).then(()=>{
          const page = app.querySelector(".trip");
          if (!page || page.dataset.turn === token) return;
          if (op === "pick") actions.speak(el.dataset.voice,code);
          const focus = page.querySelector(op === "pick" ? '[data-trip="pair"]:enabled' :
            op === "pair" ? '[data-trip="pick"]:enabled' : op === "answer" ? '[data-trip="next"]' : 'h1');
          const target = focus || page.querySelector("h1");
          if (target.tagName === "H1") target.tabIndex = -1;
          target.focus({preventScroll:true});
          if (target.tagName === "H1") page.scrollIntoView({block:"start"});
          else target.scrollIntoView({block:"nearest"});
        });
      } else if (el.hasAttribute("data-graded")) {
        const op=el.dataset.graded;
        if(op==="level") changeStudyLevel(app.querySelector("#graded-level"),el.dataset.value);
        else if(op==="due") actions.openGradedDue();
        else if(op==="writing") {
          const write=el.dataset.value==="true";
          actions.gradedAction(op,el.dataset.value).then(()=>{
            app.querySelector(write?"#graded-input":".graded-options button")?.focus();
          });
        }
        else if(op==="retry") {window.GradedVocab.retry(vm.studyLang);actions.refreshGraded();}
        else if(["sound","example","syllable","split","recap-sound"].includes(op)) actions.gradedSound(op,el.dataset.value,el);
        else actions.gradedAction(op,el.dataset.value);
      } else if (el.hasAttribute("data-picture-choice")) {
        actions.pictureChoice(Number(el.dataset.pictureChoice));
      } else if (el.hasAttribute("data-picture-direction")) {
        actions.pictureDirection(el.dataset.pictureDirection);
      } else if (el.hasAttribute("data-course-begin")) {
        actions.startPath(el.dataset.courseBegin,Number(el.dataset.level),"lesson",true);
      } else if (el.hasAttribute("data-course-jump")) {
        const target=Array.from(app.querySelectorAll("[data-course-id]")).find(row=>row.dataset.courseId===el.dataset.courseJump);
        if (target) {target.open=true;target.querySelector("summary")?.focus({preventScroll:true});target.scrollIntoView({block:"start",behavior:"instant"});}
      } else if (el.hasAttribute("data-reading-stage")) {
        readingStage=Number(el.dataset.readingStage);
        render(view,vm,actions);
        app.querySelector(`[data-reading-stage="${readingStage}"]`)?.focus({preventScroll:true});
      } else if (el.hasAttribute("data-reading-level-start")) {
        actions.startReading(Number(el.dataset.readingLevelStart));
      } else if (el.hasAttribute("data-production")) {
        actions.startProduction(el.dataset.production);
      } else if (el.hasAttribute("data-paper")) {
        actions.startPaper(el.dataset.owner, Number(el.dataset.tier), el.dataset.paper);
      } else if (el.hasAttribute("data-enter-language")) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if(el.dataset.entryView==="courses") examPathLanguage=el.dataset.enterLanguage;
        actions.enterLanguage(el.dataset.enterLanguage,el.dataset.entryView);
      } else if (el.hasAttribute("data-start-path")) {
        const select=app.querySelector(`[data-path-level="${el.dataset.startPath}"]`);
        if (el.dataset.pathMode === "graded") actions.openGraded(Number(select.value));
        else if (el.dataset.pathMode === "words") actions.openWords("ja",Number(select.value));
        else actions.startPath(el.dataset.startPath,Number(select.value),el.dataset.pathMode || "lesson",true);
      } else if (el.hasAttribute("data-finish-letters")) {
        const box=el.closest("study-letters"); actions.finishLetters(box.deckIndex,box.groupIndex);
      } else if (el.hasAttribute("data-recording")) {
        actions.startRecording(el.dataset.recording);
      } else if (el.hasAttribute("data-lab")) {
        actions.startReadingLab(el.dataset.lab,Number(el.dataset.tier));
      } else if (el.hasAttribute("data-branch")) {
        actions.chooseBranch(vm.question.id, Number(el.dataset.branch));
      } else if (el.hasAttribute("data-skill")) {
        actions.startSkill(el.dataset.owner,Number(el.dataset.tier),el.dataset.skill);
      } else if (el.hasAttribute("data-scenario")) {
        actions.startScenario(el.dataset.scenario);
      } else if (el.hasAttribute("data-exam-path")) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        examPathLanguage=studyLanguage(vm);
        actions.go("courses");
      } else if (el.hasAttribute("data-go")) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        actions.go(el.dataset.go);
      } else if (el.hasAttribute("data-lookup")) {
        actions.openWordCard(el.dataset.lookup);
      } else if (el.hasAttribute("data-open-words")) {
        actions.openWords(el.dataset.openWords,el.hasAttribute("data-word-tier") ? Number(el.dataset.wordTier) : undefined);
      } else if (el.hasAttribute("data-lang")) {
        if (el.dataset.lang !== studyLanguage(vm)) {focusLanguage=el.dataset.lang;actions.switchLanguage(el.dataset.lang);}
      } else if (el.hasAttribute("data-unknown")) actions.answerWord("",el.dataset.unknown);
      else if (el.hasAttribute("data-begin-answer"))
        actions.beginAnswer(Number(el.dataset.beginAnswer));
      else if (el.hasAttribute("data-course"))
        actions.select(el.dataset.course, Number(el.dataset.level));
      else if (el.hasAttribute("data-answer"))
        actions.answer(Number(el.dataset.answer));
      else {
        const act = el.dataset.action;
        if (act === "speakPictureCard") return actions.speakPictureCard(el);
        if (act === "readKana") return actions.readKana(el);
        if (act === "hearExample") return actions.hearExample(el);
        if (act === "studyExample") {
          actions.visitNotebook("preview");
          return;
        }
        if (act === "wardrobe") return window.Wardrobe.open(el,vm,actions,{icon,esc});
        if (act === "studyOptions") {
          const dialog=app.querySelector(".plan-dialog");
          dialog.querySelector("[data-options-close]").onclick=()=>dialog.close();
          dialog.showModal();
          return;
        }
        if (act === "nextFlash") {
          advanceFlash=true;
          actions.go("flash");
          return;
        }
        if (act==="still"){
          still=!still;
          try { localStorage.setItem("yeolmae-still",still?"yes":"no"); } catch {}
          applyMotion();
          el.setAttribute("aria-checked",String(still));
          return;
        }
        if (act === "theme") {
          dark = !dark;
          try {
            localStorage.setItem("malssi-theme", dark ? "dark" : "light");
          } catch (_) {}
          applyTheme();
          render(view, vm, actions);
          document
            .querySelector("[data-action=theme]")
            .focus({ preventScroll: true });
        } else if (act === "coverModel") {
          const sample=document.getElementById("sample-response");
          sample.hidden=!sample.hidden;
          if (sample.hidden) window.speechSynthesis?.cancel();
          el.setAttribute("aria-expanded",String(!sample.hidden));
          el.textContent=sample.hidden?"예시 다시 보기":"예시 가리고 말하기";
        } else if (act === "retryOffline") {
          window.StudyOffline?.retry();
        } else if (act === "installApp") {
          el.disabled=true;
          el.textContent="설치 확인 중…";
          Promise.resolve(window.MalssiInstall?.prompt()).catch(()=>{}).finally(()=>{
            if (el.isConnected) {el.disabled=false;el.innerHTML=icon("download")+"앱 설치";}
            refreshDevicePanels();
          });
        } else if (act === "start") actions.start("lesson",true);
        else if (act === "review") actions.start("review");
        else if (act === "exam") actions.start("exam");
        else if (act === "self-yes") actions.self(true);
        else if (act === "self-no") actions.self(false);
        else if (act === "export") {
          const started = actions.exportData();
          const status = el.closest(".temporary-progress,.settings-backup")?.querySelector('[role="status"]');
          if (status) status.textContent = started
            ? "다운로드 목록에서 진도 파일을 확인하세요."
            : "저장 실패. 창을 닫지 말고 다시 시도해 주세요.";
        }
        else if (act === "finishPictures") {
          const game = el.closest("picture-words");
          if (game?.finished) actions.finishPictures(game.round.map(word => word.id));
        }

        else if (act === "letterSound") {
          actions.stopYoungAudio();
          if(window.hangulAudio.play(el,studyLanguage(vm))) return;
          const audio=el.hasAttribute("data-foundation-audio") && app.querySelector(".foundation-audio audio");
          if (audio) {
            audio.currentTime=0;
            audio.play().catch(()=>{ audio.focus(); });
          } else actions.speak(el.dataset.sound,({ja:"ja-JP",ko:"ko-KR",en:"en-US"})[studyLanguage(vm)]);
        }
        else if (act === "previewSpeak") actions.speak(vm.preview.audio,vm.course.lang);
        else if (act === "pronounce") actions.speak(vm.question.pronunciation);
        else if (act === "modelSpeak") actions.speak(vm.question.model,vm.course.lang);
        else if (act === "speak" || act === "speakSlow")
          actions.speak(vm.question.audio || vm.question.model || vm.question.prompt,vm.course.lang,act==="speakSlow"?0.72:undefined);
        else if (typeof actions[act] === "function") actions[act]();
      }
    };
    app.onkeydown = function (event) {
      const tab=event.target.closest("[data-reading-stage]");
      if (!tab || !["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
      const count=vm.readingLessons?.length || 0;
      if (!count) return;
      event.preventDefault();
      const current=Number(tab.dataset.readingStage);
      readingStage=event.key==="Home"?0:event.key==="End"?count-1:(current+(event.key==="ArrowRight"?1:-1)+count)%count;
      render(view,vm,actions);
      app.querySelector(`[data-reading-stage="${readingStage}"]`)?.focus({preventScroll:true});
    };
    app.oninput = function (event) {
      if(draftKey && event.target.id==="graded-input") actions.gradedDraft(event.target.value);
      if (event.target.id === "word-input") {
        actions.wordDraft(event.target.value);
      }
      if (event.target.id === "word-search") {
        const query = event.target.value.trim();
        const list = app.querySelector(".lookup-items");
        for (const el of list.children) el.hidden = !el.textContent.includes(query);
        app.querySelector(".lookup-none").hidden = !!list.querySelector("button:not([hidden])");
      }
      if (event.target.id === "response-draft" && actions.draft)
        actions.draft(event.target.value);
    };
    app.onchange = function (event) {
      if (event.target.id === "import-data" && event.target.files[0])
        actions.importData(event.target.files[0]);
      if (event.target.id === "trip-choice")
        app.querySelector("#trip-goal").textContent = window.tripScenes[event.target.value].goal;
      if(["desk-level","flash-level","graded-level"].includes(event.target.id))
        changeStudyLevel(event.target,event.target.value);
      if (event.target.id === "practice-days")
        actions.gradedAction("frequency",event.target.value).then(()=>{
          const goal=app.querySelector(".practice-goal");
          if(goal) {
            goal.open=true;
            const options=goal.closest(".round-settings");
            if(options) options.open=true;
          }
          app.querySelector("#practice-days")?.focus({preventScroll:true});
        });
      if (event.target.id === "word-level")
        actions.wordFilter(event.target.dataset.langCode, Number(event.target.value));
    };
    app.onsubmit = function (event) {
      if(event.target.id==="study-options") {
        event.preventDefault();
        const data=new FormData(event.target);
        event.target.closest("dialog").close();
        actions.studyPlan(vm.studyLang,Number(data.get("days")),data.get("first")).then(()=>{
          window.scrollTo({top:0,behavior:"instant"});
          app.querySelector("#trial-round .primary")?.focus({preventScroll:true});
        });
        return;
      }
      if (event.target.id === "trial-round") {
        event.preventDefault();
        const start = event.target.querySelector("button[type=submit]");
        if(!start || start.disabled) return;
        const label=start.querySelector("span"), original=label.textContent;
        start.disabled=true;
        // Avoid a flash on cached rounds but acknowledge a slow first download.
        const pending=setTimeout(()=>{if(start.isConnected) label.textContent="단어장을 열고 있어요…";},300);
        actions.startGuestRound(vm.studyLang).then(extra=>{
          if(extra && start.isConnected && !moreWords(start))render(view,vm,actions);
        }).finally(() => {
          clearTimeout(pending);
          if(start.isConnected) {
            label.textContent=original;
            start.disabled=false;
          }
        });
        return;
      }
      if (event.target.id === "graded-answer") {
        event.preventDefault();
        const answer=event.target.elements.answer.value.trim();
        if(answer) actions.gradedAction("type",answer);
        return;
      }
      if (event.target.id === "word-answer") {
        event.preventDefault();
        const value = event.target.elements.answer.value.trim();
        if (value) actions.answerWord(value, event.target.dataset.id);
        return;
      }
      if (event.target.id === "type-answer") {
        event.preventDefault();
        actions.type(event.target.elements.namedItem("response-draft").value);
        return;
      }
    };
    if (changed) {
      window.scrollTo({ top: 0, behavior: "instant" });
      const feedback = view==="quiz" && vm.run?.grade && app.querySelector(".answer-feedback");
      if (feedback) {feedback.focus({preventScroll:true});feedback.scrollIntoView({block:"start",behavior:"instant"});}
      else document.getElementById("main").focus({ preventScroll: true });
    } else if (view === "words") {
      notebook.focusExercise(app);
    } else if (view === "quiz" && (position !== lastPosition || previousFeedbackFocus)) {
      const target = app.querySelector(
        vm.run && vm.run.grade ? ".answer-feedback" : ".question-card h1",
      );
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        if (vm.run?.grade) target.scrollIntoView({block:"start",behavior:"instant"});
      }
    } else window.scrollTo({ top: oldScroll, behavior: "instant" });
    if (examPathLanguage && view==="courses" && examPathLanguage===studyLanguage(vm)) {
      const groups=Array.from(app.querySelectorAll(".course-section"));
      for (const group of groups) group.open=group.hasAttribute("data-exam-course");
      const target=app.querySelector("[data-exam-course]>summary");
      if (target) {target.focus({preventScroll:true});target.scrollIntoView({block:"start",behavior:"instant"});}
      examPathLanguage="";
    } else if (view==="courses" && previousExamFocus) {
      for (const group of app.querySelectorAll("[data-exam-course]")) group.open=expandedExams.includes(group.dataset.examCourse);
      const target=Array.from(app.querySelectorAll("[data-exam-course]>summary")).find(e=>e.parentElement.dataset.examCourse===previousExamFocus);
      target?.focus({preventScroll:true});
    }
    if (view==="quiz" && previousBranch!=="" && vm.question?.branchIndex===Number(previousBranch)) {
      app.querySelector(`[data-branch="${Number(previousBranch)}"]`)?.focus({preventScroll:true});
    }
    const picturePosition=view==="picturecards"?JSON.stringify([vm.studyLang,vm.pictureCards?.round?.seed,vm.pictureCards?.round?.position,vm.pictureCards?.round?.phase]):"";
    if (view==="picturecards" && picturePosition!==lastPicturePosition) {
      const phase=vm.pictureCards?.round?.phase;
      const target=app.querySelector(({feedback:".picture-card-feedback",question:".picture-card-question h2",teach:".picture-study .picture-noun",done:".picture-round-result h2"})[phase] || ".picture-round h1");
      if (target) {
        if(target.tagName!=="BUTTON")target.tabIndex=-1;
        target.focus({preventScroll:true});
        if(!changed && !restoreLanguageFocus)window.scrollTo({top:0,behavior:"instant"});
      }
    }
    lastPicturePosition=picturePosition;
    if(view==="graded" && !changed && !restoreLanguageFocus) {
      const target=app.querySelector(keepInputFocus?"#graded-input":"[data-graded-focus]");
      target?.focus({preventScroll:true});
      if(target && (target.getBoundingClientRect().top<(app.querySelector(".masthead")?.getBoundingClientRect().bottom || 0) || target.getBoundingClientRect().top>window.innerHeight-90))
        target.scrollIntoView({block:"center",behavior:"instant"});
    }
    if (restoreLanguageFocus && restoreLanguageFocus===studyLanguage(vm)) {
      (app.querySelector(".round-settings>summary") || app.querySelector(`[data-lang="${restoreLanguageFocus}"]`))?.focus({preventScroll:true});
      focusLanguage="";
    }
    lastView = view;
    lastPosition = position;
    scheduleStudyInput();
  }
  window.MalssiUI = { render, showLobbyReview, showTemporaryProgress };
})();
