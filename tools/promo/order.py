"""An 18 second vertical café quiz recorded from a disposable Japanese lesson."""
import base64
from datetime import datetime, timedelta, timezone
import json
import subprocess
import sys
from listen import BROWSER_CHANNEL, DEST, ROOT, WORK, check_voice, expect, run, serving, sync_playwright, wait_until

CUTS = (0,3200,6400,9200,12200,15200,18000)
STARTS = (350,3500,9300,12350)
WATER, TEA = "すみません、お水をください。", "すみません、お茶をください。"
LINES = (TEA,TEA,WATER,TEA)


def files():
    entries=json.loads((ROOT/"tools/data/counter-lines.json").read_text("utf8"))["ja"]
    sound={item["term"]:item.get("reuse","orders/order-"+item["key"]) for item in entries}
    return [ROOT/"site"/(sound[line]+".mp3") for line in LINES]


def capture(browser,base):
    ctx=browser.new_context(viewport={"width":360,"height":740},device_scale_factor=3,
        has_touch=True,is_mobile=True,service_workers="block",color_scheme="light",
        reduced_motion="reduce",locale="ko-KR",timezone_id="Asia/Seoul")
    try:
        page=ctx.new_page()
        now=datetime(2026,12,29,3,tzinfo=timezone.utc)
        page.clock.set_fixed_time(now)
        page.add_init_script("""window.completed=[];
          const play=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
              this.addEventListener('ended',()=>completed.push(new URL(this.src).pathname),{once:true});
              return play.call(this);
          };""")
        page.goto(base+"?lang=ja")
        f=page.locator
        brand=f(".wordmark .brand-fruit").first.evaluate("el=>el.outerHTML")
        def cafe():
            f("[data-listen-start=shelf]").tap()
            f("[data-ear=counter]").tap()

        def table():
            page.evaluate("document.fonts.ready")
            art=f(".counter-scene")
            art.evaluate("""e=>{
              const img=new Image();
              img.src=getComputedStyle(e).backgroundImage.slice(5,-2);
              return img.decode();
            }""")
            image=f(".counter-table").screenshot(animations="disabled")
            return "data:image/png;base64,"+base64.b64encode(image).decode()

        cafe()
        f("[data-ear=order-start]").tap()
        expect(f("[data-ear=order-pick]").first).to_be_enabled(timeout=15000)
        expect(f(".counter-cup b>span")).to_have_text(["水","お茶","牛乳"])
        quiz=table()
        f("[data-ear=order-play]").tap()
        wait_until(page,"completed.length===2")
        assert page.evaluate("completed")==["/"+file.relative_to(ROOT/"site").as_posix() for file in files()[:2]]
        assert not f(".counter-line").count()
        box=f(".counter-scene").bounding_box()
        page.touchscreen.tap(box["x"]+box["width"]/2,box["y"]+box["height"]*.8)
        expect(f(".counter-cup.correct")).to_have_text("お茶")
        expect(f(".counter-line p").first).to_have_text(TEA)
        answer=table()
        f("[data-ear=exit]").tap()
        page.clock.set_fixed_time(now+timedelta(days=1))
        page.reload()
        cafe()
        expect(f(".counter-table")).to_have_attribute("data-art","1")
        tomorrow=table()
        f("[data-ear=exit]").tap()
        page.goto(base)
        page.evaluate("""logo=>{
            document.body.innerHTML='<main id="film"><header><strong>'+logo+'열매스터디</strong><b>일본어 듣기</b></header>'+
              '<h1></h1><img class="board" alt=""><section><p></p><strong></strong></section><footer></footer></main>';
            document.body.className="";
        }""",brand)
        page.add_style_tag(content=CSS)
        for i,(headline,lead,answer_text,shot) in enumerate((
            ("뭘 시켰을까요?", "① 물　　 ② 차　　 ③ 우유", "귀로 먼저 골라 보세요.", quiz),
            ("한 번 더 들어요", "すみません、＿＿をください。", "빈칸에 어떤 말이 들렸나요?", quiz),
            ("정답은 ② 차", TEA, "실례합니다. 차를 주세요.", answer),
            ("물로 바꾸면?", WATER, "おみず  ·  물", quiz),
            ("다시, 차 한 잔", TEA, "おちゃ  ·  차", answer),
            ("다음 주문은 직접!", "일본어 → 듣고 풀기 → 귤 카페", "study.studioyeolmae.com", tomorrow))):
            page.evaluate("""async ([n,title,lead,caption,shot])=>{
                const top=document.querySelector('#film'), img=top.querySelector('img.board');
                top.dataset.cut=String(n);
                top.querySelector('h1').textContent=title;
                const text=top.querySelector('section p');
                text.lang=n>0 && n<5?'ja':'ko';
                text.textContent=lead;
                const word=lead.match(/お水|お茶/);
                if(word){
                  const mark=document.createElement('mark');
                  mark.textContent=word[0];
                  text.replaceChildren(lead.slice(0,word.index),mark,lead.slice(word.index+2));
                }
                top.querySelector('section strong').textContent=caption;
                top.querySelector('footer').textContent=n===5?'열매스터디':'열매스터디  ·  학습용 합성 음성';
                img.src=shot;
                await img.decode();
                await document.fonts.ready;
            }""",[i,headline,lead,answer_text,shot])
            stage=f("#film")
            assert stage.evaluate("""e=>e.scrollHeight===640 && [...e.querySelectorAll('p,h1,strong,footer')].every(
                s=>s.scrollWidth<=s.clientWidth+1 && s.clientHeight<50)"""),headline
            assert stage.locator('img.board').evaluate(
                'el=>el.complete && el.naturalWidth>=900 && el.clientHeight>220 && el.clientHeight<270')
            assert stage.locator('.brand-fruit').evaluate('el=>el.clientWidth<30 && el.clientHeight<32')
            stage.screenshot(path=WORK/f"order-{i}.png")
    finally:
        ctx.close()


