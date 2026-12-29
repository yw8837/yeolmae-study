"use strict";

// Real engine and vocabulary catalog, with disposable VM profiles and in-memory storage only.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = name => fs.readFileSync(path.join(__dirname, "../site", name + ".js"), "utf8");
const engine = read("engine"), KEY = "malssi-garden-v2", DAY = 86400000;
const START = new Date(2026, 11, 29, 12).getTime();
const clone = value => JSON.parse(JSON.stringify(value));
const library = {window: {}, Map, Set, console};
vm.createContext(library);
for (const name of ["english", "japanese", "conversation", "reading-lab", "words", "word-deck", "core-en",
  "core-ja", "korean", "topik", "recordings", "word-lexicon", "word-memory", "legacy",
  "graded-ko", "graded-en", "graded-ja", "graded-practice"])
  vm.runInContext(read(name), library, {filename: name + ".js"});
for (const name of ["listening-scenes","listening-deck","counter-lines","counter"])
  vm.runInContext(read(name), library, {filename:name+".js"});
const vocab = library.window.GradedVocab;
const englishPhrases = JSON.parse(fs.readFileSync(path.join(__dirname, "../tools/data/listening-en.json"), "utf8"));
const phraseSource = (lang, level) => lang === "ko" ? level : lang === "ja" ? level % 5 : level <= 6 ? level : level - 6;
function sentence(lang, level, id) {
  const match = /^phrase-(ko|en|ja)(0|[1-9]\d*)-([0-2])([0-2])$/.exec(id);
  const source = phraseSource(lang, level);
  if (!match || match[1] !== lang || Number(match[2]) !== source) return null;
  return lang === "en" ? englishPhrases[source]?.[Number(match[3])]?.lines[Number(match[4])] || null : {spoken: "synthetic lesson"};
}

function fixture({locks = true, failRead = false, loaded = true, sentences = true} = {}) {
  let now = START, model, actions, screen, exported;
  const stored = new Map(), session = new Map();
  const control = {failRead, failWrite: false, held: false, hold: false, release: null, denied: false, writes: []};
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const localStorage = {
    getItem(key) { if (control.failRead) throw Error("read unavailable"); return stored.get(key) ?? null; },
    setItem(key, value) {
      if (control.failWrite) throw Error("quota");
      control.writes.push({key, held: control.held}); stored.set(key, String(value));
    }
  };
  const navigator = locks ? {locks: {request(key, update) {
    assert.equal(key, KEY);
    if (control.denied) { const error = Error("denied"); error.name = "SecurityError"; throw error; }
    const commit = () => { control.held = true; try { return update(); } finally { control.held = false; } };
    if (control.hold) return new Promise((resolve, reject) => {
      control.release = () => { try { resolve(commit()); } catch (error) { reject(error); } };
    });
    return Promise.resolve(commit());
  }}} : {};
  const context = {
    Date: Clock, Map, Set, Blob, console, confirm: () => true, localStorage, navigator,
    sessionStorage: {getItem: key => session.get(key) ?? null, setItem: (key, value) => session.set(key, String(value)),
      removeItem: key => session.delete(key)},
    setInterval: () => 0, setTimeout: () => 0,
    URL: {createObjectURL(blob) { exported = blob; return "blob:test"; }, revokeObjectURL() {}},
    document: {createElement: () => ({click() {}, remove() {}}), body: {append() {}}, querySelector: () => null},
    location: {hash: "#lobby"}, history: {pushState: (_, __, hash) => { context.location.hash = hash; }},
    window: {...library.window,
      GradedVocab: loaded ? vocab : {...vocab, getEntry: () => undefined, deck: () => undefined},
      ListeningDeck: sentences ? {sentence, stories:library.window.ListeningDeck.stories} : undefined,
      addEventListener() {}, scrollTo() {}, MalssiUI: {render(view, data, api) { screen = view; model = data; actions = api; }}}
  };
  vm.createContext(context);
  vm.runInContext(engine, context, {filename: "engine.js"});
  return {
    stored, control, context,
    get owner() { return model.profile; }, get actions() { return actions; }, get screen() { return screen; },
    get cloud() { return context.window.studyCloudLocal; },
    day: () => actions.today(), advance: days => { now += days * DAY; },
    snapshot: () => clone(context.window.studyCloudLocal.snapshot()),
    reload() { vm.runInContext(engine, context, {filename: "engine.js"}); },
    save(rows, override = {}, owner = model.profile) {
      const lang = model.profile.studyLang, level = vocab.levelFor(model.profile, lang);
      const phrases = Array.isArray(rows) && rows.some(row => typeof row?.id === "string" && row.id.startsWith("phrase-"));
      return actions.finishMini(owner, "listen", {lang, level, day: actions.today(),
        serial: model.profile.listenPractice?.[(phrases ? "phrases-" : "") + lang + level]?.serial || 0, rows, ...override});
    },
    async tier(lang, level) { await actions.switchLanguage(lang); vocab.select(model.profile, lang, level); },
    async exported() { assert.equal(actions.exportData(), true); return JSON.parse(await exported.text()); }
  };
}

const row = (id, answer = "hit") => ({id, answer});
const otherProgress = profile => { const result = clone(profile); delete result.days; delete result.listenPractice; return result; };

