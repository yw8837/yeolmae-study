"""Render two Japanese listening posts using the exact words, outfits and recordings in the app."""
from hashlib import sha256
from html import escape
from shutil import copyfile
import json
import subprocess
import sys

from listen import BROWSER_CHANNEL, ROOT, WORK, check_voice, expect, run, serving, sync_playwright
from riddles import code

DEST = ROOT / "marketing" / "wardrobe"
# A cut starts at the given millisecond. The child sees the same art on both
# days, but the order changes. No captions or hints are put into the picture
# before the answer. The sidecar captions remain available from the start.
HAT, STAR = "trail", "space"
TERMS = {HAT: ("모자", "帽子", "ぼうし"), STAR: ("별", "星", "ほし")}
ORDER = {1: (HAT, STAR), 2: (STAR, HAT)}
EXAMPLE, MEANING = "日なたで帽子をかぶります。", "햇볕 아래에서 모자를 써요."
CUTS = {
    1: (0, 2000, 4200, 7400, 10800, 12600, 14600, 18000),
    2: (0, 3200, 6400, 9000, 12600, 15000, 17400, 21000),
}
PLAY = {
    1: [(320, HAT), (2180, HAT), (4580, HAT), (7780, STAR), (10980, HAT), (12780, STAR)],
    2: [(320, "line"), (3420, "line"), (6670, HAT), (9240, "line"), (12900, STAR), (15250, STAR)],
}


def tracks(*, probe=True):
    data = ROOT / "tools" / "data"
    core = json.loads((data / "course-voices.json").read_text("utf8"))["clips"]
    card = json.loads((data / "card-voices.json").read_text("utf8"))["clips"]["card-ja-hat"]
    assert card["spoken"] == EXAMPLE and card["listening"] == "checked"
    paths = {"line": (card, card["file"])}
    for suit, key in [(HAT, "core-ja0-159"), (STAR, "core-ja1-243")]:
        line = core[key]
        assert (line["term"], line["spoken"]) == TERMS[suit][1:]
        paths[suit] = line, f"voices/{key}.mp3"
    sources = {}
    for name, (row, path) in paths.items():
        audio = ROOT / "site" / path
        assert row["lang"] == "ja" and sha256(audio.read_bytes()).hexdigest() == row["sha256"]
        if probe:
            duration = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
                             "format=duration", "-of", "csv=p=0", str(audio)]))
            assert abs(duration*1000 - row["ms"]) < 80
        sources[name] = audio
    for day, slots in PLAY.items():
        for (start, name), a, b in zip(slots, CUTS[day][:-2], CUTS[day][1:-1], strict=True):
            assert a+150 <= start and start+paths[name][0]["ms"]+240 <= b
    return sources


def steps(day):
    prompt = "모자일까, 별일까?" if day == 1 else "어느 말이 들려요?"
    initial = "단어를 듣고 번호를 골라요." if day == 1 else "문장에서 어제 배운 말을 찾아요."
    score = {
        HAT: ("모자", "ぼう는 두 박, し는 한 박이에요."),
        STAR: ("별", "ほ로 시작해요. 두 박으로 읽어요."),
    }

    def answer(key, detail=None):
        name, explanation = score[key]
        _, kanji, kana = TERMS[key]
        number = ORDER[day].index(key) + 1
        return (key, f"{number}번, {name}" + ("이에요" if key == STAR else "예요"),
                f"{kanji}　{kana}", detail or explanation, f"{number}번. {name} · {kanji}（{kana}）")

    question = EXAMPLE if day == 2 else TERMS[HAT][2]
    choices = "　".join(f"{i}번 {TERMS[k][0]}" for i, k in enumerate(ORDER[day], 1))
    frames = [
        ("", prompt, initial, "첫 번째 듣기", "[일본어 합성 음성] "+question+"\n"+choices),
        ("", prompt, "한 번 더 들어요.", "두 번째 듣기", question),
        answer(HAT),
    ]
    if day == 1:
        frames.extend([
            answer(STAR),
            (HAT, "따라 말해 봐요", "ぼうし", "모자", "ぼうし · 모자"),
            (STAR, "따라 말해 봐요", "ほし", "별", "ほし · 별"),
        ])
    else:
        frames.extend([
            (HAT, "문장으로 들어요", EXAMPLE, MEANING, EXAMPLE+"\n"+MEANING),
            ("", "이번엔 몇 번?", "낱말 하나만 들려줄게요.", "마지막 문제", "ほし\n"+choices),
            answer(STAR, "모자는 ぼうし, 별은 ほし예요."),
        ])
    title = "내일은 문장에서!" if day == 1 else "직접 문제를 내 봐요"
    frames.append(("end", title, "내 열매 → 귤이 옷장", "study.studioyeolmae.com",
                   title+"\n열매스터디 · 내 열매 → 귤이 옷장\nstudy.studioyeolmae.com"))
    assert len(frames) == len(CUTS[day])-1
    return frames


