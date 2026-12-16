"""Measure every authored result scene in a synthetic, disposable profile."""
from browser import BROWSER_CHANNEL, serving, sync_playwright

MEASURE = """async ({theme,lang})=>{
  const api=GradedVocab;
  await api.load(lang);
  document.documentElement.dataset.theme=theme;
  await document.fonts.ready;
  const esc=s=>{const el=document.createElement('span');el.textContent=s;return el.innerHTML;};
  const icon=()=>'<svg class="icon" viewBox="0 0 24 24"></svg>';
  const opener=document.createElement("button");
  opener.dataset.followup="";
  const game=document.body.appendChild(document.createElement("dialog"));
  game.className="recall-game";
  game.showModal();
  const result={seen:0,omitted:0,wide:[],scroll:[],covered:[],bad:[]};
  for(let level=0;level<api.labels[lang].length;level++){
    if(!level && lang==='ko') continue;
    const cards=api.deck(lang,level);
    const scenes=ScenePlay.pairs(lang,cards);
    for(const scene of scenes){
      const ids=scene.options.map(c=>c.id);
      const batch={phase:"done",format:2,queue:ids,size:2,missed:[]};
      const offers=api.followupScenes(lang,batch,1,Object.fromEntries(ids.map(id=>[id,[1,2]])));
      const offer=offers.find(s=>s.title===scene.title);
      if(!offer){result.omitted++;continue;}
      const board=ScenePlay.create({game,lang,cards:scene.options,picture:false,esc,icon,
        stop(){},say(){},aloud:false});
      const check=(step)=>{
        const label=scene.title+' '+step;
        if(game.scrollWidth>game.clientWidth+1)result.wide.push(label);
        const diff=game.scrollHeight-game.clientHeight;
        if(diff>1)result.scroll.push([label,diff]);
        const box=game.getBoundingClientRect();
        const buttons=game.querySelectorAll('button');
        const rects=[...buttons].map(b=>b.getBoundingClientRect());
        if(rects.some(r=>r.width<43.95||r.height<43.95)) result.bad.push(label);
        if(step==="miss") {
          const status=game.querySelector('.scene-picked').getBoundingClientRect();
          if(status.bottom>box.bottom+1||status.top<box.top-1)result.covered.push(label);
        }
      };
      game.replaceChildren();
      board.open(opener,offer);
      check("ask");
      const buttons=[...game.querySelectorAll('[data-scene-choice]')];
      board.handle(buttons.find(b=>b.dataset.sceneChoice!==scene.answer.id));
      check("miss");
      if(game.querySelector('[data-scene-choice]') ||
         game.querySelector(".scene-line").textContent!==ScenePlay.fill(scene,lang).text ||
         game.querySelector(".scene-picked strong").textContent!==scene.options.find(c=>c.id!==scene.answer.id).term)
        throw Error(scene.title+" missed answer");
      board.reset();
      game.replaceChildren();
      board.open(opener,offer);
      const next=[...game.querySelectorAll('[data-scene-choice]')];
      board.handle(next.find(b=>b.dataset.sceneChoice===scene.answer.id));
      check("solved");
      if(game.querySelector(".scene-line").textContent!==ScenePlay.fill(scene,lang).text)
        throw Error(scene.title+" sentence");
      result.seen++;
    }
  }
  game.close();
  game.remove();
  return result;
}"""

if __name__ == "__main__":
    with serving() as url, sync_playwright() as pw:
        browser=pw.chromium.launch(channel=BROWSER_CHANNEL)
        ctx=browser.new_context(viewport={"width":320,"height":568}, reduced_motion="reduce",
                                is_mobile=True,has_touch=True,service_workers="block")
        page=ctx.new_page()
        page.goto(url)
        results={}
        errors=[]
        page.on("pageerror", lambda e: errors.append(str(e)))
        for theme,width,height in [("light",320,568),("dark",360,640),("dark",568,320)]:
            page.set_viewport_size({"width":width,"height":height})
            for lang in ("en","ja","ko"):
                key=f"{width}-{theme}-{lang}"
                r=page.evaluate(MEASURE, {"theme":theme,"lang":lang})
                results[key]=r
                print(key,{k:len(v) if type(v)==list else v for k,v in r.items()},
                      sorted(r["scroll"],key=lambda x:x[1])[-2:], flush=True)
        ctx.close()
        browser.close()
        assert not errors,errors
        for key,r in results.items():
            assert r["seen"] and not r["omitted"],key
            for check in ("wide","bad","covered"):
                assert not r[check],(key,check,r[check][:5])
        print("FOLLOWUP_LAYOUT_OK",sum(r["seen"] for r in results.values()),
              "stage and viewport combinations, prompt, wrong, correct")
