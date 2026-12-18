const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const saved=new Map();
const context=vm.createContext({
  console,assert,URLSearchParams,location:{hash:"",search:""},document:{addEventListener(){}},
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
});
vm.runInContext(["generator.js","script.js","exam.js","book.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n")+"\n("+audit.toString()+")()",context);
function audit(){
  let lessons=0,total=0,examCount=0,high=0;
  for(const [g,units] of Object.entries(GRAMMAR_UNITS)){
    for(const u of units){
      for(const secret of [true,false]){
        const html=renderMenuItem(u,secret);
        assert.ok(html.includes("仕上げの１問")&&!html.includes("undefined")&&!html.includes("null"),u);
        lessons++;
      }
      const advanced=Wanko.catalogue(u,+g,"extra").filter(q=>q.advanced);
      assert.equal(advanced.length,32,u);
      assert.equal(new Set(advanced.map(q=>q.form)).size,2,u);
      for(const q of advanced){
        assert.equal(q.lesson,Wanko.lesson(u).title);
        assert.ok(q.hint&&q.explanation);
        assert.ok(Wanko.matches(q,tokenize(q.fullSentence).join(" "),true),q.fullSentence);
        assert.ok(Wanko.matches(q,tokenize(q.blankAnswer).join(" ")),q.blankAnswer);
        high++;
      }
    }
    progress.exUnlocked=true;
    for(const l of Wanko.levels){
      progress.exams={};
      let recent=[];
      for(let round=0;round<2;round++){
        const rows=Completion.assemble(+g,l);
        assert.equal(rows.length,20);
        assert.equal(new Set(rows.map(q=>jpId(q.jp))).size,20);
        assert.equal(new Set(rows.map(q=>enId(q.fullSentence))).size,20);
        assert.ok(units.every(u=>rows.some(q=>q.unit===u)),l+g);
        for(const [mode,n] of Object.entries({erande:6,narabete:6,umete:8})){
          assert.equal(rows.filter(q=>q.testMode===mode).length,n);
        }
        for(const q of rows){
          assert.ok(!recent.includes(enId(q.fullSentence))&&!recent.includes(jpId(q.jp)),q.key);
          assert.ok(Wanko.consistent(q)&&!Wanko.scopeIssue(q),q.key);
          assert.equal(q.grade,+g);
          assert.equal(q.level,l);
          assert.equal(!!q.advanced,l==="extra");
          assert.ok(!q.teacherMade);
          total++;
        }
        recent=rows.flatMap(q=>[enId(q.fullSentence),jpId(q.jp),jpId(q.baseJp||q.jp)]);
        progress.exams[g+"-"+l]={recent};
        examCount++;
      }
    }
  }
  assert.equal(lessons,68);assert.equal(examCount,24);assert.equal(high,1088);
  console.log(JSON.stringify({lessons,high,examCount,total}));
}
