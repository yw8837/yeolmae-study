// Exercise unlimited learning with a controlled clock and persistence.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const storage = new Map();
const memory = {
  getItem: (k) => storage.get(k) ?? null,
  setItem: (k, v) => storage.set(k, String(v)),
};
let now = Date.UTC(2026, 9, 3, 12);
class TestDate extends Date {
  constructor(...args) {
    super(...(args.length ? args : [now]));
  }
  static now() {
    return now;
  }
}
let screen, data, actions;
const installedTimers = [];
const context = {
  Date: TestDate,
  Map,
  Set,
  console,
  confirm: () => true,
  localStorage: memory,
  sessionStorage: memory,
  navigator: {},
  setInterval: fn => installedTimers.push(fn),
  location: { hash: "" },
  history: {
    pushState(_, __, hash) {
      context.location.hash = hash;
    },
  },
  window: {
    addEventListener: () => {},
    scrollTo: () => {},
    MalssiUI: {
      render(v, d, a) {
        screen = v;
        data = d;
        actions = a;
      },
    },
  },
};
vm.createContext(context);
for (const file of ["english", "japanese", "conversation", "reading-lab", "words", "word-deck", "core-en", "core-ja", "korean", "topik", "recordings", "word-lexicon", "word-memory", "legacy", "engine"])
  vm.runInContext(
    fs.readFileSync(path.resolve(__dirname, "../site/" + file + ".js"), "utf8"),
    context,
    { filename: file + ".js" },
  );
const bank = new Map(
  context.window.MALSSI_COURSES.flatMap((c) =>
    c.levels.flatMap((l) => l.items.map((q) => [q.id, q])),
  ),
);
const allCourses = context.window.MALSSI_COURSES;
assert.ok(allCourses.some(c=>c.id==="conv-en") && allCourses.some(c=>c.id==="conv-ja"),"Both conversation curricula must be loaded into the full learning bank");
const languageOf = course => course.lang.slice(0,2);
const languageSize = lang => allCourses.filter(c => languageOf(c) === lang).reduce((n,c) => n+c.levels.reduce((s,l) => s+l.items.length,0),0);
const state = () => JSON.parse(storage.get("malssi-garden-v2")).profiles.find(p => p.id === data.profile.id);
const reload = () => vm.runInContext(
  fs.readFileSync(path.resolve(__dirname, "../site/engine.js"), "utf8"), context, {filename:"engine.js"},
);
const blankRecord = JSON.parse(storage.get("malssi-garden-v2")).profiles[0];
let fixtureId = 0;
function freshPersonal(label) {
  // Isolated persisted fixtures replace runtime profile-management setup.
  const profile = JSON.parse(JSON.stringify(blankRecord));
  profile.id = "personal-fixture-" + (++fixtureId);
  profile.name = label;
  storage.set("malssi-garden-v2",JSON.stringify({version:2,active:profile.id,profiles:[profile]}));
  context.location.hash="#home";
  reload();
  assert.equal(data.profile.id,profile.id);
  assert.equal(data.profiles,undefined,"Personal views do not receive an archive/profile list");
  assert.equal(actions.addProfile,undefined);
  assert.equal(actions.switchProfile,undefined);
}
const checkedDuplicateKinds = new Set();
function answer(ok = true) {
  const p = state(),
    q = bank.get(p.run.queue[p.run.position]);
  if (data.question.options.length) {
    const index = data.question.options.indexOf(q.options[0]);
    actions.answer(ok ? index : (index + 1) % 4);
  } else if (q.kind === "type") {
    actions.type(ok ? q.model : "wrong");
  } else {
    actions.draft("first answer");
    actions.reveal();
    actions.draft("edited answer");
    assert.equal(data.run.revealed, true);
    assert.equal(state().run.draft, "edited answer");
    actions.self(ok);
  }
  assert.equal(data.run.grade.correct, ok);
  if (!checkedDuplicateKinds.has(q.kind || "choice")) {
    const count = data.stats.answered;
    actions.answer(0); actions.self(true); actions.type("anything");
    assert.equal(data.stats.answered, count);
    checkedDuplicateKinds.add(q.kind || "choice");
  }
  actions.next();
}
let sessions = 0,
  checked = 0;
for (const course of allCourses) {
  actions.switchLanguage(languageOf(course));
  for (let li = 0; li < course.levels.length; li++) {
    actions.select(course.id, li);
    let tries = 0;
    while (
      data.mastery[data.courses.indexOf(course)][li] <
      course.levels[li].items.length
    ) {
      assert.ok(++tries < 15, course.id + li);
      actions.start("lesson");
      assert.equal(data.run.length, course.levels[li].items.length);
      assert.equal(data.run.deadline, undefined);
      while (screen === "quiz") {
        answer();
        checked++;
      }
      sessions++;
    }
    assert.equal(data.stats.sessions, sessions);
    if (li + 1 < course.levels.length) {
      assert.equal(data.canAdvance, true, course.id + li);
      actions.advance();
      assert.equal(data.profile.levelIndex, li + 1);
    }
  }
}
assert.equal(checked,bank.size,"Every loaded curriculum item, including both conversation courses, is answered in the full learning walk");
assert.equal(data.due, 0);
actions.go("review");
assert.equal(data.reviewCards.length,languageSize(data.studyLang));
for (const card of data.reviewCards) {
  const original = bank.get(card.id);
  assert.equal(card.prompt,original.prompt);
  assert.equal(card.answer,original.options?.[0] || original.model || "");
  assert.equal(card.explain,original.explain);
  assert.equal(card.dueAt,state().cards[card.id].due);
  assert.equal(card.status,"scheduled");
  assert.equal(card.due,false);
  assert.equal(card.detail,undefined,"Answers are separate from the list summary");
  assert.equal(card.title,undefined);
  assert.ok(data.courses.some(c=>c.id===card.courseId && c.name===card.courseName));
}
actions.continueLearning();
assert.equal(screen, "quiz", "Completing a tier still allows immediate practice");
assert.equal(data.run.length, data.level.items.length);
actions.finishRun();
assert.equal(data.stats.sessions, sessions, "An unanswered session has no scoring effect");
now += 86400000 + 1000;
actions.go("review");
assert.equal(data.due, languageSize(data.studyLang));
actions.start("review");
assert.equal(data.run.length, languageSize(data.studyLang), "Review is language-specific and not capped at 30 or 100 questions");
reload();
assert.equal(data.run.length, languageSize(data.studyLang), "A full review queue reloads intact");
const wrongReviewId = state().run.queue[0];
answer(false);
assert.equal(data.due, languageSize(data.studyLang));
actions.finishRun();
assert.equal(data.result.length, 1);
assert.equal(data.result.unansweredCount, 0);
assert.equal(data.result.misses[0].id,wrongReviewId);
assert.equal(data.result.misses[0].explain,bank.get(wrongReviewId).explain);
assert.equal(data.result.misses[0].answer,bank.get(wrongReviewId).options?.[0] || bank.get(wrongReviewId).model);
actions.select("toeic", 5);
actions.start("exam");
const examSize = data.run.length;
assert.equal(examSize, data.courses.find(c => c.id === "toeic").levels.flatMap(l => l.items).filter(q => q.options?.length).length);
assert.ok(examSize > 30);
assert.equal(data.run.deadline, undefined);
now += 86400000 * 20;
answer();
actions.finishRun();
assert.equal(data.result.expired, false);
assert.equal(data.result.length, 1, "Only submitted answers count on early exit");
assert.equal(data.result.misses.length, 0);
assert.equal(data.result.unansweredCount, 0);
assert.equal(data.result.score, 1);
actions.continueLearning();
assert.equal(data.run.mode, "exam");
assert.equal(data.run.length, examSize);
actions.finishRun();
assert.equal(installedTimers.length, 0, "No automatic deadline timer is installed");
assert.equal(actions.duration, undefined, "Duration is not a learning setting");