CSS = """
html,body{height:auto!important;width:360px!important;padding:0!important;margin:0!important;background:white}
#closet, #closet *{box-sizing:border-box;line-height:1.2;margin:0}
#closet{width:360px;height:640px;overflow:hidden;position:relative;background:#eef7ff;
 font-family:SUIT,"Yu Gothic","Malgun Gothic",sans-serif;font-weight:800;
 color:#10213d;text-align:center;letter-spacing:-.03em;isolation:isolate}
#closet .sky{position:absolute;inset:0;width:360px;height:640px;z-index:-1;display:block}
#closet header{position:absolute;top:58px;left:27px;right:36px;display:flex;align-items:center;
 justify-content:space-between;font-size:14px;font-weight:800;color:#204792}
#closet header b{display:flex;align-items:center;gap:6px;color:#10213d;font-size:17px;font-weight:900}
#closet header img{width:24px;height:24px}
#closet h1{position:absolute;top:104px;left:16px;right:24px;white-space:nowrap;font-size:35px;
 letter-spacing:-.06em;line-height:45px;font-weight:900}
#closet .stage{position:absolute;display:flex;align-items:flex-end;justify-content:space-between;
 top:171px;left:22px;right:31px;height:181px}
#closet figure{position:relative;display:grid;width:146px;justify-items:center;gap:9px}
#closet .suit-cut{width:140px;height:140px;z-index:1}
#closet figure::before{content:"";position:absolute;top:124px;width:96px;height:12px;
 background:#c8ddfc;border-radius:100%}
#closet figcaption{display:flex;align-items:center;justify-content:center;gap:7px;
 font-size:23px;font-weight:890;letter-spacing:-.035em;white-space:nowrap}
#closet figcaption b{width:25px;height:25px;border-radius:50%;display:grid;place-items:center;
 background:#10213d;font-size:17px;font-weight:850;color:#fff}
#closet figure.reveal::after{content:"";position:absolute;top:-7px;width:147px;
 height:144px;background:#ffdf75;border-radius:53% 47% 49% 51% / 47% 55% 45% 53%;z-index:-1}
#closet figure.reveal figcaption b{background:#2253d1}
#closet .correct{position:absolute;z-index:2;right:2px;top:-5px;border-radius:50%;
 background:#2253d1;outline:3px solid white;width:29px;height:29px}
#closet .recap figure::before{top:115px}
#closet .recap .suit-cut{width:120px;height:120px}
#closet .recap figcaption{font-size:20px;color:#204792}
#closet .line{position:absolute;top:390px;left:14px;right:22px;color:white;
 display:flex;align-items:center;height:48px;justify-content:center;white-space:nowrap}
#closet .line strong{font-size:24px;font-weight:850;letter-spacing:-.04em}
#closet .line[lang=ja] strong{font-size:33px;font-weight:800;letter-spacing:.01em}
#closet .line.long[lang=ja] strong{font-size:20px}
#closet .line strong em{font-style:normal;color:#ffdd65}
#closet .line.end strong{font-size:25px;color:#ffdd65}
#closet .sub{position:absolute;top:445px;left:14px;right:22px;color:#fcfcff;
 font-size:17px;font-weight:650;white-space:nowrap}
#closet .sub.end{font-size:20px;letter-spacing:0;font-weight:810}
#closet footer{position:absolute;top:524px;left:35px;right:44px;display:flex;justify-content:space-between;
 color:#bbd7ff;font-size:12px;font-weight:680}
"""

SKY = """
<svg class="sky" viewBox="0 0 360 640" xmlns="http://www.w3.org/2000/svg">
 <path fill="#dfedff" d="M0 0h360v185c-89-51-193 82-360 9z"/>
 <path fill="#fff" d="M0 229q15-24 31-16q32-59 80-15q24-13 37 10q55-28 82-6q17-49 72-44q30-19 58 9v330H0z"/>
 <g fill="#3555a2">
   <path d="M47 156q0 11 10 11q-10 0-10 10q0-10-10-10q10 0 10-11"/>
   <path d="M300 83q0 8 8 8q-8 0-8 8q0-8-8-8q8 0 8-8"/>
 </g>
 <g fill="#ff841f"><circle cx="165" cy="78" r="3"/><circle cx="321" cy="155" r="3"/></g>
 <path fill="#12284d" d="M0 391q168-46 360 0v249H0z"/>
 <path stroke="#3a5680" stroke-width="1" d="M74 493h204"/>
</svg>
"""
CHECK = """<svg class="correct" viewBox="0 0 30 30">
<path d="M7 15l5 5l11-11" fill="none" stroke="#fff" stroke-width="3.5"
 stroke-linecap="round" stroke-linejoin="round"/></svg>"""


