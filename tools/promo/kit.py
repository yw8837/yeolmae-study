"""Assemble the offline launch folder from verified masters and their public copy."""
import csv
import json
import subprocess
import sys
from html import escape
from pathlib import Path
from shutil import copyfile
from zipfile import ZipFile, ZIP_DEFLATED

ROOT=Path(__file__).resolve().parents[2]
IN=ROOT/'output/promo'
KIT=ROOT/'marketing'
KIT.mkdir(exist_ok=True)
BASE='https://study.studioyeolmae.com/'
VIDEOS=[
    ('wardrobe/day-1','첫날, 모자일까 별일까?',18,'릴스 · 스레드','한 낱말을 두 번 들어요. 두 캐릭터 중 하나를 골라 보고, 정답이 나온 뒤 두 낱말을 따라 말해 보세요.'),
    ('wardrobe/day-2','둘째 날, 이번엔 문장에서',21,'릴스 · 스레드','어제의 보기가 자리를 바꿨어요. 한 문장에서 낱말을 찾아보세요. 끝에 문제가 하나 더 있어요.'),
    ('listening/riddle-ja','우산을 쓰다, 모자를 쓰다',18,'릴스 · 스레드','일본어로는 두 동작을 어떻게 구분할까요? 마지막에 들리는 동사에 귀를 기울여 보세요.'),
    ('listening/riddle-en','영어로 설명한 그림은 몇 번?',18,'릴스 · 스레드','처음엔 귀로만, 다음엔 밑줄 친 표현을 보며 골라 보세요.'),
    ('listening/riddle-ko','이름은 비밀!',18,'릴스 · 스레드','설명을 듣고 손으로 가리켜 보세요. 이번엔 아이가 다른 그림으로 문제를 낼 차례예요.'),
    ('listening/order-ja','귤 카페 손님은 뭘 시켰을까?',18,'릴스 · 스레드','일본어 주문을 두 번 듣고 골라 보세요. 정답을 본 뒤에는 음료만 바꿔서 두 문장을 비교해요.'),
    ('listening/listen-ja','미용실일까, 병원일까?',12,'릴스 · 스레드','소리를 두 번 듣고 골라 보세요. 영상 뒤에서 작은 ょ가 만드는 차이를 들려줘요.'),
    ('listening/listen-en','fool일까, full일까?',12,'릴스 · 스레드','처음에 들리는 단어를 골라 보세요. 다음엔 두 단어를 차례로 들려줘요.'),
    ('review-24','두 번째엔 기억날까요?',24,'릴스 · 쇼츠 · 스레드','처음 4초 동안 뜻을 떠올린 뒤 같은 단어를 다시 맞혀 봐요.'),
    ('quiz-8','일본어 한 단어 퀴즈',8,'스토리 · 릴스','스토리 링크 스티커에 일본어 카드 주소를 넣으세요.'),
    ('sounds-8','A와 apple, 따로 듣기',8,'릴스 · 블로그','앱에 쓰인 세 가지 합성 음성을 담았어요. 소리를 켜고 확인하세요.'),
    ('languages-8','세 언어 둘러보기',8,'카카오톡 · 수업 안내','그림 놀이, 영어 발음, 일본어 단어 카드를 차례로 보여 줍니다.')
]
# Listening clips and the public link builder share the same language landing page.
LISTENING_LINKS=[
    ('스레드 · 일본어 소리 맞히기','threads,social,post','jlpt'),
    ('스토리 · 일본어 소리 맞히기','instagram,social,story','jlpt'),
    ('스레드 · 영어 소리 맞히기','threads,social,post','english'),
    ('스토리 · 영어 소리 맞히기','instagram,social,story','english'),
]
PICTURE_LINKS=[
    (f'{name} · {title} 그림 수수께끼', channel, 'picture-'+lang)
    for lang, title in [('ko','한글'),('ja','일본어'),('en','영어')]
    for name, channel in [('스레드','threads,social,post'),('스토리','instagram,social,story')]
]
LINKS=PICTURE_LINKS+LISTENING_LINKS+[
    ('스레드 · 일본어','threads,social,post','flash-ja'),
    ('스레드 · 복습','threads,social,post','launch'),
    ('인스타그램 프로필 · 일본어','instagram,social,profile','flash-ja'),
    ('인스타그램 스토리 · 일본어','instagram,social,story','flash-ja'),
    ('유튜브 채널 프로필 · 일본어','youtube,social,profile','flash-ja'),
    ('인스타그램 프로필 · 영어','instagram,social,profile','basics-en'),
    ('네이버 블로그 · 영어','naver,referral,post','basics-en'),
    ('카카오톡 · 세 언어','kakao,messenger,message','launch'),
    ('카카오톡 · 그림 놀이','kakao,messenger,message','hangul'),
    ('인쇄물 · 메인','qr,print,poster','launch')
]

