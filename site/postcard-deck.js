// Authored picture-postcard vocabulary. Audio uses term (ko/en) or reading (ja).
(() => {
  "use strict";

  const word = (ko, koHint, en, enHint, ja, reading, jaHint) => ({
    ko: {term: ko, hint: koHint},
    en: {term: en, hint: enHint},
    ja: {term: ja, reading, hint: jaHint}
  });

  const cards = [
    {title: "즐거운 소풍", items: [
      word("사과", "껍질째 아삭하게 베어 먹으면 가운데 씨가 남아요.",
        "apple", "Bite through my crisp skin, but leave the core behind.",
        "りんご", "りんご", "皮ごとかじると、真ん中に芯が残ります。"),
      word("빵", "밀가루 반죽을 구워 만들고, 잼을 발라 먹기도 해요.",
        "bread", "Slice me while I’m warm and spread some jam on top.",
        "パン", "パン", "小麦粉の生地を焼いて作り、ジャムを塗って食べることもあります。"),
      word("우유", "소에게서 얻는 하얀 음료로, 컵에 따라 마셔요.",
        "milk", "Pour this white drink from a cow into your cup.",
        "牛乳", "ぎゅうにゅう", "牛からとれる白い飲み物で、コップに注いで飲みます。"),
      word("바나나", "길쭉하게 휘어진 껍질을 벗기면 부드러운 과육이 나와요.",
        "banana", "Peel back my curved skin to reach the soft fruit inside.",
        "バナナ", "バナナ", "細長く曲がった皮をむくと、柔らかい実が出てきます。")
    ]},
    {title: "기차역에서", items: [
      word("시계", "긴바늘과 짧은바늘을 보고 몇 시인지 알아요.",
        "clock", "I have two hands that tell the time, but I can’t clap.",
        "時計", "とけい", "長い針と短い針の位置を見れば、今何時かわかります。"),
      word("기차", "여러 객차를 연결한 채 선로를 따라 달려요.",
        "train", "My connected carriages carry passengers along the tracks.",
        "電車", "でんしゃ", "いくつもの車両がつながり、線路の上を走ります。"),
      word("가방", "여행에 필요한 물건을 넣어 한꺼번에 들고 다녀요.",
        "bag", "Pack your belongings inside me to carry them on your journey.",
        "かばん", "かばん", "旅に必要な物を中に入れて、まとめて持ち運びます。"),
      word("우산", "비가 올 때 머리 위에 펼쳐 몸이 젖지 않게 해요.",
        "umbrella", "Open me above your head to keep the rain off.",
        "傘", "かさ", "雨の日に頭の上で広げると、体がぬれにくくなります。")
    ]},
    {title: "책상 위에서", items: [
      word("책", "표지를 열고 페이지를 넘기며 이야기를 읽어요.",
        "book", "Open my cover and turn the pages to follow a story.",
        "本", "ほん", "表紙を開いてページをめくり、物語を読み進めます。"),
      word("연필", "나무 속의 심으로 글씨를 쓰고, 끝이 닳으면 깎아요.",
        "pencil", "Sharpen my tip and I can write a whole page.",
        "鉛筆", "えんぴつ", "木の中にある芯で字を書き、先が丸くなったら削ります。"),
      word("가위", "손잡이에 손가락을 넣고 두 날을 움직여 종이를 잘라요.",
        "scissors", "Move my two blades together to cut a sheet of paper.",
        "はさみ", "はさみ", "持ち手に指を入れ、二枚の刃を動かして紙を切ります。"),
      word("안경", "잘 보이지 않는 글씨가 또렷해지도록 코에 걸쳐 써요.",
        "glasses", "Rest me on your nose to bring blurry words into focus.",
        "眼鏡", "めがね", "ぼやけた文字がはっきり見えるように、鼻にかけて使います。")
    ]},
    {title: "바닷가 나들이", items: [
      word("해", "낮 동안 지구에 빛과 열을 보내는 하늘의 별이에요.",
        "sun", "I am the star that gives Earth its daylight and warmth.",
        "太陽", "たいよう", "昼間の地球に光と熱を届ける、空の恒星です。"),
      word("고래", "바다에 살지만 물 위로 올라와 숨을 쉬는 커다란 포유류예요.",
        "whale", "I am a huge sea mammal that surfaces to breathe air.",
        "くじら", "くじら", "海で暮らす大きな哺乳類ですが、息をするために水面へ上がります。"),
      word("공", "발로 차거나 바닥에 튀기며 놀 수 있는 둥근 물건이에요.",
        "ball", "Kick me or bounce me on the ground when you play.",
        "ボール", "ボール", "足で蹴ったり、地面で弾ませたりして遊ぶ丸い物です。"),
      word("아이스크림", "차갑고 달콤하지만 더운 곳에 오래 두면 녹아 버려요.",
        "ice cream", "I am a frozen sweet treat that melts in warm weather.",
        "アイスクリーム", "アイスクリーム", "冷たくて甘いおやつですが、暑い所に置くと溶けてしまいます。")
    ]},
    {title: "꽃밭의 작은 이웃", items: [
      word("나비", "애벌레에서 자라 날개를 펼치고 꿀을 찾아 날아다녀요.",
        "butterfly", "Once a caterpillar, I now fly from bloom to bloom for nectar.",
        "蝶", "ちょう", "幼虫の時期を経て羽を広げ、蜜を求めて飛び回ります。"),
      word("꽃", "줄기 끝에서 피어나 향기와 꿀로 곤충을 불러요.",
        "flower", "I bloom on a stem and attract insects with scent and nectar.",
        "花", "はな", "茎の先で咲き、香りや蜜で虫を引き寄せます。"),
      word("개구리", "올챙이로 태어나 자란 뒤 긴 뒷다리로 폴짝 뛰어요.",
        "frog", "I begin life as a tadpole and grow strong legs for jumping.",
        "蛙", "かえる", "おたまじゃくしとして生まれ、育つと長い後ろ脚で跳びます。"),
      word("달팽이", "등에 나선 모양의 집을 지고 배로 천천히 기어가요.",
        "snail", "I glide slowly on my belly with a spiral shell on my back.",
        "かたつむり", "かたつむり", "背中に渦巻きの殻を背負い、おなかでゆっくり進みます。")
    ]},
    {title: "도시의 길 위에서", items: [
      word("버스", "많은 승객을 태우고 정해진 노선의 정류장마다 서요.",
        "bus", "I carry many passengers and stop along a fixed route.",
        "バス", "バス", "大勢の乗客を乗せ、決まった路線の停留所に止まります。"),
      word("택시", "운전기사에게 목적지를 말하고 이동한 만큼 요금을 내요.",
        "taxi", "Tell my driver your destination and pay a fare for the ride.",
        "タクシー", "タクシー", "運転手に行き先を伝え、乗った距離などに応じて料金を払います。"),
      word("자전거", "두 바퀴 사이의 페달을 밟아 내 힘으로 앞으로 가요.",
        "bicycle", "Push my pedals to move forward on two wheels.",
        "自転車", "じてんしゃ", "二つの車輪の間にあるペダルをこぎ、自分の力で進みます。"),
      word("자동차", "네 바퀴로 굴러가요. 우리 가족이 직접 운전하고 요금은 안 내요.",
        "car", "I have four wheels, and your family drives me without paying a fare.",
        "車", "くるま", "タイヤは四つ。家族が運転し、乗るたびに運賃を払う必要はありません。")
    ]},
    {title: "고요한 밤", items: [
      word("달", "지구 주위를 돌며, 보이는 부분에 따라 모습이 바뀌어요.",
        "moon", "I orbit Earth and seem to change shape throughout the month.",
        "月", "つき", "地球の周りを回り、見える部分によって形が変わります。"),
      word("별", "아주 멀리서 스스로 빛을 내며 밤하늘에 반짝여요.",
        "star", "I shine with my own light far away in the night sky.",
        "星", "ほし", "とても遠くで自ら光を放ち、夜空に輝いて見えます。"),
      word("집", "사람들이 지붕 아래에서 생활하고 편히 쉬는 곳이에요.",
        "house", "My roof and walls shelter the people who live inside.",
        "家", "いえ", "屋根と壁に守られた中で、人が暮らしたり休んだりします。"),
      word("고양이", "발톱을 숨길 수 있고, 기분이 좋으면 가르랑거려요.",
        "cat", "I can tuck away my claws and purr when I feel content.",
        "猫", "ねこ", "爪を引っ込めることができ、気持ちがいいとのどを鳴らします。")
    ]},
    {title: "동물원 나들이", items: [
      word("기린", "긴 목을 뻗어 높은 나뭇가지의 잎을 먹어요.",
        "giraffe", "My long neck lets me reach leaves high in the trees.",
        "キリン", "キリン", "長い首を伸ばして、高い枝の葉を食べます。"),
      word("코끼리", "길게 늘어진 코로 먹이를 집고 물을 빨아들여요.",
        "elephant", "I use my long trunk to pick up food and draw in water.",
        "象", "ぞう", "長い鼻で食べ物をつかんだり、水を吸い上げたりします。"),
      word("펭귄", "날개가 있어도 하늘을 날지 못하고 물속을 헤엄치는 새예요.",
        "penguin", "I am a bird whose wings help me swim instead of fly.",
        "ペンギン", "ペンギン", "翼があっても空は飛べず、その翼を使って水中を泳ぐ鳥です。"),
      word("사자", "수컷은 목둘레에 갈기가 나고, 무리를 지어 사냥해요.",
        "lion", "The males have manes, and we often hunt together.",
        "ライオン", "ライオン", "雄には首の周りにたてがみがあり、群れで狩りをします。")
    ]},
    {title: "싱싱한 과일 가게", items: [
      word("포도", "한 송이에 여러 알이 달려요. 한 알씩 톡 따 먹어요.",
        "grape", "We grow in bunches, and we turn into raisins when dried.",
        "ぶどう", "ぶどう", "つるにできる果物で、小さな粒が一つの房に集まっています。"),
      word("딸기", "초록색 꼭지 아래로 빨간 열매에 작은 점들이 콕콕 박혀 있어요.",
        "strawberry", "I wear a little green cap, and tiny dots cover my red skin.",
        "いちご", "いちご", "へたの下の柔らかい実の表面に、種のような小さな粒が並んでいます。"),
      word("레몬", "아주 신맛이 나서 즙을 짜 음료나 요리에 조금씩 넣어요.",
        "lemon", "Squeeze a little of my sour juice into your tea.",
        "レモン", "レモン", "とても酸っぱく、搾った汁を飲み物や料理に少し加えます。"),
      word("수박", "두꺼운 초록 껍질을 자르면 빨간 속에 검은 씨가 보여요.",
        "watermelon", "Cut through my thick green rind for a slice of juicy red fruit.",
        "すいか", "すいか", "厚い皮の中に水分たっぷりの実があり、夏に大きく切って食べます。")
    ]},
    {title: "따뜻한 겨울 준비", items: [
      word("모자", "추운 날 머리에 써서 체온이 빠져나가지 않게 해요.",
        "hat", "Wear me on your head to keep warmth from escaping.",
        "帽子", "ぼうし", "寒い日に頭にかぶって、体の熱が逃げるのを防ぎます。"),
      word("장갑", "손가락까지 감싸 주어 추운 바람에도 손이 덜 시려요.",
        "glove", "Pull me over your hand to protect your fingers from the cold.",
        "手袋", "てぶくろ", "指先まで包み、冷たい風から手を守ります。"),
      word("양말", "운동화를 신기 전에 발끝부터 쏙 끼워 신어요.",
        "sock", "Pull me over your toes before you put on your shoes.",
        "靴下", "くつした", "スニーカーをはく前に、つま先から足に通します。"),
      word("신발", "단단한 밑창이 바닥의 돌이나 차가운 땅에서 발을 지켜 줘요.",
        "shoe", "My sturdy sole protects your foot from stones and cold ground.",
        "靴", "くつ", "丈夫な底が、道の小石や冷たい地面から足を守ります。")
    ]},
    {title: "설레는 생일", items: [
      word("풍선", "바람을 넣으면 부풀어 오르고, 입구를 묶어 장식해요.",
        "balloon", "Blow me up and tie a knot so the air stays inside.",
        "風船", "ふうせん", "空気を入れると膨らみ、口を結んで飾りにします。"),
      word("선물", "축하하는 마음을 담아 포장해서 상대에게 건네는 물건이에요.",
        "gift", "I am wrapped and given to someone to celebrate their special day.",
        "プレゼント", "プレゼント", "お祝いの気持ちを込めて包み、相手に渡す品物です。"),
      word("인형", "사람 모습을 본떠 만들어 소꿉놀이의 친구가 되어 줘요.",
        "doll", "Made to look like a person, I can join your pretend games.",
        "人形", "にんぎょう", "人の姿をまねて作られ、おままごとの相手にもなります。"),
      word("편지", "멀리 있는 사람에게 전할 말을 종이에 써서 봉투에 넣어요.",
        "letter", "Write your message on paper and put me in an envelope to send.",
        "手紙", "てがみ", "離れた人に伝えたいことを紙に書き、封筒に入れて送ります。")
    ]},
    {title: "숲속 동물 친구", items: [
      word("토끼", "긴 귀를 세우고 튼튼한 뒷다리로 껑충껑충 뛰어요.",
        "rabbit", "My long ears stand up as I hop on powerful hind legs.",
        "うさぎ", "うさぎ", "長い耳を立て、丈夫な後ろ脚でぴょんぴょん跳びます。"),
      word("곰", "앞발이 크고 두툼해요. 굴속에서 겨울잠을 자기도 해요.",
        "bear", "I have big paws, and I may spend the winter asleep in a den.",
        "熊", "くま", "大きな体で足の裏を地面につけて歩き、冬眠する種類もいます。"),
      word("여우", "뾰족한 주둥이와 풍성한 꼬리를 가진, 개와 가까운 야생동물이에요.",
        "fox", "I’m a cousin of the dog, with a pointed nose and a bushy tail.",
        "狐", "きつね", "犬の仲間で、とがった口先とふさふさの尾を持つ野生の動物です。"),
      word("고슴도치", "위험을 느끼면 몸을 둥글게 말고 등의 가시로 자신을 지켜요.",
        "hedgehog", "When threatened, I curl into a ball with my spines facing out.",
        "ハリネズミ", "ハリネズミ", "危険を感じると体を丸め、背中の針を外に向けて身を守ります。")
    ]}
  ];

  // Six circular arrangements, each anchored at 0, keep day changes distinct.
  const tails = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]];
  const langs = ["ko", "en", "ja"];
  const mod = (n, divisor) => ((n % divisor) + divisor) % divisor;

  function order(index, day, lang, attempt = 0) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= cards.length) {
      throw new RangeError("Unknown postcard index");
    }
    if (!langs.includes(lang)) throw new RangeError("Unknown postcard language");
    if (!Number.isSafeInteger(attempt) || attempt < 0) throw new RangeError("Invalid attempt");
    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
      throw new RangeError("Expected a YYYY-MM-DD learning day");
    }
    // Treat the supplied local calendar label as a date, without local-time conversion.
    const instant = Date.parse(day + "T00:00:00Z");
    if (!Number.isFinite(instant) || new Date(instant).toISOString().slice(0, 10) !== day) {
      throw new RangeError("Invalid learning day");
    }
    const ordinal = instant / 86400000;
    const language = langs.indexOf(lang);
    // The same picture returns after twelve days. Both 4 and 6 divide 12,
    // so the calendar alone would keep skipping the same fourth word.
    const cycle = Math.floor(ordinal / cards.length);
    const phase = ordinal + language;
    const ring = [0, ...tails[mod(phase + 2 * Math.floor(index / 6) + Math.floor(cycle / 4), tails.length)]];
    const omit = mod(phase + 2 * index + cycle + mod(attempt, 4), 4);
    const start = (ring.indexOf(omit) + 1) % 4;
    return [ring[start], ring[(start + 1) % 4], ring[(start + 2) % 4]];
  }

  cards.forEach(card => {
    card.items.forEach(item => {
      langs.forEach(lang => Object.freeze(item[lang]));
      Object.freeze(item);
    });
    Object.freeze(card.items);
    Object.freeze(card);
  });
  Object.freeze(cards);
  window.PostcardDeck = Object.freeze({cards, order});
})();
