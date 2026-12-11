(() => {
  const words = "apple bag cat dog egg fish goat hat ink jam kite lamp map net ox pen queen red sun ten up van web box yes zip".split(" ");
  const meanings = "사과 가방 고양이 개 달걀 물고기 염소 모자 잉크 잼 연 등 지도 그물 소 펜 여왕 빨강 해 열 위 승합차 거미줄 상자 네 지퍼".split(" ");
  const names = "에이 비 시 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 아르 에스 티 유 브이 더블유 엑스 와이 지(미국식)".split(" ");
  names[6]="지 /dʒiː/";
  names[25]="지 /ziː/ (미국식)";
  const sounds="/æ/ /b/ /k/ /d/ /ɛ/ /f/ /ɡ/ /h/ /ɪ/ /dʒ/ /k/ /l/ /m/ /n/ /ɑ/ /p/ /kw/ /ɹ/ /s/ /t/ /ʌ/ /v/ /w/ /ks/ /j/ /z/".split(" ");
  const groups = [];
  for (let i=0;i<26;i+=5) {
    const cards=words.slice(i,i+5).map((word,j)=>{
      const n=i+j, upper=String.fromCharCode(65+n);
      return {glyph:upper+" "+upper.toLowerCase(),reading:names[n],sound:upper+". "+word,note:word+" · "+meanings[n]+" · "+sounds[n]};
    });
    groups.push({name:cards[0].glyph[0]+" ~ "+cards.at(-1).glyph[0],cards});
  }
  window.studyLetters.en=[{name:"알파벳",groups}];
  window.foundationExamples={
    ko:{title:"글자가 되는 소리",glyph:"가",detail:"ㄱ + ㅏ",example:"ㄱ에 모음 ㅏ를 붙이면 ‘가’예요. ‘가방’의 첫 글자를 읽어 보세요.",sound:"가. 가방."},
    en:{title:"알파벳과 첫 단어",glyph:"Aa",detail:"apple",example:"A의 이름은 ‘에이’예요. apple에서는 짧은 /æ/ 소리가 나요. 두 소리를 차례로 들어 보세요.",sound:"A. Apple."},
    ja:{title:"히라가나부터 한 글자씩",glyph:"あ",detail:"あさ · 아침",example:"あ는 한 박으로 ‘아’에 가깝게 읽어요. あ와 さ를 이어 읽으면 ‘아침’이라는 뜻의 あさ예요.",sound:"あ。あさ。"}
  };
  window.foundationAudio={ko:"audio/foundation-ko.mp3",en:"audio/foundation-en.mp3",ja:"audio/foundation-ja.mp3"};
  window.foundationReading={
    ko:{transcript:"기역. 아. 가. 가방. 가수. 나. 나비.",lessons:[
      {title:"자음과 모음이 한 글자로",explain:"ㄱ의 이름은 ‘기역’, ㅏ의 이름은 ‘아’예요. 자음 ㄱ과 모음 ㅏ를 한 칸에 모으면 ‘가’로 읽어요.",worked:"ㄱ + ㅏ → 가 → 가방의 첫 글자 ‘가’",prompt:"‘가수’의 첫 글자도 같은 방법으로 읽어 보세요. 무엇일까요?",choices:["가","기역","아"],answer:0,feedback:"가수는 ‘가 · 수’로 읽어요. ㄱ과 ㅏ를 모은 첫 글자는 ‘가’예요."},
      {title:"자음을 바꾸어 읽기",explain:"모음 ㅏ를 그대로 두고 자음만 ㄴ으로 바꾸면 ‘나’가 돼요. 글자 이름을 따로 읽지 않고 한 소리로 이어 읽어요.",worked:"ㄴ + ㅏ → 나",prompt:"‘나비’에서 ㄴ과 ㅏ가 모인 첫 글자는 무엇일까요?",choices:["가","나","ㄴ"],answer:1,feedback:"나비는 ‘나 · 비’예요. ㄴ + ㅏ를 한 글자 ‘나’로 읽었어요."}
    ]},
    en:{transcript:"A. Apple. Ant. G. Goat. Z. Zebra.",lessons:[
      {title:"A의 이름과 낱말 속 소리",explain:"A의 이름은 /eɪ/ ‘에이’예요. apple에서는 이름과 다른 짧은 /æ/ 소리가 나요. ant(개미)의 a도 같은 /æ/로 시작해요. 영어 글자는 낱말에 따라 소리가 달라질 수 있어요.",worked:"A → 이름 /eɪ/ · apple → 첫소리 /æ/",prompt:"ant의 a를 읽을 때 첫소리는 무엇일까요?",choices:["/eɪ/ (글자 이름)","/æ/ (apple의 첫소리)","/z/"],answer:1,feedback:"ant는 apple처럼 /æ/로 시작해요. 글자 이름 ‘에이’를 그대로 붙여 읽지 않아요."},
      {title:"G와 Z의 이름 구별하기",explain:"미국 영어에서 G의 이름은 /dʒiː/, Z의 이름은 /ziː/예요. 한국어로 둘 다 ‘지’라 적기도 하지만 첫소리는 달라요. G는 /dʒ/로 시작하고 Z는 /z/로 시작해요.",worked:"G → /dʒiː/ · Z → /ziː/",prompt:"이름이 /ziː/인 글자를 골라 보세요.",choices:["G","Z","A"],answer:1,feedback:"Z의 미국식 이름은 /ziː/예요. G /dʒiː/와 첫소리를 구별해 들어 보세요."},
      {title:"이름에서 낱말 읽기로",explain:"G의 이름은 /dʒiː/지만 goat(염소)의 첫소리는 /ɡ/예요. Z의 이름 /ziː/에서 첫소리 /z/는 zebra(얼룩말)에서도 들려요.",worked:"G → goat /ɡ/ · Z → zebra /z/",prompt:"zebra의 z는 어떤 소리로 시작할까요?",choices:["/ɡ/ (goat)","/eɪ/ (A의 이름)","/z/"],answer:2,feedback:"zebra는 /z/로 시작해요. 글자 이름 전체 /ziː/와 낱말의 첫소리 /z/를 구별했어요."}
    ]},
    ja:{transcript:"あ。さ。あさ。あめ。かさ。",lessons:[
      {title:"한 글자씩 같은 길이로",explain:"あ는 ‘아’, さ는 ‘사’에 가까워요. 여기서는 한 글자에 한 박(모라)씩, あ · さ를 비슷한 길이로 읽어요. あさ는 ‘아침’이에요.",worked:"あ (1박) + さ (1박) → あさ (2박)",prompt:"あさ의 첫 글자 あ는 어떻게 읽을까요?",choices:["사","아","아사"],answer:1,feedback:"あ는 한 박의 ‘아’예요. あさ 전체는 あ · さ, 두 박으로 읽어요."},
      {title:"새 낱말에도 같은 박자",explain:"め는 ‘메’, か는 ‘카’에 가까워요. あめ(비)는 あ · め, かさ(우산)는 か · さ로 읽어요. 이 낱말에서도 글자마다 한 박씩이에요.",worked:"あめ → あ · め (2박) · かさ → か · さ (2박)",prompt:"かさ를 글자마다 한 박씩 읽으면 모두 몇 박일까요?",choices:["1박","2박","3박"],answer:1,feedback:"か · さ이므로 2박이에요. 첫 글자만 길게 늘이지 않고 두 박을 고르게 읽어 보세요."}
    ]}
  };
  // Pictures belong to the worked explanation, not the subsequent recall choices.
  window.foundationReading.en.lessons[0].picture={tile:"apple",alt:"빨간 사과 한 개",label:"apple · 사과"};
  window.foundationReading.ja.lessons[0].picture={scene:"morning",alt:"해가 뜰 때 대문 앞에서 인사하는 두 이웃",label:"あさ · 아침"};
  window.foundationReading.ja.lessons[1].picture={tile:"우산",alt:"펼친 우산",label:"かさ · 우산"};
})();