def board(day, cut, frame, cells):
    key, heading, phrase, sub, _ = frame
    end = key == "end"
    art = []
    for idx, name in enumerate(ORDER[day], 1):
        active = name == key
        caption = TERMS[name][2] if end else f"<b>{idx}</b>{TERMS[name][0]}"
        art.append(f'<figure class="{"reveal" if active else ""}">{cells[name]}'
                   f'{CHECK if active else ""}<figcaption>{caption}</figcaption></figure>')
    language = "ja" if key in TERMS else "ko"
    style = "end" if end else "long" if phrase == EXAMPLE else ""
    printed = escape(phrase).replace("帽子", "<em>帽子</em>").replace("星", "<em>星</em>")
    day_label = "첫날" if day == 1 else "다음 날"
    return f"""<main id="closet" data-day="{day}" data-shot="{cut}">
      {SKY}
      <header><b><img src="icon-192.png" alt="">열매스터디</b>일본어 듣기　{day_label}</header>
      <h1>{escape(heading)}</h1>
      <div class="stage {'recap' if end else ''}">{''.join(art)}</div>
      <div class="line {style}" lang="{language}"><strong>{printed}</strong></div>
      <div class="sub {style}">{escape(sub)}</div>
      <footer><span>귤이 옷장</span><span>일본어 합성 음성</span></footer>
    </main>"""


def capture(destination):
    # The gallery runner uses browser decoding and does not need FFmpeg.
    destination.mkdir(parents=True, exist_ok=True)
    sources = tracks(probe=False)
    with serving() as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL, args=["--mute-audio"])
        try:
            page = browser.new_page(viewport={"width": 360, "height": 740}, device_scale_factor=3,
                                    is_mobile=True, has_touch=True, locale="ko-KR", service_workers="block")
            page.goto(base+"?lang=ja")
            shelf = page.locator(".suit-shelf")
            expect(shelf).to_have_count(1)
            if not page.locator(".seed-path").evaluate("e=>e.open"):
                page.locator(".seed-path summary").tap()
            shelf.tap()
            box = page.locator("dialog.suit-room")
            expect(box.locator("[data-look]")).to_have_count(12)
            cells = {}
            for k in TERMS:
                term, jp, reading, url = page.evaluate("""id => {
                  const w = Wardrobe.looks.find(x=>x.id===id);
                  return [w.ko,w.ja,w.kana,new URL(WordSounds.clip(w.kana,"ja"),location.href).pathname];
                }""", k)
                assert (term, jp, reading) == TERMS[k]
                assert sources[k] == ROOT / "site" / url.lstrip("/")
                cells[k] = box.locator(f'[data-look="{k}"] .suit-cut').evaluate("el=>el.outerHTML")
            lengths = page.evaluate("""async paths=>{
              const decoder = new OfflineAudioContext(1,1,24000);
              return Promise.all(paths.map(async path=>{
                const r=await fetch(path);
                if(!r.ok)throw new Error(path);
                const buffer=await decoder.decodeAudioData(await r.arrayBuffer());
                return buffer.duration*1000;
              }));
            }""", ["/"+sources[key].relative_to(ROOT / "site").as_posix() for key in (HAT, STAR, "line")])
            assert all(abs(ms-ref)<80 for ms,ref in zip(lengths,(900,810,2300),strict=True)), lengths
            page.add_style_tag(content=CSS)
            for day in ORDER:
                for index, frame in enumerate(steps(day)):
                    page.evaluate("""async html=>{
                        document.body.innerHTML=html;
                        document.body.className="";
                        const art=[...document.querySelectorAll("#closet .suit-cut")];
                        await Promise.all(art.map(async e=>{
                          const img=new Image();
                          img.src=getComputedStyle(e).backgroundImage.slice(5,-2);
                          await img.decode();
                          if(img.naturalWidth!==864||img.naturalHeight!==576)throw Error('Wrong artwork');
                        }));
                        await document.querySelector("#closet header img").decode();
                        await document.fonts.ready;
                    }""", board(day, index, frame, cells))
                    stage = page.locator("#closet")
                    correct = frame[0] in TERMS
                    expect(stage.locator(".reveal")).to_have_count(int(correct))
                    assert stage.locator("figure").count() == 2
                    if correct:
                        assert stage.locator("figure.reveal figcaption").inner_text().endswith(TERMS[frame[0]][0])
                    elif frame[0] != "end":
                        assert not any(j in stage.inner_text() for v in TERMS.values() for j in v[1:])
                    layout = stage.evaluate("""root=>{
                      const {x,y}=root.getBoundingClientRect();
                      return [...root.querySelectorAll("header, h1, figure, .line strong, .sub, footer")].filter(el=>{
                        let r=el.getBoundingClientRect();
                        return r.left-x<12 || r.right-x>341 || r.bottom-y>547 || r.top-y<48 ||
                          el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1
                      }).map(el=>[el.tagName,el.className,el.innerText,el.scrollWidth,el.clientWidth]);
                    }""")
                    assert not layout, (day, index, layout)
                    stage.screenshot(path=destination/f"wardrobe-{day}-{index}.png",animations="disabled")
                print("WARDROBE_BOARD_OK", day, ORDER[day], len(steps(day)), flush=True)
        finally:
            browser.close()


