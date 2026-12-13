"""Build the portable edition and a revisioned offline cache from site/."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED
from eleven_audio import build_bindings, recording_bindings_source

root = Path(__file__).resolve().parents[1]
site = root / 'site'
assets = ['index.html','privacy/index.html','install.js','recorder.js','dictation.js','reading-lab.js','conversation.js','english.js','japanese.js','words.js','word-deck.js','core-en.js','core-ja.js','korean.js','word-lexicon.js','word-memory.js','word-view.js','legacy.js','topik.js','account.js','foundations.js','recordings.js','letter-practice.js','ui.js','engine.js','offline.js','style.css','morning.webp','manifest.webmanifest','icon-192.png','icon-512.png']
assets += sorted(p.relative_to(site).as_posix() for p in (site/"vocab-licenses").glob("*") if p.is_file())
assets += ["ja-readings.js", "campaign.js", "share/index.html", "share/share.js", "study-desk.webp", "vendor/wanakana-5.3.1.min.js", "vendor/WanaKana-LICENSE.txt"]
picture_atlases = ["early-pictures.webp", "word-pictures.webp"]
assets += picture_atlases
assets.extend(["picture-cards.js","trip-scenes.js","trip.js","corrections.js","trip.webp"])
graded_data = [f"graded-{prefix}{lang}.js" for lang in ("ko","en","ja") for prefix in ("","ref-")]
assets.extend(graded_data + ["graded-practice.js","harvest.js","graded-view.js"])

jamo = sorted((site/"jamo").glob("*.mp3"))
if len(jamo)!=42:
    raise SystemExit("Expected 40 Korean letter names and 2 syllable clips")
assets.extend("jamo/"+path.name for path in jamo)
def uri(path, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode()
def outputs():
    worker = """const CACHE = 'malssi-@REV@';
const PATHS = @ASSETS@;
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
""".replace('@ASSETS@',json.dumps(['./' if n == 'index.html' else './'+n for n in assets]))
    version = hashlib.sha256(worker.encode() + (site/'_headers').read_bytes() + b''.join((site / n).read_bytes() for n in assets) + b''.join(p.read_bytes() for p in sorted((site/'audio').glob('*.mp3')))).hexdigest()[:18]
    worker = worker.replace('@REV@',version)
    html=(site/'index.html').read_text(encoding='utf-8-sig')
    html=re.sub(r'  <link rel="manifest"[^>]+>\n','',html)
    html=html.replace('href="icon-192.png"', 'href="'+uri(site/'icon-192.png','image/png')+'"')
    html=html.replace('<link rel="stylesheet" href="style.css">','<style>\n'+(site/'style.css').read_text(encoding='utf-8-sig')+'\n</style>')
    def inline(match):
        source=(site/match[1]).read_text(encoding='utf-8-sig')
        if match[1] == "graded-practice.js":
            source = "\n".join((site/name).read_text(encoding="utf8") for name in graded_data) + "\n" + source
        if match[1] == "ui.js":
            notice = (site/"vocab-licenses/JMDICT-READINGS.txt").read_text(encoding="utf-8")
            source = "window.portableReadingNotice = " + json.dumps(notice) + ";\n" + source
        if match[1] == "vendor/wanakana-5.3.1.min.js":
            source = "/*\n" + (site/"vendor/WanaKana-LICENSE.txt").read_text(encoding="utf-8") + "\n*/\n" + source
        return '<script>\n'+source.replace('</script','<\\/script')+'\n</script>'
    html=re.sub(r'<script src="([^"]+)"></script>',inline,html)
    media={p.stem:uri(p,'audio/mpeg') for p in (site/'audio').glob('*.mp3')}
    clips={p.stem:uri(p,'audio/mpeg') for p in jamo}
    html=html.replace('<body>','<body><script>window.portableAudio='+json.dumps(media)+';window.portableJamo='+json.dumps(clips)+'</script>')
    html=html.replace('morning.webp',uri(site/'morning.webp','image/webp'))
    html=html.replace('trip.webp',uri(site/'trip.webp','image/webp'))
    for atlas in picture_atlases:
        html=html.replace(atlas,uri(site/atlas,'image/webp'))
    return {site/'sw.js':worker,root/'열매스터디.html':html}
parser=argparse.ArgumentParser()
parser.add_argument('--check',action='store_true')
parser.add_argument('--hide-paid-audio-attribution',action='store_true',
                    help='Confirm your ElevenLabs agreement permits omission; applies only to matched paid-generation evidence.')
args=parser.parse_args()
recordings=site/'recordings.js'
current_recordings=recordings.read_text(encoding='utf-8-sig')
bound_recordings=recording_bindings_source(current_recordings,build_bindings(root,hide_paid_attribution=args.hide_paid_audio_attribution))
if args.check:
    if current_recordings!=bound_recordings: raise SystemExit('stale: recordings.js advanced audio bindings')
elif current_recordings!=bound_recordings:
    recordings.write_text(bound_recordings,encoding='utf8',newline='\n')
for path,value in outputs().items():
    if args.check:
        if path.read_text(encoding='utf-8-sig')!=value: raise SystemExit('stale: '+path.name)
    else:
        path.write_text(value,encoding='utf8',newline='\n')
archive=root/'열매스터디-배포.zip'
package_files=['site/'+n for n in assets+['sw.js','_headers']]+['wrangler.jsonc','README.md','docs/배포.md','docs/학습설계.md','docs/이용권과첫학습.md']
# Ship the reproducible sources and checks alongside the deployable site.
package_files += [path.relative_to(root).as_posix() for folder in ('tools','tests')
                  for path in sorted((root/folder).iterdir()) if path.suffix in ('.py','.cjs','.mjs','.js')]
package_files += sorted(p.relative_to(root).as_posix() for folder in ('migrations','server') for p in (root/folder).glob('*') if p.is_file())
package_files += sorted(p.relative_to(root).as_posix() for p in (root/'tools/data').glob('graded-*') if p.is_file())
package_files += sorted(p.relative_to(root).as_posix() for p in (root/'tools').glob('graded_*.tsv') if p.is_file())
package_files += ['docs/검증결과.md','docs/개발기록.md','docs/단어학습-근거와측정.md','docs/사용자리뷰-불편사항.md'] + sorted(p.relative_to(root).as_posix() for p in (site/'audio').glob('*.mp3'))
package_files.extend(sorted(p.relative_to(root).as_posix() for p in (root/"docs").glob("vocab-*.md")))
package_files.append('docs/수업-점검.md')
package_files.extend('docs/ui-qa/harvest-'+lang+'.png' for lang in ('ko','en','ja'))
package_files.extend(['docs/그림어휘-벤치마크.md', 'docs/ui-qa/그림어휘-일본어.png',
                      'docs/ui-qa/어휘한판-결과.png', 'docs/화면레퍼런스.md', 'AGENTS.md',
                      '.agents/skills/yeolmae-study-harness/SKILL.md'])
if not args.check:
    with ZipFile(archive,'w',ZIP_DEFLATED) as bundle:
        for name in package_files: bundle.write(root/name,name)
else:
    with ZipFile(archive) as bundle:
        assert set(bundle.namelist())==set(package_files)
        for name in package_files:
            assert bundle.read(name)==(root/name).read_bytes()
    print('RELEASE_OK')


