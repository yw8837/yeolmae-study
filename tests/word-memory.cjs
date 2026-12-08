// Deterministic tests against the browser module, including delayed transfer checks.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.resolve(__dirname, "../site/word-memory.js"), "utf8");
const context = {window: {}};
vm.createContext(context);
vm.runInContext(source, context, {filename: "word-memory.js"});
const W = context.window.WordMemory;
const DAY = 86400000, WEEK = 7 * DAY, TEN_MIN = 600000, START = Date.UTC(2026, 10, 28, 9);
const entry = (id, term, level = 0, lang = "en", reading) => ({id, lang, level, term,
  meaning: "test meaning " + id, example: "We use " + term + " today.",
  gap: "We use ___ today.", probe: "Please bring the ___ tomorrow.",
  ...(reading ? {reading} : {})});
const en = Array.from({length: 16}, (_, i) => entry("opaque:" + (i * 17 + 3), "word" + i, i < 10 ? 0 : 1));
const ja = [entry("日本::opaque", "学校", 0, "ja", "がっこう"), entry("独立ID", "野菜", 4, "ja", "やさい")];
const entries = [...en, ...ja];
let assertions = 0;
function ok(profile) {assert.equal(W.valid(profile.wordMemory), true); assertions++;}
function teach(profile, e, now, baseline) {W.teach(profile, e.id, now, baseline); ok(profile);}
function submit(profile, e, mode, answer, now) {
  const result = W.submit(profile, e, mode, answer, now); ok(profile); return result;
}
function record(profile, e) {return profile.wordMemory.records.find(r => r.id === e.id);}
function stats(profile, now = START, lang = "en") {return W.stats(profile, entries, lang, now);}
function check(profile, e, answer, now) {return submit(profile, e, "check", answer, now);}

assert.equal(W.valid(undefined), true);
for (const invalid of [null, {}, [], {version: 0}, {version: 1, records: [], recent: []}])
  assert.equal(W.valid(invalid), false);
const empty = {cards: {old: {streak: 10}}, xp: 99};
assert.equal(stats(empty).seen, 0, "Legacy recognition records do not imply exposure or retention");
assert.equal(stats(empty).tested, 0);
assert.equal(W.next(empty, entries, "en", 0, START).mode, "learn");
assert.equal(empty.wordMemory, undefined, "Queries do not enroll words or mutate the profile");
assert.equal(W.noteExposure(empty, en[0].id, START), false);
assert.equal(empty.wordMemory, undefined, "Legacy overlap cannot enroll unseen target words");

// Exact productive scoring; Japanese accepts only the defined writing/reading alternatives.
assert.equal(W.matches(en[0], "  WORD0.  "), true);
assert.equal(W.matches(en[0], "ｗｏｒｄ０"), true);
assert.equal(W.matches(en[0], "word1"), false);
assert.equal(W.matches(en[0], ""), false);
assert.equal(W.matches(en[0], "모르겠어요"), false);
assert.equal(W.matches(en[0], undefined), false);
for (const answer of ["学校", "がっこう", "ガッコウ", "ｶﾞｯｺｳ"])
  assert.equal(W.matches(ja[0], answer), true, answer);
assert.equal(W.matches(ja[0], "がこう"), false);
assert.equal(W.matches(ja[0], "gakkou"), false);
assert.equal(W.matches({...ja[0], reading: undefined}, "がっこう"), false);

// A blind first-encounter baseline is immutable; glances never become delayed tests.
const baseline = {cards: {untouched: 5}, xp: 11};
const initial = submit(baseline, en[0], "learn", "모르겠어요", START);
assert.equal(initial.accepted, true);
assert.equal(initial.correct, false);
assert.equal(initial.answer, en[0].term);
assert.equal(record(baseline, en[0]).baseline, false);
teach(baseline, en[0], START + 1, true);
assert.equal(record(baseline, en[0]).baseline, false);
assert.equal(stats(baseline).tested, 0);
assert.equal(stats(baseline).paired, 0);
assert.equal(baseline.xp, 11);
assert.deepEqual(baseline.cards, {untouched: 5}, "Only profile.wordMemory is mutated");