CSS="""
body {margin:0;padding:0}
#film{width:360px;height:640px;box-sizing:border-box;margin:0;padding:38px 24px 46px;
  display:grid;grid-template-rows:32px 71px 258px 98px 76px;align-items:center;
  background:#fff;color:#10213e;font-family:SUIT,'Yu Gothic','Malgun Gothic',sans-serif;
  letter-spacing:-.025em;overflow:hidden;text-align:center}
#film header,#film header strong{display:flex;align-items:center;gap:6px}
#film header{justify-content:space-between;border-bottom:1px solid #d0d8e9;padding:0 0 9px}
#film header strong{font-size:16px;font-weight:840;line-height:1.2}
#film header .brand-fruit{width:23px}
#film header b{font-size:14px;color:#204db8;font-weight:680}
#film h1{font-size:34px;line-height:44px;font-weight:880;letter-spacing:-.05em;text-align:center;white-space:nowrap}
#film img.board{width:100%;display:block}
#film section{display:grid;gap:8px}
#film section p{font-size:20px;line-height:1.35;font-weight:760;white-space:nowrap}
#film [lang=ja]{font-size:19.5px;letter-spacing:0}
#film mark{color:#204fcd;background:#e7efff;text-decoration:underline;text-underline-offset:3px}
#film section strong{font-size:18px;font-weight:620;color:#42536f;line-height:1.4}
#film footer{font-size:13px;font-weight:600;color:#536480;align-self:end;padding-bottom:9px}
#film[data-cut="0"] section p{font-size:22px}
#film:is([data-cut="3"],[data-cut="4"]) section strong{font-size:22px;color:#194cc5}
#film[data-cut="5"] section p{font-size:18px}
#film[data-cut="5"] section strong{color:#194cc5;font-size:21px;font-weight:780;letter-spacing:.005em}
"""


def stamp(ms):
    return f"00:00:{ms//1000:02d},{ms%1000:03d}"


