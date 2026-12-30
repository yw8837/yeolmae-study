"""Verify the local launch kit and exercise tagged links without sending visits."""
import csv
import json
import re
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import parse_qsl, urlsplit
from kit import KIT, ROOT, BASE, LINKS, VIDEOS, link
sys.path.insert(0,str(ROOT/'tests'))
from browser import BROWSER_CHANNEL, sync_playwright, expect, serving, wait_until

def files():
    with ZipFile(ROOT/'output/열매스터디-홍보키트.zip') as archive:
        assert not archive.testzip()
        for name in archive.namelist(): assert archive.read(name)==(KIT/name).read_bytes()
        expected={'poster-a4.pdf','poster-a4.png','cover.png','index.html','공유주소.csv','홍보문구.txt',
                  'first-week/첫주게시안.md','first-week/복사용.txt','listening/README.md','listening/order-cafe.png'}
        expected.update({'first-week/cafe.png','first-week/postcard.png'})
        expected.update(f'{stem}.{ext}' for stem,*_ in VIDEOS for ext in ('mp4','srt'))
        for pattern,n in [('swipe',4),('first-week/feed',4),('first-week/story',2)]:
            expected.update(f'{pattern}-{i}.png' for i in range(1,n+1))
        assert len(archive.namelist())==len(expected) and set(archive.namelist())==expected
    for stem,_,length,*_ in VIDEOS:
        result=subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(KIT/(stem+'.mp4'))])
        v,a=json.loads(result)['streams']
        assert (v['width'],v['height'],v['pix_fmt'],v['codec_name'])==(1080,1920,'yuv420p','h264')
        assert int(v['nb_frames'])==length*30 and float(v['duration'])==length
        assert a['codec_name']=='aac' and a['sample_rate']=='48000' and a['channels']==2
        assert abs(float(a['duration'])-length)<.04
        sub=(KIT/(stem+'.srt')).read_text('utf-8')
        assert f'--> 00:00:{length:02d},000' in sub
    with (KIT/'공유주소.csv').open(encoding='utf-8-sig') as f:
        lines=list(csv.reader(f))
    assert lines[1:]==[[name,link(channel,dest)] for name,channel,dest in LINKS]
    urls={row[1] for row in lines[1:]}
    for u in re.findall(r'https://\S+', (KIT/'홍보문구.txt').read_text('utf-8-sig')):
        assert u==BASE or u in urls,u
    print(f'MEDIA_OK {len(VIDEOS)} x H264/AAC, subtitles, {len(expected)} matching files, tracked copy URLs',flush=True)

def offline_kit(b):
    (ROOT/'output/promo').mkdir(exist_ok=True,parents=True)
    p=b.new_page(viewport={'width':360,'height':800},service_workers='block')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.copied=t}}})")
    p.goto((KIT/'index.html').as_uri(),wait_until='domcontentloaded')
    # Check the images and each video explicitly rather than blocking on a media load event.
    p.evaluate("Promise.all([...document.images].map(img=>img.decode()))")
    print("KIT_IMAGES_MS",round(p.evaluate("performance.now()")),flush=True)
    assert p.locator('.week a[download] img').count()==8
    assert p.locator(".week img").evaluate_all("""els=>els.every((img,i)=>
      img.naturalWidth===(i<2?1170:1080) && img.naturalHeight===(i<2?2532:i<4?1920:1350))""")
    for w in (320,360,768,1280):
        p.set_viewport_size(dict(width=w,height=820))
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        if w in (360,1280):p.screenshot(path=str(ROOT/f'output/promo/kit-{w}.png'))
    assert p.locator('video').count()==len(VIDEOS)
    for v in p.locator('video').all():
        v.evaluate('async v=>{v.muted=true; await v.play();v.pause();}')
        assert v.evaluate('v=>v.videoWidth===1080 && v.videoHeight===1920')
    for el in p.locator('details').all():
        el.locator('summary').click()
        el.locator('button').click()
        assert p.evaluate('window.copied')==el.locator('pre').text_content()
        el.locator('summary').click()
    n=p.locator('details').count()
    entries=(ROOT/'docs/홍보문구.md').read_text('utf8').count('\n## ')
    assert entries>=23 and p.locator('details.link').count()==len(LINKS) and n==entries+len(LINKS),n
    assert not errors,errors
    print(f'KIT_OK 4 widths, {len(VIDEOS)} videos and {n} copy actions',flush=True)
    p.context.close()

