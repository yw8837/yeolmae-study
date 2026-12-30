"use strict";
const assert=require("node:assert/strict");
const {readFileSync,readdirSync}=require("node:fs");
const {createHash}=require("node:crypto");
const {join}=require("node:path");
global.window={};
global.location={href:"https://study.example/"};
for(const name of ["english","japanese","conversation","words","word-deck","core-en","core-ja",
  "korean","word-memory","word-round","ipa-en","spelling","sound-pairs","course-sounds",
  "letter-sources","word-sounds","postcard-audio","wardrobe"])require("../site/"+name+".js");
window.hangulAudio={clipFor:(label,lang)=>window.letterSources[lang][label],youngClip:()=>null};
const w=window.Wardrobe;
const manifest=require("../tools/data/wardrobe-voices.json");
const root=join(__dirname,"..");
const digest=b=>createHash("sha256").update(b).digest("hex");
// Independent labels, file routes and digests of the audio selected by ear.
// JA uses the reading. Verify the actual portable contents in the browser too.
const bank={
  "ko|꽃":["site/picture-audio/ko-af43.mp3","572ea3142141c50c3545d2cefe65e85a8c125d812688728a4778fda5b06f4ec1"],
  "en|flower":["site/voices/core-en0-129.mp3","9e9bc84ed4da94373075b1c59237fa76eddea9de21fc5cd60fe081a2a7d49249"],
  "ja|はな":["site/voices/core-ja0-288.mp3","ed48eb66716aa300bfbae7e84a90375b796e5b6890a3a722e457b1b10aedb338"],
  "ko|우산":["site/picture-audio/ko-c6b0-c0b0.mp3","67e09c69c2eab06adfa93c8a07d35eb174f4782612b6db780a8d301fdb3b8732"],
  "en|umbrella":["site/voices/core-en1-139.mp3","6317357297082d68c9aad896dabb581a2809e2d0f0d6eb91c0aa1d20a3902a64"],
  "ja|かさ":["site/voices/core-ja0-155.mp3","33b30deaff59f1e14af7b5b6ae957363782afb89e83051f235c1cbf56f2295fb"],
  "ko|모자":["site/picture-audio/ko-baa8-c790.mp3","d33be1f13cacfe6d80b1e73729a882525095e838bdad07629e9a8e7eb6888ba0"],
  "en|hat":["site/voices/deck-en-hat.mp3","2bd4951c3cf67c49abbb5d9b2477334ffd822820b51f769191f2186a55e62f2e"],
  "ja|ぼうし":["site/voices/core-ja0-159.mp3","008f43a9214976af1186c063112ae76812c324a932deda29eb8f9e136d52a79a"],
  "ko|빵":["site/picture-audio/ko-be75.mp3","728b69ec6f414c9e3fb5aca6fb0a6067cc7accce154207062642e7a186311706"],
  "en|bread":["site/voices/deck-en-bread.mp3","4277682177f2b36ffbe2452c14e5d650dc128ad2a651a0a9f9735852f2f1652c"],
  "ja|パン":["site/voices/core-ja0-312.mp3","796425489fa0d0f211679dc9c93295c8e63bf4318339960a02bbea8ad784624e"],
  "ko|배":["site/picture-audio/ko-bc30.mp3","3a8f48541090139e16934a4db06940538319ed0663315c21c200f2cb0e82d77c"],
  "en|boat":["site/voices/pair-boat.mp3","4b7e07b4d0c036a6a68b6f6f92d795cd4d3b4263ca995738ce1d000fa8112cd5"],
  "ja|ふね":["site/voices/core-ja0-370.mp3","f2d152a4c5c7c002c63a71dc70f1d4b99b77004d7cede8f2cc59cf973baa1e7f"],
  "ko|별":["site/picture-audio/ko-bcc4.mp3","2ead5b87df03e28a92aa71d0fa2cd23644e7ba72b69f1778a6e456859b391b63"],
  "en|star":["tools/data/postcards/en-5581a046ff9c4ece.mp3","1548110e83763a28f07690344b016f390f428b01479ce44c064a262ad370cdee"],
  "ja|ほし":["site/voices/core-ja1-243.mp3","72f187c83f7c924630cd7e62f73021c47cc55494834ef08c3d74ef2ca6bc055b"],
  "ko|그림":["site/picture-audio/ko-adf8-b9bc.mp3","9977b5f8f509d0b103e6e17b346b31d65226a616cfd999c45af4de850b9d91dd"],
  "en|picture":["site/voices/core-en1-121.mp3","bd3a37d6a04e6aaf5d407b49ffb8b74ef0c1618afb0158549fc4ab775fd9f1ad"],
  "ja|え":["site/kana/3048.mp3","25a5200c4a8946663eef9ce986143ec2f7513e07da6d69767f8fe853416e010e"],
  "ko|눈":["site/picture-audio/ko-b208.mp3","b7fc028f1d0c417a3a1bca4a0a29ebec8bc6c273dda11a5145eae995848f6198"],
  "en|snow":["site/voices/core-en0-134.mp3","3bb1c93894118b85f654e90339b601461c175b70cb545bba03efcc480ce6a762"],
  "ja|ゆき":["site/voices/core-ja0-281.mp3","8d8ae10326d8c7da59d660b8e24ecf7647a0253e6019c9120c6f5c339055cfb6"],
  "ko|카메라":["site/picture-audio/ko-ce74-ba54-b77c.mp3","08300ccaa3118a87776c3db394a7e4d35bcb404b8fc253d5868bc64e6cfa595d"],
  "en|camera":["site/listen/looks/look-en-photo.mp3","9b692ef3f1297c442ae92b19e9b24365fb88cdabcfd12a1161e80dabbb39e054"],
  "ja|カメラ":["site/voices/core-ja0-054.mp3","6796175ae558f0b9dbb2856ca977fa8fc99cc1867216374872d2a4d1042b3f0d"],
  "ko|공룡":["site/listen/looks/look-ko-dino.mp3","886ee80e064bc7c70dc7e9eef981b5ae5e6c548869a4f6ba64c3b4cd7f6909eb"],
  "en|dinosaur":["site/listen/looks/look-en-dino.mp3","0ea199c1f9b14832f92ef935ee95f727b558a54c58cffbcad2f46e26c5cec326"],
  "ja|きょうりゅう":["site/listen/looks/look-ja-dino.mp3","e475a5ea1d1873a686382616718e711c16eaacbb1578889e4bee9bc04082c1b1"],
  "ko|마법":["site/listen/looks/look-ko-magic.mp3","834b38933312baf5d89bbac55f16ae3678a2b2bff0145f15a39e3b17421e55bd"],
  "en|magic":["site/listen/looks/look-en-magic.mp3","13a6c91e3bc2950db570d489ff2803d75160cefefffc865a1d9f5a8675f01752"],
  "ja|まほう":["site/listen/looks/look-ja-magic.mp3","503e4b14e4638f997f6ae7f0d34b81c56d220b85a513d3cc8fe58567ee153e7d"],
  "ko|왕관":["site/listen/looks/look-ko-crown.mp3","adc7bcf784a95708161016bf54012e55a59298cb5cbf14778821c501d2c1e807"],
  "en|crown":["site/listen/looks/look-en-crown.mp3","e446afed5117a84722fa36f0c2dfb25e9f83fc49dc2a2ee8984d8f86297e95c4"],
  "ja|おうかん":["site/listen/looks/look-ja-crown.mp3","a0ca700d77ef957a7ef40e64fb7942dae93f1c9966e026f9d5281d80866fba9c"]
};
const milestones=[1,2,4,7,10,14,20,28,40,60,80,100];
assert.deepEqual(w.looks.map(x=>x.day),milestones);
assert.equal(new Set(w.looks.map(x=>x.id)).size,12);
for(let i=0;i<=105;i++){
  // These dates have empty days between them. Duplicates never count twice.
  const p={days:Array.from({length:i},(_,j)=>new Date(Date.UTC(2026,0,1+2*j)).toISOString().slice(0,10))};
  p.days=p.days.concat(p.days);
  const before=JSON.stringify(p);
  for(const item of w.looks)assert.equal(w.eligible(p,item.id),i>=item.day);
  for(const invalid of ["unknown","constructor","__proto__",{},1,false,null])assert.ok(!w.eligible(p,invalid));
  assert.ok(w.eligible(p,""));
  assert.equal(JSON.stringify(p),before);
}
const reviewed=new Set(),newAudio=[];
for(const item of w.looks){
  for(const lang of ["ko","en","ja"]){
    const part=w.entry(item,lang);
    assert.equal(part.lang,lang);
    const key=lang+"|"+(part.reading || part.term);
    const [filename,hash]=bank[key], buf=readFileSync(join(root,filename));
    assert.equal(digest(buf),hash,key);
    if(filename.startsWith("tools/")){
      assert.ok(part.source.startsWith("data:audio/"));
      assert.equal(digest(Buffer.from(part.source.split(",")[1],"base64")),hash);
    }else{
      assert.equal("site"+new URL(part.source,location.href).pathname,filename,key);
    }
    if(filename.startsWith("site/listen/looks/")){
      const r=manifest.clips[key];
      assert.equal("site/"+r.file,filename);
      assert.equal(r.sha256,hash);
      assert.equal(r.listening,"checked");
      assert.equal(r.style,"F1");
      assert.equal(r.spoken,part.reading || part.term);
      assert.equal(r.term,part.term);
      assert.ok(r.ms>=600 && r.ms<=1550);
      newAudio.push(filename.split("/").pop());
    }
    assert.ok(!reviewed.has(key));
    reviewed.add(key);
  }
}
assert.equal(reviewed.size,36);
assert.equal(Object.keys(bank).length,36);
assert.equal(Object.keys(manifest.clips).length,10);
assert.equal(newAudio.length,10);
assert.deepEqual(readdirSync(join(root,"site/listen/looks")).sort(),newAudio.sort());
console.log("WARDROBE_AUDIO_OK 12 outfits, 36 labelled recordings, 106 day counts");