// The home preview and the live quiz must use exactly the same displayed order.
freshPersonal("홈 미리보기");
assert.equal(data.profile.minutes, undefined);
const displayed = JSON.parse(JSON.stringify(data.preview));
assert.equal(displayed.options.length, 4);
actions.go("records");
actions.go("home");
assert.deepEqual(JSON.parse(JSON.stringify(data.preview)), displayed);
actions.beginAnswer(-1);
assert.equal(state().run, null);
const correctPreview = bank.get("english-1").options[0];
const selectedPreview = displayed.options.indexOf(correctPreview);
actions.beginAnswer(selectedPreview);
assert.equal(screen, "quiz");
assert.deepEqual(Array.from(data.question.options), displayed.options);
assert.equal(state().run.grade.index, selectedPreview);
assert.equal(state().run.grade.correct, true);
assert.equal(data.stats.answered, 1);
assert.equal(data.preview, null);
actions.beginAnswer(selectedPreview);
assert.equal(data.stats.answered, 1);
reload();
assert.equal(data.run.grade.correct, true);
assert.deepEqual(Array.from(data.question.options), displayed.options);

freshPersonal("틀린 미리보기");
const wrongIndex = (data.preview.options.indexOf(correctPreview) + 1) % 4;
actions.beginAnswer(wrongIndex);
assert.equal(data.run.grade.correct, false);
assert.equal(data.stats.correct, 0);
actions.finishRun();
assert.notEqual(data.preview?.prompt, displayed.prompt, "Home introduces an unseen question rather than the due card");
actions.start("review");
assert.equal(data.run.length, 1);
answer();
assert.equal(screen, "result");
assert.equal(data.due, 0);
actions.continueLearning();
assert.equal(screen, "quiz");
assert.equal(data.run.mode, "lesson", "Exhausted review continues into new learning");

freshPersonal("시작 버튼");
const startOptions = Array.from(data.preview.options);
actions.start();
assert.deepEqual(Array.from(data.question.options), startOptions);
actions.finishRun();
actions.select("japanese", 0);
assert.equal(data.preview.audio, "あ", "Visible kana permits an interactive audio preview");
const kanaOptions = Array.from(data.preview.options);
actions.beginAnswer(0);
assert.deepEqual(Array.from(data.question.options),kanaOptions);
assert.equal(data.stats.answered,1);
actions.finishRun();
actions.select("japanese", 3);
assert.equal(data.preview, null, "Arbitrary listening-first levels do not reveal their transcript in a preview");
actions.select("japanese", 9);
assert.equal(data.preview, null, "Productive tasks do not receive choice previews");

