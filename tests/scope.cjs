// アプリのルートから node tests/scope.cjs [比較する旧版のフォルダ]
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const base=process.argv[2]||".";
const read=f=>fs.readFileSync(f,"utf8");
const rules={};
vm.runInNewContext(read("generator.js"),rules);
const ctx={console,URLSearchParams,assert,location:{hash:"",search:""},document:{addEventListener(){}},
  localStorage:{getItem(){return null},setItem(){}},checks:rules.Wanko,previous:!!process.argv[2],report:{}};
const source=read(base+"/script.js");
const choiceSource=source.slice(source.indexOf("function buildChoices("),source.indexOf("function getUnitChoiceDistractors("));
// シャッフルの全順列を列挙せず、各段階の全候補の和集合を取る。
// 先頭の類似語は最初の候補群の部分集合で、最初の枠は3個以上ある。
// 枠が埋まった後の下位の補充語は表示されない。最後の定順補充だけは実際と同じ位置で切る。
const possible=choiceSource.replace("function buildChoices(","function allChoiceExtras(")
  .replace("const required=", 'const limit=["large","extra"].includes(question.level)?4:3; const required=')
  .replace("shuffle(primary).forEach(include);","$& if(extras.length>=limit)return extras;")
  .replace("shuffle(getUnitChoiceDistractors(question)).forEach(include);","$& if(extras.length>=limit)return extras;")
  .replace("return shuffle([...required,...extras.slice(0,amount)]);","return extras.slice(0,amount);");
assert.equal(possible.split("return extras;").length,3);
assert.ok(possible.includes("return extras.slice"));
const sortSource=source.slice(source.indexOf("function getSortDistractors("),source.indexOf("function findGradeByUnit("))
  .replace("function getSortDistractors(question)","function sortAt(question,j)")
  .replace(/pick\((\[[^\]]*\])\)/g,"$1[j]");
