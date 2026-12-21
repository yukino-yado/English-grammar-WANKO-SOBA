"use strict";

const TEACHER_PACKAGE_KEY = Campus.key;
const TEACHER_CLOUD_ENDPOINT = Campus.endpoint;

const GRAMMAR_UNITS = Wanko.units;

const LEVELS = {
  small: "小盛り",
  medium: "中盛り",
  large: "大盛り",
  extra: "特盛り"
};

const DEFAULT_MENU = {
  "be動詞の文①": {
    normal: "I には am、you には are を使います。be動詞の文では、主語がどの語かを見て am / are を選びます。疑問文は be動詞を前に出し、否定文は be動詞の後ろに not を置きます。",
    examples: ["I am a student.", "Are you busy?", "I am not tired."],
    secret: "be動詞は主語と説明語をつなぐ役割を持ちます。疑問詞を使う場合も、be動詞の位置を意識します。"
  },
  "一般動詞の文①": {
    normal: "I / you を主語にした一般動詞の文では、肯定文は主語の後ろに動詞を置きます。疑問文は Do を文のはじめに置き、否定文は don't を動詞の前に置きます。",
    examples: ["I study English.", "Do you like music?", "I don't play tennis."],
    secret: "do は一般動詞の疑問文・否定文を作るための助動詞です。意味の中心は後ろの一般動詞にあります。"
  },
  "一般動詞の文②": {
    normal: "he / she を主語にした現在の一般動詞の文では、肯定文で動詞の形が変わります。疑問文・否定文では does / doesn't を使い、その後ろの動詞は原形に戻します。",
    examples: ["She listens to music.", "Does he read books?", "He doesn't play soccer."],
    secret: "does が主語と時制の情報を受け持つので、後ろの動詞には s を付けません。"
  }
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

let teacherPackage = loadPackage();
let suggestions = [];
let cloudSaveTimer = null;
let loadingSharedData = false;
let sharedStatusText = "共有データ確認中";
let sharedStatusError = false;

function loadPackage() {
  try {
    const raw = localStorage.getItem(TEACHER_PACKAGE_KEY);
    if (!raw) return normalizePackage({});
    const parsed = JSON.parse(raw);
    return normalizePackage(parsed);
  } catch (error) {
    console.warn("教師用データの読み込みに失敗しました。", error);
    return normalizePackage({});
  }
}

function createEmptyPackage() {
  return {
    version: 1,
    updatedAt: null,
    menuOverrides: {},
    questions: [],
    editedQuestions: []
  };
}

function normalizePackage(data) {
  const empty = createEmptyPackage();
  const next = { ...empty, ...(data || {}) };
  next.menuOverrides = next.menuOverrides && typeof next.menuOverrides === "object" ? next.menuOverrides : {};
  next.questions = Array.isArray(next.questions) ? next.questions.map(normalizeQuestion).filter(Boolean) : [];
  next.editedQuestions = Array.isArray(next.editedQuestions) ? next.editedQuestions.map(normalizeEditedQuestion).filter(Boolean) : [];
  if(Campus.code){next.campus=Campus.code;next.editedQuestions=[];next.menuOverrides={};}
  return next;
}

function savePackage(message = "保存しました。", options = {}) {
  if(Campus.invalid)return;
  if(Campus.code){teacherPackage.campus=Campus.code;teacherPackage.campusName=Campus.label();delete teacherPackage.folder;}
  teacherPackage.version = 3;
  teacherPackage.updatedAt = new Date().toISOString();
  localStorage.setItem(TEACHER_PACKAGE_KEY, JSON.stringify(teacherPackage));
  renderAll();
  showMessage(message);
  if (!options.localOnly) queueCloudSave();
}

function getCloudPackagePayload(payload) {
  return normalizePackage(payload && payload.package ? payload.package : payload);
}

function packageHasContent(pkg) {
  return Boolean(
    Object.keys(pkg?.menuOverrides || {}).length ||
    (Array.isArray(pkg?.questions) && pkg.questions.length) ||
    (Array.isArray(pkg?.editedQuestions) && pkg.editedQuestions.length)
  );
}

function setSharedStatus(message, isError = false) {
  sharedStatusText = message;
  sharedStatusError = isError;
  renderAll();
}

let editingId=null;
function init() {
  Campus.mount(true);
  if(Campus.invalid){
    document.querySelectorAll(".teacher-grid > section:not(#branchPanel)").forEach(el=>el.hidden=true);
    return;
  }
  if(Campus.code){
    $("#commonMenuPanel").hidden=true;$("#toCommon").hidden=false;
    $("#clearBtn").hidden=true;
    $("#exportBtn").textContent="この校舎の問題を書き出す";
    $("#importBtn").textContent="この校舎の問題を取り込む";
    const manual=$("#addQuestionBtn").closest("section"),shelf=$("#teacherQuestionList").closest("section");
    shelf.classList.remove("teacher-wide-card");
    $("#branchPanel").after(manual,shelf);
    shelf.classList.add("folder-shelf");
    $("#clearQuestionsBtn").textContent=Campus.label()+"の全問を削除";
  }
  $("#writeTarget").textContent="保存先　"+Campus.label();
  $("#addQuestionBtn").textContent=Campus.label()+"に追加する";
  $("#cancelEdit").onclick=clearManual;

  populateStaticSelects();
  bindEvents();
  loadMenuEditor();
  renderAll();
  loadCloudPackage().finally(()=>{opened=true;});
}


function refreshLoadedView(){ loadMenuEditor(); renderAll(); }
// URLを知っている利用者が共同で編集する。データを読み込んだ版を基に保存し、衝突時は上書きしない。
let sharedTime = null, saveRunning = false, dirtyVersion = 0;
const offline = location.protocol==="file:";
const pendingKey=Campus.pending;
async function loadCloudPackage() {
  if(offline){setSharedStatus("このブラウザに保存します。別の端末への共有には公開先から開いてください。");return;}
  if(loadingSharedData||saveRunning)return;
  loadingSharedData=true;
  const version=dirtyVersion, before=localStorage.getItem(TEACHER_PACKAGE_KEY);
  try {
    const data=await Campus.getPackage();
    globalThis.printFolderServer=data?._api?.storage==="folder";
    const remote=getCloudPackagePayload(data);
    if(version!==dirtyVersion||before!==localStorage.getItem(TEACHER_PACKAGE_KEY))return;
    const pending=localStorage.getItem(pendingKey);
    if(pending){
      sharedTime=JSON.parse(pending).base;
      if(sharedTime!==remote.updatedAt){
        if(!hasSearchedLocally() || !confirm("共有先に新しい変更があります。この端末の未送信分は「配布用データを作る」で保存できます。未送信分を破棄し、共有先を読み込みますか。")){
          setSharedStatus("別の編集があります。未送信分を端末に残しました。配布用データで控えを作り、共有データを再読み込みしてください。",true);
          return;
        }
        localStorage.removeItem(pendingKey);
      } else {setSharedStatus("未送信の編集を再度保存します。");queueCloudSave();return;}
    }
    sharedTime=remote.updatedAt;
    if(!remote.updatedAt && !teacherPackage.folder && packageHasContent(teacherPackage)){
      setSharedStatus("共有先は空です。この端末の内容を保持しています。");return;
    }
    teacherPackage=remote;
    localStorage.setItem(TEACHER_PACKAGE_KEY,JSON.stringify(remote));
    setSharedStatus(remote.folder?Campus.label()+"の初期フォルダから読み込みました。":`共有データを読み込みました。追加 ${remote.questions.length} 件、編集 ${remote.editedQuestions.length} 件${remote.updatedAt?"　"+new Date(remote.updatedAt).toLocaleString("ja-JP"):""}`);
    refreshLoadedView();
  }catch(error){
    setSharedStatus("共有先に接続できません。このブラウザの保存データを使います。",true);
  }finally{loadingSharedData=false;}
}
let opened=false;
function hasSearchedLocally(){return opened;}
function queueCloudSave(){
  if(offline){setSharedStatus("このブラウザに保存しました。端末間の共有はオフです。");return;}
  setSharedStatus(Campus.label()+"に送信中です。");
  dirtyVersion++;
  localStorage.setItem(pendingKey,JSON.stringify({base:sharedTime}));
  window.clearTimeout(cloudSaveTimer);
  cloudSaveTimer=window.setTimeout(saveCloudPackage,60);
}
async function saveCloudPackage(){
  if(saveRunning)return;
  saveRunning=true;
  const version=dirtyVersion;
  try{
    const response=await fetch(TEACHER_CLOUD_ENDPOINT,{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({campus:Campus.code,package:teacherPackage,expectedUpdatedAt:sharedTime})
    });
    if(response.status===409){
      setSharedStatus("別の人が先に保存しました。この端末の変更は未送信です。控えを作って共有データを再読み込みしてください。",true);
      return;
    }
    if(!response.ok)throw Error("共有保存失敗");
    const result=await response.json();
    if(!result.package?.updatedAt)throw Error("保存結果を確認できません。");
    sharedTime=result.package.updatedAt;
    if(version===dirtyVersion){
      teacherPackage=normalizePackage(result.package);
      localStorage.setItem(TEACHER_PACKAGE_KEY,JSON.stringify(teacherPackage));
      localStorage.removeItem(pendingKey);
      setSharedStatus(`${Campus.label()}に共有保存しました。追加 ${teacherPackage.questions.length} 件${Campus.code?"":"・共通問題の訂正 "+teacherPackage.editedQuestions.length+" 件"}　${new Date(sharedTime).toLocaleString("ja-JP")}`);
    }else{
      localStorage.setItem(pendingKey,JSON.stringify({base:sharedTime}));
    }
  }catch(error){
    setSharedStatus("この端末に保存しました。共有先への送信は未完了です。再読み込みで再試行します。",true);
  }finally{
    saveRunning=false;
    if(version!==dirtyVersion)queueCloudSave();
  }
}


function populateStaticSelects() {
  ["menuGradeSelect", "qGrade", "similarGrade"].forEach(id => {
    const select = $("#" + id);
    select.innerHTML = [1, 2, 3].map(g => `<option value="${g}">中${g}</option>`).join("");
  });

  ["qLevel", "similarLevel"].forEach(id => {
    const select = $("#" + id);
    select.innerHTML = Object.entries(LEVELS).map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
    select.value = "medium";
  });

  updateUnitSelect("menuGradeSelect", "menuUnitSelect");
  updateUnitSelect("qGrade", "qUnit");
  updateUnitSelect("similarGrade", "similarUnit");
}

function bindEvents() {
  ["menuGradeSelect", "qGrade", "similarGrade"].forEach(id => {
    $("#" + id).addEventListener("change", () => {
      const unitId = id === "menuGradeSelect" ? "menuUnitSelect" : id === "qGrade" ? "qUnit" : "similarUnit";
      updateUnitSelect(id, unitId);
      if (id === "menuGradeSelect") loadMenuEditor();
    });
  });
  $("#menuUnitSelect").addEventListener("change", loadMenuEditor);
  $("#saveMenuBtn").addEventListener("click", saveMenuOverride);
  $("#resetMenuBtn").addEventListener("click", resetMenuEditor);
  $("#addQuestionBtn").addEventListener("click", addManualQuestion);
  $("#syncBtn").addEventListener("click", () => savePackage("生徒版へ反映しました。共有データにも保存します。"));
  if ($("#loadCloudBtn")) $("#loadCloudBtn").addEventListener("click", loadCloudPackage);
  $("#exportBtn").addEventListener("click", exportPackage);
  $("#importBtn").addEventListener("click", () => $("#importPackageInput").click());
  $("#importPackageInput").addEventListener("change", importPackageFile);
  $("#clearBtn").addEventListener("click", clearAllData);
  $("#clearQuestionsBtn").addEventListener("click", clearQuestions);
  $("#sourceFileBtn").addEventListener("click", () => $("#sourceFileInput").click());
  $("#sourceFileInput").addEventListener("change", readSourceFile);
  $("#makeSimilarBtn").addEventListener("click", makeSuggestions);
  $("#sampleTextBtn").addEventListener("click", insertSampleText);
}

function updateUnitSelect(gradeSelectId, unitSelectId) {
  const grade = Number($("#" + gradeSelectId).value || 1);
  const units = GRAMMAR_UNITS[grade] || [];
  const select = $("#" + unitSelectId);
  select.innerHTML = units.map(unit => `<option value="${escapeHtml(unit)}">${escapeHtml(unit)}</option>`).join("");
}

function renderAll() {
  renderStatus();
  renderQuestionList();
}

function renderStatus() {
  $("#campusTitle").textContent="先生からの一杯　／　"+Campus.label();
  $("#shelfTitle").textContent=Campus.label()+"の仕込み棚";
  $("#liveShare").textContent=sharedStatusText;
  $("#inlineShared").textContent=sharedStatusText;
  $("#inlineShared").style.color=sharedStatusError?"#9f321a":"#27614a";
  $("#clearQuestionsBtn").hidden=!teacherPackage.questions.length;
  $("#liveShare").classList.toggle("has-error",sharedStatusError);
  const menuCount = Object.keys(teacherPackage.menuOverrides || {}).length;
  const secretCount = Object.values(teacherPackage.menuOverrides || {}).filter(item => item && item.secretEnabled !== false && String(item.secret || "").trim()).length;
  const questionCount = teacherPackage.questions.length;
  const editedCount = Array.isArray(teacherPackage.editedQuestions) ? teacherPackage.editedQuestions.length : 0;
  const date = teacherPackage.updatedAt ? new Date(teacherPackage.updatedAt).toLocaleString("ja-JP") : "未反映";
  $("#packageStatus").innerHTML = `
    <div class="teacher-status-card"><span>追加問題</span><strong>${questionCount}</strong></div>
    <div class="teacher-status-card"><span>既存問題編集</span><strong>${editedCount}</strong></div>
    <div class="teacher-status-card"><span>お品書き編集</span><strong>${menuCount}</strong></div>
    <div class="teacher-status-card"><span>裏お品書き</span><strong>${secretCount}</strong></div>
    <div class="teacher-status-card"><span>最終反映</span><strong style="font-size:1rem;">${escapeHtml(date)}</strong></div>
    <div class="teacher-status-card ${sharedStatusError ? "status-error" : ""}"><span>共有保存</span><strong style="font-size:0.9rem;">${escapeHtml(sharedStatusText)}</strong></div>
    <div class="teacher-status-card"><span>連携先</span><strong style="font-size:1rem;">index.html</strong></div>
  `;
}

function loadMenuEditor() {
  const unit = $("#menuUnitSelect").value;
  const data = teacherPackage.menuOverrides[unit] || DEFAULT_MENU[unit] || { normal: "", examples: [], secret: "" };
  $("#menuNormalInput").value = data.normal || "";
  $("#menuExamplesInput").value = Array.isArray(data.examples) ? data.examples.join("\n") : "";
  $("#menuSecretInput").value = data.secret || "";
  if ($("#menuSecretEnabled")) $("#menuSecretEnabled").checked = data.secretEnabled !== false;
}

function saveMenuOverride() {
  const unit = $("#menuUnitSelect").value;
  teacherPackage.menuOverrides[unit] = {
    normal: $("#menuNormalInput").value.trim(),
    examples: $("#menuExamplesInput").value.split(/\n+/).map(v => v.trim()).filter(Boolean),
    secret: $("#menuSecretInput").value.trim(),
    secretEnabled: $("#menuSecretEnabled") ? $("#menuSecretEnabled").checked : true
  };
  savePackage(`${unit} のお品書きを保存しました。`);
}

function resetMenuEditor() {
  const unit = $("#menuUnitSelect").value;
  delete teacherPackage.menuOverrides[unit];
  savePackage(`${unit} の上書きを解除しました。`);
  loadMenuEditor();
}

function addManualQuestion() {
  $("#qFeedback").textContent="";
  const question = normalizeQuestion({
    grade: Number($("#qGrade").value),
    unit: $("#qUnit").value,
    level: $("#qLevel").value,
    jp: $("#qJp").value,
    fullSentence: $("#qFull").value,
    blankSentence: $("#qBlank").value,
    blankAnswer: $("#qAnswer").value,
    choices: splitChoices($("#qChoices").value),
    explanation: $("#qExplanation").value
  });

  if (!question) {
    showMessage("日本語・全文英文・穴埋め英文・答えを入力してください。", true);
    return;
  }
  if(editingId){
    if(!teacherPackage.questions.some(q=>q.id===editingId))return showMessage("編集元が見つかりません。もう一度選んでください。",true);
    question.id=editingId;
    const old=teacherPackage.questions.find(q=>q.id===editingId);
    if(old?.sourceType)question.sourceType=old.sourceType;
  }
  if(!addQuestion(question,editingId?"訂正しました。":"追加問題に入れました。",editingId))return;
  clearManual();
}
function clearManual(){
  editingId=null;$("#qFormTitle").textContent="追加問題を作る";$("#cancelEdit").hidden=true;$("#addQuestionBtn").textContent=Campus.label()+"に追加する";
  ["qJp", "qFull", "qBlank", "qAnswer", "qChoices", "qExplanation"].forEach(id => $("#" + id).value = "");
}

function addQuestion(question,message,replaceId=null) {
  const issue=Wanko.scopeIssue(question);
  if(issue){showMessage("単元を確認してください。"+issue,true);return false;}
  if(!Wanko.consistent(question)){
    showMessage("空欄は１語につき ___ を１つ入れ、答えを戻した文と完成英文を一致させてください。",true);return false;
  }
  const i=replaceId?teacherPackage.questions.findIndex(q=>q.id===replaceId):-1;
  if(teacherPackage.questions.some((q,j)=>i!==j&&normalizeText(q.fullSentence)===normalizeText(question.fullSentence))){
    showMessage("同じ英文がすでにあります。仕込み棚の「編集欄へ送る」で訂正できます。",true);return false;
  }
  if(i<0)teacherPackage.questions.push(question);
  else teacherPackage.questions[i]=question;
  savePackage(message);
  return true;
}

function normalizeQuestion(item) {
  if (!item || typeof item !== "object") return null;
  const jp = stripBadJapanese(String(item.jp || item.japanese || "").trim());
  const fullSentence = normalizeEnglish(String(item.fullSentence || item.en || item.english || "").trim());
  const blankSentence = normalizeEnglish(String(item.blankSentence || item.blank || "").trim());
  const blankAnswer = String(item.blankAnswer || item.answer || "").trim();
  if (!jp || !fullSentence || !blankSentence || !blankAnswer) return null;
  const grade = Math.min(3, Math.max(1, Number(item.grade || 1)));
  const unit = item.unit || (GRAMMAR_UNITS[grade] || ["先生からの一杯"])[0];
  const level = LEVELS[item.level] ? item.level : "medium";
  const choices = Array.isArray(item.choices) ? item.choices.map(String).filter(Boolean) : splitChoices(String(item.choices || ""));
  const extra=choices.length?choices:["am","are","is","do","does","not","to","you","we"];
  const finalChoices=unique([blankAnswer,...extra.filter(x=>x.split(/\s+/).every(w=>Wanko.allowed(unit,w,level)))]);
  return {
    id: item.id || `teacher-${hashCode(`${jp}|${fullSentence}`)}`,
    grade,
    unit,
    level,
    jp,
    fullSentence,
    blankSentence,
    blankAnswer,
    choices: finalChoices.slice(0, 8),
    explanation: String(item.explanation || "先生が追加した問題です。文の形と空欄の前後を確認しましょう。").trim(),
    ...(item.sourceType?{sourceType:String(item.sourceType).slice(0,24)}:{}),
    teacherMade: true
  };
}

function normalizeEditedQuestion(item) {
  if (!item || typeof item !== "object") return null;
  const key = String(item.key || "").trim();
  const jp = stripBadJapanese(String(item.jp || "").trim());
  const fullSentence = normalizeEnglish(String(item.fullSentence || "").trim());
  if (!key || !jp || !fullSentence) return null;
  const levelScope = item.levelScope || item.level || null;
  const blankSentence = item.blankSentence ? normalizeEnglish(String(item.blankSentence || "").trim()) : "";
  const blankAnswer = item.blankAnswer ? String(item.blankAnswer || "").replace(/。/g, "").replace(/\s+/g, " ").trim() : "";
  const choices = Array.isArray(item.choices) ? item.choices.map(String).filter(Boolean) : [];
  return {
    key,
    grade: Math.min(3, Math.max(1, Number(item.grade || 1))),
    unit: String(item.unit || ""),
    level: levelScope || null,
    levelScope,
    jp,
    fullSentence,
    blankSentence,
    blankAnswer,
    choices,
    originalJp: String(item.originalJp || ""),
    originalFullSentence: String(item.originalFullSentence || ""),
    originalBlankSentence: String(item.originalBlankSentence || ""),
    originalBlankAnswer: String(item.originalBlankAnswer || ""),
    updatedAt: item.updatedAt || null,
    teacherEdited: true,
    teacherBlankEdited: Boolean(blankSentence && blankAnswer)
  };
}

function renderQuestionList() {
  const list = $("#teacherQuestionList");
  if (!teacherPackage.questions.length) {
    list.innerHTML = `<div class="empty-suggestions">まだ追加問題はありません。</div>`;
    return;
  }

  const groups = new Map();
  teacherPackage.questions.forEach((q, index) => {
    const key = `中${q.grade}｜${q.unit}`;
    if (!groups.has(key)) groups.set(key, { grade: q.grade, unit: q.unit, items: [] });
    groups.get(key).items.push({ q, index });
  });

  list.innerHTML = [...groups.values()].sort((a, b) => (a.grade - b.grade) || a.unit.localeCompare(b.unit, "ja")).map(group => `
    <section class="teacher-shelf">
      <div class="teacher-shelf-head">
        <span class="shelf-mark">仕込み棚</span>
        <h4>中${group.grade}　${escapeHtml(group.unit)}</h4>
        <small>${group.items.length}杯</small>
      </div>
      <div class="teacher-shelf-items">
        ${group.items.map(({ q, index }) => `
          <article class="teacher-question-card shelf-card">
            ${q.sourceType?`<small>プリント ／ ${escapeHtml(q.sourceType)}</small>`:""}
            <h5>${escapeHtml(q.jp)}</h5>
            <div class="card-meta"><span>${escapeHtml(LEVELS[q.level] || q.level)}</span><span>先生からの一杯</span></div>
            <p><strong>英文：</strong>${escapeHtml(q.fullSentence)}</p>
            <p><strong>穴埋め：</strong>${escapeHtml(q.blankSentence)} / <strong>答え：</strong>${escapeHtml(q.blankAnswer)}</p>
            <p><strong>解説：</strong>${escapeHtml(q.explanation)}</p>
            <div class="teacher-question-actions">
              <button class="ghost-button" type="button" data-edit-index="${index}">編集欄へ送る</button>
              <button class="ghost-button danger-ghost" type="button" data-delete-index="${index}">削除</button>
            </div>
          </article>
        `).join("")}
      </div>
    </section>
  `).join("");

  $$('[data-delete-index]').forEach(btn => btn.addEventListener("click", () => deleteQuestion(Number(btn.dataset.deleteIndex))));
  $$('[data-edit-index]').forEach(btn => btn.addEventListener("click", () => fillManualForm(teacherPackage.questions[Number(btn.dataset.editIndex)])));
}

function fillManualForm(q) {
  editingId=q.id;$("#qFormTitle").textContent="問題を訂正する";$("#cancelEdit").hidden=false;$("#addQuestionBtn").textContent=Campus.label()+"の訂正を保存";
  $("#qGrade").value = q.grade;
  updateUnitSelect("qGrade", "qUnit");
  $("#qUnit").value = q.unit;
  $("#qLevel").value = q.level;
  $("#qJp").value = q.jp;
  $("#qFull").value = q.fullSentence;
  $("#qBlank").value = q.blankSentence;
  $("#qAnswer").value = q.blankAnswer;
  $("#qChoices").value = q.choices.join(" / ");
  $("#qExplanation").value = q.explanation;
  $("#qGrade").closest("section").scrollIntoView({behavior:"smooth"});
}

function deleteQuestion(index) {
  if(!confirm(Campus.label(teacherPackage.campusName)+"のこの１問を削除しますか。"))return;
  if(editingId===teacherPackage.questions[index].id)clearManual();
  teacherPackage.questions.splice(index, 1);
  savePackage("追加問題を削除しました。");
}

function clearQuestions() {
  if (!confirm(Campus.label(teacherPackage.campusName)+"の追加問題だけをすべて削除しますか。")) return;
  clearManual();
  teacherPackage.questions = [];
  savePackage("追加問題を削除しました。");
}

function clearAllData() {
  if(Campus.code)return;
  if (!confirm("共通のお品書きと追加問題・訂正をすべて初期化しますか。")) return;
  teacherPackage = createEmptyPackage();
  clearManual();refreshLoadedView();savePackage("選択中の配布先を初期化しました。");
}

function readSourceFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    $("#sourceText").value = String(reader.result || "");
    showMessage(`${file.name} を読み込みました。`);
    event.target.value = "";
  };
  reader.readAsText(file);
}

function importPackageFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if((parsed.campus||"")!==Campus.code)throw Error("配布先が異なります。");
      if(!confirm("配布先「"+Campus.label(teacherPackage.campusName)+"」をファイルの内容に入れ替えますか。"))return;
      teacherPackage = normalizePackage(parsed);
      clearManual();refreshLoadedView();
      savePackage("配布用データを取り込みました。");
      loadMenuEditor();
    } catch (error) {
      showMessage("配布用データを取り込めませんでした。", true);
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

function exportPackage() {
  const blob = new Blob([JSON.stringify(teacherPackage, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = Campus.code?"questions.json":`wankosoba_${Campus.code||"common"}_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showMessage("配布用データを作りました。");
}

function insertSampleText() {
  $("#sourceText").value = `日本語：彼女は毎日音楽を聴きますか。\n英文：Does she listen to music every day?\n穴埋め：___ she ___ to music every day?\n答え：Does listen\n解説：Does を使ったあとは、動詞は原形 listen に戻します。`;
}

function makeSuggestions() {
  const text = $("#sourceText").value.trim();
  const grade = Number($("#similarGrade").value);
  const unit = $("#similarUnit").value;
  const level = $("#similarLevel").value;
  suggestions = [];

  const parsed = parseQuestionsFromText(text, grade, unit, level);
  if (parsed.length) suggestions.push(...parsed.filter(q=>q.unit===unit && Number(q.grade)===grade && q.level===level));
  suggestions.push(...makeTemplateSuggestions(text, grade, unit, level));

  const seen = new Set();
  suggestions = suggestions.map(normalizeQuestion).filter(Boolean).filter(q => {
    if(Wanko.scopeIssue(q))return false;
    const key = normalizeText(q.fullSentence);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);
  renderSuggestions();
}

function parseQuestionsFromText(text, grade, unit, level) {
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    const source = Array.isArray(parsed) ? parsed : parsed.questions;
    if (Array.isArray(source)) return source.map(q => ({ grade, unit, level, ...q }));
  } catch (_) {}

  const jp = matchLine(text, /(?:日本語|和文|訳)\s*[:：]\s*(.+)/);
  const en = matchLine(text, /(?:英文|全文|英語)\s*[:：]\s*(.+)/);
  const blank = matchLine(text, /(?:穴埋め|空欄)\s*[:：]\s*(.+)/);
  const answer = matchLine(text, /(?:答え|解答|正解)\s*[:：]\s*(.+)/);
  const explanation = matchLine(text, /(?:解説|説明)\s*[:：]\s*(.+)/);
  if (jp && en && blank && answer) return [{ grade, unit, level, jp, fullSentence: en, blankSentence: blank, blankAnswer: answer, explanation }];
  return [];
}

function makeTemplateSuggestions(text,grade,unit,level){
  // 教材中のキーワードは、選択単元の中での優先順位にだけ使う。
  const words=new Set(text.toLowerCase().match(/[a-z]{3,}/g)||[]);
  const pool=Wanko.catalogue(unit,grade,level);
  const matches=pool.filter(q=>q.fullSentence.toLowerCase().split(/[^a-z]+/).some(w=>words.has(w))||
    (q.topic&&text.includes(q.topic))||text.includes(q.form));
  const out=[],seen=new Set();
  for(const list of [matches,pool]){
    for(const row of Wanko.varied(list)){
      if(seen.has(row.key))continue;
      seen.add(row.key);
      out.push({...row,id:"teacher-"+row.id});
      if(out.length===12)return out;
    }
  }
  return out;
}

function renderSuggestions() {
  const container = $("#suggestionList");
  if (!suggestions.length) {
    container.classList.add("empty-suggestions");
    container.innerHTML = "候補を作れませんでした。単元を指定して、教材文や例題をもう少し具体的に入れてください。";
    return;
  }
  container.classList.remove("empty-suggestions");
  container.innerHTML = suggestions.map((item, index) => `
    <article class="suggestion-card">
      <h4>候補 ${index + 1}</h4>
      <div class="editable-grid">
        <input data-sug="jp" data-index="${index}" value="${escapeHtml(item.jp)}">
        <input data-sug="fullSentence" data-index="${index}" value="${escapeHtml(item.fullSentence)}">
        <input data-sug="blankSentence" data-index="${index}" value="${escapeHtml(item.blankSentence)}">
        <input data-sug="blankAnswer" data-index="${index}" value="${escapeHtml(item.blankAnswer)}">
        <input data-sug="choices" data-index="${index}" value="${escapeHtml(item.choices.join(" / "))}">
        <textarea data-sug="explanation" data-index="${index}" rows="3">${escapeHtml(item.explanation)}</textarea>
      </div>
      <div class="teacher-action-row compact">
        <button class="primary-button" type="button" data-add-suggestion="${index}">この候補を追加</button>
      </div>
    </article>
  `).join("");

  $$('[data-sug]').forEach(input => {
    input.addEventListener("input", () => {
      const index = Number(input.dataset.index);
      const key = input.dataset.sug;
      if (key === "choices") suggestions[index].choices = splitChoices(input.value);
      else suggestions[index][key] = input.value;
    });
  });
  $$('[data-add-suggestion]').forEach(btn => btn.addEventListener("click", () => {
    const index = Number(btn.dataset.addSuggestion);
    const normalized = normalizeQuestion(suggestions[index]);
    if (!normalized) return showMessage("候補の形式が不十分です。", true);
    addQuestion(normalized, "類題候補を追加しました。");
  }));
}

function splitChoices(value) {
  return String(value || "").split(/[\/、,，\n]+/).map(v => v.trim()).filter(Boolean);
}

function unique(list) {
  return [...new Set(list.map(v => String(v).trim()).filter(Boolean))];
}

function normalizeEnglish(value) {
  return String(value || "").replace(/。/g, "").replace(/\s+/g, " ").trim();
}

function stripBadJapanese(value) {
  return String(value || "")
    .replace(/音楽を好きます/g, "音楽を聴きます")
    .replace(/音楽を好きません/g, "音楽を聴きません")
    .replace(/音楽を好きる/g, "音楽を聴く")
    .trim();
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase().replace(/[.?!。！？]/g, "").replace(/\s+/g, " ");
}

function matchLine(text, regex) {
  const match = text.match(regex);
  return match ? match[1].trim() : "";
}

function showMessage(message, isError = false) {
  if($("#qFeedback"))$("#qFeedback").textContent=message;
  const target = $("#syncMessage");
  target.textContent = message;
  target.style.color = isError ? "#982d22" : "#65513e";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function hashCode(value) {
  let hash = 0;
  const str = String(value);
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

document.addEventListener("DOMContentLoaded", init);
