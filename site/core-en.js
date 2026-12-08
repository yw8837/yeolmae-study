/* Original English sentence-learning entries. Load after word-deck.js.
   Levels are teaching tiers (0–5), not an official examination vocabulary list.
   The transfer sentence changes the situation while retaining the taught sense. */
(() => {
  "use strict";
  const tiers = [
    `
toothpaste|치약|Put a little ___ on your toothbrush.|This ___ tastes like mint.|칫솔에 치약을 조금 짜세요.|이 치약은 민트 맛이 난다.
socks|양말|My ___ are wet from the rain.|I need clean ___ for tomorrow.|내 양말이 비에 젖었다.|내일 신을 깨끗한 양말이 필요하다.
coat|외투|Wear a warm ___ outside.|Hang your ___ by the door.|밖에서는 따뜻한 외투를 입으세요.|외투를 문 옆에 걸어 두세요.
jacket|재킷|This ___ has two big pockets.|Take a light ___ for the cool evening.|이 재킷에는 큰 주머니가 두 개 있다.|서늘한 저녁에 대비해 가벼운 재킷을 챙기세요.
sweater|스웨터|My red ___ is soft and warm.|She wears a ___ over her shirt.|내 빨간 스웨터는 부드럽고 따뜻하다.|그녀는 셔츠 위에 스웨터를 입는다.
trousers|바지|These ___ are too long for me.|He bought a pair of black ___ for work.|이 바지는 나에게 너무 길다.|그는 출근할 때 입을 검은 바지 한 벌을 샀다.
spoon|숟가락|Use a ___ to eat your soup.|There is a small ___ beside the yogurt.|숟가락으로 국을 드세요.|요구르트 옆에 작은 숟가락이 있다.
knife|칼|This ___ is sharp, so be careful.|We need a ___ to slice the bread.|이 칼은 날카로우니 조심하세요.|우리는 빵을 썰 칼이 필요하다.
bottle|병|Fill this ___ with cold water.|The empty ___ is made of glass.|이 병에 찬물을 채우세요.|그 빈 병은 유리로 만들어졌다.
drawer|서랍|My pens are in the top ___.|Close the ___ after you take out a spoon.|내 펜들은 맨 위 서랍에 있다.|숟가락을 꺼낸 뒤에는 서랍을 닫으세요.
stairs|계단|The ___ lead to the second floor.|Please walk slowly down the ___.|그 계단은 2층으로 이어진다.|계단을 천천히 내려가 주세요.
bathroom|욕실|There is a clean towel in the ___.|Our ___ has a shower but no bathtub.|욕실에 깨끗한 수건이 있다.|우리 욕실에는 샤워기는 있지만 욕조는 없다.
lunch|점심 식사|We eat ___ at twelve.|I made a sandwich for my ___.|우리는 12시에 점심을 먹는다.|나는 점심으로 먹을 샌드위치를 만들었다.
snack|간식|I have a small ___ after school.|Take a ___ for the long bus ride.|나는 방과 후에 간식을 조금 먹는다.|장시간 버스를 타는 동안 먹을 간식을 챙기세요.
glasses|안경|I need my ___ to read the sign.|Her ___ fell off when she bent down.|나는 표지판을 읽으려면 안경이 필요하다.|그녀가 몸을 숙이자 안경이 떨어졌다.
hallway|복도|Leave your shoes in the ___.|The lights in the ___ turn on at night.|신발을 복도에 두세요.|복도의 등은 밤에 켜진다.
charger|충전기|I left my phone ___ at home.|Can I borrow a ___ for this tablet?|나는 휴대전화 충전기를 집에 두고 왔다.|이 태블릿에 쓸 충전기를 빌릴 수 있을까요?
comb|빗|Use this ___ for your hair.|A small ___ fits in my pocket.|이 빗으로 머리를 빗으세요.|작은 빗 하나는 내 주머니에 들어간다.
tissue|화장지 한 장|Please pass me a ___ for my nose.|She used a ___ to wipe her eyes.|코를 닦게 화장지 한 장을 건네주세요.|그녀는 화장지 한 장으로 눈가를 닦았다.
napkin|냅킨|Put a ___ on your lap.|The waiter brought an extra ___ with the meal.|무릎 위에 냅킨을 놓으세요.|직원은 식사와 함께 냅킨 한 장을 더 가져왔다.
`,
    `
unlock|잠금을 풀다|Use your key to ___ the door.|I enter a code to ___ my phone.|열쇠로 문 잠금을 푸세요.|나는 휴대전화의 잠금을 풀기 위해 암호를 입력한다.
fold|접다|Please ___ the paper in half.|We ___ the clean towels before putting them away.|종이를 반으로 접어 주세요.|우리는 깨끗한 수건을 개어서 정리한다.
hang|걸다|You can ___ your bag on this hook.|Please ___ the wet shirt outside to dry.|이 고리에 가방을 걸어도 됩니다.|젖은 셔츠를 밖에 걸어 말려 주세요.
wipe|닦다|Please ___ the table with a damp cloth.|I use a soft cloth to ___ my glasses.|젖은 천으로 탁자를 닦아 주세요.|나는 안경을 닦을 때 부드러운 천을 쓴다.
rinse|물로 헹구다|Please ___ the cup with clean water.|We ___ the vegetables before cooking them.|컵을 깨끗한 물로 헹궈 주세요.|우리는 채소를 요리하기 전에 물로 헹군다.
peel|껍질을 벗기다|Can you ___ this orange for me?|I need to ___ the potatoes before I boil them.|이 오렌지 껍질을 벗겨 줄 수 있나요?|나는 감자를 삶기 전에 껍질을 벗겨야 한다.
stir|휘젓다|Use a spoon to ___ the soup.|Please ___ the paint before using it.|숟가락으로 국을 저으세요.|페인트를 사용하기 전에 저어 주세요.
pour|붓다|Please ___ the juice into my cup.|Let the tea cool before you ___ it.|내 컵에 주스를 부어 주세요.|차가 식은 뒤에 부으세요.
fill|채우다|Please ___ the bucket with water.|We need to ___ the car's tank before the trip.|양동이에 물을 채워 주세요.|우리는 여행 전에 차에 연료를 가득 채워야 한다.
pack|짐을 꾸리다|I need to ___ my bag tonight.|We ___ our suitcases the day before we travel.|나는 오늘 밤 가방을 싸야 한다.|우리는 여행을 떠나기 전날 여행 가방을 싼다.
unpack|짐을 풀다|Let's ___ our bags when we get home.|You can ___ your suitcase in the hotel room.|집에 도착하면 가방을 풀자.|호텔 객실에서 여행 가방을 풀어도 됩니다.
tidy|정리하다|Please ___ your desk before dinner.|We ___ the living room when guests are coming.|저녁을 먹기 전에 책상을 정리해 주세요.|우리는 손님이 올 때 거실을 정리한다.
join|함께 참여하다|Would you like to ___ us for lunch?|You can ___ the class next Monday.|우리와 함께 점심을 먹을래요?|다음 월요일부터 그 수업에 참여해도 됩니다.
invite|초대하다|Let's ___ our neighbors to dinner.|We plan to ___ a local artist to our school.|이웃들을 저녁 식사에 초대하자.|우리는 지역 예술가를 학교에 초대할 계획이다.
answer|대답하다|Please ___ the teacher's question.|I will ___ your message after work.|선생님의 질문에 대답해 주세요.|나는 퇴근한 뒤에 메시지에 답하겠다.
repeat|반복해서 말하다|Could you ___ the last sentence?|Please ___ the address more slowly.|마지막 문장을 다시 말해 주시겠어요?|주소를 더 천천히 다시 말해 주세요.
spell|철자를 말하다|Can you ___ your name for me?|Please ___ the street name so I can write it down.|이름의 철자를 말해 줄 수 있나요?|내가 적을 수 있도록 도로명의 철자를 말해 주세요.
push|밀다|You need to ___ the door to open it.|Help me ___ this heavy cart up the hill.|문을 열려면 밀어야 한다.|이 무거운 수레를 언덕 위로 미는 것을 도와주세요.
pull|당기다|Please ___ the handle toward you.|We ___ the rope together to move the boat.|손잡이를 자기 쪽으로 당겨 주세요.|우리는 배를 움직이려고 함께 밧줄을 당긴다.
save|아끼다|Turn off the lights to ___ energy.|Taking the shortcut can ___ time.|전기를 아끼려면 불을 끄세요.|지름길을 택하면 시간을 아낄 수 있다.
`,
    `
layover|항공편 사이의 경유 대기|We have a two-hour ___ in Seoul before our next flight.|A long ___ gives us time to eat before boarding.|우리는 다음 비행편을 타기 전에 서울에서 두 시간 동안 경유 대기를 한다.|경유 대기 시간이 길면 탑승 전에 식사할 시간이 있다.
round-trip|왕복의|I'd like a ___ ticket to the island.|A ___ fare includes the journey back, but check the travel dates.|그 섬으로 가는 왕복표를 사고 싶습니다.|왕복 운임에는 돌아오는 여정이 포함되지만 여행 날짜를 확인해야 한다.
aisle|통로|Please keep your bag out of the ___.|The flight attendant moved a cart down the ___.|가방을 통로에 두지 마세요.|승무원은 통로를 따라 카트를 밀고 갔다.
carry-on|기내 반입 가방|This ___ fits under the seat in front of me.|The airline will measure each ___ before boarding.|이 기내 반입 가방은 내 앞 좌석 아래에 들어간다.|항공사는 탑승 전에 기내 반입 가방의 크기를 하나씩 잴 것이다.
check-in|탑승 수속|Online ___ opens twenty-four hours before departure.|Allow extra time for ___ if you have a large suitcase.|온라인 탑승 수속은 출발 24시간 전에 시작된다.|큰 여행 가방이 있다면 탑승 수속 시간을 넉넉히 잡으세요.
checkout|호텔 퇴실 수속|Hotel ___ is at eleven in the morning.|Ask about late ___ before deciding to stay in the room longer.|호텔 퇴실 시각은 오전 11시다.|객실에 더 오래 머무르기로 정하기 전에 늦은 퇴실에 관해 문의하세요.
itinerary|여행 일정표|Our ___ includes two nights in Kyoto and one in Osaka.|Send me the updated ___ when the train times are confirmed.|우리 여행 일정표에는 교토에서의 2박과 오사카에서의 1박이 포함되어 있다.|열차 시간이 확정되면 갱신된 여행 일정표를 보내 주세요.
reservation|예약|I have a ___ for a table for four at seven.|The hotel could not find my ___ until I showed the confirmation number.|나는 7시에 네 명이 앉을 테이블을 예약했다.|호텔은 내가 예약 확인 번호를 보여 주고 나서야 예약을 찾을 수 있었다.
accommodation|숙박 시설|The company provides ___ near the training center.|We need affordable ___ within walking distance of the station.|회사는 교육장 근처에 숙박 시설을 제공한다.|우리는 역에서 걸어갈 수 있는 거리에 저렴한 숙박 시설이 필요하다.
cancellation|취소|The hotel allows free ___ until noon the day before arrival.|A flight ___ forced us to find another way home.|그 호텔은 도착 전날 정오까지 무료 취소를 허용한다.|항공편 취소 때문에 우리는 집에 갈 다른 방법을 찾아야 했다.
reception|호텔 안내 데스크|Please leave your room key at ___ when you go out.|The staff at ___ can help you arrange a taxi.|외출할 때 객실 열쇠를 호텔 안내 데스크에 맡겨 주세요.|호텔 안내 데스크 직원이 택시를 잡는 일을 도와줄 수 있다.
deposit|보증금|We paid a refundable ___ when we rented the bicycle.|The rental company will return the ___ after checking the equipment.|우리는 자전거를 빌릴 때 돌려받을 수 있는 보증금을 냈다.|대여 회사는 장비를 점검한 뒤 보증금을 돌려줄 것이다.
extension|기간 연장|We requested a one-day ___ of the car rental.|Ask whether a visa ___ is possible before your current visa expires.|우리는 렌터카 대여 기간을 하루 늘려 달라고 요청했다.|현재 비자가 만료되기 전에 비자 기간 연장이 가능한지 문의하세요.
adapter|변환 어댑터|I need a plug ___ for this country's sockets.|This ___ changes the plug shape but does not convert the voltage.|나는 이 나라의 콘센트에 맞는 플러그 변환 어댑터가 필요하다.|이 어댑터는 플러그 모양만 바꾸며 전압은 변환하지 않는다.
outlet|전기 콘센트|There is an electrical ___ beside the bed.|Choose a desk near an ___ if your laptop battery is low.|침대 옆에 전기 콘센트가 있다.|노트북 배터리가 부족하면 콘센트 근처의 책상을 고르세요.
connection|연결 항공편|Our first flight was late, so we missed our ___.|Leave enough time between flights to catch your ___.|첫 비행편이 늦어서 우리는 연결 항공편을 놓쳤다.|연결 항공편을 탈 수 있도록 비행편 사이에 충분한 시간을 두세요.
commute|정기적으로 통근하다|I ___ by train because parking near the office is expensive.|Many workers ___ from nearby towns to the city.|사무실 근처 주차비가 비싸서 나는 기차로 통근한다.|많은 근로자가 인근 마을에서 도시로 통근한다.
detour|우회로|A road closure forced us to take a long ___.|Follow the signs for the ___ around the bridge repairs.|도로 폐쇄 때문에 우리는 멀리 우회해야 했다.|표지판을 따라 교량 수리 구간을 우회하는 길로 가세요.
accessible|접근하여 이용할 수 있는|The gallery is ___ by wheelchair through the side entrance.|Check whether the upper floor is ___ without using stairs.|그 전시실은 측면 입구를 통해 휠체어로 접근할 수 있다.|계단을 이용하지 않고 위층에 접근할 수 있는지 확인하세요.
valid|유효한|This ticket is ___ only on the date printed on it.|Make sure your passport is still ___ before booking the trip.|이 표는 표에 인쇄된 날짜에만 유효하다.|여행을 예약하기 전에 여권이 아직 유효한지 확인하세요.
`,
    `
invoice|청구서|Please send an ___ showing the cost of each service.|The customer questioned a delivery charge on the ___.|각 서비스 비용이 표시된 청구서를 보내 주세요.|고객은 청구서에 적힌 배송비에 의문을 제기했다.
reimburse|비용을 돌려주다|The company will ___ employees for approved travel expenses.|Keep the receipt so the organizer can ___ you after the event.|회사는 승인된 출장 비용을 직원들에게 돌려줄 것이다.|행사 뒤에 주최자가 비용을 돌려줄 수 있도록 영수증을 보관하세요.
overdue|기한이 지난|The payment is ___ because the due date was last Friday.|An ___ library book may incur a late fee under the library's rules.|납부 기한이 지난 금요일이어서 그 대금은 연체 상태다.|도서관 규정에 따라 반납 기한이 지난 책에 연체료가 붙을 수 있다.
payroll|급여 지급 업무|She handles ___ for fifty employees.|The accounting team runs ___ every Friday.|그녀는 직원 50명의 급여 지급 업무를 담당한다.|회계팀은 매주 금요일에 급여 지급 업무를 처리한다.
inventory|재고 목록|Update the ___ when new equipment arrives.|The warehouse team compared the ___ with the items on the shelves.|새 장비가 도착하면 재고 목록을 갱신하세요.|창고팀은 재고 목록을 선반에 있는 물품과 대조했다.
stock|재고|Our ___ of printer paper is running low.|The shop keeps extra ___ of popular items before the holiday.|우리의 프린터 용지 재고가 줄어들고 있다.|그 가게는 연휴 전에 인기 상품의 재고를 넉넉히 확보한다.
recruit|채용하다|We plan to ___ two technicians for the new workshop.|The clinic will ___ additional staff before opening a second branch.|우리는 새 작업장에 기술자 두 명을 채용할 계획이다.|그 병원은 두 번째 지점을 열기 전에 직원을 추가로 채용할 것이다.
supervise|감독하다|A trained employee must ___ the new workers.|Who will ___ the repairs while the building manager is away?|교육받은 직원이 새 직원들을 감독해야 한다.|건물 관리자가 없는 동안 누가 보수 작업을 감독할 것인가?
delegate|업무를 위임하다|The manager can ___ routine tasks to the team leaders.|Before you ___ a task, explain the expected result and the deadline.|관리자는 일상적인 업무를 팀장들에게 위임할 수 있다.|업무를 위임하기 전에 기대하는 결과와 기한을 설명하세요.
negotiate|협상하다|We need to ___ the delivery terms before signing.|The union will ___ with management over working hours.|우리는 서명하기 전에 배송 조건을 협상해야 한다.|노조는 근무 시간을 놓고 경영진과 협상할 것이다.
prioritize|우선순위를 정하다|Please ___ urgent customer requests over routine filing.|With limited funding, the committee must ___ the most necessary repairs.|통상적인 서류 정리보다 긴급한 고객 요청에 우선순위를 두세요.|예산이 한정되어 있으므로 위원회는 가장 필요한 보수에 우선순위를 두어야 한다.
implement|실행에 옮기다|The team will ___ the revised safety procedure next month.|We need staff training before we can ___ the new booking system.|그 팀은 다음 달에 개정된 안전 절차를 시행할 것이다.|새 예약 시스템을 시행하려면 먼저 직원 교육이 필요하다.
notify|알리다|Please ___ the supervisor if you expect to arrive late.|The supplier must ___ us before changing the delivery date.|늦게 도착할 것 같으면 감독자에게 알려 주세요.|공급업체는 납품일을 바꾸기 전에 우리에게 알려야 한다.
renew|갱신하다|You can ___ the annual membership online.|Contact the landlord if you want to ___ the lease.|연간 회원 자격은 온라인으로 갱신할 수 있다.|임대차 계약을 갱신하고 싶으면 임대인에게 연락하세요.
amend|수정하다|Both parties must agree before we ___ the contract.|The committee voted to ___ the rule governing travel expenses.|우리가 계약을 수정하려면 먼저 양측이 동의해야 한다.|위원회는 출장비 관련 규정을 개정하기로 표결했다.
comply|준수하다|All visitors must ___ with the site's safety rules.|The supplier has thirty days to ___ with the updated standard.|모든 방문자는 현장의 안전 수칙을 준수해야 한다.|공급업체에는 개정된 기준을 준수할 기한으로 30일이 주어졌다.
disclose|공개하다|Applicants must ___ any financial interest in the project.|The report does not ___ the names of individual participants.|지원자는 그 사업에 대한 금전적 이해관계를 밝혀야 한다.|그 보고서는 개별 참가자의 이름을 공개하지 않는다.
confidential|기밀인|Please keep the client's financial details ___.|Only authorized staff may open this ___ personnel file.|고객의 재무 세부 정보는 비밀로 유지해 주세요.|권한을 가진 직원만 이 기밀 인사 파일을 열 수 있다.
mandatory|의무적인|Safety training is ___ for everyone who operates this machine.|Attendance at the briefing is ___ for all new employees.|이 기계를 조작하는 모든 사람은 안전 교육을 반드시 받아야 한다.|모든 신입 직원은 설명회에 반드시 참석해야 한다.
milestone|주요 진척 단계|Completing the first trial is an important ___ for the project.|The next ___ is approval of the final design.|첫 시범 운영을 마치는 것은 그 사업의 중요한 진척 단계다.|다음 주요 진척 단계는 최종 설계 승인이다.
`,
    `
assess|평가하다|The researchers will ___ the effect of the training on reading speed.|A site visit will help us ___ whether the building needs major repairs.|연구자들은 그 교육이 읽기 속도에 미친 영향을 평가할 것이다.|현장 방문은 그 건물에 대규모 보수가 필요한지 평가하는 데 도움이 될 것이다.
evaluate|기준에 따라 평가하다|We need to ___ each proposal against the same criteria.|The exam asks students to ___ the strengths and weaknesses of an argument.|우리는 같은 기준으로 각 제안을 평가해야 한다.|그 시험은 학생들에게 논증의 강점과 약점을 평가하라고 요구한다.
analyze|분석하다|The team will ___ the survey responses by age group.|Students must ___ the passage rather than merely summarize its topic.|그 팀은 설문 응답을 연령대별로 분석할 것이다.|학생들은 지문의 주제만 요약할 것이 아니라 지문을 분석해야 한다.
synthesize|종합하다|The review aims to ___ findings from several independent studies.|A strong essay can ___ ideas from both lectures into one coherent explanation.|그 검토 연구는 여러 독립적인 연구의 결과를 종합하는 것을 목표로 한다.|잘 쓴 글은 두 강의의 생각을 하나의 일관된 설명으로 종합할 수 있다.
classify|분류하다|We ___ the samples according to their chemical composition.|The archive uses dates and subjects to ___ incoming documents.|우리는 화학적 구성에 따라 표본을 분류한다.|그 기록 보관소는 들어오는 문서를 날짜와 주제로 분류한다.
formulate|체계적으로 세우다|The researchers will ___ a hypothesis before collecting data.|The panel must ___ a plan that addresses both cost and access.|연구자들은 자료를 수집하기 전에 가설을 세울 것이다.|위원단은 비용과 접근성을 모두 다루는 계획을 세워야 한다.
quantify|수치로 나타내다|The study attempts to ___ the heat lost through the roof.|It is difficult to ___ the value of an informal support network.|그 연구는 지붕을 통해 손실되는 열을 수치로 나타내려 한다.|비공식적인 지원 관계망의 가치를 수치로 나타내기는 어렵다.
indicate|나타내다|The survey results ___ a rise in demand for evening classes.|The marks on the map ___ areas where flooding has occurred.|설문 결과는 야간 강좌 수요가 증가했음을 나타낸다.|지도 위의 표시는 침수가 발생한 지역을 나타낸다.
illustrate|예를 들어 설명하다|These two cases ___ how the policy works in practice.|Use a specific example to ___ the distinction between the two concepts.|이 두 사례는 그 정책이 실제로 어떻게 작동하는지 보여 준다.|두 개념의 차이를 설명할 수 있는 구체적인 예를 드세요.
demonstrate|입증하다|One successful trial cannot ___ that the treatment works for everyone.|The authors use repeated measurements to ___ the stability of the device.|한 번의 성공적인 시험만으로 그 처치가 모든 사람에게 효과가 있음을 입증할 수는 없다.|저자들은 반복 측정을 통해 그 장치의 안정성을 입증한다.
differentiate|구별하다|The test can ___ the two compounds by their reaction to light.|A careful reader should ___ the author's claims from the evidence cited.|그 검사는 빛에 대한 반응을 통해 두 화합물을 구별할 수 있다.|주의 깊은 독자는 저자의 주장과 인용된 증거를 구별해야 한다.
validate|타당성을 확인하다|We need independent measurements to ___ the model's predictions.|The team will ___ the questionnaire with a separate group of participants.|우리는 모형의 예측이 타당한지 확인하기 위해 독립적인 측정이 필요하다.|그 팀은 별도의 참가자 집단을 대상으로 설문지의 타당성을 확인할 것이다.
investigate|조사하다|The researchers will ___ why some seedlings grow faster than others.|The committee was asked to ___ the cause of the reporting error.|연구자들은 왜 일부 묘목이 다른 묘목보다 더 빨리 자라는지 조사할 것이다.|위원회는 보고 오류의 원인을 조사해 달라는 요청을 받았다.
framework|분석의 틀|The article proposes a ___ for comparing public transport systems.|We need a common ___ to organize findings from different disciplines.|그 논문은 대중교통 체계를 비교하기 위한 분석의 틀을 제안한다.|서로 다른 학문 분야의 연구 결과를 정리하려면 공통된 분석 틀이 필요하다.
methodology|연구 방법 체계|The paper describes its ___ in enough detail for other researchers to follow.|A change in ___ may explain why the two surveys produced different results.|그 논문은 다른 연구자들이 따를 수 있도록 연구 방법 체계를 충분히 자세히 설명한다.|연구 방법 체계의 차이가 두 설문에서 다른 결과가 나온 이유를 설명할 수 있다.
abstract|논문 초록|Read the ___ to decide whether the article is relevant to your question.|The conference requires an ___ summarizing the purpose, method, and main findings.|그 논문이 자신의 질문과 관련 있는지 판단하려면 초록을 읽으세요.|그 학술대회는 목적, 방법, 주요 결과를 요약한 초록을 요구한다.
citation|출처 인용 표시|Every direct quotation in the essay needs a ___.|Check that each ___ points to the correct item in the reference list.|그 글의 모든 직접 인용에는 출처 표시가 필요하다.|각 인용 표시가 참고 문헌 목록의 올바른 항목을 가리키는지 확인하세요.
source|정보의 출처|The author identifies the original ___ of the historical data.|Before repeating the claim, check whether its ___ is reliable.|저자는 그 역사 자료의 원래 출처를 밝힌다.|그 주장을 다시 전하기 전에 출처가 믿을 만한지 확인하세요.
limitation|한계점|The small sample is a ___ of this study.|The report acknowledges one ___: it covers only urban households.|작은 표본은 이 연구의 한계점이다.|그 보고서는 도시 가구만을 다룬다는 한 가지 한계점을 인정한다.
outcome|결과|The researchers recorded the main ___ after each trial.|A change in teaching method does not guarantee a better learning ___.|연구자들은 각 시험 뒤에 주요 결과를 기록했다.|교수법의 변화가 더 나은 학습 성과를 보장하지는 않는다.
`,
    `
counterfactual|사실과 반대되는 가정의|The analysis compares the observed result with a ___ scenario in which the policy was never introduced.|A ___ question asks what might have happened if a past decision had been different.|그 분석은 관찰된 결과를 정책이 도입되지 않았다는 사실과 반대되는 가정의 시나리오와 비교한다.|사실과 반대되는 가정의 질문은 과거의 결정이 달랐다면 어떤 일이 일어났을지를 묻는다.
falsifiable|반증 가능한|A scientific claim must be ___ in principle.|The theory is ___ because a clear counterexample would disprove it.|과학적 주장은 원칙적으로 반증 가능해야 한다.|명확한 반례 하나가 그 이론을 틀렸다고 입증할 수 있으므로 그 이론은 반증 가능하다.
generalizable|다른 집단에도 적용할 수 있는|Findings from a single school may not be ___ to an entire country.|A more diverse sample can help researchers examine whether the result is ___.|한 학교에서 얻은 결과는 한 나라 전체에 적용할 수 없을 수도 있다.|더 다양한 표본은 결과가 다른 집단에도 적용될 수 있는지 살피는 데 도움이 될 수 있다.
reproducible|재현 가능한|The calculation is ___ when the same data and code produce the same result.|A published analysis should be ___ by someone who has access to its stated inputs and methods.|같은 자료와 코드가 같은 결과를 내면 그 계산은 재현 가능하다.|공개된 분석은 명시된 입력 자료와 방법에 접근할 수 있는 사람이 재현할 수 있어야 한다.
longitudinal|같은 대상을 장기간 추적하는|The researchers designed a ___ study to follow the same pupils for ten years.|Unlike a one-time survey, a ___ project records how participants change over time.|연구자들은 같은 학생들을 10년 동안 추적하는 종단 연구를 설계했다.|한 차례의 설문과 달리 종단 연구는 참가자들이 시간에 따라 어떻게 변하는지 기록한다.
heterogeneity|집단 내의 다양성|The pooled average hides substantial ___ within the population.|The analysis allows for ___ across regions instead of assuming that they respond identically.|통합 평균은 모집단 내부의 상당한 다양성을 가린다.|그 분석은 지역들이 똑같이 반응한다고 가정하는 대신 지역 간의 다양성을 반영한다.
causality|인과관계|A strong association alone does not establish ___.|Random assignment can strengthen a study's claims about ___.|강한 연관성만으로 인과관계가 성립하는 것은 아니다.|무작위 배정은 연구의 인과관계 주장을 더 강하게 뒷받침할 수 있다.
parsimonious|불필요한 가정을 줄인|The researchers prefer a ___ model that explains the data with fewer assumptions.|A ___ explanation should avoid extra mechanisms unless the evidence requires them.|연구자들은 더 적은 가정으로 자료를 설명하는 간결한 모형을 선호한다.|간결한 설명은 증거가 요구하지 않는 한 추가적인 작동 원리를 도입하지 않아야 한다.
spurious|겉으로만 성립하는|The apparent link may be ___ because both variables change with the season.|Failing to account for age can produce a ___ association between two measurements.|두 변수가 모두 계절에 따라 변하므로 겉으로 보이는 관련성은 허위일 수 있다.|나이를 고려하지 않으면 두 측정값 사이에 허위 연관성이 생길 수 있다.
salient|특히 두드러진|The author highlights the most ___ differences between the two accounts.|For commuters, travel time may be more ___ than the color of the vehicle.|저자는 두 설명 사이에서 가장 두드러진 차이점들을 강조한다.|통근자에게는 차량 색깔보다 이동 시간이 더 두드러진 고려 사항일 수 있다.
ubiquitous|어디에서나 볼 수 있는|Smartphones have become ___ in many urban settings.|A device can be ___ without being equally affordable to everyone.|스마트폰은 많은 도시 환경에서 어디서나 볼 수 있는 것이 되었다.|기기가 어디에서나 보급되어 있다고 해서 누구나 똑같이 쉽게 살 수 있는 것은 아니다.
ostensibly|표면적으로는|The change was ___ intended to simplify the rules, although it introduced new exceptions.|The meeting was ___ about scheduling, but most of the discussion concerned funding.|그 변경은 표면적으로는 규칙을 단순화하려는 것이었지만 새로운 예외를 만들어 냈다.|그 회의는 표면적으로 일정에 관한 것이었지만 논의 대부분은 예산에 관한 것이었다.
nuanced|세밀한 차이를 반영한|The essay offers a ___ account that recognizes benefits as well as costs.|A ___ interpretation distinguishes temporary effects from lasting structural changes.|그 글은 비용뿐 아니라 이점도 인정하며 세밀한 차이를 반영한 설명을 제시한다.|세밀한 차이를 반영한 해석은 일시적 효과와 지속되는 구조적 변화를 구별한다.
rebuttal|근거를 든 반박|The final paragraph presents a ___ to the claim that higher spending always improves outcomes.|An effective ___ addresses the opponent's actual reasoning rather than attacking their character.|마지막 문단은 지출 증가가 언제나 결과를 개선한다는 주장에 반박을 제시한다.|효과적인 반박은 상대의 인격을 공격하는 대신 실제 논거를 다룬다.
conjecture|아직 입증되지 않은 추측|Without direct observations, the proposed mechanism remains a ___.|New evidence is needed to turn the author's ___ into a well-supported explanation.|직접 관찰한 자료가 없으므로 제안된 작동 원리는 아직 추측으로 남아 있다.|저자의 추측이 충분한 근거를 갖춘 설명이 되려면 새로운 증거가 필요하다.
underpin|근거를 이루다|Reliable measurements ___ the study's main conclusions.|Several assumptions ___ the forecast and should be stated explicitly.|신뢰할 수 있는 측정값들이 그 연구의 주요 결론을 뒷받침한다.|여러 가정이 그 예측의 근거를 이루므로 명시적으로 밝혀야 한다.
substantiate|증거로 뒷받침하다|The author needs more than anecdotes to ___ the claim.|Can the company ___ its savings estimate with independently checked figures?|저자가 그 주장을 입증하려면 일화 이상의 증거가 필요하다.|그 회사는 독립적으로 검증된 수치로 절감액 추정치를 뒷받침할 수 있는가?
notwithstanding|~에도 불구하고|The team proceeded with the trial, ___ the unresolved objection.|The rule still applies, ___ any informal agreement between staff members.|그 팀은 이의가 해결되지 않았음에도 시험을 진행했다.|직원들 사이에 어떤 비공식적인 합의가 있더라도 그 규정은 여전히 적용된다.
nonetheless|그럼에도 불구하고|The sample was small; ___, the pattern appeared in every subgroup.|The route takes longer; ___, some travelers prefer it because there are no stairs.|표본은 작았지만 그럼에도 그 양상은 모든 하위 집단에서 나타났다.|그 경로는 더 오래 걸리지만 계단이 없어서 그럼에도 그 길을 선호하는 여행객이 있다.
whereas|~인 반면에|The first study measured attendance, ___ the second examined actual learning.|Some species thrive in shade, ___ others need direct sunlight.|첫 번째 연구는 출석률을 측정한 반면 두 번째 연구는 실제 학습을 살폈다.|일부 종은 그늘에서 잘 자라는 반면 다른 종은 직사광선이 필요하다.
`,
  ];
  const entries = tiers.flatMap((text,level) => text.trim().split(/\r?\n/).map(line => {
    const [term,meaning,gap,probe,translation,probeTranslation] = line.split("|");
    return {id:`deck-en-core-${term}`,lang:"en",level,term,meaning,
      example:gap.replace("___",term),gap,probe,translation,probeTranslation};
  }));
  if (!Array.isArray(window.MALSSI_WORDS)) throw new Error("Load word-deck.js before core-en.js");
  window.MALSSI_WORDS=[...window.MALSSI_WORDS,...entries];
})();
