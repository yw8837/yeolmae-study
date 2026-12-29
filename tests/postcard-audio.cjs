"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const root = path.resolve(__dirname, "..");
const load = name => fs.readFileSync(path.join(root, name), "utf8");
const context = {window: {}};
vm.runInNewContext(load("site/postcard-deck.js"), context);
vm.runInNewContext(load("site/postcard-audio.js"), context);
const {PostcardDeck, PostcardAudio} = context.window;
const manifest = JSON.parse(load("tools/data/postcard-voices.json"));
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
assert(Object.isFrozen(PostcardAudio));
assert.equal(Object.keys(manifest.clips).length, 96);
assert.equal(manifest.model, "Supertone/supertonic-3");
assert.equal(manifest.revision, "3cadd1ee6394adea1bd021217a0e650ede09a323");
assert.equal(manifest.license_file, "output/young-voice/model/LICENSE");
const originals = Object.fromEntries(["course", "word"].map(name => [
  `tools/data/${name}-voices.json`, JSON.parse(load(`tools/data/${name}-voices.json`))
]));
const koreanSource = load("site/young-bank.js");
let reused = 0, generated = 0;
for (const card of PostcardDeck.cards) {
  for (const item of card.items) {
    // Korean lookup remains safe until young-bank has loaded, then uses its exact authored word.
    delete context.window.youngClips;
    assert.equal(PostcardAudio.clip("ko", item), null);
    assert(koreanSource.includes(JSON.stringify(item.ko.term) + ":"), item.ko.term);
    context.window.youngClips = {[item.ko.term]: "data:audio/mpeg;base64,a29yZWFu"};
    assert.equal(PostcardAudio.clip("ko", item), "data:audio/mpeg;base64,a29yZWFu");
    context.window.youngClips[item.ko.term] = {};
    assert.equal(PostcardAudio.clip("ko", item), null);
    for (const lang of ["en", "ja"]) {
      const entry = item[lang];
      const spoken = entry.reading || entry.term;
      const row = manifest.clips[lang + "|" + spoken];
      assert(row, lang + "|" + spoken);
      assert.equal(row.lang, lang);
      assert.equal(row.term, entry.term);
      assert.equal(row.spoken, spoken);
      delete context.window.portableWordSounds;
      const url = PostcardAudio.clip(lang, item);
      assert.equal(typeof url, "string");
      if (row.kind === "existing") {
        const original = originals[row.source].clips[row.id];
        assert.equal(original.lang, lang);
        assert.equal(original.spoken, spoken);
        assert.equal(original.sha256, row.sha256);
        assert.equal(url, "voices/" + row.id + ".mp3");
        assert.equal(hash(fs.readFileSync(path.join(root, "site/voices", row.id + ".mp3"))), row.sha256);
        context.window.portableWordSounds = {[row.id]: "data:audio/mpeg;base64,cG9ydGFibGU="};
        assert.equal(PostcardAudio.clip(lang, item), context.window.portableWordSounds[row.id]);
        context.window.portableWordSounds[row.id] = {};
        assert.equal(PostcardAudio.clip(lang, item), url);
        reused++;
      } else {
        assert.equal(row.kind, "generated");
        assert(url.startsWith("data:audio/mpeg;base64,"));
        const decoded = Buffer.from(url.split(",")[1], "base64");
        assert(decoded.length > 1500 && decoded.length < 30000);
        assert.equal(hash(decoded), row.sha256);
        assert.equal(row.style, "F1");
        assert.equal(row.sample_rate, 24000);
        assert.equal(row.channels, 1);
        assert(row.ms > 350 && row.ms < 4000);
        assert(row.peak > .18 && row.peak < .99);
        assert.match(row.path, /^tools\/data\/postcards\/(en|ja)-[0-9a-f]{16}\.mp3$/);
        assert.equal(row.listening, "checked");
        assert.equal(hash(fs.readFileSync(path.join(root, row.path))), row.sha256);
        generated++;
      }
    }
  }
}
for (const [lang, item] of [
  ["fr", PostcardDeck.cards[0].items[0]], ["__proto__", {}], ["en", null],
  ["en", {}], ["en", {en: {term: "unlisted word"}}], ["ja", {ja: {term: "本"}}],
  ["ko", {ko: {term: "__proto__"}}], ["en", {en: {term: {}}}]
]) assert.equal(PostcardAudio.clip(lang, item), null);
assert.equal(reused + generated, 96);
console.log(`postcard-audio: 144 word mappings passed (${reused} existing, ${generated} embedded MP3 clips)`);