// Finishing yesterday's one-word review must not replace the position
// of an entire five-word lesson. This has to survive a closed tab and backup.
async function reviewPosition(ids) {
  const h=fixture(), game=library.window.ListeningDeck;
  const first=ids.slice(0,5), second=ids.slice(5,10);
  const current=owner=>Array.from(game.wordBatch(owner,"en",0,"words",h.day()).batch,e=>e.id);
  assert.equal((await h.save(first.map((id,i)=>row(id,i<2?"miss":"hit")))).ok,true);
  const initial=h.snapshot();
  h.advance(1);
  assert.deepEqual(current(h.owner),second);
  const review={keepPlace:true};
  assert.equal((await h.save([row(first[0])],review)).ok,true);
  assert.deepEqual(current(h.owner),second,"a one-item review reset the word bank");
  h.reload();
  assert.deepEqual(current(h.owner),second);
  assert.equal((await h.save([row(first[1])],review)).ok,true);
  assert.deepEqual(current(h.owner),second,"a second review reset the word bank");
  const saved=h.snapshot();
  assert.equal(saved.profiles[0].listenResume.en0,first.at(-1));
  assert.deepEqual(saved.profiles[0].listenPractice.en0.last.ids,[first[1]]);
  const restored=fixture({loaded:false});
  assert.equal((await restored.cloud.restore(saved)).ok,true);
  assert.deepEqual(current(restored.owner),second);
  const copy=fixture();
  assert.equal((await copy.cloud.restore(saved)).ok,true);
  assert.deepEqual(current(copy.owner),second);
  assert.equal((await copy.save(second.map(id=>row(id)))).ok,true);
  assert.equal(copy.owner.listenResume,undefined);
  assert.deepEqual(current(copy.owner),ids.slice(10,15));
  // A pinned location cannot refer to another band, a phrase, or no record.
  for(const value of [null,[],{en0:"en/missing"},{en0:1},{en0:first},
    {en0:vocab.deck("en",1)[0].id},{ko0:vocab.deck("ko",0)[0].id},
    {"phrases-en0":"phrase-en0-01"}]){
    const invalid=clone(saved);
    invalid.profiles[0].listenResume=value;
    assert.equal((await h.cloud.restore(invalid)).reason,"invalid");
    assert.deepEqual(h.snapshot(),saved);
  }
  for(const locks of [true,false]){
    const f=fixture({locks});
    assert.equal((await f.cloud.restore(initial)).ok,true);
    f.advance(1);
    const before=f.snapshot();
    f.control.failWrite=true;
    assert.equal((await f.save([row(first[0])],review)).reason,"storage");
    assert.deepEqual(f.snapshot(),before);
    f.control.failWrite=false;
    assert.equal((await f.save([row(first[0])],review)).ok,true);
    const midway=f.snapshot();
    f.control.failWrite=true;
    assert.equal((await f.save(second.map(id=>row(id)))).reason,"storage");
    assert.deepEqual(f.snapshot(),midway);
  }
  console.log("LISTEN_POSITION_OK first miss, second review, reload, backup, bad band, rollback");
}

