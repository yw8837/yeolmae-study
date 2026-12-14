const assert=require("node:assert/strict");
global.window=global;
for(const lang of ["ko","en","ja"]) for(const prefix of ["","ref-"]) require("../site/graded-"+prefix+lang);
require("../site/graded-practice");
require("../site/recall-play");

async function check(){
  const {tiles}=RecallPlay;
  let checked=0;
  for(const lang of ["ko","en","ja"]){
    await GradedVocab.load(lang);
    for(const level of GradedVocab.labels[lang].keys()){
      const deck=GradedVocab.deck(lang,level);
      if(lang==="ko" && level===0){
        assert.ok(deck.every(c=>c.picture));
        assert.equal(new Set(deck.map(c=>c.picture)).size,deck.length);
      }
      for(const [i,card] of deck.entries()){
        const word=lang==="ja"?card.reading:card.term;
        const {parts,pool}=tiles(word,deck.slice(Math.max(0,i-4),i+1),lang);
        assert.equal(parts.join(""),word);
        assert.ok(parts.length>0 && parts.length<=6);
        assert.ok(pool.every(piece=>piece.trim().length>0));
        assert.ok(!parts.some(piece=>/^[ゃゅょャュョ]/u.test(piece)),word);
        const available=pool.slice();
        for(const part of parts){
          const index=available.indexOf(part);
          assert.ok(index>=0,card.id);
          available.splice(index,1);
        }
        assert.ok(available.length>=1,card.id);
        assert.ok(available.every(item=>!parts.some(x=>x.trim()===item.trim())),card.id);
        checked++;
      }
    }
  }
  assert.deepEqual(tiles("しゅし",[],"ja").parts,["しゅ","し"]);
  assert.deepEqual(tiles("take care of",[],"en").parts.map(x=>x.trim()),["take","care","of"]);
  console.log("RECALL_TILES_OK",checked,"curriculum entries, full reconstruction, kana, phrases and distractors");
}
check().catch(e=>{console.error(e);process.exitCode=1;});
