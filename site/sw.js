const CACHE = 'malssi-7eb4ceb9bcfa429b13';
const PATHS = ["./", "./privacy/index.html", "./install.js", "./recorder.js", "./dictation.js", "./reading-lab.js", "./conversation.js", "./english.js", "./japanese.js", "./words.js", "./word-deck.js", "./core-en.js", "./core-ja.js", "./korean.js", "./word-index.js", "./word-lexicon.js", "./word-memory.js", "./ipa-en.js", "./spelling.js", "./word-view.js", "./legacy.js", "./topik.js", "./account.js", "./foundations.js", "./recordings.js", "./letter-practice.js", "./ui.js", "./engine.js", "./offline.js", "./style.css", "./morning.webp", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./vocab-licenses/CC-BY-SA-3.0.txt", "./vocab-licenses/CMUdict.txt", "./vocab-licenses/GRADED-EN-AUDIT.json", "./vocab-licenses/GRADED-JA-LICENSE.txt", "./vocab-licenses/GRADED-JA-PROVENANCE.json", "./vocab-licenses/GRADED-REFERENCE.txt", "./vocab-licenses/JAPANESE-WORDNET-LICENSE.txt", "./vocab-licenses/JMDICT-KOREAN-GLOSSES.json", "./vocab-licenses/JMDICT-READINGS.txt", "./vocab-licenses/OMW-WIKTIONARY-LICENSE.txt", "./vocab-licenses/ORIGINAL-GRADED-EN.txt", "./vocab-licenses/PRINCETON-WORDNET-LICENSE.txt", "./vocab-licenses/QUALITY-AUDIT.json", "./vocab-licenses/README.txt", "./vocab-licenses/SOURCE-MANIFEST.json", "./ja-readings.js", "./campaign.js", "./share/index.html", "./share/share.js", "./study-desk.webp", "./vendor/wanakana-5.3.1.min.js", "./vendor/WanaKana-LICENSE.txt", "./fonts/SUIT-Variable.woff2", "./fonts/SUIT-OFL.txt", "./orchard.webp", "./vendor/ts-fsrs-6.0.1.js", "./vendor/ts-fsrs-LICENSE.txt", "./sign-posts.js", "./picnic.js", "./picnic.css", "./cafe.js", "./cafe.css", "./signs.js", "./signs.css", "./mini.js", "./mini.css", "./early-pictures.webp", "./word-pictures.webp", "./letter-bank.js", "./flash.js", "./picture-cards.js", "./trip-scenes.js", "./trip.js", "./corrections.js", "./trip.webp", "./graded-ko.js", "./graded-ref-ko.js", "./graded-en.js", "./graded-ref-en.js", "./graded-ja.js", "./graded-ref-ja.js", "./graded-practice.js", "./harvest.js", "./recall-ko.js", "./recall-en.js", "./recall-ja.js", "./scene-play.js", "./recall-play.js", "./graded-view.js", "./letter-sources.js", "./audio/foundation-ja.mp3"];
const INTEGRITY = ["sha256-yP1pkgY3HkNjjI3Qnf7k/xujrLWJ/TN1rzxy4muE+SQ=", "sha256-zPOfzOxkNdPgNHrrlXn+5Vowuyn1tlp7Vhhb/U+TUHc=", "sha256-o278gPP5nDyxqRbSEHFruu+yq/aiCR7eMrAzvFQ1IPc=", "sha256-CN1fbWTdP3n3cFf8qqP7I+jwRiutfLs0pxhr8kQKzfE=", "sha256-ezERZKB3uLkiIZMTk9njeJZy+KYemxJfArBwV8/Vib4=", "sha256-+rxJW7z3E2PWDHRbIK4xt74B9i9N5yUuKZAodZ5yJHs=", "sha256-rgKeR8vO/wLVz0ZrmRmGuwTL7nr8jYhPYVQ3kCzxuJ8=", "sha256-El8sx8r2QzYaq3BmXnwEMa2LJh6LkfopmqtOadwjYv8=", "sha256-Lak/nNj+sM+exiuN6yneiC3rfZo0+xAEumM1PtufjEw=", "sha256-RxtxxdRuq99trQSAcEUGE8p+8uWgP2OG2SFosUl074Q=", "sha256-xZ2hbxf+BL2HcNgFo0h9vns6iQ9rUq3HjzD6Iug9PQ0=", "sha256-UVWQIgOxYe/fiXZ4BuENetQTeBOCidNS/a4qnfwqd7w=", "sha256-7DJdGhK0kl7N8EQPZJIHkE0q6ItyphKWqxy3sg8PaLM=", "sha256-lEANxrTNesx44Og6oGuxNqtnzhFec6dzUfvY7afdeYg=", "sha256-b+QJM1lRkzpOFYt+wRRzNm2brIPget7UYuMOvyvfqaI=", "sha256-Yrnr41iKyEItjkyr8aC3611U8twWj9LN2tgnfhUwHV4=", "sha256-83zYAgAUEBDdi6U5gnWxyImiUNAxWRL+XlWJmvc2lKw=", "sha256-9qTrcEApHJthQtI8RYHEAzTQLOSRNtvq3Di6uhbgWK8=", "sha256-KbuJc4PISypxWo9kUwQdxBx/VRRANvEjn1L5BuGhb/k=", "sha256-orkw4Idg6VLm0okbB4+FhbYqKDpCzwOuCD3y+5NOTjU=", "sha256-TbPcS4N2EE4iKCIv4dgwLPitWr3KM+RaYAW5VrUIxvQ=", "sha256-ss8lGuW+oL5mDoLgQHjTthhotLpyHojy52y4VPQgdB8=", "sha256-/oygQE6LC6dxo4N0irhhH3CoYgNHfYWlkFM+xycRzDs=", "sha256-I5WX1vE+qWsCqfiboU4XwEajWeakftbuNB8L4nAIwaQ=", "sha256-jtQhg4F/0UOgEZLsJkzriasaeb9jSCKXZYzhUbQ0r6o=", "sha256-nfHdGBP8EdP/nlbrjYJJYEV6zBYcLQkgIk4FVKDhl4E=", "sha256-Tp5/HQmq7H9cRh3FohVg7t8NYvSzIngvXiCrcH9+KnI=", "sha256-3VyKqiOz7w9L4RzYNxFfMwAquoW4d+vgwG4HYrRTnL0=", "sha256-An2WA67gucKz6g38066tEBPA+8MSDNs37D1qcll7gcI=", "sha256-VIGC4x2/TCGVJFvl/VBLp+9SBbmIBXMco3b08F6u8vY=", "sha256-DfMqXY8HjBxCtcsGBokufP2T4mouV8CnDvzfRgo8un0=", "sha256-oP3PT3GyKGmbQd9QoBsnsoYX3ufZ18o9HBhqgWe/e94=", "sha256-m6UUqOvgmX/Fy7/3TcuZzDe+OHSDEd/FX1IpogDyV+Y=", "sha256-Jx2cRbF7lg37g9Ka//dUAcOsOTUUAQhPcG/9iSins0I=", "sha256-P5QbO4nPe4Nwzrg8x20hINRxtYc12MpgI4p1GkjX9y8=", "sha256-vUzo5EFwpfn0gTEMqFxR3jxPhRpl5nm0DmA7FDvTVCo=", "sha256-vq1RfS1XlLS/xRWFInjawKQO3zWcV5knVZC8QC1q3Qk=", "sha256-yCme0SJ8oc4mFkMbkIbAh+Ppuie3FvJJ0uhgIusa3O8=", "sha256-6mMjQmggrgTqYRMRPgydEFXytYW0kVYACiJAI+CGNoI=", "sha256-XdMkU15tYEL+9vSUui4TsdKqdxJ7scnIe50iR09c9SQ=", "sha256-pL4yqDrQoc/5oxwjqqEHviDrhD2Xxoov9y4Q/1rBfO4=", "sha256-ufCB00IpIv69EtX4Y88bTFHvGY68MmC0pZsfvfE86SA=", "sha256-rqhwM+iDDeBqh8868XfoSdr1T3cZuKJJrsbyzkhvFyc=", "sha256-5Ud+gEbm/f01IrpsL8kcqFyGyAkQeyLf6oWhy+6q1BY=", "sha256-zqHm4Ep35oPCglzvZsmilC98EbLPtX1q/QRx0qbiyaA=", "sha256-h5QiUhVR8ZM823WlbInaEf/OLIAMlDEFLXtmIHtcLGg=", "sha256-4UFJsqkxMyXbynEJT9tI4Y5EvHSTaFVQYPeDhKOE7wY=", "sha256-GX8BsAHEiDI5ni4q8yWiwB2dfJwkMbDO8HDefAInLhk=", "sha256-8sFhWZPni40KxzdSTZvJBuHarG/MlmVDcwU3AE2gfG4=", "sha256-mU0txzd102glKBOd+jK2PQW9MrrVqZzwCZVLyWK1a1E=", "sha256-ZXt3mYzpGFHguA/WOSFbRofdVihrYnbSgFzVCzRRSnA=", "sha256-qRrdVizrRitv4pRrXjoDbPZEOSqpTMDQ6CPGD1m2oZs=", "sha256-DG98RiaZWHTWnbj7acxq+HdP7AJgRMXX4GF4SwsFBzs=", "sha256-yKzQbEpZT2gXrDSaW1cDHjSlybRiKu+pRyNt3nKDX9c=", "sha256-eBl5MclycT+bEiCc+mq5TqLiDQBwbvMyf3739kt0v2M=", "sha256-orkQ5S5wUk0TlGt5NsGsy7hTFGH6+qohzB61CIqLht8=", "sha256-qolKIE1ab7riWdrGho01DL03OjkMruAxP5KUavdB3yM=", "sha256-MHRk5/V1QRrBaEnKED8ms1/gFGEc9Z82NkCzfCl5oGk=", "sha256-JkYgEMloH2iKg4RSYJRp3FCkCz/vgsw6bixbMdqnuSg=", "sha256-fa/pAF66c2EkLzgMJnrIJXCh2028c6VxAtn/Clrowyw=", "sha256-i4OnPdKJT/VT1t5hEwZLOtnfrT+DmDe2HzsYOIETHQE=", "sha256-qVSBtZSaTCvj26arVB6tgVz5JijOuv8DWd6y+j4rM7g=", "sha256-52slCtuXgdC87/XS27T7nZLiruHXQnmq7sgBauS0F6Y=", "sha256-ZJNfYWxAoXCktWShyfPAsIn6q+mhwypebXtVo15afLo=", "sha256-7jxSatJA55ykmFfh/orpVlhW3MikSQA9v8pDnsux4wM=", "sha256-LFDhjBOsWqLKrVl0JZ5TaRiSwvWHmFTyabMoDfM6KvA=", "sha256-uyB0/fc/knxMJZoyAVZfqxfcgm+8Ob+OxGcer8NadXk=", "sha256-vTJLT1DDLQ8eQSWavbiFwX+IacSM1Ag6EIeH/N4ir3c=", "sha256-Gn4Lcp9hcJTofqdTJhNo/j8gZ3CfzQuqhAL0dnJWMMg=", "sha256-iQ73jAAnMdi0rWlOXndf7VXE4f3RFsVhM3Gl9+LoGuk=", "sha256-YyX4VPui+FTMTmHe0A4RnaRSqhgnwlGibJqWZz6DjPc=", "sha256-omeQr1AsfCr4kCH8tVhLBCu6Feh4oR/aeIQ40dk4z3s=", "sha256-DtcWWNtz36936/Ozlod0/RzPp2f2Nnk5c+SlhzoOVMQ=", "sha256-PAmzSeP2Z0umR5CD7ryxVQkRzWItL1045SNE8fDDKjM=", "sha256-cMQbiylvMbtrpfFYgaK7CVHtVrX+WxxdfV9N/tAB04M=", "sha256-TMXH/QqZ2tZGIgakDkAtwDStlI/mHXQ4Ih6RPGWxyY8=", "sha256-jEGE5uA8LPhGd6ozYtsx61W6i41H0Wio/+3lFRP81nE=", "sha256-74zBJ3fW2qEtnTICb3UYi5rSjD6G7/j3s4oGluP/0Vs=", "sha256-fLG6ZZk/BiICJCh+nTQieXm6kMWWZ92XhJbXt/6yrMc=", "sha256-Tcu4JFyTLhHsKEHmyZu+om52r2AUN28wgmh7wyzJ5WI=", "sha256-FlqTlYQUCUyncR1GzFFyOLtGFf/vHA7KzSPUifYMzO0=", "sha256-nWEmOHmT3qt+XBX9EJdpPRzdDcZ+tQnhX/TLN1smEMw=", "sha256-cmxYyB2FDc9qEHn9W7fU3SutAw639tFIIP2VDG0/erU=", "sha256-EaTwLSCD02JtuPdCXzDDCSaS/w8IjCvJrVIGrMNTX9o=", "sha256-O+w8E4spmTECZHt4oeNU92izBkXCvI2YlKiop9G2NXc=", "sha256-UwSJxDAknGls6RfQ0P46s/Kb0qr9cDV3oK4ogtH394g=", "sha256-9bIpzjkHI0as3DUGvnivAqzkc2i+BNPswtze82K31ac=", "sha256-1zuZ3X6EXd5faWJ1Zlvpkn0/N7sTML5L7o1g+WdCMAo=", "sha256-cYq0IqPu9+0VSdS1Nu2XLLmANMTRpzi6Pc7t5d6bmVk=", "sha256-p3joMJxB54ZjyH97sJn41XCH7O8yhkAy5STfZPeCvI0=", "sha256-QR+UpRbAoqUXGkD5L9lwaTDEMMyYPGdz5Xgijeg4/xg=", "sha256-HIuxbRcb5uDIMUz6e7Rva6ijOE0ZyWebl9+SPKHXee8=", "sha256-Vg5wvLRKn6nKeBJQrZ6NSWWiDIu6M6OQ7boa3zrcIZI=", "sha256-QlDDPUEMihn64Z6DPsCAxi3v4twzg2BcagDj5I5gv5Q=", "sha256-6phQaMmd42iAKxF3UAHMl0MhPNh6Xr16cop7t93WKhs="];
const AUDIO = {"/young-bank.js": "sha256-W1IedQD+8s2nbu668QYyZjqpv0hgEnMCxcA6a1KxzOo=", "/audio/advanced-13d9f61d7a820bfc616df3dc.mp3": "sha256-VWa0XxgucJtPukj5fXkGl49Jvf1Oa/ikD8Nd2HvKda8=", "/audio/advanced-20e03de0cfcf1535442bc3d3.mp3": "sha256-+DjNdWFDIdRv6bDbuIrptYdjQPjtGi3npWfPaUBe2mw=", "/audio/advanced-40ebf8a29970395b882a91e1.mp3": "sha256-A0pTnDWmqaU/+KUGSWTRvIQHB+7hwWT5XPAY+ZDM2QY=", "/audio/advanced-476dfa898e6b76a7d6a471f7.mp3": "sha256-RORJ83O2RMQO/VG2qOUDyCjS6n6/JiGaY3ZFfV2Tvu8=", "/audio/advanced-4cd5b19f5e9381af4462ff50.mp3": "sha256-HphL1UuhxndOwCxZxoBlW3sxgfggJZSzSgNQxXUQDwI=", "/audio/advanced-a80f080693b7f70d21a4504a.mp3": "sha256-vg/2UaWHSJhSW73t0b/CKKLDTU3cf2suz4Y+f79OOHA=", "/audio/advanced-ae4ffd492bfb33c0b8b29890.mp3": "sha256-6UJLPjqrbWONfW7zP0O8dShJjBTMV/MXTVesIILKGaY=", "/audio/advanced-d238b9eddec8b9ec60544dc2.mp3": "sha256-8sWTjAn1S7nGVTYcAv3eaagnQFyCvoKXaNBhiGJMKc8=", "/audio/advanced-ee5b050534bd6fe05b0e0f41.mp3": "sha256-1JxtnRRJn3BPqeJKj8pTp7Px+Cn/jHyOSJgxHg8zSps=", "/audio/advanced-f0f6e5e49015f6f7bdc95a7e.mp3": "sha256-MwXm08DIaUngoMdfIrWMWXpMMWmHYB+lLx7lAeMcp4Y=", "/audio/archive.mp3": "sha256-t0icLcGaqPmJENIAvE6v+++Gh4Jkvy1VG5BFKn3m72Y=", "/audio/bakery.mp3": "sha256-W7ewH//PHUNrh7ZC00Lz5GKGOqB9ckT8ueiu8zGJMfA=", "/audio/bike.mp3": "sha256-qPWcs7vzOJ2Z8qoc6wqjO1En4dcSevc9gaojh41LY/E=", "/audio/cooking.mp3": "sha256-taTglrB8gVCbPaeEcPItu49IlCPYo/4a4oaq7HMjqJA=", "/audio/delivery.mp3": "sha256-VvUV25KwR+YbfxDWufOr4gP7hime7JHWa0s1HBH/ecc=", "/audio/exhibit.mp3": "sha256-zKHRXTBE3fC/5zO0RxgIRQaDhXm3gCJUBYs6YKq/AR0=", "/audio/field-notes.mp3": "sha256-x5Bhyxzzmvm57nf0rDwjibS35xYB1zoMYqAnWdKGD3c=", "/audio/foundation-en.mp3": "sha256-9SkJvsqlrvzrF5AOA7XVPw7bqQXF0xH8ZdjtxDL9OwE=", "/audio/foundation-ja.mp3": "sha256-6phQaMmd42iAKxF3UAHMl0MhPNh6Xr16cop7t93WKhs=", "/audio/korean-1.mp3": "sha256-0U6ocbIClmjBbBRldmNMFJMePegYxF+CByYHvAxb36k=", "/audio/korean-2.mp3": "sha256-9j7LFJylBdN83xRUwM39DlT0zzf1IgskYaVSUzT+aK0=", "/audio/korean-3.mp3": "sha256-l0TA0rAXejAW9FZ6JGyCxNa4zIFEtvlqi9OlQ+ZcmpU=", "/audio/korean-4.mp3": "sha256-QaLa4MyX4+27QiAtyAKtj7XDtFiRgX0xN7fwgzJzoA0=", "/audio/korean-5.mp3": "sha256-VY25W5IyaMDLqbz0gGETWezm9bVi2PdraxlCSLFHPUM=", "/audio/korean-6.mp3": "sha256-mNqD3GzIkQ0Oz43WxXM7TukpXCst9p13ms0DRRqKj5Y=", "/audio/locker.mp3": "sha256-6FPf+QoubARbc4vbDn2m2ySGV3WEfswpFLwTDH+LC5E=", "/audio/lost-bag.mp3": "sha256-syb9ZeCTwAj9kyHLRC4D53YcZCQgB6rkUw07NuJ5QjA=", "/audio/microscope.mp3": "sha256-U9ba7VkUpAGrERslUFw6eC+AqkVAkAKhLlWySPWoixs=", "/audio/printing.mp3": "sha256-2MyNRho91Uv/PlWPZSMM1glViAY13CzNlHc70EJlyMQ=", "/audio/survey.mp3": "sha256-zmYkFUb3cLbDwAdK1yo2wrNeZuXs00QLUW0bJ+keVgc=", "/audio/towels.mp3": "sha256-q9WBXk0LBP/tKfZtwLpF9yj0mW8F0HFkUoNJ5NISy4o="};
let letterClips;
async function cachedLetter(cache, url) {
  if (!letterClips) {
    const bank = await cache.match('./letter-bank.js');
    if (!bank) return null;
    const source = await bank.text();
    // Each generated assignment ends with a semicolon and a newline.
    // Parse its JSON object only. Never evaluate a cached script.
    function readClips(name) {
      const prefix = 'window.' + name + '=';
      const start = source.indexOf(prefix);
      if (start < 0) throw Error('Missing letter bank');
      return JSON.parse(source.slice(start + prefix.length, source.indexOf(';\n', start)));
    }
    letterClips = {ko:readClips('portableJamo'), en:readClips('alphabetClips'), ja:readClips('kanaClips'), slowKana:readClips('slowKanaClips')};
  }
  const path = decodeURIComponent(url.pathname), stem = path.split('/').pop().slice(0,-4);
  const kana = path.startsWith('/kana/') && /^(slow-)?(30[4-9][0-9a-f])$/.exec(stem);
  const clip = kana ? letterClips[kana[1] ? 'slowKana' : 'ja'][String.fromCharCode(parseInt(kana[2],16))] :
    path.startsWith('/jamo/') ? letterClips.ko[stem] :
    letterClips.en[stem.replace(/^letter-/, '') === 'greeting' ? 'Good morning.' : stem.replace(/^letter-/, '')];
  if (!clip) return null;
  const bytes = Uint8Array.from(atob(clip.slice(clip.indexOf(',')+1)), c => c.charCodeAt(0));
  return new Response(bytes, {headers:{'Content-Type':'audio/mpeg'}});
}
function requestFor(path,index) {
  // Revalidate files the lesson just downloaded. Keep a single atomic
  // addAll and verify every response, including HTTP cache hits.
  return new Request(path,{cache:'no-cache',priority:'low',integrity:INTEGRITY[index]});
}
// The previous worker may still own an open lesson. Switch only after
// all pages using that worker have closed.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PATHS.map(requestFor));
    // A mobile browser can suspend the worker as the last tab closes.
    // Copy known good recordings before the new version starts waiting.
    await carryForward(cache,false);
  })());
});

