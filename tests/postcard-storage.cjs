"use strict";

// Exercise the real engine with disposable in-memory storage; no browser or user files.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const KEY = "malssi-garden-v2";
const START = new Date(2026, 11, 29, 12).getTime();
const clone = value => JSON.parse(JSON.stringify(value));
const modules = ["english", "japanese", "conversation", "reading-lab", "words", "word-deck",
  "core-en", "core-ja", "korean", "topik", "recordings", "word-lexicon", "word-memory", "legacy", "engine"];
const sources = new Map(modules.map(name => [name,
  fs.readFileSync(path.join(__dirname, "../site", name + ".js"), "utf8")]));

function fixture({locks = true, failRead = false} = {}) {
  let now = START, model, actions, screen, exported;
  const stored = new Map(), session = new Map();
  const control = {failRead, failWrite: false, held: false, hold: false, release: null,
    denied: false, writes: [], lockRequests: 0};
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const storage = {
    getItem(key) { if (control.failRead) throw Error("read unavailable"); return stored.get(key) ?? null; },
    setItem(key, value) {
      if (control.failWrite) throw Error("quota");
      control.writes.push({key, held: control.held});
      stored.set(key, String(value));
    }
  };
  const navigator = locks ? {locks: {request(key, update) {
    assert.equal(key, KEY);
    control.lockRequests++;
    if (control.denied) { const error = Error("lock denied"); error.name = "SecurityError"; throw error; }
    const commit = () => {
      control.held = true;
      try { return update(); } finally { control.held = false; }
    };
    if (control.hold) return new Promise((resolve, reject) => {
      control.release = () => { try { resolve(commit()); } catch (error) { reject(error); } };
    });
    return Promise.resolve(commit());
  }}} : {};
  const context = {
    Date: Clock, Map, Set, console, Blob, confirm: () => true,
    localStorage: storage,
    sessionStorage: {getItem: key => session.get(key) ?? null,
      setItem: (key, value) => session.set(key, String(value)), removeItem: key => session.delete(key)},
    navigator, setInterval: () => 0, setTimeout: () => 0,
    URL: {createObjectURL(blob) { exported = blob; return "blob:test"; }, revokeObjectURL() {}},
    document: {createElement: () => ({click() {}, remove() {}}), body: {append() {}}},
    location: {hash: "#lobby"},
    history: {pushState: (_, __, hash) => { context.location.hash = hash; }},
    window: {addEventListener() {}, scrollTo() {}, MalssiUI: {
      render(view, data, api) { screen = view; model = data; actions = api; }
    }}
  };
  vm.createContext(context);
  for (const name of modules) vm.runInContext(sources.get(name), context, {filename: name + ".js"});
  return {
    control, stored, context,
    get owner() { return model.profile; }, get actions() { return actions; }, get screen() { return screen; },
    get cloud() { return context.window.studyCloudLocal; },
    snapshot: () => clone(context.window.studyCloudLocal.snapshot()),
    day: () => actions.today(),
    advance: days => { now += days * 86400000; },
    reload() { vm.runInContext(sources.get("engine"), context, {filename: "engine.js"}); },
    complete: (index = 0, lang = model.profile.studyLang, day = actions.today(), owner = model.profile, misses) =>
      actions.finishMini(owner, "postcard", {lang, index, day, ...(misses === undefined ? {} : {misses})}),
    review: (data, owner = model.profile) => actions.finishMini(owner, "postcardRecall", {
      lang: model.profile.studyLang, day: actions.today(), ...data
    }),
    async exported() {
      assert.equal(actions.exportData(), true);
      return JSON.parse(await exported.text());
    }
  };
}

const otherProgress = profile => {
  const result = clone(profile);
  delete result.days; delete result.postcards; delete result.postcardRecall;
  return result;
};

