"use strict";
globalThis.Campus=(()=>{
  const directory=new Map(Object.entries(globalThis.WANKO_SCHOOLS));
  const valid=id=>directory.has(id);
  const params=new URLSearchParams(location.search),teacher=location.pathname.endsWith("/teacher.html"),preview=params.has("teacherPreview");
  const remembered="wanko:school";
  function read(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}}
  const raw=teacher||preview?params.get("campus")||"":read(remembered,"");
  const invalid=!!raw&&(!valid(raw)||params.getAll("campus").length>1);
  const code=invalid?"invalid!":raw;
  const shared="wankoSobaTeacherPackage:v1";
  const key=shared+(code?":"+code:""),pending="wanko:unsent"+(code?":"+code:"");
  const endpoint="/api/teacher-package"+(code?"?campus="+encodeURIComponent(code):"");
  const current=()=>endpoint+(code?"&":"?")+"t="+Date.now();
  const local=location.protocol==="file:";
  const label=()=>code?directory.get(code)||"校舎未選択":"全校舎共通";
  function link(page,next,check=false){
    const url=new URL(page,location.href);
    if(next)url.searchParams.set("campus",next);
    if(check)url.searchParams.set("teacherPreview","1");
    return url.href;
  }
  async function seed(){
    if(!code||invalid)return null;
    let data;
    if(local)return null;
    else{
      const r=await fetch("campuses/"+code+"/questions.json",{cache:"no-store"});
      if(!r.ok)return null;
      data=await r.json();
    }
    if(data?.campus!==code||!Array.isArray(data.questions))return null;
    return {version:3,campus:code,campusName:data.campusName,questions:data.questions,editedQuestions:[],menuOverrides:{},updatedAt:null,folder:true};
  }
  async function getPackage(){
    if(local)return seed();
    let data;
    try{
      const r=await fetch(current(),{cache:"no-store"});
      if(!r.ok)throw Error("取得失敗");
      const payload=await r.json();
      data=payload.package||payload;
      if((data._api?.campus??data.campus??"")!==code||!Array.isArray(data.questions))throw Error("校舎不一致");
    }catch(err){
      if(!read(key,null)?.updatedAt){const fallback=await seed().catch(()=>null);if(fallback)return fallback;}
      throw err;
    }
    if(code&&!data.updatedAt&&data._api?.storage!=="folder"){
      const initial=await seed().catch(()=>null);
      if(initial)return initial;
    }
    if(code){data.campus=code;data.campusName=label();}
    return data;
  }
  function mount(isTeacher){
    const $=s=>document.getElementById(s),box=$("campusBar");
    box.innerHTML=`<div class="campus-line"><b id="campusTitle"></b>
      ${isTeacher?"":'<form id="campusPicker" class="campus-line"><select id="schoolList" aria-label="校舎を選ぶ"></select><button class="ghost-button" type="submit">'+(code?"校舎を変更":"この校舎を選ぶ")+'</button></form>'}
      ${isTeacher?'<button type="button" class="ghost-button" id="copyStudent">共通の生徒用URLをコピー</button>':'<button type="button" id="reloadCampus" class="ghost-button">更新</button>'}
      </div>
      ${isTeacher?'<nav id="folders" aria-label="先生からの一杯の保存先"></nav>':""}
      <small id="campusMessage" role="status"></small>`;
    $("campusTitle").textContent=invalid?"校舎を選び直してください":"配布先　"+label();
    const display=()=>{
      const list=$("schoolList");list.replaceChildren(new Option("全校舎共通",""));
      for(const [id,name] of [...directory].sort((a,b)=>a[1].localeCompare(b[1],"ja")))list.append(new Option(name,id));
      list.value=code&&!invalid?code:"";
      if(!directory.size)$("campusMessage").textContent=isTeacher?"事前登録された校舎がありません。":"現在、選べる校舎はありません。";
      else if(!code)$("campusMessage").textContent=isTeacher?"保存先の校舎を選んでから問題を追加・訂正してください。":"最初に校舎名を選んでください。次回からこのブラウザで同じ校舎を開きます。";
    };
    const navigate=id=>{
      if(isTeacher&&[...document.querySelectorAll("#qFull,#qJp,#qBlank,#qAnswer")].some(el=>el.value)&&!confirm("入力中の追加問題は破棄されます。校舎を切り替えますか。"))return;
      if(isTeacher||preview){
        if(isTeacher&&localStorage.getItem(pending)&&!confirm("未送信の編集をこの端末に残し、配布先を切り替えますか。"))return;
        location.href=link(isTeacher?"teacher.html":"index.html",id,preview);
      }else{
        try{localStorage.setItem(remembered,JSON.stringify(id));location.href=link("index.html","");}
        catch{$("campusMessage").textContent="校舎を記憶できません。ブラウザの保存設定をご確認ください。";}
      }
    };
    if(!isTeacher){
      $("campusPicker").onsubmit=e=>{e.preventDefault();navigate($("schoolList").value);};
      display();
    }else{
      for(const [id,name] of [...directory,["","全校舎共通"]]){
        const button=document.createElement("button");
        button.type="button";button.className="campus-folder";button.dataset.folder=id;
        button.setAttribute("aria-pressed",String(code===id));
        button.innerHTML='<svg aria-hidden="true" width="30" height="28" viewBox="0 0 32 28" fill="none"><path d="M2 24V5a2 2 0 0 1 2-2h8l3 3h13a2 2 0 0 1 2 2v16H2Z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M2 10h28v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="currentColor"/></svg>';
        const label=document.createElement("span");label.textContent=name;button.append(label);
        const status=document.createElement("small");status.textContent=code===id?"選択中":"開く";
        button.append(status);
        if(code!==id)button.onclick=()=>navigate(id);
        $("folders").append(button);
      }
      if(!invalid&&!code)$("campusMessage").textContent="各校舎に配る問題は、先に校舎フォルダを開いてから追加してください。";
      for(const a of document.querySelectorAll('a[href*="teacherPreview"]'))a.href=link("index.html",invalid?"":code,true);
      const url=link("index.html","");
      $("studentUrl").value=url;
      $("copyStudent").onclick=async()=>{
        try{
          if(local)throw Error();
          await navigator.clipboard.writeText(url);
          $("campusMessage").textContent="全校舎共通の生徒用URLをコピーしました。";
        }catch{
           $("studentUrl").closest("details").open=true;$("studentUrl").select();$("campusMessage").textContent=local?"端末間の共有には公開先を使ってください。":"下のURLをコピーしてください。";
        }
      };
    }
  }
  return {code,invalid,key,shared,endpoint,current,pending,link,label,mount,getPackage,seed};
})();
