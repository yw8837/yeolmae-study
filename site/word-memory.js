/* Productive vocabulary practice and prospective delayed checks. No storage access.
 * next/stats are pure; teach/submit/noteExposure mutate only profile.wordMemory.
 * All times and lags are Unix milliseconds. Entry ids are opaque and globally unique.
 * The default six new words per rolling day can be extended explicitly with extraNew.
 * A first delayed check is frozen; practice, later checks, and legacy cards cannot
 * retroactively improve it. A missing baseline is not backfilled.
 * An omission means a due check was invalidated by a tracked exposure, not absence.
 */
(() => {
  "use strict";
  const DAY = 86400000, WEEK = 7 * DAY, SHORT_GAP = 10 * 60000;
  const DAILY_NEW = 6, HISTORY = 64;
  const stages = ["initial", "next-day", "retry", "hold", "follow-up"];
  const plain = value => value !== null && typeof value === "object" &&
    !Array.isArray(value) && Object.prototype.toString.call(value) === "[object Object]";
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const time = value => count(value) && value <= 8640000000000000 - WEEK;
  const idOK = value => typeof value === "string" && value.length > 0 && value.length <= 300;
  const text = value => typeof value === "string" && !!value.trim();
  const catalogCache = new WeakMap();

  function valid(value) {
    if (value === undefined) return true;
    if (!plain(value) || value.version !== 1 || !count(value.sequence) ||
        !Array.isArray(value.records) || value.records.length > 10000 ||
        !Array.isArray(value.recent) || value.recent.length > HISTORY) return false;
    const ids = new Set();
    for (const r of value.records) {
      if (!plain(r) || !idOK(r.id) || ids.has(r.id) ||
          !time(r.firstAt) || !time(r.lastAt) || r.firstAt > r.lastAt ||
          !count(r.lastSeq) || !r.lastSeq || r.lastSeq > value.sequence ||
          !count(r.exposures) || !r.exposures || !count(r.practices) || !count(r.checks) ||
          r.practices + r.checks >= r.exposures || !count(r.retries) || r.retries > 2 ||
          !stages.includes(r.stage) || r.checkDue !== r.lastAt + WEEK ||
          (r.stage === "hold" ? r.practiceDue !== null :
            !count(r.practiceDue) || r.practiceDue > 8640000000000000 || r.practiceDue < r.lastAt +
              (r.stage === "initial" ? SHORT_GAP : DAY)) ||
          !count(r.omitted) || r.omitted >= r.exposures ||
          (r.baseline !== undefined && typeof r.baseline !== "boolean")) return false;
      if (r.firstCheck === null) {
        if (r.checks !== 0) return false;
      } else {
        const c = r.firstCheck;
        if (!plain(c) || !time(c.at) || !count(c.lag) || c.lag < WEEK ||
            c.at - c.lag < r.firstAt || c.at > r.lastAt ||
            typeof c.correct !== "boolean" || !r.checks) return false;
      }
      ids.add(r.id);
    }
    let previous = 0;
    for (const event of value.recent) {
      if (!plain(event) || !ids.has(event.id) || !time(event.at) ||
          !["learn", "practice", "check", "expose"].includes(event.kind) ||
          !count(event.seq) || event.seq <= previous || event.seq > value.sequence) return false;
      previous = event.seq;
    }
    return true;
  }
  function clock(now) {
    if (!time(now)) throw new TypeError("WordMemory requires a valid millisecond timestamp");
    return now;
  }
  function memory(profile, create = false) {
    if (!plain(profile) || !valid(profile.wordMemory)) throw new TypeError("Invalid word memory");
    if (profile.wordMemory === undefined && create)
      profile.wordMemory = {version: 1, sequence: 0, records: [], recent: []};
    return profile.wordMemory;
  }
  function catalog(entries) {
    if (!Array.isArray(entries)) throw new TypeError("Entries must be an array");
    if (Object.isFrozen(entries) && catalogCache.has(entries)) return catalogCache.get(entries);
    const ids = new Set(), byId = new Map(), byLang = {en:[],ja:[],ko:[]}, langIds = {en:new Set(),ja:new Set(),ko:new Set()};
    for (const e of entries) {
      if (!plain(e) || !idOK(e.id) || ids.has(e.id) || !["en", "ja","ko"].includes(e.lang) ||
          !count(e.level) || !text(e.term) || !text(e.meaning) ||
          (e.reading !== undefined && !text(e.reading))) throw new TypeError("Invalid vocabulary entry");
      if (e.type === "dictionary") {
        if (!text(e.definition) || !text(e.source) || !text(e.synset) ||
            !Array.isArray(e.answers) || !e.answers.length || !e.answers.includes(e.term) ||
            new Set(e.answers).size !== e.answers.length || !e.answers.every(text))
          throw new TypeError("Invalid dictionary entry");
      } else if (!text(e.example) || !text(e.gap) || !e.gap.includes("___") ||
          !text(e.probe) || !e.probe.includes("___") || e.probe.trim() === e.gap.trim())
        throw new TypeError("Invalid vocabulary entry");
      ids.add(e.id);
      byId.set(e.id,e); byLang[e.lang].push(e); langIds[e.lang].add(e.id);
    }
    const index = {byId,byLang,langIds};
    if (Object.isFrozen(entries)) catalogCache.set(entries,index);
    return index;
  }
  const normalize = value => String(value ?? "").normalize("NFKC").trim()
    .replace(/[’‘]/g, "'").replace(/\s+/g, " ").replace(/[.!?。！？]+$/u, "").toLowerCase();
  const kana = value => value.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  function otherReading(entry) {
    return window.JapaneseAnswers?.others(entry)[0] || "";
  }
  function matches(entry, input) {
    if (!entry || !text(entry.term) || !["en", "ja","ko"].includes(entry.lang)) return false;
    const answer = normalize(input);
    if (!answer || answer === "모르겠어요" || answer === "모름" || answer === "i don't know") return false;
    if (answer === normalize(entry.term)) return true;
    if (entry.type === "dictionary" && Array.isArray(entry.answers) && entry.answers.some(candidate =>
      answer === normalize(candidate) || (entry.lang === "ja" && /^[ぁ-ゖァ-ヶー・ ]+$/u.test(candidate) &&
        kana(answer) === kana(normalize(candidate))))) return true;
    if (entry.lang !== "ja" || !text(entry.reading)) return false;
    const reading = normalize(entry.reading);
    const inputKana = kana(answer);
    return /^[ぁ-ゖァ-ヶー・ ]+$/u.test(reading) &&
      (inputKana === kana(reading) || inputKana === otherReading(entry));
  }
  function event(m, r, kind, now) {
    m.sequence++;
    r.lastSeq = m.sequence;
    m.recent.push({id: r.id, kind, at: now, seq: m.sequence});
    if (m.recent.length > HISTORY) m.recent.splice(0, m.recent.length - HISTORY);
  }
  function exposure(m, r, kind, now) {
    if (now < r.lastAt) throw new RangeError("Exposure cannot precede its saved history");
    if (now >= r.checkDue && kind !== "check") r.omitted++;
    r.exposures++;
    r.lastAt = now;
    r.checkDue = now + WEEK;
    event(m, r, kind, now);
  }
  function teach(profile, id, now = Date.now(), baselineCorrect) {
    clock(now);
    if (!idOK(id) || (baselineCorrect !== undefined && typeof baselineCorrect !== "boolean"))
      throw new TypeError("Invalid teaching event");
    const m = memory(profile, true);
    let r = m.records.find(word => word.id === id);
    if (!r) {
      r = {id, firstAt: now, lastAt: now, lastSeq: 0, exposures: 1,
        practices: 0, checks: 0, retries: 0, stage: "initial", practiceDue: now + SHORT_GAP,
        checkDue: now + WEEK, firstCheck: null, omitted: 0,
        ...(baselineCorrect === undefined ? {} : {baseline: baselineCorrect})};
      m.records.push(r);
      event(m, r, "learn", now);
    } else {
      exposure(m, r, "expose", now);
      if (r.firstCheck) {r.stage = "follow-up"; r.retries = 0;}
      r.practiceDue = r.stage === "hold" ? null : now +
        (r.stage === "initial" ? SHORT_GAP : DAY);
    }
    return {id: r.id, nextPractice: r.practiceDue, checkDue: r.checkDue};
  }
  function noteExposure(profile, id, now = Date.now()) {
    clock(now);
    const m = memory(profile);
    if (!m?.records.some(r => r.id === id)) return false;
    teach(profile, id, now);
    return true;
  }
  // One learner-chosen first review per tier. A pin can defer a short
  // practice, never an independent check or the actual time of exposure.
  const pinsFor=p=>new Map(Object.values(p.wordRounds || {}).filter(r=>r?.pin).map(r=>[r.pin.id,r.pin.from]));
  function practiceReady(m, r, now, pins) {
    if (r.practiceDue === null || now < r.lastAt) return false;
    if (pins.has(r.id)) return now >= pins.get(r.id) && now >= r.practiceDue;
    if (now >= r.practiceDue) return true;
    if (r.stage !== "initial") return false;
    return new Set(m.recent.filter(e => e.seq > r.lastSeq && e.id !== r.id).map(e => e.id)).size >= 3;
  }
  // Pick the same tier as the next due word, including unloaded dictionary
  // entries. Prefer pending transfer checks over an ordinary review.
  function dueEntry(profile, entries, lang, now, dictionaryIndex) {
    clock(now);
    const index=catalog(entries), m=memory(profile), pins=pinsFor(profile);
    const due=(m?.records || []).filter(r=>(index.byId.get(r.id) || dictionaryIndex?.get(r.id))?.lang===lang &&
      (now>=r.checkDue || practiceReady(m,r,now,pins)));
    const rank=r=>now>=r.checkDue ? Number(!!r.firstCheck) : 2;
    due.sort((a,b)=>rank(a)-rank(b) || Number(pins.has(b.id))-Number(pins.has(a.id)) || (rank(a)===2 ? a.practiceDue-b.practiceDue : a.checkDue-b.checkDue));
    return due.length ? index.byId.get(due[0].id) || dictionaryIndex.get(due[0].id) : null;
  }
  function stats(profile, entries, lang, now = Date.now(), dictionaryIndex) {
    clock(now); const index = catalog(entries);
    const m = memory(profile), pins=pinsFor(profile), ids = index.langIds[lang] || new Set();
    const records = (m?.records || []).filter(r => ids.has(r.id) || dictionaryIndex?.get(r.id)?.lang === lang);
    let seen = records.length, due = 0, tested = 0, recalled = 0, paired = 0,
      gained = 0, baselineKnown = 0, pendingChecks = 0, omitted = 0, omittedOpportunities = 0;
    let nextDue = null;
    const groups = {sentence:{seen:0,tested:0,recalled:0,paired:0,gained:0},
      dictionary:{seen:0,tested:0,recalled:0,paired:0,gained:0}};
    for (const r of records) {
      const group = groups[(index.byId.get(r.id) || dictionaryIndex.get(r.id)).type === "dictionary" ? "dictionary" : "sentence"];
      group.seen++;
      const check = now >= r.checkDue, practice = practiceReady(m, r, now, pins);
      due += Number(check || practice);
      pendingChecks += Number(check);
      const at = Math.min(r.checkDue, Math.max(pins.get(r.id) || 0,r.practiceDue ?? Infinity));
      if (nextDue === null || at < nextDue) nextDue = at;
      if (r.firstCheck) {
        group.tested++; group.recalled += Number(r.firstCheck.correct);
        if (r.baseline === false) {group.paired++; group.gained += Number(r.firstCheck.correct);}
        tested++;
        recalled += Number(r.firstCheck.correct);
        if (r.baseline === false) {paired++; gained += Number(r.firstCheck.correct);}
        if (r.baseline === true) baselineKnown++;
      }
      omitted += Number(r.omitted > 0);
      omittedOpportunities += r.omitted;
    }
    if (due) nextDue = now;
    return {seen, due, tested, recalled, paired, gained, baselineKnown,
      pendingChecks, nextDue, failed: tested - recalled, omitted, omittedOpportunities,
      sentenceSeen:groups.sentence.seen,sentenceTested:groups.sentence.tested,
      sentenceRecalled:groups.sentence.recalled,sentencePaired:groups.sentence.paired,sentenceGained:groups.sentence.gained,
      dictionarySeen:groups.dictionary.seen,dictionaryTested:groups.dictionary.tested,
      dictionaryRecalled:groups.dictionary.recalled,dictionaryPaired:groups.dictionary.paired,dictionaryGained:groups.dictionary.gained};
  }
  function next(profile, entries, lang, level, now = Date.now(), options = {}) {
    clock(now); const index = catalog(entries);
    if (!["en", "ja","ko"].includes(lang) || !count(level)) return null;
    const m = memory(profile), pins=pinsFor(profile), records = new Map((m?.records || []).map(r => [r.id, r]));
    const all = options.levelOnly ? index.byLang[lang].filter(e=>e.level===level &&
        !options.exclude?.has(e.id)) : index.byLang[lang];
    const ids = index.langIds[lang];
    const known = all.filter(e => records.has(e.id));
    const checks = known.filter(e => now >= records.get(e.id).checkDue).sort((a, b) => {
      const x = records.get(a.id), y = records.get(b.id);
      return Number(!!x.firstCheck) - Number(!!y.firstCheck) ||
        Number(pins.has(b.id))-Number(pins.has(a.id)) || x.checkDue - y.checkDue;
    });
    // A fast run of back-to-back sets should not be flooded by the same
    // three cards. The review tab can still reach them via practiceReady.
    const waitForTime = options.spaceSets && known.length<all.length;
    const practices = known.filter(e => now < records.get(e.id).checkDue &&
      practiceReady(m, records.get(e.id), now, pins) &&
      ((!waitForTime && !options.defer?.has(e.id)) || records.get(e.id).practiceDue<=now)).sort((a, b) =>
        records.get(a.id).practiceDue - records.get(b.id).practiceDue);
    // Let the learner choose the tier and continue a short round without
    // changing the independent seven-day queue or exposing the transfer prompt.
    if(options.priority?.length || pins.size) {
      const rank=new Map((options.priority || []).map((id,i)=>[id,i]));
      for(const id of pins.keys())rank.set(id,-1);
      practices.sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity));
    }
    const introduced = known.filter(e => records.get(e.id).firstAt > now - DAY &&
      records.get(e.id).firstAt <= now).length;
    const fresh = !options.review && (introduced < DAILY_NEW || options.extraNew === true) ?
      all.filter(e => e.level === level && e.type !== "dictionary" && !records.has(e.id)) : [];
    const recent = (m?.recent || []).filter(e => ids.has(e.id) && e.at > now - DAY && e.at <= now);
    function streak(kind, events = recent) {
      let n = 0;
      for (let i = events.length - 1; i >= 0 && events[i].kind === kind; i--) n++;
      return n;
    }
    let entry, mode;
    const resume=options.resumeId && fresh.find(e=>e.id===options.resumeId);
    // When due reviews fill every set, a learner can stop seeing new words.
    // Leave room for one unseen word. Explicit review sets have no fresh items.
    const offerNew=options.reserveFresh && fresh.length &&
      !Array.from(options.exclude || []).some(id=>records.get(id)?.exposures===1);
    if(resume || offerNew){
      entry=resume || fresh[0]; mode="learn";
    } else if (checks.length && (options.review || options.dueFirst || pins.has(checks[0].id) || streak("check") < 2 || (!fresh.length && !practices.length))) {
      entry = checks[0]; mode = "check";
    } else if (practices.length && (options.review || options.dueFirst || pins.has(practices[0].id) || options.priority?.includes(practices[0].id))) {
      entry = practices[0]; mode = "practice";
    } else if (practices.length && (streak("learn", recent.filter(e => e.kind !== "check")) >= 2 || !fresh.length)) {
      entry = practices[0]; mode = "practice";
    } else if (fresh.length) {
      entry = fresh[0]; mode = "learn";
    } else if (practices.length) {
      entry = practices[0]; mode = "practice";
    } else if (checks.length) {
      entry = checks[0]; mode = "check";
    } else return null;
    const r = records.get(entry.id), summary = stats(profile, entries, lang, now);
    return {entry, mode, ...(options.levelOnly?{
      available:checks.length+practices.length+fresh.length, hasNew:fresh.length>0, checks:checks.length, pinned:pins.has(entry.id),
      priorityDue:practices.filter(e=>options.priority?.includes(e.id)).length
    }:{}), prompt: entry.type === "dictionary" ? entry.definition : mode === "check" ? entry.probe : entry.gap,
      measurement:entry.type === "dictionary" ? "same-definition" : "sentence-transfer",
      repeatedCheck: mode === "check" && !!r?.firstCheck,
      unassisted: true, lagMs: r ? now - r.lastAt : null,
      pendingChecks: summary.pendingChecks, nextDue: summary.nextDue,
      freshRemaining: Math.max(0, DAILY_NEW - introduced), dailyNewLimit: DAILY_NEW};
  }
  function submit(profile, entry, mode, input, now = Date.now()) {
    clock(now); catalog([entry]);
    const answer = entry.term, correct = matches(entry, input);
    if (mode === "learn") {
      teach(profile, entry.id, now, correct);
      return {correct, answer, accepted: true};
    }
    const m = memory(profile), r = m?.records.find(word => word.id === entry.id);
    if (!r || !["practice", "check"].includes(mode) || now < r.lastAt ||
        (mode === "check" ? now < r.checkDue : !practiceReady(m, r, now, pinsFor(profile))))
      return {correct: false, answer, accepted: false, reason: "not-due"};
    const lag = now - r.lastAt;
    if (mode === "check") {
      r.checks++;
      if (!r.firstCheck) r.firstCheck = {at: now, lag, correct};
      exposure(m, r, "check", now);
      r.stage = "follow-up";
      r.retries = 0;
      r.practiceDue = now + (correct ? 3 : 1) * DAY;
    } else {
      r.practices++;
      const needsNextDay = r.stage === "initial" && lag < DAY;
      exposure(m, r, "practice", now);
      if (needsNextDay) {
        r.stage = "next-day"; r.practiceDue = now + DAY; r.retries = 0;
      } else if (!correct && r.retries < 2) {
        r.stage = "retry"; r.practiceDue = now + DAY; r.retries++;
      } else {
        r.stage = "hold"; r.practiceDue = null;
        if (correct) r.retries = 0;
      }
    }
    return {correct, answer, accepted: true};
  }
  window.WordMemory = Object.freeze({valid, next, teach, submit, stats, matches, otherReading, noteExposure, dueEntry});
})();