async function main() {
  for (const lang of ["ko", "en", "ja"]) await vocab.loadCore(lang);
  const ids = Array.from(vocab.deck("en", 0), entry => entry.id);
  assert.ok(ids.length >= 40, "queue-cap tests need an actual 40-word band");
  await reviewPosition(ids);
  const h = fixture();
  assert.equal(h.cloud.hasProgress(), false);
  await h.actions.startPath("english", 0, "lesson"); await h.actions.go("lobby");
  await h.tier("en", 0);
  library.window.WordMemory.teach(h.owner, "deck-en-book", START);
  h.owner.gradedVocab.cards[ids[0]] = [2, START + 365 * DAY];
  h.owner.gradedVocab.memory = {[ids[0]]: [START, 10, 5, 2, 0, 1]};
  const original = otherProgress(h.owner), today = h.day();
  const initial = [row(ids[0], "miss"), row(ids[1]), row(ids[2], "read")];
  assert.equal((await h.save(initial)).ok, true);
  assert.deepEqual(clone(h.owner.listenPractice.en0), {serial: 1,
    last: {day: today, ids: ids.slice(0, 3), hits: 1, heard: 2}, pending: {[ids[0]]: today}});
  assert.deepEqual(otherProgress(h.owner), original, "listening never changes grades, SRS, runs or other progress");
  assert.deepEqual(Array.from(h.owner.days), [today]);
  assert.equal(h.control.writes.at(-1).held, true);
  const first = h.snapshot();
  assert.equal((await h.save(initial, {serial: 0})).ok, false, "an already saved screen cannot save again");
  assert.deepEqual(h.snapshot(), first);
  await h.save([row(ids[0]), row(ids[1], "miss")]);
  assert.equal(h.owner.listenPractice.en0.pending[ids[0]], today, "same-day hit leaves its miss pending");
  await h.save([row(ids[0], "read"), row(ids[3])]);
  assert.equal(h.owner.listenPractice.en0.pending[ids[0]], today, "reading never resolves pending listening");
  assert.equal(h.owner.listenPractice.en0.last.heard, 1);
  assert.equal(h.owner.listenPractice.en0.last.hits, 1);
  h.advance(1);
  await h.save([row(ids[0]), row(ids[1], "miss"), row(ids[2], "read")]);
  assert.equal(h.owner.listenPractice.en0.pending[ids[0]], undefined, "next-day listening hit resolves the old miss");
  assert.equal(h.owner.listenPractice.en0.pending[ids[1]], h.day(), "new miss refreshes its local date");
  assert.deepEqual(Array.from(h.owner.days), [today, h.day()]);
  assert.deepEqual(otherProgress(h.owner), original);
  const heardState = h.snapshot();
  assert.equal((await h.save([row(ids[1], "read")])).ok, false);
  assert.deepEqual(h.snapshot(), heardState, "all-read round changes neither serial, pending nor participation");
  const silent = fixture(), silentBefore = silent.snapshot();
  assert.equal((await silent.save([row(ids[0], "read")])).ok, false);
  assert.deepEqual(silent.snapshot(), silentBefore);
  assert.equal(silent.cloud.hasProgress(), false);

  const isolated = fixture();
  for (const lang of ["en", "ko", "ja"]) for (const level of [0, 1]) {
    await isolated.tier(lang, level);
    const id = vocab.deck(lang, level)[0].id;
    assert.equal((await isolated.save([row(id, "miss")])).ok, true);
    assert.equal(isolated.owner.listenPractice[lang + level].serial, 1);
  }
  assert.equal(Object.keys(isolated.owner.listenPractice).length, 6);
  assert.equal(isolated.owner.days.length, 1);

  const capped = fixture();
  for (let start = 0; start < 30; start += 5)
    await capped.save(ids.slice(start, start + 5).map(id => row(id, "miss")));
  assert.deepEqual(Object.keys(capped.owner.listenPractice.en0.pending), ids.slice(0, 30));
  await capped.save(ids.slice(30, 35).map(id => row(id, "miss")));
  assert.deepEqual(Object.keys(capped.owner.listenPractice.en0.pending), ids.slice(0, 30),
    "same-date insertion ties keep existing misses over new ones");
  capped.advance(1);
  await capped.save(ids.slice(30, 35).map(id => row(id, "miss")));
  assert.deepEqual(Object.keys(capped.owner.listenPractice.en0.pending), ids.slice(0, 30), "keep oldest 30 across dates");
  await capped.save([row(ids[0]), row(ids[35], "miss")]);
  assert.deepEqual(Object.keys(capped.owner.listenPractice.en0.pending), [...ids.slice(1, 30), ids[35]]);
  const cappedSaved = capped.snapshot(); capped.reload();
  assert.deepEqual(capped.snapshot(), cappedSaved);
  const backup = await capped.exported(), file = fixture();
  assert.equal((await file.actions.importData({size: 1, text: async () => JSON.stringify(backup)})).ok, true);
  assert.deepEqual(clone(file.owner.listenPractice), cappedSaved.profiles[0].listenPractice);
  const cloud = fixture(), cloudId = cloud.owner.id;
  assert.equal((await cloud.cloud.restore(cappedSaved)).ok, true);
  assert.equal(cloud.owner.id, cloudId);
  assert.deepEqual(clone(cloud.owner.listenPractice), cappedSaved.profiles[0].listenPractice);
  const unloaded = fixture({loaded: false});
  assert.equal((await unloaded.cloud.restore(cappedSaved)).ok, true, "lazy vocabulary loading preserves a valid backup");
  unloaded.reload();
  assert.deepEqual(clone(unloaded.owner.listenPractice), cappedSaved.profiles[0].listenPractice);
  assert.equal((await unloaded.save([row(ids[0])])).ok, false, "new results always require actual getEntry band membership");

  const validation = fixture(), clean = validation.snapshot();
  const record = {serial: 1, last: {day: today, ids: [ids[0]], hits: 1, heard: 1}, pending: {}};
  const onlyListening = clone(clean); onlyListening.profiles[0].listenPractice = {en0: clone(record)};
  assert.equal((await validation.cloud.restore(onlyListening)).ok, true);
  assert.equal(validation.cloud.hasProgress(), true, "listening alone is meaningful user progress");
  assert.deepEqual(Array.from(validation.owner.days), []);
  const invalid = [null, [], true, {en99: record}, {en01: record}, {fr0: record}, {en0: null}, {en0: []}];
  for (const serial of [0, -1, 0.5, "1", null, Number.MAX_SAFE_INTEGER + 1]) invalid.push({en0: {...record, serial}});
  for (const last of [null, {...record.last, day: "2026-02-30"}, {...record.last, ids: []},
    {...record.last, ids: ids.slice(0, 6)}, {...record.last, ids: [ids[0], ids[0]]},
    {...record.last, ids: [vocab.deck("en", 1)[0].id]}, {...record.last, ids: ["en/unknown"]},
    {...record.last, hits: 2}, {...record.last, hits: -1}, {...record.last, heard: 0},
    {...record.last, heard: 2}, {...record.last, heard: "1"}]) invalid.push({en0: {...record, last}});
  for (const pending of [null, [], {[ids[0]]: "2025-02-29"}, {"ja/unknown": today},
    {[vocab.deck("en", 1)[0].id]: today}, {"en/unknown": today},
    Object.fromEntries(ids.slice(0, 31).map(id => [id, today]))]) invalid.push({en0: {...record, pending}});
  const validBefore = validation.snapshot(), rawBefore = validation.stored.get(KEY);
  for (const listenPractice of invalid) {
    const incoming = clone(clean); incoming.profiles[0].listenPractice = listenPractice;
    assert.equal((await validation.cloud.restore(incoming)).reason, "invalid", "malformed listening backup rejected");
    assert.deepEqual(validation.snapshot(), validBefore); assert.equal(validation.stored.get(KEY), rawBefore);
  }
  assert.equal((await validation.cloud.restore(clean)).ok, true, "old backups without listening remain compatible");
  assert.ok((await validation.exported()).profiles.some(p => p.listenPractice?.en0), "replacement preserves prior listening archive");
  const empty = fixture(), emptyPayload = empty.snapshot(); emptyPayload.profiles[0].listenPractice = {};
  assert.equal((await empty.cloud.restore(emptyPayload)).ok, true); assert.equal(empty.cloud.hasProgress(), false);
  const exhausted = fixture(), maxPayload = exhausted.snapshot();
  maxPayload.profiles[0].listenPractice = {en0: {...record, serial: Number.MAX_SAFE_INTEGER}};
  assert.equal((await exhausted.cloud.restore(maxPayload)).ok, true);
  assert.equal((await exhausted.save([row(ids[0])])).ok, false, "serial cannot overflow safe integer precision");

  const bad = fixture(), untouched = bad.snapshot();
  for (const rows of [null, [], {}, "hit", new Array(1), [null], [row(ids[0], "other")],
    [row(ids[0]), row(ids[0], "miss")], ids.slice(0, 6).map(id => row(id)),
    [row("en/unknown")], [row(vocab.deck("ja", 0)[0].id)], [row(vocab.deck("en", 1)[0].id)]]) {
    assert.equal((await bad.save(rows)).ok, false); assert.deepEqual(bad.snapshot(), untouched);
  }
  for (const override of [{keepPlace:1},{keepPlace:"yes"},{lang: "ja"}, {lang: "fr"}, {level: 1}, {level: -1}, {level: "0"}, {level: 0.5},
    {day: "2026-12-28"}, {day: "2026-02-30"}, {day: "2026-12-30"}, {day: null},
    {serial: 1}, {serial: -1}, {serial: 0.5}, {serial: "0"}, {serial: null}]) {
    assert.equal((await bad.save([row(ids[0])], override)).ok, false); assert.deepEqual(bad.snapshot(), untouched);
  }
  assert.equal((await bad.actions.finishMini(bad.owner, "listen", null)).ok, false);
  assert.equal((await bad.save([row(ids[0])], {}, clone(bad.owner))).ok, false);
  await bad.actions.go("home"); assert.equal((await bad.save([row(ids[0])])).ok, false);
  for (const view of ["lobby", "graded", "review"]) {
    await bad.actions.go(view); assert.equal((await bad.save([row(ids[0])])).ok, true);
  }
  for(const [index,view] of ["review","records"].entries()){
    await bad.actions.go(view);
    assert.equal((await bad.save([row(ids[0])])).ok,true);
    // The postcard album and today's scene are reachable from both screens.
    const scene={lang:"en",index,day:bad.day(),misses:[]};
    assert.equal((await bad.actions.finishMini(bad.owner,"postcard",scene)).ok,true);
    const allowed=bad.snapshot();
    assert.equal((await bad.actions.finishMini(clone(bad.owner),"postcard",scene)).ok,false);
    assert.equal((await bad.actions.finishMini(bad.owner,"postcard",{...scene,lang:"ja"})).ok,false);
    assert.equal((await bad.actions.finishMini(bad.owner,"cafe",{lesson:0})).ok,false,
      "the separate English cafe lesson is still available only from its own entry points");
    assert.deepEqual(bad.snapshot(),allowed);
  }

  for (const locks of [true, false]) {
    const failure = fixture({locks}), beforeFailure = failure.snapshot();
    failure.control.failWrite = true;
    assert.equal((await failure.save(initial)).reason, "storage");
    assert.deepEqual(failure.snapshot(), beforeFailure); assert.equal(failure.owner.listenPractice, undefined);
    failure.control.failWrite = false; assert.equal((await failure.save(initial)).ok, true);
    const previous = failure.owner.listenPractice, oldDays = failure.owner.days, oldRaw = failure.stored.get(KEY);
    failure.advance(1); failure.control.failWrite = true;
    assert.equal((await failure.save([row(ids[0])])).reason, "storage");
    assert.equal(failure.owner.listenPractice, previous); assert.equal(failure.owner.days, oldDays);
    assert.equal(failure.stored.get(KEY), oldRaw); assert.equal(failure.owner.listenPractice.en0.serial, 1);
    failure.control.failWrite = false; assert.equal((await failure.save([row(ids[0])])).ok, true);
    assert.equal(failure.owner.listenPractice.en0.serial, 2);
  }
  const unreadable = fixture({failRead: true}), unreadableBefore = unreadable.snapshot();
  unreadable.control.failRead = false;
  assert.equal((await unreadable.save(initial)).reason, "storage");
  assert.deepEqual(unreadable.snapshot(), unreadableBefore); assert.equal(unreadable.control.writes.length, 0);
  const denied = fixture(), deniedBefore = denied.snapshot(), deniedRaw = denied.stored.get(KEY);
  denied.control.denied = true;
  assert.equal((await denied.save(initial)).reason, "storage");
  assert.deepEqual(denied.snapshot(), deniedBefore); assert.equal(denied.stored.get(KEY), deniedRaw);
  const queued = fixture(); queued.control.hold = true;
  const firstSave = queued.save(initial);
  assert.equal((await queued.save(initial)).reason, "busy");
  queued.control.hold = false; queued.control.release(); assert.equal((await firstSave).ok, true);
  assert.equal(queued.owner.listenPractice.en0.serial, 1);
  const midnight = fixture(); midnight.control.hold = true;
  const oldDay = midnight.save(initial); midnight.advance(1);
  midnight.control.hold = false; midnight.control.release();
  assert.equal((await oldDay).ok, false); assert.equal(midnight.owner.listenPractice, undefined);
  assert.equal((await midnight.save(initial)).ok, true);
  assert.deepEqual(Array.from(midnight.owner.days), [midnight.day()]);
  const changed = fixture(), previousOwner = changed.owner;
  changed.control.hold = true; const oldScreen = changed.save(initial);
  const another = clone(changed.snapshot().profiles[0]); another.id = "other-listen-profile";
  const external = {version: 2, active: another.id, profiles: [another]};
  changed.stored.set(KEY, JSON.stringify(external)); changed.control.hold = false; changed.control.release();
  assert.equal((await oldScreen).reason, "changed"); assert.deepEqual(JSON.parse(changed.stored.get(KEY)), external);
  assert.equal((await changed.save(initial, {}, previousOwner)).ok, false);
  const staleTab = fixture();
  const remote = staleTab.snapshot(); remote.profiles[0].listenPractice = {en0: clone(record)};
  staleTab.stored.set(KEY, JSON.stringify(remote));
  assert.equal((await staleTab.save(initial, {serial: 0})).reason, "changed");
  assert.equal((await staleTab.save(initial, {serial: 0})).ok, false);
  const failedBase = fixture(); failedBase.control.failWrite = true;
  assert.equal((await failedBase.save(initial)).reason, "storage");
  failedBase.stored.set(KEY, JSON.stringify(external)); failedBase.control.failWrite = false;
  assert.equal((await failedBase.save(initial)).reason, "storage");
  assert.deepEqual(JSON.parse(failedBase.stored.get(KEY)), external);
  console.log("LISTEN_STORAGE_OK real band IDs; 1-5 rows; serial/duplicate protection; read exclusion; participation only; same-day/next-day pending; stable oldest-30 cap; lazy/file/cloud/legacy backups; validation; rollback/retry; locks/midnight/profile/tab isolation; grades/SRS unchanged");
}

