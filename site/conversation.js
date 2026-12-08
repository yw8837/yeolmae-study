/* Original role-based dialogue practice. Partner audio never contains the current speaking model. */
(() => {
  "use strict";
  window.MALSSI_COURSES = window.MALSSI_COURSES || [];
  const say = (prompt,audio,model,criteria,explain,before="") =>
    ({kind:"speak",prompt,audio,model,criteria,explain,before});
  const hear = (prompt,audio,options,explain,before="") =>
    ({kind:"listen",prompt,audio,options,explain,before});
  function scene(id,title,role,goal,steps,help="") {
    return steps.map((step,index) => {
      const {before,...item}=step;
      return {id:id+"-"+(index+1),scenario:id,scenarioTitle:title,turn:index+1,role,intent:goal,
        ...(before ? {before} : {}),...(help ? {help} : {}),
        context:`상황: ${title}\n내 역할: ${role}\n이번 대화의 목표: ${goal}`+
          (help ? "\n말하기 도움: "+help : "")+(before ? "\n앞선 대화·현재 조건:\n"+before : ""),...item};
    });
  }
  const level=(name,title,scenarios)=>({name,title,items:scenarios.flat()});
  const register=(id,name,lang,description,levels)=>window.MALSSI_COURSES.push({id,name,lang,description,levels});

  register("conv-en","영어 상황 대화","en-US",
    "상대의 말을 듣고 내 역할로 답한 뒤, 잘못 전달된 내용이나 조건을 다시 확인합니다. 음성 인식 자동 평가가 아닌 예시·자가 점검 연습입니다.",[
    level("첫 대화","주문·쇼핑·길 찾기·첫 인사",[
      scene("conv-en-1-cafe","카페에서 따뜻한 차 주문하기","손님","작은 따뜻한 차를 주문하고 잘못 나온 음료를 정중히 바꾸기",[
        say("직원이 주문을 받습니다. 작은 따뜻한 차 한 잔을 부탁하세요.","Hi! What can I get for you?",
          "Could I have a small hot tea, please?",["차 한 잔을 요청했다.","small과 hot으로 크기와 온도를 말했다.","please 또는 정중한 질문형을 사용했다."],
          "Could I have ...?는 주문할 때 자연스럽습니다. hot은 따뜻한 음료, iced는 얼음을 넣은 음료입니다."),
        hear("차는 어디에서 받아야 하나요?", "Could I have a small hot tea, please?\nSure. That is two fifty. Please pay here and pick it up at the window.",
          ["창구에서","계산대에서 바로","입구 바깥에서","자리로 가져다줄 때"],"pay here는 결제할 곳, pick it up at the window는 받을 곳입니다. 두 장소를 구분하세요."),
        say("따뜻한 차를 주문했는데 아이스 차를 받았습니다. 주문 내용을 바로잡고 교환을 부탁하세요.","Here is your iced tea.",
          "Sorry, I ordered hot tea. Could you change it, please?",["주문한 것은 hot tea였다고 밝혔다.","상대를 비난하지 않고 잘못된 내용을 정정했다.","바꾸어 줄 수 있는지 부탁했다."],
          "Sorry는 이때 자신의 잘못을 인정하기보다 조심스럽게 말을 꺼내는 표현입니다. I ordered ...로 원래 주문을 설명할 수 있습니다.",
          "당신은 작은 따뜻한 차를 주문하고 계산했습니다. 직원이 얼음이 든 차를 건넵니다.")
      ],"small=작은, hot=따뜻한, tea=차. 처음에는 한 문장씩 천천히 말해도 됩니다."),
      scene("conv-en-1-shop","작은 식료품점에서 빵 사기","손님","통밀빵의 재고와 가격을 확인하고 필요한 수량만 사기",[
        say("통밀빵을 찾고 있습니다. 직원에게 있는지 물어보세요.","Hello. Can I help you find something?",
          "Do you have any whole-wheat bread?",["찾는 물건이 whole-wheat bread임을 말했다.","Do you have ...? 등으로 재고를 물었다.","알아들을 수 있는 속도로 핵심 단어를 말했다."],
          "Do you have any ...?는 가게에 물건이 있는지 묻는 표현입니다. whole-wheat bread는 통밀빵입니다."),
        hear("지금 살 수 있는 통밀빵에 대한 설명은?", "Do you have any whole-wheat bread?\nWe have small loaves for three dollars each. The large ones are sold out.",
          ["작은 빵만 있으며 하나에 3달러다.","큰 빵만 있으며 하나에 3달러다.","작은 빵 두 개가 합해서 3달러다.","통밀빵은 크기와 관계없이 모두 품절이다."],
          "small loaves는 작은 빵들, each는 하나당입니다. 품절인 것은 large ones입니다."),
        say("직원이 빵 두 개를 담으려 합니다. 하나만 필요하다고 바로잡으세요.","Two small loaves, right?",
          "Just one, please. One small loaf is enough.",["필요한 수량이 하나라고 분명히 했다.","please 등으로 정중하게 정정했다.","두 개를 원한다는 오해를 남기지 않았다."],
          "Just one, please.만으로도 충분한 정정이 됩니다. loaf의 복수는 loaves입니다.","작은 통밀빵은 하나에 3달러입니다. 당신은 혼자 먹을 빵 하나만 사려고 합니다.")
      ]),
      scene("conv-en-1-bus","버스 정류장에서 도서관 가는 길 묻기","처음 온 승객","목적지에 가는 버스와 내릴 정류장을 확인하기",[
        say("옆 사람에게 이 버스가 시립 도서관으로 가는지 물어보세요.","Are you waiting for the number twelve too?",
          "Yes. Does this bus go to the city library?",["질문에 짧게 응답했다.","city library라는 목적지를 밝혔다.","Does this bus go to ...? 등으로 노선을 확인했다."],
          "Does this bus go to ...?는 목적지로 가는 버스인지 확인할 때 씁니다. 질문 끝을 무조건 크게 올릴 필요는 없습니다."),
        hear("도서관에 가려면 어디에서 내려야 하나요?", "Does this bus go to the city library?\nYes, but get off at Market Street, not Library Road. The library entrance is across from the market.",
          ["Market Street","Library Road","Central Station","버스 종점"],
          "이름이 비슷해도 not Library Road라고 분명히 제외했습니다. 내릴 곳은 Market Street입니다."),
        say("정류장 이름을 잘 못 들었습니다. 다시 말해 달라고 하고 자신이 들은 이름을 확인하세요.","It is about five stops from here.",
          "Sorry, could you say the stop name again? Is it Market Street?",["정류장 이름을 다시 말해 달라고 요청했다.","Market Street인지 확인하는 질문을 했다.","못 들은 부분이 무엇인지 구체적으로 밝혔다."],
          "전부 못 들었다고 하기보다 the stop name처럼 필요한 부분을 지정하면 대화가 쉬워집니다.","상대는 도서관 입구가 시장 맞은편이라고 설명했습니다. 당신은 내릴 정류장의 이름을 확실히 듣지 못했습니다.")
      ]),
      scene("conv-en-1-neighbor","새 이웃과 처음 인사하기","새로 이사 온 이웃","자기소개를 하고 초대를 부담 없이 조정하기",[
        say("같은 층의 이웃이 말을 겁니다. 이름과 최근에 이사 왔다는 사실을 알려 주세요.","Hi, I am Alex. I live next door. Are you new here?",
          "Hi, I am Mina. Yes, I moved in yesterday. Nice to meet you.",["자신의 이름을 말했다.","최근에 이사 왔다고 답했다.","첫 만남에 어울리는 인사를 덧붙였다."],
          "이름은 실제 이름으로 바꾸어도 됩니다. moved in은 집에 이사해 들어왔다는 뜻입니다."),
        hear("이웃이 제안한 만남은 언제인가요?", "A few of us are having coffee on Saturday morning at ten. Would you like to join us? It is very informal.",
          ["토요일 오전 10시","토요일 오후 10시","일요일 오전 10시","금요일 오후 3시"],"Saturday morning과 at ten을 함께 들어야 합니다. informal은 격식을 차리지 않는다는 뜻입니다."),
        say("토요일 오전에는 일이 있습니다. 초대에 감사하고 다음 기회에 함께하고 싶다고 말하세요.","So, can you make it on Saturday?",
          "Thanks for inviting me. I have to work on Saturday morning, but I would love to join you next time.",
          ["초대에 감사했다.","이번에 참석할 수 없는 이유를 짧게 말했다.","다음 기회에는 함께하고 싶다는 뜻을 전했다."],
          "can you make it?은 그 시간에 올 수 있느냐는 뜻입니다. 거절할 때 이유를 길게 변명할 필요는 없습니다.","이웃의 커피 모임은 토요일 오전 10시입니다. 당신은 그 시간에 일해야 합니다.")
      ])
    ]),
    level("이어지는 대화","숙박·교통 변경·예약·음식 확인",[
      scene("conv-en-2-hotel","호텔에서 조용한 방 요청하기","예약한 투숙객","방의 위치와 이동 가능 조건을 확인하고 대안을 요청하기",[
        say("체크인하며 예약자 이름을 말하고 엘리베이터에서 먼 방을 부탁하세요.","Welcome. May I have the name on the reservation?",
          "The reservation is under Mina Kim. If possible, could I have a quiet room away from the elevators?",
          ["예약자 이름을 밝혔다.","조용한 방이라는 요구를 구체적인 위치와 연결했다.","If possible 등으로 가능 여부를 존중하는 요청을 했다."],
          "under a name은 그 이름으로 예약되어 있다는 뜻입니다. away from the elevators처럼 요구를 구체적으로 말하면 직원이 대안을 찾기 쉽습니다."),
        hear("직원이 제시한 대안의 조건은?", "We can give you a room away from the elevators now, but it faces the main road. A courtyard room will be ready after three, and there is no extra charge if you wait.",
          ["3시 이후 안뜰 쪽 방을 추가 요금 없이 받을 수 있다.","지금 안뜰 쪽 방을 추가 요금 없이 받을 수 있다.","3시 이후에는 반드시 추가 요금을 내야 한다.","지금 받을 수 있는 방은 엘리베이터 바로 옆이다."],
          "지금 방은 도로 쪽이고, 기다리면 3시 이후 안뜰 쪽 방을 무료로 받을 수 있다는 두 대안을 구분하세요."),
        say("3시까지 기다리기로 했습니다. 짐 보관을 부탁하고 방이 준비되면 어떻게 연락받는지 확인하세요.","Would you prefer to take the road-facing room now or wait?",
          "I will wait for the courtyard room, please. Could you store my bags in the meantime? And how will you let me know when the room is ready?",
          ["기다릴 방을 명확히 선택했다.","기다리는 동안 짐 보관을 요청했다.","준비 완료 연락 방법을 질문했다."],
          "선택만 말하고 대화를 끝내지 말고 짐·연락 같은 실제 다음 단계를 확인해 보세요.","안뜰 쪽 방은 3시 이후 준비되며 추가 요금은 없습니다. 현재 시각은 오후 1시입니다.")
      ]),
      scene("conv-en-2-train","열차 운행 중단 때 대체 경로 찾기","공항으로 가는 승객","출발 기한을 알리고 대체 교통의 실제 탑승 장소를 확인하기",[
        say("공항행 열차가 멈췄습니다. 2시까지 공항에 가야 한다고 말하고 다른 방법을 물어보세요.","I am afraid the airport train is not running at the moment.",
          "I need to be at the airport by two. Is there another way to get there, and roughly how long would it take?",
          ["공항 도착 기한을 by two로 전달했다.","대체 방법을 물었다.","소요 시간도 함께 확인했다."],
          "by two는 2시까지 도착해야 한다는 기한입니다. at two로 바꾸면 의미가 달라질 수 있습니다."),
        hear("대체 버스에 타려면 어떻게 해야 하나요?", "There is a replacement bus every twenty minutes. It leaves from the coach bay behind the station, not the regular bus stop outside the front entrance. Allow about an hour to the airport.",
          ["역 뒤편 장거리 버스 승강장으로 가야 한다.","정문 앞 일반 버스 정류장에서 기다려야 한다.","공항까지 20분이면 도착한다.","정확히 한 시간 뒤에만 버스가 한 번 출발한다."],
          "20분은 배차 간격이고 공항까지는 약 한 시간입니다. 정문 앞이 아닌 역 뒤편 coach bay가 탑승 장소입니다."),
        say("역 뒤편으로 가는 길을 모르겠습니다. 방향을 요청하고 기존 열차표로 탈 수 있는지 확인하세요.","You should have enough time if you take the next bus.",
          "Could you point me toward the coach bay? Also, can I use my train ticket on the replacement bus, or do I need a separate ticket?",
          ["실제 버스 승강장까지의 방향을 요청했다.","기존 열차표의 사용 가능 여부를 물었다.","별도 표가 필요한지도 대조해서 확인했다."],
          "point me toward ...는 방향을 알려 달라는 말입니다. 무료일 것이라고 추정하지 말고 표의 유효성을 확인하세요.","대체 버스는 역 뒤편에서 출발합니다. 당신은 이미 공항행 열차표를 가지고 있습니다.")
      ]),
      scene("conv-en-2-appointment","전화로 진료 예약 시간 바꾸기","예약자","기존 예약을 특정하고 가능한 대체 시간을 정확히 확정하기",[
        say("내일 9시 예약을 같은 날 오후로 바꿀 수 있는지 전화로 물어보세요.","Good morning, Riverside Clinic. How can I help?",
          "Hello, this is Mina Kim. I have an appointment at nine tomorrow. Could I move it to the afternoon on the same day?",
          ["자신과 기존 예약을 식별할 정보를 말했다.","내일이라는 날짜와 오전 9시를 포함했다.","같은 날 오후로 변경하고 싶다고 요청했다."],
          "move an appointment는 예약 시간을 변경한다는 뜻입니다. 이 연습은 예약 조정이며 증상에 대한 조언을 구하는 상황이 아닙니다."),
        hear("직원이 현재 확정할 수 있다고 말한 시간은?", "We have two thirty available tomorrow. Four o'clock is only a cancellation-list option, so I cannot confirm that slot. Would you like the two-thirty appointment?",
          ["내일 오후 2시 30분","내일 오후 4시","오늘 오후 2시 30분","모레 오전 9시"],
          "4시는 취소 대기일 뿐 확정할 수 없습니다. 현재 잡을 수 있는 것은 내일 2시 30분입니다."),
        say("2시 30분을 선택하세요. 통화가 끝나기 전에 날짜·시간을 다시 말하고 이전 예약이 취소되는지도 확인하세요.","I can change it for you. Is there anything else?",
          "Yes, please book two thirty tomorrow. Just to confirm, that replaces my nine o'clock appointment tomorrow, correct?",
          ["새 시간인 내일 2시 30분을 선택했다.","같은 날짜를 다시 확인했다.","9시 예약과 별개로 두 개가 잡히지 않는지 확인했다."],
          "Just to confirm ...은 합의 내용을 짧게 재확인하는 데 유용합니다. replaces로 기존 예약을 대체하는지 물을 수 있습니다.","직원이 내일 오후 2시 30분은 가능하다고 했습니다. 오후 4시는 취소 대기입니다.")
      ]),
      scene("conv-en-2-food","식당에서 알레르기 관련 정보를 확인하기","땅콩 알레르기가 있는 손님","추측에 의존하지 않고 직원이 확인할 수 있는 정보와 한계를 듣기",[
        say("메뉴의 국수를 보고 있습니다. 땅콩 알레르기가 있다고 알리고 재료와 조리 중 접촉 가능성을 확인해 달라고 부탁하세요.","Are you ready to order the noodles?",
          "I have a peanut allergy. Could you check whether the noodles contain peanuts and whether they might come into contact with peanuts in the kitchen?",
          ["땅콩 알레르기가 있다고 명확히 알렸다.","재료에 포함되는지 물었다.","주방에서 접촉할 가능성도 별도로 확인했다."],
          "단순히 I do not like peanuts라고 하면 선호로 들릴 수 있습니다. allergy임을 밝히고 확인 가능한 정보를 요청하세요."),
        hear("직원이 확실하게 말할 수 없는 것은?", "The recipe does not include peanuts, but the chef says the same equipment is used for other dishes containing them. We cannot guarantee that there is no cross-contact.",
          ["조리 중 땅콩과 접촉하지 않는다는 보장","국수 조리법에 땅콩이 직접 들어가지 않는다는 사실","다른 요리에 땅콩이 사용된다는 사실","주방에서 일부 조리 기구를 함께 쓴다는 사실"],
          "조리법에 없는 것과 접촉 위험이 없다는 것은 다릅니다. 직원은 no cross-contact를 보장할 수 없다고 했습니다."),
        say("안전하다고 추정해 주문하지 마세요. 해당 국수는 주문하지 않겠다고 말하고 포장 제품의 재료 표시를 볼 수 있는지 물어보세요.","Would you still like the noodles? We also have a packaged salad.",
          "I will not order the noodles, then. Could you show me the ingredient label on the packaged salad? I would like to read it before deciding.",
          ["해당 국수를 주문하지 않겠다고 분명히 말했다.","포장 샐러드의 재료 표시를 요청했다.","샐러드도 확인 전에 안전하다고 단정하지 않았다."],
          "이 대화는 음식의 안전성을 판정하는 연습이 아니라 필요한 정보를 묻고 확인되지 않은 선택을 보류하는 언어 연습입니다.","직원은 국수의 조리 중 교차 접촉이 없다고 보장할 수 없다고 했습니다. 포장 샐러드의 성분은 아직 보지 않았습니다.")
      ])
    ]),
    level("복잡한 상황","수리·업무 조정·청구 이의·이웃 협의",[
      scene("conv-en-3-repair","임대 주택의 누수를 관리인에게 알리기","세입자","확인한 사실과 추측을 구분하며 방문 일정·출입 허가 범위를 합의하기",[
        say("비가 온 뒤 천장에 물자국이 생겼습니다. 원인은 단정하지 말고 관찰한 사실, 사진, 점검 요청을 전달하세요.","Could you explain what has happened and when you first noticed it?",
          "I noticed a damp patch on the bedroom ceiling after last night's rain. I have photos, but I cannot tell where the water is coming from. Could someone inspect it and let me know what steps I should take while I wait?",
          ["언제 어디에서 무엇을 관찰했는지 구체적으로 말했다.","원인을 확인한 사실처럼 단정하지 않았다.","점검과 그전까지의 안내를 요청했다."],
          "damp patch는 젖은 부분·물자국입니다. 관찰과 원인 추정을 분리하면 상대가 필요한 확인을 진행하기 쉽습니다."),
        hear("방문 제안에서 아직 확정되지 않은 것은?", "A plumber can come between ten and twelve on Thursday. I can confirm the inspection, but any repair will depend on what they find. If you are out, we would need your permission to use the spare key.",
          ["점검 당일 실제 수리를 할 수 있는지","목요일 점검 방문이 가능한지","점검 예상 시간대가 10시부터 12시인지","부재중 출입에 별도 허가가 필요한지"],
          "inspection은 확정 가능하지만 repair는 점검 결과에 달렸습니다. 출입 허가가 자동으로 주어지는 것도 아닙니다."),
        say("목요일 방문은 수락하되 자신이 있을 때만 출입해 달라고 요청하세요. 수리비를 승인한 것으로 오해되지 않게 범위를 확인하세요.","Shall I arrange the visit and tell the plumber to use the spare key if needed?",
          "Please arrange the Thursday inspection, but do not authorize entry while I am out. I can be there from ten to twelve. Also, please send me the findings and any proposed cost before treating this as approval for additional work.",
          ["점검 방문은 수락했다.","부재중 출입을 허가하지 않는다고 분명히 말했다.","추가 작업과 비용 승인은 별개라고 확인했다."],
          "수락하는 부분과 허가하지 않는 부분을 나누어 말합니다. 이 연습은 계약상 책임이나 비용 부담을 판정하지 않습니다.","관리인은 목요일 10~12시 점검을 제안했습니다. 실제 수리 내용과 비용은 아직 정해지지 않았습니다.")
      ]),
      scene("conv-en-3-deadline","동료와 보고서 범위와 기한 조정하기","보고서 작성 담당자","무조건 약속하지 않고 우선순위와 가능한 산출물의 범위를 합의하기",[
        say("오늘 받은 요청을 모두 넣으면 내일 마감을 지키기 어렵습니다. 가능한 부분과 시간이 더 필요한 부분을 나누어 제안하세요.","Could you add the regional breakdown and customer interviews to tomorrow's report?",
          "I can add the regional figures by tomorrow, but completing and checking the interviews would take another two days. Would you prefer a shorter report tomorrow with the interviews as a follow-up, or a complete version on Friday?",
          ["내일까지 가능한 부분을 구체적으로 밝혔다.","추가 시간이 필요한 작업을 구분했다.","기한·범위가 다른 두 대안을 제시했다."],
          "거절만 하기보다 시간과 범위의 교환 관계를 보여 줍니다. follow-up은 후속 자료나 작업을 가리킬 수 있습니다."),
        hear("상대가 우선적으로 원하는 것은?", "The board needs the regional figures tomorrow. Let's leave the interviews for Friday, but mark the first report as preliminary so nobody assumes it includes all the evidence.",
          ["내일 지역 수치를 먼저 받고 잠정 보고서임을 표시하기","모든 인터뷰를 검증 없이 내일 포함하기","내일 자료를 보내지 않고 금요일까지 기다리기","잠정 표시를 없애고 최종본으로 배포하기"],
          "지역 수치는 내일, 인터뷰는 금요일로 나누며 preliminary 표시가 요구됩니다."),
        say("합의한 범위와 날짜를 요약하고 내일 버전의 수신자 범위를 추가로 확인하세요.","That should work. Can you send it around when it is ready?",
          "To recap, I will send the regional figures tomorrow, clearly labeled preliminary, and add the checked interviews on Friday. When you say send it around, do you mean just the project team, or the board as well? I would like to confirm the audience before distributing a draft.",
          ["두 산출물의 범위와 날짜를 정확히 요약했다.","preliminary 표시를 유지했다.","send it around의 모호한 수신자 범위를 확인했다."],
          "말을 들은 대로 넓게 배포하기보다 audience를 확인하는 것이 이 상황의 핵심 후속 질문입니다.","내일은 지역 수치를 담은 잠정본, 금요일은 확인한 인터뷰를 추가한 자료로 합의했습니다.")
      ]),
      scene("conv-en-3-bill","취소한 구독의 청구 내역 문의하기","서비스 이용자","기록에 근거해 이의를 제기하고 환불 검토와 앞으로의 결제를 구분하기",[
        say("지난달 취소 요청 뒤에도 결제가 되었습니다. 날짜와 확인 메일을 근거로 검토를 요청하되 고의라고 단정하지 마세요.","Thank you for calling. What would you like us to look into?",
          "I requested cancellation on May third and received a confirmation email that day, but another payment was taken on June first. Could you compare the cancellation record with the billing record? I can forward the confirmation if that would help.",
          ["취소 요청과 결제 날짜를 구분했다.","확인 메일이라는 근거를 제시했다.","고의적 청구라고 단정하지 않고 기록 검토를 요청했다."],
          "look into는 조사·검토하다는 뜻입니다. 확인된 기록을 구체적으로 말하고 원인 판단은 검토 뒤로 남깁니다."),
        hear("상담원이 지금 확약한 것은?", "I have stopped future renewals. The June payment is under review, so I cannot promise a refund today. The billing team should send you an update within three business days.",
          ["앞으로의 자동 갱신을 중단했다.","6월 결제의 전액 환불을 승인했다.","환불금이 오늘 입금된다.","3일 뒤 반드시 환불이 완료된다."],
          "갱신 중단은 완료했지만 환불은 검토 중입니다. 3영업일 내 update는 처리 완료나 환불 보장이 아닙니다."),
        say("갱신 중단과 환불 검토를 구분해 재확인하고, 회신이 없을 때 후속 문의할 방법을 요청하세요.","Is there anything else I can do for you today?",
          "Could you email confirmation that future renewals are stopped and that the June payment is still being reviewed? Please also give me a case number and tell me whom to contact if I have not received an update after three business days.",
          ["갱신 중단과 환불 승인 여부를 혼동하지 않았다.","서면 확인과 문의 번호를 요청했다.","약속된 기간 뒤 회신이 없을 때의 문의 방법을 물었다."],
          "상대가 약속한 것만 되짚습니다. case number는 이후 상담에서 같은 건을 찾는 데 쓰는 문의 번호입니다.","상담원은 앞으로의 갱신 중단만 확정했습니다. 6월 결제는 검토 중이며 3영업일 안에 경과를 알려 줄 예정입니다.")
      ]),
      scene("conv-en-3-neighbors","늦은 시간 소음에 대해 이웃과 협의하기","아래층 주민","영향을 설명하고 상대 사정도 들으며 시험 가능한 합의를 만들기",[
        say("이웃에게 지난 사흘 밤 가구 끄는 소리로 잠을 설쳤다고 설명하고, 늦은 시간에는 줄일 방법을 함께 찾아 달라고 요청하세요.","Hi. You left a note asking to speak with me. Is something wrong?",
          "Thanks for talking with me. For the last three nights, I have heard furniture moving after eleven, and it has been waking me up. I realize you may not know how clearly the sound carries. Could we find a way to keep it down late at night?",
          ["관찰한 기간과 시간, 자신에게 미친 영향을 말했다.","상대의 의도를 추정해 비난하지 않았다.","협의할 수 있는 요청으로 마무리했다."],
          "상대를 noisy person이라고 규정하기보다 구체적인 소리와 영향을 말하면 요청이 명확해집니다."),
        hear("이웃이 설명한 사정과 제안은?", "I am sorry; I have been moving boxes after a late shift. I cannot finish everything today, but I can stop moving furniture after nine and ask a friend to help on Saturday afternoon.",
          ["야간 근무 뒤 짐을 옮겼으며 9시 이후 가구 이동을 멈추겠다고 한다.","오늘 모든 짐을 정리하고 이사 나가겠다고 한다.","토요일 밤 11시에 친구들과 작업하겠다고 한다.","소리가 들릴 리 없으니 아무것도 바꾸지 않겠다고 한다."],
          "일을 다 끝내겠다는 약속은 아니며 9시 이후 가구 이동 중단과 토요일 오후 도움을 제안했습니다."),
        say("제안을 받아들이고 일주일 뒤 다시 확인하자고 하세요. 급하게 소음이 생길 때 연락할 방법도 상대 동의를 얻어 정하세요.","Would that be a reasonable compromise?",
          "Yes, that would help. Let's try moving furniture only before nine and check in next week. If something unexpected comes up, would you be comfortable exchanging numbers so we can message each other first? I would only use it about the noise issue.",
          ["합의 내용을 시간과 행동으로 구체화했다.","다시 확인할 시점을 제안했다.","연락처 교환을 강요하지 않고 사용 목적도 한정했다."],
          "합의는 모호한 be quiet보다 구체적인 행동으로 정리합니다. 연락처를 받는 것도 상대의 동의를 구하는 요청으로 표현합니다.","이웃은 밤 9시 이후 가구를 옮기지 않고 토요일 오후에 나머지 짐을 정리하겠다고 제안했습니다.")
      ])
    ])
  ]);

  register("conv-ja","일본어 상황 대화","ja-JP",
    "가게의 짧은 응답부터 친구와의 조정, 창구·직장에서의 정중한 확인까지 연습합니다. 상대 발화와 내 답안 예시를 구분하고 상황별 기준으로 스스로 점검합니다.",[
    level("첫 대화","주문·계산·길 찾기·빌려 쓰기",[
      scene("conv-ja-1-cafe","카페에서 작은 따뜻한 차 주문하기","손님","크기와 온도를 말하고 주문의 오해를 바로잡기",[
        say("작은 따뜻한 홍차 한 잔을 주문하세요.","いらっしゃいませ。ご注文はお決まりですか。",
          "ホットの紅茶を、小さいサイズで一つお願いします。",["홍차를 紅茶로 말했다.","ホット와 小さいサイズ로 온도와 크기를 전달했다.","お願いします 등으로 정중히 부탁했다."],
          "ホット=따뜻한 음료, 紅茶=홍차입니다. 초보자는 紅茶を一つお願いします。부터 말한 뒤 크기를 덧붙여도 됩니다."),
        hear("음료를 받는 방법은?","お会計は三百円です。こちらでお支払いください。お飲み物は、あちらのカウンターでお渡しします。",
          ["여기서 계산하고 저쪽 카운터에서 받는다.","저쪽에서 계산하고 자리에 앉아 기다린다.","음료를 먼저 받고 나갈 때 계산한다.","직원이 음료를 건물 밖으로 가져다준다."],
          "こちらでお支払い는 이곳에서 결제, あちらのカウンターでお渡し는 저쪽 카운터에서 전달한다는 뜻입니다."),
        say("직원이 아이스 차를 건넵니다. 따뜻한 차를 주문했다고 정정하고 확인을 부탁하세요.","お待たせしました。アイスティーです。",
          "すみません。ホットの紅茶をお願いしたのですが、確認していただけますか。",["ホットの紅茶였다고 분명히 말했다.","すみません으로 부드럽게 말을 꺼냈다.","확인해 달라는 정중한 요청을 했다."],
          "～のですが는 상황을 설명하며 요청으로 이어 가는 완충 표현입니다. 잘못을 공격적으로 지적할 필요는 없습니다.","작은 따뜻한 홍차를 주문하고 결제했습니다. 직원이 얼음이 든 차를 내놓았습니다.")
      ],"紅茶(こうちゃ)=홍차, 一つ(ひとつ)=하나, 小さい(ちいさい)=작은."),
      scene("conv-ja-1-store","편의점에서 도시락 계산하기","손님","데우기와 봉투 요청을 구분해서 전달하기",[
        say("직원이 도시락을 데울지 묻습니다. 데워 달라고 답하세요.","お弁当は温めますか。",
          "はい、温めてください。",["はい로 요청에 응답했다.","温めてください로 데워 달라고 했다.","질문과 무관하게 봉투 이야기만 하지 않았다."],
          "温めますか는 데워 드릴까요라는 질문입니다. ～てください로 간단히 부탁할 수 있습니다."),
        hear("봉투를 받지 않을 때 어떻게 되나요?","袋は一枚五円です。袋なしでもよろしいですか。\nはい、袋はいりません。\nでは、お弁当とお箸をこのままお渡しします。",
          ["도시락과 젓가락을 봉투 없이 받는다.","5엔짜리 봉투를 무료로 받는다.","젓가락을 받을 수 없다.","도시락을 데울 수 없다."],
          "袋はいりません은 봉투가 필요 없다는 뜻입니다. 직원은 도시락과 젓가락을 그대로 건네겠다고 했습니다."),
        say("생각을 바꿔 봉투 한 장이 필요해졌습니다. 정정하고 추가 요금을 내겠다고 말하세요.","こちら、お弁当とお箸です。",
          "すみません。やはり袋を一枚お願いします。五円、お支払いします。",["봉투 한 장을 요청했다.","やはり 등으로 앞선 답을 바꾼다는 뜻을 전했다.","봉투가 유료임을 알고 있다고 표현했다."],
          "やはり는 생각한 뒤 역시 그렇게 하겠다고 변경할 때 쓸 수 있습니다. 一枚는 얇은 물건 한 장의 단위입니다.","처음에는 봉투가 필요 없다고 답했지만 가지고 갈 짐이 많습니다. 이 가게에서는 봉투 한 장이 5엔입니다.")
      ],"温める(あたためる)=데우다, 袋(ふくろ)=봉투, お箸(おはし)=젓가락."),
      scene("conv-ja-1-direction","역에서 도서관 방향 묻기","길을 묻는 방문자","도서관으로 나가는 출구를 확인하고 못 들은 말을 다시 요청하기",[
        say("역 직원에게 시립 도서관에 가려면 어느 출구로 나가야 하는지 물어보세요.","何かお困りですか。",
          "市立図書館に行きたいのですが、何番出口ですか。",["시립 도서관이 목적지라고 말했다.","출구 번호를 물었다.","のですが 등으로 요청을 자연스럽게 시작했다."],
          "何番出口ですか는 몇 번 출구입니까라는 뜻입니다. 단어가 막히면 図書館は何番出口ですか。처럼 짧게 말해도 됩니다."),
        hear("도서관에 가는 올바른 경로는?","三番出口を出て、右に曲がってください。左ではありません。図書館は郵便局の隣です。",
          ["3번 출구로 나가 오른쪽으로 간다.","3번 출구로 나가 왼쪽으로 간다.","2번 출구로 나가 오른쪽으로 간다.","우체국 안으로 들어간다."],
          "三番出口와 右가 핵심입니다. 左ではありません은 왼쪽이 아니라는 정정입니다."),
        say("상대가 빨리 말해 마지막 부분을 못 들었습니다. 천천히 한 번 더 말해 달라고 요청하세요.","郵便局の隣なので、すぐ分かると思います。",
          "すみません。最後のところを、もう一度ゆっくり言っていただけますか。",["못 들은 부분이 마지막 부분이라고 말했다.","한 번 더 말해 달라고 요청했다.","ゆっくり로 원하는 속도를 전했다."],
          "もう一度는 한 번 더, ゆっくり는 천천히입니다. 잘 못 들었을 때 추측해서 움직이기보다 확인하는 표현을 연습하세요.","3번 출구라는 말은 들었지만, 직원이 설명한 마지막 부분을 놓쳤습니다.")
      ],"図書館(としょかん)=도서관, 出口(でぐち)=출구, 右(みぎ)=오른쪽."),
      scene("conv-ja-1-class","수업 전에 친구에게 지우개 빌리기","친해진 같은 반 친구","친구 사이의 자연스러운 부탁과 반환 약속을 말하기",[
        say("친한 같은 반 친구에게 지우개를 잠깐 빌려 달라고 말하세요.","どうしたの。何か忘れた？",
          "消しゴム、ちょっと貸してくれる？",["빌릴 물건이 지우개라고 말했다.","친한 친구에게 어울리는 부탁을 했다.","상대가 거절할 수 있는 질문형으로 말했다."],
          "친한 친구에게 貸してくれる？는 자연스럽습니다. 처음 만난 사람이나 선생님에게는 貸していただけますか。처럼 정중하게 바꿉니다."),
        hear("친구는 언제 돌려달라고 하나요?","いいよ。ただ、次の授業で使うから、休み時間が終わるまでに返してね。",
          ["쉬는 시간이 끝날 때까지","오늘 집에 갈 때","내일 첫 수업 전에","다음 주까지"],
          "～までに는 그때까지라는 기한입니다. 친구는 다음 수업에 필요하므로 쉬는 시간 종료 전 반환을 요청합니다."),
        say("반환 기한을 들었습니다. 고맙다고 하고 언제 돌려줄지 확인해 주세요.","これで大丈夫？",
          "うん、ありがとう。休み時間が終わる前に返すね。",["친구에게 감사했다.","쉬는 시간 종료 전에 돌려주겠다고 약속했다.","친한 사이에 맞는 말투를 유지했다."],
          "返すね는 돌려줄게라는 뜻입니다. 상대가 제시한 기한을 되짚으면 짧은 대화에서도 오해를 줄일 수 있습니다.","친구는 다음 수업에서 지우개를 써야 하므로 쉬는 시간이 끝나기 전에 돌려달라고 했습니다.")
      ],"消しゴム(けしゴム)=지우개, 貸す(かす)=빌려주다, 返す(かえす)=돌려주다.")
    ]),
    level("이어지는 대화","예약 확인·전화 변경·택배·친구와 조정",[
      scene("conv-ja-2-hotel","호텔에서 예약 정보의 오해 풀기","예약한 투숙객","예약 증거를 제시하고 금연실 배정 여부를 다시 확인하기",[
        say("체크인하며 예약자 이름을 말하고 금연실을 예약했다고 알려 주세요.","ご予約のお名前をお願いいたします。",
          "キム・ミナです。禁煙のお部屋を予約しています。",["예약자 이름을 밝혔다.","禁煙の部屋라고 객실 조건을 전달했다.","です・ます체로 직원에게 말했다."],
          "禁煙은 금연, 喫煙은 흡연입니다. 이름은 실제 예약 표기와 맞추어 말하는 연습을 해도 좋습니다."),
        hear("직원이 지금 설명한 문제는?","申し訳ありません。キム様のお名前が二件ありまして、一件は喫煙、もう一件は禁煙になっています。予約番号を確認させていただけますか。",
          ["같은 이름의 예약이 두 건 있어 예약 번호를 확인해야 한다.","금연실 예약은 모두 취소되었다.","예약 번호가 없어도 흡연실만 배정할 수 있다.","체크인이 내일로 변경되었다."],
          "同名 예약 두 건을 구분해야 하는 상황입니다. 금연실이 없다고 단정한 것은 아닙니다."),
        say("예약 확인 메일을 보여 주겠다고 하고, 번호를 확인한 뒤 금연실인지 다시 알려 달라고 요청하세요.","確認メールはお持ちでしょうか。",
          "はい、こちらのメールです。予約番号は七、二、四、八です。確認できましたら、禁煙のお部屋で間違いないか教えていただけますか。",
          ["확인 메일 또는 예약 번호를 제시했다.","확인 뒤 금연실 여부를 다시 알려 달라고 했다.","아직 확인되지 않은 배정을 확정된 것으로 말하지 않았다."],
          "～で間違いないか로 중요한 조건이 맞는지 재확인할 수 있습니다. 숫자는 알아듣기 쉽게 한 자리씩 말해도 됩니다.","같은 이름의 예약이 두 건 있습니다. 당신의 예약 번호는 7248이며 확인 메일을 가지고 있습니다.")
      ]),
      scene("conv-ja-2-phone","전화로 치과 예약 변경하기","예약자","기존 예약과 새 시간을 명확히 구분하고 대체 예약을 확인하기",[
        say("내일 오전 10시 예약을 같은 날 오후로 바꾸고 싶다고 전화하세요.","はい、みどり歯科です。",
          "明日の午前十時に予約しているキムですが、同じ日の午後に変更できますか。",["기존 예약 날짜와 오전 10시를 말했다.","자신을 식별할 이름을 밝혔다.","같은 날 오후로 변경 가능한지 물었다."],
          "予約している～ですが로 자신의 예약을 특정한 뒤 요청을 이어 갈 수 있습니다. 이 상황은 예약 변경만 다룹니다."),
        hear("지금 확정 가능한 예약은?","明日の午後でしたら、三時半が空いています。五時はキャンセル待ちになりますので、今の時点ではお約束できません。",
          ["내일 오후 3시 30분","내일 오후 5시","오늘 오후 3시 30분","모레 오전 10시"],
          "三時半은 3시 30분입니다. 5시는 취소 대기이며 확약할 수 없다는 점을 구분하세요."),
        say("오후 3시 30분으로 변경하고, 오전 예약이 대체되는지 마지막으로 확인하세요.","三時半に変更してよろしいでしょうか。",
          "はい、お願いします。明日の午後三時半ですね。午前十時の予約は取り消しになる、ということでよろしいですか。",
          ["새 날짜와 오후 시간을 다시 말했다.","오전 10시 예약이 취소되는지 확인했다.","두 예약을 동시에 유지하려는 요청으로 말하지 않았다."],
          "～ということでよろしいですか는 합의 내용을 정중하게 확인하는 표현입니다.","직원은 내일 오후 3시 30분은 가능하고 오후 5시는 취소 대기라고 설명했습니다.")
      ]),
      scene("conv-ja-2-parcel","택배 재배송 시간과 수령 방법 정하기","수령인","시간대의 의미를 듣고 허가하지 않은 현관 앞 보관을 방지하기",[
        say("부재중 알림을 보고 재배송을 요청합니다. 내일 저녁에 받을 수 있는지 물어보세요.","再配達のご依頼ですね。ご希望の日時を教えてください。",
          "明日の夕方に受け取りたいのですが、指定できる時間帯はありますか。",["내일 저녁을 희망한다고 말했다.","선택 가능한 시간대를 질문했다.","정확한 시각을 보장받았다고 가정하지 않았다."],
          "時間帯는 한 시각이 아니라 시간 구간입니다. 配達 시간을 정확한 분 단위로 약속받은 것으로 오해하지 않도록 합니다."),
        hear("직원이 제시한 시간과 방법은?","明日は十八時から二十時の枠が空いています。ただし、十八時ちょうどの到着はお約束できません。不在の場合は持ち戻ります。",
          ["내일 18~20시 사이이며 부재중이면 다시 가져간다.","내일 정확히 18시에 도착하고 현관 앞에 둔다.","오늘 18~20시 사이에 도착한다.","부재중이면 이웃에게 자동으로 맡긴다."],
          "18시 정각은 약속하지 않았습니다. 持ち戻ります는 배달하지 못한 물건을 다시 가져간다는 뜻입니다."),
        say("18~20시 시간대를 수락하세요. 직접 받겠다고 하고 현관 앞에는 두지 말아 달라고 요청하세요.","では、その時間帯でよろしいですか。",
          "はい、明日の十八時から二十時でお願いします。直接受け取りますので、玄関前には置かないでください。",["날짜와 시간 구간을 정확히 수락했다.","직접 수령할 뜻을 밝혔다.","현관 앞에 놓는 것은 허가하지 않는다고 말했다."],
          "置かないでください는 두지 말아 달라는 요청입니다. 부재중 처리 방식은 임의로 바꾸지 말고 필요한 조건을 분명히 전달하세요.","이 연습의 배송 담당자는 내일 18~20시 구간만 제안했습니다. 현관 앞 보관에는 동의하지 않았습니다.")
      ]),
      scene("conv-ja-2-friend","친구와 약속 장소와 도착 시간 다시 정하기","친구","지각을 알리고 모호한 출구 이름을 구체적으로 확인하기",[
        say("전철이 늦어 10분 정도 늦을 것 같습니다. 친구에게 사과하고 예상 도착 시간을 알려 주세요.","もう駅に着いたよ。今どの辺？",
          "ごめん、電車が遅れていて、あと十分くらいかかりそう。待たせてごめんね。",["지연 이유를 간단히 말했다.","あと十分くらい로 예상 시간을 전했다.","친구에게 기다리게 한 점을 사과했다."],
          "～かかりそう는 시간이 그 정도 걸릴 것 같다는 예상입니다. 정확하지 않은 도착 시간을 확정적으로 약속하지 않아도 됩니다."),
        hear("친구는 어디에서 기다리겠다고 하나요?","分かった。じゃあ、東口の改札を出たところで待ってるね。バス乗り場まで行かなくていいよ。",
          ["동쪽 출구 개찰구를 나온 곳","버스 승강장 안","서쪽 출구 개찰구 안","역 앞 카페의 2층"],
          "東口の改札を出たところ가 장소이며 バス乗り場까지는 가지 말라고 했습니다."),
        say("동쪽 출구가 두 곳 보여 헷갈립니다. 친구가 말한 출구가 큰 시계 아래인지 확인하세요.","改札を出たら、すぐ見えると思うよ。",
          "東口って、大きな時計がある方で合ってる？東口の表示が二つ見えるから、念のため確認したいんだ。",
          ["어느 동쪽 출구인지 구체적인 표지로 확인했다.","헷갈리는 이유를 짧게 설명했다.","친구 사이에 맞는 자연스러운 말투를 썼다."],
          "～で合ってる？는 그게 맞아?라는 확인입니다. 念のため는 혹시 모르니 확인한다는 뜻입니다.","친구는 동쪽 출구 개찰구 밖에서 기다립니다. 당신 눈에는 동쪽 출구 표시가 두 곳 보이고 한쪽에 큰 시계가 있습니다.")
      ])
    ]),
    level("복잡한 상황","주거 수리·직장 조정·행정 창구·환불 문의",[
      scene("conv-ja-3-repair","관리 회사와 누수 점검 범위 확인하기","세입자","관찰한 사실을 보고하고 출입·추가 작업의 허가 범위를 나누어 말하기",[
        say("어젯밤 비 이후 천장에 얼룩이 생겼다고 관리 회사에 알리세요. 원인은 단정하지 말고 사진과 점검 요청을 전달하세요.","どのような状態か、いつ気づかれたか教えていただけますか。",
          "昨夜の雨の後、寝室の天井にしみができていることに気づきました。写真はありますが、水がどこから来ているかは分かりません。一度点検していただけますか。",
          ["관찰 시점과 장소·상태를 구체적으로 말했다.","누수 원인을 확인했다고 단정하지 않았다.","사진이 있다는 점과 점검 요청을 전했다."],
          "사실과 추측을 분리해서 보고합니다. しみ는 얼룩, 天井는 천장입니다."),
        hear("관리 회사가 현재 확정할 수 있는 범위는?","木曜日の十時から十二時に点検に伺えます。修理の内容と費用は、確認してからのご案内になります。ご不在でしたら、事前に許可をいただいた場合に限り、合鍵で入室します。",
          ["목요일 10~12시 점검은 가능하지만 수리 내용·비용은 확인 뒤 안내한다.","목요일까지 모든 수리를 무료로 완료한다.","부재중이면 허가와 관계없이 열쇠로 들어간다.","현재 모든 원인과 수리 비용이 확정되었다."],
          "점검 일정과 실제 수리·비용은 분리되어 있습니다. 예비 열쇠로 들어가는 것은 사전 허가를 받은 경우에 한정됩니다."),
        say("점검은 수락하되 자신이 있을 때만 출입해 달라고 하세요. 추가 작업은 내용을 안내받고 판단하겠다고 범위를 정하세요.","点検を手配して、必要に応じてそのまま作業を進めてもよろしいでしょうか。",
          "木曜日の点検はお願いいたします。当日は在宅しますので、不在時の入室は許可しません。追加の作業については、内容と費用をご説明いただいてから判断したいので、点検だけの依頼として扱っていただけますか。",
          ["점검 일정은 수락했다.","부재중 출입에는 허가하지 않는다고 명확히 말했다.","점검과 추가 작업 승인을 구분했다."],
          "정중한 말투를 유지해도 허가 범위를 모호하게 만들 필요는 없습니다. 이 상황은 법적 비용 책임을 판단하는 연습이 아닙니다.","목요일 10~12시 점검을 제안받았습니다. 원인·수리 내용·비용은 아직 확정되지 않았습니다.")
      ]),
      scene("conv-ja-3-work","상사와 자료 제출 범위와 기한 조정하기","자료 작성 담당자","가능한 작업과 검증이 필요한 작업을 분리하고 배포 범위를 확인하기",[
        say("내일까지 매출 표는 가능하지만 인터뷰 검증에는 이틀이 더 필요합니다. 우선순위를 물으며 대안을 제시하세요.","明日の資料に、地域別の売上と顧客インタビューも追加できますか。",
          "地域別の売上は明日までに追加できますが、インタビューの内容確認には、あと二日ほど必要です。明日は売上のみの暫定版を出し、金曜日に確認済みの内容を追加する形でもよろしいでしょうか。",
          ["내일까지 가능한 자료를 명시했다.","확인이 필요한 부분과 추가 시간을 설명했다.","잠정본과 후속본이라는 실행 가능한 대안을 제안했다."],
          "검증되지 않은 내용을 무조건 넣겠다고 약속하지 않습니다. 暫定版은 잠정본, 確認済み는 확인 완료를 뜻합니다."),
        hear("상사의 요청을 정확히 요약한 것은?","その形でお願いします。ただ、明日の資料はプロジェクト内だけに共有してください。役員向けには、インタビューの確認が終わってから私から説明します。",
          ["내일 자료는 프로젝트 내부만 공유하고 임원 설명은 확인 후 상사가 한다.","내일 잠정본을 모든 임원에게 직접 보낸다.","프로젝트 팀에도 금요일 전에는 아무 자료도 보내지 않는다.","인터뷰 검증을 생략하고 오늘 최종본을 보낸다."],
          "プロジェクト内だけ와 私から説明가 배포·설명 담당을 한정합니다. 모든 사람에게 보내라는 뜻이 아닙니다."),
        say("합의한 일정과 공유 범위를 되짚으세요. 다른 부서에서 자료를 요청하면 누구에게 확인해야 하는지도 물어보세요.","ほかに確認しておきたいことはありますか。",
          "明日は売上のみの暫定版をプロジェクト内に共有し、金曜日に確認済みのインタビューを追加します。もし他部署から資料の依頼があった場合は、私から送る前に、まず課長に確認するという理解でよろしいでしょうか。",
          ["두 날짜와 자료 범위를 정확히 요약했다.","내부 공유라는 제한을 유지했다.","예외 요청이 오면 먼저 확인할 경로를 질문했다."],
          "업무 대화에서는 승낙 뒤에도 다른 부서의 요청처럼 경계 상황을 확인하면 재작업을 줄일 수 있습니다.","내일은 프로젝트 내부에만 잠정본을 공유합니다. 임원 설명은 확인 완료 후 상사가 직접 합니다. 상대는 과장입니다.")
      ]),
      scene("conv-ja-3-counter","행정 창구에서 서로 다른 증명서 확인하기","방문 신청자","제출처가 요구한 서류와 발급 가능한 서류를 구분하고 확인 전 신청을 보류하기",[
        say("제출처 안내에 서류 이름이 분명하지 않습니다. 문구를 보여 주며 어떤 증명서가 맞는지 확인하고 싶다고 설명하세요.","本日はどの証明書をご希望ですか。",
          "提出先の案内に『住所が確認できる書類』とだけ書かれていて、証明書の種類が分かりません。この案内を見ていただいて、こちらで発行できるものを教えていただけますか。",
          ["어떤 부분이 불명확한지 제출처 문구를 인용했다.","안내문을 보여 주겠다고 했다.","창구에서 확인 가능한 발급 종류를 요청했다."],
          "서류 이름을 임의로 정하지 않고 모호한 표현을 그대로 제시해 확인합니다. 이 창구의 조건은 연습용이며 실제 행정 요건을 대신하지 않습니다."),
        hear("이 연습의 창구 직원은 무엇을 확인하라고 하나요?","こちらでは二種類の証明書を発行できますが、どちらを受け付けるかは提出先によって異なります。発行手数料は返金できませんので、申請前に提出先へ確認されることをお勧めします。",
          ["신청 전에 제출처가 어떤 종류를 받는지 확인해야 한다.","창구가 어떤 종류든 제출처의 수락을 보장한다.","발급 후 맞지 않으면 수수료를 무조건 돌려받는다.","두 종류를 모두 발급받아야만 접수된다."],
          "발급 가능과 제출처의 수락 가능은 다릅니다. 이 연습에서는 수수료 환불이 안 되므로 신청 전 확인을 권합니다."),
        say("지금 신청하지 않고 제출처에 먼저 확인하겠다고 하세요. 문의할 때 사용할 정확한 서류 명칭을 메모해 달라고 부탁하세요.","このままどちらかを申請されますか。",
          "いったん申請は保留にして、提出先に確認します。問い合わせるときに間違えないよう、二種類の正式な名称をメモしていただくことはできますか。",
          ["현시점의 신청은 보류한다고 분명히 말했다.","제출처 확인이 필요함을 이해하고 답했다.","추후 확인에 쓸 정확한 명칭을 요청했다."],
          "～よう는 ~하지 않도록이라는 목적을 나타낼 수 있습니다. 보류와 최종 취소도 구분해서 표현하세요.","창구는 두 종류를 발급할 수 있지만 제출처가 무엇을 받는지는 확인하지 못합니다. 발급 수수료는 환불되지 않는다는 안내를 받았습니다.")
      ]),
      scene("conv-ja-3-refund","숙박 취소와 환불 검토 결과 문의하기","취소 요청자","접수 사실·승인·환불 완료를 구분하고 다음 안내를 확인하기",[
        say("5월 3일 취소 접수 메일을 받았지만 환불 결과가 없습니다. 접수 사실을 말하고 현재 상태를 확인해 달라고 요청하세요.","お問い合わせの内容をお聞かせください。",
          "五月三日にキャンセルを受け付けたというメールをいただいたのですが、その後の返金について案内がありません。予約番号は六、八、二、一です。現在どの段階か確認していただけますか。",
          ["취소 접수일과 메일을 구체적으로 밝혔다.","예약 식별 번호를 전달했다.","환불 승인을 이미 받았다고 단정하지 않고 상태를 물었다."],
          "受け付けた는 접수했다는 뜻이며 승인·입금 완료와 같지 않습니다. 먼저 상태를 정확히 확인합니다."),
        hear("상담원이 현재 확약한 내용은?","キャンセルの受け付けは確認できました。返金の可否と金額は担当部署で確認中ですので、現時点ではお約束できません。三営業日以内に、状況をメールでご案内します。",
          ["3영업일 이내에 처리 상황을 이메일로 안내한다.","3일 안에 반드시 전액을 입금한다.","취소 접수 자체가 확인되지 않았다.","환불 불가로 최종 결정되었다."],
          "확인 중인 것은 환불 가능 여부와 금액입니다. 約束한 것은 경과 안내이며 환불 완료가 아닙니다."),
        say("안내 약속과 미확정 사항을 구분해 확인하고, 기한 내 메일이 없을 때 문의할 번호나 경로를 요청하세요.","ほかにご質問はございますか。",
          "返金の可否はまだ確認中で、三営業日以内に状況のメールをいただける、ということですね。もしその間に連絡がなかった場合、今回の問い合わせ番号と、改めて連絡する窓口を教えていただけますか。",
          ["환불은 아직 미확정이라고 정확히 요약했다.","3영업일 이내의 약속을 경과 안내로 표현했다.","후속 문의 번호와 연락 경로를 요청했다."],
          "상대가 말한 약속을 더 강한 보장으로 바꾸지 않는 것이 중요합니다. ～ということですね로 자신의 이해를 확인할 수 있습니다.","상담원은 취소 접수는 확인했으나 환불 여부와 금액은 검토 중이라고 했습니다. 3영업일 안에 상황을 이메일로 알려 주겠다고 했습니다.")
      ])
    ])
  ]);

  // Each branch is a new partner turn and communicative task, not a synonym toggle.
  const branch = (label,audio,prompt,model,criteria,explain) =>
    ({label,audio,prompt,model,criteria,explain});
  const forks = {
    "conv-en-1-cafe": ["따뜻한 차로 교환 요청", branch("아이스 차를 받되 가격 확인",
      "Would you rather keep this iced tea? It is a different price.",
      "아이스 차를 받아도 좋다고 말하고, 이미 결제한 금액과 차이가 있는지 물어보세요.",
      "I can keep the iced tea. Is there a price difference? I have already paid.",
      ["아이스 차를 받는 데 동의했다.","가격 차이를 질문했다.","이미 결제했다는 사실을 말했다."],
      "keep은 지금 받은 음료를 그대로 받겠다는 뜻입니다. 가격이 같다고 추정하지 않고 difference를 확인합니다.")],
    "conv-en-1-shop": ["빵 하나만 사기", branch("큰 빵의 다음 입고 확인",
      "We only have the small loaves today. Would you like one?",
      "작은 빵은 하나만 사고, 큰 통밀빵이 언제 다시 들어오는지 물어보세요.",
      "One small loaf, please. When will you have the large whole-wheat loaves again?",
      ["오늘 살 작은 빵은 하나로 한정했다.","큰 통밀빵의 재입고 시점을 물었다.","오늘 큰 빵이 있다고 말하지 않았다."],
      "When will you have ... again?은 재입고 시점을 묻습니다. 오늘의 구매 수량과 다음번에 찾을 물건을 나누어 말하세요.")],
    "conv-en-1-bus": ["정류장 이름 다시 듣기", branch("내릴 때 알려 달라고 부탁",
      "Market Street is the fifth stop. I am getting off there too.",
      "Market Street에서 함께 내리는 사람에게, 도착하면 알려 줄 수 있는지 부탁하세요.",
      "Could you let me know when we reach Market Street, please?",
      ["도움을 받을 정류장을 정확히 말했다.","도착할 때 알려 달라고 부탁했다.","상대가 반드시 도와야 한다는 명령으로 말하지 않았다."],
      "let me know when ...은 해당 시점에 알려 달라는 부탁입니다. 버스 안내를 대신 보장받은 것으로 생각하지는 않습니다.")],
    "conv-en-1-neighbor": ["이번 초대 거절하고 다음 기약", branch("일을 마친 뒤 합류 가능 여부 묻기",
      "We may stay until noon. Would joining us later work for you?",
      "토요일 오전에는 일한다고 밝히고, 일이 일찍 끝나면 연락하고 합류해도 되는지 물어보세요.",
      "I work that morning. If I finish early, can I message you and join you later?",
      ["토요일 오전에 일한다는 제약을 유지했다.","일찍 끝날 때라는 조건을 붙였다.","나중에 연락하고 합류할 수 있는지 물었다."],
      "If I finish early로 아직 확정되지 않은 가능성을 말합니다. 늦게 가도 된다는 제안을 곧바로 참석 약속으로 바꾸지 않습니다.")],
    "conv-en-2-hotel": ["안뜰 방을 기다리며 짐 맡기기", branch("기다리지 않고 현재 방 선택",
      "The road-facing room is available now. Would you prefer to check in immediately?",
      "지금 쓸 수 있는 도로 쪽 방을 선택하되, 창문을 닫았을 때 소음이 어떤지 먼저 확인하세요.",
      "I would prefer to check in now. Before I decide, could you tell me how quiet the road-facing room is with the windows closed?",
      ["바로 체크인하고 싶다는 우선순위를 밝혔다.","현재 가능한 방이 도로 쪽임을 유지했다.","선택 확정 전에 소음 정보를 질문했다."],
      "시간과 조용함 중 무엇을 우선하는지 바꾸는 선택입니다. 방음 성능을 직접 확인한 것처럼 단정하지 않고 직원에게 묻습니다.")],
    "conv-en-2-train": ["기존 열차표로 대체 버스 타기 확인", branch("택시와 버스의 소요 시간 비교",
      "The next replacement bus leaves in twenty minutes. There is also a taxi rank by the front entrance.",
      "2시 공항 도착 기한을 다시 알리고, 택시가 더 빠를지와 택시 타는 곳을 확인하세요.",
      "I need to reach the airport by two. Would a taxi be quicker than waiting for the bus, and is the taxi rank outside the front entrance?",
      ["2시까지라는 도착 기한을 유지했다.","기다리는 시간을 포함해 두 방법을 비교했다.","택시 승차 장소를 확인했다."],
      "by two는 도착 기한입니다. 더 빠를 것이라고 단정하거나 교통 상황을 보장해 달라고 하지 않고 비교할 정보를 묻습니다.")],
    "conv-en-2-appointment": ["가능한 오후 예약 확정", branch("변경을 보류하고 기존 예약 유지",
      "Two thirty is the only confirmed afternoon slot. Would you like to keep your original appointment instead?",
      "오후 시간이 맞지 않으므로 내일 오전 9시 예약을 유지하고 취소 대기에는 넣지 말아 달라고 하세요.",
      "I will keep my nine o'clock appointment tomorrow. Please do not put me on the cancellation list. Could you confirm that nothing has changed?",
      ["기존 오전 9시 예약을 유지했다.","취소 대기 등록을 원하지 않는다고 말했다.","예약이 변경되지 않았는지 확인했다."],
      "keep my appointment는 기존 예약을 유지한다는 뜻입니다. 변경 요청을 보류한 것과 예약 자체를 취소한 것을 구별합니다.")],
    "conv-en-2-food": ["포장 샐러드 표시 확인", branch("이번 주문을 보류하고 식당 나가기",
      "We cannot promise that any freshly prepared dish avoids cross-contact. Would you like more time to decide?",
      "확인되지 않은 음식을 주문하지 않겠다고 말하고, 이번 주문은 하지 않겠다고 정중히 마무리하세요.",
      "Thank you for checking. I will not order food here today because I cannot confirm what I need. Please cancel the noodles request; I have not placed another order.",
      ["확인되지 않은 음식을 안전하다고 판단하지 않았다.","오늘 주문하지 않겠다고 명확히 말했다.","국수 요청과 새 주문의 상태를 정리했다."],
      "정보를 확인한 결과 주문을 진행하지 않는 선택입니다. 이 말은 다른 식당이나 포장 식품의 안전성을 대신 판단하는 표현이 아닙니다.")],
    "conv-en-3-repair": ["목요일 재실 점검만 허가", branch("목요일 대신 다른 점검 시간 요청",
      "The Thursday slot is still available, but we can look for another visit if you cannot be home.",
      "목요일에는 재실할 수 없다고 하고 다른 점검 시간을 요청하세요. 일정 확정 전 출입 허가나 추가 수리를 승인하지 마세요.",
      "I cannot be home during that Thursday window. Could you offer an alternative inspection time? Until we agree on it, please do not authorize entry or additional work. I would like to review the findings and any proposed cost separately.",
      ["목요일 재실이 어렵다고 밝혔다.","다른 점검 시간을 요청했다.","일정·출입·추가 비용 승인을 구분했다."],
      "방문 자체를 거절하는 대신 가능한 일정을 다시 찾습니다. 점검 제안이 수리비나 부재중 출입에 대한 포괄적 동의가 되지 않게 말합니다.")],
    "conv-en-3-deadline": ["배포 대상 먼저 확인", branch("검토자를 정해 잠정본 먼저 공유",
      "Please send the preliminary figures to me first. I will decide when the board should see them.",
      "내일 잠정 수치 자료를 동료에게 먼저 보내겠다고 확인하고, 검토 의견을 언제까지 받을 수 있는지 물어보세요.",
      "I will send the preliminary regional figures to you tomorrow and hold off on wider distribution. The checked interviews will follow on Friday. When could you return comments on the first draft so I can plan any revisions?",
      ["내일과 금요일의 자료 범위를 유지했다.","우선 수신자를 상대 한 명으로 한정했다.","수정 계획에 필요한 검토 기한을 질문했다."],
      "hold off on distribution은 배포를 잠시 보류한다는 뜻입니다. 검토자에게 먼저 보내는 것과 임원에게 최종 배포하는 일을 분리합니다.")],
    "conv-en-3-bill": ["서면 확인과 후속 문의 번호 요청", branch("검토 자료를 보내는 안전한 경로 확인",
      "The billing team may need a copy of your cancellation email. Please do not read any card details over this call.",
      "환불 검토 중임을 확인하고 취소 메일을 보낼 공식 경로와 필요한 최소 정보를 물어보세요. 카드 정보는 읽지 마세요.",
      "I understand that the June payment is still under review and future renewals have stopped. What official channel should I use to send the cancellation email, and which details do you need? I will leave out unrelated personal and card information.",
      ["갱신 중단과 환불 검토를 구별했다.","공식 자료 제출 경로와 필요한 정보를 질문했다.","불필요한 개인정보를 보내겠다고 하지 않았다."],
      "검토를 빠르게 하려고 모든 정보를 공개할 필요는 없습니다. 이미 완료된 갱신 중단을 재확인하면서 제출 경로와 자료 범위를 구체화합니다.")],
    "conv-en-3-neighbors": ["연락처 교환 후 시험 합의", branch("연락처 대신 문 앞 메모로 확인",
      "I would rather not exchange phone numbers. Could we use notes for this and talk again next week?",
      "연락처 교환을 원하지 않는 뜻을 존중하세요. 밤 9시 기준을 유지하고 급한 상황에는 메모로 알린 뒤 일주일 후 확인하자고 하세요.",
      "Of course; there is no need to exchange numbers. Let's keep furniture moving to before nine. We can leave a note if something unexpected comes up and check in next week to see whether the arrangement is working for both of us.",
      ["연락처 제공을 거절할 권리를 존중했다.","밤 9시 이전이라는 합의 기준을 유지했다.","메모와 다음 주 확인이라는 대안을 제안했다."],
      "같은 소음 문제도 연락 방식에 따라 후속 대화가 달라집니다. 연락처 없이도 지킬 수 있는 행동·시간·재확인 약속을 정리합니다.")],
    "conv-ja-1-cafe": ["따뜻한 차로 정정 요청", branch("받은 아이스 차로 주문 변경",
      "ホットにお取り替えしますか。それとも、こちらのアイスになさいますか。",
      "이번에는 아이스 차를 받겠다고 바꾸고, 작은 크기인지 확인하세요.",
      "では、今回はアイスでお願いします。これは小さいサイズですか。",
      ["이번에는 아이스로 바꾼다고 말했다.","작은 크기인지 물었다.","원래부터 아이스를 주문했다고 말하지 않았다."],
      "今回は로 이번 선택임을 한정합니다. 바꿔 받기와 지금 받은 음료로 주문을 변경하는 의도를 구분해서 전달하세요.")],
    "conv-ja-1-store": ["봉투 한 장 추가 요청", branch("큰 봉투에 모두 들어가는지 확인",
      "大きい袋も一枚五円です。全部まとめてお入れしますか。",
      "큰 봉투 한 장에 모두 넣어 달라고 하고, 봉투 값을 추가로 내겠다고 말하세요.",
      "大きい袋を一枚お願いします。全部一緒に入れてください。五円、お支払いします。",
      ["큰 봉투 한 장을 선택했다.","물건을 함께 넣어 달라고 요청했다.","봉투 추가 요금을 내겠다고 말했다."],
      "一緒に는 함께라는 뜻입니다. 물건의 수와 봉투 수를 혼동하지 않고、袋を一枚로 필요한 봉투 수를 특정합니다.")],
    "conv-ja-1-direction": ["마지막 설명 천천히 다시 듣기", branch("지도에서 위치 가리켜 달라고 하기",
      "よろしければ、この地図でご案内しましょうか。",
      "지도 안내를 부탁하고, 3번 출구와 도서관을 각각 가리켜 달라고 하세요.",
      "はい、お願いします。三番出口と図書館を、この地図で教えていただけますか。",
      ["지도 안내를 받겠다고 응답했다.","3번 출구와 도서관 둘 다 확인했다.","새로운 출구 번호를 임의로 말하지 않았다."],
      "말을 반복해서 듣는 대신 지도라는 다른 수단을 요청합니다. 기존에 들은 三番出口를 유지하며 목적지 위치까지 확인하세요.")],
    "conv-ja-1-class": ["쉬는 시간 안에 반환 약속", branch("친구가 바로 쓰도록 먼저 돌려주기",
      "ごめん、今もちょっと使いたくなった。先に使ってもいい？",
      "친구가 지금 필요하다고 합니다. 먼저 돌려주고, 사용이 끝나면 다시 잠깐 빌려도 되는지 물어보세요.",
      "うん、先に使って。終わったら、またちょっと借りてもいい？",
      ["지금은 친구가 먼저 쓰도록 돌려주었다.","사용 후 다시 빌려도 되는지 물었다.","정해 둔 반환 기한을 넘겨 쓰겠다고 하지 않았다."],
      "먼저 빌렸다고 계속 사용할 권리가 있는 것은 아닙니다. 先に와 終わったら로 차례와 시점을 간단하게 조정합니다.")],
    "conv-ja-2-hotel": ["확인 메일로 금연 예약 확인", branch("휴대전화 대신 예약 번호로 조회",
      "メールの画面が開けなければ、予約番号だけでもお調べできます。",
      "메일 화면을 지금 열 수 없다고 하고 예약 번호 7248로 조회해 달라고 하세요. 확인 뒤 금연실 여부도 알려 달라고 하세요.",
      "今メールが開けないので、予約番号の七、二、四、八で調べていただけますか。確認後、禁煙のお部屋かどうかも教えてください。",
      ["메일을 볼 수 없는 현재 상황을 말했다.","예약 번호 7248을 정확히 제시했다.","조회와 금연실 확인을 구별해 요청했다."],
      "확인 메일을 가지고 있어도 화면이 열리지 않을 수 있습니다. 번호를 한 자리씩 전달해 동일 이름 예약과 구별하는 다른 확인 방법을 씁니다.")],
    "conv-ja-2-phone": ["오후 예약으로 확정 변경", branch("오전 예약 유지하고 대기 등록 거절",
      "午後三時半が難しければ、午前十時のご予約をそのまま残すこともできます。",
      "오후 3시 30분은 어렵다고 하고 내일 오전 10시 예약을 그대로 유지하세요. 취소 대기 등록은 원하지 않는다고 하세요.",
      "三時半は難しいので、明日の午前十時の予約をそのままお願いします。キャンセル待ちへの登録は不要です。変更なしでよろしいですね。",
      ["오후 시간으로 변경하지 않았다.","내일 오전 10시를 다시 말했다.","취소 대기 등록과 기존 예약 유지를 구분했다."],
      "そのまま로 현재 예약을 유지한다고 표현합니다. 오후 예약을 거절하는 것이 기존 예약 취소로 해석되지 않도록 재확인합니다.")],
    "conv-ja-2-parcel": ["제안된 시간에 직접 수령", branch("그 시간은 보류하고 다른 날 문의",
      "十八時から二十時が難しければ、別の日の空きもお調べします。",
      "내일 제안된 시간에는 어렵다고 하고 모레 저녁의 가능한 시간대를 물어보세요. 변경 전에는 내일 배송을 확정하지 마세요.",
      "明日の十八時から二十時は難しいです。明後日の夕方に空いている時間帯はありますか。確認できるまで、明日の枠は確定しないでください。",
      ["내일 시간대 수락을 보류했다.","모레 저녁의 가능한 시간대를 질문했다.","이미 새 배송이 확정된 것처럼 말하지 않았다."],
      "시간대를 제안받은 것과 그 시간대에 동의한 것은 다릅니다. 다른 날을 묻고 확인 전 확정하지 말아 달라는 조건을 전달합니다.")],
    "conv-ja-2-friend": ["시계가 있는 출구인지 확인", branch("현재 표지판 위치를 설명하고 와 달라고 하기",
      "場所が分かりにくかったら、見える看板を教えて。そっちに行くよ。",
      "동쪽 출구 표시가 두 곳이라 헷갈린다고 하고, 자신이 큰 시계 아래에 있으니 그쪽으로 와 달라고 부탁하세요.",
      "東口の表示が二つあって迷ってる。私は大きな時計の下にいるから、こっちに来てもらってもいい？",
      ["헷갈리는 이유를 설명했다.","현재 위치를 큰 시계라는 표지로 특정했다.","친구가 와 줄 수 있는지 부탁했다."],
      "정확하지 않은 길을 추측해 계속 이동하기보다 현재 위치를 알려 줍니다. 친구 사이에 来てもらってもいい？로 도움을 부탁할 수 있습니다.")],
    "conv-ja-3-repair": ["재실 점검만 허가", branch("부재중이므로 방문 날짜 재조정",
      "木曜日にご在宅が難しければ、別の日程をご相談できます。",
      "목요일에는 재실할 수 없다고 하고 다른 일정을 요청하세요. 방문 시간과 출입 방법을 정하기 전에는 열쇠 사용에 동의하지 마세요.",
      "木曜日のその時間は在宅できませんので、別の日程をご相談できますか。日時と立ち会い方法が決まるまでは、合鍵での入室は許可しません。点検結果を伺ってから、追加作業について判断したいと思います。",
      ["제안된 시간에 재실이 어렵다고 말했다.","다른 점검 일정을 요청했다.","열쇠 사용과 추가 작업 승인을 따로 한정했다."],
      "일정 변경을 요청해도 점검과 수리 승인을 나누는 원칙은 같습니다. 정중하게 말하면서도 아직 허용하지 않은 범위를 명확히 밝힙니다.")],
    "conv-ja-3-work": ["일정과 내부 공유 범위 재확인", branch("외부 부서 요청을 상사에게 돌리기",
      "他部署から依頼が来た場合も、まず私に回してください。資料の転送はしないでください。",
      "외부 부서 요청은 상사에게 전달하고 자료는 직접 보내지 않겠다고 확인하세요. 검증 완료본의 공유 시점도 물어보세요.",
      "他部署からの依頼は課長におつなぎし、私から資料を転送しないようにします。明日は内部向けの暫定版のみと承知しました。金曜日の確認済み資料についても、共有先と共有開始の判断は課長に確認すればよろしいでしょうか。",
      ["외부 부서에 직접 전송하지 않겠다고 했다.","내일 잠정본의 내부 제한을 유지했다.","확인 완료본도 공유 승인 경로를 질문했다."],
      "확인 완료가 모든 부서에 배포해도 된다는 뜻은 아닙니다. 내용 검증과 공유 권한을 따로 질문하며 상사의 지시 범위를 되짚습니다.")],
    "conv-ja-3-counter": ["서류 명칭을 메모해 확인", branch("제출처에 먼저 전화할 자리 요청",
      "申請前に提出先へお電話されますか。こちらでは受理される種類までは判断できません。",
      "신청 전에 제출처에 전화하겠다고 하세요. 발급 절차는 시작하지 말아 달라고 하고 통화 뒤 다시 상담할 수 있는지 물어보세요.",
      "先に提出先へ電話して、受け付けてもらえる種類を確認します。まだ発行手続きは進めないでください。確認が取れた後、改めて窓口で相談してもよろしいでしょうか。",
      ["발급 전에 제출처 확인을 우선했다.","아직 발급을 시작하지 말라고 요청했다.","확인 후 다시 상담하는 절차를 질문했다."],
      "바로 두 종류를 발급받는 대신 비용이 발생하기 전에 확인합니다. 신청 보류와 상담 종료를 구분하며 다음 행동을 정합니다.")],
    "conv-ja-3-refund": ["후속 문의 번호와 연락 경로 요청", branch("진행 안내를 받을 이메일 확인",
      "経過のご案内はメールでお送りします。登録先に変更があれば、専用の手続きで更新してください。",
      "환불은 검토 중임을 유지하면서 진행 안내를 받을 이메일 확인 방법과 안전한 변경 절차를 물어보세요.",
      "返金の可否と金額はまだ確認中で、三営業日以内に経過のご案内をいただくと理解しています。登録されているメールアドレスはどこで確認できますか。変更が必要な場合の正式な手続きも教えてください。",
      ["안내 약속을 환불 승인으로 바꾸지 않았다.","등록된 이메일의 확인 방법을 물었다.","변경이 필요할 때 공식 절차를 요청했다."],
      "연락처 변경은 상담 중 임의로 비밀번호를 알려 주는 일이 아닙니다. 검토 상태를 정확히 되짚고 확인·변경을 위한 공식 경로를 묻습니다.")]
  };
  for (const course of window.MALSSI_COURSES.filter(c=>/^conv-/.test(c.id))) {
    for (const item of course.levels.flatMap(l=>l.items)) {
      if (item.turn!==3) continue;
      const plan=forks[item.scenario];
      if (!plan) throw new Error("Missing dialogue branch: "+item.scenario);
      item.branches=[branch(plan[0],item.audio,item.prompt,item.model,item.criteria.slice(),item.explain),plan[1]];
    }
  }

  // Append complete situations so saved progress keeps its original item identifiers.
  function addDialogue(lang,tier,key,title,role,goal,opening,listening,before,a,b) {
    const id=`conv-${lang}-${tier}-${key}`;
    const final={...say(a.prompt,a.audio,a.model,a.criteria,a.explain,before),branches:[a,b]};
    const items=scene(id,title,role,goal,[say(...opening),hear(...listening),final]);
    window.MALSSI_COURSES.find(c=>c.id===`conv-${lang}`).levels[tier-1].items.push(...items);
  }

  addDialogue("en",1,"water","식당에서 마실 물 부탁하기","식당 손님","마실 물을 요청하고 탄산 여부와 온도를 골라 확인하기",
    ["식사를 주문했습니다. 얼음 없는 물 한 잔을 부탁하세요.","Would you like something to drink?","Water without ice, please.",["물을 요청했다.","얼음을 빼 달라고 했다.","부탁하는 표현을 썼다."],"without ice는 얼음을 넣지 말라는 뜻입니다. 음료 이름과 원하는 조건을 함께 말하면 짧은 주문도 분명해집니다."],
    ["무료로 제공되는 물은 무엇인가요?","Still tap water is free. Sparkling water is three dollars a bottle.",["탄산 없는 수돗물","병에 든 탄산수","모든 생수","얼음이 든 주스"],"still은 탄산이 없다는 뜻이며 free는 무료라는 뜻입니다. 탄산수는 병당 별도 요금이 있으므로 구분해서 듣습니다."],
    "식당에서 얼음 없는 물을 요청했습니다. 탄산 없는 수돗물은 무료이고 탄산수는 한 병에 3달러입니다. 아직 어느 물을 받을지 확정하지 않았습니다.",
    branch("무료 물로 확정","Would you like tap water, then?","무료 수돗물을 선택하고 얼음은 빼 달라고 다시 말하세요.","Tap water, please. No ice, thank you.",["수돗물을 골랐다.","얼음을 원하지 않는다고 했다.","감사나 부탁을 덧붙였다."],"무료 물을 선택하면서 처음 요청한 온도 조건도 유지합니다. tap water와 no ice를 함께 말하면 주문을 쉽게 확인할 수 있습니다."),
    branch("탄산수 잔 제공 확인","We also have sparkling water in bottles.","탄산수 한 병을 선택하고 잔 두 개를 부탁하세요.","One bottle of sparkling water and two glasses, please.",["탄산수를 골랐다.","한 병이라고 말했다.","잔 두 개를 요청했다."],"병 수와 잔 수는 서로 다른 정보입니다. 함께 마실 사람을 위해 두 잔을 요청하되 병은 한 병만 주문하는 연습입니다."));

  addDialogue("en",1,"bookgift","서점에서 선물용 책 찾기","서점 손님","그림책을 찾고 선물 포장 또는 책 가격을 확인하기",
    ["여섯 살 아이에게 줄 그림책을 찾는다고 말하세요.","Can I help you find a book?","A picture book for a six-year-old, please.",["그림책을 찾는다고 했다.","여섯 살이라고 말했다.","정중히 요청했다."],"누구에게 줄 책인지 나이를 말하면 직원이 범위를 좁힐 수 있습니다. picture book은 그림책을 가리키는 표현입니다."],
    ["직원이 추천한 책은 어디에 있나요?","The picture books are upstairs. The red shelf has books for ages five to seven.",["위층 빨간 책장","아래층 빨간 책장","위층 파란 책장","계산대 아래"],"upstairs는 위층이고 red shelf는 빨간 책장입니다. 연령 표시와 책장의 위치를 함께 연결해서 들어야 합니다."],
    "서점에서 여섯 살 아이를 위한 그림책을 찾았습니다. 위층 빨간 책장에 있는 책 한 권을 골랐고 이제 계산대에서 추가 요청을 할 수 있습니다.",
    branch("선물 포장 요청","Did you find everything?","고른 책을 선물 포장해 달라고 하세요.","Yes, thank you. Could you gift-wrap this book?",["책을 골랐다고 답했다.","이 책을 가리켰다.","선물 포장을 부탁했다."],"gift-wrap은 선물용으로 포장하다는 뜻입니다. 포장 요청을 주문과 구분해서 말하며 직원의 확인 질문에도 답합니다."),
    branch("가격부터 확인","Are you ready to pay?","아직 결제하기 전에 이 책 가격을 물어보세요.","Not yet. How much is this book, please?",["아직 준비되지 않았다고 했다.","이 책의 가격을 물었다.","정중한 표현을 썼다."],"가격 확인을 원할 때는 결제 준비가 됐다는 답을 먼저 하지 않습니다. this book으로 확인할 물건을 분명하게 가리킵니다."));

  addDialogue("en",1,"library","도서관에서 첫 대출하기","도서관 이용자","처음 빌리는 책의 권수와 반납 날짜를 확인하기",
    ["도서관 카드를 만들고 싶다고 말하세요.","Hello. How can I help?","I'd like a library card, please.",["도서관 카드를 요청했다.","원하는 일을 밝혔다.","정중하게 말했다."],"I'd like는 창구에서 원하는 서비스를 말할 때 쓸 수 있습니다. 책 대출 전에 카드를 만들고 싶다는 목적을 먼저 전합니다."],
    ["카드를 만들려면 무엇을 보여 줘야 하나요?","Please show photo ID. You can borrow three books for two weeks.",["사진이 있는 신분증","현금 영수증","학생증만","책 세 권"],"photo ID는 사진이 있는 신분증입니다. 뒤의 three books와 two weeks는 대출 조건으로 신청 서류와 구분해야 합니다."],
    "사진 신분증을 보여 주고 도서관 카드를 만들었습니다. 한 번에 책 세 권을 2주 동안 빌릴 수 있으며 손에 책 두 권을 들고 있습니다.",
    branch("두 권 대출","Are these your books to check out?","이 두 권을 빌리겠다고 하고 반납 날짜를 물어보세요.","Yes, these two, please. When are they due?",["대출 의사를 밝혔다.","두 권이라고 말했다.","반납 날짜를 물었다."],"check out은 도서관에서 책을 대출한다는 뜻입니다. due를 사용한 질문으로 정확한 반납 날짜를 확인할 수 있습니다."),
    branch("한 권만 선택","Would you like both books?","한 권만 빌리고 다른 한 권은 두고 가겠다고 하세요.","Just this one, please. I'll leave the other book.",["한 권만 골랐다.","어느 책인지 가리켰다.","다른 책은 빌리지 않겠다고 했다."],"대출 가능 권수와 실제로 빌릴 권수는 다릅니다. just this one으로 선택을 좁히고 남은 책의 처리도 간단히 전합니다."));

  addDialogue("en",1,"laundry","빨래방에서 동전 바꾸기","빨래방 손님","세탁기 이용에 필요한 동전과 건조기 조건을 확인하기",
    ["5달러 지폐를 동전으로 바꿀 수 있는지 물어보세요.","Do you need help with the machines?","Can I change this five-dollar bill for coins?",["동전 교환을 요청했다.","5달러 지폐라고 말했다.","가능한지 질문했다."],"change는 여기서 돈의 단위를 바꾸다는 뜻입니다. 지폐 금액과 필요한 동전을 함께 말하면 교환 요청을 분명하게 전달합니다."],
    ["한 번 세탁하는 데 동전이 몇 개 필요한가요?","The washer takes four one-dollar coins. The dryer is two dollars for twenty minutes.",["1달러 동전 네 개","1달러 동전 두 개","25센트 동전 네 개","5달러 지폐 두 장"],"washer는 세탁기이고 dryer는 건조기입니다. 두 기계의 금액이 다르므로 세탁기 요금인 four one-dollar coins를 골라야 합니다."],
    "직원이 5달러 지폐를 1달러 동전 다섯 개로 바꿔 줬습니다. 세탁은 4달러이고 건조기는 20분에 2달러입니다. 아직 기계를 작동하지 않았습니다.",
    branch("빈 세탁기 위치 질문","Here are your coins.","감사하고 어느 세탁기가 비어 있는지 물어보세요.","Thank you. Which washer is free?",["동전을 받고 감사했다.","세탁기를 지칭했다.","빈 기계가 무엇인지 물었다."],"free는 이 문맥에서 무료가 아니라 사용 중이지 않다는 뜻입니다. 동전 교환을 마친 뒤 기계 위치로 대화를 이어 갑니다."),
    branch("건조용 동전 추가 요청","Will you use a dryer too?","건조기도 쓰겠다고 하고 1달러 지폐 한 장도 동전으로 바꿔 달라고 하세요.","Yes. Could you change this dollar into a coin too?",["건조기를 쓴다고 답했다.","추가 1달러를 제시했다.","동전 교환을 부탁했다."],"5달러 중 세탁에 4달러를 쓰면 건조 요금에 1달러가 모자랍니다. 추가 지폐 한 장을 교환해야 한다는 조건을 연결합니다."));

  addDialogue("en",1,"postcard","우체국에서 엽서 보내기","우체국 손님","해외 엽서의 우표 요금과 부치는 장소를 확인하기",
    ["한국으로 보낼 엽서에 붙일 우표 한 장을 요청하세요.","What would you like to send?","A postcard to Korea. One stamp, please.",["엽서를 보낸다고 했다.","목적지를 한국이라고 했다.","우표 한 장을 요청했다."],"postcard와 Korea를 함께 말하면 보낼 물건과 목적지가 전달됩니다. 우표 요금은 목적지에 따라 달라질 수 있어 먼저 밝힙니다."],
    ["엽서의 우표 요금은 얼마인가요?","One international postcard stamp is two dollars. The blue box outside is for letters and postcards.",["2달러","1달러","3달러","무료"],"international은 해외 우편을 뜻합니다. 뒤에 나오는 blue box는 우편함 위치이며 우표 가격과 다른 정보입니다."],
    "한국행 엽서 우표는 2달러이고 편지와 엽서는 바깥 파란 우편함에 넣습니다. 아직 우표를 사지 않았고 엽서에는 주소가 적혀 있습니다.",
    branch("우표 구매 후 위치 확인","Would you like that stamp?","우표를 사겠다고 하고 파란 우편함이 바깥에 있는지 확인하세요.","Yes, please. Is the blue box outside?",["구매 의사를 말했다.","파란 우편함을 언급했다.","바깥인지 확인했다."],"구매와 발송은 별도 단계입니다. 우표를 산 뒤 발송 위치를 다시 확인하는 짧은 질문으로 대화를 마무리합니다."),
    branch("창구 접수 요청","You can put it in the box outside.","이 엽서를 창구에 두고 갈 수 있는지 물어보세요.","Can I leave this postcard here, please?",["이 엽서를 가리켰다.","창구에서 맡기기를 요청했다.","가능한지 정중히 물었다."],"직원이 우편함을 안내했어도 창구 접수가 가능한지 질문할 수 있습니다. 허락을 받기 전에 그냥 두고 가지 않는 연습입니다."));

  addDialogue("en",1,"museum","박물관 입장권 고르기","박물관 관람객","입장권 수와 포함 구역 또는 전시 시간을 확인하기",
    ["성인 입장권 한 장을 부탁하세요.","How many tickets would you like?","One adult ticket, please.",["한 장이라고 말했다.","성인 입장권을 골랐다.","정중히 부탁했다."],"adult ticket은 성인 입장권입니다. 표 종류와 매수를 한 문장에 넣으면 창구에서 바로 확인하기 쉬운 주문이 됩니다."],
    ["일반 입장권에 포함되지 않은 것은 무엇인가요?","The main gallery is included. The special exhibition costs five dollars extra and closes at four.",["특별 전시","중앙 전시실","건물 입장","중앙 전시실 관람 시간"],"included는 포함된다는 뜻이고 extra는 추가 요금입니다. 특별 전시의 추가 요금과 종료 시간을 일반 입장 조건과 구분합니다."],
    "성인 일반 입장권 한 장을 요청했습니다. 중앙 전시실은 포함되지만 특별 전시는 5달러 추가이며 오후 4시에 닫습니다. 현재 오후 2시입니다.",
    branch("일반권만 구매","Would you like to add the special exhibition?","특별 전시는 추가하지 않고 일반 입장권만 사겠다고 하세요.","No, thank you. Just the regular ticket, please.",["추가 전시를 거절했다.","일반권만 요청했다.","정중하게 말했다."],"추가 서비스 제안을 거절할 때도 기본 구매는 유지할 수 있습니다. just로 요청 범위를 일반권 한 장으로 한정합니다."),
    branch("특별전 추가","There is still time to see the special exhibition.","특별전을 추가하고 입구가 어디인지 물어보세요.","I'd like that too. Where is the entrance?",["특별전 추가 의사를 말했다.","입구를 물었다.","질문형으로 위치를 확인했다."],"현재 시간상 특별전을 볼 수 있어 추가 선택이 가능합니다. 구매 의사를 밝힌 다음 이동할 장소를 물어 대화를 이어 갑니다."));
  addDialogue("en",2,"bicycle","빌린 자전거 반납 지점 변경","자전거 대여 손님","반납 지점 변경 요금과 마감 시간을 확인하고 선택하기",
    ["자전거를 빌린 곳 대신 강변 지점에 반납할 수 있는지 물어보세요.","How is your ride going?","Can I return the bike at the riverside branch instead of this one?",["반납 지점 변경을 요청했다.","강변 지점을 지정했다.","가능 여부를 질문했다."],"대여한 지점과 반납할 지점이 다를 때는 목적 지점을 분명히 말합니다. instead of로 원래 계획과 바꾸려는 계획을 연결합니다."],
    ["강변 지점 반납 조건은 무엇인가요?","You can, for an extra six dollars. That branch closes at six; this one stays open until eight.",["6달러 추가이며 오후 6시 전 반납","무료이며 오후 8시 전 반납","6달러 추가이며 오후 8시 전 반납","변경할 수 없음"],"추가 요금과 지점별 마감 시간을 동시에 들어야 합니다. 강변 지점은 원래 지점보다 두 시간 먼저 닫는다는 조건도 중요합니다."],
    "자전거는 오늘 대여했습니다. 강변 지점 변경은 6달러 추가이고 오후 6시에 닫습니다. 원래 지점은 오후 8시에 닫으며 현재 오후 4시입니다.",
    branch("강변 반납 신청","Would you like me to change the return location?","6달러 추가 요금에 동의하고 6시 전에 강변 지점에 반납하겠다고 하세요.","Yes, please change it to the riverside branch. I understand the six-dollar fee, and I'll return it before six.",["강변으로 변경을 요청했다.","6달러 요금을 확인했다.","6시 전 반납을 말했다."],"변경 의사만 말하면 요금과 시간을 놓칠 수 있습니다. 지점 이름, 추가 요금, 반납 시각을 함께 되짚어 변경 조건을 확정합니다."),
    branch("원래 지점 유지","You can also keep the original return location.","변경하지 않고 8시 전에 원래 지점에 돌려주겠다고 말하세요.","I'll keep the original location, then. I'll bring the bike back here before eight, so please don't add the transfer fee.",["원래 지점을 유지했다.","8시 전 반납을 말했다.","변경 요금을 추가하지 말라고 했다."],"가능 여부를 물은 것이 변경 신청은 아닙니다. 원래 지점을 선택하고 추가 요금이 생기는 변경을 진행하지 않도록 분명히 말합니다."));

  addDialogue("en",2,"locker","택배 보관함 번호 오류 해결","택배 수령인","오류가 난 보관함의 지원 절차와 수령 기한을 확인하기",
    ["문자로 받은 코드가 보관함에서 작동하지 않는다고 직원에게 말하세요.","What seems to be the problem with the locker?","The pickup code in my text message isn't working. Could you help me open the locker?",["문자로 받은 코드라고 했다.","코드가 작동하지 않는다고 했다.","직원의 도움을 요청했다."],"문제와 도움이 필요한 대상을 함께 말합니다. 코드를 공개적으로 읽는 대신 문자로 받았다는 출처와 오류 상황을 설명할 수 있습니다."],
    ["직원이 먼저 확인하라고 한 것은 무엇인가요?","Check that you're at locker B, not D. If the code still fails, use the help button; don't force the door.",["보관함이 B인지 확인","문을 세게 당기기","D 보관함으로 이동","아무 코드나 다시 입력"],"B와 D는 다른 보관함을 가리킵니다. 위치 확인 뒤에도 오류가 있으면 도움 버튼을 쓰라는 순서를 정확히 파악해야 합니다."],
    "B 보관함 앞에 있음을 확인했지만 문자 코드는 계속 실패합니다. 직원은 도움 버튼으로 지원을 요청하고 문을 억지로 열지 말라고 안내했습니다.",
    branch("현장 지원 요청","Are you at locker B now?","B에 있다고 확인하고 코드가 여전히 안 된다며 현장 지원을 요청하세요.","Yes, I'm at locker B, but the code still doesn't work. I've pressed the help button. Could someone assist me here?",["B에 있다고 확인했다.","오류가 지속된다고 했다.","현장 도움을 요청했다."],"처음 안내를 따른 결과를 알려야 다음 지원으로 넘어갈 수 있습니다. 위치 확인과 오류 지속을 모두 말하며 직접 문을 열려고 하지 않습니다."),
    branch("수령 기한 연장 문의","If you can't wait, we can check the collection deadline.","지금은 기다리기 어렵다고 하고 오류가 해결될 때까지 수령 기한을 늘릴 수 있는지 물어보세요.","I can't wait here much longer. Could you extend the collection deadline while the code problem is being resolved, and send me written confirmation?",["기다리기 어렵다고 말했다.","오류 해결 중 기한 연장을 요청했다.","서면 확인을 부탁했다."],"기한 연장은 이미 승인된 것이 아닙니다. 오류 때문에 수령하지 못한 사유와 필요한 조치를 설명하고 기록으로 확인받도록 요청합니다."));

  addDialogue("en",2,"umbrella","분실물 센터에서 우산 찾기","분실물 문의자","분실 우산의 특징을 설명하고 인수 방법을 정하기",
    ["어제 7번 버스에 파란 접이식 우산을 두고 내렸다고 말하세요.","What did you lose, and where?","I left a blue folding umbrella on bus seven yesterday. Has anyone handed one in?",["파란 접이식 우산이라고 했다.","어제 7번 버스를 말했다.","접수 여부를 물었다."],"물건의 색과 형태, 분실한 노선과 날짜를 주면 직원이 찾기 쉽습니다. handed in은 분실물이 직원에게 맡겨졌다는 뜻입니다."],
    ["직원이 찾은 우산에는 어떤 특징이 있나요?","We have a blue folding umbrella with a wooden handle. There isn't a name on it. Our desk closes at five.",["나무 손잡이가 있고 이름은 없음","검은 손잡이에 이름이 있음","파란 장우산","금속 손잡이에 이름이 있음"],"색만 같다고 본인 물건으로 단정하면 안 됩니다. folding과 wooden handle, 이름 유무를 구별해 자신의 물건과 대조합니다."],
    "센터에 파란 접이식 우산이 있으며 나무 손잡이에 이름 표시는 없습니다. 내가 잃어버린 우산과 이 특징이 같습니다. 창구는 오후 5시에 닫습니다.",
    branch("오늘 방문 수령","Does that description match your umbrella?","특징이 맞다고 하고 오늘 4시 반에 받으러 가겠다며 필요한 것을 물어보세요.","Yes, mine has a wooden handle and no name. I'll come at four thirty today. What should I bring to collect it?",["우산 특징을 확인했다.","오늘 4시 반 방문을 말했다.","수령 준비물을 질문했다."],"특징이 맞는지 답하고 마감 전 방문 시각을 전달합니다. 수령 조건은 센터마다 다를 수 있으므로 필요한 증빙을 질문합니다."),
    branch("내일 보관 요청","Will you be able to come before five?","오늘은 못 간다고 하고 내일까지 보관 가능한지와 내일 여는 시간을 물어보세요.","I can't get there before five today. Could you hold it until tomorrow, and what time does the desk open?",["오늘 마감 전 방문이 어렵다고 했다.","내일까지 보관을 요청했다.","내일 개장 시간을 물었다."],"보관 요청과 운영시간 확인을 함께 해야 다음 방문을 계획할 수 있습니다. 내일 보관이 확정된 것처럼 말하지 않고 가능 여부를 묻습니다."));

  addDialogue("en",2,"cinema","영화관 좌석과 자막 확인","영화 관람객","상영 방식과 붙어 있는 좌석을 확인한 뒤 표를 선택하기",
    ["오늘 저녁 자막이 있는 상영 두 자리를 찾는다고 말하세요.","Which screening are you interested in?","I'd like two seats for a subtitled screening this evening. Do you have any together?",["오늘 저녁 상영을 말했다.","자막 상영을 요청했다.","붙은 두 자리를 물었다."],"subtitled는 자막이 있는 상영을 뜻합니다. 표 두 장과 나란한 좌석 두 개는 다를 수 있어 together로 조건을 덧붙입니다."],
    ["두 사람이 붙어 앉을 수 있는 자막 상영은 언제인가요?","The six o'clock show is dubbed. The subtitled show is at eight, and it has two seats together in the front row.",["8시 상영 앞줄","6시 상영 앞줄","8시 상영 뒷줄","6시 상영 뒷줄"],"dubbed는 더빙이고 subtitled는 자막입니다. 원하는 상영 방식과 남은 좌석 위치를 동시에 만족하는 정보를 찾아야 합니다."],
    "6시 상영은 더빙이고 8시 상영은 자막입니다. 8시에는 앞줄에만 나란한 두 자리가 남았으며 아직 표를 구매하지 않았습니다.",
    branch("앞줄 구매","Are the front-row seats all right?","앞줄 두 자리를 선택하고 총금액을 확인하세요.","The front row is fine. I'll take the two seats together for the eight o'clock subtitled show. What's the total?",["앞줄을 수락했다.","8시 자막 상영 두 자리를 골랐다.","총금액을 물었다."],"시간과 상영 방식을 다시 말하면 더빙 표를 잘못 살 가능성을 줄일 수 있습니다. 좌석 선택 뒤 총금액까지 확인합니다."),
    branch("다른 날 문의","If the front row doesn't suit you, we can check another day.","앞줄은 원하지 않는다고 하고 내일 저녁 뒷줄에 붙은 두 자리가 있는지 물어보세요.","I'd prefer not to sit in the front row. Are there two seats together near the back for a subtitled screening tomorrow evening?",["앞줄을 거절했다.","내일 저녁 자막 상영을 물었다.","뒷줄의 붙은 두 자리를 요청했다."],"현재 제안을 거절하고 날짜를 바꾸면서 자막과 동반 좌석 조건은 유지합니다. 어떤 조건을 바꾸고 유지하는지 명확히 말하는 연습입니다."));

  addDialogue("en",2,"haircut","미용실 예약과 서비스 범위","미용실 예약자","커트만 예약하고 가능한 시간과 추가 서비스 여부를 정하기",
    ["토요일 오전에 커트만 예약하고 싶다고 말하세요.","What would you like to book?","I'd like a haircut only on Saturday morning. Do you have an appointment available?",["커트만 요청했다.","토요일 오전이라고 했다.","예약 가능 여부를 물었다."],"only는 서비스 범위를 커트로 제한합니다. 원하는 요일과 시간대를 함께 말하되 정확한 시간이 가능한지는 질문으로 확인합니다."],
    ["커트만 가능한 가장 이른 시간은 언제인가요?","We're full in the morning. There is a haircut-only slot at one thirty, or a cut and treatment at noon.",["오후 1시 반","정오","오전 11시","오후 3시"],"정오 예약에는 트리트먼트가 포함됩니다. 가장 이른 시간이라는 말에만 끌리지 말고 커트만 원한다는 조건을 유지해야 합니다."],
    "토요일 오전은 마감됐습니다. 커트만 가능한 시간은 오후 1시 반이며 정오에는 커트와 트리트먼트 묶음만 가능합니다. 추가 서비스는 아직 신청하지 않았습니다.",
    branch("커트만 오후 예약","Would one thirty work for a haircut?","1시 반 커트만 예약하고 소요 시간을 물어보세요.","Yes, please book one thirty for a haircut only. About how long will it take? I don't need a treatment.",["1시 반을 선택했다.","커트만으로 한정했다.","소요 시간을 질문했다."],"시간을 수락하더라도 서비스 범위를 다시 명시할 수 있습니다. 트리트먼트 제외와 소요 시간을 확인해 실제 예약 내용을 구체화합니다."),
    branch("다음 주 오전 문의","We can also check next Saturday.","이번 주 예약은 하지 말고 다음 토요일 오전에 커트만 가능한지 물어보세요.","Please don't book this Saturday yet. Could you check next Saturday morning for a haircut only? Mornings work better for me.",["이번 주 예약을 보류했다.","다음 토요일 오전을 물었다.","커트만 조건을 유지했다."],"직원이 다음 주를 조회하는 것과 예약 확정은 다릅니다. 이번 주는 잡지 말라고 밝히고 필요한 시간대와 서비스 범위를 다시 전달합니다."));

  addDialogue("en",2,"baggage","공항에서 지연 수하물 신고","항공편 도착 승객","도착하지 않은 짐을 신고하고 조회 번호와 배송 조건을 확인하기",
    ["벨트가 멈췄는데 회색 여행 가방이 나오지 않았다고 말하세요.","How can I help you with your baggage?","The belt has stopped, but my gray suitcase hasn't arrived. I'd like to report it missing.",["회색 가방을 설명했다.","벨트가 멈춘 뒤 미도착을 말했다.","분실 신고를 요청했다."],"벨트가 아직 도는지와 짐이 안 나온 상황을 함께 설명합니다. 가방 특징만 말하는 것보다 신고 목적을 명시하면 다음 절차로 이어집니다."],
    ["직원이 확실하게 안내한 내용은 무엇인가요?","Your bag tag shows it's still at the departure airport. We'll open a report now, but we can't promise delivery today.",["짐은 출발 공항에 있고 오늘 배송은 보장하지 않음","짐은 이 공항에 있고 오늘 배송 확정","짐이 영구 분실돼 즉시 보상 확정","다음 항공편과 호텔 배송 모두 확정"],"현재 위치 확인과 도착·배송 약속은 다릅니다. 보고서를 연다는 말만으로 오늘 짐을 받을 수 있다고 해석하지 않아야 합니다."],
    "직원은 수하물 표로 가방이 출발 공항에 있음을 확인했습니다. 지연 신고를 지금 접수하며 오늘 배송은 보장되지 않습니다. 아직 신고 번호를 받지 않았습니다.",
    branch("호텔 배송 절차 문의","Where will you be staying tonight?","호텔 배송을 희망한다고 하고 주소 제출 방법과 신고 번호를 요청하세요.","I'd like delivery to my hotel if possible. How should I provide the address, and could I have the report number to track the bag?",["호텔 배송을 요청했다.","주소 제출 방법을 물었다.","조회용 신고 번호를 요청했다."],"배송 희망과 실제 배송 확정을 구분해 말합니다. 호텔 정보는 공식 접수 절차로 제공하고 신고 번호를 받아 후속 문의에 대비합니다."),
    branch("공항 수령 가능성 문의","You may also collect the bag here when it arrives.","내일 이 공항을 다시 이용한다고 말하고 도착 알림과 수령 창구 운영 시간을 물어보세요.","I'll be back at this airport tomorrow. Could you notify me when the bag arrives and tell me the collection desk's opening hours? I haven't chosen delivery yet.",["내일 공항 재방문을 말했다.","도착 알림과 창구 시간을 물었다.","배송 선택이 미정임을 밝혔다."],"내일 온다는 계획을 알려도 내일 도착을 보장받은 것은 아닙니다. 도착 알림과 실제 수령 가능한 시간을 따로 확인하는 연습입니다."));
  addDialogue("en",3,"volunteer","행사 자원봉사 역할 협의","지역 행사 자원봉사자","봉사 가능 시간과 교육받지 않은 업무의 책임 범위를 협의하기",
    ["토요일 10시부터 1시까지만 가능하며 안내 업무를 맡고 싶다고 조정자에게 설명하세요.","Which part of the event can you help with?","I'm available on Saturday from ten until one, and I'd be happy to help at the information desk. Could you explain what that role involves and whether any training is required?",["가능 시간을 한정했다.","안내 업무를 희망했다.","업무 내용과 교육을 질문했다."],"자원봉사 의사와 모든 업무에 대한 동의는 다릅니다. 가능한 시간과 희망 역할을 제시한 뒤 책임과 교육 조건을 먼저 확인합니다."],
    ["조정자가 허용한 업무는 무엇인가요?","After a short briefing, you can answer general questions. Only trained staff may handle cash or supervise children. Please refer those requests to the team leader.",["간단한 교육 후 일반 문의 안내","교육 없이 현금 수납","아동 단독 인솔","팀장 없이 모든 요청 처리"],"일반 안내와 현금·아동 관련 책임을 구분해야 합니다. refer는 해당 요청을 권한과 교육을 갖춘 담당자에게 전달한다는 뜻입니다."],
    "토요일 10시부터 1시까지 봉사할 수 있습니다. 짧은 교육 후 일반 안내를 맡을 수 있지만 현금 수납과 아동 감독은 교육받은 직원만 합니다. 해당 요청은 팀장에게 넘겨야 합니다.",
    branch("안내 역할 수락","Would you like to take the information-desk shift?","안내 역할을 수락하되 업무 범위와 1시 종료를 확인하고 팀장 연락 방법을 물어보세요.","I'd be glad to take the information-desk shift after the briefing. I'll refer cash payments and any requests involving child supervision to the team leader. Since I need to leave at one, could you tell me who will take over and how to contact the leader during the shift?",["교육 후 일반 안내를 수락했다.","현금과 아동 업무를 팀장에게 넘긴다고 했다.","1시 인계와 팀장 연락 방법을 물었다."],"수락하면서도 교육받지 않은 업무는 맡지 않는다는 경계를 유지합니다. 종료 시각에 자리를 비우는 대신 인계 담당자까지 확인하면 역할이 구체적이 됩니다."),
    branch("짧은 다른 업무 요청","If you prefer, we can look for a different task.","안내 책임 대신 10시부터 11시까지 표지판 설치를 도울 수 있는지 묻고 담당자와 작업 지침을 확인하세요.","Could I help put up signs from ten to eleven instead? I'd prefer a clearly defined setup task rather than handling visitor enquiries this time. Please let me know who would supervise me and which placement instructions to follow before I start moving anything.",["시간과 작업을 새로 제안했다.","안내 역할 대신 설치를 요청했다.","감독자와 설치 지침을 확인했다."],"다른 역할을 선택하면 원래 안내 근무를 수락한 것으로 말하지 않습니다. 표지판 이동도 임의로 시작하지 않고 감독과 위치 지침을 확인합니다."));

  addDialogue("en",3,"access","행사 접근성 조건 확인","행사 참가 예정자","접근 경로와 좌석 조건을 확인하고 등록 여부를 판단하기",
    ["휠체어를 이용하는 동료와 참가할 예정이라 계단 없는 입장 경로와 동반 좌석을 문의하세요.","What would you like to know before registering?","I'm planning to attend with a colleague who uses a wheelchair. Could you confirm whether there is a step-free route from the street to the meeting room, and whether we can sit together rather than in separate areas?",["동료와 동행한다고 했다.","도로부터 회의실까지 무단차 경로를 물었다.","함께 앉을 수 있는지 확인했다."],"입구만 이용 가능해도 회의실까지 접근이 보장되지는 않습니다. 이동 전 구간과 실제 좌석 배치를 나누어 구체적으로 질문하는 연습입니다."],
    ["현재 확인된 접근 경로는 무엇인가요?","The side entrance has a ramp and a lift to the second floor. The main entrance has steps. We still need the venue to confirm the lift dimensions and the seating layout.",["측면 입구 경사로와 승강기는 있으나 크기·좌석 배치는 확인 중","주출입구는 계단이 없고 좌석도 확정","모든 출입구와 좌석 조건 확인 완료","승강기 없이 계단만 있음"],"경사로와 승강기 존재는 확인됐지만 이용 적합성에 필요한 세부 조건은 아직 미정입니다. 시설 유무를 실제 이용 보장으로 확대하지 않습니다."],
    "행사장 주출입구에는 계단이 있고 측면 입구에는 경사로와 2층 승강기가 있습니다. 승강기 크기와 함께 앉을 좌석 배치는 시설 측 확인을 기다리고 있습니다.",
    branch("확인 후 등록 보류","Would you like us to send the venue details when they're confirmed?","세부 치수와 좌석 배치를 서면으로 받은 뒤 등록하겠다며 회신 예상일을 물어보세요.","Yes, please send the lift dimensions, the full step-free route, and the proposed seating layout in writing. We'll wait for that information before registering. When do you expect the venue to reply, and who should I contact if the details haven't arrived by then?",["구체적 접근 정보를 서면 요청했다.","확인 후 등록으로 보류했다.","회신 시점과 후속 연락처를 물었다."],"이용에 필요한 세부 조건이 확인될 때까지 등록 판단을 미룹니다. 서면 자료와 회신 시점을 요청하면 추정 대신 실제 조건으로 동료와 계획을 세울 수 있습니다."),
    branch("온라인 참가 문의","There may also be an online option, but it hasn't been announced yet.","현장 등록은 보류하고 온라인 참여의 실시간 질문 가능 여부와 등록 기한을 확인해 달라고 요청하세요.","Please keep our in-person registration on hold. Could you check whether remote participants would be able to ask questions live and whether the online registration deadline is the same? We'd like to compare the confirmed options before choosing, so please don't book either format for us yet.",["현장 등록을 보류했다.","온라인 질문 기능과 기한을 물었다.","어느 방식도 아직 예약하지 말라고 했다."],"온라인 가능성도 확정된 제공 방식은 아닙니다. 참여에 필요한 기능과 기한을 확인한 뒤 선택하겠다고 하며 등록 의사로 오해될 표현을 피합니다."));

  addDialogue("en",3,"quote","수리 견적의 포함 범위 협의","견적을 받은 고객","견적에 빠진 비용과 추가 작업 승인 절차를 확인하기",
    ["창문 수리 견적 400달러에 자재와 폐기 비용이 포함되는지 시공업자에게 물어보세요.","Have you had a chance to review our estimate?","I've reviewed the four-hundred-dollar window repair estimate. Before I decide, could you clarify whether that includes materials and disposal of the old parts, and identify any charges that could be added after the inspection?",["400달러 견적을 지칭했다.","자재와 폐기 비용을 물었다.","추가 가능한 비용을 확인했다."],"견적 확인은 공사 승인이 아닙니다. 가격만 되묻기보다 무엇이 포함되고 어떤 상황에서 늘어나는지 질문하면 비교 가능한 조건을 얻을 수 있습니다."],
    ["400달러 견적에 대해 맞는 설명은 무엇인가요?","Labor and standard materials are included. Disposal is another forty dollars. If we find damage behind the frame, we'll quote that separately before doing any additional work.",["폐기는 40달러 별도이며 숨은 손상은 추가 견적","모든 손상 수리와 폐기가 포함","폐기만 포함되고 자재는 별도","추가 손상은 통지 없이 자동 수리"],"기본 자재와 숨은 손상은 다르게 취급됩니다. 별도 견적을 준다는 약속은 그 추가 작업을 이미 승인했다는 뜻이 아닙니다."],
    "기본 견적 400달러에는 인건비와 표준 자재가 포함되고 폐기는 40달러 별도입니다. 프레임 뒤 손상이 발견되면 추가 작업 전에 별도 견적을 받습니다. 아직 작업을 승인하지 않았습니다.",
    branch("수정 견적 요청","Would you like me to send an updated estimate?","폐기 포함 440달러의 세부 견적을 요청하고 별도 서면 승인 전 추가 작업을 하지 않도록 하세요.","Please send an itemized estimate showing the four-hundred-dollar repair and the forty-dollar disposal charge. If hidden damage is found, I'd like photographs and a separate written quote first. Please wait for my written approval before any extra work; receiving the revised estimate itself isn't authorization to start.",["440달러 내역을 요청했다.","숨은 손상 사진과 추가 견적을 요청했다.","서면 승인 전 착수 금지를 밝혔다."],"수정 견적을 받는 것과 착공을 허락하는 것을 나눕니다. 예상 밖 손상은 증거와 가격을 본 뒤 판단하겠다고 하면 승인 범위가 명확해집니다."),
    branch("폐기 제외 견적 비교","You may arrange disposal yourself if you prefer.","폐기는 직접 처리하는 안을 비교하고 싶다고 하며 폐기물 인도 방식과 기본 작업 보증 영향을 물어보세요.","I'd like to compare the option of arranging disposal myself, without booking the repair yet. How would the removed parts be handed over, and would excluding disposal affect the warranty on your repair work? Please keep the four-hundred-dollar base scope separate so I can compare the two options fairly.",["직접 폐기 안을 문의했다.","인도 방식과 보증 영향을 물었다.","예약 전 기본 범위를 분리했다."],"싼 가격만 선택하지 않고 직접 폐기할 때의 인도 조건과 보증 영향을 살핍니다. 비교 요청임을 밝혀 작업 예약으로 잘못 전달되지 않도록 합니다."));

  addDialogue("en",3,"rebooking","취소된 항공편 대체편 비교","항공편 취소 승객","대체 여정의 비용과 연결 조건을 확인한 뒤 선택하기",
    ["항공편이 취소됐고 내일 오후 3시 전 도착해야 하므로 추가 요금 없는 대안을 문의하세요.","Your flight has been cancelled. How can I help with rebooking?","I need to arrive before three tomorrow afternoon. Could you check alternatives that don't involve an additional fare, and tell me the arrival times and any connections before changing my booking?",["도착 마감 시각을 밝혔다.","추가 운임 없는 대안을 물었다.","변경 전 여정 설명을 요청했다."],"도착해야 하는 시각과 비용 조건을 먼저 제시합니다. 항공사가 편을 조회하는 단계와 실제 예약을 바꾸는 단계를 구분하는 요청입니다."],
    ["현재 제안 중 도착 마감과 추가 운임 조건을 모두 만족하는 것은 무엇인가요?","Tomorrow's direct flight arrives at four. A connecting itinerary arrives at one with no extra fare, but the connection is only fifty minutes. Checked bags will be transferred.",["오후 1시 도착 연결편","오후 4시 도착 직항편","오늘 오후 1시 직항편","오후 3시 도착 별도 유료편"],"직항은 마감보다 늦습니다. 연결편은 시간과 운임 조건을 만족하지만 50분 환승이 있으므로 연결 가능성에 대한 추가 확인이 필요합니다."],
    "추가 운임 없는 직항은 내일 오후 4시 도착이고 연결편은 오후 1시 도착입니다. 환승은 50분이며 위탁 수하물은 연결됩니다. 아직 예약 변경을 승인하지 않았습니다.",
    branch("연결 조건 확인 후 결정","Would you like the connecting itinerary?","연결편이 한 예약인지와 지연으로 연결을 놓칠 때 조치를 확인한 뒤 결정하겠다고 하세요.","The one o'clock arrival meets my deadline, but I need to understand the connection before agreeing. Are both flights on the same booking, and what assistance would be available if the first flight were delayed and I missed the connection? Please leave my booking unchanged until you've clarified those points.",["1시 도착의 적합성을 말했다.","단일 예약과 연결 실패 조치를 물었다.","확인 전 변경을 보류했다."],"50분 환승이 누구에게나 가능한지 단정하지 않습니다. 연결 보호 조건과 지연 시 절차를 확인한 뒤 동의하겠다는 순서를 유지합니다."),
    branch("환불 조건 문의","If neither itinerary suits you, I can explain the refund process.","두 대체편 모두 확정하지 말고 환불 가능 항목과 신청 기한을 서면으로 요청하세요.","Please don't confirm either replacement flight yet. I'd like the refund conditions in writing, including which unused charges are refundable, the application deadline, and the expected processing time. I need to compare that information with other travel arrangements before choosing whether to rebook or request a refund.",["대체편을 확정하지 않았다.","환불 항목·기한·처리 시간을 요청했다.","비교 후 선택하겠다고 했다."],"환불 안내를 요청하는 것만으로 환불 신청을 확정하지 않습니다. 대체 교통편과 비교할 수 있도록 금액 범위와 절차 시간을 구체적으로 묻습니다."));

  addDialogue("en",3,"recording","회의 녹음과 자료 공유 범위","외부 회의 참가자","회의 참여와 녹음·인용 허용 범위를 구분해 협의하기",
    ["회의에 참여할 의향은 있지만 녹음 사용처와 보관 기간을 알아야 한다고 진행자에게 말하세요.","May we record the discussion for our project?","I'm happy to join the discussion, but before I agree to recording, could you explain who would have access, how long the file would be kept, and whether comments might be quoted outside the project team?",["회의 참여 의사를 밝혔다.","접근자와 보관 기간을 물었다.","외부 인용 여부를 확인했다."],"회의 참석에 동의하는 것이 녹음이나 외부 인용에 동의하는 것은 아닙니다. 누가 언제까지 어떤 목적으로 쓰는지 나누어 질문합니다."],
    ["진행자가 제안한 녹음 조건은 무엇인가요?","Only the three-person research team would access it, and we'd delete it after thirty days. Public quotations would require separate approval. We can also take notes without recording.",["연구팀 3명만 접근·30일 후 삭제·공개 인용 별도 승인","전체 직원 접근·영구 보관","녹음 동의 시 모든 인용 자동 허용","녹음 없이 참여 불가"],"접근 범위, 삭제 시점, 공개 인용 승인이라는 세 조건을 구분합니다. 녹음하지 않고 메모만 하는 참여 방식도 제안됐습니다."],
    "연구팀 3명만 녹음에 접근하고 30일 뒤 삭제한다고 제안했습니다. 공개 인용은 별도 승인이 필요하며 녹음 없이 메모하는 참여도 가능합니다. 아직 녹음에 동의하지 않았습니다.",
    branch("제한된 녹음 동의","Would those recording limits be acceptable?","제안된 조건에 한해 녹음에 동의하고 공개 인용은 별도 승인이라고 서면 확인을 요청하세요.","I agree to recording on the basis that access is limited to the three researchers and the file is deleted after thirty days. This doesn't include permission for public quotations. Please send those conditions in writing, and ask for my separate approval before using any identifiable comment outside the team.",["3명 접근과 30일 삭제 조건에 동의했다.","공개 인용을 동의 범위에서 뺐다.","서면 기록과 별도 승인을 요청했다."],"동의 범위는 제안받은 사용 목적과 보관 조건으로 제한합니다. 식별 가능한 외부 인용은 별도 승인이 필요하다는 조건을 반복해 오해를 줄입니다."),
    branch("녹음 없이 참여","We can take notes instead if you would prefer.","녹음을 거절하고 메모 방식으로 참여하되 외부 공유 전 본인 발언 요약 확인을 요청하세요.","I'd prefer not to be recorded, but I'm comfortable participating if you take notes instead. Before any summary attributed to me is shared outside the research team, could you send me the relevant wording for review? Please confirm that no audio recording will be made during my part of the discussion.",["녹음을 거절했다.","메모 방식 참여를 선택했다.","외부 공유 전 발언 요약 확인을 요청했다."],"녹음 거절 후에도 다른 방식으로 참여를 이어 갈 수 있습니다. 메모를 허용해도 본인에게 귀속되는 외부 요약은 검토를 요청할 수 있음을 연습합니다."));

  addDialogue("en",3,"training","교육비 지원과 정산 조건 확인","사내 교육 신청자","교육비 사전 승인과 실제 환급 요건을 구분해 신청하기",
    ["300달러 온라인 강의를 신청하기 전에 지원 한도와 사전 승인 절차를 담당자에게 물어보세요.","Which course are you considering?","I'm considering an online course that costs three hundred dollars. Before I pay, could you confirm the funding limit, who needs to approve the request, and what documents are required for reimbursement? I haven't enrolled yet.",["300달러 과정임을 밝혔다.","한도와 승인자를 물었다.","결제 전 증빙 조건을 확인했다."],"지원 가능성을 묻는 단계에서 먼저 결제하지 않습니다. 비용 한도, 사전 승인, 사후 정산 서류를 나누어 물으면 실제 환급 조건을 확인할 수 있습니다."],
    ["환급을 받으려면 어떤 순서가 필요한가요?","The limit is two hundred dollars. Get your manager's approval before paying, then submit the receipt and completion certificate within thirty days of finishing. Approval alone doesn't trigger payment.",["결제 전 상사 승인 후 수료 30일 내 영수증·수료증 제출","결제만 하면 300달러 자동 환급","수료 전 증명서 없이 200달러 지급","상사 승인만 받으면 즉시 송금"],"승인과 실제 지급은 다릅니다. 200달러 한도 때문에 본인 부담이 남으며 수료 후 증빙 제출 기한도 충족해야 합니다."],
    "300달러 강의의 지원 한도는 200달러입니다. 결제 전 상사 승인이 필요하고 수료 후 30일 안에 영수증과 수료증을 제출해야 합니다. 승인만으로 자동 지급되지 않으며 아직 결제하지 않았습니다.",
    branch("지원 신청 진행","Would you like the approval form?","양식을 요청하고 본인 부담 100달러와 결제 전 승인, 수료 후 서류 제출을 확인하세요.","Yes, please send me the approval form. I understand that up to two hundred dollars may be reimbursed and that I'd cover the remaining hundred. I'll wait for my manager's approval before paying, then submit the receipt and completion certificate within thirty days of finishing. Could you confirm where those documents should be uploaded?",["100달러 본인 부담을 확인했다.","결제 전 승인을 기다린다고 했다.","서류·기한·제출처를 확인했다."],"한도만 되풀이하지 않고 본인 부담과 제출 의무까지 연결합니다. may be reimbursed로 조건을 갖춰야 지급될 수 있다는 상태도 유지합니다."),
    branch("저렴한 과정으로 변경 검토","You could also propose a less expensive course.","아직 신청하지 말고 180달러 대체 과정도 같은 승인 절차를 거치는지 물어보세요.","Please hold off on processing the three-hundred-dollar course. I may choose a different course costing one hundred eighty dollars instead. Would that still require my manager's approval before payment and the same completion documents afterward? I'd like to check the eligibility of the new course before submitting a request.",["기존 과정 신청을 보류했다.","180달러 대체 과정을 제안했다.","동일 승인·증빙 및 적격성을 물었다."],"한도 이하라고 해서 자동 지원된다고 가정하지 않습니다. 과정이 바뀌면 지원 대상인지와 승인·수료 조건이 같은지를 다시 확인합니다."));
  addDialogue("ja",1,"bakery","빵집에서 포장 방법 고르기","빵집 손님","빵의 개수와 매장 식사 또는 포장 방식을 확인하기",
    ["크루아상 두 개를 부탁하세요.","いらっしゃいませ。何になさいますか。","クロワッサンを二つください。",["크루아상을 요청했다.","두 개라고 말했다.","부탁하는 표현을 썼다."],"빵을 셀 때 二つ를 쓸 수 있습니다. 상품명과 개수를 먼저 전하고 포장이나 매장 식사 여부는 다음 확인에 맞춰 답합니다."],
    ["크루아상은 언제 구운 것인가요?","こちらは今朝焼いたものです。温めはできますが、三分ほどかかります。",["오늘 아침","어제 저녁","지금 주문 후","지난주"],"今朝는 오늘 아침이고 三分은 데우는 데 걸리는 시간입니다. 구운 시각과 추가로 기다리는 시간을 구분해서 들어야 합니다."],
    "크루아상 두 개를 골랐습니다. 오늘 아침 구운 빵이며 데우려면 약 3분 걸립니다. 아직 포장인지 매장 식사인지, 데울지 여부를 정하지 않았습니다.",
    branch("그대로 포장","お持ち帰りですか。","포장해 달라고 하고 데우지 않아도 된다고 하세요.","持ち帰りでお願いします。温めなくて大丈夫です。",["포장을 선택했다.","데우기를 원하지 않는다고 했다.","정중하게 부탁했다."],"持ち帰り는 포장해서 가져간다는 뜻입니다. 데우기 서비스를 받지 않는다고 함께 말하면 불필요한 대기 없이 주문을 마칠 수 있습니다."),
    branch("하나는 매장에서 먹기","店内でも召し上がれます。","한 개는 매장에서 먹고 다른 한 개만 포장해 달라고 하세요.","一つはここで食べます。もう一つは持ち帰りにしてください。",["하나는 매장에서 먹는다고 했다.","나머지 하나를 구분했다.","나머지만 포장 요청했다."],"두 개를 모두 같은 방식으로 처리할 필요는 없습니다. 一つ와 もう一つ로 각 빵의 이용 방식을 나누어 전달하는 연습입니다."));

  addDialogue("ja",1,"ticket","역에서 편도 승차권 사기","전철 승객","목적지와 승차권 종류를 말하고 이용 방법을 확인하기",
    ["중앙역까지 성인 편도 한 장을 요청하세요.","どちらまでですか。","中央駅まで、大人の片道を一枚お願いします。",["중앙역을 목적지로 말했다.","성인 편도를 골랐다.","한 장을 요청했다."],"まで는 목적지를 나타내며 片道는 편도입니다. 목적지, 승객 구분, 표 종류와 매수를 함께 말하면 원하는 승차권을 지정할 수 있습니다."],
    ["중앙역까지 가려면 몇 번 승강장을 이용하나요?","二番ホームです。急行は中央駅に止まりませんので、各駅停車に乗ってください。",["2번 승강장 보통열차","2번 승강장 급행","1번 승강장 보통열차","1번 승강장 급행"],"승강장 번호만 들으면 급행에 탈 수 있습니다. 중앙역에는 급행이 서지 않으므로 各駅停車라는 열차 종류까지 확인해야 합니다."],
    "중앙역까지 성인 편도 한 장을 요청했습니다. 2번 승강장의 보통열차를 이용해야 하며 급행은 중앙역에 정차하지 않습니다. 아직 개찰구를 통과하지 않았습니다.",
    branch("열차 종류 재확인","行き方はよろしいですか。","2번 승강장의 보통열차인지 다시 확인하세요.","二番ホームの各駅停車ですね。急行ではないですね。",["2번 승강장을 확인했다.","보통열차를 말했다.","급행이 아님을 확인했다."],"각역 정차 열차라는 정보를 다시 말하면 잘못 들은 부분을 바로잡을 수 있습니다. 번호와 열차 종류를 묶어 짧게 재확인합니다."),
    branch("승강장 이동 경로 질문","ホームは改札の先にあります。","표를 어디에 넣는지와 2번 승강장으로 가는 방향을 물어보세요.","切符はどこに入れますか。二番ホームはどちらですか。",["표 사용 방법을 물었다.","2번 승강장을 지칭했다.","이동 방향을 질문했다."],"열차 종류를 알아도 개찰구나 승강장 이용법은 별도로 물을 수 있습니다. 切符를 넣는 곳과 이동 방향을 나누어 질문합니다."));

  addDialogue("ja",1,"toiletries","드러그스토어에서 생활용품 찾기","생활용품 구매자","여행용 생활용품 위치와 크기를 확인하기",
    ["여행용 작은 샴푸가 있는지 물어보세요.","何かお探しですか。","旅行用の小さいシャンプーはありますか。",["샴푸를 찾았다.","여행용이라고 했다.","작은 크기를 요청했다."],"旅行用는 여행에 쓰는 제품을 뜻합니다. 의약품 상담이 아니라 생활용품의 용도와 크기를 말하며 진열 위치를 묻는 상황입니다."],
    ["작은 샴푸는 어디에 있나요?","小さいサイズは、奥の青い棚にあります。大きいボトルは入口の右です。",["안쪽 파란 선반","입구 오른쪽","계산대 왼쪽","가게 밖"],"奥는 가게 안쪽입니다. 입구 오른쪽에는 큰 병이 있으므로 小さいサイズ가 연결되는 위치를 정확히 골라야 합니다."],
    "안쪽 파란 선반에서 여행용 샴푸를 찾았습니다. 큰 병은 입구 오른쪽에 있습니다. 작은 병의 용량과 가격은 아직 확인하지 않았습니다.",
    branch("작은 병 용량 질문","こちらの小さいボトルですね。","이 작은 병이 몇 밀리리터인지 물어보세요.","はい。これは何ミリリットルですか。",["작은 병을 확인했다.","이 제품을 가리켰다.","밀리리터 용량을 물었다."],"小さい는 상대적인 크기 표현입니다. 정확한 용량이 필요하면 何ミリリットル로 수치를 물어보고 제품 표시와 맞춰 볼 수 있습니다."),
    branch("큰 병 가격 비교","大きいサイズもありますよ。","큰 병도 보고 싶다고 하고 가격을 물어보세요.","大きいボトルも見たいです。いくらですか。",["큰 병도 보고 싶다고 했다.","제품 크기를 구분했다.","가격을 물었다."],"작은 제품 위치를 물었다고 반드시 그 제품을 살 필요는 없습니다. 크기가 다른 상품도 보고 가격을 비교하려는 의도를 전달합니다."));

  addDialogue("ja",1,"seat","도서관 열람석 이용하기","도서관 방문자","열람석 이용 규칙을 듣고 적합한 좌석을 고르기",
    ["노트북을 쓸 수 있는 자리가 있는지 물어보세요.","お席をお探しですか。","パソコンを使える席はありますか。",["자리를 찾는다고 전했다.","컴퓨터 이용을 조건으로 했다.","가능한지 물었다."],"도서관에서는 모든 열람석에서 컴퓨터를 쓸 수 있다고 가정하지 않습니다. 使える席라는 표현으로 용도에 맞는 자리를 요청합니다."],
    ["노트북을 사용할 수 있는 구역은 어디인가요?","パソコンは二階の窓側で使えます。一階は静かに本を読む席です。電話はどちらでもできません。",["2층 창가","1층 전체","모든 좌석","전화 전용석"],"2층 창가에서 컴퓨터를 쓸 수 있지만 전화까지 가능한 것은 아닙니다. 컴퓨터 사용과 통화 규칙을 따로 들어야 합니다."],
    "노트북은 2층 창가에서 사용할 수 있습니다. 1층은 조용히 책을 읽는 자리이고 두 구역 모두 통화할 수 없습니다. 아직 좌석을 선택하지 않았습니다.",
    branch("컴퓨터 자리 선택","二階の席をご利用になりますか。","2층을 이용하겠다고 하고 콘센트가 있는지 물어보세요.","はい、二階に行きます。コンセントはありますか。",["2층을 선택했다.","이동하겠다고 했다.","콘센트를 물었다."],"사용 가능한 구역을 선택한 뒤 필요한 시설을 확인합니다. コンセント는 콘센트를 뜻하며 노트북 사용 허용과 전원 제공은 다른 조건입니다."),
    branch("독서만 하기로 변경","本を読むだけなら、一階も空いています。","컴퓨터는 쓰지 않고 1층에서 책을 읽겠다고 하세요.","パソコンは使いません。一階で本を読みます。",["컴퓨터를 쓰지 않겠다고 했다.","1층을 골랐다.","독서 목적을 말했다."],"목적을 바꾸면 다른 구역을 선택할 수 있습니다. 컴퓨터를 사용하지 않는다는 조건을 먼저 밝혀 직원이 이용 규칙을 다시 걱정하지 않게 합니다."));

  addDialogue("ja",1,"fruit","과일 가게에서 수량 조정","과일 가게 손님","판매 단위와 가격을 확인하고 원하는 양을 정하기",
    ["사과 세 개를 사고 싶다고 말하세요.","今日は何にしましょうか。","りんごを三つください。",["사과를 골랐다.","세 개라고 말했다.","부탁하는 표현을 썼다."],"りんご는 사과이며 三つ는 세 개입니다. 단위를 아직 모를 때도 원하는 수량을 먼저 제시하면 판매 방식에 대한 안내를 받을 수 있습니다."],
    ["사과는 어떻게 살 수 있나요?","一袋は四個で六百円です。一個ずつなら、一個二百円になります。",["4개 한 봉지 600엔 또는 낱개 200엔","3개 한 봉지 600엔만 가능","낱개 100엔만 가능","4개 한 봉지 800엔만 가능"],"봉지와 낱개는 가격이 다릅니다. 네 개 600엔과 한 개 200엔을 구별하면 필요한 수량에 맞춰 구매 방식을 정할 수 있습니다."],
    "사과는 4개 한 봉지 600엔 또는 낱개 200엔입니다. 처음에는 세 개를 원했지만 아직 구매 수량을 확정하지 않았습니다. 봉지를 나눠 달라는 요청은 하지 않았습니다.",
    branch("봉지 하나로 변경","袋入りとばら、どちらになさいますか。","4개 든 봉지 하나로 바꾸고 600엔인지 확인하세요.","四個入りを一袋ください。六百円ですね。",["4개 들이를 골랐다.","한 봉지를 요청했다.","600엔을 확인했다."],"처음 말한 세 개에서 수량을 바꾸면 새 단위를 다시 말해야 합니다. 봉지 수와 봉지 안 개수를 분리해서 정확히 확인합니다."),
    branch("낱개 세 개 유지","三つなら、ばらでご用意できます。","낱개 세 개를 선택하고 합계 600엔인지 확인하세요.","ばらで三つお願いします。全部で六百円ですか。",["낱개를 선택했다.","세 개를 유지했다.","합계 600엔을 물었다."],"낱개 세 개와 네 개 한 봉지는 총액이 같아도 수량이 다릅니다. 필요한 양을 우선한 선택을 하고 합계 금액을 확인합니다."));

  addDialogue("ja",1,"restaurant","식당에서 물과 컵 요청","식당 손님","무료 물 이용 방법을 듣고 필요한 컵을 요청하기",
    ["물을 두 잔 받을 수 있는지 물어보세요.","ご注文はお決まりですか。","お水を二ついただけますか。",["물을 요청했다.","두 잔 수량을 말했다.","정중한 질문형을 썼다."],"お水는 식당에서 물을 부탁할 때 쓰는 말입니다. 二つ로 간단히 잔 수를 전하고 정중한 받을 수 있느냐는 표현을 사용할 수 있습니다."],
    ["물은 어디에서 받아야 하나요?","お水はセルフサービスです。入口の左にコップと冷たい水があります。温かいお湯はスタッフにお声がけください。",["입구 왼쪽에서 직접","모든 물을 직원이 배달","계산대 오른쪽에서 직접","주방 안에서 직접"],"찬물은 직접 가져오는 방식이고 따뜻한 물은 직원에게 요청합니다. 셀프서비스의 위치와 예외 조건을 함께 들어야 합니다."],
    "식당 물은 셀프서비스입니다. 입구 왼쪽에 컵과 찬물이 있고 따뜻한 물은 직원에게 요청할 수 있습니다. 두 사람이 함께 식사하며 아직 물을 받지 않았습니다.",
    branch("찬물 직접 가져오기","冷たいお水でよろしいですか。","찬물로 괜찮다고 하고 직접 가져오겠다고 답하세요.","はい、大丈夫です。自分で取ってきます。",["찬물을 수락했다.","직접 가져오겠다고 했다.","직원의 질문에 답했다."],"セルフサービス 안내를 이해했다는 뜻으로 직접 가져오겠다고 답합니다. 가져다 달라는 요청을 반복하지 않고 다음 행동을 명확히 합니다."),
    branch("따뜻한 물 두 잔 요청","温かいお湯もご用意できます。","따뜻한 물 두 잔을 직원에게 부탁하세요.","では、温かいお湯を二つお願いします。",["따뜻한 물을 선택했다.","두 잔을 요청했다.","직원에게 정중히 부탁했다."],"찬물 대신 직원이 제공하는 따뜻한 물을 선택할 수 있습니다. 温かいお湯와 수량을 함께 말해 두 사람의 요청을 한 번에 전합니다."));
  addDialogue("ja",2,"dinner","식당 인원과 예약 시간 조정","식당 예약자","예약 가능 시간과 좌석 조건을 확인해 저녁 약속 정하기",
    ["금요일 저녁 7시에 네 명 예약이 가능한지 전화로 물어보세요.","お電話ありがとうございます。ご予約でしょうか。","今週の金曜日、夜七時に四名で予約できますか。",["이번 금요일이라고 했다.","저녁 7시를 말했다.","네 명 예약 가능 여부를 물었다."],"예약에서는 날짜, 시간, 인원수가 핵심 정보입니다. 今週와 夜를 넣으면 다음 주나 오전 시각으로 잘못 전달되는 일을 줄일 수 있습니다."],
    ["네 명이 같은 테이블을 쓰려면 언제 가능한가요?","七時は二名席が二つで、席が離れます。八時なら四名様が同じテーブルに座れます。",["8시","7시 같은 테이블","6시","7시 두 테이블을 붙인 자리"],"7시에 총 네 자리가 있어도 함께 앉을 수는 없습니다. 인원만 맞는 것과 같은 테이블이라는 조건을 만족하는 것을 구분합니다."],
    "이번 금요일 7시에는 떨어진 2인석 두 개만 가능합니다. 8시에는 네 명이 한 테이블에 앉을 수 있으며 아직 예약은 확정하지 않았습니다.",
    branch("8시 같은 테이블 예약","八時のお席をお取りしましょうか。","8시 네 명 같은 테이블로 예약하고 이용 시간 제한을 물어보세요.","では、金曜日の八時に四名でお願いします。同じテーブルで予約してください。席の利用時間に制限はありますか。",["금요일 8시 네 명을 선택했다.","같은 테이블을 요청했다.","이용 시간 제한을 질문했다."],"새 시간에 동의하면서 함께 앉는 조건도 다시 말합니다. 좌석이 있다고 무제한 이용 가능한 것은 아니므로 시간 제한을 따로 확인합니다."),
    branch("7시 유지하고 다른 날 조회","七時をご希望でしたら、別の日も確認できます。","금요일은 보류하고 토요일 7시 네 명 같은 테이블이 가능한지 물어보세요.","金曜日の予約はまだ入れないでください。土曜日の夜七時なら、四人が同じテーブルに座れる席は空いていますか。",["금요일 예약을 보류했다.","토요일 저녁 7시를 조회했다.","같은 테이블 네 명 조건을 유지했다."],"시간을 우선하고 날짜를 바꾸는 선택입니다. 금요일 예약을 남겨 두지 않도록 보류를 먼저 말한 뒤 대안의 빈자리를 조회합니다."));

  addDialogue("ja",2,"reserved","지정석 열차 좌석 변경하기","열차 승객","통로석 변경과 일행 인접 좌석의 차이를 확인해 선택하기",
    ["오늘 3시 열차의 창가 자리를 통로석으로 바꿀 수 있는지 물어보세요.","指定席の変更でしょうか。","今日の三時の列車を予約しています。窓側の席を通路側に変更できますか。",["오늘 3시 열차를 밝혔다.","현재 창가석이라고 했다.","통로석 변경을 요청했다."],"열차 시간 변경과 좌석 변경은 다른 요청입니다. 예약한 열차는 유지하면서 窓側에서 通路側로 바꾸고 싶다는 뜻을 전달합니다."],
    ["같은 열차의 통로석으로 바꾸면 어떤 조건인가요?","同じ列車の通路側は一席ありますが、お連れ様とは別の車両です。四時の列車なら、お二人で隣同士にできます。",["일행과 다른 객차가 됨","일행 옆자리 유지","무료로 좌석 두 개 추가","반드시 4시로 변경"],"통로석 한 자리가 남았지만 일행과 같은 객차는 아닙니다. 같은 열차를 유지할지, 시간대를 바꿔 함께 앉을지를 선택해야 합니다."],
    "오늘 3시 열차의 통로석 한 자리는 일행과 다른 객차입니다. 4시 열차라면 두 명이 붙어 앉을 수 있지만 아직 운임 차액이나 변경 수수료는 확인하지 않았습니다.",
    branch("3시 통로석 비용 확인","三時の列車の通路側でよろしいですか。","다른 객차라도 3시 통로석을 원한다고 하고 변경 비용을 확인한 뒤 확정하겠다고 하세요.","別の車両でも、三時の列車の通路側を希望します。変更前に、差額や手数料がかかるか教えてください。金額を確認してから確定したいです。",["3시 통로석을 희망했다.","다른 객차를 수용했다.","비용 확인 후 확정으로 한정했다."],"좌석 선호를 밝혔다고 변경 비용까지 동의한 것은 아닙니다. 차액과 수수료를 확인한 뒤 확정한다는 절차를 분명히 합니다."),
    branch("4시 나란한 자리 조회","四時の列車のお席もお調べできます。","4시 열차의 나란한 두 자리를 조회하되 두 사람의 표가 모두 변경되는지와 차액을 확인하세요.","四時の列車で隣同士の二席を調べてください。その場合、二人分とも変更が必要ですか。合計の差額も確認してから、変更するか決めます。",["4시 나란한 두 자리를 조회했다.","두 표의 변경 필요성을 물었다.","합계 차액 확인 후 결정한다고 했다."],"한 사람의 좌석 변경에서 두 사람의 열차 변경으로 범위가 달라집니다. 모든 표에 미치는 영향과 총비용을 확인해야 실제 선택이 가능합니다."));

  addDialogue("ja",2,"rentalumbrella","대여 우산 반납 요금 확인","우산 대여 이용자","반납 기한과 연장 요금을 듣고 반납 계획 정하기",
    ["역에서 빌린 우산을 내일 반납해도 되는지 물어보세요.","傘の返却についてのお問い合わせですか。","今日こちらで借りた傘ですが、明日返しても大丈夫ですか。延長料金も教えてください。",["오늘 빌린 우산이라고 했다.","내일 반납 가능 여부를 물었다.","연장 요금을 질문했다."],"대여물의 반납 날짜를 바꾸려면 가능 여부와 비용을 함께 물어야 합니다. 원래 빌린 날짜와 반납 희망일을 구분해 전달합니다."],
    ["무료로 반납할 수 있는 기한은 언제인가요?","明日の正午までは追加料金がかかりません。それを過ぎると一日二百円です。返却はこの駅の窓口だけです。",["내일 정오까지 이 역 창구","내일 자정까지 어느 역에서나","오늘 정오까지 이 역 창구","다음 주까지 온라인으로"],"正午는 낮 12시입니다. 반납 날짜뿐 아니라 시각과 지정 창구까지 맞아야 안내된 무료 반납 조건을 충족합니다."],
    "오늘 이 역에서 빌린 우산은 내일 정오까지 추가 요금 없이 반납할 수 있습니다. 이후 하루 200엔이며 반납 장소는 이 역 창구뿐입니다.",
    branch("정오 전 직접 반납","明日の正午までにお戻しになれますか。","내일 11시쯤 이 역 창구에 반납하겠다며 창구 여는 시간을 물어보세요.","はい、明日の十一時ごろ、この駅の窓口に返しに来ます。窓口は何時から開いていますか。",["내일 11시경을 말했다.","이 역 창구 반납을 확인했다.","창구 여는 시간을 물었다."],"무료 기한 전에 방문하더라도 창구가 열려 있어야 합니다. 반납 장소와 계획 시간을 확인한 뒤 실제 운영 시작 시각을 묻습니다."),
    branch("늦은 반납 비용 조회","正午を過ぎる場合は、延長になります。","내일 오후 3시 반납 예정이라며 추가 요금이 200엔인지와 창구에서 결제하는지 확인하세요.","明日は午後三時ごろになりそうです。その場合、追加は二百円ですか。返すときに、この窓口で支払えばいいですか。",["내일 오후 3시를 말했다.","추가 200엔 여부를 확인했다.","결제 장소와 시점을 물었다."],"기한을 넘기는 계획이라면 무료 조건을 적용해 달라고 단정하지 않습니다. 실제 요금 계산과 반납 시 결제 방법을 확인하는 의도로 이어 갑니다."));

  addDialogue("ja",2,"shoes","구매한 신발 사이즈 교환","신발 구매자","교환 조건과 재고를 확인해 사이즈 또는 매장 선택하기",
    ["어제 산 신발이 작고 실내에서만 신어 봤다며 한 치수 큰 것으로 교환 가능한지 물어보세요.","本日はどうなさいましたか。","昨日買った靴が少し小さかったです。室内で試しただけですが、一つ大きいサイズに交換できますか。",["어제 구매했다고 했다.","실내 착용만 했다고 설명했다.","한 치수 큰 사이즈 교환을 물었다."],"교환 가능성에 필요한 구매 시점과 사용 상태를 사실대로 설명합니다. 원하는 조치를 환불이 아니라 큰 사이즈 교환으로 분명하게 말합니다."],
    ["직원이 제시한 교환 조건은 무엇인가요?","レシートと箱があれば交換できます。ただ、二十五センチはこの店では黒のみです。白は駅前店にあります。",["영수증·상자가 필요하고 이 매장 25cm는 검정만 있음","영수증 없이 모든 색 교환 가능","흰색 25cm는 이 매장에만 있음","교환은 불가능하고 환불만 가능"],"교환 가능 조건과 재고는 별개입니다. 영수증과 상자를 챙기는 것 외에 원하는 색과 사이즈가 어느 매장에 있는지도 확인해야 합니다."],
    "원하는 사이즈는 25cm이며 영수증과 상자는 갖고 있습니다. 현재 매장에는 검정만 있고 흰색은 역 앞 지점에 있습니다. 아직 어느 색으로 바꿀지 결정하지 않았습니다.",
    branch("검정으로 교환","黒の二十五センチでしたら、今お試しいただけます。","검정을 신어 보겠다고 하고 사이즈가 맞으면 교환하겠다며 차액 여부를 물어보세요.","では、黒の二十五センチを試してもいいですか。サイズが合えば交換したいです。色を変える場合、差額はありますか。",["검정 25cm를 신어 보겠다고 했다.","맞으면 교환한다고 한정했다.","색 변경 차액을 물었다."],"재고가 있다는 이유로 바로 교환을 확정하지 않습니다. 착용해 크기를 확인하고 색상 변경에 따른 비용도 먼저 물어보는 순서를 연습합니다."),
    branch("흰색 지점 재고 확인","白をご希望なら、駅前店に確認できます。","흰색을 원한다며 역 앞 지점의 재고와 그곳에서 교환 가능한지 확인해 달라고 하세요.","白の二十五センチを希望します。駅前店に在庫があるかと、そちらで交換手続きができるかを確認していただけますか。取り置きできる時間も知りたいです。",["흰색 25cm를 지정했다.","다른 지점 교환 가능성을 물었다.","재고와 보관 시간을 확인했다."],"다른 매장에 물건이 있는 것과 그곳에서 교환을 처리할 수 있는 것은 다릅니다. 이동하기 전에 두 조건과 보관 기한까지 확인합니다."));

  addDialogue("ja",2,"classbooking","지역 강좌 신청 조건 확인","문화센터 신청자","체험 강좌의 준비물과 비용·취소 조건을 확인하기",
    ["다음 일요일 초보자 도예 체험에 빈자리가 있는지 물어보세요.","どの講座についてでしょうか。","来週の日曜日の、初心者向けの陶芸体験に空きはありますか。初めてでも参加できますか。",["다음 일요일 강좌를 지정했다.","초보자 도예 체험을 말했다.","빈자리와 첫 참여 가능성을 물었다."],"일반 강좌와 일회성 체험은 다를 수 있습니다. 날짜와 초보자 대상이라는 조건을 함께 밝혀 본인에게 맞는 수업을 조회합니다."],
    ["체험비 3천 엔에 포함되지 않은 것은 무엇인가요?","初めての方も参加できます。三千円には材料と道具の貸し出しが含まれますが、完成品の送料は別です。エプロンをご持参ください。",["완성품 배송료","재료비","도구 대여료","수업 참여비"],"材料와 道具の貸し出し는 포함되지만 送料는 별도입니다. 비용 조건과 본인이 가져올 앞치마를 구분해 듣는 연습입니다."],
    "다음 일요일 도예 체험은 초보자도 참여할 수 있습니다. 3천 엔에 재료와 도구 대여가 포함되고 배송은 별도이며 앞치마를 가져가야 합니다. 신청은 아직 안 했습니다.",
    branch("방문 수령 문의","作品は発送することもできます。","배송 대신 직접 받으러 갈 수 있는지와 완성 예상일을 물어보세요.","送料をかけずに、完成品を直接取りに行くことはできますか。完成までどのくらいかかるかも、申し込む前に確認したいです。",["직접 수령 가능성을 물었다.","완성 소요 시간을 질문했다.","신청 전 확인이라고 밝혔다."],"수업에 참여한 날 바로 완성품을 가져갈 수 있다고 가정하지 않습니다. 직접 수령 여부와 완성 시간을 확인해 총비용과 재방문을 계획합니다."),
    branch("취소 조건 먼저 확인","お申し込みは今から受け付けています。","일정이 확실하지 않아 취소 기한과 수수료를 알고 나서 신청하겠다고 하세요.","予定がまだ確定していないので、キャンセルできる期限と手数料を教えてください。条件を確認してから申し込みたいので、今は予約しないでください。",["일정이 미정이라고 했다.","취소 기한과 수수료를 물었다.","현재 예약하지 말라고 했다."],"빈자리가 있다는 안내는 신청 의사를 요구하는 강제가 아닙니다. 취소 조건을 받은 뒤 판단하겠다고 말해 조회와 예약을 구분합니다."));

  addDialogue("ja",2,"wifi","여행용 와이파이 수령 장소 변경","통신기기 대여 예약자","공항 수령 창구의 운영 시간과 배송 변경 조건 확인하기",
    ["항공편이 늦어져 밤 9시 도착인데 예약한 와이파이를 받을 수 있는지 물어보세요.","ご予約の受け取りについてでしょうか。","飛行機が遅れて、空港に着くのが夜九時になりそうです。予約したワイファイは、その時間でも受け取れますか。",["지연 사유를 말했다.","밤 9시 도착을 밝혔다.","예약 기기 수령 가능 여부를 물었다."],"예약이 있어도 창구가 계속 열려 있는 것은 아닙니다. 도착 예정 시각을 명확히 말해 운영 시간 안에 수령 가능한지 확인합니다."],
    ["직원이 제안한 대안은 무엇인가요?","空港カウンターは八時までです。ホテル配送なら追加五百円で、最短でも翌日の午後になります。今夜の配達はできません。",["500엔 추가 호텔 배송은 빨라도 다음 날 오후","밤 9시 공항 창구 수령 보장","추가 요금 없이 오늘 밤 호텔 배송","오늘 밤 보관함에 자동 배달"],"호텔 배송이라는 대안이 있어도 오늘 밤 인터넷을 쓸 수 있는 것은 아닙니다. 추가 요금과 가장 빠른 도착 시각을 함께 파악해야 합니다."],
    "공항 창구는 오후 8시에 닫고 도착 예정은 밤 9시입니다. 호텔 배송은 500엔 추가이며 빨라도 내일 오후입니다. 오늘 밤 배송은 불가능하고 아직 변경은 안 했습니다.",
    branch("호텔 배송 조건 확인","ホテル配送への変更をご希望ですか。","배송 변경을 희망하되 호텔 수령 가능 여부를 확인하고 주소 제출 방법과 확정 시점을 물어보세요.","ホテル配送に変更したいですが、先にホテルで受け取れるか確認します。住所はどの方法で送ればいいですか。変更が確定する期限と、到着予定の連絡方法も教えてください。",["호텔 확인을 먼저 하겠다고 했다.","주소 제출 방법을 물었다.","변경 기한과 도착 연락을 확인했다."],"배송을 희망해도 호텔이 대신 받을 수 있는지 먼저 확인합니다. 개인정보를 전달할 공식 경로와 실제 변경이 확정되는 조건을 질문합니다."),
    branch("다음 날 공항 수령 문의","翌日の空港受け取りも確認できます。","내일 아침 공항에 다시 가서 받을 수 있는지와 하루 늦은 수령의 대여 기간 영향을 물어보세요.","ホテル配送にはまだ変更しないでください。明日の朝、空港カウンターで受け取れますか。一日遅れて受け取る場合、返却日と料金がどうなるかも確認したいです。",["호텔 배송 변경을 보류했다.","다음 날 아침 공항 수령을 물었다.","반납일과 요금 영향을 확인했다."],"수령이 늦어졌다고 대여 종료일이 자동 연장된다고 가정하지 않습니다. 원래 예약을 유지할 때의 수령 가능성과 비용·반납일을 함께 묻습니다."));
  addDialogue("ja",3,"invoice","청구서의 중복 항목 확인","서비스 이용 업체 담당자","청구 금액의 오류 가능성과 납부 기한을 확인하고 수정 요청하기",
    ["이번 달 청구서에 같은 배송비가 두 번 있어 내역 확인을 요청하되 전체 금액이 틀렸다고 단정하지 마세요.","今月の請求書について、どのようなご用件でしょうか。","今月の請求書で、同じ日付と伝票番号の配送料が二行記載されています。重複か別の請求なのか、内訳を確認していただけますか。まだ誤請求と断定しているわけではありませんが、支払う前に根拠を確認したいです。",["중복 의심 항목의 날짜·번호를 설명했다.","내역 확인을 요청했다.","오류로 단정하지 않았다."],"확인된 사실과 오류라는 판단을 나누어 말합니다. 같은 날짜와 전표 번호를 단서로 제시하면 담당자가 실제 거래 내역을 대조할 수 있습니다."],
    ["담당자가 확정한 것은 무엇인가요?","一行は再配達分の可能性がありますが、担当部署の確認が必要です。二営業日以内に結果をご連絡します。支払期限の延長はまだ承認されていません。",["2영업일 내 확인 결과 연락, 납부 연장은 미승인","중복 청구와 연장 모두 확정","재배송비 면제 확정","납부 의무가 전부 없어짐"],"可能性는 확정이 아니며 결과 연락 약속과 기한 연장은 별개입니다. 검토 중이라는 이유만으로 납부를 미뤄도 된다고 해석하지 않습니다."],
    "같은 날짜·전표 번호 배송비 두 줄을 문의했습니다. 한 줄은 재배송일 가능성이 있지만 미확정입니다. 결과는 2영업일 내 연락하며 납부 기한 연장은 아직 승인되지 않았습니다.",
    branch("정정과 연장 별도 요청","確認結果をお待ちいただけますか。","확인을 기다리되 정정 시 수정 청구서를 요청하고 납부 연장 가능 여부를 별도로 서면 확인하세요.","確認結果をお待ちします。訂正が必要な場合は、修正後の請求書と変更箇所を送ってください。また、調査中の支払期限を延長できるか、別途確認をお願いします。延長が未承認であることは理解していますので、正式な期限と問い合わせ番号を書面でいただけますか。",["수정 청구서와 변경 내역을 요청했다.","납부 연장을 별도로 요청했다.","미승인 상태와 공식 기한을 확인했다."],"오류 조사와 기한 연장을 같은 승인으로 취급하지 않습니다. 수정 서류와 공식 납부 기한을 따로 남겨 정산 담당자가 확인할 수 있게 합니다."),
    branch("이의 없는 금액 처리 문의","争いのない項目について、先にお支払いを希望されますか。","일부 선납이 가능한지와 미확정 항목의 처리 방식·수수료 영향을 묻고 답변 전 납부액을 정하지 마세요.","問題のない項目だけ先に支払うことは可能でしょうか。その場合、確認中の配送料の扱いと、遅延手数料が発生する条件を教えてください。一部入金で請求全体が未払い扱いになるかも確認した上で、支払額を社内で決めたいと思います。",["이의 없는 부분의 선납 가능성을 물었다.","잔여 항목과 지연 비용 처리를 물었다.","조건 확인 후 납부액 결정으로 한정했다."],"일부 금액을 먼저 내는 것이 모든 지연 비용을 막는다고 가정하지 않습니다. 입금 처리와 잔액의 상태를 알아야 내부 승인과 납부를 결정할 수 있습니다."));

  addDialogue("ja",3,"internet","인터넷 장애와 요금제 제안 구분","인터넷 가입자","장애 복구와 유료 요금제 변경을 분리해 문의하기",
    ["어제부터 인터넷이 끊겼고 기기를 재시작했지만 해결되지 않았다며 장애 확인을 요청하세요.","インターネットの接続について、お困りでしょうか。","昨日の夕方から接続できず、案内に従って機器を再起動しましたが改善しませんでした。地域の障害か、個別の回線の問題か確認していただけますか。まず現在の契約で復旧する方法と見通しを知りたいです。",["장애 시작 시각을 설명했다.","재시작 후에도 미해결이라고 했다.","현 계약의 복구를 우선 요청했다."],"이미 한 조치를 알려 같은 안내가 반복되지 않게 합니다. 장애 복구를 요청하는 것과 더 비싼 계약으로 바꾸는 것을 구분하는 대화입니다."],
    ["담당자의 설명으로 맞는 것은 무엇인가요?","地域の障害を確認しており、復旧時刻は未定です。上位プランの案内もできますが、今回の障害が早く直ることを保証するものではありません。",["지역 장애이며 상위 요금제로 바꿔도 조기 복구 보장은 없음","개인 기기 고장으로 확정","상위 요금제 변경 시 즉시 복구 확정","복구 시각은 오늘 정오로 확정"],"상품 제안이 장애 해결책으로 보장되는 것은 아닙니다. 복구 시각 미정이라는 사실과 상위 계약 안내를 서로 다른 정보로 파악해야 합니다."],
    "어제 저녁부터 인터넷이 끊겨 기기를 재시작했지만 해결되지 않았습니다. 지역 장애로 확인됐고 복구 시각은 미정입니다. 상위 요금제로 바꿔도 이번 장애의 빠른 복구는 보장되지 않습니다.",
    branch("현 계약 복구와 안내 요청","現在のプランのまま、復旧のご案内をしましょうか。","현재 요금제를 유지하고 복구 알림과 장애 기간 요금 조정 규정을 확인하세요.","はい、プランは変更せず、現在の契約での復旧を待ちます。復旧時の通知方法と、次に状況を確認できる時間を教えてください。また、利用できなかった期間の料金調整について、適用条件と申請方法が分かる正式な案内を送っていただけますか。",["요금제 유지를 명시했다.","복구 알림과 다음 확인 시점을 물었다.","요금 조정 조건·신청 방법을 요청했다."],"장애가 있다는 이유로 요금 감면이 자동 확정됐다고 말하지 않습니다. 현 계약의 복구와 알림을 요청하고 조정 규정을 별도로 확인합니다."),
    branch("요금제는 비교 자료만 요청","上位プランの比較資料をお送りすることはできます。","비교 자료만 받고 변경은 하지 말라며 총요금과 약정·해지 조건을 요청하세요.","比較資料はお願いしますが、契約変更の申し込みではありません。月額の総額、契約期間、解約時の費用を書面で確認したいです。今回の障害の復旧が早まる保証はないと理解していますので、復旧の連絡は現在の契約のまま続けてください。",["자료 요청과 계약 신청을 구분했다.","총요금·기간·해지 비용을 물었다.","복구 보장 부재와 현 계약 유지를 확인했다."],"관심을 보였다는 이유로 요금제 변경을 확정하지 않습니다. 가격 비교에 필요한 장기 조건을 받고 장애 연락은 기존 계약으로 계속 받습니다."));

  addDialogue("ja",3,"festival","축제 봉사 물품 구매 승인","지역 축제 봉사 담당자","봉사 준비 물품의 예산과 사전 승인 권한을 확인하기",
    ["접수대 물품 구입을 맡을 수 있지만 개인 돈으로 사기 전에 예산과 환급 절차를 알고 싶다고 하세요.","受付で使う備品の準備をお願いできますか。","受付用の備品の準備はお手伝いできます。ただ、個人で立て替える前に、使える予算と事前承認の担当者を確認させてください。必要な品目と、領収書の宛名や精算の手順も教えていただけると助かります。",["준비를 도울 의사를 밝혔다.","개인 선결제 전 예산·승인자를 물었다.","품목과 증빙 절차를 확인했다."],"봉사 역할을 맡는 것과 개인 지출 책임을 맡는 것은 다릅니다. 구매 전에 예산 범위와 승인·정산 절차를 알아야 불필요한 부담을 피할 수 있습니다."],
    ["허용된 구매 절차는 무엇인가요?","上限は五千円ですが、購入前に会計担当の承認が必要です。領収書の宛名は実行委員会です。予算内でも、未承認の購入は精算できない場合があります。",["5천 엔 이내라도 구매 전 회계 승인 필요","5천 엔 이하면 승인 없이 항상 환급","본인 이름 영수증만 필요","구매 후 어느 직원이나 승인 가능"],"예산 한도와 승인 필요성은 별개 조건입니다. 한도 안에서 샀어도 미승인 지출은 정산되지 않을 수 있다는 경고를 정확히 듣습니다."],
    "접수 물품 예산은 5천 엔이고 한도 안이어도 구매 전 회계 담당자 승인이 필요합니다. 영수증 명의는 실행위원회이며 미승인 지출은 정산되지 않을 수 있습니다. 아직 개인 돈으로 구매하지 않았습니다.",
    branch("품목 목록 승인 요청","購入予定の一覧を会計に送っていただけますか。","목록과 예상액을 먼저 보내고 승인 전 구매하지 않겠다며 승인 기록 방법을 물어보세요.","品目と見積金額の一覧を先に会計担当へ送ります。五千円以内でも承認をいただくまでは購入しません。承認はメールで残していただけますか。購入後は実行委員会宛ての領収書を提出しますので、提出期限と提出先も確認させてください。",["목록·예상액을 사전 제출했다.","승인 전 구매하지 않겠다고 했다.","서면 승인과 정산 제출처·기한을 물었다."],"구매 목록을 전송하는 것만으로 승인됐다고 가정하지 않습니다. 명시적인 승인 기록을 기다리고 영수증 요건과 제출 기한을 함께 확인합니다."),
    branch("개인 선결제 없이 수령만 담당","事務局から直接注文する方法も相談できます。","개인 선결제는 어렵다고 하고 사무국이 구매하면 수령·수량 점검은 돕겠다고 제안하세요.","今回は個人での立て替えが難しいため、事務局から直接注文していただくことは可能でしょうか。私は納品の受け取りと数量の確認を担当できます。発注権限は持たない形でお手伝いしたいので、注文担当者と受け渡しの日時を教えてください。",["개인 선결제가 어렵다고 밝혔다.","사무국 직접 구매를 요청했다.","수령·수량 확인으로 역할을 한정했다."],"개인 돈을 쓰지 않는 대안으로 봉사를 이어 갈 수 있습니다. 발주 권한 없이 물품 수령을 돕는다는 역할 경계를 구체적으로 제안합니다."));

  addDialogue("ja",3,"absence","수업 결석 사유 공개 범위","성인 강좌 수강생","결석 절차를 따르면서 개인 사정의 공유 범위를 정하기",
    ["개인 사정으로 다음 주 수업에 못 간다며 필요한 결석 절차만 물어보세요.","来週のご出席について、ご連絡でしょうか。","私的な事情で来週の授業を欠席します。必要な連絡先や提出物があれば教えてください。事情の詳しい内容は今のところ共有を控えたいのですが、欠席手続きに必須の情報を確認させていただけますか。",["다음 주 결석을 알렸다.","필수 절차와 정보를 물었다.","상세 사유 공유를 보류했다."],"결석 사실 통지와 상세 사정 공개를 나누어 말할 수 있습니다. 필요한 정보만 확인하며 운영 절차에는 협조하겠다는 의도를 전달합니다."],
    ["반 전체에 전달되는 정보는 무엇인가요?","手続きには氏名と欠席日だけで結構です。講師には欠席の事実を伝えますが、詳しい理由をクラス全体へ知らせる必要はありません。資料は後でお渡しできます。",["상세 사유를 반 전체에 알릴 필요가 없음","모든 개인 사정을 반에 공지해야 함","상세 사유 없이는 결석 처리 불가","결석하면 자료를 받을 수 없음"],"필수 정보는 이름과 날짜이고 강사에게는 결석 사실만 전달됩니다. 자료 제공 가능성도 상세 사유 공개와 연결되지 않은 안내입니다."],
    "다음 주 성인 강좌에 개인 사정으로 결석합니다. 필수 정보는 이름과 결석 날짜이며 강사에게 결석 사실만 전합니다. 자세한 사유는 반 전체에 공유할 필요가 없고 자료는 나중에 받을 수 있습니다.",
    branch("필수 정보만 제출","お名前と欠席日をお知らせください。","이름과 날짜는 지정 양식으로 내고 상세 사유는 공유하지 않도록 하며 자료 수령 방법을 물어보세요.","氏名と欠席日は指定のフォームで提出します。講師には欠席の事実のみお伝えいただき、詳しい事情はクラス内で共有しないようお願いします。後から資料を受け取れるとのことですが、受け取り方法と、補うべき課題があるかを教えてください。",["필수 정보를 지정 방식으로 제출했다.","사유 공유 범위를 제한했다.","자료와 보충 과제를 물었다."],"절차상 필요한 정보는 제출하면서 사유의 공개 범위를 명확히 합니다. 수업을 따라가기 위한 자료와 과제는 별도 요청으로 이어 갑니다."),
    branch("개별 보충 상담 요청","必要であれば、講師との個別相談も調整できます。","강사와 진도 보충만 개별 상담하고 사유 설명은 하지 않겠다며 상담 시간을 요청하세요.","授業の進度を補う方法について、講師と個別に相談したいです。ただし、欠席理由の詳しい説明をするための面談ではありません。短時間で相談できる候補日時を教えていただけますか。クラスへの連絡は欠席の事実だけでお願いします。",["진도 보충 상담을 요청했다.","사유 설명 면담으로 확대하지 않았다.","상담 시간과 반 공지 범위를 확인했다."],"개별 면담에 동의해도 개인 사정을 모두 공개하겠다는 뜻은 아닙니다. 상담 목적을 학습 보충으로 정하고 일정 조율을 요청하는 연습입니다."));

  addDialogue("ja",3,"freelance","외주 원고 이용 권리 협의","원고를 맡을 작성자","납품 범위와 재사용 권리·추가 수정 조건을 협의하기",
    ["기사 작성 제안을 받고 분량·마감과 게재 매체, 재사용 권리를 먼저 확인하세요.","来月公開する記事を一本お願いできますか。","ご依頼ありがとうございます。お引き受けする前に、文字数と納期、掲載する媒体を確認させてください。また、他の媒体への転載や二次利用を予定されているか、修正対応が何回まで含まれるかも伺いたいです。",["수락 전 분량과 마감을 물었다.","게재 매체와 재사용을 확인했다.","수정 횟수를 질문했다."],"기사 한 편이라는 말만으로 저작물 이용 범위를 알 수 없습니다. 납품 조건과 이후 활용, 수정 업무를 함께 확인해야 계약 범위를 판단할 수 있습니다."],
    ["현재 제안에 포함된 이용 범위는 무엇인가요?","二千字で月末納品、修正は一回です。自社サイトへの掲載のみを想定しています。広告への転用や他社への提供は、別途条件を相談する形です。",["자사 사이트 게재만, 광고·타사 제공은 별도 협의","모든 광고와 타사 제공까지 무제한","수정 무제한","즉시 납품과 5천 자"],"자사 사이트 게재와 광고 사용은 다른 이용 방식입니다. 별도 협의라는 말은 추가 사용 권리나 대가가 이미 확정됐다는 뜻이 아닙니다."],
    "제안된 원고는 2천 자, 월말 납품, 수정 1회이며 자사 사이트 게재만을 전제로 합니다. 광고 활용이나 타사 제공은 별도 조건 협의입니다. 아직 계약을 검토하거나 의뢰를 수락하지 않았습니다.",
    branch("한정 범위로 계약안 요청","この条件で契約書案を作成しましょうか。","2천 자·월말·수정 1회·자사 사이트 한정으로 계약안을 요청하고 추가 이용은 사전 서면 협의로 넣으세요.","二千字、月末納品、修正一回、自社サイトへの掲載に限る条件で契約書案をお願いします。広告への転用、他社提供、追加修正は、実施前に費用と範囲を別途書面で合意する形にしてください。契約内容を確認してから、正式にお引き受けするかお返事します。",["현재 납품·수정·게재 조건을 되짚었다.","추가 이용과 수정의 사전 합의를 요청했다.","계약 검토 후 수락으로 한정했다."],"계약안 작성 요청은 최종 수락과 구분합니다. 추가 사용의 범위와 비용을 서면으로 먼저 합의하도록 해 처음의 한정된 이용 조건을 유지합니다."),
    branch("수정 대신 일정 재협의","納期についてご希望があれば伺います。","월말 납품은 어렵고 다음 달 5일을 제안하되 이용 범위는 그대로 두고 공개 일정 영향을 물어보세요.","その利用範囲と修正一回という条件は理解しました。ただ、月末の納品は難しいため、翌月五日への変更をご相談できますか。掲載開始日に影響があるかも確認したいです。納期の合意ができるまでは、制作開始の確約は控えさせてください。",["다음 달 5일 납품을 제안했다.","기존 이용·수정 범위를 유지했다.","공개 일정과 수락 보류를 확인했다."],"권리 조건을 이해해도 납기를 충족하지 못하면 별도 협의가 필요합니다. 새 날짜를 제안하고 공개 일정 영향을 확인한 뒤 실제 수락을 결정합니다."));

  addDialogue("ja",3,"interview","면접에서 근무 시간 확인","채용 면접 지원자","공고의 근무 시간과 잔업·주말 업무 조건을 구체적으로 확인하기",
    ["공고는 평일 9시부터 6시라서 지원했다며 잔업과 주말 근무 빈도를 면접관에게 물어보세요.","勤務条件について、確認しておきたいことはありますか。","求人票の平日九時から十八時という勤務時間を確認して応募しました。実際の残業の頻度と、休日出勤が発生する場合の事前連絡について伺えますか。継続して働ける条件かを判断するため、通常時と繁忙期を分けて教えていただきたいです。",["공고의 평일 시간을 지칭했다.","잔업과 주말 통지 조건을 물었다.","평시와 성수기를 나눠 확인했다."],"모호하게 바쁜지 묻는 대신 정규 시간과 예외 상황을 나누어 질문합니다. 근무 조건 확인은 입사 동의나 모든 일정 수용과 다른 단계입니다."],
    ["면접관의 설명으로 확실한 것은 무엇인가요?","通常は月十時間程度の残業ですが、繁忙期は増えることがあります。土曜勤務は事前相談としていますが、頻度と代休の扱いは人事に確認が必要です。",["평시 월 약 10시간 잔업, 토요일 빈도·대휴는 인사 확인 필요","잔업과 토요일 근무가 전혀 없음","모든 토요일 근무와 대휴 보장","성수기에도 잔업 10시간 상한 확정"],"程度는 대략적인 수치이고 성수기에는 늘 수 있습니다. 토요일 사전 협의가 있다고 해도 빈도나 대체 휴일 조건까지 확정된 것은 아닙니다."],
    "공고는 평일 9시부터 18시입니다. 평상시 잔업은 월 약 10시간이나 성수기에는 늘 수 있습니다. 토요일 근무는 사전 협의하며 빈도와 대휴 조건은 인사 확인이 필요하고 아직 근무에 동의하지 않았습니다.",
    branch("인사 서면 확인 요청","人事から補足の説明をお送りしましょうか。","성수기 잔업·토요일 빈도·대휴 조건을 인사에게 서면으로 받고 검토 후 답하겠다고 하세요.","お願いします。繁忙期の残業の目安、土曜勤務の頻度と連絡時期、代休の取り扱いを人事から書面でいただけますか。通常の残業は月十時間程度との理解ですが、上限が保証されたとは受け取っていません。条件を確認した上で、勤務可能かお返事したいです。",["미확정 조건을 서면 요청했다.","10시간을 보장 상한으로 바꾸지 않았다.","검토 후 근무 가능성 응답으로 한정했다."],"대략적인 실적을 계약상 상한처럼 받아들이지 않습니다. 인사 확인이 필요한 조건을 기록으로 받은 뒤 지속 근무 가능성을 판단하겠다고 말합니다."),
    branch("토요일 제약 먼저 전달","土曜勤務について、ご事情があれば伺います。","정기적인 토요일 근무는 어렵고 예외는 개별 상담이라며 이 조건으로 채용 검토 가능한지 물어보세요.","定期的な土曜勤務は難しいため、その点は先にお伝えしたいです。例外的な対応は日程ごとの相談になりますが、対応できると一律にお約束はできません。この条件でも選考を進めていただけるか、人事に確認していただくことは可能でしょうか。",["정기 토요일 근무가 어렵다고 했다.","예외도 개별 상담으로 한정했다.","해당 조건의 전형 진행 가능성을 물었다."],"모든 예외에 대응할 수 있다고 약속하지 않고 실제 제약을 설명합니다. 업무 조건과 본인의 가능 범위가 맞는지 채용 담당자가 검토하도록 요청합니다."));
})();