async function legacyCompatibility() {
  freshPersonal("옛 시험");
  actions.select("toeic", 0);
  actions.start("exam");
  answer(false);
  actions.draft("saved old draft");
  const saved = JSON.parse(storage.get("malssi-garden-v2"));
  const old = saved.profiles.find(p => p.id === data.profile.id);
  old.minutes = 5;
  old.run.deadline = now - 1000;
  const originalQueue = [...old.run.queue];
  const backup = JSON.stringify(saved);
  storage.set("malssi-garden-v2", backup);
  reload();
  assert.equal(data.run.deadline, old.run.deadline, "Old metadata is retained without enforcing it");
  assert.equal(data.run.position, 1);
  assert.equal(state().run.draft, "saved old draft");
  assert.deepEqual(Array.from(data.run.queue), originalQueue);
  assert.equal(data.stats.answered, 1);
  answer();
  assert.equal(data.stats.answered, 2);
  actions.finishRun();
  assert.equal(data.result.length, 2);
  assert.equal(data.result.misses.length, 1);
  assert.equal(data.result.expired, false);
  const profileCount = JSON.parse(storage.get("malssi-garden-v2")).profiles.length;
  await actions.importData({size: Buffer.byteLength(backup), text: async () => backup});
  assert.equal(JSON.parse(storage.get("malssi-garden-v2")).profiles.length,profileCount+1);
  assert.equal(data.profile.id,old.id,"Restore activates the saved personal record");
  actions.resume();
  assert.equal(data.run.position, 1);
  assert.equal(data.run.draft, "saved old draft");
  assert.equal(data.run.deadline, old.run.deadline);
  answer();
  assert.equal(data.stats.answered, 2);
  assert.equal(data.run.mode, "exam");
  console.log("UNLIMITED_OK stable preview, full queues, early exit, continuation, legacy reload/import");
}
async function languageCompatibility() {
  freshPersonal("언어별 이어하기");
  assert.equal(data.studyLang,"en");
  const assertLanguage = lang => {
    assert.equal(data.studyLang,lang);
    assert.equal(data.profile.studyLang,lang);
    assert.ok(data.courses.every(c => languageOf(c) === lang));
    assert.equal(data.mastery.length,data.courses.length);
    for (let i=0;i<data.courses.length;i++) assert.equal(data.mastery[i].length,data.courses[i].levels.length);
  };
  assertLanguage("en");
  actions.start();
  for (let i=0;i<12;i++) answer();
  assert.equal(data.question.kind,"speak");
  actions.draft("English speaking draft");
  actions.reveal();
  const enRun = JSON.parse(JSON.stringify(state().run));
  actions.openWords("en");
  actions.wordFilter("en",3);
  actions.wordDraft("pending English word",data.wordPage.task.entry.id);
  assert.equal(state().wordDraft.text,"pending English word");
  actions.switchLanguage("ja");
  assertLanguage("ja");
  assert.equal(screen,"words","A language switch preserves the current notebook screen");
  assert.equal(data.wordPage.lang,"ja");
  actions.wordFilter("ja",2);
  actions.wordDraft("日本語の未送信",data.wordPage.task.entry.id);
  actions.select("jlpt",2);
  actions.start();
  const jaAnswer = bank.get(state().run.queue[0]).options[0];
  actions.answer(data.question.options.indexOf(jaAnswer));
  const gradedCount = data.stats.answered;
  const jaRun = JSON.parse(JSON.stringify(state().run));
  actions.switchLanguage("en");
  assertLanguage("en");
  assert.equal(screen,"quiz");
  assert.equal(data.run.id,enRun.id);
  assert.equal(data.run.draft,"English speaking draft");
  assert.equal(data.run.revealed,true);
  actions.openWords("en");
  assert.equal(data.wordPage.level,3);
  assert.equal(data.wordPage.draft,"pending English word");
  actions.switchLanguage("ja");
  assert.equal(data.wordPage.level,2);
  assert.equal(data.wordPage.draft,"日本語の未送信");
  actions.go("quiz");
  assert.equal(data.run.id,jaRun.id);
  assert.equal(data.run.grade.correct,true);
  actions.answer(0);
  assert.equal(data.stats.answered,gradedCount,"Switching back to feedback cannot double-grade");
  actions.switchLanguage("en");
  actions.finishRun();
  assert.equal(data.result.length,12);
  assert.equal(data.course.id,"english");
  actions.switchLanguage("ja");
  assert.equal(screen,"home","A missing target-language result returns to home");
  assert.equal(data.run.id,jaRun.id);
  actions.resume();
  actions.finishRun();
  assert.equal(data.result.length,1);
  assert.equal(data.course.id,"jlpt");
  actions.switchLanguage("en");
  assert.equal(screen,"result");
  assert.equal(data.course.id,"english");
  actions.switchLanguage("ja");
  assert.equal(screen,"result");
  assert.equal(data.course.id,"jlpt");
  now += 86400000 + 1;
  actions.go("review");
  assert.equal(data.due,1);
  assert.equal(data.reviewCards.length,1);
  assert.ok(data.reviewCards.every(c => c.courseId === "jlpt" && c.courseName.startsWith("JLPT")));
  actions.start("review");
  assert.equal(data.run.queue.length,1);
  actions.switchLanguage("en");
  assert.equal(screen,"home","An absent target-language quiz returns home");
  actions.go("review");
  assert.equal(data.due,12);
  assert.equal(data.reviewCards.length,12);
  actions.start("review");
  assert.ok(data.run.queue.every(id => !id.startsWith("jlpt-") && !id.startsWith("ja-")));
  const both = JSON.parse(storage.get("malssi-garden-v2"));
  reload();
  assert.equal(data.studyLang,"en");
  assert.equal(data.run.mode,"review");
  assert.equal(data.profile.languageStates.ja.run.queue.length,1);
  actions.switchLanguage("ja");
  assert.equal(screen,"quiz");
  assert.equal(data.run.queue.length,1);
  assert.equal(data.wordPrefs?.lang ?? data.profile.wordPrefs.lang,"ja");
  const countBeforeImport = JSON.parse(storage.get("malssi-garden-v2")).profiles.length;
  const backup = JSON.stringify(both);
  await actions.importData({size:Buffer.byteLength(backup),text:async()=>backup});
  assert.equal(JSON.parse(storage.get("malssi-garden-v2")).profiles.length,countBeforeImport+1);
  assertLanguage("en");
  assert.equal(data.profile.wordPrefs.level,3);
  actions.resume();
  assert.equal(data.run.queue.length,12);
  actions.switchLanguage("ja");
  assert.equal(data.run.queue.length,1);
  actions.openWords("ja");
  assert.equal(data.wordPage.level,2);
  assert.equal(data.wordPage.draft,"日本語の未送信");

  // Old mixed review: preserve the exact source, pending languages, current grade,
  // prior aggregate, and one completion bonus without replaying any graded card.
  freshPersonal("혼합 옛 복습");
  const oldDb = JSON.parse(storage.get("malssi-garden-v2"));
  const mixed = oldDb.profiles.find(p => p.id === data.profile.id);
  delete mixed.studyLang; delete mixed.languageStates;
  mixed.run = {mode:"review",queue:["v1-0-0","v1-1-0","english-2","ja-hira-2"],
    position:1,score:2,draft:"saved mixed draft",revealed:true,
    options:context.window.MALSSI_LEGACY[1].slice(0,4).map(row=>row[1]),grade:{index:0,correctIndex:0,correct:true},missed:[]};
  mixed.answered=2; mixed.correct=2;
  mixed.cards={"v1-0-0":{seen:1,streak:1,due:now+86400000},"v1-1-0":{seen:1,streak:1,due:now+86400000}};
  storage.set("malssi-garden-v2",JSON.stringify(oldDb));
  context.location.hash="#quiz";
  reload();
  assertLanguage("ja");
  assert.deepEqual(Array.from(data.run.queue),["v1-1-0","ja-hira-2"]);
  assert.equal(data.run.draft,"saved mixed draft");
  assert.equal(data.run.grade.correct,true);
  assert.deepEqual(Array.from(data.run.legacySource.queue),mixed.run.queue);
  assert.equal(data.stats.answered,2);
  actions.answer(0);
  assert.equal(data.stats.answered,2);
  actions.next();
  answer();
  assert.equal(screen,"result");
  assert.equal(data.result.length,3);
  assert.equal(data.result.score,3);
  assert.equal(data.result.legacyTotals,true);
  actions.switchLanguage("en");
  actions.resume();
  answer();
  assert.equal(data.stats.answered,4);
  assert.equal(data.stats.correct,4);
  assert.equal(data.profile.xp,25,"Splitting a legacy session pays the original completion bonus once");
  assert.equal(data.stats.sessions,1);
  for (const id of mixed.run.queue) assert.equal(state().cards[id].seen,1);

  // Old word preference remains discoverable without replacing its saved course.
  freshPersonal("옛 단어 설정");
  const prefsDb = JSON.parse(storage.get("malssi-garden-v2"));
  const prefs = prefsDb.profiles.find(p => p.id === data.profile.id);
  delete prefs.studyLang; delete prefs.languageStates;
  prefs.courseId="english"; prefs.levelIndex=4; prefs.wordPrefs={lang:"ja",level:2};
  storage.set("malssi-garden-v2",JSON.stringify(prefsDb));
  context.location.hash="#words";
  reload();
  assertLanguage("ja");
  assert.equal(data.wordPage.level,2);
  actions.switchLanguage("en");
  assert.equal(data.profile.courseId,"english");
  assert.equal(data.profile.levelIndex,4);

  // A one-shot launch query overrides the remembered language and preserves other URL data.
  context.URL=URL;
  context.location.href="https://example.test/app/?keep=1&lang=ja#words";
  context.location.hash="#words";
  context.history.replaceState=(_,__,relative)=>{
    const url = new URL(relative,context.location.href);
    context.location.href=url.href; context.location.search=url.search; context.location.hash=url.hash;
  };
  reload();
  assertLanguage("ja");
  assert.equal(screen,"words");
  assert.equal(new URL(context.location.href).searchParams.get("lang"),null);
  assert.equal(new URL(context.location.href).searchParams.get("keep"),"1");
  assert.equal(context.location.hash,"#words");
  actions.switchLanguage("en");
  reload();
  assertLanguage("en");
  actions.go("family");
  assert.equal(context.location.hash,"#settings");
  assert.equal(screen,"settings");
  context.location.hash="#family";
  reload();
  assert.equal(screen,"settings","Old settings bookmarks remain readable");
  console.log("LANGUAGE_OK per-language course/run/result/word draft, aligned filters, mixed legacy, reload/import and one-shot links");
}
async function conversationCompatibility() {
  const previousSpeech=context.window.speechSynthesis, previousUtterance=context.SpeechSynthesisUtterance;
  const utterances=[];
  context.SpeechSynthesisUtterance=function(text){this.text=text;};
  context.window.speechSynthesis={cancel:()=>{},speak:utterance=>utterances.push(utterance)};
  actions.speak("A normal example.","en-US");
  actions.speak("A slower example.","en-US",0.72);
  actions.speak("日本語の例です。","ja-JP",0.72);
  assert.deepEqual(utterances.map(u=>u.rate),[0.92,0.72,0.72],"Normal speech keeps its rate and slow playback explicitly selects 0.72");
  assert.deepEqual(utterances.map(u=>u.lang),["en-US","en-US","ja-JP"]);
  const previousOnline=context.navigator.onLine;
  const remoteEnglish={lang:"en-US",localService:false}, british={lang:"en-GB",localService:true},
    localEnglish={lang:"en_US",localService:true}, localJapanese={lang:"ja-JP",localService:true};
  context.navigator.onLine=false;
  context.window.speechSynthesis.getVoices=()=>[remoteEnglish,british,localJapanese,localEnglish];
  actions.speak("Offline exact language.","en-US",0.72);
  assert.equal(utterances.at(-1).voice,localEnglish,"Offline voice selection prefers a matching installed regional voice over a remote voice");
  assert.equal(utterances.at(-1).rate,0.72);
  actions.speak("日本語のローカル音声です。","ja-JP");
  assert.equal(utterances.at(-1).voice,localJapanese);
  context.window.speechSynthesis.getVoices=()=>[remoteEnglish,british,localJapanese];
  actions.speak("A local voice in the same language.","en-US");
  assert.equal(utterances.at(-1).voice,british,"An installed voice of the same language is usable when the exact region is unavailable");
  context.window.speechSynthesis.getVoices=()=>[remoteEnglish,localJapanese];
  actions.speak("No matching local voice.","en-US");
  assert.equal(utterances.at(-1).voice,undefined,"No matching installed voice keeps the system fallback");
  context.navigator.onLine=true;
  context.window.speechSynthesis.getVoices=()=>[localEnglish];
  actions.speak("Online voice choice is unchanged.","en-US");
  assert.equal(utterances.at(-1).voice,undefined);
  context.navigator.onLine=false;
  delete context.window.speechSynthesis.getVoices;
  actions.speak("An optional voice enumeration API.","en-US");
  assert.equal(utterances.at(-1).voice,undefined);
  context.window.speechSynthesis.getVoices=()=>{throw Error("voice enumeration unavailable");};
  actions.speak("Enumeration errors also keep the system fallback.","en-US");
  assert.equal(utterances.at(-1).voice,undefined);
  context.navigator.onLine=previousOnline;
  context.window.speechSynthesis=previousSpeech; context.SpeechSynthesisUtterance=previousUtterance;
  const conv = lang => allCourses.find(c=>c.id===(lang==="ja"?"conv-ja":"conv-en"));
  const json = value => JSON.parse(JSON.stringify(value));
  function gradeCurrent() {
    const q=bank.get(data.question.id);
    if (data.question.options.length) actions.answer(data.question.options.indexOf(q.options[0]));
    else if (q.kind==="type") actions.type(q.model);
    else {actions.draft("conversation response");actions.reveal();actions.self(true);}
    assert.equal(data.run.grade.correct,true);
  }
  for (const lang of ["en","ja"]) {
    freshPersonal("회화 단계 기억 "+lang);
    actions.switchLanguage(lang);
    const course=conv(lang), selected=Math.min(2,course.levels.length-1);
    assert.ok(course.levels.length>1,"Conversation has graded stages");
    assert.ok(data.courses.some(c=>c.id===course.id),"Conversation appears in ordinary same-language courses");
    actions.select(course.id,selected);
    assert.equal(state().languageStates[lang].conversationLevel,selected);
    actions.select(lang==="ja"?"japanese":"english",0);
    actions.openConversation();
    assert.equal(screen,"quiz");
    assert.equal(data.course.id,course.id);
    assert.equal(data.profile.levelIndex,selected,"Shortcut restores the previously selected conversation stage");
    assert.equal(data.run.mode,"lesson");
    assert.ok(data.run.queue.every(id=>course.levels[selected].items.some(q=>q.id===id)));
    gradeCurrent();
    const graded=json(state().run), count=data.stats.answered;
    actions.go("home"); actions.openConversation();
    assert.deepEqual(json(state().run),graded,"Shortcut resumes graded conversation without new shuffle or scoring");
    assert.equal(data.stats.answered,count);
    actions.next();
    assert.equal(screen,"quiz","Conversation stage has more than one item");
    actions.draft("pending "+lang+" conversation draft");
    const pending=json(state().run);
    actions.go("home"); actions.openConversation();
    assert.deepEqual(json(state().run),pending,"Shortcut preserves unsubmitted conversation draft and exact position");
    reload(); actions.openConversation();
    assert.deepEqual(json(state().run),pending,"Conversation shortcut also resumes after reload");
    actions.finishRun();
    actions.start("exam");
    assert.equal(state().run,null,"Conversation cannot start an exam through direct actions");
    assert.match(data.notice,/일반 학습/);
    // Old results must not turn a new conversation selection into an exam.
    actions.select("toeic",0); actions.start("exam"); answer(); actions.finishRun();
    actions.select(course.id,selected); actions.continueLearning();
    assert.equal(data.run.mode,"lesson");
    assert.equal(data.course.id,course.id);
    actions.finishRun();
    actions.select(course.id,0); actions.start();
    while(screen==="quiz") answer();
    assert.equal(data.canAdvance,true);
    actions.advance();
    assert.equal(state().languageStates[lang].conversationLevel,1,"Advancing a conversation stage updates its remembered stage");
    actions.select(lang==="ja"?"japanese":"english",0);
    actions.openConversation();
    assert.equal(data.profile.levelIndex,1);
  }
  for (const [source,mode] of [["english","lesson"],["toeic","exam"]]) {
    freshPersonal("진행 학습 보호 "+mode);
    actions.select(source,0); actions.start(mode); answer();
    actions.draft("do not discard this draft on cancel");
    actions.go("home");
    const before=json(state()), beforeScreen=screen;
    let prompts=0, prompt="";
    context.confirm=text=>{prompts++;prompt=text;return false;};
    actions.openConversation();
    assert.equal(prompts,1);
    assert.match(prompt,/채점한 답/); assert.match(prompt,/제출하지 않은 답과 초안/);
    assert.equal(screen,beforeScreen);
    assert.deepEqual(json(state()),before,"Cancel is atomic for selected course, run, grades, draft, stats and remembered stage");
    context.confirm=()=>{prompts++;return true;};
    const rendered=[], originalRender=context.window.MalssiUI.render;
    context.window.MalssiUI.render=(view,model,handlers)=>{rendered.push(view);originalRender(view,model,handlers);};
    actions.openConversation();
    context.window.MalssiUI.render=originalRender;
    assert.equal(data.course.id,"conv-en");
    assert.equal(data.run.mode,"lesson");
    assert.equal(data.result.mode,mode);
    assert.equal(data.result.length,1);
    assert.equal(data.stats.answered,before.answered,"Transition does not re-grade submitted answers");
    assert.equal(data.stats.sessions,before.sessions+1);
    assert.equal(data.profile.xp,before.xp+10);
    assert.ok(rendered.every(view=>view==="quiz"),"Accepted shortcut has no intermediate results screen");
    const accepted=json(state()); actions.openConversation();
    assert.equal(prompts,2,"Repeated shortcut resumes instead of finishing the new conversation");
    assert.deepEqual(json(state()),accepted);
    actions.start("exam");
    assert.deepEqual(json(state()),accepted,"Direct exam request cannot replace a live conversation");
  }
  context.confirm=()=>true;
  freshPersonal("다른 언어의 실전 보존");
  actions.select("toeic",0); actions.start("exam"); answer(false); actions.draft("parked English exam");
  const parkedExam=json(state().run); let crossLanguagePrompts=0;
  context.confirm=()=>{crossLanguagePrompts++;return false;};
  actions.switchLanguage("ja"); actions.openConversation();
  assert.equal(crossLanguagePrompts,0,"Starting Japanese conversation never asks to discard a parked English exam");
  assert.equal(data.course.id,"conv-ja");
  assert.deepEqual(json(state().languageStates.en.run),parkedExam);
  actions.switchLanguage("en"); actions.resume();
  assert.deepEqual(json(state().run),parkedExam,"The English exam restores with its draft and exact queue after Japanese conversation");
  context.confirm=()=>true;
  freshPersonal("언어별 회화와 백업");
  const remembered={}, runs={};
  for(const lang of ["en","ja"]) {
    actions.switchLanguage(lang);
    const course=conv(lang), level=lang==="en"?1:Math.min(2,course.levels.length-1);
    actions.select(course.id,level); actions.openConversation();
    gradeCurrent(); actions.next(); actions.draft("saved "+lang+" conversation");
    remembered[lang]=level; runs[lang]=json(state().run);
  }
  for(const lang of ["en","ja"]) {
    actions.switchLanguage(lang); actions.openConversation();
    assert.equal(data.course.id,conv(lang).id);
    assert.equal(data.profile.levelIndex,remembered[lang]);
    assert.deepEqual(json(state().run),runs[lang],"Other-language conversation remains independently resumable");
  }
  const originalGlobals={URL:context.URL,Blob:context.Blob,document:context.document,setTimeout:context.setTimeout};
  let download;
  class ConversationURL extends URL {}
  ConversationURL.createObjectURL=blob=>{download=blob;return "blob:conversation-backup";};
  ConversationURL.revokeObjectURL=()=>{};
  context.URL=ConversationURL; context.Blob=Blob;
  context.document={body:{append(){}},createElement:()=>({click(){},remove(){}})};
  context.setTimeout=fn=>fn();
  actions.exportData();
  const backup=await download.text();
  const unsupported=json(JSON.parse(backup));
  unsupported.profiles[0].languageStates.en.run.mode="exam";
  const unsupportedText=JSON.stringify(unsupported), beforeUnsupported=storage.get("malssi-garden-v2");
  await actions.importData({size:Buffer.byteLength(unsupportedText),text:async()=>unsupportedText});
  assert.equal(storage.get("malssi-garden-v2"),beforeUnsupported,"A backup cannot introduce an unsupported conversation exam");
  assert.match(data.notice,/읽을 수 없는 백업/);
  freshPersonal("나");
  await actions.importData({size:Buffer.byteLength(backup),text:async()=>backup});
  reload();
  for(const lang of ["en","ja"]) {
    actions.switchLanguage(lang); actions.openConversation();
    assert.equal(data.profile.levelIndex,remembered[lang]);
    assert.deepEqual(json(state().run),runs[lang],"Export/import retains each conversation stage, options, position and draft");
    actions.go("review");
    assert.ok(data.reviewCards.length>0);
    assert.ok(data.reviewCards.every(card=>card.courseId===conv(lang).id));
  }
  Object.assign(context,originalGlobals);
  // Previously saved v2 language states have no conversationLevel field.
  freshPersonal("이전 저장 호환");
  actions.start(); answer();
  const old=json(JSON.parse(storage.get("malssi-garden-v2")));
  for(const profile of old.profiles) for(const lang of ["en","ja"]) delete profile.languageStates[lang].conversationLevel;
  const oldRun=json(old.profiles[0].run), oldCount=old.profiles[0].answered;
  storage.set("malssi-garden-v2",JSON.stringify(old)); reload();
  assert.deepEqual(json(state().run),oldRun);
  assert.equal(data.stats.answered,oldCount);
  for(const lang of ["en","ja"]) assert.equal(data.profile.languageStates[lang].conversationLevel,0);
  // Missing stage memory in an already-selected conversation is inferred from that selection.
  actions.finishRun(); actions.select("conv-en",1);
  const infer=json(JSON.parse(storage.get("malssi-garden-v2")));
  delete infer.profiles[0].languageStates.en.conversationLevel;
  storage.set("malssi-garden-v2",JSON.stringify(infer)); reload();
  assert.equal(data.profile.languageStates.en.conversationLevel,1);
  actions.select("english",0); actions.openConversation();
  assert.equal(data.profile.levelIndex,1);
  context.confirm=()=>true;
  console.log("CONVERSATION_OK full-bank lessons, language isolation, stage memory/advance, exact resume, cancel/accept lesson+exam protection, no exam mode, old saves and export/import");
}