// Three distinct intervening words permit same-day recall; repeated identical exposures do not.
const interleaved = {};
teach(interleaved, en[0], START, false);
for (let i = 0; i < 4; i++) teach(interleaved, en[1], START);
assert.equal(submit(interleaved, en[0], "practice", en[0].term, START).accepted, false);
teach(interleaved, en[2], START);
teach(interleaved, en[3], START);
assert.equal(W.next(interleaved, entries, "en", 0, START).mode, "practice");
assert.equal(W.next(interleaved, entries, "en", 0, START).entry.id, en[0].id);
assert.equal(submit(interleaved, en[0], "practice", en[0].term, START).accepted, true);
assert.equal(stats(interleaved).tested, 0, "Same-day productive recall is not delayed retention");
assert.equal(record(interleaved, en[0]).stage, "next-day");
assert.equal(submit(interleaved, en[0], "practice", en[0].term, START).accepted, false);

// A short lesson supplies both bounded new words and same-day recalls without immediate repeats.
const firstDay = {}, taskIds = [], modes = [];
for (let guard = 0; guard < 40; guard++) {
  const task = W.next(firstDay, entries, "en", 0, START);
  if (!task) break;
  taskIds.push(task.entry.id); modes.push(task.mode);
  if (task.mode === "learn") teach(firstDay, task.entry, START, false);
  else submit(firstDay, task.entry, task.mode, task.entry.term, START);
  if (taskIds.length > 1) assert.notEqual(taskIds.at(-1), taskIds.at(-2));
}
assert.equal(modes.filter(mode => mode === "learn").length, 6);
assert.equal(modes.filter(mode => mode === "practice").length, 6);
assert.equal(stats(firstDay).seen, 6);
assert.equal(stats(firstDay).tested, 0);
assert.equal(W.next(firstDay, entries, "en", 1, START), null, "Switching tiers cannot evade the language-wide new-word bound");
const extra = W.next(firstDay, entries, "en", 0, START, {extraNew: true});
assert.equal(extra.mode, "learn", "An explicit continuation may introduce another word after the default limit");
assert.equal(extra.entry.id, en[6].id);
assert.equal(stats(firstDay).seen, 6, "Requesting continuation alone does not teach or move the clock");
assert.equal(W.next(firstDay, entries, "ja", 0, START).mode, "learn", "New-word bounds are per language");
assert.equal(W.next({}, entries, "en", 1, START).entry.level, 1, "Fresh words come only from the selected tier");

// Clock route: ten minutes, next day, then a protected full week since the last rehearsal.
const delayed = {};
teach(delayed, en[0], START, false);
assert.equal(stats(delayed).due, 0);
assert.equal(stats(delayed).nextDue, START + TEN_MIN);
assert.equal(submit(delayed, en[0], "practice", en[0].term, START + TEN_MIN - 1).accepted, false);
submit(delayed, en[0], "practice", en[0].term, START + TEN_MIN);
assert.equal(stats(delayed, START + TEN_MIN).tested, 0);
submit(delayed, en[0], "practice", en[0].term, START + TEN_MIN + DAY);
const lastRehearsal = START + TEN_MIN + DAY;
assert.equal(record(delayed, en[0]).stage, "hold");
assert.equal(record(delayed, en[0]).practiceDue, null, "Daily rehearsal cannot indefinitely postpone the first delayed check");
assert.equal(stats(delayed, lastRehearsal + WEEK - 1).pendingChecks, 0);
assert.equal(check(delayed, en[0], en[0].term, lastRehearsal + WEEK - 1).accepted, false);
const due = W.next(delayed, entries, "en", 0, lastRehearsal + WEEK);
assert.equal(due.mode, "check");
assert.equal(due.prompt, en[0].probe);
assert.notEqual(due.prompt, en[0].gap, "Seven-day checks use a transfer sentence");
assert.equal(due.lagMs, WEEK);
assert.equal(due.repeatedCheck, false);
const untouched = JSON.stringify(delayed);
for (let i = 0; i < 5; i++) W.next(delayed, entries, "en", 0, lastRehearsal + WEEK);
assert.equal(JSON.stringify(delayed), untouched, "Viewing or omitting an opportunity does not infer failure");
assert.equal(stats(delayed, lastRehearsal + WEEK).pendingChecks, 1);
assert.equal(stats(delayed, lastRehearsal + WEEK).tested, 0);
check(delayed, en[0], en[0].term, lastRehearsal + WEEK);
assert.equal(stats(delayed, lastRehearsal + WEEK).tested, 1);
assert.equal(stats(delayed, lastRehearsal + WEEK).recalled, 1);
assert.equal(stats(delayed, lastRehearsal + WEEK).paired, 1);
assert.equal(stats(delayed, lastRehearsal + WEEK).gained, 1);
assert.equal(stats(delayed, lastRehearsal + WEEK).baselineKnown, 0);
assert.equal(check(delayed, en[0], en[0].term, lastRehearsal + WEEK).accepted, false, "A duplicate submission cannot inflate distinct-word results");

