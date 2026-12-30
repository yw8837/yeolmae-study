/* Readings reviewed against the meaning of each card. The source vocabulary
 * and the kana pairs are adapted from JMdict (EDRDG), CC BY-SA 4.0.
 * See vocab-licenses/GRADED-JA-LICENSE.txt. Never use these to score audio. */
(() => {
  "use strict";
  const notebook = new Map([
    ["行く", "deck-ja-n5-17"],
    ["経緯", "deck-ja-n1-01"],
    ["免れる", "deck-ja-n1-18"],
    ["行き違い", "core-ja-n2-36"],
    ["共存", "core-ja-n1-24"]
  ]);
  // Row order: spelling, model pronunciation, other acceptable readings.
  // Binding both spelling and sound prevents stale matches on a new sense.
  const variants = new Map([
    ["四", "よん", "し"],
    ["七", "なな", "しち"],
    ["九", "きゅう", "く"],
    ["零", "れい", "ゼロ"],
    ["毎月", "まいつき", "まいげつ"],
    ["毎年", "まいとし", "まいねん"],
    ["私", "わたし", "わたくし", "あたし"],
    ["日本", "にほん", "にっぽん"],
    ["日本語", "にほんご", "にっぽんご"],
    ["日本人", "にほんじん", "にっぽんじん"],
    ["家", "いえ", "うち"],
    ["昨日", "きのう", "さくじつ"],
    ["明日", "あした", "あす", "みょうにち"],
    ["明後日", "あさって", "みょうごにち"],
    ["今年", "ことし", "こんねん"],
    ["行く", "いく", "ゆく"],
    ["寂しい", "さびしい", "さみしい"],
    ["愛想", "あいそう", "あいそ"],
    ["世論", "よろん", "せろん"],
    ["尊い", "とうとい", "たっとい"],
    ["重複", "じゅうふく", "ちょうふく"],
    ["行き違い", "いきちがい", "ゆきちがい"],
    ["情緒", "じょうちょ", "じょうしょ"],
    ["免れる", "まぬがれる", "まぬかれる"],
    ["経緯", "けいい", "いきさつ"],
    ["共存", "きょうぞん", "きょうそん"],
    ["赤色", "あかいろ", "せきしょく"],
    ["白色", "はくしょく", "しろいろ"],
    ["金色", "きんいろ", "こんじき"],
    ["黒色", "くろいろ", "こくしょく"],
    ["青色", "あおいろ", "せいしょく"],
    ["大分", "だいぶ", "だいぶん"],
    ["悪口", "わるくち", "わるぐち", "あっこう"],
    ["一言", "ひとこと", "いちごん", "いちげん"],
    ["年月", "ねんげつ", "としつき"],
    ["夕飯", "ゆうはん", "ゆうめし"],
    ["昼間", "ちゅうかん", "ひるま"],
    ["家主", "いえぬし", "やぬし"],
    ["前日", "ぜんじつ", "まえび"],
    ["手足", "てあし", "しゅそく"],
    ["身体", "しんたい", "からだ"],
    ["着替える", "きがえる", "きかえる"],
    ["相手方", "あいてがた", "あいてかた"],
    ["一昨年", "おととし", "いっさくねん"],
    ["木の葉", "きのは", "このは"],
    ["面目", "めんもく", "めんぼく"],
    ["その他", "そのた", "そのほか"],
    ["裏面", "りめん", "うらめん"],
    ["昨夜", "さくや", "ゆうべ"],
    ["空地", "くうち", "あきち"],
    ["各国", "かっこく", "かくこく"],
    ["翌年", "よくねん", "よくとし"],
    ["日数", "にっすう", "ひかず"],
    ["卵形", "らんけい", "たまごがた"],
    ["緑色", "みどりいろ", "りょくしょく"],
    ["皆", "みな", "みんな"],
    ["商人", "しょうにん", "あきんど"],
    ["老若", "ろうにゃく", "ろうじゃく"],
    ["河口", "かこう", "かわぐち"],
    ["河岸", "かがん", "かわぎし"],
    ["緑化", "りょくか", "りょっか"],
    ["水面", "すいめん", "みなも"],
    ["保健所", "ほけんじょ", "ほけんしょ"],
    ["面倒くさい", "めんどくさい", "めんどうくさい"],
    ["行き渡る", "ゆきわたる", "いきわたる"],
    ["塩水", "えんすい", "しおみず"],
    ["掌", "たなごころ", "てのひら"],
    ["面倒臭い", "めんどうくさい", "めんどくさい"],
    ["故郷", "ふるさと", "こきょう"],
    ["頬", "ほお", "ほほ"],
    ["薪", "たきぎ", "まき"],
    ["描く", "かく", "えがく"],
    ["投票所", "とうひょうじょ", "とうひょうしょ"]
  ].map(([term, sound, ...others]) => [term, {sound, others:Object.freeze(others)}]));

  // The second reading belongs to a different sense. Only show it as a
  // contrast after the learner has submitted it, never as a correct option.
  const contrasts = new Map([
    ["一日", ["ついたち", "いちにち", "달력의 1일", "주로 하루 동안"]],
    ["一月", ["いちがつ", "ひとつき", "1월", "한 달 동안"]],
    ["何時", ["なんじ", "いつ", "몇 시", "언제"]],
    ["分", ["ふん", "ぶん", "시간 단위인 분", "몫, 분량"]],
    ["十", ["とお", "じゅう", "사과 열 개의 ‘열’", "숫자 10"]],
    ["月", ["つき", "がつ", "하늘에 뜬 달", "1월의 ‘월’"]],
    ["空", ["そら", "から", "하늘", "속이 빔"]],
    ["辛い", ["からい", "つらい", "맛이 맵다", "견디기 힘들다"]],
    ["角", ["かど", "つの", "길모퉁이", "동물의 뿔"]],
    ["市場", ["しじょう", "いちば", "경제 용어인 시장", "장을 보는 곳"]],
    ["人事", ["じんじ", "ひとごと", "직원 배치", "남의 일"]],
    ["分別", ["ふんべつ", "ぶんべつ", "사리를 판단함", "종류별로 나눔"]],
    ["経緯", ["けいい", "たてよこ", "일이 진행된 과정", "날실과 씨실"]],
    ["金", ["かね", "きん", "돈", "금속인 금"]],
    ["目下", ["めした", "もっか", "아랫사람", "지금, 현재"]],
    ["表", ["おもて", "ひょう", "겉면", "내용을 정리한 표"]],
    ["仮名", ["かめい", "かな", "임시로 붙인 이름", "일본어 글자 가나"]],
    ["金星", ["きんせい", "きんぼし", "행성 금성", "뜻밖의 큰 승리"]],
    ["大勢", ["たいせい", "おおぜい", "일의 흐름, 대세", "많은 사람"]]
  ]);
  const none=Object.freeze([]);
  const graded=e=>e.id==="ja/"+e.term && /^ja[0-9]$/.test(e.band);
  // Reviewed spellings for the same words and readings in JMdict.
  // Neither other homophones nor kanji on kana-only tasks qualify.
  const writtenForms=new Map([
    ["ご飯", ["ごはん","御飯"]],
    ["朝ご飯", ["あさごはん","朝ごはん","朝御飯"]],
    ["昼ご飯", ["ひるごはん","昼ごはん","昼御飯"]],
    ["晩ご飯", ["ばんごはん","晩ごはん","晩御飯"]],
    ["お茶", ["おちゃ","御茶"]],
    ["お金", ["おかね","御金"]],
    ["ありがとう", ["ありがとう","有難う","有り難う","有りがとう"]],
    ["こじれる", ["こじれる","拗れる"]],
    ["かばん", ["かばん","鞄"]],
    ["いろいろ", ["いろいろ","色々"]]
  ]);
  function written(e,mode,input) {
    if(!graded(e) || (mode!=="term" && mode!=="context"))return false;
    // These term prompts specify hiragana. A sentence doesn't.
    if(mode==="term" && (e.term==="かばん" || e.term==="いろいろ"))return false;
    const row=writtenForms.get(e.term);
    return !!row && row[0]===e.reading && row.includes(input,1);
  }
  function others(e) {
    const row=variants.get(e.term);
    if(!row || row.sound!==e.reading) return none;
    if(graded(e) || (e.lang==="ja" && notebook.has(e.term) && notebook.get(e.term)===e.id))
      return row.others;
    return none;
  }
  function alternatives(e) {
    const count=others(e).length;
    return count===1?"두 읽기 모두 정답":count===2?"세 읽기 모두 정답":"";
  }
  function cue(e,translation="") {
    const hint=translation || e.meaning;
    if(!graded(e))return hint;
    // Ask for the conventional calendar form explicitly. The dictionary
    // also lists ichinichi for the first day in less common usage.
    if(e.term==="一日" && e.reading==="ついたち")return hint+" · 달력에서 가장 흔한 읽기";
    if(e.term==="十" && e.reading==="とお")return hint+" · 일본 고유어";
    if(!translation && e.term==="分" && e.reading==="ふん")return hint+" · 5분을 말할 때";
    return hint;
  }
  function example(e,role) {
    const row=contrasts.get(e.term);
    if(!row || row[0]!==e.reading || !(graded(e) || others(e).length))return null;
    const line=window.StudyReadingScenes?.byTerm[e.term]?.[role];
    if(!line || !line.text?.includes(e.term))return null;
    const allowed=role==="other"?[row[1]]:[row[0],...others(e)];
    return allowed.includes(line.reading)?line:null;
  }
  function contrast(e,answer) {
    const row=contrasts.get(e.term);
    if(!row || row[0]!==e.reading || !(graded(e) || others(e).length) || !answer) return null;
    const kana=String(answer).normalize("NFKC").trim().replace(/[ァ-ヶ]/g,
      c=>String.fromCharCode(c.charCodeAt(0)-96));
    if(kana!==row[1]) return null;
    const [sound,entered,meaning,other]=row;
    const exampleLine=example(e,"other");
    return {entered,meaning,other,example:exampleLine,text:`${sound} · ${meaning}\n${entered} · ${other}`};
  }
  function sounds(e,comparison) {
    const also=others(e);
    if(!also.length && !comparison)return none;
    return [e.reading,...also,...(comparison?[comparison.entered]:[])];
  }
  // Buttons carry only an index. Playback resolves the card again so a stale
  // tap cannot reveal the answer to a new question or speak user-supplied text.
  function controls(e,comparison,esc,icon) {
    const words=sounds(e,comparison);
    if(!words.length)return "";
    const button=(text,i)=>`<button type="button" data-action="readKana" data-reading-index="${i}"
      class="jp-audio" aria-label="${esc(text)} 듣기">${icon("sound")}<span lang="ja">${esc(text)}</span></button>`;
    if(!comparison)return `<div class="jp-play" role="group" aria-label="${esc(e.term)} 읽기">${words.map(button).join("")}</div>`;
    const entry=comparison.example;
    const extra=entry?`<details class="jp-usage"><summary>내 답은 언제 쓸까요?</summary>
      <div><p lang="ja">${esc(entry.text)}</p><button type="button" data-action="readKana" data-reading-usage
        aria-label="내 답이 쓰인 예문 듣기">${icon("sound")}</button><p>${esc(entry.ko)}</p></div>
    </details>`:"";
    const target=alternatives(e) || "이 문제의 답";
    return `<div class="reading-contrast" role="group" aria-label="뜻에 따른 읽기">
      <div><div class="jp-play">${words.slice(0,-1).map(button).join("")}</div>
        <div><small>${target}</small>${esc(comparison.meaning)}</div></div>
      <div><div class="jp-play">${button(comparison.entered,words.length-1)}</div>
        <div><small>내 답</small>${esc(comparison.other)}</div></div>
      ${extra}
    </div>`;
  }
  function playReading(e,comparison,button,actions) {
    const index=Number(button.dataset.readingIndex);
    if(!Number.isInteger(index) || index<0 || !button.isConnected)return;
    const text=sounds(e,comparison)[index];
    if(!text || text!==button.querySelector("[lang=ja]")?.textContent)return;
    return window.WordSounds.play(actions,{lang:"ja",term:e.term,reading:text},{button});
  }
  window.JapaneseAnswers=Object.freeze({others,alternatives,cue,example,contrast,sounds,controls,playReading,written});
})();
