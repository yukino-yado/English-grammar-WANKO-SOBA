"use strict";

const TEACHER_PACKAGE_KEY = "wankoSobaTeacherPackage:v1";
const STUDENT_PROGRESS_KEY = "wankoSobaGrammarProgress:v5";
const TEACHER_CLOUD_ENDPOINT = "/api/teacher-package";

const GRAMMAR_UNITS = Wanko.units;

const LEVEL_LABELS = {
  all: "すべて",
  small: "小盛り",
  medium: "中盛り",
  large: "大盛り",
  extra: "特盛り",
  generated: "生成済み"
};

const EDITOR_LEVELS = ["small", "medium", "large", "extra"];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

let teacherPackage = loadPackage();
let visibleRows = [];
let hasSearched = false;
let currentPage = 1;
const EDITOR_PAGE_SIZE = 50;
let totalFilteredRows = [];
let cloudSaveTimer = null;
let loadingSharedData = false;
let sharedStatusText = "共有データ確認中";
let sharedStatusError = false;

function init() {
  populateFilters();
  bindEvents();
  clearEditorResults();
  loadCloudPackage().finally(()=>{opened=true;});
}

function loadPackage() {
  try {
    const raw = localStorage.getItem(TEACHER_PACKAGE_KEY);
    const data = raw ? JSON.parse(raw) : {};
    return normalizePackage(data);
  } catch (error) {
    console.warn("教師用データを読み込めませんでした。", error);
    return normalizePackage({});
  }
}

function normalizePackage(data) {
  return {
    version: 3,
    updatedAt: data?.updatedAt || null,
    menuOverrides: data?.menuOverrides && typeof data.menuOverrides === "object" ? data.menuOverrides : {},
    questions: Array.isArray(data?.questions) ? data.questions : [],
    editedQuestions: Array.isArray(data?.editedQuestions) ? data.editedQuestions.map(normalizeEdit).filter(Boolean) : []
  };
}

function normalizeEdit(item) {
  if (!item || typeof item !== "object") return null;
  const key = String(item.key || "").trim();
  const jp = sanitizeJapanese(String(item.jp || "").trim());
  const fullSentence = normalizeEnglish(String(item.fullSentence || "").trim());
  if (!key || !jp || !fullSentence) return null;
  const levelScope = item.levelScope || item.level || null;
  const blankSentence = item.blankSentence ? normalizeBlankSentence(String(item.blankSentence).trim()) : "";
  const blankAnswer = item.blankAnswer ? String(item.blankAnswer).replace(/。/g, "").replace(/\s+/g, " ").trim() : "";
  const choices = Array.isArray(item.choices) ? item.choices.map(String).filter(Boolean) : [];
  return {
    key,
    originalKey: item.originalKey || key,
    matchKeys: Array.isArray(item.matchKeys) ? item.matchKeys.map(String).filter(Boolean) : [],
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
    updatedAt: item.updatedAt || new Date().toISOString(),
    teacherEdited: true,
    teacherBlankEdited: Boolean(blankSentence && blankAnswer)
  };
}

function savePackage(message = "保存しました。", options = {}) {
  teacherPackage.version = 3;
  teacherPackage.updatedAt = new Date().toISOString();
  localStorage.setItem(TEACHER_PACKAGE_KEY, JSON.stringify(teacherPackage));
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
  showMessage(message);
}