// Failed and omitted opportunities differ, and later success never rewrites the first outcome.
const failed = {};
teach(failed, en[0], START, false);
check(failed, en[0], "모르겠어요", START + WEEK);
assert.equal(stats(failed, START + WEEK).failed, 1);
assert.equal(stats(failed, START + WEEK).omitted, 0);
assert.equal(stats(failed, START + WEEK).paired, 1);
assert.equal(stats(failed, START + WEEK).gained, 0);
assert.equal(record(failed, en[0]).practiceDue, START + WEEK + DAY);
assert.equal(record(delayed, en[0]).practiceDue, lastRehearsal + WEEK + 3 * DAY, "Successful checks get a longer follow-up interval");
submit(failed, en[0], "practice", en[0].term, START + WEEK + DAY);
assert.equal(W.next(failed, entries, "en", 0, START + 2 * WEEK + DAY).repeatedCheck, true);
check(failed, en[0], en[0].term, START + 2 * WEEK + DAY);
assert.equal(record(failed, en[0]).checks, 2);
assert.equal(stats(failed, START + 2 * WEEK + DAY).tested, 1);
assert.equal(stats(failed, START + 2 * WEEK + DAY).recalled, 0);
const struggling = {};
teach(struggling, en[0], START, false);
submit(struggling, en[0], "practice", "wrong", START + DAY);
assert.equal(record(struggling, en[0]).stage, "retry");
assert.equal(record(struggling, en[0]).practiceDue, START + 2 * DAY);
submit(struggling, en[0], "practice", "wrong", START + 2 * DAY);
assert.equal(record(struggling, en[0]).stage, "retry");
submit(struggling, en[0], "practice", "wrong", START + 3 * DAY);
assert.equal(record(struggling, en[0]).stage, "hold", "Two extra daily retries bound the rehearsal loop");
assert.equal(record(struggling, en[0]).practiceDue, null);
assert.equal(record(struggling, en[0]).checkDue, START + 3 * DAY + WEEK);
assert.equal(stats(struggling, START + 3 * DAY).tested, 0);
const omitted = {};
teach(omitted, en[0], START);
teach(omitted, en[0], START + WEEK, true);
assert.equal(record(omitted, en[0]).baseline, undefined, "Missing baselines are never reconstructed later");
assert.equal(stats(omitted, START + WEEK).omitted, 1);
assert.equal(stats(omitted, START + WEEK).failed, 0);
assert.equal(stats(omitted, START + WEEK).tested, 0);
assert.equal(stats(omitted, START + WEEK).pendingChecks, 0);
check(omitted, en[0], "", START + 2 * WEEK);
assert.equal(stats(omitted, START + 2 * WEEK).tested, 1);
assert.equal(stats(omitted, START + 2 * WEEK).failed, 1);
assert.equal(stats(omitted, START + 2 * WEEK).paired, 0);

