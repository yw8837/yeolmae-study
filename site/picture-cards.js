/* Guided picture recognition, separate from unassisted vocabulary checks and lesson runs. */
(() => {
  'use strict';
  const DAY=86400000, languages=['ko','en','ja'], directions=['picture-word','word-picture'];
  const rows=[
    ['butterfly','나비','꽃 위에 앉은 날개 달린 곤충','나비','나비가 꽃 위에 앉아요.','butterfly','A butterfly lands on a flower.','蝶','ちょう','蝶が花にとまります。'],
    ['hat','모자','햇볕을 가리는 챙이 달린 머리 쓰개','모자','햇볕 아래에서 모자를 써요.','hat','I wear a hat in the sun.','帽子','ぼうし','日なたで帽子をかぶります。'],
    ['umbrella','우산','빗방울을 막으려고 펼친 도구','우산','비가 오면 우산을 펴요.','umbrella','I open my umbrella when it rains.','傘','かさ','雨が降ったら、傘をさします。'],
    ['sea','바다','배가 떠 있는 넓고 푸른 물','바다','우리는 바다를 바라봐요.','sea','We look at the sea.','海','うみ','私たちは海を見ます。'],
    ['lion','사자','목 둘레에 긴 갈기가 있는 큰 동물','사자','사자가 나무 아래에서 쉬어요.','lion','A lion rests under a tree.','ライオン','ライオン','ライオンが木の下で休んでいます。'],
    ['hippo','하마','물가에 있는 입이 크고 둥근 동물','하마','하마가 물속에 있어요.','hippo','A hippo is in the water.','カバ','カバ','カバが水の中にいます。'],
    ['forehead','이마','눈썹 위와 머리카락 사이를 가리킨 얼굴','이마','이마의 땀을 닦아요.','forehead','I wipe the sweat from my forehead.','額','ひたい','額の汗をふきます。'],
    ['wave','파도','해변을 향해 밀려오는 물결','파도','파도가 해변으로 밀려와요.','wave','Waves roll onto the beach.','波','なみ','波が浜に打ち寄せます。'],
    ['book','book','파란 표지의 책 한 권','책','매일 책을 읽어요.','book','I read a book every day.','本','ほん','毎日、本を読みます。'],
    ['water','water','잔에 담긴 맑은 물','물','물 한 잔을 마셔요.','water','I drink a glass of water.','水','みず','水を一杯飲みます。'],
    ['bread','bread','식빵과 잘라 놓은 빵','빵','아침에 빵을 먹어요.','bread','I eat bread for breakfast.','パン','パン','朝ご飯にパンを食べます。'],
    ['milk','milk','병에서 잔으로 따르는 흰 우유','우유','우유를 마셔요.','milk','I drink milk.','牛乳','ぎゅうにゅう','牛乳を飲みます。'],
    ['apple','apple','빨간 사과 한 개','사과','빨간 사과를 먹어요.','apple','I eat a red apple.','りんご','りんご','赤いりんごを食べます。'],
    ['chair','chair','등받이가 있는 나무 의자','의자','의자에 앉아요.','chair','I sit on a chair.','椅子','いす','椅子に座ります。'],
    ['school','school','시계가 달린 학교 건물','학교','학교에 가요.','school','I go to school.','学校','がっこう','学校に行きます。'],
    ['train','train','철로 위를 달리는 전철','전철','전철을 타요.','train','I take the train.','電車','でんしゃ','電車に乗ります。']
  ];
  const entries=Object.freeze(languages.flatMap(lang=>rows.map(row=>Object.freeze({
    id:'picturecard-'+lang+'-'+row[0],key:row[0],tile:row[1],alt:row[2],lang,
    term:lang==='ko'?row[3]:lang==='en'?row[5]:row[7],reading:lang==='ja'?row[8]:'',
    meaning:row[3],example:lang==='ko'?row[4]:lang==='en'?row[6]:row[9],translation:row[4]
  }))));
  const byId=new Map(entries.map(entry=>[entry.id,entry]));
  const plain=value=>value!==null && typeof value==='object' && !Array.isArray(value);
  const count=value=>Number.isSafeInteger(value) && value>=0;
  const slot=value=>Number.isInteger(value) && value>=0 && value<3;
  const time=value=>count(value) && value<=8640000000000000-DAY*30;
  function valid(state){
    if(state===undefined)return true;
    if(!plain(state)||state.version!==1||!count(state.serial)||!Array.isArray(state.records)||state.records.length>48||!plain(state.rounds)||!plain(state.directions))return false;
    const ids=new Set();
    for(const record of state.records){
      if(!plain(record)||!byId.has(record.id)||ids.has(record.id)||!count(record.seen)||!record.seen||!count(record.streak)||record.streak>record.seen||!time(record.due)||!time(record.lastAt))return false;
      if(record.lastSlot!==undefined && !slot(record.lastSlot))return false;
      ids.add(record.id);
    }
    for(const [lang,direction] of Object.entries(state.directions))if(!languages.includes(lang)||!directions.includes(direction))return false;
    for(const [lang,round] of Object.entries(state.rounds)){
      if(!languages.includes(lang)||!plain(round)||!count(round.seed)||!directions.includes(round.direction)||!['teach','question','feedback','done'].includes(round.phase))return false;
      if(!Array.isArray(round.ids)||round.ids.length!==3||new Set(round.ids).size!==3||!round.ids.every(id=>byId.get(id)?.lang===lang))return false;
      if(!Array.isArray(round.queue)||round.queue.length<3||round.queue.length>6||!round.queue.every(id=>round.ids.includes(id))||!count(round.position)||round.position>round.queue.length)return false;
      if(round.phase==='done' ? round.position!==round.queue.length : round.position>=round.queue.length)return false;
      if(!Array.isArray(round.retried)||round.retried.length>3||new Set(round.retried).size!==round.retried.length||!round.retried.every(id=>round.ids.includes(id)))return false;
      if(!count(round.attempts)||round.attempts>6||!count(round.correctCount)||round.correctCount>round.attempts||!time(round.startedAt))return false;
      if(round.errors!==undefined && (!plain(round.errors) || Object.entries(round.errors).some(([id,chosen])=>
        !round.retried.includes(id) || id===chosen || byId.get(chosen)?.lang!==lang)))return false;
      if(round.aided!==undefined && typeof round.aided!=='boolean')return false;
      if(round.recovered!==undefined && (!Array.isArray(round.recovered) ||
        new Set(round.recovered).size!==round.recovered.length ||
        round.recovered.some(id=>!round.retried.includes(id) ||
          !round.queue.slice(3,round.attempts).includes(id)) ||
        Math.min(3,round.attempts)-round.retried.length+round.recovered.length!==round.correctCount))return false;
      if(round.familiar!==undefined && (!Array.isArray(round.familiar) ||
        round.familiar.length<3 || round.familiar.length>16 ||
        new Set(round.familiar).size!==round.familiar.length ||
        round.familiar.some(id=>!ids.has(id) || byId.get(id)?.lang!==lang)))return false;
      if(round.newIds!==undefined && (!Array.isArray(round.newIds)||round.newIds.length>3||!round.newIds.every(id=>round.ids.includes(id))))return false;
      if(round.slots!==undefined && (!Array.isArray(round.slots)||round.slots.length!==round.queue.length||
        !round.slots.every(slot)||round.ids.some((id,i)=>round.queue[i]!==id)||
        round.retried.length+3!==round.queue.length||
        round.retried.some((id,i)=>round.queue[i+3]!==id || round.slots[i+3]===round.slots[round.ids.indexOf(id)])))return false;
      if(round.phase==='feedback' && (typeof round.correct!=='boolean'||!slot(round.picked)))return false;
    }
    return true;
  }
  function state(profile,create=false){
    if(!valid(profile.pictureCards))throw new TypeError('Invalid picture practice');
    if(!profile.pictureCards && create)profile.pictureCards={version:1,serial:0,records:[],rounds:{},directions:{}};
    return profile.pictureCards;
  }
  function setDirection(profile,lang,direction){
    if(!languages.includes(lang)||!directions.includes(direction))return false;
    const store=state(profile,true),round=store.rounds[lang];
    if(round && round.phase!=='done')return false;
    store.directions[lang]=direction;return true;
  }
  // Same-day mistakes have an in-round retry. Display the same review date
  // that the next-round planner actually uses, including a local day change.
  const reviewAt=record=>Math.max(record.due,new Date(record.lastAt).setHours(24,0,0,0));
  function plan(store,lang,now){
    const records=new Map((store?.records||[]).map(record=>[record.id,record]));
    const pool=entries.filter(entry=>entry.lang===lang);
    const today=new Date(now).toDateString();
    const last=entry=>records.get(entry.id);
    const touched=entry=>new Date(last(entry).lastAt).toDateString()===today;
    const oldest=(a,b)=>last(a).lastAt-last(b).lastAt || last(a).seen-last(b).seen;
    // A same-day miss already had one immediate retry. Keeping those misses
    // ahead of new material traps a struggling learner on the first six cards.
    const due=pool.filter(e=>last(e) && reviewAt(last(e))<=now)
      .sort((a,b)=>last(a).due-last(b).due);
    const fresh=pool.filter(e=>!last(e));
    const previous=store?.rounds[lang];
    // Keep the first return after a new set intact. If a daily learner
    // keeps drawing mostly reviews, reserve one spot for discovery.
    // Leave every other due time untouched for the next round.
    if(due.length>=3 && fresh.length && previous?.phase==="done" &&
        previous.newIds && previous.newIds.length<2){
      return [due[0].id,due[1].id,fresh[0].id];
    }
    const rest=pool.filter(e=>last(e) && !due.includes(e) &&
      !(previous?.phase==='done' && previous.ids.includes(e.id) && touched(e))).sort(oldest);
    return [...due,...fresh,...rest].slice(0,3).map(e=>e.id);
  }
  function enter(store,round){
    round.aided=!store.records.some(record=>record.id===round.queue[round.position]);
    round.phase=round.aided?'teach':'question';
  }
  function pickSlot(previous,slots){
    const last=slots.at(-1);
    const allowed=[0,1,2].filter(i=>i!==previous && !(i===last && i===slots.at(-2)));
    return allowed[Math.floor(Math.random()*allowed.length)];
  }
  function start(profile,lang,now=Date.now()){
    if(!languages.includes(lang)||!time(now))return false;
    const store=state(profile,true);
    if(store.rounds[lang] && store.rounds[lang].phase!=='done')return false;
    const ids=plan(store,lang,now);
    store.serial++;
    // Choose the position once, before rendering. Redraws, switching devices
    // and opening a mistake later must all show the same original choices.
    const slots=[];
    for(const id of ids)slots.push(pickSlot(store.records.find(record=>record.id===id)?.lastSlot,slots));
    store.rounds[lang]={ids,slots,queue:[...ids],position:0,phase:'teach',direction:store.directions[lang]||directions[0],seed:store.serial,
      newIds:ids.filter(id=>!store.records.some(record=>record.id===id)),retried:[],recovered:[],attempts:0,correctCount:0,startedAt:now};
    // Snapshot familiar choices. Looking at all current records on every
    // redraw would change earlier questions as soon as a new card is learned.
    const known=store.records.filter(r=>byId.get(r.id).lang===lang);
    if(known.length>=3 && known.some(r=>ids.includes(r.id))){
      const ready=known.filter(r=>ids.includes(r.id) || r.due>now);
      store.rounds[lang].familiar=(ready.length>=3?ready:known).map(r=>r.id);
    }
    enter(store,store.rounds[lang]);
    return true;
  }
  function choices(round){
    const entry=byId.get(round.queue[round.position]);
    if(!entry)return [];
    const pool=entries.filter(other=>other.lang===entry.lang && other.id!==entry.id);
    const offset=(round.seed*7+round.position*4)%pool.length;
    const others=[pool[offset],pool[(offset+5)%pool.length]];
    const ordered=[...pool.slice(offset),...pool.slice(0,offset)];
    const familiar=round.familiar?.includes(entry.id)?
      ordered.filter(e=>round.familiar.includes(e.id)):[];
    if(familiar.length>=2){
      // Prefer alternatives outside this round so an upcoming answer stays hidden.
      const outside=familiar.filter(e=>!round.ids.includes(e.id));
      const inside=familiar.filter(e=>round.ids.includes(e.id));
      const [a,b]=[...outside,...inside];
      others.splice(0,2,a,b);
    }
    if(round.slots && round.position>=3){
      const mistaken=byId.get(round.errors?.[entry.id]);
      if(mistaken && mistaken!==entry && mistaken.lang===entry.lang){
        const original=choices({...round,position:round.ids.indexOf(entry.id)});
        const fresh=[...familiar,...ordered].find(
          other=>!original.includes(other) && other!==mistaken);
        if(fresh)others.splice(0,2,...((round.seed+round.position)%2?[mistaken,fresh]:[fresh,mistaken]));
      }
    }
    // Existing in-progress rounds predate saved positions.
    const place=round.slots?.[round.position] ?? (round.seed+round.position+(round.position>=3?1:0))%3;
    others.splice(place,0,entry);
    return others;
  }
  function learn(profile,lang){
    const round=state(profile)?.rounds[lang];
    if(!round||round.phase!=='teach')return false;
    round.phase='question';return true;
  }
  function relearn(profile,lang){
    const round=state(profile)?.rounds[lang];
    if(!round||round.phase!=='question')return false;
    round.aided=true;round.phase='teach';return true;
  }
  function choose(profile,lang,index,now=Date.now()){
    const store=state(profile),round=store?.rounds[lang];
    if(!round||round.phase!=='question'||!Number.isInteger(index)||index<0||index>2||!time(now))return null;
    const entry=byId.get(round.queue[round.position]);
    const options=choices(round), target=options.indexOf(entry);
    const correct=index===target;
    round.picked=index;round.correct=correct;round.phase='feedback';round.attempts++;round.correctCount+=Number(correct);
    if(correct && round.position>=3)round.recovered?.push(entry.id);
    if(!correct&&!round.retried.includes(entry.id)){
      (round.errors ??= {})[entry.id]=options[index].id;
      if(round.slots)round.slots.push(pickSlot(target,round.slots));
      round.retried.push(entry.id);round.queue.push(entry.id);
    }
    let record=store.records.find(item=>item.id===entry.id);
    const spaced=record && record.due<=now && now-record.lastAt>=DAY && round.aided===false;
    if(!record){record={id:entry.id,seen:0,streak:0,due:now,lastAt:now};store.records.push(record);}
    record.lastSlot=target;
    record.seen++;
    if(!correct){record.streak=0;record.due=now;}
    else if(round.aided!==false){record.streak=0;record.due=now+DAY;}
    else if(spaced){record.streak++;record.due=now+[1,3,7,14,30][Math.min(record.streak,4)]*DAY;}
    else if(record.due<=now)record.due=now+DAY;
    record.lastAt=now;
    return {correct,id:entry.id};
  }
  function next(profile,lang){
    const store=state(profile),round=store?.rounds[lang];
    if(!round||round.phase!=='feedback')return null;
    round.position++;delete round.picked;delete round.correct;
    if(round.position===round.queue.length)round.phase='done';
    else enter(store,round);
    return {completed:round.phase==='done'};
  }
  function model(profile,lang,now=Date.now()){
    const store=state(profile),round=store?.rounds[lang]||null;
    const records=(store?.records||[]).filter(record=>byId.get(record.id).lang===lang);
    const due=records.filter(r=>reviewAt(r)<=now);
    const nextDue=records.length?Math.min(...records.map(reviewAt)):null;
    const preview=plan(store,lang,now).map(id=>byId.get(id));
    const dueInPreview=preview.filter(e=>due.some(r=>r.id===e.id)).length;
    const finished=round?.phase==='done';
    const fromToday=r=>new Date(r.lastAt).toDateString()===new Date(now).toDateString();
    const returning=finished && !records.some(r=>round.ids.includes(r.id) && fromToday(r));
    // The three just seen, plus up to three familiar pictures. Reserve due cards
    // for recall first. Two choices must remain even after the last answer.
    const extras=finished?records.filter(r=>!round.ids.includes(r.id) && r.due>now)
      .sort((a,b)=>b.lastAt-a.lastAt).slice(0,3):[];
    const riddleIds=finished?[...round.ids,...extras.map(r=>r.id)]:[];
    return {lang,direction:store?.directions[lang]||directions[0],round,current:round&&round.phase!=='done'?byId.get(round.queue[round.position]):null,
      choices:round&&round.phase!=='done'?choices(round):[],seen:records.length,due:due.length,total:16,
      preview,dueInPreview,returning,riddleIds,riddleCount:riddleCount(riddleIds),nextDue,now};
  }
  // Each control names a single utterance. Select the entry from the current
  // model, never from display text, so an option tap is not an answer.
  function voice(model,cue){
    const {round,current}=model;
    if(!current || !round)return null;
    if(round.phase==='question'){
      if(round.direction==='word-picture')return cue==='word'?current:null;
      return /^[012]$/.test(cue)?model.choices[Number(cue)]:null;
    }
    if(cue==='mine' && round.phase==='feedback' && !round.correct)return model.choices[round.picked];
    return cue==='word'||cue==='example'?current:null;
  }
  function source(entry,example){
    const {lang,term,reading}=entry;
    const text=example?entry.example:reading||term;
    const path=window.StudyPictureSounds?.[lang+'|'+text];
    if(!path)return null;
    const id=path.split('/')[1].slice(0,-4);
    if(path.startsWith('picture-audio/')){
      const cached=window.PostcardAudio?.clip(lang,{[lang]:entry});
      if(cached)return cached;
    }
    return window.portableWordSounds?.[id] || window.portablePhraseSounds?.[id] ||
      new URL(path,location.href).href;
  }
  function listeningEntry(id){
    const e=byId.get(id);
    return {...e,band:e.lang+'-pictures',pictureSource:source(e,false)};
  }
  function riddleCount(pool){
    return Math.max(0,Math.min(3,pool.length-2));
  }
  function riddleSet(model){
    if(!model.riddleCount)return [];
    return model.riddleIds.map(id=>{
      const e=listeningEntry(id);
      const line=window.StudyPictureRiddles[e.lang+'|'+e.key];
      const clip=line.file.split('/')[1].slice(0,-4);
      return {...e,riddle:{...line,lang:e.lang,term:line.spoken,
        pictureSource:window.portablePhraseSounds?.[clip] || new URL(line.file,location.href).href}};
    });
  }
  function listeningSet(round){
    if(round?.phase!=='done')return [];
    return round.ids.map(listeningEntry);
  }
  // The learner takes the speaker's role. No microphone, transcript or inferred score.
  function describe(game,entries,actions,{icon,esc,clue,back,exit}){
    const languages={ko:'',en:'영어로 ',ja:'일본어로 '};
    function page(i){
      window.WordSounds.stop();
      const item=entries[i],last=i===entries.length-1;
      game.innerHTML=`<header><b>그림 보고 말하기 · ${i+1} / ${entries.length}</b>
        <button type="button" data-describe-back data-close>결과로 돌아가기</button></header>
        <div class="riddle-speak">
          <span class="picture-tile tile-${item.tile}" role="img" aria-label="${esc(item.alt)}"></span>
          <h2 tabindex="-1">이름은 비밀!</h2>
          <p>${languages[item.lang]}그림을 한마디로 설명해 보세요.</p>
          <div class="riddle-line" aria-live="polite"></div>
          <div class="voca-cue">
            <button type="button" class="voca-audio" data-sample-sound>${icon("sound")} 예시 듣기</button>
            <button type="button" class="text-link" data-sample-text aria-expanded="false">예시 보기</button>
          </div>
          <p role="status"></p>
          <button type="button" class="button primary" data-describe-more>${last?"그림 한 판으로":"다른 그림 보기"}</button>
          <small class="voca-audio-note">AI 합성 음성</small>
        </div>`;
      const q=selector=>game.querySelector(selector);
      q("[data-describe-back]").onclick=back;
      q("[data-describe-more]").onclick=last?exit:()=>page(i+1);
      const toggle=q("[data-sample-text]"),sample=q("[data-sample-sound]"),line=q(".riddle-line");
      toggle.onclick=()=>{
        const open=toggle.getAttribute("aria-expanded")!=="true";
        toggle.setAttribute("aria-expanded",String(open));
        toggle.textContent=open?"다시 가리기":"예시 보기";
        line.innerHTML=open?clue(item.riddle,false):"";
      };
      sample.onclick=()=>{
        const status=q("[role=status]");
        status.textContent="소리 준비 중";
        window.WordSounds.play(actions,item.riddle,{button:sample,source:item.riddle.pictureSource,
          started:()=>{status.textContent="";},
          failed:()=>{status.textContent="소리가 안 나요. 예시를 글자로 볼 수 있어요.";}});
      };
      q("h2").focus({preventScroll:true});
      game.scrollIntoView({block:"nearest",behavior:"instant"});
    }
    page(0);
  }
  function play(model,control,actions){
    const cue=control.dataset.pictureVoice;
    const entry=voice(model,cue);
    if(!entry)return;
    const example=cue==='example';
    const reading=example && entry.lang==='ja'?entry.example.replace(entry.term,entry.reading):'';
    const item=example?{lang:entry.lang,term:entry.example,reading}:entry;
    const status=control.closest('.picture-round').querySelector('[data-voice-status]');
    if(status)status.textContent='';
    window.WordSounds.play(actions,item,{button:control,source:source(entry,example)});
  }
  function render(model,{esc,button,go,icon=()=>'',sheet=()=>""}){
    const {round,current,lang}=model;
    const picture=entry=>`<span class="picture-tile tile-${entry.tile}" role="img" aria-label="${esc(entry.alt)}"></span>`;
    const word=entry=>`<strong lang="${lang}" class="picture-term">${esc(entry.term)}</strong>${entry.reading&&entry.reading!==entry.term?`<span class="picture-reading" lang="ja">${esc(entry.reading)}</span>`:''}`;
    const sample=entry=>`<span class="picture-example" lang="${lang}">${esc(entry.example)}</span>${lang!=='ko'?`<span class="picture-translation">${esc(entry.translation)}</span>`:''}`;
    const chooseImage=model.direction==='word-picture';
    const direction=`<div class="picture-direction" role="group" aria-label="그림 연습 방향">${directions.map((value,index)=>
      `<button type="button" class="button ${model.direction===value?'primary':'secondary'}" data-picture-direction="${value}" aria-pressed="${model.direction===value}">${index?'낱말 → 그림':'그림 → 낱말'}</button>`).join('')}</div>`;
    const active=round && round.phase!=='done';
    const exit=go('공부방','lobby','course-change');
    const intro=`<section class="picture-round${active?' is-playing':round?' is-complete':''}"><header class="picture-mast">
      <h1>${model.returning?'오늘의 그림':round?.phase==='done'?'그림 한 판 끝!':'그림 한 판'}</h1>${active?'':exit+'</header>'}`;
    if(!round)return intro+`<div class="picture-round-preview" aria-hidden="true">${model.preview.map(picture).join('')}</div>
      <p class="picture-round-progress">만난 낱말 ${model.seen} / 16${model.due?' · 복습할 낱말 '+model.due+'개':''}</p>${direction}
      <p class="picture-round-intro">${chooseImage?'낱말을 듣고 그림 세 개 중 하나를 골라요.':'그림을 보고 낱말을 골라요. 글자가 어려우면 소리를 눌러 보세요.'}</p>
      ${button('세 낱말 시작하기','startPictureRound','button primary')}</section>`;
    const reviewWhen=model.nextDue===null?'':model.nextDue<=model.now?'복습할 낱말 '+model.due+'개':`복습 ${new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric'}).format(model.nextDue)}`;
    const mistakes=round.phase==='done'?sheet(round.retried.map(id=>{
      const e=byId.get(id), other=byId.get(round.errors?.[id]);
      const pool=choices({...round,position:round.ids.indexOf(id)});
      const findPicture=round.direction==="word-picture";
      return {prompt:findPicture?"이 낱말의 그림을 골라요":"그림에 맞는 낱말은?",
        picture:findPicture?word(e):picture(e),mine:other?.term,answer:e.term,
        recovered:round.recovered?.includes(id) || false,
        optionPictures:findPicture?new Map(pool.map(o=>[o.term,picture(o)])):null,
        options:pool.map(o=>o.term),
        explain:[e.reading,e.example,lang!=="ko"?e.translation:""].filter(Boolean).join("\n")};
    })):"";
    if(round.phase==='done'){
      const first=3-round.retried.length, recovered=Math.max(0,round.correctCount-first);
      const missed=round.retried.length;
      const summary=missed?`처음에 ${first}개${recovered?' · 다시 풀어 '+recovered+'개':' 정답'}`:'처음에 세 개 다 맞혔어요!';
      const caption=recovered===missed?'모두 다시 맞힘':(missed-recovered)+'개 더 연습';
      const review=mistakes?`<details class="picture-check"><summary><span>처음 틀린 그림 ${missed}개</span>
        <small>${caption}</small>${icon('chevron')}</summary>${mistakes}</details>`:'';
      const freshCount=Math.min(model.total-model.seen,3-model.dueInPreview);
      const nextLabel=model.dueInPreview===3?'세 낱말 복습하기':
        freshCount===0?'다른 그림으로 복습하기':
        freshCount===3?'다른 그림으로 한 판 더':
        `복습 ${3-freshCount}개 · 새 낱말 ${freshCount}개`;
      const extras=`<div class="picture-extras">
          <button type="button" class="button secondary picture-ear" data-word-round="listen">
            <span class="picture-stack" aria-hidden="true">${round.ids.map(id=>picture(byId.get(id))).join('')}</span>
            <span>${icon("sound")} 듣고 그림 찾기</span></button>
          <button type="button" class="button secondary picture-riddle" data-word-round="riddle">
            <i class="riddle-guide" aria-hidden="true"></i>
            <span>수수께끼 ${model.riddleCount}개</span></button>
        </div>`;
      const next=direction+button(nextLabel,'startPictureRound','button primary');
      if(model.returning){
        // Don't show the three answer pictures before the learner tries to
        // recall them. They can still reopen the last round and its audio.
        const ask=model.dueInPreview?"이름이 기억나나요?":freshCount?"새 그림을 만나 볼까요?":"어떤 그림이 나올까요?";
        const when=!model.due && model.nextDue && window.gradedReviewTime?.(model.nextDue,model.now);
        const status=when?"복습 "+when:reviewWhen;
        return intro+`<div class="picture-round-result">
            <div><h2>${ask}</h2><p class="picture-round-progress">만난 낱말 ${model.seen} / 16 · ${status}</p></div>
            <i class="riddle-guide" aria-hidden="true"></i></div>`+next+
          `<details class="prior-round"><summary>지난 그림 한 판 ${icon("chevron")}</summary>
            <p>${summary}</p>${review}${extras}</details></section>`;
      }
      return intro+`<div class="picture-round-result" role="status">
        <div><h2>${summary}</h2><p class="picture-round-progress">만난 낱말 ${model.seen} / 16 · ${reviewWhen}</p></div>
        <span class="traveler travel-win" aria-hidden="true"></span></div>`+review+extras+next+
        go('여기서 마치기','lobby','text-link')+'</section>';
    }
    const fresh=(round.newIds||[]).includes(current.id)&&round.position<3;
    const progress=`<div class="picture-round-position"><p>${round.position<3?`${fresh?'새 낱말':'익힌 낱말 복습'} ${round.position+1} / 3`:'헷갈린 낱말 다시 만나기'}</p>
      <span aria-hidden="true">${round.ids.map((_,i)=>window.Harvest?.fruit(i<round.position || (round.phase==='feedback' && i===round.position))||'').join('')}</span></div>${exit}</header>`;
    const say=(cue,label,content,cls)=>button(content,'speakPictureCard','picture-play '+cls,
      `data-picture-voice="${cue}"${label?` aria-label="${esc(label)}"`:''}`);
    const note='<p class="picture-voice-status" data-voice-status role="status"></p><small class="picture-voice-note">AI 합성 음성</small>';
    if(round.phase==='question'){
      const findWord=round.direction==='picture-word';
      const prompt=findWord?picture(current):say('word','',word(current)+icon('sound'),'picture-prompt');
      const options=model.choices.map((entry,index)=>`<button type="button" class="button secondary" data-picture-choice="${index}">${findWord?`<span lang="${lang}">${esc(entry.term)}</span>`:picture(entry)}</button>`);
      const hear=findWord?`<div class="picture-option-voices">${model.choices.map((entry,i)=>
        say(String(i),`${i+1}번 낱말 듣기`,icon('sound'),'picture-listen-option')).join('')}</div>`:'';
      return intro+progress+`<div class="picture-card-question"><h2>${findWord?'이 그림의 낱말을 골라요':'이 낱말의 그림을 골라요'}</h2>
        ${prompt}<div class="picture-card-options">${options.join('')}</div>${hear}
        ${note}${button('다시 익히기','relearnPictureCard','button quiet')}</div></section>`;
    }
    const feedback=round.phase==='feedback', miss=feedback && !round.correct;
    const title=feedback?`<h2>${miss?'두 그림을 눌러 들어 봐요':'찾았어요!'}</h2>`:'';
    const label=entry=>word(entry)+(window.Spelling?.ipa(entry.term,lang,false,entry.meaning)||'')+
      (lang==='ko'?'':`<span class="picture-meaning">${esc(entry.meaning)}</span>`);
    const noun=(entry,cue,name)=>say(cue,'',picture(entry)+`<span class="picture-caption">${label(entry)}
        <span class="picture-audio-caption">${icon('sound')}${name}</span></span>`,'picture-noun');
    const both=miss?noun(model.choices[round.picked],'mine','내가 고른 말'):'';
    const sentence=say('example','','<span>'+sample(current)+'</span>'+`<span class="picture-audio-caption">${icon('sound')}<span>예문 듣기</span></span>`,'picture-sentence');
    const next=feedback?button(round.position+1===round.queue.length?'한 판 마치기':'다음 낱말','nextPictureCard','button primary'):
      button('기억해 볼게요','tryPictureCard','button primary');
    return intro+progress+`<div class="${feedback?'picture-card-feedback':'picture-study'}"${feedback?' role="status"':''}>${title}
      <div class="picture-pair${miss?' is-miss':''}">${noun(current,'word',miss?'정답':'낱말 듣기')}${both}</div>
      ${sentence}${note}${next}</div></section>`;
  }
  window.PictureCards=Object.freeze({entries,valid,setDirection,start,learn,relearn,choose,next,model,render,source,play,listeningSet,riddleCount,riddleSet,describe});
})();
