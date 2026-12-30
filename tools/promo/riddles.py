"""Three vertical audio puzzles based on the actual first three picture cards."""
from hashlib import sha256
from html import escape
import json
import subprocess
import sys

from listen import BROWSER_CHANNEL, DEST, ROOT, WORK, check_voice, expect, run, serving, sync_playwright

# Same three illustrations, different answers. Do not name the object until the reveal.
ORDER = ("umbrella", "hat", "butterfly")
LANG = {"ko": "한글", "ja": "일본어", "en": "영어"}
TARGET = {"ko": "umbrella", "ja": "hat", "en": "butterfly"}
CUTS = (0, 4600, 9200, 11300, 14800, 18000)
STARTS = (240, 4780, 9500, 11480)


def tracks(lang):
    data = json.loads((ROOT/"tools/data/card-voices.json").read_text("utf8"))
    key = lang + "-" + TARGET[lang]
    clue = data["riddles"]["riddle-"+key]
    word = data["clips"]["card-"+key+"-word"]
    sentence = data["clips"]["card-"+key]
    files = []
    for i, line in enumerate([clue, clue, word, sentence]):
        source = ROOT / "site" / line["file"]
        assert line["listening"] == "checked" and line["lang"] == lang
        assert sha256(source.read_bytes()).hexdigest() == line["sha256"]
        duration = float(subprocess.check_output(["ffprobe","-v","error","-show_entries",
            "format=duration","-of","csv=p=0",str(source)]))
        assert .35 < duration < (CUTS[i+1]-STARTS[i]-215)/1000, (source, duration)
        files.append(source)
    return clue, word, sentence, files


CSS = """
body{margin:0;padding:0}
#film{position:relative;box-sizing:border-box;width:360px;height:640px;overflow:hidden;
 background:white;color:#10213d;margin:0;padding:46px 23px 80px;
 text-align:center;font-family:SUIT,"Yu Gothic","Malgun Gothic",sans-serif;letter-spacing:-.02em}
#film header,#film header strong{display:flex;align-items:center;gap:6px}
#film header{justify-content:space-between;border-bottom:1px solid #dce2ec;padding:0 0 10px}
#film header strong{font-size:16px;line-height:1.2;font-weight:860}
#film header b{font-size:14px;color:#234fbe;font-weight:720}
#film header .brand-fruit{width:24px}
#film .riddle-guide{margin:18px auto 4px;width:108px}
#film h1{color:#10213d;font-size:32px;line-height:44px;font-weight:900;margin:0;
 letter-spacing:-.05em;text-align:center;white-space:nowrap}
#film .choices{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px auto 12px}
#film .choices>div{position:relative;border:2px solid #dce2ec;border-bottom-width:4px;
 border-radius:14px;padding:4px;display:flex;justify-content:center;background:#fff}
#film .picture-tile{width:86px;border-radius:8px}
#film .choices b{display:grid;place-items:center;border-radius:50%;background:#10213d;color:white;
 width:24px;height:24px;font-size:15px;font-weight:760;position:absolute;top:-9px;left:-4px;line-height:1}
#film .choices .win{border-color:#2056dd;background:#eaf1ff}
#film .win b{background:#2056dd}
#film .faded .choices>div:not(.win){opacity:.46}
#film section{height:111px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px}
#film p{margin:0;line-height:1.32;font-size:21px;font-weight:780;text-wrap:balance}
#film [lang=ja]{font-size:19px;line-height:1.5;word-break:normal;letter-spacing:0}
#film [lang=en]{font-size:20px;letter-spacing:0}
#film section strong{font-size:17px;font-weight:630;color:#425475;line-height:1.36;text-wrap:balance}
#film mark{background:#e7efff;color:#1645bf;text-decoration:underline;text-underline-offset:3px}
#film footer{position:absolute;top:533px;left:20px;right:20px;font-size:13px;font-weight:600;color:#52627a}
#film [data-cut="2"] p{font-size:29px;color:#1645bf}
#film [data-cut="2"] section strong{font-size:21px}
#film [data-cut="4"] p{font-size:18px}
#film [data-cut="4"] section strong{font-size:22px;color:#1746c2;font-weight:820;letter-spacing:0}
"""