// Legacy in-app exposure resets the clock without enrolling a word or changing fixed results.
const overlap = {};
teach(overlap, en[0], START, true);
assert.equal(W.noteExposure(overlap, en[0].id, START + 6 * DAY), true);
assert.equal(stats(overlap, START + WEEK).pendingChecks, 0);
assert.equal(check(overlap, en[0], en[0].term, START + WEEK).accepted, false);
check(overlap, en[0], en[0].term, START + 13 * DAY);
assert.equal(stats(overlap, START + 13 * DAY).baselineKnown, 1);
const fixed = JSON.stringify(record(overlap, en[0]).firstCheck);
W.noteExposure(overlap, en[0].id, START + 14 * DAY);
ok(overlap);
assert.equal(JSON.stringify(record(overlap, en[0]).firstCheck), fixed);
assert.equal(record(overlap, en[0]).baseline, true);

// Checks/practices are language-wide, fresh words tier-specific, and priorities cannot starve others.
const tiers = {};
teach(tiers, en[12], START, false);
assert.equal(W.next(tiers, entries, "en", 0, START + WEEK).entry.level, 1);
assert.equal(stats(tiers, START + WEEK).due, 1);
const japanese = {};
teach(japanese, ja[1], START, false);
teach(japanese, ja[0], START + DAY, false);
assert.equal(W.next(japanese, entries, "ja", 0, START + DAY).entry.id, ja[1].id);
assert.equal(stats(japanese, START + DAY, "en").seen, 0);
assert.equal(stats(japanese, START + DAY, "ja").seen, 2);
assert.equal(stats({}, START + DAY, "ja").seen, 0, "Profiles have independent memory");
const backlog = {};
for (let i = 0; i < 5; i++) teach(backlog, en[i], START, false);
const scheduledModes = [];
for (let i = 0; i < 9; i++) {
  const task = W.next(backlog, entries, "en", 0, START + WEEK);
  scheduledModes.push(task.mode);
  if (task.mode === "learn") teach(backlog, task.entry, START + WEEK, false);
  else submit(backlog, task.entry, task.mode, task.entry.term, START + WEEK);
}
assert.deepEqual(scheduledModes.slice(0, 3), ["check", "check", "learn"]);
assert.ok(scheduledModes.includes("learn"), "A check backlog cannot permanently starve new words");
assert.equal(stats(backlog, START + WEEK).tested, 5);

// JSON import keeps evidence intact and rejects corrupted schedules/results.
const imported = JSON.parse(JSON.stringify(delayed));
ok(imported);
assert.equal(stats(imported, lastRehearsal + WEEK).gained, 1);
assert.equal(stats(imported, lastRehearsal + WEEK).tested, 1);
const badLag = JSON.parse(JSON.stringify(imported.wordMemory));
badLag.records[0].firstCheck.lag = WEEK - 1;
assert.equal(W.valid(badLag), false);
const badBaseline = JSON.parse(JSON.stringify(imported.wordMemory));
badBaseline.records[0].baseline = "wrong";
assert.equal(W.valid(badBaseline), false);
const badDue = JSON.parse(JSON.stringify(imported.wordMemory));
badDue.records[0].checkDue--;
assert.equal(W.valid(badDue), false);
const duplicate = JSON.parse(JSON.stringify(imported.wordMemory));
duplicate.records.push({...duplicate.records[0]});
assert.equal(W.valid(duplicate), false);
assert.throws(() => W.stats({wordMemory: badLag}, entries, "en", START), /Invalid/);
assert.throws(() => W.next({}, [{...en[0], probe: en[0].gap}], "en", 0, START), /Invalid/);
const opaque = {}, special = entry("__proto__", "safe");
teach(opaque, special, START, false);
check(opaque, special, "safe", START + WEEK);
assert.equal(W.stats(opaque, [special], "en", START + WEEK).gained, 1);
const withUnknownIds = JSON.parse(JSON.stringify(opaque));
assert.equal(W.stats(withUnknownIds, entries, "en", START + WEEK).seen, 0, "Removed/foreign IDs do not inflate current vocabulary statistics");
console.log("WORD_MEMORY_OK", assertions, "validated transitions; baseline, same-day spacing, seven-day transfer, omissions, interleaving, import and isolation");