// An active worker can outlive its stored files. Check the exact keys
// before calling the library ready. Only a deliberate retry fetches gaps.
async function checkFiles(repair) {
  const cache = await caches.open(CACHE);
  await resumeAudio(cache);
  const keys = new Set((await cache.keys()).map(req => req.url));
  const missing = PATHS.map(requestFor).filter(req => !keys.has(req.url));
  if (!missing.length) return true;
  if (!repair) return false;
  await cache.addAll(missing);
  return true;
}
self.addEventListener('message', event => {
  const port=event.ports[0];
  if (!port || event.data?.type!=='check-study-files') return;
  event.waitUntil(checkFiles(event.data.repair===true).then(
    ok => port.postMessage(ok), () => port.postMessage(false)));
});

// Only reuse the optional audio a learner has already fetched, and only
// when the bytes match this release. No network or learner data is needed.
async function reuseAudio(from,to) {
  for (const req of await from.keys()) {
    const url = new URL(req.url);
    const expected = AUDIO[url.pathname];
    if (!expected || url.origin!==location.origin || url.search) continue;
    if (await to.match(req)) continue;
    const audio = await from.match(req);
    if (!audio || audio.status!==200) continue;
    const digest = await crypto.subtle.digest('SHA-256',await audio.clone().arrayBuffer());
    const hash = 'sha256-'+btoa(String.fromCharCode(...new Uint8Array(digest)));
    if (hash===expected) await to.put(req,audio);
  }
}
function activeAlone() {
  const reg = self.registration;
  return self.serviceWorker?.state==='activated' && reg.active===self.serviceWorker &&
    !reg.installing && !reg.waiting;
}
async function carryForward(current,retire,resuming=false) {
  for (const name of await caches.keys()) {
    // keys() is in creation order. A later cache might already belong
    // to a new installer. An older worker may never retire that cache.
    if (resuming && name===CACHE) return true;
    if (resuming && !activeAlone()) return false;
    if (name===CACHE || !name.startsWith('malssi-')) continue;
    try { await reuseAudio(await caches.open(name),current); }
    catch { /* Low space must not block access to the lessons. */ }
    if (resuming && !activeAlone()) return false;
    if (retire) await caches.delete(name);
  }
  return !resuming;
}
// If a browser suspended activation when the last window closed, a clip
// fetched while this version waited may still be in the previous cache.
let resumed;
function resumeAudio(current) {
  if (!activeAlone()) return;
  return resumed ||= carryForward(current,true,true).catch(()=>false).then(done=>{
    if (!done) resumed=undefined;
  });
}
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Include clips fetched while the previous lesson was finishing.
    await carryForward(await caches.open(CACHE),true);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (new URL(event.request.url).pathname.startsWith('/api/')) return;
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const url = new URL(event.request.url);
    // Store the extra Korean recordings on first use, without delaying installation.
    if (url.pathname === '/young-bank.js') {
      await resumeAudio(cache);
      const saved = await cache.match(event.request);
      if (saved) return saved;
      const response = await fetch(new Request(event.request,{integrity:AUDIO[url.pathname]}));
      if (response.ok) {
        try { await cache.put(event.request, response.clone()); } catch { /* still play online */ }
      }
      return response;
    }
    const letter = /^\/(?:jamo|alphabet|kana)\/[^/]+\.mp3$/.test(url.pathname);
    if (letter || (url.pathname.startsWith('/audio/') && url.pathname.endsWith('.mp3'))) {
      // Store the full clip once so replay and seeking work without the network.
      const key = url.href;
      if (AUDIO[url.pathname]) await resumeAudio(cache);
      let saved = await cache.match(key);
      if (!saved) {
        if (letter) {
          try { saved = await cachedLetter(cache, url); } catch { /* use the original clip online */ }
        }
        if (!saved) saved = await fetch(new Request(key, {credentials:'same-origin',integrity:AUDIO[url.pathname] || ''}));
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