def link(channel,campaign):
    source,medium,content=channel.split(',')
    language,fragment={'jlpt':('ja',''),'english':('en',''),'flash-ja':('ja','flash'),'basics-en':('en','basics'),'hangul':('ko','pictures')}.get(campaign,('',''))
    if campaign in {'picture-ko','picture-ja','picture-en'}:
        language,fragment=campaign.split('-')[1],'picturecards'
    prefix=f'lang={language}&' if language else ''
    suffix='#'+fragment if fragment else ''
    return BASE+f'?{prefix}utm_source={source}&utm_medium={medium}&utm_campaign={campaign}&utm_content={content}{suffix}'

# A post can move in the copy deck without breaking links from a movie.
MOVIE_POSTS={
    'wardrobe/day-1': ('스레드 · 귤이 옷장 첫날', '귤이 옷장 첫날 · 정답 댓글'),
    'wardrobe/day-2': ('스레드 · 귤이 옷장 다음 날', '귤이 옷장 다음 날 · 정답 댓글'),
    **{'listening/riddle-'+lang: (f'스레드 · {name} 그림 수수께끼', f'{name} 그림 수수께끼 · 정답 댓글')
       for lang,name in (('ja','일본어'),('en','영어'),('ko','한글'))},
    'listening/order-ja': ('스레드 · 18초 일본어 주문 퀴즈','주문 퀴즈 · 정답 댓글'),
    'listening/listen-ja': ('스레드 · 12초 일본어 듣기','일본어 정답 댓글'),
    'listening/listen-en': ('스레드 · 12초 영어 듣기','영어 정답 댓글'),
    'review-24': ('스레드 · 24초 영상',),
    'quiz-8': ('인스타그램 스토리 · 8초 퀴즈',),
    'sounds-8': ('영어 릴스 · 8초 발음 영상',),
    'languages-8': ('카카오톡 · 8초 세 언어 소개',),
}


def captions(path, seconds):
    # Use the downloadable subtitles as the single source. Embedding the
    # decoded cues avoids local file permissions and an extra web server.
    def stamp(value):
        h,m,s,ms = map(int, value.replace(',',':').split(':'))
        assert 0 <= m < 60 and 0 <= s < 60 and 0 <= ms < 1000
        return h*3600+m*60+s+ms/1000

    cues=[]
    for block in path.read_text('utf-8-sig').strip().split('\n\n'):
        number,timing,words=block.split('\n',2)
        start,end=map(stamp,timing.split(' --> '))
        assert int(number)==len(cues)+1 and words.strip(),path
        assert (cues[-1][1] if cues else 0) <= start < end <= seconds,path
        cues.append([start,end,words])
    assert cues[0][0]==0 and cues[-1][1]==seconds,path
    return cues


def cover_name(stem):
    if stem.startswith('wardrobe/'):
        return stem+'.png'
    return f'previews/{Path(stem).name}.jpg'


def make_still(stem):
    # Keep the original 1080×1920 frame, before any answer is revealed.
    dst=KIT/cover_name(stem)
    dst.parent.mkdir(exist_ok=True)
    subprocess.run(['ffmpeg','-nostdin','-v','error','-threads','1','-ss','0.20',
                    '-i',str(KIT/(stem+'.mp4')),'-frames:v','1','-filter_threads','1',
                    '-q:v','2','-threads','1','-y',str(dst)],check=True)


