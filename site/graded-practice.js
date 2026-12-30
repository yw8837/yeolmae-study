/* Short vocabulary rounds. Profiles store headwords so catalog reordering preserves progress. */
(() => {
  "use strict";
  const labels = {
    ko: ["유아", "초등 저학년", "초등 고학년", "중학", "고등", "수능", "수능 이후"],
    en: ["첫 영어", "생활 기초", "일상 표현", "일상 심화", "업무 · TOEIC", "학술 영어", "심화 · TOEFL"],
    ja: ["N5 입문", "N4 초급", "N3 중급", "N2 중상급", "N1 고급"]
  };
  const coreLevels = Object.fromEntries(Object.entries(labels).map(([lang,names])=>[lang,names.length]));
  const extraLabels = {ko:["Learn Korean · 초급","Learn Korean · 중급","Learn Korean · 고급"],
    en:["A1","A2","B1","B2","C1","C2"].map(name=>"확장 어휘 · "+name),
    ja:["입문","초급","중급","중상급","고급"].map(name=>"한자어 확장 · "+name)};
  const limit = 5, day = 86400000;
  const intervals = [1, 3, 7, 14, 30, 60];
  // A first encounter is followed up tomorrow. Later attempts use the actual
  // elapsed time, not the planned interval. Immediate retries never call this.
  let scheduler;
  function schedule(data,id,now,independent,recall,box) {
    const old=data.cards[id], saved=data.memory?.[id], lib=window.FSRS;
    const fallback=now+intervals[Math.max(0,box-1)]*day;
    if(!lib) return fallback;
    scheduler ??= lib.fsrs({enable_fuzz:false,enable_short_term:false,maximum_interval:60});
    const card=lib.createEmptyCard(now);
    if(saved && old && saved[0]<=now) {
      const [last,stability,difficulty,reps,lapses]=saved;
      Object.assign(card,{state:lib.State.Review,stability,difficulty,reps,lapses,
        due:new Date(old[1]),last_review:new Date(last),scheduled_days:Math.max(1,Math.round((old[1]-last)/day))});
    }
    const grade=!independent?lib.Rating.Again:recall?lib.Rating.Good:lib.Rating.Hard;
    const next=scheduler.next(card,new Date(now),grade).card;
    // Keep the existing two-number card index readable by older clients.
    // Memory rows store no learner text. The final flag records a unique harvest.
    const earned=saved?.[5] || Number(!!old && old[1]<=now && independent && (!saved || now-saved[0]>=day));
    (data.memory ??= {})[id]=[now,next.stability,next.difficulty,next.reps,next.lapses,earned];
    return now+day*(!old || !independent?1:Math.min(60,Math.max(1,next.scheduled_days)));
  }
  function harvestProgress(p,lang) {
    let total=0,earned=0;
    for(const [id,row] of Object.entries(p.gradedVocab?.memory || {})) {
      if(!id.startsWith(lang+"/") && !(lang==="ko" && id.startsWith("learn-ko/"))) continue;
      total++;
      earned+=row[5];
    }
    return {total,earned};
  }
  const cardId = (lang, term) => lang + "/" + term;
  const bands = new Map(), cards = new Map();
  for(const lang of Object.keys(labels)) labels[lang].push(...extraLabels[lang]);
  const validBands = new Set(Object.entries(labels).flatMap(([lang,names])=>names.map((_,i)=>lang+i)));
  const coreLoads = new Map(), loads = new Map(), failures = new Set();
  const ready = lang => bands.has(lang+coreLevels[lang]);
  function loadScript(file, name) {
    if(window[name]) return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src=file;
      script.onload=()=>window[name]?resolve():reject(Error(file));
      script.onerror=()=>{script.remove();reject(Error(file));};
      document.head.append(script);
    });
  }
  let youngLoad;
  function loadYoungAudio() {
    if(window.youngClips) return Promise.resolve();
    if(youngLoad) return youngLoad;
    youngLoad=loadScript("young-bank.js","youngClips").catch(()=>{youngLoad=null;});
    return youngLoad;
  }
  function waitForYoungAudio() {
    // Keep loading in the background if vocabulary is ready on a slow connection.
    return new Promise(resolve=>{
      const timeout=setTimeout(resolve,1800);
      loadYoungAudio().then(()=>{
        clearTimeout(timeout);
        resolve();
      });
    });
  }
  // Ordinary cards and fully resolved bookmarks can use the core list alone.
  // Scheduled reviews still need the complete catalog.
  function loadCore(lang) {
    if(!coreLoads.has(lang)) {
      const name="StudyVocab"+lang.toUpperCase();
      const request=loadScript("graded-"+lang+".js",name)
        .then(()=>{index(lang,window[name],0);failures.delete(lang+"-core");})
        .catch(error=>{failures.add(lang+"-core");coreLoads.delete(lang);throw error;});
      coreLoads.set(lang,request);
    }
    return coreLoads.get(lang);
  }
  function loadLevel(lang,level,profile) {
    if(level>=coreLevels[lang]) return load(lang);
    const core=loadCore(lang);
    if(lang!=="ko" || level!==0 || typeof document==="undefined" || window.youngClips) return core;
    // The first three pictures arrive with their own audio. For a returning
    // learner the next word may still require the full library.
    const audio=waitForYoungAudio();
    return core.then(()=>{
      if(profile && window.youngStarterClips && !summary(profile,lang,level).seen) return;
      return audio;
    });
  }
  function failed(lang,level) { return failures.has(level<coreLevels[lang]?lang+"-core":lang); }
  function retry(lang) { failures.delete(lang);failures.delete(lang+"-core"); }
  function load(lang) {
    if(!loads.has(lang)) {
      const code=lang.toUpperCase();
      const audio=lang==="ko" && typeof document!=="undefined" && !window.youngClips
        ? [waitForYoungAudio()] : [];
      const request=Promise.all([loadCore(lang),loadScript("graded-ref-"+lang+".js","StudyRef"+code),...audio])
        .then(()=>{
          const terms=new Set(window["StudyVocab"+code].flat().map(row=>row[0].normalize("NFKC").toLowerCase()));
          const extra=window["StudyRef"+code].map(rows=>rows.filter(row=>
            lang==="ko" || !terms.has(row[0].normalize("NFKC").toLowerCase())));
          index(lang,extra,coreLevels[lang]);
          failures.delete(lang);
        })
        .catch(error=>{failures.add(lang);loads.delete(lang);throw error;});
      loads.set(lang,request);
    }
    return loads.get(lang);
  }
  function index(lang,levels,offset) {
    const entries=new Map();
    const decks=levels.map((rows,i)=>{
      const level=i+offset, band=lang+level;
      return rows.map(([term, meaning, reading, example, translation, picture, gloss, definition]) => {
        // A few Japanese glosses repeat the target kanji in parentheses.
        // Keep the pinned source intact and remove only the answer annotation.
        if(lang==="ja" && meaning.endsWith("("+term+")"))meaning=meaning.slice(0,-term.length-2);
        const entry = {id: cardId(lang==="ko" && level>=coreLevels.ko ? "learn-ko" : lang,term), term, meaning, reading, example, translation, picture, gloss, definition, band};
        if (cards.has(entry.id) || entries.has(entry.id)) throw Error("Repeated vocabulary headword: " + entry.id);
        entries.set(entry.id,entry);
        return entry;
      });
    });
    // A failed validation must not leave half a deck on the next attempt.
    for(const [id,entry] of entries) cards.set(id,entry);
    decks.forEach((rows,i)=>bands.set(lang+(i+offset),rows));
  }
  const plain = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const between = (value, low, high) => Number.isSafeInteger(value) && value >= low && value <= high;
  const isId = id => typeof id==="string" && /^(?:ko|en|ja|learn-ko)\/[^\u0000-\u001f]{1,140}$/u.test(id);
  function valid(data) {
    if (data === undefined) return true;
    if (data?.practiceDays!==undefined && ![3,5,7].includes(data.practiceDays)) return false;
    if (data?.readAloud!==undefined && typeof data.readAloud!=="boolean") return false;
    if (!plain(data) || data.version !== 1 || !plain(data.levels) || !plain(data.runs) || !plain(data.cards)) return false;
    if(data.memory!==undefined) {
      if(!plain(data.memory)) return false;
      for(const [id,row] of Object.entries(data.memory)) {
        if(!isId(id) || !data.cards[id] || !Array.isArray(row) || row.length!==6) return false;
        const [last,stability,difficulty,reps,lapses,earned]=row;
        if(!between(last,0,8640000000000000) || !Number.isFinite(stability) || stability<=0 || stability>36500 ||
           !Number.isFinite(difficulty) || difficulty<1 || difficulty>10 || !between(reps,1,1000000) ||
           !between(lapses,0,reps) || !between(earned,0,1)) return false;
      }
    }
    if(data.pictureMatches!==undefined && (!plain(data.pictureMatches) ||
        Object.entries(data.pictureMatches).some(([id,flag])=>flag!==true || !id.startsWith("ko/") || data.cards[id]?.[0]!==0))) return false;
    if(data.readingReviews!==undefined && (!plain(data.readingReviews) ||
        Object.entries(data.readingReviews).some(([id,flag])=>flag!==true || !id.startsWith("ja/") || data.cards[id]?.[0]!==0))) return false;
    for (const [lang,level] of Object.entries(data.levels))
      if (!validBands.has(lang+level) || !Number.isInteger(level)) return false;
    for (const [id,record] of Object.entries(data.cards))
      if (!isId(id) || !Array.isArray(record) || record.length !== 2 ||
          !between(record[0],0,intervals.length) || !between(record[1],0,8640000000000000)) return false;
    if(data.paused!==undefined && (!plain(data.paused) ||
        Object.entries(data.paused).some(([band,r])=>!plain(r) || r.phase==="done" ||
          !Array.isArray(data.runs[band]?.fresh) || data.runs[band].fresh.length))) return false;
    for (const [band, r] of [...Object.entries(data.runs),...Object.entries(data.paused || {})]) {
      if (!validBands.has(band) || !plain(r) || !Array.isArray(r.queue) || !Array.isArray(r.fresh) ||
          !Array.isArray(r.missed) || !between(r.seed,0,0xffffffff) || !between(r.size,1,limit) ||
          r.queue.length < r.size || r.queue.length > 2*r.size ||
          !between(r.pos,0,r.queue.length) || !between(r.taught,0,r.fresh.length) ||
          !["teach","ask","feedback","done"].includes(r.phase)) return false;
      if(r.errors!==undefined && (!plain(r.errors) || Object.entries(r.errors).some(([id,x])=>
        !r.missed.includes(id) || !plain(x) || !["term","meaning","definition","reading","picture","context"].includes(x.mode) ||
        (x.typed!==undefined ? typeof x.typed!=="string" || !x.typed || x.typed.length>120 :
          x.pick!==null && (!isId(x.pick) || x.pick===id))))) return false;
      if(r.firstSlots!==undefined && (r.format!==2 || !plain(r.firstSlots) ||
        Object.entries(r.firstSlots).some(([id,slot])=>!r.missed.includes(id) ||
          !between(slot,0,band==="ko0"?2:3)))) return false;
      if(r.answerDraft!==undefined) {
        const d=r.answerDraft;
        if(!plain(d) || !between(d.pos,0,Math.min(r.pos,r.queue.length-1)) || d.id!==r.queue[d.pos] ||
           typeof d.text!=="string" || !d.text || d.text.length>120 || /[\r\n]/.test(d.text)) return false;
      }
      if(r.chosen!==undefined && !isId(r.chosen)) return false;
      if(r.format!==undefined && r.format!==2) return false;
      if(r.harvested!==undefined && !between(r.harvested,0,r.size-r.fresh.length)) return false;
      if(r.sceneVersion!==undefined && (r.sceneVersion!==1 || r.format!==2 || !band.startsWith("ja"))) return false;
      if(r.choiceVersion!==undefined && (r.choiceVersion!==1 || r.format!==2 || !band.startsWith("en"))) return false;
      if(r.retryInput!==undefined && (r.phase!=="feedback" || r.pos<r.size || r.correct ||
        typeof r.retryInput!=="string" || !r.retryInput || r.retryInput.length>120)) return false;
      if(r.recalled!==undefined && (!Array.isArray(r.recalled) || r.recalled.length>r.size ||
          new Set(r.recalled).size!==r.recalled.length || r.recalled.some(id=>!r.missed.includes(id)))) return false;
      if(r.quietMatches!==undefined && (band!=="ko0" || !Array.isArray(r.quietMatches) ||
          new Set(r.quietMatches).size!==r.quietMatches.length ||
          r.quietMatches.some(id=>!r.missed.includes(id) || r.errors?.[id] || r.recalled?.includes(id)))) return false;
      const original = new Set(r.queue.slice(0,r.size));
      if(r.previousMisses!==undefined && (!Array.isArray(r.previousMisses) ||
          new Set(r.previousMisses).size!==r.previousMisses.length ||
          r.previousMisses.some(id=>!original.has(id) || r.fresh.includes(id)))) return false;
      if (original.size!==r.size || [...original].some(id=>!isId(id)) ||
          [r.fresh,r.missed].some(list=>list.length>r.size || new Set(list).size!==list.length || list.some(id=>!original.has(id))) ||
          r.queue.slice(r.size).some((id,i)=>id!==r.missed[i]) || r.queue.length!==r.size+r.missed.length ||
          (r.phase==="done") !== (r.pos===r.queue.length) || (r.phase==="teach") !== (r.taught<r.fresh.length) ||
          (r.phase==="feedback" && typeof r.correct!=="boolean")) return false;
    }
    return true;
  }
  function dataFor(p) {
    return p.gradedVocab ??= {version:1, levels:{}, runs:{}, cards:{}};
  }
  function levelFor(p, lang) { return p.gradedVocab?.levels[lang] ?? 0; }
  function summary(p, lang, level, now=Date.now()) {
    const rows = bands.get(lang+level);
    let due=0, seen=0;
    for (const {id} of rows) {
      const record = p.gradedVocab?.cards[id];
      if (record) { seen++; if (record[1]<=now) due++; }
    }
    return {total:rows.length, due, seen};
  }
  // A mixed quiz owns its cards until it finishes. The separate review
  // button must count and select from the same remaining cards, even
  // before vocabulary files for other levels have loaded.
  function reservedForReview(data,band) {
    const run=data?.paused?.[band] || data?.runs?.[band];
    return run && run.phase!=="done" && run.fresh.length ? run.queue : [];
  }
  function availableReviews(p,lang,now) {
    const data=p.gradedVocab;
    const reserved=new Set(Object.keys(data?.runs || {}).flatMap(band=>reservedForReview(data,band)));
    const prefixes=lang==="ko"?["ko/","learn-ko/"]:[lang+"/"];
    return Object.entries(data?.cards || {}).filter(([id,r])=>
      r[1]<=now && !reserved.has(id) && prefixes.some(prefix=>id.startsWith(prefix)));
  }
  function dueCount(p,lang,now=Date.now()) {
    return availableReviews(p,lang,now).length;
  }
  function dueLevel(p,lang,now=Date.now()) {
    const earliest=availableReviews(p,lang,now).filter(([id])=>
      cards.get(id)?.band.startsWith(lang)).sort((a,b)=>a[1][1]-b[1][1])[0];
    return earliest ? Number(cards.get(earliest[0]).band.slice(lang.length)) : levelFor(p,lang);
  }
  function select(p,lang,level) {
    if (Number.isInteger(level) && validBands.has(lang+level)) dataFor(p).levels[lang] = level;
  }
  const batchSize=(p,lang)=>lang==="ko" && levelFor(p,lang)===0 ? 3 : limit;
  // Share the next ordinary batch with both previews. An explicit review
  // excludes the unfinished quiz and never introduces a new headword.
  function nextBatch(p,lang,now=Date.now(),dueOnly=false) {
    const data=p.gradedVocab, band=lang+levelFor(p,lang), rows=bands.get(band) || [];
    const old=current(p,lang), size=batchSize(p,lang);
    const reserved=dueOnly?reservedForReview(data,band):null;
    const known=data?.cards || {};
    const due=rows.filter(e=>known[e.id]?.[1]<=now && !reserved?.includes(e.id))
      .sort((a,b)=>known[a.id][1]-known[b.id][1]).slice(0,size);
    const fresh=[];
    if(!dueOnly){
      // Never postpone the first full return after a set of new words.
      // Later, protect one slot from a backlog of daily reviews.
      const reserve=old?.phase==="done" && old.fresh.length<=1;
      const room=Math.max(size-due.length,reserve?1:0);
      if(room)for(const entry of rows){
        if(!known[entry.id])fresh.push(entry);
        if(fresh.length===room)break;
      }
      if(due.length+fresh.length>size)due.pop();
    }
    return {due,fresh};
  }
  function caughtUp(p,lang,now=Date.now()) {
    const band=lang+levelFor(p,lang), rows=bands.get(band), data=p.gradedVocab;
    const run=data?.runs?.[band];
    if(!rows?.length || !data || data.paused?.[band] || (run && run.phase!=="done"))return false;
    return rows.every(e=>data.cards[e.id]?.[1]>now);
  }
  // Optional play never changes grades or the schedule. Rotate through this
  // level outside the last quiz. The cursor belongs to this open profile only.
  const cursors=new WeakMap();
  function moreWords(p,lang,now=Date.now()) {
    if(!caughtUp(p,lang,now))return [];
    const band=lang+levelFor(p,lang), last=current(p,lang), count=batchSize(p,lang);
    const recent=new Set(last?.queue);
    const pool=bands.get(band).filter(e=>!recent.has(e.id));
    if(pool.length<count)return [];
    const turns=cursors.get(p) || new Map();
    const date=Math.floor((now-new Date(now).getTimezoneOffset()*60000)/day);
    const turn=turns.get(band);
    const start=turn && turn.last===last && turn.date===date ? turn.next :
      (date*count+(last?.seed || 0))%pool.length;
    turns.set(band,{last,date,next:(start+count)%pool.length});
    cursors.set(p,turns);
    return Array.from({length:count},(_,i)=>pool[(start+i)%pool.length]);
  }
  function start(p,lang,now,dueOnly=false) {
    const data=dataFor(p), band=lang+levelFor(p,lang), old=current(p,lang);
    const paused=data.paused?.[band];
    const running=old && old.phase!=="done";
    if(running && (!dueOnly || paused || !old.fresh.length)) return;
    if(paused && !dueOnly) {
      data.runs[band]=paused;
      delete data.paused[band];
      if(!Object.keys(data.paused).length) delete data.paused;
      if(current(p,lang)) return;
    }
    const {due,fresh}=nextBatch(p,lang,now,dueOnly);
    const queue=[...due,...fresh].map(e=>e.id);
    if (!queue.length) return;
    if(running) (data.paused ??= {})[band]=old;
    // Capture the last independent attempts before this round updates the interval boxes.
    const previousMisses=due.filter(e=>data.cards[e.id][0]===0 && !data.pictureMatches?.[e.id]).map(e=>e.id);
    data.runs[band]={format:2,...(lang==="en"?{choiceVersion:1}:{}),...(lang==="ja"?{sceneVersion:1}:{}),
      queue,size:queue.length,fresh:fresh.map(e=>e.id),previousMisses,missed:[],errors:{},seed:Math.floor(Math.random()*0x100000000),
      phase:fresh.length?"teach":"ask", taught:0, pos:0};
  }
  function current(p,lang) {
    const band=lang+levelFor(p,lang), r=p.gradedVocab?.runs[band];
    return r && r.queue.every(id=>cards.get(id)?.band===band) ? r : null;
  }
  function entryFor(r) {return cards.get(r.phase==="teach" ? r.fresh[r.taught] : r.queue[r.pos]);}
  // Keep the original queue readable by older backups. A correct match made
  // after playback failed stays due tomorrow, but isn't another task today.
  function roundProgress(r) {
    const skip=i=>i>=r.size && r.quietMatches?.includes(r.queue[i]);
    let next=r.pos+1;
    while(next<r.queue.length && skip(next)) next++;
    const before=r.queue.slice(r.size,r.pos).filter(id=>r.quietMatches?.includes(id)).length;
    return {pos:r.pos-before,total:r.queue.length-(r.quietMatches?.length || 0),next};
  }
  // A result is available only once every initial answer is on record.
  // Early closure skips the optional practice queue without changing due dates.
  function canFinish(p,lang) {
    const r=current(p,lang);
    return r?.phase==="feedback" && r.pos===r.size-1 && r.missed.length>0 &&
      !(lang==="ko" && levelFor(p,lang)===0);
  }
  function advance(p,lang,{resultsOnly=false}={}) {
    const r=current(p,lang);
    if(resultsOnly && !canFinish(p,lang))return false;
    if (r?.phase==="teach") {
      if (++r.taught===r.fresh.length) r.phase="ask";
    } else if (r?.phase==="feedback") {
      delete r.hint;
      delete r.chosen;
      delete r.retryInput;
      delete r.writing;
      r.pos=resultsOnly?r.queue.length:roundProgress(r).next;
      r.phase=r.pos===r.queue.length ? "done" : "ask";
      if(r.phase==="done") delete r.firstSlots;
      return r.phase==="done";
    }
  }
  const normalize = text => String(text || "").normalize("NFKC").toLowerCase().trim().replace(/[’‘]/g,"'").replace(/\s+/gu," ");
  const hira = text => normalize(text).replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-96));
  function cloze(e, lang) {
    const sentence=e.example || "";
    if(!sentence || !e.term || normalize(sentence)===normalize(e.term)) return "";
    // A capitalized example can still contain a lower-case headword. Only mask
    // one complete occurrence. Never turn contractions or compounds into hints.
    if(lang==="en"){
      const hay=sentence.toLowerCase(), term=e.term.toLowerCase();
      const bound=c=>c && /[\p{L}\p{N}'’\-]/u.test(c);
      let match=-1;
      for(let i=hay.indexOf(term);i>=0;i=hay.indexOf(term,i+1)){
        if(bound(hay[i-1]) || bound(hay[i+term.length])) continue;
        if(match>=0) return "";
        match=i;
      }
      return match<0?"":sentence.slice(0,match)+"＿＿"+sentence.slice(match+term.length);
    }
    const at=sentence.indexOf(e.term);
    if(at<0 || sentence.lastIndexOf(e.term)!==at) return "";
    const before=sentence[at-1] || "", after=sentence[at+e.term.length] || "";
    if(lang==="ko" && /[가-힣]/u.test(before)) return "";
    if(lang==="ja") {
      // Keep compounds intact (会 in 会社), but let a standalone kana
      // expression come before a verb or noun, e.g. ゆっくり話す.
      const kanaEnd=/(?:[一-鿿][ぁ-ゖ]+|^[ぁ-ゖァ-ヺー]{2,})$/u.test(e.term);
      if(/[一-鿿]/u.test(before) || (/[一-鿿]/u.test(after) && !kanaEnd)) return "";
    }
    return sentence.slice(0,at)+"＿＿"+sentence.slice(at+e.term.length);
  }
  function readingMiss(e,error) {
    return e.band.startsWith("ja") && e.reading && e.term!==e.reading &&
      (error?.mode==="reading" || (error?.typed && /^[ぁ-ゖァ-ヺー]+$/u.test(error.typed.normalize("NFKC").trim())));
  }
  // The first attempt determines the review interval. A retry can use a new
  // situation only if both options belong to the original batch.
  const sentenceKey=text=>normalize(String(text || "")).replace(/[.!?。！？]+$/u,"").trim();
  function retryScene(lang,r,e) {
    if(r.format!==2 || r.pos<r.size || e.band==="ko0" || !window.ScenePlay) return null;
    const batch=r.queue.slice(0,r.size).map(id=>cards.get(id));
    const reading=readingMiss(e,r.errors?.[e.id]);
    // A kana answer alone cannot resolve a spelling choice. Leave those
    // contrasts to the bonus and keep the divisor for saved retries stable.
    const scenes=window.ScenePlay.pairs(lang,batch).filter(item=>!item.kana && item.since<=(r.sceneVersion || 0) &&
      item.answer.id===e.id &&
      sentenceKey(window.ScenePlay.fill(item,lang).text)!==sentenceKey(e.example) &&
      (!reading || hira(item.options[0].reading)!==hira(item.options[1].reading)));
    return scenes.length?scenes[(r.seed+r.pos)%scenes.length]:null;
  }
  // Offer one short context after a finished round. Never preview an answer
  // that's due, or repeat a sentence already used to teach or repair a word.
  function followupScenes(lang,r,now,records) {
    if(r?.phase!=="done" || r.format!==2 || !window.ScenePlay) return [];
    const batch=r.queue.slice(0,r.size).map(id=>cards.get(id));
    if(batch.some(e=>!e || e.band==="ko0" || !(records[e.id]?.[1]>now))) return [];
    const used=new Set(batch.map(e=>sentenceKey(e.example)));
    r.missed.forEach((id,i)=>{
      const scene=retryScene(lang,{...r,pos:r.size+i},cards.get(id));
      if(scene) used.add(sentenceKey(window.ScenePlay.fill(scene,lang).text));
    });
    const learnedMate=term=>{
      const id=cardId(lang,term), record=records[id];
      return record?.[0]>0 && record[1]>now?cards.get(id):null;
    };
    const available=window.ScenePlay.pairs(lang,batch,learnedMate).filter(scene=>
      !used.has(sentenceKey(window.ScenePlay.fill(scene,lang).text)));
    // The word just corrected is a candidate, not a giveaway.
    const focus=available.filter(scene=>scene.options.some(e=>r.missed.includes(e.id)));
    return (focus.length?focus:available).map(scene=>({...scene,
      // Extended English pairs can mix parts of speech. Withhold the line
      // until the reveal. Core grammar items still need their sentence.
      cueOnly:lang==="en" && Number(scene.answer.band.slice(2))>=coreLevels.en
    }));
  }
  function usableDefinition(e,lang) {
    if(!e.definition || (e.reading && e.definition.includes(e.reading))) return false;
    const definition=normalize(e.definition), term=normalize(e.term);
    // Silent-e verbs can reveal the answer as "guiding" rather than "guide".
    return !definition.includes(term) &&
      !(lang==="en" && term.endsWith("e") && definition.includes(term.slice(0,-1)+"ing"));
  }
  function modeFor(p,lang,r,e) {
    const mode=promptMode(p,lang,r,e);
    // A small restored vocabulary may contain only synonyms. Ask for a
    // written answer, preferably in context, without adding unseen words.
    if((mode==="meaning" || mode==="term") && !choices(p,lang,r,e,mode).length)
      return cloze(e,lang)?"context":usableDefinition(e,lang)?"definition":"term";
    return mode;
  }
  function promptMode(p, lang, r, e) {
    if(lang==="ko" && e.picture && e.band==="ko0") return "picture";
    if(r.format===2 && r.pos>=r.size) {
      if(readingMiss(e,r.errors?.[e.id])) return "reading";
      if(retryScene(lang,r,e)) return "context";
      const first=r.errors?.[e.id]?.mode;
      // The teaching card already showed e.example. Without another authored
      // sentence, change the task rather than reusing that same example.
      if(r.errors?.[e.id]?.typed) return "term";
      return first==="meaning"?"term":"meaning";
    }
    const box=p.gradedVocab?.cards[e.id]?.[0] || 0;
    if(r.format===2 && lang==="ja" && p.gradedVocab?.readingReviews?.[e.id] && e.reading && e.term!==e.reading)
      return "reading";
    if(lang==="ja" && e.reading && e.term!==e.reading && box%3===1) return "reading";
    if((box%3===2 || (r.pos>=r.size && box===0)) && cloze(e,lang)) return "context";
    if(box%3===2 && usableDefinition(e,lang)) return "definition";
    if(box>=1 && (lang!=="ja" || box>=3) && box%3!==2) return "meaning";
    return "term";
  }
  function optionValue(e,mode) {return mode==="picture"?e.picture:mode==="reading"?e.reading:mode==="meaning"?e.meaning:e.term;}
  const meaningPartsCache=new WeakMap();
  function meaningParts(entry) {
    let parts=meaningPartsCache.get(entry);
    if(!parts) {
      // Compare complete listed senses, never substrings (e.g. 말 and 말하다).
      parts=[...new Set(entry.meaning.normalize("NFKC").split(/[,;·/\n]+/u)
        .map(part=>part.trim().replace(/\s+/gu," ")).filter(Boolean))];
      meaningPartsCache.set(entry,parts);
    }
    return parts;
  }
  // A style of writing or a degree of politeness is a poor distractor
  // when both options fit the same cue. Explicit contrast scenes are separate.
  const sharedChoices=new Map();
  for(const group of ["鞄 かばん","いろいろ 色々","皿 お皿","風呂 お風呂","零 ゼロ",
      "用意 準備 支度","幸せ 幸福","突然 急に","混む 込む","こじれる 拗れる"]) {
    for(const term of group.split(" ")) sharedChoices.set(term,group);
  }
  function choices(p,lang,r,e,mode) {
    const separate=lang==="en" && r.choiceVersion===1;
    const sounds=mode==="reading" ? new Set([e.reading,...otherReadings(e)].map(hira)) : null;
    const rows=bands.get(e.band), options=[e], labelsSeen=new Set([optionValue(e,mode)]), meanings=new Set(separate?meaningParts(e):[e.meaning]);
    // Seeded traversal keeps choices stable after a page reload.
    let random=(r.seed ^ Math.imul(r.pos+1,2654435761))>>>0;
    const pick=n=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return Math.floor(random/4294967296*n);};
    const scene=retryScene(lang,r,e);
    const count=scene?2:r.format===2 && mode==="picture"?3:4;
    const variants=lang==="ja" && !scene && mode!=="reading" ? new Set([sharedChoices.get(e.term)]) : null;
    function addFrom(pool,knownOnly=false) {
      const offset=pick(pool.length), ordered=pool.map((_,i)=>pool[(offset+i)%pool.length]);
      if(r.format===2 && lang==="ja" && !scene && ["term","context"].includes(mode)) {
        // Prefer comparable written forms among the words already taught.
        // E.g. 趣旨 should retain 趣向, instead of being the only non-意 option.
        const form=term=>term.endsWith("的")?"的":/[ぁ-ゖァ-ヺ]$/u.test(term)?"kana":"kanji";
        const rank=item=>(form(item.term)===form(e.term)?2:0)+(item.term[0]===e.term[0]?1:0);
        ordered.sort((a,b)=>rank(b)-rank(a));
      }
      for (const item of ordered) {
        if(options.length>=count) break;
        if(knownOnly && !p.gradedVocab.cards[item.id]) continue;
        const variant=variants && sharedChoices.get(item.term);
        if(variant && variants.has(variant)) continue;
        const display=optionValue(item,mode);
        const senses=separate?meaningParts(item):[item.meaning];
        if (!display || labelsSeen.has(display) || (!scene && senses.some(sense=>meanings.has(sense))) || item.term===e.term) continue;
        if(sounds){
          const forms=[item.reading,...otherReadings(item)].map(hira);
          if(forms.some(k=>sounds.has(k))) continue;
          forms.forEach(k=>sounds.add(k));
        }
        if(variant) variants.add(variant);
        labelsSeen.add(display); senses.forEach(sense=>meanings.add(sense)); options.push(item);
      }
    }
    // Preserve pending rounds and the selection a user already saw on an older build.
    if(scene) addFrom(scene.options);
    else if(r.format===2) {
      const taught=r.queue.slice(0,r.size);
      // Compare the actual mix-up when it is eligible for the new prompt.
      // addFrom still excludes synonyms, duplicate readings and variant spellings.
      if(r.pos>=r.size && Number.isInteger(r.firstSlots?.[e.id])){
        const picked=cards.get(r.errors?.[e.id]?.pick);
        if(picked?.band===e.band && (taught.includes(picked.id) || p.gradedVocab.cards[picked.id]))
          addFrom([picked]);
      }
      addFrom(taught.map(id=>cards.get(id)));
      if(options.length<count) addFrom(rows,true);
      // An old or partial picture record may only have one known image.
      // Fill missing picture slots from that same trio without teaching or scoring them.
      if(mode==="picture" && options.length<count) {
        const first=Math.min(rows.length-count,Math.floor(rows.indexOf(e)/count)*count);
        addFrom(rows.slice(first,first+count));
      }
    } else addFrom(rows);
    if(mode!=="picture" && options.length===1) return [];
    for(let i=options.length-1;i>0;i--){const j=pick(i+1);[options[i],options[j]]=[options[j],options[i]];}
    // Keep two-way contrasts unpredictable. With at least three options
    // there is room to move the answer without giving away its new slot.
    const first=r.firstSlots?.[e.id];
    if(r.pos>=r.size && options.length>=3 && options[first]===e) {
      const other=(first+1+pick(options.length-1))%options.length;
      [options[first],options[other]]=[options[other],options[first]];
    }
    return options;
  }
  function otherReadings(e) {
    return window.JapaneseAnswers?.others(e) || [];
  }
  function accepts(e,lang,mode,value) {
    if(mode!=="reading" && normalize(value)===normalize(e.term)) return true;
    if(lang!=="ja" || !e.reading) return false;
    if(window.JapaneseAnswers?.written?.(e,mode,normalize(value))) return true;
    const input=hira(value);
    return input===hira(e.reading) || otherReadings(e).some(r=>input===hira(r));
  }
  function matchReadingScript(text,sample) {
    if(/^[ァ-ヺー]+$/u.test(sample)) return text.replace(/[ぁ-ゖ]/gu,c=>String.fromCharCode(c.charCodeAt(0)+96));
    if(/^[ぁ-ゖー]+$/u.test(sample)) return text.replace(/[ァ-ヶ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96));
    return text;
  }
  // Only compare a reviewed spelling pair if the learner supplied its mate.
  function writtenContrast(e,mode,input) {
    if(!input || !e.band.startsWith("ja") || !["term","context"].includes(mode))return null;
    const other=cards.get(cardId("ja",normalize(input)));
    if(!other || other===e || other.band!==e.band || !e.reading || other.reading!==e.reading)return null;
    return window.ScenePlay?.pairs?.("ja",[e,other]).some(s=>s.kana)?other:null;
  }
  // Only explain a single change. Never quote a learner's free text.
  function kanaSizeHint(e,value) {
    if(!value || !e.reading)return "";
    const want=hira(e.reading), typed=hira(value);
    if(want.length!==typed.length || !/^[ぁ-ゖー]+$/u.test(typed))return "";
    const i=Array.from(want).findIndex((c,n)=>typed[n]!==c);
    if(i<0 || want.slice(i+1)!==typed.slice(i+1))return "";
    const small="ぁぃぅぇぉっゃゅょ", full="あいうえおつやゆよ", c=e.reading[i];
    if(full[small.indexOf(want[i])]===typed[i])
      return want[i]==="っ"?`작은 ${c}도 한 박이에요. ${c==="ッ"?"ツ":"つ"}처럼 따로 읽지 않아요.`:
        `작은 ${c}는 앞 글자와 한 박에 읽어요.`;
    if(small[full.indexOf(want[i])]===typed[i])return `여기서는 ${c} 한 글자를 따로 한 박에 읽어요.`;
    return "";
  }
  function readingMarkHint(e,mine,underlined=true) {
    const size=kanaSizeHint(e,mine);
    if(size)return size;
    const answer=e.reading;
    if(!answer || mine.length!==answer.length || !/^[ぁ-ゖァ-ヺー]+$/u.test(answer)) return "";
    const i=Array.from(answer).findIndex((c,n)=>mine[n]!==c);
    if(i<0 || mine.slice(i+1)!==answer.slice(i+1)) return "";
    const [from,oldMark]=mine[i].normalize("NFD"), [to,newMark]=answer[i].normalize("NFD");
    if(from!==to || oldMark===newMark) return "";
    const mark=(newMark || oldMark)==="\u309a"?"반탁점(゜)":"탁점(゛)";
    const position=i===answer.length-1?"마지막":underlined?"밑줄 친":`${i+1}번째`;
    return `${e.term}의 ${position} ${answer[i]}에는 ${mark}이 ${newMark?'있어요':'없어요'}.`;
  }
  // Free practice has no underlined answer. Point to a single edit after
  // submission, without echoing what the person typed or giving the word away.
  function writingHint(e,lang,value) {
    const japanese=lang==="ja" && e.reading;
    const form=japanese?hira:normalize;
    const typed=form(value);
    if(!typed || accepts(e,lang,japanese?"reading":"term",value))return "";
    const mine=Array.from(typed), notes=new Set();
    for(const word of japanese?[e.reading,...otherReadings(e)]:[e.term]){
      const answer=Array.from(form(word));
      if(Math.abs(mine.length-answer.length)>1)continue;
      const mark=japanese && readingMarkHint({term:e.term,reading:word},matchReadingScript(typed,word),false);
      if(mark){notes.add(mark);continue;}
      if(answer.length<2)continue;
      let i=0,a=mine.length,b=answer.length;
      while(i<Math.min(a,b) && mine[i]===answer[i])i++;
      while(a>i && b>i && mine[a-1]===answer[b-1]){a--;b--;}
      const where=`${i+1}번째`;
      if(a-i===1 && b===i)notes.add(`${where} 글자를 빼고 한 번 더 써 보세요.`);
      else if(a===i && b-i===1)notes.add(`${where} 자리에 ${answer[i]===" "?"띄어쓰기":"한 글자"}가 빠졌어요.`);
      else if(a-i===1 && b-i===1)notes.add(`${where} 글자만 바꿔 보세요.`);
      else if(a-i===2 && b-i===2 && mine[i]===answer[i+1] && mine[i+1]===answer[i])
        notes.add(`${where}와 ${i+2}번째 글자의 순서를 바꿔 보세요.`);
    }
    return notes.size===1?[...notes][0]:"";
  }
  function spelling(e,lang,mode,value) {
    const mine=value.normalize("NFKC").trim().replace(/\s+/gu," ");
    const kana=lang==="ja" && e.reading && (mode==="reading" || /^[ぁ-ゖァ-ヺー]+$/u.test(mine));
    return [mine,kana?matchReadingScript(e.reading,mine):e.term];
  }
  function contextCue(e) {
    return e.translation && e.translation!==e.example ? e.translation : e.meaning;
  }
  // Resolve the original selection from its saved ID, and any new selection
  // from this practice's choices. A deck update can change the distractors.
  function choiceHint(item,mode) {
    const label=optionValue(item,mode);
    const parts=[item.term,item.reading,item.meaning].filter(part=>part && part!==label);
    return [...new Set(parts)].join(" · ");
  }
  function corrections(p,lang,r) {
    return Object.entries(r.errors || {}).flatMap(([id,x])=>{
      const e=cards.get(id), other=cards.get(x.pick);
      if(!e || x.pick===null || (x.pick && other?.band!==e.band)) return [];
      // An older result can still refer to a definition we no longer ask from.
      const mode=readingMiss(e,x)?"reading":x.mode==="definition" && !usableDefinition(e,lang)?"term":x.mode;
      const prompt={picture:"듣고 그림을 골라요",meaning:e.term,reading:e.term+"\n"+(window.JapaneseAnswers?.cue(e) || e.meaning),context:cloze(e,lang) && contextCue(e)+"\n"+cloze(e,lang),
        definition:e.definition,term:e.meaning}[mode];
      const answer=optionValue(e,mode);
      if(!answer || !prompt) return [];
      const pool=choices(p,lang,{...r,pos:r.queue.indexOf(id)},e,mode);
      // Keep stored picture values stable. The original pick may no longer be in the practice pool.
      const contrast=writtenContrast(e,mode,x.typed);
      const picture=mode==="picture";
      const pictures=picture?[...pool,other].filter(Boolean):null;
      const hints=!picture && !x.typed ? new Map(pool.map(item=>[optionValue(item,mode),choiceHint(item,mode)])) : null;
      return [{firstHint:hints && other ? choiceHint(other,mode) : "", hints,
        recovered:!!r.recalled?.includes(id),prompt,answer,typed:!!x.typed,
        entryLabel:mode==="reading"?"히라가나 또는 가타카나로 입력":"단어 입력",
        mine:x.typed || optionValue(other,mode),
        spelling:x.typed?value=>spelling(e,lang,mode,value):null,
        options:x.typed?null:pool.map(o=>optionValue(o,mode)),
        labels:picture?Object.fromEntries(pictures.map(o=>[o.picture,o.term])):null,
        optionPictures:picture && window.Picnic?new Map(pictures.map(o=>[o.picture,window.Picnic.picture(o)])):null,
        voice:picture || mode==="meaning" ? e.reading || e.term : "",
        accept:value=>accepts(e,lang,mode,value),
        explain:[contrast?contrast.term+" · "+contrast.meaning:"",
          x.typed && lang==="ja"?window.JapaneseAnswers?.contrast(e,x.typed)?.text || kanaSizeHint(e,x.typed):"",picture || hints?"":mode==="reading"?e.meaning:e.reading,e.example,e.translation].filter(Boolean).join("\n")}];
    });
  }
  function assess(p,lang,value,typed,now) {
    const r=current(p,lang);
    if(r?.phase!=="ask") return;
    const e=entryFor(r), mode=modeFor(p,lang,r,e);
    let correct;
    if(typed) {
      correct=accepts(e,lang,mode,value);
    } else {
      const offered=choices(p,lang,r,e,mode);
      const option=offered.find(item=>item.id===value);
      if(!option && value!=="") return;
      correct=option?.id===e.id;
      if(option && !correct) r.chosen=option.id;
      if(option && r.format===2 && r.pos<r.size && (!correct || r.hint) && offered.length>=3)
        (r.firstSlots ??= {})[e.id]=offered.indexOf(e);
    }
    delete r.answerDraft;
    const independent=correct && !r.hint;
    if(r.format===2 && r.pos>=r.size && typed && !correct && value) r.retryInput=value.slice(0,120);
    if(!independent && !r.missed.includes(e.id)){r.missed.push(e.id);r.queue.push(e.id);}
    if(r.pos<r.size) {
      if(correct && mode==="picture" && r.hint==="audio") (r.quietMatches ??= []).push(e.id);
      if(!correct) (r.errors ??= {})[e.id]=typed && value ? {mode,typed:value.slice(0,120)} : {mode,pick:r.chosen || null};
      const data=dataFor(p), previous=data.cards[e.id]?.[0] || 0;
      const box=independent?Math.min(previous+1,intervals.length):0;
      const wasEarned=data.memory?.[e.id]?.[5];
      const due=schedule(data,e.id,now,!!independent,typed || mode==="picture",box);
      if(!wasEarned && data.memory?.[e.id]?.[5] && !r.fresh.includes(e.id)) r.harvested=(r.harvested || 0)+1;
      data.cards[e.id]=[box,due];
      // A picture match is due again without implying that the child made a mistake.
      if(mode==="picture" && correct && r.hint) (data.pictureMatches ??= {})[e.id]=true;
      else if(data.pictureMatches) delete data.pictureMatches[e.id];
      // Keep the skill, never the input text, across later batches. Only an
      // independent scheduled attempt can retire a reading that was missed.
      if(lang==="ja" && r.format===2) {
        if(readingMiss(e,r.errors?.[e.id])) (data.readingReviews ??= {})[e.id]=true;
        else if(independent && data.readingReviews) delete data.readingReviews[e.id];
      }
    }
    if(r.pos>=r.size && independent) (r.recalled ??= []).push(e.id);
    r.correct=correct; r.phase="feedback";
    return {correct:independent, first:r.pos<r.size};
  }
  // Choose an example from the original run, not the current clock or its
  // updated score. The prompt, feedback and audio must agree after a reload.
  function readingExample(r,e) {
    if(!e.band.startsWith("ja"))return null;
    const role=r.format===2 && r.pos>=r.size && readingMiss(e,r.errors?.[e.id])?"retry":
      r.format===2 && r.previousMisses?.includes(e.id)?"review":"example";
    return window.JapaneseAnswers?.example(e,role) || null;
  }
  function speech(p,lang,example=false) {
    const r=current(p,lang);
    if(!r || r.phase==="done") return "";
    const e=entryFor(r);
    if(r.phase==="ask") return ["picture","meaning"].includes(modeFor(p,lang,r,e)) ? (e.reading || e.term) : "";
    const scene=example && retryScene(lang,r,e);
    if(scene)return window.ScenePlay.fill(scene,lang).text;
    if(example)return readingExample(r,e)?.text || e.example || "";
    return lang==="ja" ? e.reading || e.term : e.term;
  }
  // The same term can appear twice in a round. A saved fragment must
  // never fill a retry or another question, even after an older app advanced it.
  function draftText(r) {
    const d=r?.answerDraft;
    return d && r.phase==="ask" && d.pos===r.pos && d.id===r.queue[r.pos] ? d.text : "";
  }
  function setDraft(r,text) {
    if(r?.phase!=="ask" || typeof text!=="string" || text.length>120 || /[\r\n]/.test(text) || text===draftText(r)) return false;
    if(text) r.answerDraft={pos:r.pos,id:r.queue[r.pos],text};
    else delete r.answerDraft;
    return true;
  }
  function writing(r,word) {
    const retry=r.format===2 && r.pos>=r.size;
    return r.writing ?? (retry ? !!r.errors?.[word.id]?.typed && !!retryScene(word.band.slice(0,2),r,word) : !r.fresh.includes(word.id));
  }
  function setWriting(p,lang,value) {const r=current(p,lang); if(r?.phase==="ask") r.writing=value;}
  function visibleWords(p,lang) {
    const r=current(p,lang);
    if(!r) return [];
    if(r.phase==="done") return r.queue.slice(0,r.size).map(id=>cards.get(id));
    const e=entryFor(r);
    if(r.phase!=="ask") return [e];
    const mode=modeFor(p,lang,r,e);
    if(mode==="picture") return r.hint?[e]:[];
    if(mode==="meaning") return [e];
    if(!writing(r,e)) return choices(p,lang,r,e,mode);
    return mode==="reading"?[e]:[];
  }
  function pictureHint(p,lang,unavailable=false) {
    const r=current(p,lang);
    if(r?.phase==="ask" && !r.hint && modeFor(p,lang,r,entryFor(r))==="picture") r.hint=unavailable?"audio":true;
  }
  function toggleSpeech(p) {const data=dataFor(p); data.readAloud=data.readAloud===false;}
  window.GradedVocab = {batchSize,deck:(lang,level)=>bands.get(lang+level),labels,coreLevels,visibleWords,draftText,setDraft,writing,setWriting,pictureHint,toggleSpeech,loadYoungAudio,loadCore,loadLevel,load,ready,failed,retry,dueCount,dueLevel,summary,select,nextBatch,caughtUp,moreWords,start,current,entryFor,canFinish,advance,cloze,choices,corrections,modeFor,optionValue,assess,retryScene,followupScenes,readingExample,
    valid,harvestProgress,speech,spelling,accepts,otherReadings,matchReadingScript,readingMarkHint,kanaSizeHint,writtenContrast,writingHint,contextCue,levelFor,preview:(lang,level)=>bands.get(lang+level).slice(0,4),roundProgress,getEntry:id=>cards.get(id)};
})();
