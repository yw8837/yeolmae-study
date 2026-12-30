"""Exercise listening tiles in both phone orientations with disposable profiles."""
import argparse
from playwright.sync_api import sync_playwright, expect
from browser import BROWSER_CHANNEL, KEY, choose_language, serving

# Reuse the same screen and buttons. Only promote a sentence to the first slot
# in its own scene so every long line and the story variant can be checked
# without crediting a single answer. Playback is covered by listening-browser.
PROBE = r"""([lang,level,read,seed])=>{
  const ui=document.querySelector('.listening[open]');
  const q=s=>ui.querySelector(s);
  const all=s=>[...ui.querySelectorAll(s)];
  const op=name=>q('[data-ear="'+name+'"]');
  const bank=()=>all('[data-ear=tile]');
  const label=b=>{
    const copy=b.cloneNode(true);
    for(const rt of copy.querySelectorAll("rt"))rt.remove();
    return copy.textContent;
  };
  const center=b=>{
    const r=b.getBoundingClientRect();
    return [r.left+r.width/2, r.top+r.height/2];
  };
  const saved=Math.random;
  const illustrated=new Map();
  let lines=0,picks=0,edits=0,jump=0,issue;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  try{
    for(const [i,scene] of ListeningScenes[lang][level].entries()){
      const original=scene.lines[0];
      try{
        for(const [n,line] of [...scene.lines,scene.changedLine].entries()){
          scene.lines[0]=line;
          if(!op('scene'))q('[data-ear=format][data-mode=pieces]').click();
          q('[data-ear=scene][data-scene="'+i+'"]').click();
          if(op('kana')?.getAttribute('aria-pressed')==="false")op("kana").click();
          if(read)op("read").click();
          const where={lang,level,i,n,read,text:line.display};
          if(q('.ear-topic').textContent!==scene.title)throw Error(JSON.stringify(where));
          const keys=bank(), terms=keys.map(label);
          if(terms.length!==line.parts.length+line.extra.length)throw Error(JSON.stringify(where));
          if(lang==="ko" && level===0){
            for(const b of keys){
              const picture=b.querySelector(".ear-picture");
              if(!picture?.childElementCount || picture.getAttribute("aria-hidden")!=="true")
                throw Error(JSON.stringify({...where,picture:label(b)}));
              illustrated.set(label(b),picture.innerHTML);
            }
          }
          const inspect=()=>{
            const sheet=q(".ear-sheet");
            if(sheet.scrollWidth>sheet.clientWidth+1 || ui.scrollWidth>ui.clientWidth+1)
              issue??={...where,problem:"horizontal overflow"};
            for(const b of all(".ear-sheet button:enabled,.ear-actions button:enabled")){
              const box=b.getBoundingClientRect();
              if(!box.width)continue;
              const [x,y]=center(b);
              const hidden=[box.top+3,y,box.bottom-3].some(py=>!b.contains(document.elementFromPoint(x,py)));
              if(hidden || box.width<43.9 || box.height<43.9)
                issue??={...where,problem:b.dataset.ear,box:box.toJSON(),hidden};
            }
          };
          inspect();
          for(const word of line.parts){
            const target=keys[terms.indexOf(word)], [x,y]=center(target);
            const rest=keys.filter(b=>b!==target && !b.disabled).map(b=>[b,...center(b)]);
            target.click();
            const next=document.elementFromPoint(x,y)?.closest('[data-ear=tile]:enabled');
            if(next)issue??={...where,problem:"new answer under finger",word,next:label(next)};
            for(const [b,left,top] of rest){
              const [a,c]=center(b);
              const distance=Math.hypot(a-left,c-top);
              jump=Math.max(jump,distance);
              if(!b.contains(document.elementFromPoint(left,top)))
                issue??={...where,problem:"other choice moved out of reach",word,other:label(b),distance};
            }
            inspect();
            picks++;
          }
          const answer=all('[data-ear=remove]').map(label);
          if(JSON.stringify(answer)!==JSON.stringify(line.parts))throw Error(JSON.stringify({...where,answer}));
          // The append choice only appears when an earlier tile is removed.
          // That extra button must not push another tile off a short screen.
          for(const [position,word] of line.parts.entries()){
            all('[data-ear=remove]')[position].click();
            const target=keys[terms.indexOf(word)];
            if(target.disabled || op("append").hidden!==(position===line.parts.length-1))
              throw Error(JSON.stringify({...where,position,word}));
            inspect();
            const shortcuts=bank().filter(b=>!b.disabled);
            const digit=String(shortcuts.indexOf(target)+1);
            if(target.getAttribute("aria-keyshortcuts")!==digit)
              throw Error(JSON.stringify({...where,position,digit}));
            ui.dispatchEvent(new KeyboardEvent("keydown",{key:digit,bubbles:true,cancelable:true}));
            const restored=all('[data-ear=remove]').map(label);
            if(JSON.stringify(restored)!==JSON.stringify(line.parts))
              throw Error(JSON.stringify({...where,position,word,restored}));
            inspect();
            edits++;
          }
          op("menu").click();
          lines++;
        }
      }finally{scene.lines[0]=original}
    }
    if(lang==="ko" && level===0 && (illustrated.size!==40 || new Set(illustrated.values()).size!==40))
      throw Error("Every starter choice needs a distinctive picture");
    return {lines,picks,edits,jump,issue};
  }finally{Math.random=saved}
}"""