function refreshLoadedView(){
    if (!$(".editor-question-card.changed")) {if (hasSearched)renderList();else clearEditorResults();}
}
// URLを知っている利用者が共同で編集する。データを読み込んだ版を基に保存し、衝突時は上書きしない。
let sharedTime = null, saveRunning = false, dirtyVersion = 0;
const offline = location.protocol==="file:";
const pendingKey="wanko:unsent";
async function loadCloudPackage() {
  if(offline){setSharedStatus("このブラウザに保存します。別の端末への共有には公開先から開いてください。");return;}
  if(loadingSharedData||saveRunning)return;
  loadingSharedData=true;
  const version=dirtyVersion, before=localStorage.getItem(TEACHER_PACKAGE_KEY);
  try {
    const r=await fetch(TEACHER_CLOUD_ENDPOINT+"?t="+Date.now(),{cache:"no-store"});
    if(!r.ok)throw Error("読み込みに失敗しました。");
    const data=await r.json();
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
    if(!remote.updatedAt && packageHasContent(teacherPackage)){
      setSharedStatus("共有先は空です。この端末の内容を保持しています。");return;
    }
    teacherPackage=remote;
    localStorage.setItem(TEACHER_PACKAGE_KEY,JSON.stringify(remote));
    setSharedStatus(`共有データを読み込みました。追加 ${remote.questions.length} 件、編集 ${remote.editedQuestions.length} 件${remote.updatedAt?"　"+new Date(remote.updatedAt).toLocaleString("ja-JP"):""}`);
    refreshLoadedView();
  }catch(error){
    setSharedStatus("共有先に接続できません。このブラウザの保存データを使います。",true);
  }finally{loadingSharedData=false;}
}
let opened=false;
function hasSearchedLocally(){return opened;}
function queueCloudSave(){
  if(offline){setSharedStatus("このブラウザに保存しました。端末間の共有はオフです。");return;}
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
      body:JSON.stringify({package:teacherPackage,expectedUpdatedAt:sharedTime})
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
      setSharedStatus(`共有先に保存しました。編集 ${teacherPackage.editedQuestions.length} 件　${new Date(sharedTime).toLocaleString("ja-JP")}`);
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


function populateFilters() {
  $("#editorGrade").innerHTML = [1, 2, 3].map(grade => `<option value="${grade}">中${grade}</option>`).join("");
  updateUnitOptions();
}

function bindEvents() {
  for(const type of ["click","keydown","change"]){
    document.addEventListener(type,e=>{
      if(!$(".editor-question-card.changed"))return;
      if(type==="keydown"&&!(e.key==="Enter"&&e.target.id==="editorSearch"))return;
      if(type==="change"&&!e.target.matches("select"))return;
      if(type==="click"&&!e.target.closest("#editorSearchBtn,#loadEditorCloudBtn,#resetVisibleBtn,[data-restore-key],.editor-pagination button"))return;
      if(!confirm("保存していない変更を破棄して移動しますか。")){
        e.stopImmediatePropagation();e.preventDefault();
        if(type==="change")e.target.value=e.target.dataset.last||e.target.options[0].value;
      }
    },true);
  }
  document.addEventListener("focusin",e=>{if(e.target.matches("select"))e.target.dataset.last=e.target.value;});
  $("#editorGrade").addEventListener("change", () => {
    updateUnitOptions();
    clearEditorResults();
  });
  $("#editorLevel").addEventListener("change", clearEditorResults);
  $("#editorUnit").addEventListener("change", clearEditorResults);
  $("#editorSearch").addEventListener("input", () => {
    showMessage("条件を変更しました。検索する場合は「検索する」を押してください。");
  });
  $("#editorSearchBtn").addEventListener("click", searchEditorQuestions);
  $("#editorSearch").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      searchEditorQuestions();
    }
  });
  $("#quickSave").addEventListener("click",saveVisibleEdits);
  $("#editorQuestionList").addEventListener("input",event=>{
    const card=event.target.closest(".editor-question-card");
    if(!card)return;
    card.classList.add("changed");
    const row=visibleRows.find(r=>r.key===card.dataset.key);
    if(event.target.dataset.field==="fullSentence"){
      const edit=getEditForRowFromMap(row,getEditMap()) || row;
      // 空欄を維持して目的語などだけを変更したときは穴埋め文にも反映。
      const old=edit.fullSentence.split(/\s+/),updated=normalizeEnglish(event.target.value).split(/\s+/);
      const slots=edit.blankSentence.split(/\s+/);
      if(old.length===updated.length && slots.length===old.length && slots.every((t,i)=>!t.includes("___")||old[i]===updated[i])){
        const field=card.querySelector('[data-field="blankSentence"]');
        if(!field.dataset.manual)field.value=slots.map((t,i)=>t.includes("___")?t:updated[i]).join(" ");
      }
    }
    if(event.target.dataset.field==="blankSentence")event.target.dataset.manual="1";
    const fields=fieldsOf(card),issue=Wanko.scopeIssue({...row,...fields,teacherEdited:true});
    const ok=Wanko.consistent(fields)&&!issue;
    card.classList.toggle("invalid-row",!ok);
    card.querySelector(".check-message").textContent=issue||(ok?"空欄と答えが一致しています。":"日本語・英文・空欄・答えの対応を確認してください。");
    $(".editor-quick-save").hidden=false;
    $("#editCount").textContent=$$(".editor-question-card.changed").length+"問を編集中";
  });
  window.addEventListener("beforeunload",event=>{
    if($(".editor-question-card.changed")){event.preventDefault();event.returnValue="";}
  });
  $("#saveVisibleBtn").addEventListener("click", saveVisibleEdits);
  $("#openAllQuestionsBtn").addEventListener("click", openAllQuestionCards);
  $("#closeAllQuestionsBtn").addEventListener("click", closeAllQuestionCards);
  $("#resetVisibleBtn").addEventListener("click", resetVisibleEdits);
  $("#exportEditorBtn").addEventListener("click", exportPackage);
  if ($("#loadEditorCloudBtn")) $("#loadEditorCloudBtn").addEventListener("click", loadCloudPackage);
}

