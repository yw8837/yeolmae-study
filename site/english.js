/* Original MALSSI curricula. Answer order is intentional: the app shuffles choices. */
(function () {
  'use strict';
  window.MALSSI_COURSES = window.MALSSI_COURSES || [];
  let serial = 0;
  const q = (prompt, options, explain, context) => ({ prompt, options, explain, ...(context ? {context} : {}) });
  const listen = (prompt, audio, options, explain) => ({ ...q(prompt, options, explain), kind:'listen', audio });
  const produce = (kind, prompt, model, criteria, context) => ({ kind, prompt, model, criteria, explain:'모범 답안은 한 가지 예시입니다. 표현이 달라도 과제를 충족하면 좋습니다. 체크리스트로 자신의 답을 점검하세요.', ...(context ? {context} : {}) });
  const level = (name, title, items) => ({name, title, items});
  const add = (id, name, description, levels) => window.MALSSI_COURSES.push({id,name,lang:'en-US',description,levels:levels.map(l=>({...l,items:l.items.map(i=>({id:`${id}-${++serial}`,...i}))}))});

  const library = 'The town library used to close at five, which made it difficult for people with full-time jobs to visit. Last month it began staying open until eight on Tuesdays and Thursdays. The total number of visits has increased, but most of the additional visitors arrive after six. Staff will review the schedule after three months before deciding whether to extend it to other weekdays.';
  const garden = 'An apartment building replaced part of its lawn with a shared vegetable garden. Although the garden produced less food than organizers had expected, residents who rarely spoke to one another began exchanging tools and recipes. A survey found that many participants valued these conversations more than the harvest. The organizers now plan to retain the garden while adjusting the planting schedule to improve yields.';
  const metrics = 'When a city introduces a numerical target for a public service, the target can clarify priorities while also narrowing what workers consider valuable. A hospital rewarded for shorter waiting times may move patients into a different queue without treating them sooner. This does not imply that measurement is useless: without it, poor performance can remain invisible. Rather, a measure should be treated as a provisional representation of an objective, tested against independent evidence and revised when staff learn how to improve the number without improving the service.';
  const archive = 'The archive’s digitization project was initially celebrated as a democratization of historical knowledge. Yet accessibility is not a single threshold crossed when a document appears online. Decisions about which collections receive funding, how handwriting is transcribed, and which search terms are anticipated shape the past that users can retrieve. Materials that resist automatic recognition may become less visible precisely because researchers increasingly assume that a failed search establishes absence. None of this makes the undigitized archive intrinsically neutral; its catalogues and acquisition policies were selective too. The more defensible claim is that digitization redistributes, rather than abolishes, the work of mediation. Institutions should therefore publish selection criteria and uncertainty notes alongside images, allowing users to distinguish an empty search result from evidence that no relevant record ever existed.';

  add('english','생활 영어','처음 만나는 인사부터 복합 지문·논증·말하기와 쓰기까지. 한국어 설명과 단계별 예시로 배웁니다.',[
    level('씨앗 · 입문','인사하고 이름 말하기',[
      q('아침에 만난 사람에게 하는 인사는?', ['Good morning.','Good night.','See you tomorrow.','You are welcome.'],'Good morning은 아침 인사입니다. Good night은 주로 밤에 헤어지거나 잠들기 전에 씁니다.'),
      q('예: I am Mina. 빈칸에 들어갈 말: I ___ Joon.', ['am','is','are','be'],'I와 함께 현재의 상태를 말할 때 am을 씁니다. I am은 I’m으로 줄일 수 있습니다.'),
      q('“이것은 사과입니다”를 고르세요.', ['This is an apple.','This an apple is.','These is an apple.','This are apple.'],'한 개를 가리키는 This 뒤에는 is가 옵니다. apple은 모음 소리로 시작하므로 an apple이라고 합니다.'),
      q('“고마워요”에 대한 자연스러운 대답은?', ['You are welcome.','My name is Kim.','It is three.','Goodbye, apple.'],'감사에 대한 답은 You are welcome입니다. 짧게 You’re welcome이라고도 합니다.'),
      q('three 다음 수는?', ['four','two','five','one'],'one → two → three → four → five 순서입니다.'),
      q('“내 이름은 수아입니다.”에 맞는 문장은?', ['My name is Sua.','Your name is Sua.','Her names are Sua.','Me name Sua.'],'나의는 my입니다. your는 너의, her는 그녀의라는 뜻입니다.'),
      q('한 마리의 고양이: ___ cat', ['a','an','two','are'],'cat은 자음 소리 /k/로 시작하므로 a cat입니다. a/an은 한 개를 나타냅니다.'),
      q('“너는 괜찮니?”를 고르세요.', ['Are you okay?','You is okay?','Am you okay?','Okay are I?'],'you와는 are를 씁니다. 질문은 Are you ...?의 순서입니다.'),
      q('단어와 뜻이 맞는 것은?', ['water / 물','book / 신발','chair / 우유','red / 파랑'],'water는 물, book은 책, chair는 의자, red는 빨강입니다.'),
      q('“아니요, 저는 피곤하지 않아요.” 빈칸: No, I am ___ tired.', ['not','a','is','you'],'am 뒤에 not을 넣으면 부정문이 됩니다. I am not tired. = 나는 피곤하지 않다.'),
      listen('들리는 사람의 이름은?', 'Hello. My name is Ben. B, E, N. Nice to meet you.', ['Ben','Dan','Jane','Ken'],'My name is Ben이라고 말한 뒤 B-E-N으로 철자를 알려 줍니다.'),
      listen('들은 숫자만큼 연필을 고르세요.', 'I have two pencils. Two pencils.', ['연필 2자루','연필 3자루','연필 4자루','연필 1자루'],'two는 2입니다. pencils 끝의 s는 여러 자루라는 뜻입니다.'),
      produce('speak','예시를 따라 자신의 이름으로 두 문장을 말하세요. “Hello. My name is Mina.”','Hello. My name is Jiyu.',['Hello 또는 Hi로 인사했다.','My name is 뒤에 자기 이름을 말했다.','각 단어를 천천히 또렷하게 말했다.']),
      produce('write','처음 만난 친구에게 인사하고 이름을 알려 주는 두 문장을 써 보세요. 예: Hi. I am Mina.','Hi. I am Joon.',['인사 한 문장을 썼다.','I am 또는 My name is를 썼다.','문장 첫 글자를 대문자로 쓰고 마침표를 붙였다.'])
    ]),
    level('새싹 · 초급','일상, 시간, 위치와 기본 시제',[
      q('주어에 맞는 형태를 고르세요: She ___ breakfast at seven.', ['eats','eat','eating','to eat'],'현재의 습관이며 주어가 she이므로 eats를 씁니다.'),
      q('“탁자 아래에”는?', ['under the table','on the table','between the tables','above the table'],'under는 아래에, on은 표면 위에, above는 더 높은 위치에입니다.'),
      q('어제 한 일: We ___ a movie yesterday.', ['watched','watch','watches','watching'],'yesterday는 과거이므로 규칙 동사 watch에 -ed를 붙입니다.'),
      q('아직 진행 중인 일: Look! The baby ___.', ['is sleeping','sleep yesterday','sleeps tomorrow','are sleeping'],'지금 진행 중인 행동은 be동사 + -ing로 표현합니다. The baby는 단수여서 is입니다.'),
      q('식당에서 정중하게 물을 요청하는 말은?', ['Could I have some water, please?','You water now.','Where do waters go?','I have water yesterday.'],'Could I have ...?는 정중한 요청입니다. water는 보통 셀 수 없는 명사로 some water라고 합니다.'),
      q('7시 30분은?', ['half past seven','a quarter past seven','a quarter to seven','half past eight'],'half past seven은 7시에서 반 시간 지난 7:30입니다.'),
      q('빈칸: There ___ three books on the desk.', ['are','is','am','be'],'뒤의 three books가 복수이므로 There are를 씁니다.'),
      q('“나는 수영할 수 있다.”는?', ['I can swim.','I can to swim.','I am can swim.','I cans swimming.'],'조동사 can 뒤에는 동사 원형 swim을 바로 씁니다.'),
      q('안내에 따르면 일요일에 할 수 있는 일은?', ['10시에 빵을 사기','8시에 빵을 사기','19시에 빵을 사기','하루 종일 빵을 사기'],'일요일은 9:00~13:00이므로 10시는 영업시간 안입니다. 평일 시간과 구분하세요.','Sunrise Bakery\nMonday–Saturday: 7:00–18:00\nSunday: 9:00–13:00'),
      q('빈칸: I do not have ___ brothers or sisters.', ['any','a','much','one'],'부정문에서 복수 명사를 말할 때 any를 자주 씁니다. much는 셀 수 없는 명사와 어울립니다.'),
      listen('여자는 어디에서 만나자고 하나요?', 'Let us meet outside the station at nine. Not inside, because it is crowded.', ['역 밖에서','역 안에서','도서관 앞에서','버스 안에서'],'outside the station이 장소입니다. inside는 사람이 많아 피한다고 설명합니다.'),
      listen('오늘 가져가야 하는 물건은?', 'It is sunny now, but it will rain this afternoon. Take an umbrella with you.', ['우산','수영복','손전등','여권'],'오후에 비가 온다는 예보 때문에 umbrella, 우산을 가져가라고 합니다.'),
      produce('speak','자신의 평일 아침을 영어 세 문장으로 말하세요. 시간 하나를 포함하세요.','I get up at seven. I eat breakfast at seven thirty. I walk to school.',['현재형으로 반복하는 일을 말했다.','at seven처럼 시간을 하나 넣었다.','서로 다른 행동을 세 문장으로 말했다.']),
      produce('write','친구에게 내일 만날 장소와 시간을 제안하는 짧은 메시지를 쓰세요.','Hi, Yuna. Let’s meet at the library tomorrow at two. Is that okay?',['내일이라는 정보를 넣었다.','장소와 시간을 모두 썼다.','상대에게 가능한지 물었다.'])
    ]),
    level('가지 · 초중급','비교, 경험, 계획과 짧은 글의 핵심',[
      q('두 대상을 비교하세요: This bag is ___ than mine.', ['lighter','lightest','more lightest','as lighter'],'than과 함께 비교급 lighter를 씁니다. 최상급 lightest는 보통 셋 이상에서 가장 가벼울 때입니다.'),
      q('경험을 묻는 문장: ___ you ever visited Busan?', ['Have','Did','Are','Do'],'Have you ever + 과거분사는 지금까지의 경험을 묻습니다.'),
      q('빈칸: If it rains tomorrow, we ___ indoors.', ['will stay','stayed','would have stayed','had stayed'],'가능한 미래 조건은 If + 현재형, 주절 will + 동사 원형으로 표현할 수 있습니다.'),
      q('자연스러운 제안 거절은?', ['I’d love to, but I have to work.','I’d love, because not you.','No, you must invite me.','I work yesterday tomorrow.'],'초대를 긍정적으로 받아 주고 but 뒤에 참석하지 못하는 이유를 말합니다.'),
      q('빈칸: I have lived here ___ 2020.', ['since','for','during','until'],'시작 시점인 2020 앞에는 since를 씁니다. 기간인 six years 앞에는 for를 씁니다.'),
      q('수동태: The window ___ by the wind last night.', ['was broken','broke it','is breaking','has broke'],'창문이 깨짐을 당했으므로 was + 과거분사 broken이 맞습니다. last night은 과거입니다.'),
      q('도서관이 운영시간을 바꾼 주된 이유는?', ['직장인의 이용을 쉽게 하려고','직원 수를 줄이려고','아침 방문객을 늘리려고','일요일 운영을 끝내려고'],'첫 두 문장에서 5시 폐관이 직장인에게 어려웠고 이에 저녁 운영을 도입했다고 설명합니다.',library),
      q('도서관 지문으로 확인할 수 있는 것은?', ['추가 방문객 대부분이 6시 이후에 온다.','매주 모든 요일에 8시까지 연다.','변경 전보다 총방문객이 줄었다.','새 일정이 영구적으로 확정됐다.'],'most of the additional visitors arrive after six가 직접 근거입니다.',library),
      q('빈칸: I was cooking ___ the phone rang.', ['when','because of','during','so that'],'진행 중이던 행동에 다른 일이 일어난 순간은 when + 문장으로 연결합니다. during 뒤에는 명사가 필요합니다.'),
      q('“표를 미리 사는 게 좋겠어.”에 가장 가까운 것은?', ['You should buy tickets in advance.','You must have bought tickets yesterday.','You cannot buy any tickets.','You used to sell tickets.'],'should는 조언이고 in advance는 미리입니다. must have bought는 과거에 대한 강한 추측입니다.'),
      listen('남자가 버스를 타지 않는 이유는?', 'I usually take the bus, but the drivers are on strike today. I will cycle, even though it takes longer.', ['버스 운전기사들이 파업 중이어서','자전거가 버스보다 빨라서','평소에 버스를 타지 않아서','자전거가 고장 나서'],'평소에는 버스를 타지만 오늘은 파업 중이라 자전거를 탑니다. even though 뒤는 예상과 반대되는 정보입니다.'),
      listen('여자가 이미 한 일은?', 'I have booked the hotel, but I have not bought the train tickets yet. I will do that after lunch.', ['호텔 예약','기차표 구입','점심 식사','여행 취소'],'have booked는 완료한 일, have not bought ... yet은 아직 하지 않은 일입니다.'),
      produce('speak','최근 방문한 곳을 45초 정도 설명하세요. 장소, 한 일, 감상을 포함하세요.','Last month I visited Jeju with my family. We walked along the coast and tried local food. I liked the quiet beaches because I could relax. I would like to go back in spring.',['과거형으로 경험을 말했다.','구체적인 활동을 두 가지 이상 말했다.','because 등으로 감상의 이유를 설명했다.']),
      produce('write','친구가 영어 공부를 시작하려고 합니다. 실행 가능한 조언 두 가지와 각각의 이유를 60~90단어로 쓰세요.','You should listen to a short English recording every day. Choose something easy enough to understand, so you can notice how common phrases sound. You could also keep a small diary. Write three sentences about your day and read them aloud. This gives you regular practice without taking too much time. If you miss a day, start again the next day.',['조언 두 가지를 제시했다.','각 조언이 도움이 되는 이유를 썼다.','should 또는 could를 자연스럽게 사용했다.','60~90단어를 목표로 썼다.'])
    ]),
    level('나무 · 중급','인과, 함의, 관계절과 근거 있는 의견',[
      q('빈칸: The woman ___ bicycle was stolen called the police.', ['whose','which','whom','who her'],'소유 관계인 그 여성의 자전거를 이어 주므로 whose bicycle입니다.'),
      q('빈칸: I wish I ___ more time to read these days.', ['had','have','will have','have had'],'현재 사실과 다른 바람은 I wish + 과거형으로 표현합니다.'),
      q('빈칸: Despite ___ tired, he finished the report.', ['being','he was','was','to be'],'despite는 전치사이므로 뒤에 명사나 동명사 being을 씁니다. 절을 쓰려면 although he was가 가능합니다.'),
      q('빈칸: By the time we arrived, the film ___.', ['had started','starts','will start','has starting'],'도착한 과거 시점보다 먼저 영화가 시작했으므로 과거완료 had started입니다.'),
      q('정원의 효과에 대한 가장 적절한 해석은?', ['수확량 외에도 이웃 관계라는 가치가 있었다.','채소 수확이 처음 예상보다 많았다.','대부분 대화를 수확보다 덜 중요하게 여겼다.','주민들이 정원 폐지를 요구했다.'],'대화와 교류를 수확보다 소중하게 여겼다는 설문이 사회적 가치를 뒷받침합니다.',garden),
      q('정원 운영진의 다음 계획은?', ['정원을 유지하면서 재배 일정을 조정하기','정원을 주차장으로 전환하기','모든 참여자의 도구를 회수하기','수확량 측정을 중단하기'],'retain the garden while adjusting the planting schedule가 근거입니다.',garden),
      q('정원 지문의 although가 보여 주는 관계는?', ['예상보다 적은 수확과 뜻밖의 사회적 성과의 대비','수확이 적은 정확한 기후학적 원인','교류 증가 때문에 수확이 감소했다는 확정적 인과','두 사건이 동시에 일어날 수 없다는 모순'],'although는 기대와 다른 결과를 대비합니다. 이 글만으로 수확 감소의 원인을 알 수는 없습니다.',garden),
      q('상대의 의견에 부분적으로 동의하며 반론을 시작하는 표현은?', ['I see your point; however, the cost may be higher than expected.','Your point proves there can be no other explanation.','I could not hear you, so all costs are equal.','The cost was paid; therefore your point is grammatical.'],'상대의 논점을 인정한 뒤 however로 고려할 반론을 소개합니다.'),
      q('빈칸: If I had known about the delay, I ___ later.', ['would have left','will leave','would leave','had leaving'],'실제 과거와 다른 가정은 If + had p.p., would have p.p.로 표현합니다.'),
      q('“The evidence is consistent with the theory.”의 정확한 의미는?', ['그 증거는 이론과 모순되지 않는다.','그 증거가 이론을 유일하게 입증한다.','그 이론은 증거 때문에 폐기됐다.','그 증거는 이론과 무관함이 확정됐다.'],'consistent with는 양립하거나 들어맞는다는 뜻입니다. 다른 설명의 가능성까지 없애는 표현은 아닙니다.'),
      listen('화자가 원하는 해결책은?', 'The apartment is lovely, and the rent is reasonable. But the last train leaves too early for my work schedule. Could we look at somewhere closer to the office?', ['직장에 더 가까운 집을 찾아보기','현재 집의 월세를 무조건 낮추기','야간 기차 운행을 직접 늘리기','직장 근무를 즉시 그만두기'],'집과 임대료에는 긍정적이지만 퇴근 시간 교통편이 맞지 않아 사무실에 가까운 곳을 요청합니다.'),
      listen('“That would be a start”에 담긴 태도는?', 'A: We cannot replace every old computer this year. What if we upgrade the slowest ten? B: That would be a start, though the network will still need attention.', ['부분적 개선을 인정하지만 추가 작업이 필요하다고 본다.','그 제안이 모든 문제를 완전히 해결한다고 본다.','컴퓨터 열 대가 모두 새것이라고 주장한다.','어떠한 업그레이드도 거절한다.'],'a start는 해결의 시작이라는 뜻입니다. though 뒤에서 네트워크 문제는 남는다고 덧붙입니다.'),
      produce('speak','공유 정원의 성과를 수확량만으로 평가해도 될까요? 지문의 근거 하나와 다른 평가 기준 하나를 넣어 60초간 의견을 말하세요.','Harvest size matters, but it should not be the only measure. The passage says residents began sharing tools and recipes, and many valued conversation more than vegetables. I would also measure whether residents feel more connected to their neighbors. A short survey before and after each growing season could help. Still, the organizers should track harvests so they can improve planting decisions.', ['분명한 입장을 말했다.','지문의 사실과 자기 제안을 구분했다.','추가 기준을 실제로 측정할 방법을 제시했다.'],garden),
      produce('write','학교 도서관의 개방 시간을 연장해 달라는 100~140단어의 이메일을 쓰세요. 문제, 제안, 예상되는 부담을 줄일 방법을 포함하세요.','Dear Ms. Lee,\nI am writing to ask whether the library could stay open until seven on two weekdays. Many students finish club activities after the library closes, so they cannot use its quiet study space. A two-month trial would help us find out how many students need the extra time. To limit staffing costs, only the reading room could remain open, and student volunteers could help with basic tasks under staff supervision. We could record attendance and collect feedback before considering a permanent change. This would especially help students who cannot study quietly at home. Thank you for considering this suggestion.\nBest regards,\nJin',['문제와 구체적 시간을 제시했다.','비용 또는 인력 부담을 고려했다.','시험 운영이나 평가 방안을 포함했다.','정중한 시작과 맺음을 사용했다.'])
    ]),
    level('숲 · 고급','지표의 한계, 유보적 주장과 논증 구조',[
      q('빈칸: Not until the final audit ___ the discrepancy.', ['did they discover','they discovered','they did discover','had discover they'],'부정적 표현 Not until이 문두에 오면 주절이 도치됩니다. did + 주어 + 동사 원형입니다.'),
      q('빈칸: The proposal is feasible, ___ sufficient funding can be secured.', ['provided that','even so','despite','otherwise'],'provided that은 ~라는 조건으로입니다. 자금 확보가 실행 가능성의 조건입니다.'),
      q('지표 지문의 중심 주장은?', ['지표는 쓸모가 있지만 목적과의 관계를 계속 점검해야 한다.','수치로 표현된 목표는 언제나 공공서비스를 개선한다.','공공서비스의 질은 어떤 방식으로도 관찰할 수 없다.','독립적 증거보다 보상 수치만 믿어야 한다.'],'측정의 가치와 왜곡 위험을 함께 인정하고 독립적 증거로 검토하라고 제안합니다.',metrics),
      q('병원 사례는 어떤 문제를 예시하나요?', ['실제 치료는 빨라지지 않아도 기록상 대기시간이 짧아질 수 있다.','모든 환자가 같은 질병을 앓는다는 점','측정 없이도 병원 간 비교가 항상 정확하다는 점','별도 대기열이 반드시 치료 속도를 높인다는 점'],'환자를 다른 대기열로 옮겨 수치를 바꿀 수 있지만 실제 치료 시점은 그대로일 수 있습니다.',metrics),
      q('provisional에 가장 가까운 의미는?', ['새 증거에 따라 수정될 수 있는','어떤 상황에도 영구히 유효한','과거 기록만을 대상으로 하는','고의로 허위 내용을 담은'],'provisional은 잠정적인이라는 뜻입니다. 뒤의 tested, revised와 연결됩니다.',metrics),
      q('글쓴이가 수치 사용을 완전히 폐지하자는 주장에 반대할 근거는?', ['측정이 없으면 부진한 성과가 드러나지 않을 수 있다.','직원은 항상 수치를 조작한다.','짧은 대기시간과 빠른 치료는 반드시 같다.','서비스 목적은 논의할 가치가 없다.'],'without it, poor performance can remain invisible이 측정의 가치를 인정하는 대목입니다.',metrics),
      q('“The finding hardly warrants such a sweeping conclusion.”의 의도는?', ['그 결과만으로 그렇게 광범위한 결론을 정당화하기 어렵다.','그 결과가 결론을 완전히 확증한다.','그 결과를 조사하는 데 청소가 필요하다.','그 결론은 결과보다 좁아서 문제가 없다.'],'hardly warrants는 거의 정당화하지 못한다는 뜻이고 sweeping은 범위가 지나치게 넓다는 뉘앙스입니다.'),
      q('같은 의미로 가장 자연스럽게 바꾸면? “Had the warning been heeded, the outage might have been avoided.”', ['If people had acted on the warning, the outage might not have occurred.','Because the warning was ignored, an outage was impossible.','If people heed the warning now, the past outage will disappear.','The outage occurred before anyone could possibly issue a warning.'],'Had + 주어 + p.p.는 If + 주어 + had p.p.를 도치한 가정법입니다. might는 가능성이라 회피가 보장되지는 않습니다.'),
      q('빈칸: The study controls for age, ___ reducing one potential source of bias.', ['thereby','nevertheless','unless','whereas'],'thereby + -ing는 그렇게 함으로써 생기는 결과를 나타냅니다.'),
      q('가장 신중한 인과 해석은?', ['도서관 이용과 성적은 관련되지만 다른 요인이 둘 다에 영향을 줄 수 있다.','도서관 이용이 반드시 성적 상승을 일으킨다.','성적이 높으면 모든 학생이 도서관에 간다.','관찰된 연관성은 두 변수에 아무 관계도 없다는 뜻이다.'],'관찰적 상관관계만으로 인과를 확정할 수 없습니다. 동기 같은 교란 요인을 검토해야 합니다.','A survey finds that students who use the library more often tend to receive higher grades. The survey does not randomly assign students to library use.'),
      listen('화자가 정책 도입을 유보하는 이유는?', 'The pilot reduced costs by twelve percent, which is promising. However, it involved only two unusually large branches. Before expanding it nationwide, we need to know whether smaller branches can achieve similar savings.', ['표본의 특성이 전체 지점과 다를 수 있어서','시범 운영에서 비용이 증가해서','소규모 지점에서 이미 실패가 확정돼서','전국 모든 지점이 동일한 크기여서'],'큰 두 지점의 결과가 작은 지점에도 일반화되는지 확인해야 한다고 합니다.'),
      listen('발표자의 태도에 가장 가까운 것은?', 'I would not dismiss the new estimate, but I would hesitate to build our entire budget around it. The assumptions about demand are still rather optimistic.', ['추정치를 참고하되 전적으로 의존하지 않으려 한다.','추정치가 틀렸음이 증명됐다고 단정한다.','수요가 무조건 줄 것이라 확신한다.','추정치를 예산의 유일한 근거로 채택한다.'],'would not dismiss와 would hesitate가 함께 쓰여 전면 부정도 전적 수용도 아닌 신중한 태도를 나타냅니다.'),
      produce('speak','공공서비스를 수치로 평가할 때의 장점과 위험을 90초간 설명하고 보완책 하나를 제안하세요.','Numerical targets make priorities visible and can reveal poor performance. However, workers may improve the reported number without improving the service. For example, moving patients to a different queue can shorten recorded waiting times without speeding up treatment. I would pair the target with independent checks, such as time from arrival to actual treatment and patient reports. The measures should also be reviewed periodically. This would not eliminate every distortion, but it would make a single misleading number less decisive.',['장점과 위험을 모두 설명했다.','지표 변화와 실제 목적 달성을 구분했다.','독립적 보완 자료를 제안했다.','가능한 한계를 과장 없이 인정했다.'],metrics),
      produce('write','“학교는 시험점수만으로 평가해야 한다”는 주장에 대해 160~210단어로 논증하세요. 반론과 그에 대한 답을 포함하세요.','Exam scores provide comparable information, but they should not be the sole basis for judging schools. A common assessment can reveal gaps that might otherwise be ignored. Parents also need information that is easier to compare than individual stories.\nHowever, a single score cannot capture every purpose of education. Schools may narrow lessons to tested material or discourage students whose results could lower the average. Differences in students’ circumstances can also affect scores independently of teaching quality.\nSupporters of score-based evaluation might argue that adding other measures makes accountability vague. That is a serious concern, but the solution is to define additional measures carefully rather than abandon them. Student progress over time, attendance, and externally reviewed samples of work could complement exam results. Each measure has weaknesses, so decisions should depend on a pattern of evidence.\nSchools should be accountable, and exams can contribute to that accountability. Treating them as one source of evidence would preserve their value while reducing the incentives to confuse a higher number with a better education.',['명확한 주장을 유지했다.','비교 가능성이라는 반론의 장점을 공정하게 다뤘다.','구체적 대체·보완 지표를 제시했다.','단락 간 논리가 이어지고 160~210단어를 목표로 했다.'])
    ]),
    level('깊은 숲 · 최상급','매개, 부재의 증거와 복합 주장 평가',[
      q('아카이브 지문의 핵심 주장은?', ['디지털화는 자료 접근을 매개하는 선택을 없애기보다 재배치한다.','온라인 자료는 수기 자료보다 항상 중립적이다.','역사 자료는 디지털화하면 모두 동등하게 검색된다.','자료의 온라인 공개는 연구에 아무 이점도 없다.'],'선정·전사·검색 설계가 무엇을 찾을 수 있는지 바꾸므로 mediation의 재배치라고 결론짓습니다.',archive),
      q('글쓴이가 우려하는 추론의 오류는?', ['검색 실패를 관련 기록이 존재하지 않았다는 증거로 간주하기','검색 결과를 원본 이미지와 대조하기','기관의 자료 선정 기준을 확인하기','손글씨 인식의 불확실성을 기록하기'],'검색 안 됨은 미수록·전사 오류·검색어 문제일 수도 있습니다. 이를 역사적 부재와 같게 보는 것이 오류입니다.',archive),
      q('precisely because가 강조하는 역설은?', ['디지털 검색에 대한 의존이 커질수록 인식하기 어려운 자료가 더 묻힐 수 있다.','디지털 자료가 늘면 모든 손글씨가 자동 번역된다.','검색 결과가 없으면 종이 자료도 즉시 폐기된다.','연구자가 온라인 자료를 전혀 사용하지 않게 된다.'],'검색을 충분한 범위의 증거라고 믿기 때문에 검색에 잘 걸리지 않는 기록이 오히려 보이지 않게 됩니다.',archive),
      q('“None of this makes the undigitized archive intrinsically neutral”의 역할은?', ['비판이 종이 아카이브의 이상화로 이어지는 것을 막는다.','앞서 한 디지털화 비판을 전부 취소한다.','오직 손글씨만 역사적 진실을 보존함을 증명한다.','기관의 정책이 온라인에서만 존재함을 주장한다.'],'기존 목록과 수집 정책도 선택적이었다고 인정하여 양쪽 모두에 매개가 있음을 보여 줍니다.',archive),
      q('지문의 권고로부터 가장 타당하게 추론할 수 있는 것은?', ['이용자는 검색 결과가 만들어진 조건도 알아야 한다.','모든 부재 주장은 어떤 증거로도 성립할 수 없다.','기관은 디지털화를 즉시 중단해야 한다.','선정 기준을 공개하면 전사 오류가 반드시 사라진다.'],'선정 기준과 불확실성 주석의 공개는 검색 결과를 해석할 조건을 사용자에게 제공합니다.',archive),
      q('abolishes의 문맥상 가장 가까운 뜻은?', ['eliminates','documents','delegates','complicates'],'redistributes, rather than abolishes는 일을 없애는 것이 아니라 다시 나눈다는 대조입니다.',archive),
      q('빈칸: Far from ___ the dispute, the new data exposed a deeper disagreement.', ['settling','to settle','settled','having settle'],'far from + -ing는 ~하기는커녕입니다. 자료가 논쟁을 해결하기는커녕 더 깊은 이견을 드러냈습니다.'),
      q('빈칸: The inference is valid only ___ the sample is representative.', ['insofar as','regardless whether','despite that','so as to'],'insofar as는 ~하는 한도 내에서입니다. 표본 대표성에 따라 추론의 타당 범위가 제한됩니다.'),
      q('“It is not so much scarcity as maldistribution that explains the shortage.”의 초점은?', ['총량 부족보다 불균등한 분배가 부족 현상을 설명한다.','희소성과 분배는 똑같은 개념이다.','분배 문제의 가능성을 전적으로 부정한다.','부족 현상에는 설명이 필요하지 않다.'],'not so much A as B는 A라기보다는 B에 무게를 둡니다.'),
      q('주장의 약점을 가장 직접적으로 드러내는 질문은?', ['예약을 포기한 사람들도 만족도 조사에 포함됐는가?','앱 아이콘에 파란색이 사용됐는가?','조사 담당자의 출퇴근 거리는 얼마인가?','다른 도시에도 스마트폰이 있는가?'],'예약에 성공한 응답자만 조사하면 실패하거나 포기한 사용자의 불만이 빠지는 선택 편향이 생깁니다.','A city claims its new booking app improved access because 95% of users who completed a reservation reported being satisfied.'),
      listen('화자가 두 설명의 관계를 어떻게 보나요?', 'The technological explanation is persuasive as far as it goes. Yet it leaves unexplained why communities using the same tools adopted such different practices. Institutions may mediate the effect of technology rather than simply compete with it as an alternative cause.', ['제도가 기술의 효과를 조정할 수 있어 두 설명이 결합될 수 있다.','기술의 영향은 전혀 존재하지 않는다.','같은 도구는 반드시 같은 관행을 낳는다.','제도와 기술은 정의상 관련될 수 없다.'],'mediate는 영향이 나타나는 과정에 관여한다는 뜻입니다. 두 원인을 배타적 대안으로만 볼 필요가 없다고 합니다.'),
      listen('화자의 가장 적절한 결론은?', 'The absence of a statistically significant effect should temper our confidence in the intervention. It should not, however, be taken as proof that the effect is exactly zero, especially given the small sample and wide confidence interval.', ['효과에 신중해야 하지만 효과가 정확히 0이라고 입증된 것은 아니다.','유의하지 않으므로 효과가 정확히 0이다.','표본이 작으므로 효과가 크다고 확증됐다.','신뢰구간이 넓을수록 추정이 정밀하다.'],'통계적 유의성의 부재는 효과 부재의 확증과 다릅니다. 작은 표본과 넓은 구간은 불확실성을 뜻합니다.'),
      produce('speak','아카이브 지문의 논증을 2분 내로 요약하고 저자의 권고가 해결하지 못하는 한계 하나를 제시하세요.','The author challenges the idea that digitization simply removes barriers to historical knowledge. Selection, transcription, and search design influence which records become visible. As researchers rely more heavily on digital search, a failed query may be mistaken for proof that a record never existed. The author also avoids romanticizing paper archives, since their catalogues and acquisition policies were selective. Publishing selection criteria and uncertainty notes would help users interpret results. However, transparency alone cannot fund the digitization of neglected collections or guarantee that researchers read the notes. It is therefore a useful safeguard, but it needs to accompany broader attention to resources and research practices.',['핵심 주장과 두 근거를 정확히 요약했다.','종이 아카이브도 선택적이라는 양보를 포함했다.','한계는 자신의 평가임을 드러냈다.','주장 강도를 원문보다 과장하지 않았다.'],archive),
      produce('write','“자료를 더 많이 공개하면 지식은 자동으로 민주화된다”를 비판적으로 검토하는 220~280단어의 글을 쓰세요. 접근성과 해석 가능성을 구분하고 반론을 다루세요.','Publishing more material can broaden participation in knowledge production, but it does not automatically democratize knowledge. Formal access and meaningful access are different achievements. A collection may be freely available while remaining difficult to search, interpret, or use with assistive technology.\nThe archive example illustrates this distinction. Decisions about selection and transcription shape the historical record that a search can retrieve. If users mistake an empty result for evidence of historical absence, the apparent convenience of access can conceal the limits of the collection. Publishing uncertainty notes would help, but such notes must be understandable and visible at the point of search.\nA reasonable objection is that demanding perfect accessibility delays benefits that could be delivered immediately. Many researchers have gained access to records they could never afford to visit in person. That benefit should not be dismissed, and imperfect publication may be preferable to continued exclusion. The implication, however, is that publication should begin a process of improvement rather than serve as its endpoint.\nInstitutions could combine open publication with clear selection policies, better search tools, accessible formats, and support for interpreting sources. They should also consult people who currently struggle to use the material. More documents increase the potential for participation; choices about interfaces, resources, and authority determine how much of that potential becomes real. Democracy in knowledge therefore requires attention both to what is available and to who can make effective use of it.',['공개 여부와 실질적 사용 가능성을 구분했다.','반론의 이점을 인정한 뒤 답했다.','지문의 사례와 독자적 제안을 연결했다.','단정 대신 근거에 맞는 한정 표현을 사용했다.'])
    ])
  ]);

  const delivery = 'To: Purchasing Team\nSubject: Desk order D-482\nThe supplier can deliver the desks on June 14 instead of June 10. Our training session begins June 12, so we have arranged to borrow tables from the second-floor conference room for two days. Please keep the original order. Only the delivery date needs to change. Finance has already approved the additional moving charge.';
  const hall = 'EVENT NOTICE / The East Hall will be unavailable from September 8 through September 11 while its lighting is replaced. Meetings already booked for those dates will move to the West Hall at the same times. The West Hall seats 60; any group expecting more than 60 attendees should contact Events Services by September 3. Catering orders will transfer automatically, but requests for projectors must be resubmitted.';
  const returns = 'NORTHLINE OFFICE SUPPLIES / Returns policy\nUnused standard items may be returned within 30 days of delivery with proof of purchase. Custom-made items are nonreturnable unless defective. Report visible shipping damage within five business days so that a carrier claim can be opened. A return authorization is required before any item is shipped back. Approved refunds exclude the original delivery charge unless the return results from our error.\nCUSTOMER EMAIL / We received 20 standard lamps on April 4. Three arrived with cracked shades. We reported the damage on April 6 and obtained authorization on April 7. The damaged lamps will be sent back tomorrow. We would prefer replacements to a refund.';
  const tender = 'PROCUREMENT MEMO\nWe recommend Luma Systems for the visitor-management contract. Its annual subscription is higher than Vectra’s, but the quoted price includes migration, training, and support at all four sites. Vectra’s bid covers only the headquarters; each additional site carries a separate implementation fee. Both bidders meet the stated security requirements. The recommendation assumes a three-year term and rollout to all sites. If the scope is reduced to headquarters alone, a revised cost comparison will be required.\nFINANCE RESPONSE\nApproval is conditional on the contract specifying a cap on annual price increases. Please do not issue a purchase order until Legal has confirmed that the cap is enforceable.';
  const amendment = 'SERVICE AGREEMENT / Amendment 2\nThe supplier shall acknowledge critical incidents within 30 minutes and provide a workaround within four hours where reasonably practicable. These time frames run from receipt of a complete incident report, not from the customer’s initial discovery of the issue. Scheduled maintenance announced at least seven days in advance is excluded from availability calculations. A service credit is the customer’s sole financial remedy under this clause; the clause does not limit either party’s termination rights elsewhere in the agreement.\nOPERATIONS NOTE\nTuesday’s incident was discovered at 09:05. A ticket was opened at 09:12, but the required diagnostic file was supplied at 09:40. The supplier acknowledged the completed report at 10:00 and delivered a workaround at 13:20. No maintenance had been scheduled.';
  add('toeic','일할 때 쓰는 영어 · 토익','기초 업무 표현부터 공지·이메일·다중 자료·조건 해석까지. 독창적 연습 자료이며 공식 기출문제나 점수 예측이 아닙니다.',[
    level('준비 · 업무 첫걸음','사무실 단어와 간단한 안내',[
      q('“회의”를 뜻하는 단어는?', ['meeting','receipt','elevator','invoice'],'meeting은 회의, receipt는 영수증, elevator는 승강기, invoice는 청구서입니다.'),
      q('빈칸: Ms. Han ___ at the front desk.', ['works','work','working','to work'],'현재의 근무 사실을 말하며 단수 주어 Ms. Han 뒤에는 works입니다.'),
      q('안내의 의미는?', ['출입문을 닫아 두세요.','출입문을 새로 설치하세요.','출입문 앞에서 기다리세요.','출입문은 고장 났습니다.'],'Please keep the door closed는 문이 닫힌 상태를 유지해 달라는 요청입니다.','Please keep the door closed.'),
      q('방문자가 이름을 적는 곳은?', ['sign-in sheet','lunch menu','price tag','weather map'],'방문 기록지인 sign-in sheet에 이름을 적습니다. sign in은 방문·접속을 등록한다는 뜻입니다.'),
      q('빈칸: The meeting starts ___ 10 a.m.', ['at','on','in','by of'],'특정 시각 앞에는 at입니다. 날짜 앞에는 on, 월·연도 앞에는 in을 씁니다.'),
      q('“직원 전용” 안내는?', ['Staff only','Open daily','Free delivery','Cash accepted'],'Staff only는 직원만 들어갈 수 있다는 뜻입니다.'),
      q('가장 자연스러운 전화 인사는?', ['Good morning. Green Hotel. How may I help you?','Green Hotel yesterday maybe.','You help me hotel morning.','How hotel are a help?'],'회사명과 함께 How may I help you?로 용건을 정중히 묻습니다.'),
      q('빈칸: Please ___ your name here.', ['write','writes','writing','wrote'],'Please로 시작하는 요청에서는 동사 원형 write를 씁니다.'),
      q('점심 휴게시간에 해당하는 시간은?', ['12:30','11:30','14:00','16:00'],'안내의 12:00~13:00 사이인 12:30입니다.','Service desk hours: 9:00–17:00\nClosed for lunch: 12:00–13:00'),
      q('“내일”에 해당하는 단어는?', ['tomorrow','yesterday','already','weekly'],'tomorrow는 내일, yesterday는 어제, already는 이미, weekly는 매주입니다.'),
      listen('화자가 요청한 물건은?', 'Could you bring two chairs to meeting room B, please?', ['의자 두 개','책상 세 개','펜 한 개','전화기 네 대'],'two chairs를 요청했습니다. meeting room B는 가져갈 장소입니다.'),
      listen('우체국은 어디에 있나요?', 'The post office is next to the bank, across from our building.', ['은행 옆','은행 안','우리 건물 지하','공원 뒤'],'next to the bank가 위치입니다. across from our building은 우리 건물 맞은편이라는 추가 정보입니다.'),
      produce('speak','방문자에게 인사하고 이름을 적어 달라고 요청하세요. 예: Welcome. Please write your name here.','Good morning. Welcome to Star Office. Please write your name here.',['인사했다.','Please와 동사 원형으로 요청했다.','이름을 적을 곳을 here로 가리켰다.']),
      produce('write','동료에게 내일 회의가 10시에 시작한다고 알리는 두 문장을 쓰세요.','Hi, Min. The meeting starts at ten tomorrow. Please come to room A.',['내일과 10시를 포함했다.','meeting starts 또는 비슷한 바른 표현을 썼다.','간단한 추가 안내를 넣었다.'])
    ]),
    level('기초 · 일상 업무','예약, 일정 변경과 짧은 공지',[
      q('빈칸: Please contact ___ if you need assistance.', ['us','we','our','ours'],'동사 contact의 목적어 자리이므로 us입니다. our 뒤에는 명사가 필요합니다.'),
      q('빈칸: The printer is ___ than the old one.', ['faster','fastest','fastly','more fastest'],'than 앞에는 비교급 faster를 씁니다.'),
      q('빈칸: All visitors must ___ a badge.', ['wear','wears','wearing','wore'],'조동사 must 뒤에는 동사 원형 wear를 씁니다.'),
      q('이메일을 보낸 목적은?', ['예약 시간을 확인하려고','예약을 취소하려고','진료비를 청구하려고','새 진료소를 홍보하려고'],'confirm your appointment가 예약 확인이라는 목적을 직접 보여 줍니다.','Dear Mr. Park,\nThis is to confirm your appointment with Dr. Cho at 2:30 p.m. on Friday, May 9. Please arrive ten minutes early and bring your insurance card.'),
      q('위 예약 안내에 따르면 언제 도착해야 하나요?', ['오후 2시 20분','오후 2시 30분','오후 2시 40분','오후 3시'],'2:30보다 10분 일찍이므로 2:20입니다.','Appointment: Friday, May 9, 2:30 p.m.\nPlease arrive ten minutes early.'),
      q('빈칸: We are pleased ___ our new branch.', ['to announce','announcement','announced','announcing of'],'be pleased to + 동사 원형으로 ~하게 되어 기쁘다는 뜻입니다.'),
      q('할인 적용 대상은?', ['수요일의 온라인 주문','월요일의 매장 주문','일요일의 전화 주문','목요일의 모든 주문'],'Wednesday에 online으로 주문해야 합니다. 두 조건을 함께 확인하세요.','Wednesday special: 10% off orders placed online. Offer does not apply to phone or in-store purchases.'),
      q('빈칸: The form must be submitted ___ Friday.', ['by','during','among','while'],'기한인 금요일까지는 by Friday입니다. until은 그때까지 상태나 행동이 지속되는 맥락에 쓰입니다.'),
      q('공지에서 고객에게 요구하는 것은?', ['수리 중 다른 출입구 사용','건물 전체 퇴거','수리 기사에게 직접 연락','로비에서 통행료 지불'],'Please use the side entrance가 행동 지시입니다.','The main entrance is closed for repairs today. Please use the side entrance on Maple Street.'),
      q('빈칸: We have attached the ___ for your records.', ['receipt','receive','receiving','received'],'the 뒤 목적어 자리에는 명사 receipt가 필요합니다. 나머지는 동사 형태입니다.'),
      listen('회의는 언제 열리나요?', 'The budget meeting was planned for Monday, but it has been moved to Wednesday at the same time, eleven o’clock.', ['수요일 11시','월요일 11시','수요일 1시','금요일 11시'],'원래 월요일에서 수요일로 바뀌었고 시간은 11시 그대로입니다.'),
      listen('여자는 무엇을 하려고 하나요?', 'I ordered a blue jacket, but a black one arrived. Could you tell me how to exchange it?', ['잘못 배송된 재킷을 교환하기','검은 재킷을 추가 주문하기','파란 재킷의 가격 묻기','배송 주소를 변경하기'],'blue를 주문했으나 black이 와서 exchange, 교환 절차를 묻습니다.'),
      produce('speak','직장에 늦는다고 전화하는 상황입니다. 이유, 도착 예상 시간, 사과를 짧게 말하세요.','Hi, this is Jina. My train is delayed, so I’ll be about twenty minutes late. I expect to arrive at nine twenty. I’m sorry for the inconvenience.',['지각 이유를 말했다.','도착 예상 시간을 구체적으로 말했다.','정중하게 사과했다.']),
      produce('write','온라인으로 주문한 컵이 깨져 왔습니다. 주문번호, 문제, 원하는 해결책을 포함한 짧은 문의를 쓰세요.','Hello,\nI received order C-127 today, but one of the two cups was broken. I have attached a photo. Could you send a replacement, please? Thank you for your help.',['주문번호를 썼다.','어떤 물건에 어떤 문제가 있는지 설명했다.','교환·대체품 등 원하는 해결책을 정중히 요청했다.'])
    ]),
    level('성장 · 실무 문장','배송, 인과와 변경 사항 추적',[
      q('빈칸: The shipment was delayed ___ severe weather.', ['because of','although','because','despite of'],'명사구 severe weather 앞에는 because of입니다. because 뒤에는 주어·동사가 필요합니다.'),
      q('빈칸: Each applicant ___ to provide two references.', ['is required','are required','require','requiring'],'Each applicant는 단수이고 요구를 받으므로 is required입니다.'),
      q('빈칸: The manager spoke ___ about the new procedure.', ['clearly','clear','clarity','clearness'],'동사 spoke를 꾸미는 부사 clearly가 필요합니다.'),
      q('책상 배송과 관련된 이메일의 핵심은?', ['배송 지연에 맞춘 임시 대책을 알리는 것','책상 주문을 취소하는 것','교육을 영구 중단하는 것','회의실 가구를 판매하는 것'],'지연 기간 동안 테이블을 빌리고 기존 주문은 유지한다는 내용입니다.',delivery),
      q('책상 대신 테이블을 빌려야 하는 이유는?', ['교육이 책상 도착 전에 시작되므로','책상 주문 수량이 줄었으므로','공급업체가 테이블을 기부했으므로','2층 회의실을 폐쇄했으므로'],'교육은 6월 12일, 책상 배송은 14일이므로 이틀 동안 임시 테이블이 필요합니다.',delivery),
      q('이메일에서 유지하라고 한 것은?', ['원래 책상 주문','원래 배송일','이사 비용 미승인 상태','테이블을 계속 빌리는 계획'],'Please keep the original order가 근거입니다. 변경되는 것은 배송일입니다.',delivery),
      q('빈칸: Employees ___ badges are missing should visit Security.', ['whose','which','whom','where'],'직원들의 출입증이라는 소유 관계를 whose badges로 표현합니다.'),
      q('빈칸: The proposal will be reviewed before a decision ___.', ['is made','will making','making','has make'],'결정이 내려지는 수동태 is made입니다. before로 이끄는 미래 시간절에는 현재형을 쓸 수 있습니다.'),
      q('구내식당 공지에서 알 수 있는 것은?', ['월요일에는 채식 메뉴를 선택할 수 있다.','금요일에는 식당이 하루 종일 닫는다.','새 메뉴는 추가 요금이 필수다.','모든 기존 메뉴가 폐지된다.'],'월요일과 금요일에 기존 메뉴와 함께 채식 메뉴가 제공됩니다.','From next week, the cafeteria will offer a vegetarian option on Mondays and Fridays alongside its regular menu. Prices will remain unchanged.'),
      q('빈칸: Please retain the packaging ___ the equipment has been tested.', ['until','despite','during','because of'],'장비 테스트가 끝날 때까지 포장을 보관하라는 뜻으로 until + 절을 씁니다.'),
      listen('발표자가 참석자들에게 요청한 것은?', 'Before we begin the workshop, please put your phones on silent. You may take photographs of the demonstrations, but recording video is not permitted.', ['휴대전화를 무음으로 설정하기','사진과 동영상을 모두 촬영하지 않기','강의실 밖에서만 사진 찍기','휴대전화를 접수대에 맡기기'],'무음 설정 요청이 명확합니다. 사진은 허용되지만 동영상 촬영은 안 됩니다.'),
      listen('남자가 다음에 할 일은?', 'I checked the invoice, and the quantity is correct. The discount we agreed on is missing, though. I’ll ask the supplier for a revised version before sending it to Accounting.', ['공급업체에 수정 청구서 요청','회계팀에 현 청구서 바로 전달','제품 수량을 줄여 재주문','합의한 할인을 취소'],'수량은 맞지만 할인이 빠졌으므로 회계팀에 보내기 전에 수정본을 요청합니다.'),
      produce('speak','동료에게 책상 배송 지연과 교육용 임시 대책을 45초간 설명하세요. 날짜와 유지되는 주문을 포함하세요.','The desks will arrive on June fourteenth rather than June tenth. Since training starts on June twelfth, we’ll borrow tables from the second-floor conference room for two days. The original desk order will remain in place. Finance has approved the extra moving charge.',['원래·변경 날짜를 구분했다.','교육 일정 때문에 필요한 대책을 설명했다.','주문 취소라고 잘못 말하지 않았다.'],delivery),
      produce('write','공급업체에 누락된 할인에 대해 청구서 수정을 요청하는 80~110단어 이메일을 쓰세요. 청구서 번호와 합의한 할인율을 직접 정하세요.','Dear Ms. Evans,\nThank you for sending invoice INV-804 for our recent stationery order. The quantities and product prices appear correct. However, the five-percent discount agreed in your email of May 3 has not been included. Could you please send us a revised invoice showing that discount? We need the corrected document before our Accounting team can arrange payment. If possible, please email it by Thursday so that the order can be processed in this week’s payment cycle. I have attached the earlier email for reference.\nBest regards,\nMina Kim',['번호와 할인율을 명시했다.','문제를 사실 중심으로 설명했다.','수정본과 필요한 기한을 정중히 요청했다.'])
    ]),
    level('도약 · 문서 연결','시설 공지, 정책과 예외 조건',[
      q('빈칸: ___ the renovation is complete, the café will remain closed.', ['Until','Despite','During','In spite'],'완료될 때까지 닫힌 상태가 계속되므로 Until + 절입니다.'),
      q('빈칸: The revised schedule is subject to ___ by the director.', ['approval','approve','approved','approvingly'],'subject to 뒤에 명사 approval을 써 승인에 달려 있다는 뜻입니다.'),
      q('East Hall 회의에 대해 맞는 설명은?', ['기존 회의의 시간은 유지된다.','모든 회의가 취소된다.','회의는 East Hall에서 그대로 열린다.','West Hall은 60명을 초과해 수용한다.'],'West Hall로 장소를 옮기되 at the same times라고 했습니다.',hall),
      q('70명이 참석할 회의의 담당자가 해야 할 일은?', ['9월 3일까지 Events Services에 연락하기','9월 11일 이후에만 인원을 보고하기','별도 연락 없이 West Hall 사용하기','음식 주문만 취소하기'],'West Hall 수용 인원 60명을 넘으므로 9월 3일까지 연락해야 합니다.',hall),
      q('회의 장소 변경 후 따로 다시 신청해야 하는 것은?', ['프로젝터','이미 주문한 음식','같은 시작 시간','이미 확보된 예약 번호'],'음식 주문은 자동 이전되지만 projector 요청은 재제출해야 합니다.',hall),
      q('반품 규정에 따르면 맞춤 제작품을 반품할 수 있는 경우는?', ['제품에 결함이 있을 때','단순히 색상이 마음에 들지 않을 때','30일 이내이면 어떤 이유든','구매 영수증이 없을 때'],'Custom-made items are nonreturnable unless defective가 예외 조건입니다.',returns),
      q('고객이 파손을 신고한 시점에 대한 판단은?', ['정해진 5영업일 내에 신고했다.','30일 기한을 넘겨 신고했다.','승인 없이 이미 반송했다.','배송 전에 파손을 신고했다.'],'4월 4일 수령, 6일 신고이므로 주말 여부와 무관하게 5영업일 이내입니다.',returns),
      q('고객이 원하는 해결책은?', ['파손된 램프의 대체품','배송비만 환불','주문 전체 취소','맞춤형 갓으로 유료 교체'],'We would prefer replacements to a refund가 근거입니다.',returns),
      q('빈칸: The application must be completed ___ to avoid delays.', ['accurately','accuracy','accurate','accuse'],'completed를 수식하는 부사 accurately가 필요합니다.'),
      q('고객이 아직 하지 않은 일은?', ['파손 램프 발송','제품 수령','파손 신고','반품 승인 받기'],'will be sent back tomorrow이므로 반송은 앞으로 할 일입니다.',returns),
      listen('안내 방송의 주된 목적은?', 'Passengers for flight 208 to Osaka should proceed to gate 16. The departure time remains unchanged. Gate 12 is now being used for another flight.', ['탑승구 변경 알림','항공편 취소 알림','출발 시간 지연 알림','수하물 규정 변경 알림'],'12번 대신 16번 탑승구로 가라고 하며 출발 시간은 그대로라고 명시합니다.'),
      listen('회의에서 아직 해결되지 않은 것은?', 'We have agreed on the launch date and confirmed the advertising budget. What we still need is someone to coordinate the regional teams. Let’s settle that before Friday.', ['지역 팀 조정 담당자','출시 날짜','광고 예산','금요일이라는 요일'],'날짜와 예산은 확정됐지만 조정 담당자는 아직 정하지 않았습니다.'),
      produce('speak','70명 규모 행사를 맡았습니다. 시설 공지를 바탕으로 담당 부서에 문의할 메시지를 60초 내로 말하세요.','Hello, I’m organizing a meeting for seventy people on September ninth. I understand that East Hall will be closed and existing meetings will move to West Hall. Since West Hall seats only sixty, could you help us arrange a larger room? We will also need a projector, so please let me know how to resubmit that request.',['인원과 날짜를 제시했다.','수용 인원 문제를 정확하게 설명했다.','프로젝터 재신청을 포함했다.'],hall),
      produce('write','고객의 파손 램프 이메일에 100~140단어로 답하세요. 확인된 사실과 앞으로 처리할 일을 구분하고 제공되지 않은 배송일을 확약하지 마세요.','Dear Customer,\nThank you for reporting the damaged lamps. We have recorded your preference for replacements rather than a refund. Your report was made within the required period, and your return authorization has already been issued. Please include the authorization number with the three lamps when you send them back.\nWe will check replacement availability and confirm the next steps with you. We cannot yet confirm a dispatch date, but we will update you as soon as that information is available. Please keep your shipping receipt in case we need to trace the return. We apologize for the inconvenience and appreciate your cooperation.\nKind regards,\nCustomer Support',['수령·신고·승인 상태를 정확하게 반영했다.','대체품 선호를 확인했다.','미확정 배송일을 사실처럼 만들지 않았다.','다음 단계와 후속 안내를 제시했다.'],returns)
    ]),
    level('정교 · 고급 실무','총비용, 추천의 전제와 조건부 승인',[
      q('빈칸: No purchase order may be issued ___ Legal confirms the terms.', ['until','despite','during','whereby'],'법무팀이 조건을 확인할 때까지 발주할 수 없다는 뜻입니다. until 뒤에는 절이 옵니다.'),
      q('빈칸: The estimate is ___ on the assumption that all sites participate.', ['based','basis','basing','base'],'be based on은 ~에 근거하다라는 수동 형태의 표현입니다.'),
      q('Luma 추천의 주된 비용상 이유는?', ['전체 범위에 필요한 서비스가 견적에 포함돼 있어서','연간 구독료 자체가 Vectra보다 낮아서','보안 요건을 충족하는 유일한 업체여서','본사 외 지점에는 서비스를 제공하지 않아서'],'Luma의 연 구독료는 더 높지만 4개 지점의 이전·교육·지원이 포함됩니다.',tender),
      q('추천의 타당성을 재검토해야 할 변화는?', ['도입 범위가 본사만으로 줄어드는 경우','두 업체 모두 보안 요건을 충족하는 경우','계약 기간이 3년으로 유지되는 경우','모든 지점에 순차 도입하는 경우'],'추천은 3년·전 지점 전제이며 본사만이면 revised cost comparison이 필요합니다.',tender),
      q('Finance의 답변이 의미하는 것은?', ['인상률 상한의 집행 가능성을 확인하기 전 발주하면 안 된다.','추천 업체에 이미 무조건 발주해도 된다.','연간 가격 인상은 금액과 무관하게 전면 금지됐다.','보안 요건을 새로 면제해 준다.'],'조건부 승인이고 Legal의 상한 조항 확인 전에는 purchase order를 내지 말라고 합니다.',tender),
      q('자료만으로 확인할 수 없는 것은?', ['3년간 총비용의 정확한 금액','Luma 구독료가 더 높다는 점','두 업체가 보안 요건을 충족한다는 점','Vectra의 추가 지점에 별도 비용이 든다는 점'],'상대적 비용 구조만 주어졌으며 실제 견적 금액은 없습니다.',tender),
      q('문서에 나온 carries a separate implementation fee의 뜻은?', ['별도의 구축 비용이 부과된다.','구축 비용을 운반한다.','추가 지점 비용이 면제된다.','구축비가 이미 본사 견적에 포함된다.'],'carry a fee는 비용이 따르거나 부과된다는 뜻입니다.',tender),
      q('빈칸: We would appreciate ___ of receipt by noon.', ['confirmation','confirm','confirmed','confirmative'],'appreciate의 목적어로 명사 confirmation이 필요합니다. confirmation of receipt는 수령 확인입니다.'),
      q('빈칸: ___ competitive the quote may be, it must meet our service requirements.', ['However','Although','Despite','Regardless'],'However + 형용사 + 주어 + 동사는 아무리 ~하더라도입니다. although 뒤에는 이런 직접적 어순을 쓰지 않습니다.'),
      q('정중하면서 가장 분명한 유보 표현은?', ['We can proceed once the revised terms have been approved.','We have proceeded, although no approval was sought.','Approval is optional, so please proceed immediately.','We reject every revision regardless of its content.'],'조건이 충족된 다음 진행할 수 있다고 하여 현재의 유보와 다음 단계를 분명히 합니다.'),
      listen('발표자가 자료 보완을 요구하는 이유는?', 'The sales figures look strong, but they include the one-time transfer of our old inventory. Please separate that transaction before we describe the increase as recurring growth.', ['일회성 거래를 지속 성장과 구분하려고','전체 매출이 반드시 감소했다고 주장하려고','재고 이전이 아예 없었다고 수정하려고','매출 자료의 공개를 영구 금지하려고'],'일회성 재고 이전을 분리해야 반복 가능한 성장인지 판단할 수 있습니다.'),
      listen('계약 갱신의 현재 상태는?', 'The client is happy with the revised fees. They have not signed, though; their procurement team is still checking the insurance certificate. We should call it a likely renewal, not a completed one.', ['갱신 가능성은 높지만 서명은 아직이다.','보험 확인과 서명이 모두 완료됐다.','요금에 동의하지 않아 협상이 중단됐다.','구매 부서가 보험 증명서를 이미 거절했다.'],'요금에는 만족하지만 증명서 검토 중이며 서명 전이므로 완료로 표현하면 안 됩니다.'),
      produce('speak','구매팀에게 Luma 추천을 설명하되 추천이 달라질 조건과 발주 전 필요한 확인을 포함하세요. 90초 이내로 말하세요.','We recommend Luma for a three-year rollout to all four sites. Although its annual subscription is higher, its quote includes migration, training, and support across the full scope. Vectra charges separately for additional sites, so subscription prices alone do not provide a fair comparison. If we limit the rollout to headquarters, we need to compare the costs again. Before issuing an order, Legal must confirm that the cap on annual price increases can be enforced.',['구독료와 전체 범위 비용을 구분했다.','3년·4개 지점 전제를 말했다.','범위 축소 시 재검토를 설명했다.','법무 확인 전 발주하지 않는 조건을 넣었다.'],tender),
      produce('write','Finance에 130~170단어로 회신하세요. 조건부 승인을 이해했음을 알리고 법무 검토, 비용 비교, 발주 보류의 다음 단계를 정리하세요.','Dear Finance Team,\nThank you for your conditional approval of the visitor-management proposal. We understand that no purchase order should be issued until Legal confirms that the annual price-increase cap is enforceable. We will send the proposed clause to Legal and ask them to identify any changes needed before signature.\nOur recommendation remains based on a three-year rollout to all four sites. Luma’s higher subscription includes migration, training, and support for that scope, while Vectra charges additional implementation fees outside headquarters. We will retain the underlying quotations so the comparison can be reviewed. If the scope changes to headquarters alone, we will prepare a revised comparison before seeking further approval.\nWe will keep the order on hold and update you when Legal’s review is complete. Please let us know if you need any further documentation in the meantime.\nBest regards,\nProcurement Team',['승인을 무조건 승인으로 바꾸지 않았다.','법무 검토 대상과 발주 보류를 명시했다.','추천의 범위·기간 전제를 보존했다.','후속 보고 시점을 제시했다.'],tender)
    ]),
    level('완성 · 최상급 실무','계약 범위, 예외와 다중 시점의 정밀 독해',[
      q('계약상 대응 시간의 기산 시각은?', ['09:40','09:05','09:12','10:00'],'완전한 incident report 수령부터 시간이 시작됩니다. 필수 진단 파일이 들어온 09:40이 기산점입니다.',amendment),
      q('접수 확인 의무 이행 여부에 대한 판단은?', ['완전 보고서 접수 후 20분이므로 30분 이내다.','최초 발견 후 55분이므로 반드시 위반이다.','티켓 개설 후 48분이므로 반드시 위반이다.','우회책 제공 전이므로 확인 의무가 면제된다.'],'09:40~10:00은 20분입니다. 계약의 기산 조건을 적용해야 합니다.',amendment),
      q('우회책 제공 시간에 대해 확인되는 것은?', ['완전 보고서 접수 후 4시간 이내에 제공됐다.','완전 보고서 접수 후 4시간을 넘겼다.','고객의 최초 발견 전에 제공됐다.','정기 점검 제외 조항으로 자동 면제됐다.'],'09:40~13:20은 3시간 40분으로 4시간 이내입니다. 정기 점검은 없었습니다.',amendment),
      q('where reasonably practicable의 역할은?', ['4시간 내 우회책 제공 의무에 현실적 실행 가능성 조건을 단다.','30분 내 접수 확인 의무를 무조건 없앤다.','모든 장애를 정기 점검으로 분류한다.','고객이 원하는 모든 배상을 보장한다.'],'이 문구는 workaround within four hours에 붙은 한정입니다. 모든 상황의 무조건적 결과 보장이 아닙니다.',amendment),
      q('배상 조항의 범위에 대해 맞는 것은?', ['이 조항의 금전적 구제는 크레딧으로 제한되지만 별도 해지 권한은 유지된다.','크레딧을 받으면 계약 전체의 모든 해지 권한이 소멸한다.','모든 종류의 손해배상과 해지가 이 조항으로 보장된다.','공급업체만 언제든 해지할 수 있고 고객은 할 수 없다.'],'sole financial remedy under this clause와 does not limit ... termination rights를 함께 읽어야 합니다.',amendment),
      q('가용성 계산에서 제외될 수 있는 점검은?', ['7일 이상 전에 공지한 정기 점검','장애 후에 정기 점검으로 이름을 바꾼 경우','1일 전에만 알린 모든 점검','완전 보고서가 있는 모든 긴급 장애'],'정기 점검이면서 최소 7일 전 공지라는 두 조건을 충족해야 합니다.',amendment),
      q('빈칸: The concession was granted without ___ to our rights under the original agreement.', ['prejudice','prejudicial','prejudiced','prejudicially'],'without prejudice to는 ~의 권리를 해치거나 포기하지 않고라는 고정 표현입니다.'),
      q('빈칸: Should the scope change, the fees ___ renegotiation.', ['will be subject to','were subjecting','would have subjected','have been subjecting'],'Should the scope change는 If the scope should change의 도치입니다. 향후 요금 재협상 대상이 됨을 말합니다.'),
      q('두 메일을 종합하면 현재 출시 결정은?', ['보안 검토 완료 전까지 조건부이며 아직 확정되지 않았다.','디자인 승인만으로 최종 출시가 확정됐다.','보안팀이 이미 결함 없음을 보증했다.','고객사가 출시 날짜를 취소했다.'],'디자인 승인은 있지만 may proceed only after Security signs off라는 조건이 아직 남았습니다.','DESIGN: The revised interface is approved.\nPRODUCT: Thank you. We may proceed only after Security signs off. Their review is still in progress.'),
      q('제안의 함의를 가장 정확히 표현하면?', ['단기 현금 유출은 줄지만 총지급액은 늘 수 있다.','총지급액과 초기 현금 유출이 모두 반드시 감소한다.','지급 시기만 같다면 금융 비용은 언제나 0이다.','선납 할인은 분할 납부보다 항상 불리하다.'],'월납은 초기 지출을 나누지만 할인 상실과 금융 비용 때문에 총액이 커질 수 있습니다.','The vendor offers either an annual fee of $12,000 paid upfront or twelve monthly payments of $1,050. Monthly billing would ease the immediate cash requirement.'),
      listen('화자가 허용한 행동은?', 'You can share the draft internally for planning purposes, provided it is clearly marked as provisional. Please do not circulate it to clients until the pricing assumptions have been validated.', ['잠정 초안임을 표시하여 내부 계획용으로 공유','검증 전에 고객에게 확정 가격표로 배포','모든 가정을 삭제하고 외부에 공개','내부 공유까지 모두 중단'],'내부 공유는 잠정 표시를 조건으로 허용하며 고객 배포는 가정 검증 전까지 금합니다.'),
      listen('이 보고의 성격은?', 'We have received verbal confirmation that the supplier can meet the revised deadline. That is encouraging, but it is not yet a contractual commitment. Please retain the contingency booking until we have the signed amendment.', ['긍정적 신호를 전하되 계약 확정 전 대안을 유지하라고 한다.','서명 완료를 보고하며 대체 예약을 취소하라고 한다.','공급업체가 기한 준수를 거부했다고 알린다.','구두 확인이 서면 변경 계약을 자동 대체한다고 단정한다.'],'구두 확인은 고무적이지만 서명된 변경 계약 전에는 대체 예약을 유지하라는 신중한 보고입니다.'),
      produce('speak','운영 책임자에게 장애 대응 시간을 계약 기준으로 보고하세요. 기산점·두 이행 시간·판단의 범위를 90초 내에 말하세요.','Under the amendment, the response clock began at nine forty, when the required diagnostic file completed the incident report. Acknowledgment came at ten, twenty minutes later, within the thirty-minute requirement. The workaround arrived at thirteen twenty, three hours and forty minutes after the complete report, also within the stated four-hour period. No scheduled-maintenance exclusion applies. On these facts, the timing requirements appear to have been met. This assessment concerns those requirements only; it does not determine whether every other contractual obligation was satisfied.',['완전 보고 시점에서 계산했다.','20분과 3시간 40분을 정확히 말했다.','정기 점검 예외가 없음을 반영했다.','시간 준수를 계약 전체 준수로 과장하지 않았다.'],amendment),
      produce('write','고객에게 장애 처리에 관한 160~210단어의 설명 이메일을 쓰세요. 불편을 인정하고 계약상 시점과 구제 조항 범위를 정확히 설명하되 법적 결론을 과장하지 마세요.','Dear Ms. Park,\nThank you for raising your concerns about Tuesday’s incident. We recognize that the disruption affected your team before the complete report reached us, and we apologize for the inconvenience.\nOur records show that the issue was discovered at 09:05 and the initial ticket was opened at 09:12. The required diagnostic file arrived at 09:40, completing the incident report. Under Amendment 2, the response periods begin at that point. We acknowledged the completed report at 10:00 and provided the workaround at 13:20. Those intervals were twenty minutes and three hours forty minutes respectively, within the stated periods. No scheduled-maintenance exclusion has been applied.\nThe service-credit provision is the sole financial remedy under this particular clause, but it does not limit termination rights set out elsewhere in the agreement. We are not treating this timing review as a determination of all rights or obligations under the contract.\nTo reduce delays in future reports, we can review the diagnostic-file process with your team. Please let us know a convenient time for that discussion.\nKind regards,\nService Manager',['고객의 실제 불편과 계약상 기산점을 구분했다.','시각과 경과 시간을 정확하게 제시했다.','구제 범위를 조항에 한정했다.','실행 가능한 후속 개선을 제안했다.'],amendment)
    ])
  ]);

  const campus = 'The writing center helps students improve their essays. Tutors do not write essays for students. Instead, they ask questions about ideas and organization. Students should bring a draft and the assignment instructions. Appointments last 30 minutes and can be booked online. The center is free for current students.';
  const seeds = 'Some plants release seeds that float through the air. A light seed with a wide surface falls slowly, giving the wind more time to carry it away. Traveling away from the parent plant can reduce competition for light and water. However, most seeds do not land in a suitable place. Producing many seeds increases the chance that at least a few will survive. Other plants rely on animals: a fruit may be eaten, and its seeds may later be left elsewhere. These strategies solve a similar problem in different ways. The success of either strategy depends partly on the local environment; a design that works well in an open grassland may be less effective beneath a dense forest canopy.';
  const pottery = 'Archaeologists often use fragments of pottery to investigate past trade. A vessel’s shape can suggest where it was made, but shape alone is an uncertain guide. Potters may copy a popular style, and travelers may carry ideas as well as finished objects. To distinguish imported vessels from local imitations, researchers can analyze the minerals in the clay and compare them with known clay sources. Even this approach has limitations: clay itself could have been transported, or different locations could share similar mineral compositions. The strongest interpretation therefore combines several kinds of evidence, including chemical composition, manufacturing marks, and the context in which fragments were found. A foreign-looking pot in a household does not by itself establish that its owner traveled abroad. It may have passed through several intermediaries. Nor does the discovery of many similar pots prove that trade occurred at a constant rate; the deposits could have accumulated over very different lengths of time. Material evidence is informative, but the route from an object to a historical claim requires careful attention to alternative explanations.';
  const ecology = 'Ecologists increasingly describe some ecosystems as capable of occupying alternative stable states. A shallow lake, for example, may remain clear when aquatic plants stabilize sediment and absorb nutrients. If nutrient inputs rise, algae can proliferate, blocking light and weakening those plants. Once vegetation is lost, sediment is more easily disturbed, releasing additional nutrients and helping algae persist. The resulting turbid state may maintain itself even after the original nutrient input has been reduced. This dependence on the system’s history is often called hysteresis.\nThe concept has practical implications. Restoration may require reducing nutrients below the level at which the original transition occurred, and temporary measures, such as reestablishing vegetation, may help the system cross back into a clear state. Yet evidence of a sudden change does not automatically demonstrate alternative stable states. An ecosystem may respond sharply to an external disturbance without possessing self-reinforcing states, and short observations can make a slow recovery appear permanent. Researchers therefore seek evidence about feedback mechanisms and long-term responses, rather than relying solely on the shape of a single time series. The concept is useful as a hypothesis about ecological dynamics, not a label that removes the need to investigate them.';
  const instrument = 'Researchers evaluating a voluntary tutoring program face a familiar problem: participants may differ from nonparticipants in motivation, prior achievement, or available time. A comparison of their later test scores cannot isolate the program’s effect merely by observing a difference. One strategy is to exploit a lottery that randomly offers places when demand exceeds capacity. If some selected students decline, the lottery still permits an estimate of the effect of being offered a place. Estimating the effect of actual attendance requires additional assumptions.\nIn an instrumental-variable analysis, lottery assignment can serve as an instrument for attendance, provided that assignment affects outcomes only through attendance and satisfies other conditions. That exclusion restriction could fail if receiving an offer encourages students to seek additional resources even when they never attend. Under suitable assumptions, the resulting estimate applies to students whose attendance is changed by the offer. It need not describe the effect for students who would always attend or those who would never attend.\nThis limited scope does not make the estimate uninformative. A credible answer for a clearly defined group can be more valuable than an apparently universal answer built on implausible assumptions. Nevertheless, policymakers considering expansion must ask whether newly eligible students resemble the group identified by the lottery and whether the program’s quality would remain stable at a larger scale. Internal credibility and relevance to a new policy are related questions, but neither automatically settles the other.';
  const models = 'Scientific models are frequently defended on the ground that their assumptions need not be literally true for their predictions to succeed. A frictionless surface, for instance, can illuminate a relation that would be difficult to isolate in a more elaborate description. The difficulty is not that idealization invariably corrupts inquiry, but that predictive success under one set of conditions may underdetermine which features of a model are responsible for that success. Two models with incompatible mechanisms can fit the same observations while diverging under an intervention.\nOne response is to seek robustness: if a result survives changes in assumptions, perhaps it captures something independent of the model’s incidental details. Yet robustness is evidentially ambiguous when the models share a hidden dependency. Several models may appear independent while inheriting the same approximation, data source, or calibration procedure. Agreement among them then provides less additional support than a simple count of models suggests. Conversely, a result’s sensitivity to an assumption need not render it useless. The sensitivity may identify a boundary condition that is itself scientifically revealing.\nThese considerations favor a comparative practice in which researchers make dependencies explicit and test models against observations designed to discriminate between their mechanisms. Such tests do not abolish uncertainty, and interventions are not always feasible. Historical sciences, for example, often rely on traces of events that cannot be repeated. In those settings, investigators can still search for consequences that competing explanations predict differently and assess whether the traces were generated or preserved selectively. The aim is neither to replace every simplified model with a complete replica of reality nor to treat successful prediction as a universal license. It is to specify what a model’s success warrants, where that warrant travels, and what evidence could expose its limits.';

  add('toefl','대학에서 쓰는 영어 · 토플','캠퍼스 기초부터 학술 독해·강의 추론·근거 통합과 비판적 작문까지. 독창적 학습 자료로 구성한 단계별 과정입니다.',[
    level('출발 · 학술 입문','캠퍼스 단어, 핵심 문장과 학습 지원',[
      q('essay의 뜻은?', ['주제를 설명하거나 주장하는 글','수업 시작을 알리는 종','기숙사의 식권','시험을 보는 강의실'],'essay는 에세이·논설문 등 주제에 관해 쓴 글입니다.'),
      q('빈칸: A student ___ a question.', ['asks','ask','asking','to ask'],'단수 A student가 현재 반복하는 행동에는 asks를 씁니다.'),
      q('library에서 주로 하는 일은?', ['자료를 찾아 읽거나 빌리기','비행기 탑승 수속하기','옷을 세탁해 판매하기','수술 일정 정하기'],'library는 도서관입니다. 학술 글에서 자료와 정보 접근을 다룰 때 자주 나옵니다.'),
      q('“Students should bring a draft.”의 뜻은?', ['학생은 초안을 가져와야 한다.','학생은 최종 점수를 받아야 한다.','교사는 학생 대신 글을 써야 한다.','학생은 도서관을 폐쇄해야 한다.'],'should는 ~하는 것이 좋다·해야 한다, draft는 초안입니다.'),
      q('writing center의 목적은?', ['학생의 글쓰기를 개선하도록 돕기','학생 대신 과제를 완성하기','모든 수업을 온라인으로 바꾸기','학생에게 유료 책을 판매하기'],'첫 문장이 핵심입니다. tutors do not write essays for students도 함께 확인하세요.',campus),
      q('상담에 가져갈 두 가지는?', ['초안과 과제 지시문','여권과 기차표','완성된 책과 현금','성적표와 체육복'],'a draft and the assignment instructions가 근거입니다.',campus),
      q('상담 한 번의 길이는?', ['30분','10분','60분','90분'],'Appointments last 30 minutes라고 명시돼 있습니다.',campus),
      q('상담을 예약하는 방법은?', ['온라인으로','우편으로만','강의실 앞에 줄 서서만','교수 대신 친구에게 부탁해서'],'can be booked online이 근거입니다.',campus),
      q('current students에게 이용료는?', ['무료','한 시간당 30달러','과제당 10달러','초안 길이에 따라 달라짐'],'free for current students는 재학생에게 무료라는 뜻입니다. current는 현재의입니다.',campus),
      q('교사가 묻는 대상이 아닌 것은?', ['학생의 은행 비밀번호','글의 아이디어','글의 구성','에세이에서 전달할 생각'],'본문에서 ideas and organization을 묻는다고 합니다. 비밀번호에 대한 언급은 없습니다.',campus),
      listen('학생은 어떤 수업을 찾나요?', 'Excuse me. Where is the biology class? My schedule says room two-oh-five.', ['생물학','역사학','음악','경제학'],'biology는 생물학이며 강의실은 205호입니다.'),
      listen('과제 제출일은?', 'Please read pages ten to twenty for Wednesday. The short writing assignment is due on Friday.', ['금요일','수요일','월요일','일요일'],'수요일은 읽기 준비일이고 writing assignment 제출일은 금요일입니다.'),
      produce('speak','처음 수업에서 자기소개를 하세요. 이름, 공부하고 싶은 주제, 그 이유를 세 문장으로 말하세요. 예: My name is Mina. I want to study biology. I like animals.','My name is Joon. I want to study history. I like learning about the past.',['이름을 소개했다.','공부할 주제를 말했다.','I like 또는 because로 짧은 이유를 말했다.']),
      produce('write','글쓰기 센터에 예약을 문의하는 세 문장을 쓰세요. 도움받을 내용과 가능한 요일을 넣으세요.','Hello. I need help with my essay. Can I make an appointment for Thursday?',['도움이 필요한 글을 밝혔다.','희망 요일을 썼다.','Can I ...? 등으로 정중히 문의했다.'])
    ]),
    level('기초 · 학술 읽기','생물의 전략과 명시 정보 찾기',[
      q('빈칸: Plants need light ___ they can grow.', ['so that','although','unless','instead of'],'so that 뒤에 목적을 나타내는 절을 이어 ~할 수 있도록이라는 뜻입니다.'),
      q('빈칸: The seeds are carried ___ the wind.', ['by','of','to the','between of'],'수동태에서 작용 주체를 by로 나타냅니다. by the wind는 바람에 의해입니다.'),
      q('본문의 main idea는?', ['식물은 환경에 맞는 다양한 방법으로 씨앗을 퍼뜨린다.','모든 씨앗은 바람으로만 이동한다.','열매를 먹는 동물은 씨앗을 항상 파괴한다.','씨앗은 모식물 바로 옆에서만 생존한다.'],'바람과 동물이라는 두 전략 및 환경에 따른 성공 차이를 설명합니다.',seeds),
      q('넓고 가벼운 씨앗이 바람에 잘 이동하는 이유는?', ['천천히 떨어져 바람에 실릴 시간이 길어지기 때문','물속에서만 움직이기 때문','동물보다 빨리 달리기 때문','빛이 없어도 광합성을 하기 때문'],'falls slowly → giving the wind more time이라는 인과관계입니다.',seeds),
      q('모식물에서 멀어지는 것의 이점은?', ['빛과 물을 둘러싼 경쟁을 줄일 수 있다.','모든 씨앗의 생존이 보장된다.','씨앗의 무게가 반드시 늘어난다.','동물이 열매를 먹지 못하게 한다.'],'can reduce competition for light and water가 근거입니다. can이므로 보장이 아닙니다.',seeds),
      q('많은 씨앗을 만드는 이유로 제시된 것은?', ['적어도 일부가 생존할 가능성을 높이기','각 씨앗이 반드시 큰 나무가 되게 하기','바람이 전혀 불지 않게 하기','모식물의 모든 잎을 없애기'],'대부분 적합한 장소에 도달하지 못하므로 많은 수를 만들어 일부 생존 확률을 높입니다.',seeds),
      q('동물에 의한 씨앗 이동의 예는?', ['동물이 열매를 먹고 다른 곳에 씨앗을 남기기','씨앗이 스스로 강을 파기','바람이 나뭇잎을 말리기','식물이 햇빛을 차단하기'],'fruit may be eaten ... seeds ... left elsewhere를 바꿔 쓴 내용입니다.',seeds),
      q('either strategy가 가리키는 두 방법은?', ['바람 이용과 동물 이용','빛 이용과 물 이용','잎 만들기와 뿌리 만들기','여름 휴면과 겨울 휴면'],'앞에서 설명한 바람·동물 기반의 씨앗 확산 전략을 받습니다.',seeds),
      q('지문으로부터 타당하게 추론할 수 있는 것은?', ['한 환경에서 유리한 씨앗 특성이 다른 환경에서도 항상 유리한 것은 아니다.','숲의 씨앗은 모두 동물로만 이동한다.','초원에는 씨앗을 먹는 동물이 없다.','환경은 씨앗 확산의 성공과 무관하다.'],'마지막 문장은 초원에서 잘 되는 형태가 울창한 숲 아래에서는 덜 효과적일 수 있다고 합니다.',seeds),
      q('suitable의 문맥상 뜻은?', ['생존에 적합한','눈에 보이지 않는','부모와 똑같은','우연히 소리가 나는'],'a suitable place는 싹트고 살아남기 알맞은 장소입니다.',seeds),
      listen('학생은 왜 상담 시간에 갈 수 없나요?', 'I would like to discuss my paper on Tuesday, but I have a lab at the same time as your office hours. Is there another time we could meet?', ['실험 수업과 시간이 겹쳐서','논문 작성을 취소해서','교수가 학교를 떠나서','화요일에 도서관이 닫혀서'],'a lab at the same time이 일정 충돌의 이유입니다.'),
      listen('강의에서 사막 식물의 작은 잎은 어떤 이점이 있나요?', 'In dry environments, losing water can be a serious problem. Some plants have very small leaves. A smaller leaf surface can reduce water loss, although it may also limit the amount of light the plant collects.', ['수분 손실을 줄일 수 있다.','빛 수집량을 언제나 최대화한다.','식물이 물 없이 생존하게 한다.','뿌리의 성장을 반드시 중단한다.'],'작은 표면적은 증산 손실을 줄이지만 빛 수집에는 단점이 있을 수 있다는 trade-off입니다.'),
      produce('speak','씨앗 지문을 45~60초로 요약하세요. 두 확산 방법과 환경의 역할을 넣으세요.','Plants disperse seeds in different ways. Light seeds with wide surfaces can stay in the air longer, allowing wind to carry them away. Some plants use fruit to attract animals, which later leave seeds elsewhere. Both methods can reduce competition with the parent plant. However, many seeds fail to reach a suitable place, and the effectiveness of each method depends on the environment.',['바람·동물 두 방법을 모두 말했다.','이동의 이점과 생존의 불확실성을 설명했다.','개인 경험 대신 지문의 정보를 요약했다.'],seeds),
      produce('write','“어려운 과목은 혼자 공부하는 것이 좋은가, 함께 공부하는 것이 좋은가?”에 대해 90~130단어로 의견을 쓰세요. 구체적 예 하나를 포함하세요.','I prefer studying difficult subjects with a small group. When I explain an idea to another person, I notice which parts I do not understand. For example, while studying biology, I once thought I understood seed dispersal. A friend asked why plants produce so many seeds, and I realized that I had missed an important point about survival. We checked the text together. Group study can become distracting, so I would agree on a clear goal and a time limit before starting. After the meeting, I would review the material alone. This combines helpful discussion with individual practice.',['입장을 분명히 했다.','주장을 뒷받침하는 예를 썼다.','단점을 하나 인정하고 대응을 제안했다.','90~130단어를 목표로 썼다.'])
    ]),
    level('확장 · 중급 학술','물질 증거와 대안 설명',[
      q('빈칸: The objects, ___ were found near the river, may have been traded.', ['which','what','whose','where'],'콤마 뒤 비제한적 관계절에서 사물을 받는 which를 씁니다.'),
      q('빈칸: Researchers compare samples ___ identify their origins.', ['in order to','because of','so that to','despite of'],'목적은 in order to + 동사 원형으로 나타낼 수 있습니다.'),
      q('도자기 지문의 주된 목적은?', ['유물을 무역의 증거로 해석할 때 필요한 주의를 설명하기','도자기 모양만으로 제작지를 완벽히 알아내는 법을 제시하기','화학 분석은 언제나 무의미하다고 주장하기','고대인은 이동하지 않았다고 증명하기'],'여러 증거의 결합과 대안 설명을 반복해 강조합니다.',pottery),
      q('모양만으로 제작지를 확정하기 어려운 이유는?', ['도공이 다른 지역의 양식을 모방할 수 있어서','도자기는 항상 모양이 같아서','모양이 보존된 파편은 하나도 없어서','무역품에는 장식이 절대 없어서'],'인기 양식을 베낄 수 있고 사람은 물건뿐 아니라 아이디어도 옮긴다고 합니다.',pottery),
      q('광물 분석으로도 남는 불확실성은?', ['점토 자체가 이동했을 수 있다.','점토에는 광물이 전혀 없다.','화학 성분은 관찰할 수 없다.','모든 점토 산지는 반드시 서로 다르다.'],'clay itself could have been transported가 직접 근거입니다.',pottery),
      q('foreign-looking pot에서 소유자의 해외여행을 바로 결론낼 수 없는 이유는?', ['물건이 여러 중개자를 거쳤을 수 있어서','소유자는 도자기를 보지 못해서','외국 모양은 반드시 현대 복제품이어서','해외여행은 고대에 법으로 금지됐어서'],'물건의 이동 경로와 소유자의 이동 경로를 동일시하면 안 됩니다.',pottery),
      q('유사한 도자기 수가 많아도 일정한 교역 속도를 입증하지 못하는 이유는?', ['서로 다른 기간 동안 축적됐을 수 있어서','도자기 수를 어떤 상황에서도 셀 수 없어서','유사한 도자기는 무역과 절대 관련 없어서','모든 유물이 동시에 매몰됐어서'],'퇴적물마다 쌓인 기간이 다를 수 있으므로 개수만으로 시간당 교역량을 단정할 수 없습니다.',pottery),
      q('intermediaries의 의미는?', ['중간에서 물건을 전달한 사람이나 집단','점토의 화학 성분','도자기를 굽는 최고 온도','물건이 놓인 최종 전시장'],'passed through several intermediaries는 여러 중개자의 손을 거쳤다는 뜻입니다.',pottery),
      q('글쓴이가 가장 지지할 조사 방법은?', ['성분·제작 흔적·출토 맥락을 함께 비교하기','낯선 무늬 한 가지로 여행 경로를 확정하기','성분이 유사하면 모든 대안 설명을 배제하기','출토 시점을 고려하지 않고 수량만 비교하기'],'가장 강한 해석은 여러 증거를 결합한다는 문장이 근거입니다.',pottery),
      q('다음 문장을 넣기에 가장 적절한 위치는? “Thus, stylistic resemblance need not imply physical movement of the vessel.”', ['도공의 양식 모방과 아이디어 이동을 설명한 바로 뒤','첫 문장인 고고학자의 목적을 소개하기 전','퇴적 기간 차이 설명의 한가운데','지문의 모든 결론 뒤에 새 주제처럼'],'양식이 비슷해도 물건 자체가 이동했다고 볼 수 없다는 결론은 모방과 아이디어 이동 설명을 직접 받습니다.',pottery),
      listen('교수는 왜 늑대와 개의 예를 드나요?', 'A shared feature does not always indicate the same history. Wolves and domestic dogs may behave similarly because they share ancestry. But two unrelated species can also develop similar solutions to similar environmental pressures. We have to distinguish inherited similarity from convergence.', ['유사성의 원인이 공통 조상인지 수렴인지 구분하려고','개와 늑대가 혈연관계가 없다고 주장하려고','모든 유사 행동이 환경 때문에 생긴다고 단정하려고','다른 종은 결코 비슷해질 수 없음을 증명하려고'],'공통 조상의 유전과 환경 압력에 의한 수렴이 같은 유사성을 낳을 수 있음을 대비합니다.'),
      listen('학생의 계획이 수정된 이유는?', 'Your survey question asks whether students like the new library, but it combines opening hours, seating, and book selection in one question. If someone disagrees, you will not know which aspect caused the response. Separate those topics.', ['한 질문에 여러 요소가 섞여 해석이 어려워서','새 도서관이 아직 존재하지 않아서','응답자가 너무 많아 통계가 불가능해서','도서 목록을 질문에 꼭 넣어야 해서'],'여러 요소를 한꺼번에 물으면 어떤 부분 때문에 답했는지 알 수 없는 이중·복합 질문 문제가 생깁니다.'),
      produce('speak','“외국 양식의 유물은 직접 무역의 증거다”라는 주장에 대해 지문을 이용해 60~90초간 평가하세요.','A foreign style can be relevant evidence, but it is not enough to establish direct trade. Local potters may copy an imported style, so resemblance does not prove the vessel itself moved. Even mineral analysis has limits because clay could have been transported. Also, an imported pot could pass through several intermediaries rather than travel directly between the two places. Researchers should combine composition, manufacturing marks, and archaeological context before deciding which explanation is strongest.',['외국 양식과 외국 제작을 구분했다.','직접 교역과 중개를 구분했다.','복수 증거의 필요성을 설명했다.'],pottery),
      produce('write','읽기와 강의의 관계를 130~170단어로 요약하세요. 개인 의견은 넣지 마세요.','The reading argues that foreign-style pottery found at a coastal site may indicate direct trade with a distant region. It points to decorative similarities and the large number of fragments. The lecture presents alternative explanations for both observations.\nFirst, local potters may have copied a popular style rather than imported the finished vessels. Chemical analysis shows that many fragments used clay consistent with nearby sources, which supports the possibility of local production. This does not rule out imported ideas or imported clay, but it weakens the claim that style alone demonstrates direct trade.\nSecond, the number of fragments does not necessarily show a high volume of trade. The lecturer explains that the deposit accumulated over several centuries. A large total could therefore reflect a long period rather than an intensive trading relationship. Overall, the lecture challenges the strength of the reading’s inference without claiming that contact was impossible.',['읽기의 두 근거와 강의의 두 대응을 연결했다.','직접 교역 불확실성과 접촉 불가능을 혼동하지 않았다.','외부 지식이나 개인 의견을 추가하지 않았다.'], 'READING: Foreign-style pottery at a coastal site suggests direct trade with a distant region. Decorative patterns are similar, and many fragments were found.\nLECTURE TRANSCRIPT: Similar patterns could have been copied by local potters. Many fragments contain clay consistent with nearby sources. Also, the deposit accumulated over centuries, so the large number need not indicate intensive trade during any single period.')
    ]),
    level('분석 · 상급 학술','피드백, 이력 의존성과 가설 검증',[
      q('생태 지문의 중심 내용은?', ['자기강화적 생태 상태의 개념과 이를 입증할 때의 주의점','모든 호수가 오염 후 즉시 회복되는 이유','조류가 어떤 조건에서도 식물에 도움이 된다는 주장','짧은 관찰만으로 생태 상태를 확정하는 방법'],'대안적 안정 상태의 메커니즘·복원 함의·증거의 한계를 함께 설명합니다.',ecology),
      q('맑은 호수의 수생식물은 어떤 역할을 하나요?', ['퇴적물을 안정시키고 영양분을 흡수한다.','퇴적물 속 영양분을 무조건 늘린다.','빛을 완전히 차단해 조류를 죽인다.','모든 외부 영양분 유입을 차단한다.'],'식물은 stabilize sediment and absorb nutrients라는 역할을 합니다.',ecology),
      q('탁한 상태를 유지하는 피드백은?', ['식물 감소로 퇴적물이 교란돼 영양분이 더 방출된다.','조류가 늘수록 빛이 늘어 식물이 즉시 회복된다.','영양분이 늘수록 조류의 생장이 멈춘다.','퇴적물은 식물 유무와 관계없이 항상 고정된다.'],'식물 약화 → 퇴적물 교란 → 영양분 방출 → 조류 유지가 자기강화 고리입니다.',ecology),
      q('hysteresis는 여기서 무엇을 뜻하나요?', ['현재 상태가 시스템이 거쳐 온 경로의 영향을 받는 것','같은 영양분 수준이면 언제나 같은 상태인 것','모든 상태가 매일 무작위로 교체되는 것','생물과 환경의 상호작용이 없는 것'],'현재 입력값뿐 아니라 이전 변화의 이력이 상태에 영향을 미칩니다.',ecology),
      q('복원에 대해 글이 시사하는 것은?', ['원래 전환을 유발한 수준보다 영양분을 더 낮춰야 할 수 있다.','영양분을 원래 수준으로 돌리면 항상 즉시 회복된다.','식생 재도입은 어떤 상황에도 도움이 안 된다.','복원은 이론적으로 불가능하다.'],'may require ... below the level이 근거입니다. 가능성과 필요 조건을 단정적 불가능으로 바꾸면 안 됩니다.',ecology),
      q('급격한 변화만으로 대안적 안정 상태를 입증할 수 없는 이유는?', ['외부 교란에 대한 급반응이나 느린 회복도 비슷하게 보일 수 있어서','자연에는 피드백이 존재할 수 없어서','모든 급격한 변화가 측정 오류이기 때문에','오직 실험실 생태계만 안정 상태를 갖기 때문에'],'메커니즘이나 충분한 장기관찰 없이 관찰 형태만으로 원인을 확정할 수 없다는 논지입니다.',ecology),
      q('turbid에 가장 가까운 뜻은?', ['흐린','얕은','얼어붙은','영양분이 전혀 없는'],'clear와 대비되며 조류·퇴적물 때문에 물이 탁한 상태를 뜻합니다.',ecology),
      q('마지막 문장의 역할은?', ['개념을 조사 대신 쓰는 확정적 딱지로 다루지 말라고 경계한다.','앞서 설명한 가설이 쓸모없다고 전면 철회한다.','장기 연구가 반드시 불필요하다고 결론짓는다.','모든 호수에 똑같은 복원책을 강제한다.'],'useful as a hypothesis ... not a label은 개념을 검증 대상인 가설로 사용하라는 뜻입니다.',ecology),
      q('빈칸: Were nutrients reduced further, the lake ___ recover.', ['might','has','had been','is to have'],'Were + 주어 + p.p.는 가정법 도치입니다. 주절 might recover는 회복 가능성을 표현합니다.'),
      q('빈칸: The mechanism remains uncertain, ___ the pattern is well documented.', ['even though','because of','in order to','thereby'],'관찰된 패턴은 확실해도 메커니즘은 불확실할 수 있다는 양보 관계입니다.'),
      listen('강의에서 보험의 비유가 설명하는 것은?', 'Think of species diversity as a kind of insurance. If several species perform similar functions but respond differently to drought, one may compensate when another declines. This does not mean every species is interchangeable or that diversity prevents all ecosystem failures.', ['반응이 다른 종들이 기능을 일부 보완할 수 있다는 점','모든 종이 완전히 동일하다는 점','다양성이 모든 실패를 반드시 막는다는 점','건조 환경에서 종 수는 중요하지 않다는 점'],'동일 기능을 일부 공유하면서 스트레스 반응이 다른 종이 보완할 가능성을 설명합니다. 비유의 한계도 명시합니다.'),
      listen('교수가 관찰 기간을 강조하는 이유는?', 'After the disturbance, the forest looked unchanged for five years. That sounds like resilience, but many adult trees can survive long after seedling recruitment has failed. We need to track young trees as well as the standing canopy.', ['성목이 살아 있어도 미래 세대의 재생은 실패했을 수 있어서','어린 나무가 성목보다 반드시 빨리 죽어서','5년이면 언제나 영구적 회복을 입증하기 때문에','나무가 보이면 생태계 기능이 모두 사라졌기 때문에'],'겉의 수관 유지와 다음 세대 보충을 구분해야 장기 지속성을 평가할 수 있습니다.'),
      produce('speak','맑은 호수가 탁해진 뒤 영양분 유입을 줄여도 바로 회복되지 않을 수 있는 이유를 90초간 설명하세요.','Aquatic plants help a clear lake remain clear by stabilizing sediment and absorbing nutrients. When extra nutrients allow algae to grow, the algae block light and weaken those plants. Losing vegetation makes sediment easier to disturb, which can release more nutrients and sustain the algae. Because this feedback helps maintain the turbid state, reversing the original increase may not be enough. Restoration may require lower nutrient levels or temporary help reestablishing plants. However, researchers need evidence of the feedback and long-term behavior before concluding that alternative stable states exist.',['피드백을 단계적으로 설명했다.','영양분 감소와 회복을 자동 동일시하지 않았다.','가설 입증의 한계를 포함했다.'],ecology),
      produce('write','도시가 생태 복원 사업을 평가할 때 한 해의 종 수만 보면 충분한지 170~220단어로 논증하세요. 대체 지표와 현실적 제약을 포함하세요.','A single year’s species count can provide a useful starting point, but it is not sufficient to evaluate an ecological restoration project. Counts are relatively easy to communicate, yet they can conceal important differences in population size, reproduction, and ecosystem function. A site might contain many species temporarily without supporting viable populations.\nThe forest example shows why a longer perspective matters. Mature trees may remain after seedling recruitment has failed. If evaluation focuses only on visible adults, the project can appear successful while its future is threatened. The city should therefore track recruitment, survival, and selected functions such as water retention alongside species counts. Repeated observations would help distinguish a durable change from a favorable season.\nA reasonable concern is cost. Monitoring every organism and process indefinitely is unrealistic, especially for a city with competing needs. The response should be a focused design rather than either exhaustive monitoring or a single number. A small set of indicators, chosen to test the project’s main assumptions, could be measured at regular intervals.\nEvaluation should remain transparent about uncertainty. Combining practical indicators over time would offer a stronger basis for decisions than treating one year’s total as a complete verdict.',['단일 지표의 가치와 한계를 모두 다뤘다.','재생·생존·기능 등 대체 지표를 구체화했다.','비용 반론에 실행 가능한 답을 제시했다.','170~220단어를 목표로 썼다.'])
    ]),
    level('탐구 · 고급 연구','인과 식별, 추정 대상과 일반화',[
      q('자발적 과외 참여자와 비참여자의 성적 비교에서 생기는 문제는?', ['참여 전부터 동기나 성취도가 달랐을 수 있다.','시험 점수는 어떤 경우에도 비교할 수 없다.','무작위 배정은 필연적으로 성취도를 낮춘다.','참여자는 모두 같은 시간 여유를 갖는다.'],'자기선택 때문에 원래의 차이를 프로그램 효과와 혼동할 수 있습니다.',instrument),
      q('일부 당첨자가 참여를 거절해도 추첨으로 직접 추정 가능한 것은?', ['자리를 제안받은 것의 효과','전 인구의 실제 출석 효과','항상 참여할 학생만의 효과','프로그램을 전국 확대했을 때의 비용'],'무작위 제안은 intention-to-treat, 즉 제안의 효과를 추정할 기반입니다. 실제 참여 효과는 추가 가정이 필요합니다.',instrument),
      q('배제 제약이 깨질 수 있는 상황은?', ['제안만 받은 비참여자가 자극을 받아 다른 학습 자원을 찾는 경우','당첨과 비당첨이 무작위로 정해지는 경우','제안이 출석 여부에 영향을 미치는 경우','분석자가 제약의 타당성을 검토하는 경우'],'제안이 출석 이외의 경로로 성적에 영향을 주면 exclusion restriction을 위반합니다.',instrument),
      q('조건이 성립할 때 도구변수 추정치가 적용되는 집단은?', ['제안을 받았는지에 따라 참여가 달라지는 학생','제안과 무관하게 항상 참여하는 학생만','제안과 무관하게 절대 참여하지 않는 학생만','어떤 학교의 모든 학생이든 동일하게'],'본문은 students whose attendance is changed by the offer라고 추정 범위를 한정합니다.',instrument),
      q('글쓴이는 범위가 제한된 추정치를 어떻게 평가하나요?', ['대상이 분명하고 가정이 신뢰할 만하면 유용할 수 있다.','전체에 보편적이지 않으므로 전혀 가치가 없다.','제한이 있으면 항상 편향이 0이다.','정책 결정에는 어떤 인과 증거도 필요 없다.'],'명확한 집단에 대한 신뢰할 만한 답이 무리한 보편 답보다 나을 수 있다고 합니다.',instrument),
      q('확대 시행을 검토할 때 추가로 물어야 할 것은?', ['새 대상의 특성과 규모 확대 후 프로그램 질이 유지되는지','무작위 추첨이 존재했으니 모든 효과가 영구히 일정한지','과외 참여 학생의 이름을 공개할지','시험이 몇 시에 시작했는지만'],'대상의 유사성과 확대 시 서비스 품질이 외적 적용 가능성의 쟁점입니다.',instrument),
      q('Internal credibility와 정책 관련성의 관계는?', ['서로 관련되지만 한쪽만으로 다른 쪽이 자동 확정되지는 않는다.','둘은 정의상 완전히 같은 개념이다.','내적 신뢰도가 높으면 모든 정책에서 효과가 같다.','정책 관련성이 높으면 추정 편향은 불가능하다.'],'마지막 문장에서 neither automatically settles the other라고 분명히 구분합니다.',instrument),
      q('isolate the program’s effect의 의미는?', ['다른 요인과 구분해 프로그램 자체의 영향을 추정하다','프로그램을 다른 학교에 격리하다','프로그램의 비용만 삭제하다','효과의 크기를 무조건 최대로 정하다'],'isolate는 인과 분석 맥락에서 다른 영향과 분리해 식별한다는 뜻입니다.',instrument),
      q('빈칸: The estimate is informative, ___ its limited scope.', ['notwithstanding','whereas','although','even though'],'뒤에 명사구 its limited scope가 오므로 전치사 notwithstanding이 맞습니다. 다른 선택지는 절을 요구합니다.'),
      q('가장 적절한 요약은?', ['추첨은 제안 효과를 식별할 수 있지만 실제 참여 효과와 확대 적용에는 추가 가정이 필요하다.','추첨이 있으면 모든 종류의 효과가 가정 없이 같아진다.','자발적 참가 비교는 추첨보다 항상 인과적으로 강하다.','배제 제약은 정책의 전국 확대만을 뜻한다.'],'무작위 제안·실제 출석·확대 일반화라는 세 층위의 구분이 핵심입니다.',instrument),
      listen('강의의 설계에서 인과 해석을 약화하는 것은?', 'The city introduced free tutoring in January, and scores rose by June. But the exam also became easier that year. Without a comparison group facing the same exam change, we cannot attribute the rise entirely to tutoring.', ['같은 시기에 시험 난도도 바뀐 점','시험이 6월에 실시된 점 자체','과외가 무료라는 점 자체','도시가 성적을 측정했다는 점 자체'],'동시 변화가 결과의 다른 원인이 될 수 있어 비교집단 없이 전부 과외 효과로 돌릴 수 없습니다.'),
      listen('교수가 확인하려는 가정은?', 'Schools just above the funding cutoff received a grant; those just below did not. Comparing nearby schools may be useful, but only if they could not precisely manipulate which side of the cutoff they landed on.', ['학교가 기준선의 어느 쪽에 놓일지 정밀하게 조작하지 못했는지','지원금을 받은 학교가 모두 같은 이름인지','기준선에서 먼 학교를 반드시 제외하지 않아야 하는지','지원금이 모든 학교에 같은 해 지급됐는지만'],'기준선 부근 비교에서 배정값의 정밀 조작 가능성은 준무작위성 가정을 위협합니다.'),
      produce('speak','추첨 당첨자의 평균 성적이 더 높았다는 결과를 보고 “실제로 출석한 모든 학생에게 같은 효과가 있다”고 말해도 될까요? 90초간 평가하세요.','No. Random assignment can support an estimate of the effect of being offered a place, even if some students decline. The effect of actual attendance requires additional assumptions, including that the offer affects outcomes only through attendance. If an offer encourages independent study, that assumption may fail. Under appropriate conditions, an instrumental-variable estimate concerns students whose attendance changes because of the offer. It does not automatically describe students who would always attend, students who would never attend, or new populations reached by an expanded program.',['제안 효과와 참여 효과를 구분했다.','배제 제약을 예로 설명했다.','추정 대상의 범위를 정확히 한정했다.'],instrument),
      produce('write','읽기와 강의를 통합하여 190~240단어로 강의가 주장에 제기하는 문제를 설명하세요.','The reading claims that a voluntary tutoring program was effective because participants improved more than nonparticipants. It also argues that the program should be expanded to every school. The lecture challenges both the causal interpretation and the proposed generalization.\nFirst, students chose whether to participate. According to the lecturer, those who enrolled may already have been more motivated or had more time to study. Those differences could help explain their greater improvement. Comparing changes rather than final scores does not necessarily remove the problem, because motivation can affect the rate of improvement as well as the starting level. The observed difference therefore does not by itself identify the effect of tutoring.\nSecond, expansion could change how the program operates. The original program used a small group of experienced tutors. Recruiting many more tutors might reduce average experience or increase supervision demands. Students in other schools could also have different needs. Even a credible effect in the initial setting would not guarantee the same effect at a larger scale.\nThe lecturer does not conclude that tutoring is ineffective. Instead, the lecture argues that the evidence supports a more cautious conclusion and that a stronger evaluation, combined with a staged expansion, would help test the reading’s claims.',['자기선택 문제를 인과 추론과 연결했다.','확대 시 서비스 질과 대상의 변화를 설명했다.','효과가 없다고 단정하지 않고 증거의 한계로 정리했다.','190~240단어를 목표로 썼다.'], 'READING: Participants in a voluntary tutoring program improved their scores more than nonparticipants. This shows that tutoring caused the improvement and should be expanded to every school.\nLECTURE TRANSCRIPT: Students chose whether to enroll. Motivation and available time may influence both enrollment and improvement. Even comparing score changes cannot automatically remove those differences. The pilot also relied on a small group of experienced tutors. Expansion could change tutor quality, supervision demands, and the needs of the students served. The program might help, but this evidence alone does not establish either the causal effect or the outcome of universal expansion.')
    ]),
    level('통찰 · 최상급 학술','모형의 정당화, 의존성·강건성과 인식론',[
      q('모형 지문의 주된 논지는?', ['모형의 성공이 정당화하는 주장과 적용 범위를 비교·검증을 통해 명시해야 한다.','참이 아닌 가정이 하나라도 있으면 모형을 폐기해야 한다.','예측이 맞으면 어떤 개입에도 같은 기제가 작동함이 확증된다.','모형 수가 많으면 공통 의존성은 살필 필요가 없다.'],'마지막 문장의 warrants, travels, limits가 글 전체를 묶습니다. 단순한 찬반이 아니라 정당화 범위를 묻습니다.',models),
      q('마찰 없는 표면의 예가 수행하는 역할은?', ['이상화가 유용한 관계를 드러낼 수도 있음을 보여 준다.','자연에 마찰이 전혀 없음을 증명한다.','복잡한 모형이 언제나 단순 모형보다 열등하다고 단정한다.','모든 예측이 참된 가정만을 필요로 함을 보여 준다.'],'이상화 자체를 전면 부정하는 것이 글의 목적이 아님을 밝히는 예시입니다.',models),
      q('예측 성공이 기제를 underdetermine한다는 의미는?', ['같은 관찰을 설명하는 서로 다른 기제가 남아 있을 수 있다.','관찰 자료가 있으면 기제는 언제나 하나로 확정된다.','예측이 맞으면 그 기제는 반드시 거짓이다.','모형 안에 어떤 기제도 표현할 수 없다.'],'상충하는 기제의 두 모형이 관찰에는 모두 맞지만 개입 시 예측이 갈릴 수 있다는 다음 문장이 풀이입니다.',models),
      q('여러 모형의 일치가 생각보다 약한 추가 증거가 되는 경우는?', ['같은 근사·자료·보정 절차를 공유하는 경우','서로 다른 기제가 다른 결과를 예측하는 경우','의존성을 명확하게 문서화하는 경우','모형이 실제 관찰과 전혀 비교되지 않은 경우만'],'겉보기 독립 모형이 공통의 숨은 의존성을 가지면 단순 개수만큼 독립 증거가 늘지 않습니다.',models),
      q('가정에 대한 민감성이 반드시 무용함을 뜻하지 않는 이유는?', ['그 민감성이 유익한 경계 조건을 드러낼 수 있어서','민감한 결과는 어떤 조건에서도 같아서','가정의 참거짓은 어떤 연구에서도 무관해서','민감성은 측정 불가능한 개념이어서'],'sensitivity may identify a boundary condition that is itself scientifically revealing가 직접 근거입니다.',models),
      q('경쟁 기제를 판별하는 관찰의 예로 가장 적절한 것은?', ['두 모형이 서로 다른 반응을 예상하는 조건에서 결과를 관찰하기','이미 두 모형이 동일하게 맞춘 자료만 반복 제시하기','두 모형에 같은 이름을 붙여 개수를 늘리기','보정에 사용한 자료를 독립 검증 자료라고 부르기'],'designed to discriminate between their mechanisms는 예측이 갈리는 지점의 관찰을 뜻합니다.',models),
      q('역사과학 언급의 역할은?', ['반복 개입이 불가능해도 경쟁 설명의 차별적 흔적을 조사할 수 있음을 보인다.','역사과학은 과학이 될 수 없다고 선언한다.','과거 사건은 반드시 실험실에서 재현 가능하다고 주장한다.','흔적 보존의 선택성은 고려할 필요 없음을 말한다.'],'개입의 현실적 한계를 인정한 다음 대체 가능한 증거 검토 방식을 설명합니다.',models),
      q('지문의 입장에 가장 부합하는 진술은?', ['모형 간 불일치도 언제 어디에 적용되는지 알려 주는 정보가 될 수 있다.','강건성은 숨은 의존성과 관계없이 언제나 확증이다.','모든 단순화는 결국 완전한 현실 복제본으로 대체해야 한다.','과거의 예측 성공은 모든 미래 정책을 정당화한다.'],'민감성이 경계 조건을 밝혀 준다는 논지를 불일치의 정보 가치로 확장한 합리적 추론입니다.',models),
      q('“where that warrant travels”의 문맥상 뜻은?', ['그 증거가 정당화하는 주장을 어떤 조건까지 적용할 수 있는지','연구자가 어느 나라로 출장 가는지','허가증을 어디로 운송하는지','관찰 자료의 원본을 누가 보관하는지'],'warrant는 여기서 믿음이나 주장을 정당화하는 근거이며 travels는 적용 가능 범위를 비유합니다.',models),
      q('본문 요약에 포함할 세 진술을 모두 담은 선택지는?', ['이상화는 유용할 수 있다 / 공통 의존성은 모형 일치의 증거력을 줄일 수 있다 / 판별적 증거로 적용 한계를 살펴야 한다','이상화는 항상 오류다 / 모형 개수만 중요하다 / 과거 사건은 재현해야만 연구할 수 있다','예측 성공은 기제를 확정한다 / 민감성은 무용함이다 / 완전한 현실 복제가 목표다','공통 자료는 독립성을 보장한다 / 개입은 언제나 가능하다 / 모든 결과는 보편적이다'],'첫 선택지는 도입·강건성의 한계·결론을 연결합니다. 나머지는 한정 표현을 절대 명제로 바꿉니다.',models),
      listen('교수는 왜 “같은 온도계를 쓰는 세 사람”을 예로 드나요?', 'If three people report the same temperature, we might feel confident. But suppose all three read the same faulty thermometer. Their agreement is real; their independence is not. A similar issue arises when models rely on the same calibration data.', ['여러 결과의 일치가 독립 증거의 축적과 다를 수 있음을 설명하려고','모든 모형이 같은 온도만 예측함을 증명하려고','측정자가 많으면 장비 오류가 반드시 없어짐을 보여 주려고','같은 자료를 사용하면 결과가 항상 서로 다름을 주장하려고'],'보고자 수가 늘어도 공통 오류 원천은 하나일 수 있습니다. 모형의 공통 의존성을 설명하는 비유입니다.'),
      listen('강의의 결론을 가장 정확히 표현한 것은?', 'A failed replication can expose a flaw in the original claim, but it can also reveal a previously unnoticed boundary condition. Distinguishing those possibilities requires more than counting successes and failures; we need to examine how the settings and procedures differ.', ['재현 실패의 의미를 판단하려면 조건·절차 차이를 조사해야 한다.','재현 실패는 항상 원 주장이 완전히 거짓임을 뜻한다.','경계 조건이 있으면 원 연구는 반드시 조작됐다.','성공·실패 횟수만 세면 모든 원인을 식별할 수 있다.'],'결함과 경계 조건이라는 대안 설명을 구분하기 위한 메커니즘·조건 검토가 필요하다고 합니다.'),
      produce('speak','“서로 다른 다섯 모형이 동의했으니 결론은 거의 확실하다”를 2분 내로 비판적으로 평가하세요. 공통 의존성과 판별 검증을 설명하고 일치의 가치를 완전히 부정하지 마세요.','Agreement across five models can increase confidence, but its strength depends on how independent the models are. Different labels or equations do not guarantee independent evidence. The models may share a data source, calibration method, or approximation, allowing the same weakness to appear in every result. I would first identify those dependencies. I would then ask whether the models rely on different mechanisms and whether observations exist that could distinguish their predictions. If the conclusion survives genuinely different assumptions and performs well on independent, discriminating evidence, the agreement becomes more informative. Even then, confidence should be tied to the conditions tested. A result that changes under a particular assumption may reveal a boundary rather than make the entire model worthless.',['일치의 잠재적 가치와 조건을 균형 있게 말했다.','공통 의존성의 구체적 예를 두 개 이상 들었다.','모형을 판별하는 관찰을 제안했다.','확신의 범위를 검증 조건에 맞게 한정했다.'],models),
      produce('write','읽기와 강의의 차이를 230~290단어로 통합 요약하세요. 강의가 예측 성공과 모형 일치를 어떻게 재평가하는지 설명하고 개인 견해는 넣지 마세요.','The reading argues that agreement among several climate-impact models is sufficient to justify a city’s plan to build one fixed-capacity reservoir. It emphasizes that the models reproduce past water demand and predict similar future shortages. The lecture does not dismiss modeling, but challenges the strength and policy scope of this evidence.\nFirst, the models’ agreement may not represent several independent lines of support. The lecturer explains that all of them use the same population projection and the same assumption about household consumption. If either shared input is inaccurate, the models could agree for the same reason while misrepresenting future demand. Their number alone therefore does not establish the degree of confidence claimed by the reading.\nSecond, reproducing historical demand may not identify the mechanisms that will determine demand under new conditions. The models fit past observations, but they respond differently when water prices change. The lecturer proposes examining evidence from comparable price changes to help discriminate between them. This challenges the assumption that success on historical data automatically transfers to the proposed policy setting.\nFinally, similar shortage forecasts do not uniquely support a single infrastructure decision. The lecture notes that phased construction and conservation measures could also address demand while allowing adjustment as new information arrives. The point is not that the reservoir must be rejected, but that the models do not by themselves establish its superiority over every alternative. Overall, the lecture narrows what the reading’s evidence can justify rather than denying that the evidence has any value.',['공통 입력으로 인한 의존성을 설명했다.','과거 자료에의 적합성과 새 조건에서의 타당성을 구분했다.','예측과 단 하나의 정책 선택을 구분했다.','지나치게 강한 부정으로 바꾸지 않고 읽기와 강의의 관계를 230~290단어로 정리했다.'], 'READING: Several climate-impact models reproduce past water demand and predict similar future shortages. Their agreement is sufficient evidence that the city should build a single fixed-capacity reservoir.\nLECTURE TRANSCRIPT: All models share one population projection and one assumption about household consumption, so agreement may reflect common inputs. Their fit to historical data also fails to distinguish mechanisms: the models diverge when water prices change. Evidence from comparable price changes could help test those mechanisms. Finally, a shortage forecast does not uniquely select a reservoir over phased construction or conservation. The reservoir may be reasonable, but the evidence described does not establish that it is the best alternative.')
    ])
  ]);

  const toefl = window.MALSSI_COURSES.find(course => course.id === 'toefl');
  const repeat = (audio, criteria) => ({
    ...produce('speak', '안내를 한 번 듣고 같은 말로 전달하세요.', audio, criteria),
    audio
  });
  const interview = (audio, model, criteria) => ({
    ...produce('speak', '인터뷰 질문을 듣고 자신의 경험을 바탕으로 답하세요.', model, criteria),
    audio
  });
  const campusTasks = [
    repeat('Please leave your bag by the door.', ['가방을 어디에 두라는지 전달했다.', 'by the door까지 원문 순서로 말했다.']),
    repeat('The meeting has been moved from Wednesday to Friday afternoon.', ['원래 요일과 바뀐 요일을 순서대로 말했다.', '오후라는 조건을 빠뜨리지 않았다.']),
    produce('write', '신청한 실험 수업과 필수 강의 시간이 겹칩니다. 조교에게 사정을 설명하고, 옮길 수 있는 반과 필요한 절차를 묻는 이메일을 쓰세요.', 'Dear Sam, I signed up for the Tuesday lab before I received my lecture timetable. My required chemistry lecture meets at the same time. Is there space in the Thursday lab? Please let me know whether I should submit a change form. Thank you, Mina', ['연락한 이유와 시간 충돌을 설명했다.', '가능한 대체 시간과 변경 절차를 물었다.', '받는 사람에게 어울리는 인사와 맺음말을 썼다.']),
    interview('Tell me about a time you learned something outside a classroom. What helped you learn it?', 'I learned to mend clothes from my grandmother. She fixed one sleeve while I watched, then gave me the other one. Trying it myself showed me how tight to pull the thread.', ['배운 내용을 밝혔다.', '어떻게 배웠고 무엇이 도움이 됐는지 구체적으로 말했다.']),
    produce('write', '수업 게시판에서 교수님이 캠퍼스 도서관 예산을 어디에 쓸지 물었습니다. 한 학생은 주말 개방을, 다른 학생은 전자책을 지지합니다. 두 의견 중 하나에 답하고 자신의 근거와 예를 보태세요.', 'I agree with Leah that weekend access matters, especially for students who work on weekdays. An e-book helps me read on the bus, but it does not give my study group a quiet place to meet. I would try Sunday opening for a month and count how many students use the space before committing the full budget.', ['다른 학생의 제안에 답했다.', '자신의 입장을 뒷받침할 사례를 들었다.', '제안의 효과나 한계를 설명했다.']),
    interview('Some students prefer a tutor who corrects mistakes immediately. Others prefer feedback after they finish speaking. Which do you find more helpful, and when might you choose the other approach?', 'I prefer feedback afterward when I am telling a story. If I stop to fix every verb, I lose my train of thought. During a pronunciation drill, though, I want an immediate correction so I can try the sound again while I still remember it.', ['선호와 이유를 연결했다.', '다른 방식이 적합한 상황을 구체적으로 설명했다.'])
  ];
  campusTasks.forEach((task, index) => {
    toefl.levels[index].items.push({...task, id: 'toefl-campus-2026-' + (index + 1)});
  });

  // First lessons explain the idea before asking beginners to recognize it.
  const beginnerEnglish = [
  [
    "en-greeting",
    "아침에 인사해요",
    "아침에 만났을 때는 Good morning이라고 해요. Good은 ‘좋은’, morning은 ‘아침’이에요.",
    "Good afternoon. = 오후에 만났을 때 하는 인사",
    "하루 중 언제 만났는지 보세요. 아침을 뜻하는 morning이 들어간 말을 찾아요.",
    "Good morning.은 아침 인사예요. 밤에 헤어질 때는 Good night.이라고 해요.",
    {
      "Good night.": "Good night.은 밤에 헤어지거나 잠자리에 들 때 하는 말이에요.",
      "See you tomorrow.": "See you tomorrow.는 ‘내일 만나요’예요. 만났을 때보다 헤어질 때 써요.",
      "You are welcome.": "You are welcome.은 누가 고맙다고 했을 때 하는 대답이에요."
    }
  ],
  [
    "en-i-am",
    "‘나는 ~예요’라고 말해요",
    "I는 ‘나’, am은 I 뒤에서 나의 이름이나 상태를 이어 주는 말이에요. I am을 한 덩어리로 읽어 보세요.",
    "I am happy. = 나는 기뻐요.",
    "맨 앞 I는 ‘나’예요. ‘나는 ~예요’라고 말하는 I am 짝을 떠올려 보세요.",
    "I am Joon.은 ‘나는 준이에요’예요. I 다음에 am, 그 뒤에 이름 Joon을 놓아요.",
    {
      "is": "is는 She is Mina.처럼 she나 he 등과 써요. I와는 am을 짝지어요.",
      "are": "are는 You are kind.처럼 you 등과 써요. I 뒤에는 am을 써요.",
      "be": "이 문장에서 be를 그대로 쓰지 않아요. I 뒤에서는 am이라는 모습으로 써요."
    }
  ],
  [
    "en-this",
    "하나를 가리켜 말해요",
    "This is는 가까이에 있는 하나를 가리키며 ‘이것은 ~예요’라고 말하는 짝이에요.",
    "This is a book. = 이것은 책이에요.",
    "‘이것은’ This, ‘~예요’ is를 먼저 찾고, 뒤에 사과를 뜻하는 말을 이어 보세요.",
    "This is an apple.은 ‘이것은 사과예요’예요. This is 뒤에 an apple을 이어 말해요.",
    {
      "This an apple is.": "영어에서는 이 문장을 This → is → an apple 순서로 말해요.",
      "These is an apple.": "These는 가까이에 여러 개가 있을 때 써요. 사과 하나는 This로 가리켜요.",
      "This are apple.": "This 뒤에는 is를 짝지어요. 사과 하나는 an apple이라고 해요."
    }
  ],
  [
    "en-thanks",
    "고맙다는 말에 답해요",
    "Thank you.는 ‘고마워요’예요. 그 말을 들으면 You are welcome.으로 ‘천만에요’라고 답할 수 있어요.",
    "A: Thank you. / B: You are welcome.",
    "상대가 고맙다고 했어요. 이름·시간을 말하기보다 감사에 답하는 말을 찾아요.",
    "You are welcome.은 누군가 고맙다고 할 때 하는 대답이에요.",
    {
      "My name is Kim.": "My name is Kim.은 ‘내 이름은 김이에요’예요. 지금은 감사에 답할 차례예요.",
      "It is three.": "It is three.는 수나 시각이 3이라고 말할 때 써요. 감사에 답하는 말은 아니에요.",
      "Goodbye, apple.": "Goodbye는 헤어질 때 하는 인사예요. 고맙다는 말에는 You are welcome.으로 답해요."
    }
  ],
  [
    "en-numbers",
    "숫자를 차례로 읽어요",
    "영어로도 숫자에 정해진 순서가 있어요. 뜻과 소리를 함께 읽어 보세요.",
    "one(1) → two(2) → three(3)",
    "three는 3이에요. 3보다 하나 큰 수를 떠올리고 보기에서 그 영어 이름을 찾아요.",
    "three(3) 다음은 four(4)예요. one → two → three → four 순서로 읽어 보세요.",
    {
      "two": "two는 2예요. three(3)보다 하나 앞에 있어요.",
      "five": "five는 5예요. three(3) 다음 한 칸은 4예요.",
      "one": "one은 1이에요. 지금은 three(3) 다음 수를 찾고 있어요."
    }
  ],
  [
    "en-my-name",
    "내 이름을 알려 줘요",
    "My name is 뒤에 내 이름을 붙이면 ‘내 이름은 ~예요’가 돼요. My는 ‘나의’, name은 ‘이름’이에요.",
    "My name is Hana. = 내 이름은 하나예요.",
    "‘내 이름’은 My name이에요. 뒤에 is와 이름을 이어 보세요.",
    "My name is Sua.에서 My name은 ‘내 이름’, is Sua는 ‘수아예요’예요.",
    {
      "Your name is Sua.": "Your는 ‘너의’예요. 내 이름을 말하려면 My를 써요.",
      "Her names are Sua.": "Her는 ‘그녀의’예요. 이 문제는 나의 이름 하나를 말하므로 My name is를 써요.",
      "Me name Sua.": "‘내 이름은 ~예요’라는 말은 My name is를 함께 써요. Me name으로 시작하지 않아요."
    }
  ],
  [
    "en-one-object",
    "하나 앞에 a 또는 an을 붙여요",
    "셀 수 있는 물건이나 동물 하나를 말할 때 a나 an을 앞에 붙여요. 입에서 처음 나는 소리에 맞춰 골라요.",
    "a book = 책 한 권 / an orange = 오렌지 한 개",
    "cat은 ‘캣’처럼 시작해요. book 앞에 쓴 것과 같은 말을 붙여요.",
    "고양이 한 마리는 a cat이에요. cat의 첫소리는 orange의 ‘오’ 같은 소리가 아니어서 a를 써요.",
    {
      "an": "an은 an orange처럼 처음에 모음 소리가 나는 말 앞에 써요. cat 앞에는 a를 써요.",
      "two": "two는 2예요. 이 문제에서는 한 마리를 말해요.",
      "are": "are는 You are kind.에서 쓰는 말이에요. 여기서는 한 마리라는 뜻의 a가 필요해요."
    }
  ],
  [
    "en-are-you",
    "상대에게 물어봐요",
    "You are는 ‘너는 ~야’예요. 상대가 그런지 물을 때는 Are you 순서로 바꿔 말해요.",
    "You are ready. → Are you ready? = 준비됐니?",
    "상대에게 묻는 말이므로 Are you로 시작하는지 살펴보세요.",
    "Are you okay?는 ‘너는 괜찮니?’예요. Are → you → okay 순서예요.",
    {
      "You is okay?": "you와 짝을 이루는 말은 are예요. 질문은 Are you로 시작해요.",
      "Am you okay?": "am은 I와 짝지어요. you에게 물을 때는 Are you를 써요.",
      "Okay are I?": "상대 ‘너’는 you예요. Are you okay? 순서로 물어요."
    }
  ],
  [
    "en-word-meaning",
    "단어와 뜻을 연결해요",
    "영어 단어는 물건이나 색깔에 붙인 또 다른 이름이에요. 단어 하나와 그 뜻 하나를 짝지어 익혀요.",
    "milk = 우유 / green = 초록",
    "물 한 잔을 떠올려 보세요. 물을 뜻하는 water와 뜻이 맞게 짝지어진 보기를 찾아요.",
    "water는 물이에요. book은 책, chair는 의자, red는 빨강이에요.",
    {
      "book / 신발": "book은 ‘책’이에요. ‘신발’과 짝지으면 뜻이 달라져요.",
      "chair / 우유": "chair는 앉는 ‘의자’예요. 우유는 milk예요.",
      "red / 파랑": "red는 ‘빨강’이에요. 파랑은 blue예요."
    }
  ],
  [
    "en-not",
    "‘아니에요’라고 말해요",
    "I am 뒤에 not을 넣으면 ‘나는 ~가 아니에요’가 돼요. not이 앞말을 ‘아니다’로 바꿔 줘요.",
    "I am not hungry. = 나는 배고프지 않아요.",
    "tired는 ‘피곤한’이에요. 피곤하지 않다고 하려면 ‘아니다’라는 not이 필요해요.",
    "I am not tired.는 ‘나는 피곤하지 않아요’예요. am과 tired 사이에 not을 넣어요.",
    {
      "a": "a는 물건 하나를 말할 때 써요. ‘아니다’라는 뜻은 없어요.",
      "is": "I와 짝인 am이 이미 있어요. 여기에는 ‘아니다’라는 not을 더해요.",
      "you": "you는 ‘너’예요. ‘피곤하지 않다’라는 뜻을 만들려면 not을 넣어요."
    }
  ],
  [
    "en-hear-name",
    "이름을 소개하는 말을 들어요",
    "My name is 다음에 이름이 나와요. 뒤에서 한 글자씩 말해 주면 이름의 영어 글자도 확인할 수 있어요.",
    "My name is Amy. A, M, Y. = 내 이름은 에이미예요.",
    "듣기를 누르고 My name is 바로 다음 소리를 들어요. 뒤에 읽는 영어 글자도 함께 확인해요.",
    "이름은 Ben이에요. My name is Ben 뒤에 B, E, N이라고 영어 글자를 하나씩 알려 줘요.",
    {
      "Dan": "Dan은 D로 시작해요. 음성에서는 이름을 B, E, N이라고 알려 줘요.",
      "Jane": "Jane은 J로 시작하는 이름이에요. 이 음성에서 소개한 이름은 Ben이에요.",
      "Ken": "Ken은 K로 시작해요. 음성에서 첫 글자로 알려 준 것은 B예요."
    }
  ],
  [
    "en-hear-number",
    "들은 수를 물건 수와 연결해요",
    "I have는 ‘나는 가지고 있어요’예요. 그 뒤의 숫자에 귀를 기울이면 몇 개인지 알 수 있어요.",
    "I have three books. = 나는 책 세 권이 있어요.",
    "듣기를 누르고 pencils 앞의 숫자를 들어요. two는 2, three는 3이에요.",
    "음성의 two pencils는 연필 두 자루예요. two를 들었으므로 연필 2자루를 골라요.",
    {
      "연필 3자루": "3은 three예요. 음성에서 나온 숫자는 two(2)예요.",
      "연필 4자루": "4는 four예요. 음성에서는 two pencils라고 두 자루를 말해요.",
      "연필 1자루": "1은 one이에요. 들린 two는 두 자루라는 뜻이에요."
    }
  ],
  [
    "en-introduce",
    "인사와 이름을 이어 말해요",
    "먼저 Hello나 Hi로 인사하고, 다음 문장에서 내 이름을 알려 주면 돼요. 천천히 두 문장을 이어 말해요.",
    "Hello. I am Hana. = 안녕. 나는 하나예요.",
    "Hello.라고 인사한 뒤 My name is와 자기 이름을 말해 보세요. 예시 속 사람 이름은 자기 이름으로 바꿔요.",
    "인사 한 문장, 내 이름 한 문장을 말하면 돼요. 이름이나 발음을 완벽하게 외우지 못해도 예시를 보며 다시 말해 보세요.",
    {}
  ],
  [
    "en-introduce",
    "인사와 이름을 이어 써요",
    "Hello나 Hi로 인사하고, I am 뒤에 내 이름을 쓰면 짧은 소개가 돼요.",
    "Hello. My name is Hana. = 안녕. 내 이름은 하나예요.",
    "Hi.라고 쓴 뒤 I am과 자기 이름을 이어 써 보세요. 문장이 끝나면 점을 찍어요.",
    "인사 한 문장과 내 이름 한 문장을 쓰면 돼요. 예시 이름을 그대로 쓸 필요는 없고, 자기 이름으로 바꾸면 좋아요.",
    {}
  ]
];
  window.MALSSI_COURSES.find(c=>c.id==='english').levels[0].items.forEach((item,index)=>{
    const [concept,title,rule,example,hint,feedback,choiceNotes] = beginnerEnglish[index];
    item.lessonHelp={concept,title,rule,example,hint,feedback,choiceNotes};
  });

  // These are original learning tracks, not official exam replicas or score guarantees.
})();


