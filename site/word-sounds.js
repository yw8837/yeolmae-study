// The dictionary, grades and device voice remain independent of the recordings.
(() => {
  "use strict";
  const languages={en:"en-US",ja:"ja-JP",ko:"ko-KR"};
  let links;
  function index(){
    if(links)return links;
    links=new Map();
    for(const [band,rows] of Object.entries(window.StudyCourseSounds || {})){
      const lang=band.slice(0,2);
      rows.forEach((row,i)=>{
        if(!row)return;
        const [text,ipa]=lang==="en"?row:[row];
        links.set(lang+"|"+text,{id:"core-"+band+"-"+String(i).padStart(3,"0"),ipa});
      });
    }
    return links;
  }
  const notebook=new Map();
  for(const entry of window.MALSSI_WORDS){
    if(!window.WordRound.entry(entry.id))continue;
    notebook.set(entry.lang+"|"+(entry.reading || entry.term),entry);
  }
  const file=id=>window.portableWordSounds?.[id] || new URL("voices/"+id+".mp3",location.href).href;
  const own=(o,key)=>Object.prototype.hasOwnProperty.call(o,key);
  // Only an exact, authored reading may select a file. Check meaning-specific
  // IPA before reusing the notebook sound for a course homograph.
  function clip(text,lang,contrast=false,alternate=false,ipa){
    if(typeof text!=="string" || !own(languages,lang))return null;
    if(contrast && lang==="ja"){
      const {words}=window.SoundPairs.forLanguage("ja");
      if(own(words,text))return file(alternate?"echo-"+words[text].key:words[text].clip);
    }
    const key=lang+"|"+text, entry=notebook.get(key);
    if(entry && (!ipa || window.Spelling?.pronunciation(entry.term,entry.meaning)===ipa))return file(entry.id);
    if(lang==="en" && own(window.SoundPairs.words,text)){
      const sample=window.SoundPairs.words[text];
      if(!ipa || sample.ipa===ipa){
        const second=contrast && alternate && window.SoundPairs.pairs.some(p=>p.terms.includes(text));
        return file((second?"contrast-":"pair-")+text);
      }
    }
    const row=index().get(key);
    if(row && (!ipa || row.ipa===ipa))return file(row.id);
    if(lang==="ja"){
      const bank=window.StudyReadingSounds;
      if(bank && own(bank,text))return file(bank[text]);
      if(text==="し" || text==="く")return window.hangulAudio?.clipFor?.(text,lang) || null;
    }
    if(lang==="en" && (!ipa || window.Spelling?.pronunciation(text)===ipa)){
      return window.hangulAudio?.clipFor?.(text,lang) || null;
    }
    return null;
  }
  let playing=null;
  function stop(){
    if(!playing)return;
    clearTimeout(playing.timer);
    playing=null;
    window.hangulAudio?.stop();
    window.speechSynthesis?.cancel();
  }
  function play(actions,entry,options={}){
    const {lang}=entry, text=entry.reading || entry.term;
    if(!text || !languages[lang])return;
    if(options.button && playing?.button===options.button && options.button.hasAttribute("aria-busy"))return;
    stop();
    const job=playing={button:options.button};
    const started=()=>{
      if(job!==playing)return;
      clearTimeout(job.timer);
      options.started?.();
    };
    const ended=()=>{
      if(job!==playing)return;
      clearTimeout(job.timer);
      playing=null;
      options.ended?.();
    };
    const failed=()=>{
      if(job!==playing)return;
      stop();
      if(options.failed)return options.failed();
      const note=document.querySelector("dialog[open] [data-voice-status]") ||
        document.querySelector("[data-voice-status]") || document.querySelector(".notice");
      if(note)note.textContent="소리가 안 나면 기기의 음성 언어와 미디어 음량을 확인해 주세요.";
    };
    function device(){
      if(job!==playing)return;
      // Some Android speech engines accept a request but never emit any event.
      job.timer=setTimeout(failed,6500);
      actions.speak(text,languages[lang],options.slow ? .65 : .84,false,ended,failed,started);
    }
    const ipa=lang==="en" ? entry.ipa || window.Spelling?.pronunciation(entry.term,entry.meaning) : undefined;
    const src=options.source || clip(text,lang,options.contrast,options.alternate,ipa);
    if(!src || !window.hangulAudio?.play(options.button || null,lang,text,{clip:src,rate:options.slow ? .76 : 1,started,ended,failed:device}))device();
  }
  // A sentence can contain a kanji with several readings. Resolve the exact
  // reviewed sentence for both the file and its device-speech fallback.
  function example(actions,text,button) {
    const clips=window.StudyReadingScenes?.clips;
    if(!clips || typeof text!=="string" || !own(clips,text))return false;
    const [id,reading]=clips[text];
    play(actions,{lang:"ja",term:text,reading},{source:file(id),button});
    return true;
  }
  // Wait for actual playback completion. Starting a different sound or
  // closing the dialog also cancels the gap between the two examples.
  function compare(actions,entries,options={}){
    function next(i){
      play(actions,entries[i],{...options,contrast:true,started:()=>options.started?.(i),ended(){
        if(i+1===entries.length)return options.ended?.();
        const job=playing={};
        job.timer=setTimeout(()=>{if(job===playing)next(i+1);},345);
      }});
    }
    if(entries.length)next(0);
  }
  // A game inherits the exact same headword, including its reading and
  // sense-specific IPA. The children's syllable player has its own clips.
  function exercise(speak,entry,lang,optional=false){
    if(!entry)return;
    if(entry.band==="ko0"){
      stop();
      return speak(entry.term,languages[lang],undefined,optional);
    }
    play({speak},{...entry,lang},optional?{failed:()=>{}}:{});
  }
  window.WordSounds=Object.freeze({play,clip,stop,compare,exercise,example});
})();
