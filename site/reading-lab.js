/* These changing-data drills supplement the authored exam bank. Each version has stable IDs. */
(() => {
  const minute = value => String(Math.floor(value/60)).padStart(2,"0")+":"+String(value%60).padStart(2,"0");
  const qty = n => n.toLocaleString("en-US");
  const timeChoices = n => [0,-15,15,30].map(delta=>minute(n+delta));
  const jaNames = ["北町","広場前","中央駅","資料館前"];
  const enNames = ["Market Square","Cedar Street","Union Station","Museum Gate"];
  const weekdays = ["Monday","Tuesday","Wednesday","Thursday","Friday"];
  const jpDays = ["月","火","水","木","金"];
  function timetable(ja, campus, tier, v) {
    const stops=ja?jaNames:campus?["North Hall","The Library","Science Center","East Hall"]:enNames;
    const stop=(v+tier)%4;
    const start=8*60+5*((v*3+tier)%7);
    const stopOffset=[0,5,12,18][stop];
    const every=[15,20,30][(v+tier)%3];
    const departures=Array.from({length:5},(_,i)=>start+i*every);
    const arrivals=departures.map(t=>t+stopOffset);
    const last=(v%2)+2;
    const deadline=arrivals[last]+3+v%6;
    const skip=tier>=3 && v%3!==1 ? last : -1;
    const chosen=tier===0 ? (v%4) : skip===last ? last-1 : last;
    const day=(tier+v)%5;
    let context=ja?`循環バス　${jpDays[day]}曜日\n出発時刻　${departures.map(minute).join(" ／ ")}\n各停留所までの時間（出発地から）\n${stops.map((s,i)=>s+"　"+[0,5,12,18][i]+"分").join("\n")}`:
      `${campus?"Campus shuttle":"Staff shuttle"} · ${weekdays[day]}\nDepartures: ${departures.map(minute).join(" / ")}\nTravel time from the terminal\n${stops.map((s,i)=>s+" · "+[0,5,12,18][i]+" min").join("\n")}`;
    if (skip>=0) context+=ja?`\n本日の変更　${minute(departures[skip])}発は全区間運休します。`:`\nService update: The ${minute(departures[skip])} departure is canceled today.`;
    const answer=tier===0?arrivals[chosen]:departures[chosen];
    return {context,prompt:tier===0?`${minute(departures[chosen])} 출발편은 ${stops[stop]}에 몇 시에 도착하나요?`:
      `${stops[stop]}에 ${minute(deadline)}까지 도착하려면 가장 늦게 몇 시 출발편을 탈 수 있나요?`,
      options:tier===0?timeChoices(answer):[answer,...departures.filter(t=>t!==answer).slice(0,3)].map(minute),
      explain:`${minute(departures[chosen])} 출발편에 소요 시간 ${stopOffset}분을 더하면 ${minute(arrivals[chosen])}에 도착합니다.`+
        (tier>0?` 다음 편은 ${skip===last?"운휴입니다.":minute(arrivals[chosen+1])+" 도착이라 약속 시간보다 늦습니다."}`:"")};
  }
  function booking(ja,campus,tier,v) {
    const rooms=ja?["桜の間","松の間","竹の間","梅の間"]:campus?["Birch Lab","Cedar Lab","Maple Lab","Pine Lab"]:["Birch Room","Cedar Room","Maple Room","Pine Room"];
    const count=8+(v*3+tier)%16;
    const meeting=10*60+15*((v+tier)%6);
    const chosen=(v+tier)%4;
    const rows=rooms.map((name,i)=>{
      const role=(i-chosen+4)%4;
      return {name,seats:role===1?count-1:count+1+(i*3+v)%7,
        screen:role!==2,available:role===3?meeting+30:meeting-15,
        fee:20+(v%5)*5+role*5};
    });
    const fee=r=>ja?qty(r.fee*100)+"円":"$"+r.fee;
    const context=(ja?"会議室予約　料金は1回分\n部屋 ／ 定員 ／ スクリーン ／ 利用開始 ／ 料金":"Room bookings · charge per booking\nRoom / Seats / Screen / Available from / Fee")+"\n"+
      rows.map(r=>[r.name,r.seats,ja?(r.screen?"あり":"なし"):(r.screen?"yes":"no"),minute(r.available),fee(r)].join(" / ")).join("\n");
    if (tier<2) return {context,prompt:`${rooms[chosen]}을 한 번 예약하려면 얼마를 내야 하나요?`,options:[rows[chosen],...rows.filter((_,i)=>i!==chosen)].map(fee),
      explain:`${rooms[chosen]} 행의 마지막 칸이 1회 예약 요금입니다. 표의 요금 단위와 방 이름을 함께 확인하세요.`};
    return {context,prompt:`${minute(meeting)}부터 ${count}명이 화면을 보며 회의합니다. 세 조건을 모두 충족하는 방은 어디인가요?`,
      options:[rooms[chosen],...rooms.filter((_,i)=>i!==chosen)],
      explain:`${rooms[chosen]}은 ${rows[chosen].seats}명이 들어가며 화면이 있고 ${minute(rows[chosen].available)}부터 쓸 수 있습니다. 다른 방은 정원, 화면, 시작 시각 중 하나가 맞지 않습니다.`};
  }
  function invoice(ja,campus,tier,v) {
    const units=4+(v+tier)%8, unitPrice=12+(v*3)%7, shipping=5+v%4;
    const returned=1+v%2, limit=(v%2===0?units-1:units+1)*unitPrice;
    const subtotal=(tier<2?units:units-returned)*unitPrice;
    const delivery=tier<4 || units*unitPrice<limit ? shipping : 0;
    const total=subtotal+delivery;
    const money=n=>ja?qty(n*100)+"円":"$"+n;
    let context=ja?`備品注文票\nファイルケース　${units}個\n単価　${money(unitPrice)}\n配送料　${money(shipping)}`:
      `${campus?"Student Union":"Office Services"} · supply order\nFile cases: ${units}\nPrice per case: ${money(unitPrice)}\nStandard delivery charge: ${money(shipping)}`;
    if (tier>=2) context+=ja?`\n返品票　${returned}個を返品。返品分の商品代金は全額返金、配送料は変更なし。`:`\nReturn receipt: ${returned} ${returned===1?"case was":"cases were"} returned for a full refund of the item price. The original delivery charge is unchanged.`;
    if (tier>=4) context+=ja?`\n注文条件　返品前の商品合計が${money(limit)}以上なら送料無料。`:`\nOrder terms: Delivery is free if the original merchandise subtotal, before returns, is at least ${money(limit)}.`;
    return {context,prompt:"배송 조건까지 적용하면 최종 부담액은 얼마인가요?", options:[total,total+unitPrice,total-shipping,total+unitPrice+shipping].map(money),
      explain:`상품 대금은 ${tier>=2?units+"개에서 "+returned+"개를 뺀 ":""}${tier<2?units:units-returned}개 × ${money(unitPrice)} = ${money(subtotal)}입니다. ${delivery?"배송료 "+money(delivery)+"를 더합니다.":"원래 주문액이 무료 배송 기준 이상이므로 배송료는 없습니다."}`};
  }
  function observations(tier,v) {
    const n=20+v, left=8+(v%5), right=left+2+(tier+v)%4;
    const context=`Research skills workshop\nTwo groups of ${n} seedlings were grown for ten days. The mean increase in height was ${left} mm in Tray A and ${right} mm in Tray B.\n`+
      (v%2===0?"Tray A stood by a shaded wall; Tray B stood by a window. Only Tray B received the new fertilizer.":"The trays received equal light and water. The seedlings in Tray B came from a different supplier and received the new fertilizer.");
    if (tier<3) return {context,prompt:"두 집단의 평균 성장량 차이는 얼마인가요?",options:[right-left,left,right,right+left].map(n=>n+" mm"),
      explain:`평균 성장량의 차이는 ${right} − ${left} = ${right-left} mm입니다. 묘목 수는 집단 평균의 차이를 구할 때 다시 곱하지 않습니다.`};
    const other=v%2===0?"받은 빛의 양":"묘목의 공급처";
    return {context,prompt:"비료만의 효과를 분리하려면 무엇을 바꿔 다시 실험해야 하나요?",options:[other+"를 두 집단에서 같게 하고 비료 처리만 달리한다.","두 집단에 모두 비료를 주고 성장량의 합만 비교한다.","성장량이 큰 묘목만 골라 다시 평균을 낸다.","다른 조건은 그대로 두고 측정 단위를 바꾼다."],
      explain:`비료 사용 여부와 함께 ${other}도 달랐습니다. 그 조건을 통제해야 성장 차이를 해석할 수 있습니다.`};
  }
  for (const course of window.MALSSI_COURSES.filter(c=>["toeic","toefl","jlpt"].includes(c.id))) {
    const ja=course.id==="jlpt", campus=course.id==="toefl";
    course.levels.forEach((level,tier)=>{
      level.appliedReading=[];
      for (let v=0;v<12;v++) {
        for (const [key,task] of [["schedule",()=>timetable(ja,campus,tier,v)],["booking",()=>booking(ja,campus,tier,v)],
          [campus?"study":"order",()=>campus?observations(tier,v):invoice(ja,campus,tier,v)]]) {
          level.appliedReading.push({...task(), id:`applied-v1-${course.id}-${tier}-${key}-${v}`, exercise:key});
        }
      }
    });
  }
})();
