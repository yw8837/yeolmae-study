"""Two 12-second practice clips from an isolated copy of the live study interface."""
import base64
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tests"))
from browser import BROWSER_CHANNEL, expect, serving, sync_playwright, wait_until

WORK = ROOT / "output" / "word-trip-qa" / "shorts"
DEST = ROOT / "marketing" / "listening"
DEST.mkdir(parents=True, exist_ok=True)
WORK.mkdir(parents=True, exist_ok=True)

# The isolated test clock picks the day's pair. Both answers and both
# pronunciation explanations below are read from the actual quiz.
PAIRS = {
    "ja": ("일본어", "2027-01-16", "미용실일까, 병원일까?", "한 박 차이, 들렸나요?",
           ("びよういん", "びょういん"), ("미용실", "병원"), ("kana-05","core-ja0-177")),
    "en": ("영어", "2027-01-17", "fool일까, full일까?", "full은 입에 힘을 빼요.",
           ("fool","full"), ("바보","가득 찬"), ("pair-fool","pair-full"))
}


def capture(browser, base, lang):
    label, day, question, tip, pair, meanings, ids = PAIRS[lang]
    ctx = browser.new_context(viewport={"width":360, "height":740}, device_scale_factor=3,
        reduced_motion="reduce", color_scheme="light", timezone_id="Asia/Seoul",
        has_touch=True, is_mobile=True, service_workers="block")
    page = ctx.new_page()
    try:
        page.clock.set_fixed_time(datetime.fromisoformat(day).replace(hour=1, tzinfo=timezone.utc))
        page.goto(base + "?lang=" + lang)
        start=page.locator("[data-daily-sound]")
        expect(start).to_have_attribute("data-daily-sound",lang)
        expect(start.locator("small")).to_have_text(" · ".join(reversed(pair)))
        brand=page.locator(".wordmark .brand-fruit").first.evaluate("s=>s.outerHTML")
        page.evaluate("""() => {
          Math.random=()=>.25;
          window.takes=[];
          const play=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
            const name=new URL(this.src).pathname.split('/').pop();
            takes.push({player:this,name});
            return play.call(this);
          };
        }""")
        start.tap()
        card=page.locator("dialog.sound-guide")
        expect(card).to_be_visible()
        def hear(n,idx):
            wait_until(page,"n=>takes.length===n && takes.at(-1).player.ended",arg=n)
            assert page.evaluate("takes.at(-1).name")==ids[idx]+".mp3"
        def snap():
            page.evaluate("document.fonts.ready")
            assert card.evaluate("e=>e.scrollHeight<=e.clientHeight+1")
            return "data:image/png;base64,"+base64.b64encode(card.screenshot(omit_background=True)).decode()
        hear(1,1)
        expect(card.locator("[data-pair] b")).to_have_text(list(pair))
        expect(card.locator("[data-pair]").last).to_contain_text(meanings[1])
        quiz=snap()
        card.locator('[data-sound="again"]').tap()
        hear(2,1)
        card.locator("[data-pair]").last.tap()
        expect(card.locator(".sound-win")).to_contain_text(pair[1])
        reveal=snap()
        active=[]
        for i in (0,1):
            button=card.locator("[data-pair]").nth(i)
            button.tap()
            expect(button).to_have_attribute("data-playing","",timeout=10000)
            active.append(snap())
            hear(i+3,i)
        # Render typography separately from the captured interface.
        # A public link should land on the matching language. Only a
        # local stub receives the anonymous campaign tags.
        for platform,content in (("threads","post"),("instagram","story")):
            hits=[]
            campaign="jlpt" if lang=="ja" else "english"
            def receive(route):
                hits.append(route.request.post_data_json)
                route.fulfill(status=204)
            page.route("**/api/campaign-visit",receive)
            query=f"?lang={lang}&utm_source={platform}&utm_medium=social&utm_campaign={campaign}&utm_content={content}"
            page.goto(base+query)
            expect(start).to_have_attribute("data-daily-sound",lang)
            assert hits==[{"source":platform,"medium":"social","campaign":campaign,"content":content}],hits
            page.unroute("**/api/campaign-visit",receive)
        page.goto(base)
        page.evaluate("""brand=>{
          document.body.innerHTML='<main id="studio"><header><strong>'+brand+'열매스터디</strong><span></span></header><h1></h1><div class="quiz"><img></div><footer><div></div><span></span></footer></main>';
          document.body.className="";
        }""",brand)
        page.add_style_tag(content=CSS)
        for i,(headline,subline,sound,shot) in enumerate([
                (question,"소리를 두 번 들려드릴게요.","",quiz),
                (question,"한 번 더 들어 보세요.","",quiz),
                ("정답은 병원이에요." if lang=="ja" else "정답은 full이에요.","이번엔 둘 다 들어 보세요.","",reveal),
                (pair[0],meanings[0],pair[0],active[0]),
                (pair[1],meanings[1],pair[1],active[1]),
                (tip,label+"  ›  소리 맞히기","",reveal)]):
            page.evaluate("""([label,h,sub,sound,shot,i])=>{
              const stage=document.querySelector('#studio'), img=stage.querySelector('.quiz img');
              stage.querySelector('header span').textContent=label+' 듣기';
              const t=stage.querySelector('h1');
              t.textContent=h;
              t.lang=sound?label==='일본어'?'ja':'en':'ko';
              stage.querySelector('footer div').textContent=sub;
              stage.querySelector('footer span').textContent='study.studioyeolmae.com';
              stage.dataset.step=String(i);
              img.src=shot;
              return img.decode();
            }""",[label,headline,subline,sound,shot,i])
            page.evaluate("document.fonts.ready")
            assert page.locator("#studio h1").evaluate("e=>e.scrollWidth<=e.clientWidth+1 && e.clientHeight<=50"),headline
            stage=page.locator("#studio")
            stage.screenshot(path=WORK/f"{lang}-{i}.png")
    finally:
        ctx.close()

