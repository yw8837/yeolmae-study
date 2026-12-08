(() => {
  const words = "apple bag cat dog egg fish goat hat ink jam kite lamp map net ox pen queen red sun ten up van web box yes zip".split(" ");
  const meanings = "사과 가방 고양이 개 달걀 물고기 염소 모자 잉크 잼 연 등 지도 그물 소 펜 여왕 빨강 해 열 위 승합차 거미줄 상자 네 지퍼".split(" ");
  const names = "에이 비 시 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 아르 에스 티 유 브이 더블유 엑스 와이 지(미국식)".split(" ");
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
})();
