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
    ['book','book','파란 표지의 책 한 권','책','나는 책을 읽어요.','book','I read a book.','本','ほん','私は本を読みます。'],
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
  const time=value=>count(value) && value<=8640000000000000-DAY*30;
  function valid(state){
    if(state===undefined)return true;
    if(!plain(state)||state.version!==1||!count(state.serial)||!Array.isArray(state.records)||state.records.length>48||!plain(state.rounds)||!plain(state.directions))return false;
    const ids=new Set();
    for(const record of state.records){
      if(!plain(record)||!byId.has(record.id)||ids.has(record.id)||!count(record.seen)||!record.seen||!count(record.streak)||record.streak>record.seen||!time(record.due)||!time(record.lastAt))return false;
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
      if(round.newIds!==undefined && (!Array.isArray(round.newIds)||round.newIds.length>3||!round.newIds.every(id=>round.ids.includes(id))))return false;
      if(round.phase==='feedback' && (typeof round.correct!=='boolean'||!Number.isInteger(round.picked)||round.picked<0||round.picked>2))return false;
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
  function plan(store,lang,now){
    const records=new Map((store?.records||[]).map(record=>[record.id,record]));
    const pool=entries.filter(entry=>entry.lang===lang);
    const due=pool.filter(entry=>records.get(entry.id)?.due<=now).sort((a,b)=>records.get(a.id).due-records.get(b.id).due);
    const fresh=pool.filter(entry=>!records.has(entry.id));
    const later=pool.filter(entry=>records.get(entry.id)?.due>now).sort((a,b)=>records.get(a.id).lastAt-records.get(b.id).lastAt);
    return [...due,...fresh,...later].slice(0,3).map(entry=>entry.id);
  }
  function enter(store,round){
    round.aided=!store.records.some(record=>record.id===round.queue[round.position]);
    round.phase=round.aided?'teach':'question';
  }
  function start(profile,lang,now=Date.now()){
    if(!languages.includes(lang)||!time(now))return false;
    const store=state(profile,true);
    if(store.rounds[lang] && store.rounds[lang].phase!=='done')return false;
    const ids=plan(store,lang,now);
    store.serial++;
    store.rounds[lang]={ids,queue:[...ids],position:0,phase:'teach',direction:store.directions[lang]||directions[0],seed:store.serial,
      newIds:ids.filter(id=>!store.records.some(record=>record.id===id)),retried:[],attempts:0,correctCount:0,startedAt:now};
    enter(store,store.rounds[lang]);
    return true;
  }
  function choices(round){
    const entry=byId.get(round.queue[round.position]);
    if(!entry)return [];
    const pool=entries.filter(other=>other.lang===entry.lang && other.id!==entry.id);
    const offset=(round.seed*7+round.position*4)%pool.length;
    const others=[pool[offset],pool[(offset+5)%pool.length]];
    others.splice((round.seed+round.position+(round.position>=3?1:0))%3,0,entry);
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
    const correct=choices(round)[index].id===entry.id;
    round.picked=index;round.correct=correct;round.phase='feedback';round.attempts++;round.correctCount+=Number(correct);
    if(!correct&&!round.retried.includes(entry.id)){
      (round.errors ??= {})[entry.id]=choices(round)[index].id;
      round.retried.push(entry.id);round.queue.push(entry.id);
    }
    let record=store.records.find(item=>item.id===entry.id);
    const spaced=record && now-record.lastAt>=DAY && round.aided===false;
    if(!record){record={id:entry.id,seen:0,streak:0,due:now,lastAt:now};store.records.push(record);}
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
    const nextDue=records.length?Math.min(...records.map(record=>record.due)):null;
    return {lang,direction:store?.directions[lang]||directions[0],round,current:round&&round.phase!=='done'?byId.get(round.queue[round.position]):null,
      choices:round&&round.phase!=='done'?choices(round):[],seen:records.length,due:records.filter(record=>record.due<=now).length,total:16,
      preview:plan(store,lang,now).map(id=>byId.get(id)),nextDue,now};
  }
  function render(model,{esc,button,go,sheet=()=>""}){
    const {round,current,lang}=model;
    const picture=entry=>`<span class="picture-tile tile-${entry.tile}" role="img" aria-label="${esc(entry.alt)}"></span>`;
    const word=entry=>`<strong lang="${lang}" class="picture-term">${esc(entry.term)}</strong>${entry.reading&&entry.reading!==entry.term?`<span class="picture-reading" lang="ja">${esc(entry.reading)}</span>`:''}`;
    const example=entry=>`<p class="picture-example" lang="${lang}">${esc(entry.example)}</p>${lang!=='ko'?`<p class="picture-translation">${esc(entry.translation)}</p>`:''}`;
    const direction=`<div class="picture-direction" role="group" aria-label="그림 연습 방향">${directions.map((value,index)=>`<button type="button" class="button ${model.direction===value?'primary':'secondary'}" data-picture-direction="${value}" aria-pressed="${model.direction===value}">${index?'낱말 → 그림':'그림 → 낱말'}</button>`).join('')}</div>`;
    const idle=!round||round.phase==='done';
    const intro=`${go('← 학습으로','home','course-change')}<section class="picture-round"><h1>그림 한 판</h1>${idle?`<p class="picture-round-intro">새 낱말은 먼저 보고, 익힌 낱말은 기억해 봐요. 틀린 낱말은 잠시 뒤에 다시 나와요.</p><p class="picture-round-progress">만난 낱말 ${model.seen} / 16 · 복습할 낱말 ${model.due}개</p>`:''}`;
    if(!round)return intro+`<div class="picture-round-preview" aria-hidden="true">${model.preview.map(picture).join('')}</div>`+direction+`<p>처음이라면 그림 → 낱말부터 시작해 보세요. (추천)</p>${button('세 낱말 시작하기','startPictureRound','button primary')}</section>`;
    const reviewWhen=model.nextDue===null?'':model.nextDue<=model.now?'지금 다시 연습할 낱말이 있어요.':`다음 복습은 ${new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric'}).format(model.nextDue)}부터예요.`;
    const mistakes=round.phase==='done'?sheet(round.retried.map(id=>{
      const e=byId.get(id), other=byId.get(round.errors?.[id]);
      const pool=choices({...round,position:round.ids.indexOf(id)});
      const findPicture=round.direction==="word-picture";
      return {prompt:findPicture?"이 낱말의 그림을 골라요":"그림에 맞는 낱말은?",
        picture:findPicture?word(e):picture(e),mine:other?.term,answer:e.term,
        optionPictures:findPicture?new Map(pool.map(o=>[o.term,picture(o)])):null,
        options:pool.map(o=>o.term),
        explain:[e.reading,e.example,lang!=="ko"?e.translation:""].filter(Boolean).join("\n")};
    })):"";
    if(round.phase==='done')return intro+`<div class="picture-round-result" role="status"><h2>세 낱말을 연습했어요</h2><p>${round.retried.length?`헷갈린 낱말 ${round.retried.length}개를 뒤에서 다시 만났어요.`:'세 낱말을 모두 연결했어요.'}</p><p>${reviewWhen} 계속하면 다음 낱말을 만나요.</p></div>`+mistakes+direction+button('한 판 더','startPictureRound','button primary')+`<p class="picture-record-note">그림을 보고 고르는 연습 기록이에요. 도움 없이 떠올리는 단어장 확인과는 따로 기록해요.</p></section>`;
    const fresh=(round.newIds||[]).includes(current.id)&&round.position<3;
    const progress=`<p class="picture-round-position">${round.position<3?`${fresh?'새 낱말':'익힌 낱말 복습'} ${round.position+1} / 3`:'헷갈린 낱말 다시 만나기'} · ${round.direction==='picture-word'?'그림 → 낱말':'낱말 → 그림'}</p>`;
    if(round.phase==='teach')return intro+progress+`<div class="picture-study">${picture(current)}${word(current)}<p>${esc(current.meaning)}</p>${example(current)}${button('낱말 듣기','speakPictureCard','button secondary')}${button('예문 듣기','pictureExample','button secondary')}${button('기억해 볼게요','tryPictureCard','button primary')}</div></section>`;
    if(round.phase==='question')return intro+progress+`<div class="picture-card-question"><h2>${round.direction==='picture-word'?'이 그림의 낱말을 골라요':'이 낱말의 그림을 골라요'}</h2>${round.direction==='picture-word'?picture(current):word(current)}<div class="picture-card-options">${model.choices.map((entry,index)=>`<button type="button" class="button secondary" data-picture-choice="${index}">${round.direction==='picture-word'?`<span lang="${lang}">${esc(entry.term)}</span>`:picture(entry)}</button>`).join('')}</div>${button('다시 익히기','relearnPictureCard','button quiet')}</div></section>`;
    return intro+progress+`<div class="picture-card-feedback" role="status"><h2>${round.correct?'찾았어요!':'그림과 낱말을 다시 연결해요'}</h2>${picture(current)}${word(current)}<p>${esc(current.meaning)}</p>${example(current)}${button('낱말 듣기','speakPictureCard','button secondary')}${button('예문 듣기','pictureExample','button secondary')}${button(round.position+1===round.queue.length?'한 판 마치기':'다음 낱말','nextPictureCard','button primary')}</div></section>`;
  }
  window.PictureCards=Object.freeze({entries,valid,setDirection,start,learn,relearn,choose,next,model,render});
})();
