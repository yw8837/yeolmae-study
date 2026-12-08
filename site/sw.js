const CACHE = 'malssi-f410fc20fb9a6b530b';
const PATHS = ["./", "./install.js", "./recorder.js", "./dictation.js", "./reading-lab.js", "./conversation.js", "./english.js", "./japanese.js", "./words.js", "./word-deck.js", "./core-en.js", "./core-ja.js", "./korean.js", "./word-lexicon.js", "./word-memory.js", "./word-view.js", "./legacy.js", "./foundations.js", "./recordings.js", "./letter-practice.js", "./ui.js", "./engine.js", "./offline.js", "./style.css", "./morning.webp", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./vocab-licenses/CC-BY-SA-3.0.txt", "./vocab-licenses/JAPANESE-WORDNET-LICENSE.txt", "./vocab-licenses/OMW-WIKTIONARY-LICENSE.txt", "./vocab-licenses/PRINCETON-WORDNET-LICENSE.txt", "./vocab-licenses/QUALITY-AUDIT.json", "./vocab-licenses/README.txt", "./vocab-licenses/SOURCE-MANIFEST.json"];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PATHS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('malssi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (event.request.mode === 'navigate') return await cache.match('./') || fetch(event.request);
    return await cache.match(event.request) || fetch(event.request);
  }));
});