async function phrases() {
  const ids = ["phrase-en0-00", "phrase-en0-11", "phrase-en0-22"];
  const h = fixture();
  await h.actions.startPath("english", 0, "lesson"); await h.actions.go("lobby");
  library.window.WordMemory.teach(h.owner, "deck-en-book", START);
  const before = otherProgress(h.owner), today = h.day();
  assert.equal((await h.save([row(ids[0]), row(ids[1], "miss"), row(ids[2], "read")])).ok, true);
  assert.deepEqual(clone(h.owner.listenPractice["phrases-en0"]), {serial: 1,
    last: {day: today, ids, heard: 2, hits: 1}, pending: {[ids[1]]: today}, solved: [ids[0]]});
  assert.deepEqual(otherProgress(h.owner), before, "phrases leave original scores, SRS and curriculum unchanged");
  assert.equal(h.owner.listenPractice.en0, undefined);
  const wordId = vocab.deck("en", 0)[0].id;
  assert.equal((await h.save([row(wordId)])).ok, true, "word serial starts independently after a phrase round");
  const wordState = clone(h.owner.listenPractice.en0);
  assert.equal(wordState.solved, undefined, "word records never gain phrase completion metadata");
  assert.equal((await h.save([row(ids[0], "miss")])).ok, true);
  assert.deepEqual(Array.from(h.owner.listenPractice["phrases-en0"].solved), [], "a miss removes earlier solved status");
  assert.equal((await h.save([row(ids[0])])).ok, true);
  assert.equal(h.owner.listenPractice["phrases-en0"].pending[ids[0]], today);
  assert.deepEqual(Array.from(h.owner.listenPractice["phrases-en0"].solved), [], "same-day retry cannot restore solved");
  const sameDay = h.snapshot();
  assert.equal((await h.save([row(ids[0], "read")])).ok, false);
  assert.deepEqual(h.snapshot(), sameDay);
  h.advance(1);
  assert.equal((await h.save([row(ids[0]), row(ids[1]), row(ids[2], "read")])).ok, true);
  assert.deepEqual(clone(h.owner.listenPractice["phrases-en0"].pending), {});
  assert.deepEqual(Array.from(h.owner.listenPractice["phrases-en0"].solved), ids.slice(0, 2));
  assert.deepEqual(clone(h.owner.listenPractice.en0), wordState);
  assert.deepEqual(otherProgress(h.owner), before);
  assert.deepEqual(Array.from(h.owner.days), [today, h.day()]);

  const completed = fixture(), all = [];
  for (let scene = 0; scene < 3; scene++) {
    const group = Array.from({length: 3}, (_, line) => `phrase-en0-${scene}${line}`);
    all.push(...group);
    assert.equal((await completed.save(group.map(id => row(id)))).ok, true);
    assert.equal(completed.owner.listenPractice["phrases-en0"].solved.length, 3 * (scene + 1));
  }
  await completed.save(all.slice(0, 3).map(id => row(id)));
  assert.deepEqual(Array.from(completed.owner.listenPractice["phrases-en0"].solved), all, "solved stays unique and bounded at nine");
  await completed.save([row(all[1], "miss")]);
  await completed.save([row(all[1])]);
  assert.equal(completed.owner.listenPractice["phrases-en0"].solved.length, 8);
  assert.ok(!completed.owner.listenPractice["phrases-en0"].solved.includes(all[1]));
  completed.advance(1); await completed.save([row(all[1])]);
  assert.equal(completed.owner.listenPractice["phrases-en0"].solved.length, 9);

  const tiers = fixture();
  for (const lang of ["ko", "ja", "en"]) for (let level = 0; level < vocab.labels[lang].length; level++) {
    await tiers.tier(lang, level);
    const source = phraseSource(lang, level), group = ["00", "11", "22"].map(tail => `phrase-${lang}${source}-${tail}`);
    assert.equal((await tiers.save(group.map(id => row(id)))).ok, true, `${lang}${level} maps to source ${source}`);
    const saved = tiers.owner.listenPractice["phrases-" + lang + level];
    assert.equal(saved.serial, 1);
    assert.deepEqual(Array.from(saved.last.ids), group, "a phrase review may mix scenes");
    assert.deepEqual(Array.from(saved.solved), group);
  }
  assert.equal(Object.keys(tiers.owner.listenPractice).length, 33);
  assert.notEqual(tiers.owner.listenPractice["phrases-ja0"], tiers.owner.listenPractice["phrases-ja5"]);
  const saved = tiers.snapshot(); tiers.reload(); assert.deepEqual(tiers.snapshot(), saved);
  const exported = await tiers.exported(), file = fixture({loaded: false, sentences: false});
  assert.equal((await file.actions.importData({size: 1, text: async () => JSON.stringify(exported)})).ok, true);
  assert.deepEqual(clone(file.owner.listenPractice), saved.profiles[0].listenPractice);
  file.reload(); assert.deepEqual(clone(file.owner.listenPractice), saved.profiles[0].listenPractice);
  const cloud = fixture({sentences: false});
  assert.equal((await cloud.cloud.restore(saved)).ok, true, "all phrase tiers survive without loaded lessons or media");
  assert.deepEqual(clone(cloud.owner.listenPractice), saved.profiles[0].listenPractice);
  const noLesson = cloud.snapshot();
  assert.equal((await cloud.save([row("phrase-en6-00")])).ok, false, "new submissions need actual ListeningDeck validation");
  assert.deepEqual(cloud.snapshot(), noLesson);

  const validation = fixture(), clean = validation.snapshot();
  const record = {serial: 1, last: {day: today, ids: [ids[0]], heard: 1, hits: 1}, pending: {}, solved: [ids[0]]};
  const payload = clone(clean); payload.profiles[0].listenPractice = {"phrases-en0": clone(record)};
  assert.equal((await validation.cloud.restore(payload)).ok, true);
  assert.equal(validation.cloud.hasProgress(), true);
  const stable = validation.snapshot(), stableRaw = validation.stored.get(KEY);
  const invalid = [
    {"phrases-en13": record}, {"phrases-ko10": record}, {"phrases-ja10": record}, {"phrases-en00": record},
    {"phrases-ja5": {...record, last: {...record.last, ids: ["phrase-ja5-00"]}, solved: []}},
    {"phrases-en7": record},
    {"phrases-en0": {...record, last: {...record.last, ids: all.slice(0, 4)}, solved: []}},
    {"phrases-en0": {...record, last: {...record.last, ids: [wordId]}, solved: []}},
    {en0: {...record, last: {...record.last, ids: [wordId]}, solved: [wordId]}}
  ];
  for (const id of [wordId, "phrase-en0-03", "phrase-en0-30", "phrase-en0-0", "phrase-en00-00",
    "phrase-en1-00", "phrase-ja0-00", "phrase-en0-00<script>", "__proto__"])
    invalid.push({"phrases-en0": {...record, solved: [id]}});
  for (const solved of [null, {}, "done", [ids[0], ids[0]], [...all, all[0]]])
    invalid.push({"phrases-en0": {...record, solved}});
  invalid.push({"phrases-en0": {...record, pending: {[ids[0]]: today}}});
  invalid.push({"phrases-en0": {...record, solved: [], pending: {"phrase-en0-30": today}}});
  for (const listenPractice of invalid) {
    const incoming = clone(clean); incoming.profiles[0].listenPractice = listenPractice;
    assert.equal((await validation.cloud.restore(incoming)).reason, "invalid");
    assert.deepEqual(validation.snapshot(), stable); assert.equal(validation.stored.get(KEY), stableRaw);
  }
  const legacy = clone(payload); delete legacy.profiles[0].listenPractice["phrases-en0"].solved;
  assert.equal((await validation.cloud.restore(legacy)).ok, true, "solved remains optional for older phrase backups");
  const rejected = fixture(), untouched = rejected.snapshot();
  for (const rows of [[row(wordId), row(ids[0])], [row(ids[0]), row(wordId)], all.slice(0, 4).map(id => row(id)),
    [row(ids[0]), row(ids[0])], [row("phrase-en0-03")], [row("phrase-en1-00")], [row("phrase-ja0-00")]]) {
    assert.equal((await rejected.save(rows)).ok, false); assert.deepEqual(rejected.snapshot(), untouched);
  }
  for (const result of [null, true, []]) {
    rejected.context.window.ListeningDeck = {sentence: () => result};
    assert.equal((await rejected.save([row(ids[0])])).ok, false);
    assert.deepEqual(rejected.snapshot(), untouched);
  }

  for (const locks of [true, false]) {
    const failure = fixture({locks}), original = failure.snapshot(); failure.control.failWrite = true;
    assert.equal((await failure.save([row(ids[0])])).reason, "storage"); assert.deepEqual(failure.snapshot(), original);
    failure.control.failWrite = false; assert.equal((await failure.save([row(ids[0])])).ok, true);
    const oldState = failure.owner.listenPractice, oldDays = failure.owner.days, oldRaw = failure.stored.get(KEY);
    failure.advance(1); failure.control.failWrite = true;
    assert.equal((await failure.save([row(ids[0], "miss")])).reason, "storage");
    assert.equal(failure.owner.listenPractice, oldState); assert.equal(failure.owner.days, oldDays);
    assert.equal(failure.stored.get(KEY), oldRaw); assert.deepEqual(Array.from(oldState["phrases-en0"].solved), [ids[0]]);
    failure.control.failWrite = false; assert.equal((await failure.save([row(ids[0], "miss")])).ok, true);
    assert.deepEqual(Array.from(failure.owner.listenPractice["phrases-en0"].solved), []);
  }
  const queued = fixture(); queued.control.hold = true;
  const pending = queued.save(ids.map(id => row(id)));
  assert.equal((await queued.save(ids.map(id => row(id)))).reason, "busy");
  queued.control.hold = false; queued.control.release(); assert.equal((await pending).ok, true);
  assert.equal((await queued.save(ids.map(id => row(id)), {serial: 0})).ok, false);
  assert.equal(queued.owner.listenPractice["phrases-en0"].serial, 1);
  const midnight = fixture(); midnight.control.hold = true;
  const oldDate = midnight.save([row(ids[0])]); midnight.advance(1);
  midnight.control.hold = false; midnight.control.release();
  assert.equal((await oldDate).ok, false); assert.equal(midnight.owner.listenPractice, undefined);
  assert.equal((await midnight.save([row(ids[0])])).ok, true);
  const stale = fixture(), owner = stale.owner; stale.control.hold = true;
  const oldOwner = stale.save([row(ids[0])]);
  const replacement = clone(stale.snapshot().profiles[0]); replacement.id = "other-phrase-profile";
  const database = {version: 2, active: replacement.id, profiles: [replacement]};
  stale.stored.set(KEY, JSON.stringify(database)); stale.control.hold = false; stale.control.release();
  assert.equal((await oldOwner).reason, "changed"); assert.deepEqual(JSON.parse(stale.stored.get(KEY)), database);
  assert.equal((await stale.save([row(ids[0])], {}, owner)).ok, false);
  console.log("PHRASE_LISTEN_STORAGE_OK 33 independent tiers; source aliases; real English lines; mixed-scene reviews; 1-3 phrase-only rows; optional unique solved-9; miss/same-day/next-day protection; media-independent backups; invalid IDs; rollback/retry; serial/locks/midnight/profile isolation; word contracts unchanged");
}

