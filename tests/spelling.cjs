const assert=require("node:assert/strict");
global.window=global;
global.MALSSI_COURSES=[];
for(const name of ["words","word-deck","core-en","graded-en","graded-ref-en","ipa-en","spelling","postcard-deck"])require("../site/"+name);
for(const card of PostcardDeck.cards){
  for(const {en} of card.items)assert.ok(Spelling.pronunciation(en.term),en.term);
}
assert.equal(Spelling.pronunciation("watermelon"),"ˈwɔtɚˌmɛlən");
const original=MALSSI_WORDS.filter(e=>e.lang==="en");
const terms=original.map(e=>e.term).concat([...StudyVocabEN,...StudyRefEN].flat().map(e=>e[0]));
for(const word of original)assert.ok(Spelling.canPlay(word),word.id);
for(const term of terms)assert.ok(Spelling.ipa(term,"en"),term);
assert.equal(Spelling.ipa("water","ja"),"");
for(const [term,meaning,value] of [["a","","eɪ"],["the","","ði"],["and","","ænd"],["of","","ʌv"],["anomaly","","əˈnɑməli"],["book","","bʊk"],["live","살다","lɪv"],
 ["parking permit","주차 허가증","ˈpɑɹkɪŋ ˈpɝmɪt"],["permit","허가하다","pɚˈmɪt"],
 ["Wednesday","","ˈwɛnzdeɪ"],["thirty","","ˈθɝti"],["arrive","","əˈɹaɪv"],
 ["meta-analysis","","ˈmɛtə əˈnæləsɪs"],["interpolate","","ɪnˈtɝpəˌleɪt"],
 ["accountability","","əˌkaʊntəˈbɪləti"],["abstract","논문 초록","ˈæbˌstɹækt"],["survey","설문","ˈsɝˌveɪ"],
 ["record","기록하다","ɹəˈkɔɹd"],["record","성적","ˈɹɛkɚd"],
 ["estimate","추산; 견적","ˈɛstəmət"],["estimate","추정하다","ˈɛstəˌmeɪt"],
 ["attribute","형질 · 성질","ˈætɹəˌbjut"],["attribute","원인을 돌리다","əˈtɹɪbjut"],
 ["delegate","대의원","ˈdɛləɡət"],["delegate","업무를 위임하다","ˈdɛləˌɡeɪt"],
 ["convert","개종하다","kənˈvɝt"],["combine","결합하다","kəmˈbaɪn"],
 ["contrast","대조하다","kənˈtɹæst"],["contrast","반면","ˈkɑntɹæst"],
 ["resume","이력서","ˈɹɛzəˌmeɪ"],["resume","계속되다","ɹɪˈzum"],["wind","바람","wɪnd"]])
 assert.ok(Spelling.ipa(term,"en",false,meaning).includes("/"+value+"/"),term);
for(const day of "Monday Tuesday Wednesday Thursday Friday Saturday Sunday".split(" ")){
  assert.ok(Spelling.pronunciation(day).endsWith("deɪ"),day);
}
console.log("IPA_OK",original.length,terms.length,Object.keys(StudyIPA).length);