/* Advanced original practice, checked against ETS 2026 and IIBC formats on 2026-12-11.
 * Sources describe formats only; all passages, questions and models below are newly authored.
 * https://www.iibc-global.org/english/toeic/test/lr/about/format.html
 * https://www.ets.org/toefl/test-takers/ibt/about/content.html
 * https://www.ets.org/content/dam/ets-org/pdfs/toefl/toefl-ibt-test-specifications-2026.pdf
 * A/B are independent local practice papers, never scaled official score predictions.
 */
(() => {
  'use strict';
  const append = (courseId, paper, sets) => {
    const tier = window.MALSSI_COURSES.find(c => c.id === courseId).levels[5];
    for (const [code, skill, mode, source, questions] of sets) {
      const setId = `exam-${courseId}-6-adv-${paper.toLowerCase()}-${code}`;
      questions.forEach((row, index) => tier.items.push({
        id:`${setId}-${index+1}`, setId, skill, advancedPaper:paper,
        prompt:row[0], options:row.slice(1,5), explain:row[5],
        ...(mode === 'listen' ? {kind:'listen', audio:source} : {kind:'choice', context:source})
      }));
    }
  };
  append("toeic", "A", [
  [
    "freight",
    "연계 문서·조건 추론",
    "read",
    "DOCUMENT 1 — Delivery agreement, signed 2 June\nHarbor Furnishings will deliver 120 chairs to Linton Conference Centre on 18 June. The customer may reschedule without charge by giving at least five calendar days' notice. Unloading requires a loading bay reserved by the customer. If the bay is unavailable, the carrier may leave the goods at its depot; redelivery costs $180.\n\nDOCUMENT 2 — Email, 14 June, from Linton to Harbor\nOur contractor has extended work on the loading bay through 19 June. Could you deliver on 20 June instead? If the rescheduling fee is unavoidable, please quote it before changing the booking. We cannot receive goods elsewhere.\n\nDOCUMENT 3 — Harbor's reply, 15 June\nThe short-notice change would cost $90. However, our carrier can keep the original departure date and hold your shipment at its depot until 20 June for $45. That option includes one delivery on 20 June, provided we receive confirmation today. No additional delivery charge would apply.",
    [
      [
        "Which option meets Linton's stated restriction at the lowest quoted additional cost?",
        "Confirm the depot-holding arrangement on 15 June.",
        "Request the $90 rescheduling on 20 June.",
        "Keep the 18 June delivery and accept a $180 redelivery.",
        "Receive the chairs at another conference centre.",
        "Linton은 다른 장소 수령 불가이며 20일 배송이 필요합니다. 15일 확정하는 $45 보관안에는 20일 배송 1회가 포함됩니다. $180은 원래 도착 후 부두 이용 불가 때의 재배송 규정입니다."
      ],
      [
        "Why is the requested change not eligible for the no-charge provision?",
        "The request was made fewer than five calendar days before delivery.",
        "The customer had already changed the destination.",
        "The agreement excludes all changes made in June.",
        "Only the carrier is permitted to reserve the loading bay.",
        "18일 배송을 14일에 바꾸면 사전 통지는 4일입니다. 무료 기준 5일에 못 미치며 목적지 변경이나 6월 제외 규정은 없습니다."
      ],
      [
        "What must Linton do before using the $45 option?",
        "Accept the arrangement on the day Harbor replied.",
        "Pay both a holding charge and a redelivery charge.",
        "Reserve the loading bay for 18 June.",
        "Collect the shipment from the depot itself.",
        "reply 날짜 15일과 confirmation today를 연결해야 합니다. 회신은 추가 배송료가 없다고 하며 고객 직접 수령도 요구하지 않습니다."
      ]
    ]
  ],
  [
    "conference",
    "연계 문서·조건 추론",
    "read",
    "DOCUMENT 1 — Northline Forum registration\nThe $320 delegate package includes all talks and Thursday's networking dinner. Optional site tours cost $40 each and must be booked separately. Written cancellations received by 8 September are refunded less $30. Thereafter, registration can be transferred to a colleague without charge until 15 September, but is nonrefundable.\n\nDOCUMENT 2 — Receipt, 3 September\nDelegate: Priya Shah. Delegate package $320; river restoration tour $40; total paid $360. Tour tickets are refundable through 12 September and cannot be transferred.\n\nDOCUMENT 3 — Message from Priya, 10 September\nI cannot attend. My colleague Leo can take my place at the forum, but he is unavailable for the tour. Please transfer my registration and cancel the tour. Will Leo need to purchase a separate dinner ticket?",
    [
      [
        "If Priya's request is processed on 10 September, what should happen?",
        "Leo receives the delegate package and Priya receives a $40 tour refund.",
        "Priya receives $330 and Leo must register again.",
        "Leo receives both the tour ticket and the package without a refund.",
        "Priya pays $30 to transfer the package and receives $10 for the tour.",
        "10일은 패키지 환불 마감 8일 이후지만 양도 마감 15일 이전입니다. 투어는 12일까지 환불 가능하므로 $40 전액 환불합니다. $30 공제는 패키지를 기한 내 취소할 때 규정입니다."
      ],
      [
        "What should the organizer tell Priya about dinner?",
        "It is included in the package Leo will receive.",
        "It costs the same as a site tour.",
        "Only the original registrant may attend it.",
        "It becomes unavailable after 8 September.",
        "delegate package에는 목요일 저녁 식사가 포함됩니다. 패키지를 양도받는 Leo에게 별도 저녁 티켓이 필요하다는 예외는 없습니다."
      ],
      [
        "Why must the two parts of Priya's booking be handled differently?",
        "The package can be transferred, whereas the tour can only be refunded within its deadline.",
        "The dinner and tour have different prices but identical transfer rules.",
        "The package was purchased before the tour.",
        "The tour was cancelled after its refund deadline.",
        "패키지 양도 허용과 투어 양도 불가를 비교해야 합니다. 둘은 같은 영수증에 있어도 규칙이 다릅니다."
      ]
    ]
  ],
  [
    "contract",
    "연계 문서·조건 추론",
    "read",
    "DOCUMENT 1 — Software renewal offer\nRenew by 31 October to retain the annual rate of $4,800 for up to 60 active users. Additional users cost $80 each per year. Read-only accounts do not count toward the limit. The rate excludes the optional analytics module, priced at $600. Cancellation of that module must be requested before renewal.\n\nDOCUMENT 2 — Internal usage report, 25 October\nThe account lists 73 people: 56 have editing access; 17 have read-only access. Four additional editors will join on 1 November. The team has not used analytics since July.\n\nDOCUMENT 3 — Email to the vendor, 28 October\nPlease renew our base subscription now, remove analytics from the renewal, and include the four new editors. We do not expect any further staff changes during the year.",
    [
      [
        "What annual amount is supported by all three documents?",
        "$4,800",
        "$5,400",
        "$5,840",
        "$6,440",
        "활성 편집자는 56+4=60명이며 읽기 전용 17명은 제외합니다. 31일 전 갱신하고 $600 모듈 제거를 요청하므로 기본 $4,800만 적용됩니다."
      ],
      [
        "What can be inferred about the team's current account list?",
        "Its total number of names overstates the number of billable users.",
        "Every listed person requires an additional-user payment.",
        "Read-only users will become editors at renewal.",
        "The vendor has already removed analytics.",
        "등록자 수 73명과 과금 대상 56명은 다릅니다. 모듈 미사용은 자동 취소를 뜻하지 않아 28일 요청이 필요합니다."
      ],
      [
        "Which change would cause the quoted base limit to be exceeded?",
        "Giving editing access to one of the current read-only users after the four hires join.",
        "Keeping all seventeen read-only accounts unchanged.",
        "Removing analytics before renewal.",
        "Renewing the subscription on 28 October.",
        "신규 편집자까지 60명이므로 읽기 전용 1명을 추가 편집자로 바꾸면 61명이 됩니다. 나머지는 활성 인원을 늘리지 않습니다."
      ]
    ]
  ],
  [
    "exhibition",
    "연계 문서·조건 추론",
    "read",
    "DOCUMENT 1 — Exhibition loans policy\nLoaned objects may be photographed for a digital catalogue only with the lender's written permission. Permission to display an object does not include reproduction rights. Images supplied by a lender must credit the named photographer.\n\nDOCUMENT 2 — Email from Vale Collection\nWe authorize display of the ceramic bowl and the woven bag through August. You may reproduce our attached bowl photograph, crediting A. Moreno. For the bag, please ask us again after our rights review on 6 May. We cannot currently authorize new photography of either item.\n\nDOCUMENT 3 — Production note, 2 May\nThe catalogue closes for printing on 4 May. Its online edition can be updated later. Both objects have already been installed. The designer suggests photographing the bag in its case so that the printed catalogue will be complete.",
    [
      [
        "Which action is authorized before the print deadline?",
        "Use the supplied photograph of the bowl with the specified credit.",
        "Photograph the installed bag because its display has been approved.",
        "Take a new photograph of the bowl if A. Moreno is credited.",
        "Use a bag photograph without a credit until the review is complete.",
        "첨부 bowl 사진의 재사용만 서면 허용했고 A. Moreno 표기가 조건입니다. 전시 승인과 새 촬영 승인은 별개이며 어느 물건도 현재 새 촬영은 허용되지 않습니다."
      ],
      [
        "What is the most practical compliant plan for the bag's image?",
        "Seek permission after the review and, if granted, add it to the online edition.",
        "Delay the rights review until after August.",
        "Treat the designer's suggestion as the lender's permission.",
        "Publish a new photograph now and ask for permission on 6 May.",
        "인쇄 마감 4일은 권리 검토 6일보다 빠릅니다. 온라인은 나중 갱신 가능하므로 검토 후 허가를 구하는 방법만 문서 조건과 양립합니다."
      ],
      [
        "Why does installation of the objects not resolve the designer's problem?",
        "Display authorization does not establish reproduction rights.",
        "Installed objects cannot ever be photographed legally.",
        "Only printed catalogues require permission.",
        "The loan period has already expired.",
        "정책에서 display와 reproduction 권리를 구별합니다. 설치 완료는 사진을 새로 찍거나 출판할 권리의 근거가 아닙니다."
      ]
    ]
  ],
  [
    "completion",
    "문법·문맥 완성",
    "read",
    "To: Branch managers\nSubject: Revised inventory procedure\n\nAll branches must submit their counts by Friday. (A) ___ a discrepancy exceed two percent, the regional auditor will arrange a recount. The procedure applies to stock held on consignment as well as goods owned (B) ___ by the company. [1] The online form has a separate field for explaining unusual figures. [2] Staff should enter damaged units in the count rather than omitting them. [3] This will allow the finance team to distinguish physical stock from stock available for sale. [4]",
    [
      [
        "Which word best completes (A)?",
        "Should",
        "Unless",
        "Despite",
        "Whether",
        "Should + 주어 + 동사원형은 If a discrepancy should exceed를 도치한 조건절입니다. Unless 뒤에도 절 구조가 필요하나 a discrepancy exceed는 현재형 일치도 맞지 않습니다."
      ],
      [
        "Which word best completes (B)?",
        "outright",
        "outwardly",
        "outgoing",
        "outspoken",
        "own outright는 완전히 소유하다입니다. 위탁재고와 직접 소유 상품의 대조에 맞습니다. 나머지는 외관상·사교적인·솔직한 뜻으로 소유 관계를 나타내지 않습니다."
      ],
      [
        "Where does the sentence 'The same form also requires a condition code for each damaged unit.' fit best?",
        "[3]",
        "[1]",
        "[2]",
        "[4]",
        "손상품도 수량에 넣으라는 문장 뒤 [3]에 상태 코드 규칙을 더하면 This가 수량과 상태를 구별해 입력하는 방식 전체를 받습니다. [4]는 This의 설명이 끝난 뒤라 논리 순서를 끊습니다."
      ]
    ]
  ],
  [
    "grammar",
    "문법·어법",
    "read",
    "Procurement bulletin\n(A) ___ the final bids received yesterday, only two satisfy the insurance requirement. Neither the cost estimates nor the revised delivery schedule (B) ___ approved until legal staff finish reviewing the exceptions. Suppliers are reminded that acceptance of a sample does not (C) ___ a commitment to place an order.",
    [
      [
        "Which word best completes (A)?",
        "Of",
        "Beyond",
        "Despite",
        "Onto",
        "Of the final bids는 전체 입찰 중 두 건을 가려내는 부분 관계입니다. Despite는 양보를 만들지만 어제 받은 입찰이라는 사실 자체와 충족 건수 사이에 요구되는 대조가 없습니다."
      ],
      [
        "Which form best completes (B)?",
        "will be",
        "have been",
        "are being",
        "were",
        "until ... finish가 앞으로 완료될 검토를 가리키므로 will be approved가 맞습니다. neither A nor B에서 가까운 주어 schedule은 단수이므로 have/are도 맞지 않습니다."
      ],
      [
        "Which verb best completes (C)?",
        "constitute",
        "constituting",
        "constitution",
        "constitutive",
        "does not 뒤에는 동사원형입니다. constitute a commitment는 약정을 구성하다·해당하다입니다. 나머지는 동사원형 자리에 올 수 없습니다."
      ]
    ]
  ],
  [
    "listening-contract",
    "청해 함축·다음 행동",
    "listen",
    "Woman: The catering invoice includes eighty lunches, but only seventy-four delegates attended. Should I ask them to remove six meals?\nMan: Our agreement set a minimum of seventy-five. And we confirmed eighty last Thursday, after the deadline for reducing numbers.\nWoman: So the attendance sheet isn't enough to challenge the charge.\nMan: Right. There is something else, though. The invoice includes delivery, and the sales representative waived that in her confirmation email.\nWoman: I'll attach that email when I write to accounts. I won't dispute the meal count.",
    [
      [
        "What does the woman mean when she says the attendance sheet is not enough?",
        "The number who attended does not determine the contracted meal charge.",
        "The attendance sheet lists more than eighty people.",
        "No one has yet confirmed the delegates' attendance.",
        "The caterer must always charge for seventy-five meals.",
        "실제 74명보다 마감 후 확정한 80명이라는 계약 조건이 우선합니다. 최소 75명만 보고 75명으로 낮출 수 있다고 추론하면 안 됩니다."
      ],
      [
        "Which invoice item will the woman dispute?",
        "The delivery charge.",
        "The price of six lunches.",
        "The minimum order of seventy-five meals.",
        "The date on the invoice.",
        "확인 이메일에서 배송료 면제(waived)를 약속했으므로 그 근거를 첨부해 delivery를 다툽니다."
      ],
      [
        "What is implied about the confirmation email?",
        "It records a concession that is missing from the invoice.",
        "It reduced the meal count before the deadline.",
        "It guarantees reimbursement for absent delegates.",
        "It was sent by the accounts department after the event.",
        "sales representative가 배송료를 면제했는데 청구서엔 포함됐다는 불일치를 연결합니다. 식사 수를 줄였다는 내용은 없습니다."
      ]
    ]
  ],
  [
    "listening-launch",
    "청해 함축·다음 행동",
    "listen",
    "This is an update for the product launch team. The demonstration units have cleared customs, but our courier cannot promise arrival before Wednesday afternoon. The press preview is Wednesday morning, and moving it would mean losing two visiting journalists. Rather than present an unfinished unit, we will show the recorded demonstration at the preview. Please replace the hands-on invitation in the press email with a note explaining the change. Keep Thursday's customer sessions on the calendar for now; I will review the delivery status at four tomorrow before deciding whether those need to move.",
    [
      [
        "Why will a recording be used at the press preview?",
        "The working units may arrive after the preview begins.",
        "The journalists requested a shorter presentation.",
        "Customs officers have prohibited live demonstrations.",
        "Thursday's customer sessions have been cancelled.",
        "통관은 끝났지만 수요일 오후 전 도착을 보장하지 못하므로 수요일 오전 프리뷰에서는 녹화물을 사용합니다. 통관 금지나 목요일 취소는 아닙니다."
      ],
      [
        "What should the team change immediately?",
        "The wording of the invitation sent to the press.",
        "The time of Thursday's customer sessions.",
        "The courier's customs declaration.",
        "The travel plans of the two journalists.",
        "hands-on invitation을 변경 설명으로 대체하라고 명시합니다. 목요일 일정은 for now 유지합니다."
      ],
      [
        "What remains undecided?",
        "Whether to reschedule the customer sessions.",
        "Whether to move the press preview.",
        "Whether to use an unfinished demonstration unit.",
        "Whether the shipment has cleared customs.",
        "목요일 고객 세션 변경은 내일 4시 배송 상태 검토 후 결정합니다. 프리뷰는 유지하고 녹화 사용은 이미 결정했습니다."
      ]
    ]
  ]
]);
  append("toeic", "B", [
  [
    "printing",
    "연계 문서·조건 추론",
    "read",
    "DOCUMENT 1 — Print estimate\nRiverton Press: 2,000 brochures, $900. Price includes one digital proof and standard delivery on 27 March. Changes after proof approval cost $60 per revised page. Express delivery on 25 March adds $120. Payment is due on delivery.\n\nDOCUMENT 2 — Client email, 20 March\nWe approved all eight pages yesterday, but the telephone number on page 6 is wrong. Please correct that page. The brochures are for an event on 26 March. We need them on site by the previous evening.\n\nDOCUMENT 3 — Printer's reply, 20 March\nWe can make the one-page correction without affecting the express schedule. The standard delivery date cannot be brought forward at no charge. Please confirm both the correction and the delivery upgrade before noon tomorrow.",
    [
      [
        "What total should the client expect if both requests are confirmed on time?",
        "$1,080",
        "$960",
        "$1,020",
        "$1,500",
        "$900 + 승인 후 1쪽 수정 $60 + 25일 특급배송 $120 = $1,080입니다. 8쪽 전체를 수정비로 계산하거나 둘 중 한 요금만 더하면 안 됩니다."
      ],
      [
        "Why is standard delivery unsuitable?",
        "It is scheduled after the brochures must be on site.",
        "It requires payment before the proof is approved.",
        "It does not allow a telephone number to be corrected.",
        "It is available only for orders over 2,000 copies.",
        "행사는 26일, 요구 도착은 그 전날 저녁 25일입니다. 기본 도착 27일은 늦습니다. 결제는 인도 시이며 선결제 조건이 아닙니다."
      ],
      [
        "What can be inferred from the printer's reply?",
        "Correcting the number does not itself require a later express delivery date.",
        "The correction is included in the original digital proof price.",
        "The brochures have already been delivered.",
        "The printer will upgrade delivery without confirmation.",
        "one-page correction without affecting express schedule은 일정 유지 가능을 뜻합니다. 비용 면제나 확정 없이 자동 업그레이드는 약속하지 않았습니다."
      ]
    ]
  ],
  [
    "recruitment",
    "연계 문서·조건 추론",
    "read",
    "DOCUMENT 1 — Vacancy notice\nOperations analyst, Westport branch. Applicants need two years of relevant experience and proficiency with spreadsheets. Experience with warehouse software is desirable, not essential. Initial interviews will be online. The successful applicant must relocate before starting on 1 July.\n\nDOCUMENT 2 — Recruiter's notes\nCandidate Ellis: three years in distribution planning; advanced spreadsheet skills; no warehouse-software experience; available from 15 June. Currently lives outside Westport and can relocate in late June.\n\nDOCUMENT 3 — Message from hiring manager\nPlease invite everyone who meets the essential requirements to an initial interview. Training on our inventory platform will be provided. Do not promise remote work after appointment; only the interviews are being conducted remotely. Interview invitations do not guarantee appointment; final references will be checked only after the shortlist has been agreed.",
    [
      [
        "Why should Ellis receive an initial interview?",
        "Ellis meets the mandatory experience and spreadsheet requirements.",
        "Warehouse-software experience is mandatory but can be overlooked.",
        "Every applicant has been promised an interview.",
        "The role is permanently remote.",
        "필수는 관련 경험 2년과 스프레드시트 능력입니다. 3년 경험과 advanced 기술을 충족하며 warehouse software는 desirable일 뿐 필수가 아닙니다."
      ],
      [
        "Which point should the recruiter clarify if Ellis asks to remain at home?",
        "The online interview arrangement does not extend to the job itself.",
        "The relocation deadline has been waived for all applicants.",
        "Training can be replaced by working remotely.",
        "The job begins on 15 June rather than 1 July.",
        "면접만 온라인이며 근무는 7월 1일 전 이주해야 합니다. 지원자의 가용일 6월 15일이 입사일을 바꾸지 않습니다."
      ],
      [
        "What does the manager's training statement help explain?",
        "Why lacking experience with the specific software need not prevent an interview.",
        "Why applicants no longer need spreadsheet skills.",
        "Why relevant experience is assessed only after appointment.",
        "Why relocation can be postponed until after July.",
        "재고 플랫폼 교육 제공은 특정 창고 소프트웨어 경험을 필수로 두지 않은 이유와 일관됩니다. 다른 필수 요건 면제는 아닙니다."
      ]
    ]
  ],
  [
    "travel",
    "연계 문서·조건 추론",
    "read",
    "DOCUMENT 1 — Hotel group rate\nAlder Hotel offers $140 per room per night for bookings of at least ten rooms on the same nights. Breakfast is included. Below ten rooms, the rate is $165, excluding breakfast. One meeting room is complimentary only for groups booking at least twelve guest rooms.\n\nDOCUMENT 2 — Reservation summary\n12–14 November: eleven guest rooms for two nights. Meeting room: $200 per day, reserved for 13 November only. One delegate has cancelled, reducing the requirement to ten guest rooms.\n\nDOCUMENT 3 — Coordinator's message\nPlease release the cancelled delegate's room for both nights. We still need the meeting room on the thirteenth. No one requires a room before the twelfth or after the fourteenth. Please confirm the revised charge before taxes.",
    [
      [
        "What is the revised charge before taxes?",
        "$3,000",
        "$2,800",
        "$3,500",
        "$3,200",
        "10실×2박×$140=$2,800에 회의실 13일 하루 $200를 더해 $3,000입니다. 객실 10개는 단체요금 기준을 충족하지만 회의실 무료 기준 12개에는 못 미칩니다."
      ],
      [
        "Which benefit remains after the cancellation?",
        "Breakfast included in the guest-room rate.",
        "A complimentary meeting room.",
        "The rate for groups with fewer than ten rooms.",
        "A free additional night.",
        "취소 후 10실은 최소 10실 단체요금 기준을 충족하므로 조식 포함이 유지됩니다. 회의실 무료는 12실부터입니다."
      ],
      [
        "What is the purpose of the coordinator's last sentence about dates?",
        "To rule out additional guest-room nights when revising the bill.",
        "To request that all bookings be extended.",
        "To cancel the meeting-room booking.",
        "To make the group eligible for a free meeting room.",
        "12일 전·14일 후 객실이 필요 없다는 확인은 2박 계산을 유지하게 합니다. 날짜 연장이나 회의실 취소 요청과 반대입니다."
      ]
    ]
  ],
  [
    "maintenance",
    "연계 문서·조건 추론",
    "read",
    "DOCUMENT 1 — Building notice\nThe east lift will be out of service from 8 a.m. to noon on Tuesday. Deliveries normally use the east entrance. During maintenance, packages under 20 kilograms may enter through reception; heavier deliveries must use the loading ramp on Pine Street. Ramp access requires a code from Facilities.\n\nDOCUMENT 2 — Supplier schedule\nTuesday, 10 a.m.: two monitors, 8 kilograms each, packed separately.\nTuesday, 11 a.m.: display cabinet, 38 kilograms, in one crate.\nWednesday, 9 a.m.: replacement cables, 3 kilograms.\n\nDOCUMENT 3 — Facilities email\nWe have sent reception a list of Tuesday's expected deliveries. The cabinet driver has not yet received a ramp code. Please contact us by Monday afternoon if the delivery needs ramp access. After maintenance ends, normal delivery arrangements resume.",
    [
      [
        "What must the coordinator arrange before Monday afternoon ends?",
        "Obtain ramp access for the cabinet delivery.",
        "Combine both monitors into a single crate.",
        "Move the cables to Tuesday morning.",
        "Provide a ramp code for every delivery listed.",
        "화요일 11시 38kg 단일 상자는 점검시간 중 20kg 이상이라 ramp가 필수이며 코드가 아직 없습니다. 월요일 오후까지 Facilities에 연락해야 합니다."
      ],
      [
        "Which delivery can use reception during maintenance?",
        "The separately packed monitors.",
        "The cabinet in its current crate.",
        "The Wednesday cables under the temporary Tuesday rule.",
        "All deliveries because reception has the schedule.",
        "모니터는 각각 별도 포장 8kg이라 각 package가 20kg 미만입니다. cabinet은 38kg 단일 crate이며 수요일은 임시 규정 적용일이 아닙니다."
      ],
      [
        "What can be inferred about Wednesday's cable delivery?",
        "It follows the normal east-entrance procedure.",
        "It must be collected from Pine Street.",
        "It requires an exception from reception.",
        "It will be delayed until Tuesday's maintenance finishes.",
        "점검은 화요일 정오 종료 후 정상 규정 복귀입니다. 수요일 배송은 원래 east entrance를 사용합니다."
      ]
    ]
  ],
  [
    "completion",
    "문법·문맥 완성",
    "read",
    "Subject: Customer survey report\n\nThe attached report excludes duplicate submissions, (A) ___ inflated the figures in the earlier draft. [1] The revised sample is therefore smaller. [2] Responses from customers who made no purchase are still included. [3] This distinction is important when interpreting the satisfaction score. [4] Managers should avoid drawing conclusions about all store visitors (B) ___ the report's stated sampling limits.",
    [
      [
        "Which word best completes (A)?",
        "which",
        "what",
        "they",
        "whose",
        "앞 절의 duplicate submissions를 받아 부가 설명하는 비제한적 관계대명사 which입니다. what은 선행사를 포함하므로 명시된 선행사 뒤에 쓸 수 없습니다."
      ],
      [
        "Where should 'Completing the questionnaire, rather than buying a product, determined eligibility.' be inserted?",
        "[3]",
        "[1]",
        "[2]",
        "[4]",
        "구매하지 않은 응답자도 포함된다는 문장 뒤에 포함 기준을 설명하면 This distinction이 구매 여부와 설문 참여 기준의 차이를 받습니다."
      ],
      [
        "Which phrase best completes (B)?",
        "without considering",
        "without consider",
        "unless considering of",
        "despite consider",
        "전치사 without 뒤에는 동명사 considering이 옵니다. 표본 한계를 고려하지 않고 전체 방문객에 일반화하지 말라는 의미입니다."
      ]
    ]
  ],
  [
    "grammar",
    "문법·어법",
    "read",
    "Project handover note\nThe contractor is responsible for (A) ___ that all security badges are returned. Access will remain restricted until each department head (B) ___ the handover form. Only after those forms have been checked (C) ___ the temporary records be deleted.",
    [
      [
        "Which form best completes (A)?",
        "ensuring",
        "ensure",
        "ensured",
        "assurance",
        "responsible for 뒤에는 동명사 ensuring이 오며 that절을 목적어로 취합니다. assurance 명사로는 이 문맥의 동작 구조가 만들어지지 않습니다."
      ],
      [
        "Which verb best completes (B)?",
        "signs",
        "will sign",
        "signing",
        "have signed",
        "미래 시점이라도 until 시간절은 현재형을 쓰며 each department head는 단수여서 signs입니다."
      ],
      [
        "Which word best completes (C)?",
        "will",
        "are",
        "have",
        "being",
        "Only after ...를 문두에 두면 주절은 조동사+주어 도치입니다. will the temporary records be deleted가 미래 수동태를 이룹니다."
      ]
    ]
  ],
  [
    "listening-return",
    "청해 함축·다음 행동",
    "listen",
    "Man: Did the supplier approve returning the scanners?\nWoman: Not all of them. The three unopened boxes qualify, but the two we tested can only be repaired under warranty.\nMan: I thought the advertisement promised a thirty-day return.\nWoman: It does, for unused equipment. We're still within thirty days, but that doesn't remove the unused-condition requirement.\nMan: Then let's get the three boxes ready. Should I book a courier?\nWoman: Wait until they send the authorization number. Their message says an unapproved shipment could be refused.",
    [
      [
        "Why can the two tested scanners not be returned under the advertised offer?",
        "The offer requires the equipment to be unused.",
        "The thirty-day period has already expired.",
        "The supplier no longer sells that model.",
        "The warranty does not cover any repairs.",
        "30일 이내와 미사용이라는 두 조건을 모두 충족해야 합니다. 기한은 충족하지만 테스트한 두 대는 미사용 조건을 충족하지 못합니다."
      ],
      [
        "What should the man wait for?",
        "A return authorization number.",
        "A new advertisement from the supplier.",
        "The end of the warranty period.",
        "Confirmation that all five scanners can be refunded.",
        "authorization number 전 발송하면 거부될 수 있어 승인 번호를 기다립니다. 테스트한 기기의 전액 환불 승인을 기다리라는 뜻은 아닙니다."
      ],
      [
        "Which plan is consistent with the conversation?",
        "Return three units after authorization and seek warranty repairs for two.",
        "Return all five units before the thirtieth day.",
        "Repair the three unopened units and discard the tested ones.",
        "Send the boxes immediately to establish eligibility.",
        "미개봉 3대의 반품과 테스트 2대의 보증 수리를 분리하고, 반품은 승인 후 진행해야 합니다."
      ]
    ]
  ],
  [
    "listening-award",
    "청해 함축·다음 행동",
    "listen",
    "Thank you for reviewing this year's community grant applications. We have funding for four projects, not five as the draft agenda stated. The shortlist still contains six proposals. Two have requested equipment that cannot be purchased under the grant rules; those applicants have until Friday to submit alternative budgets. Please do not remove them from consideration yet. Our meeting is being moved from Friday to Monday so that we can review any revised budgets. You should assess the other four proposals now, but do not circulate a final ranking until all eligible submissions have been considered.",
    [
      [
        "Why has the review meeting been moved?",
        "To allow consideration of revised budgets.",
        "To increase the number of funded projects to six.",
        "To remove four proposals before Friday.",
        "To purchase equipment for every applicant.",
        "2개 신청자가 금요일까지 수정 예산을 제출할 수 있어 월요일에 함께 검토합니다. 지원 프로젝트 수는 4개로 확정되어 있습니다."
      ],
      [
        "What should reviewers do now?",
        "Evaluate the four proposals unaffected by the budget issue.",
        "Publish a final ranking of the six proposals.",
        "Reject both applicants with equipment requests.",
        "Choose five winners using the draft agenda.",
        "예산 문제 없는 4건은 지금 평가하되 최종 순위는 전 적격 지원서 검토 후 공유합니다. 초안의 5건 지원은 수정되었습니다."
      ],
      [
        "What is implied about the two applicants asked to revise their budgets?",
        "They may remain eligible if their revisions meet the rules.",
        "They are guaranteed grants after submitting any revision.",
        "They have already been disqualified permanently.",
        "They must buy the equipment before Friday.",
        "아직 고려 대상에서 제거하지 말라고 했으므로 규정에 맞춘 수정으로 자격을 유지할 수 있습니다. 제출 자체가 당선을 보장하지 않습니다."
      ]
    ]
  ]
]);
  append("toefl", "A", [
  [
    "reading-ecology",
    "학술 독해·근거 추론",
    "read",
    "Ecologists sometimes use the return of a large predator as a natural experiment. If herbivores subsequently spend less time near streams and young trees survive there, the sequence appears to support a behavioral cascade: fear changes where herbivores feed, allowing vegetation to recover. Yet a compelling sequence is not, by itself, a controlled comparison. During the same period, hunting restrictions may change herbivore numbers, and rainfall may improve seedling survival independently of predators.\n\nThis does not make the behavioral account untestable. Researchers can compare sites where predator exposure differs while measuring herbivore abundance and water availability. Such comparisons are more informative when their predictions diverge. A density-based explanation, for example, predicts recovery wherever herbivore numbers fall, whereas a fear-based explanation predicts especially strong recovery in places perceived as dangerous even when animal numbers remain similar. Neither pattern must exclude the other mechanism.\n\nThe practical implication is that restoring predators cannot be treated as a guaranteed recipe for restoring streamside forests. The effect depends on the relationships among organisms and local conditions. Evidence of vegetation recovery can justify further investigation without establishing that one attractive mechanism accounts for all of it.",
    [
      [
        "What is the passage mainly concerned with?",
        "Distinguishing a plausible ecological mechanism from evidence sufficient to identify it.",
        "Showing that rainfall always explains recovery attributed to predators.",
        "Arguing that natural experiments provide no useful ecological evidence.",
        "Establishing a universal method for restoring streamside forests.",
        "관찰 순서는 행동 연쇄를 뒷받침하지만 개체수·강수 대안도 있어 구별되는 예측으로 검증해야 한다는 논지입니다. 자연실험 무용론이나 강수 단정이 아닙니다."
      ],
      [
        "Which finding would most specifically strengthen the fear-based explanation relative to the density-based one?",
        "Greater recovery at dangerous sites despite similar herbivore abundance and water availability.",
        "Equal recovery at every site after herbivore numbers decline everywhere.",
        "A rise in rainfall at all sites accompanied by more seedlings.",
        "A simultaneous increase in predator and herbivore populations with no site data.",
        "개체수와 물 조건을 비슷하게 유지한 채 위험 지각 장소에서 더 회복되면 장소 회피라는 행동 기제를 더 잘 구별합니다. 전체 개체수 감소만은 밀도 설명도 예측합니다."
      ],
      [
        "Why does the author mention hunting restrictions?",
        "To identify another change that could affect an intermediate variable in the proposed cascade.",
        "To prove that the predators were introduced illegally.",
        "To recommend hunting as the only reliable restoration tool.",
        "To establish that herbivores never change their feeding locations.",
        "사냥 규정은 초식동물 개체수를 바꿔 식생 회복에 영향을 줄 수 있는 교란 요인입니다. 행동 변화 불가나 불법성을 뜻하지 않습니다."
      ],
      [
        "What does 'Neither pattern must exclude the other mechanism' imply?",
        "Behavioral and population changes may both contribute to recovery.",
        "The two explanations make exactly the same predictions under all conditions.",
        "Observing one pattern automatically disproves both explanations.",
        "Researchers should stop measuring abundance once behavior is recorded.",
        "두 설명을 비교할 수 있으면서도 실제 현상에 둘 다 기여할 수 있다는 뜻입니다. 판별 가능한 예측이 있다는 앞 문장과 함께 읽어야 합니다."
      ]
    ]
  ],
  [
    "reading-history",
    "학술 독해·근거 추론",
    "read",
    "Historians examining the spread of printed agricultural manuals once treated their survival in private libraries as evidence that farmers had adopted the practices they described. More recent work distinguishes possession, reading, and implementation. A book may have been acquired as a status object, inherited without being read, or consulted only to reject its recommendations. Conversely, a farmer might adopt a technique through conversation without ever owning the manual that promoted it.\n\nMarginal notes can narrow this gap, but they do not remove it. A reader's calculation beside a drainage diagram suggests active engagement; it does not prove that a ditch was built. Estate accounts recording payments for drainage labor provide a different kind of evidence. When dated notes and accounts coincide, the case for implementation becomes stronger, particularly if the accounts describe a distinctive feature recommended in the manual. Even then, a shared local tradition might explain both sources.\n\nThe shift in method is therefore not from unreliable books to infallible financial records. Each source was produced for a purpose that makes some activities visible and leaves others obscure. The strongest reconstruction comes from asking how independently created records constrain competing accounts of what happened, rather than simply collecting more documents that repeat the same claim.",
    [
      [
        "Which distinction organizes the passage's argument?",
        "Evidence that an idea was encountered versus evidence that it was put into practice.",
        "Expensive books versus inexpensive books in agricultural libraries.",
        "Farmers who could read versus farmers who could keep accounts.",
        "Manuals written locally versus manuals imported from abroad.",
        "소장·읽기·실행을 구별하며 어떤 자료가 어느 단계의 근거인지 논합니다. 문자 해독력이나 가격이 중심 구분은 아닙니다."
      ],
      [
        "According to the passage, what makes some estate accounts particularly informative?",
        "They record paid work with a distinctive feature also recommended in a dated manual annotation.",
        "They contain a large total number of entries regardless of content.",
        "They were created by the same person who wrote the manual.",
        "They omit any mention of a local agricultural tradition.",
        "시기와 독특한 작업 특징이 연결될수록 실행 연결 근거가 강해집니다. 단지 자료 양이 많거나 언급이 없다는 사실만으로 충분하지 않습니다."
      ],
      [
        "Why does the author mention adoption through conversation?",
        "To show that lack of book ownership does not establish lack of influence.",
        "To prove that manuals were never consulted by farmers.",
        "To explain why all marginal notes were written by nonowners.",
        "To claim that oral accounts are more accurate than written accounts.",
        "대화라는 경로로도 기술을 채택할 수 있어 책이 없다고 영향도 없었다고 추론할 수 없다는 반례입니다."
      ],
      [
        "What can be inferred about adding more records to a historical investigation?",
        "Their value depends partly on whether they offer independent constraints on an explanation.",
        "Every added document increases certainty by the same amount.",
        "Financial records always outweigh other records regardless of origin.",
        "Documents that agree must have been produced independently.",
        "마지막 문단은 같은 주장을 반복하는 문서 개수보다 독립적으로 만들어진 자료가 대안 설명을 얼마나 제약하는지를 중시합니다."
      ]
    ]
  ],
  [
    "listen-memory",
    "학술 강의·함축 추론",
    "listen",
    "Professor: When learners predict how much they will remember, they often use how easy the material feels right now. Reading the same paragraph four times can produce a strong sense of familiarity. That feeling is real, but the inference from familiarity to durable memory may be mistaken. In one class, students who reread a list judged themselves better prepared than students who tried to retrieve the items without looking. A week later, the retrieval group recalled more. Does that mean rereading has no place? No. A first reading is needed to understand the material, and checking a failed retrieval can correct errors. The point is that a useful learning activity may feel less fluent while it is being performed. We should also be careful about extending the result: recalling isolated words is not identical to evaluating an argument. Before redesigning an entire course, we would want tasks that represent the knowledge the course is intended to develop.",
    [
      [
        "What is the professor's main point?",
        "Immediate ease can be a misleading guide to later learning.",
        "Students should avoid reading unfamiliar material before testing themselves.",
        "Retrieval practice guarantees success on all academic tasks.",
        "Feeling familiar with a text means it was not understood.",
        "현재의 유창감과 장기 유지 성과를 구별합니다. 최초 읽기와 오류 점검은 필요하므로 재독 전면 금지가 아닙니다."
      ],
      [
        "Why does the professor ask whether rereading has no place?",
        "To limit an overgeneralization that the reported comparison could invite.",
        "To introduce an unanswered research question unrelated to the class.",
        "To suggest that the retrieval group secretly reread the list.",
        "To contradict the reported delayed-test result.",
        "retrieval 우세에서 재독은 무가치하다고 과잉 일반화하는 것을 막는 자문입니다. 결과를 부정하지 않고 적용 범위를 제한합니다."
      ],
      [
        "What evidence would be most useful before applying the finding to an argumentation course?",
        "Delayed performance on tasks requiring students to evaluate arguments.",
        "Students' ratings of how easy the word lists looked.",
        "The number of times students opened the textbook.",
        "The physical length of the original word lists.",
        "해당 수업 목표인 논증 평가를 대표하는 과제에서 지연 성과를 확인해야 합니다. 익숙함·열람 횟수는 바로 비판한 간접 지표입니다."
      ]
    ]
  ],
  [
    "listen-geology",
    "학술 강의·함축 추론",
    "listen",
    "Professor: A sediment layer with unusually large grains can indicate a powerful flow of water. But calling it a tsunami deposit requires more than grain size. Storm waves can move large material too. Researchers therefore examine the layer's inland reach, marine organisms in it, and its relation to the local landscape. Student: If all three fit a tsunami, can we date the event using a shell in the layer? Professor: Perhaps, but remember what the shell's age measures. The animal may have died long before its shell was transported. A radiocarbon date can therefore be older than the wave that deposited it. Several dates, together with evidence that the shells were fresh when moved, would make the estimate more defensible. Also, failing to find the layer elsewhere does not immediately tell us the wave stopped there. Later erosion may have removed the evidence. Geological records preserve events selectively.",
    [
      [
        "Why are storm waves mentioned?",
        "They provide an alternative process that can produce a similar deposit.",
        "They are incapable of moving large sediment grains.",
        "They establish the exact date of every marine layer.",
        "They always remove all evidence of earlier tsunamis.",
        "큰 입자만으로 쓰나미라고 식별할 수 없게 하는 대안 기제입니다. 폭풍이 큰 입자를 못 옮긴다는 보기는 반대입니다."
      ],
      [
        "What is the professor's concern about dating a transported shell?",
        "The shell's biological age may precede the deposition event.",
        "Radiocarbon dates necessarily indicate the date of the next storm.",
        "A shell can be dated only if no marine organisms accompany it.",
        "All shells in a layer must have identical ages.",
        "동물이 죽은 뒤 오래 지나 운반됐을 수 있어 사망 시점과 퇴적 시점이 다릅니다. 그 연대만으로 파도 날짜를 확정하면 안 됩니다."
      ],
      [
        "What general principle connects the shell example and the erosion example?",
        "A preserved trace must be interpreted through the processes that produced and retained it.",
        "Every absence of evidence is evidence that an event did not occur.",
        "Marine material cannot preserve information about past events.",
        "More precise measurements remove the need for geological interpretation.",
        "조개는 생성·운반, 지층 부재는 보존·침식 과정을 거쳐 해석해야 합니다. 흔적과 사건을 자동으로 등치하지 않는 공통 원칙입니다."
      ]
    ]
  ],
  [
    "words-method",
    "문맥 어휘 · 단어 완성 보조",
    "read",
    "The investigators described their finding as (A) ___ rather than conclusive. Although every laboratory reported the same direction of change, four laboratories had used samples from a single supplier. The apparent (B) ___ of the results therefore did not establish that the effect generalized to other sources.\n\n선택형 보조 연습: 현행 Complete the Words의 철자 직접 입력을 대신해, 이 문단의 빈 단어에 알맞은 형태를 고릅니다.",
    [
      [
        "Which word best completes (A)?",
        "provisional",
        "inevitable",
        "retrospective",
        "redundant",
        "provisional은 잠정적인입니다. 독립 표본 출처가 부족하므로 확정적(conclusive)과 대조됩니다. inevitable 필연적인, retrospective 회고적인, redundant 중복되는은 주장 확실성의 대조가 아닙니다."
      ],
      [
        "Which word best completes (B)?",
        "consistency",
        "dispersal",
        "reluctance",
        "scarcity",
        "모든 실험실 결과 방향이 같다는 관찰은 consistency 일관성입니다. 일관성과 다른 출처로의 일반화 가능성을 구별합니다."
      ]
    ]
  ],
  [
    "words-economy",
    "문맥 어휘 · 단어 완성 보조",
    "read",
    "A city offered reduced rents to attract small retailers to vacant shops. Occupancy rose, but the policy's net effect remained (A) ___ because several new tenants had moved from nearby streets. Counting only newly occupied units would (B) ___ the extent to which the city had created additional activity.\n\n선택형 보조 연습: 현행 Complete the Words의 철자 직접 입력을 대신해, 문맥에 맞는 완성 단어를 고릅니다.",
    [
      [
        "Which word best completes (A)?",
        "ambiguous",
        "irreversible",
        "unanimous",
        "obsolete",
        "인근 점포에서 옮겨온 경우 신규 활동인지 이전인지 구별되지 않아 순효과가 ambiguous 불분명합니다. 불가역·만장일치·구식이라는 뜻은 맞지 않습니다."
      ],
      [
        "Which verb best completes (B)?",
        "overstate",
        "offset",
        "withhold",
        "restore",
        "단순 입주 수만 세면 기존 활동의 이전까지 새 창출로 계산해 순증가를 과장(overstate)합니다."
      ]
    ]
  ],
  [
    "sentence-condition",
    "문장 구성 · 배열 판단 보조",
    "read",
    "Build a Sentence 선택형 보조 연습입니다. 실제 문장 배열을 직접 입력하기 전에, 주어진 덩어리를 모두 한 번씩 쓴 올바른 문장을 판단하세요.\n(A) could explain / why / the samples / were excluded / the assistant\n(B) had / been calibrated / only after the instrument / did / measurements resume",
    [
      [
        "Which arrangement correctly forms the indirect question in (A)?",
        "The assistant could explain why the samples were excluded.",
        "The assistant could explain why were the samples excluded.",
        "The assistant could explain the samples why were excluded.",
        "The assistant could why explain the samples were excluded.",
        "간접의문절 why 뒤는 주어 the samples + 동사 were excluded 순서입니다. 직접 의문문의 도치를 유지하지 않습니다."
      ],
      [
        "Which arrangement correctly uses the restrictive opening in (B)?",
        "Only after the instrument had been calibrated did measurements resume.",
        "Only after the instrument did been calibrated had measurements resume.",
        "Only after the instrument had been calibrated measurements did resume.",
        "Only after the instrument had calibrated been did resume measurements.",
        "Only after 시간절 뒤 주절은 did + 주어 + 원형 resume으로 도치합니다. 종속절의 과거완료 수동은 had been calibrated입니다."
      ]
    ]
  ],
  [
    "sentence-concession",
    "문장 구성 · 배열 판단 보조",
    "read",
    "Build a Sentence 선택형 보조 연습입니다. 아래의 각 덩어리를 한 번씩 사용한 문장을 고르세요.\n(A) whether the claim / is credible / depends on / whether the observation / can be replicated\n(B) the revised estimate / does not imply / that / were worthless / the earlier measurements",
    [
      [
        "Which sentence correctly arranges (A)?",
        "Whether the claim is credible depends on whether the observation can be replicated.",
        "Whether the claim credible is depends on whether can the observation be replicated.",
        "The claim whether is credible depends on whether the observation can be replicated.",
        "Whether the claim is credible depends whether on the observation can be replicated.",
        "주어절 Whether the claim is credible와 on 뒤 목적어절 whether the observation can be replicated 모두 평서문 어순입니다. 각각의 whether가 포함된 덩어리를 한 번씩 사용합니다."
      ],
      [
        "Which sentence correctly arranges (B)?",
        "The revised estimate does not imply that the earlier measurements were worthless.",
        "The revised estimate does not that imply the earlier measurements were worthless.",
        "The revised estimate does imply not that were the earlier measurements worthless.",
        "The revised estimate does not imply that the earlier measurements worthless were.",
        "does not imply 뒤 that절은 주어+동사+보어입니다. 추정 수정이 이전 측정의 무가치를 함의하지 않는다는 문장이 됩니다."
      ]
    ]
  ]
]);
  append("toefl", "B", [
  [
    "reading-networks",
    "학술 독해·근거 추론",
    "read",
    "The discovery that many scientific papers are cited only a few times, while a small number attract thousands of citations, has encouraged the idea that attention follows a self-reinforcing process. Once a paper is visible, it is easier to discover and therefore more likely to be cited again. This mechanism can generate a highly unequal distribution even when the papers begin with relatively small differences in quality.\n\nHowever, an unequal citation distribution does not uniquely identify self-reinforcement. Papers may differ greatly in usefulness, the sizes of their research communities, or the number of years they have been available. A distribution observed at one moment bundles these influences together. To distinguish the proposed mechanism, researchers need information about how attention develops, not merely how much attention each paper eventually receives.\n\nOne approach examines papers that receive an unexpected publicity boost unrelated to their scientific content, comparing their subsequent citations with those of similar papers. If the boost creates a persistent advantage, it supports a causal role for visibility. The interpretation still depends on whether the comparison papers would otherwise have followed similar paths. The general lesson is that a mathematical model's ability to reproduce a pattern does not establish that its mechanism produced the pattern in the world.",
    [
      [
        "Which claim does the author most clearly reject?",
        "An unequal citation distribution is sufficient to establish self-reinforcement.",
        "Visibility can affect the probability that a paper is cited.",
        "Differences in usefulness may influence citation counts.",
        "Citation patterns can be studied using mathematical models.",
        "비슷한 분포를 여러 기제가 만들 수 있으므로 불평등한 최종 분포만으로 자기강화 원인을 식별할 수 없다는 핵심입니다."
      ],
      [
        "Why examine an unexpected publicity boost unrelated to content?",
        "It may help separate visibility's effect from differences in scientific usefulness.",
        "It guarantees that the paper has no scientific value.",
        "It removes every possible difference between the selected papers.",
        "It proves that citation counts measure quality precisely.",
        "내용과 무관한 노출 변화는 내용 유용성과 노출 효과를 분리하는 데 도움이 됩니다. 비교집단 유사성 가정이 남아 완전한 통제 보장은 아닙니다."
      ],
      [
        "What assumption is important for the proposed comparison?",
        "Without the publicity boost, the compared papers would have had similar citation trajectories.",
        "All papers belong to research communities of exactly the same size.",
        "Publicity can never change how readers interpret scientific content.",
        "A highly cited paper must have been published more recently.",
        "otherwise have followed similar paths라는 반사실적 비교 가정이 중요합니다. 동일한 인용 결과를 미리 가정하는 것은 아닙니다."
      ],
      [
        "What function does the first paragraph serve?",
        "It introduces a plausible mechanism and the pattern it could generate.",
        "It demonstrates that quality differences have been eliminated empirically.",
        "It reports the outcome of the publicity comparison.",
        "It argues that highly cited papers should be removed from datasets.",
        "첫 문단은 자기강화라는 기제와 가능한 분포를 소개하며, 뒤 문단들이 그 설명을 확정할 근거 조건을 검토합니다."
      ]
    ]
  ],
  [
    "reading-urban",
    "학술 독해·근거 추론",
    "read",
    "When nineteenth-century cities expanded their water networks, officials often described the new pipes as a universal public service. Connection maps, however, frequently record property boundaries rather than the people who could actually obtain water. A building connected to the network might contain several households whose landlord controlled access to the only tap. Charges could also discourage use even where a physical connection existed.\n\nThese distinctions complicate historical comparisons. A city with more connected buildings did not necessarily provide broader access than one with fewer connections but widely available public fountains. At the same time, counting fountains alone ignores whether they operated reliably or required long journeys. No single infrastructure count captures all dimensions of service.\n\nSome historians therefore combine engineering plans with household budgets, complaints, and maintenance records. A complaint is not a transparent measure of unmet need: people differ in their ability and willingness to address officials. Yet complaints can identify problems that plans cannot show, especially when repeated reports coincide with repair delays. The aim is not to replace maps with testimony but to understand the different filters through which each source presents urban life. Claims of universal provision should be evaluated in terms of practical access, rather than accepted solely because infrastructure appears on a plan.",
    [
      [
        "Which statement best expresses the author's central argument?",
        "Physical infrastructure and usable access must be distinguished using several kinds of evidence.",
        "Public fountains always provided better service than household pipes.",
        "Complaints give an unbiased census of people without water.",
        "Connection maps are useless for studying historical water systems.",
        "배관 연결과 실질 이용을 구별하고 자료별 한계를 보완해야 한다는 주장입니다. 한 자료를 절대시하거나 폐기하지 않습니다."
      ],
      [
        "What does the landlord example illustrate?",
        "A connected property can contain residents whose access is restricted.",
        "Landlords were legally prohibited from using public water.",
        "Every household in a connected building owned a separate tap.",
        "Charging for water always prevented the building from being connected.",
        "하나의 건물이 지도에 연결돼도 내부 가구들은 집주인의 통제를 받을 수 있어 property 지표와 사람의 이용 간 차이가 생깁니다."
      ],
      [
        "Why does the author qualify the use of complaints?",
        "The likelihood of a complaint depends on more than the severity of a water problem.",
        "Engineering plans usually reproduce every complaint verbatim.",
        "People without water were never able to contact officials.",
        "Complaints can reveal only the location of property boundaries.",
        "발언 능력·의향의 차이가 기록 여부를 걸러내므로 민원 수를 결핍의 투명한 척도로 사용할 수 없습니다."
      ],
      [
        "Which finding would most directly reveal a limit of counting public fountains?",
        "Many recorded fountains were out of service for extended periods.",
        "Some fountains appeared in both maps and maintenance logs.",
        "Several cities used different symbols for pipes on their maps.",
        "A household budget mentioned spending on food as well as water.",
        "시설이 있어도 장기간 작동하지 않았다면 수량과 실제 서비스가 다릅니다. 나머지는 접근성 결함의 직접 근거가 아닙니다."
      ]
    ]
  ],
  [
    "listen-language",
    "학술 강의·함축 추론",
    "listen",
    "Professor: You may hear that bilingual people perform better on tasks that require switching between rules. One explanation is that managing two languages exercises a more general control system. But comparing existing bilingual and monolingual groups cannot by itself identify what produced a difference. The groups may differ in education, migration history, or the situations in which they use language. Student: So would we solve that by randomly assigning adults to learn a new language? Professor: That would improve one part of the design, but it answers a narrower question. A short course for adults is not equivalent to using two languages from childhood. And if the comparison group receives no equally demanding activity, any benefit could come from learning something challenging rather than language specifically. A useful study must make its comparison explicit. Failure to find a general advantage in one design would also not imply that bilingualism has no personal or social benefits. Those are different outcomes.",
    [
      [
        "What does the professor suggest about randomly assigning adults to language learning?",
        "It can strengthen causal inference while leaving the scope of the conclusion limited.",
        "It perfectly reproduces childhood bilingual experience.",
        "It necessarily proves an advantage unique to language learning.",
        "It removes the need for a comparison group.",
        "무작위 배정은 인과 추론 한 측면을 개선하지만 성인 단기 학습 결과를 아동기 이중언어 생활에 그대로 일반화할 수 없습니다."
      ],
      [
        "Why should the comparison group have an equally demanding activity?",
        "To help distinguish language-specific effects from effects of challenging learning in general.",
        "To ensure that the comparison group also becomes bilingual.",
        "To prevent researchers from measuring rule switching.",
        "To make the two groups' migration histories identical.",
        "아무 활동 없는 집단과 비교하면 도전적 학습 일반의 효과일 수 있으므로 능동 대조 조건이 필요하다는 논리입니다."
      ],
      [
        "Why does the professor mention personal and social benefits?",
        "To prevent a conclusion about one cognitive outcome from being extended to all benefits.",
        "To suggest that those benefits have already been measured in the proposed experiment.",
        "To replace rule switching with a test of migration history.",
        "To claim that cognitive studies are impossible to interpret.",
        "인지 전환 과제 하나의 이점 부재가 개인·사회적 이점 전부 부재를 함의하지 않도록 결과 영역을 구별합니다."
      ]
    ]
  ],
  [
    "listen-conservation",
    "학술 강의·함축 추론",
    "listen",
    "Professor: Museums sometimes describe a restored painting as having been returned to its original state. That phrase hides a difficult choice. A painting has materials from its first production, but it also has changes made by the artist later, repairs by previous owners, and chemical alterations caused by age. Removing a later layer may expose an earlier image, but it can also destroy evidence of the object's history. Student: Then should conservators leave everything untouched? Professor: Not necessarily. A failing repair might threaten the survival of original paint. The question is which intervention is justified for a stated purpose, and what evidence it removes. Detailed documentation and reversible materials can preserve future options, although no intervention is perfectly reversible. Even choosing not to act has consequences, because deterioration continues. Conservation is therefore a reasoned decision under constraints, not a mechanical return to a single unambiguous past.",
    [
      [
        "What is the professor's objection to the phrase 'returned to its original state'?",
        "It conceals choices among several historically significant states of an object.",
        "It implies that conservators always destroy the oldest paint.",
        "It assumes that paintings never change chemically.",
        "It refers only to the financial value of a painting.",
        "초기 제작·작가 후기 수정·수리 등 의미 있는 여러 상태 중 무엇을 원본으로 삼을지 선택을 숨긴다는 지적입니다."
      ],
      [
        "Why does the professor mention a failing repair?",
        "To show why removing a later addition can sometimes be justified.",
        "To prove that all earlier restorations were unnecessary.",
        "To recommend removing every layer added by an owner.",
        "To establish that doing nothing always preserves original material.",
        "후대 수리층이 원래 안료를 위협할 경우 제거가 타당할 수 있다는 반례로, 모두 보존·모두 제거 양극단을 피합니다."
      ],
      [
        "What is implied about reversibility?",
        "It is a useful aim that cannot completely eliminate the consequences of an intervention.",
        "It guarantees that every historical layer can later be restored exactly.",
        "It makes documenting the treatment unnecessary.",
        "It applies only when conservators decide to do nothing.",
        "가역 재료로 미래 선택을 남기지만 어떤 개입도 완전히 가역적이지 않다고 했습니다. 문서화도 병행해야 합니다."
      ]
    ]
  ],
  [
    "words-infrastructure",
    "문맥 어휘 · 단어 완성 보조",
    "read",
    "The new transit line shortened journeys for existing users. Its effect on car use, however, was (A) ___ by the absence of information about passengers' previous travel habits. Without that information, the claim that every new rider represented a driver switching modes was (B) ___.\n\n선택형 보조 연습: Complete the Words의 철자 직접 입력 대신 문맥에 맞는 완성 단어를 선택합니다.",
    [
      [
        "Which word best completes (A)?",
        "obscured",
        "compelled",
        "replenished",
        "endorsed",
        "이전 이동 수단 정보가 없어 자동차 이용 효과가 불분명하게 가려졌다는 뜻의 obscured가 맞습니다. 실제 효과가 없었다거나 강제됐다는 뜻은 아닙니다."
      ],
      [
        "Which word best completes (B)?",
        "unwarranted",
        "unavoidable",
        "impartial",
        "incidental",
        "신규 승객 전원을 자동차 전환자로 보려면 이전 습관 자료가 필요한데 없으므로 unwarranted 근거가 부족한 주장입니다."
      ]
    ]
  ],
  [
    "words-adaptation",
    "문맥 어휘 · 단어 완성 보조",
    "read",
    "Some coastal plants tolerate salt by storing it in older leaves, which are later shed. This strategy does not eliminate the cost of exposure; it (A) ___ that cost to tissues that can be replaced. The resulting tolerance is therefore (B) ___ on a continuing supply of water and energy for new growth.\n\n선택형 보조 연습: Complete the Words의 철자 직접 입력 대신 문맥에 맞는 완성 단어를 선택합니다.",
    [
      [
        "Which verb best completes (A)?",
        "redistributes",
        "reverses",
        "disproves",
        "anticipates",
        "비용이 제거되는 게 아니라 교체 가능한 잎 조직으로 분배 위치가 바뀐다는 redistributes입니다."
      ],
      [
        "Which word best completes (B)?",
        "contingent",
        "indifferent",
        "identical",
        "extraneous",
        "be contingent on은 ~에 달려 있다입니다. 새 잎을 만들 물·에너지 공급이라는 조건에 내염성이 의존합니다."
      ]
    ]
  ],
  [
    "sentence-causation",
    "문장 구성 · 배열 판단 보조",
    "read",
    "Build a Sentence 선택형 보조 연습: 각 줄에 주어진 덩어리를 한 번씩 사용한 문장을 고르세요.\n(A) the results / what / is / not clear / caused\n(B) would have reached / had the researchers / checked the coding / a different conclusion / they",
    [
      [
        "Which arrangement correctly forms (A)?",
        "What caused the results is not clear.",
        "What the results caused not clear is.",
        "What caused is the results not clear.",
        "The results is not clear what caused.",
        "What caused the results가 주어절이며 is not clear가 서술부입니다. what이 caused의 주어라 추가 도치를 하지 않습니다."
      ],
      [
        "Which arrangement correctly forms the past counterfactual in (B)?",
        "Had the researchers checked the coding, they would have reached a different conclusion.",
        "Had checked the researchers the coding, they would have reached a different conclusion.",
        "Had the researchers checked the coding, would have reached they a different conclusion.",
        "Had the researchers the coding checked, they would have reached a different conclusion.",
        "If the researchers had checked에서 if를 생략하면 Had the researchers checked로 도치합니다. 주절은 they would have reached입니다."
      ]
    ]
  ],
  [
    "sentence-comparison",
    "문장 구성 · 배열 판단 보조",
    "read",
    "Build a Sentence 선택형 보조 연습: 주어진 덩어리를 모두 한 번씩 사용하세요.\n(A) differs from / in how / the second model / it treats uncertainty / the first\n(B) is supported / does not mean / the conclusion / that / every assumption / is correct",
    [
      [
        "Which arrangement correctly forms (A)?",
        "The second model differs from the first in how it treats uncertainty.",
        "The second model differs in the first from how it treats uncertainty.",
        "The second model differs from the first in how does it treats uncertainty.",
        "The second model in how it treats uncertainty differs the first from.",
        "differ from + 비교대상, in + 차이가 있는 측면 구조이며 how절은 평서문 어순입니다."
      ],
      [
        "Which arrangement correctly forms (B)?",
        "That the conclusion is supported does not mean every assumption is correct.",
        "That the conclusion does not mean is supported every assumption is correct.",
        "The conclusion that is supported does not mean is correct every assumption.",
        "That is supported the conclusion does not mean every assumption is correct.",
        "That the conclusion is supported라는 명사절이 주어이고 does not mean 뒤에 every assumption is correct라는 절이 옵니다. 결과 지지와 모든 가정의 참을 구별하는 문장입니다."
      ]
    ]
  ]
]);
  const taskSets = {
  "A": [
    [
      "email-equipment",
      "이메일 쓰기",
      "write",
      "연습 목표: 7분 안에 90~130단어의 이메일을 쓰세요. 세 요청을 모두 처리하고, 허가받지 않은 사용을 약속하지 마세요.",
      "To: Laboratory coordinator\nYou booked a vibration test for Friday at 2 p.m. The updated equipment log says the sensor needs calibration. Your report is due Monday, but you can use Saturday morning if supervised access is available.\nWrite an email that (1) explains the conflict, (2) asks whether Friday's test can proceed or a supervised Saturday slot can be arranged, and (3) proposes what you can prepare while waiting. Do not assume the calibration has already been completed.",
      "Dear Laboratory Coordinator, I booked the vibration test for two on Friday, but the updated log indicates that the sensor requires calibration. Could you confirm whether it will be ready before my session? My report is due Monday, so I would appreciate a supervised slot on Saturday morning if Friday is no longer possible. Please let me know whether that alternative requires a separate access request. While waiting for confirmation, I can prepare the sample labels and analysis template without operating the equipment. I would be grateful for your advice on the safest workable schedule. Best regards, Mina",
      [
        "과제 충족: 0=갈등·대안·대기 중 준비 중 2개 이상 누락 / 1=한 요구 누락 / 2=세 요구를 모두 구체적으로 처리했다.",
        "정보 정확도: 0=교정 완료나 무감독 접근을 단정 / 1=조건을 일부 모호하게 표현 / 2=미확정 교정·감독 조건·월요일 마감을 정확히 구별했다.",
        "수신자·구성: 0=수신자에게 요청이 불명확 / 1=예의는 있으나 요청 순서가 혼란 / 2=정중한 도입·실행 가능한 질문·마무리가 이어진다.",
        "언어: 0=오류가 핵심 의미를 막음 / 1=반복·오류가 있으나 이해 가능 / 2=조건문과 요청 표현을 정확히 사용하며 90~130단어 목표를 지켰다."
      ]
    ],
    [
      "email-access",
      "이메일 쓰기",
      "write",
      "연습 목표: 7분 안에 90~130단어의 이메일을 쓰세요. 같은 자료를 계속 이용해야 하는 이유와 가능한 대안을 연결하세요.",
      "To: Archive services\nYour group reserved a manuscript-reading room for Tuesday. A notice now says the room will close for urgent repairs, but digital copies of some documents remain available. Your presentation is on Thursday.\nWrite an email that (1) identifies your reservation and the problem, (2) asks whether the three manuscripts on your list have digital copies and when physical access may resume, and (3) proposes a limited alternative if not all three are available. Do not claim that scans already exist.",
      "Dear Archive Services, Our group reserved the manuscript room for Tuesday, and we have now seen the repair notice. We need three manuscripts for a presentation on Thursday. Could you check whether digital copies are available for the documents on our attached list and advise when physical access may resume? If only some have been scanned, we could begin with those and narrow our presentation to a comparison they support. We would identify the missing material as a limitation rather than imply that we examined it. Please let us know whether another supervised viewing arrangement is possible. Thank you, Joon",
      [
        "과제 충족: 0=예약 문제·스캔 문의·대안 중 2개 이상 누락 / 1=한 요구 미흡 / 2=세 요구와 물리 접근 재개 문의를 모두 처리했다.",
        "근거·정확도: 0=없는 스캔이나 열람을 사실로 단정 / 1=범위 제한이 모호 / 2=확인된 자료만 쓰고 누락 자료의 한계를 알리는 대안을 제시했다.",
        "관계·구성: 0=수신자가 답할 질문을 파악하기 어려움 / 1=질문 나열만 있음 / 2=예약·마감·질문·현실적 대안을 정중하게 연결했다.",
        "언어: 0=시제·구조 오류가 뜻을 막음 / 1=뜻은 통하지만 표현이 반복됨 / 2=명확하고 정확한 이메일로 90~130단어 목표를 지켰다."
      ]
    ],
    [
      "discussion-open",
      "학술 토론",
      "write",
      "연습 목표: 10분 안에 110~150단어로 토론에 기여하세요. 한 학생의 주장에 직접 반응하고, 판단에 필요한 기준을 발전시키세요.",
      "Professor: Should a university require researchers to publish the data behind every study?\nLena: Public data let other researchers check the analysis, so publication should always be required.\nOmar: Participants may be identifiable even after names are removed. Privacy should come first.\nContribute your own position. Explain a practical policy and one limitation; simply repeating both students will not count as a developed contribution.",
      "I agree with Lena that access to data can make research more accountable, but an unconditional publication rule would overlook Omar's concern. Removing names does not necessarily prevent identification when a dataset includes unusual combinations of details. I would require researchers to submit a sharing plan before collecting data. Low-risk datasets could be public, while sensitive records could be accessed through a supervised system with a clear research purpose. Authors should also publish their code and a description of exclusions so that restricted access does not become an excuse for avoiding scrutiny. This policy has costs: reviewing access requests requires staff and can slow replication. The university should therefore fund that process and report how long requests take, rather than promise openness that exists only on paper.",
      [
        "토론 참여·독자적 기여: 0=입장 없이 학생 주장만 요약 / 1=자기 입장은 있으나 응답이 얕음 / 2=기존 주장에 응답하며 공유 계획·감독 접근이라는 자신의 정책안을 발전시켰다.",
        "근거: 0=선언만 있음 / 1=이유는 있으나 정책과 연결 약함 / 2=재식별 위험과 검증 가능성을 정책 조건에 연결했다.",
        "한계·구성: 0=현실 제약 무시 / 1=비용을 언급만 함 / 2=인력·지연 제약과 운영 지원을 일관된 논지로 다뤘다.",
        "언어: 0=의미 전달을 방해하는 오류 다수 / 1=대체로 이해 가능 / 2=정확하고 다양한 구조로 110~150단어 목표를 지켰다."
      ]
    ],
    [
      "discussion-transit",
      "학술 토론",
      "write",
      "연습 목표: 10분 안에 110~150단어로 답하세요. 기존 주장 하나에 응답하고, 정책 효과를 판단할 구체적 기준을 제시하세요.",
      "Professor: Should the university make campus buses free for everyone?\nNoah: Free buses would reduce car use because students would no longer pay a fare.\nAya: The money should improve frequency instead; an infrequent free bus is still inconvenient.\nState your position and explain what evidence would help choose between these uses of funding. Acknowledge a condition under which your preferred policy might be less effective.",
      "Aya identifies an important constraint: a service that arrives too rarely may remain unattractive even at no charge. I would first improve frequency on routes where students report missing classes or relying on cars because of long waits. However, that preference should be tested rather than assumed to fit every route. A short trial could compare increased frequency with a fare reduction on similar routes, measuring not only passenger numbers but also riders' previous travel modes. More passengers would not necessarily mean fewer cars if most had previously walked. If surveys show that fares are the main obstacle for low-income students, targeted passes may offer a better response. The university should publish both access and traffic outcomes so that a convenient service is not mistaken automatically for a successful emissions policy.",
      [
        "토론 참여: 0=입장·응답 없음 / 1=입장만 제시 / 2=운행 빈도 주장을 받아 자신의 우선순위와 조건을 발전시켰다.",
        "평가 근거: 0=승객 증가를 곧 자동차 감소로 단정 / 1=자료 필요만 언급 / 2=이전 교통수단·접근성·교통량처럼 구별되는 지표를 제시했다.",
        "조건·구성: 0=선호 정책을 무조건 주장 / 1=반론을 나열 / 2=요금 장벽이 큰 집단에서는 대안이 나을 조건을 논리적으로 설명했다.",
        "언어: 0=오류로 주장을 이해하기 어려움 / 1=뜻은 분명하나 연결·어휘가 제한적 / 2=정확하고 응집력 있게 110~150단어 목표를 지켰다."
      ]
    ],
    [
      "interview-learning",
      "인터뷰 응답",
      "speak",
      "연습 목표: 준비 메모 없이 45초 동안 답하세요. 선호·구체적 경험·조건을 연결해 말하세요.",
      "Interviewer: Some students prefer immediate feedback on every mistake, while others want time to evaluate their own work first. Which approach helps you learn more effectively, and why? Describe an example and explain when the other approach might be useful.",
      "I usually want a brief chance to evaluate my own work before receiving feedback. In a statistics assignment, comparing my result with the question helped me notice that I had used the wrong denominator. Because I found the problem myself, I remembered to check it next time. However, independent checking has limits. When I am learning a new laboratory procedure, an instructor should correct a safety mistake immediately. So my preference depends on the consequences of continuing with an error: self-evaluation is useful when a short delay is safe, but immediate guidance matters when it is not.",
      [
        "직접 응답: 0=선호를 답하지 않음 / 1=선호만 있고 이유가 약함 / 2=선호와 학습 이유를 첫 부분에 명확히 말했다.",
        "전개: 0=구체적 사례 없음 / 1=사례는 있으나 이유와 연결 약함 / 2=자기 점검 사례와 즉시 교정이 필요한 조건을 구별했다.",
        "전달: 0=중단·불명료로 이해 어려움 / 1=몇 차례 멈추나 요지 전달 / 2=의미 단위 강세와 자연스러운 속도로 45초 목표에 맞춰 전달했다.",
        "언어: 0=오류가 뜻을 바꿈 / 1=기본 표현으로 대체로 전달 / 2=비교·조건을 정확한 문법과 구체적 어휘로 표현했다."
      ]
    ],
    [
      "interview-team",
      "인터뷰 응답",
      "speak",
      "연습 목표: 준비 메모 없이 45초 동안 답하세요. 개인 경험이 없다면 가능한 사례임을 밝히세요.",
      "Interviewer: Your project team has enough time to improve only one section before a deadline. How would you decide what to revise? Explain a concrete example and how you would handle disagreement.",
      "I would compare the likely effect of each revision on the project's main claim. Suppose our report has an attractive introduction but an unclear explanation of how participants were selected. I would prioritize the methods section because readers need it to judge the conclusion. To handle disagreement, I would ask each teammate to identify one specific misunderstanding their preferred revision would prevent. That makes the discussion less personal. If two changes seem equally useful, I would choose the one we can finish and check reliably before the deadline. A rushed improvement that introduces new errors would not help us.",
      [
        "과제: 0=수정 기준·사례·이견 처리 중 2개 누락 / 1=한 요구 미흡 / 2=세 요구를 모두 직접 다뤘다.",
        "근거: 0=취향만 주장 / 1=기준과 예시의 연결이 약함 / 2=핵심 주장·오해 방지·완료 가능성을 구체적 선택에 적용했다.",
        "유창성: 0=단편 발화로 연결 어려움 / 1=멈춤은 있어도 추적 가능 / 2=45초 목표에서 사례와 판단을 자연스럽게 이어 말했다.",
        "정확도: 0=문법·발음 오류가 뜻을 막음 / 1=일부 오류에도 전달 가능 / 2=조건과 가상 사례를 정확하게 표시하고 명료하게 발음했다."
      ]
    ],
    [
      "repeat-condition",
      "따라 말하기",
      "speak",
      "음성을 한 번 듣고 그대로 따라 말하세요. 연습에서는 녹음 후 원문과 비교해 누락·강세를 점검하세요.",
      "상황: 연구 지원실에서 자료 이용 조건을 안내합니다.",
      "Although the summary tables are publicly available, access to individual responses requires separate approval from the research committee.",
      [
        "정확성: 0=핵심 절 또는 부정·조건 누락 / 1=일부 어휘 누락 / 2=원문의 단어와 어순을 정확히 재현했다.",
        "이해 가능성: 0=핵심 단어 식별 어려움 / 1=부분적으로 불분명 / 2=summary tables, individual responses, separate approval을 명료하게 발음했다.",
        "리듬: 0=단어별 끊김으로 관계 불명확 / 1=대체로 의미 단위 유지 / 2=Although 절과 주절을 자연스러운 강세·억양으로 구별했다."
      ],
      "Although the summary tables are publicly available, access to individual responses requires separate approval from the research committee."
    ],
    [
      "repeat-contrast",
      "따라 말하기",
      "speak",
      "음성을 한 번 듣고 그대로 따라 말하세요. 발음을 흉내 내는 데 그치지 말고 대조와 부정을 보존하세요.",
      "상황: 실험 담당자가 장비 검사 결과를 설명합니다.",
      "The inspection confirmed that the instrument was operating consistently, but it did not establish that the measurements were accurate.",
      [
        "단어 보존: 0=not 또는 핵심 절 누락 / 1=기능어 일부 누락 / 2=전체 어휘와 순서를 유지했다.",
        "발음: 0=핵심어 식별 어려움 / 1=몇 단어 불분명 / 2=consistently와 accurate를 구별해 명료하게 발음했다.",
        "운율: 0=대조가 드러나지 않음 / 1=구절은 구별되나 끊김 많음 / 2=but와 did not의 대조·부정을 자연스럽게 강조했다."
      ],
      "The inspection confirmed that the instrument was operating consistently, but it did not establish that the measurements were accurate."
    ]
  ],
  "B": [
    [
      "email-poster",
      "이메일 쓰기",
      "write",
      "연습 목표: 7분 안에 90~130단어로 이메일을 쓰세요. 확인되지 않은 결과를 단정하지 말고 세 요구를 처리하세요.",
      "To: Student research conference organizer\nYour poster was accepted, but the acceptance email names a morning session while the online program names an afternoon session. You have a compulsory class from 1 to 3 p.m. Your supervisor can attend only in the morning.\nWrite an email that (1) explains the conflicting information, (2) asks which session is correct and whether a morning slot is possible, and (3) offers a workable alternative if a change cannot be made. Do not assume the organizer has made an error.",
      "Dear Conference Organizer, Thank you for accepting my poster. The acceptance email lists a morning session, while the online program places it in the afternoon. Could you confirm which schedule is current? I have a compulsory class from one to three, and my supervisor can attend only in the morning. If possible, I would appreciate a morning slot. If the afternoon assignment cannot be changed, please let me know whether a coauthor may present while I am in class. I can send the coauthor's details and make sure we prepare the presentation together. Thank you for helping us plan. Best regards, Mina",
      [
        "과제 충족: 0=불일치·시간 문의·대안 중 2개 누락 / 1=한 요구 미흡 / 2=세 요구와 오전 변경 가능 여부를 모두 처리했다.",
        "정확성: 0=오류 책임이나 변경 승인을 단정 / 1=미확정 사항 표현이 모호 / 2=현재 일정 확인과 변경 요청을 구별했다.",
        "수신자·구성: 0=불명확하거나 공격적 요청 / 1=예의는 있으나 상대가 취할 행동 불명확 / 2=정중하고 답하기 쉬운 질문·대안을 제시했다.",
        "언어: 0=오류로 뜻 파악 어려움 / 1=일부 오류에도 요지 분명 / 2=요청·조건을 명확히 쓰고 90~130단어 목표를 지켰다."
      ]
    ],
    [
      "email-fieldwork",
      "이메일 쓰기",
      "write",
      "연습 목표: 7분 안에 90~130단어의 이메일을 쓰세요. 제한을 인정하면서 실현 가능한 계획을 제시하세요.",
      "To: Field-course instructor\nA storm warning may affect Saturday's coastal survey. The course instructions say students must not enter the shore during an active warning. Your group still needs observations for a report due Wednesday.\nWrite an email that (1) asks how the warning affects the planned visit, (2) proposes a safe alternative source of observations and asks permission to use it, and (3) explains how you would identify the alternative data's limits. Do not propose entering the shore during a warning.",
      "Dear Professor Lee, We have seen the storm warning for Saturday and understand that shore access is prohibited while it remains active. Could you confirm whether the coastal survey will be postponed? Our report is due Wednesday, so may we use the course's archived observations if a replacement visit cannot be arranged? We would clearly state when those records were collected and avoid presenting them as observations of current conditions. We could also compare their sampling method with our planned procedure and explain any limitations. Please advise whether this approach would meet the assignment's aims or whether you prefer another safe alternative. Best regards, Joon",
      [
        "과제: 0=일정 문의·대안·한계 중 2개 누락 / 1=한 요구 미흡 / 2=일정 확인과 대체 자료 허가 요청·한계 설명을 모두 처리했다.",
        "상황 정확도: 0=경보 중 해안 진입을 제안 / 1=안전 규정이나 자료 시점 구별이 모호 / 2=경보 제한을 인정하고 보관 자료를 현재 관찰과 구별했다.",
        "구성·톤: 0=요구만 하거나 혼란스러움 / 1=대체로 정중 / 2=마감과 교육 목표를 연결해 실행 가능한 답변을 요청했다.",
        "언어: 0=뜻을 막는 오류 다수 / 1=일부 반복·오류 / 2=조건·시점을 정확히 표현하고 90~130단어 목표를 지켰다."
      ]
    ],
    [
      "discussion-rankings",
      "학술 토론",
      "write",
      "연습 목표: 10분 안에 110~150단어로 토론 글을 쓰세요. 한 학생에게 응답하고 새로운 근거나 대안을 발전시키세요.",
      "Professor: Should universities publish a single overall ranking of their departments?\nSara: A simple ranking helps applicants compare choices quickly.\nBen: Departments have different aims, so one number hides important differences.\nExplain your position, propose a useful approach for applicants, and discuss a practical limitation of it.",
      "Ben is right that a department's value depends partly on what an applicant wants to study. A single rank can make a research-intensive department look universally preferable even when another offers more supervised practice. I would publish a small set of clearly defined measures, including class access, completion rates, and opportunities relevant to each field. Applicants could then compare departments against their own priorities. Sara's concern about simplicity still matters, however. A large dashboard can overwhelm readers and create an illusion that everything important is measurable. The university should therefore provide short explanations and examples of how different students might use the information. It should also disclose missing data rather than replace them with a convenient average. Comparisons would remain imperfect, but their assumptions would be easier to inspect.",
      [
        "토론 기여: 0=학생 주장 반복만 있음 / 1=응답 또는 자기 대안 중 하나 약함 / 2=비교 목적 차이를 반영한 지표·설명 방안을 발전시켰다.",
        "근거: 0=선언뿐 / 1=이유는 있으나 예시와 단절 / 2=연구·실습 목표와 지표 선택이 왜 연결되는지 설명했다.",
        "제약·구성: 0=지표가 모든 것을 해결한다고 단정 / 1=정보 과다를 언급만 함 / 2=과다 정보·누락 자료 한계와 대응을 논리적으로 연결했다.",
        "언어: 0=주장 파악 어려움 / 1=대체로 전달 가능 / 2=명확하고 다양한 구조로 110~150단어 목표를 지켰다."
      ]
    ],
    [
      "discussion-food",
      "학술 토론",
      "write",
      "연습 목표: 10분 안에 110~150단어로 답하세요. 다른 참가자의 주장에 응답하고, 효과를 판단할 기준과 한계를 제시하세요.",
      "Professor: Should the university replace disposable food containers with reusable ones?\nJin: Reuse will automatically reduce environmental damage because fewer containers are thrown away.\nMaya: Washing and transporting containers also consume resources, so reuse may not help.\nOffer a reasoned policy and explain what the university should measure before expanding it.",
      "I support a limited reusable-container trial, but Jin's conclusion should depend on how the system actually operates. A durable container that is lost after one use may require more resources than a lighter disposable one. Maya's point about washing therefore belongs in the evaluation, along with transport distance, return rates, and the number of times each container is reused. I would begin at one dining hall where collection and washing can occur nearby, and provide convenient return points rather than rely only on reminders. The trial should compare resource use per meal, not merely the amount of rubbish leaving the hall. Even a favorable result there would not establish that the same system works at remote campus sites. Expansion should follow evidence about those different conditions.",
      [
        "입장·응답: 0=입장 없이 양쪽 요약 / 1=지지하나 조건과 연결 약함 / 2=자동 효과 주장에 응답하며 제한적 시험을 제안했다.",
        "근거: 0=쓰레기량만으로 효과 단정 / 1=대체 지표 나열만 함 / 2=세척·회수·재사용 횟수를 식사당 자원 사용과 연결했다.",
        "범위·구성: 0=한 장소 결과를 전 캠퍼스에 일반화 / 1=지역 차이 언급만 함 / 2=가까운 시설과 외곽 시설의 조건을 구별했다.",
        "언어: 0=의미를 막는 오류 / 1=뜻은 통하나 연결·어휘 제한 / 2=정확하고 일관되게 110~150단어 목표를 지켰다."
      ]
    ],
    [
      "interview-change",
      "인터뷰 응답",
      "speak",
      "연습 목표: 준비 메모 없이 45초 동안 답하세요. 선택·근거·판단 수정 조건을 연결하세요.",
      "Interviewer: When a familiar method stops producing good results, do you prefer to modify it gradually or try a different approach immediately? Explain an example and what would make you change your initial choice.",
      "I usually begin with a small change so that I can understand what made the difference. For example, when our study group kept running out of time, we first sent questions before the meeting instead of replacing the whole format. That reduced repetition and gave us more time for difficult topics. But I would not keep adjusting indefinitely. If several clear changes failed, or if the deadline made another trial too costly, I would try a different approach. The useful principle is to learn from each attempt while keeping track of how much time remains.",
      [
        "응답: 0=선택 없음 / 1=선택과 이유 중 하나 약함 / 2=선호와 판단 이유를 직접 밝혔다.",
        "전개: 0=사례·수정 조건 없음 / 1=둘 중 하나만 구체적 / 2=작은 변경의 사례와 방법을 바꿀 조건을 연결했다.",
        "전달: 0=잦은 중단으로 이해 어려움 / 1=핵심은 따라갈 수 있음 / 2=45초 목표에 맞춰 자연스러운 속도와 의미 단위로 말했다.",
        "언어: 0=오류로 요지 왜곡 / 1=대체로 이해 가능 / 2=시간·조건 표현과 구체적 어휘를 정확히 사용했다."
      ]
    ],
    [
      "interview-community",
      "인터뷰 응답",
      "speak",
      "연습 목표: 준비 메모 없이 45초 동안 답하세요. 제안의 이익과 실행 조건을 사례에 적용하세요.",
      "Interviewer: A university wants students from different subjects to work together more often. What activity would you recommend, and why? Explain one possible difficulty and how you would address it.",
      "I would recommend a short project that solves a concrete campus problem, such as improving signs in a confusing building. Design students could test visual clarity, language students could review wording, and others could collect feedback from visitors. A shared problem gives everyone a reason to explain their ideas to people outside their subject. One difficulty is that some contributions may be less visible than others. I would ask the team to agree on responsibilities and keep a brief decision log, so that collecting evidence is recognized alongside producing the final design. That would make collaboration more balanced.",
      [
        "과제: 0=활동·이유·문제 대응 중 2개 누락 / 1=한 요구 미흡 / 2=네 요소를 모두 직접 처리했다.",
        "구체성: 0=추상적 협력 구호만 있음 / 1=활동은 구체적이나 역할·문제 연결 약함 / 2=전공별 역할과 기여 가시성 문제를 활동에 적용했다.",
        "유창성: 0=단편어 나열 / 1=멈춤에도 내용 추적 가능 / 2=45초 목표에서 예시·문제·대안을 명료하게 이어 말했다.",
        "정확도: 0=발음·문법이 의미를 막음 / 1=오류는 있어도 요지 전달 / 2=주제에 맞는 어휘와 문장 구조로 명료하게 말했다."
      ]
    ],
    [
      "repeat-exception",
      "따라 말하기",
      "speak",
      "음성을 한 번 듣고 그대로 따라 말하세요. unless 조건과 문장 끝까지의 의미를 유지하세요.",
      "상황: 현장 수업 담당자가 참가 조건을 알립니다.",
      "Unless the weather warning is lifted before departure, the field trip will be postponed rather than moved to a different coastal site.",
      [
        "정확성: 0=Unless 또는 핵심 결과 누락 / 1=일부 단어 누락 / 2=조건·결과·대조를 원문 어순대로 모두 보존했다.",
        "발음: 0=핵심어 구별 어려움 / 1=몇 단어 불명료 / 2=lifted, departure, postponed, coastal을 분명하게 발음했다.",
        "리듬: 0=문장 구조를 알기 어려움 / 1=부분적으로 의미 단위 유지 / 2=조건절·주절·rather than 구절을 자연스럽게 이어 말했다."
      ],
      "Unless the weather warning is lifted before departure, the field trip will be postponed rather than moved to a different coastal site."
    ],
    [
      "repeat-evidence",
      "따라 말하기",
      "speak",
      "음성을 한 번 듣고 그대로 따라 말하세요. 문장이 주장하는 범위를 바꾸는 단어를 빠뜨리지 마세요.",
      "상황: 연구자가 비교 결과의 해석을 설명합니다.",
      "A difference between the groups may justify further investigation, but it does not by itself identify the process responsible for that difference.",
      [
        "보존: 0=may 또는 does not 누락으로 뜻 변화 / 1=일부 어휘 누락 / 2=양태·부정·제한 표현을 모두 정확히 재현했다.",
        "명료도: 0=핵심어 청취 어려움 / 1=간헐적으로 불분명 / 2=investigation, identify, responsible을 명료하게 발음했다.",
        "운율: 0=끊김으로 의미 관계 상실 / 1=대체로 이어짐 / 2=but와 by itself를 자연스럽게 강조해 범위 제한을 전달했다."
      ],
      "A difference between the groups may justify further investigation, but it does not by itself identify the process responsible for that difference."
    ]
  ]
};
  const tier = window.MALSSI_COURSES.find(c => c.id === 'toefl').levels[5];
  for (const [paper, tasks] of Object.entries(taskSets)) {
    for (const [code, skill, kind, prompt, context, model, criteria, audio] of tasks) {
      const setId = `exam-toefl-6-adv-${paper.toLowerCase()}-${code}`;
      tier.items.push({id:setId+'-1',setId,skill,advancedPaper:paper,kind,prompt,context,model,criteria,
        ...(audio ? {audio} : {}),
        explain:'독자 제작 심화 연습입니다. 시간·분량은 이 연습의 목표이며 공식 배점이나 환산 점수를 뜻하지 않습니다. 각 기준의 0·1·2점 설명으로 스스로 점검하고 약한 기준을 다시 연습하세요. 모범 응답과 다른 표현도 과제와 근거를 충족하면 타당합니다.'});
    }
  }
})();