CSS = """
body {margin:0;padding:0}
#studio{
  width:360px;height:640px;max-width:none;display:grid;position:relative;
  grid-template-rows:32px 51px 364px 78px;row-gap:7px;
  margin:0;padding:39px 27px 55px;box-sizing:border-box;
  font-family:SUIT,'Yu Gothic','Malgun Gothic',sans-serif;
  color:#10213e;background:#fff;overflow:hidden;letter-spacing:-.02em
}
#studio header,#studio header strong {display:flex;align-items:center;gap:5px}
#studio header{justify-content:space-between;border-bottom:1px solid #cbd7ed;padding:0 0 9px}
#studio header strong {font-size:15px;font-weight:860;line-height:1}
#studio header .brand-fruit{width:20px;height:20px}
#studio header span{font-size:14px;font-weight:640;color:#2654bb}
#studio h1 {font:830 30px/46px SUIT,'Yu Gothic','Malgun Gothic',sans-serif;
  height:46px;margin:auto 0;letter-spacing:-.04em;white-space:nowrap;text-align:center}
#studio h1[lang="ja"], #studio h1[lang="en"]{font-size:36px;color:#1948bf;letter-spacing:0}
#studio .quiz{display:flex;justify-content:center;align-items:center;min-height:0;}
#studio .quiz img{display:block;width:auto;height:auto;max-width:100%;max-height:100%;
  border-radius:21px;box-shadow:0 0 0 1.5px #c5d4ec,0 5px 0 #e6efff}
#studio footer {text-align:center;align-self:center;display:grid;gap:5px}
#studio footer div{font-size:19px;line-height:26px;font-weight:770;color:#173f9a}
#studio footer span{font-size:13px;color:#52647f;line-height:1.45}
#studio[data-step="5"] footer span{font-size:17px;letter-spacing:.01em;color:#10213e;font-weight:760}
"""

def run(*cmd, **kw):
    subprocess.run(cmd, check=True, cwd=WORK, **kw)



