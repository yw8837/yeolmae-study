// Original situation cards. Each group contains two exact deck terms, then scenes.
window.RecallScenes ||= {};
window.RecallScenes.en = [
  ['I', 'you',
    ['남는 공연 표', '친구가 남는 공연 표를 보여 줘요. 내가 갖고 싶다고 말해요.', '＿ want it!', 0, '나 그거 갖고 싶어!', '‘내가’는 I, ‘네가’는 you예요. it은 공연 표를 가리켜요.'],
    ['깜짝 초대', '친구가 “누가 저녁 살 거야?”라고 물어요. 내가 사겠다고 해요.', '＿ will pay.', 0, '내가 낼게.', '‘내가’ 낼 땐 I, ‘네가’ 낼 땐 you를 써요.'],
    ['첫 승리', '게임에서 이긴 친구를 보며 “네가 이겼어!”라고 해요.', '＿ won!', 1, '네가 이겼어! 한 판 더 할까?', '눈앞의 상대를 가리킬 때는 you예요.'],
    ['우산 아래', '비 맞는 친구에게 “넌 내 우산 써도 돼. 나는 여분이 있어.”라고 권해요.', '＿ can use my umbrella. I have a spare.', 1, '내 우산 써도 돼. 나는 여분이 있어.', '우산을 빌려줄 상대에게 말하므로 you예요.']
  ],
  ['he', 'she',
    ['화가 난 남동생', '남동생이 지갑을 두고 왔어요. 친구에게 남동생 얘기를 해요.', '＿ left his wallet at home.', 0, '그 애는 지갑을 집에 두고 왔어.', '남동생을 대신 가리키는 주어는 he예요.'],
    ['언니의 무대', '무대 위에 있는 내 언니를 친구에게 소개해요.', '＿ is my sister.', 1, '저 사람이 우리 언니야. 이제 노래 시작한다!', '언니를 가리키는 주어는 she예요.']
  ],
  ['eleven', 'twelve',
    ['늦은 브런치', '시계가 11시를 가리켜요. 배고픈 친구에게 시간을 알려줘요.', 'It is ＿ already.', 0, '벌써 열한 시네. 이제 아침 겸 점심 먹자!', '11은 eleven, 12는 twelve예요.'],
    ['열쇠 번호', '숙소 사물함 열쇠에 11이 적혀 있어요. 번호를 말해요.', 'My locker number is ＿.', 0, '내 사물함은 11번이야. 가방부터 넣자.', '번호 11을 영어로 읽으면 eleven이에요.'],
    ['한 다스 선물', '달걀 한 다스를 샀어요. 한 다스는 12개라고 알려줘요.', 'There are ＿ eggs in this box.', 1, '이 상자에는 달걀이 열두 개 있어.', '한 다스는 twelve, 즉 12개예요.'],
    ['정오의 약속', '친구와 낮 12시에 만나기로 했어요. 약속 시간을 확인해요.', 'See you at ＿ noon.', 1, '정오 열두 시에 보자. 점심은 같이 먹자!', '정오인 낮 12시는 twelve noon이라고 해요.']
  ],
  ['thirteen', 'fourteen',
    ['하나 빠진 스탬프', '스탬프가 14개면 선물을 받아요. 지금은 한 개 부족해요.', 'I have ＿ stamps.', 0, '스탬프가 열세 개 있어. 하나만 더 모으면 돼!', '14보다 하나 작은 수 13은 thirteen이에요.'],
    ['마지막 좌석', '공연 티켓에 좌석 번호 14가 적혀 있어요. 안내원에게 말해요.', 'My seat number is ＿.', 1, '제 좌석은 14번이에요. 여기군요!', '좌석 번호 14는 fourteen이라고 읽어요.']
  ],
  ['neighbor', 'relative',
    ['벽 너머 인사', '옆집에 처음 이사 온 분이에요. 친척은 아니고 이웃이라고 소개해요.', 'Meet my new ＿.', 0, '새로 이사 온 제 이웃을 소개할게요.', '가까이 사는 이웃은 neighbor예요. 혈연관계는 필요 없어요.'],
    ['반가운 택배', '우리와 친척 관계가 없는 옆집 사람이 내 택배를 받아줬어요.', 'My ＿ kept the parcel safe.', 0, '이웃이 택배를 잘 맡아줬어. 감사 인사하러 가자.', '사는 곳이 가까운 관계를 말하므로 neighbor예요.'],
    ['가족사진 찾기', '사진 속 사람은 멀리 사는 내 친척이에요. 이웃이냐는 질문에 답해요.', 'She is a ＿ of mine.', 1, '그분은 내 친척이야. 명절에 가끔 만나.', '가족으로 이어진 친척은 relative예요.'],
    ['결혼식 명찰', '접수대에서 신랑과의 관계를 물어요. 가족 쪽 손님이라고 답해요.', 'I am a ＿ of the groom.', 1, '저는 신랑의 친척이에요. 가족석으로 가면 되겠네요.', '신랑의 가족·친척 관계를 말할 때 relative를 써요.']
  ],
  ['cousin', 'uncle',
    ['어릴 적 단짝', '이모의 아들과 다시 만났어요. 친구에게 두 사람의 관계를 말해요.', 'He is my ＿.', 0, '이 애는 내 사촌이야. 어릴 때 같이 많이 놀았어.', '이모의 아들은 사촌이므로 cousin이에요.'],
    ['엄마의 남동생', '엄마의 남동생이 캠핑을 준비했어요. 누가 준비했는지 말해요.', 'My ＿ planned this trip.', 1, '외삼촌이 이번 여행을 준비해 주셨어.', '엄마나 아빠의 남자 형제는 uncle이라고 해요.']
  ],
  ['advice', 'suggestion',
    ['첫 출근 전날', '선배에게 첫 출근을 잘하는 법을 물어요. 조언을 좀 부탁해요.', 'Could you give me some ＿?', 0, '조언 좀 해 주실래요? 준비할 게 뭔지 알고 싶어요.', 'advice는 불가산명사라 some advice라고 해요. suggestion은 이 자리에서 복수형이 필요해요.'],
    ['등산 선배', '산을 잘 아는 친구가 물을 넉넉히 챙기라고 했어요. 조언에 감사해요.', 'Thanks for such useful ＿ about hiking.', 0, '등산에 관한 유용한 조언 고마워!', '불가산명사 advice 앞에는 such useful을 써요. 단수 suggestion에는 a가 필요해요.'],
    ['텅 빈 주말', '같이 할 일을 정하는 중이에요. 구체적인 제안을 하나 해요.', 'I have a ＿: let us try the new café.', 1, '제안 하나 있어. 새로 생긴 카페에 가 보자!', '제안 하나는 a suggestion이에요. advice에는 a를 붙이지 않아요.'],
    ['회의의 한마디', '점심 메뉴가 안 정해져요. 동료에게 제안 하나를 요청해요.', 'Can you make a ＿ for lunch?', 1, '점심 메뉴 하나 제안해 줄래요?', '제안할 때는 make a suggestion, 조언할 때는 give advice라고 해요.']
  ],
  ['opinion', 'reason',
    ['영화 뒤풀이', '친구에게 영화가 어땠는지 물어요. 개인적인 평가가 궁금해요.', 'What is your ＿ of the ending?', 0, '결말에 대해 어떻게 생각해? 나는 여운이 남더라.', '개인의 생각이나 평가는 opinion이에요.'],
    ['취소된 예약', '식당 예약이 취소됐어요. 왜 취소됐는지 근거를 물어요.', 'What is the ＿ for the cancellation?', 1, '취소된 이유가 뭔가요? 날짜를 다시 잡아야겠어요.', '어떤 일이 일어난 이유는 reason이에요. reason for와 함께 기억해요.']
  ],
  ['agenda', 'minutes',
    ['회의 하루 전', '내일 논의할 항목 목록에 예산 문제를 넣어 달라고 해요.', 'Please put the budget on the ＿.', 0, '예산 문제를 회의 안건에 넣어 주세요.', '앞으로 논의할 항목 목록은 agenda예요.'],
    ['옆길로 샌 회의', '오늘 예정된 논의 주제로 돌아가자고 동료들에게 말해요.', 'Let us return to the ＿.', 0, '원래 안건으로 돌아가죠. 다음은 일정이에요.', '회의 진행 중 따라가는 안건 목록은 agenda예요.'],
    ['결정의 흔적', '지난 회의에서 정한 금액을 확인하려고 회의록을 찾아요.', 'The agreed amount is in the ＿.', 1, '합의한 금액이 회의록에 있어요. 함께 확인하죠.', '회의에서 실제로 정한 내용을 기록한 문서는 minutes예요.'],
    ['회의 후 공유', '회의가 끝났어요. 참석하지 못한 동료에게 회의록을 보내요.', 'I will email you the ＿ of the meeting.', 1, '회의록을 이메일로 보내 드릴게요.', '끝난 회의의 발언·결정 기록은 the minutes of the meeting이에요.']
  ],
  ['meeting room', 'conference',
    ['문 앞의 예약표', '팀 회의를 할 방을 두 시간 예약하려고 해요.', 'Can I book the ＿ for two hours?', 0, '회의실을 두 시간 예약할 수 있을까요?', '모임이 열리는 공간을 예약하므로 meeting room이에요.'],
    ['이름표 받는 날', '여러 회사가 참여하는 사흘짜리 업계 행사에 도착했어요.', 'Registration for the ＿ starts at nine.', 1, '콘퍼런스 등록은 아홉 시에 시작해요.', '여러 참가자가 모이는 공식 행사는 conference예요.']
  ],
  ['analysis', 'approach',
    ['숫자 속 이유', '매출 자료를 꼼꼼히 분석한 결과, 감소 원인을 찾았어요.', 'Our ＿ of the sales figures revealed a seasonal pattern.', 0, '매출 자료를 분석하니 계절에 따른 패턴이 드러났어요.', '자료 자체를 검토한 분석은 analysis of the figures라고 해요.'],
    ['결과표 점검', '실험 자료를 계산한 분석에서 오류를 발견해 다시 해요.', 'We need a new statistical ＿ of the results.', 0, '결과에 대한 통계 분석을 새로 해야 해요.', '결과 자료의 통계 분석은 statistical analysis of the results예요.'],
    ['막힌 프로젝트', '같은 방법으로는 해결이 안 돼요. 다른 접근법을 제안해요.', 'Let us try a different ＿ to the problem.', 1, '이 문제에 다른 방식으로 접근해 보죠.', '문제를 다루는 방법은 approach예요. an approach to와 함께 써요.'],
    ['새로운 수업법', '암기부터 하던 수업을 바꿔 대화부터 시작하는 접근법을 택해요.', 'We are adopting a conversation-first ＿.', 1, '대화부터 시작하는 접근법을 도입하고 있어요.', '어떤 일을 해 나가는 방식은 approach예요. adopt an approach라고 해요.']
  ],
  ['argument', 'assumption',
    ['설득의 마지막 줄', '글의 결론을 뒷받침할 논증이 약해요. 근거를 더 넣자고 해요.', 'We need stronger evidence to support this ＿.', 0, '이 주장을 뒷받침할 더 강한 근거가 필요해요.', '근거로 뒷받침하며 설득하려는 주장·논증은 argument예요.'],
    ['아직 모르는 수요', '수요가 그대로라고 보고 내년 매출을 계산했어요.', 'The forecast rests on the ＿ that demand will not change.', 1, '이 예측은 수요가 변하지 않는다는 가정에 기초해요.', '검증 전에 사실로 놓고 출발하는 전제는 assumption이에요.']
  ],
  ['abstraction', 'ambiguity',
    ['도시의 선 몇 개', '복잡한 도시를 점과 선만 남긴 모형으로 단순화했어요.', 'This network diagram is an ＿ of the city.', 0, '이 연결망 그림은 도시를 추상화한 것이에요.', '구체적인 세부를 덜어 본질만 나타내는 추상화는 abstraction이에요.'],
    ['숫자가 된 사람', '실제 사람들의 사연을 평균 한 값으로만 다루는 점을 지적해요.', 'An average is an ＿, not a complete personal story.', 0, '평균은 추상화된 값이라 개인의 사연을 다 담지는 못해요.', '개별 사례에서 공통 속성만 뽑아낸 표현은 abstraction이에요.'],
    ['누구의 망원경', '문장이 두 가지 뜻으로 읽혀요. 하나로 명확하게 고쳐 달라고 해요.', 'Please remove the ＿ from this sentence.', 1, '이 문장의 중의성을 없애 주세요. 누가 무엇을 했는지 분명하게요.', '뜻이 여러 가지로 해석되는 성질은 ambiguity예요.'],
    ['엇갈린 마감일', '금요일까지라는 공지를 두고 자정인지 퇴근 전인지 해석이 갈려요.', 'The deadline wording creates ＿.', 1, '마감 시각을 적은 표현 때문에 모호함이 생겨요.', '서로 다른 해석이 가능한 모호성은 ambiguity예요.']
  ],
  ['analogy', 'anomaly',
    ['마음속 책장', '기억이 어떻게 저장되는지 도서관에 빗대어 설명해요.', 'The librarian used a library ＿ to explain memory.', 0, '사서는 기억을 설명하려고 도서관 비유를 들었어요.', '익숙한 다른 대상과 비교해 설명하는 비유는 analogy예요.'],
    ['혼자 튄 측정값', '거의 모든 온도가 20도인데 한 번만 90도가 찍혔어요.', 'That single reading may be an ＿.', 1, '그 측정값 하나는 이례적인 값일 수 있어요. 센서를 확인하죠.', '일반적인 양상에서 벗어난 값이나 현상은 anomaly예요.']
  ],
  ['drama', 'theater',
    ['첫 배역', '동아리에서 잃어버린 여행 가방을 소재로 짧은 연극을 올렸어요.', 'We performed a short ＿ about a lost suitcase.', 0, '잃어버린 여행 가방에 관한 짧은 연극을 공연했어!', '무대에서 공연하는 극 작품은 drama예요. theater는 여기서 극장이라는 장소예요.'],
    ['무대에 서기 전', '새 연극 대본을 읽었어요. 세 막으로 구성된 작품이라고 소개해요.', 'This ＿ has three acts and a tragic ending.', 0, '이 연극은 세 막으로 되어 있고 비극으로 끝나.', '막과 줄거리를 가진 극 작품은 drama예요. 건물인 theater와 구별해요.'],
    ['표는 어디에', '공연을 보러 왔어요. 건물 안 매표소에서 표를 찾아요.', 'The ticket office is inside the ＿.', 1, '매표소는 극장 안에 있어. 예약 번호 준비하자.', '공연이 열리는 건물은 theater예요.'],
    ['커튼콜 뒤', '공연이 끝나고 일행과 극장 건물 밖에서 만나기로 해요.', 'Wait for me outside the ＿.', 1, '극장 밖에서 기다려 줘. 나는 코트만 찾아올게.', 'inside나 outside로 위치를 말하는 극장 건물은 theater예요.']
  ],
  ['age', 'album',
    ['동갑 발견', '새 친구도 나와 같은 해에 태어났어요. 동갑인 것을 이제 알았어요.', 'We just discovered we are the same ＿.', 0, '우리 동갑인 걸 이제 알았네! 말 놓아도 될까?', '나이가 같다는 말은 the same age예요.'],
    ['여행의 흔적', '여행 사진을 인화했어요. 한 권에 모아 보관해요.', 'I put our trip photos in an ＿.', 1, '여행 사진을 앨범에 넣었어. 같이 넘겨 보자.', '사진을 모아 두는 책은 album이에요.']
  ],
  ['response', 'communication',
    ['읽음 뒤의 답장', '예약 변경 이메일을 보냈고 오늘 답변 하나를 받았어요.', 'I finally got a ＿ to my email.', 0, '드디어 이메일 답변을 받았어. 날짜를 바꿀 수 있대!', '질문이나 연락에 대한 개별 답변은 a response예요.'],
    ['면접의 한마디', '면접관의 질문에 한 답변을 다시 떠올려요.', 'My ＿ to the last question was too brief.', 0, '마지막 질문에 대한 내 답변이 너무 짧았어.', '특정 질문에 대한 답변은 response to a question이라고 해요.'],
    ['엇갈린 주문', '주방과 홀 사이에 정보가 제대로 전달되지 않아 주문이 꼬여요.', 'We need better ＿ between the kitchen and the servers.', 1, '주방과 서빙 직원 사이에 더 원활한 의사소통이 필요해요.', '사람 사이에서 정보를 주고받는 과정 전체는 communication이에요.'],
    ['먼 거리의 팀', '여러 나라의 팀원이 함께 일해요. 의사소통 기술을 연습해요.', 'Clear ＿ skills help our remote team.', 1, '명확하게 소통하는 능력은 우리 원격 팀에 도움이 돼요.', 'communication skills는 의사소통 능력이라는 표현이에요.']
  ],
  ['apply', 'truth',
    ['장학금의 문', '신청 기간이 열렸어요. 장학금에 지원하겠다고 해요.', 'I want to ＿ for the scholarship.', 0, '그 장학금에 지원하고 싶어요. 서류를 준비할게요.', '신청하거나 지원할 때 apply for를 써요.'],
    ['깨진 머그잔', '컵이 깨진 사연을 숨기던 친구가 사실대로 말하기로 해요.', 'I will tell you the ＿ about the broken mug.', 1, '깨진 머그잔에 관해 사실대로 말할게.', '사실이나 진실을 말하는 표현은 tell the truth예요.']
  ],
  ['entertainer', 'register',
    ['웃음 터진 식탁', '행사에 초대된 공연자가 마술로 손님들을 웃겨요.', 'The ＿ made a coin disappear.', 0, '공연자가 동전을 사라지게 했어. 바로 눈앞에서!', '사람들을 즐겁게 하는 공연자는 entertainer예요.'],
    ['축제의 사회자', '축제 무대를 진행할 전문 공연자를 섭외해요.', 'We hired an ＿ for the festival.', 0, '축제를 위해 공연자를 섭외했어요. 무대가 기대되네요.', '공연을 하는 사람을 뜻하므로 an entertainer예요.'],
    ['마지막 한 자리', '도예 강좌에 자리가 하나 남았어요. 지금 등록하자고 해요.', 'Let us ＿ for the pottery class now.', 1, '지금 도예 수업에 등록하자. 자리가 하나 남았대!', '강좌에 등록할 때는 register for a class라고 해요.'],
    ['출발선의 이름', '마라톤 참가 명단에 이름을 올리려면 홈페이지에서 등록해야 해요.', 'You need to ＿ online before the race.', 1, '경주 전에 온라인으로 등록해야 해요.', '참가자 명단에 이름을 올리는 동작은 register예요.']
  ],
  ['anger', 'shallow',
    ['보내기 전 멈춤', '화가 나서 쓴 답장을 바로 보내지 않고 마음을 가라앉혀요.', 'I waited for my ＿ to fade before replying.', 0, '화가 가라앉기를 기다린 뒤에 답장했어.', '화가 난 감정을 가리키는 명사는 anger예요.'],
    ['발이 닿는 곳', '수영을 처음 배우는 친구를 수심이 얕은 쪽으로 안내해요.', 'Stay in the ＿ end of the pool.', 1, '수영장 수심이 얕은 쪽에 있어. 여기서는 발이 닿아.', '깊이가 얕다는 형용사는 shallow예요.']
  ],
  ['father-in-law', 'thoughtless',
    ['가족의 첫 식사', '배우자의 아버지와 처음 요리해요. 누구와 요리하는지 말해요.', 'I am cooking with my ＿ tonight.', 0, '오늘 저녁에는 배우자의 아버지와 요리할 거야.', '배우자의 아버지를 가리키는 가족 명칭은 father-in-law예요.'],
    ['처가의 정원', '아내의 아버지가 정원에서 토마토를 길러 주셨어요.', 'My ＿ grew these tomatoes.', 0, '장인어른이 이 토마토를 기르셨어. 한 입 먹어 봐.', '아내의 아버지도 father-in-law라고 해요.'],
    ['늦은 밤 스피커', '친구가 옆방 사람이 자는데 크게 음악을 틀었어요. 배려 없는 행동이라고 해요.', 'That was a ＿ thing to do.', 1, '그건 배려 없는 행동이었어. 볼륨부터 줄이자.', '다른 사람을 생각하지 않은 행동은 thoughtless라고 해요.'],
    ['잊힌 초대장', '알레르기가 있는 손님에게 확인 없이 음식을 권한 일을 반성해요.', 'It was ＿ of me not to ask about allergies.', 1, '알레르기를 묻지 않다니 내가 배려가 부족했어.', 'It was thoughtless of me to…는 내 배려 없는 행동을 돌아보는 표현이에요.']
  ],
  ['peach', 'morality',
    ['여름의 한 입', '시장에서 잘 익은 복숭아 하나를 골라 점원에게 건네요.', 'I will take this ripe ＿.', 0, '이 잘 익은 복숭아로 할게요. 향이 참 좋네요.', '부드러운 털이 있고 여름에 익는 과일 복숭아는 peach예요.'],
    ['기술과 양심', '독서 모임에서 감시 기술을 사용하는 일이 도덕적으로 옳은지 토론해요.', 'We discussed the ＿ of constant surveillance.', 1, '상시 감시가 도덕적으로 옳은지 이야기했어요.', '행동이나 결정의 도덕성은 morality예요.']
  ],
  ['superficial', 'sap',
    ['제목만 읽은 리뷰', '내용은 살피지 않고 표지만 보고 쓴 서평을 지적해요.', 'That review is too ＿ to be useful.', 0, '그 서평은 너무 피상적이라 도움이 안 돼요.', '겉만 훑고 깊이 들어가지 않은 평가는 superficial이에요.'],
    ['겉모양의 함정', '휴대폰 색만 비교한 분석이라 실제 성능을 알 수 없어요.', 'The comparison remained ＿.', 0, '그 비교는 피상적인 수준에 머물렀어요.', '핵심을 다루지 않고 겉에 머무는 상태를 superficial이라고 해요.'],
    ['봄 숲의 양동이', '단풍나무에서 시럽의 원료가 되는 수액을 모아요.', 'The bucket is collecting maple ＿.', 1, '양동이에 단풍나무 수액이 모이고 있어.', '나무 안에서 흐르는 액체인 수액은 sap이에요.'],
    ['나무의 끈적임', '잘린 줄기에서 나온 수액이 장갑에 묻었어요.', 'Sticky ＿ covered my gloves.', 1, '끈적한 수액이 장갑에 묻었어.', '나무에서 나오는 수액을 명사 sap으로 표현해요.']
  ],
  ['apprentice', 'elevate',
    ['목공소 첫날', '숙련 목수에게 기술을 배우는 견습생으로 일을 시작해요.', 'I started as an ＿ in a furniture workshop.', 0, '가구 공방에서 견습생으로 일을 시작했어요.', '숙련자 밑에서 일을 배우는 사람은 apprentice예요.'],
    ['공연의 한 단계', '작은 조명 변화만으로 무대의 완성도를 끌어올릴 수 있어요.', 'Better lighting can ＿ the whole performance.', 1, '조명을 개선하면 공연 전체의 수준을 높일 수 있어요.', '수준이나 품질을 높인다는 동사는 elevate예요.']
  ],
  ['vindicate', 'agile',
    ['기록이 말한 진실', '다들 무리라던 전략이었어요. 매출 보고서를 보니 그 판단이 옳았네요.', 'The figures ＿ the team’s strategy.', 0, '수치를 보면 팀의 전략이 옳았다는 걸 알 수 있어요.', '의심받던 판단이 옳았음을 보여 줄 때 vindicate를 써요.'],
    ['침묵을 깬 장부', '장부를 조작했다며 회계 담당자를 탓했어요. 원본을 공개하면 누명이 풀릴 거예요.', 'The original records will ＿ the accountant.', 0, '원본 기록이 그 회계 담당자의 결백을 입증할 거예요.', '비난받는 사람의 결백이나 정당성을 밝힐 때 vindicate를 써요.'],
    ['벽 위의 고양이', '좁은 담장 위에서 고양이가 휙 몸을 돌려 사뿐히 내려앉아요. 이 움직임을 묘사해요.', 'That cat is remarkably ＿.', 1, '저 고양이 정말 민첩하네. 벌써 반대편으로 갔어!', '몸을 빠르고 쉽게 움직이는 성질은 agile이에요.'],
    ['코트의 빈틈', '배드민턴 선수가 빠르게 방향을 바꿔 셔틀콕을 받아요.', 'You need to be ＿ to change direction that quickly.', 1, '그렇게 빨리 방향을 바꾸려면 민첩해야 해요.', '민첩한 움직임을 나타내는 형용사는 agile이에요.']
  ],
  ['edifice', 'intermediary',
    ['광장의 거인', '여행 중 광장 한쪽을 차지한 거대한 석조 건물에 감탄해요.', 'That imposing ＿ used to be a courthouse.', 0, '저 위엄 있는 큰 건물은 예전에 법원이었대.', '크고 위엄 있는 건물을 격식 있게 부르는 말은 edifice예요.'],
    ['말을 잇는 사람', '직접 협상하지 않는 두 회사 사이에서 변호사가 조건을 전달해요.', 'The lawyer served as an ＿ between the companies.', 1, '변호사가 두 회사 사이에서 중개자 역할을 했어요.', '서로 다른 당사자 사이를 연결하는 중개자는 intermediary예요.']
  ],
  ['they', 'it',
    ['먼저 도착한 친구들', '친구 세 명이 먼저 카페에 들어갔어요. 그들의 위치를 알려줘요.', '＿ are already inside the café.', 0, '그 친구들은 벌써 카페 안에 있어.', '여러 사람을 가리키는 주어는 they예요.'],
    ['살아난 휴대폰', '꺼졌던 휴대폰을 충전했어요. 이제 쓸 수 있다고 말해요.', '＿ is fully charged now.', 1, '이제 완전히 충전됐어. 지도를 켜자.', '앞서 말한 휴대폰 한 대를 가리키므로 it이에요.']
  ],
  ['her', 'our',
    ['언니의 여행 가방', '언니가 여행 가방을 찾고 있어요. 친구에게 문 옆에 있는 언니의 가방을 가리켜요.', 'That is ＿ suitcase by the door.', 0, '문 옆에 있는 게 언니 가방이야.', '언니의 가방은 her suitcase, 우리 가방은 our suitcase예요.'],
    ['우리가 만든 노래', '나와 친구가 함께 만든 노래예요. 둘을 대표해 소개해요.', 'This is ＿ first song together.', 1, '이게 우리가 함께 만든 첫 노래야.', '말하는 나를 포함한 우리 소유는 our로 나타내요.']
  ],
  ['these', 'those',
    ['손안의 딸기', '내 손에 든 딸기들을 맛보라고 권해요. 바로 여기 있는 딸기예요.', 'Try ＿ strawberries in my hand.', 0, '내 손에 있는 이 딸기들 먹어 봐.', '가까이 있는 여러 사물은 these로 가리켜요.'],
    ['바다 건너 불빛', '멀리 바다 건너편의 불빛들을 가리키며 무엇인지 물어요.', 'What are ＿ lights across the bay?', 1, '만 건너편에 있는 저 불빛들은 뭐야?', '멀리 있는 여러 사물은 those로 가리켜요.']
  ],
  ['sixteen', 'seventeen',
    ['하나 비는 상자', '쿠키를 17개 구웠는데 하나 먹었어요. 남은 수를 알려줘요.', 'There are ＿ cookies left.', 0, '쿠키가 열여섯 개 남았어. 이제 포장하자.', '17개에서 하나를 빼면 16개, sixteen이에요.'],
    ['예약한 테이블', '식당에서 예약한 테이블이 17번이에요. 일행에게 번호를 알려줘요.', 'Our table number is ＿.', 1, '우리 테이블은 17번이야. 이쪽으로 오면 돼.', '숫자 17은 seventeen이에요.']
  ],
  ['thirty', 'forty',
    ['버스가 오기까지', '버스 도착 안내에 30분 남았다고 떠요. 일행에게 알려줘요.', 'The bus will be here in ＿ minutes.', 0, '버스가 삼십 분 뒤에 온대. 잠깐 앉아 있자.', '숫자 30은 thirty예요.'],
    ['스무 개씩 두 봉지', '사탕이 20개 든 봉지를 두 개 샀어요. 모두 몇 개인지 말해요.', 'We have ＿ sweets altogether.', 1, '사탕이 모두 마흔 개야. 넉넉하네!', '20개씩 두 봉지면 40개, forty예요.']
  ],
  ['second', 'third',
    ['은메달의 순간', '달리기에서 한 사람만 나보다 먼저 들어왔어요. 내 순위를 말해요.', 'I came ＿ in the race.', 0, '달리기에서 2등 했어! 다음에는 한 번 더 도전할래.', '앞에 한 사람이 있으므로 두 번째, second예요.'],
    ['두 층을 지나서', '카페가 3층에 있어요. 들어온 친구에게 층수를 알려줘요.', 'The café is on the ＿ floor.', 1, '카페는 3층에 있어. 조금만 더 올라와.', '세 번째 층을 나타내므로 third예요.']
  ],
  ['grandparent', 'grandson',
    ['할머니의 사진첩', '사진 속 사람은 내 아빠의 어머니예요. 조부모 중 한 분이라고 소개해요.', 'She is my only living ＿.', 0, '살아 계신 조부모님은 이 할머니 한 분이야.', '할머니나 할아버지 한 분을 가리키는 말은 grandparent예요.'],
    ['딸의 아들이 왔어요', '내 딸이 아들을 데리고 놀러 왔어요. 아이와 나의 관계를 말해요.', 'My ＿ is visiting this weekend.', 1, '이번 주말에 내 손자가 놀러 와.', '내 자녀의 아들은 손자, grandson이에요.']
  ],
  ['son', 'daughter',
    ['아빠와 아들', '내 남자아이를 새 이웃에게 소개해요.', 'This is my ＿, Daniel.', 0, '이 아이는 제 아들 다니엘이에요.', '내 남자 자녀를 가리키는 말은 son이에요.'],
    ['딸의 졸업식', '내 여자아이가 졸업해요. 누구의 졸업식인지 말해요.', 'I am here for my ＿, Emma.', 1, '제 딸 엠마의 졸업식에 왔어요.', '내 여자 자녀를 가리키는 말은 daughter예요.']
  ],
  ['visitor', 'customer',
    ['병실 앞 명찰', '입원한 친구를 만나러 왔어요. 병원에서 면회객 명찰을 받아요.', 'Do I need a ＿ badge?', 0, '면회객 명찰이 필요한가요?', '다른 사람이나 장소를 찾아온 방문객은 visitor예요.'],
    ['환불 문의 창구', '산 옷을 환불하려고 고객 서비스 부서에 연락해요.', 'Please contact ＿ service about the refund.', 1, '환불은 고객 서비스 부서로 문의해 주세요.', '고객 서비스는 customer service라고 해요.']
  ],
  ['purpose', 'choice',
    ['입국 심사대', '심사관이 여행을 온 목적을 물어요.', 'What is the ＿ of your visit?', 0, '방문 목적이 무엇인가요? 관광하러 왔어요.', '무엇을 하려는 목표나 목적은 purpose예요.'],
    ['두 개의 합격 소식', '두 회사에서 합격 소식을 받았어요. 하나를 골라야 해서 고민이에요.', 'It is a difficult ＿ between the two jobs.', 1, '두 일자리 중 하나를 고르기가 어렵네.', '여러 대안 중 하나를 고르는 선택은 choice예요.']
  ],
  ['challenge', 'achievement',
    ['아직 못 오른 벽', '처음 보는 등반 코스를 앞두고 어려운 과제가 될 거라고 말해요.', 'This route will be a real ＿ for me.', 0, '이 코스는 내게 정말 큰 도전이 될 거야.', '앞으로 해내야 할 어려운 과제는 challenge예요.'],
    ['드디어 완주', '몇 달 연습한 끝에 처음 마라톤을 완주했어요. 이뤄 낸 일을 축하해요.', 'Finishing your first marathon is a great ＿.', 1, '첫 마라톤 완주는 대단한 성취야!', '노력해서 이미 이뤄 낸 결과는 achievement예요.']
  ],
  ['failure', 'success',
    ['멈춰 버린 엔진', '출발 전에 엔진 고장으로 차가 멈췄어요. 견인 기사에게 설명해요.', 'We have had an engine ＿.', 0, '엔진 고장이 났어요. 차가 움직이지 않아요.', '기계가 정상 작동하지 않는 고장은 failure예요.'],
    ['목표를 넘긴 모금', '목표액보다 많은 돈을 모았어요. 모금 행사가 성공이었다고 말해요.', 'The fundraiser was a huge ＿.', 1, '모금 행사는 큰 성공이었어. 목표를 넘겼어!', '바라던 목표를 이룬 성공은 success예요.']
  ],
  ['workshop', 'presentation',
    ['손으로 배우는 오후', '참가자가 직접 그릇을 빚는 도예 실습 강좌에 신청해요.', 'I signed up for a hands-on pottery ＿.', 0, '직접 만들어 보는 도예 워크숍에 신청했어.', '직접 해 보며 배우는 실습 강좌는 workshop이에요.'],
    ['화면 앞 십 분', '팀원들 앞에서 슬라이드로 조사 결과를 발표하려고 해요.', 'My ＿ has ten slides.', 1, '내 발표는 슬라이드 열 장으로 되어 있어.', '자료를 청중에게 설명하는 발표는 presentation이에요.']
  ],
  ['invoice', 'purchase order',
    ['대금을 청구할 때', '납품을 마쳤어요. 고객에게 지급할 금액이 적힌 청구서를 보내요.', 'Please pay the attached ＿ within thirty days.', 0, '첨부한 청구서의 대금을 30일 안에 지급해 주세요.', '판매자가 대금을 청구하는 문서는 invoice예요.'],
    ['공급업체에 주문', '물품을 사기로 했어요. 구매자가 수량과 품목을 적은 주문서를 발행해요.', 'We issued a ＿ for fifty desks.', 1, '책상 50개에 대한 구매 주문서를 발행했어요.', '구매자가 물품을 주문하며 발행하는 문서는 purchase order예요.']
  ],
  ['refund', 'reimbursement',
    ['불량품 돌려주기', '고장 난 새 이어폰을 반품했어요. 판매자에게 낸 돈을 돌려받아요.', 'The shop gave me a full ＿.', 0, '가게에서 전액 환불해 줬어.', '상품값을 판매자가 돌려주는 환불은 refund예요.'],
    ['출장비 정산', '출장 택시비를 내 돈으로 냈어요. 회사에 경비 상환을 요청해요.', 'I submitted my taxi receipts for ＿.', 1, '경비를 돌려받으려고 택시 영수증을 제출했어요.', '업무상 먼저 쓴 비용을 돌려받는 경비 상환은 reimbursement예요.']
  ],
  ['context', 'definition',
    ['앞뒤 문장 읽기', '짧은 인용만 보고 뜻을 오해했어요. 앞뒤 맥락을 확인하자고 해요.', 'Read the quote in ＿ before judging it.', 0, '판단하기 전에 그 인용문의 맥락을 살펴봐.', '말의 뜻을 이해하게 해 주는 앞뒤 사정은 context예요.'],
    ['보고서의 첫 약속', '보고서에서 쓰는 지속가능성이란 용어의 정확한 뜻을 먼저 정해요.', 'We need a precise ＿ of sustainability.', 1, '지속가능성의 정확한 정의가 필요해요.', '용어가 무엇을 뜻하는지 명확히 밝힌 것은 definition이에요.']
  ],
  ['hypothesis', 'implication',
    ['실험 전의 예상', '빛을 오래 쬐면 싹이 더 빨리 자랄 것이라고 잠정적으로 예상해요.', 'Our ＿ is that extra light speeds up growth.', 0, '우리 가설은 빛을 더 주면 성장이 빨라진다는 거예요.', '실험으로 검증하려고 세우는 잠정적 설명은 hypothesis예요.'],
    ['그 결과가 뜻하는 것', '실험 결과를 보니 안전 기준을 바꿔야 할 수도 있어요.', 'One ＿ of this finding is that the safety limit may need revision.', 1, '이 발견이 시사하는 점 하나는 안전 기준을 고쳐야 할 수도 있다는 거예요.', '발견에서 따라 나오는 함의나 영향은 implication이에요.']
  ],
  ['principle', 'process',
    ['공정함의 기준', '누구의 자료든 같은 기준으로 평가한다는 원칙을 정해요.', 'We follow the ＿ of equal treatment.', 0, '우리는 동등하게 대우한다는 원칙을 따라요.', '판단이나 행동의 바탕이 되는 원칙은 principle이에요.'],
    ['신청부터 승인까지', '회원 가입 뒤 승인까지 거치는 전체 절차를 설명해요.', 'The approval ＿ takes three working days.', 1, '승인 절차에는 영업일 기준 사흘이 걸려요.', '일이 진행되는 단계나 절차는 process예요.']
  ],
  ['articulate', 'assertion',
    ['생각을 말로 옮기기', '아이디어는 떠올랐지만 아직 설명이 어려워요. 명확히 표현하고 싶어요.', 'I need time to ＿ my ideas clearly.', 0, '내 생각을 명확히 표현할 시간이 필요해요.', '생각을 조리 있게 표현할 때 articulate를 써요.'],
    ['근거 없는 단언', '발표자가 자료도 없이 이 치료가 무조건 효과 있다고 단언했어요.', 'That ＿ needs supporting evidence.', 1, '그 단언에는 뒷받침할 근거가 필요해요.', '사실이라고 확신하며 내세운 주장은 assertion이에요.']
  ],
  ['causal mechanism', 'cohort',
    ['왜 그런 효과가 날까', '약이 효과가 있다는 것에서 더 나아가 어떻게 효과를 내는지 조사해요.', 'We are investigating the ＿ behind the effect.', 0, '그 효과를 일으키는 인과 기제를 조사하고 있어요.', '원인이 결과를 만들어 내는 작동 과정은 causal mechanism이에요.'],
    ['같은 해의 사람들', '같은 해에 태어난 참가자 집단을 20년 동안 추적해요.', 'We followed a birth ＿ for twenty years.', 1, '같은 해에 태어난 집단을 20년 동안 추적했어요.', '같은 출생 시기 같은 특성을 공유하는 집단은 cohort예요.']
  ],
  ['counterargument', 'counterexample',
    ['주장에 답하는 논리', '제안이 비싸다는 주장에 장기 절감액을 근거로 반대 논리를 펴요.', 'Her ＿ focuses on the long-term savings.', 0, '그녀의 반론은 장기적으로 절약되는 금액에 초점을 맞춰요.', '어떤 주장에 맞서 근거를 제시하는 반론은 counterargument예요.'],
    ['검은 백조 한 마리', '모든 백조가 희다는 주장을 검은 백조 한 마리로 반박해요.', 'A black swan is a ＿ to that claim.', 1, '검은 백조는 그 주장에 대한 반례예요.', '일반적인 주장이 틀렸음을 보여 주는 구체적 사례는 counterexample이에요.']
  ],
  ['bee', 'purple',
    ['꽃 위의 작은 손님', '꽃에 앉은 벌 한 마리를 보고 친구에게 알려줘요.', 'There is a ＿ on that flower.', 0, '저 꽃 위에 벌이 한 마리 있어.', '꽃의 꿀을 모으는 곤충인 벌은 bee예요.'],
    ['보라색 목도리', '보라색 목도리가 마음에 들어요. 같은 색 장갑을 찾아요.', 'Do you have ＿ gloves to match this scarf?', 1, '이 목도리에 맞는 보라색 장갑이 있나요?', '색깔이 보라색이라는 형용사는 purple이에요.']
  ],
  ['language', 'bright',
    ['여행 전 새 공부', '여행지의 말을 조금 배워 두려고 해요. 어느 언어인지 물어요.', 'Which ＿ do people speak there?', 0, '그곳에서는 사람들이 어떤 언어를 쓰나요?', '사람들이 말로 소통하는 언어는 language예요.'],
    ['금방 알아낸 규칙', '친구가 어려운 퍼즐 규칙을 금방 이해했어요. 영리하다고 칭찬해요.', 'You are really ＿ to work that out so quickly.', 1, '그걸 그렇게 빨리 알아내다니 정말 똑똑하네.', '이해가 빠르고 똑똑하다는 뜻으로 bright를 써요.']
  ],
  ['airplane', 'yard',
    ['구름 위로 출발', '비행기가 활주로에서 막 이륙했어요. 창밖을 보며 말해요.', 'The ＿ has just taken off.', 0, '비행기가 막 이륙했어. 집들이 작게 보인다!', '사람을 태우고 하늘을 나는 비행기는 airplane이에요.'],
    ['집 뒤의 쉼터', '집 뒤에 딸린 마당에서 해먹을 달 자리를 찾았어요.', 'We can put a hammock in the back ＿.', 1, '뒤뜰에 해먹을 달 수 있겠어.', '집에 딸린 마당은 yard예요.']
  ],
  ['finally', 'trouble',
    ['오래 기다린 열쇠', '몇 주 동안 찾던 집 계약을 마쳤어요. 마침내 열쇠를 받았어요.', 'We ＿ got the keys to our new place.', 0, '드디어 새집 열쇠를 받았어!', '오래 기다린 끝에 마침내 이루어졌다는 말은 finally예요.'],
    ['도와준 수고에 감사', '친구가 먼 길을 와서 컴퓨터를 고쳐줬어요. 수고에 고마워해요.', 'Thank you for going to so much ＿.', 1, '이렇게 수고해 줘서 고마워.', 'go to trouble은 시간과 노력을 들여 수고한다는 표현이에요.']
  ],
  ['easily', 'bored',
    ['가벼워진 짐', '가방에서 책을 빼니 지퍼가 쉽게 닫혀요.', 'The zip closes ＿ now.', 0, '이제 지퍼가 쉽게 닫히네.', '닫히는 동작이 쉽다는 뜻이므로 부사 easily예요.'],
    ['기다림이 길어질 때', '할 일 없이 두 시간째 기다려서 지루해졌어요.', 'I am getting ＿ waiting here.', 1, '여기서 기다리니 점점 지루해져.', '사람이 지루함을 느끼는 상태는 bored예요.']
  ],
  ['marry', 'influence',
    ['함께할 평생', '오래 사귄 연인과 결혼하기로 결정했어요.', 'I want to ＿ the person I love.', 0, '사랑하는 사람과 결혼하고 싶어.', 'marry 뒤에 결혼할 상대를 바로 써요. 전치사는 필요 없어요.'],
    ['생각을 바꾼 책', '책을 읽은 뒤 진로를 다시 생각하게 됐어요. 책의 영향을 말해요.', 'That book had a strong ＿ on my career plans.', 1, '그 책은 내 진로 계획에 큰 영향을 줬어.', '영향을 받은 대상을 have an influence on 뒤에 써요.']
  ],
  ['flu', 'definite',
    ['몸살로 쉰 하루', '독감에 걸려 열이 나요. 출근하기 어렵다고 알려요.', 'I am at home with the ＿.', 0, '독감 때문에 집에서 쉬고 있어요.', '독감은 flu이며 보통 the flu라고 해요.'],
    ['확답이 필요한 날', '예약 마감이 오늘이에요. 참석할지 확실한 답을 요청해요.', 'I need a ＿ answer by tonight.', 1, '오늘 밤까지 확실한 답이 필요해.', '애매하지 않고 분명한 답은 a definite answer예요.']
  ],
  ['slip', 'deny',
    ['젖은 계단', '비에 젖은 계단을 내려가는 친구에게 미끄러지지 않게 조심하라고 해요.', 'Be careful not to ＿ on the wet steps.', 0, '젖은 계단에서 미끄러지지 않게 조심해.', '발이 미끄러진다는 동사는 slip이에요.'],
    ['숨길 수 없는 실수', '내가 파일을 지운 건 사실이에요. 부인하지 않고 인정해요.', 'I cannot ＿ that I deleted the file.', 1, '내가 파일을 지웠다는 건 부인할 수 없어.', '어떤 일이 사실이 아니라고 부인할 때 deny를 써요.']
  ],
  ['absence', 'determination',
    ['빠진 회의의 기록', '어제 회의에 못 간 이유를 동료에게 설명해요.', 'I need to explain my ＿ from yesterday\'s meeting.', 0, '어제 회의에 빠진 이유를 설명해야 해요.', '있어야 할 자리에 나오지 않은 부재는 absence예요.'],
    ['끝까지 해 볼 마음', '몇 번을 실패해도 포기하지 않는 친구의 의지를 칭찬해요.', 'I admire your ＿ to keep going.', 1, '계속 해 보려는 네 굳은 의지가 대단해.', '목표를 이루려는 굳은 결심과 의지는 determination이에요.']
  ],
  ['mist', 'sensible',
    ['아침 호숫가', '호수 위에 옅은 안개가 깔려 있어요. 풍경을 묘사해요.', 'A thin ＿ hangs over the lake.', 0, '호수 위에 옅은 안개가 떠 있어.', '옅게 낀 안개는 mist예요.'],
    ['비 오기 전 귀가', '폭풍 예보를 보고 산책을 미뤘어요. 합리적인 결정이었다고 말해요.', 'Staying home was the ＿ decision.', 1, '집에 있기로 한 건 현명한 결정이었어.', '상황을 잘 판단한 합리적이고 분별 있는 선택은 sensible이에요.']
  ],
  ['resolution', 'elegant',
    ['새해의 다짐', '새해에는 매일 조금씩 걷기로 결심했어요.', 'My New Year\'s ＿ is to walk every day.', 0, '새해 결심은 매일 걷는 거야.', '새해에 실천하기로 한 결심은 New Year\'s resolution이에요.'],
    ['결혼식의 옷차림', '친구가 입은 차분하고 우아한 드레스를 칭찬해요.', 'That dress looks very ＿ on you.', 1, '그 드레스 정말 우아하고 잘 어울려.', '세련되고 우아한 모습을 나타내는 형용사는 elegant예요.']
  ],
  ['alter', 'stimulate',
    ['소매를 조금 짧게', '재킷 소매가 길어요. 길이를 고칠 수 있는지 수선사에게 물어요.', 'Could you ＿ the sleeves to make them shorter?', 0, '소매를 더 짧게 수선해 주실 수 있나요?', '이미 있는 모양이나 길이를 바꾸는 동사는 alter예요.'],
    ['잠든 호기심 깨우기', '새로운 질문을 던져 학생들의 호기심을 자극하고 싶어요.', 'These questions should ＿ curiosity.', 1, '이 질문들이 호기심을 자극할 거예요.', '호기심을 자극한다는 뜻으로 stimulate curiosity라고 해요.']
  ],
  ['accustomed', 'estimation',
    ['익숙해진 새벽', '처음에는 힘들었지만 이제 새벽 출근에 익숙해졌어요.', 'I am ＿ to getting up before dawn now.', 0, '이제는 동트기 전에 일어나는 데 익숙해.', 'be accustomed to는 무엇에 익숙하다는 표현이에요.'],
    ['내 판단으로는', '새 디자인이 가장 낫다는 자신의 평가를 밝혀요.', 'In my ＿, this is our strongest design yet.', 1, '내 판단으로는 지금까지 만든 것 중 이 디자인이 가장 좋아.', 'in my estimation은 내 판단으로는이라는 표현이에요.']
  ],
  ['relinquish', 'hence',
    ['대표직을 내려놓기', '다음 세대에게 기회를 주려고 대표 자리를 자발적으로 내놓아요.', 'She chose to ＿ her leadership role.', 0, '그녀는 대표 자리를 내려놓기로 했어요.', '가지고 있던 권리나 지위를 내놓는 동사는 relinquish예요.'],
    ['그런 이유로 지연', '폭설 때문에 도로가 막혔어요. 그 결과 배송이 늦어진다고 설명해요.', 'The roads are closed, ＿ the delay.', 1, '도로가 폐쇄돼서 배송이 지연됐어요.', '앞의 사실에서 나온 결과를 잇는 말은 hence예요.']
  ],
  ['alienate', 'craving',
    ['충성 고객의 마음', '가격을 갑자기 두 배로 올리면 기존 고객이 등을 돌릴 수 있다고 걱정해요.', 'A sudden price jump could ＿ loyal customers.', 0, '갑작스러운 가격 인상은 단골들의 마음을 멀어지게 할 수 있어요.', '상대의 마음을 멀어지게 하거나 소외시키는 동사는 alienate예요.'],
    ['밤중의 초콜릿', '늦은 밤 갑자기 초콜릿이 몹시 먹고 싶어졌어요.', 'I have a strong ＿ for chocolate.', 1, '초콜릿이 너무 먹고 싶어.', '특정 음식을 강하게 원하는 마음은 a craving for로 나타내요.']
  ],
  ['disperse', 'magnanimous',
    ['공연 뒤 광장', '공연이 끝났어요. 한데 모인 관객들이 사방으로 흩어지기 시작해요.', 'The crowd began to ＿ after the show.', 0, '공연이 끝나자 군중이 흩어지기 시작했어.', '모인 사람들이 여러 방향으로 흩어진다는 동사는 disperse예요.'],
    ['이긴 뒤의 품격', '우승자가 패자에게 따뜻한 말을 건넸어요. 너그러운 태도를 칭찬해요.', 'She was ＿ in victory.', 1, '그녀는 이긴 뒤에도 너그러운 태도를 보였어.', '이긴 뒤 상대를 너그럽게 대하는 모습은 magnanimous예요.']
  ],
  ['mediation', 'exalted',
    ['대화를 다시 잇기', '갈등 중인 두 팀이 중립적인 제삼자의 도움으로 합의를 찾기로 해요.', 'Both teams agreed to ＿.', 0, '두 팀 모두 중재를 받는 데 동의했어요.', '중립적인 사람이 당사자의 합의를 돕는 과정은 mediation이에요.'],
    ['높은 자리의 책임', '지위가 높은 사람일수록 더 책임 있게 행동해야 한다고 말해요.', 'An ＿ position brings serious responsibilities.', 1, '높은 지위에는 무거운 책임이 따라요.', '지위가 높거나 존귀한 사람을 묘사할 때 exalted를 써요.']
  ],
  ['prone', 'fabricate',
    ['자주 나는 물집', '발에 물집이 잘 생겨서 새 등산화를 조심해서 신어요.', 'My feet are ＿ to blisters.', 0, '내 발은 물집이 잘 생겨.', 'be prone to는 어떤 일이 생기기 쉽다는 표현이에요.'],
    ['만들어 낸 알리바이', '늦은 이유를 거짓으로 꾸미지 말고 솔직히 말하라고 해요.', 'Do not ＿ an excuse for being late.', 1, '늦은 핑계를 지어내지 마.', '사실이 아닌 이야기나 핑계를 꾸며 내는 동사는 fabricate예요.']
  ]
];
