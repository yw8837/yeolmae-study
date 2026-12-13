/* Small letter sets use the same symbols and readings as the graded lessons. */
(() => {
  function shuffled(items) {
    const result = [...items];
    for (let i=result.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  // The same isolated clip is used on the example, the card and the retry.
  let currentAudio, currentButton;
  function stopLetter() {
    if(currentAudio) currentAudio.pause();
    currentButton?.classList.remove("playing");
    currentAudio=currentButton=null;
  }
  function playLetter(button) {
    stopLetter();
    window.speechSynthesis?.cancel();
    const sound=button.dataset.sound;
    const key=Array.from(sound,c=>c.codePointAt(0).toString(16)).join("-");
    const audio=new Audio(window.portableJamo?.[key] || "jamo/"+key+".mp3");
    const message=button.closest("study-letters, .hangul-demo")?.querySelector("[data-letter-status]");
    if(message) message.textContent="";
    currentAudio=audio;
    currentButton=button;
    button.classList.add("playing");
    audio.onended=()=>{if(currentAudio===audio) stopLetter();};
    audio.play().catch(()=>{
      if(currentAudio!==audio) return;
      stopLetter();
      if(message) message.textContent="소리를 불러오지 못했어요. 글자를 다시 눌러 주세요.";
    });
  }
  function demo(second=false) {
    const parts=second?[["ㄴ","니은"],["ㅏ","아"],["나","나"]]:[["ㄱ","기역"],["ㅏ","아"],["가","가"]];
    return `<div class="hangul-demo"><p>듣고 싶은 글자를 눌러요.</p>
      <div class="hangul-sounds">${parts.map(([glyph,sound],i)=>
        `${i?`<span aria-hidden="true">${i===1?"+":"="}</span>`:""}<button type="button" data-action="letterSound" data-sound="${sound}" aria-label="${glyph} · ${sound} 듣기"><b>${glyph}</b><span>${i===2?"읽기":sound}</span></button>`).join("")}</div>
      <small>AI 합성 음성</small><p role="status" data-letter-status></p></div>`;
  }
  window.hangulAudio={play:playLetter,stop:stopLetter,demo};
  class StudyLetters extends HTMLElement {
    connectedCallback() {
      this.decks=window.studyLetters[this.dataset.code];
      this.deckIndex=Number(this.dataset.deck||0);
      this.groupIndex=Number(this.dataset.group||0);
      this.showCards();
      this.onchange=event=>{
        if (event.target.matches('[name="alphabet"]')) {
          this.deckIndex=Number(event.target.value);
          this.groupIndex=0;
        } else if (event.target.matches('[name="letter-set"]')) {
          this.groupIndex=Number(event.target.value);
        } else return;
        this.showCards();
      };
      this.onclick=event=>{
        const button=event.target.closest("button");
        if (!button) return;
        if (button.hasAttribute("data-learn")) this.showCards();
        if (button.hasAttribute("data-recall")) {
          this.reverse=button.dataset.recall==="reverse";
          this.queue=shuffled(this.group.cards);
          this.remembered=new Set();
          this.misses=new Map();
          this.ask();
        }
        if (button.hasAttribute("data-pick-letter")) this.answer(button);
        if (button.hasAttribute("data-next-letter")) this.ask();
      };
    }
    get deck() {return this.decks[this.deckIndex];}
    get group() {return this.deck.groups[this.groupIndex];}
    options(items,selected) {
      return items.map((item,i)=>`<option value="${i}" ${selected===i?"selected":""}>${item.name}</option>`).join("");
    }
    showCards() {
      const locale=this.dataset.code;
      const tip=locale==="en"?"큰 글자와 작은 글자는 한 쌍이에요. 카드를 누르면 글자 이름과 낱말을 차례로 들을 수 있어요.":locale==="ja"?"같은 소리를 두 문자로 쓸 수 있어요. 카드 아래의 히라가나와 가타카나를 짝지어 보세요.":"글자를 누르면 이름만 들려요. 듣고 따라 해 보세요.";
      this.innerHTML=`<p class="letter-tip">${tip}</p><div class="letter-select"><label>문자<select name="alphabet">${this.options(this.decks,this.deckIndex)}</select></label><label>묶음<select name="letter-set">${this.options(this.deck.groups,this.groupIndex)}</select></label></div>
        <div class="letter-cards">${this.group.cards.map(card=>`<button type="button" data-action="letterSound" data-sound="${card.sound}" aria-label="${card.glyph} · ${card.reading} 듣기"><b lang="${locale}">${card.glyph}</b><span>${card.reading}</span>${locale==="ko"?"":`<small>${card.note}</small>`}</button>`).join("")}</div>
        ${locale==="ko"?'<small>AI 합성 음성</small><p role="status" data-letter-status></p>':""}
        <div class="letter-actions"><button type="button" class="button secondary" data-recall="forward">글자 보고 ${locale==="ko"?"이름":"읽기"} 맞히기</button><button type="button" class="button secondary" data-recall="reverse">${locale==="ko"?"이름":"읽기"} 보고 글자 찾기</button></div>`;
    }
    ask() {
      const card=this.queue.shift();
      if (!card) {
        this.innerHTML=`<p role="status">${this.group.name} 묶음의 ${this.group.cards.length}자를 모두 맞혔어요.</p><button type="button" class="button primary" data-finish-letters>완료하고 기록하기</button><button type="button" class="button secondary" data-learn>글자표로 돌아가기</button>`;
        this.showCorrections(this,[...this.misses.values()]);
        this.querySelector("button").focus();
        return;
      }
      this.current=card;
      const sameSet=shuffled(this.group.cards.filter(c=>c!==card));
      const remaining=shuffled(this.deck.groups.flatMap(g=>g.cards).filter(c=>c!==card && !sameSet.includes(c)));
      this.choices=shuffled([card,...[...sameSet,...remaining].slice(0,3)]);
      this.innerHTML=`<div class="letter-test"><button type="button" class="button quiet" data-learn>글자표</button>
        <p class="recall-count">기억한 글자 ${this.remembered.size} / ${this.group.cards.length}</p><progress aria-label="기억한 글자" value="${this.remembered.size}" max="${this.group.cards.length}"></progress><h3 tabindex="-1">${this.reverse?"어떤 글자일까요?":this.dataset.code==="ko"?"이 글자의 이름은?":"어떻게 읽을까요?"}</h3>
        <strong class="letter-prompt">${this.reverse?card.reading:card.glyph}</strong>
        <div class="letter-actions">${this.choices.map((c,i)=>`<button type="button" class="button secondary" data-pick-letter="${i}">${this.reverse?c.glyph:c.reading}</button>`).join("")}</div>
        <p role="status"></p><p data-letter-status aria-live="polite"></p></div>`;
      this.querySelector("h3").focus();
    }
    answer(button) {
      if (button.disabled) return;
      const card=this.current;
      const correct=this.choices[Number(button.dataset.pickLetter)]===card;
      if (correct) this.remembered.add(card);
      else {
        this.queue.push(card);
        if(!this.misses.has(card)) {
          const label=c=>this.reverse?c.glyph:c.reading;
          this.misses.set(card,{prompt:this.reverse?card.reading:card.glyph,
            letterSound:this.dataset.code==="ko"?card.sound:null,
            mine:button.textContent,answer:label(card),options:this.choices.map(label),explain:card.note});
        }
      }
      this.querySelectorAll("[data-pick-letter]").forEach(b=>b.disabled=true);
      this.querySelector('[role="status"]').textContent=(correct?"맞았어요. ":"다시 기억해 봐요. ")+card.glyph+" · "+card.reading+" · "+card.note;
      this.querySelector(".letter-test").insertAdjacentHTML("beforeend",`<div class="letter-actions"><button type="button" class="button quiet" data-action="letterSound" data-sound="${card.sound}">다시 듣기</button><button type="button" class="button primary" data-next-letter>계속</button></div>`);
      this.querySelector("[data-next-letter]").focus();
    }
  }
  customElements.define("study-letters",StudyLetters);

  // Keep this short reading lesson separate from the existing letter recall queue.
  class FoundationReading extends HTMLElement {
    connectedCallback() {
      this.locale=this.dataset.code;
      this.material=window.foundationReading?.[this.locale];
      if (!this.material) return;
      this.position=0;
      this.misses=new Map();
      const escape=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
      this.escape=escape;
      const source=window.portableAudio?.["foundation-"+this.locale] || window.foundationAudio?.[this.locale];
      const recording=this.locale==="ko"?"":`<div class="audio-block"><audio controls preload="metadata" src="${escape(source)}" aria-label="기초 글자와 낱말 발음 · elevenlabs.io" title="기초 글자와 낱말 발음 · elevenlabs.io"></audio><div class="letter-actions"><button type="button" class="button quiet" data-foundation-replay>처음부터 다시 듣기</button></div><p data-foundation-audio-status role="status"></p><details><summary>발음 원문 보기</summary><p lang="${this.locale}">${escape(this.material.transcript)}</p></details></div>`;
      this.innerHTML=`<section class="foundation-reading" aria-label="글자에서 낱말로 읽기"><h2>글자에서 낱말로</h2>${recording}<div data-foundation-panel></div></section>`;
      this.onclick=event=>{
        const button=event.target.closest("button");
        if (!button || !this.contains(button)) return;
        if (button.hasAttribute("data-foundation-replay")) {
          const audio=this.querySelector("audio");
          this.querySelector("[data-foundation-audio-status]").textContent="";
          audio.currentTime=0;
          audio.play().catch(()=>{
            this.querySelector("[data-foundation-audio-status]").textContent="재생하지 못했어요. 오디오 재생 버튼으로 다시 들어 보세요.";
          });
        }
        if (button.hasAttribute("data-foundation-try")) this.render(true);
        if (button.hasAttribute("data-foundation-pick")) this.answer(button);
        if (button.hasAttribute("data-foundation-next")) {this.position++;this.render();}
        if (button.hasAttribute("data-foundation-restart")) {this.position=0;this.misses.clear();this.render();}
      };
      this.render();
    }
    picture(lesson) {
      const picture=lesson.picture, escape=this.escape;
      if (!picture) return "";
      const visual=picture.scene==="morning" ? `<img src="morning.webp" width="920" height="613" alt="${escape(picture.alt)}">` :
        ["apple","우산"].includes(picture.tile) ? `<span class="picture-tile tile-${picture.tile}" role="img" aria-label="${escape(picture.alt)}"></span>` : "";
      return visual ? `<figure class="foundation-picture">${visual}<figcaption lang="${this.locale}">${escape(picture.label)}</figcaption></figure>` : "";
    }
    render(trying=false) {
      const panel=this.querySelector("[data-foundation-panel]");
      const lesson=this.material.lessons[this.position], escape=this.escape;
      if (!lesson) {
        panel.innerHTML='<p role="status">짧은 읽기 연습을 마쳤어요. 아래 글자표에서도 글자와 낱말을 이어 읽어 보세요.</p><button type="button" class="button secondary" data-foundation-restart>읽기 예시 다시 보기</button>';
        this.showCorrections(panel,[...this.misses.values()]);
        panel.querySelector("button").focus();
        return;
      }
      panel.innerHTML=`<p class="lesson-position">읽기 예시 ${this.position+1} / ${this.material.lessons.length}</p><h3 tabindex="-1">${escape(lesson.title)}</h3>${this.locale==="ko" && !trying?demo(this.position===1):""}<p>${escape(lesson.explain)}</p><p lang="${this.locale}"><strong>${escape(lesson.worked)}</strong></p>${trying?"":this.picture(lesson)}${trying?`<div data-foundation-question><h4>${escape(lesson.prompt)}</h4><div class="letter-actions">${lesson.choices.map((choice,index)=>`<button type="button" class="button secondary" data-foundation-pick="${index}">${escape(choice)}</button>`).join("")}</div><p data-foundation-feedback role="status"></p><div data-foundation-followup></div></div>`:'<button type="button" class="button primary" data-foundation-try>읽어 보고 연습하기</button>'}`;
      if (trying) panel.querySelector("[data-foundation-pick]").focus();
      else if (this.position) panel.querySelector("h3").focus();
    }
    answer(button) {
      if (button.disabled) return;
      const lesson=this.material.lessons[this.position];
      const correct=Number(button.dataset.foundationPick)===lesson.answer;
      if(!correct && !this.misses.has(lesson)) this.misses.set(lesson,{
        prompt:lesson.prompt,mine:button.textContent,answer:lesson.choices[lesson.answer],
        options:lesson.choices,explain:lesson.feedback
      });
      this.querySelectorAll("[data-foundation-pick]").forEach(item=>item.disabled=true);
      this.querySelector("[data-foundation-feedback]").textContent=(correct?"맞았어요. ":"예시를 한 번 더 살펴보세요. ")+lesson.feedback;
      const followup=this.querySelector("[data-foundation-followup]");
      followup.innerHTML=this.picture(lesson)+(correct?`<button type="button" class="button primary" data-foundation-next>${this.position+1===this.material.lessons.length?"읽기 연습 마치기":"다음 예시 배우기"}</button>`:'<button type="button" class="button secondary" data-foundation-try>다시 고르기</button>');
      followup.querySelector("button").focus();
    }
  }
  customElements.define("foundation-reading",FoundationReading);

  const pictures = new Map(Object.entries(window.MalssiYoungWords).map(([term,material])=>[term,material.description]));
  class PictureWords extends HTMLElement {
    connectedCallback() {
      this.words = window.MALSSI_WORDS.filter(word => word.lang === "ko" && word.level === 0 && pictures.has(word.term));
      const ordered = this.dataset.order.split(",");
      this.round = this.words.slice().sort((a,b) => ordered.indexOf(a.id) - ordered.indexOf(b.id)).slice(0,3);
      this.index = 0;
      this.targets = this.round;
      this.missed = new Set();
      this.finished = false;
      this.draw();
      this.onclick = event => {
        const choice = event.target.closest("[data-picture-choice]");
        if (choice) {
          // This component owns ID-valued choices. The separate picture-card
          // screen delegates numeric choices at the app root.
          event.stopPropagation();
          this.choose(choice);
          return;
        }
        if (event.target.closest("[data-picture-redo]")) {
          this.targets = [...this.missed];
          this.missed.clear();
          this.index = 0;
          this.finished = false;
          this.draw();
          this.querySelector("[data-picture-sound]").focus();
          return;
        }
        if (event.target.closest("[data-picture-next]")) {
          this.index++;
          this.draw();
          this.querySelector("[data-picture-sound]").focus();
        }
      };
    }
    draw() {
      const word = this.targets[this.index];
      const others = shuffled(this.words.filter(w => w !== word)).slice(0,2);
      this.innerHTML = `<h2>${this.targets===this.round?"듣고 그림 찾기":"헷갈린 그림 다시 찾기"}</h2><p>소리를 듣고 그림을 콕 눌러요. <small>${this.index + 1} / ${this.targets.length}</small></p>
        <button class="button primary picture-listen" type="button" data-picture-sound><span aria-hidden="true">🔊</span> 낱말 듣기</button>
        <div class="picture-options">${shuffled([word,...others]).map(w => `<button type="button" data-picture-choice="${w.id}" aria-label="${pictures.get(w.term)} 고르기"><span class="picture-tile tile-${w.term}" role="img" aria-label="${pictures.get(w.term)}"></span></button>`).join("")}</div>
        <p role="status"></p><div class="picture-next"></div><details><summary>글자로 보기</summary><p>${word.term}</p></details>`;
      this.querySelector("[data-picture-sound]").onclick = () => {
        const status = this.querySelector('[role="status"]');
        const fallback = () => {status.textContent = "소리를 들을 수 없으면 ‘글자로 보기’를 열어 주세요.";};
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return fallback();
        const speech = new SpeechSynthesisUtterance(word.term);
        speech.lang = "ko-KR";
        speech.rate = 0.85;
        speech.onerror = e => {if (!["canceled","interrupted"].includes(e.error)) fallback();};
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(speech);
      };
    }
    choose(choice) {
      const word = this.targets[this.index], status = this.querySelector('[role="status"]');
      if (choice.dataset.pictureChoice !== word.id) {
        this.missed.add(word);
        choice.disabled = true;
        status.textContent = "다른 그림을 골라 봐요.";
        return;
      }
      this.querySelectorAll("[data-picture-choice]").forEach(b => {b.disabled = true;});
      choice.dataset.found = "true";
      status.textContent = word.example;
      this.finished = this.index === this.targets.length - 1;
      this.querySelector(".picture-next").innerHTML = this.finished
        ? '<button type="button" class="button primary" data-action="finishPictures">단어장에 담고 마치기 <span aria-hidden="true">✓</span></button>'
        : '<button type="button" class="button primary" data-picture-next>다음 낱말 <span aria-hidden="true">→</span></button>';
      if(this.finished && this.missed.size) {
        this.querySelector(".picture-next").insertAdjacentHTML("afterbegin",
          `<button type="button" class="button secondary" data-picture-redo>
          ${[...this.missed].map(w=>`<span class="picture-tile tile-${w.term}" role="img" aria-label="${w.term}"></span>`).join("")}
          이 그림만 다시 찾기</button>`);
      }
      this.querySelector(".picture-next button").focus();
    }
  }
  customElements.define("picture-words",PictureWords);
})();