def render(day):
    sources = tracks()
    start, keys = zip(*PLAY[day])
    files = [sources[k] for k in keys]
    times = CUTS[day]
    seconds = times[-1] / 1000
    prefix = f"wardrobe-{day}"
    manifest = WORK / f"{prefix}.txt"
    output = DEST / f"day-{day}.mp4"
    rows = []
    for n, (a, b) in enumerate(zip(times,times[1:])):
        rows.extend([f"file '{prefix}-{n}.png'", f"duration {(b-a)/1000}"])
    manifest.write_text("\n".join([*rows, rows[-2], ""]), encoding="utf8")
    inputs = [s for f in files for s in ("-threads","1","-i",str(f))]
    # The only soundtrack is the prompt itself. Only the waveform and
    # playhead animate. The choices and text do not move under the viewer.
    echo = ";".join(f"[{i+1}:a]aresample=48000,adelay={ms}:all=1[s{i}]" for i, ms in enumerate(start))
    mix = "".join(f"[s{i}]" for i in range(len(files)))
    graph = (f"{echo};{mix}amix=inputs={len(files)}:normalize=0,volume=0.88,apad,"
             f"atrim=duration={seconds},asplit=2[a][samples];"
             "[samples]aformat=channel_layouts=mono,"
             "showwaves=s=384x90:mode=cline:rate=30:scale=sqrt:colors=0xffdf75:draw=full,format=rgba[wave];"
             "[0:v]fps=30[board];[board][wave]overlay=(W-w)/2-12:1434:eof_action=pass[match];"
             f"color=c=0xff8d35:size=1080x14:r=30:d={seconds}[bar];"
             f"[match][bar]overlay=x='-w+w*t/{seconds}':y=0:eof_action=pass,format=yuv420p[v]")
    run("ffmpeg", "-y", "-nostdin", "-v", "error", "-threads", "1", "-filter_complex_threads", "1",
        "-f", "concat", "-safe", "0", "-i", manifest.name, *inputs, "-filter_complex", graph,
        "-map","[v]", "-map","[a]", "-t",str(seconds), "-c:v","libx264", "-preset","veryfast",
        "-threads:v","1", "-crf","15", "-c:a","aac", "-ar","48000", "-b:a","128k", "-ac","2",
        "-movflags","+faststart", str(output))
    copyfile(WORK / f"{prefix}-0.png", output.with_suffix(".png"))
    srt = "\n\n".join(f"{i+1}\n{code(times[i])} --> {code(times[i+1])}\n{frame[-1]}"
                        for i, frame in enumerate(steps(day)))
    output.with_suffix(".srt").write_text(srt+"\n",encoding="utf8",newline="\n")
    verify(day)


def verify(day):
    files = tracks()
    mp4 = DEST / f"day-{day}.mp4"
    info = json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(mp4)]))
    video, audio = info["streams"]
    assert (video["width"],video["height"],video["codec_name"]) == (1080,1920,"h264")
    assert int(video["nb_frames"]) * 1000 == CUTS[day][-1]*30
    assert audio["codec_name"]=="aac" and abs(float(audio["duration"])*1000-CUTS[day][-1]) < 40
    subs = mp4.with_suffix(".srt").read_text("utf8").strip().split("\n\n")
    assert len(subs) == len(steps(day))
    for i, (_, _, _, _, line) in enumerate(steps(day)):
        assert subs[i] == f"{i+1}\n{code(CUTS[day][i])} --> {code(CUTS[day][i+1])}\n{line}"
    check_voice(mp4, [files[k] for _, k in PLAY[day]], [n for n, _ in PLAY[day]])
    print("WARDROBE_REEL_OK", day, video["nb_frames"], len(subs), mp4.stat().st_size, flush=True)


if __name__ == "__main__":
    DEST.mkdir(parents=True, exist_ok=True)
    if "--gallery" in sys.argv:
        capture(ROOT / "output" / "gallery" / "wardrobe-shorts")
    elif "--check" in sys.argv:
        for day in ORDER:
            verify(day)
    else:
        if "--render-only" not in sys.argv:
            capture(WORK)
        if "--capture-only" not in sys.argv:
            for day in ORDER:
                render(day)