async function run() {
  const h = fixture();
  assert.equal(h.cloud.hasProgress(), false, "legacy profiles without postcards remain valid and empty");
  assert.equal(h.owner.postcards, undefined);
  // Preserve real SRS records and a suspended curriculum session throughout postcard play.
  await h.actions.startPath("english", 0, "lesson");
  await h.actions.go("lobby");
  h.context.window.WordMemory.teach(h.owner, "deck-en-book", START);
  for (const lang of ["en", "ja", "ko"]) {
    await h.actions.switchLanguage(lang);
    const before = otherProgress(h.owner);
    for (let index = 0; index < 12; index++) {
      const result = await h.complete(index);
      assert.equal(result.ok, true, `${lang}/${index} completion`);
      assert.equal(h.owner.postcards[lang][index], h.day());
    }
    assert.deepEqual(otherProgress(h.owner), before, "postcards change no score, SRS, run or language state");
  }
  assert.equal(Object.values(h.owner.postcards).reduce((n, cards) => n + Object.keys(cards).length, 0), 36);
  assert.deepEqual(Array.from(h.owner.days), [h.day()], "all languages share one participation day");
  assert.ok(h.control.writes.slice(-1).every(write => write.held), "completion is saved under the Web Lock");
  const full = clone(h.owner.postcards), firstDay = h.day();
  await h.complete(11);
  assert.deepEqual(clone(h.owner.postcards), full, "same-day replay is idempotent");
  h.advance(1);
  await h.complete(11);
  assert.equal(h.owner.postcards.ko[11], h.day(), "keep only the latest completion date");
  assert.equal(h.owner.postcards.en[11], firstDay, "languages do not overwrite each other");
  assert.equal(Object.values(h.owner.postcards).flatMap(Object.keys).length, 36, "replay stays bounded");
  assert.equal(h.owner.days.length, 2);
  const saved = h.snapshot();
  h.reload();
  assert.deepEqual(h.snapshot(), saved, "reload keeps every postcard and existing progress");
  const backup = await h.exported();
  assert.deepEqual(backup.profiles.find(p => p.id === h.owner.id).postcards, saved.profiles[0].postcards);
  const imported = fixture();
  assert.equal((await imported.actions.importData({size: 1, text: async () => JSON.stringify(backup)})).ok, true);
  assert.deepEqual(clone(imported.owner.postcards), saved.profiles[0].postcards, "file backup roundtrip");
  const restored = fixture(), originalId = restored.owner.id;
  assert.equal((await restored.cloud.restore(saved)).ok, true);
  assert.equal(restored.owner.id, originalId, "cloud backup cannot select another local identity");
  assert.deepEqual(clone(restored.owner.postcards), saved.profiles[0].postcards, "cloud backup roundtrip");

  // Postcards alone are user progress, even for a historical backup missing participation days.
  const validation = fixture(), clean = validation.snapshot();
  const onlyCards = clone(clean);
  onlyCards.profiles[0].postcards = {ja: {11: "2024-02-29"}};
  assert.equal((await validation.cloud.restore(onlyCards)).ok, true);
  assert.equal(validation.cloud.hasProgress(), true);
  assert.deepEqual(Array.from(validation.owner.days), []);
  const beforeInvalid = validation.snapshot(), rawBeforeInvalid = validation.stored.get(KEY);
  const invalid = [null, [], false, "done", {fr: {0: firstDay}}, {en: []}, {en: null},
    {en: "done"}, {en: {12: firstDay}}, {en: {"-1": firstDay}}, {en: {"01": firstDay}},
    {en: {"1.5": firstDay}}, {en: {"1e0": firstDay}}, {en: {NaN: firstDay}},
    JSON.parse('{"__proto__":{"0":"2026-12-29"}}')];
  for (const day of ["2026-02-30", "2025-02-29", "2026-00-01", "2026-13-01", "2026-01-00",
    "2026-1-01", "2026-01-01T00:00:00Z", "", 20261229, null]) invalid.push({en: {0: day}});
  for (const postcards of invalid) {
    const bad = clone(clean); bad.profiles[0].postcards = postcards;
    const result = await validation.cloud.restore(bad);
    assert.equal(result.ok, false, "reject malformed postcard backup: " + JSON.stringify(postcards));
    assert.equal(result.reason, "invalid");
    assert.deepEqual(validation.snapshot(), beforeInvalid);
    assert.equal(validation.stored.get(KEY), rawBeforeInvalid);
  }
  assert.equal((await validation.cloud.restore(clean)).ok, true);
  const archived = await validation.exported();
  assert.ok(archived.profiles.some(profile => profile.postcards?.ja?.[11] === "2024-02-29"),
    "replacing progress preserves the previous postcard-only record in the file backup");
  const empty = clone(clean); empty.profiles[0].postcards = {en: {}, ko: {}, ja: {}};
  const emptyHost = fixture();
  assert.equal((await emptyHost.cloud.restore(empty)).ok, true);
  assert.equal(emptyHost.cloud.hasProgress(), false, "empty language maps are not progress");
  assert.equal((await emptyHost.cloud.restore(clean)).ok, true, "backups predating postcards remain compatible");
  assert.equal(emptyHost.owner.postcards, undefined);

  const invalidAction = fixture();
  const payloads = [null, [], {}, {lang: "fr", index: 0, day: invalidAction.day()},
    {lang: "ja", index: 0, day: invalidAction.day()},
    ...[-1, 12, 0.5, "0", NaN, Infinity, null].map(index => ({lang: "en", index, day: invalidAction.day()})),
    ...["2026-02-30", "2025-02-29", "2026-12-28", "2026-12-30", null, 20261229]
      .map(day => ({lang: "en", index: 0, day}))];
  const untouched = invalidAction.snapshot();
  for (const data of payloads) {
    assert.equal((await invalidAction.actions.finishMini(invalidAction.owner, "postcard", data)).ok, false);
    assert.deepEqual(invalidAction.snapshot(), untouched, "bad completion payload cannot record a day");
  }
  assert.equal((await invalidAction.complete(0, "en", invalidAction.day(), clone(invalidAction.owner))).ok, false,
    "a copied profile with the same id is not the live owner");
  assert.equal((await invalidAction.complete(0, "en", invalidAction.day(), null)).ok, false);
  await invalidAction.actions.go("home");
  assert.equal((await invalidAction.complete()).ok, false, "abandoned game cannot complete on another view");
  await invalidAction.actions.go("graded");
  assert.equal((await invalidAction.complete()).ok, true, "existing graded mini entry remains supported");

  // A failed first completion removes the optional field; a failed replay restores object identities.
  for (const locks of [true, false]) {
    const failure = fixture({locks}), original = failure.snapshot();
    failure.control.failWrite = true;
    assert.equal((await failure.complete()).reason, "storage");
    assert.deepEqual(failure.snapshot(), original);
    assert.equal(Object.hasOwn(failure.owner, "postcards"), false);
    failure.control.failWrite = false;
    assert.equal((await failure.complete()).ok, true, "retry succeeds only against the unchanged saved base");
    const cards = failure.owner.postcards, days = failure.owner.days, storedBefore = failure.stored.get(KEY);
    failure.advance(1); failure.control.failWrite = true;
    assert.equal((await failure.complete(1)).reason, "storage");
    assert.equal(failure.owner.postcards, cards);
    assert.equal(failure.owner.days, days);
    assert.equal(failure.stored.get(KEY), storedBefore);
  }
  const unreadable = fixture({failRead: true}), unsaved = unreadable.snapshot();
  unreadable.control.failRead = false;
  assert.equal((await unreadable.complete()).reason, "storage");
  assert.deepEqual(unreadable.snapshot(), unsaved, "failed initial read never enables a write retry");
  assert.equal(unreadable.control.writes.length, 0);
  const denied = fixture(), deniedBefore = denied.stored.get(KEY);
  denied.control.denied = true;
  assert.equal((await denied.complete()).reason, "storage");
  assert.equal(denied.stored.get(KEY), deniedBefore, "denied Web Lock cannot fall back to an unlocked write");
  assert.equal(denied.owner.postcards, undefined);

  const queued = fixture();
  queued.control.hold = true;
  const first = queued.complete();
  assert.equal((await queued.complete(1)).reason, "busy", "a second queued completion cannot bypass the lock");
  queued.control.hold = false; queued.control.release();
  assert.equal((await first).ok, true);
  assert.deepEqual(Object.keys(queued.owner.postcards.en), ["0"]);
  const midnight = fixture();
  midnight.control.hold = true;
  const yesterday = midnight.complete();
  midnight.advance(1);
  midnight.control.hold = false; midnight.control.release();
  assert.equal((await yesterday).ok, false, "queued completion cannot save yesterday after local midnight");
  assert.equal(midnight.owner.postcards, undefined);
  assert.equal((await midnight.complete()).ok, true);
  assert.deepEqual(Array.from(midnight.owner.days), [midnight.day()], "a retry records the actual completion day");
  const stale = fixture(), staleOwner = stale.owner;
  stale.control.hold = true;
  const pending = stale.complete();
  const another = clone(stale.snapshot().profiles[0]); another.id = "another-profile"; another.name = "별도 테스트";
  const external = {version: 2, active: another.id, profiles: [clone(staleOwner), another]};
  stale.stored.set(KEY, JSON.stringify(external));
  stale.control.hold = false; stale.control.release();
  assert.equal((await pending).reason, "changed");
  assert.deepEqual(JSON.parse(stale.stored.get(KEY)), external, "latest profile selection remains untouched");
  assert.equal((await stale.complete(0, "en", stale.day(), staleOwner)).ok, false);
  assert.equal(stale.owner.postcards, undefined);
  const failedBase = fixture();
  failedBase.control.failWrite = true;
  assert.equal((await failedBase.complete()).reason, "storage");
  const replacement = clone(failedBase.snapshot().profiles[0]); replacement.id = "new-local-profile";
  const replacementDB = {version: 2, active: replacement.id, profiles: [replacement]};
  failedBase.stored.set(KEY, JSON.stringify(replacementDB));
  failedBase.control.failWrite = false;
  assert.equal((await failedBase.complete()).reason, "storage");
  assert.deepEqual(JSON.parse(failedBase.stored.get(KEY)), replacementDB,
    "a failed-save retry cannot overwrite a newer database base");
  assert.equal(failedBase.owner.postcards, undefined);
  const privateHost = fixture(), former = privateHost.owner;
  assert.equal(await privateHost.cloud.useAccount("a".repeat(64)), true);
  assert.equal(await privateHost.cloud.useAccount(""), true);
  assert.equal((await privateHost.complete(0, "en", privateHost.day(), former)).ok, false,
    "a former account's game cannot write to the replacement guest");
  assert.equal(privateHost.owner.postcards, undefined);

  console.log("POSTCARD_STORAGE_OK 36 bounded language slots; real dates; participation only; reload/file/cloud backups; legacy compatibility; invalid payloads; rollback/retry; locks; stale profile/account protection");
}