def main():
    (ROOT/'output').mkdir(exist_ok=True)
    files=['poster-a4.pdf','poster-a4.png','cover.png']+[f'swipe-{i}.png' for i in range(1,5)]
    copy=(ROOT/'docs/홍보문구.md').read_text('utf-8')
    sections=[part.strip().split('\n\n',1) for part in copy.split('\n## ')[1:]]
    posts={key:f'post-{n}' for n,(key,_) in enumerate(sections,1)}
    assert len(posts)==len(sections)
    assert set(MOVIE_POSTS)=={s for s,*_ in VIDEOS}
    for slug,*_ in VIDEOS:
        files.extend([slug+'.mp4',slug+'.srt'])
    # Existing packaged masters are enough to rebuild copy, links and ZIP.
    # The two series have their own masters in the marketing folder.
    for file in files:
        if '--existing' not in sys.argv and not file.startswith(('listening/', 'wardrobe/')):
            assert (IN/file).stat().st_size>80,file
            copyfile(IN/file,KIT/file)
        assert (KIT/file).stat().st_size>80,file
    videos=''
    for slug,name,seconds,channel,note in VIDEOS:
        cover=cover_name(slug)
        if cover.endswith('.jpg') and '--existing' not in sys.argv:
            make_still(slug)
        assert (KIT/cover).is_file() and cover not in files,cover
        files.append(cover)
        subtitle=KIT/(slug+'.srt')
        cues=escape(json.dumps(captions(subtitle,seconds),ensure_ascii=False))
        jump=''.join(f'<a class="post-jump" href="#{posts[key]}">{label}</a>'
                     for key,label in zip(MOVIE_POSTS[slug],('게시 문구','정답 댓글')))
        videos+=f'''<article><video controls playsinline preload="none" poster="{cover}" aria-label="{name}" src="{slug}.mp4" data-captions="{cues}"></video>
        <small>{seconds}초　{channel}</small><h3>{name}</h3><p>{note}</p>
        <div class="downloads"><a download href="{slug}.mp4">영상 저장</a>
          <a download href="{slug}.srt">SRT 자막</a><a download href="{cover}">표지 저장</a></div>
        <div class="post-actions">{jump}</div></article>'''
    files.extend(['listening/README.md','listening/order-cafe.png','first-week/첫주게시안.md','first-week/복사용.txt'])
    week_assets = [
        ('cafe','일본어로 물, 차, 우유 이름 듣기'), ('postcard','그림에서 별 찾기'),
        ('story-1','다음 날 투표'), ('story-2','투표 정답'),
        ('feed-1','도서관 모금 안내문'), ('feed-2','입체 초대장'), ('feed-3','모금의 취지'), ('feed-4','재미를 더한 초대장'),
    ]
    files.extend('first-week/'+name+'.png' for name,_ in week_assets)
    week=''.join(f'<a href="first-week/{name}.png" download><img src="first-week/{name}.png" alt="{desc}"><small>{desc}</small></a>'
                 for name,desc in week_assets)
    (KIT/'홍보문구.txt').write_text('\n\n\n'.join('【'+k+'】\n'+v for k,v in sections),encoding='utf-8-sig',newline='\n')
    files.append('홍보문구.txt')
    def block(k,v,mode='copy'):
        anchor=f' id="{posts[k]}"' if mode=='copy' else ''
        return f'<details class="{mode}"{anchor}><summary>{escape(k)}</summary><div><pre>{escape(v)}</pre><button>복사</button></div></details>'
    copy_blocks=''.join(block(k,v) for k,v in sections)
    links=''
    with (KIT/'공유주소.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f,lineterminator='\n')
        writer.writerow(['게시 위치','주소'])
        for text,channel,campaign in LINKS:
            url=link(channel,campaign)
            links+=block(text,url,'link')
            writer.writerow([text,url])
    files.append('공유주소.csv')
    gallery=''.join(f'<a href="swipe-{i}.png" download><img src="swipe-{i}.png" alt="{desc}"><small>0{i}　{desc}</small></a>' for i,desc in enumerate(['단어 퀴즈','답 확인','복습하기','시작 안내'],1))
    page='''<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>열매스터디 · 게시용 자료</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#ffffff;max-width:1180px;padding:0 28px 64px;color:#10213e;font:17px/1.6 "Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
header,nav{display:flex;align-items:center;flex-wrap:wrap;gap:16px}header{padding:18px 0;justify-content:space-between;border-bottom:1px solid #d9e0eb}header strong{font-size:22px;letter-spacing:-1px}a{color:#1649c7;text-decoration-thickness:1px;text-underline-offset:4px}nav a{padding:9px 0;font-size:16px;font-weight:bold;text-decoration:none}nav a:hover{text-decoration:underline}
h1,h2,h3{letter-spacing:-.05em;line-height:1.3}h1{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 16px;font-size:clamp(29px,4vw,44px);margin:20px 0 6px}h1 small{letter-spacing:0}#films+p{font-size:16px;margin-bottom:16px}h2{margin:59px 0 17px;font-size:30px}h3{font-size:20px;margin:8px 0}small{font-size:14px;color:#51607b}p{margin:5px 0 20px;color:#3e506d}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:28px 18px}video,img{width:100%;display:block;border-radius:10px;margin-bottom:11px;box-shadow:0 1px 7px #10213e12}video{aspect-ratio:9/16;background:#eaf2ff}.grid a{font-size:15px;font-weight:700}article p{font-size:15px;min-height:3.3em}details{border-top:1px solid #c9d3e4}summary{cursor:pointer;padding:15px 2px;font-weight:bold}
details div{margin-bottom:14px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:0 0 10px;max-width:720px;word-break:normal}button{font:inherit;color:white;background:#13264b;border:0;cursor:pointer;border-radius:8px;min-height:46px;padding:8px 22px}button:hover{background:#1745be}.print{display:grid;grid-template-columns:180px 1fr;gap:24px;align-items:center;margin:38px 0}li{margin:12px 0}footer{padding-top:20px;border-top:1px solid #c9d3e4}a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #f57616;outline-offset:3px}
.week a:nth-child(-n+4) img{aspect-ratio:9/16;object-fit:contain}
.videos{grid-template-columns:repeat(3,minmax(0,1fr));gap:36px 22px}
.downloads,.post-actions{display:flex;flex-wrap:wrap;gap:0 18px}
.downloads{border-top:1px solid #dce3ef}
.downloads a{text-decoration:none}
.downloads a:hover{text-decoration:underline}
.videos article{min-width:0}
.videos p{margin-bottom:8px}
.videos video{max-width:clamp(275px,calc(56.25svh - 140px),360px);margin-inline:auto;object-fit:contain;border-radius:14px;box-shadow:0 0 0 1px #dce3ef}
.videos video:focus-visible{outline:3px solid #184bc6;outline-offset:4px}
.post-jump{text-decoration:none;border-bottom:2px solid #c1d6ff}
.post-jump:hover{border-color:#1649c7}
.copy{scroll-margin-top:16px}
.copy:target{border-top-color:#1649c7}
.copy:target summary{color:#1649c7}
nav a,.videos a{display:inline-flex;min-height:44px;align-items:center}
:focus-visible{outline:3px solid #184bc6;outline-offset:4px}
@media(max-width:880px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}body{padding-inline:18px}}@media(max-width:540px){
header{gap:0;padding:8px 0 0}header strong{font-size:20px}
nav{width:100%;justify-content:space-between;gap:0}nav a{font-size:14px}
h1{font-size:26px;margin:15px 0 6px;column-gap:12px}h1 small{font-size:13px}
#films+p{font-size:14px;line-height:1.45;margin:0 0 14px}
.videos{grid-template-columns:1fr;gap:36px}
.videos video{max-width:315px;max-width:clamp(232px,calc(56.25svh - 120px),315px);margin:0 auto 10px}.print{grid-template-columns:1fr}.print img{width:200px}h2{margin-top:38px}article p{min-height:0}}
@media(max-width:540px) and (max-height:620px){
header{padding-top:2px}
h1{font-size:23px;margin:8px 0 4px;column-gap:9px}
#films small{font-size:12px}
#films small span,#films+p span{display:none}
#films+p{margin-bottom:9px}
.videos video{max-width:clamp(225px,calc(56.25svh - 95px),270px)}
}
</style>
<header><strong>열매스터디</strong><nav><a href="#films">영상</a><a href="#print">이미지</a><a href="#week">첫 주</a><a href="#copy">게시 문구</a><a href="#links">공유 주소</a></nav></header>
<main><h1 id="films">세로 영상 <small>FILM_COUNT편　1080 × 1920<span> · 30fps</span></small></h1>
<p><span>옷장 두 편은 하루 간격으로 올려 보세요. </span>듣기 퀴즈는 자막을 끄고 풀어요.</p>
<div class="grid videos">VIDEOS</div>
<p><a href="listening/order-cafe.png" download>귤 카페 그림 저장</a>　투표 사진으로 올리고 ‘물 / 차 / 우유’ 중 하나를 고르게 해 보세요.</p>
<h2 id="print">넘겨 보는 사진 네 장</h2><p>사진을 눌러 저장한 뒤 순서대로 올리세요. <a href="cover.png" download>세로 영상 표지</a></p>
<div class="grid">GALLERY</div>
<section class="print"><a href="poster-a4.pdf"><img src="poster-a4.png" alt="어느 잔을 건넬까요? 귤 카페 주문과 QR 포스터"></a><div><h3>교실과 게시판용 포스터</h3><p>A4 세로, 실제 크기 100%로 인쇄하세요. QR을 비추면 메인이 열립니다. 일본어를 고른 뒤 듣고 풀기에서 귤 카페를 찾으세요.</p><a href="poster-a4.pdf">인쇄용 PDF 열기</a>　<a href="poster-a4.png" download>이미지 저장</a></div></section>
<h2 id="week">첫 주에 올릴 사진</h2>
<p>스레드에 귤 카페와 별 찾기 화면을 함께 올려 보세요. 피드에는 일본어 문제 두 장과 풀이 두 장을 순서대로 올려요. 다음 날 스토리에는 같은 단어를 새 문장에서 물어보세요.</p>
<p><a href="first-week/복사용.txt" download>첫 주 원고 저장</a>　<a href="first-week/첫주게시안.md" download>요일별 게시안과 사진 설명</a></p>
<div class="grid week">WEEK_ASSETS</div>
<h2 id="copy">게시 문구</h2><p>제목을 펼쳐 문구를 복사하세요. 프로필을 언급한 문구는 아래 주소를 먼저 연결한 뒤 사용하세요. <a href="홍보문구.txt" download>전체 문구 저장</a></p>
COPY
<h2 id="links">공유 주소</h2><p>쇼츠는 채널 프로필, 릴스는 프로필, 스토리는 링크 스티커에 넣으세요. <a href="공유주소.csv" download>주소표 저장</a></p>
LINKS
<h2>게시 전에</h2><ol><li>퀴즈의 답은 댓글용 문구로 따로 뒀어요. 영상 제목에 답을 쓰지 말고, 처음 들린 단어를 물어보세요.</li><li>영상과 같은 언어의 주소를 붙여 주세요. 주문 영상은 일본어 첫 화면에서 ‘듣고 풀기’를 누르면 됩니다. 발음 퀴즈는 ‘소리 맞히기’에 있어요.</li><li>사진과 24초 복습 영상은 <a href="first-week/복사용.txt" download>첫 주 게시 원고</a>와 함께 쓰세요. 아동의 이름이나 목소리를 수집하지 마세요.</li><li>영상 끝까지 본 사람 수와 학습 페이지 방문 수는 따로 확인하세요. 방문 수만으로 가입 여부나 학습 효과는 알 수 없어요.</li></ol>
</main><footer><a href="https://study.studioyeolmae.com/">열매스터디 열기</a>　<a href="https://study.studioyeolmae.com/share/">공유 주소 만들기</a></footer>
<script>
const videos = document.querySelectorAll('video');
for (const media of videos) {
  media.addEventListener('play', () => {
    for (const other of videos) if (other !== media && !other.paused) other.pause();
  });
  if (window.VTTCue && media.addTextTrack) {
    const cc = media.addTextTrack('captions', '한국어와 원문', 'ko');
    for (const [start,end,line] of JSON.parse(media.dataset.captions)) cc.addCue(new VTTCue(start,end,line));
    cc.mode = 'disabled';
  }
}
for (const jump of document.querySelectorAll('.post-jump')) {
  jump.addEventListener('click', () => {
    const entry = document.getElementById(jump.hash.slice(1));
    entry.open = true;
    entry.querySelector('summary').focus({preventScroll:true});
  });
}
for(const btn of document.querySelectorAll('button')){
  btn.addEventListener('click',async()=>{
    const pre=btn.previousElementSibling;
    try{
      await navigator.clipboard.writeText(pre.textContent);
      btn.textContent='복사했어요';
    }catch{
      const range=document.createRange();
      range.selectNodeContents(pre);
      const sel=window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      btn.textContent='선택한 내용을 복사해 주세요';
    }
  });
}
</script></html>'''.replace('FILM_COUNT',str(len(VIDEOS))).replace('WEEK_ASSETS',week).replace('VIDEOS',videos).replace('GALLERY',gallery).replace('COPY',copy_blocks).replace('LINKS',links)
    (KIT/'index.html').write_text(page,encoding='utf-8',newline='\n')
    files.append('index.html')
    with ZipFile(ROOT/'output/열매스터디-홍보키트.zip','w',ZIP_DEFLATED) as bundle:
        for file in files:
            bundle.write(KIT/file,file)
    # Both archives use these exact exports, including the latest movie masters.
    if __package__:
        from .first_week import bundle as bundle_week
    else:
        from first_week import bundle as bundle_week
    bundle_week()
    print('LAUNCH_KIT_OK',len(files),'files',len(sections),'texts',len(LINKS),'links')

if __name__=='__main__':
    main()
