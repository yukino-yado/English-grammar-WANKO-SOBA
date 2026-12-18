"use strict";
// 修了テストは学年ごと、難易度ごとに独立する。通常の注文は終了後に元へ戻す。
const Completion=(()=>{
  const size=20,pass=16;
  let grade=1,level="small",active=null,last=null;
  const key=(g,l)=>g+"-"+l;
  const record=(g,l)=>progress.exams?.[key(g,l)]||{};
  function card(){
    const n=Object.values(progress.exams||{}).filter(r=>r.best>=pass).length;
    $("#examCount").textContent=n+" / 12 修了";
  }
  function open(g=state.selectedGrade,l=state.selectedLevel){
    grade=+g;level=l;
    $("#modalTitle").textContent="完食チャレンジ";
    draw();
    $("#modal").showModal();
  }
  function draw(){
    const locked=level==="extra"&&!isExAvailable();
    const list=GRAMMAR_UNITS[grade];
    $("#modalBody").innerHTML=`<div class="exam-sheet">
      <p class="section-lead">学年と盛りを選び、全単元の理解度を確かめよう。</p>
      <div class="exam-grades">${[1,2,3].map(g=>`<button class="ghost-button" data-exgrade="${g}" aria-pressed="${grade===g}">中${g}　${GRAMMAR_UNITS[g].length}単元</button>`).join("")}</div>
      <div class="exam-levels">${Object.entries(LEVELS).map(([id,l])=>{
        const r=record(grade,id);
        return `<button class="exam-choice" data-exlevel="${id}" aria-pressed="${level===id}"><b>${l.label}${r.best>=pass?"　✓ 修了":""}</b><small>${l.description}</small><span>${r.count?`最高 ${r.best} / 20　受験 ${r.count}回`:id==="extra"&&!isExAvailable()?"EX開放後":"未受験"}</span></button>`;
      }).join("")}</div>
      <div class="test-detail"><strong>中${grade}・${LEVELS[level].label}　20問中16問で修了</strong>
      <p>選択６問・並べ替え６問・穴埋め８問。時間制限はありません。最後に全問の解説を確認できます。</p>
      <p>${level==="extra"?"各単元の高校文法を出題します。":"選んだ学年の全単元から出題します。"}「先生からの一杯」は含みません。</p>
      <details><summary>出題範囲を確認する</summary>${list.map(u=>`<p>${escapeHtml(u)}${level==="extra"?"　"+escapeHtml(Wanko.lesson(u).title):""}</p>`).join("")}</details></div>
      <p id="examNotice" role="status">${locked?"大盛りの修了、または従来のEX開放条件で挑戦できます。":IS_TEACHER_PREVIEW?"教師確認モードのため結果は保存しません。":"結果はこのブラウザに記録します。途中で戻った場合は未受験扱いです。"}</p>
      <div class="campus-line"><button class="primary-button" id="beginExam" ${locked?"disabled":""}>20問に挑戦する</button><button class="ghost-button" id="studyFirst">先にお品書きを読む</button></div>
      </div>`;
    $$("[data-exgrade]").forEach(b=>b.onclick=()=>{grade=+b.dataset.exgrade;draw();});
    $$("[data-exlevel]").forEach(b=>b.onclick=()=>{level=b.dataset.exlevel;draw();});
    $("#beginExam").onclick=()=>begin(grade,level);
    $("#studyFirst").onclick=()=>{
      const secret=level==="extra"&&isExAvailable();
      openMenuBook(secret?"裏・お品書き":"お品書き",secret?getSecretMenuUnits(list):list,secret);
    };
  }
  function assemble(g,l){
    const units=GRAMMAR_UNITS[g],prev=new Set(record(g,l).recent||[]),used=historyKeys();
    const seen=new Set(),topics=new Set(),questions=[];
    const pools=new Map();
    // １問決まるまでに必要な候補だけを読み、同じ単元の次の抽選でも使う。
    function* fromPool(unit){
      let pool=pools.get(unit);
      if(!pool){
        pool={seen:[],iter:candidatesFor(unit,l,l==="extra")[Symbol.iterator]()};
        pools.set(unit,pool);
      }
      yield* pool.seen;
      while(true){
        const item=pool.iter.next();
        if(item.done)return;
        if(l==="extra"&&!item.value.advanced)continue;
        pool.seen.push(item.value);yield item.value;
      }
    }
    const order=[];
    while(order.length<size)order.push(...shuffle(units).slice(0,size-order.length));
    for(const unit of order){
      const pool=fromPool(unit);
      let chosen=null,lowest=100;
      const earlier=questions.slice().reverse().find(q=>q.unit===unit);
      for(const q of pool){
        const en=enId(q.fullSentence),jp=jpId(q.jp);
        if(seen.has(en)||seen.has(jp)||!Wanko.canServe(q))continue;
        const score=(prev.has(en)||prev.has(jp)?32:0)+(used.has(en)||used.has(jp)?16:0)+(topics.has(q.topic)?4:0)+(earlier?.form===q.form?2:0);
        if(score<lowest){chosen=q;lowest=score;}
        if(score===0)break;
      }
      if(!chosen)throw Error("この単元で出題できる問題が不足しています。"+unit);
      questions.push({...chosen});topics.add(chosen.topic);
      seen.add(enId(chosen.fullSentence));seen.add(jpId(chosen.jp));
    }
    let quota=[0,3,6,8][Wanko.levels.indexOf(l)];
    for(const q of shuffle(questions)){
      if(!quota)break;
      const alt=Wanko.paraphrase(q);
      if(!alt||seen.has(jpId(alt))||prev.has(jpId(alt))||used.has(jpId(alt)))continue;
      q.baseJp=q.jp;q.jp=alt;seen.add(jpId(alt));quota--;
    }
    const modes=shuffle(questions.map((_,i)=>i<6?"erande":i<12?"narabete":"umete"));
    return questions.map((q,i)=>({...q,testMode:modes[i]}));
  }
  function begin(g,l){
    if(active||!GRAMMAR_UNITS[g]||!LEVELS[l]||l==="extra"&&!isExAvailable())return;
    let qs;
    try{qs=assemble(g,l);}catch(e){if($("#examNotice"))$("#examNotice").textContent=e.message;return;}
    if($("#modal").open)$("#modal").close();
    resetGameState();state.reviewMode=false;
    active={g,l,oldMode:state.selectedMode,oldLevel:state.selectedLevel,oldCups:state.selectedCups,answers:[]};
    state.selectedLevel=l;state.selectedCups=size;state.questions=qs;
    showScreen("gameScreen");renderQuestion();
  }
  function restore(){
    if(!active)return;
    state.selectedMode=active.oldMode;state.selectedLevel=active.oldLevel;state.selectedCups=active.oldCups;
    active=null;
  }
  function submit(q,ok,value){
    active.answers.push({q,ok,value});
    $("#feedback").className="feedback-card";
    $("#feedback").innerHTML=`<p>${value?"解答を記録しました。":"無解答で記録しました。"}</p><button class="primary-button" id="nextBtn">${state.currentIndex===size-1?"採点する":"次の問題へ"}</button>`;
    $("#nextBtn").onclick=nextQuestion;
    $("#nextBtn").focus();
  }
  function finish(){
    if(!active||active.answers.length!==size)return;
    const {g,l,answers}=active,score=answers.filter(x=>x.ok).length;
    const unlocked=!isExAvailable()&&l==="large"&&score>=pass;
    if(!IS_TEACHER_PREVIEW){
      progress.exams||={};
      const r=record(g,l);
      const keys=answers.flatMap(({q})=>[enId(q.fullSentence),jpId(q.jp),jpId(q.baseJp||q.jp)]);
      progress.exams[key(g,l)]={count:(r.count||0)+1,best:Math.max(r.best||0,score),last:score,recent:[...(r.recent||[]),...keys].slice(-180)};
      progress.textIds=unique([...(progress.textIds||[]),...keys]);
      if(unlocked){progress.exUnlocked=true;addTitle("裏お品書きの常連");}
      if(score>=pass)addTitle(`中${g}・${LEVELS[l].label}完食`);
      saveProgress();
    }
    last={g,l};restore();showScreen("resultScreen");
    $("#resultTitle").textContent=score>=pass?"完食チャレンジ 修了！":"完食まであと"+(pass-score)+"問";
    $("#resultSummary").textContent=`中${g}・${LEVELS[l].label}　${score} / 20問正解（${score*5}%）`;
    $("#unlockMessage").textContent=unlocked?"大盛り修了！ 特盛りと裏・お品書きが開放されました。":"";
    $("#resultDetails").innerHTML=`<section class="exam-results"><div class="campus-line">
      <button class="primary-button" id="examAgain">もう一度挑戦する</button><button class="ghost-button" id="examOther">別の修了テスト</button></div>
      <h3>答え合わせ　${size-score}問のまちがい</h3>
      <p class="muted">${IS_TEACHER_PREVIEW?"教師確認中の結果は記録されません。":"完食チャレンジの成績は通常練習と分けて記録します。"}</p>
      ${answers.map(({q,ok,value},i)=>`<details class="exam-answer ${ok?"good":"miss"}" ${ok?"":"open"}><summary>${ok?"○":"×"}　${i+1}　${escapeHtml(q.unit)}　${MODES[q.testMode].label}</summary>
      <p>${escapeHtml(q.jp)}</p><p>あなたの解答　${escapeHtml(value||"無解答")}</p><p class="answer-sentence">${completedSentence(q)}</p><p>${escapeHtml(q.explanation)}</p>
      <button class="ghost-button" data-study="${i}">この単元の${q.advanced?"裏・":""}お品書き</button></details>`).join("")}</section>`;
    $("#examAgain").onclick=()=>begin(g,l);
    $("#examOther").onclick=()=>open(g,l);
    $$("[data-study]").forEach(b=>b.onclick=()=>{
      const q=answers[+b.dataset.study].q,secret=q.advanced&&hasSecretMenu(q.unit);
      openMenuBook(secret?"裏・お品書き":"お品書き",[q.unit],secret);
    });
    $("#retryBtn").textContent="注文画面に戻る";card();
  }
  return {get active(){return active;},card,open,assemble,begin,submit,restore,finish};
})();