def exercise(browser, url, size, lang, read, seed):
    width,height=size
    ctx=browser.new_context(viewport={"width":width,"height":height},is_mobile=True,
                            has_touch=True,locale="ko-KR",timezone_id="Asia/Seoul",
                            service_workers="block",reduced_motion="reduce")
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda exc: errors.append(str(exc)))
    page.add_init_script("sessionStorage.setItem('yeolmae-listening-quiet','1')")
    page.goto(url,wait_until="domcontentloaded",timeout=60000)
    choose_language(page,lang)
    page.locator('[data-listen-start=shelf]').tap()
    page.evaluate("document.fonts.ready")
    picker=page.locator(".ear-level select")
    count=page.evaluate("lang=>ListeningScenes[lang].length",lang)
    runs=[]
    try:
        for level in range(count):
            if picker.input_value()!=str(level):
                picker.select_option(str(level))
                expect(page.locator(".ear-sheet")).not_to_have_attribute("aria-busy","true")
                expect(picker).to_have_value(str(level))
            state=page.evaluate("k=>localStorage.getItem(k)",KEY)
            result=page.evaluate(PROBE,[lang,level,read,seed+level])
            assert not errors,errors
            assert page.evaluate("k=>localStorage.getItem(k)",KEY)==state
            assert result["lines"]==12,result
            runs.append(result)
    finally:
        ctx.close()
    return runs


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--webkit",action="store_true")
    parser.add_argument("--extended",action="store_true")
    parser.add_argument("--seed",type=int,default=1583)
    args=parser.parse_args()
    screens=[(320,568),(568,320)]
    if args.extended:
        screens.extend([(360,640),(360,740),(390,844),(740,360),(844,390)])
    problems=[]
    with serving() as url, sync_playwright() as pw:
        browser=pw.webkit.launch() if args.webkit else pw.chromium.launch(channel=BROWSER_CHANNEL)
        for size in screens:
            for read in (False,True):
                results=[x for lang in ("ko","en","ja") for x in exercise(browser,url,size,lang,read,args.seed)]
                totals=[sum(x[k] for x in results) for k in ("lines","picks","edits")]
                assert totals==[264,810,810],totals
                bad=[x["issue"] for x in results if "issue" in x and x["issue"]]
                problems.extend((size,x) for x in bad)
                print("LISTEN_TILE_LAYOUT",size,"read" if read else "sound",*totals,
                      "max movement",round(max(x["jump"] for x in results),1),"issues",len(bad),flush=True)
        browser.close()
    assert not problems,problems[:8]
    print("LISTEN_TILE_LAYOUT_OK",len(screens)*2*810,"selections and as many in-place edits, with and without meaning")
