"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../site/corrections.js"),"utf8");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const context={window:{}};
vm.runInNewContext(source,context);
const compare=(a,b)=>Array.from(context.window.spellingComparison(a,b,esc));
const cases=[
  ["aple","apple",["ap<mark>＿</mark>le","ap<mark>p</mark>le"]],
  ["appple","apple",["app<mark>p</mark>le","app<mark>＿</mark>le"]],
  ["appel","apple",["app<mark>el</mark>","app<mark>le</mark>"]],
  ["cot","cat",["c<mark>o</mark>t","c<mark>a</mark>t"]],
  ["APLe","apple",["AP<mark>＿</mark>Le","ap<mark>p</mark>le"]],
  ["APPLE","apple",["APPLE","apple"]],
  ["cat","dog",["cat","dog"]],
  ["x","I",["x","I"]],
  ["あ","い",["あ","い"]],
  ["apple","banana",["apple","banana"]],
  ["","a",["<mark>＿</mark>","<mark>a</mark>"]],
  ["a","",["<mark>a</mark>","<mark>＿</mark>"]],
  ["","",["",""]],
  ["あめ","あま",["あ<mark>め</mark>","あ<mark>ま</mark>"]],
  ["사과","사꽈",["사<mark>과</mark>","사<mark>꽈</mark>"]],
  ["🍎a","🍏a",["<mark>🍎</mark>a","<mark>🍏</mark>a"]],
  ["👩‍💻a","👩‍🔬a",["<mark>👩‍💻</mark>a","<mark>👩‍🔬</mark>a"]],
  ["か\u3099く","がく",["<mark>か\u3099</mark>く","<mark>が</mark>く"]],
  ["<a>","<b>",["&lt;<mark>a</mark>&gt;","&lt;<mark>b</mark>&gt;"]],
  ["'<",'"<',["<mark>&#39;</mark>&lt;","<mark>&quot;</mark>&lt;"]],
  ["<img src=x onerror=alert(1)>","apple",["&lt;img src=x onerror=alert(1)&gt;","apple"]],
  ["a".repeat(32)+"b","a".repeat(33),["a".repeat(32)+"b","a".repeat(33)]],
  ["a".repeat(120)+"<","a".repeat(120)+">",["a".repeat(120)+"&lt;","a".repeat(120)+"&gt;"]],
];
for(const [typed,answer,expected] of cases) assert.deepEqual(compare(typed,answer),expected,JSON.stringify([typed,answer]));

// Existing error-sheet hints retain their original broad-span behavior.
const sheet=context.window.createCorrectionSheet({esc,icon:()=>"",speak(){},lang:"en"});
const html=sheet.sheet([{typed:true,mine:"apple<x>",answer:"apple",prompt:"사과"}]);
assert.ok(html.includes("apple<mark>&lt;x&gt;</mark>"));
assert.ok(html.includes("apple<mark>＿</mark>"));
const choice=sheet.sheet([{mine:"cat",answer:"dog",prompt:"동물"}]);
assert.ok(!choice.includes("<mark>"));

// Older browsers still preserve surrogate pairs and leave complex graphemes intact.
const fallback={window:{},Intl:{}};
vm.runInNewContext(source,fallback);
const oldCompare=(a,b)=>Array.from(fallback.window.spellingComparison(a,b,esc));
assert.deepEqual(oldCompare("🍎a","🍏a"),["<mark>🍎</mark>a","<mark>🍏</mark>a"]);
assert.deepEqual(oldCompare("か\u3099く","がく"),["か\u3099く","がく"]);
assert.deepEqual(oldCompare("👩‍💻a","👩‍🔬a"),["👩‍💻a","👩‍🔬a"]);
console.log("TYPED_CONTRAST_OK",cases.length,"spelling cases; correction-sheet and Unicode fallback compatibility");