def capture(browser, base, lang):
    clue, noun, sentence, _ = tracks(lang)
    number = ORDER.index(TARGET[lang]) + 1
    ctx = browser.new_context(viewport={"width":360,"height":740},device_scale_factor=3,
        has_touch=True,is_mobile=True,service_workers="block",color_scheme="light",locale="ko-KR")
    try:
        page = ctx.new_page()
        page.goto(base + f"?lang={lang}#picturecards")
        preview = page.locator(".picture-round-preview .picture-tile")
        expect(preview).to_have_count(3)
        entries = page.evaluate("""() => {
          const p=studyCloudLocal.snapshot().profiles[0];
          return PictureCards.model(p,p.studyLang).preview;
        }""")
        words = {e["key"]: e for e in entries}
        assert set(words) == set(ORDER)
        e = words[TARGET[lang]]
        assert (e["reading"] or e["term"]) == noun["spoken"] and e["example"] == sentence["spoken"]
        assert e["term"].casefold() not in clue["spoken"].casefold()
        brand = page.locator(".wordmark .brand-fruit").first.evaluate("e=>e.outerHTML")
        assert page.evaluate("k=>StudyPictureRiddles[k].spoken",lang+"|"+e["key"]) == clue["spoken"]
        ipa = page.evaluate("e=>Spelling.pronunciation(e.term,e.meaning)",e) if lang=="en" else ""
        if lang == "en":
            assert ipa
        page.add_style_tag(content=CSS)
        answer = e["term"]
        pronunciation = e["reading"] or ("/" + ipa.strip("/") + "/" if ipa else "이름을 말해 보세요.")
        detail = escape(clue["spoken"]).replace(escape(clue["anchor"]),"<mark>"+escape(clue["anchor"])+"</mark>")
        tagline = f'{LANG[lang]} 수수께끼'
        steps = [
            ("어떤 그림일까요?", "설명을 듣고 골라 보세요.", "1번, 2번, 3번 중 하나예요.", "ko"),
            ("한 번 더 들어요", detail, clue.get("translation","어떤 물건을 펴는 걸까요?"), lang),
            (f'정답은 {number}번'+('' if lang=="ko" else ' '+e["meaning"]), answer, pronunciation, lang),
            ("문장으로 들어요", e["example"], "" if lang=="ko" else e["translation"], lang),
            ("다음엔 내가 낼래요", "그림 한 판에서 이름을 빼고 말해 봐요.", "study.studioyeolmae.com", "ko"),
        ]
        for n, (heading, line, foot, language) in enumerate(steps):
            reveal = n in (2,3)
            choices = "".join(
                f'<div class="{"win" if reveal and i==number else ""}"><b>{i}</b>'
                f'<span class="picture-tile tile-{words[k]["tile"]}"></span></div>'
                for i,k in enumerate(ORDER,1))
            content = f"""<main id="film">
              <header><strong>{brand}열매스터디</strong><b>{tagline}</b></header>
              <div data-cut="{n}" class="{'faded' if reveal else ''}">
                <i class="riddle-guide"></i><h1>{heading}</h1>
                <div class="choices">{choices}</div>
                <section><p lang="{language}">{line}</p><strong>{foot}</strong></section>
              </div>
              <footer>열매스터디　·　학습용 합성 음성</footer></main>"""
            page.evaluate("""async html=>{
              document.body.innerHTML=html; document.body.className="";
              const assets=document.querySelectorAll(".riddle-guide,.picture-tile");
              await Promise.all([...assets].map(async e=>{
                const img=new Image();img.src=getComputedStyle(e).backgroundImage.slice(5,-2);
                await img.decode();
                if(img.naturalWidth<200)throw Error("Missing illustration");
              }));
              await document.fonts.ready;
            }""", content)
            board = page.locator("#film")
            expect(board.locator(".win")).to_have_count(1 if reveal else 0)
            assert board.evaluate("""e=>e.scrollHeight===640 && e.scrollWidth===360 &&
              e.querySelector("section").getBoundingClientRect().bottom<494 &&
              [...e.querySelectorAll("section,p,h1,strong,footer")].every(
                n=>n.scrollWidth<=n.clientWidth+1 && n.scrollHeight<=n.clientHeight+1)
            """), (n,lang)
            board.screenshot(path=WORK / f"riddle-{lang}-{n}.png",animations="disabled")
    finally:
        ctx.close()


