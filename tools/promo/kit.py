"""Assemble the offline launch folder from verified masters and their public copy."""
import csv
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
    ('review-24','두 번째엔 기억날까요?',24,'릴스 · 쇼츠 · 스레드','처음 4초 동안 뜻을 떠올린 뒤 같은 단어를 다시 맞혀 봐요.'),
    ('quiz-8','일본어 한 단어 퀴즈',8,'스토리 · 릴스','스토리 링크 스티커에 일본어 카드 주소를 넣으세요.'),
    ('sounds-8','A와 apple, 따로 듣기',8,'릴스 · 블로그','앱에 쓰인 세 가지 합성 음성을 담았어요. 소리를 켜고 확인하세요.'),
    ('languages-8','세 언어 둘러보기',8,'카카오톡 · 수업 안내','그림 놀이, 영어 발음, 일본어 단어 카드를 차례로 보여 줍니다.')
]
LINKS=[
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
    language,fragment={'flash-ja':('ja','flash'),'basics-en':('en','basics'),'hangul':('ko','pictures')}.get(campaign,('',''))
    prefix=f'lang={language}&' if language else ''
    suffix='#'+fragment if fragment else ''
    return BASE+f'?{prefix}utm_source={source}&utm_medium={medium}&utm_campaign={campaign}&utm_content={content}{suffix}'

def main():
    files=['poster-a4.pdf','poster-a4.png','cover.png']+[f'swipe-{i}.png' for i in range(1,5)]
    videos=''
    for slug,name,seconds,channel,note in VIDEOS:
        files.extend([slug+'.mp4',slug+'.srt'])
        videos+=f'''<article><video controls playsinline preload="metadata" aria-label="{name}" src="{slug}.mp4"></video>
        <small>{seconds}초　{channel}</small><h3>{name}</h3><p>{note}</p>
        <a download href="{slug}.mp4">영상 저장</a>　<a download href="{slug}.srt">SRT 자막</a></article>'''
    for file in files:
        assert (IN/file).stat().st_size>80,file
        copyfile(IN/file,KIT/file)
    copy=(ROOT/'docs/홍보문구.md').read_text('utf-8')
    sections=[part.strip().split('\n\n',1) for part in copy.split('\n## ')[1:]]
    (KIT/'홍보문구.txt').write_text('\n\n\n'.join('【'+k+'】\n'+v for k,v in sections),encoding='utf-8-sig',newline='\n')
    files.append('홍보문구.txt')
    def block(k,v,mode='copy'):
        return f'<details class="{mode}"><summary>{escape(k)}</summary><div><pre>{escape(v)}</pre><button>복사</button></div></details>'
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
*{box-sizing:border-box}body{margin:auto;background:#fcfbf6;max-width:1180px;padding:0 28px 64px;color:#163f32;font:17px/1.6 "Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
header,nav{display:flex;align-items:center;flex-wrap:wrap;gap:16px}header{padding:18px 0;justify-content:space-between;border-bottom:1px solid #afc5b6}header strong{font-size:22px;letter-spacing:-1px}a{color:#155640;text-decoration-thickness:1px;text-underline-offset:4px}nav a{padding:9px 0;font-size:16px;font-weight:bold;text-decoration:none}nav a:hover{text-decoration:underline}
h1,h2,h3{letter-spacing:-.05em;line-height:1.3}h1{font-size:clamp(36px,5vw,62px);margin:54px 0 8px}h2{margin:59px 0 17px;font-size:30px}h3{font-size:20px;margin:8px 0}small{font-size:14px;color:#526759}p{margin:5px 0 20px;color:#42594d}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:28px 18px}video,img{width:100%;display:block;border-radius:10px;margin-bottom:11px;box-shadow:0 1px 7px #163f3212}video{aspect-ratio:9/16;background:#154935}.grid a{font-size:15px;font-weight:700}article p{font-size:15px;min-height:3.3em}details{border-top:1px solid #bccfc4}summary{cursor:pointer;padding:15px 2px;font-weight:bold}
details div{margin-bottom:14px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:0 0 10px;max-width:720px;word-break:normal}button{font:inherit;color:white;background:#10513e;border:0;cursor:pointer;border-radius:8px;min-height:46px;padding:8px 22px}button:hover{background:#266d54}.print{display:grid;grid-template-columns:180px 1fr;gap:24px;align-items:center;margin:38px 0}li{margin:12px 0}footer{padding-top:20px;border-top:1px solid #bccfc4}a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #d7611e;outline-offset:3px}
@media(max-width:880px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}body{padding-inline:18px}}@media(max-width:540px){.videos{grid-template-columns:1fr}.videos video{max-width:315px;margin:0 auto 10px}.print{grid-template-columns:1fr}.print img{width:200px}h2{margin-top:38px}article p{min-height:0}}
</style>
<header><strong>열매스터디</strong><nav><a href="#films">영상</a><a href="#print">이미지</a><a href="#copy">게시 문구</a><a href="#links">공유 주소</a></nav></header>
<main><h1>이 단어, 무슨 뜻일까요?</h1><p>첫날에는 24초 복습 영상을 스레드에 올리고, 다음 날에는 예문으로 같은 단어를 다시 물어보세요.</p>
<h2 id="films">세로 영상</h2><p>1080 × 1920 · MP4 · 30fps　화면에 안내가 들어 있습니다. SRT는 별도로 자막을 등록할 때 사용하세요.</p>
<div class="grid videos">VIDEOS</div>
<h2 id="print">넘겨 보는 사진 네 장</h2><p>사진을 눌러 저장한 뒤 순서대로 올리세요. <a href="cover.png" download>세로 영상 표지</a></p>
<div class="grid">GALLERY</div>
<section class="print"><a href="poster-a4.pdf"><img src="poster-a4.png" alt="오늘 만난 단어, 내일 다시 만나요. QR 포스터"></a><div><h3>교실과 게시판용 포스터</h3><p>A4 세로, 실제 크기 100%로 인쇄하세요. QR 코드는 열매스터디 메인을 엽니다.</p><a href="poster-a4.pdf">인쇄용 PDF 열기</a>　<a href="poster-a4.png" download>이미지 저장</a></div></section>
<h2 id="copy">게시 문구</h2><p>제목을 펼쳐 문구를 복사하세요. 프로필을 언급한 문구는 아래 주소를 먼저 연결한 뒤 사용하세요. <a href="홍보문구.txt" download>전체 문구 저장</a></p>
COPY
<h2 id="links">공유 주소</h2><p>쇼츠는 채널 프로필, 릴스는 프로필, 스토리는 링크 스티커에 넣으세요. <a href="공유주소.csv" download>주소표 저장</a></p>
LINKS
<h2>첫 일주일</h2><ol><li>첫날에는 일본어 퀴즈를 올립니다. 제목이나 본문에는 답을 미리 쓰지 마세요.</li><li>다음 날에는 예문으로 다시 묻습니다. ‘약속’을 떠올리기 어려웠다면 어떤 단서가 필요했는지 물어보세요.</li><li>사흘째에는 영어 발음 영상을 올리고 영어 연습 주소를 연결하세요. 이미 올린 일본어 영상의 프로필 링크는 유지하세요.</li><li>다섯째 날에는 세 언어 소개와 한글 그림 놀이를 알립니다. 아동의 이름이나 목소리를 수집하지 마세요.</li><li>일주일 뒤에는 게시물별 완주율과 채널별 방문 횟수를 구분해서 비교하세요. 방문 집계로 가입이나 학습 효과를 판단할 수 없습니다.</li></ol>
</main><footer><a href="https://study.studioyeolmae.com/">열매스터디 열기</a>　<a href="https://study.studioyeolmae.com/share/">공유 주소 만들기</a></footer>
<script>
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
</script></html>'''.replace('VIDEOS',videos).replace('GALLERY',gallery).replace('COPY',copy_blocks).replace('LINKS',links)
    (KIT/'index.html').write_text(page,encoding='utf-8',newline='\n')
    files.append('index.html')
    with ZipFile(ROOT/'output/열매스터디-홍보키트.zip','w',ZIP_DEFLATED) as bundle:
        for file in files:
            bundle.write(KIT/file,file)
    print('LAUNCH_KIT_OK',len(files),'files',len(sections),'texts',len(LINKS),'links')

if __name__=='__main__':
    main()