def check_voice(out,files,starts):
    # Decode the encoded movie too. A silent stream, mislabelled answer or
    # cut-off syllable must not pass just because the MP4 metadata is correct.
    from array import array
    def pcm(file):
        samples=array("f")
        samples.frombytes(subprocess.check_output(["ffmpeg","-v","error","-threads","1","-i",
            str(file),"-map","0:a:0","-ac","1","-ar","48000","-f","f32le","-"]))
        return samples
    track=pcm(out)
    assert .05 < max(map(abs,track)) < .99
    for src,start in zip(files,starts):
        word=pcm(src)
        offset=start*48
        part=track[offset:offset+len(word)]
        power=sum(x*x for x in part)*sum(y*y for y in word)
        match=sum(x*y for x,y in zip(part,word))/power**.5 if power else 0
        assert match>.96, (src.name,start,match)
        assert max(map(abs,track[offset+len(word)+4800:offset+len(word)+9600]))<.01
    print("PRONUNCIATION_ALIGNED",out.name,len(files))


def render(lang):
    label, day, question, tip, pair, meanings, ids = PAIRS[lang]
    images = [WORK/f"{lang}-{i}.png" for i in range(6)]
    # Keep complete takes at their original speed. Pauses let people answer
    # before the two words are identified. No music or synthetic effects.
    starts = [350,2450,6150,8100]
    files=[ROOT/"site"/"voices"/(ids[i]+".mp3") for i in (1,1,0,1)]
    section=[0,2,4,6,8,10,12]
    for file, ms, limit in zip(files,starts,[2000,4000,8000,10000]):
        length=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration",
            "-of","csv=p=0",str(file)]))
        assert 450 < length*1000 < limit-ms-80, (file.name,length)
    sequence=[line for shot in images for line in (f"file '{shot.name}'","duration 2.0")]
    (WORK/f"{lang}.txt").write_text("\n".join([*sequence,f"file '{images[-1].name}'",""]),encoding="utf-8")
    inputs=[v for file in files for v in ("-threads","1","-i",str(file))]
    delay=";".join(f"[{i+1}:a]aresample=48000,adelay={ms}:all=1[a{i}]" for i,ms in enumerate(starts))
    mix=delay+";[a0][a1][a2][a3]amix=inputs=4:normalize=0,volume=.87,apad,atrim=duration=12[voice]"
    out=DEST/f"listen-{lang}.mp4"
    run("ffmpeg","-y","-nostdin","-loglevel","error","-threads","1","-filter_complex_threads","1",
        "-f","concat","-safe","0","-i",f"{lang}.txt",*inputs,"-filter_complex",mix,"-map","0:v","-map","[voice]",
        "-filter_threads","1","-vf","fps=30,format=yuv420p","-t","12","-c:v","libx264","-preset","veryfast",
        "-threads:v","1","-crf","15","-c:a","aac","-ar","48000","-b:a","128k","-ac","2",
        "-movflags","+faststart",str(out))
    cues=[f"{question} [AI 합성 음성]", "한 번 더 들어 보세요.",
          f"정답은 {pair[1]} ({meanings[1]})",f"{pair[0]} · {meanings[0]}",f"{pair[1]} · {meanings[1]}",
          f"열매스터디 · {label} → 소리 맞히기"]
    srt="\n\n".join(f"{i+1}\n00:00:{section[i]:02d},000 --> 00:00:{section[i+1]:02d},000\n{cue}" for i,cue in enumerate(cues))
    out.with_suffix(".srt").write_text(srt+"\n",encoding="utf8",newline="\n")
    info=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(out)]))
    v,a=info["streams"]
    assert (v["width"],v["height"],v["codec_name"],int(v["nb_frames"]))==(1080,1920,"h264",360)
    assert a["codec_name"]=="aac" and int(a["sample_rate"])==48000 and abs(float(a["duration"])-12)<.04
    check_voice(out,files,starts)
    print("LISTEN_VIDEO_OK",lang,question,"12s",out.stat().st_size)

if __name__=="__main__":
    if "--render-only" not in sys.argv:
        with serving() as base,sync_playwright() as tool:
            browser=tool.chromium.launch(channel=BROWSER_CHANNEL,args=["--mute-audio"])
            try:
                for tag in PAIRS: capture(browser,base,tag)
            finally:
                browser.close()
    for tag in PAIRS:render(tag)