def code(ms):
    return f"00:00:{ms//1000:02d},{ms%1000:03d}"


def render(lang):
    clue, word, example, files = tracks(lang)
    number = ORDER.index(TARGET[lang]) + 1
    shots = []
    for i,(start,end) in enumerate(zip(CUTS,CUTS[1:])):
        shots.extend([f"file 'riddle-{lang}-{i}.png'",f"duration {(end-start)/1000}"])
    manifest = WORK / f"riddle-{lang}.txt"
    manifest.write_text("\n".join([*shots,shots[-2],""]),encoding="utf8")
    inputs = [s for f in files for s in ("-threads","1","-i",str(f))]
    effects = ";".join(f"[{i+1}:a]aresample=48000,adelay={ms}:all=1[a{i}]" for i,ms in enumerate(STARTS))
    # All motion comes from the actual recorded sound. No music behind the example.
    effects += (";[a0][a1][a2][a3]amix=inputs=4:normalize=0,volume=.87,apad,atrim=duration=18,"
                "asplit=2[voice][level];[level]aformat=channel_layouts=mono,"
                "showwaves=s=348x76:mode=cline:rate=30:scale=sqrt:colors=0x2454ca:draw=full,format=rgba[wave];"
                "[0:v]fps=30[board];[board][wave]overlay=(W-w)/2:1498:eof_action=pass,format=yuv420p[video]")
    out = DEST / f"riddle-{lang}.mp4"
    run("ffmpeg","-y","-nostdin","-v","error","-threads","1","-filter_complex_threads","1",
        "-f","concat","-safe","0","-i",manifest.name,*inputs,"-filter_complex",effects,
        "-map","[video]","-map","[voice]","-t","18","-c:v","libx264","-preset","veryfast",
        "-threads:v","1","-crf","15","-c:a","aac","-ar","48000","-b:a","128k","-ac","2",
        "-movflags","+faststart",str(out))
    check_voice(out,files,STARTS)
    captions = [
        f"[{LANG[lang]} 합성 음성] 어떤 그림일까요?\n"+clue["spoken"],
        clue["spoken"]+("\n"+clue["translation"] if lang!="ko" else ""),
        f'{number}번. '+{"ko":"우산","en":"butterfly · 나비","ja":"帽子（ぼうし）· 모자"}[lang],
        example["spoken"]+{"ko":"","en":"\n나비가 꽃 위에 앉아요.","ja":"\n햇볕 아래에서 모자를 써요."}[lang],
        "열매스터디 · 그림 한 판\nstudy.studioyeolmae.com",
    ]
    srt = "\n\n".join(f"{i+1}\n{code(CUTS[i])} --> {code(CUTS[i+1])}\n{s}" for i,s in enumerate(captions))
    out.with_suffix(".srt").write_text(srt+"\n",encoding="utf8",newline="\n")
    info = json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(out)]))
    video,audio = info["streams"]
    assert (video["width"],video["height"],int(video["nb_frames"]),video["codec_name"]) == (1080,1920,540,"h264")
    assert audio["codec_name"]=="aac" and abs(float(audio["duration"])-18)<.04
    print("PICTURE_RIDDLE_REEL_OK",lang,word["spoken"],out.stat().st_size)


if __name__ == "__main__":
    selected = [arg for arg in sys.argv[1:] if arg in LANG] or list(LANG)
    if "--render-only" not in sys.argv:
        with serving() as local, sync_playwright() as pw:
            browser = pw.chromium.launch(channel=BROWSER_CHANNEL,args=["--mute-audio"])
            try:
                for lang in selected:
                    capture(browser,local,lang)
            finally:
                browser.close()
    if "--capture-only" not in sys.argv:
        for lang in selected:
            render(lang)