def campaign(browser,base):
    p=browser.new_page(viewport=dict(width=360,height=800),has_touch=True,is_mobile=True,service_workers='block')
    p.set_default_navigation_timeout(50000)
    visits=[]
    p.route('**/api/campaign-visit',lambda r: (visits.append(r.request.post_data_json),r.fulfill(status=204))[-1])
    p.route('**/api/account',lambda r:r.fulfill(json={'user':None,'providers':{'google':True,'kakao':True},'access':{'plan':'free','billingEnabled':False}}))
    p.goto(base+'share/')
    for label,channel,destination in LINKS:
        p.select_option('#channel',channel)
        p.select_option('#destination',destination)
        # The builder and the shipped links must land on the same screen.
        assert p.locator('#output').input_value()==link(channel,destination),label
    for label,channel,destination in LINKS:
        source,medium,content=channel.split(',')
        n=len(visits)
        with p.expect_request('**/api/campaign-visit',timeout=30000):
            p.goto(link(channel,destination).replace(BASE,base))
        selector={**{'picture-'+lang:'.page-picturecards.page-lang-'+lang for lang in ('ko','ja','en')},
                  'jlpt':'[data-daily-sound=ja]','english':'[data-daily-sound=en]','flash-ja':'.page-flash.page-lang-ja .flash-sheet h2','basics-en':'.page-basics.page-lang-en .alphabet-pairs','hangul':'picture-words [data-picture-sound]','launch':'.page-lobby #trial-round .primary'}[destination]
        expect(p.locator(selector).first).to_be_visible()
        assert len(visits)==n+1 and visits[n]==dict(source=source,medium=medium,content=content,campaign=destination)
        assert 'utm_' not in p.url
        if destination in ('launch','jlpt','english'):assert p.url==base and p.evaluate('scrollY===0'),(label,p.url)
        p.reload()
        expect(p.locator(selector).first).to_be_visible()
        assert len(visits)==n+1,label
        print('LINK_OK',label,p.url,flush=True)
    week=(KIT/'first-week/복사용.txt').read_text('utf-8-sig')
    urls=re.findall(r'https://\S+',week)
    # First-week posts also exercise in-app destinations outside the public
    # link selector. Do not transmit test visits to production.
    checks=[
        ('launch', '.page-lobby #trial-round .primary'),
        ('jlpt', '.page-lang-ja #graded-level'),
        ('jlpt', '.page-lang-ja #graded-level'),
        ('hangul', '.desk-tabs [data-lang=ko][aria-pressed=true]'),
        ('launch', '.page-lobby #trial-round .primary'),
        ('basics-en', '.page-basics.page-lang-en .alphabet-demo'),
    ]
    assert len(urls)==len(checks),urls
    for url,(campaign_name,selector) in zip(urls,checks):
        assert url.startswith(BASE+'?')
        expected={k.removeprefix('utm_'):v for k,v in parse_qsl(urlsplit(url).query) if k.startswith('utm_')}
        assert set(expected)=={'source','medium','campaign','content'}
        assert expected['campaign']==campaign_name
        n=len(visits)
        with p.expect_request('**/api/campaign-visit',timeout=30000):
            p.goto(base+url.removeprefix(BASE))
        expect(p.locator(selector).first).to_be_visible()
        assert visits[n:]==[expected] and 'utm_' not in p.url, (url,visits[n:])
        if campaign_name=='hangul':
            expect(p.locator('[data-postcard]')).to_be_visible()
        if campaign_name=='jlpt':
            expect(p.locator('#graded-level option[value="4"]')).to_contain_text("N1")
        p.reload()
        expect(p.locator(selector).first).to_be_visible()
        assert len(visits)==n+1,url
    print(f'FIRST_WEEK_ROUTES_OK {len(urls)} posts, one visit each, none on reload',flush=True)
    p.context.close()

def landing(b,base):
    p=b.new_page(viewport={'width':360,'height':800},is_mobile=True,has_touch=True)
    p.set_default_navigation_timeout(55000)
    docs=[]
    p.on('request',lambda r: docs.append(r.url) if r.resource_type=='document' else None)
    p.goto(base)
    expect(p.locator('.page-lobby #trial-round .primary')).to_be_in_viewport()
    assert len(docs)==1 and p.url==base
    wait_until(p,'!!navigator.serviceWorker.controller',timeout=65)
    for route in ['#lobby','?lang=ja#home','','?lang=ja','']:
        p.goto(base+route)
        if route.endswith('#home'):
            expect(p.locator('.page-home.page-lang-ja')).to_be_visible()
            continue
        p.evaluate('scrollTo(0,199)')
        p.reload()
        expect(p.locator('.page-lobby #trial-round .primary')).to_be_in_viewport()
        p.wait_for_timeout(1050)
        assert p.url==base and p.evaluate("scrollY===0 && typeof StudyTime==='undefined'")
        assert p.locator('[data-clock],.time-panel').count()==0
        if route=='?lang=ja':expect(p.locator('.desk-tabs [data-lang=ja]')).to_have_attribute('aria-pressed','true')
    print('ROOT_OK one document, reload Y=0, explicit room and PWA re-entry, no daily timer',flush=True)
    p.context.close()

if __name__=='__main__':
    files()
    with serving() as local, sync_playwright() as pw:
        b=pw.chromium.launch(channel=BROWSER_CHANNEL)
        offline_kit(b)
        site=BASE if '--live' in sys.argv else local
        campaign(b,site)
        landing(b,site)
        b.close()
