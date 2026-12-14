const CACHE = 'malssi-5d7e7116a6fda28615';
const PATHS = ["./", "./privacy/index.html", "./install.js", "./recorder.js", "./dictation.js", "./reading-lab.js", "./conversation.js", "./english.js", "./japanese.js", "./words.js", "./word-deck.js", "./core-en.js", "./core-ja.js", "./korean.js", "./word-lexicon.js", "./word-memory.js", "./word-view.js", "./legacy.js", "./topik.js", "./account.js", "./foundations.js", "./recordings.js", "./letter-practice.js", "./ui.js", "./engine.js", "./offline.js", "./style.css", "./morning.webp", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./vocab-licenses/CC-BY-SA-3.0.txt", "./vocab-licenses/GRADED-EN-AUDIT.json", "./vocab-licenses/GRADED-JA-LICENSE.txt", "./vocab-licenses/GRADED-JA-PROVENANCE.json", "./vocab-licenses/GRADED-REFERENCE.txt", "./vocab-licenses/JAPANESE-WORDNET-LICENSE.txt", "./vocab-licenses/JMDICT-KOREAN-GLOSSES.json", "./vocab-licenses/JMDICT-READINGS.txt", "./vocab-licenses/OMW-WIKTIONARY-LICENSE.txt", "./vocab-licenses/ORIGINAL-GRADED-EN.txt", "./vocab-licenses/PRINCETON-WORDNET-LICENSE.txt", "./vocab-licenses/QUALITY-AUDIT.json", "./vocab-licenses/README.txt", "./vocab-licenses/SOURCE-MANIFEST.json", "./ja-readings.js", "./campaign.js", "./share/index.html", "./share/share.js", "./study-desk.webp", "./vendor/wanakana-5.3.1.min.js", "./vendor/WanaKana-LICENSE.txt", "./fonts/SUIT-Variable.woff2", "./fonts/SUIT-OFL.txt", "./early-pictures.webp", "./word-pictures.webp", "./letter-bank.js", "./flash.js", "./picture-cards.js", "./trip-scenes.js", "./trip.js", "./corrections.js", "./trip.webp", "./graded-ko.js", "./graded-ref-ko.js", "./graded-en.js", "./graded-ref-en.js", "./graded-ja.js", "./graded-ref-ja.js", "./graded-practice.js", "./harvest.js", "./recall-ko.js", "./recall-en.js", "./recall-ja.js", "./scene-play.js", "./recall-play.js", "./graded-view.js"];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PATHS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('malssi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (new URL(event.request.url).pathname.startsWith('/api/')) return;
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const url = new URL(event.request.url);
    // Store the extra Korean recordings on first use, without delaying installation.
    if (url.pathname === '/young-bank.js') {
      const saved = await cache.match(event.request);
      if (saved) return saved;
      const response = await fetch(event.request);
      if (response.ok) {
        try { await cache.put(event.request, response.clone()); } catch { /* still play online */ }
      }
      return response;
    }
    if ((url.pathname.startsWith('/audio/') || url.pathname.startsWith('/jamo/')) && url.pathname.endsWith('.mp3')) {
      // Store the full clip once so replay and seeking work without the network.
      const key = url.href;
      let saved = await cache.match(key);
      if (!saved) {
        saved = await fetch(new Request(key, {credentials:'same-origin'}));
        if (saved.status !== 200) return saved;
        try { await cache.put(key, saved.clone()); } catch { /* play even if storage is full */ }
      }
      const range = event.request.headers.get('range');
      if (!range) return saved;
      const bytes = await saved.arrayBuffer(), size = bytes.byteLength;
      const match = /^bytes=([0-9]*)-([0-9]*)$/.exec(range);
      if (!match || !(match[1] || match[2])) return new Response(bytes,{headers:{'Content-Type':'audio/mpeg'}});
      const start=match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]));
      const end=match[1] && match[2] ? Math.min(size-1,Number(match[2])) : size-1;
      if (start>end || start>=size) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
      return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg',
        'Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+size}});
    }
    if (event.request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')) return await cache.match('./') || fetch(event.request);
    return await cache.match(event.request) || fetch(event.request);
  }));
});
