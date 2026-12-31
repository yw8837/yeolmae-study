"""Build the portable edition and a revisioned offline cache from site/."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import posixpath
from urllib.parse import unquote
from tempfile import NamedTemporaryFile
import re
from zipfile import ZipFile, ZIP_DEFLATED
from eleven_audio import build_bindings, recording_bindings_source
from build_postcard_audio import postcard_script, published_clips
from build_reading_audio import checked_readings, checked_sentences
from build_listening import sentence_script
from build_counter import counter_script
from build_card_audio import checked_pictures
import page_assets

root = Path(__file__).resolve().parents[1]
site = root / 'site'
assets = ['index.html','privacy/index.html','install.js','recorder.js','dictation.js','reading-lab.js','conversation.js','english.js','japanese.js','words.js','word-deck.js','core-en.js','core-ja.js','korean.js','word-index.js','word-lexicon.js','ja-answers.js','kana-input.js','word-memory.js','ipa-en.js','spelling.js','word-view.js','legacy.js','topik.js','account.js','foundations.js','recordings.js','letter-practice.js','ui.js','engine.js','offline.js','style.css','morning.webp','manifest.webmanifest','icon-192.png','icon-512.png']
assets += sorted(p.relative_to(site).as_posix() for p in (site/"vocab-licenses").glob("*") if p.is_file())
assets += ["ja-readings.js", "campaign.js", "share/index.html", "share/share.js", "study-share-v1.jpg", "study-share-v2.jpg", "study-desk.webp", "vendor/wanakana-5.3.1.min.js", "vendor/WanaKana-LICENSE.txt"]
illustrations = ["orchard.webp","travelers.webp","riddle-guide.webp","covers.webp","growth.webp","buddy.webp","postcards-1.webp","postcards-2.webp","postcards-3.webp",
                 "listen-life.webp","listen-work.webp","listen-city.webp","counter-day.webp","counter-rain.webp","counter-moon.webp",
                 "outfit-1.webp","outfit-2.webp"]
assets.extend(["fonts/SUIT-Variable.woff2", "fonts/SUIT-OFL.txt", "postcard-deck.js", "postcard-audio.js", *illustrations])
activities = ("picnic", "cafe", "signs", "mini", "postcards", "listening", "meaning", "counter", "wardrobe")
assets.extend(["listening-deck.js","listening-scenes.js","listening-pictures.js","counter-lines.js","letter-index.css","trip-guide.css"])
phrase_audio=sorted(p.relative_to(site).as_posix() for folder in ("listen","listen/parts","listen/looks","orders","picture-lines")
                    for p in (site/folder).glob("*.mp3"))
assets.extend(["vendor/ts-fsrs-6.0.1.js","vendor/ts-fsrs-LICENSE.txt"])
assets.extend(["word-round.js", "word-pictures.js", "course-sounds.js", "word-sounds.js", "word-journey.js", "word-round.css",
               "sound-pairs.js", "sound-guide.js", "sound-guide.css"])
# The worker, HTML and zip each need the same short clips. On removable
# storage a second or third open of thousands of files dominates build time.
word_voices={"voices/"+p.name:p.read_bytes() for p in sorted((site/"voices").glob("*.mp3"))}
voice_marker='/* EMBED_WORD_VOICES */'

assets.append("sign-posts.js")
assets.extend(f"{name}.{ext}" for name in activities for ext in ("js", "css"))
picture_atlases = ["early-pictures.webp", "word-pictures.webp"]
picture_atlases += sorted(p.name for p in site.glob("notebook-*.webp"))
assets += picture_atlases
assets.extend(["letter-bank.js","young-bank.js","flash.js","picture-cards.js","trip-scenes.js","trip.js","corrections.js","trip.webp"])
graded_data = [f"graded-{prefix}{lang}.js" for lang in ("ko","en","ja") for prefix in ("","ref-")]
assets.extend(graded_data + ["graded-practice.js","harvest.js","recall-ko.js","recall-en.js",
                            "recall-ja.js","scene-play.js","recall-play.js","graded-view.js"])

assets.extend(page_assets.GROUPS)
jamo = sorted((site/"jamo").glob("*.mp3"))
if len(jamo)!=42:
    raise SystemExit("Expected 40 Korean letter names and 2 syllable clips")
assets.extend("jamo/"+path.name for path in jamo)
kana_chars = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん"
kana = {char:site/"kana"/f"{ord(char):x}.mp3" for char in kana_chars}
slow_kana = {char:path.with_name("slow-"+path.name) for char,path in kana.items()}
if set((site/"kana").glob("*.mp3")) != set(kana.values()) | set(slow_kana.values()):
    raise SystemExit("Expected one regular and one slower clip per basic kana")
for bank in (kana,slow_kana):
    assets.extend("kana/"+p.name for p in bank.values())
alphabet = sorted((root/"tools/data/alphabet").glob("*.mp3"))
assets.extend("alphabet/"+path.name for path in alphabet)
assets.append("letter-sources.js")
def uri(path, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode()
def course_sounds():
    # Build small sparse arrays. Position is the clip number, so no filename
    # ever needs to be constructed from a learner's answer or a query string.
    clips=json.loads((root/"tools/data/course-voices.json").read_text(encoding="utf8"))["clips"]
    groups={}
    for key,row in sorted(clips.items()):
        match=re.fullmatch(r"core-((en|ja|ko)[0-9])-([0-9]{3})",key)
        if not match or row["lang"]!=match[2] or not row["spoken"]:
            raise SystemExit("Invalid course recording "+key)
        group=groups.setdefault(match[1],[])
        group.extend([None]*(int(match[3])-len(group)))
        group.append([row["spoken"],row["ipa"]] if row["lang"]=="en" else row["spoken"])
    pictures,riddles=checked_pictures(word_voices)
    return ("// Generated by tools/build.py from the checked recordings.\n"
            "window.StudyCourseSounds="+json.dumps(groups,ensure_ascii=False,separators=(",",":"))+";\n"
            "window.StudyPictureSounds="+json.dumps(pictures,ensure_ascii=False,separators=(",",":"))+";\n"
            "window.StudyPictureRiddles="+json.dumps(riddles,ensure_ascii=False,separators=(",",":"))+";\n"
            "window.StudyReadingSounds="+json.dumps(checked_readings(word_voices),ensure_ascii=False,separators=(",",":"))+";\n"
            "window.StudyReadingScenes="+json.dumps(checked_sentences(word_voices),ensure_ascii=False,separators=(",",":"))+";\n")

def letter_bank():
    en={}
    for path in sorted((root/'tools/data/alphabet').glob('*.mp3')):
        label=path.stem.removeprefix('letter-')
        en['Good morning.' if label=='greeting' else label]=uri(path,'audio/mpeg')
    assert len(en)==55
    ko={p.stem:uri(p,'audio/mpeg') for p in jamo}
    # Embed short clips so playing a letter never waits for a network/range request.
    return ("// Generated by tools/build.py. Supertonic 3 F1. One label per clip.\n"
            "window.portableJamo="+json.dumps(ko,indent=1)+";\n"
            "window.alphabetClips="+json.dumps(en,indent=1)+";\n"
            "window.kanaClips="+json.dumps({k:uri(p,'audio/mpeg') for k,p in kana.items()},indent=1)+";\n"
            "window.slowKanaClips="+json.dumps({k:uri(p,'audio/mpeg') for k,p in slow_kana.items()},indent=1)+";\n")

def letter_sources():
    # Hosted pages fetch only the chosen original clip; portable pages keep the bank.
    en = {("Good morning." if p.stem.removeprefix("letter-") == "greeting" else p.stem.removeprefix("letter-")):
          "./alphabet/"+p.name for p in alphabet}
    ko = {p.stem:"./jamo/"+p.name for p in jamo}
    ja = {label:"./kana/"+p.name for label,p in kana.items()}
    slow = {label:"./kana/"+p.name for label,p in slow_kana.items()}
    return ("// Generated by tools/build.py. Original per-label recordings.\n"
            "window.letterSources="+json.dumps({"ko":ko,"en":en,"ja":ja,"slowKana":slow},ensure_ascii=False)+";\n")

# Keep the hand-edited catalog intact and only replace its generated tail.
# The portable edition already includes the full library, so omit that tail.
STARTER_MARKER = "// First Korean round audio generated by tools/build.py.\n"
def korean_catalog():
    source=(site/"graded-ko.js").read_text(encoding="utf8")
    catalog,marker,tail=source.partition(STARTER_MARKER)
    if marker and not re.fullmatch(r"window\.youngStarterClips=\{[^\n]*\};\n?",tail):
        raise SystemExit("Unexpected content after Korean audio marker")
    return catalog

def listening_pictures():
    # A new learner can enter listening before the Korean course is loaded.
    # Copy just the 15 shared drawings without pulling in the audio bank.
    source=(site/"listening-pictures.js").read_text(encoding="utf8")
    marker="  // Shared pictures generated from graded-ko.js by tools/build.py.\n"
    before,found,rest=source.partition(marker)
    _,end,after=rest.partition("  const ink=")
    if not found or not end or marker in rest:
        raise SystemExit("Missing or ambiguous picture block")
    shared={"손을":"손","발을":"발","얼굴을":"얼굴","신발을":"신발","양말을":"양말","장갑을":"장갑",
            "미끄럼틀을":"미끄럼틀","공을":"공","자전거를":"자전거","의자에":"의자",
            "밥을":"밥","빵을":"빵","물을":"물","우유를":"우유","주스를":"주스"}
    bank=korean_catalog().partition('window.youngPictures=Object.freeze({')[2]
    art={}
    for term,word in shared.items():
        matches=re.findall(r"^  "+re.escape(word)+r":'([^'\\\n]+)'",bank,re.M)
        if len(matches)!=1:
            raise SystemExit("Missing or ambiguous starter art for "+term)
        art[term]=matches[0]
    block=json.dumps(art,ensure_ascii=False,indent=2).replace("\n","\n  ")
    return before+marker+"  const common="+block+";\n"+end+after

def korean_with_audio():
    catalog=korean_catalog()
    # The first three rows are the first round for a new learner.
    level=re.search(r"const levels\s*=\s*\[\s*`([^`]+)`",catalog)
    terms=level[1].strip().splitlines()[:3] if level else []
    if len(terms)!=3 or any("|" not in row for row in terms):
        raise SystemExit("Missing first Korean picture words")
    words=[row.split("|",1)[0] for row in terms]
    labels=dict.fromkeys(label for word in words for label in (word,*word))
    clips={label:uri(root/"tools/data/young-audio"/(label+".mp3"),"audio/mpeg") for label in labels}
    return catalog+STARTER_MARKER+"window.youngStarterClips="+json.dumps(clips,ensure_ascii=False)+";\n"

def young_bank():
    clips={p.stem:uri(p,'audio/mpeg') for p in sorted((root/'tools/data/young-audio').glob('*.mp3'))}
    if len(clips)!=212:
        raise SystemExit("Expected 212 distinct Korean word and syllable recordings")
    return ("// Generated by tools/build.py. Supertonic 3 F1. One Korean word or syllable per clip.\n"
            "window.youngClips="+json.dumps(clips,ensure_ascii=False,indent=1)+";\n")

def dictionary_index():
    # Validation, saved counts and exposure tracking need exact IDs and spellings
    # even before someone opens the definitions. Preserve the source notices.
    raw=(site/"word-lexicon.js").read_bytes()
    source=raw.decode("utf8")
    notices="\n".join(line.rstrip() for line in source[:source.index("(() => {")].split("\n"))
    rows=json.loads(re.search(r"^const rows = (.*);$",source,re.M)[1])
    names={key:term for key,lang,term,*_ in rows if key.startswith("lex-"+lang+"-")}
    if not names or len(names)!=len(rows):
        raise SystemExit("Inconsistent dictionary keys")
    integrity="sha256-"+base64.b64encode(hashlib.sha256(raw).digest()).decode("ascii")
    return (notices+"// Generated by tools/build.py. Only IDs and terms are needed at startup.\n"
            "window.MALSSI_WORD_INDEX=Object.freeze("+json.dumps(names,ensure_ascii=False,separators=(",",":"))+");\n"
            "window.MALSSI_WORD_INTEGRITY="+json.dumps(integrity)+";\n")

def hosted_pictures():
    """Offer the exact picture audio via HTTP for media-only browsers."""
    sources = {}

    def bind(lang, label, source):
        slug = "-".join(f"{ord(c):x}" for c in label)
        if not slug or lang not in ("ko", "en", "ja"):
            raise ValueError("Invalid picture audio key")
        name = f"picture-audio/{lang}-{slug}.mp3"
        if name in sources:
            raise ValueError(f"Duplicate picture clip: {name}")
        sources[name] = source

    for path in sorted((root / "tools/data/young-audio").glob("*.mp3")):
        bind("ko", path.stem, path)
    for key, row in published_clips().items():
        if row["kind"] == "generated":
            lang, label = key.split("|", 1)
            bind(lang, label, root / row["path"])
    return sources

def outputs(site_only=False):
    # Cache the bank once, then serve its individual original clips from the worker.
    # Avoid individual install requests and main-thread parsing of the bank.
    # The short page bundles already contain these individual sources.
    precache = [n for n in assets if n not in page_assets.SOURCES
                and not n.startswith(("jamo/", "alphabet/", "kana/"))
                and n not in ("study-share-v1.jpg", "study-share-v2.jpg", "young-bank.js")]
    # The three introductory words must work before a learner visits the vocabulary deck.
    precache.extend(["audio/foundation-ja.mp3", "voices/core-ja0-233.mp3",
                     "voices/core-ja0-280.mp3", "voices/core-ja0-155.mp3"])
    def checksum(name):
        data=word_voices[name] if name in word_voices else (site/name).read_bytes()
        digest=hashlib.sha256(data).digest()
        return "sha256-"+base64.b64encode(digest).decode("ascii")
    audio=['young-bank.js']+sorted('audio/'+p.name for p in (site/'audio').glob('*.mp3'))
    audio.extend(word_voices)
    audio.extend(phrase_audio)
    audio.extend(picture_audio)
    worker = """const CACHE = 'malssi-@REV@';
