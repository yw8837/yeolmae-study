const assert=require("node:assert/strict");
global.window=global;
global.MALSSI_COURSES=[];
for(const name of ["words","word-deck","core-en","graded-en","graded-ref-en","ipa-en","spelling"])require("../site/"+name);
const original=MALSSI_WORDS.filter(e=>e.lang==="en");
const terms=original.map(e=>e.term).concat([...StudyVocabEN,...StudyRefEN].flat().map(e=>e[0]));
for(const word of original)assert.ok(Spelling.canPlay(word),word.id);
for(const term of terms)assert.ok(Spelling.ipa(term,"en"),term);
assert.equal(Spelling.ipa("water","ja"),"");
for(const [term,meaning,value] of [["anomaly","","əˈnɑməli"],["book","","bʊk"],["live","살다","lɪv"],
 ["resume","이력서","ˈɹɛzəˌmeɪ"],["resume","계속되다","ɹɪˈzum"],["wind","바람","wɪnd"]])
 assert.ok(Spelling.ipa(term,"en",false,meaning).includes("/"+value+"/"),term);
console.log("IPA_OK",original.length,terms.length,Object.keys(StudyIPA).length);
