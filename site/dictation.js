/* Transcript comparison is a local listening aid and does not grade a lesson. */
(() => {
  function units(value, japanese) {
    const clean = value.normalize("NFKC").toLowerCase().replace(/[’‘']/gu,"");
    return japanese ? Array.from(clean.replace(/[^\p{L}\p{N}]/gu,"")) :
      clean.match(/[\p{L}\p{N}]+/gu) || [];
  }
  function compare(reference, attempt, japanese) {
    const target = units(reference,japanese);
    const heard = units(attempt,japanese);
    // Longest common subsequence preserves order even when a word occurs twice.
    let row = new Uint16Array(heard.length+1);
    for (const unit of target) {
      let diagonal = 0;
      for (let i=1;i<=heard.length;i++) {
        const previous=row[i];
        row[i]=unit===heard[i-1]?diagonal+1:Math.max(row[i-1],previous);
        diagonal=previous;
      }
    }
    return {matched:row[heard.length], total:target.length, exact:target.length===heard.length && row[heard.length]===target.length};
  }
  window.MalssiDictation = {compare};
  if (!window.customElements) return;
  class Dictation extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      this.innerHTML = '<details class="dictation"><summary>받아쓰기</summary><label>들리는 대로 써 보세요<textarea rows="2" maxlength="3000" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></label><button type="button" class="button secondary" disabled>원문과 대조</button><div aria-live="polite"></div></details>';
      const field=this.querySelector("textarea"), button=this.querySelector("button"), feedback=this.querySelector("[aria-live]");
      field.lang=this.dataset.locale;
      field.oninput=()=>{button.disabled=!field.value.trim();feedback.replaceChildren();};
      button.onclick=()=>{
        const japanese=this.dataset.locale.startsWith("ja");
        const result=compare(this.dataset.transcript,field.value,japanese);
        const status=document.createElement("p");
        status.textContent=result.exact?"원문과 일치해요.":`순서가 맞은 ${japanese?"글자":"단어"} ${result.matched}/${result.total} · 원문과 비교해 보세요.`;
        const original=document.createElement("p");
        original.lang=this.dataset.locale; original.textContent=this.dataset.transcript;
        feedback.replaceChildren(status,original);
      };
    }
  }
  customElements.define("malssi-dictation",Dictation);
})();
