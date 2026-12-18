const fs=require("node:fs"),vm=require("node:vm"), assert=require("node:assert/strict");
const run = f=>fs.readFileSync(f,"utf8");
const saved=new Map();
const baseline=JSON.parse(run("tests/baseline.json"));
const digest=value=>require("node:crypto").createHash("sha256").update(JSON.stringify(value)).digest("hex");
const context=vm.createContext({
  console,assert,digest,baseline,URLSearchParams,location:{hash:"",search:""},document:{addEventListener(){}},
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}, report:{}
});
vm.runInContext(run("generator.js")+"\n"+run("script.js")+"\n("+audit.toString()+")()",context);
console.log(JSON.stringify(context.report,null,2));
function audit(){
  const keys=new Set(),en=new Set(),ja=new Set(),usage=new Set();
  let sessions=0,overlap=0,min=1e4,max=0,short=[],sample=[],multi=0,eligible=0;
  const style=[0,0,0,0],testing=[0,0,0,0];
  let forms=0;
  const perUnit=[],sums=[];
  for(const [g,units] of Object.entries(GRAMMAR_UNITS))for(const unit of units){
    const counts=[];
    for(const [idx,level] of Wanko.levels.entries()){
      const pool=Wanko.catalogue(unit,+g,level);
      assert.ok(pool.length>=90,unit);
      sums.push(digest(pool));
      max=Math.max(max,pool.length);min=Math.min(min,pool.length);
      counts.push(pool.length);
      for(const q of pool){
        assert.ok(!keys.has(q.key),q.key);keys.add(q.key);
        en.add(normalize(q.fullSentence));ja.add(normalizeJapaneseKey(q.jp));
        assert.ok(Wanko.consistent(q),q.key);
        assert.ok(Wanko.matches(q,q.blankAnswer)&&Wanko.matches(q,q.fullSentence,true));
        assert.equal(Wanko.matches(q,"wrong input"),false);
        assert.ok(q.unit===unit&&q.grade===+g&&q.level===level);
        assert.ok(!/undefined|([a-z])\1\1\1|のなの|のですなの|だだよ|いるのなの|役に立つです|するです|好きます|ていましだ|でいましだ|りますました|ありませんだ|なことんです/.test(q.fullSentence+q.jp+Wanko.paraphrase(q)),JSON.stringify(q));
        assert.ok(!/^(I|you|he|she|it|they|we)$/i.test(q.blankAnswer)||unit==="名詞・代名詞の基本",q.key);
        if(q.advanced)assert.equal(level,"extra");
        if(!q.advanced&&unit==="現在進行形")assert.match(q.blankAnswer,/^(is|am|are) (not )?\w+ing\b/i);
        if(!q.advanced&&unit==="受け身")assert.doesNotMatch(q.fullSentence,/\bwill\b/i);
        if(!q.advanced&&unit==="受け身の発展")assert.match(q.fullSentence,/\b(will|may)\b/i);
        if(!q.advanced&&unit==="一般動詞の文①")assert.doesNotMatch(q.fullSentence,/\b(he|she|does|doesn't)\b/i);
        if(!q.advanced&&unit==="不定詞・動名詞")assert.match(q.blankAnswer,/^(to |glad to |(?:(?:stopped|finished) )?[a-z]+ing\b)/i);
        if(!q.advanced&&unit==="It is 構文")assert.equal(pool.filter(x=>x.rewrite).length,pool.filter(x=>!x.advanced).length/4);
        if(!q.advanced&&unit==="関係代名詞"&&q.alternatives)assert.ok(Wanko.matches(q,q.alternatives[0]));
        const required=tokenize(q.blankAnswer),options=buildChoices(q,required);
        if(!q.advanced&&unit==="be動詞の文①")for(const w of ["am","are"])assert.ok(options.map(normalize).includes(w));
        for(const w of required){const i=options.indexOf(w);assert.notEqual(i,-1,q.key);options.splice(i,1);}
        if(required.length>1)multi++;
        if(Wanko.paraphrase(q))eligible++;
      }
      progress=loadProgress();const seq=new Set(),enSeq=new Set();
      for(let k=0;k<2;k++){
        const set=createQuestionSet(30,[unit],level);
        if(set.length<30)short.push([unit,level,set.length]);
        assert.equal(set.length,30,unit+level);
        const n=set.filter(x=>x.paraphrased).length;
        if(k===0&&n!==[0,5,9,12][idx])sample.push([unit,level,n]);
        style[idx]+=n;testing[idx]+=set.length;
        forms+=new Set(set.map(x=>x.form)).size;
        for(const q of set){
          const jp=normalizeJapaneseKey(q.jp),english=normalize(q.fullSentence);
          assert.ok(!seq.has(jp)&&!enSeq.has(english),q.key);
          if(usage.has(jp)||usage.has(english))overlap++;
          seq.add(jp);enSeq.add(english);
          usage.add(jp);usage.add(english);
        }
        progress=loadProgress();
        sessions++;
      }
    }
    perUnit.push([unit,...counts]);
  }
  assert.equal(overlap,0);
  assert.equal(keys.size,baseline.total);
  assert.equal(digest(sums),baseline.bank,"出荷済みの全問題と選択肢、解説、IDが一致しません。");
  const q=Wanko.catalogue("現在進行形",1,"small")[0];
  progress.editedQuestions=[{...q,jp:"入れ替えのテスト。"}];
  const test=applyEditedQuestionOverride(q);
  assert.equal(test.jp,"入れ替えのテスト。");
  assert.equal(applyEditedQuestionOverride({...q,key:"different"}).jp,q.jp);
  assert.equal(Wanko.consistent({...q,blankAnswer:"different"}),false);
  assert.equal(Wanko.matches({blankAnswer:"doesn't play"},"does not play"),true);
  Object.assign(report,{candidateCount:keys.size,english:en.size,japanese:ja.size,min,max,units:perUnit.length,
    sets:sessions,served:sessions*30,repeats:overlap,style,testing,short,sample,multi,eligible,perUnit});
}

