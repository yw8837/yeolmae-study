"""Film the product, using only the app's original artwork and anonymous captures."""
import io
import json
import math
import subprocess
import sys
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'output/promo'
STORY = OUT / 'story'
SHOTS = OUT / 'captures'
W, H, FPS = 1080, 1920, 30
NAVY = '#10213E'
WHITE = '#FFFFFF'
TANGERINE = '#FF681F'
BLUE = '#184BC6'
YELLOW = '#FFCE61'
SKY = '#EAF2FF'
FONT = TTFont(ROOT / 'site/fonts/SUIT-Variable.woff2')
FONT.flavor = None
BINARY = io.BytesIO()
FONT.save(BINARY)
BINARY = BINARY.getvalue()
JP = Path('C:/Windows/Fonts/YuGothB.ttc')
steps = json.loads((STORY / 'steps.json').read_text('utf-8'))
assert steps['word']['term']=='約束' and steps['word']['meaning']=='약속'
targets = {s['image'].split('.')[0]: s['box'] for s in steps['steps']}
sounds = json.loads((SHOTS/'steps.json').read_text('utf-8'))['sounds']
SOUND_FRAME=(168,531)
assert len(sounds)==3
assert all(SOUND_FRAME[0]<b["y"] and b["y"]+b["height"]<SOUND_FRAME[1] for b in sounds)

def sat(t):
    return max(0., min(1., t))

def smooth(t):
    x = sat(t)
    return x*x*(3-2*x)

def pop(t):
    x = sat(t)-1
    return 1 + 2.3*x**3 + 1.3*x*x

@lru_cache(100)
def font(size, weight, ja):
    if ja:
        return ImageFont.truetype(str(JP), size)
    f=ImageFont.truetype(io.BytesIO(BINARY),size)
    f.set_variation_by_axes([weight])
    return f

@lru_cache(150)
def label(s, size, color, weight=850, ja=False, spacing=-1):
    f=font(size,weight,ja)
    advance=[f.getlength(ch)+spacing for ch in s]
    im=Image.new('RGBA',(round(sum(advance))+size, size*3))
    d=ImageDraw.Draw(im)
    x=size/2
    for ch,dx in zip(s,advance):
        d.text((round(x),size),ch,font=f,fill=color,anchor='lm')
        x+=dx
    return im.crop(im.getbbox())

def place(im,sprite,x,y,scale=1.,angle=0.):
    if scale<.02:
        return
    if abs(scale-1)>.001:
        sprite=sprite.resize((max(1,round(sprite.width*scale)),max(1,round(sprite.height*scale))),Image.Resampling.BICUBIC)
    if angle:
        sprite=sprite.rotate(angle,Image.Resampling.BICUBIC,expand=True)
    im.paste(sprite,(round(x-sprite.width/2),round(y-sprite.height/2)),sprite)

def title(im,s,y,size,color=NAVY,weight=850,x=540,scale=1.,ja=False,spacing=-1):
    sprite=label(s,size,color,weight,ja,spacing)
    assert sprite.width<970,(s,sprite.width)
    place(im,sprite,x,y,scale)

