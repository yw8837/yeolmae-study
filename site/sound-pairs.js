// Short pronunciation drills with a contrast, a physical cue and an audible example.
// All English transcriptions use the same broad US conventions as the notebook.
(() => {
  "use strict";
  const inventory=[
    ["ship","배","ʃɪp"],["sheep","양","ʃip"],["pen","펜","pɛn"],["pan","프라이팬","pæn"],
    ["right","오른쪽","ɹaɪt"],["light","빛","laɪt"],["fan","선풍기","fæn"],["van","승합차","væn"],
    ["full","가득 찬","fʊl"],["fool","바보","ful"],["thin","얇은","θɪn"],["tin","깡통","tɪn"],
    ["cap","모자","kæp"],["cup","컵","kʌp"],["chip","감자칩","tʃɪp"],["sip","한 모금","sɪp"],
    ["cheap","값싼","tʃip"],["jeep","지프차","dʒip"],["day","낮","deɪ"],["they","그들","ðeɪ"],
    ["boat","배","boʊt"],["bout","한 차례","baʊt"],["vote","투표","voʊt"],["west","서쪽","wɛst"],
    ["vest","조끼","vɛst"],["line","줄","laɪn"],["nine","아홉","naɪn"],["prize","상","pɹaɪz"],
    ["price","가격","pɹaɪs"],["pin","핀","pɪn"],["bin","통","bɪn"],["sum","합계","sʌm"],
    ["sung","노래한","sʌŋ"],["sick","아픈","sɪk"],["thick","두꺼운","θɪk"],
    ["desk","책상","dɛsk"],["disk","원반","dɪsk"],["bite","한 입 베어 물다","baɪt"],["bait","미끼","beɪt"],
    ["ball","공","bɔl"],["bowl","그릇","boʊl"],["teacher","선생님","ˈtitʃɚ"],["alone","혼자","əˈloʊn"],
    ["measure","재다","ˈmɛʒɚ"],["coin","동전","kɔɪn"],["yellow","노란색","ˈjɛloʊ"],
    ["word","단어","wɝd"],["hot","뜨거운","hɑt"],["knee","무릎","ni"],["tea","차","ti"],["goat","염소","ɡoʊt"],
    ["lock","잠그다","lɑk"],["rock","바위","ɹɑk"],["sit","앉다","sɪt"],["seat","좌석","sit"],
    ["bell","종","bɛl"],["well","우물","wɛl"],["bus","버스","bʌs"],["buzz","윙윙거리다","bʌz"],
    ["late","늦은","leɪt"],["rate","비율","ɹeɪt"],["tail","꼬리","teɪl"],["tell","말하다","tɛl"],
    ["toy","장난감","tɔɪ"],["tie","넥타이","taɪ"],["hog","돼지","hɑɡ"],
    ["hug","안다","hʌɡ"],["hit","치다","hɪt"],["heat","열기","hit"],["night","밤","naɪt"],
    ["note","메모","noʊt"],
    ["moon","달","mun"],["noon","정오","nun"],["seed","씨앗","sid"],["feed","먹이를 주다","fid"],
    ["sin","죄","sɪn"],["sing","노래하다","sɪŋ"],["sheet","종이 한 장","ʃit"]
  ];
  const words=Object.freeze(Object.fromEntries(inventory.map(([term,meaning,ipa])=>[term,{lang:"en",term,meaning,ipa}])));
  // Use only minimal pairs. Avoid giving away a seven-day notebook target.
  const groups=[
    ["ship","sheep"],["pen","pan"],["right","light"],["fan","van"],["full","fool"],
    ["thin","tin"],["cap","cup"],["ship","chip"],["sip","ship"],["cheap","jeep"],
    ["day","they"],["boat","bout"],["vote","boat"],["west","vest"],["line","nine"],
    ["prize","price"],["pin","bin"],["sum","sung"],["thick","sick"],["desk","disk"],
    ["bite","bait"],["ball","bowl"],["lock","rock"],["sit","seat"],["bell","well"],
    ["bus","buzz"],["late","rate"],["tail","tell"],["toy","tie"],["hog","hug"],
    ["hit","heat"],["night","note"],["moon","noon"],["seed","feed"],
    ["sin","sing"],["seat","sheet"],["knee","tea"]
  ];
  // A vowel stays together even when the phonetic symbol uses two letters.
  const pieces=ipa=>ipa.match(/tʃ|dʒ|aɪ|aʊ|ɔɪ|eɪ|oʊ|[^ˈˌ ]/gu) || [];
  const pairs=groups.map(group=>{
    const [first,second]=group.map(term=>pieces(words[term].ipa));
    const pos=first.findIndex((symbol,i)=>second[i]!==symbol);
    return {terms:group,pos,sounds:[first[pos],second[pos]]};
  });
  const vowels="i ɪ ɛ æ ɑ ɔ ʊ u ʌ ə ɚ ɝ oʊ eɪ aʊ aɪ ɔɪ".split(" ");
  const cues={
    "ɪ":["ship","혀 앞쪽과 입술의 힘을 조금 풀어요. /i/보다 입을 조금 더 벌려요."],
    "i":["sheep","혀 앞쪽을 입천장 가까이 올리고 입술을 양옆으로 살짝 당겨요."],
    "ɛ":["pen","턱을 조금 내리고 혀 앞쪽을 입안의 중간 높이에 둬요."],
    "æ":["pan","/ɛ/보다 턱을 더 내리고 혀 앞쪽을 낮춰요."],
    "ɑ":["hot","턱을 내리고 혀를 낮게 뒤쪽에 둬요. 입술은 둥글게 오므리지 않아요."],
    "ɔ":["ball","입을 벌리고 입술을 살짝 둥글게 해요. 지역에 따라 /ɑ/와 비슷하게 들려요."],
    "ʊ":["full","입술을 살짝 둥글게 하고 혀에 힘을 빼요. /u/보다 입이 조금 더 열려요."],
    "u":["fool","혀를 높이 두고 입술을 둥글게 모아요."],
    "ʌ":["cup","입술에 힘을 빼고 턱을 살짝 내려요. 입안 가운데에서 또렷하게 소리 내요."],
    "ə":["alone","혀와 입술에 힘을 빼고 짧고 약하게 소리 내요."],
    "ɚ":["teacher","혀를 입천장에 붙이지 않고 살짝 모아요. 끝에 힘을 빼고 가볍게 읽어요."],
    "ɝ":["word","혀를 입천장에 붙이지 않고 안쪽으로 살짝 당겨 힘을 주어 읽어요."],
    "eɪ":["day","입을 조금 벌리고 시작해요. 혀 앞쪽을 올리면서 입을 좁혀요."],
    "aɪ":["right","입을 크게 벌렸다가 혀 앞쪽을 올리며 한 번에 입을 좁혀요."],
    "aʊ":["bout","입을 크게 열고 시작해서 입술을 둥글게 모으며 끝내요."],
    "ɔɪ":["coin","입술을 둥글게 했다가 풀면서 혀 앞쪽을 위로 올려요."],
    "oʊ":["boat","둥근 입술을 조금씩 더 오므려요. 중간에 끊지 않아요."],
    "p":["pin","두 입술을 다물어 숨을 막았다가 열어요. 목을 울리지 않아요."],
    "b":["bin","두 입술을 다물었다가 목을 울리며 열어요."],
    "t":["tin","혀끝을 윗니 바로 뒤 잇몸에 댔다 떼요. 목을 울리지 않아요."],
    "d":["day","혀끝을 윗니 바로 뒤 잇몸에 댔다가 목을 울리며 떼요."],
    "k":["lock","혀 뒤쪽을 입천장 뒤쪽에 붙였다 떼요. 목을 울리지 않아요."],
    "ɡ":["goat","혀 뒤쪽으로 공기를 막았다가 목을 울리며 열어요."],
    "f":["fan","윗니가 아랫입술 안쪽에 살짝 닿게 하고 바람만 내보내요."],
    "v":["van","윗니를 아랫입술 안쪽에 살짝 대요. 바람을 내보내면서 목도 울려요."],
    "θ":["thin","혀끝을 윗니 끝에 살짝 대고 그 사이로 바람을 내보내요."],
    "ð":["they","혀끝을 윗니 끝에 살짝 대요. 바람을 내보내며 목도 울려요."],
    "s":["sip","혀끝을 윗잇몸 가까이 두고 좁은 틈으로 바람을 내보내요."],
    "z":["buzz","/s/처럼 바람을 내보내면서 목도 울려요."],
    "ʃ":["ship","/s/보다 혀를 뒤로 조금 당기고 입술을 둥글게 해서 바람을 내보내요."],
    "ʒ":["measure","/ʃ/처럼 혀를 뒤로 조금 당기고 목을 울려요."],
    "h":["hot","입안을 막지 않고 다음 모음의 입 모양으로 숨을 가볍게 내쉬어요."],
    "tʃ":["chip","혀로 공기를 잠깐 막은 뒤 /ʃ/ 소리를 이어 내요."],
    "dʒ":["jeep","혀로 공기를 잠깐 막은 뒤 목을 울리며 /ʒ/ 소리를 이어 내요."],
    "m":["moon","입술을 다문 채 코로 소리를 내요."],
    "n":["noon","혀끝을 윗니 뒤 잇몸에 대고 코로 소리를 내요."],
    "ŋ":["sing","혀 뒤쪽을 입천장 뒤에 댄 채 코로 소리를 내요. 마지막에 /ɡ/를 덧붙이지 않아요."],
    "l":["light","혀끝이 윗니 바로 뒤 잇몸에 닿게 하고 공기를 혀 옆으로 흘려요."],
    "ɹ":["right","혀끝이 윗잇몸에 닿지 않게 해요. 혀를 입안으로 조금 당겨요."],
    "w":["well","입술을 둥글게 내밀었다가 다음 모음으로 빠르게 이어요."],
    "j":["yellow","혀 앞쪽을 높이 올렸다가 다음 모음으로 빠르게 이어요."]
  };
  function focusIndex(ipa){
    const head=ipa.split("ˈ");
    const offset=head.length>1?pieces(head[0]).length:0;
    const pos=pieces(ipa).findIndex((x,i)=>i>=offset && vowels.includes(x));
    return Math.max(0,pos);
  }
  const sample=s=>pairs.find(p=>p.sounds.includes(s));
  const mix=list=>{
    const a=list.slice();
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  };
  // The same selection rules apply to English sounds and Japanese rhythm.
  function game(lang,slot,words,pairs){
    // A three-question set contains three different contrasts; an optional replay
    // holds on to missed pairs only. Never count a revealed cue as listening.
    function deal(first,skip=[]){
      const recent=new Set(skip.flatMap(p=>p.terms));
      const available=mix(pairs.filter(p=>p!==first && p.terms.every(t=>!recent.has(t))));
      const chosen=first?[first]:[];
      const overlap=p=>chosen.some(c=>c.terms.some(t=>p.terms.includes(t)) ||
        c.sounds.every(s=>p.sounds.includes(s)));
      for(const p of available){
        if(!overlap(p))chosen.push(p);
        if(chosen.length===3)break;
      }
      return chosen;
    }
    // The lobby keeps the first completed listening set per language and local day.
    // Pair names stay stable if we reorder the pool.
    const pairId=p=>p.terms.join("/");
    const byId=new Map(pairs.map(p=>[pairId(p),p]));
    function validSet(value){
      const a=value?.checks;
      return typeof value?.day==="string" && Array.isArray(a) && a.length===3 &&
        a.every(v=>Array.isArray(v) && v.length===2 && byId.has(v[0]) &&
          ["hit","miss","shown"].includes(v[1])) &&
        new Set(a.map(([id])=>id)).size===3 && a.some(v=>v[1]!=="shown");
    }
    function daily(record,day){
      const old=validSet(record)?record.checks:[];
      const skip=old.map(([id])=>byId.get(id));
      const done=old.length>0 && record.day===day;
      // A single missed contrast comes back on the next visit. Two slots
      // always remain for new contrasts.
      const due=!done && (old.find(([,mark])=>mark==="miss") || old.find(([,mark])=>mark==="shown"));
      const reserved=new Set(skip.flatMap(p=>p.terms));
      const available=pairs.filter(p=>p.terms.every(t=>!reserved.has(t)));
      const first=due?byId.get(due[0]):available[Math.abs(Math.floor(Date.parse(day)/86400000))%available.length];
      const text=done?"오늘 "+old.filter(([,mark])=>mark==="hit").length+"개 맞힘 · 한 판 더":
        due?"헷갈린 소리부터":first.terms.join(" · ");
      return {first,day,done,text,skip,review:!!due};
    }
    function summary(day,answers){
      const checks=answers.map(a=>[pairId(a.pair),a.heard?a.win?"hit":"miss":"shown"]);
      return {day,checks};
    }
    return Object.freeze({lang,slot,words,pairs,deal,validSet,daily,summary});
  }
  // Show the two spellings before the answer. Reveal mora counts and the
  // listening cue only after the learner picks. Each round mixes three types.
  const rhythm=[
    ["a","おばさん","아주머니","おばあさん","할머니","할머니를 말할 땐 ば의 ‘아’ 소리를 한 박 더 끌어요."],
    ["q","さか","언덕","さっか","작가","작가는 さ 뒤에 한 박 멈췄다가 か를 내요."],
    ["y","びょういん","병원","びよういん","미용실","병원은 びょ를 한 박에, 미용실은 び와 よ를 두 박에 읽어요."],
    ["n","はこ","상자","はんこ","도장","도장은 は 뒤에 코를 울려 ん 한 박을 더해요."],
    ["a","ゆき","눈","ゆうき","용기","용기를 뜻할 땐 ゆ의 끝소리를 한 박 더 이어요."],
    ["q","おと","소리","おっと","남편","남편을 뜻할 땐 お 뒤에서 한 박 멈추고 と를 내요."],
    ["y","じゅう","열, 10","じゆう","자유","숫자 10은 じゅ로 붙여 읽고, 자유는 じ와 ゆ를 따로 읽어요."],
    ["n","かじ","화재","かんじ","한자","한자는 じ로 넘어가기 전에 ん으로 한 박을 채워요."],
    ["a","おじさん","아저씨","おじいさん","할아버지","할아버지를 말할 땐 じ의 ‘이’ 소리를 한 박 더 끌어요."],
    ["q","いた","있었어","いった","갔어","갔다고 할 땐 い 다음에 한 박 멈췄다가 た를 내요."],
    ["y","きゃく","손님","きやく","규약","손님은 きゃ를 한 박에, 규약은 き와 や를 두 박에 읽어요."],
    ["n","みな","모두","みんな","다들","みんな는 な 앞에서 코의 울림을 한 박 더 유지해요."],
    ["a","とり","새","とおり","거리","거리를 말할 때는 と의 ‘오’ 소리를 한 박 더 길게 내요."],
    ["q","かこ","과거","かっこ","괄호","괄호는 か 뒤에서 한 박 멈춘 다음 こ를 내요."],
    ["y","きょう","오늘","きよう","손재주가 좋다","오늘은 きょ를 붙여 읽고, 손재주는 き와 よ를 나눠 읽어요."],
    ["n","こぶ","혹","こんぶ","다시마","다시마는 ぶ 앞에서 입술을 모으고 ん을 한 박 울려요."],
    ["a","いえ","집","いいえ","아니요","아니라고 할 때는 처음 ‘이’ 소리를 두 박으로 길게 내요."],
    ["q","はた","깃발","はった","붙였어","붙였다는 말은 は 다음에 한 박 멈췄다가 た를 내요."],
    ["y","ひゃく","백, 100","ひやく","도약","숫자 100은 ひゃ로 붙여 읽고, 도약은 ひ와 や를 따로 읽어요."],
    ["n","いたい","아프다","いんたい","은퇴","은퇴는 い 뒤에 ん 한 박을 더한 다음 たい로 이어요."],
    ["a","くき","줄기","くうき","공기","공기를 말할 때는 く의 끝소리를 한 박 더 길게 내요."],
    ["q","まち","마을","マッチ","성냥","성냥은 マ와 チ 사이에서 한 박 멈춰요."],
    ["y","きゅう","아홉, 9","きゆう","기우, 괜한 걱정","아홉은 きゅ를 붙여 읽고, 걱정을 뜻할 땐 き와 ゆ를 나눠 읽어요."],
    ["n","しこう","생각","しんこう","진행","진행을 뜻할 땐 し를 내고 ん 한 박을 더해요."]
  ];
  const names={a:"장음",q:"촉음",y:"요음",n:"ん 한 박"};
  // These readings use the exact same F1 take as the graded cards.
  const existing={
    "さか":"core-ja1-254","さっか":"core-ja2-137","びょういん":"core-ja0-177",
    "じゆう":"core-ja1-351","かんじ":"core-ja0-400","しんこう":"core-ja4-381"
  };
  const kanaWords={};
  const kanaPairs=rhythm.map(([kind,left,lMeaning,right,rMeaning,tip],i)=>{
    const terms=[left,right];
    terms.forEach((term,j)=>{
      const key=String(i*2+j).padStart(2,"0");
      const beats=term.match(/.[ゃゅょャュョ]?/gu);
      kanaWords[term]={term,lang:"ja",key,clip:existing[term] || "kana-"+key,meaning:j?rMeaning:lMeaning,beats};
    });
    return {terms,sounds:[kind],label:names[kind],tip};
  });
  const en=game("en","soundDay",words,pairs);
  const ja=game("ja","kanaSoundDay",Object.freeze(kanaWords),kanaPairs);
  function forLanguage(lang){
    return lang==="en"?en:lang==="ja"?ja:null;
  }
  window.SoundPairs=Object.freeze({...en,pieces,cues,focusIndex,sample,mix,forLanguage});
})();
