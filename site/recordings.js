/* Original listening sets. Questions sharing a recording retain independent scores. */
(() => {
  const sets = [
    ["locker","toeic",0,"도서관 예약 수령","The front desk will close at five today. If you reserved a book, collect it from the blue locker near the side entrance. Your library card opens the locker. Books you are returning still go in the silver box by the main doors.","reserve 예약하다 · collect 수령하다 · return 반납하다",[
      ["예약한 책을 어디서 찾나요?","옆문 근처 파란 보관함|정문 옆 은색 반납함|안내 데스크 뒤|옆문 옆 안내대","예약 도서는 blue locker에 있고 silver box는 반납용이에요."],
      ["보관함을 열 때 필요한 것은?","도서관 카드|예약 확인 문자|반납 영수증|사서가 주는 열쇠","Your library card opens the locker가 단서예요."]]],
    ["towels","toefl",2,"실험 조건 통제하기","Two groups of students measured how quickly a wet towel dried. One group used a fan, and the other did not. At first, the towels also differed in size. So the students repeated the test with identical towels. They wanted to isolate the effect of moving air.","identical 동일한 · isolate 분리해 살피다 · effect 영향",[
      ["학생들이 실험을 다시 한 이유는?","수건의 크기도 달랐기 때문에|두 집단이 모두 선풍기를 썼기 때문에|수건의 색이 같아서|마르는 시간을 기록하지 않아서","처음에는 바람뿐 아니라 수건 크기도 달라 어떤 차이가 결과를 만들었는지 판단하기 어려웠어요."],
      ["두 번째 실험에서도 다르게 둔 조건은?","선풍기 사용 여부|수건의 크기|측정하는 대상|실험의 목적","동일한 수건을 쓰고 바람의 영향만 분리해 보려 했어요."]]],
    ["lost-bag","jlpt",1,"역에서 분실물 찾기","駅の忘れ物窓口からのお知らせです。青いかばんを取りに来る方は、切符売り場ではなく、東口の案内所へお越しください。受け取りには、名前が確認できるものが必要です。","忘れ物 분실물 · 東口 동쪽 출구 · 受け取り 수령",[
      ["가방을 찾으려면 어디로 가야 하나요?","동쪽 출구 안내소|서쪽 출구 안내소|매표소|승강장","切符売り場ではなく는 매표소를 제외하고 다음 장소를 알려 주는 표현이에요."],
      ["수령할 때 무엇을 보여 줘야 하나요?","이름을 확인할 수 있는 것|오늘 산 승차권|가방 안의 물건 목록|가방 사진","名前が確認できるもの라고 했어요. 특정 종류의 신분증만 가능하다고 하지는 않았어요."]]],
    ["delivery","toeic",1,"납품 수량 확인","Before you sign for the delivery, count the boxes. The invoice lists twelve, but two are coming tomorrow. Please write the number you actually receive on the receipt. Leave the sealed boxes on the trolley until the supervisor arrives.","invoice 송장 · receipt 인수증 · sealed 밀봉된",[
      ["계획대로 배송되면 오늘 적을 수량은?","10상자|12상자|2상자|14상자","송장의 열두 상자 중 두 상자는 내일 옵니다. 인수증에는 실제 수량을 적어요."],
      ["책임자가 도착할 때까지 상자는 어떻게 하나요?","밀봉한 채 운반대에 둔다.|모두 개봉해서 센다.|송장과 함께 돌려보낸다.|창고 안으로 옮긴다.","leave the sealed boxes on the trolley가 단서예요."]]],
    ["bike","toeic",2,"자전거 수리 견적","We can hold your bicycle until Saturday evening. The repair itself is finished. The charge on your estimate included a new chain, but we cleaned the old one instead, so your final bill will be lower. Bring the claim ticket when you collect the bike.","estimate 견적 · charge 요금 · claim ticket 인수표",[
      ["최종 금액이 줄어든 이유는?","기존 체인을 세척해서|토요일 할인을 받아서|보관을 취소해서|체인 수리를 다음으로 미뤄서","새 체인 값이 견적에 포함됐지만 실제로는 기존 체인을 세척했어요."],
      ["자전거를 찾아갈 때 무엇을 가져가야 하나요?","인수표|새 체인|견적서 사본|할인권","collect는 도서관에서는 책, 수리점에서는 자전거를 찾아간다는 뜻이에요. 인수표를 가져오라고 했어요."]]],
    ["printing","toeic",4,"전시 인쇄 승인","Our usual supplier cannot guarantee delivery before the exhibition. Another supplier can meet the deadline, provided we approve the proof by noon. Please check its dimensions against the display frame before you authorize printing. We can adjust the color on site, but not the size.","supplier 공급업체 · proof 교정본 · dimensions 치수",[
      ["대체 업체의 납기 약속에는 어떤 조건이 붙나요?","정오까지 교정본 승인|현장 배색 승인|오전 중 대금 전액 지급|전시장에 새 액자 설치","provided는 조건을 도입합니다. 승인 시한은 정오예요."],
      ["승인 전에 치수를 먼저 확인하는 이유는?","현장에서 크기를 고칠 수 없어서|교정본에 색이 없어서|기존 업체가 액자를 가져가서|인쇄비가 색상 수로 정해져서","색은 현장에서 조정할 수 있지만 크기는 조정할 수 없다는 대비가 근거예요."]]],
    ["microscope","toefl",0,"실습 기기 대여","Students who reserved a microscope for Thursday should collect it from the teaching lab after lunch. The equipment desk is closing for repairs. Return the microscope to the teaching lab before four. Your reservation email is enough; you do not need a printed form.","reserve 예약하다 · equipment 장비 · printed form 인쇄 양식",[
      ["평소 장비 창구에서 받을 수 없는 이유는?","수리를 위해 닫기 때문에|점심 수업이 취소되어서|예약자가 너무 많아서|다른 학과에 빌려줘서","장비가 고장 났다는 말이 아니라 장비 창구가 수리로 문을 닫는다는 안내예요."],
      ["빌린 기기는 어디로 돌려줘야 하나요?","네 시 전에 실습실로|네 시 후 장비 창구로|점심 전에 교수실로|네 시 정각에 도서관으로","Return ... to the teaching lab before four에서 장소와 시한을 함께 들어요."]]],
    ["field-notes","toefl",3,"관찰과 해석 구별","A field notebook records what the observer could actually see. Suppose a bird disappears behind a wall. Write that it went out of sight. Writing that it returned to its nest adds an interpretation. We can discuss that idea later, but we should keep it separate from the observation.","observer 관찰자 · out of sight 시야 밖으로 · interpretation 해석",[
      ["새의 예를 든 목적은?","관찰과 해석의 차이를 보이려고|새 둥지의 위치를 알려 주려고|노트의 분량을 정하려고|관찰 시간이 짧음을 비판하려고","보이지 않게 된 것은 관찰이지만 둥지로 갔다는 것은 해석입니다."],
      ["강의에 따르면 해석은 어떻게 다루나요?","관찰과 구별해 나중에 논의한다.|현장에서 확인된 사실로 기록한다.|노트에서 모든 관찰을 대신한다.|어떤 경우에도 논의하지 않는다.","later와 separate를 함께 들으면 논의를 미루되 없애지는 않는다는 것을 알 수 있어요."]]],
    ["archive","toefl",5,"기록이 살아남는 조건","The archive has more letters from merchants than from sailors. Does that mean merchants wrote more often? Perhaps, but think about where the letters were kept. A shop had a dry storeroom. A ship did not. What survives can reflect storage conditions as much as writing habits.","archive 기록 보관소 · merchant 상인 · storage conditions 보관 조건",[
      ["강사가 마른 창고를 언급한 이유는?","편지가 보존될 가능성의 차이를 보여 주려고|상인이 항해도 했음을 보이려고|편지를 쓰던 장소를 제한하려고|창고에 보관된 편지 수를 계산하려고","자료가 얼마나 남았는지에는 보관 환경도 영향을 줍니다."],
      ["현재 자료로 가장 신중하게 내릴 수 있는 결론은?","남은 편지 수만으로 집필 빈도를 확정하기 어렵다.|선원은 편지를 거의 쓰지 않았다.|상인이 쓴 편지는 모두 남았다.|습도는 글 쓰는 빈도를 결정한다.","강사는 상인이 더 자주 썼을 가능성을 배제하지 않으면서 다른 설명을 제시해요."]]],
    ["bakery","jlpt",0,"빵집의 예약 주문","パン屋からのお知らせです。予約したパンは、レジの横にあります。お名前を言ってください。袋が必要な方は、店員にお知らせください。","予約 예약 · 横 옆 · 袋 봉투",[
      ["예약한 빵은 어디에 있나요?","계산대 옆|가게 입구|계산대 밑|진열대 위","レジの横에서 横는 ‘옆’이라는 뜻이에요."],
      ["봉투가 필요하면 어떻게 하나요?","점원에게 말한다.|입구에서 가져온다.|전화로 예약한다.|이름표를 쓴다.","店員にお知らせください는 점원에게 알려 달라는 부탁이에요."]]],
    ["cooking","jlpt",2,"요리 교실 장소 변경","あしたの料理教室では、エプロンを持ってきてください。材料は教室で用意します。いつもの部屋は工事中なので、今回は二階の和室に集まってください。","材料 재료 · 用意 준비 · 工事中 공사 중",[
      ["참가자가 가져갈 것은 무엇인가요?","앞치마|요리 재료|개인 접시|조리 도구","エプロン은 참가자가 챙기고 재료는 교실에서 준비한다고 했어요."],
      ["이번에는 어디로 모이나요?","2층 다다미방|평소 교실|1층 조리실|건물 밖","평소 방은 공사 중이라 今回は二階の和室로 모여요."]]],
    ["korean-1", "topik", 0, "교실 찾기 · Finding class", "오늘 한국어 수업은 두 시에 시작해요. 교실은 이 층에 있어요. 책하고 연필을 가져오세요.", "교실 classroom · 층 floor · 연필 pencil", [["When does class start?", "At two|At one|At four|At noon", "두 시 means two o’clock."], ["무엇을 가져가요? What should you bring?", "책과 연필|책과 가방|연필과 지우개|가방과 물", "책하고 연필 means a book and a pencil. 하고 joins the two items."]]],
    ["korean-2", "topik", 1, "도서관 반납 · Returning a book", "도서관에서 안내드립니다. 이번 토요일에는 오후 네 시에 문을 닫습니다. 그 뒤에 책을 돌려주실 분은 정문 옆 반납함을 이용해 주세요.", "돌려주다 return · 정문 main entrance · 반납함 return box", [["토요일에는 몇 시에 문을 닫나요? When does it close?", "오후 네 시|오후 두 시|오전 네 시|오후 여섯 시", "오후 네 시 means 4 p.m."], ["Where can you leave a book after closing?", "In the box beside the main entrance|At the information desk|In the box by the back door|On a reading table", "정문 옆 is beside the main entrance. 반납함 is a return box."]]],
    ["korean-3", "topik", 2, "걷기 모임 · Meeting point", "동네 걷기 모임은 비가 와도 열립니다. 다만 강가 길이 미끄러워서 출발 장소를 시장 앞으로 바꿨습니다. 출발 시각은 지난주와 같습니다.", "미끄럽다 slippery · 다만 however · 출발 departure", [["이번에 바뀐 것은 무엇인가요?", "출발 장소|출발 시각|모임 날짜|모임 회비", "시각은 그대로이고 장소만 시장 앞으로 바뀌었어요."], ["길을 바꾼 까닭은 무엇인가요?", "강가에서 미끄러질 수 있어서|시장에 비가 오지 않아서|출발 시간이 늦어져서|강가에 공사가 끝나서", "‘미끄러워서’가 변경의 이유를 알려 줘요. 비가 와도 모임은 열려요."]]],
    ["korean-4", "topik", 3, "수어 통역 · Museum visit", "박물관 해설은 현장에서 신청하실 수 있습니다. 다만 수어 통역이 필요하신 분은 통역사 일정을 맞춰야 하니 방문 사흘 전까지 알려 주십시오. 입장권은 당일에 사셔도 됩니다.", "현장 on site · 사흘 three days · 수어 통역 sign-language interpretation", [["미리 알려야 하는 사람은 누구인가요?", "수어 통역을 원하는 관람객|입장권을 사려는 모든 관람객|일반 해설을 듣는 모든 단체|당일에 도착하는 통역사", "해설은 현장에서 신청하고 수어 통역만 미리 요청합니다."], ["사흘 전에 알려 달라고 한 이유는?", "통역사의 일정을 조정하려고|입장권 요금을 낮추려고|전시실 위치를 바꾸려고|관람 시간을 줄이려고", "‘일정을 맞춰야 하니’가 기한을 두는 이유입니다."]]],
    ["korean-5", "topik", 4, "배차 간격 · Transit policy", "버스 전용 차로를 만든 뒤 평균 통행 시간이 줄었습니다. 그런데 조사에서 빠진 이른 아침에는 배차 간격이 오히려 늘었다고 합니다. 노선 전체의 효과를 판단하려면 시간대를 나누어 기다린 시간까지 살펴야 합니다.", "배차 간격 interval between buses · 시간대 time of day", [["화자가 지적한 조사 범위의 한계는?", "이른 아침 이용이 조사에서 빠졌다.|전용 차로 설치 전만 조사했다.|버스 외의 교통수단만 조사했다.|노선별 이용 요금을 합산했다.", "평균 수치에 포함되지 않은 시간대가 있습니다."], ["화자의 제안에 가장 가까운 평가 방법은?", "시간대별 대기 시간과 통행 시간을 함께 비교한다.|낮 시간 이동 속도만 다시 측정한다.|배차 간격이 가장 짧은 날만 고른다.|전체 운행 횟수만 비교한다.", "탑승 이후의 통행과 탑승 전의 기다림을 함께 보자는 주장입니다."]]],
    ["korean-6", "topik", 5, "도서 대출 · Interpreting evidence", "설문에서 종이책을 선호한다는 응답이 많았지만, 전자책 대출 건수가 더 높았습니다. 이를 취향의 변화로만 보기는 어렵습니다. 도서관이 올해 전자책 대출 기간을 줄여 같은 사람이 한 권을 여러 번 빌릴 수 있기 때문입니다. 고유 이용자 수까지 비교하면 두 자료의 차이를 더 잘 설명할 수 있겠습니다.", "대출 건수 number of loans · 고유 이용자 distinct users · 선호 preference", [["대출 기간 단축이 해석에 영향을 주는 이유는?", "반복 대출이 건수에 여러 번 잡힐 수 있어서|종이책 설문에 같은 응답만 허용해서|전자책 이용자의 취향이 모두 같아서|종이책 대출 기간도 함께 줄어서", "건수는 대출 행위의 수를 셉니다. 한 사람이 여러 번 빌리면 이용자는 한 명이어도 건수가 늘어납니다."], ["화자가 제안한 추가 지표는 무엇을 구분하는 데 도움이 되나요?", "대출 횟수의 증가와 이용자 규모의 차이|대출된 책의 길이와 가격|종이책의 주제와 전자책의 주제|설문 문항 수와 응답 소요 시간", "중복을 뺀 이용자 수를 건수와 비교하면 같은 사람의 반복 이용을 해석할 수 있습니다."]]],
    ["exhibit", "jlpt", 3, "오래된 직물과 조명", "展示室の照明を明るくすれば、説明は読みやすくなります。ただ、古い布は強い光で色があせます。そこで、布の周りは今の明るさに保ち、説明文だけを照らす小さなライトを取り付けることにしました。", "照明 조명 · 色があせる 색이 바래다 · 保つ 유지하다", [["전시실 전체를 밝히기 어려운 이유는?", "오래된 직물의 색이 바랠 수 있어서|설명문이 강한 빛에 지워져서|전시실이 너무 좁아서|작은 조명을 구할 수 없어서", "強い光で色があせます에서 빛이 직물에 미치는 영향을 설명해요."], ["결정된 조치는 무엇인가요?", "직물 주위는 그대로 두고 설명문만 비춘다.|직물에만 작은 조명을 단다.|전시실 전체를 밝게 한다.|설명문을 다른 방으로 옮긴다.", "説明文だけ의 だけ가 조명을 더할 범위를 한정해요."]]],
    ["survey", "jlpt", 4, "창구 이용 조사 해석", "調査では、窓口を利用した人の満足度は上がりました。しかし、受付時間が短くなったため、来られなくなった人は対象に含まれていません。サービス全体が改善したと言うには、その人たちの意見も確かめる必要があります。", "窓口 창구 · 対象 대상 · 含まれる 포함되다", [["만족도가 올랐다는 수치가 직접 설명하는 대상은?", "실제로 창구를 이용한 사람|운영 시간이 맞지 않아 방문하지 못한 사람|모든 지역 주민|창구에서 일하는 직원", "窓口を利用した人が 조사 범위예요. 이용하지 못한 사람은 빠졌어요."], ["화자가 전체 서비스 개선이라는 결론을 유보하는 근거는?", "운영 시간 단축으로 조사에서 제외된 사람의 경험이 남아서|만족도가 전혀 오르지 않아서|조사에 참여한 사람이 전부 직원이어서|창구 운영 시간을 아직 변경하지 않아서", "短くなったため、来られなくなった人에서 운영 시간 변화와 응답 대상의 관계를 들어요."]]]
  ];
  window.studyRecordings = sets.map(([id,owner,tier,title,script,words,questions])=>{
    const level=window.MALSSI_COURSES.find(c=>c.id===owner).levels[tier];
    for(const [i,[prompt,answers,reason]] of questions.entries()){
      level.items.push({id:"recorded-"+id+"-"+i,setId:"recorded-"+id,recording:id,kind:"listen",audio:script,skill:"상황 듣기",prompt,options:answers.split("|"),explain:reason+"　"+words});
    }
    return {id,owner,tier,title,words,script};
  });
})();

/* BEGIN GENERATED ADVANCED AUDIO */
(() => {
  const clips = [];
  const byQuestion = new Map();
  for (const clip of clips) for (const id of clip.question_ids) byQuestion.set(id,clip);
  for (const course of window.MALSSI_COURSES || []) for (const level of course.levels)
    for (const q of level.items) {
      const clip = byQuestion.get(q.id);
      if (clip && q.kind === 'listen' && q.audio === clip.text) {
        q.recording = clip.id;
        q.audioAttributionRequired = clip.attribution_required;
      }
    }
})();
/* END GENERATED ADVANCED AUDIO */