async function personalBackup() {
  freshPersonal("개인 백업 검증");
  let downloaded, clicked = 0;
  class DownloadURL extends URL {}
  DownloadURL.createObjectURL = blob => {downloaded=blob; return "blob:test-backup";};
  DownloadURL.revokeObjectURL = () => {};
  context.URL=DownloadURL; context.Blob=Blob;
  let attached;
  context.document={
    body:{append(link){attached=link;}},
    createElement:()=>({
      click(){assert.equal(this,attached);assert.ok(this.hidden);clicked++;},
      remove(){attached=null;}
    })
  };
  context.setTimeout=fn=>fn();
  const download = async () => {
    assert.equal(actions.exportData(),true);
    assert.equal(attached,null);
    assert.ok(downloaded instanceof Blob);
    return JSON.parse(await downloaded.text());
  };
  const restore = async value => {
    const text = JSON.stringify(value);
    await actions.importData({size:Buffer.byteLength(text),text:async()=>text});
  };
  const records = () => JSON.parse(storage.get("malssi-garden-v2")).profiles;
  actions.start(); answer();
  const older = await download();
  assert.equal(older.version,2);
  assert.equal(older.active,data.profile.id);
  assert.equal(older.profiles.length,1);
  assert.equal(older.backup.scope,"personal-with-archives");
  assert.match(older.backup.description,/보관/);
  actions.draft("newer personal work");
  const newer = JSON.parse(JSON.stringify(state()));
  let confirms=0;
  context.confirm=()=>{confirms++;return false;};
  await restore(older);
  assert.equal(confirms,1,"Replacing nonempty progress requires explicit confirmation");
  assert.equal(state().run.draft,"newer personal work");
  assert.equal(records().length,1,"Canceling restore is atomic");
  context.confirm=()=>{confirms++;return true;};
  await restore(older);
  assert.equal(screen,"settings");
  assert.equal(data.profile.id,older.active);
  assert.equal(state().run.draft,"");
  assert.equal(records().length,2);
  assert.equal(data.backupArchiveCount,1);
  assert.ok(records().some(p=>p.id!==older.active && p.run?.draft===newer.run.draft));
  const afterFirstRestore = records().length, prompts = confirms;
  await restore(older); await restore(older);
  assert.equal(records().length,afterFirstRestore,"Repeated imports do not create inaccessible duplicates");
  assert.equal(confirms,prompts,"An unchanged backup does not prompt again");
  const allSaved = await download();
  assert.equal(allSaved.profiles.length,2,"Download preserves inactive legacy/previous records");
  assert.equal(allSaved.backup.archivedRecords,1);
  assert.equal(allSaved.active,older.active);
  reload();
  assert.equal(data.profile.id,older.active);
  assert.equal(data.backupArchiveCount,1);
  freshPersonal("다른 기기 설치");
  await restore(allSaved);
  assert.equal(data.profile.id,allSaved.active);
  assert.equal(state().run.position,older.profiles[0].run.position);
  assert.deepEqual(state().run.options,older.profiles[0].run.options);
  assert.ok(records().some(p=>p.run?.draft==="newer personal work"));
  const restoredSize=records().length;
  await restore(allSaved);
  assert.equal(records().length,restoredSize);
  assert.equal(data.profiles,undefined);

  // A historical multi-record backup restores its saved active record, retaining the rest.
  freshPersonal("예전 백업 복원");
  const makeOld = (id,courseId,xp) => {
    const p=JSON.parse(JSON.stringify(blankRecord));
    p.id=id; p.name="이전 이름"; p.courseId=courseId; p.levelIndex=2; p.xp=xp;
    delete p.studyLang; delete p.languageStates;
    p.wordPrefs={lang:courseId==="japanese"?"ja":"en",level:2};
    return p;
  };
  const first=makeOld("old-first","english",11), chosen=makeOld("old-selected","japanese",37);
  const historical={version:2,active:chosen.id,profiles:[first,chosen]};
  await restore(historical);
  assert.equal(data.profile.id,chosen.id);
  assert.equal(data.profile.xp,37);
  assert.equal(data.studyLang,"ja");
  assert.equal(data.profile.wordPrefs.level,2);
  assert.equal(records().length,3);
  const historicalCount=records().length;
  await restore(historical);
  assert.equal(records().length,historicalCount);
  reload();
  assert.equal(data.profile.id,chosen.id,"Saved active beats a stale legacy session-storage selection");
  await restore({...historical,active:"missing-id"});
  assert.equal(data.profile.id,first.id,"Backups without a valid saved active select the first record");
  assert.ok(records().some(p=>p.id===chosen.id && p.xp===37));
  const changed={version:2,active:first.id,profiles:[{...first,xp:55}]};
  await restore(changed);
  assert.equal(data.profile.xp,55);
  assert.ok(records().some(p=>p.id!==first.id && p.archiveSourceId===first.id && p.xp===11));
  await restore(historical); await restore(changed);
  const alternatingCount=records().length;
  await restore(historical); await restore(changed);
  assert.equal(records().length,alternatingCount,"Alternating known versions reuses preserved snapshots");
  const preserved=await download();
  assert.ok(preserved.profiles.some(p=>p.xp===11));
  assert.ok(preserved.profiles.some(p=>p.xp===37));
  assert.ok(preserved.profiles.some(p=>p.xp===55));

  // Reimporting a mixed legacy queue must not create fresh migration IDs/options.
  freshPersonal("나");
  const mixedOld=makeOld("mixed-import","english",0);
  mixedOld.run={mode:"review",queue:["v1-0-0","v1-1-0","english-2","ja-hira-2"],
    position:1,score:2,draft:"legacy repeated draft",revealed:true,
    options:context.window.MALSSI_LEGACY[1].slice(0,4).map(row=>row[1]),
    grade:{index:0,correctIndex:0,correct:true},missed:[]};
  mixedOld.answered=2; mixedOld.correct=2;
  const mixedFile={version:2,active:mixedOld.id,profiles:[mixedOld]};
  await restore(mixedFile);
  const firstMixed=JSON.stringify(state().languageStates);
  assert.equal(records().length,1);
  await restore(mixedFile);
  assert.equal(records().length,1,"Migration is deterministic across repeated imports");
  assert.equal(JSON.stringify(state().languageStates),firstMixed);

  // A selected stage is a custom setting even before the first answer.
  freshPersonal("나");
  actions.select("english",2);
  const configuredBefore=storage.get("malssi-garden-v2");
  const full=Array.from({length:100},(_,i)=>({...JSON.parse(JSON.stringify(blankRecord)),id:"full-"+i,xp:i===0?1:0}));
  await restore({version:2,active:"full-0",profiles:full});
  assert.equal(storage.get("malssi-garden-v2"),configuredBefore,"Custom settings are not discarded as a throwaway installation");

  // Capacity is checked against the reconciled plan before replacement, without eviction.
  freshPersonal("나");
  await restore({version:2,active:"full-0",profiles:full});
  assert.equal(records().length,100,"A valid 100-record legacy backup restores on a pristine installation");
  assert.equal(data.profile.id,"full-0");
  const beforeCapacity=storage.get("malssi-garden-v2");
  await restore({version:2,profiles:[{...first,id:"new-over-capacity"}]});
  assert.equal(data.profile.id,"full-0");
  assert.equal(records().length,100);
  assert.equal(storage.get("malssi-garden-v2"),beforeCapacity);
  assert.match(data.notice,/보관/);
  await restore({version:2,active:"full-0",profiles:full});
  assert.equal(records().length,100,"A full backup can be restored idempotently at capacity");
  assert.equal(data.profile.id,"full-0");
  const beforeInvalid=storage.get("malssi-garden-v2");
  await actions.importData({size:1,text:async()=>"invalid json"});
  assert.equal(storage.get("malssi-garden-v2"),beforeInvalid);
  let readLarge=false;
  await actions.importData({size:8*1024*1024+1,text:async()=>{readLarge=true;return "{}";}});
  assert.equal(readLarge,false);
  assert.equal(storage.get("malssi-garden-v2"),beforeInvalid);

  freshPersonal("결합 용량 검증");
  const largeDb=JSON.parse(storage.get("malssi-garden-v2"));
  largeDb.profiles[0].padding="x".repeat(5*1024*1024);
  storage.set("malssi-garden-v2",JSON.stringify(largeDb)); reload();
  const largeBefore=storage.get("malssi-garden-v2");
  await restore({version:2,active:"large-other",profiles:[{...first,id:"large-other",padding:"y".repeat(5*1024*1024)}]});
  assert.equal(storage.get("malssi-garden-v2"),largeBefore,"A merged backup beyond the importable byte limit is rejected atomically");
  assert.match(data.notice,/백업 용량/);
  context.confirm=()=>true;
  assert.ok(clicked>=3);
  console.log("PERSONAL_OK no profile controls, active-record restore, archive-preserving roundtrip, cancel, deduplication and capacity");
}
function reviewPolish() {
  freshPersonal("복습과 이어하기");
  assert.equal(data.resumeQuestion,null);
  assert.equal(data.reviewRunMode,null);
  actions.start();
  answer();
  const wrongId=data.question.id;
  const correctIndex=data.question.options.indexOf(bank.get(wrongId).options[0]);
  actions.answer((correctIndex+1)%4);
  actions.go("home");
  const snapshot=JSON.stringify(state().run);
  assert.equal(data.resumeQuestion.id,wrongId);
  assert.equal(data.resumeQuestion.prompt,bank.get(wrongId).prompt);
  assert.equal(data.resumeQuestion.graded,true);
  assert.equal(data.resumeQuestion.correct,false);
  assert.equal(data.resumeQuestion.position,2);
  assert.equal(data.resumeQuestion.total,14);
  assert.equal(data.resumeQuestion.courseId,"english");
  assert.equal(data.reviewCards.length,0,"Home does not build the full historical review list");
  for (const key of ["model","answer","explain","audio","options","criteria","draft"])
    assert.equal(data.resumeQuestion[key],undefined,"Resume cards do not reveal "+key);
  actions.go("review");
  assert.equal(data.resumeQuestion,null,"The specific resume view model is home-only");
  assert.equal(data.reviewRunMode,"lesson");
  assert.equal(data.due,1);
  assert.equal(data.reviewCards.filter(c=>c.status==="due").length,1);
  assert.equal(data.reviewCards.filter(c=>c.status==="scheduled").length,1);
  const answered=data.stats.answered;
  actions.start("review");
  assert.equal(screen,"quiz");
  assert.equal(JSON.stringify(state().run),snapshot,"Review cannot overwrite or silently park an existing lesson");
  assert.equal(data.stats.answered,answered);
  actions.next();
  actions.go("home");
  assert.equal(data.resumeQuestion.graded,false);
  assert.equal(data.resumeQuestion.correct,null);
  assert.equal(data.resumeQuestion.position,3);
  assert.equal(data.resumeQuestion.prompt,bank.get(state().run.queue[2]).prompt);
  actions.switchLanguage("ja");
  assert.equal(data.resumeQuestion,null,"Inactive-language sessions do not appear on the current home");
  actions.switchLanguage("en");
  assert.equal(data.resumeQuestion.position,3);

  freshPersonal("철자 모름 처리");
  actions.select("vocab",0); actions.start();
  const beforeNonType=data.stats.answered;
  actions.unknownType();
  assert.equal(data.stats.answered,beforeNonType,"Unknown typing cannot grade an objective question");
  while (data.question.kind!=="type") answer();
  const typed=bank.get(data.question.id), before=data.stats.answered, beforeCorrect=data.stats.correct, xp=data.profile.xp;
  assert.equal(state().run.draft,"");
  actions.type("");
  assert.equal(data.stats.answered,before);
  actions.unknownType();
  assert.equal(data.run.grade.correct,false);
  assert.equal(data.stats.answered,before+1);
  assert.equal(data.stats.correct,beforeCorrect);
  assert.equal(data.profile.xp,xp,"Explicit unknown does not deduct points");
  assert.equal(state().run.draft,"");
  assert.equal(state().cards[typed.id].streak,0);
  assert.equal(state().cards[typed.id].due,now);
  actions.unknownType(); actions.type(typed.model);
  assert.equal(data.stats.answered,before+1,"Unknown and subsequent submit cannot double-grade");
  actions.finishRun();
  assert.equal(data.result.misses.length,1);
  assert.equal(data.result.misses[0].id,typed.id);
  assert.equal(data.result.misses[0].answer,typed.model);
  assert.equal(data.result.misses[0].explain,typed.explain);
  actions.go("review");
  const dueCard=data.reviewCards.find(c=>c.id===typed.id);
  assert.equal(dueCard.status,"due");
  assert.equal(dueCard.kind,"type");
  assert.equal(dueCard.context,typed.context);
  assert.equal(dueCard.answer,typed.model);
  assert.equal(dueCard.explain,typed.explain);
  assert.equal(data.reviewRunMode,null);
  actions.start("review");
  assert.deepEqual(Array.from(data.run.queue),[typed.id]);
  actions.type(typed.model); actions.next();
  assert.equal(data.result.score,1);
  assert.equal(data.due,0);
  freshPersonal("실전 답 가림");
  actions.select("toeic",0); actions.start("exam");
  const examAnswer=bank.get(data.question.id).options[0];
  actions.answer(data.question.options.indexOf(examAnswer));
  actions.go("home");
  assert.equal(data.resumeQuestion.graded,true);
  assert.equal(data.resumeQuestion.correct,null,"Paused exam resume cards do not reveal correctness");
  assert.equal(data.reviewCards.length,0);
  console.log("REVIEW_OK safe concrete resume, separate scheduled/due cards, canonical answers/explanations, existing-run preservation and explicit unknown typing");
}
function finishAndReview() {
  freshPersonal("진행 수업과 복습");
  let confirmations=0, confirmationText="";
  context.confirm=text=>{confirmations++;confirmationText=text;return false;};
  actions.start();
  for (let i=0;i<12;i++) answer(i!==0);
  assert.equal(data.question.kind,"speak");
  actions.draft("unsubmitted speaking draft to preserve on cancel");
  actions.reveal();
  const originalId=state().run.id;
  actions.go("review");
  assert.equal(data.due,1);
  assert.equal(data.reviewRunMode,"lesson");
  const originalRun=JSON.stringify(state().run), originalResult=JSON.stringify(state().result);
  const answered=data.stats.answered, correct=data.stats.correct, xp=data.profile.xp, sessions=data.stats.sessions;
  actions.finishAndReview();
  assert.equal(confirmations,1);
  assert.match(confirmationText,/채점한 답/);
  assert.match(confirmationText,/제출하지 않은 답과 초안/);
  assert.equal(screen,"review");
  assert.equal(JSON.stringify(state().run),originalRun,"Cancel preserves every run, draft, reveal and grade field");
  assert.equal(JSON.stringify(state().result),originalResult);
  assert.equal(data.profile.xp,xp);
  assert.equal(data.stats.sessions,sessions);
  assert.equal(data.stats.answered,answered);

  const rendered=[], originalRender=context.window.MalssiUI.render;
  context.window.MalssiUI.render=(view,model,handlers)=>{rendered.push(view);originalRender(view,model,handlers);};
  context.confirm=text=>{confirmations++;confirmationText=text;return true;};
  actions.finishAndReview();
  context.window.MalssiUI.render=originalRender;
  assert.equal(confirmations,2);
  assert.equal(screen,"quiz");
  assert.ok(rendered.length>0 && rendered.every(view=>view==="quiz"),"Accepted transition has no intermediate results screen");
  assert.equal(data.run.mode,"review");
  assert.notEqual(state().run.id,originalId);
  assert.deepEqual(Array.from(data.run.queue),["english-1"]);
  assert.equal(data.run.position,0);
  assert.equal(data.run.grade,null);
  assert.equal(data.run.draft,"");
  assert.equal(data.run.revealed,false);
  assert.equal(data.stats.answered,answered,"Finishing does not re-grade the already submitted answers");
  assert.equal(data.stats.correct,correct);
  assert.equal(data.stats.sessions,sessions+1);
  assert.equal(data.profile.xp,xp+5+5*correct);
  assert.equal(data.result.mode,"lesson");
  assert.equal(data.result.length,12);
  assert.equal(data.result.score,11);
  const acceptedXp=data.profile.xp, acceptedSessions=data.stats.sessions, newRun=JSON.stringify(state().run);
  actions.finishAndReview();
  assert.equal(confirmations,2,"Double-click cannot confirm or complete the new review session");
  actions.go("review");
  actions.finishAndReview();
  assert.equal(confirmations,2,"A review run itself is not eligible for replacement");
  assert.equal(JSON.stringify(state().run),newRun);
  assert.equal(data.profile.xp,acceptedXp);
  assert.equal(data.stats.sessions,acceptedSessions);
  actions.resume(); answer();
  assert.equal(data.stats.answered,answered+1);
  assert.equal(data.stats.sessions,acceptedSessions+1);
  assert.equal(data.profile.xp,acceptedXp+10,"Only the separate completed review earns its own bonus");

  freshPersonal("복습 없는 진행 수업");
  actions.start(); answer(); actions.draft("no due draft"); actions.go("review");
  const noDue=JSON.stringify(state().run), beforeNoDue=confirmations;
  actions.finishAndReview();
  assert.equal(confirmations,beforeNoDue);
  assert.equal(JSON.stringify(state().run),noDue,"No due review leaves the lesson untouched");

  freshPersonal("실전에서 복습으로");
  actions.select("toeic",0); actions.start("exam"); answer(false);
  const examRun=JSON.stringify(state().run), beforeWrongView=confirmations;
  actions.finishAndReview();
  assert.equal(confirmations,beforeWrongView);
  assert.equal(JSON.stringify(state().run),examRun,"Only the review screen can initiate this transition");
  actions.go("review"); actions.finishAndReview();
  assert.equal(data.run.mode,"review");
  assert.equal(data.result.mode,"exam");
  assert.equal(data.result.length,1);
  assert.equal(data.result.score,0);
  assert.equal(data.stats.answered,1);
  assert.equal(data.stats.sessions,1);
  assert.equal(data.profile.xp,5);

  freshPersonal("아직 답하지 않은 수업 마치기");
  actions.start(); answer(false); actions.finishRun();
  const previousXp=data.profile.xp, previousSessions=data.stats.sessions;
  actions.start(); actions.draft("unsubmitted new lesson"); actions.go("review");
  actions.finishAndReview();
  assert.equal(data.run.mode,"review");
  assert.equal(data.profile.xp,previousXp,"A wholly unsubmitted lesson earns no completion bonus");
  assert.equal(data.stats.sessions,previousSessions);
  assert.equal(data.stats.answered,1);
  context.confirm=()=>true;
  console.log("FINISH_REVIEW_OK explicit cancel/accept, atomic lesson/exam transition, saved grades, discarded unsubmitted draft and one-time bonus");
}
legacyCompatibility().then(languageCompatibility).then(conversationCompatibility).then(personalBackup).then(reviewPolish).then(finishAndReview).then(focusedSessions).catch(error => {console.error(error); process.exitCode = 1;});
console.log(
  "LEARNING_OK",
  bank.size,
  "distinct questions",
  checked,
  "responses",
  sessions,
  "completed sessions",
);

