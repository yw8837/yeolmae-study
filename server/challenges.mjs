// Each day has one scored attempt across all three languages.
const bank={
 ko:[
 ["택배는 경비실에 맡겨 주세요. 택배를 받을 곳은?",["경비실","우체국","현관 앞"]],
 ["‘문을 닫자 소리가 잦아들었다.’에서 ‘잦아들었다’의 뜻은?",["점점 약해졌다","갑자기 커졌다","거듭 울렸다"]],
 ["‘비가 와도 출발한다’에서 ‘-아도’가 나타내는 관계는?",["양보","목적","원인"]],
 ["점심 전까지 신청서를 내야 한다. 언제 내면 되나요?",["오전에","저녁에","다음 날"]],
 ["‘효과가 집단마다 달랐다’에서 타당한 결론은?",["집단별 차이를 살필 필요가 있다","모든 집단에 효과가 같다","효과가 전혀 없다"]],
 ["‘도착하는 대로 연락해 주세요’는 언제 연락해 달라는 뜻인가요?",["도착한 직후","출발하기 전","도착하기 전날"]],
 ["‘근거가 부족해 판단을 유보했다’에서 ‘유보했다’의 뜻은?",["결정을 미뤘다","결정을 공표했다","결정을 강요했다"]]
 ],
 en:[
 ["“Could I have the receipt?” What does the customer want?",["Proof of payment","A refund","A reservation"]],
 ["“The lab opens at noon, except on Fridays when it opens at ten.” When does it open this Friday?",["10 a.m.","Noon","10 p.m."]],
 ["“The new timetable is provisional.” What might happen?",["The times may change","Every trip is cancelled","Tickets are free"]],
 ["“Please bring your own mug.” What should you bring?",["A cup","A bag","A spoon"]],
 ["“The sample included only volunteers.” Which claim needs more evidence?",["The result applies to everyone","The sample included volunteers","Some people chose to participate"]],
 ["“She turned down the offer.” What did she do?",["Declined it","Improved it","Explained it"]],
 ["“Sales rose after the change, although demand was already rising.” What remains uncertain?",["How much the change caused","Whether sales rose","Whether demand had been rising"]]
 ],
 ja:[
 ["「袋はいりません。」何が不要ですか。",["袋","お金","商品"]],
 ["「雨でも試合をします。」雨の場合はどうしますか。",["試合をする","試合を延期する","試合を中止する"]],
 ["「念のため、控えを残した。」控えを残した目的は？",["万一に備えるため","原本を捨てるため","予定を変えるため"]],
 ["「駅の前で会いましょう。」会う場所は？",["駅の前","駅の中","家の前"]],
 ["「全員が賛成したわけではない。」確実に言えることは？",["賛成しなかった人がいる","全員が反対した","全員が賛成した"]],
 ["「入場するには予約が必要です。」入場前に何をしますか。",["予約する","退場する","返品する"]],
 ["「結果だけでは原因を特定しかねる。」筆者の判断は？",["原因を断定するのは難しい","原因が一つに決まった","結果を無視すべきだ"]]
 ]
};
export function dailyQuestion(day,lang) {
 const index=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
 const [prompt,answers]=bank[lang][index%bank[lang].length], correct=(index+Math.floor(index/7))%3;
 return {prompt,options:answers.map((_,i)=>answers[(i+3-correct)%3]),correct};
}
