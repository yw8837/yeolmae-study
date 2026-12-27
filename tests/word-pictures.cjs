"use strict";
const assert=require("node:assert/strict");
const {readFileSync,existsSync}=require("node:fs");
const {join}=require("node:path");
global.window=global;
for(const f of ["english","japanese","conversation","words","word-deck","core-en","core-ja",
    "korean","word-pictures","graded-en","graded-ja","graded-ko","graded-ref-en","graded-ref-ja",
    "graded-ref-ko","graded-practice","harvest"])require("../site/"+f);
const dir=join(__dirname,"../site"), identity=t=>t;
const css=["style","word-round","picnic"].map(f=>readFileSync(join(dir,f+".css"),"utf8")).join("\n");
const slots=new Set();
function tile(name){
  if(name.startsWith("tile-")){
    assert.ok(css.includes("."+name),name);
  }else{
    const match=name.match(/^atlas-([a-z]+) col-([0-3]) row-([0-3])$/);
    assert.ok(match,name);
    const file="notebook-"+match[1]+".webp";
    assert.ok(css.includes(".atlas-"+match[1]+"{background-image:url('"+file+"')}"),file);
    assert.ok(existsSync(join(dir,file)),file);
  }
  slots.add(name);
}
(async()=>{
  const seen=new Set(), notebook={}, byId=new Map();
  for(const e of MALSSI_WORDS){
    const art=WordPictures.forEntry(e);
    if(!art)continue;
    assert.equal(e.term,art.term);
    for(const answer of [e.term,e.reading].filter(Boolean)){
      assert.ok(!art.description.toLowerCase().includes(answer.toLowerCase()),e.id+" picture names the answer");
    }
    assert.ok(art.description.length>=3 && !seen.has(e.id),e.id);
    assert.equal(WordPictures.forEntry({...e,term:"mismatch"}),null);
    seen.add(e.id);
    tile(art.css);
    const tier=e.lang+e.level;
    notebook[tier]=(notebook[tier]||0)+1;
    byId.set(e.lang+"/"+e.term,art.css);
  }
  assert.deepEqual(notebook,{en0:50,en1:50,ja0:40,ja1:2,ko1:8});
  let matches=0;
  const courses={ko:0,en:0,ja:0};
  const api=GradedVocab;
  for(const lang of Object.keys(courses)){
    await api.load(lang);
    for(let i=0;i<api.labels[lang].length;i++){
      for(const c of api.deck(lang,i)){
        const html=WordPictures.courseArt(c,identity);
        if(!html)continue;
        courses[lang]++;
        assert.ok(i || lang!=="ko","Do not replace the toddler art or syllable buttons");
        assert.ok(!c.id.startsWith("learn-ko/"));
        assert.equal(WordPictures.courseArt({...c,band:lang+"99"},identity),"");
        assert.equal(WordPictures.courseArt({...c,term:c.term+"?"},identity),"");
        assert.ok(html.includes('role="img"') && html.includes('aria-label="'));
        if(html.includes("course-count")){
          const count="一二三四五六七八九十".indexOf(c.term)+1;
          assert.ok(count>0 && lang==="ja");
          assert.equal((html.match(/<svg/g)||[]).length,count);
          continue;
        }
        const name=html.match(/picture-tile ([^"]+)"/)[1];
        tile(name);
        if(byId.has(c.id)){
          assert.equal(byId.get(c.id),name,c.id);
          matches++;
        }
      }
    }
  }
  assert.equal(matches,143);
  assert.deepEqual(courses,{ko:14,en:108,ja:119});
  for(const [term,sense] of Object.entries({spell:"철자",stir:"휘젓",pour:"붓다",brush:"솔로 닦다",join:"함께",keep:"보관",push:"밀다"})){
    const e=api.getEntry("en/"+term);
    assert.ok(e.meaning.includes(sense) && e.example.includes(term) && e.translation,term);
  }
  console.log("WORD_PICTURES_OK",seen.size,"notebook",courses,"tier examples;",matches,"shared senses;",slots.size,"tiles");
})().catch(error=>{console.error(error);process.exitCode=1;});
