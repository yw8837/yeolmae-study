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
    settings: '<circle cx="12" cy="12" r="3"/><path d="M9 3h6l.6 2.1 1.8 1 2.1-.1 2 3.5L20 11v2l1.5 1.5-2 3.5-2.1-.1-1.8 1L15 21H9l-.6-2.1-1.8-1-2.1.1-2-3.5L4 13v-2L2.5 9.5l2-3.5 2.1.1 1.8-1L9 3Z"/>',
    pencil: '<path d="M4 20l4.5-1 11-11a2 2 0 0 0-3.5-3.5l-11 11L4 20zM14 6.5l3.5 3.5"/>',
    leaf: '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 21c.5 -4.5 2.5 -8 7 -10" /><path d="M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3z" />',
    home: '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l-2 0l9 -9l9 9l-2 0" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7" /><path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6" />',
    book: '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0" /><path d="M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0" /><path d="M3 6l0 13" /><path d="M12 6l0 13" /><path d="M21 6l0 13" />',
    repeat:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 12v-3a3 3 0 0 1 3 -3h13m-3 -3l3 3l-3 3" /><path d="M20 12v3a3 3 0 0 1 -3 3h-13m3 3l-3 -3l3 -3" />',
    chart:
      '<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M4 20h14" />',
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
  const go = (text, view, cls = "text-link") =>
    `<a class="${cls}" href="#${view}" data-go="${view}">${text}</a>`;
  const notebook = window.wordViews({esc, icon, button, go, number});
  const navigation = [["home","home","학습"],["words","pencil","단어장"],["courses","book","과정"],["review","repeat","복습"],["records","chart","기록"]];
  let paperClock = null;
  let lastView="", lastPosition="", focusLanguage="", examPathLanguage="";
  let readingStage=0;
  const courseLanguage = course => /^ko(?:-|$)/i.test(course?.lang || "") || /^(korean|topik)$/.test(course?.id || "") ? "ko" : /^ja(?:-|$)/i.test(course?.lang || "") || /^(japanese|jlpt)$/.test(course?.id || "") ? "ja" : "en";
  const studyLanguage = vm => vm.studyLang === "ko" ? "ko" : vm.studyLang === "ja" ? "ja" : vm.studyLang === "en" ? "en" : courseLanguage(vm.course);
  const languageName = vm => studyLanguage(vm) === "ko" ? "한국어" : studyLanguage(vm) === "ja" ? "일본어" : "영어";
  const currentCourses = vm => vm.courses.map((course,index)=>({course,index})).filter(({course})=>courseLanguage(course)===studyLanguage(vm));
  function languageControl(vm) {
    const lang=studyLanguage(vm);
    return `<div class="study-languages" role="group" aria-label="학습 언어">${[["ko","가","한국어"],["en","Aa","영어"],["ja","あ","일본어"]].map(([id,glyph,name])=>`<button type="button" data-lang="${id}" aria-pressed="${lang===id}"><span class="language-glyph" aria-hidden="true">${glyph}</span><span>${name}</span></button>`).join("")}</div>`;
  }
  const bilingual = (vm, korean, english) => vm.course.id === "topik" ? `${english} · ${korean}` : korean;
  const examAvailable = (vm) => /toeic|toefl|jlpt|topik/i.test(vm.course.id);
  let dark = false;
  try {
    dark =
      localStorage.getItem("malssi-theme") === "dark" ||
      (!localStorage.getItem("malssi-theme") &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
  } catch (_) {}
  function applyTheme() {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    let meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#14251f" : "#f7f7f0";
  }
  applyTheme();

  function shell(view, vm, content) {
    const active = ["quiz","result"].includes(view) ? "home" : view;
    const nav = navigation.map(([id,glyph,label])=>`<a href="#${id}" data-go="${id}" class="nav-link" ${id===active?'aria-current="page"':''}>${icon(glyph)}<span>${bilingual(vm,label,({home:"Learn",words:"Words",courses:"Courses",review:"Review",records:"Progress"})[id])}</span></a>`).join("");
    const settings = `<a class="settings-link" href="#settings" data-go="settings" ${view==="settings"?'aria-current="page"':''}>${icon("settings")}<span>내 설정</span></a>`;
    if (["lobby","pictures","account"].includes(view)) {
      const account = view === "lobby" && location.protocol !== "file:"
        ? go("<study-account-label>로그인</study-account-label>","account","lobby-login") : "";
      return `<a class="skip-link" href="#main">본문으로 건너뛰기</a>
        <header class="lobby-mast"><div><a class="wordmark" href="#lobby" data-go="lobby">${icon("leaf")}열매스터디</a>
        <nav aria-label="개인 메뉴">${account}${button(icon(dark?"sun":"moon"),"theme","icon-button",`aria-label="${dark?"밝은":"어두운"} 화면으로 전환"`)}${settings}</nav></div></header>
        <main id="main" class="lobby page-${view}" tabindex="-1">${content}</main>
        <div role="status" aria-live="polite" class="notice">${esc(vm.notice||"")}</div>`;
    }
    return `<a class="skip-link" href="#main">본문으로 건너뛰기</a><header class="masthead"><div class="mast-inner"><a class="wordmark" href="#lobby" data-go="lobby">${icon("leaf")}열매스터디</a><nav class="desktop-nav" aria-label="주 메뉴">${nav}</nav>${languageControl(vm)}<a class="learn-korean-link" href="?lang=ko#home" lang="en">Learn Korean / TOPIK</a><div class="mast-tools">${button(icon(dark?"sun":"moon"),"theme","icon-button",`aria-label="${dark?"밝은":"어두운"} 화면으로 전환"`)}${settings}</div></div></header><main id="main" tabindex="-1" class="page page-${view} page-lang-${studyLanguage(vm)} ${view==="quiz" && isMorning(vm.question?.prompt) && vm.run?.mode==="lesson" ? "page-illustrated" : ""}">${content}</main><nav class="mobile-nav" aria-label="모바일 주 메뉴">${nav}</nav><div role="status" aria-live="polite" class="notice">${esc(vm.notice||"")}</div>`;
  }
  function heading(main,aside="") {
    return `<div class="page-heading"><h1>${esc(main)}</h1>${aside}</div>`;
  }
  const isMorning = prompt => prompt === "아침에 만난 사람에게 하는 인사는?";
  const morning = '<figure class="morning"><img src="morning.webp" width="920" height="613" alt="해가 뜰 때 대문 앞에서 손을 흔드는 두 이웃"></figure>';
  const kanaQuestion = prompt => /^(히라가나|가타카나) ([^\s]+?)(에 해당하는 소리는\?|와 같은 소리의 히라가나는\?)$/.exec(prompt || "");
  const questionTitle = prompt => {
    const kana=kanaQuestion(prompt);
    if (kana) return `<span class="kana-question-label">${esc(kana[1])}</span><span class="kana-question-glyph" lang="ja">${esc(kana[2])}</span><span class="kana-question-instruction">${kana[1]==="히라가나"?"어떤 소리일까요?":"같은 소리의 히라가나는?"}</span>`;
    return isMorning(prompt) ? "아침에 만난 이웃에게<br> 뭐라고 인사할까요?" : esc(prompt);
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
    const groups=sets.flatMap((d,i)=>d.groups.map((g,j)=>({deck:i,group:j,name:d.name+" · "+g.name})));
    const completed=vm.profile.foundation?.[lang] || [];
    return {lang,example:window.foundationExamples[lang],next:groups.find(g=>!completed.includes(g.deck+"-"+g.group)) || groups[0],done:completed.length,total:groups.length};
  }
  function pictureGame(vm) {
    const lastSeen = new Map((vm.profile.wordMemory?.records || []).map(r => [r.id, r.lastAt]));
    const order = window.MALSSI_WORDS.filter(w => w.lang === "ko" && w.level === 0)
      .sort((a,b) => (lastSeen.get(a.id) || 0) - (lastSeen.get(b.id) || 0)).map(w => w.id);
    return `<picture-words data-order="${esc(order.join(","))}"></picture-words>`;
  }
  function picturePage(vm) {
    return `<div class="picture-room">${go("← 처음으로","lobby","course-change")}${pictureGame(vm)}</div>`;
  }
  function basics(vm) {
    const {lang,next}=foundation(vm);
    const pictures = lang === "ko" ? `<details class="picture-lesson"><summary>듣고 그림 찾기 · 낱말 3개</summary>${pictureGame(vm)}</details>` : "";
    return go("← 오늘의 학습","home","course-change")+heading("글자와 소리 익히기")+
      `<p class="lesson-directions">글자를 눌러 듣고 따라 읽으세요. 익숙해지면 글자표를 가리고 기억해 보세요.</p>${pictures}<foundation-reading data-code="${lang}"></foundation-reading><study-letters data-code="${lang}" data-deck="${next.deck}" data-group="${next.group}"></study-letters>`;
  }
  const foundationAudioSource = lang => window.portableAudio?.["foundation-"+lang] || window.foundationAudio?.[lang] || "audio/foundation-"+lang+".mp3";
  function learnerPaths(vm) {
    const lang=studyLanguage(vm), korean=lang==="ko";
    const routes=currentCourses(vm).filter(({course})=>course.id!=="vocab");
    if (korean) routes.sort((a,b)=>(b.course.id==="topik")-(a.course.id==="topik"));
    return `<section class="learner-paths" aria-labelledby="path-heading"><div class="workbook-line"><h2 id="path-heading">${korean?"Learn Korean / TOPIK · 한국어 학습":"내 수준에서 바로 시작"}</h2>${go(korean?"All courses · 전체 과정":"전체 과정","courses","course-change")}</div><p>${korean?"Choose a level and start now. Start at any level. Each TOPIK lesson includes English guidance.":"이미 글자를 안다면 원하는 단계에서 시작하세요. 중급·고급과 시험 연습도 바로 열 수 있어요."}</p><div class="pathway-grid">${routes.map(({course})=>`<article class="pathway-card" data-pathway="${esc(course.id)}"><h3>${esc(course.name)}</h3><label for="path-${esc(course.id)}">${korean?"Choose your level · 단계 선택":"단계 선택"}</label><select id="path-${esc(course.id)}" data-path-level="${esc(course.id)}">${course.levels.map((level,index)=>`<option value="${index}" ${course.id===vm.course.id && index===vm.profile.levelIndex?"selected":""}>${esc(title(level))}</option>`).join("")}</select><div class="pathway-actions"><button type="button" class="button secondary" data-start-path="${esc(course.id)}">${korean?"Start practice · 바로 연습":"바로 연습"} ${icon("arrow")}</button>${/toeic|toefl|jlpt|topik/.test(course.id)?`<button type="button" class="text-link" data-start-path="${esc(course.id)}" data-path-mode="exam">${korean?"Exam practice · 실전 연습":"실전 연습"}</button>`:""}${course.id==="jlpt"?'<button type="button" class="text-link" data-start-path="jlpt" data-path-mode="words">이 급수의 연습 어휘</button>':""}</div></article>`).join("")}</div></section>`;
  }
  function lobby(vm) {
    const subjects = [
      ["ko","가","한글","그림 낱말과 자모부터 국어 독해까지"],
      ["en","Aa","영어","첫 단어부터 일상 회화와 시험 영어까지"],
      ["ja","あ","일본어","가나부터 일상 회화와 JLPT까지"]
    ];
    const shelves = subjects.map(([lang,glyph,name,scope]) => `<a class="subject-row subject-${lang}" href="?lang=${lang}#home" data-enter-language="${lang}">
      <span class="subject-glyph" aria-hidden="true">${glyph}</span><span><strong>${name}</strong><small>${scope}</small></span>${icon("arrow")}</a>${lang==="ko"?'<a class="picture-entry" href="?lang=ko#pictures" data-enter-language="ko" data-entry-view="pictures"><span aria-hidden="true">🦋</span> 그림 낱말 놀이</a>':""}`).join("");
    const resume = vm.run ? button(`${icon("book")} ${esc(vm.course.name)} · ${vm.run.grade?"해설 이어 보기":"이어서 풀기"} ${icon("arrow")}`,"resume","button primary lobby-resume") : "";
    return `<section class="study-entry" aria-labelledby="lobby-title">
      <div class="entry-copy"><h1 id="lobby-title">오늘은 어떤 언어를<br>배울까요?</h1>${resume}
      <nav class="subject-shelf" aria-label="언어별 공부방">${shelves}</nav>
      </div>
      <figure class="entry-still"><img src="study-desk.webp" alt="" width="960" height="1200" fetchpriority="high"></figure></section>
      <div class="lobby-bottom">${growingSeed(vm)}<nav aria-label="내 공부">${go(icon("pencil")+" 단어장","words")}${go(icon("repeat")+" 복습","review")}${go("학습 기록","records")}</nav></div>
      <details class="lobby-help"><summary>처음 쓰시나요? 이용 방법</summary><dl>
      <dt>아이가 글자를 아직 모를 때</dt><dd>나비가 있는 ‘그림 낱말 놀이’를 열고 스피커를 누르세요. 들은 낱말과 같은 그림을 고르면 돼요.</dd>
      <dt>글자부터 배울 때</dt><dd>언어를 고르고 ‘기초부터 배우기’를 누르세요. 예시를 듣고 글자 한 묶음씩 따라 해 보세요.</dd>
      <dt>시험을 준비할 때</dt><dd>공부할 언어에서 ‘내 수준에서 시작’을 누르고 과정과 단계를 고르세요. 일본어는 JLPT 급수를 고른 뒤 그 급수의 어휘나 실전 연습을 열 수 있어요.</dd>
      </dl></details>`;
  }
  function home(vm) {
    const {lang,example,next,done,total}=foundation(vm);
    const clips=(window.studyRecordings || []).filter(r=>vm.courses.some(c=>c.id===r.owner && courseLanguage(c)===lang));
    const paths=lang==="ko"?`<a class="home-path" href="#courses" data-exam-path>TOPIK · 시험 연습 ${icon("arrow")}</a>`:`<a class="home-path" href="#courses" data-exam-path>시험 연습 ${icon("arrow")}</a>${button("회화 연습","openConversation","home-path")}`;
    const cover = `<section class="foundation-cover"><div class="type-specimen"><strong lang="${lang}">${example.glyph}</strong><span lang="${lang}">${example.detail}</span><button type="button" data-action="letterSound" data-foundation-audio="${lang}" data-sound="${example.sound}" aria-label="${lang==="ko"?"Play Korean example · 한국어 예문 듣기":"예문 전체 듣기"}">${icon("sound")}</button></div><div class="foundation-intro"><small>${languageName(vm)} · 글자 기초</small><h1>${example.title}</h1><p>${example.example}</p>${go((done?"글자 이어 배우기":"기초부터 배우기")+" "+icon("arrow"),"basics","button primary")}<button type="button" class="button quiet" data-action="pickPath">${lang==="ko"?"Choose a level · 수준 선택":"내 수준에서 시작"}</button><div class="foundation-audio"><audio controls preload="metadata" src="${esc(foundationAudioSource(lang))}" aria-label="${lang==="ko"?"Korean example recording · 한국어 예문 녹음":"예문 전체 녹음"} · elevenlabs.io" title="예문 전체 녹음 · elevenlabs.io"></audio></div><p class="lesson-position">${next.name} · ${done}/${total}묶음 완료</p></div></section>`;
    const practice = `<section class="daily-practice"><div class="workbook-line"><h2>${esc(vm.course.name)}</h2>${go("과정 바꾸기","courses","course-change")}</div><div class="home-paths"><div class="resume-block" data-resume-question="${esc(vm.resumeQuestion?.id||"")}">${button(vm.run?(vm.run.grade?bilingual(vm,"해설 이어 보기","Resume explanation"):bilingual(vm,"이어서 풀기","Resume practice")):bilingual(vm,"단계 연습 시작","Start practice"),vm.run?"resume":"start","home-path")}</div>${go("단어 익히기","words","home-path")}${paths}</div></section>`;
    return `${vm.run ? practice + cover : cover + practice}${growingSeed(vm)}${learnerPaths(vm)}${go("고급 실전 세트 "+icon("arrow"),"papers","button secondary")}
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
  function courses(vm) {
    return (
      heading(bilingual(vm,"학습 과정","Courses")) + letterPractice(vm) +
      `<div class="course-list">${currentCourses(vm)
        .map(
          ({course,index:ci}) =>
            `<details class="course-section" data-course-id="${esc(course.id)}" ${/toeic|toefl|jlpt|topik/i.test(course.id)?`data-exam-course="${esc(course.id)}"`:""} ${course.id === vm.course.id ? "open" : ""}><summary class="course-heading"><div><h2>${esc(course.name)}</h2></div>${icon("chevron")}</summary><div class="level-list">${course.levels
              .map((level, li) => {
                const selected =
                  vm.course.id === course.id && vm.profile.levelIndex === li;
                const n = ((vm.mastery || [])[ci] || [])[li] || 0;
                return `<button type="button" class="level-row ${selected ? "selected" : ""}" data-course="${esc(course.id)}" data-level="${li}" aria-pressed="${selected}"><span class="level-marker">${n >= (level.items || []).length && n ? icon("check") : li + 1}</span><span class="level-copy"><strong>${esc(title(level))}</strong><small>${number((level.items || []).length)}문제 · 최근 정답 ${number(n)}개</small></span><span class="level-status">${selected ? "선택됨" : "선택하기"}</span>${icon("chevron")}</button>`;
              })
              .join("")}</div>${scenarioMenu(course,vm.profile.cards)}</details>`,
        )
        .join(
          "",
        )}</div><div class="course-bottom"><span>${esc(vm.course.name)} · ${esc(title(vm.level))}</span>${vm.run ? button(bilingual(vm,"저장한 학습 이어서","Resume saved practice") + " " + icon("arrow"), "resume") : button(bilingual(vm,"이 과정으로 학습","Start this course") + " " + icon("arrow"), "start")}${!vm.run && examAvailable(vm) ? button(bilingual(vm,"실전 연습","Exam practice"), "exam", "button secondary") : ""}</div>`
    );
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
    return heading("복습 노트") + action +
      (due.length?`<section class="review-group" data-review-group="due"><h2>오늘 복습 <span>${number(due.length)}개</span></h2><div class="review-list">${due.map(reviewCard).join("")}</div></section>`:`<p class="empty-message review-empty">${items.length?"오늘 복습할 문제가 없어요.":"복습할 문제가 없어요."}</p>`) +
      (scheduled.length?`<details class="review-scheduled" data-review-scheduled><summary><span>복습 예정 <small>${number(scheduled.length)}개</small></span>${icon("chevron")}</summary><div class="review-list">${scheduled.map(reviewCard).join("")}</div></details>`:"");
  }
  function growingSeed(vm) {
    const days = new Set(vm.profile.days).size;
    const stages = [[0,"씨앗"],[1,"새싹"],[4,"두 잎"],[10,"꽃봉오리"],[20,"열매"]];
    const index = stages.findLastIndex(([start]) => days >= start);
    const next = stages[index + 1];
    return `<section class="growing-seed" aria-label="내 열매의 성장">
      <span class="seed-portrait seed-stage-${index}" aria-hidden="true"><i class="seed-head"><i class="seed-leaf"></i><i class="seed-face"></i></i></span>
      <div><h2>내 열매 · ${stages[index][1]}</h2><p>${days ? "공부한 날 " + number(days) + "일" : "첫 공부를 마치면 싹이 나요."}${days && next ? " · " + number(next[0] - days) + "일 더 공부하면 " + next[1] : ""}</p></div></section>`;
  }
  function records(vm) {
    const max = Math.max(1, ...vm.week.map((d) => d.count));
    const rate = vm.stats.answered
      ? Math.round((vm.stats.correct / vm.stats.answered) * 100)
      : 0;
    return (
      heading("학습 기록") + growingSeed(vm) + notebook.summary(vm) +
      (vm.weakSkills?.length?`<details class="practice-menu" open><summary>${languageName(vm)} 시험에서 다시 풀 유형</summary><div class="practice-choices">${vm.weakSkills.map(g=>`<button class="practice-choice" type="button" data-skill="${esc(g.skill)}" data-owner="${esc(g.courseId)}" data-tier="${g.levelIndex}"><strong>${esc(g.skill)}</strong><small>${esc(g.courseName)} · ${esc(g.levelName)} · 다시 볼 문제 ${number(g.missed)}개${g.freshSets?` · 새 묶음 ${number(g.freshSets)}개`:""}</small></button>`).join("")}</div></details>`:"") +
      `<section class="overall-record"><h2 class="record-scope">전체 학습</h2><div class="record-stats">${[
        [vm.stats.sessions, "마친 학습", "회"],
        [vm.stats.answered, "푼 문제", "개"],
        [rate, "정답 비율", "%"],
        [vm.streak, "연속 학습", "일"],
      ]
        .map(
          ([n, label, unit]) =>
            `<div><span>${label}</span><strong>${number(n)}<small>${unit}</small></strong></div>`,
        )
        .join(
          "",
        )}</div></section><section class="chart-panel"><div class="section-title"><h2>최근 일주일 <span class="scope-label">전체</span></h2><span class="muted">푼 문제 수</span></div><div class="week-chart" role="img" aria-label="${esc(vm.week.map((d) => `${d.label} ${d.count}문제`).join(", "))}">${vm.week.map((d) => `<div class="chart-day"><span>${number(d.count)}</span><div class="bar-track"><i style="height:${d.count ? Math.max(4, (d.count / max) * 100) : 0}%"></i></div><small>${esc(d.label)}</small></div>`).join("")}</div>${!vm.stats.answered ? '<p class="chart-empty">아직 푼 문제가 없어요.</p>' : ""}</section><section class="mastery-panel"><div class="section-title"><h2>${languageName(vm)} 과정 진도</h2>${icon("leaf")}</div>${currentCourses(vm)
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
  let offlineActivated=false, offlineUnconfirmed=false;
  const offlineEligible=location.protocol!=="file:" && window.isSecureContext && "serviceWorker" in navigator;
  const workerURL=new URL("./sw.js",location.href).href;
  function offlineState() {
    if (location.protocol==="file:") return "file";
    if (!offlineEligible) return "unsupported";
    const controller=navigator.serviceWorker.controller;
    if (offlineActivated && controller?.scriptURL===workerURL && controller.state==="activated") return "ready";
    return offlineUnconfirmed?"unconfirmed":"pending";
  }
  function offlineLabel() {
    const prefix=navigator.onLine===false?"현재 오프라인 · ":"";
    return prefix+({file:"파일로 열림 · 오프라인 설치 대상 아님",unsupported:"오프라인 저장 사용 불가",ready:"오프라인 학습 준비 완료",unconfirmed:"오프라인 준비 확인 안 됨",pending:"오프라인 학습 준비 중"}[offlineState()]);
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
    if (offline) {offline.textContent=offlineLabel();offline.dataset.offlineState=offlineState();offline.dataset.networkState=navigator.onLine===false?"offline":"online";}
    const install=document.querySelector("[data-install-options]");
    if (install && install.dataset.installState!==installState()) {install.innerHTML=installOptions();install.dataset.installState=installState();}
  }
  if (offlineEligible) {
    const observeWorker=()=>navigator.serviceWorker.ready.then(registration=>{
      const verify=()=>{offlineActivated=registration.active?.scriptURL===workerURL && registration.active.state==="activated";refreshDevicePanels();};
      verify();
      if (registration.active?.state!=="activated") registration.active?.addEventListener("statechange",verify);
    }).catch(()=>{offlineUnconfirmed=true;refreshDevicePanels();});
    observeWorker();
    navigator.serviceWorker.addEventListener("controllerchange",observeWorker);
    setTimeout(()=>{if(offlineState()!=="ready"){offlineUnconfirmed=true;refreshDevicePanels();}},15000);
  }
  window.addEventListener("online",refreshDevicePanels);
  window.addEventListener("offline",refreshDevicePanels);
  window.MalssiInstall?.listen(refreshDevicePanels);
  function settings(vm) {
    return heading("내 설정") + (location.protocol!=="file:"?"<study-account></study-account>":"") + `<section class="settings-backup" aria-label="학습 기록 백업">${vm.writable===false?'<p class="storage-error" role="status">저장할 수 없는 브라우저예요. 탭을 닫기 전에 기록 파일을 저장하세요.</p>':""}<div class="backup-actions">${button(icon("download")+"기록 파일 저장","export","button primary")}<label class="button secondary file-button">${icon("upload")}기록 가져오기<input type="file" id="import-data" accept=".json,application/json" aria-label="학습 기록 JSON 파일 가져오기"></label></div></section><section class="settings-device" aria-label="앱 설치와 오프라인 상태"><div data-install-options data-install-state="${esc(installState())}">${installOptions()}</div><p class="offline-status" data-offline-status data-offline-state="${offlineState()}" data-network-state="${navigator.onLine===false?"offline":"online"}" role="status" aria-live="polite">${esc(offlineLabel())}</p></section>`;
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
    const questionType=typed?(q.readingWord?"한자 어휘 읽기":"철자 쓰기"):self?(q.kind==="write"?"쓰기":"말하기"):audio?"듣기":"답 고르기";
    const reading=q.scenario && q.role && q.scenarioTitle ? `<div class="conversation-setting"><span>${esc(q.role)} · ${esc(q.scenarioTitle)}</span>${q.before?`<p>${esc(q.before)}</p>`:""}<details><summary>대화 도움말</summary><p>${esc(q.intent)}</p>${q.help?`<p>${esc(q.help)}</p>`:""}</details></div>` : q.context?`<div class="question-context">${esc(q.context)}</div>`:"";
    const branchChoices=q.branches?.length && !grade && !run.revealed ? `<fieldset class="intent-picker"><legend>어떤 말로 이어갈까요?</legend>${q.branches.map((branch,index)=>`<button type="button" class="button secondary" data-branch="${index}" aria-pressed="${(q.branchIndex??0)===index}">${esc(branch.label)}${q.triedBranches?.includes(index)?" · 연습함":""}</button>`).join("")}</fieldset>` : "";
    const transcript = run.paper ? "" : `<details><summary>원문 보기</summary><p lang="${esc(vm.course.lang)}">${esc(audio)}</p></details>`;
    const recordingTitle=(window.studyRecordings?.find(clip=>clip.id===q.recording)?.title || '듣기 지문') + (q.audioAttributionRequired===false ? '' : ' · elevenlabs.io');
    const listening=q.recording?`<div class="audio-block"><audio controls preload="metadata" src="${esc(window.portableAudio?.[q.recording] || "audio/"+q.recording+".mp3")}" aria-label="${esc(recordingTitle)}" title="${esc(recordingTitle)}"></audio>${transcript}</div>`:audio?`<div class="audio-block"><div class="audio-controls">${button(icon("sound")+(kanaQuestion(q.prompt)?"발음 듣기":"듣기"),"speak","button secondary")}${button("천천히","speakSlow","button quiet")}</div>${transcript}</div>${q.kind==="listen" && !exam && !grade?`<malssi-dictation data-locale="${esc(vm.course.lang)}" data-transcript="${esc(audio)}"></malssi-dictation>`:""}`:"";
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
    const feedback=grade?`<div class="answer-feedback ${exam||grade.correct?"positive":"practice"}" role="status" tabindex="-1"><h2>${icon(exam||grade.correct?"check":"repeat")}${exam?bilingual(vm,"답을 기록했어요","Answer saved"):self?(grade.correct?"확인했어요":"복습 노트에 넣었어요"):grade.correct?"정답이에요":"다시 기억할 표현"}</h2>${!exam&&!grade.correct&&correctAnswer?`<p><b>정답</b> ${esc(correctAnswer)}</p>`:""}${!exam?`<p>${esc(q.explain)}</p>`:""}${!exam&&q.pronunciation?button(icon("sound")+"예문 듣기","pronounce","text-link"):""}</div>`:"";
    if (isMorning(q.prompt) && run.mode==="lesson") {
      return `<div class="workbook-line">${courseLine(vm)}${go(bilingual(vm,"잠시 나가기","Save & leave"),"home","course-change")}</div><section class="spread illustrated">${morning}<div class="spread-prompt"><h1>${questionTitle(q.prompt)}</h1></div><div class="spread-answer">${response}${feedback}<div class="question-next">${button(bilingual(vm,"여기서 마치기","Finish here"),"finishRun","button quiet")}${grade?button("다음 문제 "+icon("arrow"),"next"):""}</div></div></section>`;
    }
    return `<div class="workbook-line">${courseLine(vm)}${go(bilingual(vm,"잠시 나가기","Save & leave"),"home","course-change")}</div><section class="question-card"><div class="question-meta"><span>${run.mode==="review"?"복습":exam?(run.paper ? run.paper+"형 실전" : "실전 연습"):questionType}</span><span>${number(run.position+1)}번째 문제${run.paper ? " / "+number(run.length) : ""}</span>${run.paper?'<time class="paper-clock" role="timer" aria-label="남은 시간"></time>':""}</div><h1>${questionTitle(q.prompt)}</h1>${vm.course.id==="topik"?`<p class="topik-directions" lang="en">${exam?"Choose the best answer. Answers are reviewed after the practice.":"Read the Korean question and choose the best answer. Check the explanation, then continue."}</p>`:""}${branchChoices}${reading}${listening}${response}${feedback}<div class="question-next">${button(bilingual(vm,"여기서 마치기","Finish here"),"finishRun","button quiet")}${grade?button((run.position+1>=run.length?bilingual(vm,"결과 보기","See results"):bilingual(vm,"다음 문제","Next question"))+" "+icon("arrow"),"next"):""}</div></section>`;
  }
  function result(vm) {
    const r = vm.result;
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
        <h2>영역별 정답</h2><dl class="skill-scores">${[...skills].map(([name,s]) => `<div><dt>${esc(name)}</dt><dd>${s.right} / ${s.count}</dd></div>`).join("")}</dl>
        <h2>문제와 해설</h2>${review}<div class="result-actions">${go("다른 실전 세트 보기","papers","button primary")}${go("복습 노트","review","button secondary")}</div></section>`;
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
    return `<section class="result-page"><h1>${bilingual(vm,"학습 결과","Practice results")}</h1>${r.legacyTotals?'<p class="result-scope">이전 영어·일본어 혼합 복습 합계</p>':""}${r.paper?`<p class="result-context">${esc(r.paper)}형 · ${r.expired?"시간 종료":"제출 완료"} · ${number(r.length)}문제 중 ${number(r.answeredCount)}문제 응답</p>`:""}<div class="result-stats"><div><strong>${number(r.score)}<small> / ${number(r.length)}</small></strong><span>맞힌 문제</span></div><div><strong>+${number(r.xp)}</strong><span>배움 점수</span></div></div>${r.unansweredCount ? `<p class="unanswered-note">미응답 ${number(r.unansweredCount)}문제</p>` : ""}<p class="result-context">${r.mode==="review"?"복습":`${r.mode==="exam"?"실전 연습 · ":""}${esc(vm.course.name)} · ${esc(title(vm.level))}`}</p>${r.misses && r.misses.length ? `<details class="result-misses"><summary>다시 살펴볼 문제 ${number(r.misses.length)}개</summary>${r.misses.map((item) => `<article><h3>${esc(item.prompt)}</h3><p><strong>정답</strong> ${esc(item.answer)}</p><p>${esc(item.explain)}</p></article>`).join("")}</details>` : ""}${skillScores}${skillPractice(vm)}<div class="result-actions">${r.paper ? go("다른 실전 세트 보기 "+icon("arrow"),"papers","button primary") : nextPractice || (vm.canAdvance ? button("다음 단계 배우기 " + icon("arrow"), "advance", "button primary") : go("학습으로 돌아가기 " + icon("arrow"), "home", "button primary"))}${button(bilingual(vm,"계속 풀기","Continue practice")+" "+icon("arrow"),"continueLearning","button secondary")}</div>${growingSeed(vm)}</section>`;
  }
  function render(view, vm, actions) {

    const app = document.getElementById("app");
    const screens = { lobby, papers, kanji, account:() => go("← 메인으로","lobby","course-change") + heading("내 계정") +
      (location.protocol === "file:" ? '<a class="button secondary" href="https://study.studioyeolmae.com/#account">온라인에서 로그인</a>' : "<study-account></study-account>"),
      pictures:picturePage, home: m => home(m) + notebook.dueLinks(m), basics, courses, quiz,
      review: m => notebook.dueLinks(m) + review(m), records, words: m => (studyLanguage(m)==="ja" ? `<p>${go("한자 어휘 읽기 연습","kanji","button secondary")}</p>` : "") + notebook.page(m), settings, result };
    const oldScroll = window.scrollY;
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
    app.innerHTML = shell(view, vm, (screens[view] || home)(vm));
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
    const pageName = ({quiz:"오늘의 학습",settings:"내 설정",account:"내 계정",kanji:"한자 어휘 읽기",
      papers:"고급 실전 세트",result:"학습 결과",pictures:"그림 낱말 놀이",basics:"기초부터 배우기"})[view]
      || navigation.find(x => x[0] === view)?.[2];
    document.title = pageName && view !== "home" ? pageName + " · 열매스터디" : "열매스터디";
    if (app.querySelector('audio[title$="elevenlabs.io"]')) document.title += " · elevenlabs.io";
    app.onclick = function (event) {
      if (event.target.closest(".skip-link")) {
        event.preventDefault();
        document.getElementById("main").focus();
        return;
      }
      const el = event.target.closest(
        "[data-reading-stage],[data-reading-level-start],[data-production],[data-paper],[data-enter-language],[data-start-path],[data-finish-letters],[data-recording],[data-lab],[data-branch],[data-skill],[data-scenario],[data-exam-path],[data-go],[data-action],[data-course],[data-begin-answer],[data-answer],[data-lang],[data-unknown],[data-kana],[data-kana-back],[data-open-words],[data-lookup]",
      );
      if (!el || !app.contains(el)) return;
      if (el.hasAttribute("data-reading-stage")) {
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
        actions.enterLanguage(el.dataset.enterLanguage,el.dataset.entryView);
      } else if (el.hasAttribute("data-start-path")) {
        const select=app.querySelector(`[data-path-level="${el.dataset.startPath}"]`);
        if (el.dataset.pathMode === "words") actions.openWords("ja",Number(select.value));
        else actions.startPath(el.dataset.startPath,Number(select.value),el.dataset.pathMode || "lesson");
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
        actions.openWords(el.dataset.openWords);
      } else if (el.hasAttribute("data-lang")) {
        if (el.dataset.lang !== studyLanguage(vm)) {focusLanguage=el.dataset.lang;actions.switchLanguage(el.dataset.lang);}
      } else if (el.hasAttribute("data-kana") || el.hasAttribute("data-kana-back")) {
        const input=document.getElementById("word-input");
        let start=input.selectionStart ?? input.value.length;
        let end=input.selectionEnd ?? start;
        const value=input.value;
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
        if (input.maxLength<0 || value.length-(end-start)+text.length<=input.maxLength) input.setRangeText(text,start,end,"end");
        actions.wordDraft(input.value);
        const touch=event.pointerType==="touch" || event.sourceCapabilities?.firesTouchEvents || (!event.pointerType && window.matchMedia("(pointer: coarse)").matches);
        if (event.detail>0 && !touch) input.focus({preventScroll:true});
      } else if (el.hasAttribute("data-unknown")) actions.answerWord("",el.dataset.unknown);
      else if (el.hasAttribute("data-begin-answer"))
        actions.beginAnswer(Number(el.dataset.beginAnswer));
      else if (el.hasAttribute("data-course"))
        actions.select(el.dataset.course, Number(el.dataset.level));
      else if (el.hasAttribute("data-answer"))
        actions.answer(Number(el.dataset.answer));
      else {
        const act = el.dataset.action;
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
        } else if (act === "installApp") {
          el.disabled=true;
          el.textContent="설치 확인 중…";
          Promise.resolve(window.MalssiInstall?.prompt()).catch(()=>{}).finally(()=>{
            if (el.isConnected) {el.disabled=false;el.innerHTML=icon("download")+"앱 설치";}
            refreshDevicePanels();
          });
        } else if (act === "start") actions.start("lesson");
        else if (act === "review") actions.start("review");
        else if (act === "exam") actions.start("exam");
        else if (act === "self-yes") actions.self(true);
        else if (act === "self-no") actions.self(false);
        else if (act === "export") actions.exportData();
        else if (act === "convertRomaji") {
          const input = document.getElementById("word-input");
          const original = input.value;
          const kana = original.replace(/[a-z]+(?:'[a-z]+)*/gi, part => window.wanakana.toHiragana(part));
          Promise.resolve(actions.wordDraft(kana)).then(saved => {
            if (!saved || !input.isConnected || input.value !== original) return;
            input.value = kana;
            el.hidden = !/[a-z]/i.test(kana);
            input.focus();
          });
        }
        else if (act === "finishPictures") {
          const game = el.closest("picture-words");
          if (game?.finished) actions.finishPictures(game.round.map(word => word.id));
        }
        else if (act === "pickPath") { const select=app.querySelector(".learner-paths select"); select?.focus(); select?.scrollIntoView({block:"center"}); }
        else if (act === "letterSound") {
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
      if (event.target.id === "word-input") {
        const convert = app.querySelector('[data-action="convertRomaji"]');
        if (convert) convert.hidden = !/[a-z]/i.test(event.target.value);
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
      if (event.target.hasAttribute("data-kana-layout")) {
        for (const panel of event.target.closest(".kana-keys").querySelectorAll("[data-kana-panel]")) panel.hidden=panel.dataset.kanaPanel!==event.target.value;
      }
      if (event.target.id === "import-data" && event.target.files[0])
        actions.importData(event.target.files[0]);
      if (event.target.id === "word-level")
        actions.wordFilter(event.target.dataset.langCode, Number(event.target.value));
    };
    app.onsubmit = function (event) {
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
      const target = app.querySelector("[data-word-feedback], .word-exercise h2");
      if (target) {target.tabIndex = -1; target.focus({preventScroll:true});}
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
    if (restoreLanguageFocus && restoreLanguageFocus===studyLanguage(vm)) {
      app.querySelector(`[data-lang="${restoreLanguageFocus}"]`).focus({preventScroll:true});
      focusLanguage="";
    }
    lastView = view;
    lastPosition = position;
  }
  window.MalssiUI = { render };
})();
