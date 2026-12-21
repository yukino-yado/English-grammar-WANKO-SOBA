"use strict";
(()=>{
 const by=id=>document.getElementById(id),school=Campus.code,roster=globalThis.WANKO_SCHOOLS;
 const max=32*1024*1024, parser=PrintParser;
 let db,active=false,selected="";
 const queueKey="wanko:print:queued:";
 const note=(msg,bad=false)=>{by("printStatus").textContent=msg;by("printStatus").classList.toggle("print-alert",bad);};
 function openDB(){
   return db||=new Promise((ok,no)=>{
     const req=indexedDB.open("wanko-print-storage",1);
     req.onupgradeneeded=()=>{req.result.createObjectStore("files");req.result.createObjectStore("index",{keyPath:"id"}).createIndex("school","school");};
     req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);req.onblocked=()=>no(Error("保存場所を開けません。"));
   });
 }
 async function access(mode,fn){
   const d=await openDB();
   return new Promise((ok,no)=>{
     const tx=d.transaction(["files","index"],mode);
     const req=fn(tx.objectStore("files"),tx.objectStore("index"));
     tx.oncomplete=()=>ok(req?.result);tx.onabort=()=>no(tx.error);tx.onerror=()=>no(tx.error);
   });
 }
 const fileOf=id=>access("readonly",files=>files.get(id));
 const list=camp=>access("readonly",(_,index)=>index.index("school").getAll(camp));
 const remove=id=>access("readwrite",(files,index)=>{files.delete(id);index.delete(id);});
 async function storeFile(file,school){
   let token;
   if(globalThis.crypto?.subtle){
      const hash=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());
      token=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("");
   }else token=Date.now()+"-"+Math.random().toString(36).slice(2);
   const meta={id:school+"::"+token,school,name:file.name,date:Date.now(),size:file.size};
   await access("readwrite",(files,index)=>{files.put(file,meta.id);index.put(meta);});
   return meta;
 }
 function button(name,fn,type="ghost-button"){
   const b=document.createElement("button");b.type="button";b.className=type;b.textContent=name;b.onclick=fn;return b;
 }
 function el(tag,txt,cls=""){const x=document.createElement(tag);x.textContent=txt;x.className=cls;return x;}
 function waitStart(){return new Promise(ok=>{const test=()=>opened&&!loadingSharedData?ok():setTimeout(test,60);test();});}
 function lock(on){
   active=on;
   document.querySelectorAll("#folders button,#printDesk button,#forceReview").forEach(b=>b.disabled=on);
   if(by("printPlace"))by("printPlace").disabled=on;
   by("printDesk").setAttribute("aria-busy",String(on));
 }
 async function historyList(){
   if(!school)return;
   const box=by("printFiles");box.replaceChildren();
   try{
     const entries=await list(school);
     by("originalCount").textContent=entries.length+"件";
     if(!entries.length)box.append(el("p","このブラウザにはまだ原本がありません。"));
     for(const m of entries.sort((a,b)=>b.date-a.date)){
       const line=el("div","","print-record"),label=el("div","");
       label.append(el("b",m.name),el("small",new Date(m.date).toLocaleString("ja-JP")+"　"+Math.ceil(m.size/1024)+" KB"));
       const operate=async fn=>{
         if(active)return;
         try{const file=await fileOf(m.id);if(!file)throw Error();await fn(file);}
         catch{note("原本を開けません。もう一度ファイルを選んでください。",true);}
       };
       line.append(label,button("再読込",()=>operate(f=>processFiles([{file:f,stored:true}],false,true))),
       button("原本を保存",()=>operate(f=>{
          const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=m.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000);
       })),button("端末から削除",async()=>{
         if(!active&&confirm(m.name+" のこのブラウザの控えを削除しますか。反映した問題とサーバーの控えは残ります。")){
           try{await remove(m.id);await historyList();}catch{note("削除できませんでした。",true);}
         }
       }));
       if(/\.pdf$/i.test(m.name))line.append(button("画像として再読込",()=>operate(f=>processFiles([{file:f,stored:true}],true,true))));
       box.append(line);
     }
   }catch{by("originalCount").textContent="保存機能を利用できません";box.append(el("p","このブラウザでは原本を保存できません。校舎を開いた状態で変換できます。"));}
 }
 async function archive(file){
   if(!window.printFolderServer)return "";
   try{
     const res=await fetch("/api/print-source?campus="+encodeURIComponent(school),{method:"POST",headers:{"Content-Type":"application/octet-stream","X-Wanko-Campus":encodeURIComponent(school)},body:file});
     if(res.ok&&(await res.json()).ok)return "校舎サーバーにも保存";
   }catch{}
   return "サーバーの原本保存は未完了。容量・接続を確認してください";
 }
 function validDest(dest){
   if(active||!Object.hasOwn(roster,dest))return false;
   if(dest===school)return true;
   if([...document.querySelectorAll("#qFull,#qJp,#qBlank,#qAnswer,#pastePrint")].some(x=>x.value)||document.querySelector(".print-check")||localStorage.getItem(Campus.pending)){
     return confirm("切り替えると入力中の内容と未確認の候補は閉じます。未送信の登録分はこの端末に残ります。"+roster[dest]+"に移りますか。");
   }
   return true;
 }
 async function accept(raw,dest){
   if(active||!raw.length||!Object.hasOwn(roster,dest))return;
   const saved=[],errors=[];lock(true);
   try{
     const input=Array.from(raw);
     for(const [i,file] of input.entries()){
       note(roster[dest]+"に格納中　"+(i+1)+" / "+input.length+"　"+file.name);
       if(!file.size||file.size>max){errors.push(file.name+" は空か32MB超です。分けて選んでください。");continue;}
       try{
         const m=await storeFile(file,dest);saved.push({id:m.id,file,stored:true});
       }catch{
         if(dest===school)saved.push({file,stored:false});
         else errors.push(file.name+" を端末に保存できません。「登録済みを開く」で"+roster[dest]+"を開き、再度選択してください。");
       }
     }
     if(!saved.length){note(errors.join("\n"),true);lock(false);return;}
     if(school!==dest){
       sessionStorage.setItem(queueKey+dest,JSON.stringify({ids:saved.map(x=>x.id),errors}));
       location.href=Campus.link("teacher.html",dest);return;
     }
     by("printDesk").scrollIntoView({block:"start"});
     await processFiles(saved,false,false,errors);
   }catch{lock(false);note("自動で移動できません。校舎を開き「原本」から再読込してください。",true);}
 }
 const esc=x=>escapeHtml(String(x??""));
 function commit(rows,confirmed=false){
   const js=new Set(),en=new Set(),toSave=[];
   for(const q of teacherPackage.questions){js.add(parser.key(q.jp));en.add(parser.key(q.fullSentence));}
   for(const r of rows){
     r.issue=parser.validate(r);
     if(r.issue)continue;
     const q=normalizeQuestion({...r,sourceType:r.kind,explanation:r.explanation||("「"+r.unit+"」の問題です。完成文の「"+r.blankAnswer+"」が空欄に入ります。")});
     if(!q||(r.issue=parser.validate(q)))continue;
     if(en.has(parser.key(q.fullSentence))||js.has(parser.key(q.jp))){r.duplicate=true;continue;}
     if(r.review&&!confirmed)continue;
     en.add(parser.key(q.fullSentence));js.add(parser.key(q.jp));toSave.push([r,q]);
   }
   if(!toSave.length)return;
   const n=teacherPackage.questions.length;
   try{
      teacherPackage.questions.push(...toSave.map(x=>x[1]));
      savePackage(Campus.label()+"に"+toSave.length+"問を追加しました。");
      toSave.forEach(([r])=>r.added=true);
   }catch{
      teacherPackage.questions.length=n;
      toSave.forEach(([r])=>r.issue="保存できませんでした。端末の空き容量を確認してください。");
   }
 }
 function reviewBox(r,section){
   const d=el("details","","print-check"),opt=(x,v,t)=>'<option value="'+esc(x)+'"'+(x===v?' selected':'')+'>'+esc(t)+'</option>';
   d.innerHTML=`<summary></summary><div class="print-form">
     <label>日本語<input name="jp" value="${esc(r.jp)}"></label>
     <label>完成英文<input name="fullSentence" value="${esc(r.fullSentence)}"></label>
     <label>空欄のある英文（1語につき ___）<input name="blankSentence" value="${esc(r.blankSentence)}"></label>
     <label>答え（複数語は空白で区切る）<input name="blankAnswer" value="${esc(r.blankAnswer)}"></label>
     <label>学年と単元<select name="unit"><option value="">選んでください</option>${parser.units.map(u=>opt(u,r.unit,"中"+parser.gradeOf(u)+"　"+u)).join("")}</select></label>
     <label>レベル<select name="level">${Object.entries(LEVELS).map(([k,v])=>opt(k,r.level,v)).join("")}</select></label>
     <label>選択肢（ / 区切り）<input name="choices" value="${esc(r.choices.join(" / "))}"></label>
     <label>解説（任意）<input name="explanation" value="${esc(r.explanation)}"></label>
   </div><p class="print-alert" role="status"></p>`;
   const input=k=>d.querySelector('[name="'+k+'"]');
   const desc=d.querySelector("summary"),alert=d.querySelector("p");
   const refresh=()=>{desc.textContent=r.kind+"　"+(r.unit||"単元未判定")+"　"+(r.blankSentence||r.fullSentence||r.jp).replaceAll("___","［　］")+"　"+(r.blankAnswer||"解答を入力");alert.textContent=r.issue||"";};
   refresh();d.open=!!r.issue&&section.querySelectorAll(".print-check").length<3;
   const read=()=>{
     d.querySelectorAll("input,select").forEach(x=>r[x.name]=x.value.trim());
     r.choices=splitChoices(r.choices);r.grade=parser.gradeOf(r.unit);r.issue=parser.validate(r);refresh();
   };
   const bar=el("div","","teacher-action-row");
   bar.append(button("空欄と答えから復元",()=>{
     const res=parser.convert({jp:input("jp").value,blankSentence:input("blankSentence").value,blankAnswer:input("blankAnswer").value});
     for(const k of ["fullSentence","blankSentence","blankAnswer","unit"])input(k).value=res[k];read();
   }),button("完成英文から作り直す",()=>{
     const res=parser.convert({jp:input("jp").value,fullSentence:input("fullSentence").value});
     for(const k of ["unit","blankSentence","blankAnswer","level"])input(k).value=res[k];
     input("choices").value=res.choices.join(" / ");read();
   }),button("確認して反映",()=>{
     read();if(r.issue)return;
     commit([r],true);refresh();section.update();
   },"primary-button"),button("見送る",()=>{r.skip=true;section.update();}));
   d.append(bar);d.collect=read;r.element=d;return d;
 }
 function showRows(section,rows,mustReview){
   rows.forEach(r=>{r.review||=mustReview;});
   commit(rows);
   const summary=el("p","","print-total"),ok=el("details",""),log=el("div",""),open=el("summary",""),pending=el("div","");
   ok.append(open,log);
   const all=button("確認済みの候補を一括反映",()=>{
     const rest=rows.filter(r=>r.element?.isConnected);
     rest.forEach(r=>r.element.collect());
     const ready=rest.filter(r=>!r.issue);
     if(ready.length&&confirm(Campus.label()+"に、確認した"+ready.length+"問を反映しますか。"))commit(ready,true);
     section.update();
   });
   section.append(summary,ok,pending,all);
   for(const r of rows)if(!r.duplicate&&!r.added)pending.append(reviewBox(r,section));
   section.update=()=>{
     const added=rows.filter(r=>r.added),dup=rows.filter(r=>r.duplicate),skip=rows.filter(r=>r.skip);
     for(const r of [...added,...dup,...skip])r.element?.remove();
     const left=pending.childElementCount;
     summary.textContent="反映 "+added.length+"問　要確認 "+left+"問　重複 "+dup.length+"問"+(skip.length?"　見送り "+skip.length+"問":"");
     open.textContent="反映・重複の内訳";ok.hidden=!added.length&&!dup.length;all.hidden=left<2;
     log.replaceChildren(...[...added,...dup].map(r=>el("p",(r.added?"反映":"重複")+"　"+r.kind+" ／ 中"+r.grade+" "+r.unit+"　"+r.blankSentence+" → "+r.blankAnswer)));
     if(!left)ok.open=added.length+dup.length<7;
   };
   section.update();
 }
 async function inspect(name,read,forceReview,info){
   const section=el("article","","print-result");
   section.append(el("h3",name));if(info)section.append(el("small",info));
   by("printResults").prepend(section);
   let src="",requiresReview=forceReview||by("forceReview").checked;
   try{
     const out=await read();src=out.text;requiresReview||=out.review;
     if(out.ocr)section.append(el("p","画像から読み取りました。原文と見比べてから反映してください。","print-alert"));
     for(const n of out.notes)section.append(el("p",n,"print-alert"));
     const rows=parser.parse(src);
     if(!rows.length)throw Error("設問を区切れませんでした。日本語と英文を1行ずつ並べてください。");
     if(rows.length>120)throw Error("1回の候補数が120問を超えました。本文を分けて取り込んでください。");
     showRows(section,rows,requiresReview);
   }catch(e){
     section.append(el("p","自動変換できませんでした。"+String(e.message||"").slice(0,200)+"　下の欄から本文を入力できます。","print-alert"));
   }
   const edit=el("details","","print-edit"),text=el("textarea","");
   text.value=src;text.rows=6;text.placeholder="日本語と英文、必要に応じて解答を貼り付けます。";text.maxLength=250000;
   edit.open=!section.querySelector(".print-total");
   edit.append(el("summary","読み取った本文を確認・修正"),text,button("この本文から再判定",()=>paste(text.value,name+"（修正）",true)));
   section.append(edit);
 }
 async function processFiles(entries,force=false,review=false,errors=[]){
   lock(true);
   try{
     await waitStart();
     for(const [i,e] of entries.entries()){
       const file=e.file;
       if(!file)continue;
       const step=m=>note(Campus.label()+"　"+(i+1)+" / "+entries.length+"　"+file.name+"　"+m);
       step("原本を確認中");
       const archiveStatus=await archive(file);
       step("本文を抽出中");
       const storage=(e.stored?"端末に原本を保存":"端末への原本保存は未完了")+(archiveStatus?" ／ "+archiveStatus:"");
       await inspect(file.name,()=>PrintReaders.read(file,step,force),review,storage);
     }
     await historyList();
     note([Campus.label()+"の処理が終わりました。反映件数と共有状態をご確認ください。",...errors].join("\n"),!!errors.length);
   }catch(err){note(String(err.message||"プリントを開けませんでした。"),true);}
   finally{lock(false);}
 }
 async function paste(src,label="貼り付けた本文",review=false){
    if(active||!src.trim()){note("本文を入力してください。",true);return;}
    lock(true);
    try{
      await waitStart();await inspect(label,async()=>({text:src,notes:[]}),review,"");
      note(Campus.label()+"で判定しました。");
    }finally{lock(false);}
 }
 document.addEventListener("DOMContentLoaded",async()=>{
   if(Campus.invalid)return;
   const at=by("branchPanel"),panel=el("section","","panel teacher-wide-card");
   panel.id="printDesk";at.after(panel);
   panel.innerHTML=`<div class="title-left"><span class="badge teacher-badge">紙</span><h2>${school?esc(Campus.label())+"のプリント":"プリントの取り込み"}</h2></div>
    <input id="printInput" type="file" multiple hidden>
    <p id="printStatus" role="status">${school?"原本を選ぶと、判定できた問題をこの校舎に追加します。":"上の校舎フォルダを押して、端末のプリントを選んでください。"}</p>
    <div id="printTools" ${school?"":"hidden"}>
     <div class="print-zone" id="dropPrint">
       <button type="button" class="primary-button" id="morePrints">ファイルを選ぶ</button>
       <span>ここにドロップもできます。複数選択可、1件32MBまで。</span>
     </div>
     <div id="printResults"></div>
     <details><summary>本文を貼り付ける</summary>
      <textarea id="pastePrint" rows="5" maxlength="250000" placeholder="私は学生です。&#10;I am a student.&#10;彼は昨日ここにいました。&#10;He (　) here yesterday.　答え：was"></textarea>
      <button class="ghost-button" id="parsePaste" type="button">本文を判定する</button></details>
     <details><summary>この端末の原本　<span id="originalCount"></span></summary><div id="printFiles"></div></details>
    </div>
    <details><summary>形式と保存先について</summary><p>拡張子の制限はありません。文字入りPDF、Word、Excel、PowerPoint、テキスト、表などを読み取ります。写真とスキャンPDFでは日英の文字認識を使います。読み取れない形式や暗号化された資料は本文を貼り付けてください。</p><p>日本語と英文を組で並べ、穴埋めや選択問題には解答を付けてください。解答が別のページにあるときは「【解答】」の下に同じ番号を振ります。原本はブラウザ内に校舎別で残り、同梱の共有サーバーでは校舎フォルダにも保存されます。個人情報を含む資料は使わないでください。</p></details>`;
   const shared=el("p","","print-sync");
   by("printStatus").after(shared);
   const mirror=()=>{
     shared.hidden=!by("printResults").childElementCount;
     shared.textContent=by("liveShare").textContent;
     shared.classList.toggle("print-alert",by("liveShare").classList.contains("has-error"));
   };
   mirror();
   const watch=new MutationObserver(mirror);
   watch.observe(by("liveShare"),{childList:true,attributes:true});
   watch.observe(by("printResults"),{childList:true});
   const pref=el("label","","print-pref");
   pref.innerHTML='<input type="checkbox" id="forceReview"> すべて先生が確認してから反映する';
   const intro=el("div","","print-intro");
   intro.append(el("b","校舎を押してプリントを選ぶ"),pref);
   by("folders").before(intro);by("campusMessage").textContent="判定できた問題は自動反映。画像・解答不明の問題は確認待ちです。原本はこの端末と、同梱サーバー使用時はその校舎にも残ります。";
   const input=by("printInput");
   const rememberKey="wanko:print:place";
   const remember=document.createElement("input");
   if(typeof window.showOpenFilePicker==="function"){
      const label=el("label","","print-pref");remember.type="checkbox";remember.id="printPlace";
      remember.checked=localStorage.getItem(rememberKey)==="1";
      remember.onchange=()=>localStorage.setItem(rememberKey,remember.checked?"1":"0");
      label.append(remember,document.createTextNode("校舎ごとに前回の場所から選ぶ"));intro.append(label);
   }
   const choose=async id=>{
     if(!validDest(id))return;
     selected=id;input.value="";
     if(remember.checked){
       try{
         const handles=await window.showOpenFilePicker({id:"wanko-"+Wanko.checksum(id),multiple:true});
         const files=await Promise.all(handles.map(h=>h.getFile()));
         await accept(files,id);return;
       }catch(e){
         if(e.name==="AbortError")return;
         remember.checked=false;remember.onchange();
         by("campusMessage").textContent="前回の場所を開けませんでした。校舎をもう一度押してファイルを選んでください。";
         return;
       }
     }
     input.click();
   };
   input.onchange=()=>accept(input.files,selected);
   const prefKey="wanko:print:manual";
   const toggle=by("forceReview");toggle.checked=sessionStorage.getItem(prefKey)==="1";
   toggle.onchange=()=>sessionStorage.setItem(prefKey,toggle.checked?"1":"0");
   function drop(node,id){
      node.ondragover=e=>{e.preventDefault();node.classList.add("dragging");};
      node.ondragleave=()=>node.classList.remove("dragging");
      node.ondrop=e=>{e.preventDefault();node.classList.remove("dragging");if(validDest(id))accept(e.dataTransfer.files,id);};
   }
   for(const folder of document.querySelectorAll("#folders [data-folder]")){
      const id=folder.dataset.folder,go=folder.onclick;
      if(!id){folder.dataset.manage="";continue;}
      const wrapper=el("div","","print-folder");folder.replaceWith(wrapper);
      const manage=button("登録済みを開く",()=>{if(go)go();else by("teacherQuestionList").closest("section").scrollIntoView({behavior:"smooth"});},"print-manage");
      manage.dataset.manage=id;manage.setAttribute("aria-label",roster[id]+"の登録済みを開く");
      folder.querySelector("small").textContent="プリントを選ぶ";
      folder.onclick=()=>choose(id);wrapper.append(folder,manage);drop(wrapper,id);
   }
   if(!school)return;
   by("morePrints").onclick=()=>choose(school);by("parsePaste").onclick=()=>paste(by("pastePrint").value);
   drop(by("dropPrint"),school);
   const k=queueKey+school;
   if(sessionStorage.getItem(k)){
      lock(true);
      try{
        const q=JSON.parse(sessionStorage.getItem(k));
        const files=[];
        for(const id of q.ids){
           if(!id.startsWith(school+"::"))continue;
           const file=await fileOf(id);
           if(file)files.push({file,stored:true});else q.errors.push("原本を開けませんでした。再度お選びください。");
        }
        sessionStorage.removeItem(k);
        if(files.length)panel.scrollIntoView({block:"start"});
        await processFiles(files,false,false,q.errors);
      }catch{lock(false);note("原本の保存状態をご確認ください。",true);}
   }else await historyList();
 });
})();
