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
      return {glyph:upper+" "+upper.toLowerCase(),reading:names[n],sound:upper,word,meaning:meanings[n],phoneme:sounds[n],note:word+" · "+meanings[n]+" · "+sounds[n]};
    });
    groups.push({name:cards.length===1?cards[0].glyph[0]:cards[0].glyph[0]+" ~ "+cards.at(-1).glyph[0],cards});
  }
  window.studyLetters.en=[{name:"알파벳",groups}];
  window.foundationExamples={
    ko:{title:"글자가 되는 소리",glyph:"가",detail:"ㄱ + ㅏ",example:"ㄱ에 모음 ㅏ를 붙이면 ‘가’예요. ‘가방’의 첫 글자를 읽어 보세요.",sound:"가"},
    en:{title:"알파벳과 첫 단어",glyph:"Aa",detail:"apple",example:"A의 이름은 ‘에이’예요. apple에서는 짧은 /æ/ 소리가 나요. A와 apple을 따로 눌러 들어 보세요.",sound:"A"},
    ja:{title:"히라가나부터 한 글자씩",glyph:"あ",detail:"あさ · 아침",example:"あ는 한 박으로 ‘아’에 가깝게 읽어요. あ와 さ를 이어 읽으면 ‘아침’이라는 뜻의 あさ예요.",sound:"あ。あさ。"}
  };
  window.foundationAudio={en:"audio/foundation-en.mp3",ja:"audio/foundation-ja.mp3"};
  window.foundationReading={
    ko:{lessons:[
      {title:"기역과 아를 모으면?",explain:"ㄱ과 ㅏ를 한 칸에 모아 읽어요.",worked:"ㄱ + ㅏ → 가",prompt:"ㄱ과 ㅏ를 모으면 어떻게 읽을까요?",choices:["가","기역","아"],answer:0,feedback:"ㄱ과 ㅏ를 모으면 ‘가’예요. 가방의 첫 글자예요."},
      {title:"이번엔 니은을 붙여요",explain:"ㅏ는 그대로 두고 ㄱ을 ㄴ으로 바꿔요.",worked:"ㄴ + ㅏ → 나",prompt:"ㄴ과 ㅏ가 한 칸에 모인 글자는?",choices:["가","나","ㄴ"],answer:1,feedback:"ㄴ과 ㅏ를 모으면 ‘나’예요. 나비의 첫 글자예요."}
    ]},
    en:{transcript:"A. Apple. Ant. G. Goat. Z. Zebra.",lessons:[
      {title:"A의 이름과 소리",explain:"A의 이름은 ‘에이’예요. apple은 입을 더 벌려 시작해요.",worked:"A /eɪ/ · apple의 첫소리 /æ/",prompt:"ant의 첫소리는 어느 쪽과 같을까요?",listen:"ant",compare:"apple",choices:["A의 이름","apple의 첫소리"],answer:1,feedback:"ant와 apple은 첫소리가 같아요. ‘에이’는 A의 이름이에요."},
      {title:"G와 Z를 들어 봐요",explain:"G는 혀를 입천장에 댔다 떼고, Z는 윗니 쪽으로 바람을 흘려요.",worked:"미국식 이름  G /dʒiː/ · Z /ziː/",prompt:"어느 글자의 이름이 들리나요?",listen:"Z",hint:"윗니 쪽으로 바람을 흘리는 /ziː/예요.",choices:["G","Z","A"],answer:1,feedback:"미국식 Z는 /ziː/예요. G는 /dʒiː/로 시작이 달라요."},
      {title:"염소와 얼룩말",explain:"goat는 G의 이름과 첫소리가 달라요. zebra는 Z의 이름과 같은 소리로 시작해요.",worked:"goat /ɡ/ · zebra /z/",prompt:"zebra의 첫소리는 무엇과 같을까요?",listen:"zebra",choices:["goat의 첫소리","A의 이름","Z의 첫소리"],answer:2,feedback:"zebra와 미국식 Z의 이름은 /z/로 시작해요."}
    ]},
    ja:{transcript:"あ。さ。あさ。あめ。かさ。",lessons:[
      {title:"아침을 두 박으로",explain:"あ는 ‘아’, さ는 ‘사’에 가까워요. 한 글자에 한 박씩 고르게 읽어요.",worked:"あ (1박) + さ (1박) → あさ",prompt:"첫소리는 어떻게 들리나요?",listen:"あさ",hint:"あさ",choices:["사","아","아사"],readings:["さ","あ","あさ"],answer:1,feedback:"あさ의 첫 박은 ‘아’, 둘째 박은 ‘사’예요."},
      {title:"비가 오면 우산을 써요",explain:"あ에 め를 붙이면 ‘비’예요. か에 さ를 붙이면 ‘우산’이 돼요.",worked:"あめ (비) · かさ (우산)",prompt:"어떤 뜻의 낱말일까요?",listen:"かさ",hint:"かさ",choices:["비","우산","아침"],readings:["あめ","かさ","あさ"],answer:1,feedback:"かさ는 ‘우산’이에요. か, さ 두 박으로 읽어요."}
    ]}
  };
  // Pictures belong to the worked explanation, not the subsequent recall choices.
  window.foundationReading.en.lessons[0].picture={tile:"apple",alt:"빨간 사과 한 개",label:"apple · 사과"};
  window.foundationReading.ja.lessons[0].picture={scene:"morning",alt:"해가 뜰 때 대문 앞에서 인사하는 두 이웃",label:"あさ · 아침"};
  window.foundationReading.ja.lessons[1].picture={tile:"우산",alt:"펼친 우산",label:"かさ · 우산"};
})();
