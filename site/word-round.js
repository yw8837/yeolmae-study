// A short set in the sentence notebook. Only WordMemory sets review times and
// records first attempts. A replay stores a reason to return, never a new score.
(() => {
  "use strict";
  const SIZE=5, memory=window.WordMemory;
  const byId=new Map(), decks=new Map();
  const band=e=>e.lang+e.level;
  for(const entry of window.MALSSI_WORDS) {
    if(entry.type==="dictionary" || (entry.lang==="ko" && entry.level===0))continue;
    const key=band(entry);
    if(!decks.has(key))decks.set(key,[]);
    decks.get(key).push(entry);
    byId.set(entry.id,entry);
  }
  const needs=row=>row.first!=="solo";
  const unresolved=row=>needs(row) && !["solo","aided","heard","picked"].includes(row.again);
  const mistake=row=>["wrong","mix","seen"].includes(row.first);
  const pending=r=>r.rows.filter(row=>needs(row) && !row.again);
  const left=r=>r.onlyMissed?pending(r).filter(mistake):pending(r);
  // The suspended task (and any partial answer) belongs to the learner,
  // not to the day they opened the separate review tab.
  function currentDay(r,day){
    if(r?.day===day)return r;
    if(!r?.paused)return null;
    const paused={...r.paused,day};
    // The completed review belongs to the old date. Do not render its
    // answer key in front of a newly due seven-day check. Keep the
    // underlying exercise, including its exact input and set of clues.
    if(r.phase==="result" || Date.parse(day)-Date.parse(r.day)>=7*86400000){
      return {day,number:1,rows:[],phase:"play",limit:SIZE,carry:remembered(r),
        seed:r.seed,rest:[],preview:!!r.preview,picking:false,review:true,paused,
        ...(r.pin?{pin:r.pin}:{}),
        ...(r.pausedDraft?{pausedDraft:r.pausedDraft}:{})};
    }
    return {...r,day,paused};
  }
  const sameDeck=(key,id)=>byId.has(id) && band(byId.get(id))===key;
  const plain=o=>o!==null && typeof o==="object" && !Array.isArray(o);
  const marks=["solo","wrong","seen","picked","aided","heard","mix","studied"];
  const unique=list=>new Set(list).size===list.length;
  const scope=p=>band(p.wordPrefs);
  const letters=e=>Array.from(e.lang==="ja" && /^[ぁ-ゖァ-ヶー・ ]+$/u.test(e.reading) ? e.reading : e.term);
  const maxClues=e=>Math.min(4,Math.floor(letters(e).length/2));
  const calendarDay=day=>typeof day==="string" && /^\d{4}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) && new Date(day).toISOString().startsWith(day);
  function valid(p) {
    if(p.wordRounds===undefined)return true;
    if(!plain(p.wordRounds))return false;
    const records=new Set((p.wordMemory?.records || []).map(row=>row.id));
    function validSet(key,r,canPause) {
      const enrolled=id=>sameDeck(key,id) && records.has(id);
      const ids=(a,n)=>Array.isArray(a) && a.length<=n && unique(a) && a.every(enrolled);
      if(!decks.has(key) || !plain(r) || !calendarDay(r.day) ||
         !Number.isSafeInteger(r.number) || r.number<1 || r.number>100000 ||
         !["play","result","again"].includes(r.phase) || !Array.isArray(r.rows) ||
         !Number.isInteger(r.limit) || r.limit<1 || r.limit>SIZE ||
         r.rows.length>r.limit || (r.phase==="play"?r.rows.length>=r.limit:!r.rows.length) ||
         !ids(r.carry,SIZE*2) || !ids(r.rest,SIZE) ||
         (r.pin!==undefined && (!plain(r.pin) || !enrolled(r.pin.id) ||
           !Number.isSafeInteger(r.pin.from) || r.pin.from<=0 || r.pin.from>8640000000000000)) ||
         !r.rows.every(row=>plain(row) && enrolled(row.id) && marks.includes(row.first) &&
           (row.retryHint===undefined || (row.retryHint===true && needs(row) && r.phase!=="play" && !row.again)) &&
           (row.again===undefined || (needs(row) && r.phase!=="play" && marks.includes(row.again) && row.again!=="studied"))) ||
         !unique(r.rows.map(row=>row.id)) ||
         (r.stopped!==undefined && (r.phase!=="result" || !["mistakes","again"].includes(r.stopped) ||
           !(r.stopped==="mistakes"?pending(r).some(mistake):pending(r).length))) ||
         (r.onlyMissed!==undefined && (r.phase!=="again" || r.onlyMissed!==true)) ||
         (r.phase==="again" && !left(r).length) ||
         (r.preview!==undefined && typeof r.preview!=="boolean") ||
         (r.studied!==undefined && (!r.help || r.studied!==true || r.phase!=="play")) ||
         (r.studying!==undefined && (!r.studied || r.studying!==true || r.picking)) ||
         (r.help!==undefined && (!sameDeck(key,r.help) || r.phase==="result" ||
           (r.phase==="again"?left(r)[0]?.id!==r.help:r.rows.some(row=>row.id===r.help)))) ||
         typeof r.picking!=="boolean" || (r.picking && !r.help) ||
         (r.heard!==undefined && (r.heard!==true || !r.help)) ||
         (r.revealed!==undefined && (!r.help || !Number.isInteger(r.revealed) ||
           r.revealed<1 || r.revealed>maxClues(byId.get(r.help)))) ||
         typeof r.review!=="boolean" || !Number.isSafeInteger(r.seed) || r.seed<0 || r.seed>0x7fffffff)
        return false;
      if(r.paused===undefined)return r.pausedDraft===undefined;
      if(!canPause || !r.review || !validSet(key,r.paused,false) ||
         r.paused.review || r.paused.day!==r.day || r.paused.phase==="result")return false;
      const draft=r.pausedDraft;
      return draft===undefined || (plain(draft) && sameDeck(key,draft.id) &&
        ["learn","practice","check","again"].includes(draft.mode) &&
        typeof draft.text==="string" && draft.text.length<=6000);
    }
    return Object.entries(p.wordRounds).every(([key,r])=>validSet(key,r,true));
  }
  function remembered(r) {
    if(!r)return [];
    // Independent answers remove a word. A successful bonus comes after
    // unresolved words on the next visit, once its real due time arrives.
    const active=new Set(r.rows.map(x=>x.id));
    const history=r.paused ? remembered(r.paused) : r.carry;
    return [...r.rows.filter(unresolved).map(x=>x.id),
      ...r.rows.filter(row=>needs(row) && !unresolved(row)).map(x=>x.id),
      ...history.filter(id=>!active.has(id))].slice(0,2*SIZE);
  }
  function fresh(r,day) {
    const same=r?.day===day;
    return {day,number:same?r.number+1:1,rows:[],phase:"play",limit:SIZE,carry:remembered(r),
      rest:same?r.rows.map(row=>row.id):[], seed:Math.floor(Math.random()*0x7fffffff),
      preview:!!r?.preview,picking:false,review:false,...(r?.pin?{pin:r.pin}:{})};
  }
  function choices(entry,r,records,rows) {
    const deck=decks.get(band(entry)), recent=new Set(rows.map(x=>x.id));
    const reserved=new Set(records.map(x=>x.id));
    // Don't give away the spelling of a word waiting for a delayed check.
    // Prefer unused distractors from outside the next few new cards.
    const pool=deck.filter(other=>entry.id!==other.id && entry.term!==other.term &&
      entry.meaning!==other.meaning && (!entry.reading || entry.reading!==other.reading) &&
      (!reserved.has(other.id) || recent.has(other.id)) &&
      !memory.matches(entry,other.term) && !memory.matches(other,entry.term));
    const index=deck.indexOf(entry);
    const far=pool.filter(e=>recent.has(e.id) || deck.indexOf(e)>index+SIZE);
    const possible=far.length>=2?far:pool;
    if(possible.length<2)return [];
    const hash=(r?.seed || 0)+index*101+(r?.number || 1)*31+rows.length*11+(r?.phase==="again"?173:0);
    const a=possible[hash%possible.length], others=possible.filter(x=>x.term!==a.term && x.meaning!==a.meaning);
    if(!others.length)return [];
    const b=others[Math.floor(hash/17)%others.length];
    const result=[a.term,b.term];
    result.splice(Math.floor(hash/7)%3,0,entry.term);
    return result;
  }
  // A learner who stops after one or two questions never reaches the
  // fifth slot. Use actual answers across visits, in this tier only.
  function reviewedInARow(p,key){
    const recent=p.wordMemory?.recent || [];
    let reviews=0;
    for(let i=recent.length-1;i>=0;i--){
      const {id,kind}=recent[i];
      if(kind==="expose" || !sameDeck(key,id))continue;
      if(kind==="learn")break;
      if(++reviews>=SIZE-1)return true;
    }
    return false;
  }
  function plan(p,entries,day,now) {
    const key=scope(p), {lang,level}=p.wordPrefs;
    if(!decks.has(key))return null;
    const previous=p.wordRounds?.[key],r=currentDay(previous,day);
    const rows=r?.rows || [], carry=r?.carry || remembered(previous);
    const retry=r?.phase==="again", queued=retry?left(r):[];
    const answered=new Set(rows.map(row=>row.id));
    const learning=r?.paused || previous;
    const assistedId=learning?.phase==="play" && learning.help;
    const draftId=p.wordDraft?.mode==="learn" && p.wordDraft.id;
    const pin=r?.pin || previous?.pin;
    const writing=p.wordDraft?.text && sameDeck(key,p.wordDraft.id);
    const afterReviews=!r?.review && !writing && !(pin && pin.from<=now) && reviewedInARow(p,key);
    const options={levelOnly:true,extraNew:true,exclude:answered,priority:carry,
      defer:new Set(r?.rest),review:!!r?.review,spaceSets:!r?.review,
      dueFirst:!!previous && !r, reserveFresh:afterReviews || r?.limit===rows.length+1,
      resumeId:assistedId || draftId};
    let task;
    if(retry)task={mode:"again",entry:byId.get(queued[0].id)};
    else if(r?.phase!=="result")task=memory.next(p,entries,lang,level,now,options);
    const result=!task && rows.length>0;
    const resume=!!r?.paused;
    const emptyReview=!!r?.review && !task && !rows.length;
    const nextSet=result && !resume && memory.next(p,entries,lang,level,now,
      {levelOnly:true,extraNew:true,defer:answered,spaceSets:true});
    const nextSize=nextSet?Math.min(SIZE,nextSet.available):0;
    if(task){
      const aid=task.mode==="learn" || retry;
      task.round=true;
      task.day=day;
      task.returning=carry.includes(task.entry.id);
      task.afterReviews=afterReviews && task.mode==="learn";
      // A learner may close the options and type, or return after midnight.
      // Seeing the choices must not turn into a blind baseline on reload.
      const helped=retry ? r : learning;
      task.assisted=aid && (helped?.help===task.entry.id || (retry && !!queued[0].retryHint));
      task.offers=aid?choices(task.entry,r,p.wordMemory?.records || [],rows):[];
      task.heard=task.assisted && !!helped.heard;
      task.studied=task.assisted && !!helped.studied;
      task.preview=!!helped?.preview;
      task.studying=task.mode==="learn" && (task.assisted?!!helped.studying:
        task.preview && !(draftId===task.entry.id && p.wordDraft.text));
      task.withHelp=task.assisted && !!r?.picking && task.offers.length>0;
      task.canPick=!!task.offers.length && !task.withHelp;
      task.revealed=task.assisted?helped.revealed || 0:0;
      if(aid && !task.withHelp){
        task.canReveal=task.revealed<maxClues(task.entry);
        task.prefix=letters(task.entry).slice(0,task.revealed).join("");
      }
    }
    const retryRows=rows.filter(r?.onlyMissed?mistake:needs);
    const size=retry?retryRows.length:Math.min(r?.limit ?? SIZE,rows.length+(task?.available ?? 0));
    return {key,task,day,rows,result,resume,emptyReview,review:!!r?.review,pin:r?.pin || previous?.pin,
      canContinue:nextSize>0,nextSize,number:r?.number || 1,
      size,retry,missed:rows.filter(needs).length,remaining:r?pending(r).length:0,
      retryDone:retryRows.filter(row=>row.again).length,
      wrongLeft:r?pending(r).filter(mistake).length:0,
      waiting:rows.filter(unresolved).length,canLevelUp:decks.has(lang+(level+1)),nextLevel:level+1};
  }
  function ensure(p,day){
    const key=scope(p);
    p.wordRounds??={};
    const r=p.wordRounds[key];
    return (p.wordRounds[key]=currentDay(r,day) || fresh(r,day));
  }
  function startHelp(p,task,day){
    const r=ensure(p,day);
    if(r.help!==task.entry.id){
      clearHelp(r);
      if(task.studied)r.studied=true;
      if(task.heard)r.heard=true;
      if(task.revealed)r.revealed=task.revealed;
    }
    if(task.mode!=="again")r.limit=Math.min(r.limit,r.rows.length+task.available);
    r.help=task.entry.id;
    return r;
  }
  function showChoices(p,task,day) {
    if(!task?.round || task.day!==day || !task.canPick || !sameDeck(scope(p),task.entry.id))return;
    const r=startHelp(p,task,day);
    if(task.studying)r.studied=true;
    delete r.studying;
    r.picking=true;
  }
  function clearHelp(r){
    delete r.help;
    delete r.revealed;
    delete r.heard;
    delete r.studying;
    delete r.studied;
    r.picking=false;
  }
  function mark(p,task,day,correct,text){
    const r=ensure(p,day),id=task.entry.id;
    const retrySize=task.mode==="again"?(r.onlyMissed?r.rows.filter(mistake):r.rows.filter(needs)).length:0;
    const outcome=!text?"seen":task.withHelp?(correct?"picked":"mix"):
      correct?(task.studied?"studied":task.revealed?"aided":task.heard?"heard":task.assisted?"aided":"solo"):"wrong";
    if(task.mode==="again"){
      const row=left(r)[0];
      if(!row || row.id!==id || r.phase!=="again")throw Error("Stale practice");
      delete row.retryHint;
      row.again=outcome;
      if(!left(r).length){
        r.phase="result";
        delete r.onlyMissed;
      }
    }else{
      if(r.phase!=="play" || r.rows.some(x=>x.id===id))throw Error("Stale round");
      // More items can become due as the learner types. Never move the
      // finish line once this round has started.
      r.limit=Math.min(r.limit,r.rows.length+task.available);
      r.rows.push({id,first:outcome});
      if(r.pin?.id===id)delete r.pin;
      if(r.rows.length>=r.limit)r.phase="result";
    }
    clearHelp(r);
    return {last:r.phase==="result",mark:outcome,number:r.number,
      ...(retrySize?{size:retrySize,position:retrySize-(r.phase==="result"?0:left(r).length)}:{})};
  }
  function command(p,day,op,task,now=Date.now()){
    const key=scope(p);
    if(!decks.has(key))return;
    const old=p.wordRounds?.[key], active=currentDay(old,day);
    if(active && old!==active)p.wordRounds[key]=active;
    const r=active || old;
    if(["study","cover","remember"].includes(op) && task?.round && task.day===day &&
       task.mode==="learn" && sameDeck(key,task.entry.id)){
      if(op!=="study" && !task.studying)return;
      const set=startHelp(p,task,day);
      set.picking=false;
      set.studied=true;
      if(op==="study"){
        set.studying=true;
        set.preview=true;
      }else if(op==="remember"){
        set.studying=true;
        set.preview=!set.preview;
      }else delete set.studying;
      return;
    }
    if(op==="voice" && task?.round && task.day===day && sameDeck(key,task.entry.id) &&
        !task.studying && (task.mode==="learn" || task.mode==="again")){
      startHelp(p,task,day).heard=true;
      task.heard=true;
      task.assisted=true;
      return;
    }
    if(op==="letter" && task?.round && task.day===day && task.canReveal && sameDeck(key,task.entry.id)){
      const set=startHelp(p,task,day);
      set.revealed=task.revealed+1;
      set.picking=false;
      return;
    }
    if(op==="review"){
      const {lang,level}=p.wordPrefs;
      const due=memory.next(p,window.MALSSI_WORDS,lang,level,now,{levelOnly:true,review:true});
      if(!due)return;
      const today=r?.day===day;
      if(today && r.review && r.phase!=="result")return;
      // Only one suspended exercise per tier. A direct review must not
      // discard a partially written answer or turn its hint into a solo hit.
      const next=fresh(r,day);
      next.review=true;
      next.rest=[];
      next.limit=Math.min(SIZE,due.available);
      const draft=p.wordDraft;
      const writing=draft && sameDeck(key,draft.id) && draft.text;
      if(today && r.paused){
        next.paused=r.paused;
        if(r.pausedDraft)next.pausedDraft=r.pausedDraft;
      }else if((today && !r.review && r.phase!=="result" && (r.rows.length || r.help)) ||
               writing && !r?.review && r?.phase!=="result" || !today && r?.phase==="play" && r.help){
        next.paused=today?r:fresh(r,day);
        if(!today && r?.phase==="play" && r.help){
          next.paused.help=r.help;
          if(r.revealed)next.paused.revealed=r.revealed;
          if(r.heard)next.paused.heard=true;
          if(r.studied)next.paused.studied=true;
          if(r.studying)next.paused.studying=true;
        }
        if(writing)next.pausedDraft=draft;
      }
      if(writing)p.wordDraft=null;
      (p.wordRounds??={})[key]=next;
      return;
    }
    if(!r || r.day!==day)return;
    // A dictionary exposure can exhaust the remaining candidates mid-set.
    const finished=r.phase==="result" || (!task && r.phase==="play" && (r.rows.length || r.review));
    if(op==="resume" && r.paused){
      const restored={...r.paused};
      if(r.pin)restored.pin=r.pin;
      else delete restored.pin;
      p.wordRounds[key]=restored;
      p.wordDraft=r.pausedDraft || null;
    }else if(op==="more" && finished && !r.paused){
      if(p.wordDraft?.mode==="again" && sameDeck(key,p.wordDraft.id))p.wordDraft=null;
      p.wordRounds[key]=fresh(r,day);
    }else if((op==="again" || op==="mistakes") && finished && pending(r).length){
      if(op==="mistakes" && !pending(r).some(mistake))return;
      clearHelp(r);
      delete r.stopped;
      if(op==="mistakes")r.onlyMissed=true;
      r.phase="again";
    }else if(op==="stop" && r.phase==="again"){
      r.stopped=r.onlyMissed?"mistakes":"again";
      // Closing and reopening the retry hides the hint, but cannot undo
      // having seen it. This is scoped to the affected row, not the next.
      if(r.help)left(r)[0].retryHint=true;
      clearHelp(r);
      delete r.onlyMissed;
      r.phase="result";
    }else if(op==="type" && task?.withHelp){
      r.picking=false;
    }
  }
  function pin(p,day,id,now=Date.now()) {
    const key=scope(p), r=p.wordRounds?.[key];
    if(!r || r.day!==day || !r.rows.length || r.phase==="again")return false;
    if(r.phase!=="result" && plan(p,window.MALSSI_WORDS,day,now)?.task)return false;
    if(id===null || r.pin?.id===id){
      delete r.pin;
      return true;
    }
    if(!r.rows.some(row=>row.id===id))return false;
    const record=p.wordMemory?.records.find(row=>row.id===id);
    if(!record)return false;
    // Advance the local calendar day (also across DST) and honour the
    // original interval when a set ends just before midnight.
    const tomorrow=new Date(now);
    tomorrow.setHours(24,0,0,0);
    r.pin={id,from:Math.max(tomorrow.getTime(),record.practiceDue ?? record.checkDue)};
    return true;
  }
  function invitation(p,day,now) {
    const key=scope(p);
    if(!decks.has(key))return null;
    const previous=p.wordRounds?.[key],r=currentDay(previous,day) || previous;
    const ongoing=plan(p,window.MALSSI_WORDS,day,now);
    if(r?.day===day) {
      if(r.stopped){
        const n=r.stopped==="mistakes"?ongoing.wrongLeft:ongoing.remaining;
        return {title:"단어장 다시 도전",note:"남은 단어 "+n+"개",op:r.stopped,cta:"이어서 풀기"};
      }
      if(r.phase==="again" || (ongoing.result && pending(r).length && !r.rows.some(row=>row.again))){
        const wrong=ongoing.wrongLeft;
        const count=r.phase==="again"?left(r).length:wrong || pending(r).length;
        return {title:"단어장 다시 도전",note:(wrong?"놓친 단어 ":"힌트 쓴 단어 ")+count+"개",
          op:r.phase==="again"?"open":wrong?"mistakes":"again",cta:count+"개만 다시 풀기"};
      }
      if(ongoing.result || ongoing.emptyReview){
        if(r.paused)return {title:"단어장 이어서",note:"복습을 마쳤어요",op:"resume",cta:"풀던 판 이어가기"};
        if(ongoing.nextSize)return {title:"다음 단어에 도전",note:"지난 결과는 단어장에 있어요",
          op:"more",cta:"한 판 더 · "+ongoing.nextSize+"개"};
        return {title:"단어장 한 판 완료",note:"이번 판 돌아보기",op:"open",cta:"결과 보기"};
      }
      if(r.rows.length || r.help || r.review)return {title:"단어장 이어서",
        note:r.rows.length+" / "+ongoing.size+"개 완료",op:"open",cta:"이어서 풀기"};
    }
    const current=ongoing.task;
    if(current?.assisted || current && p.wordDraft?.id===current.entry.id)
      return {title:"단어장 이어서",note:"풀던 단어부터",op:"open",cta:"이어서 풀기"};
    // A return through the home card can include a new word. The separate
    // review tab and a paused exercise retain their original scope.
    const t=current;
    if(t?.afterReviews)return {title:"문장 속 단어",note:"이번엔 새 단어부터",op:"open",
      cta:t.studying?"먼저 익히기":"빈칸 풀기"};
    if(t?.hasNew && (t.mode==="practice" || t.mode==="check")){
      if(t.pinned)return {title:"내가 고른 단어",note:"복습 뒤 새 단어도 있어요",op:"open",cta:"골라 둔 단어부터"};
      const note=t.mode==="check"?"새 문장으로 기억을 확인해요":
        t.priorityDue?"헷갈렸던 단어 "+t.priorityDue+"개":"지난 단어부터 떠올려요";
      return {title:"복습과 새 단어",note,op:"open",
        cta:ongoing.size+"개로 한 판"};
    }
    if(t?.mode==="check")return {title:"7일 뒤 기억 확인",note:"새 문장에서 떠올려요",op:"review",
      cta:Math.min(t.checks,SIZE)+"개부터 확인하기"};
    if(t?.mode==="practice"){
      if(t.pinned)return {title:"내가 고른 단어",note:"뜻을 보고 떠올려요",op:"review",cta:"골라 둔 단어부터"};
      if(t.priorityDue){
        const n=Math.min(SIZE,t.priorityDue);
        return {title:"다시 떠올리기",note:"헷갈렸던 단어 "+n+"개",op:"review",cta:n+"개부터 복습하기"};
      }
      return {title:"단어장 복습",note:"지난번 단어 기억나요?",op:"review",cta:"배운 단어 복습하기"};
    }
    if(!previous && current?.mode==="learn" && !p.wordDraft?.text){
      return {title:"문장 속 단어",note:"예문 읽고 가려 쓰기",op:"preview",cta:"첫 단어 익히기"};
    }
    return {title:"문장 속 단어",note:"빈칸에 직접 쓰기",op:"open",cta:"단어장 열기"};
  }
  window.WordRound=Object.freeze({valid,plan,showChoices,mark,command,pin,invitation,entry:id=>byId.get(id)});
})();