async function comprehension() {
  const fixtureGame=library.window.ListeningDeck;
  const save=(test,scene,pick,options={})=>{
    const lang=test.owner.studyLang,level=vocab.levelFor(test.owner,lang);
    const variant=fixtureGame.stories(test.owner,lang,level,test.day()).list[scene]?.variant;
    return test.actions.finishMini(test.owner,"story",{lang,level,day:test.day(),scene,pick,slot:2,variant,...options});
  };
  const test=fixture();
  await test.tier("ja",4);
  const prior=clone(test.owner);
  test.control.failWrite=true;
  assert.equal((await save(test,0,1)).reason,"storage");
  assert.deepEqual(clone(test.owner),prior);
  test.control.failWrite=false;
  const a=test.day();
  assert.equal((await save(test,0,1)).ok,true);
  assert.deepEqual(clone(test.owner.storyChecks),{"ja4-0":{day:a,pick:1,slot:2,variant:0}});
  assert.ok(test.owner.days.includes(a));
  assert.equal(test.owner.listenPractice,undefined);
  const review=()=>fixtureGame.stories(test.owner,"ja",4,test.day());
  assert.equal(review().due.length,0);
  assert.equal(review().next.scene,1);
  assert.equal((await save(test,0,0)).ok,false,"no same-day replacement of a missed answer");
  const snapshot=test.snapshot();
  for (const mismatch of [{variant:1},{variant:true},{variant:2},{variant:null},{slot:undefined},{slot:null},{slot:-1},{slot:0.4},{slot:3},{slot:"0"},{scene:3},{scene:1.1},{scene:"0"},{pick:-1},{pick:3},{pick:true},{pick:"0"},
      {lang:"en"},{lang:"ko"},{level:3},{level:5},{day:"2026-10-01"}]){
    assert.equal((await save(test,1,0,mismatch)).ok,false);
    assert.deepEqual(test.snapshot(),snapshot);
  }
  test.advance(1);
  assert.equal(review().due.length,1);
  assert.equal(review().next.scene,0);
  assert.equal((await save(test,0,0,{day:a})).ok,false);
  assert.equal((await save(test,0,0)).ok,true);
  assert.equal(review().due.length,0);
  assert.deepEqual(clone(test.owner.storyChecks),{"ja4-0":{day:test.day(),pick:0,slot:2,variant:0}});
  assert.equal((await save(test,0,2)).ok,false);
  test.advance(1);
  assert.equal(review().list[0].variant,1);
  assert.equal((await save(test,0,0,{variant:0})).ok,false,"stale question not credited");
  assert.equal((await save(test,0,1,{slot:0})).ok,true);
  test.advance(1);
  assert.equal(review().list[0].variant,1);
  assert.equal(review().due[0].scene,0);
  assert.equal((await save(test,0,0)).ok,true);
  test.advance(1);
  const changed=review().list[0];
  assert.equal(changed.variant,2);
  assert.equal(changed.lines[changed.question.evidence].id,"phrase-ja4-03");
  assert.equal((await save(test,0,1)).ok,true);
  assert.equal((await test.cloud.restore(test.snapshot())).ok,true);
  test.advance(1);
  assert.equal(review().list[0].variant,2);
  assert.equal((await save(test,0,0)).ok,true);
  test.advance(1);
  assert.equal(review().list[0].variant,0);
  const tiers=fixture();
  for(const lang of ["ko","en","ja"]){
    for(let level=0;level<vocab.labels[lang].length;level++){
      await tiers.tier(lang,level);
      for(let scene=0;scene<3;scene++)assert.equal((await save(tiers,scene,scene)).ok,true,lang+level);
    }
  }
  assert.equal(Object.keys(tiers.owner.storyChecks).length,99);
  const helped=fixture();
  await helped.tier("en",0);
  const reveal=()=>helped.actions.finishMini(helped.owner,"story-help",{
    lang:"en",level:0,day:helped.day(),scene:0,variant:0,slot:1
  });
  const allBefore=helped.snapshot();
  helped.control.failWrite=true;
  assert.equal((await reveal()).reason,"storage");
  assert.deepEqual(helped.snapshot(),allBefore);
  helped.control.failWrite=false;
  assert.equal((await reveal()).ok,true);
  assert.deepEqual(clone(helped.owner.storyHints),{"en0-0":{day:helped.day(),variant:0,slot:1}});
  const unchanged=helped.snapshot();
  delete unchanged.profiles[0].storyHints;
  assert.deepEqual(unchanged,allBefore,"revealing text doesn't record a score or participation");
  helped.reload();
  assert.equal((await save(helped,0,0)).reason,"assisted");
  const device=fixture();
  assert.equal((await device.cloud.restore(helped.snapshot())).ok,true);
  assert.equal((await save(device,0,0)).reason,"assisted");
  for(const bad of [null, [], {"en0-3":{day:a,variant:0,slot:1}}, {"en0-0":{day:a,variant:"0",slot:2}},
    {"en0-0":{day:a,variant:0,slot:3}}, {"ko0-0":{day:"2026-02-30",variant:0,slot:0}}]){
    const input=helped.snapshot();
    input.profiles[0].storyHints=bad;
    assert.equal((await device.cloud.restore(input)).reason,"invalid");
  }
  helped.advance(1);
  assert.equal((await save(helped,0,0)).ok,true);
  assert.equal(helped.owner.storyHints,undefined);
  helped.advance(1);
  assert.equal((await reveal()).ok,false,"wrong variant after independent success");
  const saved=tiers.snapshot();
  const cloud=fixture({loaded:false,sentences:false});
  assert.equal((await cloud.cloud.restore(saved)).ok,true);
  assert.equal(cloud.cloud.hasProgress(),true);
  const valid=cloud.snapshot();
  for (const bad of [[],{"phrases-en0-0":{day:a,pick:0}},{"en60-0":{day:a,pick:1}},{"ja0-0":{day:a,pick:0,free:true}},
    {"ko1-0":{day:a,pick:0,variant:3}},{"ko1-0":{day:a,pick:0,variant:false}},
    {"ko1-0":{day:a,pick:0,slot:3}},{"ko1-0":{day:a,pick:0,slot:null}},
    {"ko2-3":{day:a,pick:0}},{"ko1-0":{day:"now",pick:1}},{"ko1-0":{day:a,pick:-1}},{"ko1-0":{day:a,pick:3}}]){
    const data=clone(valid);
    data.profiles[0].storyChecks=bad;
    assert.equal((await cloud.cloud.restore(data)).reason,"invalid");
    assert.deepEqual(cloud.snapshot(),valid);
  }
  const legacy=clone(valid);
  delete legacy.profiles[0].storyChecks["ko0-0"].slot;
  delete legacy.profiles[0].storyChecks["ko0-0"].variant;
  assert.equal((await cloud.cloud.restore(legacy)).ok,true);
  console.log("MEANING_STORAGE_OK separate grades, 99 slots, invalid keys, retry, unchanged first, delayed recall, restore");
}