def render():
    tracks=files()
    for source,start,stop in zip(tracks,STARTS,(CUTS[1],CUTS[2],CUTS[4],CUTS[5])):
        length=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration",
            "-of","csv=p=0",str(source)]))
        assert 1.7<length<(stop-start-100)/1000,(source,length)
    segments=[line for i in range(6) for line in
              (f"file 'order-{i}.png'",f"duration {(CUTS[i+1]-CUTS[i])/1000}")]
    (WORK/"order.txt").write_text("\n".join([*segments,"file 'order-5.png'",""]),encoding="utf8")
    sources=[s for file in tracks for s in ("-threads","1","-i",str(file))]
    delay=";".join(f"[{i+1}:a]aresample=48000,adelay={ms}:all=1[a{i}]" for i,ms in enumerate(STARTS))
    mix=delay+(";[a0][a1][a2][a3]amix=inputs=4:normalize=0,volume=.87,apad,atrim=duration=18,"
        "asplit=2[voice][level];[level]aformat=channel_layouts=mono,"
        "showwaves=s=320x72:mode=cline:rate=30:scale=sqrt:colors=0x1847c7:draw=full,format=rgba[wave];"
        "[0:v]fps=30[board];[board][wave]overlay=(W-w)/2:1515:eof_action=pass,format=yuv420p[video]")
    out=DEST/"order-ja.mp4"
    run("ffmpeg","-y","-nostdin","-v","error","-threads","1","-filter_complex_threads","1",
        "-f","concat","-safe","0","-i","order.txt",*sources,"-filter_complex",mix,"-map","[video]","-map","[voice]",
        "-t","18","-c:v","libx264","-preset","veryfast","-threads:v","1","-crf","15",
        "-c:a","aac","-ar","48000","-b:a","128k","-ac","2","-movflags","+faststart",str(out))
    captions=[
        "뭘 시켰을까요? ① 물 ② 차 ③ 우유 [일본어 합성 음성]",
        "같은 주문을 한 번 더 들어 보세요.",
        "② 차 · すみません、お茶をください。",
        WATER+" 실례합니다. 물을 주세요.",
        TEA+" 실례합니다. 차를 주세요.",
        "열매스터디 · 일본어 → 듣고 풀기 → 귤 카페",
    ]
    srt="\n\n".join(f"{i+1}\n{stamp(CUTS[i])} --> {stamp(CUTS[i+1])}\n{line}" for i,line in enumerate(captions))
    out.with_suffix(".srt").write_text(srt+"\n",encoding="utf8",newline="\n")
    check_voice(out,tracks,STARTS)
    # Inspect decoded picture pixels, not just the source or MP4 metadata.
    # Each shot must still contain the orange character and a blue counter.
    for ms in CUTS[:-1]:
        rgb=subprocess.check_output(["ffmpeg","-v","error","-threads","1","-ss",str(ms/1000+.4),
            "-i",str(out),"-filter_threads","1","-vf","scale=180:320,crop=150:100:15:78",
            "-frames:v","1","-pix_fmt","rgb24","-f","rawvideo","-"])
        colors=list(zip(rgb[::3],rgb[1::3],rgb[2::3]))
        assert sum(r>190 and g<175 and b<120 for r,g,b in colors)>680,ms
        assert sum(r<75 and g<125 and b>95 for r,g,b in colors)>580,ms
    info=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(out)]))
    v,a=info["streams"]
    assert (v["width"],v["height"],int(v["nb_frames"]),v["codec_name"])==(1080,1920,540,"h264")
    assert a["codec_name"]=="aac" and abs(float(a["duration"])-18)<.04
    print("ORDER_REEL_OK",out.name,"18 seconds; two listens, reveal, water, tea, next visit",out.stat().st_size)


if __name__=="__main__":
    if "--render-only" not in sys.argv:
        with serving() as local, sync_playwright() as playwright:
            browser=playwright.chromium.launch(channel=BROWSER_CHANNEL,args=["--mute-audio"])
            try:
                capture(browser,local)
            finally:
                browser.close()
    render()