async function runRecall() {
  const h = fixture();
  const miss = (host, index, misses) => host.complete(index, host.owner.studyLang, host.day(), host.owner, misses);
  await h.actions.startPath("english", 0, "lesson");
  await h.actions.go("lobby");
  h.context.window.WordMemory.teach(h.owner, "deck-en-book", START);
  assert.equal((await miss(h, 0, [0, 2, 3])).ok, true);
  const learnedDay = h.day();
  assert.deepEqual(clone(h.owner.postcardRecall), {en: {0: learnedDay, 2: learnedDay, 3: learnedDay}});
  assert.equal((await miss(h, 11, [3])).ok, true);
  assert.equal(h.owner.postcardRecall.en[47], learnedDay, "the last picture's fourth spot maps to key 47");
  const remembered = clone(h.owner.postcardRecall);
  await h.complete(0);
  await miss(h, 0, []);
  assert.deepEqual(clone(h.owner.postcardRecall), remembered, "same-day successful replay never clears a miss");
  assert.equal((await h.review({index: 0, spot: 0, due: learnedDay, correct: true})).ok, false,
    "a same-day cue is not next-day recall");
  h.advance(1);
  const before = otherProgress(h.owner), completed = clone(h.owner.postcards);
  const firstRecall = {index: 0, spot: 0, due: learnedDay, correct: true};
  assert.equal((await h.review(firstRecall)).ok, true);
  assert.equal(h.owner.postcardRecall.en[0], undefined);
  assert.equal(h.owner.postcardRecall.en[2], learnedDay, "recall removes exactly the requested spot");
  const afterFirst = h.snapshot();
  assert.equal((await h.review(firstRecall)).ok, false, "duplicate success cannot recall an already removed item");
  assert.deepEqual(h.snapshot(), afterFirst);
  const failedRecall = {index: 0, spot: 2, due: learnedDay, correct: false};
  assert.equal((await h.review(failedRecall)).ok, true);
  assert.equal(h.owner.postcardRecall.en[2], h.day(), "a miss is deferred to the next local day");
  const afterMiss = h.snapshot();
  assert.equal((await h.review(failedRecall)).ok, false, "duplicate miss carries a stale due date");
  assert.equal((await h.review({...failedRecall, due: h.day(), correct: true})).ok, false);
  assert.deepEqual(h.snapshot(), afterMiss);
  assert.deepEqual(clone(h.owner.postcards), completed, "recall does not complete the whole postcard again");
  assert.deepEqual(otherProgress(h.owner), before, "next-day recall changes no scores, SRS, run or settings");
  assert.deepEqual(Array.from(h.owner.days), [learnedDay, h.day()], "multiple recalls share one participation day");
  await miss(h, 11, [3]);
  assert.equal(h.owner.postcardRecall.en[47], h.day(), "a later cue refreshes that spot's missed date");
  assert.equal((await h.review({index: 11, spot: 3, due: learnedDay, correct: true})).ok, false,
    "a newly seen cue invalidates the old recall request");
  await h.actions.switchLanguage("ja");
  assert.equal((await h.review(firstRecall)).ok, false, "an English miss cannot be recalled in Japanese");
  await miss(h, 0, [0]);
  assert.equal(h.owner.postcardRecall.en[3], learnedDay);
  assert.equal(h.owner.postcardRecall.ja[0], h.day());

  const full = fixture();
  for (const lang of ["en", "ko", "ja"]) {
    await full.actions.switchLanguage(lang);
    for (let index = 0; index < 12; index++) {
      assert.equal((await miss(full, index, [0, 1, 2])).ok, true);
      assert.equal((await miss(full, index, [3])).ok, true);
    }
    assert.equal(Object.keys(full.owner.postcardRecall[lang]).length, 48);
  }
  assert.equal(Object.values(full.owner.postcardRecall).flatMap(Object.keys).length, 144);
  const snapshot = full.snapshot();
  full.reload();
  assert.deepEqual(full.snapshot(), snapshot, "reload preserves all bounded recall items");
  const exported = await full.exported(), restored = fixture();
  assert.equal((await restored.actions.importData({size: 1, text: async () => JSON.stringify(exported)})).ok, true);
  assert.deepEqual(clone(restored.owner.postcardRecall), snapshot.profiles[0].postcardRecall);
  const cloud = fixture();
  assert.equal((await cloud.cloud.restore(snapshot)).ok, true);
  assert.deepEqual(clone(cloud.owner.postcardRecall), snapshot.profiles[0].postcardRecall);

  const validation = fixture(), clean = validation.snapshot(), recallOnly = clone(clean);
  recallOnly.profiles[0].postcardRecall = {en: {47: "2024-02-29"}};
  assert.equal((await validation.cloud.restore(recallOnly)).ok, true);
  assert.equal(validation.cloud.hasProgress(), true, "recall alone is user progress");
  assert.deepEqual(Array.from(validation.owner.days), []);
  const validBefore = validation.snapshot(), raw = validation.stored.get(KEY);
  const invalid = [null, [], true, "recall", {fr: {0: learnedDay}}, {en: []}, {en: null},
    {en: {48: learnedDay}}, {en: {"-1": learnedDay}}, {en: {"00": learnedDay}},
    {en: {"1.5": learnedDay}}, {en: {"1e0": learnedDay}}, {en: {"Infinity": learnedDay}},
    {en: Object.fromEntries(Array.from({length: 49}, (_, i) => [i, learnedDay]))}];
  for (const day of ["2026-02-30", "2025-02-29", "2026-01-01T00:00:00Z", "2026-1-01", 20261229, null])
    invalid.push({en: {0: day}});
  for (const postcardRecall of invalid) {
    const incoming = clone(clean); incoming.profiles[0].postcardRecall = postcardRecall;
    const result = await validation.cloud.restore(incoming);
    assert.equal(result.reason, "invalid", "reject invalid recall backup: " + JSON.stringify(postcardRecall));
    assert.deepEqual(validation.snapshot(), validBefore);
    assert.equal(validation.stored.get(KEY), raw);
  }
  assert.equal((await validation.cloud.restore(clean)).ok, true);
  assert.ok((await validation.exported()).profiles.some(p => p.postcardRecall?.en?.[47] === "2024-02-29"),
    "restoring a previous format archives existing recall-only progress");
  const empty = clone(clean); empty.profiles[0].postcardRecall = {en: {}, ja: {}, ko: {}};
  const emptyHost = fixture();
  assert.equal((await emptyHost.cloud.restore(empty)).ok, true);
  assert.equal(emptyHost.cloud.hasProgress(), false);

  const bad = fixture(), blank = bad.snapshot();
  for (const misses of [null, {}, "0", false, [0, 0], [0, 1, 2, 3], [-1], [4], [0.5], ["0"],
    [undefined], [null], new Array(1)]) {
    assert.equal((await miss(bad, 0, misses)).ok, false, "invalid misses must reject the whole completion");
    assert.deepEqual(bad.snapshot(), blank);
  }
  await miss(bad, 0, [0]);
  const due = bad.day(); bad.advance(1);
  const request = {index: 0, spot: 0, due, correct: true};
  const stable = bad.snapshot();
  const overrides = [{lang: "ja"}, {lang: "fr"}, {index: -1}, {index: 12}, {index: "0"}, {index: 0.5},
    {spot: -1}, {spot: 4}, {spot: "0"}, {spot: 0.5}, {due: "2026-02-30"}, {due: bad.day()},
    {due: "2026-12-28"}, {correct: "true"}, {correct: 1}, {correct: undefined}, {correct: null},
    {day: due}, {day: null}, {day: "2026-02-30"}];
  for (const override of overrides) {
    assert.equal((await bad.review({...request, ...override})).ok, false);
    assert.deepEqual(bad.snapshot(), stable);
  }
  for (const field of ["index", "spot", "due", "correct"]) {
    const incomplete = {...request}; delete incomplete[field];
    assert.equal((await bad.review(incomplete)).ok, false);
  }
  assert.equal((await bad.review(request, clone(bad.owner))).ok, false);
  await bad.actions.go("home");
  assert.equal((await bad.review(request)).ok, false);
  await bad.actions.go("graded");
  assert.equal((await bad.review(request)).ok, true);
  assert.equal(bad.owner.postcardRecall, undefined, "the final resolved spot removes empty language and root maps");

  for (const locks of [true, false]) {
    const rollback = fixture({locks}), original = rollback.snapshot();
    rollback.control.failWrite = true;
    assert.equal((await miss(rollback, 0, [0])).reason, "storage");
    assert.deepEqual(rollback.snapshot(), original, "failed initial completion rolls back both sparse fields and day");
    rollback.control.failWrite = false;
    assert.equal((await miss(rollback, 0, [0, 1])).ok, true);
    const day = rollback.day(); rollback.advance(1);
    for (const correct of [false, true]) {
      const oldRecall = rollback.owner.postcardRecall, oldDays = rollback.owner.days,
        oldCards = rollback.owner.postcards, beforeFailure = rollback.snapshot(), storedBefore = rollback.stored.get(KEY);
      rollback.control.failWrite = true;
      assert.equal((await rollback.review({index: 0, spot: 0, due: day, correct})).reason, "storage");
      assert.equal(rollback.owner.postcardRecall, oldRecall);
      assert.equal(rollback.owner.days, oldDays);
      assert.equal(rollback.owner.postcards, oldCards);
      assert.deepEqual(rollback.snapshot(), beforeFailure);
      assert.equal(rollback.stored.get(KEY), storedBefore);
      rollback.control.failWrite = false;
    }
    assert.equal((await rollback.review({index: 0, spot: 0, due: day, correct: true})).ok, true);
    assert.equal(rollback.owner.postcardRecall.en[0], undefined);
    assert.equal(rollback.owner.postcardRecall.en[1], day);
  }

  const queued = fixture();
  await miss(queued, 0, [0]);
  const yesterday = queued.day(); queued.advance(1);
  const queuedRequest = {index: 0, spot: 0, due: yesterday, correct: true};
  queued.control.hold = true;
  const pending = queued.review(queuedRequest);
  assert.equal((await queued.review(queuedRequest)).reason, "busy");
  queued.control.hold = false; queued.control.release();
  assert.equal((await pending).ok, true);
  assert.equal((await queued.review(queuedRequest)).ok, false, "a settled duplicate cannot recreate the recall item");
  const midnight = fixture();
  await miss(midnight, 0, [0]);
  const midnightDue = midnight.day(); midnight.advance(1);
  const midnightRequest = {index: 0, spot: 0, due: midnightDue, correct: true};
  midnight.control.hold = true;
  const interrupted = midnight.review(midnightRequest);
  midnight.advance(1); midnight.control.hold = false; midnight.control.release();
  assert.equal((await interrupted).ok, false);
  assert.equal(midnight.owner.postcardRecall.en[0], midnightDue);
  assert.equal((await midnight.review(midnightRequest)).ok, true, "fresh completion date handles midnight safely");
  assert.deepEqual(Array.from(midnight.owner.days), [midnightDue, midnight.day()]);

  const stale = fixture();
  await miss(stale, 0, [0]);
  const staleDue = stale.day(), staleOwner = stale.owner; stale.advance(1);
  const staleRequest = {index: 0, spot: 0, due: staleDue, correct: true};
  stale.control.hold = true;
  const oldScreen = stale.review(staleRequest);
  const replacement = clone(stale.snapshot().profiles[0]); replacement.id = "replacement-recall-profile";
  const database = {version: 2, active: replacement.id, profiles: [replacement]};
  stale.stored.set(KEY, JSON.stringify(database));
  stale.control.hold = false; stale.control.release();
  assert.equal((await oldScreen).reason, "changed");
  assert.deepEqual(JSON.parse(stale.stored.get(KEY)), database);
  assert.equal((await stale.review(staleRequest, staleOwner)).ok, false);
  const denied = fixture();
  await miss(denied, 0, [0]);
  const deniedDue = denied.day(); denied.advance(1);
  const deniedBefore = denied.snapshot(), deniedRaw = denied.stored.get(KEY);
  denied.control.denied = true;
  assert.equal((await denied.review({index: 0, spot: 0, due: deniedDue, correct: true})).reason, "storage");
  assert.deepEqual(denied.snapshot(), deniedBefore);
  assert.equal(denied.stored.get(KEY), deniedRaw);

  console.log("POSTCARD_RECALL_STORAGE_OK 144 sparse language slots; next-day/due matching; sticky misses; exact removal/deferral; participation-only; backups; invalid requests; rollback/retry; duplicate/lock/midnight/profile protection");
}

run().then(runRecall).catch(error => { console.error(error); process.exitCode = 1; });