function updateUnitOptions() {
  const grade = Number($("#editorGrade").value || 1);
  const units = GRAMMAR_UNITS[grade] || [];
  $("#editorUnit").innerHTML = units.map(unit => `<option value="${escapeHtml(unit)}">${escapeHtml(unit)}</option>`).join("");
}

function getEditMap() {
  const map = new Map();
  (teacherPackage.editedQuestions || []).forEach(item => {
    const normalized = normalizeEdit(item);
    if (!normalized) return;
    getExactEditKeys(normalized).forEach(key => map.set(key, normalized));
  });
  return map;
}

function uniqueKeys(keys) {
  return [...new Set(keys.map(key => String(key || "").trim()).filter(Boolean))];
}

function getExactRowKeys(row) {
  if (!row) return [];
  return uniqueKeys([row.key, row.id]);
}

function getExactEditKeys(edit) {
  if (!edit) return [];
  return uniqueKeys([edit.key, edit.originalKey]);
}

function getEditForRowFromMap(row, editMap) {
  const keys = getExactRowKeys(row);
  for (const key of keys) {
    if (editMap.has(key)) return editMap.get(key);
  }
  return null;
}

function editMatchesRow(edit, row) {
  const rowKeys = new Set(getExactRowKeys(row));
  return getExactEditKeys(edit).some(key => rowKeys.has(key));
}

function removeEditsForRow(row) {
  const before = teacherPackage.editedQuestions || [];
  teacherPackage.editedQuestions = before.filter(item => !editMatchesRow(item, row));
  return before.length - teacherPackage.editedQuestions.length;
}

function upsertEditForRow(row, edit) {
  const edits = teacherPackage.editedQuestions || [];
  const index = edits.findIndex(item => editMatchesRow(item, row));
  if (index >= 0) {
    edits[index] = edit;
    teacherPackage.editedQuestions = edits;
    return "updated";
  }
  teacherPackage.editedQuestions = [...edits, edit];
  return "added";
}

