"""Exercise each script, reverse recall and the retry queue in a real browser."""
import sys
from playwright.sync_api import sync_playwright, expect
from browser import BROWSER_CHANNEL, serving, wait_until

def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=BROWSER_CHANNEL)
        page = browser.new_page(viewport={"width":320,"height":700})
        page.add_init_script("""window.letterTestPlays=[];
          const play=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
            this.muted=true;letterTestPlays.push(this);return play.call(this);
          };""")
        failures = []
        page.on("pageerror",lambda error: failures.append(str(error)))
        for lang,expected in (("ko",[14,10,5,11]),("en",[26]),("ja",[46,46])):
            page.goto(base+"?lang="+lang+"#home")
            expect(page.locator("[data-answer],[data-begin-answer]")).to_have_count(0)
            page.locator("[data-go=basics]").click()
            box = page.locator("study-letters")
            counts = box.evaluate("(e)=>e.decks.map(d=>new Set(d.groups.flatMap(g=>g.cards.map(c=>c.glyph))).size)")
            assert counts==expected,counts
            for script in range(len(expected)):
                box.locator('[name=alphabet]').select_option(str(script))
                group_names=box.locator('[name=letter-set] option').all_text_contents()
                if lang=="ja":
                    kana="アイウエオ" if script else "あいうえお"
                    assert group_names==[c+"행" for c in ("アカサタナハマヤラ" if script else "あかさたなはまやら")]+["ワ행 · ン" if script else "わ행 · ん"]
                    expect(box.locator(".letter-cards b")).to_have_text(list(kana))
                    # Every displayed script uses the shared hiragana clip key.
                    sounds=[]
                    for group in range(len(group_names)):
                        box.locator('[name=letter-set]').select_option(str(group))
                        rows=box.locator('.letter-cards button').evaluate_all("""els=>els.map(el=>{
                          const glyph=el.querySelector('b').textContent;
                          return [glyph,el.dataset.sound];
                        })""")
                        for glyph,sound in rows:
                            assert sound==(chr(ord(glyph)-0x60) if script else glyph),(glyph,sound)
                            sounds.append(sound)
                    assert len(sounds)==46 and len(set(sounds))==46,sounds
                    assert set(sounds)==set('あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん')
                    box.locator('[name=letter-set]').select_option('0')
                elif lang=="en" or script==3:
                    assert group_names[-1]==("Z" if lang=="en" else "ㅢ")
                for direction in ("reverse","forward"):
                    box.locator('[data-recall="'+direction+'"]').click()
                    first = True
                    while box.locator("[data-pick-letter]").count():
                        index=box.evaluate("(e)=>e.choices.indexOf(e.current)")
                        if first:
                            index=(index+1)%4
                        box.locator(f'[data-pick-letter="{index}"]').click()
                        if first:
                            expect(box.locator('[role=status]')).to_contain_text('다시 기억')
                            first=False
                        box.locator('[data-next-letter]').click()
                    expect(box.locator('[role=status]')).to_contain_text('모두 맞혔어요')
                    expect(box.locator(".letter-finish")).to_contain_text("놓친 1자도 다시 맞혔어요.")
                    expect(box.locator(".corrections")).to_be_hidden()
                    box.locator(".round-mistakes summary").click()
                    expect(box.locator(".corrections article")).to_have_count(1)
                    if lang in ("ko","ja"):
                        box.locator("[data-redo=start]").click()
                        listen=box.locator(".corrections [data-sound]")
                        assert listen.get_attribute("data-sound")==box.evaluate("e=>[...e.misses.keys()][0].sound")
                        before=page.evaluate('letterTestPlays.length')
                        listen.click()
                        expect(listen).to_have_class("button secondary playing")
                        if lang=="ja":
                            sound=listen.get_attribute('data-sound')
                            assert box.evaluate('e=>[...e.misses.values()][0].letterSound')==sound
                            wait_until(page,'n=>letterTestPlays.length===n+1&&letterTestPlays[n].currentTime>0',arg=before)
                            assert page.evaluate("sound=>letterTestPlays.at(-1).src===hangulAudio.clipFor(sound,'ja')",sound)
                    box.locator('[data-learn]').click()
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not failures,failures
        browser.close()
        print("LETTERS_OK Korean 40, Japanese 46+46 shared recording keys, six decks, two directions, retries and Japanese correction letterSound")
if __name__=="__main__":
    if len(sys.argv)>1: verify(sys.argv[1])
    else:
        with serving() as base: verify(base)