/* Original parallel exam practice: stable IDs, independent contexts for transfer. */
(() => {
  'use strict';
  const addSets=(courseId,levelIndex,sets)=>{
    const tier=window.MALSSI_COURSES.find(c=>c.id===courseId).levels[levelIndex];
    for(const [code,skill,mode,source,questions] of sets) {
      const setId=`exam-${courseId}-${levelIndex+1}-${code}`;
      for(const [index,row] of questions.entries()) tier.items.push({id:`${setId}-${index+1}`,skill,setId,
        prompt:row[0],options:row.slice(1,5),explain:row[5],
        ...(mode==='listen'?{kind:'listen',audio:source}:{kind:'choice',context:source})});
    }
  };
  addSets('toeic',0,[
    ['g1','문법·어법','read','Front Desk Note: Our office (A) ___ at nine each morning. Visitors must (B) ___ in at the reception desk.',[
      ['(A)에 들어갈 말은?','opens','open','opening','to open','주어 Our office가 단수이고 반복되는 현재의 일정이므로 opens입니다.'],
      ['(B)에 들어갈 말은?','sign','signs','signed','signing','조동사 must 뒤에는 동사 원형 sign이 옵니다. sign in은 방문 기록을 남기다입니다.']]],
    ['g2','문법·어법','read','Kitchen Notice: There (A) ___ two clean mugs beside the kettle. Please put used cups (B) ___ the tray, not in the sink.',[
      ['(A)에 들어갈 말은?','are','is','be','being','뒤의 two clean mugs가 복수이므로 There are를 씁니다.'],
      ['(B)에 들어갈 말은?','on','at','between','through','쟁반 표면 위에 올려놓으므로 on the tray입니다. 쟁반 사이·통과가 아닙니다.']]],
    ['r1','독해 세부 정보','read','Parcel Room\nOpen 10:00–16:00, Monday to Friday. Bring your staff card to collect a parcel. Large packages are stored on the bottom shelf. The room is closed on weekends.',[
      ['토요일에 소포를 찾으려는 직원에게 맞는 안내는?','평일에 다시 와야 한다','오후 4시 이후에 와야 한다','카드 없이 찾을 수 있다','큰 소포만 찾을 수 있다','주말에는 닫습니다. 평일 운영시간 안에 신분 확인 카드를 가지고 와야 합니다.'],
      ['큰 소포는 어디에 보관되나요?','맨 아래 선반','접수 책상 위','문 밖','직원 사물함','Large packages와 bottom shelf를 연결합니다. 보관 위치와 수령 절차를 혼동하지 마세요.']]],
    ['r2','독해 세부 정보','read','Safety Walk\nMeet beside the east gate at 8:40 on Wednesday. Wear closed shoes. A yellow vest will be provided at the gate. The walk ends at 9:10.',[
      ['참가자가 직접 준비해야 하는 것은?','발을 덮는 신발','노란 조끼','점심 도시락','출입 열쇠','신발은 Wear라는 준비 지시이고 조끼는 현장에서 제공됩니다.'],
      ['안전 점검을 시작하기 위해 모일 곳은?','동쪽 출입문 옆','서쪽 주차장','직원 식당','회의실 안','Meet beside the east gate가 장소를 직접 지정합니다. 끝나는 시각은 장소 정보가 아닙니다.']]],
    ['i1','독해 추론','read','To: Reception\nI will be away from my desk until lunch. A courier is bringing a small box for me this morning. Please keep it at reception. I will collect it when I return. —Lina',[
      ['Lina가 요청을 보낸 주된 이유는?','배달원이 올 때 자리에 없어서','상자를 반품하려고','접수처를 폐쇄하려고','점심 배달을 주문하려고','오전에는 자리 비움과 배달 예정이 겹칩니다. 대신 받아 보관해 달라는 목적입니다.'],
      ['Lina에 대해 가장 타당하게 추론할 수 있는 것은?','돌아온 뒤 접수처에 들를 것이다','배달원과 점심을 먹을 것이다','오늘은 전혀 사무실에 오지 않는다','상자를 다른 지점으로 보낼 것이다','접수처에서 본인이 collect하겠다고 했으므로 돌아와서 들를 가능성이 직접 뒷받침됩니다.']]],
    ['i2','독해 추론','read','Please leave the meeting-room door open after the painting team finishes today. The smell is still strong. Tomorrow morning, close the door before the customer visit begins.',[
      ['오늘 문을 열어 두려는 이유는?','페인트 냄새를 줄이려고','고객을 지금 맞으려고','문이 고장 나서','회의실 물품을 버리려고','페인트 작업과 강한 냄새가 근거입니다. 환기를 위한 요청으로 읽을 수 있습니다.'],
      ['회의실에 대해 가장 타당한 추론은?','내일 고객 방문 때 사용할 예정이다','오늘부터 영구 폐쇄된다','내일 다시 페인트칠한다','문을 계속 열어 둘 계획이다','고객 방문 전에 문을 닫으라는 지시로 내일 방문과 관련해 방을 사용할 예정임을 추론합니다. 작업 재실시 정보는 없습니다.']]],
    ['l1','청해 맥락 이해','listen','Woman: Shall I put these folders on your desk? Man: Please put them in the blue cabinet. I need space on the desk for a delivery. Woman: The cabinet next to the printer? Man: Yes, the top drawer.',[
      ['서류를 둘 최종 위치는?','파란 캐비닛의 맨 위 서랍','남자의 책상 위','프린터 아래','배달 상자 안','처음 책상 제안은 수정됩니다. 최종 지시는 파란 캐비닛 top drawer입니다.'],
      ['책상 위를 비우려는 이유는?','배달 물품을 놓을 공간이 필요해서','프린터를 수리하려고','서류를 파쇄하려고','손님이 거기서 식사해서','space on the desk for a delivery라는 이유를 듣습니다. 다른 물건 위치와 이유를 분리합니다.']]],
    ['l2','청해 맥락 이해','listen','Man: Is the staff bus leaving at five? Woman: Today it leaves at five fifteen. Road work is slowing the bus down. Please wait inside the lobby until the driver calls us.',[
      ['오늘 버스 출발 예정 시각은?','5시 15분','5시','4시 45분','5시 50분','질문의 5시가 아니라 Today it leaves at five fifteen이라는 수정 정보가 정답입니다.'],
      ['직원들은 어디서 기다려야 하나요?','로비 안','도로 옆','버스 안','주차장 입구','inside the lobby until the driver calls라는 대기 지시를 확인합니다.']]]
  ]);
  addSets('toeic',1,[
    ['g1','문법·어법','read','Workshop Email: We have (A) ___ the start time to 10:30. Please arrive early (B) ___ we can check your registration before the session.',[
      ['(A)에 들어갈 말은?','changed','change','changing','changes','have 뒤에서 완료형을 만들므로 과거분사 changed입니다.'],
      ['(B)에 들어갈 말은?','so that','because of','despite','during','뒤에 주어와 동사가 있는 목적절이 오므로 so that입니다. 등록을 미리 확인할 수 있도록 일찍 오라는 뜻입니다.']]],
    ['g2','문법·어법','read','Equipment Desk: A laptop may be borrowed for up to three days. Employees are (A) ___ for returning it on time. Reservations must be made (B) ___ advance.',[
      ['(A)에 들어갈 말은?','responsible','responsibility','responsibly','response','be responsible for가 책임이 있다는 표현입니다. be 뒤 보어 자리에는 형용사를 씁니다.'],
      ['(B)에 들어갈 말은?','in','on','at','by','in advance는 미리라는 고정 표현입니다. by는 기한 앞에 쓰지만 여기서는 해당하지 않습니다.']]],
    ['r1','독해 세부 정보','read','Bicycle Repair Day\nThursday, 12:00–15:00, north courtyard. Staff can receive a free brake check. Replacement parts are charged separately. Reserve a slot by emailing the facilities team by Tuesday noon.',[
      ['무료로 제공되는 서비스는?','브레이크 점검','모든 부품 교체','자전거 전체 교체','주말 배송','무료는 brake check에 한정됩니다. 교체 부품에는 별도 요금이 있습니다.'],
      ['예약 마감은 언제인가요?','화요일 정오','목요일 정오','화요일 오후 3시','목요일 오후 3시','서비스 운영일과 예약 기한을 구별합니다. 이메일 예약은 Tuesday noon까지입니다.']]],
    ['r2','독해 세부 정보','read','Café Voucher\nThis voucher gives one visitor a hot drink with any sandwich purchased before 11:00. It is valid at the central branch only. Digital copies are accepted. It cannot be combined with the staff discount.',[
      ['이 쿠폰을 사용할 수 있는 경우는?','중앙 지점에서 오전 10시에 샌드위치를 산다','어느 지점에서든 오후에 음료만 산다','직원 할인에 쿠폰을 더한다','중앙 지점에서 정오에 샌드위치를 산다','중앙 지점·11시 이전·샌드위치 구매 조건을 모두 충족해야 합니다.'],
      ['쿠폰 제시 방식에 맞는 설명은?','디지털 사본을 보여 줘도 된다','반드시 원본 종이를 내야 한다','직원 카드가 쿠폰을 대신한다','전화로 번호만 말해야 한다','Digital copies are accepted라고 명시되어 있습니다. 별도 직원 할인은 중복할 수 없습니다.']]],
    ['i1','독해 추론','read','Hi Daniel, the meeting now includes colleagues from our west office. Their train arrives at 13:20. Could we move lunch from 12:30 to 13:45? The restaurant can keep our table until two. —Amira',[
      ['점심 시각 변경의 목적은?','새 참석자들이 도착한 뒤 함께 먹으려고','식당 마감 이후 식사하려고','회의 장소를 역으로 옮기려고','기차 출발을 앞당기려고','추가 참석자의 도착 시각을 근거로 더 늦은 점심을 제안합니다.'],
      ['식당에 관해 합리적으로 추론할 수 있는 것은?','제안한 새 시각에도 예약 테이블을 이용할 수 있다','오후 2시에 영업을 시작한다','오후 1시 20분에 기차를 운행한다','서부 사무소 직원에게만 음식을 판다','테이블 보관 마감은 2시이고 제안 시각은 1시45분이므로 이용 범위 안입니다. 식당의 전체 영업시간은 제시되지 않았습니다.']]],
    ['i2','독해 추론','read','The induction booklet still shows the old parking entrance. We are sending this map separately because the new entrance opened after the booklet was printed. Please use the map on your first day.',[
      ['별도 지도를 보내는 이유는?','인쇄 이후에 바뀐 정보를 보완하려고','주차장 이용료를 올리려고','신입 안내 책자를 회수하려고','첫 출근일을 취소하려고','책자 인쇄보다 새 입구 개장이 늦어 생긴 정보 차이를 지도로 메웁니다.'],
      ['수신자에게 가장 적절한 행동은?','첫날에는 새 지도의 입구 안내를 따른다','책자의 예전 입구만 이용한다','모든 지도를 무시한다','책자를 직접 다시 인쇄한다','최신 정보가 별도 지도에 있다는 근거가 있어 지도 안내가 우선입니다.']]],
    ['l1','청해 맥락 이해','listen','Woman: Your service visit is booked for Friday morning. Man: Our shop is closed then. Could the technician come in the afternoon? Woman: There is an opening at two. Man: That works. Please keep the same technician.',[
      ['최종 합의된 방문 일정은?','금요일 오후 2시','금요일 오전','목요일 오후 2시','토요일 오전','오전은 거절되고 금요일 오후2시를 수락합니다. 요일이 바뀌었다는 언급은 없습니다.'],
      ['남자가 유지하고 싶은 것은?','담당 기술자','기존 오전 시각','폐점일','다른 지점 주소','same technician이 유지 조건입니다. 시각은 변경하되 사람은 그대로 요청합니다.']]],
    ['l2','청해 맥락 이해','listen','Man: Can I still join the fire-safety course? Woman: The morning class is full, but the afternoon class has two places. Man: I have a customer call until one. Woman: The afternoon class starts at one thirty. Man: Then please add my name.',[
      ['남자가 등록할 수 있는 수업은?','오후 수업','오전 수업','두 수업 모두','이미 종료된 수업','오전은 정원 마감이며 오후에 여석이 있습니다. 남자는 오후 등록을 수락합니다.'],
      ['오후 수업을 선택할 수 있는 근거는?','고객 통화가 수업 시작 전에 끝난다','오전 수업에 빈자리가 생겼다','수업이 통화와 같은 시각에 끝난다','고객 통화를 취소했다','통화는1시까지, 수업은1시30분부터라 일정이 겹치지 않습니다.']]]
  ]);
  addSets('toeic',2,[
    ['g1','문법·어법','read','Warehouse Memo: All crates must be inspected before (A) ___. The supervisor will record any damage (B) ___ the carrier can investigate it.',[
      ['(A)에 들어갈 말은?','shipment','ship','shipped','shipper','before 뒤 명사로 운송 전에라는 뜻을 만드는 shipment가 적절합니다. shipper는 발송자를 뜻하는 가산 명사로, 이 자리에서 운송 행위를 가리키지 않습니다.'],
      ['(B)에 들어갈 말은?','so that','even though','unless','as if','기록의 목적은 운송업체가 조사할 수 있게 하는 것입니다. 목적절 so that이 맞습니다.']]],
    ['g2','문법·어법','read','Recruitment Email: Applicants (A) ___ portfolios meet the requirements will be invited to an interview. Please submit the files no (B) ___ than Thursday.',[
      ['(A)에 들어갈 말은?','whose','whom','which','what','portfolios가 지원자의 소유이므로 소유격 관계대명사 whose를 씁니다.'],
      ['(B)에 들어갈 말은?','later','latest','late','lately','no later than은 늦어도 ~까지라는 기한 표현입니다. than과 결합하는 비교급 later가 필요합니다.']]],
    ['r1','독해 세부 정보','read','Order 481\nThe six display stands are ready. Because the delivery entrance is being resurfaced, the carrier will use the west loading bay. Delivery remains scheduled for 14 June. Please have one staff member available to sign. Unpacking is not included in the delivery fee.',[
      ['공사로 인해 변경된 것은?','물품을 내릴 출입구','배송 날짜','전시대 수량','서명 담당자 수','Because 이후의 제약은 출입구 변경을 설명합니다. 날짜는 remains scheduled라고 유지합니다.'],
      ['배송 요금에 포함되지 않는 것은?','포장 풀기','현장 운송','서명 수령','서쪽 하역장 이용','Unpacking is not included가 명시적 제외입니다. 물품을 옮겨 오는 것과 포장을 푸는 것은 별도 서비스입니다.']]],
    ['r2','독해 세부 정보','read','Temporary Access Cards\nFor the next two weeks, contractors must collect a dated access card each morning from security. Cards open the workshop only; access to offices requires an employee escort. Return cards before leaving, even if the same contractor will return the following day.',[
      ['사무실에 들어갈 때 추가로 필요한 것은?','직원의 동행','공구 영수증','이틀짜리 출입증','작업장 관리자의 이메일만','카드의 출입 범위는 작업장뿐이며 offices에는 employee escort가 필요합니다.'],
      ['다음 날 다시 오는 작업자도 해야 하는 일은?','퇴장 전에 카드를 반납한다','같은 카드를 집으로 가져간다','다음 주까지 카드를 보관한다','사무실 문을 열린 채 둔다','even if 이하가 예외처럼 보이는 경우에도 동일한 반납 의무가 있음을 강조합니다.']]],
    ['i1','독해 추론','read','The printer trial reduced paper use, but the default double-sided setting made address labels unusable. We will retain that setting for documents and create a separate single-sided label queue. Please test both queues before removing the old printer.',[
      ['제안된 해결책의 특징은?','절약 효과는 유지하면서 다른 작업의 문제를 따로 해결한다','모든 출력물을 단면으로 되돌린다','주소 라벨 사용을 금지한다','시험 결과와 관계없이 장비를 즉시 없앤다','문서는 양면을 유지하고 라벨만 별도 대기열로 분리하므로 두 목적을 함께 고려합니다.'],
      ['이메일 시점에서 추론할 수 있는 것은?','구형 프린터를 아직 사용할 수 있다','구형 프린터가 이미 폐기됐다','주소 라벨은 필요 없어졌다','새 대기열은 시험을 마쳤다','removing 전에 두 대기열을 시험하라는 요청이므로 구형 기기는 아직 제거 전입니다.']]],
    ['i2','독해 추론','read','Thank you for the revised quotation. The lower unit price is helpful, but our storage room cannot hold a full year of supplies. If you can deliver the same total quantity in four installments without increasing the overall charge, we can proceed.',[
      ['주문 진행의 핵심 조건은?','총액 인상 없이 나누어 배송하기','수량을 네 배로 늘리기','전체 물품을 오늘 배송하기','보관실을 공급업체에 넘기기','보관 공간 제약 때문에 분할배송이 필요하며 총액이 늘지 않아야 합니다. 단가 인하만으로 확정한 것이 아닙니다.'],
      ['구매자가 낮은 단가에도 바로 승인하지 않은 이유는?','재고 보관에 제약이 있어서','물품을 전혀 사용하지 않아서','수정 견적서를 받지 못해서','공급업체 주소가 바뀌어서','full year 물량을 한꺼번에 보관할 공간이 없다는 사실이 추가 협상의 이유입니다.']]],
    ['l1','청해 맥락 이해','listen','Man: The sample cabinet arrived, but the shelves are missing. Woman: I will call the supplier. Do you want us to reject the whole delivery? Man: No, keep the cabinet. We can inspect the finish while we wait for the shelves. Please ask for a delivery date for the missing parts.',[
      ['남자가 요청한 공급업체 확인 사항은?','빠진 선반의 배송일','캐비닛 전체의 반품비','다른 색상의 가격','기존 주문 취소일','전체 반품을 거절하고 missing parts의 도착 일정을 요청합니다.'],
      ['선반을 기다리는 동안 할 일은?','캐비닛 표면 마감을 검사한다','캐비닛을 사용 고객에게 보낸다','새 주문을 전부 취소한다','다른 공급업체와 계약한다','inspect the finish가 기다리는 동안 가능한 작업입니다. 부품 누락과 검사 가능한 부분을 구분합니다.']]],
    ['l2','청해 맥락 이해','listen','Woman: I entered the supplier code, but the payment form rejected it. Man: Did you use the number on last year\'s invoice? The supplier changed its code in April. Woman: That explains it. I will check the updated vendor list rather than create a duplicate supplier account.',[
      ['문제의 가장 유력한 원인은?','이전 공급업체 코드를 사용했다','송장 금액이 너무 작다','새 계정을 두 개 만들었다','결제가 이미 중복 처리됐다','지난해 송장 코드와4월 변경 정보가 연결됩니다. 실제 중복 계정은 아직 만들지 않았습니다.'],
      ['여자가 다음에 할 일은?','최신 거래처 목록을 확인한다','거래처 계정을 추가로 만든다','모든 결제를 삭제한다','작년 송장에 금액을 덧쓴다','rather than은 선택하지 않을 행동을 표시합니다. 새 계정 생성 대신 목록을 확인합니다.']]]
  ]);
  addSets('toeic',3,[
    ['g1','문법·어법','read','Visitor Policy: Badges must remain visible (A) ___ the visit. Any visitor (B) ___ in a restricted area without an escort will be directed back to reception.',[
      ['(A)에 들어갈 말은?','throughout','between','toward','among','방문 전체 기간에 걸쳐라는 뜻은 throughout the visit입니다.'],
      ['(B)에 들어갈 말은?','found','finding','finds','to finding','방문자가 발견되는 수동 관계이므로 과거분사 found가 visitor를 뒤에서 꾸밉니다.']]],
    ['g2','문법·어법','read','Maintenance Agreement: The fee covers routine servicing but excludes damage (A) ___ by misuse. Repairs outside the contract require written (B) ___ before work begins.',[
      ['(A)에 들어갈 말은?','caused','causing','causes','cause','damage that is caused by misuse에서 관계절이 축약된 수동의 과거분사입니다.'],
      ['(B)에 들어갈 말은?','authorization','authorize','authorized','authoritatively','written의 수식을 받는 명사 authorization이 승인이라는 의미에 맞습니다.']]],
    ['r1','독해 세부 정보','read','Quiet-Zone Trial\nFrom 3 to 28 September, calls are not permitted on the fourth floor between 9:00 and 12:00. The small booth beside the lift is exempt. Teams with scheduled video interviews should reserve the booth in advance; ordinary desk reservations do not include it.',[
      ['조용한 구역 규칙의 예외 장소는?','엘리베이터 옆 작은 부스','4층의 모든 책상','인터뷰 담당자의 사무실','건물의 모든 회의실','The small booth is exempt가 적용 예외입니다. 인터뷰 업무 자체가 모든 위치에서 면제되는 것은 아닙니다.'],
      ['화상 면접팀이 별도로 해야 할 일은?','부스를 미리 예약한다','책상 예약만 완료한다','아무 책상에서 면접한다','9월이 끝날 때까지 면접을 취소한다','일반 책상 예약에는 부스가 포함되지 않으므로 부스 예약이 추가로 필요합니다.']]],
    ['r2','독해 세부 정보','read','Expense Guide: Rail tickets purchased for approved business trips are reimbursable. Seat upgrades purchased by employees require the department head\'s prior approval.\nEmployee message: I purchased a standard ticket after my trip was approved. The rail company later moved me to a premium seat at no extra cost.',[
      ['직원의 표 구매에 관해 확인되는 것은?','승인된 출장의 일반석 표를 샀다','승인 전에 특실 표를 샀다','승급 비용을 회사에 청구했다','출장 승인 자체를 받지 않았다','출장 승인 후 일반석 구매, 이후 철도회사가 무상으로 좌석을 바꿨다는 순서를 구별합니다.'],
      ['별도 부서장 사전 승인이 필요한 경우는?','직원이 비용을 내고 좌석을 승급하려는 경우','철도회사가 추가 비용 없이 자리를 바꿔 준 경우','승인된 출장의 일반석 표를 산 경우','출장 뒤 표 영수증을 제출하는 경우','규정은 유료 좌석 승급에 대한 승인 문제입니다. 사례에는 추가 승급비가 발생하지 않았습니다.']]],
    ['i1','독해 추론','read','The first batch meets the dimensional specification, yet several pieces have visible marks. Our retail customers display these surfaces without a cover. We can accept the batch for internal fixtures at a reduced price, but not for the showroom order.',[
      ['동일 물품을 다르게 판단한 기준은?','사용 목적에 따른 외관 요구','고객의 국적','규격 측정 기기의 종류','배송 직원 수','치수는 맞지만 노출되는 전시 용도에서는 외관 결함이 문제입니다. 내부용과 고객 노출용의 기준을 구분합니다.'],
      ['수신자가 제안에 동의하면 예상되는 것은?','해당 배치는 내부 설치용으로 할인 판매된다','쇼룸 주문에 원래 가격으로 납품된다','모든 제품이 자동 승인된다','치수 검사를 처음부터 생략한다','accept for internal fixtures at a reduced price가 제한된 수용 제안입니다. 쇼룸 납품 승인은 아닙니다.']]],
    ['i2','독해 추론','read','The new booking page has fewer abandoned forms. However, customers who cannot use the page still telephone us, and those calls are not included in the report. Before declaring the page easier for everyone, please compare the call records as well.',[
      ['발신자가 경계하는 판단은?','웹 기록만으로 모든 고객의 편의가 개선됐다고 결론 내리기','전화 상담을 통해 불편을 확인하기','서로 다른 자료를 비교하기','중도 이탈 수를 집계하기','온라인 보고에서 빠지는 전화 이용자를 고려해야 전체 이용성에 대해 판단할 수 있습니다.'],
      ['추가로 비교해야 할 자료가 필요한 이유는?','페이지를 못 쓰는 고객의 어려움이 보고에서 누락될 수 있어서','웹 보고가 모든 전화를 이미 집계해서','모든 고객이 전화만 사용해서','페이지가 완전히 폐지됐기 때문에','표본·관측 범위의 차이를 묻습니다. 전화 기록은 웹상에 나타나지 않는 이용자를 보완합니다.']]],
    ['l1','청해 맥락 이해','listen','Woman: The supplier says the fabric is fire-resistant. Man: The certificate covers the original fabric, not the printed version we ordered. Woman: So should I hold the approval? Man: Yes. Ask whether the printed fabric was tested under the same standard before we authorize production.',[
      ['승인이 보류된 이유는?','인쇄된 원단에 인증이 적용되는지 불명확해서','인증서가 모든 방염 시험을 금지해서','공급업체가 주문 수량을 줄여서','생산이 이미 완료되어서','원본 원단 인증과 주문한 인쇄 원단의 적용 범위가 다를 수 있다는 점이 핵심입니다.'],
      ['생산 승인 전에 확인할 것은?','인쇄 원단의 동일 기준 시험 여부','일반 원단의 색상 수','서류를 몇 부 인쇄할지','배송 차량의 번호','주문 사양에 대한 시험 근거를 요구합니다. 원단 자체의 일반 설명만으로 충분하지 않습니다.']]],
    ['l2','청해 맥락 이해','listen','Man: The evening shuttle has more passengers, so we could replace the smaller vehicle. Woman: Before we buy one, let us see whether the increase comes from the temporary exhibition. It closes next month. Man: Good point. I will collect figures for two weeks after it ends.',[
      ['두 사람이 즉시 하지 않기로 한 것은?','더 큰 차량을 구매한다','승객 수 자료를 모은다','전시 종료 뒤 이용량을 본다','일시적 증가 가능성을 검토한다','차량 구매는 일시적 행사 효과를 확인한 뒤 판단하기로 합니다.'],
      ['추가 자료를 수집할 기간은?','전시 종료 후 2주','전시 시작 전 2주','오늘 하루만','전시가 끝날 때까지만','after it ends가 기준 시점을 특정합니다. next month는 전시 종료 시기입니다.']]]
  ]);
  addSets('toeic',4,[
    ['g1','문법·어법','read','Tender Update: Only bids (A) ___ by the revised deadline will be evaluated. The committee may request clarification, provided that doing so does not (B) ___ a bidder\'s original price.',[
      ['(A)에 들어갈 말은?','received','receiving','receive','to receiving','입찰서가 접수되는 수동 관계를 나타내는 과거분사 received가 bids를 수식합니다.'],
      ['(B)에 들어갈 말은?','alter','altered','altering','alteration','does not 뒤에는 동사 원형 alter가 필요합니다. 명사 alteration은 이 위치에 올 수 없습니다.']]],
    ['g2','문법·어법','read','Travel Review: Had the fare rules been checked earlier, the team (A) ___ the change fee. The revised checklist is intended to prevent a similar (B) ___.',[
      ['(A)에 들어갈 말은?','could have avoided','can avoid','will have avoided','avoids','Had+주어+과거분사로 시작하는 과거 반사실 조건이므로 주절은 could have+과거분사입니다.'],
      ['(B)에 들어갈 말은?','occurrence','occur','occurring','occurred','a similar의 수식을 받는 단수 명사 occurrence가 필요합니다.']]],
    ['r1','독해 세부 정보','read','Supplier A: Subscription fee $420 per month, including 60 support hours per year; additional hours $35 each. Supplier B: $360 per month plus $25 for every support hour.\nThe office expects to use 48 hours in the coming year. Taxes and implementation costs are identical and may be excluded from this comparison.',[
      ['예상 이용량 기준 A의 연간 비용은?','$5,040','$5,520','$4,320','$6,720','420×12=5,040달러이며48시간은 포함된60시간 이하이므로 추가요금이 없습니다.'],
      ['예상 이용량에서 더 저렴한 선택은?','A가 $480 저렴하다','B가 $720 저렴하다','A가 $1,200 더 비싸다','두 업체의 비용이 같다','B는360×12+25×48=5,520달러입니다. A5,040달러와 차이는480달러입니다. 공통 세금·설치비는 비교에서 제외합니다.']]],
    ['r2','독해 세부 정보','read','Award terms: A reimbursement of up to $900 is available for completed accredited courses. Applications require a completion certificate and a paid invoice. Approval of an application does not guarantee reimbursement above the actual amount paid.\nApplicant: The course fee was $1,050, but a $250 scholarship was applied before I paid the invoice.',[
      ['신청자의 실제 납부액은?','$800','$900','$1,050','$1,300','장학금250달러가 납부 전에 차감되어1,050−250=800달러입니다.'],
      ['다른 요건도 충족한다면 규정상 환급 가능한 최대액은?','$800','$900','$1,050','$250','상한900달러와 실제납부액800달러 중 더 낮은 금액을 넘을 수 없습니다.']]],
    ['i1','독해 추론','read','Your prototype is acceptable for the indoor demonstration. This acceptance should not be read as authorization for outdoor deployment: the seal has not yet been tested in persistent rain. If the client asks for an outdoor trial, arrange separate written approval after the weather-resistance review.',[
      ['발신자가 강조하는 승인 범위는?','실내 시연에 한정된 승인','모든 환경에서의 사용 승인','우천 시 야외 설치의 자동 승인','제품의 최종 양산 승인','실내 시연 수용과 야외 배치 승인을 명확히 분리하고 있습니다.'],
      ['야외 시험 요청을 받으면 적절한 대응은?','방수 검토 후 별도의 서면 승인을 받는다','실내 승인을 야외 시험에 그대로 쓴다','시험 결과 없이 고객에게 확약한다','야외 시험을 영구 금지한다고 통보한다','추가 검토와 별도 승인이라는 절차를 요구할 뿐 영구 금지를 말하지는 않습니다.']]],
    ['i2','독해 추론','read','The report shows that the team closed more service tickets after the new system launched. Yet requests requiring specialist work are now transferred to another queue before closure. Please compare unresolved requests across both queues before treating the increase as an improvement in problem resolution.',[
      ['보고서의 수치만으로 결론 내리기 어려운 것은?','실제 문제가 더 많이 해결됐다는 판단','종료 처리된 티켓 수가 늘었다는 사실','새 시스템이 출시됐다는 사실','전문가 처리 대기열이 별도로 있다는 사실','종료 처리 수는 이동·분류 방식의 영향을 받으므로 실제 해결률과 동일하지 않습니다.'],
      ['두 대기열을 함께 봐야 하는 이유는?','미해결 요청의 이동을 해결로 오인하지 않으려고','모든 요청을 두 번 청구하려고','새 시스템의 이용을 중지하려고','전문가 업무를 전부 삭제하려고','다른 대기열로 옮겨진 미해결 문제가 한쪽 집계에서 사라지는 효과를 보정하려는 것입니다.']]],
    ['l1','청해 맥락 이해','listen','Woman: The venue offered a lower hire fee if we handle our own registration. Man: Does their usual fee include the registration staff? Woman: Yes, and the equipment they use. Man: Then compare the saving with our staffing and rental costs before recommending the offer. The lower headline fee alone is not enough.',[
      ['추천 전에 비교할 항목은?','대관료 절감액과 자체 인력·장비 비용','대관료와 지난해 환율만','참가 인원과 행사장 이름','등록 양식의 글꼴과 색상','전체비용 비교입니다. 저렴한 표면 요금에 빠져 있는 인력·장비 비용을 더해야 합니다.'],
      ['남자의 제안에 대한 태도는?','추가 비용을 확인한 뒤 판단하려 한다','낮은 요금이므로 즉시 승인한다','할인을 무조건 거절한다','장비를 무료라고 확정한다','비교 후 추천하라는 조건부 검토이며 즉시 승인·거절이 아닙니다.']]],
    ['l2','청해 맥락 이해','listen','Man: Can we announce that the new filter lasts twice as long? Woman: Only if we specify the test conditions. The comparison used clean water at a constant temperature. Man: Our customers may use it outdoors. Woman: Exactly. Ask the engineers for evidence under those conditions, or limit the claim to the laboratory test.',[
      ['광고 문구에 필요한 조치는?','시험 조건을 명시하거나 현장 근거를 추가한다','모든 환경에서 수명이 같다고 단정한다','비교 제품 이름만 숨긴다','실험 결과를 무조건 폐기한다','근거가 지지하는 범위로 주장을 한정하거나 확대된 조건에서 검증해야 합니다.'],
      ['추가 근거가 필요한 이유는?','고객 사용 환경이 실험 조건과 다를 수 있어서','수돗물 가격이 바뀌어서','실험에 필터를 사용하지 않아서','제품이 이미 판매 중단되어서','일정온도·깨끗한 물이라는 통제 조건과 실외 사용 사이의 차이가 문제입니다.']]]
  ]);
  addSets('toeic',5,[
    ['g1','문법·어법','read','Contract addendum: No amendment shall be effective unless (A) ___ by both parties. Neither an informal email nor a verbal assurance (B) ___ the delivery obligations specified in this agreement.',[
      ['(A)에 들어갈 말은?','signed','signing','signs','to signing','unless it is signed에서 주어·be가 생략된 수동 분사절입니다.'],
      ['(B)에 들어갈 말은?','modifies','modify','modifying','modification','neither A nor B의 가까운 주어 a verbal assurance가 단수이므로 modifies가 맞습니다.']]],
    ['g2','문법·어법','read','Review memo: Not until the retained samples were analyzed (A) ___ the team identify the source of the defect. The supplier denied responsibility, (B) ___ that storage conditions had caused the damage.',[
      ['(A)에 들어갈 말은?','did','was','had','does','문두의 Not until 때문에 주절에서 조동사와 주어가 도치됩니다. 과거의 identify 원형과 맞는 did가 필요합니다.'],
      ['(B)에 들어갈 말은?','arguing','argued','argument','to argued','주절 주어인 supplier의 부연 행동·주장을 나타내는 분사구문 arguing입니다.']]],
    ['r1','독해 세부 정보','read','Contract: Prices are fixed for orders acknowledged before 1 August. Later orders use the revised list. An exception applies when a written quotation issued in July expressly remains valid through August.\nQuotation dated 25 July: Valid through 20 August.\nPurchase order: submitted 30 July, acknowledged 4 August, quantity and specifications unchanged.',[
      ['이 주문에 적용되는 가격 기준은?','7월 견적서의 가격','8월 개정 가격표','구매자가 임의로 정한 가격','배송일 당일 시장가격','접수 확인은8월이지만7월 견적이8월20일까지 명시적으로 유효한 예외에 해당합니다.'],
      ['일반 규정상 기준 날짜로 쓰는 것은?','주문 접수 확인일','구매자의 제출일','물건 포장일','계약 검토 회의일','일반 규정은 acknowledged before1August입니다. 제출일과 확인일을 혼동하지 마세요.']]],
    ['r2','독해 세부 정보','read','Grant notice: Unspent funds must be returned unless a written extension is approved before the project end date, 30 November.\nEmail, 18 November: We request an extension to 31 January.\nReply, 24 November: Please send a revised cost schedule; this message is not approval.\nDecision, 28 November: Extension approved until 15 January, limited to the existing work package.',[
      ['승인된 새 종료일은?','1월 15일','1월 31일','11월 24일','11월 30일','요청한1월31일이 아니라 최종결정의1월15일을 적용합니다.'],
      ['연장에 포함되는 범위는?','기존 작업 묶음만','새로 제안한 모든 활동','모든 미사용 자금의 영구 보유','추가 사업의 자동 승인','limited to the existing work package라는 범위 제한이 있습니다. 연장 기간과 사업 범위를 따로 읽어야 합니다.']]],
    ['i1','독해 추론','read','The pilot site recorded fewer faults after the software update. During the same period, it also replaced aging sensors and began logging minor faults differently. We support expanding the pilot to a second site where sensor replacement can be scheduled later. This would help distinguish the update\'s contribution from the accompanying changes.',[
      ['두 번째 시험에서 센서 교체 시기를 늦추려는 이유는?','소프트웨어 효과와 다른 변경의 효과를 구분하려고','오류 기록을 영구 중단하려고','모든 센서 교체가 불필요해서','기존 시험 결과를 이미 확정했기 때문에','동시에 바뀐 요인을 시간상 분리하여 업데이트 자체의 기여를 더 분명히 보려는 설계입니다.'],
      ['첫 시험 결과에 대한 발신자의 판단은?','개선은 관측됐으나 원인을 하나로 단정하기 어렵다','업데이트가 전혀 효과 없었다고 확정한다','센서 교체만이 유일한 원인이라고 확정한다','모든 현장에 같은 효과가 보장된다','복수 변경과 기록 방식 변화가 있어 결과 관측과 원인 해석을 구분합니다.']]],
    ['i2','독해 추론','read','We can accept the distributor\'s proposed sales territory, provided the agreement does not describe it as exclusive. The existing partner retains the right to service its current clients there, though it may not solicit new clients in that territory. Please revise the draft so that this distinction survives any later summary of the agreement.',[
      ['수락할 수 있는 초안의 조건은?','지역을 독점권으로 표현하지 않는 것','기존 고객 서비스도 전부 금지하는 것','모든 영업을 기존 파트너에게만 맡기는 것','신규 고객 모집의 제한을 삭제하는 것','지역 배정은 수용하지만 기존 고객 서비스 권리가 남아 있으므로 독점이라고 쓸 수 없습니다.'],
      ['발신자가 요약본까지 언급한 의도는?','요약 과정에서 남아 있는 권리가 지워지는 것을 막으려고','계약 본문 검토를 생략하려고','서면 계약을 구두로 바꾸려고','판매 지역 자체를 없애려고','기존 고객 관리와 신규 모집 금지의 차이가 요약에서도 보존되어야 한다는 요구입니다.']]],
    ['l1','청해 맥락 이해','listen','Woman: The insurer approved the repair estimate, so can I tell the client that everything is covered? Man: Not yet. The approval covers the documented storm damage, but the estimate also lists wear that existed beforehand. Woman: I will ask the assessor to separate those lines. Man: And make clear that approval of the estimate is not a waiver of the policy exclusions.',[
      ['고객에게 전부 보장된다고 말하면 안 되는 이유는?','승인 범위와 견적서의 항목 범위가 다르기 때문에','보험사가 견적서를 받지 못했기 때문에','모든 폭풍 피해가 제외되기 때문에','고객이 수리 자체를 거절했기 때문에','폭풍 피해 승인과 기존 마모 비용 보장은 동일하지 않습니다.'],
      ['여자가 우선 요청할 작업은?','폭풍 피해와 기존 마모 항목을 나눠 표시하기','정책의 모든 제외 조건을 지우기','견적 금액을 두 배로 만들기','보험사 승인 날짜를 변경하기','separate those lines라는 구체적 조치가 범위 차이를 명확하게 합니다.']]],
    ['l2','청해 맥락 이해','listen','Man: The draft says we must respond within two days. That seems manageable. Woman: It defines response as a completed technical assessment, not an acknowledgment. Man: Our specialists would need longer. Woman: Then propose two days for acknowledgment and a separate assessment deadline. Otherwise a brief reply could still leave us in breach.',[
      ['기존 초안의 위험은?','간단한 회신으로는 계약상 응답 의무를 충족하지 못한다','수신 확인을 보내는 것이 금지된다','평가 기한이 전혀 없다','전문가에게 평가를 맡길 수 없다','response가 완료된 기술평가로 정의되어 있어 단순 접수 회신은 의무 이행이 아닙니다.'],
      ['여자의 수정 제안은?','수신 확인과 평가 완료의 기한을 분리한다','모든 응답 의무를 삭제한다','평가를 2시간 안에 끝낸다','전문가의 역할을 안내에서 숨긴다','two days for acknowledgment와 separate assessment deadline을 나누어 실제업무와 계약을 맞춥니다.']]]
  ]);
  addSets('toefl',0,[
    ['v1','문맥 어휘','read','The geology club keeps a portable collection of rock samples in a small case. Tutors can take it to any classroom. Several samples are reserved for beginners, so advanced students use a different tray during practical sessions.',[
      ['문맥에서 portable의 뜻은?','들고 이동할 수 있는','매우 오래된','쉽게 부서지는','특정 강의실에 고정된','어느 교실로든 가져갈 수 있다는 다음 문장이 이동 가능이라는 뜻을 뒷받침합니다.'],
      ['문맥에서 reserved의 뜻은?','특정 용도로 따로 확보된','이미 전부 버려진','값이 크게 오른','무조건 공개된','초보자용으로 남겨 두어 고급 학습자는 다른 것을 사용합니다. 여기서는 말수가 적다는 뜻이 아닙니다.']]],
    ['v2','문맥 어휘','read','Students made a rough map of the stream before taking measurements. The sketch showed the main bends but not exact distances. Later they used a measuring tape to obtain precise locations for the observation points.',[
      ['문맥에서 rough의 뜻은?','대략적인','표면이 날카로운','성격이 난폭한','완전히 잘못된','정확한 거리는 없는 초안 지도이므로 세부가 정밀하지 않은 대략적인이라는 뜻입니다.'],
      ['문맥에서 obtain의 뜻은?','얻다','숨기다','반박하다','줄이다','측정 도구를 사용해 관찰 지점의 정확한 위치 정보를 얻는다는 의미입니다.']]],
    ['r1','독해 세부 정보','read','A campus seed bank stores seeds in labeled envelopes. Each label records the plant name and collection date. Volunteers check the room temperature every morning. They do not open the envelopes during the check because moisture from the air could affect the seeds.',[
      ['봉투에 기록되는 정보는?','식물 이름과 수집 날짜','봉투의 가격과 구입처','매일의 기온만','자원봉사자의 시험 점수','Each label records 뒤에 명시된 두 항목을 함께 고릅니다.'],
      ['아침 점검 중 하지 않는 행동은?','종자 봉투를 연다','실내 온도를 확인한다','보관실 상태를 점검한다','기록이 있는 봉투를 보관한다','봉투를 열지 않는다고 명시합니다. 공기 중 습기가 종자에 영향을 줄 수 있기 때문입니다.']]],
    ['r2','독해 세부 정보','read','For a sound survey, students recorded the same courtyard at eight in the morning and at noon for five days. They used one recorder and kept it beside the same bench. Rainy days were excluded because raindrops striking the microphone produced extra noise.',[
      ['조사에서 일정하게 유지한 것은?','녹음기와 설치 장소','매일의 강수량','사람 수','정오의 온도','하나의 녹음기를 같은 벤치 옆에 두었습니다. 환경 전체가 같았다는 뜻은 아닙니다.'],
      ['비 오는 날을 제외한 이유는?','마이크에 빗방울이 닿아 별도 소음이 생겨서','비가 오면 점심시간이 없어져서','녹음기에 전원이 필요 없어서','모든 새가 정원 밖으로 가서','관측 장치에 생기는 추가 잡음을 피하려는 조치이며 새의 행동은 언급되지 않습니다.']]],
    ['i1','독해 추론','read','A tutor first asked students to describe a shell without naming the animal. Only after they noted its ridges, color, and opening did she provide an identification chart. Several students then changed their first guesses.',[
      ['교사가 이름을 나중에 알려 준 의도는?','먼저 관찰한 특징을 근거로 판단하게 하려고','학생들이 관찰하지 못하게 하려고','분류표를 외우기만 하게 하려고','동물 이름이 필요 없다고 주장하려고','먼저 특징을 기록하고 분류표를 제공한 순서에서 관찰 기반 추론을 유도한 의도를 읽습니다.'],
      ['일부 학생에 대해 추론할 수 있는 것은?','분류표를 본 뒤 초기 판단을 수정했다','조개를 전혀 보지 않았다','처음부터 모든 이름을 정확히 알았다','관찰 기록을 모두 폐기했다','changed their first guesses가 새로운 비교 자료를 근거로 판단을 바꿨음을 보여 줍니다.']]],
    ['i2','독해 추론','read','A student counted bicycles near the library on one sunny afternoon and called the result a typical daily total. Her supervisor asked her to repeat the count on different weekdays and in less pleasant weather.',[
      ['추가 관찰을 요구한 핵심 이유는?','한 번의 조건만으로 보통 하루를 대표하기 어려워서','자전거 수가 항상 같기 때문에','도서관의 위치를 바꾸려고','맑은 날의 자료가 언제나 틀려서','특정 날씨·요일의 관찰을 일반적인 하루로 확대하는 대표성 문제입니다.'],
      ['교수가 원하는 조사 설계는?','서로 다른 요일과 날씨를 포함한다','같은 맑은 날에만 반복한다','자전거 대신 도서관 책을 센다','최초 결과를 보지 않고 삭제한다','관측 범위를 넓혀 조건별 차이를 확인하라는 요청입니다. 최초 관찰 자체를 무가치하다고 한 것은 아닙니다.']]],
    ['l1','청해 맥락 이해','listen','Student: I missed the lab demonstration. Can I watch a recording? Tutor: There is no recording, but you can join the open lab on Thursday. A tutor will show the procedure again. Read the safety sheet first; the open lab is for practice, not for the safety introduction.',[
      ['학생이 시연을 보충할 수 있는 방법은?','목요일 공개 실습에 참가한다','녹화 강의를 내려받는다','안전 안내를 생략한다','다음 학기까지 기다린다','녹화는 없고 목요일 공개 실습에서 다시 시연합니다.'],
      ['참가 전에 해야 할 일은?','안전 안내문을 읽는다','실습을 혼자 먼저 수행한다','시연 영상을 제작한다','공개 실습을 취소한다','공개 실습은 안전 설명을 처음 듣는 시간이 아니므로 안내문 사전 독해가 필요합니다.']]],
    ['l2','청해 맥락 이해','listen','Librarian: The article is available online, but that particular diagram is too small in the scanned copy. Student: Is there a print version? Librarian: Yes, in the reference collection. You can photograph the diagram there, though the volume cannot leave the building.',[
      ['학생에게 종이 자료가 유용한 이유는?','온라인 사본의 도표가 너무 작아서','논문 전체가 온라인에 없어서','도서관이 온라인 접속을 금지해서','종이 자료에만 저자 이름이 있어서','글 전체의 부재가 아니라 도표의 판독성이 문제입니다.'],
      ['자료 이용 규칙에 맞는 행동은?','도서관 안에서 도표를 촬영한다','책을 집으로 빌려 간다','해당 도표를 외부에 판매한다','참고 자료실에 가지 않고 반납한다','촬영은 허용하지만 책의 외부 반출은 안 됩니다. 접근 가능과 대출 가능을 구분합니다.']]]
  ]);
  addSets('toefl',1,[
    ['v1','문맥 어휘','read','Some desert plants retain water in thick leaves. After rain, the leaves swell; during a dry period, the stored water is used gradually. This allows growth to continue after the soil surface has become dry.',[
      ['문맥에서 retain의 뜻은?','간직해 두다','즉시 내보내다','다른 곳에서 빌리다','모양을 없애다','두꺼운 잎에 물을 저장한 뒤 건기에 사용하므로 보유한다는 뜻입니다.'],
      ['문맥에서 gradually의 뜻은?','조금씩 서서히','예고 없이 갑자기','완전히 무작위로','반드시 한 번만','저장된 물을 건조 기간에 걸쳐 소비하는 속도를 설명합니다.']]],
    ['v2','문맥 어휘','read','At low tide, small pools provide shelter for animals that cannot remain exposed to the air. Algae are abundant in the sunlit pools, but shaded pools may support fewer of these light-dependent organisms.',[
      ['문맥에서 shelter의 뜻은?','위험을 피할 보호 장소','상품을 파는 시장','물의 이동 속도','한 종만을 가리키는 이름','공기에 노출되지 않도록 동물이 머무르는 보호 공간입니다.'],
      ['문맥에서 abundant의 뜻은?','풍부하게 있는','전혀 없는','독성이 강한','모양이 같은','빛이 있는 웅덩이에는 많고 그늘에는 적다는 대조에서 의미를 파악합니다.']]],
    ['r1','독해 세부 정보','read','To compare germination, students placed equal numbers of the same seed variety in two trays. Both trays received equal water and light. One tray was kept at a lower temperature. Seeds were counted as germinated only when a root became visible, not simply when the seed coat split.',[
      ['실험에서 의도적으로 다르게 둔 조건은?','온도','종자 품종','물의 양','빛의 양','품종·수량·물·빛은 같게 두고 한 쟁반의 온도만 낮췄습니다.'],
      ['발아로 기록하는 기준은?','뿌리가 보인다','종피에 금만 간다','씨앗을 물에 넣는다','쟁반 색이 변한다','only when a root became visible라는 조작적 기준을 읽습니다. 종피 분리만으로는 기록하지 않습니다.']]],
    ['r2','독해 세부 정보','read','Researchers observed birds feeding at two types of tree. The trees produced fruit in the same month, but the fruit of one type had a thicker skin. The observers recorded the number of visits and the time each bird spent handling fruit. They did not measure the birds\' total daily food intake.',[
      ['연구자들이 실제 기록한 것은?','방문 횟수와 과일을 다루는 시간','새의 하루 전체 섭취량','모든 새의 몸무게 변화','나무의 유전적 차이','방문과 처리 시간을 기록했으며 하루 총섭취량은 측정하지 않았다고 구별합니다.'],
      ['두 종류 나무에서 공통인 조건은?','과일이 열리는 달','과일 껍질 두께','새의 처리 시간','방문 횟수','same month가 공통 조건입니다. 두께는 비교 대상 차이입니다.']]],
    ['i1','독해 추론','read','A climbing plant grew toward a pole when its young shoots touched the pole. When the pole was moved beyond reach, the shoots continued growing but did not bend toward its new position. The observer therefore distinguished contact responses from movement guided by distant information.',[
      ['관찰이 뒷받침하는 해석은?','직접 접촉이 굽는 반응에 중요했다','식물이 멀리 있는 기둥을 눈으로 찾았다','기둥이 없으면 생장이 완전히 멈췄다','모든 식물이 같은 속도로 자랐다','도달할 수 없는 위치로 옮긴 뒤에도 생장은 계속되지만 새 위치로 굽지 않은 차이가 근거입니다.'],
      ['멀리 있는 기둥에 대한 주장을 하려면 추가로 필요한 것은?','접촉 없이도 그 위치에 맞춰 생장이 달라지는 증거','기둥이 단단하다는 증거만','식물 이름을 더 길게 쓰는 일','기존 관찰을 무조건 삭제하는 일','원격 정보에 따른 방향 반응을 주장하려면 직접 접촉과 분리된 근거가 필요합니다.']]],
    ['i2','독해 추론','read','Seeds found in an old storage jar included species that grow in wet soil, although the settlement itself stood on dry ground. The excavators suggested that some food may have been gathered outside the immediate settlement area. They did not claim that the entire climate had been wetter.',[
      ['종자 발견에서 제시한 추론은?','주민이 가까운 거주지 밖에서도 식량을 얻었을 수 있다','마을 전체가 항상 물에 잠겼다','모든 종자가 현대에 섞였다','기후가 확실히 현재보다 습했다','습지 종자와 건조한 거주지의 조합은 채집 범위를 넓게 보게 하지만 지역 전체 기후를 확정하지 않습니다.'],
      ['저자가 부정한 과도한 결론은?','일대의 전체 기후가 더 습했다는 확정','항아리에 여러 종자가 있었다는 사실','거주지가 건조 지대에 있었다는 사실','식량 채집지를 검토할 필요','본문에서 did not claim으로 명시적으로 한정한 해석 범위를 찾습니다.']]],
    ['l1','청해 맥락 이해','listen','Professor: Why do we count both open flowers and unopened buds? If we count only flowers, a plant observed late in its flowering season may appear to produce fewer flowers than one observed early. Counting buds does not solve every problem, but it helps us interpret what a single visit captures.',[
      ['꽃봉오리도 세는 이유는?','관찰 시점에 따른 차이를 해석하려고','식물의 뿌리 길이를 계산하려고','모든 관찰 오차를 완전히 없애려고','이미 핀 꽃을 기록에서 빼려고','개화 단계가 다른 한 번의 관찰을 비교할 때 누락될 향후 개화 정보를 보완합니다.'],
      ['교수의 설명에 맞는 것은?','꽃봉오리 수는 보조 정보이며 모든 문제를 해결하지는 않는다','꽃봉오리만 세면 개화 수가 정확히 확정된다','늦게 관찰한 식물은 실제 생산이 항상 적다','관찰 시각은 비교와 무관하다','does not solve every problem이라는 한정이 중요합니다. 보조 지표를 완벽한 해결로 과장하지 않습니다.']]],
    ['l2','청해 맥락 이해','listen','Student: My field notes say the pond was empty in winter. Professor: Empty of what? Student: I did not see any frogs on the bank. Professor: Then write that. Frogs may be hidden in vegetation or mud. An observation of the bank does not establish that the whole pond contains no frogs.',[
      ['교수가 수정하라고 한 부분은?','관찰 범위보다 넓게 단정한 표현','노트의 날짜 형식','연못의 공식 이름','개구리 그림의 색상','둑에서 보지 못했다는 관찰을 연못 전체에 없다고 표현한 일반화가 문제입니다.'],
      ['권장되는 기록은?','둑에서 개구리를 보지 못했다','겨울에는 연못에 생물이 전혀 없다','그해 모든 개구리가 죽었다','진흙 속 개구리 수를 정확히 안다','실제로 확인한 장소와 관찰 결과를 한정해 쓰는 표현이 적절합니다.']]]
  ]);
  addSets('toefl',2,[
    ['v1','문맥 어휘','read','The historian treated the merchant\'s inventory as a provisional account rather than a complete record of trade. Goods sold before the list was compiled would be absent. The document can illuminate what remained in storage, but its omissions constrain broader claims about annual sales.',[
      ['문맥에서 provisional의 뜻은?','추후 검토 가능한 잠정적인','법적으로 확정된','의도적으로 거짓인','여러 언어로 번역된','불완전한 기록이라는 한계를 인정하므로 최종적 확정이 아닌 잠정적 자료라는 뜻입니다.'],
      ['문맥에서 constrain의 뜻은?','범위를 제한하다','정확성을 보증하다','속도를 높이다','별도로 복제하다','누락 때문에 연간 매출 전체에 대해 말할 수 있는 범위가 제한됩니다.']]],
    ['v2','문맥 어휘','read','A layer of dark sediment was initially attributed to a nearby fire. However, chemical traces were inconsistent with burning wood. The team revised its interpretation after finding that water could have carried the material from an older deposit upstream.',[
      ['문맥에서 attributed to의 뜻은?','원인을 ~에 돌렸다','시기를 ~보다 앞당겼다','값을 ~로 나눴다','형태를 ~로 고정했다','암색 퇴적물의 원인을 화재로 설명했다는 뜻이며 뒤에서 대안 원인을 검토합니다.'],
      ['문맥에서 inconsistent with의 뜻은?','~와 들어맞지 않는','~를 완전히 복제하는','~보다 늦게 생긴','~를 일부러 숨기는','화학 흔적이 목재 연소라는 설명과 맞지 않아 해석을 수정한 흐름입니다.']]],
    ['r1','독해 세부 정보','read','A study of ceramic wear examined only the inner surfaces of bowls recovered from three adjacent houses. The researchers compared those surfaces with experimental bowls used for grinding grain or mixing liquids. They excluded outer scratches because excavation tools could have produced them.',[
      ['분석에서 제외한 흔적은?','그릇 바깥쪽 긁힘','안쪽 표면의 마모','실험용 그릇의 사용 흔적','인접한 집 세 곳의 출토품','발굴 도구가 만들었을 가능성이 있는 바깥 긁힘을 제외했습니다.'],
      ['비교용 실험 그릇에 사용한 작업은?','곡물 갈기와 액체 섞기','금속 녹이기와 천 짜기','토양 분류와 돌 다듬기','그릇 외부만 세척하기','본문의 grinding grain or mixing liquids라는 두 용도를 확인합니다.']]],
    ['r2','독해 세부 정보','read','In a memory experiment, both groups read the same list for the same amount of time. One group then restudied it; the other tried to recall it without looking. A final test occurred one week later. The reported advantage concerned words remembered after that delay, not the number produced during the first practice attempt.',[
      ['두 집단에서 같게 유지한 것은?','최초 학습 목록과 시간','후속 연습 방식','일주일 후 정답 수','첫 회상에서 낸 단어 수','초기자료·시간은 동일하고 이후 복습 방식만 달랐습니다.'],
      ['보고된 우위는 무엇에 관한 것인가요?','일주일 뒤 기억한 단어 수','최초 연습 중의 발화 속도','학습 전 알고 있던 단어 수','목록의 전체 글자 수','지연된 최종 검사 성과이며 첫 연습의 즉시 성과와 구별해야 합니다.']]],
    ['i1','독해 추론','read','A settlement contains many stone blades made from a rock found far away. This establishes that material moved, but not necessarily that the blade users traveled to the source. Exchange through several communities could produce the same pattern. The excavators therefore examined transport routes before proposing a direct migration.',[
      ['먼 곳의 암석이 발견됐다는 사실만으로 확정할 수 없는 것은?','사용자들이 원산지에서 직접 이동했다','재료가 어느 정도 거리를 이동했다','원산지가 거주지와 떨어져 있다','교환이라는 대안 경로를 검토할 수 있다','재료의 이동과 사람의 직접 이주를 구분합니다. 중간 공동체 교환도 같은 분포를 만들 수 있습니다.'],
      ['운송 경로를 검토하는 이유는?','같은 유물 분포를 낳는 설명들을 구분하려고','암석이 존재했다는 사실을 없애려고','유물을 현대 운송에 사용하려고','모든 교환이 금지됐다고 주장하려고','직접 이주와 단계적 교환이라는 대안 가설의 구별에 추가 자료가 필요합니다.']]],
    ['i2','독해 추론','read','An island survey found a plant mostly near paths. The first explanation was that walkers transported its seeds. Yet paths also receive more sunlight because vegetation is cleared beside them. To separate these explanations, the researchers compared sunny plots with and without regular foot traffic.',[
      ['추가 비교에서 분리하려는 요인은?','보행과 햇빛','종자의 색과 무게','섬의 거리와 인구','식물 이름과 조사 언어','길은 사람 이동과 많은 햇빛을 동시에 수반해 각각의 영향을 구분해야 합니다.'],
      ['사람이 적게 다니는 햇볕 좋은 곳에도 식물이 많다면 무엇을 지지하나요?','햇빛 조건이 분포에 기여할 수 있다','보행자만이 종자를 퍼뜨릴 수 있다','그 식물은 빛 없이도 똑같이 자란다','길 주변 관찰은 전부 허위였다','보행 없이도 햇빛 조건에서 분포가 나타나면 빛의 기여라는 대안이 힘을 얻습니다. 단독 원인 확정은 아닙니다.']]],
    ['l1','청해 맥락 이해','listen','Professor: A metal object may enter a site long after the building was abandoned. Roots, burrowing animals, and later digging can move objects between layers. So a coin dates the layer reliably only if we have reason to think it remained where it was deposited. Its manufacture date alone does not tell us when every nearby object was used.',[
      ['동전의 제작 연대만으로 층의 연대를 확정하기 어려운 이유는?','후대의 이동으로 다른 층에 들어왔을 수 있어서','금속은 제작 연대를 가질 수 없어서','동전은 반드시 건물보다 오래돼서','모든 주변 유물이 동시에 제작돼서','유물의 원래 퇴적 위치가 유지됐는지 확인해야 한다는 층위 교란 문제입니다.'],
      ['강의에서 뿌리와 동물을 언급한 역할은?','유물이 층 사이로 이동할 수 있는 원인을 예시한다','그 유물의 소유자를 확인한다','동전 재료의 화학 성분을 설명한다','건물의 정확한 사용 기간을 계산한다','유물 위치가 바뀌는 여러 기제를 예로 들어 추론의 전제를 설명합니다.']]],
    ['l2','청해 맥락 이해','listen','Student: My questionnaire found that most respondents use the study hall at night. Professor: Where did you distribute it? Student: In the study hall after eight. Professor: Then your finding describes people who were there at that time. To estimate use across the whole student body, you need a sampling plan that also reaches daytime users and nonusers.',[
      ['설문 결과의 핵심 한계는?','야간 이용자를 주로 만나는 방식으로 응답자를 골랐다','질문지가 낮에만 인쇄됐다','응답자가 전혀 없었다','모든 학생이 답했다','응답자를 모집한 장소·시간이 결과의 대표성을 제한합니다.'],
      ['전체 학생의 이용을 추정하려면 필요한 것은?','낮 이용자와 비이용자에게도 닿는 표집','같은 야간 장소에서만 더 많은 응답 수집','비이용자 응답을 모두 삭제','질문지에서 조사 장소를 숨기기','규모만 늘려도 같은 편향이 남을 수 있으므로 관측 범위를 바꿔야 합니다.']]]
  ]);
  addSets('toefl',3,[
    ['v1','문맥 어휘','read','A town\'s early investment in narrow tram tracks created a persistent constraint. New vehicles had to fit the existing network. Even after wider designs became common elsewhere, replacing the local system would have required coordinated changes to streets, stations, and repair facilities.',[
      ['문맥에서 persistent의 뜻은?','오랫동안 계속되는','우연히 한 번 생기는','눈에 보이지 않는','쉽게 취소되는','초기 선택이 이후의 차량 도입에도 계속 영향을 주므로 지속적인이라는 뜻입니다.'],
      ['문맥에서 coordinated의 뜻은?','서로 맞추어 함께 진행하는','개별적으로 무관하게 일어나는','이미 불필요해진','가격만 낮추는','거리·역·정비시설을 서로 맞물리게 바꿔야 한다는 시스템적 의미입니다.']]],
    ['v2','문맥 어휘','read','The model represents households as identical decision makers. This simplification isolates the effect of energy prices, but it obscures differences in building quality. The authors therefore caution against interpreting the model\'s average response as a forecast for every neighborhood.',[
      ['문맥에서 isolates의 뜻은?','다른 요인과 분리해 살펴보게 한다','관측 자료를 완전히 삭제한다','원인을 입증하지 않고 확정한다','모든 가구를 물리적으로 이동시킨다','단순화를 통해 가격 효과를 다른 차이에서 떼어 살펴보는 분석적 의미입니다.'],
      ['문맥에서 obscures의 뜻은?','잘 드러나지 않게 한다','더 정확히 측정한다','완전히 보상한다','자동으로 설명한다','가구를 동일하게 표현해 건물 품질 차이가 모형에서 가려진다는 뜻입니다.']]],
    ['r1','독해 세부 정보','read','An ecologist measured stream temperature above and below a shaded section. Readings were taken at the same hour for twelve clear days. The shaded section was cooler at noon, but the difference was smaller before sunrise. Flow rate was recorded because moving water transports heat into and out of the shaded stretch.',[
      ['두 지점의 온도 차이가 더 작았던 시점은?','해 뜨기 전','정오','그늘이 완전히 사라진 날만','측정하지 않은 겨울','본문은 before sunrise에 차이가 더 작았다고 명시합니다.'],
      ['유속을 기록한 이유는?','물이 구간 안팎으로 열을 운반하기 때문에','그늘의 나무 수를 직접 세기 때문에','온도계의 가격을 결정하기 때문에','맑은 날 수를 줄이기 위해','그늘 자체의 효과 외에 물의 열 운반이 영향을 줄 수 있어 유속도 기록합니다.']]],
    ['r2','독해 세부 정보','read','Participants judged the brightness of identical gray squares placed on light or dark backgrounds. The study varied only the background in the main comparison. A separate calibration task checked whether participants could distinguish genuinely different squares when the backgrounds were the same. Responses in that task were not treated as evidence for the background effect.',[
      ['주 비교에서 바꾼 것은?','배경의 밝기','정사각형의 실제 회색 농도','참가자의 시력 기록','응답 장치 종류','identical squares의 배경만 다르게 해 배경 효과를 조사합니다.'],
      ['별도 보정 과제의 역할은?','실제 밝기 차이를 구별할 수 있는지 확인한다','주 비교의 배경 효과를 그대로 반복 집계한다','모든 사각형을 같은 배경에 영구 고정한다','회색 농도를 측정에서 제외한다','동일 배경에서 서로 다른 사각형을 식별하는 능력을 확인하는 별도 검사입니다.']]],
    ['i1','독해 추론','read','A coastal town built a wall after repeated flooding. Development then expanded behind the wall, increasing the number of properties exposed if the wall failed. The wall reduced ordinary flooding, yet the growing concentration of buildings made failure more consequential. The author presents protection and exposure as interacting processes.',[
      ['이 사례가 보여 주는 관계는?','보호 조치가 이후의 위험 노출 행동에도 영향을 줄 수 있다','방벽은 일상적인 홍수를 전혀 줄이지 못했다','개발은 방벽과 아무 관계가 없다고 입증됐다','건물이 늘면 방벽이 자동으로 높아진다','일상 피해 감소와 방벽 뒤 개발 확대가 함께 진행되는 피드백을 설명합니다.'],
      ['실패 시 피해를 평가할 때 함께 봐야 하는 것은?','방벽 뒤 자산의 증가','방벽 이름의 길이','벽을 처음 칠한 색','마을 홍보 문구의 수','실패 확률뿐 아니라 실패 때 노출되는 자산·건물의 규모도 결과에 영향을 줍니다.']]],
    ['i2','독해 추론','read','Two learning tools produced equal average test scores, but their score distributions differed. One tool helped initially low-scoring students while slightly lowering scores among the highest-scoring students. The researchers argued that a choice between tools requires an explicit educational objective, not merely comparison of overall averages.',[
      ['전체 평균만으로 선택하기 어려운 이유는?','서로 다른 학생 집단에 미치는 효과가 가려지기 때문에','평균 점수를 계산할 수 없기 때문에','모든 학생이 같은 점수를 받았기 때문에','어느 도구도 실제로 사용하지 않았기 때문에','같은 평균 속에 집단별 이익과 손해가 공존해 목표에 따라 평가가 달라집니다.'],
      ['저자가 요구하는 추가 판단은?','어떤 교육 성과를 우선할지 정하는 것','평균이 같은 자료를 전부 버리는 것','학생을 무작위로 제외하는 것','높은 점수의 정의를 숨기는 것','explicit educational objective가 도구 선택을 위한 가치·목적 기준입니다.']]],
    ['l1','청해 맥락 이해','listen','Professor: A model that fits last year\'s traffic may still fail after a new bridge opens. Drivers adjust routes in response to the bridge, so the relationships estimated under the old network may change. That does not make the earlier model useless. It tells us to distinguish describing one system from predicting a reorganized system.',[
      ['새 다리 이후 기존 모형이 실패할 수 있는 이유는?','운전자의 경로 선택 관계가 바뀔 수 있어서','작년 자료가 모두 조작돼서','교통량은 어떤 방식으로도 측정할 수 없어서','새 다리가 차량 이동을 금지해서','구조 변화가 기존 추정 관계를 바꿀 수 있다는 점입니다.'],
      ['교수의 기존 모형에 대한 평가는?','이전 시스템 설명에는 유용하지만 새 시스템 예측에는 점검이 필요하다','모든 상황에서 무조건 쓸모없다','새로운 구조에서도 정확성이 자동 보장된다','설명과 예측은 언제나 같은 과제다','과거 기술과 구조 변화 이후 예측이라는 사용 목적을 구분합니다.']]],
    ['l2','청해 맥락 이해','listen','Student: The exhibit attracted more visitors after we added interactive screens. Professor: Did opening hours change? Student: They were extended at the same time. Professor: Then the attendance increase alone cannot separate the effects. You might examine visits per open hour, though even that measure could be affected by when the extra hours occurred.',[
      ['방문자 증가를 화면 효과로만 해석하기 어려운 이유는?','운영시간도 동시에 늘었기 때문에','화면이 전혀 설치되지 않았기 때문에','방문 횟수를 기록하지 않았기 때문에','전시가 이미 끝났기 때문에','동시 변경인 운영시간이 대안 설명이 됩니다.'],
      ['시간당 방문 수에 대한 교수의 견해는?','도움은 되지만 추가 운영시간의 배치도 고려해야 한다','모든 인과 문제를 완전히 해결한다','항상 총방문자 수와 같은 값이다','원래 운영시간 정보 없이 계산한다','though even that 이하의 한정을 반영합니다. 분모를 보정하는 것만으로 모든 문제가 사라지지는 않습니다.']]]
  ]);
  addSets('toefl',4,[
    ['v1','문맥 어휘','read','Households chose whether to join the energy program, making participation endogenous to their motivation to conserve. Comparing participants with nonparticipants therefore does not by itself reveal what participants would have consumed in the program\'s absence. That unobserved alternative is the relevant counterfactual.',[
      ['문맥에서 endogenous의 의미는?','분석 결과와 관련된 체계 내부 요인에 좌우되는','외부에서 완전히 무작위로 주어진','관측자가 정확히 고정한','정책 시행보다 반드시 나중인','참가 선택이 절약 동기와 관련돼 비교 결과에도 영향을 주는 내부 선택 문제를 뜻합니다.'],
      ['문맥에서 counterfactual의 의미는?','실제로 일어나지 않은 대안 조건의 결과','관측된 모든 결과의 단순 합','의도적으로 조작한 거짓 숫자','정책 참가자의 현재 주소','프로그램이 없었을 경우의 소비라는 관측되지 않은 대안 상태입니다. 사실과 반대라는 일상적 의미만으로 거짓 자료라 해석하면 안 됩니다.']]],
    ['v2','문맥 어휘','read','Three reconstructions appeared to provide convergent evidence for a drought. Yet all relied on the same tree-ring chronology to assign dates. Agreement in timing was consequently not wholly independent: a dating error in that chronology would propagate through all three reconstructions.',[
      ['문맥에서 convergent의 뜻은?','같은 결론을 향해 모이는','서로 무관한 주제로 흩어지는','시간을 거슬러 사라지는','측정값이 항상 완전히 같은','세 재구성이 같은 가뭄 해석을 지지하는 방향으로 모였다는 뜻이며 값 전체가 동일하다는 뜻은 아닙니다.'],
      ['문맥에서 propagate의 뜻은?','여러 결과로 퍼져 이어지다','원래 자료에서만 멈추다','정확한 연대를 자동 확정하다','독립성을 새로 보장하다','공통 연대 기준의 오류가 그것을 쓰는 재구성들에 전달된다는 의미입니다.']]],
    ['r1','독해 세부 정보','read','A trial randomly assigned invitations to a tutoring program. Some invited students did not attend, while a few uninvited students obtained tutoring elsewhere. The main analysis compared outcomes by original invitation status. A separate analysis of attendance required additional assumptions because attending itself was not randomly assigned.',[
      ['주 분석에서 집단을 나눈 기준은?','최초의 무작위 초대 여부','실제 출석 횟수만','사후 성적 순위','학생이 선택한 교사','main analysis는 original invitation status를 기준으로 한다고 명시합니다.'],
      ['출석 여부별 분석에 추가 가정이 필요한 이유는?','출석 자체는 무작위로 배정되지 않았기 때문에','초대 자체도 기록하지 않았기 때문에','모든 학생이 같은 횟수로 참석했기 때문에','외부 과외가 금지됐기 때문에','무작위인 초대와 실제로 선택한 출석을 구분하는 문제입니다.']]],
    ['r2','독해 세부 정보','read','A satellite temperature study retained observations only on cloud-free afternoons. Neighborhood averages were weighted by land area rather than population. The authors reported surface temperature, not the temperature people experienced indoors or in shaded streets, and flagged these distinctions when discussing heat exposure.',[
      ['포함된 관측의 시간·기상 조건은?','구름 없는 오후','비 오는 밤','모든 시간과 모든 날씨','구름 낀 새벽만','cloud-free afternoons라는 자료 선택 기준을 확인합니다.'],
      ['평균 계산에 사용한 가중 기준은?','토지 면적','거주 인구','실내 체류 시간','가로수의 높이','weighted by land area이며 인구 가중이 아닙니다. 따라서 주민 체감 노출과 바로 같게 볼 수 없습니다.']]],
    ['i1','독해 추론','read','A city evaluated bicycle lanes by comparing treated streets with nearby untreated streets. However, cyclists could shift from untreated streets to the new lanes. A decline in bicycle counts on comparison streets might therefore reflect displacement rather than an independent background trend. The report recommended examining the connected network as well as individual streets.',[
      ['인접 비교 도로를 완전히 독립적이라고 보기 어려운 이유는?','신설 자전거도로가 비교 도로의 이용에도 영향을 줄 수 있어서','도로 이름이 서로 비슷해서','비교 도로에는 차량이 전혀 없어서','새 도로의 위치를 기록하지 않아서','처치의 효과가 비교집단에 파급되는 간섭·이동 문제입니다.'],
      ['연결망 전체를 보자는 권고의 목적은?','도로 간 이동과 전체 이용 증가를 구별하려고','모든 구간의 수를 동일하게 만들려고','비교 도로를 지도에서 지우려고','자전거 이용자의 출신지를 확정하려고','한 도로의 증가가 다른 도로에서 옮겨 온 것인지, 전체 수요 증가인지 더 넓게 파악합니다.']]],
    ['i2','독해 추론','read','A collection of letters suggests that a new writing practice spread first among officials. But officials\' papers were systematically archived, while private correspondence was rarely retained. The historian argues that the apparent sequence may partly reflect unequal survival of evidence, and seeks dated inscriptions outside official institutions.',[
      ['관측된 전파 순서의 대안 설명은?','집단별 기록 보존 비율의 차이','모든 개인 편지가 공문서보다 늦게 쓰였다는 사실','새 관행이 실제로 전혀 사용되지 않았다는 확정','문자의 모양이 항상 같았다는 사실','공식 기록이 더 잘 남아 선행 사용처럼 보일 수 있다는 보존 편향입니다.'],
      ['비공식 기관 밖의 연대가 있는 비문을 찾는 이유는?','공식 문서에 치우친 증거를 다른 자료로 점검하려고','연대를 더 이상 비교하지 않으려고','사적인 사용 가능성을 배제하려고','편지의 작성자를 모두 공무원으로 바꾸려고','다른 보존 경로를 가진 자료를 통해 관측 순서가 편향에 좌우됐는지 확인하려는 것입니다.']]],
    ['l1','청해 맥락 이해','listen','Professor: The restoration project lowered average sediment in the river, but the sampling stations were moved away from tributary mouths during the project. Those mouths previously produced the highest readings. We should not simply discard the result; we should reconstruct the old locations or explicitly compare the subset of stations whose locations did not change.',[
      ['평균 감소의 해석에서 확인할 것은?','표본 지점 변경의 영향','강 이름의 변경','복원 사업의 홍보 예산만','측정 기록의 글꼴','높은 값이 나오던 지점이 빠져 평균이 낮아졌을 수 있으므로 위치 변경을 점검합니다.'],
      ['교수가 제시한 대안 분석은?','위치가 변하지 않은 지점을 비교한다','새로운 낮은 값만 남긴다','모든 결과를 사실로 확정한다','기존 위치의 흔적을 없앤다','unchanged locations의 부분집합을 비교하거나 이전 위치를 재구성하자는 방법입니다.']]],
    ['l2','청해 맥락 이해','listen','Student: Both dictionaries list the expression as formal. Can I call that independent confirmation? Professor: Check their sources. If one copied the entry from the other, the agreement adds little. A collection of dated examples from different speakers would provide a different kind of support, though you would still need to define what counts as formal use.',[
      ['사전 두 권의 일치만으로 독립 확인이라 하기 어려운 이유는?','한쪽이 다른 쪽의 항목을 복사했을 수 있어서','사전은 어떤 증거도 제공하지 않아서','두 사전의 표지가 달라서','표현이 여러 글자로 이루어져서','자료 간 의존성을 확인해야 증거 수를 과대평가하지 않습니다.'],
      ['실제 사용 예를 모아도 남는 과제는?','격식 있는 사용의 판정 기준을 정한다','예문의 날짜를 모두 지운다','화자를 한 명으로 제한한다','두 사전을 반드시 같은 책으로 합친다','독립적 사용 자료를 늘려도 formal을 무엇으로 판정할지는 별도 조작화가 필요합니다.']]]
  ]);
  addSets('toefl',5,[
    ['v1','문맥 어휘','read','A measurement is not uninterpreted access to an object. Calibration, category boundaries, and decisions about acceptable noise mediate the reported result. Making these decisions explicit does not eliminate judgment; it renders the judgment contestable by allowing others to examine and revise its grounds.',[
      ['문맥에서 mediate의 뜻은?','결과가 형성되는 과정을 매개하다','대상의 존재를 완전히 부정하다','결과를 판단 없이 그대로 복사하다','모든 차이를 평균으로 없애다','보정·분류·잡음 기준이라는 판단이 보고 결과를 형성하는 데 개입한다는 의미입니다.'],
      ['문맥에서 contestable의 뜻은?','근거를 검토하며 이의를 제기할 수 있는','어떤 반론도 허용하지 않는','필연적으로 틀린','누구도 재현할 수 없는','판단의 근거를 공개하면 타인이 검토·수정할 수 있다는 논지입니다.']]],
    ['v2','문맥 어휘','read','The theory was underdetermined by the available observations: several incompatible mechanisms reproduced the same pattern. An auxiliary assumption favored one mechanism, but the apparent decisiveness depended on that assumption. The authors distinguished empirical fit from uniquely warranted explanation.',[
      ['문맥에서 underdetermined의 뜻은?','관측만으로 하나로 결정되지 않는','모든 관측과 완전히 모순되는','이미 유일하게 입증된','관측이 필요 없는','양립할 수 없는 여러 기제가 같은 양상을 재현하므로 자료만으로 하나를 고를 수 없습니다.'],
      ['문맥에서 warranted의 뜻은?','충분한 근거로 정당화된','가격이 할인된','관측 전에 비밀로 정한','시간상 가장 최근인','잘 맞는 것과 유일한 설명으로 정당화되는 것은 다르다는 인식론적 의미입니다.']]],
    ['r1','독해 세부 정보','read','In a sensitivity analysis, the estimated effect remained positive under most specifications but crossed zero when unobserved selection was allowed to exceed a stated threshold. The authors did not average these specifications into a single probability. Instead, they reported which assumptions sustained the sign and where the conclusion became indeterminate.',[
      ['추정 효과의 부호가 불확정해진 조건은?','비관측 선택이 제시된 문턱보다 크도록 허용한 경우','모든 사양에서 항상','표본 수가 명시적으로 두 배인 경우','모든 가정을 제거해 확률을 평균낸 경우','특정 선택 강도 문턱 이후0을 가로지른다는 조건을 정확히 읽습니다.'],
      ['저자들이 보고한 방식은?','어떤 가정에서 결론이 유지되는지 구분했다','모든 사양을 단일 확률로 평균냈다','불확정한 사양을 기록 없이 삭제했다','긍정적인 결과만 독립 실험이라고 셌다','단일 확률을 만들지 않고 결론을 유지하는 가정의 범위를 제시했습니다.']]],
    ['r2','독해 세부 정보','read','The archive released a machine-readable catalogue with two distinct uncertainty fields. One described uncertainty about an object\'s date; the other described confidence that the catalogue entry referred to the photographed object. Missing values were distinguished from low-confidence estimates. Users could filter either field without automatically filtering the other.',[
      ['두 불확실성 항목이 구별하는 것은?','대상의 연대와 기록·사진의 대응 확신','대상의 가격과 전시장 크기','저자의 나이와 독자의 나이','자료의 길이와 파일 크기만','날짜 추정과 해당기록이 해당사진을 지칭하는지의 연결 신뢰도를 분리했습니다.'],
      ['필터 기능에 관해 명시된 것은?','한 항목을 걸러도 다른 항목은 자동으로 걸러지지 않는다','모든 결측값은 낮은 확신값과 같다','날짜가 불확실하면 사진은 항상 잘못 연결됐다','두 항목을 반드시 동시에 삭제한다','either field without automatically filtering the other라는 독립 필터 규칙과 결측 구별을 읽습니다.']]],
    ['i1','독해 추론','read','Two simulation models reproduce the same seasonal cycle. One encodes the cycle through fixed calendar rules; the other generates it from interactions among temperature, resources, and movement. A successful fit alone cannot establish that the second model has captured the real mechanism. Tests under conditions that separate the models\' predictions would be more informative.',[
      ['두 번째 모형의 기제가 실제라고 단정할 수 없는 이유는?','다른 구조의 모형도 같은 관측 양상을 맞추기 때문에','상호작용 모형은 원래 검증할 수 없기 때문에','계절 주기가 관측되지 않았기 때문에','첫 모형이 모든 상황에서 참으로 확정됐기 때문에','같은 적합도를 여러 기제가 낳는 등가성을 지적하며 적합만으로 실제기제를 식별하지 않습니다.'],
      ['더 판별력 있는 검증은?','두 모형의 예측이 달라지는 조건에서 시험한다','이미 둘 다 맞춘 계절 자료만 계속 복제한다','두 모형을 같은 이름으로 바꾼다','더 복잡한 모형을 근거 없이 채택한다','관측적으로 갈라지는 예측을 통해 대안을 구별해야 합니다.']]],
    ['i2','독해 추론','read','A standardized exam makes applicants comparable by asking everyone to perform the same tasks. Yet comparability is achieved partly by deciding which differences in preparation and access will be ignored. The author does not propose abandoning common assessments. She argues that their fairness must be evaluated alongside the exclusions that make standardization possible.',[
      ['저자의 핵심 입장은?','공통 평가의 장점과 그 비교를 가능하게 한 제외 조건을 함께 검토해야 한다','공통 과제는 어떤 비교도 만들지 못한다','모든 준비 차이는 점수에 자동 반영된다','표준화를 전면 폐기하는 것만이 해결책이다','공통평가를 인정하면서 무시되는 차이를 함께 평가하자는 조건부·비판적 입장입니다.'],
      ['여기서 comparability를 다룬 방식은?','선택과 배제를 통해 만들어지는 성질로 본다','어떤 결정과도 무관한 자연적 동일성으로 본다','오직 시험 시간의 길이로 정의한다','수험자 수와 완전히 같은 의미로 쓴다','무엇을 같게 하고 무엇을 무시할지 결정하여 비교 가능성을 구성한다는 논리입니다.']]],
    ['l1','청해 맥락 이해','listen','Professor: Calling a classification objective can mean two things. It may mean different observers apply its rules consistently, or it may mean the categories adequately represent the phenomenon. A perfectly reliable coding scheme can still omit a distinction crucial to the research question. Agreement among coders therefore supports consistency, not automatically the adequacy of the categories.',[
      ['교수가 구별하는 것은?','규칙 적용의 일관성과 범주의 적절성','조사자의 수와 문장의 길이','자료 보관과 자료 삭제','모든 객관성과 모든 주관성의 완전한 동일성','코더 일치가 주는 신뢰도와 범주가 현상을 잘 대표하는 타당성을 구분합니다.'],
      ['코더 간 높은 일치만으로 보장되지 않는 것은?','연구 질문에 필요한 구별을 범주가 포착한다','코더들이 같은 규칙을 일관되게 쓴다','코딩 일치도를 조사할 수 있다','규칙을 여러 관측자가 적용한다','중요한 차이를 누락한 규칙도 일관되게 적용될 수 있다는 반례가 핵심입니다.']]],
    ['l2','청해 맥락 이해','listen','Student: Our review finds six papers supporting the claim. Professor: Are they six independent tests? Student: Four analyze the same dataset, and two use a later survey. Professor: Then organize the evidence by underlying data and assumptions as well as by publication. Six papers may represent fewer distinct opportunities for the claim to fail.',[
      ['교수가 논문 수 외에 분류하라는 기준은?','기초 자료와 가정의 공유 여부','논문 표지의 색상','저자 이름의 길이','자료를 인용한 문장 수만','독립적 검증 기회의 수를 파악하려면 출판물 수와 데이터·가정의 의존성을 구별해야 합니다.'],
      ['마지막 발언의 의미는?','논문 수가 실제 독립 검증 기회의 수를 과장할 수 있다','공유 자료를 사용한 논문은 모두 허위다','논문이 여섯 개면 반드시 여섯 번 반증됐다','최신 설문 하나가 이전 논문을 자동 무효화한다','같은자료를 반복분석한 출판물은 별개의 실패 가능성을 충분히 제공하지 못할 수 있다는 뜻입니다.']]]
  ]);
  const addTasks=(levelIndex,rows)=>{
    const tier=window.MALSSI_COURSES.find(c=>c.id==='toefl').levels[levelIndex];
    for(const [code,skill,kind,prompt,context,model,criteria,audio] of rows) {
      const setId=`exam-toefl-${levelIndex+1}-${code}`;
      tier.items.push({id:`${setId}-1`,skill,setId,kind,prompt,context,model,criteria,
        ...(audio?{audio}:{}),explain:'이 과제는 독자 제작 재연습입니다. 모범 응답은 가능한 답의 한 예이며, 표현을 그대로 외우기보다 과제의 정보·근거·상대방을 충족하는지 기준으로 확인하세요.'});
    }
  };
  addTasks(0,[
    ['repeat-a','따라 말하기','speak','음성을 듣고 같은 내용을 또렷하게 따라 말하세요.','상황: 안내 데스크에서 학습실 운영시간을 알려 줍니다.','The study room closes at six today, but it will stay open until eight tomorrow.',['두 날짜의 마감 시각을 바꾸지 않았다','but 뒤 대조를 자연스럽게 이어 말했다','단어를 빠뜨리지 않고 또렷하게 말했다'],'The study room closes at six today, but it will stay open until eight tomorrow.'],
    ['repeat-b','따라 말하기','speak','음성을 듣고 같은 내용을 또렷하게 따라 말하세요.','상황: 동아리 답사에 필요한 준비물을 안내합니다.','Bring a notebook on the field trip, and leave enough space in your bag for the sample box.',['수첩과 상자 관련 정보를 모두 말했다','and 앞뒤의 흐름을 유지했다','sample box까지 분명히 전달했다'],'Bring a notebook on the field trip, and leave enough space in your bag for the sample box.']
  ]);
  addTasks(1,[
    ['email-a','이메일 쓰기','write','실습 담당자에게 70~110단어의 이메일을 쓰세요.','처음 예약한 현미경 교육은 화요일10시입니다. 필수 수업과 겹칩니다. 금요일 오후의 대체 교육 가능 여부, 변경 절차, 미리 볼 자료를 문의하세요. 사실을 보태야 하면 가상의 세부임을 일관되게 유지하세요.','Dear Lab Coordinator, I am registered for the microscope training at ten on Tuesday, but a required class now meets at the same time. Would it be possible to attend a session on Friday afternoon instead? Please let me know whether I should change the booking online or contact you directly. I would also appreciate any introductory material I can review before the training. Thank you for your help. Best regards, Mina',['기존 일정과 변경 이유를 밝혔다','금요일 오후 가능 여부와 절차를 물었다','사전 자료 요청과 정중한 마무리를 포함했다']],
    ['email-b','이메일 쓰기','write','학생 행사 담당자에게 70~110단어의 이메일을 쓰세요.','수요일 문화 행사 발표자로 등록했습니다. 행사장 위치 안내가 두 문서에서 다릅니다. 정확한 장소, 도착해야 할 시각, 발표 파일 전달 방법을 문의하세요.','Dear Events Team, I am one of the speakers at Wednesday\'s cultural event. The registration email lists Hall B, while the schedule on the website lists Room 204. Could you confirm which location I should use? Please also tell me what time speakers should arrive and how I should send my presentation file. I would like to check the equipment before the audience enters. Thank you for clarifying these details. Best regards, Joon',['서로 다른 장소 안내를 구체적으로 비교했다','장소·도착 시각·파일 전달 방법을 모두 물었다','상대가 답하기 쉬운 정중한 문장으로 썼다']]
  ]);
  addTasks(2,[
    ['interview-a','인터뷰 응답','speak','질문에 40~60초 동안 답하세요.','인터뷰 질문: 새로운 내용을 배울 때 혼자 먼저 시도하는 편인가요, 설명을 먼저 듣는 편인가요? 자신의 선호와 구체적인 경험을 들어 설명하세요.','I prefer a short explanation before trying something new. When I first used a microscope, the safety demonstration helped me avoid damaging the slide. After that introduction, working independently helped me notice what I still did not understand. So I do not want a long lecture, but I find a brief starting explanation useful. I also write down one question during the explanation, which gives me a clear goal for my first attempt.',['선호를 직접 답했다','구체적 경험과 이유를 연결했다','다른 접근이 유용한 조건도 구분했다']],
    ['interview-b','인터뷰 응답','speak','질문에 40~60초 동안 답하세요.','인터뷰 질문: 팀 프로젝트에서 역할을 빨리 나누는 것과 먼저 함께 계획하는 것 중 무엇을 선호하나요? 경험을 근거로 설명하세요.','I prefer planning together briefly before dividing the work. In one class project, we divided the sections immediately and later discovered that two people had collected the same information. A shared outline would have prevented that. Once everyone understands the goal and the connections between sections, assigning separate tasks becomes much more effective. Planning does not need to take most of the meeting; even ten minutes can make the later work more coherent.',['두 방식 중 선호를 밝혔다','경험이 선호를 뒷받침한다','공동 계획과 역할 분담의 관계를 설명했다']]
  ]);
  addTasks(3,[
    ['repeat-c','따라 말하기','speak','음성을 듣고 문장의 조건과 대조를 유지해 따라 말하세요.','상황: 연구 발표자가 관찰 결과의 범위를 설명합니다.','Although the two groups received the same materials, their opportunities to practice outside the classroom were not controlled.',['although의 대조 구조를 유지했다','same materials와 outside the classroom을 분명히 말했다','not을 빠뜨려 의미를 뒤집지 않았다'],'Although the two groups received the same materials, their opportunities to practice outside the classroom were not controlled.'],
    ['repeat-d','따라 말하기','speak','음성을 듣고 문장의 조건과 대조를 유지해 따라 말하세요.','상황: 박물관 연구자가 기록의 한계를 설명합니다.','The catalogue records where the objects were found, but it does not establish that they were originally used in those locations.',['발견 위치와 원래 사용 위치를 구별해 말했다','does not을 정확히 전달했다','문장 끝까지 의미 단위로 이어 말했다'],'The catalogue records where the objects were found, but it does not establish that they were originally used in those locations.']
  ]);
  addTasks(4,[
    ['discussion-a','학술 토론','write','토론에 참여하는 100~150단어의 글을 쓰세요.','교수: 대학은 수업 녹화본을 모든 강의에 제공해야 할까요? 학생A는 복습·접근성 향상을 지지하고, 학생B는 출석 감소와 사생활 노출을 우려합니다. 두 입장 중 한 주장에 반응하고 자신의 근거·조건을 제시하세요.','I support making recordings available, but the policy should distinguish lectures from sensitive discussions. Recordings help students review difficult explanations and can improve access when illness prevents attendance. Still, the privacy concern is real in classes where students discuss personal experiences. Universities could record the instructor\'s presentation while pausing during those discussions, with captions and a clear limit on sharing. Attendance should also serve a purpose beyond receiving information, such as collaborative analysis. Students should also know when recording is active and have a meaningful way to raise concerns before their contributions are stored. Under that approach, recordings support learning without treating every classroom interaction as material for permanent storage.',['다른 참가자의 논점에 실제로 반응했다','자신의 근거를 구체적으로 발전시켰다','조건·한계를 포함해 주장 범위를 조절했다']],
    ['discussion-b','학술 토론','write','토론에 참여하는 100~150단어의 글을 쓰세요.','교수: 도시가 공공도서관의 야간 운영을 늘리는 것이 좋을까요? 학생A는 직장인의 접근성을, 학생B는 적은 방문객 대비 인건비를 강조합니다. 한 입장에 응답하고 평가 기준이나 대안을 제시하세요.','The cost concern deserves attention, but raw visitor numbers are not the only useful measure. An evening hour may serve people who cannot visit at any other time, so its value differs from adding another busy afternoon hour. I would begin with a limited trial on two evenings and record both attendance and whether users have alternative access. Partnering with nearby community services could also share staffing costs. If the trial mainly shifts existing visitors to later hours, expansion may be hard to justify. If it reaches excluded groups, the case is stronger. Such an evaluation would make the trade-off visible instead of assuming that every additional opening hour has identical benefits.',['비용 또는 접근성 논점에 응답했다','자료로 판단할 기준이나 시험 방법을 제안했다','효과가 다른 경우 결론도 달라질 수 있음을 밝혔다']]
  ]);
  addTasks(5,[
    ['email-c','이메일 쓰기','write','공동 연구자에게 90~130단어의 이메일을 쓰세요.','초안 표의 응답자 수와 부록의 응답자 수가 다릅니다. 원자료 정의를 함께 확인하고, 수정본 일정과 그동안 발표에서 사용할 잠정 표현을 제안하세요.','Dear Alex, I noticed that the response count in Table 2 differs from the count in the appendix. Before changing either figure, could we check whether one includes partial responses and the other includes only completed questionnaires? I suggest reviewing the original coding notes together tomorrow and circulating a corrected draft by Friday. Until we resolve the discrepancy, we could describe the pattern as preliminary and avoid quoting a precise percentage in the presentation. I have attached both versions for comparison. Please let me know whether that schedule works for you. Best, Mina',['불일치를 단정적 비난 없이 특정했다','정의 확인과 수정 일정을 제안했다','확인 전 발표의 단정 수준을 조절했다']],
    ['email-d','이메일 쓰기','write','자료 보관 담당자에게 90~130단어의 이메일을 쓰세요.','재현 연구를 위해 공유 자료를 받았습니다. 변수 설명 일부가 없고 사용 허가 범위가 불명확합니다. 누락 설명과 공개 가능한 결과의 범위를 묻고, 답변 전 어떻게 처리할지 알리세요.','Dear Data Manager, Thank you for providing the dataset for our replication project. Two variables are not defined in the accompanying documentation, and I am unsure whether the permission covers publishing derived summary tables. Could you send the missing definitions and clarify which outputs may be shared publicly? While awaiting your guidance, we will keep the files within the approved team and prepare the analysis code without releasing results. A clarification this week would help us maintain our planned review schedule. Please let me know if a separate permission form is required. Thank you for your assistance. Best regards, Joon',['누락된 정의와 허가 문제를 구별했다','공개 가능한 결과 범위를 구체적으로 물었다','답변 전의 보수적 작업 방식을 밝혔다']],
    ['interview-c','인터뷰 응답','speak','질문에 50~70초 동안 답하세요.','인터뷰 질문: 한때 믿었던 설명을 새 정보 때문에 바꾼 경험이 있나요? 어떤 정보가 왜 판단을 바꿨는지 설명하세요.','I once thought that a longer study session always meant better preparation. Then I recorded what I could recall a day later and noticed that shorter sessions with retrieval practice worked better for me. That record changed my interpretation because it measured retained knowledge rather than time spent. I would not assume the same schedule suits everyone, but the experience taught me to compare the outcome I care about with the indicator I normally use.',['기존 믿음과 바뀐 판단을 구별했다','어떤 증거가 왜 관련되는지 설명했다','개인 경험을 과도하게 일반화하지 않았다']],
    ['interview-d','인터뷰 응답','speak','질문에 50~70초 동안 답하세요.','인터뷰 질문: 빠른 결정이 필요한 상황에서 불확실성을 어떻게 다루나요? 실제 또는 가능한 사례와 판단 기준을 설명하세요.','I separate decisions that are easy to reverse from decisions that create lasting consequences. For example, if a group is choosing a temporary meeting time, a quick trial is reasonable. But when a decision involves publishing uncertain research findings, I would verify the main claims and clearly state what remains unresolved. This does not eliminate uncertainty. It matches the amount of checking to the consequences of being wrong and leaves room to revise the decision.',['불확실성 처리 원칙을 밝혔다','구체적인 사례에 기준을 적용했다','완전한 확실성이 가능하다고 과장하지 않았다']]
  ]);
})();
