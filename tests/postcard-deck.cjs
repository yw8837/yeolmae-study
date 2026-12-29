"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../site/postcard-deck.js"), "utf8"), context);
const deck = context.window.PostcardDeck;
const expected = [
  ["사과", "빵", "우유", "바나나"],
  ["시계", "기차", "가방", "우산"],
  ["책", "연필", "가위", "안경"],
  ["해", "고래", "공", "아이스크림"],
  ["나비", "꽃", "개구리", "달팽이"],
  ["버스", "택시", "자전거", "자동차"],
  ["달", "별", "집", "고양이"],
  ["기린", "코끼리", "펭귄", "사자"],
  ["포도", "딸기", "레몬", "수박"],
  ["모자", "장갑", "양말", "신발"],
  ["풍선", "선물", "인형", "편지"],
  ["토끼", "곰", "여우", "고슴도치"]
];
const languages = ["ko", "en", "ja"];
assert.equal(deck.cards.length, 12);
assert(Object.isFrozen(deck));
assert(Object.isFrozen(deck.cards));

for (const [index, card] of deck.cards.entries()) {
  assert.equal(card.items.length, 4);
  assert(card.title.length > 0 && card.title.length < 20);
  assert(Object.isFrozen(card));
  assert(Object.isFrozen(card.items));
  assert.deepEqual(Array.from(card.items, item => item.ko.term), expected[index]);
  for (const item of card.items) {
    assert(Object.isFrozen(item));
    for (const lang of languages) {
      const entry = item[lang];
      assert(Object.isFrozen(entry));
      assert.equal(typeof entry.term, "string");
      assert.equal(typeof entry.hint, "string");
      assert(entry.term.trim() && entry.hint.trim());
      assert(entry.hint.endsWith(lang === "ja" ? "。" : "."), `${lang}: ${entry.hint}`);
      assert(!entry.hint.toLowerCase().includes(entry.term.toLowerCase()), `${lang} answer leaked: ${entry.term}`);
      assert(!/[<>]/.test(entry.term + entry.hint));
    }
    assert(/^[a-z]+(?: [a-z]+)*$/.test(item.en.term), item.en.term);
    assert(/^[\u3041-\u3096\u30a1-\u30faー]+$/.test(item.ja.reading), item.ja.reading);
    assert(!item.ja.hint.includes(item.ja.reading), `Japanese reading leaked: ${item.ja.reading}`);
  }
}

// Probe leap days, month/year boundaries and an entire year of calendar labels.
const days = ["2024-02-28", "2024-02-29", "2024-03-01", "2026-12-31", "2027-01-01"];
for (let n = 0; n < 366; n++) days.push(new Date(Date.UTC(2028, 0, 1 + n)).toISOString().slice(0, 10));
let rounds = 0;
for (let index = 0; index < 12; index++) {
  for (const lang of languages) {
    for (const day of days) {
      const original = Array.from(deck.order(index, day, lang));
      assert.deepEqual(Array.from(deck.order(index, day, lang)), original);
      const seen = new Set();
      let previous;
      for (let attempt = 0; attempt < 4; attempt++) {
        const result = Array.from(deck.order(index, day, lang, attempt));
        assert.equal(result.length, 3);
        assert.equal(new Set(result).size, 3);
        assert(result.every(value => Number.isInteger(value) && value >= 0 && value < 4));
        if (previous) {
          assert.notDeepEqual(result, previous);
          const omitted = [0, 1, 2, 3].find(value => !previous.includes(value));
          assert(result.includes(omitted), "Retry must include the previously omitted object");
        }
        result.forEach(value => seen.add(value));
        previous = result;
        rounds++;
      }
      assert.equal(seen.size, 4);
      // A learner who only opens the daily picture should encounter all
      // four words after its second visit. Verify across year boundaries.
      const visits = [original];
      const counts = [0, 0, 0, 0];
      for (let visit = 1; visit < 4; visit++) {
        const label = new Date(Date.parse(day+"T00:00:00Z") + visit * deck.cards.length * 86400000).toISOString().slice(0, 10);
        const arriving = Array.from(deck.order(index, label, lang));
        assert.equal(new Set([...visits.at(-1), ...arriving]).size, 4, "Previously unseen word missing on return");
        visits.push(arriving);
      }
      for (const item of visits.flat()) counts[item]++;
      assert.deepEqual(counts, [3, 3, 3, 3]);
      const nextDay = new Date(Date.parse(day + "T00:00:00Z") + 86400000).toISOString().slice(0, 10);
      assert.notDeepEqual(Array.from(deck.order(index, nextDay, lang)), original, "Adjacent learning days must differ");
      const otherLang = languages[(languages.indexOf(lang) + 1) % languages.length];
      assert.notDeepEqual(Array.from(deck.order(index, day, otherLang)), original, "Languages must differ");
      // Returning a mutable result must never mutate the underlying schedule.
      const altered = deck.order(index, day, lang);
      altered[0] = 99;
      assert.deepEqual(Array.from(deck.order(index, day, lang)), original);
    }
  }
}

for (const args of [
  [-1, "2026-12-29", "ko"], [12, "2026-12-29", "ko"], [0.5, "2026-12-29", "ko"],
  [0, "2026-12-29", "fr"], [0, "2026-12-29", "__proto__"],
  [0, "2026-2-01", "ko"], [0, "2026-02-29", "ko"], [0, "2026-04-31", "ko"],
  [0, "not a date", "ko"], [0, null, "ko"], [0, "2026-12-29", "ko", -1],
  [0, "2026-12-29", "ko", 1.5], [0, "2026-12-29", "ko", Infinity],
  [0, "2026-12-29", "ko", Number.MAX_SAFE_INTEGER + 1]
]) assert.throws(() => deck.order(...args), error => error.name === "RangeError");
assert.equal(deck.order(0, "2026-12-29", "ko", Number.MAX_SAFE_INTEGER).length, 3);
console.log(`postcard-deck: 12 cards, 144 language entries, ${rounds} deterministic rounds passed`);
