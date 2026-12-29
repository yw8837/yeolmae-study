'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../site'),read=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
const host={window:{MALSSI_COURSES:[]}};vm.createContext(host);
for(const name of ['words','word-deck','core-en','core-ja','japanese','foundations','word-pictures','kana-input','ja-answers'])vm.runInContext(read(name),host,{filename:name+'.js'});
vm.runInContext(read('word-view'),host);
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const view=host.window.wordViews({esc:escape,icon:()=>'',number:String,button:(text,action)=>`<button data-action="${action}">${text}</button>`,go:text=>text});
// Use the public renderer so adding an unrelated method cannot break the fixture.
function render(entry,field,data){
  const {lang,level}=entry;
  return view.page({wordPage:{lang,level,levels:Array(level+1).fill('학습'),learnedWords:[],
    stats:{seen:0,tested:0},total:1,[field]:{entry,...data}}});
}
const expected={
  'deck-en-book':'book','deck-en-water':'water','deck-en-bread':'bread','deck-en-milk':'milk','deck-en-apple':'apple','deck-en-chair':'chair','deck-en-school':'school',
  'deck-ja-n5-01':'water','deck-ja-n5-02':'book','deck-ja-n5-03':'school','deck-ja-n5-07':'train'
};
for(const [id,tile] of Object.entries(expected)){
  const entry=host.window.MALSSI_WORDS.find(e=>e.id===id);assert.ok(entry,id+' exists');
  for(const mode of ['learn','practice','check']){
    const prompt=render(entry,'task',{mode});
    assert.ok(!prompt.includes('picture-tile'),id+' no picture before productive recall');
    assert.equal(prompt.includes('data-kana-open'),entry.lang==='ja',id+' kana input on Japanese prompts');
    const feedback=render(entry,'feedback',{mode,correct:false,input:'',young:false});
    assert.ok(feedback.includes('tile-'+tile)&&feedback.includes('role="img"')&&feedback.includes('aria-label='),id+' illustrated accessible answer');
  }
  assert.ok(!render({...entry,id:'unrelated-dictionary-sense'},'feedback',{mode:'learn',correct:true,input:''}).includes('picture-tile'),'Identical text with another sense ID must not inherit the picture');
}
assert.equal(host.window.foundationReading.en.lessons[0].picture.tile,'apple');
assert.equal(host.window.foundationReading.ja.lessons[0].picture.scene,'morning');
assert.equal(host.window.foundationReading.ja.lessons[1].picture.tile,'우산');
console.log('TEACHING_IMAGES_OK 11 exact sense IDs; all productive questions hidden; accessible feedback; three foundation explanations');
