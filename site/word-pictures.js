// Each picture teaches a particular sense, not every occurrence of a word.
// The slot number is zero-based, reading across one row at a time.
(() => {
  "use strict";
  const entries=new Map();
  function set(id,term,description,sheet,slot){
    const css=typeof slot==="number" ? "atlas-"+sheet+" col-"+slot%4+" row-"+Math.floor(slot/4) : "tile-"+sheet;
    entries.set(id,{term,description,css});
  }
  function english(sheet,words){
    words.forEach(([term,description],slot)=>{
      const core=term.startsWith("+");
      term=core?term.slice(1):term;
      set("deck-en-"+(core?"core-":"")+term,term,description,sheet,slot);
    });
  }
  function share(id,term,from){
    const source=entries.get("deck-en-"+from);
    entries.set(id,{...source,term});
  }
  for(const [word,description] of [
    ["book","파란 표지의 책 한 권"],["water","잔에 담긴 맑은 물"],
    ["bread","식빵과 잘라 놓은 빵"],["milk","우유병과 잔에 담긴 우유"],
    ["apple","빨간 사과 한 개"],["chair","등받이가 있는 의자"],["school","학교 건물"]
  ])set("deck-en-"+word,word,description,word);
  set("deck-en-hat","hat","챙이 달린 모자","모자");
  english("things",[
    ["rice","파란 그릇에 담긴 흰 쌀밥"],["egg","달걀과 반으로 가른 삶은 달걀"],
    ["table","나무 탁자"],["door","살짝 열린 빨간 문"],
    ["window","하늘이 보이는 창문"],["key","금빛 열쇠"],
    ["bag","어깨에 메는 가방"],["bed","파란 이불을 덮은 침대"],
    ["clock","둥근 벽시계"],["shoe","빨간 운동화 한 짝"],
    ["hand","손바닥을 펼친 손"],["eye","눈썹 아래 갈색 눈"],
    ["nose","옆에서 본 코"],["ear","옆에서 본 귀"],
    ["tree","초록 잎이 우거진 나무"],["rain","구름에서 떨어지는 빗방울"]
  ]);
  english("outside",[
    ["sun","하늘에 빛나는 해"],["cat","앉아 있는 고양이"],["dog","귀가 처진 강아지"],["fish","주황색 금붕어"],
    ["friend","서로 주먹을 맞대는 두 친구"],["family","어른 둘과 아이 둘이 함께 선 가족"],
    ["+toothpaste","뚜껑을 연 치약"],["+socks","노란 양말 한 켤레"],
    ["+coat","길고 두꺼운 갈색 외투"],["+jacket","허리까지 오는 파란 재킷"],
    ["+sweater","초록색 니트 스웨터"],["+trousers","곧게 뻗은 긴바지"],
    ["+spoon","은빛 숟가락"],["+knife","끝이 둥근 식사용 칼"],
    ["+bottle","마개가 달린 유리병"],["+drawer","앞으로 빼 놓은 서랍"]
  ]);
  english("places",[
    ["+stairs","난간이 있는 계단"],["+bathroom","욕조와 세면대가 있는 욕실"],
    ["+lunch","점심으로 먹을 도시락"],["+snack","간식으로 나온 과자와 주스"],
    ["+glasses","둥근 안경"],["+hallway","양옆에 문이 늘어선 복도"],
    ["+charger","충전기와 연결선"],["+comb","나무로 된 빗"],
    ["+tissue","곽에서 뽑은 화장지 한 장"],["+napkin","고리에 끼운 천 냅킨"]
  ]);
  set("deck-en-cook","cook","팬에 채소를 넣고 볶는 모습","places",14);
  set("deck-en-read","read","펼친 책을 읽는 사람","actions",7);
  set("deck-en-drink","drink","물잔을 들어 마시는 사람","actions",8);
  set("deck-en-sleep","sleep","이불을 덮고 잠든 사람","actions",10);
  set("deck-en-wait","wait","정류장에서 시계를 보며 기다리는 사람","days",12);
  english("movement",[
    ["help","무거운 짐을 함께 들어 주는 사람"],["keep","서랍 안에 보관한 여권"],
    ["learn","선생님을 따라 노래를 배우는 아이들"],["leave","버스를 타러 집을 나서는 두 사람"],
    ["meet","도서관 앞에서 만나 인사를 건네는 두 사람"],["open","초록색 대문의 손잡이를 돌려 여는 모습"],
    ["send","휴대폰에서 종이비행기 모양의 메시지를 보내는 모습"],["share","케이크를 나눠 먹는 두 아이"],
    ["speak","입을 열어 말하는 사람"],["start","출발선에서 달리기 시작한 선수"],
    ["walk","길을 따라 걷는 사람"],["write","공책에 펜으로 글씨를 쓰는 모습"],
    ["+unlock","열쇠로 자물쇠를 푸는 손"],["+fold","노란 종이를 반으로 접는 모습"],
    ["+hang","고리에 가방을 거는 모습"],["+wipe","젖은 천으로 탁자를 닦는 손"]
  ]);
  english("home",[
    ["+rinse","흐르는 물에 컵을 헹구는 모습"],["+peel","손으로 귤 껍질을 벗기는 모습"],
    ["+stir","숟가락으로 수프를 휘젓는 모습"],["+pour","잔에 오렌지 주스를 따르는 모습"],
    ["+fill","수도꼭지 아래에서 물이 가득 차는 양동이"],["+pack","여행 가방에 옷을 차곡차곡 넣는 모습"],
    ["+unpack","여행 가방을 열고 옷을 꺼내는 모습"],["+tidy","책상에 책을 가지런히 정리하는 학생"],
    ["+join","친구들이 식사하는 자리에 함께 앉는 사람"],["+invite","식사 자리에 초대하는 카드"],
    ["+answer","선생님 질문에 손을 들고 대답하는 학생"],["+repeat","선생님 말씀을 따라 하는 학생들"],
    ["+spell","고양이 그림을 보며 철자를 말하는 아이"],["+push","두 손으로 상자를 미는 사람"],
    ["+pull","손잡이를 잡아 수레를 끌어당기는 사람"],["+save","전기를 아끼려고 불을 끄는 손"]
  ]);
  const morning=[
    ["wake","침대에 앉아 기지개를 켜며 잠에서 깨는 아이"],["wash","거품을 내며 손을 씻는 모습"],
    ["brush","칫솔로 이를 닦는 아이"],["carry","두 팔로 상자를 들고 가는 사람"],
    ["choose","여러 케이크 중 하나를 고르는 모습"],["cut","가위로 종이를 자르는 모습"],
    ["draw","연필로 집을 그리는 모습"],["drive","운전대를 잡고 자동차를 모는 사람"],
    ["find","소파 방석 밑에서 열쇠를 찾은 모습"],["finish","숙제를 끝내고 기지개를 켜는 아이"],
    ["forget","벤치에 표를 놓고 온 사람"],["give","선생님께 쪽지를 드리는 학생"],
    ["hear","종소리에 귀를 기울이는 아이"]
  ];
  morning.forEach(([term,description],i)=>set("deck-en-"+term,term,description,"routine",i+3));
  const jp=n=>(n<=20?"deck":"core")+"-ja-n5-"+String(n<=20?n:n-20).padStart(2,"0");
  for(const [n,term,en] of [
    [1,"水","water"],[2,"本","book"],[3,"学校","school"],[4,"友達","friend"],[5,"家族","family"],
    [12,"料理","cook"],[14,"読む","read"],[15,"飲む","drink"],[22,"靴","shoe"],
    [25,"窓","window"],[26,"鍵","key"],[36,"寝る","sleep"],[40,"待つ","wait"]
  ])share(jp(n),term,en);
  set(jp(7),"電車","철로 위의 전철","train");
  for(const [n,term,description,sheet,slot] of [
    [6,"駅","열차가 멈추는 역 건물","places",10],[8,"時間","모래가 떨어지는 모래시계","places",11],
    [9,"名前","옷에 단 이름표","days",0],[10,"部屋","침대와 책상이 있는 작은 방","places",12],
    [11,"天気","구름 뒤로 비치는 햇살과 빗방울","places",13],[13,"買う","가게에서 과일을 사는 모습","actions",6],
    [16,"食べる","샌드위치를 베어 먹는 사람","actions",9],[17,"行く","저 멀리 집을 향해 가는 뒷모습","days",1],
    [18,"来る","이쪽으로 걸어오며 손을 흔드는 사람","days",2],[19,"大きい","두 사과 중 큰 쪽을 가리키는 화살표","days",3],
    [20,"小さい","두 사과 중 작은 쪽을 가리키는 화살표","days",4],[21,"毎日","날마다 하나씩 표시한 달력","days",5],
    [23,"服","옷걸이에 걸린 셔츠와 스웨터, 바지","days",6],[24,"机","스탠드와 연필꽂이가 놓인 책상","places",15],
    [27,"切手","꽃 그림이 있는 우표","actions",0],[28,"切符","기차 그림이 있는 승차권","actions",1],
    [29,"新聞","접어 놓은 신문","actions",2],[30,"写真","풍경 사진 두 장","actions",3],
    [31,"早い","해가 막 떠오를 때 우는 수탉","routine",1],[32,"古い","해지고 낡은 구두","days",8],
    [33,"白い","새하얀 목화솜","days",9],[34,"暑い","햇볕에 땀을 흘리며 부채질하는 사람","actions",4],
    [35,"寒い","눈 속에서 몸을 움츠린 사람","actions",5],[37,"脱ぐ","신발을 벗는 사람","actions",11],
    [38,"入る","복도에서 교실로 들어가는 학생","routine",0],[39,"出る","문을 지나 집 밖으로 나가는 사람","days",11]
  ])set(jp(n),term,description,sheet,slot);
  for(const [i,term,description,sheet,slot] of [
    [0,"이웃","나란히 있는 집에서 서로 손을 흔드는 두 사람","actions",12],
    [1,"차례","앞사람이 아이스크림을 받을 때까지 줄을 서서 기다리는 모습","days",13],
    [2,"까닭","화분의 흙이 바짝 말라 꽃이 시든 모습","routine",2],
    [3,"약속","두 사람이 새끼손가락을 거는 모습","days",14],
    [4,"그늘","나무가 햇볕을 가려 시원한 벤치","actions",13],
    [5,"방향","바늘이 한쪽을 가리키는 나침반","actions",15],
    [6,"무늬","꽃 모양이 반복되는 천","actions",14],
    [7,"높임말","할머니께 공손히 인사를 드리는 아이","days",15]
  ])set("ko-word-1-"+i,term,description,sheet,slot);
  set("deck-ja-n4-02","約束","두 사람이 새끼손가락을 거는 모습","days",14);
  share("core-ja-n4-13","見つける","find");
  function forEntry(entry){
    const item=entries.get(entry.id);
    return item?.term===entry.term?item:null;
  }
  // A picture becomes a clue only after we have checked this particular
  // course, sense and tier. In particular, Learn Korean has its own IDs.
  const course=new Map(), notebook=new Map();
  for(const [id,art] of entries){
    const lang=id.startsWith("ko-")?"ko":id.includes("-ja-")?"ja":"en";
    notebook.set(lang+"/"+art.term,art);
  }
  function assign(band,term,art){
    if(!art || !art.css || !art.description)throw Error("Missing picture for "+term);
    course.set(band+"/"+term,art);
  }
  for(const [band,terms] of Object.entries({
    en0:"book water bread milk apple rice egg chair table door window key bag bed hand eye nose ear tree rain sun cat dog fish school friend family drink give hear help open read sleep speak walk write spoon",
    en1:"hat wash cook draw drive find finish forget learn leave meet send start wait socks coat jacket knife bottle bathroom lunch answer",
    en2:"carry choose stairs invite",en3:"share charger save",en7:"clock shoe brush cut keep glasses fill join repeat spell push",
    en8:"sweater drawer snack comb napkin pour pack tidy pull",en9:"wake toothpaste tissue fold hang stir",en10:"unlock wipe peel",
    ja0:"水 本 学校 友達 家族 駅 電車 時間 名前 部屋 天気 料理 買う 読む 飲む 食べる 行く 来る 大きい 小さい 毎日 靴 服 机 窓 鍵 切手 切符 新聞 写真 早い 古い 白い 暑い 寒い 寝る 脱ぐ 入る 出る 待つ",
    ja1:"約束 見つける",ko1:"이웃 차례 약속 그늘",ko2:"방향"
  })){
    for(const term of terms.split(" "))assign(band,term,notebook.get(band.slice(0,2)+"/"+term));
  }
  for(const [band,pairs] of Object.entries({
    ja0: {
      パン:"bread",牛乳:"milk",卵:"egg",ご飯:"rice",りんご:"apple",椅子:"chair",テーブル:"table",
      ドア:"door",鞄:"bag",かばん:"bag",ベッド:"bed",時計:"clock",帽子:"hat",手:"hand",目:"eye",鼻:"nose",
      耳:"ear",木:"tree",雨:"rain",猫:"cat",犬:"dog",魚:"fish",靴下:"socks",コート:"coat",
      セーター:"sweater",ズボン:"trousers",スプーン:"spoon",ナイフ:"knife",階段:"stairs",風呂:"bathroom",
      昼ご飯:"lunch",お菓子:"snack",眼鏡:"glasses",歩く:"walk",書く:"write",会う:"meet",開ける:"open",
      聞く:"hear",話す:"speak",洗う:"wash",切る:"cut",起きる:"wake",忘れる:"forget",引く:"pull",押す:"push"
    },
    ja1:{運転:"drive",引き出し:"drawer",瓶:"bottle",太陽:"sun",選ぶ:"choose",渡す:"give",運ぶ:"carry",片付ける:"tidy"},
    ko1:{가족:"family",친구:"friend"}
  })){
    for(const [term,en] of Object.entries(pairs))assign(band,term,notebook.get("en/"+en));
  }
  const people=[
    ["자기를 가리키는 아이","en0/I ja0/私"],["나를 향해 손을 내민 아이","en0/you ja0/あなた"],
    ["검은 가방을 멘 남자아이","en0/he en0/boy ja0/彼"],["반갑게 손을 흔드는 여자아이","en0/she en0/girl ja0/彼女"],
    ["통학 버스에서 친구와 함께 손을 흔드는 나","en0/we ja0/私たち"],
    ["집 앞에서 강아지와 노는 두 아이","en0/they"],["열쇠를 담아 둔 작은 상자","en0/it"],
    ["나란히 선 두 부모님","ko1/부모 ja0/両親"],["줄무늬 옷을 맞춰 입은 형과 동생","ko1/형제"],
    ["손을 잡은 언니와 동생","ko1/자매"],["칠판 앞에서 설명하는 선생님","ko1/선생님 en0/teacher ja0/先生"],
    ["책상에 앉아 필기하는 학생","ko1/학생 en0/student ja0/学生"],["서류 가방을 든 어른","ko1/어른 ja0/大人"],
    ["공을 안은 어린이","ko1/어린이 en0/child ja0/子供"],["안경을 쓴 할머니","ja0/おばあさん ja1/祖母"],
    ["갈색 조끼를 입은 할아버지","ja0/おじいさん ja1/祖父"]
  ];
  people.forEach(([description,ids],slot)=>{
    for(const key of ids.split(" ")){
      const [band,term]=key.split("/");
      assign(band,term,{description,css:"atlas-people col-"+slot%4+" row-"+Math.floor(slot/4)});
    }
  });
  function courseArt(e,esc){
    if(!e?.band || e.id!==e.band.slice(0,2)+"/"+e.term)return "";
    const art=course.get(e.band+"/"+e.term);
    if(art)return `<span class="course-art picture-tile ${art.css}" role="img" aria-label="${esc(art.description)}"></span>`;
    if(e.band!=="ja0" || !/^[一二三四五六七八九十]$/u.test(e.term))return "";
    const n="一二三四五六七八九十".indexOf(e.term)+1;
    return `<span class="course-art course-count count-${n}" role="img" aria-label="귤 ${n}개">${window.Harvest.fruit(true).repeat(n)}</span>`;
  }
  window.WordPictures=Object.freeze({forEntry,courseArt});
})();
