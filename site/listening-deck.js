// Both forms of listening share the learner's selected level. Only a finished
// study batch can appear here. Never reveal an answer from a suspended quiz.
(() => {
  "use strict";
  const vocab=()=>window.GradedVocab;
  const original=(lang,level)=>lang==="ja" && level>=5?level-5:lang==="en" && level>=7?level-6:level;
  function shelf(lang,level){
    // The extended N5 and A1 decks belong with their foundation lessons.
    // Korean for overseas learners starts at index 7.
    const source=original(lang,level);
    const situations=source>=2 && !(lang==="ko" && source===7);
    const meaningFirst=lang==="ja"?source>=2:lang==="en"?source>=4:
      source===0 || (source>=4 && (source<=6 || source>=9));
    return {situations,meaningFirst};
  }
  const join=(lang,parts)=>parts.join(lang==="ja"?"":" ");
  // Each picture is used only on the shelf or after submitting the answer.
  // Extended vocabulary levels revisit their corresponding listening scenes.
  const art={
    ko:["clock slide rice","bag books paint","lab chat museum","lab mic tree",
        "graph books tree","books savings lab","case form graph","tree groceries chat",
        "house rice calendar","case paint mic"],
    en:["cafe chat bag","bakery bus hike","house calendar jacket","phone train form",
        "parcel mic case","tree lab books","chat form graph"],
    ja:["cafe calendar house","calendar pen jacket","case phone hike","chat form graph","calendar form mic"]
  };
  const sheets={
    life:"clock slide rice bag books paint house cafe groceries",
    work:"lab chat museum mic graph pen case form savings",
    city:"bus bakery calendar phone hike train jacket tree parcel"
  };
  const prints=Object.fromEntries(Object.entries(sheets).flatMap(([sheet,cells])=>
    cells.split(" ").map((label,i)=>[label,`art-${sheet} col-${i%3} row-${Math.floor(i/3)}`])));
  function sceneList(lang,level){
    if(!Number.isInteger(level) || !vocab().labels[lang]?.[level])return [];
    const source=original(lang,level);
    return (window.ListeningScenes?.[lang]?.[source] || []).map(({title,lines,question,followUp,changedLine,twist},scene)=>{
      const identify=(line,index)=>({...line,lang,scene,title,term:join(lang,line.parts),
        id:"phrase-"+lang+source+"-"+scene+index});
      return {title,scene,question,followUp,twist,cover:prints[art[lang][source].split(" ")[scene]],
        lines:lines.map(identify),changedLine:changedLine && identify(changedLine,3)};
    });
  }
  function sentence(lang,level,id){
    if(typeof id!=="string" || !/^phrase-(?:ko|en|ja)\d-[0-2][0-3]$/.test(id))return null;
    const scene=sceneList(lang,level)[Number(id.at(-2))];
    const item=id.endsWith("3")?scene?.changedLine:scene?.lines[Number(id.at(-1))];
    return item?.id===id?item:null;
  }
  function record(profile,lang,level,phrases){
    return profile.listenPractice?.[(phrases?"phrases-":"")+lang+level] || {};
  }
  // These are snapshots, not lifetime totals. A later look at a script
  // is practice on that day and must never be scored as a failed listen.
  function recent(profile,lang,level,day){
    const rows=[];
    for(const phrases of [false,true]){
      const last=record(profile,lang,level,phrases).last;
      if(last)rows.push({kind:phrases?"pieces":"words",day:last.day,
        hits:last.hits,heard:last.heard,read:last.ids.length-last.heard});
    }
    const list=stories(profile,lang,level,day).list;
    const when=list.flatMap(s=>[s.attempt?.day,s.hint?.day]).filter(Boolean).sort().pop();
    if(when){
      const checked=list.filter(s=>s.attempt?.day===when);
      rows.push({kind:"story",day:when,hits:checked.filter(s=>s.attempt.pick===0).length,
        heard:checked.length,read:list.filter(s=>s.hint?.day===when && s.attempt?.day!==when).length});
    }
    return rows;
  }
  function reserved(profile,lang,level){
    const r=profile.gradedVocab?.runs?.[lang+level];
    const paused=profile.gradedVocab?.paused?.[lang+level];
    return new Set([...(r && r.phase!=="done"?r.queue:[]),...(paused?.queue || [])]);
  }
  function picked(profile,lang,level,day){
    const pin=profile.listenPins?.["phrases-"+lang+level];
    return pin && pin.day<day?sentence(lang,level,pin.id):null;
  }
  function pending(profile,lang,level,phrases,day){
    const waiting=record(profile,lang,level,phrases).pending || {};
    const excluded=phrases?null:reserved(profile,lang,level);
    const choice=phrases?picked(profile,lang,level,day)?.id:null;
    return Object.keys(waiting).filter(id=>id!==choice && !excluded?.has(id) && waiting[id]<day)
      .sort((a,b)=>waiting[a].localeCompare(waiting[b]));
  }
  function episodes(profile,lang,level,after){
    const {solved=[],last}=record(profile,lang,level,true);
    const list=sceneList(lang,level).map(scene=>({...scene,
      count:scene.lines.filter(l=>solved.includes(l.id)).length}));
    const recent=after ?? list.findIndex(s=>s.lines.some(l=>last?.ids.includes(l.id)));
    const rotate=list.slice(recent+1).concat(list.slice(0,recent+1));
    // A new situation comes first. List all three, including completed ones.
    const next=rotate.find(s=>s.scene!==after && s.count<s.lines.length) || rotate[0];
    return {list,next};
  }
  // The story question tests meaning. It never substitutes for a dictation,
  // including when the same recordings are used for an extended vocabulary tier.
  function stories(profile,lang,level,day,after){
    const checks=profile.storyChecks || {};
    const list=sceneList(lang,level).map(scene=>{
      const key=lang+level+"-"+scene.scene;
      const attempt=checks[key];
      const later=!!attempt && attempt.day<day;
      const alternate=later && attempt.pick===0;
      // A miss keeps the same clue. Two independent successes lead to
      // a changed detail in the recording, not just a reshuffle of choices.
      const previous=attempt?.variant ?? (original(lang,level)===level?0:1);
      const variant=alternate?(previous+1)%3:previous;
      const question=[scene.question,scene.followUp,scene.twist][variant];
      const lines=variant===2?scene.lines.map((line,i)=>i===question.evidence?scene.changedLine:line):scene.lines;
      const hint=profile.storyHints?.[key];
      const helped=hint?.variant===variant && hint.day===day;
      return {...scene,key,attempt,lines,question,variant,hint,helped,
        alternate:alternate && !helped,due:later && attempt.pick!==0 && !helped};
    });
    // When completion dates tie, move around all three scenes, including
    // after a full set. Otherwise "another" can oscillate between two.
    const candidates=Number.isInteger(after)?list.slice(after+1).concat(list.slice(0,after)):list;
    const due=candidates.filter(s=>s.due).sort((a,b)=>a.attempt.day.localeCompare(b.attempt.day));
    const next=due[0] || candidates.find(s=>!s.attempt && !s.helped) ||
      candidates.filter(s=>!s.helped).sort((a,b)=>a.attempt.day.localeCompare(b.attempt.day))[0] ||
      candidates[0];
    return {list,next,due};
  }
  function shuffled(array,random=Math.random){
    const out=array.slice();
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function recallOrder(items,random=Math.random){
    const order=shuffled(items,random);
    if(order.length>1 && order.every((item,i)=>item===items[i]))order.push(order.shift());
    return order;
  }
  // Exclude plausible homophones conservatively. A meaning cannot be
  // distinguished by spelling when the only prompt is a voice.
  function soundKey(e){
    const text=(e.reading || e.term).normalize("NFKC").toLowerCase().replace(/\s/gu,"");
    if(e.band.startsWith("en")){
      const ipa=window.Spelling?.pronunciation(e.term,e.meaning);
      // CMUdict lists both /iɹ/ and /ɪɹ/ for the NEAR vowel in this bank.
      // Preserve the teaching transcription, merge only when picking decoys.
      return ipa?ipa.normalize("NFKC").replace(/[ˈˌː. ]/gu,"")
        .replace(/i(?=ɹ)/gu,"ɪ").replace(/(?:eɪ|æ|e)(?=ɹ)/gu,"ɛ"):text;
    }
    if(e.band.startsWith("ja"))return text
      .replace(/[ァ-ヶ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96))
      .replace(/([おこごそぞとどのほぼぽもよろょ])(?:う|お|ー)/gu,"$1ー")
      .replace(/([えけげせぜてでねへべぺめれ])(?:い|え|ー)/gu,"$1ー")
      .replace(/ぢ/gu,"じ").replace(/づ/gu,"ず");
    // Neutralized final consonants can be indistinguishable in isolation.
    return text.normalize("NFD").replace(/[ᇀᆺᆻᆽᆾᇂ]$/u,"ᆮ").replace(/[ᆩᆪᆿ]$/u,"ᆨ")
      .replace(/[ᆹᇁ]$/u,"ᆸ").replace(/ᅢ/gu,"ᅦ");
  }
  const meanings=new WeakMap();
  function senses(e){
    if(!meanings.has(e)){
      // Two different English glosses can describe the same Korean definition.
      // A candidate must be distinct in both lists, even on an English-facing card.
      const text=e.gloss?e.meaning+"\n"+e.gloss:e.meaning;
      const parts=text.normalize("NFKC").toLowerCase().split(/[,;·/\n、]+/u)
        .map(x=>x.replace(/\([^)]*\)/gu,"").replace(/\s+/gu,"").trim()).filter(Boolean);
      meanings.set(e,parts.length?parts:[text]);
    }
    return meanings.get(e);
  }
  const unique=items=>[...new Set(items)];
  const toWords=ids=>unique(ids).map(id=>vocab().getEntry(id)).filter(Boolean);
  function finished(profile,lang){
    const r=vocab().current(profile,lang);
    return r?.phase==="done"?toWords([...r.missed,...r.queue.slice(0,r.size)]):[];
  }
  function wordBatch(profile,lang,level,mode,day,previous=[]){
    const band=lang+level, api=vocab(), deck=api.deck(lang,level) || [], size=api.batchSize(profile,lang);
    const history=record(profile,lang,level,false);
    const excluded=reserved(profile,lang,level);
    const preview=mode!=="review" && mode!=="round";
    // The menu shows the spellings and meanings before the first question.
    // A pending word belongs in the separate, sound-first review instead.
    if(preview)for(const id of Object.keys(history.pending || {}))excluded.add(id);
    const available=deck.filter(e=>!excluded.has(e.id));
    let batch;
    if(mode==="review"){
      batch=toWords(pending(profile,lang,level,false,day)).filter(e=>e.band===band);
    }else if(mode==="round"){
      batch=finished(profile,lang).filter(e=>!excluded.has(e.id));
    }else{
      const recent=previous.length?previous:history.last?.ids || [];
      if(!recent.length){
        const seen=profile.gradedVocab?.cards || {};
        const known=available.filter(e=>seen[e.id]).sort((a,b)=>seen[a.id][1]-seen[b.id][1]);
        const done=finished(profile,lang).filter(e=>!excluded.has(e.id));
        batch=unique([...done,...known,...available]);
      }else{
        // Continue after the final word, even if the last set crossed the end
        // of this level. Re-inserting a small learned pool here loops A/B/A/B.
        // A review can contain only the first word of yesterday's lesson.
        // Resume after the lesson, still leaving the just-heard word out.
        const end=previous.length?previous.at(-1):profile.listenResume?.[band] || recent.at(-1);
        const start=deck.findIndex(e=>e.id===end)+1;
        const rotated=deck.slice(start).concat(deck.slice(0,start));
        batch=rotated.filter(e=>!excluded.has(e.id) && !recent.includes(e.id));
        if(batch.length<size)batch.push(...available.filter(e=>recent.includes(e.id)));
      }
    }
    return {batch:batch.slice(0,size),available};
  }
  function wordChoices(target,batch,available,previous=[],random=Math.random){
    const picture=target.band==="ko0";
    const options=[target], used=new Set(senses(target)), audio=new Set([soundKey(target)]);
    const taken=new Set([target.picture]);
    function add(items){
      for(const e of items){
        if(options.length>=3)break;
        if(e.band!==target.band || !e.meaning || audio.has(soundKey(e)) ||
          (picture && (!e.picture || taken.has(e.picture))) || senses(e).some(x=>used.has(x)))continue;
        options.push(e);
        for(const x of senses(e))used.add(x);
        taken.add(e.picture);
        audio.add(soundKey(e));
      }
    }
    add(shuffled(batch,random));
    if(options.length<3 && available.length){
      const offset=Math.floor(random()*available.length);
      add(available.slice(offset).concat(available.slice(0,offset)));
    }
    if(options.length<2)return [];
    const out=shuffled(options,random);
    if(previous.length && out.indexOf(target)===previous.indexOf(target))out.push(out.shift());
    return out;
  }
  function tiles(item,previous=[],random=Math.random){
    const out=shuffled(item.parts.concat(item.extra),random);
    // Neither a fresh round nor an unlucky retry should print the answer in order.
    const matches=()=>out.filter(part=>item.parts.includes(part)).every((p,i)=>p===item.parts[i]);
    if(matches())out.reverse();
    if(previous.length && previous.every((p,i)=>p===out[i])){
      // Move the two decoys without undoing the shuffle of the right words.
      const [a,b]=item.extra.map(p=>out.indexOf(p));
      [out[a],out[b]]=[out[b],out[a]];
    }
    return out;
  }
  function normalizeCase(lang,s){
    const value=s.normalize("NFKC").toLowerCase().replace(/[\u2018\u2019]/gu,"'");
    return lang==="ja"?value.replace(/[ァ-ヶ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96)):value;
  }
  function written(lang,s){
    // Compare exactly the same English tokens that feedback can highlight.
    if(lang==="en")return units(lang,s).map(word=>word.key).join(" ");
    return normalizeCase(lang,s).replace(/[\s,!?。、]|\.(?![0-9])/gu,"");
  }
  // Japanese sentences wrap at phrase boundaries. Keep 、。？ attached
  // to the preceding phrase, even when written in kana instead of kanji.
  function marksAfter(item){
    let offset=0;
    return item.parts.map(part=>{
      offset+=part.length;
      const mark=item.display?.[offset];
      if(!mark || !"、。？".includes(mark))return "";
      offset++;
      return mark;
    });
  }
  function partForms(item,term,i){
    return [...new Set([term,item.kana?.[i],...(item.forms?.[i] || [])].filter(Boolean))];
  }
  function spellings(item,parts=item.parts,display=false){
    if(item.lang!=="ja" || !item.kana){
      return [display && item.display && parts===item.parts?item.display:join(item.lang,parts),...(item.numbers || [])];
    }
    const marks=display?marksAfter(item):[];
    // A keyboard can also convert only part of a chunk to kanji.
    // Particle spellings still matter (は, へ, を), even when audio differs.
    let variants=[""];
    for(const [i,part] of parts.entries()){
      const slot=item.parts.indexOf(part);
      const forms=partForms(item,part,slot);
      variants=variants.flatMap(prefix=>forms.map(p=>prefix+p+(marks[i] || "")));
    }
    return variants;
  }
  // A translation can admit more than one word order. Both grading and
  // feedback use the same set of orders. Dictation follows the audio.
  function orders(item,reading){
    const result=[item.parts];
    if(reading && item.alsoRead){
      for(const order of item.alsoRead)result.push(order.map(i=>item.parts[i]));
    }
    return result;
  }
  function accepts(item,value,reading=false){
    const typed=written(item.lang,value);
    return orders(item,reading).some(parts=>spellings(item,parts).some(
      text=>typed===written(item.lang,text)));
  }
  function phraseAnswer(item,selection,typed,read){
    const correct=typed?accepts(item,typed,read):read?accepts(item,join(item.lang,selection),true):
      selection.length===item.parts.length && selection.every((s,i)=>s===item.parts[i]);
    return {item,selection,typed,correct,answer:read?"read":correct?"hit":"miss"};
  }

  // Rebuild from this lesson's current text. The draft contains inputs, never a
  // grade or proof of playback. No draft can complete a lesson on its own.
  function interrupted(scene,saved){
    const indices=(a,n)=>Array.isArray(a) && a.length<=n && new Set(a).size===a.length &&
      a.every(i=>Number.isInteger(i) && i>=0 && i<n);
    if(!scene || !saved || !Array.isArray(saved.rows) || !saved.rows.length ||
      typeof saved.feedback!=="boolean" || typeof saved.kana!=="boolean" ||
      saved.rows.length>scene.lines.length || (saved.feedback && saved.rows.length===scene.lines.length))return null;
    const pos=saved.rows.length-1, first=[], orders=new Map();
    for(const [i,row] of saved.rows.entries()){
      const item=scene.lines[i], words=item.parts.concat(item.extra);
      if(!row || row.source!==JSON.stringify([item.parts,item.extra]) ||
        typeof row.typing!=="boolean" || typeof row.read!=="boolean" ||
        typeof row.text!=="string" || row.text.length>160 ||
        !indices(row.bank,words.length) || row.bank.length!==words.length ||
        !indices(row.picked,words.length) ||
        (row.insert!==undefined && (!Number.isInteger(row.insert) || row.insert<0 || row.insert>=row.picked.length)))
        return null;
      const order=row.bank.map(index=>words[index]);
      orders.set(item.id,order);
      if(i<pos || saved.feedback){
        const typed=row.typing?row.text.trim():"";
        if(row.typing?!typed:!row.picked.length)return null;
        first.push(phraseAnswer(item,row.picked.map(n=>order[n]),typed,row.read));
      }
    }
    const {picked,insert,read,text,typing}=saved.rows[pos];
    return {scene,pos,first,orders,typing,kana:saved.kana,feedback:saved.feedback,
      current:{picked,insert,read,text,order:orders.get(scene.lines[pos].id)}};
  }
  function closest(versions,given,keys=v=>v){
    // A one-character substitution explains 打つ合せ more directly than
    // deleting つ to obtain 打合せ. For a missing repeated kana, prefer
    // みんなででかける to an equally close mixed-script alternative.
    function priority(changes){
      const i=changes.findIndex(d=>!d.same);
      const {need,got}=changes[i];
      if(got!==undefined && need!==undefined)return 2;
      if(got===undefined && /^[ぁ-ゖ]$/u.test(need) &&
        (changes[i-1]?.need===need || changes[i+1]?.need===need))return 1;
      return 0;
    }
    let best, distance=Infinity;
    for(const version of versions){
      const diff=difference(keys(version),given);
      const cost=diff.filter(part=>!part.same).length;
      const tie=cost===1 && distance===1 && priority(diff)>priority(best.diff);
      if(cost<distance || tie){distance=cost;best={version,diff};}
      if(!cost)break;
    }
    return best;
  }
  function tileDiff(item,selection,reading=false){
    return closest(orders(item,reading),selection).diff;
  }
  // Compare words in English and individual syllables or kana in Korean
  // and Japanese. Keep the source offsets so punctuation and case survive.
  function units(lang,text){
    const parts=[];
    // Ignore punctuation and word breaks in follow-up / follow - up.
    // Keep the sign, decimal point and separators of 1.0, -3 and 9:30.
    const token=lang==="en"?
      /(?:[^\s.,!?。，、！？．‐‑－–-]|[.,，．‐‑－–-](?=[0-9０-９]))+/gu:
      /[ｦ-ﾝ][ﾞﾟ]|[.．](?=[0-9０-９])|[^\s.,!?。，、！？．]/gu;
    for(const m of text.matchAll(token)){
      const word=m[0],start=m.index;
      parts.push({key:normalizeCase(lang,word),start,end:start+word.length});
    }
    return parts;
  }
  const unchanged=word=>({need:word,got:word,same:true});
  const sameWords=(a,b)=>a.length===b.length && a.every((w,i)=>b[i]===w);
  function changedSlots(item,steps){
    return steps.filter(d=>!d.same && d.need!==undefined).map(d=>item.parts.indexOf(d.need));
  }
  // Compare the words between intact phrases together. In "a glass of
  // coffee" vs "a cup of water", both "a" and "of" should stay unmarked.
  function alignedWords(item,steps,input,words,groups){
    const diff=[];
    let pos=0;
    const from=[],to=[];
    const whole=input.every(t=>t.term);
    function flush(){
      diff.push(...difference(from,to));
      from.length=to.length=0;
    }
    for(const step of steps){
      const slot=item.parts.indexOf(step.need);
      const expected=slot<0?[]:words.filter((_,i)=>groups[i]===slot);
      const actual=step.got===undefined?[]:input[pos++].words;
      if(step.same){
        if(!sameWords(expected,actual))return null;
        flush();
        diff.push(...actual.map(unchanged));
      }else{
        from.push(...expected);
        to.push(...actual);
        if(whole)flush();
      }
    }
    flush();
    return diff;
  }
  // Recover intact words from a keyboard answer. Prefer the longest match
  // so 손수건으로 cannot be mistaken for 수건으로. Unknown stretches stay
  // together until a full choice gives us a reliable boundary again.
  function recognizeTiles(item,supplied,keys){
    const bank=item.parts.concat(item.extra).flatMap((term,i)=>
      partForms(item,term,i)
        .map(text=>({term,words:keys(text)}))).sort((a,b)=>b.words.length-a.words.length);
    const pieces=[];
    for(let pos=0;pos<supplied.length;){
      const match=bank.find(t=>t.words.every((w,i)=>w===supplied[pos+i]));
      if(match){
        if(pieces.some(p=>p.term===match.term))return null;
        pieces.push(match);
        pos+=match.words.length;
      }else{
        if(pieces.at(-1)?.term!==null)pieces.push({term:null,words:[]});
        pieces.at(-1).words.push(supplied[pos++]);
      }
    }
    return pieces.some(p=>p.term!==null)?pieces:null;
  }
  // Compare only whole choices from this exercise. When typing, require the
  // complete answer to map to the bank so a substring of a typo never speaks.
  function answerWords(row){
    const {item,selection,typed}=row;
    if(row.correct)return [];
    if(!typed)return selection;
    const keys=s=>units(item.lang,s.normalize("NFC")).map(u=>u.key);
    const parsed=recognizeTiles(item,keys(typed),keys);
    return parsed && parsed.every(p=>p.term)?parsed.map(p=>p.term):[];
  }
  // A sound pair only makes sense for a single substitution. Don't turn
  // omissions, word order, reading practice or free text into listening errors.
  function singleContrast(row){
    if(row.answer!=="miss")return null;
    const {parts,extra}=row.item, words=answerWords(row);
    if(words.length!==parts.length)return null;
    const slot=words.findIndex((w,i)=>parts[i]!==w);
    if(slot<0 || words.some((w,i)=>i!==slot && parts[i]!==w))return null;
    const other=extra.indexOf(words[slot]);
    return other<0?null:{slot,other};
  }
  function selectedChoices(row){
    const {item}=row, words=answerWords(row);
    const extras=words.map(w=>item.extra.indexOf(w)).filter(i=>i>=0);
    // Hearing the right words out of sequence is not a vocabulary error.
    const reordered=!extras.length && words.length===item.parts.length &&
      item.parts.every(word=>words.includes(word)) && !sameWords(words,item.parts);
    return {extras,reordered};
  }
  function compareTiles(item,input,reading,reference,keys){
    const {version:parts,diff:steps}=closest(orders(item,reading),input.map(t=>t.term));
    const target=parts.map(term=>item.parts.indexOf(term));
    const slots=input.every(t=>t.term)?changedSlots(item,steps):undefined;
    // Keep the learner's accepted spellings in the parts they got right.
    // Typing the exact bank words should show the same answer as tapping
    // them, e.g. "nine thirty" here, not an unexpected switch to "9:30".
    const forms=spellings(item,parts,true);
    if(input.some(t=>!t.term || !sameWords(t.words,keys(t.term))))forms.unshift(reference);
    for(const need of new Set(forms)){
      const groups=groupMap(item,need,reading), order=[...new Set(groups)];
      if(!sameWords(order,target))continue;
      const diff=alignedWords(item,steps,input,keys(need),groups);
      if(diff)return {need,diff,groups,slots};
    }
    return null;
  }
  function compareText(item,typed,reading,selection){
    const {lang}=item;
    const got=typed?typed.normalize("NFC").trim():join(lang,selection);
    const choices=orders(item,reading);
    // Preserve the chosen chunks when a translation allows another order.
    const lines=typed?choices.flatMap(parts=>spellings(item,parts,true)):
      [spellings(item,closest(choices,selection).version,true)[0]];
    // On equal edit distances, correct "2개" with "3개", not a word-form rewrite.
    if(typed && /[0-9]/u.test(got.normalize("NFKC"))){
      const numeric=s=>Number(/[0-9]/u.test(s));
      lines.sort((a,b)=>numeric(b)-numeric(a));
    }
    const keys=str=>units(lang,str).map(unit=>unit.key);
    const supplied=keys(got);
    const {version:need,diff}=closest(lines,supplied,keys);
    if(diff.every(d=>d.same))return {got,need,diff,groups:[]};
    // With two mistakes, character alignment alone can move a correct
    // middle tile. For a single typo retain the finer comparison below.
    if(diff.filter(d=>!d.same).length>1){
      const input=typed?recognizeTiles(item,supplied,keys):selection.map(term=>({term,words:keys(term)}));
      const aligned=input && compareTiles(item,input,reading,need,keys);
      if(aligned)return {got,...aligned};
    }
    const groups=groupMap(item,need,reading);
    // If just one spoken group changed, keep the groups on either side.
    // For example, omitting 会議に出て must not steal the に in 代わりに.
    const reference=keys(need);
    for(const slot of new Set(groups)){
      const start=groups.indexOf(slot), end=groups.lastIndexOf(slot)+1;
      const after=supplied.length-(reference.length-end);
      if(after<start)continue;
      const left=reference.slice(0,start),right=reference.slice(end);
      if(!left.every((key,i)=>key===supplied[i]) || !right.every((key,i)=>key===supplied[after+i]))continue;
      const input=supplied.slice(start,after);
      const changes=difference(reference.slice(start,end),input);
      const aligned=left.map(unchanged).concat(changes,right.map(unchanged));
      // A decoy might contain the entire correct term (손수건 vs 수건).
      const decoy=item.extra.some(alt=>{
        const words=keys(alt);
        return input.length===words.length && input.every((key,i)=>key===words[i]);
      });
      return {got,need,diff:aligned,groups,decoy:decoy?slot:undefined};
    }
    return {got,need,diff,groups};
  }
  function typedDiff(item,typed,reading=false){
    return compareText(item,typed,reading,[]).diff;
  }
  // Link the corrected writing back to the recorded groups. A number can
  // occupy one or two English words, and Japanese input can change scripts
  // halfway through a phrase. Match the accepted form before counting.
  function groupMap(item,text,reading){
    const keys=units(item.lang,text).map(u=>u.key);
    const alternatives=item.parts.map((part,i)=>
      partForms(item,part,i)
        .map(value=>units(item.lang,value).map(u=>u.key)));
    for(const order of orders(item,reading)){
      function assign(part,offset){
        if(part===order.length)return offset===keys.length?[]:null;
        const slot=item.parts.indexOf(order[part]);
        for(const form of alternatives[slot]){
          if(!form.every((key,j)=>key===keys[offset+j]))continue;
          const rest=assign(part+1,offset+form.length);
          if(rest)return Array(form.length).fill(slot).concat(rest);
        }
        return null;
      }
      const result=assign(0,0);
      if(result)return result;
    }
    return [];
  }
  function reviewParts(row){
    if(row.correct)return {slots:[]};
    const {item,selection,typed}=row, read=row.answer==="read";
    if(!typed){
      return {slots:changedSlots(item,tileDiff(item,selection,read))};
    }
    const {diff,groups,decoy,slots}=compareText(item,typed,read,[]);
    if(slots)return {slots};
    if(decoy!==undefined)return {slots:[decoy]};
    // In みんなで + でかける a single missing で can belong to either
    // side. Show that boundary once, without inventing two mistakes.
    if(item.lang==="ja" && diff.filter(d=>!d.same).length===1){
      const i=diff.findIndex(d=>d.got===undefined);
      if(i>=0 && groups[i]!==undefined){
        for(const j of [i-1,i+1]){
          if(groups[j]!==undefined && groups[j]!==groups[i] && diff[i].need===diff[j].need){
            return {slots:groups.slice(Math.min(i,j),Math.max(i,j)+1),repeat:diff[i].need};
          }
        }
      }
    }
    const missed=new Set();
    let unit=0;
    for(const d of diff){
      // An extra sound doesn't imply that a correct neighbor was wrong.
      if(d.need===undefined)continue;
      if(!d.same && groups[unit]!==undefined)missed.add(groups[unit]);
      ++unit;
    }
    return {slots:[...missed]};
  }
  function corrections(item,selection,typed,reading=false){
    const line=compareText(item,typed,reading,selection);
    function decorate(key){
      const text=line[key], letters=units(item.lang,text);
      const ranges=[];
      let i=0;
      for(const change of line.diff){
        if(change[key]===undefined)continue;
        const {start,end}=letters[i++];
        if(change.same)continue;
        const last=ranges.at(-1);
        if(last?.end===start)last.end=end;
        else ranges.push({start,end});
      }
      const tokens=[];
      let cursor=0;
      for(const {start,end} of ranges){
        if(cursor<start)tokens.push({text:text.slice(cursor,start)});
        tokens.push({text:text.slice(start,end),mark:true});
        cursor=end;
      }
      if(cursor<text.length)tokens.push({text:text.slice(cursor)});
      return tokens;
    }
    return {got:decorate("got"),need:decorate("need")};
  }
  function difference(correct,selected){
    // Match in order with the fewest insertions, replacements and deletions.
    // One missed particle should not mark everything after it as wrong.
    const grid=Array.from({length:correct.length+1},(_,i)=>
      Array.from({length:selected.length+1},(_,j)=>i && j?0:i+j));
    for(let i=1;i<=correct.length;i++)for(let j=1;j<=selected.length;j++){
      grid[i][j]=correct[i-1]===selected[j-1]?grid[i-1][j-1]:
        1+Math.min(grid[i-1][j-1],grid[i-1][j],grid[i][j-1]);
    }
    const diff=[];
    let i=correct.length,j=selected.length;
    while(i || j){
      if(i && j && correct[i-1]===selected[j-1]){
        diff.unshift({same:true,need:correct[--i],got:selected[--j]});
      }else if(i && j && grid[i][j]===grid[i-1][j-1]+1){
        diff.unshift({need:correct[--i],got:selected[--j]});
      }else if(i && grid[i][j]===grid[i-1][j]+1){
        diff.unshift({need:correct[--i]});
      }else diff.unshift({got:selected[--j]});
    }
    return diff;
  }
  window.ListeningDeck=Object.freeze({shelf,sentence,episodes,stories,record,recent,picked,pending,wordBatch,wordChoices,recallOrder,
    tiles,phraseAnswer,interrupted,difference,tileDiff,typedDiff,corrections,reviewParts,selectedChoices,singleContrast,marksAfter,shuffled,join,finished,accepts});
})();