async function bookmarks(){
  const deck=library.window.ListeningDeck, ids=["phrase-ja0-00","phrase-ja0-01","phrase-ja0-02"];
  const h=fixture(), band="phrases-ja0";
  await h.tier("ja",0);
  const pin=(id,value=true,override={})=>h.actions.finishMini(h.owner,"listen-pin",
    {lang:"ja",level:0,id,day:h.day(),pin:value,serial:h.owner.listenPractice?.[band]?.serial,...override});
  const selected=()=>deck.picked(h.owner,"ja",0,h.day())?.id;
  const waiting=()=>Array.from(deck.pending(h.owner,"ja",0,true,h.day()));
  assert.equal((await pin(ids[0])).ok,false);
  assert.equal((await h.save([row(ids[0],"miss"),row(ids[1],"read"),row(ids[2])])).ok,true);
  const clean=h.snapshot(), record=clone(h.owner.listenPractice);
  for(const bad of [{id:ids[0]+"x"},{id:"phrase-ja0-10"},{serial:0},{level:1},{day:"not-a-day"},{pin:0},{lang:"ko"}]){
    assert.equal((await pin(ids[0],true,bad)).ok,false);
    assert.deepEqual(h.snapshot(),clean);
  }
  h.control.failWrite=true;
  assert.equal((await pin(ids[2])).reason,"storage");
  assert.deepEqual(h.snapshot(),clean);
  h.control.failWrite=false;
  assert.equal((await pin(ids[2])).ok,true);
  assert.equal((await pin(ids[2])).ok,false);
  assert.equal((await pin(ids[2],false)).ok,true);
  assert.deepEqual(h.snapshot(),clean);
  assert.equal((await pin(ids[1])).ok,true);
  assert.equal((await pin(ids[0])).ok,true);
  assert.equal(selected(),undefined);
  assert.deepEqual(waiting(),[]);
  assert.deepEqual(clone(h.owner.listenPractice),record);
  const backup=h.snapshot(), other=fixture();
  assert.equal((await other.cloud.restore(backup)).ok,true);
  assert.deepEqual(clone(other.owner.listenPins),clone(h.owner.listenPins));
  const saved=other.snapshot();
  for(const wrong of [null,[],{ja0:{id:ids[0],day:h.day()}},{[band]:{id:"phrase-en0-00",day:h.day()}},
      {[band]:{id:ids[0],day:"2026-02-30"}},{[band]:{id:ids[0],day:h.day(),extra:true}}]){
    const input=h.snapshot();
    input.profiles[0].listenPins=wrong;
    assert.equal((await other.cloud.restore(input)).reason,"invalid");
    assert.deepEqual(other.snapshot(),saved);
  }
  h.advance(1);
  assert.equal(selected(),ids[0]);
  assert.deepEqual(waiting(),[],"a hand-picked miss must not also appear in ordinary review");
  assert.equal((await h.save([row(ids[0],"read"),row(ids[2])])).ok,true);
  assert.equal(selected(),ids[0]);
  h.control.failWrite=true;
  assert.equal((await h.save([row(ids[0])])).reason,"storage");
  assert.equal(selected(),ids[0]);
  h.control.failWrite=false;
  assert.equal((await h.save([row(ids[0])])).ok,true);
  assert.equal(h.owner.listenPins,undefined);
  assert.deepEqual(waiting(),[]);
  assert.equal((await pin(ids[0])).ok,true);
  h.advance(1);
  assert.equal((await h.save([row(ids[0],"miss")])).ok,true);
  assert.equal(h.owner.listenPins,undefined);
  h.advance(1);
  assert.deepEqual(waiting(),[ids[0]]);
  console.log("LISTEN_PIN_OK one per level, no duplicate, rollback, assisted, restore, miss and delayed recall");
}

