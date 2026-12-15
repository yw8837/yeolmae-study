/* Scene practice: no microphone, network, grading or draft persistence. */
(function () {
  'use strict';
  const lessons = [
    {title:'차 주문하고 수량 바로잡기',tag:'처음 · 부탁과 정정',skill:'부탁과 주문 정정',icon:'☕',
      frames:[['새로 부탁','Could we have …?'],['주문 정정','I ordered …']],
      steps:[
        ['따뜻한 차 한 잔으로 시작해요','What can I get you?','무엇을 드릴까요?','Could I have a hot tea, please?','Could I have …? 뒤에 원하는 것을 붙여요. a hot tea는 차 한 잔이에요.','한 잔을 정중하게 부탁했는지 살펴보세요.'],
        ['친구 두 명에게 아이스티를 한 잔씩','What would your friends like?','친구분들은 무엇을 드실까요?','Could we have two iced teas, please?','둘의 주문을 대표해서 I를 써도 괜찮아요. two iced teas처럼 수량도 말해요.','친구들이 받을 음료와 두 잔이라는 수량이 전달되나요?'],
        ['두 잔을 주문했는데 한 잔만 나왔어요','Here’s your iced tea.','아이스티 한 잔 나왔습니다.','Sorry, I ordered two iced teas. Could I have the other one?','새 주문을 추가하는 상황이 아니에요. ordered로 이미 한 주문을 알려 주고 빠진 한 잔을 부탁해요.','이미 두 잔을 주문했다는 사실이 전달되나요?'],
        ['이번엔 식당! 두 사람이 쓸 포크를 부탁해요','Anything else you need?','더 필요한 게 있으세요?','Could we have two forks, please?','Could we get two forks?도 자연스러워요. 음료 대신 물건을 부탁할 수 있어요.','포크 두 개가 필요하다는 뜻이 전해지나요?']
      ],recall:['빵집에서 친구와 먹을 베이글 두 개를 부탁해요','What would you like?','무엇을 드릴까요?','Could we have two bagels, please?','베이글은 bagel이에요. 두 개라면 bagels라고 해요.','베이글 두 개를 주문한다는 뜻이 전해졌나요?']},
    {title:'취향을 말하고 잘못 나온 옵션 고치기',tag:'기초 · 우유와 온도',skill:'원하는 옵션 설명',icon:'🥛',
      frames:[['원하는 옵션','Could I have … with oat milk?'],['옵션 정정','I asked for …, not …']],
      steps:[
        ['라테에 오트밀크를 넣고 싶어요','Any milk preference?','원하는 우유가 있나요?','Could I have a latte with oat milk, please?','with로 넣을 것을 말해요. 우유를 바꾸고 싶다면 Could I get oat milk instead?도 좋아요.','음료와 우유 종류를 함께 말했나요?'],
        ['친구 둘은 차가운 오트 라테를 한 잔씩 원해요','And for your friends?','친구분들은요?','Could we have two iced lattes with oat milk?','수량, 차가운지, 우유 종류를 조합해 보세요. 문장을 둘로 나눠 말해도 괜찮아요.','두 잔과 차가운 음료, 우유 종류가 전달되나요?'],
        ['따뜻한 일반 우유 라테가 나왔어요','Here are your hot lattes.','따뜻한 라테 나왔어요.','Sorry, I asked for iced lattes with oat milk, not hot lattes with regular milk.','I asked for …는 앞서 요청한 옵션을 설명해요. not 뒤에 실제로 받은 옵션을 덧붙일 수 있어요.','원한 옵션과 받은 옵션을 구별했나요?'],
        ['식당에서 드레싱을 따로 달라고 해요','How would you like your salad?','샐러드는 어떻게 준비해 드릴까요?','Could I have the dressing on the side, please?','on the side는 따로 담아 달라는 말이에요. 소스에도 쓸 수 있어요.','드레싱을 따로 받겠다는 뜻이 전해지나요?']
      ],recall:['샌드위치 가게에서 치즈를 빼 달라고 해요','Any changes to your sandwich?','샌드위치에 바꿀 게 있나요?','Could I have it without cheese, please?','without는 빼고 싶은 재료 앞에 써요.','빼고 싶은 재료가 분명한가요?']},
    {title:'품절이면 대안을 묻고 선택하기',tag:'중급 · 조건과 대안',skill:'대안과 조건 확인',icon:'🍰',
      frames:[['대안 질문','Do you have anything …?'],['조건을 붙여 선택','If …, I’ll have …']],
      steps:[
        ['원하는 케이크가 품절이에요','The chocolate cake is sold out.','초콜릿 케이크는 품절이에요.','Do you have anything else without nuts?','anything else로 다른 선택지를 물어요. without nuts를 붙이면 견과류 없는 대안을 찾을 수 있어요.','대안과 필요한 조건을 함께 물었나요?'],
        ['친구 둘이 나눌, 덜 단 디저트를 찾아요','What kind of dessert would you like?','어떤 디저트를 원하세요?','Do you have anything less sweet that we could share?','less sweet는 덜 달다는 뜻이에요. that we could share로 함께 나누고 싶다는 조건을 더해요.','덜 달고 나눠 먹을 수 있는지 물었나요?'],
        ['과일 타르트로 바꿨는데 초콜릿 케이크가 나왔어요','Here’s your chocolate cake.','초콜릿 케이크 나왔습니다.','Sorry, we changed our order to the fruit tart. Could you check, please?','changed our order to …로 변경한 주문을 설명해요. Could you check?로 확인을 부탁해요.','변경한 주문을 알리고 확인을 부탁했나요?'],
        ['식당에서 채식 메뉴가 있으면 골라요','We have vegetable pasta today.','오늘 채소 파스타가 있어요.','If it’s vegetarian, I’ll have the vegetable pasta.','If …, I’ll …로 조건이 맞으면 선택하겠다고 말해요. 채소 이름만 보고 채식이라고 단정하지 않아요.','먹을 수 있는 조건을 먼저 확인했나요?']
      ],recall:['호텔 조식에서 유제품 없는 다른 메뉴를 물어요','The soy yogurt is unavailable today.','오늘 두유 요거트는 없어요.','Do you have anything else without dairy?','품절 상황에서 쓴 대안 질문을 아침 식사로 옮겨 보세요.','대체 메뉴의 조건도 말했나요?']},
    {title:'알레르기를 알리고 다시 확인하기',tag:'중상급 · 확인 질문',skill:'제약과 불확실성 확인',icon:'🌰',
      frames:[['제약 알리기','I’m allergic to …']],
      steps:[
        ['견과류 알레르기가 있다고 알려요','Would you like a pastry?','페이스트리도 드릴까요?','I’m allergic to nuts. Does this contain any nuts?','알레르기를 먼저 말하고 contain으로 들어 있는지 물어요. 언어 연습만으로 음식의 안전성을 확인할 수는 없어요.','알레르기와 확인 질문을 분명히 말했나요?'],
        ['친구 둘 다 유제품 알레르기가 있어요','Is oat milk okay for your friends?','친구분들은 오트밀크가 괜찮나요?','They both have a dairy allergy. Is there any risk of cross-contact?','both로 두 사람 모두임을 알려요. cross-contact는 준비 과정에서 알레르기 유발 성분이 닿는 상황이에요.','재료뿐 아니라 준비 과정도 확인했나요?'],
        ['직원이 확실하지 않다고 해요','I’m not sure about the ingredients.','재료는 확실히 모르겠어요.','Could you check the ingredients with the kitchen? If you can’t confirm, I won’t order it.','추측을 받아들이기보다 확인을 요청해요. 확인할 수 없으면 주문하지 않겠다는 조건도 말할 수 있어요.','확인 요청과 확인 불가 시 선택이 전달되나요?'],
        ['식당에서 소스의 땅콩 성분을 확인해요','The sauce is made in-house.','소스는 매장에서 만들어요.','I have a peanut allergy. Could you check whether the sauce contains peanuts?','whether로 들어 있는지 여부를 물어요. 매장에서 만든다는 말만으로 성분을 알 수 없어요.','알레르기와 구체적인 확인 대상을 함께 말했나요?']
      ],recall:['참깨 알레르기를 알리고 빵에 참깨가 들었는지 물어요','These rolls are freshly baked.','갓 구운 롤빵이에요.','I’m allergic to sesame. Could you check whether these contain sesame?','신선하다는 설명과 성분 확인은 다른 정보예요.','알레르기를 알리고 확인을 요청했나요?']},
    {title:'나눠 결제하고 계산 실수 설명하기',tag:'중급 · 결제와 근거',skill:'결제 방식과 오류 설명',icon:'🧾',
      frames:[['결제 방식 부탁','Could we pay separately?'],['계산 오류 설명','We were charged for …']],
      steps:[
        ['각자 계산하고 싶어요','Are you paying together?','함께 계산하시나요?','Could we pay separately, please?','pay separately는 각자 계산하기예요. 반씩 나누려면 split the bill in half라고 구체적으로 말해요.','각자 계산할지 반씩 낼지 분명한가요?'],
        ['친구 둘은 각자 자기 음료 값을 내요','How would you like to split it?','어떻게 나눠 드릴까요?','They’d each like to pay for their own drink.','each와 their own으로 각자의 주문을 계산한다는 뜻을 말해요.','같은 금액이 아니라 자기 음료 값임이 전달되나요?'],
        ['영수증에 마시지 않은 음료가 있어요','Is everything okay with the bill?','계산서는 괜찮으신가요?','We were charged for three drinks, but we only ordered two. Could you check the bill?','were charged for …는 어떤 항목의 요금이 청구됐다는 말이에요. 숫자를 비교해 근거를 알려요.','청구된 수량과 실제 주문을 구별했나요?'],
        ['식당에서 반은 카드, 반은 현금으로 내요','How would you like to pay?','어떻게 결제하시겠어요?','Could I pay half by card and the rest in cash?','half와 the rest로 나눌 금액을 말해요. 결제 가능 여부를 묻는 부탁이에요.','금액을 어떻게 나눌지 말했나요?']
      ],recall:['서점 영수증에 책 한 권이 두 번 찍혔어요','Was there a problem with your receipt?','영수증에 문제가 있나요?','I was charged twice for this book. Could you check the receipt?','카페에서 쓴 청구 오류 설명을 다른 구매에 적용해 보세요.','무엇이 중복 청구됐는지 말했나요?']},
    {title:'포장과 시간 조건을 함께 조율하기',tag:'중상급 · 협의하기',skill:'조건을 확인하고 협의',icon:'🛍️',
      frames:[['가능 여부 확인','Would it be possible to …?'],['조건에 따라 대안','If …, could we … instead?']],
      steps:[
        ['기차 시간 전에 포장할 수 있는지 물어요','What can I do for you?','무엇을 도와드릴까요?','Would it be possible to have this ready to go in ten minutes?','Would it be possible to …?로 가능한지 물어요. ready to go는 포장이 준비된 상태예요.','포장과 필요한 시간을 함께 전달했나요?'],
        ['친구 둘의 음료도 각각 포장하고 싶어요','Anything else for the group?','일행분들 더 필요한 게 있나요?','Could you put my friends’ drinks in separate bags so they can take them separately?','so로 따로 포장해 달라는 이유를 연결할 수 있어요.','각각의 포장과 그 이유가 전달되나요?'],
        ['15분 걸린대요. 바로 되는 음료로 바꿔요','That will take about fifteen minutes.','약 15분 걸려요.','If it takes that long, could we switch to something that’s ready now instead?','조건을 듣고 switch to …로 주문 변경을 제안해요. 상대가 가능한 대안을 설명할 여지를 남겨요.','시간 조건에 맞는 대안을 요청했나요?'],
        ['식당에서 남은 음식을 따로 포장해요','Would you like to take the rest home?','남은 음식을 포장하시겠어요?','Yes, please. Would it be possible to pack the sauce separately so it doesn’t spill?','so it doesn’t spill로 흘리지 않도록 하려는 목적을 말해요.','원하는 포장 방식과 이유가 전달되나요?']
      ],recall:['호텔에서 10분 안에 택시를 불러 줄 수 있는지 물어요','How can I help you?','무엇을 도와드릴까요?','Would it be possible to get a taxi here in ten minutes?','가능 여부를 묻는 표현에 장소와 시간 조건을 붙여 보세요.','필요한 시간 안에 가능한지 물었나요?']}
  ];
  // Keep every lesson’s key distinction to two readable rows.
  lessons[3].frames.push(['확인이 필요할 때','Could you check whether …?']);
  // Four lesson scenes and one next-day transfer scene, in the same order as lessons.
  const sceneArt = [
    [
      ['CAFÉ','☕','카페에서 따뜻한 차 한 잔을 주문하는 장면'],
      ['CAFÉ','🧊 🥤 🥤','카페에서 친구 두 명의 아이스티 두 잔을 주문하는 장면'],
      ['CAFÉ','🧊 🥤','카페에서 주문한 아이스티 두 잔 중 한 잔만 받은 장면'],
      ['BISTRO','🍴 🍴','식당에서 두 사람이 쓸 포크 두 개를 부탁하는 장면'],
      ['BAGELS','🥯 🥯','빵집에서 친구와 먹을 베이글 두 개를 부탁하는 장면']
    ],
    [
      ['CAFÉ','☕ 🥛','카페에서 오트밀크 라테 한 잔을 주문하는 장면'],
      ['CAFÉ','🧊 🥤 🥤','카페에서 차가운 오트 라테 두 잔을 주문하는 장면'],
      ['CAFÉ','☕ ☕ 🥛','카페에서 차가운 오트 라테 대신 따뜻한 일반 우유 라테를 받은 장면'],
      ['BISTRO','🥗 🫙','식당에서 샐러드 드레싱을 따로 부탁하는 장면'],
      ['SANDWICH','🥪','샌드위치 가게에서 치즈를 빼 달라고 부탁하는 장면']
    ],
    [
      ['CAFÉ','🍰 🚫','카페에서 초콜릿 케이크가 품절되어 다른 메뉴를 묻는 장면'],
      ['CAFÉ','🍰 🍽️','카페에서 두 사람이 나눌 덜 단 디저트를 찾는 장면'],
      ['CAFÉ','🍫 🍰','카페에서 과일 타르트로 바꿨는데 초콜릿 케이크를 받은 장면'],
      ['BISTRO','🍝 🥬','식당에서 채소 파스타가 채식 메뉴인지 확인하는 장면'],
      ['BREAKFAST','🥣 🍽️','호텔 조식에서 두유 요거트 대신 유제품 없는 메뉴를 묻는 장면']
    ],
    [
      ['CAFÉ','🥐 🌰','카페에서 페이스트리의 견과류 성분을 확인하는 장면'],
      ['CAFÉ','🥛 ❓','카페에서 두 친구의 유제품 알레르기와 교차 접촉 가능성을 확인하는 장면'],
      ['CAFÉ','📋 ❓','카페에서 직원에게 주방의 재료 확인을 부탁하는 장면'],
      ['BISTRO','🫙 🥜','식당에서 소스에 땅콩이 들어 있는지 확인하는 장면'],
      ['BAKERY','🥖 📋','베이커리에서 롤빵의 참깨 성분을 확인하는 장면']
    ],
    [
      ['CAFÉ','🧾 💳','카페에서 각자 계산할 수 있는지 묻는 장면'],
      ['CAFÉ','🥤 🥤 🧾','카페에서 친구들이 각자 자기 음료 값을 내는 장면'],
      ['CAFÉ','🧾 ❓','카페에서 두 잔 주문에 세 잔이 청구된 영수증을 확인하는 장면'],
      ['BISTRO','💳 💵','식당에서 카드와 현금으로 반씩 나눠 결제하는 장면'],
      ['BOOKS','📚 🧾','서점에서 책 한 권이 두 번 청구된 영수증을 확인하는 장면']
    ],
    [
      ['CAFÉ','🛍️ ⏱️','카페에서 10분 안에 포장할 수 있는지 묻는 장면'],
      ['CAFÉ','🛍️ 🛍️','카페에서 친구들의 음료를 각각 다른 봉투에 담아 달라는 장면'],
      ['CAFÉ','🥤 ⏱️','카페에서 15분 걸리는 주문을 바로 나오는 음료로 바꾸는 장면'],
      ['BISTRO','🥡 🫙','식당에서 남은 음식과 소스를 따로 포장해 달라는 장면'],
      ['HOTEL','🚕 ⏱️','호텔에서 10분 안에 택시를 불러 줄 수 있는지 묻는 장면']
    ]
  ];
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const speaker = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>';
  function art(stage, lesson, recall) {
    const [sign,props,description]=sceneArt[lessons.indexOf(lesson)][recall?4:stage];
    return '<div class="cafe-scene" role="img" aria-label="'+esc(description)+'">'+
      '<span class="cafe-window"></span><span class="cafe-menu" aria-hidden="true">'+sign+'<i>— —<br>— —<br>— —</i></span>'+
      '<svg class="cafe-barista" viewBox="0 0 140 135" aria-hidden="true"><g stroke="#5e3c29" stroke-width="3" fill="#bc753e"><circle cx="30" cy="28" r="18"/><circle cx="110" cy="28" r="18"/><path d="M20 131Q21 80 70 80Q119 80 120 131Z" fill="#508474"/><path d="M14 64C14 1 126 1 126 64C126 115 14 115 14 64Z"/></g><ellipse cx="70" cy="75" rx="25" ry="19" fill="#ffe5bc"/><g fill="#472d1b"><ellipse cx="70" cy="65" rx="7" ry="5"/><circle cx="44" cy="55" r="4"/><circle cx="96" cy="55" r="4"/></g><path d="M70 69v5m-11 0q11 14 22 0" stroke="#5e3c29" stroke-linecap="round" stroke-width="3" fill="none"/></svg>'+
      '<span class="cafe-plant" aria-hidden="true">✿</span><span class="cafe-counter" aria-hidden="true"></span><span class="cafe-props" aria-hidden="true">'+props+'</span></div>';
  }
  // Seven core bands followed by the A1–C2 extension. A1 starts over.
  const recommended = level => [0,0,1,2,4,3,5,0,1,2,4,3,5][level] ?? 0;
  // A lesson and its transfer exercise are distinct. Retain at most six pairs
  // of dates. The older single-lesson record remains a readable fallback.
  const route=[0,1,2,4,3,5];
  const trips=[
    ['따뜻한 차 주문하기','빵집','베이글 두 개 부탁하기','빵집에서 베이글 두 개를 부탁해 봐요.'],
    ['오트밀크로 바꿔 주문하기','샌드위치 가게','치즈 빼 달라고 하기','샌드위치 가게에서 치즈를 빼 달라고 해 봐요.'],
    ['품절된 케이크 대신 고르기','호텔 조식','유제품 없는 메뉴 묻기','호텔 조식에서 유제품 없는 메뉴를 찾아봐요.'],
    ['알레르기 성분 확인하기','빵집','참깨 성분 확인하기','빵집에서 롤빵에 참깨가 들었는지 물어봐요.'],
    ['계산 실수 바로잡기','서점','두 번 찍힌 책값 확인하기','서점에서 두 번 찍힌 책값을 확인해 봐요.'],
    ['기차 시간에 맞춰 포장하기','호텔','10분 안에 택시 부탁하기','호텔에서 10분 안에 택시를 불러 달라고 해 봐요.']
  ];
  const record=value=>value!==null && typeof value==='object' && !Array.isArray(value);
  const dateKey=value=>typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
  function valid(stored) {
    return record(stored) && Object.entries(stored).every(([key,row])=>
      /^[0-5]$/.test(key) && record(row) && dateKey(row.day) &&
      Object.keys(row).every(k=>k==='day' || k==='reviewed') &&
      (!Object.hasOwn(row,'reviewed') || (dateKey(row.reviewed) && row.day<row.reviewed)));
  }
  function history(previous,stored) {
    const rows=valid(stored)?{...stored}:{};
    if(previous && Number.isInteger(previous.lesson) && lessons[previous.lesson] && dateKey(previous.day)){
      const {lesson,day}=previous;
      // A replay of the original lesson cannot displace an unfinished transfer.
      if(!rows[lesson] || (rows[lesson].reviewed && rows[lesson].reviewed<day)) rows[lesson]={day};
    }
    return rows;
  }
  const pending=(rows,day)=>route.filter(id=>rows[id]?.day<day && !rows[id].reviewed)
    .sort((a,b)=>rows[a].day.localeCompare(rows[b].day));
  function suggest(level,rows,last,day) {
    const start=route.indexOf(recommended(level));
    const order=route.slice(start).concat(route.slice(0,start));
    const fresh=order.find(id=>!rows[id]);
    if(fresh!==undefined) return fresh;
    // When every lesson has been tried, offer a different one, oldest first.
    const due=pending(rows,day);
    return order.filter(id=>id!==last).sort((a,b)=>
      Number(due.includes(a))-Number(due.includes(b)) || rows[a].day.localeCompare(rows[b].day))[0];
  }
  function label(level,day,previous,stored) {
    const rows=history(previous,stored),due=pending(rows,day);
    if(due.length>1) return '다른 장소에서 복습 '+due.length+'개';
    if(due.length) return trips[due[0]][1]+' 복습 · '+trips[due[0]][2];
    return trips[suggest(level,rows,previous?.lesson,day)][0];
  }
  function mount({root,level=0,day='',previous=null,history:stored,today=()=>day,say=()=>{},stop=()=>{},close=()=>{},onFinish=()=>{}}) {
    if(!root)throw new Error('Cafe.mount requires root');
    let rows=history(previous,stored),last=previous?.lesson;
    let lessonIndex,step=0,recalling=false,dead=false,saving=false,voiceToken=0;
    const suggested=()=>suggest(level,rows,last,day);
    const btn=(action,label,primary=false)=>'<button type="button" data-cafe="'+action+'" class="cafe-button'+(primary?' cafe-primary':'')+'">'+label+'</button>';
    function hush(){voiceToken++;stop();}
    function render(html){
      hush();root.classList.add('cafe-root');root.innerHTML=html;
      root.querySelector('.cafe-title')?.focus({preventScroll:true});
      root.scrollTop=0;
      const dialog=root.closest('dialog');if(dialog)dialog.scrollTop=0;
    }
    function picker(){return '<details class="cafe-picker"><summary>다른 수업 고르기 · 6가지</summary><div class="cafe-lesson-list">'+lessons.map((l,i)=>'<button type="button" data-cafe-lesson="'+i+'"><span aria-hidden="true">'+l.icon+'</span><span><b>'+l.title+(i===suggested()?' (추천)':'')+'</b><small>'+l.tag+'</small></span></button>').join('')+'</div></details>';}
    function heading(kicker,title){return '<p class="cafe-eyebrow">'+kicker+'</p><h2 class="cafe-title" tabindex="-1">'+title+'</h2>';}
    function contrast(l){return '<dl class="cafe-contrast">'+l.frames.map(([label,text])=>'<div><dt>'+label+'</dt><dd lang="en">'+esc(text)+'</dd></div>').join('')+'</dl>';}
    function reviewRows(ids) {
      return ids.map(id=>'<button type="button" data-cafe-review="'+id+'" class="cafe-review-row">'+
        '<span>'+trips[id][1]+'</span><strong>'+trips[id][2]+'</strong><span aria-hidden="true">›</span></button>').join('');
    }
    function home(completed=''){
      day=today();
      recalling=false;
      const id=suggested(),l=lessons[id],due=pending(rows,day);
      const reviewed=route.filter(key=>rows[key]?.reviewed);
      const again=reviewed.length?'<details class="cafe-picker cafe-repeat"><summary>마친 복습 다시 보기 · '+reviewed.length+'개</summary>'+reviewRows(reviewed)+'</details>':'';
      const welcome=completed?'<p role="status" class="cafe-complete">'+esc(completed)+'</p>':'';
      const next=rows[id]?'다시 연습':'새 수업';
      const offer='<p class="cafe-eyebrow">'+next+' · 4장면</p>'+btn('start',trips[id][0],!due.length);
      if(due.length){
        render(welcome+heading('다른 장소에서 써 보기','복습할 표현 '+due.length+'개')+
          '<div class="cafe-stops">'+reviewRows(due)+'</div>'+offer+again+picker());
      } else {
        render(welcome+heading(next+' · 4장면',l.steps[0][0])+art(0,l,false)+
          '<p class="cafe-lesson-tag">'+l.tag+'</p>'+btn('start',trips[id][0],true)+again+picker()+
          '<p class="cafe-privacy">말하거나 써 보세요. 녹음하거나 자동으로 채점하지 않아요. 쓴 문장은 화면을 떠나면 지워져요.</p>');
      }
    }
    function start(id,review=false) {
      lessonIndex=id;
      recalling=review;
      step=0;
      scene();
    }
    function scene(){
      const l=lessons[lessonIndex],p=recalling?l.recall:l.steps[step],model=!recalling&&step===0;
      const draft='<label class="cafe-label" for="cafe-draft">내 문장 <span>· 쓰기는 선택</span></label>'+
        '<textarea id="cafe-draft" class="cafe-draft" lang="en" maxlength="500" rows="2" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="영어로 직접 써 보기"></textarea>';
      const hint='<details class="cafe-hint"><summary>표현 힌트</summary><p>'+p[4]+'</p></details>';
      const example='<section class="cafe-example" '+(model?'':'hidden')+' aria-label="예문과 자기 점검">'+
        (recalling?'<div class="cafe-own" hidden><small>내 문장</small><p lang="en" dir="auto"></p></div>':'')+
        '<small>'+(model?'이렇게 말해 보세요':'이렇게도 말할 수 있어요')+'</small><strong lang="en">'+esc(p[3])+'</strong>'+
        btn('example',speaker+' 예문 듣기')+'</section>';
      const response=recalling?'<div class="cafe-prep">'+
        '<details class="cafe-hint cafe-previous"><summary>표현 힌트</summary><p>'+esc(p[4])+'</p>'+contrast(l)+'</details>'+
        '<details class="cafe-write"><summary>직접 써 보기</summary>'+draft+'</details></div>':
        '<p class="cafe-instruction">먼저 말하거나 써 보세요.</p>'+draft+hint;
      const task=model?example+draft+hint:response+btn('compare','예문과 비교하기',true)+example;
      const nextLabel=recalling?(rows[lessonIndex].reviewed?'다시 보기 마치기':'복습 마치기'):
        ['친구들 주문하기 →','상황이 달라졌다면? →','식당에서 써 보기 →','이 수업 마치기'][step];
      const when=recalling && Date.parse(day)-Date.parse(rows[lessonIndex].day)===86400000?'어제':'지난번';
      const caption=recalling?'<p class="cafe-eyebrow cafe-recall-note">'+when+' 배운 표현 · '+
        (rows[lessonIndex].reviewed?'다시 보기':'복습')+'</p><h2 class="cafe-title" tabindex="-1">'+p[0]+'</h2>':
        heading(l.title+' · '+(step+1)+' / 4',p[0]);
      render(caption+art(step,l,recalling)+
        '<div class="cafe-dialogue"><small>직원의 말</small><p lang="en">'+esc(p[1])+'</p><span>'+p[2]+'</span>'+btn('listen',speaker+' 직원 말 듣기')+'</div>'+
        '<p class="cafe-status" role="status" aria-live="polite"></p>'+task+
        '<div class="cafe-next" '+(model?'':'hidden')+'>'+(recalling?'':contrast(l))+'<p class="cafe-check">'+p[5]+'</p>'+
        (!model?'<p class="cafe-nograde">예문과 문장이 달라도 뜻이 통하면 돼요.</p>'+btn('hide','예문 가리고 다시 말하기'):'')+
        btn('next',nextLabel,true)+'</div>'+(recalling?btn('home','수업 목록으로'):picker())+
        '<p class="cafe-privacy">입력한 문장은 저장하거나 전송하지 않아요.</p>');
    }
    function speak(text){
      hush();const token=voiceToken;
      root.querySelector('.cafe-status').textContent='';
      try{say(text,()=>{if(!dead&&token===voiceToken)root.querySelector('.cafe-status').textContent='이 기기에서 음성을 들을 수 없어요. 위의 영어 문장을 보며 말해 보세요.';});}
      catch(_){if(!dead)root.querySelector('.cafe-status').textContent='음성을 재생할 수 없어요. 영어 문장을 보며 말해 보세요.';}
    }
    function finish(){
      const id=lessonIndex,l=lessons[id],review=recalling;
      if(saving) return;
      if(review && rows[id].reviewed){home();return;}
      saving=true;
      hush();
      const data=review?{lesson:id,review:rows[id].day}:{lesson:id};
      const waiting=!review && pending(rows,day).includes(id);
      const message='<p class="cafe-check cafe-save-status" role="status" aria-live="polite">연습 기록을 저장하고 있어요.</p>';
      if(review){
        const next=root.querySelector('[data-cafe="next"]');
        next.disabled=true;
        root.querySelector('.cafe-save-status')?.remove();
        next.insertAdjacentHTML('afterend',message);
      } else {
        render(heading('카페 영어 · 4 / 4','네 장면을 연습했어요')+
          art(3,l,false)+contrast(l)+message+'<div class="cafe-finish-actions"></div>');
      }
      const report=result=>{
        if(dead)return;
        saving=false;
        const status=root.querySelector('.cafe-save-status');
        if(result===false) {
          status.textContent='연습 기록을 저장하지 못했어요.';
          if(review){
            const next=root.querySelector('[data-cafe="next"]');
            next.disabled=false;next.textContent='다시 저장';
          }else root.querySelector('.cafe-finish-actions').innerHTML=btn('save','다시 저장',true)+btn('close','저장하지 않고 닫기');
          return;
        }
        day=result?.day || today();
        const record=review?{...rows[id],reviewed:day}:waiting?rows[id]:{day};
        rows=result?.history || {...rows,[id]:record};
        if(review){
          home(pending(rows,day).length?trips[id][1]+' 복습을 마쳤어요.':'오늘 복습을 모두 마쳤어요.');
          return;
        }
        last=id;
        const next=suggested();
        const due=pending(rows,day).includes(id);
        status.textContent=due?'지난번에 연습한 표현을 '+trips[id][1]+'에서 써 볼 수 있어요.':'내일은 '+trips[id][3];
        const action=due?btn('review',trips[id][1]+' 복습하기',true):btn('more','지금 · '+trips[next][0],true);
        root.querySelector('.cafe-finish-actions').innerHTML=action+
          btn('close','오늘은 여기까지')+picker();
      };
      try{Promise.resolve(onFinish(data)).then(report,()=>report(false));}
      catch(_){report(false);}
    }
    function click(e){
      const b=e.target.closest('button');if(!b||!root.contains(b)||dead||saving)return;
      if(b.hasAttribute('data-cafe-lesson')){start(Number(b.dataset.cafeLesson));return;}
      if(b.hasAttribute('data-cafe-review')){start(Number(b.dataset.cafeReview),true);return;}
      switch(b.dataset.cafe){
        case 'start':case 'more':start(suggested());break;
        case 'review':start(lessonIndex,true);break;
        case 'save':finish();break;
        case 'home':home();break;
        case 'example':case 'listen':{
          const l=lessons[lessonIndex],p=recalling?l.recall:l.steps[step];
          b.after(root.querySelector('.cafe-status'));
          speak(b.dataset.cafe==='example'?p[3]:p[1]);break;
        }
        case 'compare':{
          const example=root.querySelector('.cafe-example');
          if(recalling){
            const own=root.querySelector('.cafe-own');
            const text=root.querySelector('.cafe-draft').value.trim();
            own.hidden=!text;
            own.querySelector('p').textContent=text;
            root.querySelector('.cafe-prep').hidden=true;
          }
          example.hidden=false;
          root.querySelector('.cafe-next').hidden=false;
          b.hidden=true;
          example.tabIndex=-1;
          example.focus({preventScroll:true});
          example.scrollIntoView({block:'start'});
          break;
        }
        case 'hide':{
          const compare=root.querySelector('[data-cafe="compare"]');
          root.querySelector('.cafe-example').hidden=true;
          root.querySelector('.cafe-next').hidden=true;
          root.querySelectorAll('.cafe-hint').forEach(item=>item.open=false);
          if(recalling){
            root.querySelector('.cafe-prep').hidden=false;
            root.querySelector('.cafe-own p').textContent='';
          }
          compare.hidden=false;
          const field=root.querySelector('.cafe-draft');
          const target=field.getClientRects().length?field:compare;
          target.focus({preventScroll:true});
          root.scrollTop=0;
          target.scrollIntoView({block:'nearest'});
          hush();break;
        }
        case 'next':if(!recalling && step<3){step++;scene();}else finish();break;
        case 'close':hush();close();break;
      }
    }
    root.addEventListener('click',click);
    home();
    return ()=>{dead=true;hush();root.removeEventListener('click',click);root.replaceChildren();root.classList.remove('cafe-root');};
  }
  window.Cafe=Object.freeze({mount,label,valid,history});
})();
