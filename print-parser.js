"use strict";
// 原文と解答を照合できる範囲でだけ問題を作る。例文生成器は呼ばない。
globalThis.PrintParser=(()=>{
const units=Object.values(Wanko.units).flat();
const gradeOf=u=>[1,2,3].find(n=>Wanko.units[n].includes(u));
const clean=s=>String(s??"").normalize("NFKC").replace(/[’‘]/g,"'").replace(/\s+/g," ").trim();
const ja=/[ぁ-んァ-ヶ一-龥々]/;
const key=s=>clean(s).toLowerCase().replace(/[\s。、,？！!?.「」"']/g,"");
const words=s=>clean(s).split(" ").filter(Boolean);
const holes=s=>words(s).map(()=>"___").join(" ");
const pp="(?:(?!need\\b|speed\\b|feed\\b|seed\\b|indeed\\b)[a-z]{2,}ed|written|eaten|built|known|made|done|been|read|gone|seen|given|sold|found|bought|taken|spoken|taught|told|kept|lost|had|won|brought|caught|broken|left|held|sent|cut|chosen|met|put|used|grown|sung|shown|run|ridden|swum|driven|heard|forgotten|become|come|sought|paid|thought|drunk|drawn|slept|stood|understood|worn|thrown|born)";
const rules=[
 [33,/\bif\b(?=.*\b(?:were|had|could|would)\b.*\b(?:would|could|might)\b)/i],
 [33,/\b(?:wish(?:es)?|would have|could have|had been|were it not for|would|could)\b/i],
 [25,new RegExp("\\b(?:will|can|must|may|should) (?:not )?be "+pp+"\\b","i")],
 [27,new RegExp("\\b(?:have|has) (?:(?:already|ever|just|never|not) )?(?:been [a-z]+ing|"+pp+")\\b","i")],
 [27,new RegExp("^(?:have|has)(?= [a-z]+ (?:ever )?"+pp+"\\b)","i")],
 [24,new RegExp("\\b(?:is|am|are|was|were) (?:not )?"+pp+"\\b","i")],
 [28,/(?<=\w )\b(?:who|whose|which|that)\b(?= (?:[a-z]+s|is|are|was|were|can|will|I|we|he|she|you|they)\b)/i],
 [31,/\b(?:(?:how|what|when|where|which) to|(?:want|ask|tell|told|asked|wants|would like) (?:me|you|them|him|her|us) to|too (?:(?:very )?[a-z]+ )to|enough to)\b/i],
 [29,/\b(?:know|knows|knew|wonder|think|thinks|believe|believes|said|say|says|sure|glad|happy|tell me|remember) (?:that|where|who|what|when|how|why|whether)\b/i],
 [30,/(?<=\b(?:boy|girl|person|man|woman|students?|people|child|dog|children|lady) )\b[a-z]{3,}ing\b/i],
 [32,/\b(?:instead of|in spite of|according to|as for|thanks to|because of|in order to)\b/i],
 [26,/\b(?:make|makes|made|let|lets|helps?|helped|call|calls|called) (?:him|her|them|me|us|you)\b/i],
 [22,/^it (?:is|was) (?:not )?[a-z]+ (?:for [a-z]+ )?to\b/i],
 [23,/\b(?:(?:more|less) [a-z]+ than|[a-z]+er than|as [a-z]+ as|the (?:most [a-z]+|[a-z]+est|best|worst))\b/i],
 [16,/\bif\b/i], [14,/\bwhen\b(?!.*\?$)/i],
 [21,/\b(?:because|although|until|while|before|after|so that|unless)\b(?= (?:i|he|she|you|we|they|it|my|the) )/i],
 [15,/\b(?:(?:am|is|are) (?:not )?going to(?! (?:the|my|a|school|bed|tokyo|kyoto|his|her|our|your)\b)|will|won't)\b/i],
 [17,/\b(?:must(?: not)?|mustn't|(?:have|has|had) to|should(?: not)?|may|might)\b/i],
 [19,/\b(?:give|gives|gave|show|shows|showed|tell|tells|told|teach|teaches|taught|send|sends|sent|bought|buy) (?:me|us|you|him|her|them)\b/i],
 [18,/\b(?:to (?:play|study|speak|read|be|become|go|try|eat|have|get|learn|visit|see|buy|help|make|live|use|do|run|sing|listen|watch|work|meet|travel|win|find|take|drink|know|swim|write|come|cook|keep|practice|understand|sleep)|(?:enjoys?|finished|finishes|finish|stopped|stops?|likes?|love|started|go) [a-z]+ing)\b/i],
 [13,/\b(?:was|were) (?:not )?[a-z]+ing\b/i],
 [11,/\b(?:is|am|are) (?:not )?[a-z]+ing\b/i],
 [13,/^(?:was|were)(?= \w+ [a-z]+ing\b)/i],
 [11,/^(?:is|am|are)(?= \w+ [a-z]+ing\b)/i],
 [12,/\b(?:was|were|did|didn't|wasn't|weren't|went|saw|had|got|ate|ran|came|met|took|made|gave|knew|found|went|bought|thought|brought|put|wrote|sang|said|told|drank|spoke|heard|flew|swam|sat|slept|won|left|(?!need\b|speed\b|feed\b|seed\b|indeed\b)[a-z]{2,}ed)\b/i],
 [10,/^how (?:do|can)\b/i],[9,/^(?:there (?:is|are)|(?:is|are) there)\b/i],
 [8,/\b(?:can(?:not)?|can't|let's|please)\b/i],
 [7,/^(?:what(?: time)?|where|when|why|how(?: many| much| old| long| often| far)?|who|whose|which)\b/i],
 [8,/^(?:open|close|stand|sit|be|look|listen|stop|don't|let|go|come|read|write|turn|take|put|watch)\b/i]
];
function classify(full,ans){
 const simple=full.replace(/['’]/g,"'");
 const matches=[];
 if(/^(?:I|you|we) (?:am|are) |^(?:am I|are (?:you|we))\b/i.test(full))matches.push([0,/\b(?:am|are)(?: not)?\b/i]);
 if(/^(?:he|she|this|that) is |^is (?:he|she|this|that)\b/i.test(full))matches.push([2,/\bis(?: not)?\b/i]);
 matches.push([4,/\b(?:am|is|are|isn't|aren't)\b/i],[1,/^do(?= you\b)|(?<=^(?:I|we|you) )(?:do not|don't|[a-z']+)\b/i],[3,/^does(?= (?:he|she)\b)|(?<=^(?:he|she) )(?:does not|doesn't|[a-z']+)\b/i],[5,/^(?:do|does)\b|(?<=^(?:(?:my|the|your|his|her|our|their|these|those) )?[a-z]+ )[a-z']+\b/i]);
 for(const [i,re] of [...rules,...matches]){
   if(i===12&&/^put$/i.test(re.exec(simple)?.[0]||"")&&!/\b(?:yesterday|last|ago)\b/i.test(simple))continue;
   if(i===11&&/\b(?:something|nothing|anything|everything|morning|evening|interesting|exciting|boring|spring)\b/i.test(simple)&&!/\b(?:am|is|are) (?:not )?(?:[a-z]+ing)\b.*\b(?:something|nothing|anything|everything|morning|evening|spring)\b/i.test(simple))continue;
   if(i===28&&/\b(?:think|know|believe|said|says|hear|sure|says|hope|glad|happy)\w* that\b/i.test(simple))continue;
   if([12,24].includes(i)&&/\b(?:is|are|am) (?:red|tired|excited|interested|bored|worried)\b/i.test(simple))continue;
   if(i===33&&/could\b/i.test(simple)&&!/\b(?:wish|if|could have)\b/i.test(simple))continue;
   const m=re.exec(simple);if(!m)continue;
   let n=i;
   if(i<=5&&/^(?:my|your|his|her|our|their|me|you|him|us|them|it|mine|hers|ours|yours|theirs)$/i.test(ans))n=6;
   if(i<=12&&/^(?:on|at|by|from|to|in|with|under|of|for|into|between|over|through)$/i.test(ans))n=20;
   const blank=full.slice(0,m.index)+holes(m[0])+full.slice(m.index+m[0].length);
   return {i:n,blank,answer:m[0],check:i===5||i===33||i===30||i===26||i===28||i===32||i===29||/^(?:was|were|are|am|is|have|has) /i.test(full)&&i>=11};
 }
 return {i:-1,check:true};
}
const fields={jp:"jp japanese 日本語 和文 和訳 訳 日本文 日本語訳",fullSentence:"fullsentence full en english 英文 完成文 完成英文 正しい英文 例文",blankSentence:"blanksentence blank sentence 問題文 空欄文 穴埋め 空欄 設問 問題",blankAnswer:"blankanswer answer key 解答 答 答え 正答 正解",choices:"choices options 選択肢 語群",explanation:"explanation 解説 ポイント",unit:"unit 単元 文法",grade:"grade 学年",level:"level レベル 難易度"};
const alias=new Map(Object.entries(fields).flatMap(([k,v])=>v.split(" ").map(s=>[s,k])));
const field=s=>alias.get(clean(s).toLowerCase().replace(/[\s_-]/g,""));
const tidy=s=>clean(s).replace(/\s+([.,?!])/g,"$1").replace(/^["「『]|["」』]$/g,"");
const normGap=s=>tidy(s).replace(/(?:\(\s*(?:\d{1,2})?\s*\)|\[\s*\]|【\s*】|_+|[□＿]{1,}|…{2,}|-{3,})/g," ___ ").replace(/\s+/g," ").trim().replace(/ +([,.?!])/g,"$1");
function gapFromFull(blank,full){
 const a=words(blank.replace(/([.,?!])/g," $1 ")),b=words(full.replace(/([.,?!])/g," $1 "));
 let out=[],j=0;
 for(let i=0;i<a.length;i++){
   if(a[i]!=="___"){if(a[i].toLowerCase()!==b[j++]?.toLowerCase())return "";continue;}
   if(j>=b.length)return "";
   out.push(b[j++]);
   if(a[i+1]!=="___"&&a.slice(i+1).indexOf("___")<0)while(j<b.length-(a.length-i-1))out.push(b[j++]);
 }
 return j===b.length?out.join(" "):"";
}
function validate(q){
 if(!q.jp||!ja.test(q.jp))return "日本語を入力してください。";
 if(!q.fullSentence||!q.blankAnswer||!q.blankSentence.includes("___"))return "完成英文・空欄・解答を確認してください。";
 if(!gradeOf(q.unit))return "単元を選んでください。";
 if(!/[.?!]$/.test(q.fullSentence))return "完成英文と空欄文に句点（. ? !）を付けてください。";
 if(!Wanko.consistent(q))return "空欄と解答を戻した英文が一致しません。";
 if(!/[a-z]/i.test(q.fullSentence)||/[_\[\]()<>|{}]|[\uFFFD\u0000-\u0008]/.test(q.fullSentence)||ja.test(q.fullSentence))return "英文に読み取れない記号や日本語があります。";
 return Wanko.scopeIssue({...q,teacherMade:true})||"";
}
function convert(r){
 let full=tidy(r.fullSentence), blank=normGap(r.blankSentence), answer=tidy(r.blankAnswer).replace(/^(?:答(?:え)?|解答|正解)\s*:\s*/,"");
 let choices=Array.isArray(r.choices)?r.choices.map(clean):clean(r.choices).split(/\s*[/,、;|]\s*/).filter(Boolean);
 let check=!!r.check, kind="和文・英文",jp=clean(r.jp);
 if(full&&!blank&&answer&&words(answer).length>1&&/[.?!]$/.test(answer)&&!/[()_\[\]]/.test(full)&&key(full)!==key(answer)){
   kind="書き換え";full=answer;answer="";check=true;
 }
 if(full&&/[_\[\]()□【]/.test(full)&&!blank){blank=normGap(full);full="";}
 if(!full&&blank&&!/[_\[\]()□【]/.test(blank)){full=blank;blank="";}
 if(blank){
   kind="穴埋め";
   blank=blank.replace(/[\[(【]([^\])】]{1,180})[\])】]/g,(all,s)=>{
     const alts=s.split(/\s*(?:[/、,|]| or )\s*/i).map(clean).filter(Boolean);
     if(alts.length>1){
       const order=/^[([][^)\]]+[)\]][.!?]?$/.test(blank)||words(answer).length>=3&&alts.length>=3;
       kind=order?"並べ替え":"選択";
       if(!order)choices=alts;

     }else if(!answer&&!full&&alts[0]){answer=alts[0];check=all.startsWith("(");}
     return "___";
   });
   if(kind==="並べ替え"){
     full=full||answer;blank="";answer="";check=true;
   }else{
     if(choices.length)kind="選択";
     if(choices.length&&/^[A-Ha-hア-ク1-8]$/.test(answer)){
       const idx="アイウエオカキク".indexOf(answer);
       answer=choices[idx>=0?idx:/\d/.test(answer)?+answer-1:answer.toUpperCase().charCodeAt(0)-65]||answer;
     }
     if(answer&&words(answer).length>=words(blank).length&&gapFromFull(blank,answer)){full=answer;answer="";}
     if(!answer&&full)answer=gapFromFull(blank,full);
     if(!answer&&!full&&choices.length){
       const subject=blank.match(/^(I|you|we|they|he|she|it|this|that) ___\b/i)?.[1]?.toLowerCase();
       if(subject){
         const plural=/^(you|we|they)$/.test(subject);
         const expected=[plural?"are":subject==="i"?"am":"is",plural?"were":"was",plural||subject==="i"?"do":"does",plural||subject==="i"?"have":"has"];
         const possible=choices.filter(c=>expected.includes(c.toLowerCase()));
         if(possible.length===1&&choices.every(c=>/^(?:am|is|are|was|were|do|does|have|has)$/i.test(c))){answer=possible[0];check=true;}
       }
     }
     if(answer){
       answer=answer.replace(/[.!?]$/,"").replace(/\s*[/,、]\s*/g," ");
       const a=words(answer);let j=0;
       if((blank.match(/___/g)||[]).length===1)blank=blank.replace("___",holes(answer));
       if(!full)full=blank.replace(/___/g,()=>a[j++]||"___");
       if(choices.length&&!choices.some(c=>key(c)===key(answer)))check=true;
     }
   }
 }
 if(!full&&!blank&&answer&&words(answer).length>1){full=answer;answer="";kind="英作文";check=true;}
 if(full&&!/[.?!]$/.test(full)){
   const punct=/\?$/.test(jp)?"?":".";
   full+=punct;if(blank&&!/[.?!]$/.test(blank))blank+=punct;check=true;
 }
 const m=classify(full,answer);
 if(!blank&&full){
   if(answer&&key(answer)!==key(full)){
     const i=full.toLowerCase().indexOf(answer.toLowerCase());
     if(i>=0&&(!i||full[i-1]===" ")&&!/[a-z]/i.test(full[i+answer.length]||""))blank=full.slice(0,i)+holes(answer)+full.slice(i+answer.length);
     else check=true;
   }
   if(!blank){blank=m.blank||"";answer=m.answer||"";}
 }
 const unit=clean(r.unit)||units[m.i]||"", grade=gradeOf(unit)||0;
 const level=({小盛り:"small",中盛り:"medium",大盛り:"large",特盛り:"extra"})[r.level]||(["small","medium","large","extra"].includes(r.level)?r.level:["","small","medium","large"][grade]||"small");
 if(r.grade&&+String(r.grade).match(/[123]/)?.[0]!==grade)check=true;
 if(!choices.length){
   const groups=["am is are","was were","do does did","has have had","can will must","who which that","when if because","in on at by to"];
   choices=groups.find(g=>g.split(" ").includes(answer.toLowerCase()))?.split(" ")||[];
   if(!choices.length&&/^[a-z]+$/i.test(answer)&&[1,3,5,12].includes(m.i)){
      const base=({went:"go",saw:"see",ate:"eat",came:"come",wrote:"write",got:"get",had:"have",bought:"buy",gave:"give",made:"make",took:"take",ran:"run",drank:"drink",swam:"swim",spoke:"speak",studies:"study",goes:"go",studied:"study",liked:"like",lived:"live",visited:"visit",played:"play"})[answer.toLowerCase()]||([3,5].includes(m.i)?answer.replace(/s$/,""):m.i===1?answer:"");
      if(base&&/^(?:go|see|eat|come|write|get|have|buy|give|make|take|run|drink|swim|speak|study|like|live|visit|play|use|know|read|want|need|love|enjoy|listen|talk|learn|work|cook|open|watch|walk|teach|help|practice|wash|look|sing|dance|write|speak|sleep|try|meet|stay|want|start|stop|ride|fly|think|go|bring|drink|show|clean|carry|call|wear|ask|find|drive|put|keep|finish|change|build|become|move|send|wait)$/i.test(base)){
        const third=base==="have"?"has":/[^aeiou]y$/.test(base)?base.slice(0,-1)+"ies":base+(/(?:s|o|ch|sh|x)$/.test(base)?"es":"s");
        const ing=({run:"running",get:"getting",swim:"swimming",stop:"stopping",put:"putting",see:"seeing"})[base]||base.replace(/e$/,"")+"ing";
        choices=[base,third,ing];
      }
   }
 }
 const row={kind,jp,fullSentence:full,blankSentence:blank,blankAnswer:answer,unit,grade,level,choices,explanation:clean(r.explanation),review:check||m.check||!jp||!/[.?!]$/.test(full)||!/[A-Za-z]/.test(answer)||m.i<0||level==="extra"||/^(?:I is|I are|he am|he are|she am|she are|you am|you is|we is|they is)\b/i.test(full)||words(full).length<2||/[\uFFFD]/.test(jp)};
 row.issue=validate(row);
 return row;
}

function table(line,sep){
 let a=[""],quoted=false;
 for(let i=0;i<line.length;i++){
   if(line[i]==='"'){
     if(quoted&&line[i+1]==='"'){a[a.length-1]+='"';i++;}
     else quoted=!quoted;
   }else if(!quoted&&line[i]===sep)a.push("");
   else a[a.length-1]+=line[i];
 }
 return a.map(clean);
}
function mapped(obj){
 const r={};
 for(const [k,v] of Object.entries(obj||{})){const name=field(k);if(name)r[name]=v;}
 return r;
}
function parse(src){
 if(src.length>250000)throw Error("本文が長いため、25万文字以内に分けてください。");
 const text=String(src).replace(/^\uFEFF/,"").replace(/[①-⑳]/g,c=>"("+(c.charCodeAt(0)-9311)+")").normalize("NFKC").replace(/\r\n?/g,"\n").trim();
 if(text.includes("\f"))return text.split("\f").flatMap(s=>parse(s));
 if(/^[\[{]/.test(text)){
   let obj;try{obj=JSON.parse(text);}catch{}
   if(obj){
     const list=Array.isArray(obj)?obj:obj.questions||obj.package?.questions||[obj];
     if(!Array.isArray(list)||list.length>500)throw Error("問題を500問以内の一覧に分けてください。");
     return list.map(mapped).filter(r=>r.jp||r.fullSentence||r.blankSentence).map(convert);
   }
 }
 let r={},rs=[],keys=new Map(),keyMode=false,sep,cols;
 const have=()=>!!(r.fullSentence||r.blankSentence);
 const flush=()=>{if(have()||r.jp&&r.num)rs.push(r);r={};};
 function add(k,v){
   if(!v)return;
   if(r[k]&&k!=="blankAnswer")flush();
   r[k]=v;
 }
 const number=/^(?:問\s*)?(?:\(\s*(\d{1,3})\s*\)|(\d{1,3})[.、):])\s*/;
 for(let line of text.split("\n")){
   line=line.trim();if(!line)continue;
   if(rs.length>=500)throw Error("問題を500問以内に分けてください。");
   if(/[\t,;]/.test(line)){
     const split=line.includes("\t")?"\t":line.includes(";")&&!line.includes(",")?";":",";
     const values=table(line,split),head=values.map(field);
     if(head.filter(Boolean).length>=2&&head.some(k=>["jp","fullSentence","blankSentence"].includes(k))){
       flush();sep=split;cols=head;keyMode=false;continue;
     }
     if(cols&&sep===split&&values.length===cols.length){
       flush();cols.forEach((k,i)=>{if(k)r[k]=values[i];});flush();continue;
     }
     if(!keyMode&&values.length>=2&&ja.test(values[0])&&/^[A-Za-z(_[]/.test(values[1])&&!ja.test(values[1])&&!number.test(line)){
       flush();rs.push({jp:values[0],fullSentence:values[1],blankAnswer:values[2],check:values.length>3});continue;
     }
   }
   line=clean(line).replace(/^[●◆※・＊*#]+\s*/,"");
   const header=/^(?:【|\[)?(?:模範解答|解答(?:例|欄)?|正解一覧|答え|Answers?(?: Key)?)(?:】|\])?\s*:? *(?=$|\(\d+\)|\d+[.)])/i;
   if(header.test(line)){flush();keyMode=true;line=line.replace(header,"");if(!line)continue;}
   if(/^(?:【問題】|問題編|Questions?)$/i.test(line)){keyMode=false;continue;}
   if(keyMode){
     for(const a of line.split(/\s+(?=\(\d+\)|\d+[.)])/)){
       const num=a.match(number);
       if(num){
         const k=num[1]||num[2];
         keys.set(k,keys.has(k)?null:clean(a.slice(num[0].length)));
       }
     }
     continue;
   }
   if(/^(?:次の|以下の|日本文の|日本語の|空所に|適切な|正しい|カッコ|かっこ|例[:題]|氏名|名前|学年|得点|[【■]|(?:中学?)?[123]年|英語[ 　]|英文法|練習問題|第\d|page \d|name[ :]|choose |fill in |write the |translate |rearrange )/i.test(line)&&!number.test(line)||/なさい[。.]?$|^[\d\s-]+$/.test(line))continue;
   const no=line.match(number);
   if(no){
     const id=no[1]||no[2];
     if(id!==r.num||have()&&r.jp)flush();
     r.num=id;line=clean(line.slice(no[0].length));if(!line)continue;
   }
   line=line.replace(/^(?:\||l|1)\s*am\b/i,"I am").replace(/^[|1l] (?=[a-z])/,"I ");
   const labeled=line.match(/^([^: ]{1,20})\s*:\s*(.*)$/);
   if(labeled&&field(labeled[1])&&!/(?:解答|正解|答え?)\s*:/.test(labeled[2])){
      add(field(labeled[1]),labeled[2]);continue;
   }
   const inline=line.match(/^(.*[.?!])\s*[\[【](?:答え?|正解|解答)?\s*:?\s*([A-Za-z'\s]+)[\]】]$/);
   if(inline){line=inline[1];r.blankAnswer=inline[2].trim();}
   const a=line.match(/(?:【?(?:解答|正解|答え?|Answer|Ans\.?)】?\s*[:=]|→|⇒)\s*(.+)$/i);
   if(a){r.blankAnswer=a[1].trim();line=clean(line.slice(0,a.index));if(!line)continue;}
   line=line.replace(/^(?:英文|日本語|和文|問題文|完成英文)\s*:\s*/,"");
   if(!line)continue;
   if(/^(?:[A-Da-d][.)]|[アイウエ][.)、])\s*/.test(line)&&have()&&/[()_□]/.test(r.fullSentence||r.blankSentence)){
     r.choices=line.split(/(?:^|\s+)(?:[A-Da-d][.)]|[アイウエ][.)、])\s*/).filter(Boolean);continue;
   }
   if(ja.test(line)&&/[A-Za-z]/.test(line)){
     const parts=line.match(/^(.+?[。?!]|.+?[\t ])\s*([A-Za-z_([][^ぁ-んァ-ヶ一-龥]*[a-z].*)$/i);
     const rev=line.match(/^([A-Za-z_([][^ぁ-んァ-ヶ一-龥]*[.?!])\s*(.+)$/);
     if(parts&&ja.test(parts[1])&&!ja.test(parts[2])){add("jp",clean(parts[1]));add("fullSentence",parts[2]);continue;}
     if(rev&&ja.test(rev[2])){add("fullSentence",rev[1]);add("jp",rev[2]);continue;}
   }
   if(ja.test(line)){if(!r.num&&!have()&&!/[。?!]$/.test(line)&&!/です|ます|した|いる|ない|だよ|だった/.test(line))continue;add("jp",line);}
   else if(/[A-Za-z]/.test(line)&&line.length>2){
     if(have()&&r.jp&&/[.?!]$/.test(line)&&!/[.?!]$/.test(r.fullSentence||"")&&r.fullSentence){r.fullSentence+=" "+line;r.check=true;}
     else add("fullSentence",line);
   }
 }
 flush();
 const ids=new Set(),duplicates=new Set();
 rs.forEach(r=>{if(r.num&&ids.has(r.num))duplicates.add(r.num);ids.add(r.num);});
 return rs.map(r=>{
    if(r.num&&keys.has(r.num)&&!duplicates.has(r.num)&&keys.get(r.num)){
      if(!r.blankAnswer)r.blankAnswer=keys.get(r.num);
      else if(key(r.blankAnswer)!==key(keys.get(r.num)))r.check=true;
    }
    return convert(r);
 });
}
return {parse,validate,key,gradeOf,units,convert};
})();