async function counter(){
  const game=library.window.DrinkCounter;
  const save=(h,pick,stage=0,args={})=>{
    const lang=h.owner.studyLang, day=h.day();
    const row=game.plan(h.owner,lang,stage,day),index=row.picks.length;
    return h.actions.finishMini(h.owner,"counter",{lang,stage,day,index,id:row.ids[index],pick,...args});
  };
  const h=fixture();
  await h.tier("ja",0);
  const before=clone(h.owner);
  for(const args of [{lang:"ko"},{day:"2001-04-01"},{pick:null},{pick:4},{pick:-1},{stage:3},{index:2},{id:9}]){
    assert.equal((await save(h,0,0,args)).ok,false);
    assert.deepEqual(clone(h.owner),before);
  }
  h.control.failWrite=true;
  assert.equal((await save(h,"read")).reason,"storage");
  assert.deepEqual(clone(h.owner),before);
  h.control.failWrite=false;
  assert.equal((await save(h,"read")).ok,true);
  assert.equal(h.owner.counterDays.ja0.read,true);
  assert.equal(h.cloud.hasProgress(),true);
  assert.equal((await save(h,"read")).ok,false);
  const copy=h.snapshot();
  const other=fixture({loaded:false});
  assert.equal((await other.cloud.restore(copy)).ok,true);
  assert.equal(other.owner.counterDays.ja0.read,true);
  h.reload();
  assert.equal((await save(h,1)).ok,true);
  assert.deepEqual(clone(h.owner.counterDays.ja0.picks),[-1]);
  assert.equal((await save(h,1,0,{index:0,id:4})).ok,false);
  assert.equal((await save(h,0)).ok,true);
  assert.deepEqual(clone(h.owner.days),before.days);
  const partial=h.snapshot();
  h.control.failWrite=true;
  assert.equal((await save(h,1)).reason,"storage");
  assert.deepEqual(h.snapshot(),partial);
  h.control.failWrite=false;
  assert.equal((await save(h,1)).ok,true);
  assert.deepEqual(clone(h.owner.days),[h.day()]);
  const first=h.snapshot(), saved=clone(h.owner.counterDays.ja0);
  assert.deepEqual(saved.picks,[-1,0,1]);
  assert.equal((await save(h,1,0,{index:0,id:4})).ok,false);
  assert.deepEqual(h.snapshot(),first);
  const original=clone(h.owner); delete original.counterDays;
  original.days=before.days;
  assert.deepEqual(original,before,"a counter round cannot change SRS, exam or first-attempt data");
  const store=fixture();
  assert.equal((await store.cloud.restore(first)).ok,true);
  const clean=store.snapshot();
  for(const row of [null,[],{...saved,day:"2027-02-29"},{...saved,art:3},{...saved,ids:[4,4,1]},
    {...saved,ids:[0,1,9]},{...saved,picks:[]},{...saved,picks:[0,0,1,2]},
    {...saved,picks:[false]},{...saved,picks:[3]},{...saved,picks:[-2]},{...saved,read:1},
    {...saved,read:true},{...saved,xp:100},{...saved,previous:null},{...saved,previous:[2,2,6]},
    {...saved,previous:[2,5,8]},{...saved,previous:[2,5,9]},{...saved,previous:[2,5,6],xp:1}]){
    const bad=h.snapshot(); bad.profiles[0].counterDays={ja0:row};
    assert.equal((await store.cloud.restore(bad)).reason,"invalid");
    assert.deepEqual(store.snapshot(),clean);
  }
  for(const state of [[],null,{ja3:saved},{xx0:saved},{ja00:saved}]){
    const bad=h.snapshot();bad.profiles[0].counterDays=state;
    assert.equal((await store.cloud.restore(bad)).reason,"invalid");
  }
  const anonymous=fixture();
  await anonymous.tier("en",0);
  for(const lang of ["en","ja","ko"]){
    await anonymous.tier(lang,0);
    for(let stage=0;stage<3;stage++)for(let i=0;i<3;i++){
      assert.equal((await save(anonymous,"read",stage)).ok,true);
      assert.equal((await save(anonymous,1,stage)).ok,true);
    }
  }
  assert.equal(Object.keys(anonymous.owner.counterDays).length,9);
  assert.equal(anonymous.owner.days.length,0,"reading only cannot add a listening day");
  h.advance(1);
  assert.equal((await save(h,0,0,{day:saved.day})).ok,false);
  assert.equal((await save(h,1)).ok,true);
  const later=h.owner.counterDays.ja0;
  assert.equal(later.art,1);
  assert.deepEqual(clone(later.previous),saved.ids);
  h.reload();
  assert.equal((await save(h,2)).ok,true);
  assert.deepEqual(clone(h.owner.counterDays.ja0.previous),saved.ids);
  assert.notEqual(later.day,saved.day);
  assert.deepEqual(clone(later.picks),[1]);
  const fresh=h.snapshot();
  const imported=fixture();
  const file=await h.exported();
  assert.equal((await imported.actions.importData({size:1,text:async()=>JSON.stringify(file)})).ok,true);
  assert.deepEqual(clone(imported.owner.counterDays),fresh.profiles[0].counterDays);
  console.log("COUNTER_STORAGE_OK 9 slots, saved transcript, resume, first score, retry, quota rollback, malformed/legacy data, two devices");
}