function getEditorQuestionRows() {
  const grade=Number($("#editorGrade").value), unit=$("#editorUnit").value, lvl=$("#editorLevel").value;
  const original=(window.EDITOR_QUESTION_INDEX||[]).filter(x=>x.unit===unit && matchesLevel(x,lvl));
  const rows=new Map();
  for(const l of lvl==="all"?EDITOR_LEVELS:[lvl]){
    for(const q of Wanko.catalogue(unit,grade,l))rows.set(q.key,q);
  }
  for(const q of original)if(!rows.has(q.key))rows.set(q.key,q);
  for(const edit of teacherPackage.editedQuestions){
    if(edit.unit!==unit||rows.has(edit.key)||!matchesLevel(edit,lvl))continue;
    rows.set(edit.key,{...edit,jp:edit.originalJp||edit.jp,fullSentence:edit.originalFullSentence||edit.fullSentence,
      blankSentence:edit.originalBlankSentence||edit.blankSentence,blankAnswer:edit.originalBlankAnswer||edit.blankAnswer,
      explanation:"旧版からの編集です。"});
  }
  return [...rows.values()];
}

function clearEditorResults() {
  const grade = Number($("#editorGrade").value || 1);
  const unit = $("#editorUnit").value || "単元未選択";
  const level = $("#editorLevel").value || "all";
  hasSearched = false;
  visibleRows = [];
  totalFilteredRows = [];
  currentPage = 1;
  $(".editor-quick-save").hidden=true;
  $("#editorListTitle").textContent = `中${grade}　${unit}`;
  $("#editorListSummary").textContent = `難易度：${LEVEL_LABELS[level] || level}。条件を選んで「検索する」を押してください。`;
  $("#editorQuestionList").innerHTML = `<div class="empty-suggestions">まだ検索していません。難易度・学年・単元を選び、必要なら検索語を入力してから「検索する」を押してください。</div>`;
}

function searchEditorQuestions() {
  hasSearched = true;
  currentPage = 1;
  renderList();
}

function matchesLevel(row, selectedLevel) {
  if (!selectedLevel || selectedLevel === "all") return true;
  const scope = row.levelScope || row.level || "all";
  if (scope === "all") return true;
  if (Array.isArray(scope)) return scope.includes(selectedLevel) || scope.includes("all");
  return String(scope).split(/[ ,/|]+/).filter(Boolean).includes(selectedLevel);
}

