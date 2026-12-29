/* Unassisted checks hide answers; guided early-word lessons teach before choices. */
window.MalssiYoungWords = Object.freeze({
  "나비":{description:"날개를 펼친 작은 곤충 그림",meaning:"꽃 사이를 날아다니는 작은 곤충이에요.",question:"꽃 사이를 날아다니는 친구는?",hint:"작은 날개를 펄럭이며 날아요."},
  "모자":{description:"챙이 달린 머리에 쓰는 물건 그림",meaning:"머리에 쓰는 물건이에요.",question:"머리에 쓰는 물건은?",hint:"햇볕이 눈부실 때 머리에 써요."},
  "우산":{description:"손잡이가 있고 둥글게 펼쳐진 물건 그림",meaning:"비를 맞지 않게 가려 줘요.",question:"비가 올 때 펴는 것은?",hint:"펼쳐서 머리 위로 들어요."},
  "바다":{description:"푸른 물과 작은 섬이 넓게 펼쳐진 풍경",meaning:"넓고 짠물이 있는 곳이에요.",question:"넓고 짠물이 있는 곳은?",hint:"배가 다니고 물고기가 살아요."},
  "사자":{description:"목 둘레에 긴 갈기가 있는 큰 동물 그림",meaning:"목 둘레에 긴 털이 있는 큰 동물이에요.",question:"목 둘레에 긴 털이 있는 동물은?",hint:"큰 소리로 어흥 하고 울어요."},
  "하마":{description:"물에 몸을 담근 입이 큰 동물 그림",meaning:"입이 크고 물에서 지내는 동물이에요.",question:"입이 크고 물에서 지내는 동물은?",hint:"연못에서 커다란 입을 벌려요."},
  "이마":{description:"눈썹 위와 머리카락 사이를 가리킨 얼굴 그림",meaning:"눈썹 위와 머리카락 사이예요.",question:"얼굴에서 눈썹 위에 있는 곳은?",hint:"열이 나는지 손으로 짚는 곳이에요."},
  "파도":{description:"하얀 거품을 일으키며 밀려오는 물결 그림",meaning:"바닷물이 밀려오는 물결이에요.",question:"바닷물이 밀려오는 물결은?",hint:"바닷가에서 철썩철썩 밀려와요."}
});
window.wordViews = function ({esc, icon, button, go, number}) {
  const journey=window.wordJourney?.({esc,icon,button,go});
  const posLabels={n:"명사",v:"동사",a:"형용사",s:"형용사",r:"부사"};
  let knownIds=new Set();
  const searchStates=new Map(), searchIndexes=new Map();
  const searchText=value=>String(value||"").normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim();
  // Search/paging is local to this small light-DOM component. App delegation still
  // handles data-lookup; no per-keystroke persistence or thousands of DOM rows.
  if (window.customElements && window.HTMLElement && !window.customElements.get("malssi-lexicon")) {
    window.customElements.define("malssi-lexicon",class extends window.HTMLElement {
      connectedCallback() {
        this.style.display="block";
        this.code=this.getAttribute("data-lang-code") || "en";
        this.mode=this.getAttribute("data-mode")==="learned"?"learned":"catalog";
        this.key=this.mode+":"+this.code;
        this.state=searchStates.get(this.key)||{query:"",page:0}; searchStates.set(this.key,this.state);
        const id="lexicon-search-"+this.mode+"-"+this.code;
        this.innerHTML=`<label for="${id}">${this.mode==="learned"?"배운 단어에서 찾기":"뜻이나 단어로 찾기"}</label><input id="${id}" type="search" autocomplete="off" maxlength="80" value="${esc(this.state.query)}"><p class="lexicon-count" aria-live="polite"></p><div class="lookup-items"></div><p class="lookup-none" hidden>이 검색어에 맞는 항목이 없어요.</p><div class="lexicon-pages"></div>`;
        this.addEventListener("input",event=>{if(event.target.id!==id)return;this.state.query=event.target.value;this.state.page=0;this.update();});
        this.addEventListener("click",event=>{const target=event.target.closest("[data-lex-page]");if(!target||!this.contains(target))return;this.state.page+=Number(target.dataset.lexPage);this.update();});
        this.update();
      }
      update() {
        // A late response can invalidate the cache after a language switch.
        if(!searchIndexes.has(this.code)) searchIndexes.set(this.code,(window.MALSSI_WORDS||[])
          .filter(e=>e.lang===this.code).map(e=>({entry:e,text:searchText([e.meaning,e.term,e.reading,...(e.answers||[])].filter(Boolean).join(" "))})));
        const tokens=searchText(this.state.query).split(" ").filter(Boolean);
        const rows=searchIndexes.get(this.code).filter(row=>(this.mode!=="learned"||knownIds.has(row.entry.id))&&tokens.every(token=>row.text.includes(token)));
        const needQuery=this.mode==="catalog"&&!tokens.length;
        const pages=Math.max(1,Math.ceil(rows.length/30));
        this.state.page=Math.max(0,Math.min(this.state.page,pages-1));
        this.querySelector(".lexicon-count").textContent=needQuery?`${number(rows.length)}개 항목에서 찾아보세요. 검색 결과는 뜻을 먼저 보여 줍니다.`:`${number(rows.length)}개 결과 · ${this.state.page+1} / ${pages}쪽`;
        this.querySelector(".lookup-items").innerHTML=needQuery?"":rows.slice(this.state.page*30,this.state.page*30+30).map(({entry:e})=>`<button type="button" data-lookup="${esc(e.id)}" style="flex:1 1 240px;max-width:100%;text-align:left;white-space:normal;overflow-wrap:anywhere"><strong style="display:block">${esc(e.meaning)}</strong><small style="display:block">${e.type==="dictionary"?esc(posLabels[e.pos]||"사전 항목")+" · 공개사전":"예문 학습"} · ${knownIds.has(e.id)?"다시 보기":"열고 학습에 담기"}</small>${e.type==="dictionary"?`<span lang="${e.lang}" style="display:block">${esc(e.definition)}</span>`:""}</button>`).join("");
        this.querySelector(".lookup-none").hidden=needQuery||rows.length>0;
        this.querySelector(".lexicon-pages").innerHTML=needQuery||pages<2?"":`<button type="button" class="button quiet" data-lex-page="-1" ${this.state.page===0?"disabled":""}>이전</button><button type="button" class="button quiet" data-lex-page="1" ${this.state.page+1===pages?"disabled":""}>다음</button>`;
      }
    });
  }
  function retention(stats) {
    const tested=stats.sentenceTested??stats.tested,recalled=stats.sentenceRecalled??stats.recalled;
    if (!tested) return "아직 일주일 뒤 새 문장으로 확인한 단어가 없어요.";
    return `확인한 ${number(tested)}개 중 ${number(recalled)}개를 새 문장에서 떠올렸어요.`;
  }
  function measurement(stats) {
    const paired=stats.sentencePaired??stats.paired,gained=stats.sentenceGained??stats.gained;
    return `<details class="word-measure"><summary>7일 뒤 확인</summary>
      <p>${retention(stats)}</p>
      ${paired ? `<p>처음 답하지 못했던 단어만 보면, ${number(paired)}개 중 ${number(gained)}개를 맞혔어요.</p>` : ""}
      ${stats.dictionarySeen?`<p>공개사전: ${number(stats.dictionarySeen)}개를 담았고, 같은 뜻풀이로 7일 뒤 확인한 ${number(stats.dictionaryTested)}개 중 ${number(stats.dictionaryRecalled)}개에서 등록 표기를 떠올렸어요.</p>`:""}
      <dl class="word-measure-counts"><div><dt>만난 항목</dt><dd>${number(stats.seen)}개</dd></div><div><dt>확인 전</dt><dd>${number(stats.seen-stats.tested)}개</dd></div></dl><p class="muted">마지막 노출 후 7일 이상 · 예문 자료는 새 문장, 공개사전은 같은 뜻풀이의 첫 답을 따로 셉니다.</p></details>`;
  }
  function youngPicture(term) {
    const description=window.MalssiYoungWords[term]?.description || "낱말 그림";
    return '<span class="picture-tile tile-'+esc(term)+'" role="img" aria-label="'+esc(description)+'"></span>';
  }
  function youngQuestion(task,draft) {
    const {entry,phase,assisted,position,total}=task, material=window.MalssiYoungWords[entry.term];
    const progress='<p class="young-position">낱말 '+number(position)+' / '+number(total)+'</p>';
    const writeOption='<details class="young-write-option"><summary>직접 써 볼래요</summary><p>쓰기는 하고 싶을 때만 해요.</p>'+
      button(task.mode==="check"&&!assisted?"도움 없이 떠올리기":"낱말 써 보기","writeYoungWord","button quiet")+'</details>';
    if(phase==="ready")return '<section class="word-exercise young-word" data-young-phase="ready">'+progress+
      '<h2>듣고, 그림을 찾아요</h2><p class="young-instruction">소리 버튼을 눌러요.</p>'+
      button(icon("sound")+" 듣고 보기","startYoungWord","button primary young-primary young-start")+writeOption+'</section>';
    if(phase==="teach")return '<section class="word-exercise young-word" data-young-phase="teach">'+progress+
      '<div class="young-teaching-picture">'+youngPicture(entry.term)+'</div><h2 class="young-term">'+esc(entry.term)+'</h2>'+
      '<p class="young-meaning">'+esc(material.meaning)+'</p><p class="young-example">'+esc(entry.example)+'</p>'+
      '<div class="word-actions">'+button(icon("choices","choices")+" 그림 찾아보기","findYoungWord","button primary young-primary")+
      button(icon("sound")+" 낱말 듣기","hearWord","button quiet")+button(icon("sound")+" 예문 듣기","hearExample","button quiet")+'</div>'+writeOption+'</section>';
    if(phase==="choice")return '<section class="word-exercise young-word" data-young-phase="choice">'+progress+
      '<h2 class="young-question">'+esc(material.question)+'</h2>'+
      '<div class="young-choices">'+task.choices.map((choice,index)=>'<button type="button" class="young-choice" data-action="youngWordChoice'+index+'" data-young-choice="'+esc(choice.id)+'"'+(task.wrong.includes(choice.id)?' disabled':'')+'>'+
        youngPicture(choice.term)+'</button>').join("")+'</div>'+
      '<p class="young-choice-help" role="status">'+(task.wrong.length?'한 번 더 살펴봐요. '+esc(material.hint):'그림을 하나 골라요.')+'</p>'+
      button(icon("sound")+" 다시 듣기","hearWord","button quiet")+'</section>';
    if(phase==="write"&&assisted)return '<section class="word-exercise young-word" data-young-phase="write">'+progress+
      '<h2>보고 써 봐요</h2><p class="young-writing-model">'+esc(entry.term)+'</p><p>아래에 같은 낱말을 써도 좋아요.</p>'+
      '<form id="word-answer" data-id="'+esc(entry.id)+'"><label for="word-input">우리말 낱말</label><input id="word-input" name="answer" lang="ko" autocomplete="off" maxlength="120" value="'+esc(draft)+'" required>'+
      '<div class="word-actions"><button class="button primary" type="submit">써 봤어요</button>'+button("그림으로 돌아가기","findYoungWord","button quiet")+'</div></form></section>';
    return null;
  }
  function youngAnswer(feedback) {
    const {entry,mode,correct,assisted}=feedback, material=window.MalssiYoungWords[entry.term];
    const status=mode==="guided"?"찾았어요!":correct?"잘 써 봤어요!":"함께 읽어 봐요.";
    return '<article class="word-exercise young-word" data-word-feedback tabindex="-1"><p class="word-feedback-status" role="status">'+status+'</p>'+
      youngPicture(entry.term)+'<h2 class="young-term">'+esc(entry.term)+'</h2><p class="young-meaning">'+esc(material.meaning)+'</p>'+
      '<p class="young-feedback-line">'+esc(entry.example)+'</p>'+
      '<div class="word-actions">'+button((feedback.last?"놀이 마치기":"다음 낱말")+" "+icon("arrow"),"nextWord","button primary young-primary")+
      button(icon("sound")+" 낱말 듣기","hearWord","button quiet")+button(icon("sound")+" 예문 듣기","hearExample","button quiet")+'</div>'+
      '<details class="young-record-note"><summary>이 연습의 기록</summary><p>'+
      (mode==="check"&&!assisted?'도움 없이 새 문장에서 떠올린 첫 답을 7일 뒤 확인에 기록했어요.':
       mode==="learn"&&!assisted?'보거나 듣기 전 직접 쓴 첫 시도예요. 7일 뒤 확인과는 달라요.':
       '낱말을 보고 듣거나 그림을 고르는 연습이에요. 도움 없는 회상 점수에는 더하지 않아요.')+
      '</p></details></article>';
  }
  function pictureFor(entry,prompt=false) {
    const picture=window.WordPictures?.forEntry(entry);
    return picture ? `<figure class="word-picture" ${prompt?"":`data-word-picture="${esc(entry.id)}"`}><span class="picture-tile ${picture.css}" role="img" aria-label="${esc(picture.description)}"></span></figure>` : "";
  }
  function question(task,draft="") {
    if(task.young) {
      const guided=youngQuestion(task,draft);
      if(guided)return guided;
    }
    const {entry,mode} = task;
    if(task.studying)return journey.preview(task,pictureFor(entry,true));
    const japanese = entry.lang === "ja";
    const dictionary=entry.type==="dictionary";
    let instruction="빈칸에 들어갈 낱말을 써 보세요.";
    if(mode==="check") instruction="새 문장에서 떠올려 보세요.";
    else if(japanese) instruction=/^[ぁ-ゖァ-ヶー・ ]+$/u.test(entry.reading)
      ? "일본어로 써 보세요. 히라가나도 돼요." : "일본어로 빈칸을 채워 보세요.";
    else if(entry.lang==="en") instruction="빈칸에 들어갈 영어 단어를 써 보세요.";
    if(task.round)instruction=journey.prompt(task);
    const sentence = dictionary?entry.definition:mode === "check" ? entry.probe : entry.gap;
    const [before, after] = dictionary?[sentence,""]:sentence.split("___");
    return `<div class="word-exercise" data-word-mode="${mode}">
      ${task.young?`<p class="word-caption">${mode==="check"?"도움 없이 새 문장에서 떠올리기":"직접 써 보는 선택 연습"}</p>`:""}
      ${task.round?`<div class="voca-tools">${task.mode==="learn"?"":task.withHelp?`<p class="word-caption">${instruction}</p>`:`<label for="word-input" class="word-caption">${instruction}</label>`}${journey.entryTools(task)}</div>`:""}
      ${!task.round && !task.young && !dictionary?`<label for="word-input" class="word-caption">${instruction}</label>`:""}
      ${dictionary?`<p class="word-caption">공개사전 · ${esc(posLabels[entry.pos]||"뜻 항목")}${mode==="check"?" · 7일 뒤 같은 풀이 확인":" · 표제어·동의어 인출"}</p>`:""}
      ${task.round?journey.clue(task,esc(before),esc(after),mode==="learn" ? pictureFor(entry,true) : ""):`<h2 class="word-prompt" lang="${entry.lang}">${esc(before)}${dictionary?"":'<span class="word-blank" aria-label="빈칸">___</span>'}${esc(after || "")}</h2>
      <p class="word-gloss"><span>뜻</span> ${esc(entry.meaning)}</p>${dictionary?'<p class="word-caption">이 뜻에 해당하는 표제어나 같은 항목의 동의어 하나를 써 보세요. 원문 사전 풀이이며 예문·시험 등급 자료가 아닙니다.</p>':""}`}
      ${task.round && mode==="learn" && !task.withHelp?`<label for="word-input" class="voca-instruction">${instruction}</label>`:""}
      ${task.withHelp?journey.options(task):`<form id="word-answer" data-id="${esc(entry.id)}">
        ${dictionary || task.young?`<label for="word-input">${dictionary?(japanese?"등록된 일본어 표기":"표제어 또는 동의어"):"우리말 낱말"}를 써 보세요.</label>`:""}
        ${task.round?'<div class="voca-field">':""}<input id="word-input" name="answer" lang="${entry.lang}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="120" value="${esc(draft)}" required>${task.round?journey.letterHint(task)+"</div>":""}
        ${japanese ? window.KanaInput.controls("word-input") : ""}
        <div class="word-actions"><button class="button primary" type="submit">답 확인</button><button class="button quiet" type="button" data-unknown="${esc(entry.id)}">${task.young?"모르겠어요":"모르겠어요 · 답 보기"}</button></div>
      </form>`}
      ${task.round && (mode==="learn" || mode==="again")?'<small class="voice-credit">AI 합성 음성</small>':""}
      ${mode==="again"?journey.act("stop","남은 단어는 나중에","text-link voca-stop"):""}${task.young?button("듣고 그림으로 배우기","startYoungWord","button quiet"):""}
    </div>`;
  }
  function answer(feedback) {
    if(feedback.young)return youngAnswer(feedback);
    const {entry,mode,correct,input} = feedback;
    const sense=entry.lang==="ja" && !correct && !feedback.picked ? window.JapaneseAnswers?.contrast(entry,input) : null;
    const pronunciations=entry.lang==="ja"?window.JapaneseAnswers?.controls(entry,sense,esc,icon):"";
    const count=pronunciations && !sense?window.JapaneseAnswers.alternatives(entry):"";
    const primary=entry.reading && entry.reading!==entry.term && !pronunciations?
      `<span lang="ja">${esc(entry.reading)}</span> · `:"";
    const illustration=pictureFor(entry);
    const message = mode === "browse" ? "다시 보기" : `${mode==="learn"?"첫 시도 · ":mode==="check"?"7일 확인 · ":""}${correct?"정답":input?"오답":"답을 봤어요. 정답 수는 그대로예요."}`;
    const dictionary=entry.type==="dictionary";
    const original=mode==="check" && !dictionary
      ? `<details class="word-original"><summary>처음 배운 예문</summary><p lang="${entry.lang}">${esc(entry.example)}</p><p>${esc(entry.translation)}</p></details>` : "";
    const assemble=window.Spelling?.canPlay(entry);
    const translation = mode==="check" ? entry.probeTranslation : entry.translation;
    const model = dictionary?entry.definition:mode === "check" ? entry.probe.replace("___", entry.term) : entry.example;
    const note=assemble && !correct && input?"달라진 철자를 확인해 보세요.":message;
    const next=mode==="browse"?"학습으로 돌아가기":feedback.session?.last?"한 판 결과":"다음 단어";
    const finish=feedback.session?go(assemble?"마치기":"여기서 마치기","lobby","text-link voca-finish-link"):"";
    return `<article class="word-exercise" data-word-feedback tabindex="-1">
      <p class="word-feedback-status" role="status">${mode==="browse"?"":`<span class="buddy ${correct?"buddy-cheer":"buddy-look"}" aria-hidden="true"></span>`}${feedback.session?journey.status(note,feedback):note}</p>
      <div class="word-meaning">
        <div><div class="word-head"><h2 lang="${entry.lang}">${esc(entry.term)}</h2>
          ${count?`<small class="jp-allowed">${count}</small>`:""}${pronunciations?"":button(icon("sound")+'<span class="sr-only">발음 듣기</span>',"hearWord","button word-listen")}</div>
          ${window.Spelling?.ipa(entry.term,entry.lang,true,entry.meaning) || ""}
          ${pronunciations || ""}${sense?"":`<p class="word-gloss">${primary}${esc(entry.meaning)}</p>`}</div>
        ${illustration}
      </div>
      <div class="word-context"><div><blockquote lang="${entry.lang}">${assemble?window.Spelling.highlight(model,entry.term,esc):esc(model)}</blockquote>
        ${translation ? `<p class="word-translation">${esc(translation)}</p>` : ""}</div>
        ${button(icon("sound")+'<span class="sr-only">'+(dictionary?"풀이 듣기":"예문 듣기")+'</span>',"hearExample","button word-listen")}
      </div>
      ${dictionary?`${mode==="check"?'<p class="word-caption">7일 뒤 같은 뜻풀이로 확인했어요.</p>':""}<details class="word-original"><summary>등록된 표제어·동의 표기 ${number(entry.answers.length)}개</summary><p lang="${entry.lang}">${entry.answers.map(esc).join(" · ")}</p><p>이 항목에 실린 표기 중 하나를 쓰면 정답이에요.</p></details>` : ""}
      ${sense?"":feedback.picked?journey.prior(feedback):!correct && input ? assemble ? window.Spelling.contrast(input,entry.term,esc) : `<p class="muted word-caption">내가 쓴 답 · ${esc(input)}</p>` : ""}
      ${assemble?'<div class="assemble-slot"></div>':""}
      <div class="word-actions">
        ${finish}${assemble?`<button type="button" data-assemble class="button ${correct?"secondary":"primary"}">철자 조립</button>`:""}
        ${button(next+" "+icon("arrow"),"nextWord",assemble&&!correct?"button secondary":"button primary")}
        ${feedback.session?"":go("여기서 마치기","records","button quiet")}
      </div>
      ${original}
      ${window.WordRound?.entry(entry.id)?'<p class="voca-audio-note" data-voice-status aria-live="polite">AI 합성 음성</p>':""}</article>`;
  }
  function lookup(entries,lang) {
    if (!entries.length) return "";
    return `<details class="word-measure word-lookup"><summary>배운 단어 다시 보기 · ${number(entries.length)}개</summary>
      <p>다시 보면 기억 확인이 7일 뒤로 바뀝니다.</p>
      <malssi-lexicon lang="ko" data-lang-code="${lang}" data-mode="learned"></malssi-lexicon></details>`;
  }
  function sources() {
    const info=window.MALSSI_LEXICON_INFO;
    if(!info)return "";
    return `<details class="word-licenses"><summary>확장 사전 출처·라이선스</summary><p>OMW/Wiktionary, Princeton WordNet, Japanese WordNet. 한국어 연결 데이터 CC BY-SA 3.0 및 원저작권 고지.</p><p><a href="${esc(info.licensesPath)}" target="_blank" rel="noopener">라이선스 문서 파일</a> · 아래 전문은 인터넷 없이도 읽을 수 있습니다.</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;line-height:1.6">${esc(info.notice)}</pre></details>`;
  }
  let dictionaryRequest;
  function loadDictionary() {
    if(window.MALSSI_LEXICON) return Promise.resolve();
    if(!dictionaryRequest) dictionaryRequest=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="word-lexicon.js";
      script.integrity=window.MALSSI_WORD_INTEGRITY;
      function failed(){
        script.remove();
        dictionaryRequest=null;
        reject(Error("Dictionary unavailable"));
      }
      script.onerror=failed;
      script.onload=()=>{
        if(!window.MALSSI_LEXICON) return failed();
        searchIndexes.clear();
        resolve();
      };
      document.head.append(script);
    });
    return dictionaryRequest;
  }
  const searchBox=lang=>`<malssi-lexicon lang="ko" data-lang-code="${lang}" data-mode="catalog"></malssi-lexicon>`;
  function bindDictionary(app,actions) {
    const slot=app.querySelector("[data-dictionary]");
    if(!slot) return;
    const details=slot.closest("details");
    let failures=0;
    async function open(){
      if(slot.getAttribute("aria-busy")==="true") return;
      slot.setAttribute("aria-busy","true");
      slot.innerHTML='<p role="status">사전을 여는 중이에요.</p>';
      try { await loadDictionary(); }
      catch {
        if(!slot.isConnected) return;
        slot.setAttribute("aria-busy","false");
        slot.innerHTML='<p role="alert">사전을 열지 못했어요.</p><button type="button" class="button secondary">사전 다시 열기</button>';
        slot.querySelector("button").onclick=open;
        if(++failures>1) {
          slot.insertAdjacentHTML("beforeend",'<p>계속 열리지 않으면 페이지를 새로고침해 보세요.</p><button type="button" class="button quiet" data-reload-words>페이지 새로고침</button>');
          slot.querySelector("[data-reload-words]").onclick=async()=>{
            const form=app.querySelector("#word-answer");
            if(form && form.elements.answer.value && !await actions.wordDraft(form.elements.answer.value,form.dataset.id)) return;
            if(!slot.isConnected) return;
            if(window.studyCloudLocal?.canSave()) location.reload();
            else slot.querySelector("p").textContent="기록을 저장할 수 없어 새로고침을 멈췄어요.";
          };
        }
        return;
      }
      if(!slot.isConnected) return;
      if(!details) return actions.refreshWords();
      // Keep the exercise, draft, scroll position and active input intact.
      details.ontoggle=null;
      slot.innerHTML=searchBox(slot.dataset.dictionary)+sources();
      slot.setAttribute("aria-busy","false");
    }
    if(details) details.ontoggle=()=>{if(details.open) open();};
    else open();
  }
  function page(vm) {
    const {lang,level,levels,feedback,task,stats,total,round} = vm.wordPage;
    const jumps=`<nav class="word-jumps" aria-label="다른 연습">
      ${go("단어 카드","flash")}${go("단계별 퀴즈","graded")}</nav>`;
    const header=`<header class="word-title"><h1>단어장</h1>${jumps}</header>`;
    const options=levels.map((v,i)=>`<option value="${i}" ${i===level?"selected":""}>${v.includes("확장 사전")?esc(v):(lang==="ja"?"N"+(5-i):i+1)+" · "+esc(v)}</option>`).join("");
    const selector=`<div class="word-level"><label class="sr-only" for="word-level">새 단어 자료</label>
      <select id="word-level" data-lang-code="${lang}">${options}</select>
      ${lang==="ja"?go("한자 읽기","kanji"):total && !round?`<span>${number(total)}항목</span>`:""}</div>`;
    if(vm.wordPage.needsDictionary) return header+selector+`<div class="word-exercise" data-dictionary="${lang}"></div>`;
    const seenAtLevel = vm.wordPage.learnedWords.filter(word => word.level === level).length;
    const levelGuide = lang === "ja" && !vm.wordPage.dictionary
      ? `JLPT N${5-level} 준비용 예문 · 자체 선정 어휘` : levels[level];
    knownIds=new Set(vm.wordPage.learnedWords.map(e=>e.id));
    const browse=vm.wordPage.dictionary && !feedback && !task;
    const empty = browse?`<section class="word-exercise word-browse"><h2>원하는 사전 항목을 찾아보세요.</h2></section>`:`<section class="word-exercise ${vm.wordPage.young?"young-word":""}"><h2>${vm.wordPage.young?"여덟 낱말을 함께 봤어요!":"지금 풀 단어를 마쳤어요."}</h2>${vm.wordPage.young?'<p>오늘은 여기까지 해도 좋아요.</p>':""}${!vm.wordPage.young&&stats.nextDue ? `<p class="word-caption">다음 단어 복습은 ${esc(new Date(stats.nextDue).toLocaleString("ko-KR",{month:"long",day:"numeric",hour:"numeric",minute:"2-digit"}))}부터 열려요.</p>` : ""}
      <div class="word-actions">${vm.wordPage.canAdd ? button("새 단어 하나 더","addWord") : ""}${go("학습으로 돌아가기","home","button secondary")}</div></section>`;
    const catalog=vm.wordPage.needsDefinitions?`<div data-dictionary="${lang}"></div>`:searchBox(lang);
    const lookupPanel=`<details class="word-catalog"${browse?" open":""}><summary>전체 단어·사전에서 찾기 · ${number(vm.wordPage.catalogTotal||total)}항목</summary><p>항목을 열면 학습 목록에 담겨요. 배운 단어를 다시 열면 7일 뒤에 기억을 확인해요.</p>${catalog}</details>`;
    const block=feedback ? answer(feedback) : task ? question(task,vm.wordPage.draft || "") :
      round?.result ? journey.finish(round) : round?.emptyReview ?
        '<section class="word-exercise"><h2>지금 복습할 단어를 다 봤어요.</h2>'+
        (round.resume?journey.act("resume","풀던 판 이어가기"):journey.act("more","단어장으로 돌아가기"))+"</section>" : empty;
    const active=round && (!feedback || feedback.session);
    const top=active?`<header class="word-title voca-heading"><h1>단어장</h1>${selector}</header>`:header+selector;
    return top+`
      ${active?`<section class="voca-page">${journey.ribbon(round,feedback)}${block}</section>`:block}
      ${browse?lookupPanel:""}<p class="word-stage-progress">${vm.wordPage.young?`이번 그림 낱말 놀이 · ${number(total)}개 중 ${number(vm.wordPage.youngCompleted)}개 살펴봤어요.`:`${esc(levelGuide)} · 만난 단어 ${number(seenAtLevel)} / ${number(total)}개`}</p>
      ${vm.wordPage.young?'<details class="young-caregiver"><summary>학습 기록·다른 단어 찾기</summary>':""}${measurement(stats)}${lookup(vm.wordPage.learnedWords,lang)}
      ${browse?"":lookupPanel}${active?jumps:""}${sources()}${vm.wordPage.young?"</details>":""}`;
  }
  function summary(vm) {
    return `<section class="word-record"><div class="section-title"><h2>일주일 뒤 단어 기억</h2>${go("단어장 열기 "+icon("arrow"),"words")}</div>
      ${[vm.studyLang==="ko"?2:vm.studyLang==="ja"?1:0].map(i=>`<p>${retention(vm.wordStats[i])}</p>${vm.wordStats[i].dictionaryTested?`<p>공개사전 같은 풀이: ${number(vm.wordStats[i].dictionaryTested)}개 중 ${number(vm.wordStats[i].dictionaryRecalled)}개에서 등록 표기를 떠올렸어요.</p>`:""}`).join("")}</section>`;
  }
  function dueLinks(vm) {
    return vm.wordStats.map((s,i) => s.due && (["en","ja","ko"][i])===(vm.studyLang || "en") ? `<button type="button" class="word-due-link" data-open-words="${["en","ja","ko"][i]}">${["영어","일본어","국어"][i]} 단어 ${number(s.due)}개 복습하기 ${icon("arrow")}</button>` : "").join("");
  }
  // Returning from a keyboard or a lookup can leave the task off screen.
  // On small phones the level picker can scroll out, but keep the first
  // line of the answer and its progress visible above a long explanation.
  function focusExercise(app) {
    const target=app.querySelector("[data-word-feedback], .word-exercise h2");
    if(!target)return;
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    const task=app.querySelector(".voca-page, .word-exercise");
    const top=task.getBoundingClientRect().top;
    const head=app.querySelector(".masthead")?.getBoundingClientRect().bottom || 0;
    const active=task.classList.contains("voca-page");
    const actions=active && target.matches("[data-word-feedback]") && target.querySelector(".word-actions");
    if(actions && innerWidth<=600){
      const bar=app.querySelector(".mobile-nav");
      const limit=bar?.offsetHeight?bar.getBoundingClientRect().top:innerHeight;
      const crowded=scrollY+actions.getBoundingClientRect().bottom+8>limit;
      const offset=crowded?Math.max(0,scrollY+top-head-5):0;
      window.scrollTo({top:offset,behavior:"instant"});
    } else if((active && scrollY>0) || top<head || top>innerHeight-100)
      window.scrollTo({top:0,behavior:"instant"});
  }
  return {page, summary, dueLinks, bindDictionary, journey, focusExercise};
};