// Try every possible first mistake in the real curriculum. The very next
// lesson should be identical before and after a review and a full reload.
async function allWordReviews(){
  const game=library.window.ListeningDeck;
  let count=0, levels=0, cases=0;
  for(const lang of ["ko","en","ja"]){
    const name="graded-ref-"+lang;
    vm.runInContext(read(name),library,{filename:name+".js"});
    await vocab.load(lang);
    for(let level=0;level<vocab.labels[lang].length;level++){
      const band=lang+level, all=vocab.deck(lang,level);
      levels++;
      const probe=fixture();
      await probe.tier(lang,level);
      const size=vocab.batchSize(probe.owner,lang);
      const expected=Array.from(all.slice(size,2*size),e=>e.id);
      const first=Array.from(all.slice(0,size),e=>e.id);
      for(const missed of first){
        const p=fixture();
        await p.tier(lang,level);
        assert.equal((await p.save(first.map(id=>row(id,id===missed?"miss":"hit")))).ok,true,band);
        p.advance(1);
        const next=mode=>Array.from(game.wordBatch(p.owner,lang,level,mode,p.day()).batch,e=>e.id);
        assert.deepEqual(next("words"),expected,band);
        const due=next("review");
        assert.deepEqual(due,[missed]);
        assert.equal((await p.save([row(missed)],{keepPlace:true})).ok,true);
        p.reload();
        assert.deepEqual(next("review"),[],band);
        for(const mode of ["words","more"]){
          assert.deepEqual(next(mode),expected,[band,missed].join(" "));
          count++;
        }
        assert.equal((await p.save(expected.map(id=>row(id)))).ok,true,band);
        p.reload();
        assert.equal(p.owner.listenResume,undefined);
        assert.deepEqual(next("words"),Array.from(all.slice(2*size,3*size),e=>e.id));
        cases++;
      }
    }
  }
  assert.equal(levels,33);
  assert.equal(cases,163);
  assert.equal(count,cases*2);
  console.log("AFTER_REVIEW_CONTINUITY_OK",levels,"levels,",cases,"possible first misses,",count,"continuations");
}

main().then(phrases).then(comprehension).then(bookmarks).then(counter)
  .then(allWordReviews).catch(error => { console.error(error); process.exitCode = 1; });
