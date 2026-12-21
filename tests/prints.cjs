const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const src=name=>fs.readFileSync(name,"utf8");
const {PrintParser:p,Wanko:w}=vm.runInNewContext(src("generator.js")+"\n"+src("print-parser.js")+"\n;globalThis");
const mix=src("samples/print.txt"),paired=[
  ["私は学生です。","I am a student.","am",0],
  ["私たちは毎朝走ります。","We run every morning.","run",1],
  ["彼は医者です。","He is a doctor.","is",2],
  ["彼女は英語を勉強します。","She studies English.","studies",3],
  ["公園には猫がいます。","There is a cat in the park.","There is",9],
  ["私は本を読んでいます。","I am reading a book.","am reading",11],
  ["私は家にいました。","I was at home.","was",12],
  ["彼は昨日駅に行きました。","He went to the station yesterday.","went",12],
  ["私は走っていました。","I was running.","was running",13],
  ["明日行きます。","I will go tomorrow.","will",15],
  ["英語を学ばなければいけません。","I have to study English.","have to",17],
  ["私はピアノを弾きたいです。","I want to play the piano.","to play",18],
  ["この本は英語で書かれています。","This book is written in English.","is written",24],
  ["京都に行ったことがあります。","I have visited Kyoto before.","have visited",27]
];
const [a,b,c]=p.parse(mix);
assert.equal(a.blankAnswer,"are");assert.equal(a.kind,"穴埋め");
assert.equal(b.blankAnswer,"studies");assert.equal(b.kind,"選択");assert.equal(b.choices.length,3);
assert.equal(c.blankAnswer,"like");assert.equal(c.kind,"並べ替え");assert.ok(c.review);
for(const q of [a,b,c]){assert.ok(w.consistent(q));assert.equal(q.issue,"");}
const txt=paired.map(([jp,en],i)=>"("+(i+1)+") "+jp+"\n"+en).join("\n");
const rows=p.parse(txt);
assert.equal(rows.length,paired.length);
for(const [i,q] of rows.entries()){
 const [jp,en,answer,index]=paired[i];
 assert.equal(q.jp,jp);assert.equal(q.fullSentence,en);
 assert.equal(q.blankAnswer,answer);assert.equal(q.unit,p.units[index]);
 assert.equal(q.issue,"",en);assert.ok(w.consistent(q));
}
assert.equal(p.parse(mix+"\n\f\n"+txt).length,paired.length+3);
assert.equal(p.parse("日本語,英文\n私は学生です。,I am a student.")[0].blankAnswer,"am");
assert.equal(p.parse("日本語\t英文\t答え\n私は学生です。\tI () a student.\tam")[0].blankAnswer,"am");
assert.equal(p.parse("①私は学生です。\nI (   ) a student.\n【解答】\n①am")[0].fullSentence,"I am a student.");
assert.ok(p.parse("I am a student.")[0].issue);
assert.ok(p.parse("日本語：私は学生です。\n英文：I (   ) a student.")[0].issue);
assert.ok(p.parse("私は学生です。\nI ( am / is / are ) a student.")[0].review);
const wrong=p.parse(JSON.stringify({questions:[{jp:"私は家にいました。",en:"I was at home.",grade:1,unit:p.units[0]}]}))[0];
assert.ok(wrong.issue);assert.equal(wrong.blankAnswer,"was");
assert.ok(p.validate({...rows[0],blankAnswer:"was"}));
assert.equal(p.parse("彼は忙しいです。\nHe (   ) busy.\nA. am B. is C. are\n解答: B")[0].blankAnswer,"is");
assert.equal(p.parse("(1) 昨日彼は忙しかった。\nHe is busy.\n【解答】\n(1) He was busy.")[0].kind,"書き換え");
assert.equal(p.parse("私は学生です。\nI [am] a student.")[0].issue,"");
assert.equal(p.parse("私は今泳いでいます。\nI ( ) ( ) now.　答え：am swimming")[0].fullSentence,"I am swimming now.");
assert.ok(p.parse("解答だけです。").every(q=>q.issue));
assert.equal(p.key("I am a student."),p.key("I am a student!"));
assert.ok(!/print-|readers\//.test(src("index.html")+src("script.js")));
console.log("プリントの単元、空欄、解答、要確認、範囲、ファイル境界の確認 OK");