function renderList() {
  const grade = Number($("#editorGrade").value || 1);
  const unit = $("#editorUnit").value;
  const level = $("#editorLevel").value || "all";
  const query = normalizeText($("#editorSearch").value || "");
  const edits = getEditMap();

  totalFilteredRows = getEditorQuestionRows()
    .filter(row => Number(row.grade) === grade && row.unit === unit)
    .filter(row => matchesLevel(row, level))
    .filter(row => {
      if (!query) return true;
      const edit = getEditForRowFromMap(row, edits);
      const jp = edit?.jp || row.jp;
      const en = edit?.fullSentence || row.fullSentence;
      return normalizeText(`${jp} ${en} ${row.form||""} ${row.blankAnswer||""} ${row.form&&!edit?Wanko.paraphrase(row):""}`).includes(query);
    });

  const totalPages = Math.max(1, Math.ceil(totalFilteredRows.length / EDITOR_PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;
  const startIndex = (currentPage - 1) * EDITOR_PAGE_SIZE;
  const endIndex = Math.min(startIndex + EDITOR_PAGE_SIZE, totalFilteredRows.length);
  visibleRows = totalFilteredRows.slice(startIndex, endIndex);

  $(".editor-quick-save").hidden=true;
  $("#editorListTitle").textContent = `中${grade}　${unit}`;
  const editedCount = totalFilteredRows.filter(row => getEditForRowFromMap(row, edits)).length;
  const searchText = query ? ` / 検索：「${$("#editorSearch").value.trim()}」` : "";
  const rangeText = totalFilteredRows.length ? `${startIndex + 1}〜${endIndex}問目` : "0問";
  $("#editorListSummary").textContent = `難易度：${LEVEL_LABELS[level] || level}${searchText}。該当 ${totalFilteredRows.length}問中、${rangeText}を表示中。編集済み ${editedCount}問。`;

  const list = $("#editorQuestionList");
  if (!totalFilteredRows.length) {
    list.innerHTML = `<div class="empty-suggestions">該当する問題がありません。</div>`;
    return;
  }

  const paginationHtml = buildPaginationControls(totalFilteredRows.length, currentPage, totalPages);
  list.innerHTML = paginationHtml + visibleRows.map((row, index) => {
    const edit = getEditForRowFromMap(row, edits);
    const currentJp = edit?.jp || row.jp;
    const currentEn = edit?.fullSentence || row.fullSentence;
    const currentBlank = edit?.blankSentence || row.blankSentence || "";
    const currentAnswer = edit?.blankAnswer || row.blankAnswer || "";
    const edited = Boolean(edit);
    const alternate = !edit && row.form ? Wanko.paraphrase(row) : "";
    const scopeWarning=Wanko.scopeIssue({...row,teacherEdited:edited,fullSentence:currentEn});
    const sourceLabel = row.advanced ? "高校文法　"+escapeHtml(row.form) : row.generatedStored ? escapeHtml(row.form) : "旧版（編集後に出題）";
    return `
      <details class="editor-question-card ${edited ? "is-edited" : ""}" data-key="${escapeHtml(row.key)}">
        <summary class="editor-question-summary">
          <span class="editor-summary-left">
            <span class="shelf-mark">${sourceLabel} ${startIndex + index + 1}</span>
            <span class="shelf-mark level-mark">難易度：${escapeHtml(getLevelLabel(row.levelScope || row.level || "all"))}</span>
            ${edited ? `<span class="edit-badge">編集済み</span>` : `<span class="edit-badge muted-badge">未編集</span>`}
          </span>
          <span class="editor-summary-text">
            <strong>${escapeHtml(currentJp)}</strong>
            ${alternate && normalizeText(alternate)!==normalizeText(row.jp)?`<small class="alt-example">意訳例　${escapeHtml(alternate)}</small>`:""}
            <small>${escapeHtml(currentEn)}</small>
            <small>穴埋め：${escapeHtml(currentBlank)} / 答え：${escapeHtml(currentAnswer)}</small>
          </span>
        </summary>
        <div class="editor-card-body">
          <div class="editor-original-box">
            <p><strong>${row.generatedStored ? "生成時の日本語" : "元の日本語"}：</strong>${escapeHtml(row.jp)}</p>
            <p><strong>${row.generatedStored ? "生成時の英文" : "元の英文"}：</strong>${escapeHtml(row.fullSentence)}</p>
            <p><strong>${row.generatedStored ? "生成時の穴埋め" : "元の穴埋め"}：</strong>${escapeHtml(row.blankSentence || "")}</p>
            <p><strong>${row.generatedStored ? "生成時の答え" : "元の答え"}：</strong>${escapeHtml(row.blankAnswer || "")}</p>
          </div>
          <div class="editor-input-grid">
            <label>日本語文
              <textarea rows="3" data-field="jp">${escapeHtml(currentJp)}</textarea>
            </label>
            <label>英文
              <textarea rows="3" data-field="fullSentence">${escapeHtml(currentEn)}</textarea>
            </label>
            <label>穴埋め文（選択式・穴埋め式）
              <textarea rows="3" data-field="blankSentence">${escapeHtml(currentBlank)}</textarea>
            </label>
            <label>穴埋めの答え
              <textarea rows="3" data-field="blankAnswer">${escapeHtml(currentAnswer)}</textarea>
            </label>
          </div>
          <p class="check-message" role="status">${scopeWarning?escapeHtml("出題対象外　"+scopeWarning):""}</p>
          <p class="editor-help-text">空欄は <strong>___</strong> で入力します。空欄の数と答えの英単語数をそろえてください。例：<code>She is ___ ___ music now.</code> / 答え：<code>listening to</code></p>
          <details class="editor-reference">
            <summary>解説を確認</summary>
            <p><strong>元の解説　</strong>${escapeHtml(row.explanation)}</p>
          </details>
          <div class="teacher-question-actions">
            <button class="ghost-button" type="button" data-restore-key="${escapeHtml(row.key)}">この問題を元に戻す</button>
          </div>
        </div>
      </details>`;
  }).join("") + paginationHtml;

  bindPaginationButtons();

  $$('[data-restore-key]').forEach(button => {
    button.addEventListener("click", () => restoreOne(button.dataset.restoreKey));
  });
}

function buildPaginationControls(totalCount, page, totalPages) {
  if (totalPages <= 1) return "";
  const start = (page - 1) * EDITOR_PAGE_SIZE + 1;
  const end = Math.min(page * EDITOR_PAGE_SIZE, totalCount);
  return `
    <div class="editor-pagination" role="navigation" aria-label="問題一覧のページ送り">
      <button class="ghost-button" type="button" data-editor-page="prev" ${page <= 1 ? "disabled" : ""}>前の50題</button>
      <span class="editor-page-status">${escapeHtml(String(start))}〜${escapeHtml(String(end))} / ${escapeHtml(String(totalCount))}題（${escapeHtml(String(page))}/${escapeHtml(String(totalPages))}ページ）</span>
      <button class="ghost-button" type="button" data-editor-page="next" ${page >= totalPages ? "disabled" : ""}>次の50題</button>
    </div>`;
}

function bindPaginationButtons() {
  $$('[data-editor-page]').forEach(button => {
    button.addEventListener('click', () => {
      const direction = button.dataset.editorPage;
      const totalPages = Math.max(1, Math.ceil(totalFilteredRows.length / EDITOR_PAGE_SIZE));
      if (direction === 'prev' && currentPage > 1) currentPage -= 1;
      if (direction === 'next' && currentPage < totalPages) currentPage += 1;
      renderList();
      const resultPanel = $('#editorQuestionList');
      if (resultPanel) resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

function openAllQuestionCards() {
  $$(".editor-question-card").forEach(card => {
    card.open = true;
  });
}

function closeAllQuestionCards() {
  $$(".editor-question-card").forEach(card => {
    card.open = false;
  });
}

function fieldsOf(card){
  const field=k=>card.querySelector(`[data-field="${k}"]`).value.trim();
  return {jp:field("jp"),fullSentence:normalizeEnglish(field("fullSentence")),
    blankSentence:normalizeBlankSentence(field("blankSentence")),blankAnswer:field("blankAnswer").replace(/\s+/g," ")};
}

function saveVisibleEdits() {
  const pending=[],saved=getEditMap();
  for(const card of $$(".editor-question-card")){
    const row=visibleRows.find(r=>r.key===card.dataset.key);
    if(!row)continue;
    const fields=fieldsOf(card);
    const same=record=>Object.keys(fields).every(k=>fields[k]===String(record[k]||"").trim());
    if(!card.classList.contains("changed"))continue;
    if(same(getEditForRowFromMap(row,saved)||row))continue;
    if(!Wanko.consistent(fields)){
      card.open=true;
      card.classList.add("invalid-row");
      card.querySelector(".check-message").textContent="未保存です。答えを空欄に順に入れた文と、完成英文を一致させてください。";
      card.querySelector('[data-field="blankSentence"]').focus();
      card.scrollIntoView({block:"center"});
      $("#editCount").textContent="空欄・答えを確認";
      showMessage("保存を中止しました。空欄は１語につき ___ を１つ入れてください。");
      return false;
    }
    const issue=Wanko.scopeIssue({...row,...fields,teacherEdited:true});
    if(issue&&!same(row)){
      card.open=true;
      card.classList.add("invalid-row");
      card.querySelector(".check-message").textContent="未保存です。"+issue;
      card.querySelector('[data-field="fullSentence"]').focus();
      card.scrollIntoView({block:"center"});
      $("#editCount").textContent="単元と英文を確認";
      showMessage("保存を中止しました。"+issue);
      return false;
    }
    pending.push({row,fields,reset:same(row)});
  }
  for(const {row,fields,reset} of pending){
    if(reset){removeEditsForRow(row);continue;}
    upsertEditForRow(row,{
      key:row.key,originalKey:row.key,matchKeys:[row.key],grade:row.grade,unit:row.unit,
      level:row.levelScope,levelScope:row.levelScope,...fields,choices:uniqueTokens(fields.blankAnswer),
      originalJp:row.jp,originalFullSentence:row.fullSentence,originalBlankSentence:row.blankSentence,
      originalBlankAnswer:row.blankAnswer,updatedAt:new Date().toISOString(),teacherEdited:true,teacherBlankEdited:true
    });
  }
  if(pending.length)savePackage(pending.length+"件の編集をこの端末に保存しました。");
  else showMessage("変更はありません。");
  renderList();
  return true;
}

function resetVisibleEdits() {
  if (!visibleRows.length) return;
  if (!confirm("表示中の単元について、編集済みの日本語文・英文・穴埋めを元に戻しますか。")) return;
  let removed = 0;
  visibleRows.forEach(row => {
    removed += removeEditsForRow(row);
  });
  savePackage(removed ? `${removed}件の編集を元に戻しました。` : "元に戻す編集はありませんでした。");
  renderList();
}

function restoreOne(key) {
  const row = visibleRows.find(item => item.key === key) || getEditorQuestionRows().find(item => item.key === key);
  if (row) {
    const removed = removeEditsForRow(row);
    savePackage(removed ? "この問題を元に戻しました。" : "この問題に保存済みの編集はありませんでした。");
  } else {
    teacherPackage.editedQuestions = (teacherPackage.editedQuestions || []).filter(item => item.key !== key && item.originalKey !== key);
    savePackage("この問題を元に戻しました。");
  }
  renderList();
}

function exportPackage() {
  if(!saveVisibleEdits())return;
  const blob = new Blob([JSON.stringify(teacherPackage, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wankosoba_haifuyou_data_v3_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function getLevelLabel(scope) {
  if (Array.isArray(scope)) return scope.map(item => LEVEL_LABELS[item] || item).join("・");
  if (!scope || scope === "all") return "すべて";
  return String(scope).split(/[ ,/|]+/).map(item => LEVEL_LABELS[item] || item).join("・");
}

function normalizeEnglish(value) {
  const trimmed = String(value || "").replace(/。/g, "").replace(/\s+/g, " ").trim();
  if (!trimmed) return "";
  return /[.?!]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function normalizeBlankSentence(value) {
  const trimmed = String(value || "").replace(/。/g, "").replace(/\s+/g, " ").trim();
  if (!trimmed) return "";
  return /[.?!]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function normalizeBlankComparable(value) {
  return String(value || "").trim().toLowerCase().replace(/[.?!。！？]/g, "").replace(/\s+/g, " ");
}

function uniqueTokens(value) {
  return [...new Set(String(value || "").replace(/[.?!]/g, "").split(/\s+/).map(x => x.trim()).filter(Boolean))];
}

function sanitizeJapanese(value) {
  return String(value || "")
    .replace(/音楽を好きます/g, "音楽を聴きます")
    .replace(/音楽を好きません/g, "音楽を聴きません")
    .replace(/音楽を好きる/g, "音楽を聴く")
    .trim();
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase().replace(/[.?!。！？]/g, "").replace(/\s+/g, " ");
}

function showMessage(message) {
  $("#editorMessage").textContent = message;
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
  const text = String(value || "");
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) - hash) + text.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

document.addEventListener("DOMContentLoaded", init);