const PATHS = @ASSETS@;
const INTEGRITY = @INTEGRITY@;
const AUDIO = @AUDIO@;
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
      return JSON.parse(source.slice(start + prefix.length, source.indexOf(';\\n', start)));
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
    const letter = /^\\/(?:jamo|alphabet|kana)\\/[^/]+\\.mp3$/.test(url.pathname);
    if (letter || (url.pathname.startsWith('/audio/') && url.pathname.endsWith('.mp3')) ||
        (/^\\/(?:voices|listen|orders|picture-audio|picture-lines)\\/.+\\.mp3$/.test(url.pathname) && AUDIO[url.pathname])) {
      // Store the full clip once so replay and seeking work without the network.
      const retry = url.search === '?playback=retry';
      const key = retry ? url.origin+url.pathname : url.href;
      if (AUDIO[url.pathname]) await resumeAudio(cache);
      let saved = await cache.match(key);
      if (!saved) {
        if (letter) {
          try { saved = await cachedLetter(cache, url); } catch { /* use the original clip online */ }
        }
        // A stalled media request can hold the HTTP cache entry. A recovery
        // fetch may bypass that lock, but must still pass the same integrity check.
        if (!saved) saved = await fetch(new Request(key, {
          credentials:'same-origin',integrity:AUDIO[url.pathname] || '',
          cache:(retry || event.request.cache==='no-store') ? 'no-store' : 'default'
        }));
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
""".replace('@ASSETS@',json.dumps(['./' if n == 'index.html' else './'+n for n in precache]))
    worker = worker.replace('@INTEGRITY@',json.dumps([checksum(n) for n in precache]))
    worker = worker.replace('@AUDIO@',json.dumps({'/'+n:checksum(n) for n in audio}))
    # Keep the cache identity byte-for-byte stable without joining the full
    # site and all the audio in memory on the editor's machine.
    revision = hashlib.sha256(worker.encode())
    revision.update((site / '_headers').read_bytes())
    for name in assets:
        revision.update((site / name).read_bytes())
    for mp3 in sorted((site / 'audio').glob('*.mp3')):
        revision.update(mp3.read_bytes())
    version = revision.hexdigest()[:18]
    worker = worker.replace('@REV@',version)
    if site_only:
        return {site/'sw.js':worker}
    html=page_assets.unpack((site/'index.html').read_text(encoding='utf-8-sig'))
    html=re.sub(r'  <link rel="manifest"[^>]+>\n','',html)
    html=html.replace('href="icon-192.png"', 'href="'+uri(site/'icon-192.png','image/png')+'"')
    for name in ("style", *activities, "word-round", "sound-guide", "letter-index", "trip-guide"):
        html=html.replace(f'<link rel="stylesheet" href="{name}.css">','<style>\n'+(site/f'{name}.css').read_text(encoding='utf-8-sig')+'\n</style>')
    # Keep the variable font and its OFL together in the single-file edition.
    font_license=(site/'fonts/SUIT-OFL.txt').read_text(encoding='utf8')
    html=html.replace('fonts/SUIT-Variable.woff2',uri(site/'fonts/SUIT-Variable.woff2','font/woff2'))
    html=html.replace('@font-face{font-family:SUIT;', '/* '+font_license+' */\n@font-face{font-family:SUIT;')
    def inline(match):
        # The single-file edition already carries every definition.
        name="word-lexicon.js" if match[1]=="word-index.js" else match[1]
        source=(site/name).read_text(encoding='utf-8-sig')
        if match[1] == "letter-sources.js":
            source = (site/"letter-bank.js").read_text(encoding="utf8")
        if match[1] == "graded-practice.js":
            source = "\n".join(korean_catalog() if name=="graded-ko.js" else (site/name).read_text(encoding="utf8")
                               for name in graded_data + ["young-bank.js"]) + "\n" + source
        if match[1] == "listening-scenes.js":
            media={Path(n).stem:uri(site/n,"audio/mpeg") for n in phrase_audio}
            source="window.portablePhraseSounds="+json.dumps(media)+";\n"+source
        prefix = ""
        if match[1] == "word-sounds.js":
            prefix = '<script>window.portableWordSounds={};</script>\n' + voice_marker
        if match[1] == "ui.js":
            notice = (site/"vocab-licenses/JMDICT-READINGS.txt").read_text(encoding="utf-8")
            source = "window.portableReadingNotice = " + json.dumps(notice) + ";\n" + source
        if match[1] == "vendor/wanakana-5.3.1.min.js":
            source = "/*\n" + (site/"vendor/WanaKana-LICENSE.txt").read_text(encoding="utf-8") + "\n*/\n" + source
        if match[1] == "vendor/ts-fsrs-6.0.1.js":
            source = "/*\n" + (site/"vendor/ts-fsrs-LICENSE.txt").read_text(encoding="utf-8") + "\n*/\n" + source
        return prefix+'<script>\n'+source.replace('</script','<\\/script')+'\n</script>'
    html=re.sub(r'<script src="([^"]+)"></script>',inline,html)
    media={p.stem:uri(p,'audio/mpeg') for p in (site/'audio').glob('*.mp3')}
    html=html.replace('<body>','<body><script>window.portableAudio='+json.dumps(media)+'</script>')
    html=html.replace('morning.webp',uri(site/'morning.webp','image/webp'))
    html=html.replace('src="icon-192.png"','src="'+uri(site/'icon-192.png','image/png')+'"')
    for art in illustrations:
        html=html.replace(art,uri(site/art,'image/webp'))
    html=html.replace('trip.webp',uri(site/'trip.webp','image/webp'))
    for atlas in picture_atlases:
        html=html.replace(atlas,uri(site/atlas,'image/webp'))
    if html.count(voice_marker)!=1:
        raise SystemExit("Missing or ambiguous word voice insertion point")
    return {site/'sw.js':worker,root/'열매스터디.html':html}
parser=argparse.ArgumentParser()
parser.add_argument('--check',action='store_true')
parser.add_argument('--site-only',action='store_true',
                    help='Prepare just the hosted site for local preview. Omit for the portable HTML and release ZIP.')
parser.add_argument('--hide-paid-audio-attribution',action='store_true',
                    help='Confirm your ElevenLabs agreement permits omission; applies only to matched paid-generation evidence.')
args=parser.parse_args()
picture_audio = hosted_pictures()
unknown = {p.relative_to(site).as_posix() for p in (site/"picture-audio").glob("*.mp3")} - picture_audio.keys()
if unknown:
    raise SystemExit("unbound picture clips: " + ", ".join(sorted(unknown)))
hosted_audio = {"alphabet/" + p.name: p for p in alphabet}
hosted_audio.update(picture_audio)
for name, path in hosted_audio.items():
    target = site / name
    data = path.read_bytes()
    if target.exists() and target.read_bytes() == data:
        continue
    if args.check:
        raise SystemExit("stale: " + name)
    target.parent.mkdir(exist_ok=True)
    target.write_bytes(data)
for name,generate in (('letter-bank.js',letter_bank),('letter-sources.js',letter_sources),('young-bank.js',young_bank),
                      ('graded-ko.js',korean_with_audio),('word-index.js',dictionary_index),('course-sounds.js',course_sounds),
                      ('postcard-audio.js',postcard_script),('listening-scenes.js',sentence_script),
                      ('listening-pictures.js',listening_pictures),('counter-lines.js',counter_script)):
    bank=site/name
    expected=generate()
    if args.check:
        if not bank.exists() or bank.read_text(encoding='utf8')!=expected:
            raise SystemExit('stale: '+name)
    elif not bank.exists() or bank.read_text(encoding='utf8')!=expected:
        bank.write_text(expected,encoding='utf8',newline='\n')
recordings=site/'recordings.js'
current_recordings=recordings.read_text(encoding='utf-8-sig')
bound_recordings=recording_bindings_source(current_recordings,build_bindings(root,hide_paid_attribution=args.hide_paid_audio_attribution))
if args.check:
    if current_recordings!=bound_recordings: raise SystemExit('stale: recordings.js advanced audio bindings')
elif current_recordings!=bound_recordings:
    recordings.write_text(bound_recordings,encoding='utf8',newline='\n')
# Group regenerated audio and dictionary data only after all bindings are final.
page_assets.prepare(site, assets, args.check)
# Keep the second copy of the portable edition out of memory during
# comparison. Bound the encoding buffer as well, before the atomic replace.
def text_blocks(value):
    size=64*1024
    # Keep the large ASCII audio bank out of the Unicode HTML string.
    # Small independent scripts let the parser release each large text node
    # immediately. This affects the self-contained file only.
    before,marker,after=value.partition(voice_marker)
    for start in range(0,len(before),size):
        yield before[start:start+size]
    if not marker:
        return
    for i,(name,data) in enumerate(word_voices.items()):
        if i%96==0:
            yield "<script>Object.assign(window.portableWordSounds,{"
        key=json.dumps(Path(name).stem)
        yield (", " if i%96 else "")+key+': "data:audio/mpeg;base64,'+base64.b64encode(data).decode("ascii")+'"'
        if (i+1)%96==0 or i+1==len(word_voices):
            yield "});document.currentScript?.remove();</script>\n"
    for start in range(0,len(after),size):
        yield after[start:start+size]

def matches_text(path,value):
    if not path.exists(): return False
    with path.open(encoding='utf-8-sig') as source:
        return all(source.read(len(block))==block for block in text_blocks(value)) and not source.read(1)

for path,value in outputs(args.site_only).items():
    if matches_text(path,value): continue
    if args.check: raise SystemExit('stale: '+path.name)
    # Never reuse an incomplete file left open by an interrupted build.
    with NamedTemporaryFile(mode='w',encoding='utf8',newline='\n',dir=path.parent,
                            prefix=path.name+'.',suffix='.tmp',delete=False) as target:
        pending=Path(target.name)
        target.writelines(text_blocks(value))
    pending.replace(path)
if args.site_only:
    print('SITE_ONLY_OK', 'checked' if args.check else 'built', 'site/ (no portable HTML or ZIP)')
    raise SystemExit(0)
archive=root/'열매스터디-배포.zip'
package_files=['site/'+n for n in assets+['sw.js','_headers','_redirects']]+['wrangler.jsonc','README.md','docs/사용법.md','docs/배포.md','docs/학습설계.md','docs/이용권과첫학습.md']
# Ship the reproducible sources and checks (including tests/young-audio.py) alongside the deployable site.
package_files += [path.relative_to(root).as_posix() for folder in ('tools','tests')
                  for path in sorted((root/folder).iterdir()) if path.suffix in ('.py','.cjs','.mjs','.js','.capnp')]
package_files += sorted(p.relative_to(root).as_posix() for folder in ('migrations','server') for p in (root/folder).glob('*') if p.is_file())
package_files += sorted(p.relative_to(root).as_posix() for p in (root/'tools/data').glob('graded-*') if p.is_file())
package_files += sorted(p.relative_to(root).as_posix() for p in (root/'tools').glob('graded_*.tsv') if p.is_file())
package_files += ['docs/검증결과.md','docs/개발기록.md','docs/첫사용자-모집.md','docs/단어학습-근거와측정.md','docs/사용자리뷰-불편사항.md','docs/듀오링고-실사용검토.md'] + sorted(p.relative_to(root).as_posix() for p in (site/'audio').glob('*.mp3'))
package_files.extend("site/"+name for name in word_voices)
package_files.extend("site/"+name for name in phrase_audio)
package_files.extend("site/"+name for name in picture_audio)
package_files.extend("tools/data/listening-"+name+".json" for name in ("ko","en","ja","voices","writing","parts","parts-audio"))
package_files.extend("tools/data/"+prefix+lang+".json" for prefix in ("meaning-","meaning-more-","meaning-shift-")
                     for lang in ("ko","en","ja"))
package_files.extend(["tools/data/reading-sentences.json","tools/data/reading-voices.json"])
package_files.extend(["tools/data/word-voices.json","tools/data/course-voices.json","docs/단어장-설계조사.md"])
package_files.extend(["tools/data/postcard-voices.json","tools/data/card-voices.json","tools/data/wardrobe-voices.json"])
package_files.extend(["tools/data/counter-lines.json","tools/data/counter-voices.json"])
postcard_files=json.loads((root/"tools/data/postcard-voices.json").read_text("utf8"))["clips"]
package_files.extend(sorted({clip["path"] for clip in postcard_files.values() if clip["kind"]=="generated"}))
for pattern in ("voca-*.png","gallery-*.png"):
    package_files.extend(sorted(p.relative_to(root).as_posix() for p in (root/"docs/ui-qa").glob(pattern)))
package_files.extend("tools/android-check/"+name for name in ("AndroidManifest.xml","Checks.java","Probe.java","build.py","observe.js","README.md"))
package_files.extend(sorted(p.relative_to(root).as_posix() for p in (root/"docs").glob("vocab-*.md")))
package_files.extend(sorted(p.relative_to(root).as_posix() for p in (root/'tools/data/alphabet').glob('*.mp3')))
package_files.extend(sorted(p.relative_to(root).as_posix() for p in (root/'tools/data/young-audio').glob('*.mp3')))
package_files.extend(['docs/수업-점검.md','docs/소리빙고.pdf','tools/promo/bingo.py','tools/share-card.html'])
package_files.extend(['docs/디자인참고-학습화면.md','docs/ui-qa/word-ja-390.png','docs/ui-qa/ask-ja-390.png','docs/ui-qa/word-ko-320.png','docs/ui-qa/apple-ko.mp3'])
package_files.extend('docs/ui-qa/'+name+'-390.png' for name in ('lobby','flash','basics','return','ko-finish','word-ko','split-ko'))
package_files.extend('docs/ui-qa/'+name+'.png' for name in ('lobby-320','lobby-360-dark','lobby-1280','account-360','preferences-360','correction-phone','picture-390'))
package_files.extend('docs/ui-qa/harvest-'+lang+'.png' for lang in ('ko','en','ja'))
package_files.extend('docs/ui-qa/letters-'+name+'.png' for name in (
    'ko-intro','en-intro','en-prompt','en-help','ja-intro','ja-prompt','en-completed','en-return','en-group','ko-return','ja-return'))
package_files.extend('docs/ui-qa/temporary-'+name+'.png' for name in ('front-320','back-320','wide-568','settings-320'))
package_files.extend('docs/ui-qa/offline-'+name+'-320.png' for name in ('failed','previous','waiting','ready','playing'))
package_files.extend('docs/ui-qa/cards-'+name+'-320.png' for name in ('n1','back','example','finish','three','two','new-day','c2'))
package_files.append('docs/ui-qa/cards-wide-568.png')
package_files.extend('docs/ui-qa/starter-'+name+'.png' for name in (
    'ko-first-320','ko-answer-320','ko-side-568','ko-done-320','en-first-320','ja-first-320','ja-reading-320','ja-answer-320'))
package_files.extend('docs/ui-qa/young-'+name+'.png' for name in (
    'banana','match','miss','redo-help','redo-ok','recall','recall-done','harvest','bag','picnic','receipt',
    'finished','second','third','done','listen','catalogue','before-recall','draft-recall','before-banana','before-second','dark'))
package_files.extend('docs/ui-qa/cues-'+name+'-320.png' for name in ('start','match','retry','picnic','receipt'))
package_files.extend('docs/ui-qa/young-audio-'+when+'-320.png' for when in ('before','after'))
package_files.extend('docs/ui-qa/'+name+'-320.png' for name in (
    'quiet-teach','account-before-confirm','account-uncertain-save','account-uncertain-logout','account-checked-logout'))
package_files.extend('docs/ui-qa/quiet-'+name+'-320.png' for name in ('listen','match','feedback','finish'))
package_files.extend('docs/ui-qa/signs-'+name+'.png' for name in ('n5-explain','n5-quiz','n5-arrival','n5-recall','n1-390','n5-resume','n5-miss-resume','n5-helped','n5-bookshop','n5-other'))
package_files.extend('docs/ui-qa/notebook-'+name+'-320.png' for name in (
    'before-words','en-question','en-unknown','ja-question','ja-unknown','ko-teach','ko-choice','en-error'))
package_files.extend(['docs/ui-qa/feedback-young-320.png','docs/ui-qa/feedback-kana-compact.png'])
package_files.extend('docs/ui-qa/feedback-'+name+'.png' for name in (
    'input-short','optional-short','redo-miss-320','redo-left-320','redo-done-320','redo-list-320',
    'before-miss','before-all','before-return','before-key'))
package_files.extend('docs/ui-qa/recall-'+name+'.png' for name in (
    'before-en-390','result-ja-320','list-ja-360','practice-ja-360','practice-en-390',
    'review-320','practice-done-320','practice-short','return-ja-320','next-ja-320','next-en-320'))
package_files.extend('docs/ui-qa/cafe-'+name+'.png' for name in ('done','offer','prompt','check','one','both'))
package_files.extend('docs/ui-qa/mini-'+name+'.png' for name in ('home-320','picnic-320','reward-320','order-320','offer-390'))
package_files.extend('docs/ui-qa/recall-'+name+'.png' for name in ('ja-start','ja','ko'))
package_files.extend('docs/ui-qa/scene-'+name+'.png' for name in ('ja4-ask','ja4-win','ko0-ask','ko0-win','en0-ask'))
package_files.extend('docs/ui-qa/'+name+'-360.png' for name in ('review-home','review-done','finish-ko','feedback-kana'))
package_files.extend('docs/ui-qa/feedback-'+name+'.png' for name in ('ask-320','result-320','kana-320','scene-320','explain-360','result-360','choice-360','optional-360','ja-win-320','en-win-320','c2-win-320','c2-result-320','mixed-320','mixed-open-320','dictionary-320','due-360'))
package_files.extend('docs/ui-qa/followup-'+name+'.png' for name in (
    'result-320','ja-scene-320','ja-scene-miss-320','ja-scene-solved-320',
    'en-scene-320','en-scene-miss-320','en-scene-solved-320','en-scene-dark-wide'))
package_files.extend(['docs/그림어휘-벤치마크.md', 'docs/ui-qa/그림어휘-일본어.png',
                      'docs/ui-qa/어휘한판-결과.png', 'docs/화면레퍼런스.md', 'AGENTS.md',
                      '.agents/skills/yeolmae-study-harness/SKILL.md'])
# Keep the local documentation navigable after extraction. This is an
# explicit list, not a recursive copy of a working or a downloads directory.
package_files.extend([
    '.github/workflows/study-checks.yml','docs/공개학습자료-검토.md','docs/홍보물.md','docs/홍보문구.md',
    'tools/promo/kit.py','tools/promo/verify.py','tools/promo/wardrobe.py','tools/promo/listen.py','tools/promo/order.py','tools/promo/riddles.py',
    'tools/promo/capture.py','tools/promo/first_week.py','tools/promo/first-week.html',
    'tools/promo/film.py','tools/promo/score.py','tools/promo/poster.py',
    'marketing/first-week/cafe.png','marketing/first-week/postcard.png',
    'marketing/index.html','marketing/공유주소.csv','marketing/홍보문구.txt',
    'marketing/cover.png','marketing/poster-a4.png','marketing/poster-a4.pdf',
    'marketing/listening/README.md','marketing/listening/order-cafe.png','marketing/first-week/첫주게시안.md','marketing/first-week/복사용.txt',
])
package_files.extend('docs/ui-qa/'+name+'.png' for name in (
    'correction-dark','first-round-320','first-retry-320','clock-390',
    'sound-failed-320','sound-played-320','sound-wait-320'))
for prefix,count in (('swipe',4),('first-week/feed',4),('first-week/story',2)):
    package_files.extend(f'marketing/{prefix}-{i}.png' for i in range(1,count+1))
for name in ('languages-8','quiz-8','review-24','sounds-8','listening/listen-en','listening/listen-ja','listening/order-ja',
             'listening/riddle-ko','listening/riddle-ja','listening/riddle-en'):
    package_files.extend(f'marketing/{name}.{ext}' for ext in ('mp4','srt'))
    package_files.append(f'marketing/previews/{Path(name).name}.jpg')
for day in (1,2):
    package_files.extend(f'marketing/wardrobe/day-{day}.{ext}' for ext in ('mp4','srt','png'))

def check_links(names):
    # Catch dead local links before replacing the previous release.
    files=set(names)
    for path in sorted(files):
        if not path.endswith('.md') and path!='marketing/index.html':
            continue
        source=(root/path).read_text('utf-8')
        pattern=r'\]\(([^)<>\s]+)\)' if path.endswith('.md') else r'(?:href|src)="([^"]+)"'
        for href in re.findall(pattern,source):
            if href.startswith(('https://','http://','#','mailto:')):
                continue
            target=unquote(href.split('#',1)[0].split('?',1)[0])
            resolved=posixpath.normpath(posixpath.join(posixpath.dirname(path),target))
            if resolved not in files and not any(f.startswith(resolved+'/') for f in files):
                raise ValueError(f'Unpackaged link in {path}: {href}')

if len(package_files)!=len(set(package_files)):
    raise ValueError("A release path appears twice")
check_links(package_files)
if not args.check:
    # Do not truncate a usable release when a build is interrupted.
    with NamedTemporaryFile(dir=root,prefix=archive.name+'.',suffix='.tmp',delete=False) as target:
        pending=Path(target.name)
    try:
        with ZipFile(pending,'w',ZIP_DEFLATED) as bundle:
            for name in package_files:
                if name.startswith("site/voices/"):
                    bundle.writestr(name,word_voices[name.removeprefix("site/")])
                else:
                    bundle.write(root/name,name)
        pending.replace(archive)
    finally:
        pending.unlink(missing_ok=True)
else:
    with ZipFile(archive) as bundle:
        assert set(bundle.namelist())==set(package_files)
        for name in package_files:
            data=word_voices[name.removeprefix("site/")] if name.startswith("site/voices/") else (root/name).read_bytes()
            assert bundle.read(name)==data, name
    print('RELEASE_OK')