vm.runInNewContext([read(base+"/generator.js"),source,possible,sortSource,"("+audit.toString()+")()"].join("\n"),ctx);
console.log(JSON.stringify(ctx.report,null,2));
if(!ctx.previous)assert.equal(ctx.report.total.flagged,0);
function audit(){
  // 文型ごとの必須要素を、生成側とは独立に確認する。
  const targets=[
    /^(?:i am|you are|we are|(?:(?:how old|why|where) )?are you)\b/,
    /^(?:i |we |you |(?:(?:when|where|why) )?do you )/,
    /^(?:(?:he|she|this|that) is|is (?:he|she|this|that))\b/,
    /^(?:he |she |(?:(?:when|where|why) )?does (?:he|she) )/,
    /\b(?:am|are|is)\b/,/^(?:i |you |we |he |she |(?:(?:when|where|why) )?do(?:es)? )/,
    /\b(?:have|has|is|use|uses)\b/,/^(?:what|how|which|who|when|where|why|whose)\b/,
    /^(?:please |don't |can )|\bcan(?:'t)? /,/\b(?:there (?:is|are)|(?:is|are) there)\b/,/^(how do you|how can (i|we)|can you)\b/,
    /^(?=.*\b(?:am|are|is)\b)(?=.*\b\w+ing\b).+ now$/,
    /\b(?:yesterday|last |days ago)/,/\b(?:was|were)\b/,
    /\bwhen\b/,/\b(?:will|going to)\b/,/^(?=.*\bif\b)(?=.*\bwill\b)/,/\b(?:(?:have|has) to|must|may|shall|can)\b/,
    /\b(?:to |(?:enjoys?|stopped|finished) \w+ing\b)/,/\b(?:told|showed|gave|bought) (?:me|you|us|him|her|them)\b/,
    /\b(?:at|to|near|under)\b/,/\b(?:because|that)\b/,/^(?:it is .* for .* to |to .* is .* for )/,
    /\b(?:than |as .* as |of these (?:three|four|five|six|seven|eight))/,/\b(?:was|were)\b/,/\b(?:will|may)\b.*\bbe\b/,
    /\b(?:calls|let|made|helped|named)\b/,/\b(?:have|has)\b/,/\b(?:who|which|saw)\b/,
    /\b(?:that|know (?:where|when|why))\b/,/\b(?:person \w+ing|by|saw)\b/,/\b(?:how to|when to|asked|told|want)\b/,
    /\b(?:interested in|talked about|belongs to|different from|on the desk|good at)\b/,/\b(?:wish(?:es)? .* could|if .* would)\b/
  ];
  let i=-1;
  const perUnit=[],total={},examples={};
  const bump=(row,kind,example)=>{
    row[kind]=(row[kind]||0)+1;
    total[kind]=(total[kind]||0)+1;
    if(example)examples[row.unit+" "+kind]??=example;
  };
  const banned=(i,s)=>[
    [12,/\b(was|were|did|went|made|wrote|saw|last|yesterday|ago)\b/],
    [13,/\b(was|were) (?:not )?(?:i |you |we |he |she |they )?\w+ing\b/],
    [15,/\b(will|going to)\b/],[16,/\bif\b/],[17,/\b(must|shall|may|(?:has|have) to)\b/],
    [18,/\b(?:started to|go (?:cycling|swimming|fishing)|enjoys? \w+ing)\b/],
    [21,/\b(?:because|think that|sure that|hope that)\b/],
    [22,/\bit is \w+ for \w+ to\b/],[23,/\b(?:than|more|most|better|worse|less)\b/],
    [24,/\b(?:written|drawn|taken|spoken|chosen)\b/],[25,/\b(?:may|will) (?:not )?be\b/],
    [27,/\b(?:been|(?:have|has) (?:already|ever|never|just))\b/],
    [28,/\b(?:person who|which is|which \w+ used)\b/],[29,/\b(?:glad that|happy that|surprised that|know (?:when|where|why))\b/],
    [31,/\b(?:(?:how|when|what) to|(?:asked|told|want) \w+ to)\b/],[33,/\b(?:wish|wishes|could|would)\b/]
  ].find(([min,re])=>i<min&&re.test(s));
  for (const [g,units] of Object.entries(GRAMMAR_UNITS))for(const unit of units){
    ++i;assert.equal(unit,Object.values(checks.units).flat()[i]);const r={grade:+g,unit,n:0,body:0,choice:0,sort:0,alt:0,flagged:0};
    perUnit.push(r);
    for(const level of Wanko.levels){
      state.selectedLevel=level;
      const pool=Wanko.catalogue(unit,+g,level);
      assert.ok(pool.length>0);
      for(const q of pool){
        bump(r,"n");
        if(q.advanced){
          assert.equal(level,"extra");
          assert.equal(q.lesson,Wanko.lesson(unit).title);
          assert.ok(Wanko.consistent(q)&&!Wanko.scopeIssue(q));
          assert.ok(q.explanation.length>20);
          assert.ok(!/publishs|undefined|するする|をその.{1,10}を/.test(q.jp+" "+q.fullSentence),q.jp);
          bump(r,"advanced");
          continue;
        }
        const s=normalize(q.fullSentence);
        const required=tokenize(q.blankAnswer),extras=allChoiceExtras(q,required);
        const checkWord=w=>!checks.allowed(unit,w);
        const illegal=extras.filter(checkWord);
        const sort=level==="small"?[]:Array.from({length:5},(_,j)=>sortAt(q,j)).flat().filter(checkWord);
        const t=targets[i].test(s);
        const body=!t||checks.scopeIssue(q)||banned(i,s);
        const alt=(q.alternatives||[]).filter(a=>{
          let j=0;const w=tokenize(a);
          const whole=q.blankSentence.replace(/___/g,()=>w[j++]);
          return !!(checks.scopeIssue({...q,fullSentence:whole})||/\bwhom\b/i.test(a)||banned(i,normalize(whole)));
        });
        if(body)bump(r,"body",[s,body]);
        if(alt.length)bump(r,"alt",alt);
        if(illegal.length)bump(r,"choice",[s,illegal]);
        if(sort.length)bump(r,"sort",[s,sort[0]]);
        if(body||illegal.length||sort.length||alt.length)bump(r,"flagged");
        for(const [name,re] of Object.entries({rain:/\bstarted to rain\b/,comparison:/\b(?:less|worse)\b/,activity:/\bgo (swimming|cycling|fishing)\b/})){
          if(i<18&&re.test(s))bump(r,name);
        }
        if(i===11&&extras.includes("was"))bump(r,"wasOption");
        if([0,2,4].includes(i))assert.doesNotMatch([s,q.blankAnswer,...extras,...sort].join(" "),/\b(was|were)\b/i);
        if(!previous){
          assert.ok(Wanko.consistent(q));
          for(const w of buildChoices(q,required))assert.ok(required.includes(w)||extras.includes(w),q.key+" "+w);
          if(i<12)assert.doesNotMatch(q.hint+" "+q.explanation,/\b(was|were|did|been|will|would)\b/i);
          if(i===0)assert.doesNotMatch([s,...extras,...sort].join(" "),/\b(is|was|were|been|being|does|did)\b/i);
          if(i===24)assert.doesNotMatch([s,...extras,...sort].join(" "),/\b(will|may|been)\b/i);
        }
      }
    }
  }
  assert.equal(targets.length,perUnit.length);
  total.flagged??=0;
  Object.assign(report,{total,perUnit,examples});
  const low=Wanko.catalogue("be動詞の文①",1,"small")[0],high=Wanko.catalogue("仮定法",3,"small")[0];
  state.selectedGrade=1;state.selectedUnits=new Set([low.unit]);
  progress.solvedBank=[high];
  report.crossUnit=getFullWritingQuestions(10).length;
  if(!previous){
    assert.equal(report.crossUnit,0);
    assert.equal(scopedHistory([high]).length,0);
    const stale={...low,fullSentence:"I was a student.",blankSentence:"___ ___ a student.",blankAnswer:"I was"};
    assert.ok(Wanko.scopeIssue(stale));
    progress.solvedBank=[stale,low,high];
    assert.equal(getFullWritingQuestions(10).length,1);
    assert.equal(getFullWritingQuestions(10)[0].fullSentence,low.fullSentence);
    progress.editedQuestions=[stale];
    assert.equal(applyEditedQuestionOverride(low).fullSentence,low.fullSentence);
    assert.equal(scopedHistory(progress.solvedBank).length,1);
    state.selectedUnits.add(high.unit);
    assert.equal(scopedHistory(progress.solvedBank).length,2);
    state.selectedUnits.clear();
    assert.equal(getFullWritingQuestions(10).length,0);
    for (const [unit,s] of [["一般動詞の文①","Does he like music?"],["現在進行形","She was reading a book."],["過去形の基本","I was playing tennis."],["接続詞 when","When I got home, it started to rain."],["接続詞 if","If I were you, I would stay home."],["受け身","This book will be written tomorrow."],["未来表現","I have just eaten lunch."],["関係代名詞","I wish I could swim."]])assert.ok(Wanko.scopeIssue({unit,fullSentence:s}),s);
  }
}
