/* The curriculum is read-only. A saved session references stable question ids. */
(() => {
  "use strict";
  // Do not validate saved answers or open a partial lesson if a first-load
  // script or stylesheet failed. install.js can offer a safe retry instead.
  const page=window.document;
  if(page?.querySelector?.('script[src^="learn-"]')){
    if(!window.MALSSI_WORD_INDEX || page.querySelector('script[src^="learn-"]:not([data-loaded])'))return;
    // A failed load can still leave link.sheet present. Verify the final
    // rule from both of our stylesheets, ignoring unrelated injected CSS.
    const css=window.getComputedStyle(page.documentElement);
    if(["--study-shell","--study-activities"].some(name=>css.getPropertyValue(name).trim()!=="ready"))return;
  }else if(page?.querySelector?.('script[src="word-index.js"]') && !window.MALSSI_WORD_INDEX)return;
  const courses = window.MALSSI_COURSES;
  const languages = courses.some(c => /^ko(?:-|$)/i.test(c.lang || "")) ? ["en","ja","ko"] : ["en","ja"];
  const dictionaryIndex = new Map(Object.entries(window.MALSSI_WORD_INDEX || {}).map(([id,term]) =>
    [id,{id,term,lang:id.slice(4,6),type:"dictionary"}]));
  // Only identity checks and exposure tracking use the compact headword index.
  // Exercises always receive the full, validated catalog via MALSSI_WORDS.
  if(dictionaryIndex.size) Object.freeze(window.MALSSI_WORDS);
  const words = dictionaryIndex.size ? [...window.MALSSI_WORDS,...dictionaryIndex.values()] : window.MALSSI_WORDS;
  const memory = window.WordMemory;
  const wordLevels = {
    ko: courses.find(c => c.id === "korean")?.levels.map(l => l.title) || [],
    en: courses.find(c => c.id === "vocab").levels.map(l => l.title),
    ja: ["첫 생활 단어", "일상과 약속", "경험과 설명", "사회와 일", "논설과 비평"],
  };
  if (dictionaryIndex.size || window.MALSSI_LEXICON?.length) for (const lang of ["en","ja"])
    wordLevels[lang].push("확장 사전 · 난도 미분류");
  const wordSources = new Map();
  for (const entry of words) {
    if (!entry.sourceId) continue;
    wordSources.set(entry.sourceId, entry.id);
    wordSources.set(entry.sourceId.replace(/-recall$/, "-meaning"), entry.id);
  }
  let wordFeedback = null;
  let shownWord = null;
  let extraWord = false;
  // A short guided round is separate from WordMemory's unassisted checks.
  // Runtime state never changes the saved record schema or legacy baselines.
  let youngWord = null, youngRound = null;
  const isYoungWord = entry => entry?.lang === "ko" && entry.level === 0 && entry.type !== "dictionary";
  const byCourse = new Map(courses.map((course) => [course.id, course]));
  const courseLang = id => /^ko(?:-|$)/i.test(byCourse.get(id)?.lang || "") || id === "korean" || id === "topik" ? "ko" : /^ja(?:-|$)/i.test(byCourse.get(id)?.lang || "") ? "ja" : "en";
  const conversationId = lang => lang === "ja" ? "conv-ja" : "conv-en";
  const isConversation = id => id === "conv-en" || id === "conv-ja";
  const isExamCourse = id => ["toeic", "toefl", "jlpt", "topik"].includes(id);
  const defaultLanguage = lang => ({courseId:lang === "ko" ? "korean" : lang === "ja" ? "japanese" : "english",
    levelIndex:0, run:null, result:null, wordLevel:0, wordDraft:null, conversationLevel:0});
  const bank = new Map();
  const graph = new Map();
  const node = (course, level) => course + "/" + level;
  courses.forEach((course) =>
    course.levels.forEach((level, index) => {
      [...level.items,...(level.appliedReading || [])].forEach((item) =>
        bank.set(item.id, { item, course, level, index }),
      );
      const next =
        index + 1 < course.levels.length
          ? [[course.id, index + 1]]
          : course.id === "english"
            ? [
                ["toeic", 0],
                ["toefl", 0],
                ["conv-en", 0],
              ]
            : course.id === "japanese"
              ? [["jlpt", 0], ["conv-ja", 0]]
              : course.id === "vocab"
                ? [["english", 3]]
                : [];
      graph.set(node(course.id, index), next.filter(([id]) => byCourse.has(id)));
    }),
  );
  const priorCourses = ["english", "japanese", "toeic", "toefl", "jlpt"];
  (window.MALSSI_LEGACY || []).forEach((rows, c) =>
    rows.forEach(([prompt, correct, explain], i) => {
      const course = byCourse.get(priorCourses[c]);
      const options = [
        correct,
        ...rows
          .map((row) => row[1])
          .filter((text) => text !== correct)
          .slice(0, 3),
      ];
      bank.set("v1-" + c + "-" + i, {
        course,
        index: 0,
        level: course.levels[0],
        item: { id: "v1-" + c + "-" + i, prompt, options, explain },
      });
    }),
  );
  const KEY = "malssi-garden-v2";
  const SESSION = "malssi-active-profile";
  const DURATIONS = [5, 10, 20]; // Accepted only for legacy saved profiles.
  const DAY = 86400000;
  const date = (offset = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
  };
  const uniqueId = () =>
    globalThis.crypto?.randomUUID?.() ||
    Date.now().toString(36) + Math.random().toString(36).slice(2);
  const fresh = (name) => ({
    id: uniqueId(),
    name,
    courseId: "english",
    levelIndex: 0,
    xp: 0,
    days: [],
    cards: {},
    sessions: 0,
    answered: 0,
    correct: 0,
    daily: {},
    run: null,
    result: null,
  });
  const shuffle = (values) => {
    const output = [...values];
    for (let i = output.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [output[i], output[j]] = [output[j], output[i]];
    }
    return output;
  };
  function stableShuffle(values, key) {
    const output = [...values]; let seed = 2166136261;
    for (const ch of key) seed = Math.imul(seed ^ ch.charCodeAt(0),16777619);
    for (let i=output.length-1;i>0;i--) {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      const j = seed % (i+1);
      [output[i],output[j]] = [output[j],output[i]];
    }
    return output;
  }
  const validCount = (v) => Number.isSafeInteger(v) && v >= 0;
  const plain = (value) =>
    value !== null && typeof value === "object" && !Array.isArray(value);
  const dateKey = (value) =>
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const validPostcardDay = value => {
    if (!dateKey(value)) return false;
    const parsed = new Date(value + "T00:00:00Z");
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
  };
  // One last completion date per picture and language, never an unbounded play log.
  const validPostcards = value => value === undefined || (plain(value) && Object.keys(value).length <= 3 &&
    Object.entries(value).every(([lang,cards]) => languages.includes(lang) && plain(cards) &&
      Object.keys(cards).length <= 12 && Object.entries(cards).every(([index,day]) =>
        /^(?:[0-9]|1[01])$/.test(index) && validPostcardDay(day))));
  const validPostcardRecall = value => value === undefined || (plain(value) && Object.keys(value).length <= 3 &&
    Object.entries(value).every(([lang,spots]) => languages.includes(lang) && plain(spots) &&
      Object.keys(spots).length <= 48 && Object.entries(spots).every(([spot,day]) =>
        /^(?:[0-9]|[1-3][0-9]|4[0-7])$/.test(spot) && validPostcardDay(day))));
  function listenBand(band) {
    const match=/^(phrases-)?(ko|en|ja)(0|[1-9]\d*)$/.exec(band), api=window.GradedVocab;
    if(!match || !languages.includes(match[2]) || !api?.labels?.[match[2]]?.[Number(match[3])]) return null;
    return {lang:match[2],level:Number(match[3]),phrases:!!match[1]};
  }
  function validListenId(id,band) {
    const tier=listenBand(band), api=window.GradedVocab;
    if(!tier || typeof id!=="string") return false;
    if(tier.phrases) {
      const phrase=/^phrase-(ko|en|ja)(0|[1-9]\d*)-([0-2])([0-2])$/.exec(id);
      const source=tier.lang==="ko"?tier.level:tier.lang==="ja"?tier.level%5:tier.level<=6?tier.level:tier.level-6;
      // Phrase backups are independent of loaded lesson/media assets. New
      // submissions additionally require ListeningDeck.sentence below.
      return !!phrase && phrase[1]===tier.lang && Number(phrase[2])===source;
    }
    if(!/^(?:ko|en|ja|learn-ko)\/[^\u0000-\u001f]{1,140}$/u.test(id)) return false;
    const prefix=tier.lang==="ko" && tier.level>=api.coreLevels.ko ? "learn-ko" : tier.lang;
    if(!id.startsWith(prefix+"/")) return false;
    const entry=api.getEntry(id);
    // A backup can open before its vocabulary script. Validate against the full
    // band once loaded; never discard a legitimate unloaded band's local work.
    return entry ? entry.band===band : !api.deck(tier.lang,tier.level);
  }
  const storyOption=n=>Number.isInteger(n) && n>=0 && n<3;
  // At most one three-order round per language and difficulty. A transcript
  // remains assisted even if the tab is closed before the learner picks a cup.
  const orderSet=ids=>Array.isArray(ids) && ids.length===3 && new Set(ids).size===3 &&
    Array.from(ids).every(n=>Number.isInteger(n) && n>=0 && n<9);
  const validCounter=value=>value===undefined || (plain(value) &&
    Object.entries(value).every(([key,row])=>/^(?:ko|en|ja)[0-2]$/.test(key) && plain(row) &&
      validPostcardDay(row.day) && storyOption(row.art) && orderSet(row.ids) &&
      (row.previous===undefined?Object.keys(row).length===5:
        Object.keys(row).length===6 && orderSet(row.previous) && row.previous.every(id=>!row.ids.includes(id))) &&
      Array.isArray(row.picks) && row.picks.length<=3 &&
      Array.from(row.picks).every(pick=>pick===-1 || storyOption(pick)) &&
      typeof row.read==="boolean" && (row.read?row.picks.length<3:row.picks.length>0)));
  const storyKey=key=>{
    const match=/^((?:ko|en|ja)(?:0|[1-9]\d*))-[0-2]$/.exec(key);
    return !!match && !!listenBand(match[1]);
  };
  const validStoryHints=value=>value===undefined || (plain(value) &&
    Object.entries(value).every(([key,hint])=>storyKey(key) && plain(hint) &&
      Object.keys(hint).length===3 && validPostcardDay(hint.day) &&
      storyOption(hint.slot) && storyOption(hint.variant)));
  const validStoryChecks=value=>value===undefined || (plain(value) &&
    Object.entries(value).every(([key,attempt])=>{
      return storyKey(key) && plain(attempt) &&
        Object.keys(attempt).every(k=>["day","pick","slot","variant"].includes(k)) &&
        validPostcardDay(attempt.day) && storyOption(attempt.pick) &&
        (attempt.slot===undefined || storyOption(attempt.slot)) &&
        (attempt.variant===undefined || storyOption(attempt.variant));
    }));
  const validListenPins=value=>value===undefined || (plain(value) &&
    Object.entries(value).every(([key,pin])=>listenBand(key)?.phrases && plain(pin) &&
      Object.keys(pin).length===2 && validPostcardDay(pin.day) && validListenId(pin.id,key)));
  // An intervening review changes the latest score but must not rewind the
  // next lesson. Only hold the last word id, only while resuming a detour.
  const validListenResume = (value,practice) => value===undefined || (plain(value) &&
    Object.entries(value).every(([band,id])=>listenBand(band)?.phrases===false &&
      Object.hasOwn(practice || {},band) && validListenId(id,band)));
  const validListenPractice = value => value === undefined || (plain(value) &&
    Object.entries(value).every(([band,record]) => listenBand(band) && plain(record) &&
      Object.keys(record).length===3+Number(listenBand(band).phrases && record.solved!==undefined) &&
      validCount(record.serial) && record.serial>0 && plain(record.last) && Object.keys(record.last).length===4 &&
      validPostcardDay(record.last.day) && Array.isArray(record.last.ids) && record.last.ids.length>=1 &&
      record.last.ids.length<=(listenBand(band).phrases?3:5) &&
      new Set(record.last.ids).size===record.last.ids.length && Array.from(record.last.ids).every(id=>validListenId(id,band)) &&
      validCount(record.last.hits) && validCount(record.last.heard) && record.last.heard>=1 &&
      record.last.hits<=record.last.heard && record.last.heard<=record.last.ids.length &&
      plain(record.pending) && Object.keys(record.pending).length<=30 &&
      Object.entries(record.pending).every(([id,day])=>validListenId(id,band) && validPostcardDay(day)) &&
      (record.solved===undefined || (listenBand(band).phrases && Array.isArray(record.solved) && record.solved.length<=9 &&
        new Set(record.solved).size===record.solved.length && Array.from(record.solved).every(id=>
          validListenId(id,band) && !Object.hasOwn(record.pending,id))))));
  const paperKey = (course,level,form) => course + ":" + level + ":" + form;
  const validPaperAttempt = a => plain(a) && dateKey(a.day) &&
    [a.score,a.answered,a.total].every(validCount) && a.answered > 0 && a.score <= a.answered && a.answered <= a.total;
  const validPaperHistory = h => h === undefined || (plain(h) && Object.keys(h).length <= 250 &&
    Object.entries(h).every(([key,v]) => /^[a-z-]+:\d+:[AB]$/.test(key) && plain(v) &&
      validCount(v.attempts) && v.attempts > 0 && validPaperAttempt(v.first) && validPaperAttempt(v.last)));
  const validSkillScores = scores => Array.isArray(scores) && scores.length <= 100 &&
    scores.every(s=>plain(s) && typeof s.skill==="string" && s.skill.length<=150 &&
      validCount(s.answered) && validCount(s.correct) && s.correct<=s.answered);
  const validWrongAnswers = r => r.wrongAnswers === undefined || (plain(r.wrongAnswers) &&
    Array.isArray(r.missed) && Object.entries(r.wrongAnswers).every(([id,value]) => {
      const q=bank.get(id)?.item;
      return q && r.missed.includes(id) && (q.kind==="type" ?
        typeof value==="string" && value.length<=120 :
        Number.isInteger(value) && value>0 && value<q.options?.length);
    }));
  const validResult = result => result === null || (plain(result) && validWrongAnswers(result) &&
    [result.score,result.length,result.xp].every(validCount) &&
    (result.paper === undefined || (
      ["A","B"].includes(result.paper) && result.mode === "exam" &&
      validCount(result.answeredCount) && result.answeredCount <= result.length &&
      result.unansweredCount === result.length - result.answeredCount &&
      result.score <= result.answeredCount && Array.isArray(result.paperItems) &&
      result.paperItems.length === result.length && new Set(result.paperItems).size === result.length &&
      result.paperItems.every(id => {
        const entry = bank.get(id);
        return entry?.item.advancedPaper === result.paper && entry.course.id === result.courseId &&
          entry.index === result.levelIndex && entry.item.options?.length;
      }) && Array.isArray(result.missed) && result.missed.every(id => result.paperItems.includes(id))
    )) &&
    (result.skillScores === undefined || validSkillScores(result.skillScores)));
  const validWordDraft = draft => draft === undefined || draft === null ||
    (plain(draft) && words.some(w => w.id === draft.id) &&
      ["learn","practice","check","again"].includes(draft.mode) &&
      typeof draft.text === "string" && draft.text.length <= 6000);
  function validateRun(r) {
    if (r === null) return true;
    if (
      !plain(r) ||
      !["review", "lesson", "exam"].includes(r.mode) ||
      !Array.isArray(r.queue) ||
      !r.queue.length ||
      !r.queue.every((id) => bank.has(id)) ||
      !validCount(r.position) ||
      r.position >= r.queue.length ||
      !validCount(r.score) ||
      r.score > r.position + 1 ||
      r.score < Number(!!r.grade?.correct) ||
      typeof r.draft !== "string" ||
      r.draft.length > 6000
    )
      return false;
    if (!validWrongAnswers(r)) return false;
    if (r.skillScores !== undefined && !validSkillScores(r.skillScores)) return false;
    if (r.paper !== undefined && (!["A","B"].includes(r.paper) || r.mode !== "exam" ||
        !validCount(r.deadline) || !r.queue.every(id => {
          const entry = bank.get(id);
          return entry.course.id === r.courseId && entry.index === r.levelIndex &&
            entry.item.advancedPaper === r.paper && entry.item.options?.length;
        }))) return false;
    if (r.mode === "exam" && r.queue.some(id => isConversation(bank.get(id).course.id))) return false;
    if ((r.carriedAnswered !== undefined && !validCount(r.carriedAnswered)) ||
        (r.carriedScore !== undefined && (!validCount(r.carriedScore) ||
          r.carriedScore > (r.carriedAnswered || 0)))) return false;
    if (
      r.deadline !== undefined &&
      (!validCount(r.deadline) ||
        !Number.isFinite(new Date(r.deadline).getTime()))
    )
      return false;
    if (
      r.missed !== undefined &&
      (!Array.isArray(r.missed) || !r.missed.every((id) => bank.has(id)))
    )
      return false;
    const currentId = r.queue[r.position];
    const currentItem = bank.get(currentId).item;
    if (r.branchIndex !== undefined && !(Number.isInteger(r.branchIndex) && currentItem.branches?.[r.branchIndex])) return false;
    const expected = currentItem.options || [];
    const allowed = currentId.startsWith("v1-")
      ? window.MALSSI_LEGACY[Number(currentId.split("-")[1])].map(
          (row) => row[1],
        )
      : expected;
    if (
      !Array.isArray(r.options) ||
      new Set(r.options).size !== r.options.length ||
      expected.length !== r.options.length ||
      (expected.length && !r.options.includes(expected[0])) ||
      !r.options.every((value) => allowed.includes(value))
    )
      return false;
    return (
      r.grade === null ||
      (plain(r.grade) &&
        typeof r.grade.correct === "boolean" &&
        (expected.length
          ? Number.isInteger(r.grade.index) &&
            r.grade.index >= 0 &&
            r.grade.index < expected.length &&
            r.grade.correctIndex === r.options.indexOf(expected[0]) &&
            r.grade.correct === (r.grade.index === r.grade.correctIndex)
          : r.grade.index === null))
    );
  }
  function validate(db) {
    if (
      db?.version !== 2 ||
      !Array.isArray(db.profiles) ||
      !db.profiles.length ||
      db.profiles.length > 100 ||
      new Set(db.profiles.map((p) => p?.id)).size !== db.profiles.length
    )
      throw Error("format");
    for (const p of db.profiles) {
      if (
        !plain(p) ||
        typeof p.id !== "string" ||
        !p.id ||
        p.id.length > 100 ||
        (p.startModes!==undefined && (!plain(p.startModes) || Object.entries(p.startModes).some(([k,v])=>
          !languages.includes(k) || !["auto","graded","flash","words","basics","trip","courses"].includes(v)))) ||
        typeof p.name !== "string" ||
        !p.name.trim() ||
        p.name.length > 32 ||
        !Number.isInteger(p.levelIndex) ||
        !byCourse.get(p.courseId)?.levels[p.levelIndex] ||
        (p.minutes !== undefined && !DURATIONS.includes(p.minutes)) ||
        ![p.xp, p.sessions, p.answered, p.correct].every(validCount) ||
        (p.foundation !== undefined && (!plain(p.foundation) || Object.entries(p.foundation).some(([lang,keys]) =>
          !languages.includes(lang) || !Array.isArray(keys) || keys.length>64 || new Set(keys).size!==keys.length ||
          keys.some(key=>typeof key!=="string" || !/^\d-\d{1,2}$/.test(key))))) ||
        !Array.isArray(p.days) ||
        !p.days.every(dateKey) ||
        !plain(p.cards) ||
        !validPaperHistory(p.paperHistory) ||
        !plain(p.daily) ||
        !memory.valid(p.wordMemory) ||
        (p.wordRounds!==undefined && !window.WordRound?.valid(p)) ||
        (p.soundDay!==undefined && (!window.SoundPairs?.validSet(p.soundDay) || !dateKey(p.soundDay.day))) ||
        (p.kanaSoundDay!==undefined && (!window.SoundPairs?.forLanguage("ja").validSet(p.kanaSoundDay) || !dateKey(p.kanaSoundDay.day))) ||
        (p.picnicDays !== undefined && (!Array.isArray(p.picnicDays) || !p.picnicDays.every(dateKey) ||
          new Set(p.picnicDays).size !== p.picnicDays.length)) ||
        !validPostcards(p.postcards) || !validPostcardRecall(p.postcardRecall) || !validCounter(p.counterDays) ||
        !validListenPractice(p.listenPractice) || !validListenResume(p.listenResume,p.listenPractice) ||
        !validListenPins(p.listenPins) || !validStoryChecks(p.storyChecks) || !validStoryHints(p.storyHints) ||
        (p.cafePractice !== undefined && (!plain(p.cafePractice) || !dateKey(p.cafePractice.day) ||
          !validCount(p.cafePractice.lesson) || p.cafePractice.lesson >= 6 || Object.keys(p.cafePractice).length !== 2)) ||
        (p.cafeHistory !== undefined && !window.Cafe.valid(p.cafeHistory)) ||
        (p.signTrips !== undefined && !window.Signs.valid(p.signTrips)) ||
        (p.trips !== undefined && !window.StudyTrip?.valid(p.trips)) ||
        (p.gradedVocab !== undefined && !window.GradedVocab?.valid(p.gradedVocab)) ||
        (p.flashCards !== undefined && (!window.Flash || !window.Flash.valid(p.flashCards))) ||
        (p.pictureCards !== undefined && (!window.PictureCards || !window.PictureCards.valid(p.pictureCards))) ||
        (p.studyLang !== undefined && !languages.includes(p.studyLang)) ||
        (p.studyLang !== undefined && p.languageStates !== undefined && courseLang(p.courseId) !== p.studyLang) ||
        !validWordDraft(p.wordDraft) ||
        (p.languageStates !== undefined && (!plain(p.languageStates) ||
          !languages.every(lang => {
            if (lang === "ko" && !Object.hasOwn(p.languageStates,lang)) return p.studyLang !== lang;
            const s = p.languageStates[lang];
            return plain(s) && byCourse.has(s.courseId) && courseLang(s.courseId) === lang &&
              Number.isInteger(s.levelIndex) && !!byCourse.get(s.courseId).levels[s.levelIndex] &&
              validateRun(s.run) && (!s.run || s.run.queue.every(id => courseLang(bank.get(id).course.id) === lang)) &&
              validResult(s.result) && Number.isInteger(s.wordLevel) && !!wordLevels[lang][s.wordLevel] &&
              (s.pickedWordLevel===undefined || s.pickedWordLevel===true) && validWordDraft(s.wordDraft) &&
              (s.conversationLevel === undefined || (Number.isInteger(s.conversationLevel) &&
                (lang === "ko" ? s.conversationLevel === 0 : !!byCourse.get(conversationId(lang))?.levels[s.conversationLevel])));
          }))) ||
        (p.wordPrefs !== undefined &&
          (!plain(p.wordPrefs) || !languages.includes(p.wordPrefs.lang) ||
            !Number.isInteger(p.wordPrefs.level) ||
            !wordLevels[p.wordPrefs.lang][p.wordPrefs.level])) ||
        !Object.entries(p.daily).every(
          ([d, n]) => dateKey(d) && validCount(n),
        ) ||
        !Object.entries(p.cards).every(
          ([id, c]) =>
            bank.has(id) &&
            plain(c) &&
            [c.streak, c.due, c.seen].every(validCount) &&
            (c.triedBranches === undefined || (Array.isArray(c.triedBranches) &&
              c.triedBranches.every(i=>Number.isInteger(i) && bank.get(id).item.branches?.[i]))),
        ) ||
        !validateRun(p.run) ||
        !validResult(p.result)
      )
        throw Error("profile");
    }
    return db;
  }
  function setQuestion(r) {
    delete r.branchIndex;
    r.options = shuffle(bank.get(r.queue[r.position]).item.options || []);
    r.grade = null;
    r.revealed = false;
    r.draft = "";
  }
  function saveLanguage(p) {
    if (!p.languageStates || !p.studyLang) return;
    p.languageStates[p.studyLang] = {
      courseId:p.courseId, levelIndex:p.levelIndex, run:p.run, result:p.result,
      wordLevel:p.wordPrefs?.level ?? 0, wordDraft:p.wordDraft || null,
      ...(p.languageStates[p.studyLang]?.pickedWordLevel?{pickedWordLevel:true}:{}),
      conversationLevel:isConversation(p.courseId) ? p.levelIndex :
        (p.languageStates[p.studyLang].conversationLevel ?? 0),
    };
  }
  // The sentence notebook is shorter than the graded vocabulary bank.
  // These are starting topics, not equivalent test scores or CEFR levels.
  const openingTopics={
    ko:[0,1,2,3,4,5,6, 1,2,3],
    en:[0,1,2,3,3,4,5, 0,1,2,3,4,5],
    ja:[0,1,2,3,4, 0,1,2,3,4]
  };
  function selectStudyLevel(p,lang,level) {
    const api=window.GradedVocab;
    const previous=openingTopics[lang]?.[api.levelFor(p,lang)];
    api.select(p,lang,level);
    const target=openingTopics[lang]?.[level], state=p.languageStates?.[lang];
    // Keep manual choices, dictionary lookup, drafts and every existing
    // round independent. Do not move an old notebook to an easier deck.
    if(!state || api.levelFor(p,lang)!==level || !Number.isInteger(target) ||
        !wordLevels[lang][target] || p.wordPrefs?.lang!==lang || state.pickedWordLevel ||
        p.wordDraft || p.wordPrefs.level===target ||
        (p.wordPrefs.level!==0 && p.wordPrefs.level!==previous) ||
        Object.keys(p.wordRounds || {}).some(key=>key.startsWith(lang)))return;
    if(p.wordMemory?.records?.length) {
      const seen=new Set(p.wordMemory.records.map(r=>r.id));
      if(words.some(entry=>entry.lang===lang && seen.has(entry.id)))return;
    }
    p.wordPrefs={lang,level:target};
    state.wordLevel=target;
  }
  function restoreLanguage(p, lang) {
    const s = p.languageStates[lang];
    p.studyLang = lang;
    p.courseId = s.courseId; p.levelIndex = s.levelIndex;
    p.run = s.run; p.result = s.result;
    p.wordPrefs = {lang,level:s.wordLevel}; p.wordDraft = s.wordDraft || null;
  }
  function placeLegacyRun(states, run) {
    if (!run) return;
    const langs = new Set(run.queue.map(id => courseLang(bank.get(id).course.id)));
    const owner = courseLang(bank.get(run.queue[run.position]).course.id);
    if (langs.size === 1) {states[owner].run = run; return;}
    // Split only the remaining work. Prior answers are already in profile totals;
    // carry their exact aggregate once, without guessing individual past outcomes.
    for (const lang of langs) {
      const queue = run.queue.slice(run.position).filter(id => courseLang(bank.get(id).course.id) === lang);
      if (!queue.length) continue;
      const first = bank.get(queue[0]);
      const projected = {id:"legacy-run-" + archiveId({id:lang,run}).slice(8),mode:run.mode,queue,position:0,score:0,
        missed:(run.missed || []).filter(id => courseLang(bank.get(id).course.id) === lang),
        courseId:first.course.id,levelIndex:first.index,legacyMixed:true,legacyNoBonus:lang !== owner};
      projected.options = stableShuffle(first.item.options || [],projected.id);
      projected.grade = null; projected.revealed = false; projected.draft = "";
      if (lang === owner) {
        projected.options = [...run.options]; projected.grade = run.grade;
        projected.draft = run.draft; projected.revealed = !!run.revealed;
        projected.score = Number(!!run.grade?.correct);
        projected.carriedAnswered = (run.carriedAnswered || 0) + run.position;
        projected.carriedScore = (run.carriedScore || 0) + run.score - projected.score;
        projected.legacySource = JSON.parse(JSON.stringify(run));
      }
      if (run.deadline !== undefined) projected.deadline = run.deadline;
      states[lang].run = projected;
    }
  }
  function normalizeProfile(p, options = {}) {
    // An unknown accessory must never invalidate a learner's history.
    if(p.deskOutfit!==undefined && window.Wardrobe && !window.Wardrobe.eligible(p,p.deskOutfit))delete p.deskOutfit;
    if(window.Flash) window.Flash.normalize(p,{migrate:!!options.migrateFlash});
    const oldLang = courseLang(p.courseId), hadStates = !!p.languageStates;
    const lang = p.studyLang || (p.run && courseLang(bank.get(p.run.queue[p.run.position]).course.id)) ||
      (options.preferWords && p.wordPrefs?.lang) || oldLang;
    if (!hadStates) {
      p.languageStates = Object.fromEntries(languages.map(code => [code,defaultLanguage(code)]));
      Object.assign(p.languageStates[oldLang], {courseId:p.courseId,levelIndex:p.levelIndex});
      if (p.wordPrefs) p.languageStates[p.wordPrefs.lang].wordLevel = p.wordPrefs.level;
      if (p.wordDraft) p.languageStates[p.wordPrefs?.lang || oldLang].wordDraft = p.wordDraft;
      if (p.result) p.languageStates[byCourse.has(p.result.courseId) ? courseLang(p.result.courseId) : oldLang].result = p.result;
      placeLegacyRun(p.languageStates,p.run);
    } else {
      // The top-level active fields remain the compatibility representation.
      saveLanguage(p);
    }
    for (const code of languages) {
      p.languageStates[code] ??= defaultLanguage(code);
      const state = p.languageStates[code];
      state.conversationLevel ??= isConversation(state.courseId) ? state.levelIndex : 0;
    }
    restoreLanguage(p,lang);
    return p;
  }
  function migrate() {
    const old = JSON.parse(localStorage.getItem("malssi-garden-v1") || "null");
    if (!Array.isArray(old?.users) || !old.users.length) return null;
    const profiles = old.users.map((u) => {
      const p = fresh(String(u.name || "나").slice(0, 32));
      p.courseId = priorCourses[u.c] || "english";
      if (DURATIONS.includes(u.m)) p.minutes = u.m;
      p.xp = validCount(u.xp) ? u.xp : 0;
      p.days = (u.days || [])
        .map((d) =>
          String(d)
            .split("-")
            .map((v, i) => (i ? v.padStart(2, "0") : v))
            .join("-"),
        )
        .filter(dateKey);
      for (const [k, score] of Object.entries(u.cards || {})) {
        if (bank.has("v1-" + k))
          p.cards["v1-" + k] = { seen: 1, streak: Math.max(0, score), due: 0 };
      }
      const r = u.run;
      if (r && Array.isArray(r.queue) && r.i >= 0 && r.i < r.queue.length) {
        const run = {
          mode: "lesson",
          queue: r.queue.map((i) => "v1-" + r.c + "-" + i),
          position: r.i,
          score: r.score || 0,
        };
        if (run.queue.every((id) => bank.has(id))) {
          setQuestion(run);
          const item = bank.get(run.queue[r.i]).item;
          if (
            Array.isArray(r.options) &&
            r.options.length === 4 &&
            new Set(r.options).size === 4 &&
            r.options.includes(item.options[0]) &&
            r.options.every((o) =>
              window.MALSSI_LEGACY[r.c].some((row) => row[1] === o),
            )
          )
            run.options = [...r.options];
          if (r.pick !== null && Number.isInteger(r.pick)) {
            const selected = r.options?.[r.pick],
              correct = selected === item.options[0];
            const ci = run.options.indexOf(item.options[0]);
            run.grade = {
              correct,
              correctIndex: ci,
              index: run.options.includes(selected)
                ? run.options.indexOf(selected)
                : correct
                  ? ci
                  : run.options.findIndex((o) => o !== item.options[0]),
            };
          }
          p.run = run;
        }
      }
      return p;
    });
    return {
      version: 2,
      profiles,
      active: profiles[old.id]?.id || profiles[0].id,
    };
  }
  let db,
    active,
    raw,
    notice = "",
    writable = true;
  try {
    raw = localStorage.getItem(KEY);
    db = raw ? validate(JSON.parse(raw)) : migrate();
    if (!db) db = { version: 2, profiles: [fresh("나")] };
    active = db.active || sessionStorage.getItem(SESSION);
    if (!raw) {
      raw = JSON.stringify(db);
      localStorage.setItem(KEY, raw);
    }
  } catch {
    db ||= { version: 2, profiles: [fresh("나")] };
    writable = false;
  }
  db.profiles.forEach(p => normalizeProfile(p,{preferWords:location.hash === "#words",migrateFlash:true}));
  function learner() {
    return db.profiles.find((p) => p.id === active) || db.profiles[0];
  }
  active = learner().id;
  db.active = active;
  function rememberMode() {
    if(["graded","quiz","trip"].includes(view) || (view==="words" && learner().wordRounds?.[learner().studyLang+learner().wordPrefs.level])) window.Flash?.remember(learner(),learner().studyLang,view);
  }
  let failedWriteBase;
  function stopSaving() {
    writable=false;
    failedWriteBase=undefined;
    window.MalssiUI?.showTemporaryProgress?.();
  }
  function write() {
    rememberMode();
    if (!writable) return;
    try {
      db.profiles.forEach(saveLanguage);
      db.active = learner().id;
      const text = JSON.stringify(db);
      localStorage.setItem(KEY, text);
      raw = text;
      failedWriteBase = undefined;
    } catch {
      stopSaving();
      failedWriteBase = raw;
    }
  }
  const views = ["marked", "flash", "trip", "plans", "graded", "lobby", "account", "kanji", "papers", "pictures", "picturecards", "basics",
    "home",
    "courses",
    "words",
    "quiz",
    "review",
    "records",
    "settings",
    "result",
  ];
  const requested = () => location.hash.slice(1) === "family" ? "settings" : location.hash.slice(1);
  const webMain = () => /^https?:$/.test(location.protocol) && location.pathname;
  function readView() {
    const route=requested();
    // Keep the public entrance fragment-free, including old lobby bookmarks.
    // The study room (#home) is a distinct, explicitly selected lesson.
    if (route==="lobby" && webMain() && typeof history!=="undefined" && typeof history.replaceState==="function") {
      history.replaceState(history.state,"",location.pathname+location.search);
    }
    return views.includes(route) ? route : "lobby";
  }
  function scrollPolicy(screen) {
    if (typeof history!=="undefined" && "scrollRestoration" in history)
      history.scrollRestoration=screen==="lobby"?"manual":"auto";
  }
  let view=readView();
  scrollPolicy(view);
  const dueEntries = (p) =>
    Object.entries(p.cards)
      .filter(([id, c]) => c.due <= Date.now() && courseLang(bank.get(id).course.id) === p.studyLang)
      .sort((a, b) => a[1].due - b[1].due);
  function resolvedRun() {
    const run = learner().run;
    if (!run) return null;
    const entry = bank.get(run.queue[run.position]);
    return {...entry, item: variant(entry.item, run.branchIndex)};
  }
  function variant(item, index) {
    const branch = Number.isInteger(index) && item.branches?.[index];
    return branch ? {...item, ...branch, branchIndex:index} : item;
  }
  function examSkill(item) {
    if (item.skill) return item.skill;
    if (item.kind === "listen") return "듣기";
    if (item.kind === "speak") return "말하기";
    if (item.kind === "write") return "쓰기";
    return item.context ? "지문 읽기" : "문장 완성·어휘";
  }
  function examSet(item) {
    return item.setId || item.audio || item.context || item.id;
  }
  function advancedPapers(course) {
    return course.levels.flatMap((level,index) => ["A","B"].flatMap(form => {
      const items = level.items.filter(q => q.advancedPaper === form && q.options?.length);
      if (!items.length) return [];
      return [{courseId:course.id,courseName:course.name,index,level:level.name,form,
        minutes:items.length * 2,items}];
    }));
  }
  function advancedProduction(course) {
    return course.levels.flatMap((level,index) => {
      const paperBySet = new Map(level.items.filter(q => q.advancedPaper).map(q => [examSet(q),q.advancedPaper]));
      return level.items.filter(q => !q.options?.length && ["write","speak"].includes(q.kind) &&
        (q.advancedPaper || paperBySet.has(examSet(q)))).map(q => ({
          id:q.id,courseId:course.id,courseName:course.name,index,level:level.name,
          skill:examSkill(q),kind:q.kind,form:q.advancedPaper || paperBySet.get(examSet(q)),
          label:q.scenario || q.context?.split("\n").find(line => line.trim()) || q.prompt,
          prompt:q.prompt
        }));
    });
  }
  function readingSet(p,level) {
    const due = level.items.filter(q => p.cards[q.id]?.due <= Date.now())
      .sort((a,b) => p.cards[a.id].due - p.cards[b.id].due);
    const unseen = level.items.filter(q => !p.cards[q.id]);
    const first = due.slice(0, unseen.length ? 3 : 8);
    return [...first, ...unseen.slice(0,8-first.length), ...due.slice(first.length)].slice(0,8);
  }
  function practiceGroups(p, course, levelIndex) {
    if (!isExamCourse(course.id)) return [];
    const groups = new Map();
    const level = course.levels[levelIndex];
    if (!level) return [];
    const seenSets = new Set();
    for (const item of level.items) {
      const skill = examSkill(item);
      if (!groups.has(skill)) groups.set(skill,{skill,items:[], missed:0});
      const group = groups.get(skill);
      group.items.push(item);
      const state = p.cards[item.id];
      if (state) {
        seenSets.add(examSet(item));
        if (!state.streak) group.missed++;
      }
    }
    return Array.from(groups.values(), group => ({
      ...group, fresh:group.items.filter(item => !seenSets.has(examSet(item)))
    }));
  }
  function startFocused(p, course, levelIndex, queue, practice) {
    if (!queue.length) return;
    if (p.run) {
      if (!confirm("현재까지 푼 답을 남기고 선택한 연습을 시작할까요? 작성 중인 답은 지워져요.")) return;
      finish(p,false);
    }
    p.courseId = course.id;
    p.levelIndex = levelIndex;
    if (isConversation(course.id)) p.languageStates[p.studyLang].conversationLevel = levelIndex;
    beginRun(p,"lesson",queue);
    p.run.practice = practice;
    go("quiz");
  }
  let previewCache = null;
  function youngTask(p, now) {
    if (youngRound?.owner !== p.id) {
      youngRound = {owner:p.id,completed:new Set()};
      youngWord = null;
    }
    const pool = words.filter(isYoungWord);
    const records = new Map((p.wordMemory?.records || []).map(r=>[r.id,r]));
    if (!youngWord || youngWord.owner !== p.id) {
      const remaining = pool.filter(e=>!youngRound.completed.has(e.id));
      const entry = remaining.find(e=>!records.has(e.id)) || remaining[0];
      if (!entry) return null;
      const record = records.get(entry.id);
      youngWord = {owner:p.id,id:entry.id,phase:"ready",assisted:false,wrong:[],
        mode:!record?"learn":now>=record.checkDue?"check":"practice",
        unscored:!!record && now<record.checkDue};
    }
    const entry = pool.find(e=>e.id===youngWord.id);
    if (!entry) return null;
    const index = pool.indexOf(entry), others = pool.filter(e=>e!==entry);
    const choices = [others[index%others.length],others[(index+3)%others.length]];
    choices.splice(index%3,0,entry);
    return {entry,mode:youngWord.mode,young:true,phase:youngWord.phase,
      assisted:youngWord.assisted,unscored:youngWord.unscored,wrong:youngWord.wrong,
      choices,unassisted:!youngWord.assisted && !youngWord.unscored,
      position:youngRound.completed.size+1,total:pool.length};
  }
  function wordPage(p) {
    const {lang,level} = p.wordPrefs;
    const catalogTotal=words.filter(w=>w.lang===lang).length;
    const needsDefinitions=lang!=="ko" && dictionaryIndex.size && !window.MALSSI_LEXICON;
    // A saved dictionary word might take priority over a new sentence. Do not
    // issue a substitute question, advance its schedule or discard a draft.
    if(needsDefinitions && (level===wordLevels[lang].length-1 ||
        dictionaryIndex.has(p.wordDraft?.id) ||
        p.wordMemory?.records.some(r=>dictionaryIndex.get(r.id)?.lang===lang))) {
      shownWord=null;
      return {lang,level,levels:wordLevels[lang],needsDictionary:true};
    }
    const catalog=window.MALSSI_WORDS;
    const feedback = wordFeedback?.owner === p.id ? wordFeedback : null;
    const now = Date.now();
    const young = lang === "ko" && level === 0;
    const round=window.WordRound?.plan(p,catalog,date(),now);
    shownWord = feedback ? null : young ? youngTask(p,now) : round ? round.task :
      memory.next(p, catalog, lang, level, now, {extraNew:extraWord, levelOnly:true});
    const canAdd = !round && !young && !feedback && !shownWord && !!memory.next(p,catalog,lang,level,now,{extraNew:true,levelOnly:true});
    const visited = new Set((p.wordMemory?.records || []).map(r => r.id));
    const learnedWords = catalog.filter(e => e.lang === lang && visited.has(e.id));
    return {lang, level, levels: wordLevels[lang], feedback, task: shownWord,young,round,
      youngCompleted:youngRound?.owner===p.id?youngRound.completed.size:0,
      draft: shownWord && p.wordDraft?.id === shownWord.entry.id && p.wordDraft.mode === shownWord.mode ? p.wordDraft.text : "",
      canAdd, learnedWords, dictionary:catalog.some(w => w.lang === lang && w.level === level && w.type === "dictionary"),
      catalogTotal, needsDefinitions,
      stats: memory.stats(p, catalog, lang),
      total: catalog.filter(w => w.lang === lang && w.level === level).length};
  }
  let lastRenderDay,lastRenderAt;
  const lobbyVocabLoads=new Set();
  function loadLobbyReview(p) {
    const api=window.GradedVocab, lang=p.studyLang;
    if(view!=="lobby" || !api || api.ready(lang) || lobbyVocabLoads.has(lang) || !api.dueCount(p,lang)) return;
    lobbyVocabLoads.add(lang);
    const owner=p.id, account=ownerKey();
    api.load(lang).then(()=>{
      const active=learner();
      if(view==="lobby" && active.id===owner && ownerKey()===account && active.studyLang===lang) {
        window.MalssiUI.showLobbyReview?.(active,lang);
      }
    },()=>{lobbyVocabLoads.delete(lang);});
  }
  function render() {
    lastRenderDay=date();
    lastRenderAt=Date.now();
    const p = learner();
    loadLobbyReview(p);
    const visibleCourses = courses.filter(c => courseLang(c.id) === p.studyLang);
    if ((view === "quiz" && !p.run) || (view === "result" && !p.result))
      view = "home";
    const current = view === "quiz" && resolvedRun();
    const session =
      view === "result" ? p.result : ["home","lobby"].includes(view) ? p.run : null;
    const course =
      current?.course ||
      byCourse.get(session?.courseId) ||
      byCourse.get(p.courseId);
    const level =
      current?.level ||
      course.levels[session?.levelIndex ?? p.levelIndex] ||
      course.levels[0];
    const due = dueEntries(p);
    let streak = 0,
      offset = p.days.includes(date()) ? 0 : -1;
    const days = new Set(p.days);
    while (days.has(date(offset--))) streak++;
    const following = graph.get(node(p.courseId, p.levelIndex)) || [];
    const mastery = visibleCourses.map((c) =>
      c.levels.map(
        (l) => l.items.filter((q) => p.cards[q.id]?.streak > 0).length,
      ),
    );
    const selected = byCourse.get(p.courseId);
    const learned = mastery[visibleCourses.indexOf(selected)][p.levelIndex];
    const canAdvance =
      !!following.length &&
      learned >= Math.ceil(selected.levels[p.levelIndex].items.length * 0.8) &&
      (!session ||
        (session.mode === "lesson" &&
          session.courseId === p.courseId &&
          session.levelIndex === p.levelIndex));
    const reviewCards = view === "review" ? Object.entries(p.cards)
      .filter(([id]) => courseLang(bank.get(id).course.id) === p.studyLang)
      .sort((a, b) => a[1].due - b[1].due)
      .map(([id, state]) => {
        const { item:base, course, level, index } = bank.get(id);
        const item = variant(base,state.branchIndex);
        const due = state.due <= Date.now();
        return {
          id, prompt:item.prompt,
          ...(item.context ? {context:item.context} : {}),
          ...(item.audio ? {audio:item.audio} : {}),
          kind:item.kind || "choice",answer:item.options?.[0] || item.model || "",
          explain:item.explain || "",courseId:course.id,courseName:course.name,
          levelName:level.name,levelTitle:level.title || level.name,levelIndex:index,
          dueAt:state.due,status:due ? "due" : "scheduled",due,
        };
      }) : [];
    const run = p.run && { ...p.run, length: p.run.queue.length };
    const resumable = view === "home" && p.run ? resolvedRun() : null;
    const resumeQuestion = resumable ? {
      id:resumable.item.id,prompt:resumable.item.prompt,
      ...(resumable.item.context ? {context:resumable.item.context} : {}),
      kind:resumable.item.kind || "choice",graded:!!p.run.grade,
      correct:p.run.mode !== "exam" && p.run.grade ? p.run.grade.correct : null,
      position:p.run.position+1,total:p.run.queue.length,
      courseId:resumable.course.id,courseName:resumable.course.name,
      levelName:resumable.level.name,levelTitle:resumable.level.title || resumable.level.name,
    } : null;
    window.MalssiUI.render(
      view,
      {
        profile: p,
        studyLang: p.studyLang,
        today: date(),
        backupArchiveCount: db.profiles.length - 1,
        backupScopeLabel: "현재 개인 기록과 보관 기록 " + (db.profiles.length - 1) + "개를 함께 저장합니다.",
        wordPage: view === "words" ? wordPage(p) : null,
        pictureCards: view === "picturecards" && window.PictureCards ? window.PictureCards.model(p,p.studyLang) : null,
        wordStats: ["home","review","records"].includes(view) ? languages.map(lang => memory.stats(p,window.MALSSI_WORDS,lang,Date.now(),dictionaryIndex)) : null,
        courses:visibleCourses,
        course,
        level,
        readingLessons: view === "kanji" ? (byCourse.get("ja-readings")?.levels || []).map(l => ({
          name:l.name,total:l.items.length,seen:l.items.filter(q => p.cards[q.id]).length,
          next:readingSet(p,l).map(q => ({term:q.headword,reading:q.model,gloss:q.gloss,
            koGloss:q.koGloss,koGlossSource:q.koGlossSource}))
        })) : [],
        papers: view === "papers" ? visibleCourses.flatMap(advancedPapers).map(paper => ({
          ...paper, items: undefined, count: paper.items.length,
          skills: [...new Set(paper.items.map(q => q.readingType || examSkill(q)))],
          history: p.paperHistory?.[paperKey(paper.courseId,paper.index,paper.form)],
          seen: paper.items.filter(q => p.cards[q.id]?.seen).length
        })) : [],
        productionTasks: view === "papers" ? visibleCourses.flatMap(advancedProduction).map(task => ({
          ...task,seen:!!p.cards[task.id]?.seen
        })) : [],
        due: due.length,
        weakSkills: view==="records" ? visibleCourses.filter(c=>isExamCourse(c.id)).flatMap(c=>
          c.levels.flatMap((l,levelIndex)=>practiceGroups(p,c,levelIndex).filter(g=>g.missed).map(g=>({
            courseId:c.id, courseName:c.name, levelIndex, levelName:l.name, skill:g.skill, missed:g.missed,
            freshSets:new Set(g.fresh.map(examSet)).size
          })))
        ).sort((a,b)=>b.missed-a.missed) : [],
        reviewCards,
        practiceGroups: (view === "home" || view === "result") ?
          practiceGroups(p,course,course.levels.indexOf(level)).map(g => ({skill:g.skill, missed:g.missed,
            freshSets:new Set(g.fresh.map(examSet)).size, total:g.items.length})) : [],
        reviewRunMode: p.run?.mode || null,
        week: Array.from({ length: 7 }, (_, i) => {
          const d = date(i - 6);
          return {
            label: ["일", "월", "화", "수", "목", "금", "토"][
              new Date(d + "T12:00:00").getDay()
            ],
            count: p.daily[d] || 0, studied: p.days.includes(d),
          };
        }),
        streak,
        stats: {
          sessions: p.sessions,
          answered: p.answered,
          correct: p.correct,
        },
        mastery,
        run,
        resumeQuestion,
        canAdvance,
        preview: view === "home" ? publicPreview(p) : null,
        question: current
          ? {
              ...current.item,
              triedBranches: p.cards[current.item.id]?.triedBranches || [],
              kind: current.item.kind || "choice",
              options: [...run.options],
            }
          : null,
        writable,
        result: p.result && {
          ...p.result,
          misses: (Array.isArray(p.result.missed) ? p.result.missed : [])
            .filter((id) => bank.has(id) && courseLang(bank.get(id).course.id) === p.studyLang)
            .map((id) => {
              const q = variant(bank.get(id).item, p.result.branches?.[id]);
              const picked=p.result.wrongAnswers?.[id] ?? p.result.paperPicks?.[id];
              const mine=q.kind==="type" ? picked : q.options?.[picked];
              return {
                id, mine, options:q.options, typed:q.kind==="type", reading:!!q.readingWord,
                unanswered:!!p.result.paper && p.result.paperItems.indexOf(id)>=p.result.answeredCount,
                practicePrompt:[q.context,q.prompt].filter(Boolean).join(" "),
                voice:q.audio, recording:q.recording,
                note:q.lessonHelp?.choiceNotes?.[mine] || q.lessonHelp?.feedback,
                prompt: [q.context || q.audio, q.prompt]
                  .filter(Boolean)
                  .join(" "),
                answer: q.options?.[0] || q.model,
                explain: q.explain,
              };
            }),
        },
        notice,
      },
      actions,
    );
  }
  function go(to) {
    if (to === "family") to = "settings"; // Read compatibility for old bookmarks/callers.
    if (!views.includes(to)) return;
    if (to !== view) {
      if(view==="words")window.hangulAudio?.stop();
      wordFeedback = null;
      extraWord = false;
      youngWord = null; youngRound = null;
      window.speechSynthesis?.cancel();
      history.pushState(null, "", to==="lobby" && webMain() ? location.pathname+location.search : "#" + to);
      scrollPolicy(to);
    }
    if (to!==view || to==="lobby") window.scrollTo(0,0);
    view = to;
    render();
  }
  function switchStudy(p, lang) {
    if (!languages.includes(lang) || lang === p.studyLang) return;
    saveLanguage(p);
    if(view==="words")window.hangulAudio?.stop();
    restoreLanguage(p,lang);
    wordFeedback = null; shownWord = null; extraWord = false;
    youngWord = null; youngRound = null;
    window.speechSynthesis?.cancel();
    if ((view === "quiz" && !p.run) || (view === "result" && !p.result)) go("home");
  }
  // A missing record is not an edit from another tab. Do not recreate it
  // from stale state, or repeatedly redraw the screen trying to save it.
  function readUpdate() {
    if (!writable) return false;
    try {
      const latest = localStorage.getItem(KEY);
      if (latest === null) { stopSaving(); return false; }
      if (latest === raw) return false;
      const next = validate(JSON.parse(latest));
      next.profiles.forEach(normalizeProfile);
      active = next.profiles.some(p => p.id === next.active) ? next.active : next.profiles[0].id;
      db = next;
      raw = latest;
      return true;
    } catch {
      stopSaving();
      return false;
    }
  }
  function sync() {
    const before=ownerKey();
    if (!readUpdate()) return true;
    if(before!==ownerKey()) { go("lobby"); return false; }
    notice = "다른 탭에서 기록이 바뀌었어요. 최신 내용을 확인해 주세요.";
    render();
    return false;
  }
  // Reject actions from an old screen, including a second click queued behind a write lock.
  let pending = false;
  async function lockedUpdate(update) {
    let entered=false;
    try {
      return await navigator.locks.request(KEY,()=>{
        entered=true;
        return update();
      });
    } catch (error) {
      // A browser can expose Web Locks but deny access. Only fall back
      // before the callback has started, and never write without its lock.
      if(entered || error.name!=="SecurityError") throw error;
      stopSaving();
      return update();
    }
  }
  function change(fn,redraw=true) {
    if (pending) return Promise.resolve({ok:false,reason:"busy"});
    pending = true;
    const commit = () => {
      if (!sync()) return {ok:false,reason:"changed"};
      notice = "";
      const current = learner();
      const expired = view === "quiz" && current.run?.paper && Date.now() >= current.run.deadline;
      const result = expired ? finish(current) : fn(current);
      write();
      if(!writable && result?.rollback) result.rollback();
      if(redraw) render();
      return writable ? (result?.rollback ? {ok:true} : result) : {ok:false,reason:"storage"};
    };
    const fail = () => {
      notice = "기록을 바꾸지 못했어요. 화면을 새로 열어 주세요.";
      render();
      return {ok:false,reason:"storage"};
    };
    if ((writable || failedWriteBase) && navigator.locks)
      return lockedUpdate(commit).catch(fail).finally(() => {pending = false;});
    try {
      return Promise.resolve(commit());
    } catch {
      return Promise.resolve(fail());
    } finally {
      pending = false;
    }
  }
  function plan(p, mode) {
    const level = byCourse.get(p.courseId).levels[p.levelIndex];
    if (p.courseId === "ja-readings" && mode === "lesson") return readingSet(p,level).map(q=>q.id);
    const due = dueEntries(p).map(([id]) => id);
    let candidates;
    if (mode === "exam") {
      if (!isExamCourse(p.courseId)) return [];
      // Include all objective questions through the selected tier; no time limit.
      const tiers = byCourse.get(p.courseId).levels.slice(0, p.levelIndex + 1);
      const groups = tiers.map((t) =>
        shuffle(t.items.filter((q) => q.options?.length).map((q) => q.id)),
      );
      candidates = [];
      while (groups.some((g) => g.length))
        for (const g of groups.slice().reverse())
          if (g.length) candidates.push(g.pop());
    } else if (mode === "review") candidates = due;
    else {
      const pool = level.items.map((q) => q.id),
        member = new Set(pool);
      const revisit = due.filter((id) => member.has(id)),
        unseen = pool.filter((id) => !p.cards[id]);
      // Introduce new material in curriculum order. Mix in one due card for every two new ones.
      candidates = [];
      while (unseen.length || revisit.length) {
        candidates.push(...unseen.splice(0, 2), ...revisit.splice(0, 1));
      }
      if (!candidates.length)
        candidates = shuffle(pool).sort(
          (a, b) => p.cards[a].due - p.cards[b].due,
        );
    }
    return candidates;
  }
  function getPreview(p) {
    if (p.run) return null;
    const queue = plan(p, "lesson");
    const item = bank.get(queue[0])?.item;
    const kana = item?.kind === "listen" && /^ja-(hira|kata)-/.test(item.id) &&
      item.audio && item.prompt.includes(item.audio);
    if (
      !item?.options?.length ||
      (item.kind && item.kind !== "choice" && !kana) ||
      (item.audio && !kana) ||
      p.cards[item.id]
    ) return null;
    const key = JSON.stringify([p.id, p.courseId, p.levelIndex, queue]);
    if (previewCache?.key !== key) {
      previewCache = {
        key,
        queue,
        item,
        options: shuffle(item.options),
        lang: byCourse.get(p.courseId).lang,
      };
    }
    return previewCache;
  }
  function publicPreview(p) {
    const preview = getPreview(p);
    return preview && {
      prompt: preview.item.prompt,
      ...(preview.item.context ? {context: preview.item.context} : {}),
      ...(preview.item.audio ? {audio:preview.item.audio} : {}),
      options: [...preview.options],
      lang: preview.lang,
    };
  }
  function beginRun(p, mode, queue, options) {
    p.run = {
      id: uniqueId(), mode, queue: [...queue], position: 0, score: 0,
      missed: [], courseId: p.courseId, levelIndex: p.levelIndex,
    };
    setQuestion(p.run);
    if (options) p.run.options = [...options];
  }
  function beginLesson(p, mode, queue, options, shortRound) {
    if (shortRound && mode === "lesson" && isConversation(p.courseId)) {
      const first = bank.get(queue[0]);
      const scene = first.item.scenario;
      beginRun(p,mode,first.level.items.filter(q=>q.scenario===scene).map(q=>q.id));
      p.run.practice = {scene};
    } else if (shortRound && mode === "lesson" && p.courseId !== "ja-readings") {
      beginRun(p,mode,queue.slice(0,3),options);
      p.run.practice = {shortRound:true};
    } else {
      beginRun(p,mode,queue,options);
    }
  }
  function grade(p, index, correct, correctIndex) {
    const r = p.run,
      id = r.queue[r.position],
      prev = p.cards[id] || { seen: 0, streak: 0 };
    if (r.branchIndex === undefined && bank.get(id).item.branches?.length) r.branchIndex = 0;
    const streak = correct ? prev.streak + 1 : 0;
    const intervals = [0, 1, 3, 7, 14, 30, 60];
    p.cards[id] = {
      ...(r.branchIndex !== undefined ? {branchIndex:r.branchIndex} : {}),
      ...(prev.triedBranches || r.branchIndex !== undefined ?
        {triedBranches:[...new Set([...(prev.triedBranches || []),r.branchIndex].filter(Number.isInteger))]} : {}),
      seen: prev.seen + 1,
      streak,
      due: Date.now() + intervals[Math.min(streak, 6)] * DAY,
    };
    r.grade = { index, correct, correctIndex };
    if (r.paper) (r.paperPicks ||= {})[id] = (bank.get(id).item.options || []).indexOf(r.options[index]);
    if (wordSources.has(id)) memory.noteExposure(p, wordSources.get(id), Date.now());
    if (!correct && r.missed && !r.missed.includes(id)) r.missed.push(id);
    if (!correct && !r.paper && r.missed) {
      const q=bank.get(id).item;
      if (q.kind==="type") (r.wrongAnswers ??= {})[id]=r.draft.slice(0,120);
      else if (Number.isInteger(index)) {
        const picked=q.options.indexOf(r.options[index]);
        if (picked>0) (r.wrongAnswers ??= {})[id]=picked;
      }
    }
    if (!correct && r.branchIndex !== undefined) (r.missedBranches ||= {})[id] = r.branchIndex;
    if (r.mode === "exam" && isExamCourse(bank.get(id).course.id)) {
      const skill=examSkill(bank.get(id).item);
      const scores=r.skillScores || (r.skillScores=[]);
      let group=scores.find(s=>s.skill===skill);
      if (!group) {group={skill,answered:0,correct:0}; scores.push(group);}
      group.answered++; group.correct+=Number(correct);
    }
    r.score += Number(correct);
    p.answered++;
    p.correct += Number(correct);
    const d = date();
    p.daily[d] = (p.daily[d] || 0) + 1;
    if (!p.days.includes(d)) p.days.push(d);
  }
  function finish(p, navigate = true) {
    const r = p.run;
    if (!r) return;
    const attempted = (r.carriedAnswered || 0) + r.position + Number(!!r.grade);
    if (!attempted && !r.paper) {
      p.run = null;
      if (navigate) go("home");
      return;
    }
    const score = (r.carriedScore || 0) + r.score;
    const xp = attempted ? (r.legacyNoBonus ? 0 : 5) + 5 * score : 0;
    p.xp += xp;
    if (attempted && !r.legacyNoBonus) p.sessions++;
    const first = bank.get(r.queue[0]);
    p.result = {
      score,
      length: r.paper ? r.queue.length : attempted,
      xp,
      missed: [...(r.missed || []), ...(r.paper ? r.queue.slice(attempted) : [])],
      ...(r.paper ? {paper:r.paper, answeredCount:attempted, paperItems:[...r.queue],
        paperPicks:r.paperPicks || {}} : {}),
      ...(r.practice ? {practice:r.practice} : {}),
      ...(r.practice?.shortRound ? {roundItems:r.queue.slice(0,attempted)} : {}),
      ...(r.skillScores ? {skillScores:r.skillScores} : {}),
      ...(r.wrongAnswers ? {wrongAnswers:r.wrongAnswers} : {}),
      ...(r.missedBranches ? {branches:r.missedBranches} : {}),
      unansweredCount: r.paper ? r.queue.length - attempted : 0,
      expired: Boolean(r.paper && Date.now() >= r.deadline),
      mode: r.mode,
      courseId: r.courseId || first.course.id,
      levelIndex: r.levelIndex ?? first.index,
      ...(r.legacyMixed ? {legacyTotals:true,legacySource:r.legacySource} : {}),
    };
    if (r.paper && attempted) {
      const key = paperKey(r.courseId,r.levelIndex,r.paper);
      const history = p.paperHistory ||= {};
      const previous = history[key];
      const attempt = {day:date(),score,answered:attempted,total:r.queue.length};
      history[key] = {attempts:(previous?.attempts || 0) + 1, first:previous?.first || attempt, last:attempt};
    }
    p.run = null;
    if (navigate) go("result");
  }
  function saveDraft(text) {
    const owner = learner(),
      run = owner.run, lang = owner.studyLang;
    if (view !== "quiz" || !run || run.grade) return;
    const position = run.position,
      question = run.queue[position],
      session = run.id, branchIndex = run.branchIndex;
    const update = () => {
      const before=ownerKey();
      if(readUpdate() && ownerKey()!==before) { go("lobby"); return; }
      const profile = db.profiles.find(p => p.id === owner.id);
      const current = profile?.studyLang === lang ? profile.run : profile?.languageStates[lang].run;
      if (
        current &&
        current.id === session &&
        current.position === position && current.branchIndex === branchIndex &&
        current.queue[position] === question &&
        !current.grade
      ) {
        current.draft = String(text).slice(0, 6000);
        write();
      }
    };
    if (writable && navigator.locks)
      lockedUpdate(update).catch(() => {
        notice = "입력을 저장할 수 없어요. 내 설정에서 백업을 받아 주세요.";
        render();
      });
    else update();
  }
  function saveGradedDraft(text) {
    if(view!=="graded") return;
    const api=window.GradedVocab, p=learner(), lang=p.studyLang, r=api.current(p,lang);
    if(!api.setDraft(r,text) || !writable) return;
    // The keyboard can send several edits before a Web Lock opens. Commit
    // the latest one only while the same profile and question are active.
    const owner=ownerKey(), pos=r.pos, draft=r.answerDraft;
    const update=()=>{
      if(r.answerDraft!==draft || r.phase!=="ask" || r.pos!==pos || !sync()) return;
      if(ownerKey()===owner && learner()===p && p.studyLang===lang && api.current(p,lang)===r) write();
    };
    if(navigator.locks) lockedUpdate(update).catch(()=>{
      notice="입력을 저장할 수 없어요. 내 설정에서 백업을 받아 주세요.";
      render();
    });
    else update();
  }
  function saveWordDraft(text, id) {
    const owner = learner(), lang = owner.studyLang, task = shownWord;
    if (view !== "words" || wordFeedback || !task || (id && id !== task.entry.id)) return;
    const update = () => {
      const before=ownerKey();
      if(readUpdate() && ownerKey()!==before) { go("lobby"); return; }
      const profile = db.profiles.find(p => p.id === owner.id);
      if (!profile) return;
      const draft = {id:task.entry.id,mode:task.mode,text:String(text).slice(0,6000)};
      if (profile.studyLang === lang) profile.wordDraft = draft;
      else profile.languageStates[lang].wordDraft = draft;
      write();
    };
    if (writable && navigator.locks) return lockedUpdate(update).then(() => true).catch(() => {
      notice = "입력을 저장할 수 없어요. 내 설정에서 백업을 받아 주세요."; render();
      return false;
    });
    update();
    return true;
  }
  function canonical(value) {
    if (Array.isArray(value)) return "[" + value.map(v => canonical(v) ?? "null").join(",") + "]";
    if (plain(value)) return "{" + Object.keys(value).filter(k => value[k] !== undefined).sort()
      .map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
    return JSON.stringify(value);
  }
  function recordContent(profile, progressOnly = false) {
    const copy = {...profile};
    delete copy.id; delete copy.archiveSourceId;
    if (progressOnly) delete copy.name;
    return canonical(copy);
  }
  function archiveId(profile) {
    const text = profile.id + "\0" + recordContent(profile);
    let a = 2166136261, b = 2246822507;
    for (let i=0;i<text.length;i++) {
      a = Math.imul(a ^ text.charCodeAt(i),16777619);
      b = Math.imul(b ^ text.charCodeAt(i),3266489909);
    }
    return "archive-" + (a>>>0).toString(16) + "-" + (b>>>0).toString(16);
  }
  function restorePlan(incoming) {
    // A default installation contains no user work or custom settings to archive.
    // Do not let that throwaway singleton block a valid full historical backup.
    const pristine = db.profiles.length === 1 &&
      recordContent(db.profiles[0]) === recordContent(normalizeProfile(fresh("나")));
    const profiles = pristine ? [] : JSON.parse(JSON.stringify(db.profiles));
    for (const source of incoming.profiles) {
      const candidate = JSON.parse(JSON.stringify(source));
      const index = profiles.findIndex(p => p.id === candidate.id);
      if (index < 0) {profiles.push(candidate); continue;}
      const previous = profiles[index];
      if (recordContent(previous) === recordContent(candidate)) continue;
      const previousContent = recordContent(previous);
      const preserved = [...profiles,...incoming.profiles].some(p => p.id !== previous.id && recordContent(p) === previousContent);
      if (!preserved) {
        const base = archiveId(previous); let id = base, suffix = 1;
        while (profiles.some(p => p.id === id) || incoming.profiles.some(p => p.id === id)) id = base + "-" + (++suffix);
        profiles.push({...previous,id,archiveSourceId:previous.archiveSourceId || previous.id});
      }
      profiles[index] = candidate;
    }
    return profiles;
  }
  function hasProgress(p) {
    return Object.values(p.foundation || {}).some(groups=>groups.length) || p.answered > 0 || p.xp > 0 || !!Object.keys(p.cards).length ||
      !!p.picnicDays?.length || !!p.cafePractice || !!Object.keys(p.cafeHistory || {}).length || !!Object.keys(p.signTrips || {}).length ||
      Object.values(p.postcards || {}).some(cards=>Object.keys(cards).length) ||
      Object.values(p.postcardRecall || {}).some(spots=>Object.keys(spots).length) ||
      !!Object.keys(p.counterDays || {}).length || !!Object.keys(p.listenPractice || {}).length || !!Object.keys(p.listenPins || {}).length || !!Object.keys(p.storyChecks || {}).length ||
      !!p.wordMemory?.records?.length || !!p.pictureCards || !!p.trips || !!Object.keys(p.gradedVocab?.runs || {}).length ||
      [p,...Object.values(p.languageStates || {})]
        .some(s => s.run || s.result || s.wordDraft?.text);
  }
  function backupPayload(profiles = db.profiles, selectedId = learner().id) {
    if (profiles === db.profiles) db.profiles.forEach(saveLanguage);
    return {version:2,active:selectedId,profiles,
      backup:{scope:"personal-with-archives",archivedRecords:profiles.length-1,
        description:"현재 개인 기록과 이전 보관 기록을 모두 포함합니다."}};
  }
  function bytes(text) {
    let size = 0;
    for (const ch of text) {
      const code = ch.codePointAt(0);
      size += code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
    }
    return size;
  }
  function youngSpeech(entry, promptOnly=false) {
    const meaning = window.MalssiYoungWords?.[entry.term]?.meaning || entry.meaning;
    return promptOnly ? meaning+" 그림을 골라요." : entry.term;
  }
  function finishYoung(p, entry, details) {
    youngRound.completed.add(entry.id);
    youngWord = null;
    p.wordDraft = null;
    if (!p.days.includes(date())) p.days.push(date());
    wordFeedback = {owner:p.id,entry,young:true,last:youngRound.completed.size===words.filter(isYoungWord).length,...details};
  }
  function chooseYoung(index) {
    const asked = shownWord;
    return Promise.resolve(change(p => {
      if (view !== "words" || wordFeedback || asked !== shownWord || !asked?.young ||
          asked.phase !== "choice" || youngWord?.owner !== p.id || !asked.choices[index]) return;
      const chosen = asked.choices[index];
      if (youngWord.wrong.includes(chosen.id)) return;
      memory.noteExposure(p,asked.entry.id,Date.now());
      if (chosen.id !== asked.entry.id) {
        youngWord.wrong.push(chosen.id);
        return {ok:true,speech:"한 번 더 살펴봐요. "+(window.MalssiYoungWords?.[asked.entry.term]?.hint || "")};
      }
      finishYoung(p,asked.entry,{mode:"guided",correct:true,assisted:true,input:chosen.term});
      return {ok:true,speech:asked.entry.term+". "+(window.MalssiYoungWords?.[asked.entry.term]?.meaning || asked.entry.meaning)};
    })).then(result=>{if(result?.ok)actions.speak(result.speech,"ko-KR");return result;});
  }
  function pictureExposure(p) {
    const model=window.PictureCards?.model(p,p.studyLang);
    if (!model?.current) return;
    const visible=model.round.phase==="question" && model.round.direction==="picture-word" ? model.choices : [model.current];
    if(model.round.phase==="feedback" && !model.round.correct)
      visible.push(model.choices[model.round.picked]);
    exposePictureWords(p,visible);
  }
  function exposePictureWords(p,visible) {
    const forms=new Set(visible.map(entry=>entry.term.normalize("NFKC")));
    // Seeing a known written form is exposure, never evidence of unassisted recall.
    for (const entry of words) if (entry.lang===p.studyLang && forms.has(entry.term.normalize("NFKC")))
      memory.noteExposure(p,entry.id,Date.now());
  }
  function gradedExposure(p) {
    if(!p.wordMemory?.records.length) return;
    const api=window.GradedVocab, lang=p.studyLang, round=api.current(p,lang);
    if(!round) return;
    const visible=api.visibleWords(p,lang);
    const displayed=new Set(visible.map(entry=>entry.term));
    const now=Date.now();
    for(const entry of words) {
      if(entry.lang===lang && displayed.has(entry.term)) memory.noteExposure(p,entry.id,now);
    }
  }
  function matchesAnswer(value, model, reading) {
    const normalize = text => text.normalize("NFKC").trim().toLowerCase().replace(/[.!?]+$/, "");
    const response = reading ? window.wanakana.toHiragana(value.normalize("NFKC").trim()) : value;
    return normalize(response) === normalize(model);
  }
  // Only one reading may own the gap between two syllables. A new tap,
  // navigation or a re-render invalidates both playback and its continuation.
  const youngClip = text => window.hangulAudio?.youngClip?.(text);
  let youngReading;
  function stopYoungAudio() {
    if(!youngReading) return;
    const {timer,tile,cancelled}=youngReading;
    youngReading=null;
    clearTimeout(timer);
    tile?.classList.remove("is-playing");
    cancelled?.();
    window.hangulAudio?.stop();
    window.speechSynthesis?.cancel();
  }
  // A request to play is not a listening cue. Both games wait for the noun to
  // finish, with a separate, immediately available visual way to play.
  function playPictureWord(text,failed,ended,cancelled) {
    stopYoungAudio();
    const job=youngReading={cancelled};
    function settle(callback,timeout=false) {
      if(youngReading!==job) return;
      youngReading=null;
      clearTimeout(job.timer);
      if(timeout) {
        window.hangulAudio?.stop();
        window.speechSynthesis?.cancel();
      }
      callback?.();
    }
    const complete=()=>settle(ended);
    const fallback=()=>{
      if(youngReading!==job) return;
      actions.speak(text,"ko-KR",0.72,false,complete,()=>settle(failed));
    };
    job.timer=setTimeout(()=>settle(failed,true),4500);
    const clip=youngClip(text);
    if(!clip || !window.hangulAudio?.play(null,"ko",text,{clip,ended:complete,failed:fallback})) fallback();
  }
  function youngPrompt(p,run,api=window.GradedVocab) {
    if(p.studyLang!=="ko" || api.levelFor(p,"ko")!==0 || p.gradedVocab?.readAloud===false) return;
    if(run?.phase==="teach") return [api.entryFor(run).term];
    if(run?.phase==="ask") return [api.entryFor(run).term,run.hint?"같은 그림을 골라요.":"그림을 골라요."];
  }
  function readYoung(parts,firstTile=null,example=false) {
    stopYoungAudio();
    const panel=window.document?.querySelector(".in-round .graded-panel,.young-result");
    if(!panel || view!=="graded" || learner().studyLang!=="ko") return;
    const job=youngReading={};
    const question=panel.querySelector(".young-question");
    const status=panel.closest(".graded")?.querySelector("[data-young-status]");
    if(status) status.textContent="";
    if(!example && firstTile===null) panel.classList.remove("word-audio-failed");
    // Do not grade a guess before there is a prompt. The picture hint stays usable.
    if(question?.querySelector('[data-graded="hint"]')) {
      const answers=panel.querySelectorAll(".graded-emoji");
      job.unlock=()=>{
        for(const button of answers) button.disabled=false;
        const prompt=panel.querySelector(".graded-prompt");
        if(prompt && prompt.textContent!=="듣고 그림을 찾아요.") prompt.textContent="듣고 그림을 찾아요.";
        delete job.unlock;
      };
    }
    function play(index) {
      if(youngReading!==job || !panel.isConnected) return;
      const text=parts[index];
      if(firstTile!==null) {
        job.tile=panel.querySelector(`[data-graded="syllable"][data-value="${firstTile+index}"]`);
        job.tile?.classList.add("is-playing");
      }
      let settled=false;
      const started=()=>{if(!settled && youngReading===job) job.unlock?.();};
      const finish=(failed=false)=>{
        if(settled || youngReading!==job || !panel.isConnected) return;
        settled=true;
        clearTimeout(job.timer);
        job.tile?.classList.remove("is-playing");
        if(failed && question && index===0) {
          // A failed instruction after a successful noun must never reveal the answer.
          const message="소리가 안 나서 그림을 보여 줘요.";
          youngReading=null;
          if(!question.querySelector('[data-graded="hint"]')) {
            if(status) status.textContent=message;
            return;
          }
          change(p=>{
            if(!panel.isConnected || view!=="graded" || p.studyLang!=="ko") return;
            window.GradedVocab.pictureHint(p,"ko",true);
            gradedExposure(p);
            return true;
          }).then(opened=>{
            const note=opened===true && document.querySelector(".graded:has(.young-listen.matching) [data-young-status]");
            if(note) note.textContent=message;
          });
          return;
        }
        job.unlock?.();
        if(failed && !question && status && (parts.length===1 || index===parts.length-1 || firstTile!==null)) {
          if(panel.classList.contains("young-result")) {
            status.textContent=`소리가 안 나요. ‘${text}’ 그림을 봐요.`;
          } else if(example) {
            status.textContent="예문 소리가 안 나요. 그림을 봐요.";
          } else {
            if(firstTile===null) panel.classList.add("word-audio-failed");
            status.textContent="소리가 안 나요. 그림으로 계속해요.";
          }
        }
        if(index+1<parts.length) job.timer=setTimeout(()=>play(index+1),300);
        else youngReading=null;
      };
      const ended=()=>finish();
      const timeout=()=>{
        if(youngReading!==job || settled || !panel.isConnected) return;
        finish(true);
        window.hangulAudio?.stop();
        window.speechSynthesis?.cancel();
      };
      const fallback=()=>{
        if(youngReading!==job || !panel.isConnected || settled) return;
        clearTimeout(job.timer);
        // Some device voices never report an error or end. Let the next noun play.
        job.timer=setTimeout(timeout,Math.max(4500,text.length*360));
        actions.speak(text,"ko-KR",0.72,false,ended,()=>finish(true),started);
      };
      const clip=youngClip(text);
      if(clip) job.timer=setTimeout(timeout,4500);
      if(!clip || !window.hangulAudio?.play(null,"ko",text,{clip,started,ended,failed:fallback})) fallback();
    }
    play(0);
  }
  const actions = {
    today: () => date(),
    refreshMini: () => render(),
    finishMini: (owner,kind,data) => change(p => {
      const listening=["listen","listen-pin","story","story-help","counter"].includes(kind);
      const allowed=["lobby","graded"].includes(view) || (["review","records"].includes(view) &&
        (listening || kind==="postcard" || kind==="postcardRecall"));
      if(p!==owner || !allowed)return {ok:false};
      const day=date();
      let listenKey;
      if(kind==="story" || kind==="story-help"){
        if(!plain(data) || !languages.includes(data.lang) || data.lang!==p.studyLang ||
          !Number.isInteger(data.level) || window.GradedVocab?.levelFor(p,data.lang)!==data.level ||
          !validPostcardDay(data.day) || data.day!==day ||
          !storyOption(data.scene) || !storyOption(data.slot) ||
          (kind==="story" && !storyOption(data.pick)))return {ok:false};
        const story=window.ListeningDeck?.stories?.(p,data.lang,data.level,day).list[data.scene];
        if(!story?.question || story.attempt?.day>=day || story.variant!==data.variant)return {ok:false};
        if(story.helped)return {ok:false,reason:"assisted"};
        listenKey=story.key;
      }
      if(kind==="listen") {
        const api=window.GradedVocab;
        if(!plain(data) || !languages.includes(data.lang) || data.lang!==p.studyLang || !Number.isInteger(data.level) ||
          !api?.labels[data.lang]?.[data.level] || api.levelFor(p,data.lang)!==data.level ||
          !validPostcardDay(data.day) || data.day!==day || !validCount(data.serial) || data.serial>=Number.MAX_SAFE_INTEGER ||
          !Array.isArray(data.rows) || data.rows.length<1 || data.rows.length>5) return {ok:false};
        const phrases=data.rows.some(row=>typeof row?.id==="string" && row.id.startsWith("phrase-"));
        if(data.keepPlace!==undefined && (phrases || typeof data.keepPlace!=="boolean"))return {ok:false};
        listenKey=(phrases?"phrases-":"")+data.lang+data.level;
        if((p.listenPractice?.[listenKey]?.serial || 0)!==data.serial || data.rows.length>(phrases?3:5) ||
          !Array.from(data.rows).every(row=>plain(row) && typeof row.id==="string" &&
            (phrases ? validListenId(row.id,listenKey) && plain(window.ListeningDeck?.sentence?.(data.lang,data.level,row.id)) :
              api.getEntry(row.id)?.band===data.lang+data.level) && ["hit","miss","read"].includes(row.answer)) ||
          new Set(data.rows.map(row=>row.id)).size!==data.rows.length ||
          !data.rows.some(row=>row.answer!=="read")) return {ok:false};
      }
      if(["postcard","postcardRecall"].includes(kind) && (!plain(data) || !languages.includes(data.lang) || data.lang!==p.studyLang ||
        !Number.isInteger(data.index) || data.index<0 || data.index>=12 ||
        !validPostcardDay(data.day) || data.day!==day)) return {ok:false};
      if(kind==="postcard" && data.misses!==undefined && (!Array.isArray(data.misses) || data.misses.length>3 ||
        new Set(data.misses).size!==data.misses.length ||
        !Array.from(data.misses).every(spot=>Number.isInteger(spot) && spot>=0 && spot<4))) return {ok:false};
      if(kind==="postcardRecall" && (!Number.isInteger(data.spot) || data.spot<0 || data.spot>=4 ||
        typeof data.correct!=="boolean" || !validPostcardDay(data.due) || data.due>=day ||
        p.postcardRecall?.[data.lang]?.[4*data.index+data.spot]!==data.due)) return {ok:false};
      const {days,picnicDays,cafePractice,cafeHistory,signTrips,postcards,postcardRecall,listenPractice,listenResume,listenPins,storyChecks,storyHints}=p;
      // Retry a failed write under the existing Web Lock only when the saved
      // profile is unchanged. A failed initial read never sets failedWriteBase.
      if(["signs","cafe","postcard","postcardRecall","listen","listen-pin","story","story-help","counter"].includes(kind) && !writable && failedWriteBase && failedWriteBase===raw) {
        try { writable=localStorage.getItem(KEY)===failedWriteBase; } catch { /* still unavailable */ }
      }
      if(kind==="counter"){
        if(!plain(data) || !languages.includes(data.lang) || data.lang!==p.studyLang ||
          data.day!==day || !storyOption(data.stage) || !storyOption(data.index) ||
          (data.pick!=="read" && !storyOption(data.pick)))return {ok:false};
        const {counterDays}=p, key=data.lang+data.stage;
        if(counterDays?.[key]?.day>day)return {ok:false,reason:"changed"};
        const row=window.DrinkCounter?.plan(p,data.lang,data.stage,day);
        if(!row || data.index!==row.picks.length || row.ids[data.index]!==data.id ||
          (data.pick==="read" && row.read))return {ok:false,reason:"changed"};
        const read=data.pick==="read";
        const picks=read?row.picks.slice():[...row.picks,row.read?-1:data.pick];
        const saved={day,art:row.art,ids:row.ids.slice(),picks,read};
        if(row.previous)saved.previous=row.previous.slice();
        p.counterDays={...counterDays,[key]:saved};
        if(picks.length===3 && picks.some(n=>n!==-1) && !days.includes(day))p.days=[...days,day];
        return {rollback:()=>{
          p.days=days;
          if(counterDays)p.counterDays=counterDays;
          else delete p.counterDays;
        }};
      }
      // Only one hand-picked line per level. A bookmark is not a study day.
      if(kind==="listen-pin"){
        if(!plain(data) || !languages.includes(data.lang) || data.lang!==p.studyLang ||
          !Number.isInteger(data.level) || window.GradedVocab?.levelFor(p,data.lang)!==data.level ||
          data.day!==day || typeof data.pin!=="boolean")return {ok:false};
        const band="phrases-"+data.lang+data.level, last=listenPractice?.[band]?.last;
        if(!validListenId(data.id,band) || last?.day!==day || !last.ids.includes(data.id) ||
          listenPractice[band].serial!==data.serial || (listenPins?.[band]?.id===data.id)===data.pin)
          return {ok:false};
        p.listenPins={...listenPins};
        if(data.pin)p.listenPins[band]={id:data.id,day};
        else{
          delete p.listenPins[band];
          if(!Object.keys(p.listenPins).length)delete p.listenPins;
        }
        return {rollback(){
          if(listenPins)p.listenPins=listenPins;
          else delete p.listenPins;
        }};
      }
      if(kind==="story-help"){
        // Store the exposure without a score or a day of participation.
        p.storyHints={...storyHints,[listenKey]:{day,slot:data.slot,variant:data.variant}};
        return {rollback(){
          if(storyHints)p.storyHints=storyHints;
          else delete p.storyHints;
        }};
      }
      // Completing a scene counts as participation only. Keep recall scheduling and scores intact.
      if(kind==="story"){
        p.storyChecks={...storyChecks,[listenKey]:{day,pick:data.pick,slot:data.slot,variant:data.variant}};
        if(storyHints?.[listenKey]){
          p.storyHints={...storyHints};
          delete p.storyHints[listenKey];
          if(!Object.keys(p.storyHints).length)delete p.storyHints;
        }
      } else if(kind==="listen") {
        const band=listenKey, pending={...listenPractice?.[band]?.pending};
        const phrases=band.startsWith("phrases-"), solved=new Set(listenPractice?.[band]?.solved || []);
        if(!phrases){
          const resume=listenResume?.[band] || listenPractice?.[band]?.last.ids.at(-1);
          if(data.keepPlace && resume)p.listenResume={...listenResume,[band]:resume};
          else if(listenResume?.[band]){
            p.listenResume={...listenResume};
            delete p.listenResume[band];
            if(!Object.keys(p.listenResume).length)delete p.listenResume;
          }
        }
        const pin=listenPins?.[band];
        if(pin && pin.day<day && data.rows.some(row=>row.id===pin.id && row.answer!=="read")){
          p.listenPins={...listenPins};
          delete p.listenPins[band];
          if(!Object.keys(p.listenPins).length)delete p.listenPins;
        }
        for(const row of data.rows) {
          if(row.answer==="miss") {
            pending[row.id]=day;
            if(phrases) solved.delete(row.id);
          } else if(row.answer==="hit") {
            if(pending[row.id]<day) delete pending[row.id];
            if(phrases && !Object.hasOwn(pending,row.id)) solved.add(row.id);
          }
        }
        // Stable date sorting keeps the oldest 30; existing entries win ties
        // over newly appended misses from the same local calendar day.
        const oldest=Object.entries(pending).sort((a,b)=>a[1]<b[1]?-1:a[1]>b[1]?1:0).slice(0,30);
        p.listenPractice={...listenPractice,[band]:{serial:data.serial+1,
          last:{day,ids:data.rows.map(row=>row.id),hits:data.rows.filter(row=>row.answer==="hit").length,
            heard:data.rows.filter(row=>row.answer!=="read").length},pending:Object.fromEntries(oldest),
          ...(phrases?{solved:[...solved].slice(0,9)}:{})}};
      } else if(kind==="picnic" && window.GradedVocab.levelFor(p,"ko")===0 &&
          (p.studyLang==="ko" || (view==="lobby" && window.StudyMini?.ownsPicnic?.(p)))) {
        if(!picnicDays?.includes(day)) p.picnicDays=[...(picnicDays || []),day];
      } else if(kind==="cafe" && p.studyLang==="en" && validCount(data?.lesson) && data.lesson<6) {
        const {lesson,review}=data;
        const history=window.Cafe.history(cafePractice,cafeHistory);
        if(review!==undefined) {
          // Complete only the lesson date shown when the recall opened.
          const last=history[lesson];
          if(!last || last.day!==review || last.day>=day || last.reviewed) return {ok:false};
          history[lesson]={day:last.day,reviewed:day};
        } else {
          // Keep the outstanding transfer until the learner explicitly finishes it.
          if(!history[lesson] || history[lesson].reviewed) history[lesson]={day};
          p.cafePractice={day,lesson};
        }
        p.cafeHistory=history;
      } else if(kind==="postcard") {
        p.postcards={...postcards,[data.lang]:{...postcards?.[data.lang],[data.index]:day}};
        if(data.misses?.length) {
          const spots={...postcardRecall?.[data.lang]};
          for(const spot of data.misses) spots[4*data.index+spot]=day;
          p.postcardRecall={...postcardRecall,[data.lang]:spots};
        }
      } else if(kind==="postcardRecall") {
        const spots={...postcardRecall[data.lang]}, next={...postcardRecall}, key=4*data.index+data.spot;
        if(data.correct) delete spots[key];
        else spots[key]=day;
        if(Object.keys(spots).length) next[data.lang]=spots;
        else delete next[data.lang];
        if(Object.keys(next).length) p.postcardRecall=next;
        else delete p.postcardRecall;
      } else if(kind==="signs" && p.studyLang==="ja") {
        const next=window.Signs.advance(signTrips,window.GradedVocab.levelFor(p,"ja"),day,data);
        if(!next) return {ok:false};
        p.signTrips=next;
      } else return {ok:false};
      if(!days.includes(day)) p.days=[...days,day];
      return {rollback:()=>{
        p.days=days;
        if(picnicDays) p.picnicDays=picnicDays;
        else delete p.picnicDays;
        if(cafePractice) p.cafePractice=cafePractice;
        else delete p.cafePractice;
        if(cafeHistory) p.cafeHistory=cafeHistory;
        else delete p.cafeHistory;
        if(signTrips) p.signTrips=signTrips;
        else delete p.signTrips;
        if(postcards) p.postcards=postcards;
        else delete p.postcards;
        if(postcardRecall) p.postcardRecall=postcardRecall;
        else delete p.postcardRecall;
        if(storyHints) p.storyHints=storyHints;
        else delete p.storyHints;
        if(storyChecks) p.storyChecks=storyChecks;
        else delete p.storyChecks;
        if(listenPins) p.listenPins=listenPins;
        else delete p.listenPins;
        if(listenResume) p.listenResume=listenResume;
        else delete p.listenResume;
        if(listenPractice) p.listenPractice=listenPractice;
        else delete p.listenPractice;
      }};
    },false).then(result=>({...result,earned:owner?.picnicDays?.length || 0})),
    stopYoungAudio,
    playPictureWord,
    matchesAnswer,
    tripAction: (lang, token, op, value) => change(p => {
      if (view !== "trip" || lang !== p.studyLang) return;
      window.speechSynthesis?.cancel();
      window.StudyTrip.act(p,date(),token,op,value);
    }),
    startGuestRound: async lang => {
      if (view !== "lobby" || !languages.includes(lang)) return;
      const id = learner().id, api = window.GradedVocab, level=api.levelFor(learner(),lang);
      const selected=p=>view==="lobby" && p.id===id && p.studyLang===lang && api.levelFor(p,lang)===level;
      try { await api.loadLevel(lang,level,learner()); }
      catch {
        if (selected(learner())) { notice = "단어장을 열지 못했어요. 연결을 확인하고 다시 눌러 주세요."; render(); }
        return;
      }
      if(selected(learner()) && api.caughtUp(learner(),lang))return true;
      await change(p => {
        if (!selected(p)) return;
        switchStudy(p,lang);
        api.start(p,lang,Date.now());
        gradedExposure(p);
        go("graded");
        return youngPrompt(p,api.current(p,lang));
      }).then(parts=>{if(Array.isArray(parts)) readYoung(parts);});
    },
    wear: (id,request) => change(p=>{
      if(view!=="lobby" || p!==request?.owner || !request.active() || !window.Wardrobe.eligible(p,id))
        return {ok:false,reason:"changed"};
      const previous=p.deskOutfit;
      function apply(value) {
        if(value)p.deskOutfit=value;
        else delete p.deskOutfit;
      }
      apply(id);
      return {rollback:()=>apply(previous)};
    },false),
    studyPlan: (lang,days,preference) => change(p=>{
      if (view!=="lobby" || lang!==p.studyLang || ![3,5,7].includes(days) ||
          !["auto","graded","flash","words","basics","trip","courses"].includes(preference)) return;
      const api=window.GradedVocab;
      api.select(p,lang,api.levelFor(p,lang));
      p.gradedVocab.practiceDays=days;
      (p.startModes ??= {})[lang]=preference;
    }),
    deskLevel: (level,flash=false,listener=null) => change(p=>{
      if(view!=="lobby" || !Number.isInteger(level) || !window.GradedVocab.labels[p.studyLang][level]) return;
      if(listener && (p!==listener.owner || !listener.active()))return;
      if(flash) {
        const state=((p.flashCards ??= {})[p.studyLang] ??= {});
        state.level=level;
        state.last="flash";
      }
      // A level picked on the home screen also sets the listening material.
      // Keep every saved card set and each unfinished quiz under its own band.
      selectStudyLevel(p,p.studyLang,level);
    },!listener),
    openGraded: level => change(p => {
      selectStudyLevel(p,p.studyLang,level);
      go("graded");
    }),
    flashSeen: (lang,term,flashCards,ownerId,receipt) => {
      const owner=learner();
      if(pending) return Promise.resolve({ok:false,reason:"busy"});
      if(!["flash","marked"].includes(view) || owner.studyLang!==lang || (ownerId && owner.id!==ownerId)) return;
      // Exposure in a different exercise invalidates a blind recall measurement.
      const tracked=new Set((owner.wordMemory?.records || []).map(r=>r.id));
      const matches=term && tracked.size ? words.filter(w=>w.lang===lang && tracked.has(w.id) &&
        w.term.normalize("NFKC")===term.normalize("NFKC")) : [];
      // The tab can close before its queued Web Lock runs. Keep an intent, never flush stale data.
      // A new batch has no rated term, but still writes the entire personal
      // card list. An intervening tab can replace the owner during a Web Lock.
      const base=raw;
      const journal="malssi-flash-pending";
      let intent;
      if(writable && term && flashCards && window.Flash?.valid(flashCards)) {
        intent=receipt || {base:raw,owner:db.owner || "",id:owner.id,lang,term,
          flashCards:JSON.parse(JSON.stringify(flashCards)),day:date(),at:Date.now()};
        try { sessionStorage.setItem(journal,JSON.stringify(intent)); } catch {}
      }
      if(flashCards || matches.length || !owner.days.includes(date())) return Promise.resolve(change(p=>{
        if(p!==owner || raw!==base || p.studyLang!==lang ||
            (intent && (raw!==intent.base || (db.owner || "")!==intent.owner))) return;
        if(flashCards && window.Flash?.valid(flashCards)){
          const next=flashCards[lang]?.level;
          // Flipping, rating or resuming an old card must not change the level
          // deliberately chosen in listening. Only a change of the select does.
          if(!term && view==="flash" && next!==p.flashCards?.[lang]?.level)
            selectStudyLevel(p,lang,next);
          p.flashCards=JSON.parse(JSON.stringify(flashCards));
        }
        const day=intent?.day || date();
        if(term && !p.days.includes(day)) p.days.push(day);
        for(const entry of matches) memory.noteExposure(p,entry.id,intent?.at || Date.now());
      }, !!term)).then(result=>{
        if(intent) try { sessionStorage.removeItem(journal); } catch {}
        return result;
      });
    },
    saveSoundDay: (owner,record)=>change(p=>{
      const game=window.SoundPairs.forLanguage(p.studyLang);
      if(!["lobby","review","records"].includes(view) || owner!==p || !game?.validSet(record) || record.day!==date())return {ok:false};
      const {slot}=game;
      const before=p[slot], days=p.days;
      if(before && before.day>=record.day)return {ok:false};
      p[slot]=record;
      if(!days.includes(record.day))p.days=[...days,record.day];
      return {rollback:()=>{
        if(before)p[slot]=before;
        else delete p[slot];
        p.days=days;
      }};
    },false),
    refreshGraded: () => {if(view==="graded") render();},
    refreshWords: () => {if(view==="words") render();},
    openGradedDue: async () => {
      const p=learner(), lang=p.studyLang, origin=view;
      try {
        await window.GradedVocab.load(lang);
        if(view!==origin || learner().id!==p.id || learner().studyLang!==lang) return;
        await change(owner=>{
          if(view!==origin || owner!==p || owner.studyLang!==lang) return;
          const api=window.GradedVocab, now=Date.now();
          api.select(owner,lang,api.dueLevel(owner,lang,now));
          api.start(owner,lang,now,true);
          gradedExposure(owner);
          go("graded");
          return youngPrompt(owner,api.current(owner,lang));
        }).then(parts=>{if(Array.isArray(parts)) readYoung(parts);});
      } catch {
        if(view===origin && learner().id===p.id && learner().studyLang===lang) {
          notice="복습할 단어를 불러오지 못했어요. 다시 눌러 주세요.";
          render();
        }
      }
    },
    gradedSound: (op,value,button) => {
      if(view!=="graded") return;
      const p=learner(), api=window.GradedVocab, text=api.speech(p,p.studyLang,op==="example");
      if(op==="recap-sound" && p.studyLang==="ko" && api.levelFor(p,"ko")===0) {
        const run=api.current(p,"ko"), index=Number(value);
        if(run?.phase==="done" && Number.isInteger(index) && index>=0 && index<run.size)
          readYoung([api.getEntry(run.queue[index]).term]);
        return;
      }
      if(text && p.studyLang==="ko" && api.levelFor(p,"ko")===0) {
        if(op==="split") return readYoung(Array.from(text),0);
        if(op==="syllable") {
          const index=Number(value), letter=Array.from(text)[index];
          if(letter) readYoung([letter],index);
          return;
        }
        return readYoung([text],null,op==="example");
      }
      if(text && op==="sound"){
        const entry=api.entryFor(api.current(p,p.studyLang));
        return window.WordSounds.play(actions,{...entry,lang:p.studyLang});
      }
      if(text) {
        if(op==="example" && p.studyLang==="ja" && window.WordSounds.example(actions,text,button))return;
        window.WordSounds.stop();
        actions.speak(text,({ko:"ko-KR",en:"en-US",ja:"ja-JP"})[p.studyLang]);
      }
    },
    gradedAction: (action,value) => change(p => {
      if(view!=="graded") return;
      const lang=p.studyLang, api=window.GradedVocab;
      if(action==="frequency" && [3,5,7].includes(Number(value)) && p.gradedVocab)
        p.gradedVocab.practiceDays = Number(value);
      if(action==="writing") api.setWriting(p,lang,value==="true");
      if(action==="hint") api.pictureHint(p,lang);
      if(action==="auto") {api.toggleSpeech(p);window.speechSynthesis?.cancel();}
      if(action==="level") {
        selectStudyLevel(p,lang,Number(value));
        if(lang==="ko" && api.levelFor(p,lang)===0) api.loadYoungAudio();
      }
      if(action==="review-level" && api.current(p,lang)?.phase==="done" &&
          !p.gradedVocab.paused?.[lang+api.levelFor(p,lang)])api.start(p,lang,Date.now(),true);
      if(action==="start") api.start(p,lang,Date.now());
      if((action==="next" || action==="results") && api.advance(p,lang,{resultsOnly:action==="results"})) {
        p.sessions++; p.xp+=5;
      }
      if(action==="answer" || action==="type") {
        const result=api.assess(p,lang,value,action==="type",Date.now());
        if(result?.first) {
          p.answered++; p.correct+=Number(result.correct);
          const key=date(); p.daily[key]=(p.daily[key] || 0)+1;
          if(!p.days.includes(key)) p.days.push(key);
        }
      }
      if(["start","review-level","next","results","answer","type","level","hint","writing"].includes(action)) gradedExposure(p);
      if(lang==="ko" && api.levelFor(p,lang)===0 && p.gradedVocab?.readAloud!==false) {
        const r=api.current(p,lang);
        if(r && r.phase!=="done") {
          const word=api.entryFor(r);
          if(r.phase==="teach" || r.phase==="ask") return {speech:youngPrompt(p,r)};
          if(r.phase==="feedback") {
            const chosen=api.getEntry(r.chosen);
            const cue=r.correct?(r.hint?"그림을 보고 찾았어요. ":r.pos>=r.size?"다시 떠올렸어요. ":"맞았어요. "):
              chosen?"고른 그림은 "+chosen.term+". 다시 들어봐요. ":"다시 들어봐요. ";
            return {speech:[cue.trim(),word.term]};
          }
        }
      }
    }).then(result=>{if(result?.speech) readYoung(result.speech);}),
    startPictureRound: () => change(p => {
      if (view === "picturecards" && window.PictureCards?.start(p,p.studyLang)) pictureExposure(p);
    }),
    pictureDirection: direction => change(p => {
      if (view === "picturecards") window.PictureCards?.setDirection(p,p.studyLang,direction);
    }),
    tryPictureCard: () => change(p => {
      if (view === "picturecards" && window.PictureCards?.learn(p,p.studyLang)) pictureExposure(p);
    }),
    relearnPictureCard: () => change(p => {
      if (view === "picturecards" && window.PictureCards?.relearn(p,p.studyLang)) pictureExposure(p);
    }),
    pictureChoice: index => change(p => {
      if (view !== "picturecards") return;
      const result=window.PictureCards?.choose(p,p.studyLang,index);
      if (!result) return;
      pictureExposure(p);
      if (p.pictureCards.rounds[p.studyLang].position>=3) return;
      p.answered++;p.correct+=Number(result.correct);
      const d=date();p.daily[d]=(p.daily[d] || 0)+1;
      if (!p.days.includes(d)) p.days.push(d);
    }),
    nextPictureCard: () => change(p => {
      if (view !== "picturecards") return;
      const result=window.PictureCards?.next(p,p.studyLang);
      if (result?.completed) {p.sessions++;p.xp+=5;}
      if (result) pictureExposure(p);
    }),
    pictureSoundShown: ids => {
      if(view!=="picturecards" || !learner().wordMemory?.records.length) return;
      const owner=learner(), round=owner.pictureCards?.rounds[owner.studyLang];
      if(round?.phase!=="done")return;
      const known=owner.pictureCards.records;
      const visible=window.PictureCards.entries.filter(e=>e.lang===owner.studyLang && ids.includes(e.id) &&
        (round.ids.includes(e.id) || known.some(r=>r.id===e.id)));
      if(visible.length) return change(p=>{
        if(p===owner && p.pictureCards?.rounds[p.studyLang]===round)exposePictureWords(p,visible);
      },false);
    },
    speakPictureCard: control => {
      if(view!=="picturecards" || !control?.isConnected)return;
      const p=learner();
      window.PictureCards.play(window.PictureCards.model(p,p.studyLang),control,actions);
    },
    startReading: index => change(p => {
      const course = byCourse.get("ja-readings"), level = course?.levels[index];
      if (!level) return;
      switchStudy(p,"ja");
      startFocused(p,course,index,readingSet(p,level).map(q=>q.id),{readingWords:true});
    }),
    startPaper: (courseId,index,form) => change(p => {
      const course = byCourse.get(courseId);
      if (!course || courseLang(courseId) !== p.studyLang) return;
      const paper = advancedPapers(course).find(x => x.index === index && x.form === form);
      if (!paper) return;
      if (p.run) {
        if (!confirm("진행 중인 학습을 여기서 마치고 이 세트를 시작할까요? 제출한 답은 기록에 남아요.")) return;
        finish(p,false);
      }
      p.courseId = courseId;
      p.levelIndex = index;
      beginRun(p,"exam",paper.items.map(item => item.id));
      p.run.paper = form;
      p.run.deadline = Date.now() + paper.minutes * 60000;
      go("quiz");
    }),
    startProduction: id => change(p => {
      const entry = bank.get(id);
      if (!entry || courseLang(entry.course.id) !== p.studyLang ||
          !advancedProduction(entry.course).some(task => task.id === id)) return;
      startFocused(p,entry.course,entry.index,[id],{production:id,skill:examSkill(entry.item)});
    }),
    expirePaper: id => {
      const run = learner().run;
      if (view === "quiz" && run?.id === id && run.paper && Date.now() >= run.deadline)
        return change(() => {});
    },
    go: to=>["graded","quiz","trip"].includes(to)?change(()=>go(to)):go(to),
    switchLanguage: lang => change(p => {
      switchStudy(p,lang);
      if ((view === "pictures" && lang !== "ko") || (view === "kanji" && lang !== "ja")) go("home");
    }),
    enterLanguage: (lang, destination) => change(p => {
      if (!languages.includes(lang)) return;
      switchStudy(p,lang);
      const screens=["flash","basics","graded","trip","papers","courses","words","picturecards","review","records"];
      go(lang==="ko" && destination==="pictures" ? "pictures":screens.includes(destination)?destination:"home");
    }),
    gradedDraft: saveGradedDraft,
    wordDraft: saveWordDraft,
    pinWord: async (key,id)=>{
      let pin;
      const saved=await change(p=>{
        if(view!=="words" || wordFeedback || key!==p.wordPrefs.lang+p.wordPrefs.level)return {ok:false};
        const r=p.wordRounds?.[key], before=r?.pin;
        if(!window.WordRound.pin(p,date(),id))return {ok:false};
        pin=r.pin;
        return {rollback:()=>{
          if(before)r.pin=before;
          else delete r.pin;
        }};
      },false);
      return saved?.ok?{ok:true,pin}:saved;
    },
    visitNotebook: op=>change(p=>{
      if(view!=="lobby")return;
      if(op==="preview"){
        const today=date();
        const task=window.WordRound.plan(p,window.MALSSI_WORDS,today,Date.now())?.task;
        if(task?.mode==="learn" && !task.assisted && !p.wordDraft?.text)
          window.WordRound.command(p,today,"study",task);
      }else if(["again","mistakes","more","review","resume"].includes(op))window.WordRound.command(p,date(),op);
      go("words");
    }),
    listenForClue: (started,failed)=>{
      const task=shownWord;
      if(view!=="words" || wordFeedback || !task?.round ||
          !["learn","again"].includes(task.mode) || task.day!==date())return;
      // Start inside the original tap. A silent or failed player has not
      // given anything away, so only the playing event counts as a hint.
      window.WordSounds.play(actions,task.entry,{failed,started:()=>{
        if(task!==shownWord || task.day!==date() || wordFeedback)return;
        started();
        if(!task.heard)change(p=>{
          if(task===shownWord && view==="words" && !wordFeedback)
            window.WordRound.command(p,date(),"voice",task);
        },false);
      }});
    },
    wordRound: op=>{
      const asked=shownWord;
      return change(p=>{
        if(view!=="words" || wordFeedback || asked!==shownWord)return;
        const today=date();
        if(asked?.round && asked.day!==today)return;
        if(op==="hint")window.WordRound.showChoices(p,asked,today);
        else window.WordRound.command(p,today,op,asked);
      });
    },
    openWords: (lang, level) => change(p => {
      lang ||= p.studyLang;
      if (!languages.includes(lang)) return;
      switchStudy(p,lang);
      const due=view==="review" && level===undefined ?
        memory.dueEntry(p,window.MALSSI_WORDS,lang,Date.now(),dictionaryIndex):null;
      if(due)level=due.type==="dictionary"?wordLevels[lang].length-1:due.level;
      if (Number.isInteger(level) && wordLevels[lang][level]) {
        p.wordPrefs = {lang, level};
        p.languageStates[lang].wordLevel = level;
        if(due)window.WordRound?.command(p,date(),"review");
        else p.languageStates[lang].pickedWordLevel=true;
      }
      go("words");
    }),
    wordFilter: (lang, level) => change(p => {
      if (view !== "words" || !languages.includes(lang) ||
          !Number.isInteger(level) || !wordLevels[lang][level]) return;
      switchStudy(p,lang);
      p.wordPrefs = {lang, level};
      p.languageStates[lang].pickedWordLevel=true;
      window.speechSynthesis?.cancel();
      window.hangulAudio?.stop();
      wordFeedback = null;
      extraWord = false;
      youngWord = null; youngRound = null;
    }),
    startYoungWord: () => {
      const asked = shownWord;
      return Promise.resolve(change(p => {
        if (view !== "words" || wordFeedback || asked !== shownWord || !asked?.young ||
            youngWord?.owner !== p.id) return;
        // Teach/expose BEFORE revealing spelling or playing its audio. A guided
        // answer must never create or replace a blind baseline/first check.
        memory.teach(p,asked.entry.id,Date.now());
        youngWord.phase = "teach"; youngWord.assisted = true; youngWord.wrong = [];
        p.wordDraft = null;
        return {ok:true,speech:youngSpeech(asked.entry)};
      })).then(result => {if(result?.ok)actions.speak(result.speech,"ko-KR");return result;});
    },
    findYoungWord: () => {
      const asked = shownWord;
      return Promise.resolve(change(p => {
        if (view !== "words" || wordFeedback || asked !== shownWord || !asked?.young ||
            !["teach","write"].includes(asked.phase) || !asked.assisted || youngWord?.owner !== p.id) return;
        memory.noteExposure(p,asked.entry.id,Date.now());
        youngWord.phase = "choice";
        return {ok:true,speech:youngSpeech(asked.entry,true)};
      })).then(result => {if(result?.ok)actions.speak(result.speech,"ko-KR");return result;});
    },
    writeYoungWord: () => {
      if (view !== "words" || wordFeedback || !shownWord?.young || youngWord?.owner !== learner().id) return;
      youngWord.phase = "write";
      render();
    },
    youngWordChoice0: () => chooseYoung(0),
    youngWordChoice1: () => chooseYoung(1),
    youngWordChoice2: () => chooseYoung(2),
    answerWord: (text, id) => {
      const asked = shownWord;
      change(p => {
        if (view !== "words" || wordFeedback || !asked || asked !== shownWord || asked.entry.id !== id || asked.entry.lang !== p.studyLang) return;
        const {entry, mode} = asked;
        const now = Date.now();
        let correct;
        if(asked.round && asked.day!==date()){
          notice="새로운 날이에요. 오늘 풀 단어를 다시 준비했어요.";
          return;
        }
        if (asked.studying || (asked.young && asked.phase !== "write")) return;
        if (asked.young && (asked.assisted || asked.unscored)) {
          correct = memory.matches(entry,text);
          memory.teach(p,id,now);
          finishYoung(p,entry,{mode:"guided-write",correct,assisted:asked.assisted,input:text.slice(0,120)});
          return;
        } else if (mode === "again") {
          correct=memory.matches(entry,text);
        } else if (mode === "learn") {
          correct = memory.matches(entry, text);
          memory.teach(p, id, now, asked.assisted?undefined:correct);
        } else {
          const result = memory.submit(p, entry, mode, text, now);
          if (!result.accepted) {
            notice = "복습 일정이 바뀌었어요. 지금 표시된 단어부터 이어 가세요.";
            return;
          }
          correct = result.correct;
          p.answered++;
          p.correct += Number(correct);
          p.daily[date()] = (p.daily[date()] || 0) + 1;
        }
        const session=asked.round ? window.WordRound.mark(p,asked,date(),correct,text) : null;
        if (mode!=="again" && !p.days.includes(date())) p.days.push(date());
        extraWord = false;
        p.wordDraft = null;
        wordFeedback = {owner:p.id, entry, mode, correct, session, assisted:!!asked.assisted,
          picked:asked.withHelp, returning:asked.returning, input:text.slice(0,120)};
        if (asked.young) finishYoung(p,entry,{mode,correct,assisted:false,input:text.slice(0,120)});
      });
    },
    nextWord: () => {
      const continueGuided = wordFeedback?.young && wordFeedback.assisted;
      wordFeedback = null;
      youngWord = null;
      window.speechSynthesis?.cancel();
      window.hangulAudio?.stop();
      render();
      if (continueGuided && shownWord?.young) return actions.startYoungWord();
    },
    addWord: () => {
      if (view !== "words" || shownWord || wordFeedback) return;
      extraWord = true;
      render();
    },
    openWordCard: id => change(p => {
      if (view !== "words") return;
      const entry = window.MALSSI_WORDS.find(w => w.id === id);
      if (!entry || entry.lang !== p.studyLang) return;
      if (!memory.noteExposure(p,id,Date.now())) memory.teach(p,id,Date.now());
      p.wordPrefs = {lang:entry.lang,level:entry.level};
      if (p.wordDraft?.id === id) p.wordDraft = null;
      wordFeedback = {owner:p.id,entry,mode:"browse"};
      youngWord = null;
      window.speechSynthesis?.cancel();
    }),
    readKana: button=>{
      const p=learner(), api=window.JapaneseAnswers;
      if(!api || p.studyLang!=="ja" || !button?.isConnected)return;
      let e, typed;
      if(view==="graded"){
        const r=window.GradedVocab.current(p,"ja");
        if(r?.phase!=="feedback")return;
        e=window.GradedVocab.entryFor(r);
        if(!r.correct)typed=r.pos<r.size?r.errors?.[e.id]?.typed:r.retryInput;
      }else if(view==="words" && wordFeedback?.owner===p.id && wordFeedback.entry?.lang==="ja"){
        e=wordFeedback.entry;
        if(!wordFeedback.correct && !wordFeedback.picked)typed=wordFeedback.input;
      }
      if(!e)return;
      const comparison=api.contrast(e,typed);
      if(button.hasAttribute("data-reading-usage")){
        const sample=comparison?.example;
        const section=button.closest(".jp-usage[open]");
        if(!sample || sample.text!==section?.querySelector("[lang=ja]")?.textContent)return;
        return window.WordSounds.example(actions,sample.text,button);
      }
      return api.playReading(e,comparison,button,actions);
    },
    hearExample: button => actions.hearWord(true,button),
    hearWord: (sentence=false,button=null) => {
      if (view !== "words") return;
      if (!wordFeedback && shownWord?.young && shownWord.assisted) {
        const asked = shownWord;
        return Promise.resolve(change(p => {
          if (asked !== shownWord || youngWord?.owner !== p.id) return;
          memory.noteExposure(p,asked.entry.id,Date.now());
          return {ok:true,speech:sentence?asked.entry.example:youngSpeech(asked.entry,asked.phase==="choice")};
        })).then(result => {if(result?.ok)actions.speak(result.speech,"ko-KR");return result;});
      }
      if (wordFeedback?.owner !== learner().id) return;
      const entry = wordFeedback.entry;
      if (wordFeedback.young) {
        const feedback = wordFeedback;
        return Promise.resolve(change(p => {
          if (wordFeedback !== feedback || feedback.owner !== p.id) return;
          memory.noteExposure(p,entry.id,Date.now());
          return {ok:true,speech:sentence?entry.example:youngSpeech(entry)};
        })).then(result=>{if(result?.ok)actions.speak(result.speech,"ko-KR");return result;});
      }
      if(!sentence && window.WordRound?.entry(entry.id) && window.WordSounds){
        return window.WordSounds.play(actions,entry);
      }
      const example = entry.type === "dictionary" ? entry.definition :
        wordFeedback.mode === "check" ? entry.probe.replace("___", entry.term) : entry.example;
      if(sentence && entry.lang==="ja" && window.WordSounds?.example(actions,example,button))return;
      window.WordSounds?.stop();
      actions.speak(sentence?example:entry.reading || entry.term,
        entry.lang === "ko" ? "ko-KR" : entry.lang === "ja" ? "ja-JP" : "en-US",sentence ? 0.92 : 0.84);
    },
    resume: () => {
      if (learner().run) go("quiz");
    },
    chooseBranch: (id,index) => change(p => {
      const r = p.run, item = r && bank.get(r.queue[r.position]).item;
      if (view !== "quiz" || !item || item.id !== id || !Number.isInteger(index) ||
          !item.branches?.[index] || r.grade || r.revealed || r.branchIndex === index) return;
      if ((r.branchIndex ?? 0) === index) return;
      if (r.draft.trim() && !confirm("메모를 지우고 다른 상황으로 바꿀까요?")) return;
      r.branchIndex = index;
      r.draft = "";
      window.speechSynthesis?.cancel();
    }),
    finishPictures: ids => change(p => {
      if (!["basics","pictures"].includes(view) || p.studyLang !== "ko" || ids.length !== 3 || new Set(ids).size !== 3) return;
      if (!ids.every(id => words.some(w => w.id === id && w.lang === "ko" && w.level === 0))) return;
      ids.forEach(id => memory.teach(p,id));
      if (!p.days.includes(date())) p.days.push(date());
      go("home");
      notice = "오늘 만난 낱말 3개를 단어장에 담았어요.";
    }),
    finishLetters: (deck,group) => change(p => {
      const sets=window.studyLetters[p.studyLang];
      if (!sets?.[deck]?.groups[group]) return;
      p.foundation ??= {};
      const completed=p.foundation[p.studyLang] ??= [];
      const key=deck+"-"+group;
      if (!completed.includes(key)) completed.push(key);
      if (!p.days.includes(date())) p.days.push(date());
      window.Flash?.remember(p,p.studyLang,"basics");
      go("home");
      notice="글자 묶음을 마쳤어요.";
    }),
    startRecording: id => change(p => {
      const clip=window.studyRecordings.find(r=>r.id===id);
      if (!clip || courseLang(clip.owner)!==p.studyLang) return;
      const c=byCourse.get(clip.owner);
      startFocused(p,c,clip.tier,c.levels[clip.tier].items.filter(q=>q.recording===id).map(q=>q.id),{recording:id});
    }),
    startScenario: id => change(p => {
      const entry = bank.get(id);
      if (!entry || entry.item.turn !== 1 || entry.course.id !== conversationId(p.studyLang)) return;
      const queue = entry.level.items.filter(q=>q.scenario===entry.item.scenario).map(q=>q.id);
      startFocused(p,entry.course,entry.index,queue,{scene:entry.item.scenario});
    }),
    startReadingLab: (id,levelIndex) => change(p => {
      const course=byCourse.get(id);
      const items=course?.levels[levelIndex]?.appliedReading;
      if (!items?.length || courseLang(id)!==p.studyLang || !Number.isInteger(levelIndex)) return;
      const groups=new Map();
      for (const item of shuffle(items)) {
        const previous=groups.get(item.exercise);
        if (!previous || (p.cards[item.id]?.seen||0)<(p.cards[previous.id]?.seen||0)) groups.set(item.exercise,item);
      }
      startFocused(p,course,levelIndex,Array.from(groups.values(),q=>q.id),{applied:true});
    }),
    startSkill: (id, levelIndex, skill) => change(p => {
      const course = byCourse.get(id);
      if (!course || courseLang(id)!==p.studyLang || !Number.isInteger(levelIndex)) return;
      const group = practiceGroups(p,course,levelIndex).find(g=>g.skill===skill);
      if (!group) return;
      const pool = group.fresh.length ? group.fresh :
        [...group.items].sort((a,b)=>(p.cards[a.id]?.seen||0)-(p.cards[b.id]?.seen||0));
      // One passage at a time keeps a short session coherent.
      const chosenSet = examSet(pool[0]);
      startFocused(p,course,levelIndex,pool.filter(q=>examSet(q)===chosenSet).map(q=>q.id),{skill});
    }),
    openConversation: () => change(p => {
      const id = conversationId(p.studyLang), course = byCourse.get(id);
      if (!course) return;
      const run = p.run;
      const runningCourse = run && (run.courseId || bank.get(run.queue[run.position]).course.id);
      if (run?.mode === "lesson" && runningCourse === id &&
          run.queue.every(qid => bank.get(qid).course.id === id)) {
        p.courseId = id;
        p.levelIndex = Number.isInteger(run.levelIndex) && course.levels[run.levelIndex] ? run.levelIndex : bank.get(run.queue[run.position]).index;
        p.languageStates[p.studyLang].conversationLevel = p.levelIndex;
        go("quiz");
        return;
      }
      if (run && !confirm("지금 학습을 마치고 회화 과정으로 바꿀까요? 채점한 답은 기록에 남고, 아직 제출하지 않은 답과 초안은 버려집니다.")) return;
      const remembered = p.courseId === id ? p.levelIndex : p.languageStates[p.studyLang].conversationLevel;
      const levelIndex = course.levels[remembered] ? remembered : 0;
      if (run) finish(p,false);
      p.courseId = id;
      p.levelIndex = levelIndex;
      p.languageStates[p.studyLang].conversationLevel = levelIndex;
      beginRun(p,"lesson",plan(p,"lesson"));
      go("quiz");
    }),
    select: (id, i) =>
      change((p) => {
        if (!byCourse.get(id)?.levels[i]) return;
        switchStudy(p,courseLang(id));
        if (p.run && (id !== p.courseId || i !== p.levelIndex)) {
          if (!confirm("지금까지 푼 답을 기록하고 선택한 과정으로 바꿀까요?"))
            return;
          finish(p);
        }
        p.courseId = id;
        p.levelIndex = i;
        go("home");
      }),
    startPath: (id, index, mode = "lesson", shortRound = false) => change(p => {
      const course = byCourse.get(id);
      if (!course?.levels[index] || !Number.isInteger(index) ||
          !["lesson","exam"].includes(mode) || (mode === "exam" && !isExamCourse(id))) return;
      switchStudy(p,courseLang(id));
      if (p.run) {
        if (p.courseId === id && p.levelIndex === index && p.run.mode === mode) {
          go("quiz"); return;
        }
        const prompt = id === "topik"
          ? "Save your answered questions and start this TOPIK level? / 푼 답을 기록하고 선택한 단계로 시작할까요?"
          : "지금까지 푼 답을 기록하고 선택한 단계로 시작할까요?";
        if (!confirm(prompt)) return;
        finish(p,false);
      }
      p.courseId = id; p.levelIndex = index;
      if (isConversation(id)) p.languageStates[p.studyLang].conversationLevel = index;
      const queue = plan(p,mode);
      if (!queue.length) return;
      beginLesson(p,mode,queue,undefined,shortRound);
      go("quiz");
    }),
    start: (mode = "lesson", shortRound = false) =>
      change((p) => {
        if (!["lesson", "review", "exam"].includes(mode)) return;
        if (mode === "exam" && !isExamCourse(p.courseId)) {
          notice = "이 과정은 일반 학습으로 연습해 주세요.";
          return;
        }
        if (p.run) {
          go("quiz");
          return;
        }
        const preview = mode === "lesson" ? getPreview(p) : null;
        const queue = preview?.queue || plan(p, mode);
        if (!queue.length) {
          notice = "오늘 예정된 복습을 모두 마쳤어요.";
          return;
        }
        beginLesson(p,mode,queue,preview?.options,shortRound);
        go("quiz");
      }),
    finishAndReview: () => {
      const owner = learner(), original = owner.run;
      if (view !== "review" || !original || original.mode === "review" || !dueEntries(owner).length) return;
      change(p => {
        if (view !== "review" || p.id !== owner.id || p.run !== original ||
            p.run.mode === "review" || !dueEntries(p).length) return;
        if (!confirm("지금 학습을 마치고 복습할까요? 채점한 답은 기록에 남고, 아직 제출하지 않은 답과 초안은 버려집니다.")) return;
        const queue = plan(p,"review");
        if (!queue.length) return;
        // Finish and replace under this same guarded write; no intermediate screen
        // or nested action/lock can award the completion bonus a second time.
        finish(p,false);
        beginRun(p,"review",queue);
        go("quiz");
      });
    },
    beginAnswer: (index) => {
      const shown = previewCache;
      change((p) => {
        if (view !== "home" || !shown || p.run || getPreview(p) !== shown ||
            !Number.isInteger(index) || index < 0 || index >= shown.options.length) return;
        beginRun(p, "lesson", shown.queue, shown.options);
        const correctIndex = shown.options.indexOf(shown.item.options[0]);
        grade(p, index, index === correctIndex, correctIndex);
        go("quiz");
      });
    },
    continueLearning: () => {
      if (learner().courseId === "ja-readings") { go("kanji"); return; }
      const mode = learner().result?.mode;
      actions.start(mode === "exam" && isExamCourse(learner().courseId) ? "exam" :
        mode === "review" && dueEntries(learner()).length ? "review" : "lesson", !!learner().result?.practice?.shortRound);
    },
    answer: (index) =>
      change((p) => {
        const r = p.run;
        if (
          view !== "quiz" ||
          !r ||
          r.grade ||
          !Number.isInteger(index) ||
          index < 0 ||
          index >= r.options.length
        )
          return;
        const correctIndex = r.options.indexOf(resolvedRun().item.options[0]);
        grade(p, index, index === correctIndex, correctIndex);
      }),
    self: (correct) =>
      change((p) => {
        if (
          view === "quiz" &&
          p.run?.revealed &&
          !p.run.grade &&
          !p.run.options.length &&
          typeof correct === "boolean"
        )
          grade(p, null, correct, null);
      }),
    type: (text) =>
      change((p) => {
        const item = resolvedRun()?.item;
        if (
          view !== "quiz" ||
          !p.run ||
          p.run.grade ||
          item?.kind !== "type" ||
          !String(text).trim()
        )
          return;
        p.run.draft = String(text).slice(0, 6000);
        grade(p, null, matchesAnswer(p.run.draft, item.model, item.readingWord), 0);
      }),
    unknownType: () => change(p => {
      const item = resolvedRun()?.item;
      if (view !== "quiz" || !p.run || p.run.grade || item?.kind !== "type") return;
      p.run.draft="";
      grade(p,null,false,0);
    }),
    reveal: () =>
      change((p) => {
        if (p.run) p.run.revealed = true;
      }),
    draft: saveDraft,
    next: () =>
      change((p) => {
        const r = p.run;
        if (view !== "quiz" || !r?.grade) return;
        if (r.position + 1 < r.queue.length) {
          r.position++;
          setQuestion(r);
          window.speechSynthesis?.cancel();
          window.scrollTo(0, 0);
          return;
        }
        finish(p);
      }),
    finishRun: () => {
      if (
        learner().run &&
        confirm(learner().run.paper ? "답안을 제출할까요? 남은 문제는 미응답으로 채점해요." :
          "여기서 마칠까요? 지금까지 푼 답은 기록에 남아요.")
      )
        change((p) => finish(p));
    },
    advance: () =>
      change((p) => {
        const next = graph.get(node(p.courseId, p.levelIndex)) || [];
        if (next.length === 1) {
          [p.courseId, p.levelIndex] = next[0];
          go("home");
        } else {
          go("courses");
        }
      }),
    speak: (text, lang, rate, optional=false, ended, onFailure, onStart) => {
      const q = resolvedRun();
      const locale=lang || q?.course.lang;
      if(!locale || !text) return;
      window.document?.querySelector?.("#app malssi-recorder")?.beforeExample?.();
      const language=locale.split("-")[0];
      if(!ended) stopYoungAudio();
      const young=language==="ko" && ((view==="graded" && window.GradedVocab.levelFor(learner(),"ko")===0) ||
        (view==="words" && (shownWord?.young || wordFeedback?.young)));
      const clip=!ended && young && view==="graded" && youngClip(text);
      if(clip) {
        const failed=()=>actions.speak(text,locale,0.72,optional,()=>{});
        if(window.hangulAudio?.play(null,language,String(text),{clip,failed})) return;
      }
      if(!ended && !young && window.hangulAudio?.play(null,language,String(text),
        {slow:rate===0.72,failed:onFailure,started:onStart})) return;
      window.hangulAudio?.stop();
      const report=()=>{
        if(onFailure) return onFailure();
        ended?.();
        const hint=window.document?.querySelector("dialog[open] [data-scene-panel] [role=status]") ||
          window.document?.querySelector("dialog[open] [role=status]") || window.document?.querySelector(".notice");
        if(hint) hint.textContent=!window.speechSynthesis && !window.AudioContext && !window.webkitAudioContext
          ?"소리를 재생할 수 없어요. 다른 브라우저에서 열어 보세요."
          :"소리를 재생하지 못했어요. 기기의 음성 출력 언어와 미디어 음량을 확인해 주세요.";
      };
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance==="undefined") {
        report();
        return;
      }
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = locale;
      if(onStart) u.onstart=onStart;
      if(ended) u.onend=ended;
      u.rate = rate === 0.65 ? 0.65 : young || rate === 0.72 ? 0.72 : rate === 0.84 ? 0.84 : 0.92;
      if (navigator.onLine === false) {
        // Prefer an installed voice offline, retaining the system fallback if
        // voices are not yet available or no matching local language exists.
        try {
          const code = value => String(value || "").replace(/_/g,"-").toLowerCase();
          const requested = code(u.lang), primary = requested.split("-")[0];
          const local = (window.speechSynthesis.getVoices?.() || []).filter(voice => voice.localService);
          const voice = local.find(voice => code(voice.lang) === requested) ||
            local.find(voice => code(voice.lang).split("-")[0] === primary);
          if (voice) u.voice = voice;
        } catch { /* Voice enumeration is optional; use the system default. */ }
      }
      u.onerror = (e) => {
        if (!["interrupted","canceled"].includes(e.error) && !optional) report();
      };
      window.speechSynthesis.cancel();
      if(window.speechSynthesis.paused) window.speechSynthesis.resume();
      try { window.speechSynthesis.speak(u); } catch { report(); }
    },
    exportData: () => {
      let url, link;
      try {
        url = URL.createObjectURL(
          new Blob([JSON.stringify(backupPayload())], { type: "application/json" }),
        );
        link = document.createElement("a");
        link.href = url;
        link.download = "열매스터디-" + date() + ".json";
        link.hidden = true;
        document.body.append(link);
        // Keep the download inside the original tap. A slow browser may
        // resolve the blob after the click handler has already returned.
        link.click();
        return true;
      } catch {
        return false;
      } finally {
        link?.remove();
        if (url) setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    },
    importData: async (file, cloudKey) => {
      try {
        if (!file || file.size > 8 * 1024 * 1024) throw Error();
        const incoming = validate(JSON.parse(await file.text()));
        incoming.profiles.forEach(normalizeProfile);
        return await change(() => {
          if (!writable || (cloudKey!==undefined && cloudKey!==ownerKey())) return {ok:false,reason:"changed"};
          const profiles = restorePlan(incoming);
          if (profiles.length > 100) {
            notice = "보관할 이전 기록이 많아 복원하지 못했어요. 현재 기록은 그대로이며 백업 파일도 바뀌지 않았어요.";
            return {ok:false,reason:"capacity"};
          }
          const selected = incoming.profiles.find(p => p.id === incoming.active) || incoming.profiles[0];
          if (bytes(JSON.stringify(backupPayload(profiles,selected.id))) > 8 * 1024 * 1024) {
            notice = "기존 기록을 모두 보관하면 백업 용량을 넘어 복원하지 못했어요. 현재 기록과 선택한 파일은 그대로예요.";
            return {ok:false,reason:"capacity"};
          }
          if ((hasProgress(learner()) || learner().days.length) && recordContent(learner(),true) !== recordContent(selected,true) &&
              !confirm(cloudKey!==undefined?"이 기기의 진도를 선택한 진도로 바꿀까요? 지금 기록은 따로 보관돼요. 확실하지 않으면 취소하세요(추천).":"현재 기록이 바뀝니다. 먼저 취소하고 기록 파일을 저장하세요(추천). 계속하면 기존 기록은 보관하고 백업을 복원합니다. 계속할까요?")) return {ok:false,reason:"cancelled"};
          const previous=db.profiles, previousId=learner().id;
          db.profiles = profiles;
          activateRecord(selected.id);
          if(cloudKey===undefined) go("settings");
          notice = "백업의 개인 기록을 복원했어요. 이전 기록도 다음 백업 파일에 함께 보관됩니다.";
          return {ok:true,rollback:()=>{
            db.profiles=previous;
            activateRecord(previousId);
            notice="저장 공간이 부족해 불러오기를 중단했어요. 기존 진도를 유지했어요.";
          }};
        });
      } catch {
        notice =
          "읽을 수 없는 백업이에요. 열매스터디에서 받은 JSON 파일을 골라 주세요.";
        render();
        return {ok:false,reason:"invalid"};
      }
    },
  };
  // Account ownership belongs to this device only. The active workspace and its
  // parked siblings switch in one localStorage write, never through an import.
  const ownerKey = () => db.owner || "";
  function leavePrivateRecord(reason="") {
    // Even when storage is unavailable a signed-out tab must not display
    // the last account or offer it as a guest's export.
    stopSaving();
    const guest=fresh("나");
    normalizeProfile(guest);
    db={version:2,active:guest.id,profiles:[guest]};
    raw=undefined;
    activateRecord(guest.id);
    youngWord=null; youngRound=null;
    try { sessionStorage.removeItem("malssi-flash-pending"); } catch {}
    notice=reason;
    go("lobby");
  }
  async function useAccount(key,erase=false) {
    if (key!=="" && !/^[a-f0-9]{64}$/.test(key)) return false;
    if (ownerKey()===key) return true;
    const swap = () => {
      if (!sync() || !writable) return false;
      if (ownerKey()===key) return true;
      const parked={...db.parked}, current=ownerKey(), destination=key || "guest";
      let next=parked[destination];
      if (next) {
        validate(next);
        next.profiles.forEach(p=>normalizeProfile(p));
        delete parked[destination];
      }
      db.profiles.forEach(saveLanguage);
      const local={version:2,active:learner().id,profiles:db.profiles};
      // First sign-in carries this guest's work into a private local space.
      // Returning accounts always reopen their own space.
      if (!current && key && !next) next=local;
      else if (!erase) parked[current || "guest"]=local;
      if (!next) {
        const blank=normalizeProfile(fresh("나"));
        next={version:2,active:blank.id,profiles:[blank]};
      }
      const updated={version:2,active:next.active,profiles:next.profiles,owner:key,parked};
      const text=JSON.stringify(updated);
      localStorage.setItem(KEY,text);
      raw=text;
      db=updated;
      activateRecord(next.active);
      youngWord=null;
      youngRound=null;
      return true;
    };
    try {
      return navigator.locks ? await navigator.locks.request(KEY,swap) : swap();
    } catch { return false; }
  }
  // Cloud synchronization is manual. Authentication belongs to the account client;
  // a backup never supplies an account identity or selects another local record.
  window.studyCloudLocal = {
    ownerKey, useAccount, canSave:()=>writable, leavePrivateRecord,
    hasProgress: () => hasProgress(learner()) || !!learner().days?.length,
    refresh: () => render(),
    snapshot: () => {
      const profile = JSON.parse(JSON.stringify(learner()));
      saveLanguage(profile);
      return JSON.parse(JSON.stringify({version:2,active:profile.id,profiles:[profile],
        backup:{scope:"personal",archivedRecords:0}}));
    },
    restore: async (payload, expectedKey=ownerKey()) => {
      try {
        const incoming = JSON.parse(JSON.stringify(payload));
        if (incoming?.version !== 2 || !Array.isArray(incoming.profiles) || incoming.profiles.length !== 1)
          return {ok:false,reason:"invalid"};
        const profile = incoming.profiles[0];
        if (!plain(profile)) return {ok:false,reason:"invalid"};
        profile.id = learner().id;
        delete profile.archiveSourceId;
        delete profile.identity;
        delete profile.user_id;
        delete profile.userId;
        const backup = {version:2,active:profile.id,profiles:[profile]};
        validate(backup);
        const text = JSON.stringify(backup);
        if (bytes(text) > 8*1024*1024) return {ok:false,reason:"capacity"};
        return await actions.importData({size:bytes(text),text:async()=>text},expectedKey);
      } catch {
        return {ok:false,reason:"invalid"};
      }
    },
  };
  function activateRecord(id) {
    window.Listening?.clearDrafts?.();
    active = id;
    db.active = id;
    wordFeedback = null; shownWord = null; extraWord = false;
    window.speechSynthesis?.cancel();
    try {
      sessionStorage.setItem(SESSION, id);
    } catch {}
  }
  // Returning from sleep may change the review count, even on the same day.
  // Never replace a correction in progress, open settings or an active game.
  function refreshResult() {
    if(view!=="graded" || document.hidden || !document.querySelector(".graded.finished")) return;
    const p=learner(), lang=p.studyLang, api=window.GradedVocab, now=Date.now();
    const deck=api.deck(lang,api.levelFor(p,lang));
    const changed=lastRenderDay!==date() || deck?.some(({id})=>{
      const due=p.gradedVocab.cards[id]?.[1];
      return due>lastRenderAt && due<=now;
    });
    if(!changed) return;
    const busy=document.querySelector("dialog[open],.page-graded details[open],.round-settings[open]");
    if(busy) {
      // Some game dialogs remove themselves on close. Listen directly.
      busy.addEventListener(busy.tagName==="DIALOG"?"close":"toggle",refreshResult,{once:true});
      return;
    }
    const restore=["[data-harvest]","[data-recall]","[data-mini]","[data-followup]",".round-mistakes>summary",
      ".all-answers>summary",".practice-goal>summary",".round-settings>summary"]
      .find(selector=>document.activeElement?.matches(selector));
    render();
    if(restore) {
      const el=document.querySelector(restore);
      const target=restore==="[data-followup]" && (!el || el.hidden)?document.querySelector(".graded-exits .primary"):el;
      target?.focus({preventScroll:true});
    }
  }
  window.document?.addEventListener("visibilitychange", () => {
    if(document.hidden) return;
    if(view==="graded") refreshResult();
    else if(["lobby","home","trip"].includes(view) && lastRenderDay!==date()) {
      const dialog=document.querySelector("dialog[open]");
      if(!dialog) {render();return;}
      // Defer only the calendar redraw. Owner verification below still runs.
      const owner=ownerKey(), profile=learner(), previousView=view;
      dialog.addEventListener("close",()=>{
        if(!document.hidden && view===previousView && ownerKey()===owner && learner()===profile && lastRenderDay!==date()) render();
      },{once:true});
    }
  });
  window.addEventListener("pageshow",e=>{
    if(!e.persisted) return;
    // pagehide clears the form so the back/forward cache contains no answer.
    // Re-read the owner and round before showing the saved draft.
    if(view==="graded" && document.getElementById("graded-input")) {
      if(sync()) render();
    } else refreshResult();
  });
  window.addEventListener("popstate", () => {
    wordFeedback = null;
    extraWord = false;
    youngWord = null; youngRound = null;
    view=readView();
    scrollPolicy(view);
    if(view==="lobby") window.scrollTo(0,0);
    if (view === "pictures") switchStudy(learner(),"ko");
    if (view === "kanji") switchStudy(learner(),"ja");
    window.speechSynthesis?.cancel();
    render();
  });
  window.addEventListener("storage", (e) => {
    if (e.key!==KEY && e.key!==null) return;
    if (e.newValue===null) {
      window.Listening?.clearDrafts?.();
      if(ownerKey()) leavePrivateRecord();
      else stopSaving();
      return;
    }
    // Never replace unsaved guest work with a subsequent write from another tab.
    if (!writable) {
      if(ownerKey()) {
        try {
          if((JSON.parse(e.newValue).owner || "")!==ownerKey()) leavePrivateRecord();
        } catch { leavePrivateRecord(); }
      }
      return;
    }
    if (e.key === KEY && e.newValue) {
      try {
        wordFeedback = null;
        youngWord = null; youngRound = null;
        const previousOwner=ownerKey(), previous=learner();
        db = validate(JSON.parse(e.newValue));
        db.profiles.forEach(normalizeProfile);
        active = db.profiles.some(p => p.id === db.active) ? db.active : db.profiles[0].id;
        raw = e.newValue;
        if(!pending && view==="lobby" && previousOwner===ownerKey() &&
            window.StudyMini?.keepPicnic?.(previous,learner())) return;
        if(previousOwner!==ownerKey() || previous.id!==learner().id) window.Listening?.clearDrafts?.();
        if(previousOwner!==ownerKey() && view!=="account") go("lobby");
        else render();
      } catch {
        notice = "다른 탭의 기록을 읽지 못했어요.";
        render();
      }
    }
  });
  async function launch() {
    // Recover only against the exact account and database used by the interrupted screen.
    let receipt;
    try { receipt=JSON.parse(sessionStorage.getItem("malssi-flash-pending")); } catch {}
    if(receipt) {
      if(receipt.base===raw && receipt.owner===(db.owner || "") && receipt.id===learner().id &&
          receipt.lang===learner().studyLang && ["flash","marked"].includes(view) &&
          typeof receipt.term==="string" && /^\d{4}-\d{2}-\d{2}$/.test(receipt.day) &&
          Number.isSafeInteger(receipt.at) && window.Flash?.valid(receipt.flashCards))
        await actions.flashSeen(receipt.lang,receipt.term,receipt.flashCards,receipt.id,receipt);
      try { sessionStorage.removeItem("malssi-flash-pending"); } catch {}
    }
    // Consume a launch-only language hint so later manual switches survive reload.
    if (typeof URL === "function" && typeof location.href === "string") {
      try {
        const url = new URL(location.href), lang = url.searchParams.get("lang");
        if (languages.includes(lang)) {
          switchStudy(learner(),lang);
          url.searchParams.delete("lang");
          if (typeof history.replaceState === "function")
            history.replaceState(history.state,"",url.pathname + url.search + url.hash);
        }
      } catch { /* Minimal test hosts and file viewers may not implement browser URLs. */ }
    }
    if (view === "pictures") switchStudy(learner(),"ko");
    if (view === "kanji") switchStudy(learner(),"ja");
    write();
    render();
    if(view==="lobby" && typeof window.scrollTo==="function") window.scrollTo(0,0);
  }
  // Verify signed-in records before displaying a deep link or resuming a tab.
  // A guest can still start immediately, even without network access.
  let verifying=false;
  async function verifyOwner(first=false) {
    if(verifying || !ownerKey()) return;
    const app=document.getElementById("app"), before=ownerKey();
    verifying=true;
    app.hidden=true;
    const gate=document.createElement("section");
    gate.className="session-check";
    gate.innerHTML='<p role="status">내 학습 기록을 확인하고 있어요.</p>';
    app.before(gate);
    function finish(offline=false) {
      verifying=false;
      gate.remove();
      app.hidden=false;
      if(first) launch();
      else if(before!==ownerKey()) go("lobby");
      else if(!offline && ["account","settings"].includes(view)) render();
    }
    try {
      const key=await window.StudySession.current();
      if(before===ownerKey() && !await useAccount(key)) {
        if(writable || key===before) throw Error("switch");
        leavePrivateRecord("계정이 바뀌어 이전 학습 기록을 닫았어요.");
      }
      finish();
    } catch(error) {
      gate.innerHTML='<p>계정을 확인할 수 없어요. 연결과 기기 저장 공간을 확인해 주세요.</p>'+
        '<button class="button primary">다시 확인</button>';
      gate.querySelector("button").onclick=()=>{
        // A different tab may already have returned this device to guest mode.
        if(!ownerKey()) return finish();
        verifying=false;
        gate.remove();
        verifyOwner(first);
      };
      if(error.message!=="switch" && navigator.onLine===false) {
        const offline=document.createElement("button");
        offline.className="button secondary";
        offline.textContent="이 기기 기록으로 오프라인 공부하기";
        offline.onclick=()=>finish(true);
        gate.append(offline);
      }
    }
  }
  if(window.StudySession && location.protocol!=="file:") {
    document.addEventListener("visibilitychange",()=>{
      if(!document.hidden && ownerKey()) verifyOwner();
    });
    window.addEventListener("pageshow",e=>{
      if(!e.persisted) return;
      if(view==="lobby") window.scrollTo(0,0);
      if(ownerKey()) verifyOwner();
    });
    window.addEventListener("online",()=>{if(ownerKey()) verifyOwner();});
    if(ownerKey()) {verifyOwner(true);return;}
  }
  launch();
})();
