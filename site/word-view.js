/* The exercise never renders the headword, reading, or audio before submission. */
window.wordViews = function ({esc, icon, button, go, number}) {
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
        if(!searchIndexes.has(this.code)) searchIndexes.set(this.code,(window.MALSSI_WORDS||[])
          .filter(e=>e.lang===this.code).map(e=>({entry:e,text:searchText([e.meaning,e.term,e.reading,...(e.answers||[])].filter(Boolean).join(" "))})));
        const id="lexicon-search-"+this.mode+"-"+this.code;
        this.innerHTML=`<label for="${id}">${this.mode==="learned"?"배운 단어에서 찾기":"뜻이나 단어로 찾기"}</label><input id="${id}" type="search" autocomplete="off" maxlength="80" value="${esc(this.state.query)}"><p class="lexicon-count" aria-live="polite"></p><div class="lookup-items"></div><p class="lookup-none" hidden>이 검색어에 맞는 항목이 없어요.</p><div class="lexicon-pages"></div>`;
        this.addEventListener("input",event=>{if(event.target.id!==id)return;this.state.query=event.target.value;this.state.page=0;this.update();});
        this.addEventListener("click",event=>{const target=event.target.closest("[data-lex-page]");if(!target||!this.contains(target))return;this.state.page+=Number(target.dataset.lexPage);this.update();});
        this.update();
      }
      update() {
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
  function kanaKeys() {
    const layouts = [
      ["basic","기본 글자","あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもや ゆ よらりるれろわ   をん"],
      ["voiced","탁음·반탁음","がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゔ"],
      ["small","작은 글자·장음","ぁぃぅぇぉゃ ゅ ょっー"]
    ];
    const options = layouts.map(([id,label])=>`<option value="${id}">${label}</option>`).join("");
    const panels = layouts.map(([id,label,letters]) => {
      const keys = Array.from(letters, ch => ch === " " ? '<span aria-hidden="true"></span>' :
        `<button type="button" lang="ja" data-kana="${ch}">${ch}</button>`).join("");
      return `<div class="kana-pad" data-kana-panel="${id}" role="group" aria-label="${label}"${id==="basic"?"":" hidden"}>${keys}</div>`;
    }).join("");
    return `<details class="kana-keys"><summary>히라가나 자판</summary><select data-kana-layout aria-label="자판 글자 종류">${options}</select><button type="button" class="kana-delete" data-kana-back>한 글자 지우기</button>${panels}</details>`;
  }
  function question(task,draft="") {
    const {entry,mode} = task;
    const japanese = entry.lang === "ja";
    const dictionary=entry.type==="dictionary";
    const sentence = dictionary?entry.definition:mode === "check" ? entry.probe : entry.gap;
    const [before, after] = dictionary?[sentence,""]:sentence.split("___");
    return `<div class="word-exercise" data-word-mode="${mode}">
      ${dictionary?`<p class="word-caption">공개사전 · ${esc(posLabels[entry.pos]||"뜻 항목")}${mode==="check"?" · 7일 뒤 같은 풀이 확인":" · 표제어·동의어 인출"}</p>`:""}
      <h2 class="word-prompt" lang="${entry.lang}">${esc(before)}${dictionary?"":'<span class="word-blank" aria-label="빈칸">___</span>'}${esc(after)}</h2>
      <p class="word-gloss"><span>뜻</span> ${esc(entry.meaning)}</p>${dictionary?'<p class="word-caption">이 뜻에 해당하는 표제어나 같은 항목의 동의어 하나를 써 보세요. 원문 사전 풀이이며 예문·시험 등급 자료가 아닙니다.</p>':""}
      <form id="word-answer" data-id="${esc(entry.id)}">
        <label for="word-input">${dictionary?(japanese?"등록된 일본어 표기":"표제어 또는 동의어"):japanese ? "일본어 표기나 읽기" : entry.lang==="ko" ? "우리말 낱말" : "영어 단어"}를 써 보세요.</label>
        <input id="word-input" name="answer" lang="${entry.lang}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="120" value="${esc(draft)}" required>
        ${japanese ? `<button type="button" class="button quiet" data-action="convertRomaji" ${/[a-z]/i.test(draft) ? "" : "hidden"}>로마자를 히라가나로 바꾸기</button>${kanaKeys()}` : ""}
        <div class="word-actions"><button class="button primary" type="submit">답 확인</button><button class="button quiet" type="button" data-unknown="${esc(entry.id)}">모르겠어요</button></div>
      </form>
    </div>`;
  }
  function answer(feedback) {
    const {entry,mode,correct,input} = feedback;
    const message = mode === "browse" ? "다시 보기" : `${mode==="learn"?"첫 시도 · ":mode==="check"?"7일 확인 · ":""}${correct?"정답":input?"오답":"모름"}`;
    const dictionary=entry.type==="dictionary";
    const translation = mode==="check" ? entry.probeTranslation : entry.translation;
    const model = dictionary?entry.definition:mode === "check" ? entry.probe.replace("___", entry.term) : entry.example;
    return `<article class="word-exercise" data-word-feedback tabindex="-1">
      <p class="word-feedback-status" role="status">${message}</p>
      <div class="word-head"><h2 lang="${entry.lang}">${esc(entry.term)}</h2>
       ${button("발음 듣기","hearWord","button quiet")}</div>
      <p class="word-gloss">${entry.reading && entry.reading !== entry.term ? `<span lang="ja">${esc(entry.reading)}</span> · ` : ""}${esc(entry.meaning)}</p>
      <blockquote lang="${entry.lang}">${esc(model)}</blockquote>
      ${translation ? `<p class="word-translation">${esc(translation)}</p>` : ""}
      ${dictionary?`${mode==="check"?'<p class="word-caption">7일 뒤 같은 뜻풀이로 확인했어요.</p>':""}<details class="word-original"><summary>등록된 표제어·동의 표기 ${number(entry.answers.length)}개</summary><p lang="${entry.lang}">${entry.answers.map(esc).join(" · ")}</p><p>이 항목에 실린 표기 중 하나를 쓰면 정답이에요.</p></details>`:mode === "check" ? `<details class="word-original"><summary>처음 배운 예문</summary><p lang="${entry.lang}">${esc(entry.example)}</p><p>${esc(entry.translation)}</p></details>` : ""}
      ${!correct && input ? `<p class="muted word-caption">내가 쓴 답 · ${esc(input)}</p>` : ""}
      <div class="word-actions">${button((mode === "browse" ? "학습으로 돌아가기" : "다음 단어")+" "+icon("arrow"),"nextWord")}${go("여기서 마치기","records","button quiet")}</div></article>`;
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
  function page(vm) {
    const {lang,level,levels,feedback,task,stats,total} = vm.wordPage;
    const seenAtLevel = vm.wordPage.learnedWords.filter(word => word.level === level).length;
    const levelGuide = lang === "ja" && !vm.wordPage.dictionary
      ? `JLPT N${5-level} 준비용 예문 · 자체 선정 어휘` : levels[level];
    knownIds=new Set(vm.wordPage.learnedWords.map(e=>e.id));
    const levelSelect = levels.map((v,i)=>`<option value="${i}" ${i===level?"selected":""}>${v.includes("확장 사전")?esc(v):i+1+" · "+esc(v)}</option>`).join("");
    const empty = `<section class="word-exercise"><h2>${vm.wordPage.dictionary?"원하는 사전 항목을 찾아 학습에 담아 보세요.":"지금 풀 단어를 마쳤어요."}</h2>${vm.wordPage.dictionary?'<p class="word-caption">사전 순서는 학습 순서가 아니므로 미학습 항목을 자동으로 내지 않습니다. 아래 검색에서 직접 담은 항목만 간격을 두고 떠올립니다.</p>':""}${stats.nextDue ? `<p class="word-caption">다음 단어 복습은 ${esc(new Date(stats.nextDue).toLocaleString("ko-KR",{month:"long",day:"numeric",hour:"numeric",minute:"2-digit"}))}부터 열려요.</p>` : ""}
      <div class="word-actions">${vm.wordPage.canAdd ? button("새 단어 하나 더","addWord") : ""}${go("학습으로 돌아가기","home","button secondary")}</div></section>`;
    return `<header class="word-title"><h1>단어장</h1></header>
      <div class="word-level"><label for="word-level">새 단어 자료</label><select id="word-level" data-lang-code="${lang}">${levelSelect}</select><span>${number(total)}항목</span></div>
      <p class="word-stage-progress">${esc(levelGuide)} · 만난 단어 ${number(seenAtLevel)} / ${number(total)}개</p>
      ${feedback ? answer(feedback) : task ? question(task,vm.wordPage.draft || "") : empty}${measurement(stats)}${lookup(vm.wordPage.learnedWords,lang)}
      <details class="word-catalog"><summary>전체 단어·사전에서 찾기 · ${number(vm.wordPage.catalogTotal||total)}항목</summary><p>뜻·표기를 검색하고 항목을 열면 표제어를 확인해 학습에 담습니다. 이미 배운 항목을 열면 마지막 노출 시점이 갱신됩니다.</p><malssi-lexicon lang="ko" data-lang-code="${lang}" data-mode="catalog"></malssi-lexicon></details>${sources()}`;
  }
  function summary(vm) {
    return `<section class="word-record"><div class="section-title"><h2>일주일 뒤 단어 기억</h2>${go("단어장 열기 "+icon("arrow"),"words")}</div>
      ${[vm.studyLang==="ko"?2:vm.studyLang==="ja"?1:0].map(i=>`<p>${retention(vm.wordStats[i])}</p>${vm.wordStats[i].dictionaryTested?`<p>공개사전 같은 풀이: ${number(vm.wordStats[i].dictionaryTested)}개 중 ${number(vm.wordStats[i].dictionaryRecalled)}개에서 등록 표기를 떠올렸어요.</p>`:""}`).join("")}</section>`;
  }
  function dueLinks(vm) {
    return vm.wordStats.map((s,i) => s.due && (["en","ja","ko"][i])===(vm.studyLang || "en") ? `<button type="button" class="word-due-link" data-open-words="${["en","ja","ko"][i]}">${["영어","일본어","국어"][i]} 단어 ${number(s.due)}개 복습하기 ${icon("arrow")}</button>` : "").join("");
  }
  return {page, summary, dueLinks};
};