# Use the same language and feedback drawings as the current app.
@lru_cache(6)
def portrait(name):
    large=name in ('ja','win')
    path='travelers.webp' if large else 'buddy.webp'
    with Image.open(ROOT/'site'/path) as atlas:
        w,h=atlas.width//(2 if large else 3),atlas.height//2
        i={'ja':2,'win':3,'cheer':2,'look':1,'hear':3,'read':4}[name]
        x,y=i%(atlas.width//w)*w,i//(atlas.width//w)*h
        return atlas.crop((x,y,x+w,y+h)).convert('RGBA')

def sprite(im,x,y,t,width,pose):
    image=portrait(pose)
    place(im,image,x,y+round(6*math.sin(t*3)),width/image.width)

def sheet(color):
    return Image.new('RGB',(W,H),color)

@lru_cache(2)
def brand(color):
    txt=label('열매스터디',50,color,880,False,-2)
    icon=Image.open(ROOT/'site/icon-192.png').convert('RGBA')
    im=Image.new('RGBA',(txt.width+78,72))
    im.paste(icon.resize((70,70),Image.Resampling.LANCZOS),(0,0))
    im.paste(txt,(78,(72-txt.height)//2))
    return im

def spark(im,x,y,t,s,color):
    a=t*2.4
    pts=[]
    for i in range(8):
        b=a+i*math.pi/4
        r=s*(1 if i%2==0 else .31)*(.86+.14*math.sin(t*6))
        pts.append((x+r*math.sin(b),y+r*math.cos(b)))
    ImageDraw.Draw(im).polygon(pts,fill=color)

def swash(im,x,y,w,t,c):
    n=round(80*sat(t))
    if n>1:
        pts=[(x-w/2+w*j/80,y-13*math.sin(j/80*math.pi)-j/10) for j in range(n)]
        ImageDraw.Draw(im).line(pts,fill=c,width=18,joint='curve')

@lru_cache(16)
def app(name,start,end):
    # The framing changes, but the interface pixels and true button positions stay intact.
    source=STORY if name in targets else SHOTS
    original=Image.open(source/(name+'.png')).convert('RGB')
    assert original.size==(1170,2532)
    rect=original.crop((0,3*start,1170,3*end))
    w=900
    h=round((end-start)*w/390)
    rect=rect.resize((w,h),Image.Resampling.LANCZOS)
    mask=Image.new('L',(w,h))
    ImageDraw.Draw(mask).rounded_rectangle((0,0,w-1,h-1),radius=45,fill=255)
    margin=44
    board=Image.new('RGBA',(w+2*margin,h+2*margin))
    shadow=Image.new('L',board.size)
    shadow.paste(mask,(margin,margin+12))
    board.putalpha(shadow.filter(ImageFilter.GaussianBlur(16)).point(lambda a:round(a*.17)))
    board.paste(rect,(margin,margin),mask)
    return board

def window(im,name,start,end,y,t,duration,tap=True):
    card=app(name,start,end)
    beat=duration-t
    zoom=smooth((.70-beat)/.48) if tap else 0
    z=.97+.03*pop(t/.23)+.042*zoom
    cy=y+round(23*(1-smooth(t/.20)))
    cx=517
    place(im,card,cx,cy,z)
    if tap and 0<=beat<.65:
        box=targets[name]
        assert start<=box["y"] and box["y"]+box["height"]<=end, (name,box)
        factor=900*z/390
        dx=box['x']+box['width']*(.78 if name=='marked' else .5)-195
        dy=box['y']+box['height']/2-(start+end)/2
        x,y=cx+factor*dx,cy+factor*dy
        p=1-beat/.65
        overlay=Image.new('RGBA',(W,H))
        d=ImageDraw.Draw(overlay)
        radius=34+53*smooth(p)
        d.ellipse((x-radius,y-radius,x+radius,y+radius),outline=(249,127,37,round(255*(1-p*p))),width=9)
        r=32-10*smooth(p)
        d.ellipse((x-r,y-r,x+r,y+r),fill=(251,160,53,180),outline='white',width=5)
        im.paste(overlay,(0,0),overlay)

def intro(t):
    im=sheet(WHITE)
    sprite(im,526,1325,t,850,'ja')
    place(im,brand(NAVY),540,213)
    title(im,'무슨 뜻일까요?',400,86,scale=.96+.04*pop(t/.28))
    swash(im,540,860,618,(t-.23)*2.8,TANGERINE)
    title(im,'約束',665,288,NAVY,ja=True,scale=.86+.14*pop(t/.32))
    title(im,'일본어   /   JLPT N4',947,42,NAVY,700,spacing=0)
    spark(im,135,610,t,34,'#E8822F')
    spark(im,905,772,t+.4,32,'#E8822F')
    return im

def finish(t,topic='단어 카드'):
    im=sheet(NAVY)
    sprite(im,525,1357,t,794,'win')
    place(im,brand(WHITE),540,247)
    title(im,'한 판 더 해 볼까요?',487,98,WHITE,900,spacing=-4,scale=.94+.06*pop(t/.28))
    title(im,'한글   ·   영어   ·   일본어',661,51,YELLOW,700)
    text='로그인 없이 ‘'+topic+'’부터' if topic else '로그인 없이 시작해요'
    title(im,text,843,61,WHITE)
    title(im,'study.studioyeolmae.com',971,55,WHITE,700,spacing=0)
    return im

def app_scene(name,t,duration,lines,detail,bg,start,end,tap=True):
    im=sheet(bg)
    dark=bg==NAVY
    color=WHITE if dark else NAVY
    accent=YELLOW if dark else BLUE
    place(im,brand(color),517,195,.88)
    for i,line in enumerate(lines):
        title(im,line,338+i*115+round(19*(1-smooth((t-.04*i)/.21))),87,
              color if i==0 else accent,870,x=517,spacing=-3)
    h=(end-start)*900/390
    y=round(1006+max(0,900-h)*.02)
    window(im,name,start,end,y,t,duration,tap)
    title(im,detail,round(max(y+h/2+66,1460)),39,color,660,x=517,spacing=-1)
    # A small animated character occupies the bottom area under player controls.
    pose={'done':'cheer','reveal':'cheer','review':'look','alphabet':'hear','picture':'hear'}.get(name,'read')
    sprite(im,524,1710,t,195,pose)
    spark(im,350,1705,t,27,TANGERINE)
    spark(im,697,1665,t+.4,21,TANGERINE)
    return im

def sound_example(key,t):
    idx=['letter','apple','ant'].index(key)
    im=sheet([WHITE,SKY,WHITE][idx])
    place(im,brand(NAVY),517,204,.89)
    title(im,['글자 이름은?','사과는 영어로?','같은 소리로 시작해요'][idx],340,76,NAVY,x=517,spacing=-2)
    title(im,['A','apple','ant'][idx],531,170,BLUE,x=517,scale=.87+.13*pop(t/.23))
    # The highlight follows the measured location of each filmed control.
    start,end=SOUND_FRAME
    place(im,app('alphabet',start,end),517,1075,.97)
    box=sounds[idx]
    factor=900/390*.97
    x=517+round((box["x"]+box["width"]*.5-195)*factor)
    y=1075+round((box["y"]+box["height"]*.5-(start+end)*.5)*factor)
    z=pop(t/.26)
    if z>.01:
        ring=ImageDraw.Draw(im)
        rx,ry=(box["width"]*factor/2+3)*z,(box["height"]*factor/2+4)*z
        ring.rounded_rectangle((x-rx,y-ry,x+rx,y+ry),radius=30,outline=TANGERINE,width=9)
    title(im,'열매스터디  ·  AI 합성 음성',1546,39,NAVY,680,x=517)
    sprite(im,517,1736,t,171,'hear')
    return im

def scene(key,t,duration):
    if key in ('letter','apple','ant'): return sound_example(key,t)
    if key=='pronunciation': return finish(t,'글자·발음')
    if key=='intro': return intro(t)
    if key=='finish': return finish(t)
    if key=='general': return finish(t,'')
    if key=='answer':
        return app_scene(key,t,duration,['뜻은 ‘약속’','헷갈렸다면?'],'‘다시 볼래요’를 눌러 두세요',NAVY,244,642)
    if key=='marked':
        return app_scene(key,t,duration,['다시 볼 단어가','첫 화면에 모여요'],'‘복습하기’를 누르면 돼요',WHITE,122,506,duration>2)
    if key=='review':
        return app_scene(key,t,duration,['한 번 더!','무슨 뜻이었죠?'],'뜻을 떠올리고 카드를 열어 보세요',SKY,253,641)
    if key=='reveal':
        return app_scene(key,t,duration,['약속, 맞아요.','혼자 답했다면?'],'‘먼저 떠올렸어요’를 눌러요',NAVY,244,642)
    if key=='done':
        return app_scene(key,t,duration,['오늘 표시한','한 장, 복습 끝!'],'저장한 카드를 모두 확인했어요',WHITE,237,538,False)
    if key=='picture':
        return app_scene(key,t,duration,['글자를 몰라도','그림을 콕!'],'한글  ·  듣고 그림 찾기',WHITE,111,473,False)
    if key=='alphabet':
        return app_scene(key,t,duration,['A와 apple,','따로 들어요'],'영어  ·  글자와 발음',SKY,*SOUND_FRAME,False)
    if key=='front':
        return app_scene(key,t,duration,['단어를 보고','뜻을 떠올려요'],'일본어  ·  단어 카드',NAVY,251,642,False)
    raise KeyError(key)

cuts={
    'sounds-8':[(2,'letter'),(4,'apple'),(6,'ant'),(8,'pronunciation')],
    'review-24':[(4,'intro'),(7,'answer'),(10,'marked'),(13.5,'review'),(16,'reveal'),(20,'done'),(24,'finish')],
    'quiz-8':[(2,'intro'),(4,'answer'),(6,'marked'),(8,'finish')],
    'languages-8':[(2,'picture'),(4,'alphabet'),(6,'front'),(8,'general')]
}

def frame(cut,t):
    start=0.
    for end,key in cuts[cut]:
        if t<end:
            im=scene(key,t-start,end-start)
            # A quick orange page edge leads into the final brand frame.
            if key in ('done','marked','front') and end in (6,20) and end-t<.25:
                x=round(W*(1-smooth(1-(end-t)/.25)))
                ImageDraw.Draw(im).rectangle((x,0,W,H),fill=TANGERINE)
            if key in ('finish','general') and t-start<.23:
                x=round(W*smooth((t-start)/.23))
                ImageDraw.Draw(im).rectangle((x,0,W,H),fill=TANGERINE)
            return im
        start=end
    raise ValueError(t)

def stamp(s):
    ms=round(s*1000)
    return '00:00:%02d,%03d'%(ms//1000,ms%1000)

def encode(cut):
    seq=cuts[cut]
    length=seq[-1][0]
    wav=OUT/('music.wav' if length==24 else 'short.wav')
    ff=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s:v','1080x1920','-r',str(FPS),'-i','pipe:0','-i',str(wav),
        '-map','0:v','-map','1:a','-af','volume=1.65dB','-c:v','libx264','-preset','veryfast','-threads','2','-crf','17','-vf','scale=out_color_matrix=bt709,format=yuv420p',
        '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',str(OUT/(cut+'.mp4'))]
    if cut=='sounds-8':
        # Give each word its own two seconds. The end sting starts after the words.
        j=ff.index('-map')
        files=[]
        for term in ('letter-A','apple','ant'):
            files.extend(['-i',str(ROOT/'tools/data/alphabet'/(term+'.mp3'))])
        chain=("[1:a]afade=t=in:st=6:d=0.20,volume=0.5[bed];"
               "[2:a]aresample=48000,adelay=320:all=1[letter];"
               "[3:a]aresample=48000,adelay=2320:all=1[apple];"
               "[4:a]aresample=48000,adelay=4320:all=1[ant];"
               "[bed][letter][apple][ant]amix=inputs=4:duration=first:normalize=0,"
               "loudnorm=I=-16.5:TP=-1.6:LRA=7,aresample=48000[out]")
        ff=ff[:j]+files+['-filter_complex',chain,'-map','0:v','-map','[out]']+ff[ff.index('-c:v'):]
    with subprocess.Popen(ff,stdin=subprocess.PIPE) as proc:
        for i in range(round(length*FPS)):
            proc.stdin.write(frame(cut,i/FPS).tobytes())
        proc.stdin.close()
        if proc.wait(): raise RuntimeError(cut)
    print('Rendered',cut,flush=True)
    # Optional accessibility text tracks describe the same on-screen sequence.
    descriptions={
        'letter':'글자 이름은? A. [AI 합성 음성]',
        'apple':'사과는 영어로? apple.',
        'ant':'같은 소리로 시작해요. ant.',
        'pronunciation':'열매스터디. 로그인 없이 글자와 발음부터.',
        'intro':'일본어 約束, 무슨 뜻일까요?',
        'answer':'뜻은 약속. 헷갈렸다면 ‘다시 볼래요’를 눌러 두세요.',
        'marked':'첫 화면에 모인 단어를 ‘복습하기’로 열어요.',
        'review':'한 번 더! 約束, 무슨 뜻이었죠?',
        'reveal':'약속, 맞아요. 혼자 답했다면 ‘먼저 떠올렸어요’를 눌러요.',
        'done':'오늘 표시한 한 장, 복습 끝! 저장한 카드를 모두 확인했어요.',
        'finish':'한 판 더 해 볼까요? 로그인 없이 ‘단어 카드’부터. study.studioyeolmae.com',
        'general':'한 판 더 해 볼까요? 로그인 없이 시작해요. study.studioyeolmae.com',
        'picture':'한글. 소리를 듣고 그림을 골라요.',
        'alphabet':'영어. A와 apple을 따로 들어요.',
        'front':'일본어. 단어를 보고 뜻을 떠올려요.'}
    with (OUT/(cut+'.srt')).open('w',encoding='utf-8',newline='\n') as f:
        start=0
        for i,(end,key) in enumerate(seq):
            f.write(('\n' if i else '')+str(i+1)+'\n'+stamp(start)+' --> '+stamp(end)+'\n'+descriptions[key]+'\n')
            start=end

def covers():
    # Four static 4:5 swipe panels, with all information above operating system overlays.
    pages=[('intro',2.6),('answer',2.8),('marked',2.5),('finish',4)]
    for i,(name,dur) in enumerate(pages):
        im=scene(name,.85,dur)
        if name in ('intro','finish'):
            # Leave room for the full illustration underneath the quiz.
            panel=sheet(WHITE if name=='intro' else NAVY).crop((0,0,W,1350))
            panel.paste(im.crop((0,139,W,1027)),(0,0))
            sprite(panel,540,1116,0,610,'ja' if name=='intro' else 'win')
            im=panel
        else:
            panel=sheet(NAVY if name=='answer' else WHITE).crop((0,0,W,1350))
            content=im.crop((0,115,1080,1585)).resize((960,1307),Image.Resampling.LANCZOS)
            panel.paste(content,(60,22))
            im=panel
        im.save(OUT/f'swipe-{i+1}.png')
    intro(1.27).save(OUT/'cover.png')

def proof():
    frames=[.5,5.4,9.8,12.1,15.87,18.3,22.2]
    frames+=[25,27,29]
    board=Image.new('RGB',(5*270,2*480))
    for i,t in enumerate(frames):
        im=frame('review-24',t) if t<24 else frame('languages-8',t-24)
        board.paste(im.resize((270,480),Image.Resampling.LANCZOS),(270*(i%5),480*(i//5)))
    board.save(OUT/'proof.png')
    covers()
    grid=Image.new('RGB',(1200,375))
    for i in range(4):
        grid.paste(Image.open(OUT/f'swipe-{i+1}.png').resize((300,375),Image.Resampling.LANCZOS),(300*i,0))
    grid.save(OUT/'swipe-proof.png')

if __name__=='__main__':
    proof()
    if '--proof' not in sys.argv:
        for cut in cuts:
            if len(sys.argv)==1 or cut in sys.argv: encode(cut)