function focusedSessions() {
// Focused sessions exercise the same store, grading, resume and results as regular lessons.
freshPersonal("회화 상황과 갈래 보존");
{
  const course=allCourses.find(c=>c.id==="conv-en");
  const items=course.levels[0].items.slice(0,3);
  actions.startScenario(items[0].id);
  assert.deepEqual(Array.from(data.run.queue),Array.from(items,q=>q.id));
  for(let i=0;i<2;i++){answer(true);actions.next();}
  const fork=items[2];
  actions.chooseBranch(fork.id,1);
  assert.equal(data.question.audio,fork.branches[1].audio);
  actions.draft("내 메모");
  reload();
  assert.equal(data.question.branchIndex,1);
  assert.equal(data.run.draft,"내 메모");
  actions.reveal();actions.chooseBranch(fork.id,0);
  assert.equal(data.question.model,fork.branches[1].model);
  actions.self(false);actions.next();
  assert.equal(data.result.misses[0].answer,fork.branches[1].model);
  assert.equal(data.result.practice.scene,fork.scenario);
  actions.go("review");
  assert.equal(data.reviewCards.find(c=>c.id===fork.id).explain,fork.branches[1].explain);
}
freshPersonal("시험 유형의 새 지문");
{
  const course=allCourses.find(c=>c.id==="toeic");
  const item=course.levels[0].items.find(q=>q.skill && q.setId);
  actions.startSkill(course.id,0,item.skill);
  const firstIds=Array.from(data.run.queue);
  const firstSet=bank.get(firstIds[0]).setId;
  assert.ok(firstIds.every(id=>bank.get(id).setId===firstSet));
  answer(false);actions.finishRun();
  assert.ok(data.practiceGroups.find(g=>g.skill===item.skill).freshSets>=1);
  actions.startSkill(course.id,0,item.skill);
  assert.ok(data.run.queue.every(id=>bank.get(id).setId!==firstSet));
  assert.equal(data.profile.courseId,course.id);
}
console.log("FOCUSED_PRACTICE_OK selected scenario, branch/reload/result, missed skill with genuinely unseen set");

freshPersonal("조건 적용 연습");
{
  const applied=allCourses.find(c=>c.id==="toefl").levels[3].appliedReading;
  actions.startReadingLab("toefl",3);
  assert.equal(data.run.length,3);
  const first=Array.from(data.run.queue);
  for(const id of first) {
    const item=applied.find(q=>q.id===id);
    actions.answer(data.question.options.indexOf(item.options[0]));
    actions.next();
  }
  assert.equal(data.result.score,3);
  assert.equal(data.result.practice.applied,true);
  reload();
  actions.startReadingLab("toefl",3);
  assert.ok(data.run.queue.every(id=>!first.includes(id)));
}
freshPersonal("실전 연습 유형별 정오표");
actions.select("jlpt",0);
actions.start("exam");
answer(false); actions.next(); answer(true); actions.finishRun();
assert.equal(data.result.skillScores.reduce((n,g)=>n+g.answered,0),2);
assert.equal(data.result.skillScores.reduce((n,g)=>n+g.correct,0),1);
actions.go("records");
assert.ok(data.weakSkills.some(g=>g.courseId==="jlpt" && g.missed>0));
console.log("APPLIED_SESSION_OK offline bank IDs, result, next unseen variants and save compatibility");

}
