"use strict";

const STORAGE_KEY = "wankoSobaGrammarProgress:v5";
const TEACHER_PACKAGE_KEY = "wankoSobaTeacherPackage:v1";
const TEACHER_CLOUD_ENDPOINT = "/api/teacher-package";

const MODES = {
  erande: {
    label: "えらんで一杯",
    short: "選択式",
    description: "選択肢から正しい文法パーツを選ぶ"
  },
  narabete: {
    label: "ならべて一杯",
    short: "並べ替え",
    description: "単語カードをタップした順に並べる"
  },
  umete: {
    label: "うめて一杯",
    short: "穴埋め",
    description: "空欄に自分で答えを入力する"
  },
  kakikiri: {
    label: "書ききり一杯",
    short: "全文入力",
    description: "過去に解いた文を全文で書く"
  }
};

const LEVELS = {
  small: {
    label: "小盛り",
    description: "英検5〜4級程度｜身近な生活",
    order: 1
  },
  medium: {
    label: "中盛り",
    description: "英検3級程度｜学校・旅行",
    order: 2
  },
  large: {
    label: "大盛り",
    description: "英検準2級程度｜仕事・地域",
    order: 3
  },
  extra: {
    label: "特盛り",
    description: "高校文法まで｜英検2級目安",
    order: 4
  }
};

const GRADES = [
  { value: 1, label: "1名様", sub: "中1レベル" },
  { value: 2, label: "2名様", sub: "中2レベル" },
  { value: 3, label: "3名様", sub: "中3レベル" }
];

const CUP_OPTIONS = [10, 15, 20, 25, 30];
const TIME_OPTIONS = [5, 10, 15, 20, 25, 30];
const TEACHER_UNIT_NAME = "先生からの一杯";
const TEACHER_UNIT_PREFIX = "teacher-unit::";
const IS_TEACHER_PREVIEW = new URLSearchParams(location.search).has("teacherPreview") || location.hash.includes("teacherPreview");
const REVIEW_STYLE_UNITS = new Set(["be動詞のまとめ", "一般動詞の文のまとめ"]);
const USED_JAPANESE_HISTORY_LIMIT = 10000;

const GRAMMAR_UNITS = Wanko.units;

// 本文と例題はお品書きを初めて開く時に展開する。
const initialMenus={},MENU_EXPLANATIONS={};
let activeMenus={},bookRequest;
const school=globalThis.Campus||{code:"",shared:TEACHER_PACKAGE_KEY};
let campusName="";
const state = {
  selectedGrade: 1,
  selectedMode: "erande",
  selectedLevel: "small",
  selectedCups: 10,
  selectedTime: 15,
  selectedUnits: new Set(),
  questions: [],
  currentIndex: 0,
  correctCount: 0,
  streak: 0,
  maxStreak: 0,
  wrongQuestions: [],
  selectedWords: [],
  currentWordPool: [],
  answered: false,
  timerId: null,
  remainingSeconds: 15,
  questionStartTime: 0,
  reviewMode: false,
  pendingResult: null
};

let lastSaved=null;
let progress = loadProgress();

const menuBookState = {
  units: [],
  index: 0,
  secret: false,
  title: "お品書き"
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function loadProgress() {
  const defaultProgress = {
    history: [],
    solvedBank: [],
    wrongBank: [],
    teacherBank: [],
    editedQuestions: [],
    blankClearCount: 0,
    fullClearCount: 0,
    exUnlocked: false,
    bestStreak: 0,
    titles: ["見習いそば客"],
    unitStats: {},
    modeClears: {},
    preGeneratedBank: [],
    preGeneratedBankVersion: null,
    usedJapaneseSentences: []
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    lastSaved=raw;
    if (!raw) return defaultProgress;
    return cleanupProgress({ ...defaultProgress, ...JSON.parse(raw) });
  } catch (error) {
    console.warn("進捗データの読み込みに失敗しました。", error);
    return defaultProgress;
  }
}


function cleanupProgress(data) {
  const isNaturalStoredQuestion = (q) => q && q.fullSentence && q.jp && !/好きます|好きません|好きる/.test(q.jp);
  data.history = Array.isArray(data.history) ? data.history : [];
  data.solvedBank = Array.isArray(data.solvedBank) ? data.solvedBank.filter(isNaturalStoredQuestion) : [];
  data.wrongBank = Array.isArray(data.wrongBank) ? data.wrongBank.filter(isNaturalStoredQuestion) : [];
  data.teacherBank = Array.isArray(data.teacherBank) ? data.teacherBank.map(normalizeTeacherQuestion).filter(Boolean) : [];
  data.editedQuestions = Array.isArray(data.editedQuestions) ? data.editedQuestions.map(normalizeEditedQuestion).filter(Boolean) : [];
  data.titles = Array.isArray(data.titles) && data.titles.length ? data.titles : ["見習いそば客"];
  data.unitStats = data.unitStats || {};
  data.modeClears = data.modeClears || {};
  data.preGeneratedBank = []; // 旧版の一時候補は再作成できる。編集は別に保持する。
  data.textIds=Array.isArray(data.textIds)?data.textIds:[];
  if(data.indexedHistory && !data.usedJapaneseSentences?.length)return data;
  const storedJapaneseKeys = Array.isArray(data.usedJapaneseSentences) ? data.usedJapaneseSentences : [];
  const answeredJapaneseKeys = data.history.map(item => normalizeJapaneseKey(item?.jp || item?.japanese || "")).filter(Boolean);
  data.usedJapaneseSentences = unique([
    ...storedJapaneseKeys.map(item => normalizeJapaneseKey(item)).filter(Boolean),
    ...answeredJapaneseKeys
  ]).slice(-USED_JAPANESE_HISTORY_LIMIT);
  return data;
}

function saveProgress() {
  if(IS_TEACHER_PREVIEW)return;
  try {
    const raw=JSON.stringify(progress);
    localStorage.setItem(STORAGE_KEY,raw);lastSaved=raw;
  }
  catch {showToastInHint("進捗を保存できませんでした。ブラウザの空き容量を確認してください。");}
}

function init() {
  school.mount(false);
  if(school.invalid)$("#campusStatus").textContent="一覧から校舎名を選び直してください。";
  $("#reloadCampus")?.addEventListener("click",()=>{syncTeacherPackage();syncTeacherPackageFromCloud();renderSetup();});
  syncTeacherPackage();
  // 選択した単元の対訳と文型を必要なときに展開する。
  if(location.protocol!=="file:")syncTeacherPackageFromCloud();
  window.addEventListener("storage", event=>{
    if(event.key===TEACHER_PACKAGE_KEY||event.key===school.key){ syncTeacherPackage(); renderSetup(); }
  });
  resetSelectedUnitsForGrade();
  renderSetup();
  bindEvents();
  if(window.finishStartup)window.finishStartup();
}

function bindEvents() {
  $("#orderDetails").addEventListener("toggle",e=>{
    if(e.target.open&&!$("#gradeButtons").childElementCount)renderSettings();
  });
  $("#readMenu").onclick=openMenu;
  $("#readSecret").onclick=openSecretMenu;
  $("#openExam").onclick=()=>Completion.open();
  $("#startBtn")?.addEventListener("click", startGame);
  $("#quickStartBtn")?.addEventListener("click", startGame);
  $("#openSettingsBtn")?.addEventListener("click", openOrderSettings);
  $("#openSettingsInlineBtn")?.addEventListener("click", openOrderSettings);
  $("#quitBtn").addEventListener("click", () => {
    if(Completion.active&&!confirm("今の完食チャレンジを終了しますか。途中の解答は保存されません。"))return;
    stopTimer();Completion.restore();showScreen("setupScreen");
  });
  $("#retryBtn").addEventListener("click", () => {
    showScreen("setupScreen");
  });
  $("#openMenuBtn").addEventListener("click", openMenu);
  $("#openSecretMenuBtn").addEventListener("click", openSecretMenu);
  $("#openStatsBtn").addEventListener("click", openStats);
  $("#statsFromResultBtn").addEventListener("click", openStats);
  $("#showResultBtn")?.addEventListener("click", () => {
    const pending = state.pendingResult || { cleared: false, newlyUnlockedEx: false };
    showScreen("resultScreen");
    renderResult(pending.cleared, pending.newlyUnlockedEx);
  });
  $("#closeModalBtn").addEventListener("click", () => $("#modal").close());
  $("#modal").addEventListener("click", (event) => {
    if (event.target.id === "modal") $("#modal").close();
  });
}

function openOrderSettings() {
  const details = $("#orderDetails");
  if (details) {
    if(!details.open||!$("#gradeButtons").childElementCount)renderSettings();
    details.open = true;
    details.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function getOrderSummaryText() {
  const grade = GRADES.find(item => item.value === state.selectedGrade)?.label || `中${state.selectedGrade}`;
  const mode = MODES[state.selectedMode]?.label || "えらんで一杯";
  const level = LEVELS[state.selectedLevel]?.label || "小盛り";
  const unitCount = state.selectedUnits?.size || 0;
  return `${grade}・${mode}・${level}・${state.selectedCups}杯・1問${state.selectedTime}秒・${unitCount}単元`;
}

function renderSetup() {
  Completion.card();
  if($("#orderDetails").open)renderSettings();
  renderTeacherSlot();
  renderExNotice();
  updateStartHint();
}
function renderSettings(){
  renderGradeButtons();
  renderModeButtons();
  renderLevelButtons();
  renderCupButtons();
  renderTimeButtons();
  renderUnitGroups();
}

function renderGradeButtons() {
  const container = $("#gradeButtons");
  container.innerHTML = GRADES.map(grade => `
    <button class="option-card ${state.selectedGrade === grade.value ? "selected" : ""}" data-grade="${grade.value}" type="button">
      <strong>${grade.label}</strong>
      <span>${grade.sub}</span>
    </button>
  `).join("");

  container.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      state.selectedGrade = Number(button.dataset.grade);
      resetSelectedUnitsForGrade();
      renderSetup();
    });
  });
}

function renderModeButtons() {
  const container = $("#modeButtons");
  container.innerHTML = Object.entries(MODES).map(([key, mode]) => `
    <button class="option-card ${state.selectedMode === key ? "selected" : ""}" data-mode="${key}" type="button">
      <strong>${mode.label}</strong>
      <span>${mode.description}</span>
    </button>
  `).join("");

  container.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      state.selectedMode = button.dataset.mode;
      renderModeButtons();
      updateStartHint();
    });
  });
}

function isExAvailable() {
  return IS_TEACHER_PREVIEW || !!progress.exUnlocked;
}

function hasSecretMenu(unit) {
  const data = MENU_EXPLANATIONS[unit];
  return !!Wanko.lesson(unit)&&data?.secretEnabled!==false;
}

function getSecretMenuUnits(units) {
  return normalizeMenuUnits(units).filter(hasSecretMenu);
}


function renderLevelButtons() {
  const container = $("#levelButtons");
  container.innerHTML = Object.entries(LEVELS).map(([key, level]) => {
    const locked = key === "extra" && !isExAvailable();
    const sub = locked ? "英検2級程度｜EX開放後" : level.description;
    return `
      <button class="option-card ${state.selectedLevel === key ? "selected" : ""} ${locked ? "locked" : ""}" data-level="${key}" type="button" ${locked ? "aria-disabled='true'" : ""}>
        <strong>${locked ? "🔒 " : ""}${level.label}</strong>
        <span>${sub}</span>
      </button>
    `;
  }).join("");

  container.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      const level = button.dataset.level;
      if (level === "extra" && !isExAvailable()) {
        showToastInHint("特盛りはEX開放後に選べます。");
        return;
      }
      state.selectedLevel = level;
      renderLevelButtons(); updateStartHint();
    });
  });
}

function renderCupButtons() {
  const container = $("#cupButtons");
  container.innerHTML = CUP_OPTIONS.map(cups => `
    <button class="option-card ${state.selectedCups === cups ? "selected" : ""}" data-cups="${cups}" type="button">
      <strong>${cups}杯</strong>
      <span>${cups}問チャレンジ</span>
    </button>
  `).join("");

  container.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      state.selectedCups = Number(button.dataset.cups);
      renderCupButtons();
      updateStartHint();
    });
  });
}

function renderTimeButtons() {
  const container = $("#timeButtons");
  if (!container) return;
  container.innerHTML = TIME_OPTIONS.map(seconds => `
    <button class="option-card ${state.selectedTime === seconds ? "selected" : ""}" data-time="${seconds}" type="button">
      <strong>${seconds}秒</strong>
      <span>1問${seconds}秒</span>
    </button>
  `).join("");

  container.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      state.selectedTime = Number(button.dataset.time);
      renderTimeButtons();
      updateStartHint();
    });
  });
}

function resetSelectedUnitsForGrade() {
  state.selectedUnits = new Set(GRAMMAR_UNITS[state.selectedGrade]);
}

function renderUnitGroups() {
  const container = $("#unitGroups");
  const gradeGroups = Object.entries(GRAMMAR_UNITS).map(([grade, units]) => `
    <div class="unit-group">
      <div class="unit-group-head">
        <h3>中${grade}単元表</h3>
        <div class="unit-actions">
          <button class="mini-button" type="button" data-select-grade="${grade}">全部選ぶ</button>
          <button class="mini-button mini-button-light" type="button" data-clear-grade="${grade}">全部外す</button>
        </div>
      </div>
      <div class="unit-list">
        ${units.map(unit => `
          <label class="unit-check ${REVIEW_STYLE_UNITS.has(unit) ? "unit-check-review" : ""}">
            <input type="checkbox" data-unit="${escapeHtml(unit)}" ${state.selectedUnits.has(unit) ? "checked" : ""}>
            <span>${unit}</span>
          </label>
        `).join("")}
      </div>
    </div>
  `).join("");

  const teacherGroups = buildTeacherUnitSummary();
  const teacherGroup = teacherGroups.length ? `
    <div class="unit-group teacher-unit-group">
      <div class="unit-group-head">
        <div>
          <h3>先生の仕込み棚</h3>
          <p class="shelf-note">教師用で反映された追加問題だけを選べます。</p>
        </div>
        <div class="unit-actions">
          <button class="mini-button" type="button" data-select-teacher="all">全部選ぶ</button>
          <button class="mini-button mini-button-light" type="button" data-clear-teacher="all">全部外す</button>
        </div>
      </div>
      <div class="unit-list">
        ${teacherGroups.map(group => {
          const key = teacherSelectionKey(group.unit);
          return `
          <label class="unit-check teacher-unit-check">
            <input type="checkbox" data-unit="${escapeHtml(key)}" ${state.selectedUnits.has(key) ? "checked" : ""}>
            <span>${escapeHtml(group.unit)}<small>${group.count}杯</small></span>
          </label>`;
        }).join("")}
      </div>
    </div>
  ` : "";

  container.innerHTML = gradeGroups + teacherGroup;

  container.querySelectorAll("input[type='checkbox']").forEach(input => {
    input.addEventListener("change", () => {
      const unit = input.dataset.unit;
      if (input.checked) state.selectedUnits.add(unit);
      else state.selectedUnits.delete(unit);
      updateStartHint();
      renderTeacherSlot();
    });
  });

  container.querySelectorAll("[data-select-grade]").forEach(button => {
    button.addEventListener("click", () => {
      const grade = button.dataset.selectGrade;
      (GRAMMAR_UNITS[grade] || []).forEach(unit => state.selectedUnits.add(unit));
      renderUnitGroups();
      renderTeacherSlot();
      updateStartHint();
    });
  });

  container.querySelectorAll("[data-clear-grade]").forEach(button => {
    button.addEventListener("click", () => {
      const grade = button.dataset.clearGrade;
      (GRAMMAR_UNITS[grade] || []).forEach(unit => state.selectedUnits.delete(unit));
      renderUnitGroups();
      renderTeacherSlot();
      updateStartHint();
    });
  });

  container.querySelector("[data-select-teacher]")?.addEventListener("click", () => {
    buildTeacherUnitSummary().forEach(group => state.selectedUnits.add(teacherSelectionKey(group.unit)));
    renderUnitGroups();
    renderTeacherSlot();
    updateStartHint();
  });

  container.querySelector("[data-clear-teacher]")?.addEventListener("click", () => {
    buildTeacherUnitSummary().forEach(group => state.selectedUnits.delete(teacherSelectionKey(group.unit)));
    renderUnitGroups();
    renderTeacherSlot();
    updateStartHint();
  });
}

function buildTeacherUnitSummary() {
  const map = new Map();
  (progress.teacherBank || []).forEach(q => {
    const unit = q.unit || TEACHER_UNIT_NAME;
    const current = map.get(unit) || { unit, grade: q.grade || findGradeByUnit(unit) || state.selectedGrade, count: 0 };
    current.count += 1;
    current.grade = Math.min(current.grade || 99, q.grade || current.grade || 99);
    map.set(unit, current);
  });
  return [...map.values()].sort((a, b) => (a.grade - b.grade) || a.unit.localeCompare(b.unit, "ja"));
}

function renderTeacherSlot() {
  const slot = $("#teacherStudentSlot");
  if (!slot) return;
  const count = progress.teacherBank?.length || 0;
  const groups = buildTeacherUnitSummary();

  if (!count) {
    slot.innerHTML = `
      <div class="teacher-empty">
        <strong>まだ先生メニューは届いていません。</strong>
      </div>
    `;
  } else {
    const selectedCount = groups.filter(group => state.selectedUnits.has(teacherSelectionKey(group.unit))).length;
    const newest = progress.teacherBank[count-1];
    slot.innerHTML = `
      <div class="teacher-filled">
        <strong>${count}杯 仕込み済み</strong>
        <p>配布された問題は何度でも挑戦できます。全文入力を選んでいる場合は穴埋めになります。</p>
        <p class="muted">最新：${escapeHtml(newest?.unit || "追加問題")} / ${escapeHtml(newest?.jp || "")}</p>
      </div>
      <div class="teacher-actions">
        <button class="primary-button" id="playTeacherOnly" type="button">先生の問題だけ解く</button>
        <button class="ghost-button" id="selectTeacherUnitBtn" type="button">先生メニューをまとめて選ぶ</button>
        <span class="teacher-selected-pill">${selectedCount}棚 選択中</span>
      </div>
    `;
  }

  $("#playTeacherOnly")?.addEventListener("click",()=>{
    const rows=shuffle(progress.teacherBank.filter(q=>q.level!=="extra"||(state.selectedLevel==="extra"&&isExAvailable())));
    if(!rows.length){$("#campusStatus").textContent="この配布先の問題は、特盛りを開放して選ぶと解けます。";return;}
    const unique=[],en=new Set(),jp=new Set();
    for(const q of rows){
      if(en.has(normalize(q.fullSentence))||jp.has(normalizeJapaneseKey(q.jp)))continue;
      en.add(normalize(q.fullSentence));jp.add(normalizeJapaneseKey(q.jp));unique.push(q);
    }
    resetGameState();state.reviewMode=false;
    if(state.selectedMode==="kakikiri")state.selectedMode="umete";
    state.questions=unique.slice(0,state.selectedCups);
    showScreen("gameScreen");renderQuestion();
  });
  $("#selectTeacherUnitBtn")?.addEventListener("click", () => {
    buildTeacherUnitSummary().forEach(group => state.selectedUnits.add(teacherSelectionKey(group.unit)));
    renderUnitGroups();
    renderTeacherSlot();
    updateStartHint();
  });
}

function normalizeTeacherQuestion(item, index = 0) {
  if (!item || typeof item !== "object") return null;
  const jp = sanitizeJapanese(item.jp || item.japanese || "").trim();
  const fullSentence = ensurePunctuation(item.fullSentence || item.en || item.english || "");
  const blankAnswer = item.blankAnswer || item.answer || "";
  const rawBlankSentence = item.blankSentence || item.blank || "";
  const blankSentence = expandBlankSlotsForAnswer(rawBlankSentence, blankAnswer);
  if (!jp || !fullSentence || !blankSentence || !blankAnswer) return null;
  const grade = Number(item.grade || state.selectedGrade || 1);
  const level = item.level && LEVELS[item.level] ? item.level : "medium";
  return {
    id: item.id || `teacher-${hashCode(`${jp}|${fullSentence}|${index}`)}`,
    jp,
    fullSentence,
    blankSentence,
    blankAnswer,
    choices: Array.isArray(item.choices) ? item.choices : tokenize(blankAnswer),
    unit: item.unit || TEACHER_UNIT_NAME,
    grade: Math.min(3, Math.max(1, grade)),
    level,
    explanation: item.explanation || "先生が追加した問題です。文の形と空欄の前後を確認しましょう。",
    teacherMade: true
  };
}


function normalizeEditedQuestion(item) {
  if (!item || typeof item !== "object") return null;
  const key = String(item.key || "").trim();
  const jp = String(item.jp || "").trim();
  const fullSentence = ensurePunctuation(String(item.fullSentence || "").replace(/。/g, "").replace(/\s+/g, " ").trim());
  if (!key || !jp || !fullSentence) return null;
  const levelScope = item.levelScope || item.level || null;
  const rawBlankSentence = String(item.blankSentence || "").replace(/。/g, "").replace(/\s+/g, " ").trim();
  const rawBlankAnswer = String(item.blankAnswer || "").replace(/。/g, "").replace(/\s+/g, " ").trim();
  const blankSentence = rawBlankSentence && rawBlankAnswer ? expandBlankSlotsForAnswer(ensurePunctuation(rawBlankSentence), rawBlankAnswer) : "";
  const blankAnswer = rawBlankSentence && rawBlankAnswer ? rawBlankAnswer : "";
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
    updatedAt: item.updatedAt || null,
    teacherEdited: true,
    teacherBlankEdited: Boolean(blankSentence && blankAnswer)
  };
}

function applyEditedQuestionOverride(q) {
  if(!q || q.teacherMade) return q;
  const key=q.key || q.sourceKey || q.id;
  const edit=progress.editedQuestions.find(e=>e.key===key);
  if(!edit) return q;
  const result={...q,jp:edit.jp,fullSentence:edit.fullSentence,teacherEdited:true};
  if(edit.blankAnswer && edit.blankSentence){
    result.blankAnswer=edit.blankAnswer;
    result.blankSentence=edit.blankSentence;
  }
  if(!Wanko.consistent(result)||Wanko.scopeIssue(result))return q;
  if(q.fullSentence!==result.fullSentence || q.blankAnswer!==result.blankAnswer || q.blankSentence!==result.blankSentence){
    result.hint="";
    result.choices=edit.choices || [];
    result.alternatives=[];result.acceptedOnly=[];
    result.explanation="日本語と照らし合わせて、完成した英文の語順と空欄の形を確認しましょう。";
  }
  return result;
}

function installBank(data){
  campusName=String(data?.campusName||"");
  progress.teacherBank=(data?.questions||[]).map(normalizeTeacherQuestion).filter(q=>q&&!Wanko.scopeIssue(q)&&Wanko.consistent(q)).map(q=>({...q,campus:school.code}));
  const keys=new Set(progress.teacherBank.map(q=>teacherSelectionKey(q.unit)));
  for(const u of state.selectedUnits)if(isTeacherUnitSelection(u)&&!keys.has(u))state.selectedUnits.delete(u);
  if(!school.invalid)$("#campusTitle").textContent="配布先　"+school.label();
}
let previousCommon,previousSchool;
function syncTeacherPackage(){
  try{
    const a=localStorage.getItem(TEACHER_PACKAGE_KEY);
    const b=school.code?localStorage.getItem(school.key):null;
    if(a===previousCommon&&b===previousSchool)return false;
    if(a!==previousCommon){
      const common=a?JSON.parse(a):null;
      if(common)applyTeacherPackage(common);
      if(!school.code)installBank(common||{questions:progress.teacherBank.filter(q=>!q.campus)});
    }
    if(school.code&&b!==previousSchool){
      const local=b?JSON.parse(b):null;
      installBank(!school.invalid&&local?.campus===school.code?local:null);
    }
    previousCommon=a;previousSchool=b;
    if(location.protocol==="file:"&&!school.invalid)$("#campusStatus").textContent="このブラウザ内のデータを表示しています。";
  }catch(e){progress.teacherBank=[];console.warn(e);}
  return true;
}
async function syncTeacherPackageFromCloud(){
  if(location.protocol==="file:")return;
  async function pull(branch){
    const query=branch?school.current():TEACHER_CLOUD_ENDPOINT+"?t="+Date.now();
    const key=branch?school.key:TEACHER_PACKAGE_KEY,pending=branch?school.pending:"wanko:unsent";
    let data;
    if(branch)data=await school.getPackage();
    else{
      const r=await fetch(query,{cache:"no-store"});
      if(!r.ok)throw Error("読込失敗");
      const payload=await r.json();data=payload.package||payload;
      if(data.campus||!Array.isArray(data.questions))throw Error("配布先が不一致");
    }
    if(localStorage.getItem(pending))return false;
    const raw=localStorage.getItem(key),serialized=JSON.stringify(data);
    if(serialized===raw)return true;
    const local=JSON.parse(raw||"null");
    if(local?.updatedAt&&(!data.updatedAt||Date.parse(local.updatedAt)>Date.parse(data.updatedAt)))return false;
    localStorage.setItem(key,serialized);return true;
  }
  const jobs=[pull(false)];
  if(school.code&&!school.invalid)jobs.push(pull(true));
  const results=await Promise.allSettled(jobs);
  if(syncTeacherPackage()){
    renderTeacherSlot();
    if($("#orderDetails").open)renderUnitGroups();
    updateStartHint();
  }
  if(!school.invalid)$("#campusStatus").textContent=results.some(r=>r.status==="rejected"||!r.value)?
   "共有先に未反映の内容があるか、通信できません。端末の保存分も使っています。":
   (school.code&&!progress.teacherBank.length?"まだ問題がありません。校舎名をご確認ください。":"共有先の問題を読み込みました。");
}

function applyTeacherPackage(packageData, options = {}) {
  if (!packageData || typeof packageData !== "object") return false;
  let changed = false;

  if (packageData.menuOverrides && typeof packageData.menuOverrides === "object") {
    applyMenuOverrides(packageData.menuOverrides);
    changed = true;
  }

  if (Array.isArray(packageData.editedQuestions)) {
    progress.editedQuestions = packageData.editedQuestions.map(normalizeEditedQuestion).filter(Boolean);
    changed = true;
  }

  if (packageData.updatedAt) progress.teacherPackageUpdatedAt = packageData.updatedAt;
  if (options.persistProgress && changed) saveProgress();
  return changed;
}

function applyMenuOverrides(menuOverrides) {
  activeMenus=menuOverrides;
  Object.assign(MENU_EXPLANATIONS,initialMenus);
  Object.entries(menuOverrides).forEach(([unit, override]) => {
    if (!Object.values(GRAMMAR_UNITS).flat().includes(unit) || !override || typeof override !== "object") return;
    const current = MENU_EXPLANATIONS[unit] || { normal: "", examples: [], secret: "" };
    const next = { ...current };
    if (typeof override.normal === "string") next.normal = override.normal.trim();
    if (Array.isArray(override.examples)) next.examples = override.examples.map(String).filter(Boolean);
    if (override.secretEnabled === false) {
      next.secret = "";next.secretEnabled=false;
    } else if (typeof override.secret === "string") {
      next.secret = override.secret.trim();next.secretEnabled=true;
    }
    MENU_EXPLANATIONS[unit] = next;
  });
}

function renderExNotice() {
  const notice = $("#exNotice");
  const neededBlank = Math.max(0, 30 - progress.blankClearCount);
  const neededFull = Math.max(0, 10 - progress.fullClearCount);

  if (IS_TEACHER_PREVIEW) {
    notice.className = "notice-card show teacher-preview-notice";
    notice.innerHTML = "<strong>教師確認モード。</strong> 特盛り・裏お品書きまで確認できます。学習履歴や称号は更新しません。";
    return;
  }

  if (progress.exUnlocked) {
    notice.className = "notice-card show";
    notice.innerHTML = "<strong>EX開放済み。</strong> 特盛り・裏お品書きが使えます。";
    return;
  }

  notice.className = "notice-card show";
  notice.innerHTML = `
    <strong>大盛りの完食チャレンジに合格すると特盛り・裏お品書きが開放されます。</strong><br>または、
    うめて一杯をあと <strong>${neededBlank}</strong> 回、書ききり一杯をあと <strong>${neededFull}</strong> 回クリアすると特盛り・裏お品書きが開放されます。
  `;
}

function updateStartHint() {
  const hint = $("#startHint");
  const quickSummary = $("#quickOrderSummary");
  const startButtons = [$("#startBtn"), $("#quickStartBtn")].filter(Boolean);
  const unitCount = state.selectedUnits.size;
  const summaryText = getOrderSummaryText();
  if (quickSummary) quickSummary.textContent = summaryText;

  if (unitCount && state.selectedMode === "kakikiri" && !progress.solvedBank.some(inSelectedScope)) {
    if (hint) hint.textContent = "選んだ単元に書ききり用の履歴がありません。先にこの単元を別の食べ方で解いてください。";
    startButtons.forEach(button => button.disabled = true);
    return;
  }
  if (unitCount === 0) {
    if (hint) hint.textContent = "単元表から少なくとも1つ単元を選んでください。";
    startButtons.forEach(button => button.disabled = true);
    return;
  }
  startButtons.forEach(button => button.disabled = false);
  if (hint) hint.textContent = "詳しく変えるときは「注文を変える」から設定できます。";
}

function showToastInHint(message) {
  const hint = $("#startHint");
  if (hint) hint.textContent = message;
}

function startGame() {
  syncTeacherPackage();
  state.reviewMode = false;
  resetGameState();

  if (state.selectedMode === "kakikiri") {
    state.questions = getFullWritingQuestions(state.selectedCups);
    if (state.questions.length === 0) {
      showToastInHint("選んだ単元の履歴がありません。この単元を別の食べ方で解いてください。");
      return;
    }
  } else {
    state.questions = createQuestionSet(state.selectedCups, [...state.selectedUnits], state.selectedLevel);
    if (state.questions.length === 0) {
      showToastInHint("この条件で未使用の日本語文がなくなりました。別の単元・難易度を選んでください。");
      return;
    }
  }

  showScreen("gameScreen");
  renderQuestion();
}

function resetGameState() {
  stopTimer();
  state.questions = [];
  state.currentIndex = 0;
  state.correctCount = 0;
  state.streak = 0;
  state.maxStreak = 0;
  state.wrongQuestions = [];
  state.selectedWords = [];
  state.currentWordPool = [];
  state.answered = false;
  state.remainingSeconds = state.selectedTime;
  state.questionStartTime = 0;
  state.pendingResult = null;
}

// 旧版の編集も、単元・難易度・元のIDを固定して引き継ぐ。
function candidatesFor(unit,level,advancedOnly=false) {
  if(isTeacherUnitSelection(unit)||unit===TEACHER_UNIT_NAME){
    const rows=progress.teacherBank.filter(q=>(unit===TEACHER_UNIT_NAME||q.unit===getTeacherUnitName(unit))&&!Wanko.scopeIssue(q));
    const same=rows.filter(q=>q.level===level);
    return shuffle(same.length?same:rows.filter(q=>q.level!=="extra"||level==="extra"));
  }
  const grade=Number(Object.keys(GRAMMAR_UNITS).find(g=>GRAMMAR_UNITS[g].includes(unit)));
  if(!grade)return [];
  const edits=new Map(progress.editedQuestions.filter(e=>e.unit===unit && (!e.levelScope||e.levelScope==="all"||e.levelScope===level)).map(e=>[e.key,e]));
  const catalogue=Wanko.drafts(unit,grade,level,advancedOnly);
  const preferred=[],normal=[];
  if(!edits.size)return mixCandidates(catalogue,level);
  for(const row of catalogue){
    const key=`core::${unit}::${Wanko.checksum(row.marked.replace(/[\[\]]/g,""))}::level::${level}`;
    if(edits.has(key)){
      preferred.push(applyEditedQuestionOverride(Wanko.complete(row)));
      edits.delete(key);
    }else normal.push(row);
  }
  for(const old of edits.values()){
    const q={...old,id:old.key,level,grade,teacherEdited:true,explanation:"完成文の語順と動詞の形を確認しましょう。"};
    q.blankSentence ||= old.originalBlankSentence;
    q.blankAnswer ||= old.originalBlankAnswer;
    if(Wanko.consistent(q)&&!Wanko.scopeIssue(q)) preferred.push(q);
  }
  return (function*(){
    yield* shuffle(preferred);
    yield* mixCandidates(normal,level);
  })();
}
function* mixCandidates(normal,level){
    if(level!=="extra"){yield* Wanko.varied(normal);return;}
    const advanced=Wanko.varied(normal.filter(q=>q.advanced)),basic=Wanko.varied(normal.filter(q=>!q.advanced));
    let turn=0;
    while(true){
      const next=turn++%3!==2?advanced:basic;
      const item=next.next();
      if(item.done){yield* (next===advanced?basic:advanced);return;}
      yield item.value;
    }
}

function generateQuestion(unit,grade,level){
  return candidatesFor(unit,level)[Symbol.iterator]().next().value || null;
}

// 日本語・意訳・完成英文を全単元で照合する。長期履歴は固定長の照合値で保存する。
function textId(s) {
  let a=2166136261,b=5381;
  for(let i=0;i<s.length;i++){
    const x=s.charCodeAt(i);
    a=Math.imul(a^x,16777619);
    b=Math.imul(b,33)^x;
  }
  return (a>>>0).toString(36)+"."+(b>>>0).toString(36);
}
function jpId(s){return textId("j"+normalizeJapaneseKey(s));}
function enId(s){return textId("e"+normalize(s).replace(/[,\s]/g,""));}
function historyKeys(){
  if(IS_TEACHER_PREVIEW)return new Set();
  const ids=new Set(progress.textIds||[]);
  for(const jp of progress.usedJapaneseSentences||[])ids.add(jpId(jp));
  if(progress.indexedHistory){
    for(const id of progress.recentAnswerIds||[])ids.add(id);
    return ids;
  }
  for(const q of [...progress.history,...progress.solvedBank,...progress.wrongBank]){
    if(q.fullSentence)ids.add(enId(q.fullSentence));
    if(q.jp)ids.add(jpId(q.jp));
  }
  return ids;
}
function createQuestionSet(count,units,level){
  const selected=units.length?units:GRAMMAR_UNITS[state.selectedGrade];
  let oldData;
  try{
    const raw=localStorage.getItem(STORAGE_KEY);
    if(raw&&raw!==lastSaved)oldData=JSON.parse(raw);
  }catch{}
  if(!IS_TEACHER_PREVIEW && Array.isArray(oldData?.textIds))progress.textIds=unique([...oldData.textIds,...(progress.textIds||[])]);
  const used=historyKeys(),result=[],topics=new Map(),similar=new Set(),later=[];
  const prev=new Set(IS_TEACHER_PREVIEW?[]:progress.recentTopics||[]);
  // 最初の一巡で出題枠が埋まる場合、残りの単元は展開しない。
  const queues=shuffle(new Set(selected)).map(unit=>(function*(){yield* candidatesFor(unit,level);})());
  // 場面を優先して分散。代名詞や時刻だけ異なる候補は後に回す。
  function accept(q,pass){
    if(!Wanko.canServe(q)||used.has(jpId(q.jp))||used.has(enId(q.fullSentence)))return false;
    const near=q.form+"|"+q.topic;
    if(q.unit==="It is 構文" && !q.advanced && pass<3 && !q.teacherEdited){
      const done=result.filter(x=>x.unit===q.unit&&!x.advanced);
      const expected=Math.round((done.length+1)*.25);
      if((done.filter(x=>x.rewrite).length<expected)!==Boolean(q.rewrite))return null;
    }
    if(q.topic && !q.teacherEdited && pass<3 &&
      ((pass===0 && (topics.has(q.topic)||prev.has(q.topic))) ||
       (pass===1 && topics.has(q.topic)) || similar.has(near)))return null;
    used.add(jpId(q.jp));used.add(enId(q.fullSentence));
    result.push(q);similar.add(near);
    if(q.topic)topics.set(q.topic,1+(topics.get(q.topic)||0));
    return true;
  }
  // 各単元の最初の数候補から、別の題材を探す。枯渇しても使用済み文は戻さない。
  while(queues.length && result.length<count){
    for(let i=queues.length-1;i>=0&&result.length<count;i--){
      const queue=queues[i];
      let picked=false,stash=[];
      while(stash.length<22){
        const {value:q,done}=queue.next();
        if(done){queues.splice(i,1);break;}
        const ok=accept(q,0);
        if(ok){picked=true;break;}
        if(ok===null)stash.push(q);
      }
      for(let pass=1;pass<=2&&!picked;pass++){
        for(const q of stash)if(accept(q,pass)){picked=true;break;}
      }
      later.push(...stash);
    }
  }
  for(const q of later){
    if(result.length>=count)break;
    accept(q,3);
  }
  const ordered=shuffle(result);
  let quota=Math.round(({small:0,medium:.16,large:.3,extra:.4}[level]||0)*ordered.length);
  // 可能な限り異なる文型に意訳を分配する。
  const forms=new Set();
  const choices=quota===0?[]:ordered.map((q,i)=>({i,q,alt:Wanko.paraphrase(q)})).filter(x=>x.alt);
  for(const [index,{i,q,alt}] of [...choices,...choices].entries()){
    if(!quota)break;
    if(index<choices.length && forms.has(q.form))continue;
    if(!alt||used.has(jpId(alt)))continue;
    used.add(jpId(alt));
    forms.add(q.form);
    ordered[i]={...q,jp:alt,baseJp:q.jp,paraphrased:true};
    quota--;
  }
  if(!IS_TEACHER_PREVIEW){
    progress.recentTopics=[...topics.keys()].slice(-10);
    progress.textIds=[...used];
    progress.indexedHistory=true;
    progress.recentAnswerIds=[];
    progress.usedJapaneseSentences=[];
    saveProgress();
  }
  // 近い場面・同じ文型を連続させない。
  const out=[];
  while(ordered.length){
    const last=out[out.length-1];
    const i=last?ordered.findIndex(q=>q.form!==last.form&&q.topic!==last.topic):0;
    out.push(...ordered.splice(i<0?0:i,1));
  }
  return out;
}

// 複数学年の手動選択は尊重する。未選択単元や旧版の範囲外問題には広げない。
function inSelectedScope(q){
  if(!q || !isUnitSelected(q.unit) || !q.fullSentence)return false;
  if(q.level==="extra"&&(state.selectedLevel!=="extra"||!isExAvailable()))return false;
  if(q.teacherMade&&(q.campus||"")!==school.code)return false;
  if(q.teacherMade && !state.selectedUnits.has(teacherSelectionKey(q.unit)))return false;
  if(q.teacherMade===false && !state.selectedUnits.has(q.unit))return false;
  return !Wanko.scopeIssue(q);
}
function scopedHistory(bank){
  return (bank||[]).filter(inSelectedScope).map(q=>{
    const row=applyEditedQuestionOverride(q);
    if(row.unit!=="疑問詞を使った疑問文"||!row.alternatives?.length)return row;
    return {...row,acceptedOnly:[...(row.acceptedOnly||[]),...row.alternatives],alternatives:[]};
  });
}
function getFullWritingQuestions(count) {
  const bank=scopedHistory(progress.solvedBank);
  const same=bank.filter(q=>q.level===state.selectedLevel);
  const pool=same.length?same:bank;
  return shuffle(pool).slice(0,count).map(edited=>{
    return {
      ...edited,
      id: `full-${edited.id || hashCode(edited.fullSentence)}-${Date.now()}-${Math.random()}`,
      modeSource: edited.modeSource || "past"
    };
  });
}

function renderQuestion() {
  if(Completion.active)state.selectedMode=state.questions[state.currentIndex].testMode;
  if(window.scrollY>0)window.scrollTo({top:0,behavior:"instant"});
  const question = state.questions[state.currentIndex];
  state.selectedWords = [];
  state.answered = false;
  state.currentWordPool = [];

  $("#feedback").className = "feedback-card hidden";
  $("#feedback").innerHTML = "";
  $("#answerArea").innerHTML = "";
  $("#controlArea").innerHTML = "";

  const progressNow = state.currentIndex + 1;
  $("#progressText").textContent = `${progressNow} / ${state.questions.length}杯`;
  $("#progressBar").style.width = `${(state.currentIndex / state.questions.length) * 100}%`;
  $("#remainingCups").textContent = Math.max(0, state.questions.length - state.currentIndex);
  $("#streakText").textContent = `${state.streak}連杯`;
  $("#questionMeta").textContent = `中${question.grade}｜${question.unit}｜${LEVELS[question.level]?.label || "小盛り"}｜${MODES[state.selectedMode].label}`;
  $("#jpQuestion").textContent = question.jp;
  const tip=$("#grammarHint");
  let text=question.hint||"";
  if(["erande","narabete"].includes(state.selectedMode) && !question.rewrite)text=text.replace(/^動詞の原形　[a-z]+/i,"").replace(/^(単数形|名詞|原級)　.+$/,"");
  tip.hidden=!text;
  tip.textContent=text;
  if(question.advanced)$("#questionMeta").textContent+="｜高校文法";
  else if(question.band)$("#questionMeta").textContent+="｜語彙 "+question.band+"程度";

  renderBowls();
  if(Completion.active){
    stopTimer();
    $("#questionMeta").textContent="完食チャレンジ　中"+question.grade+"・"+LEVELS[question.level].label+"｜"+MODES[state.selectedMode].label;
    $("#timerText").textContent="時間制限なし";$("#timerText").classList.remove("danger");
    $("#streakText").textContent="修了テスト";
  }else startQuestionTimer();

  if (state.selectedMode === "kakikiri") {
    $("#englishPrompt").className = "english-prompt blankless";
    $("#englishPrompt").textContent = "日本語を見て、英文をすべて打ち込んでください。";
    renderTextInput("full");
    return;
  }

  if (state.selectedMode === "umete") {
    $("#englishPrompt").className = "english-prompt";
    $("#englishPrompt").textContent = question.blankSentence;
    renderTextInput("blank");
    return;
  }

  if (state.selectedMode === "erande") {
    $("#englishPrompt").className = "english-prompt";
    $("#englishPrompt").textContent = question.blankSentence;
    renderChoiceMode(question);
    return;
  }

  if (state.selectedMode === "narabete") {
    $("#englishPrompt").className = "english-prompt blankless";
    $("#englishPrompt").textContent = "単語カードを正しい順にタップしてください。";
    renderSortMode(question);
  }
}

function renderTextInput(type) {
  const placeholder = type === "full" ? "例：I like reading books." : "空欄に入る語句を入力";
  $("#answerArea").innerHTML = `<input id="textAnswer" class="text-answer" type="text" autocomplete="off" placeholder="${placeholder}">`;
  $("#controlArea").innerHTML = `<button class="primary-button" id="checkBtn" type="button">答える</button>`;
  $("#checkBtn").addEventListener("click", checkCurrentAnswer);
  $("#textAnswer").addEventListener("keydown", event => {
    if (event.key === "Enter") checkCurrentAnswer();
  });
  setTimeout(() => $("#textAnswer")?.focus(), 40);
}

function renderChoiceMode(question) {
  const answerTokens = tokenize(question.blankAnswer);
  const choices = buildChoices(question, answerTokens);
  state.currentWordPool = choices.map((word, index) => ({ id: `c-${index}`, word, used: false }));

  $("#answerArea").innerHTML = `
    <div class="selected-line" id="selectedLine"><span class="muted">選んだ語句がここに入ります</span></div>
    <div class="word-grid" id="wordGrid"></div>
  `;
  $("#controlArea").innerHTML = `
    <button class="ghost-button" id="undoBtn" type="button">取り消す</button>
    <button class="ghost-button" id="clearBtn" type="button">全部戻す</button>
    <button class="primary-button" id="checkBtn" type="button">答える</button>
  `;

  renderWordGrid();
  bindWordControls();
}

function renderSortMode(question) {
  const words = tokenize(question.fullSentence.replace(/[.?!]/g, ""));
  const distractors = state.selectedLevel === "small" ? [] : getSortDistractors(question);
  state.currentWordPool = shuffle([...words, ...distractors]).map((word, index) => ({ id: `w-${index}`, word, used: false }));

  $("#answerArea").innerHTML = `
    <div class="selected-line" id="selectedLine"><span class="muted">タップした順に英文が並びます</span></div>
    <div class="word-grid" id="wordGrid"></div>
  `;
  $("#controlArea").innerHTML = `
    <button class="ghost-button" id="undoBtn" type="button">取り消す</button>
    <button class="ghost-button" id="clearBtn" type="button">全部戻す</button>
    <button class="primary-button" id="checkBtn" type="button">答える</button>
  `;

  renderWordGrid();
  bindWordControls();
}

function renderWordGrid() {
  const grid = $("#wordGrid");
  grid.innerHTML = state.currentWordPool.map(item => `
    <button class="word-card ${item.used ? "used" : ""}" data-id="${item.id}" type="button">${escapeHtml(item.word)}</button>
  `).join("");

  grid.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => selectWord(button.dataset.id));
  });

  renderSelectedLine();
}

function renderSelectedLine() {
  const line = $("#selectedLine");
  if (!state.selectedWords.length) {
    line.innerHTML = `<span class="muted">${state.selectedMode === "narabete" ? "タップした順に英文が並びます" : "選んだ語句がここに入ります"}</span>`;
    return;
  }
  line.innerHTML = state.selectedWords.map(item => `<span class="selected-chip">${escapeHtml(item.word)}</span>`).join("");
}

function selectWord(id) {
  if (state.answered) return;
  const item = state.currentWordPool.find(entry => entry.id === id);
  if (!item || item.used) return;
  item.used = true;
  state.selectedWords.push(item);
  const button=$("#wordGrid").querySelector('[data-id="'+id+'"]');
  if(button)button.classList.add("used");
  renderSelectedLine();
}

function bindWordControls() {
  $("#undoBtn").addEventListener("click", () => {
    const last = state.selectedWords.pop();
    if (last) {
      const item = state.currentWordPool.find(entry => entry.id === last.id);
      if (item) item.used = false;
    }
    renderWordGrid();
  });
  $("#clearBtn").addEventListener("click", () => {
    state.selectedWords = [];
    state.currentWordPool.forEach(item => { item.used = false; });
    renderWordGrid();
  });
  $("#checkBtn").addEventListener("click", checkCurrentAnswer);
}

function checkCurrentAnswer() {
  if (state.answered) return;
  stopTimer();

  const question = state.questions[state.currentIndex];
  let userAnswer = "";
  let correctAnswer = "";

  if (state.selectedMode === "kakikiri") {
    userAnswer = $("#textAnswer").value;
    correctAnswer = question.fullSentence;
  } else if (state.selectedMode === "umete") {
    userAnswer = $("#textAnswer").value;
    correctAnswer = question.blankAnswer;
  } else if (state.selectedMode === "erande") {
    userAnswer = state.selectedWords.map(item => item.word).join(" ");
    correctAnswer = question.blankAnswer;
  } else if (state.selectedMode === "narabete") {
    userAnswer = state.selectedWords.map(item => item.word).join(" ");
    correctAnswer = question.fullSentence.replace(/[.?!]/g, "");
  }

  const isCorrect = Wanko.matches(question,userAnswer,["narabete","kakikiri"].includes(state.selectedMode));
  state.answered = true;

  if(Completion.active){Completion.submit(question,isCorrect,userAnswer);return;}
  if (isCorrect) {
    state.correctCount++;
    state.streak++;
    state.maxStreak = Math.max(state.maxStreak, state.streak);
    showBonus(getSpeedBonusLabel());
  } else {
    state.streak = 0;
    state.wrongQuestions.push(question);
    $("#answerArea").classList.add("shake");
    setTimeout(() => $("#answerArea").classList.remove("shake"), 400);
  }

  saveAnswerLog(question, isCorrect, userAnswer);
  renderFeedback(question, isCorrect, correctAnswer);
  renderBowls();
  $("#streakText").textContent = `${state.streak}連杯`;
}

function completedSentence(q) {
  const words=tokenize(q.blankAnswer);
  let i=0;
  return escapeHtml(q.blankSentence).replace(/___/g,()=>"<mark>"+escapeHtml(words[i++]||"")+"</mark>");
}

function renderFeedback(question, isCorrect, correctAnswer, timedOut = false) {
  const feedback = $("#feedback");
  feedback.className = `feedback-card ${isCorrect ? "correct" : "wrong"}`;
  feedback.innerHTML = `
    <h3>${isCorrect ? "正解。一杯！" : (timedOut ? "時間切れ。ここで確認。" : "惜しい。ここで確認。")}</h3>
    <p><strong>解答例　</strong>${escapeHtml(correctAnswer)}</p>
    ${["erande","umete"].includes(state.selectedMode)?`<p class="answer-sentence">${completedSentence(question)}</p>`:""}
    ${question.alternatives?.length && ["erande","umete"].includes(state.selectedMode)?`<p>別解　${escapeHtml(question.alternatives.join(" / "))}</p>`:""}
    <p>${escapeHtml(question.explanation)}</p>
    <button class="primary-button" id="nextBtn" type="button">${state.currentIndex + 1 >= state.questions.length ? "そこまで！" : "次の一杯へ"}</button>
  `;
  $("#nextBtn").addEventListener("click", nextQuestion);
  if($("#nextBtn").getBoundingClientRect().bottom>window.innerHeight)feedback.scrollIntoView({block:"nearest"});
}

function nextQuestion() {
  stopTimer();
  if (state.currentIndex + 1 >= state.questions.length) {
    finishGame();
    return;
  }
  state.currentIndex++;
  renderQuestion();
}

function finishGame() {
  if(Completion.active){Completion.finish();return;}
  $("#progressBar").style.width = "100%";
  const rate = state.correctCount / state.questions.length;
  const cleared = rate >= 0.8;
  if(IS_TEACHER_PREVIEW){showEndScreen(cleared,false);return;}
  const beforeEx = progress.exUnlocked;

  if (cleared && !state.reviewMode) {
    const key = `${state.selectedMode}:${state.selectedLevel}`;
    progress.modeClears[key] = (progress.modeClears[key] || 0) + 1;
    if (state.selectedMode === "umete") progress.blankClearCount += 1;
    if (state.selectedMode === "kakikiri") progress.fullClearCount += 1;
  }

  progress.bestStreak = Math.max(progress.bestStreak || 0, state.maxStreak);
  awardTitles();
  checkExUnlock();
  saveProgress();

  showEndScreen(cleared, !beforeEx && progress.exUnlocked);
}

function showEndScreen(cleared, newlyUnlockedEx) {
  state.pendingResult = { cleared, newlyUnlockedEx };
  $("#stopSummary").textContent = `${state.correctCount} / ${state.questions.length} 杯を確認中。結果へ進みます。`;
  showScreen("endScreen");
}

function renderResult(cleared, newlyUnlockedEx) {
  $("#retryBtn").textContent="もう一度食べる";
  const total = state.questions.length;
  const rate = Math.round((state.correctCount / total) * 100);
  $("#resultTitle").textContent = state.reviewMode ? (cleared ? "おかわり完食！" : "復習完了") : (cleared ? "完食！" : "あと一歩！");
  $("#resultSummary").textContent = `${state.correctCount} / ${total} 正解（正答率 ${rate}%）`;

  const weakUnits = getWeakUnits(3);
  const unitProgress = getUnitProgress(3);

  const overallStats = getOverallStats();
  $("#resultDetails").innerHTML = `
    <div class="result-understanding">
      ${renderDonutChart(rate, "今回", `${state.correctCount}/${total}問 正解`)}
      ${renderDonutChart(overallStats.rate, "全体", `${overallStats.correct}/${overallStats.total || 0}問 正解`)}
    </div>
    <div class="result-card"><span>最高連杯</span><strong>${state.maxStreak}</strong></div>
    <div class="result-card"><span>うめて一杯クリア</span><strong>${progress.blankClearCount}/30</strong></div>
    <div class="result-card"><span>書ききり一杯クリア</span><strong>${progress.fullClearCount}/10</strong></div>
    <div class="result-card"><span>苦手そうな単元</span><strong>${weakUnits.length ? weakUnits.join(" / ") : "なし"}</strong></div>
    <div class="result-card"><span>達成率上位</span><strong>${unitProgress.length ? unitProgress.map(x => `${x.unit} ${x.rate}%`).join(" / ") : "これから"}</strong></div>
    <div class="result-card"><span>称号</span><strong>${progress.titles[progress.titles.length-1] || "見習いそば客"}</strong></div>
  `;

  const unlock = $("#unlockMessage");
  if (newlyUnlockedEx) {
    unlock.innerHTML = `
      <div class="unlock-card">
        <h3>特盛り・裏お品書き 解放！</h3>
        <p>十分な杯数を重ねました。EXメニューに挑戦できます。</p>
      </div>
    `;
  } else if (cleared && state.maxStreak >= 10) {
    unlock.innerHTML = `
      <div class="unlock-card">
        <h3>${state.maxStreak}連杯達成！</h3>
        <p>テンポよく文法の型が出せています。</p>
      </div>
    `;
  } else {
    unlock.innerHTML = "";
  }
}

function saveAnswerLog(question, isCorrect, userAnswer) {
  const log = {
    key:question.key, questionId: question.id,
    jp: question.jp,
    fullSentence: question.fullSentence,
    blankSentence: question.blankSentence,
    blankAnswer: question.blankAnswer,
    unit: question.unit,
    grade: question.grade,
    level: question.level,
    mode: state.selectedMode,
    isCorrect,
    userAnswer,
    timeLimit: state.selectedTime,
    answeredAt: new Date().toISOString()
  };

  if(IS_TEACHER_PREVIEW)return;
  if(progress.indexedHistory){
    const recent=new Set(progress.recentAnswerIds||[]);
    recent.add(jpId(question.jp));recent.add(enId(question.fullSentence));
    progress.recentAnswerIds=[...recent];
  }
  progress.history.push(log);
  if (progress.history.length > 1200) progress.history = progress.history.slice(-1200);

  const unitStats = progress.unitStats[question.unit] || { correct: 0, total: 0 };
  unitStats.total += 1;
  if (isCorrect) unitStats.correct += 1;
  progress.unitStats[question.unit] = unitStats;

  if (state.selectedMode !== "kakikiri") {
    saveSolvedQuestion(question);
  }

  if (isCorrect) {
    removeWrongQuestion(question);
  } else {
    saveWrongQuestion(question, userAnswer);
  }

  saveProgress();
}

function saveSolvedQuestion(question) {
  const exists = progress.solvedBank.some(q => (q.campus||"")===(question.campus||"")&&normalize(q.fullSentence) === normalize(question.fullSentence));
  if (exists) return;
  progress.solvedBank.push({
    key:question.key, teacherMade:Boolean(question.teacherMade), campus:question.campus||"",advanced:question.advanced, acceptedOnly:question.acceptedOnly, alternatives:question.alternatives, hint:question.hint, band:question.band, form:question.form, rewrite:question.rewrite,
    id: question.id,
    jp: question.jp,
    fullSentence: question.fullSentence,
    blankSentence: question.blankSentence,
    blankAnswer: question.blankAnswer,
    unit: question.unit,
    grade: question.grade,
    level: question.level,
    explanation: question.explanation
  });
  if (progress.solvedBank.length > 900) progress.solvedBank = progress.solvedBank.slice(-900);
}


function removeWrongQuestion(question) {
  progress.wrongBank = progress.wrongBank || [];
  const target = normalize(question.fullSentence);
  progress.wrongBank = progress.wrongBank.filter(q => (q.campus||"")!==(question.campus||"")||normalize(q.fullSentence) !== target);
}

function saveWrongQuestion(question, userAnswer) {
  const wrongItem = {
    key:question.key, teacherMade:Boolean(question.teacherMade), campus:question.campus||"",advanced:question.advanced, acceptedOnly:question.acceptedOnly, alternatives:question.alternatives, hint:question.hint, band:question.band, form:question.form, rewrite:question.rewrite,
    id: question.id,
    jp: question.jp,
    fullSentence: question.fullSentence,
    blankSentence: question.blankSentence,
    blankAnswer: question.blankAnswer,
    unit: question.unit,
    grade: question.grade,
    level: question.level,
    explanation: question.explanation,
    lastUserAnswer: userAnswer,
    missedAt: new Date().toISOString()
  };
  progress.wrongBank = progress.wrongBank || [];
  progress.wrongBank = progress.wrongBank.filter(q => (q.campus||"")!==(question.campus||"")||normalize(q.fullSentence) !== normalize(question.fullSentence));
  progress.wrongBank.push(wrongItem);
  if (progress.wrongBank.length > 300) progress.wrongBank = progress.wrongBank.slice(-300);
}

function checkExUnlock() {
  if (progress.exUnlocked) return;
  if (progress.blankClearCount >= 30 && progress.fullClearCount >= 10) {
    progress.exUnlocked = true;
    addTitle("裏お品書きの常連");
  }
}

function awardTitles() {
  const answered = progress.history.length;
  if (answered >= 50) addTitle("そば屋の常連");
  if (answered >= 200) addTitle("文法そば職人");
  if (progress.bestStreak >= 10 || state.maxStreak >= 10) addTitle("十連杯の達人");
  if (state.selectedMode === "kakikiri" && state.correctCount === state.questions.length) addTitle("書ききり完食者");
  if (state.selectedLevel === "large" && state.correctCount / state.questions.length >= 0.8) addTitle("大盛り完食者");
  if (state.selectedLevel === "extra" && state.correctCount / state.questions.length >= 0.8) addTitle("特盛り完食者");
}

function addTitle(title) {
  if (!progress.titles.includes(title)) progress.titles.push(title);
}

function getWeakUnits(limit = 3) {
  return Object.entries(progress.unitStats)
    .map(([unit, stat]) => ({ unit, rate: stat.total ? stat.correct / stat.total : 0, total: stat.total }))
    .filter(item => item.total >= 2 && item.rate < 0.75)
    .sort((a, b) => a.rate - b.rate || b.total - a.total)
    .slice(0, limit)
    .map(item => item.unit);
}

function getUnitProgress(limit = 5) {
  return Object.entries(progress.unitStats)
    .map(([unit, stat]) => ({ unit, rate: stat.total ? Math.round((stat.correct / stat.total) * 100) : 0, total: stat.total }))
    .filter(item => item.total >= 1)
    .sort((a, b) => b.rate - a.rate || b.total - a.total)
    .slice(0, limit);
}


function getOverallStats() {
  const total = progress.history.length;
  const correct = progress.history.filter(item => item.isCorrect).length;
  const wrong = Math.max(0, total - correct);
  const rate = total ? Math.round((correct / total) * 100) : 0;
  return { total, correct, wrong, rate };
}

function renderDonutChart(rate, label, subText) {
  const safeRate = Math.max(0, Math.min(100, Number(rate) || 0));
  return `
    <div class="donut-card">
      <div class="donut-ring" style="--rate:${safeRate};" aria-label="${escapeHtml(label)} ${safeRate}%">
        <div class="donut-hole"><strong>${safeRate}%</strong><span>${escapeHtml(label)}</span></div>
      </div>
      <p>${escapeHtml(subText)}</p>
    </div>
  `;
}

function renderUnitUnderstandingList(unitProgress) {
  if (!unitProgress.length) {
    return `<p class="muted unit-understanding-empty">単元別の理解度は、解答記録が増えると表示されます。</p>`;
  }
  return `
    <div class="unit-understanding-list">
      ${unitProgress.map(item => `
        <div class="unit-understanding-row">
          <div class="unit-understanding-label">
            <strong>${escapeHtml(item.unit)}</strong>
            <span>${item.total}問</span>
          </div>
          <div class="unit-understanding-track" aria-label="${escapeHtml(item.unit)} ${item.rate}%">
            <span style="--rate:${item.rate};"></span>
          </div>
          <b>${item.rate}%</b>
        </div>
      `).join("")}
    </div>
  `;
}

function renderUnderstandingPanel(unitProgress) {
  const overall = getOverallStats();
  return `
    <article class="menu-item understanding-panel">
      <h3>理解度</h3>
      <div class="donut-grid overall-only">
        ${renderDonutChart(overall.rate, "全体", `${overall.correct}/${overall.total || 0}問 正解`)}
      </div>
      <div class="unit-understanding-box">
        <h4>単元別理解度</h4>
        ${renderUnitUnderstandingList(unitProgress)}
      </div>
    </article>
  `;
}

function renderBowls() {
  const stack = $("#bowlStack");
  if(Completion.active){stack.innerHTML=Array.from({length:state.currentIndex},()=>'<div class="bowl"></div>').join("")||'<p class="muted">解答した分だけお椀が積まれます。</p>';return;}
  const bowls = Array.from({ length: state.correctCount }, (_, index) => `<div class="bowl ${index === state.correctCount - 1 ? "correct-bump" : ""}"></div>`).join("");
  stack.innerHTML = bowls || `<p class="muted">正解するとお椀が積まれます。</p>`;
}

function getSpeedBonusLabel() {
  if (!state.questionStartTime || !state.selectedTime) return "";
  const elapsed = (Date.now() - state.questionStartTime) / 1000;
  const ratio = elapsed / state.selectedTime;
  if (ratio <= 0.25) return "電光石火！";
  if (ratio <= 0.5) return "やるなあ！";
  return "";
}

function showBonus(speedLabel = "") {
  const pop = $("#bonusPop");
  const streakLabel = state.streak >= 3
    ? (state.streak % 5 === 0 ? `${state.streak}連杯！` : "いい調子！")
    : "";
  const label = speedLabel || streakLabel || "一杯！";
  pop.textContent = label;
  pop.classList.remove("show", "speedy");
  if (speedLabel) pop.classList.add("speedy");
  void pop.offsetWidth;
  pop.classList.add("show");
}

function showScreen(screenId) {
  $$(".screen").forEach(screen => screen.classList.remove("active"));
  $(`#${screenId}`).classList.add("active");
  if (screenId === "setupScreen") renderSetup();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openMenu() {
  const units = [...state.selectedUnits].length ? normalizeMenuUnits([...state.selectedUnits]) : GRAMMAR_UNITS[state.selectedGrade];
  openMenuBook("お品書き", units, false);
}

function openSecretMenu() {
  if (!isExAvailable()) {
    $("#modalTitle").textContent = "裏・お品書き";
    $("#modalBody").innerHTML = `
      <div class="unlock-card book-lock">
        <h3>まだ暖簾の奥には入れません。</h3>
        <p>裏・お品書きは、EX開放後に読める発展メニューです。</p>
        <p>大盛りの完食チャレンジに合格。または、うめて一杯30回と書ききり一杯10回をクリア。</p>
        <p class="muted">教師用から確認している場合は、開放前でも確認できます。</p>
      </div>
    `;
    $("#modal").showModal();
    return;
  }

  const selected = getSecretMenuUnits([...state.selectedUnits]);
  const allUnits = getSecretMenuUnits([...GRAMMAR_UNITS[1], ...GRAMMAR_UNITS[2], ...GRAMMAR_UNITS[3]]);
  const displayUnits = selected.length ? selected : allUnits;
  if (!displayUnits.length) {
    $("#modalTitle").textContent = "裏・お品書き";
    $("#modalBody").innerHTML = `
      <div class="unlock-card book-lock">
        <h3>今読める裏・お品書きはありません。</h3>
        <p>教師用で、単元ごとに裏・お品書きを作成できます。</p>
      </div>
    `;
    $("#modal").showModal();
    return;
  }
  openMenuBook("裏・お品書き", displayUnits, true);
}

function openMenuBook(title, units, secret) {
  menuBookState.title = title;
  menuBookState.units = units;
  menuBookState.index = 0;
  menuBookState.secret = secret;
  $("#modalTitle").textContent = title;
  const modal=$("#modal");
  if(!modal.open)modal.showModal();
  if(typeof renderMenuBook==="function"){renderMenuBook();return;}
  $("#modalBody").innerHTML='<p id="bookLoading" role="status">お品書きを開いています…</p>';
  if(bookRequest)return;
  const asset=document.createElement("script");
  bookRequest=asset;
  asset.src="book.js?v=bb330cc70ad2";
  asset.onload=()=>{
    bookRequest=null;
    if(modal.open&&$("#bookLoading"))renderMenuBook();
  };
  asset.onerror=()=>{
    bookRequest=null;asset.remove();
    if($("#bookLoading")){
      $("#bookLoading").textContent="お品書きを読み込めませんでした。";
      const retry=document.createElement("button");
      retry.className="ghost-button";retry.textContent="再読み込み";
      retry.onclick=()=>openMenuBook(title,units,secret);
      $("#bookLoading").append(retry);
    }
  };
  document.head.append(asset);
}

function openStats() {
  $("#modalTitle").textContent = "食べ歩き帳";
  const weakUnits = getWeakUnits(5);
  const unitProgress = getUnitProgress(8);
  const wrongCount = scopedHistory(progress.wrongBank).length;
  const teacherCount = progress.teacherBank?.length || 0;
  const exText = IS_TEACHER_PREVIEW ? "教師確認モード" : (progress.exUnlocked ? "開放済み" : `うめて一杯 ${progress.blankClearCount}/30・書ききり一杯 ${progress.fullClearCount}/10`);
  const totalAnswers = progress.history.length;
  const correctAnswers = progress.history.filter(item => item.isCorrect).length;
  const totalRate = totalAnswers ? Math.round((correctAnswers / totalAnswers) * 100) : 0;
  const titleText = progress.titles.length ? progress.titles[progress.titles.length-1] : "見習いそば客";
  const weakText = weakUnits.length ? weakUnits.map(escapeHtml).join(" / ") : "まだ十分なデータがありません。";
  const unitText = unitProgress.length ? unitProgress.map(item => `${escapeHtml(item.unit)}：${item.rate}%（${item.total}問）`).join("<br>") : "まだ記録がありません。";
  const teacherUpdated = progress.teacherPackageUpdatedAt ? new Date(progress.teacherPackageUpdatedAt).toLocaleString("ja-JP") : "未反映";
  $("#modalBody").innerHTML = `
    <div class="menu-hub">
      <section class="menu-hero-card">
        <div>
          <p class="menu-hero-kicker">学習の足あと</p>
          <h3>${escapeHtml(titleText)}</h3>
          <p>理解度 ${totalRate}%・最高 ${progress.bestStreak || 0}連杯</p>
        </div>
        <div class="mini-donut" style="--rate:${totalRate}">
          <div><strong>${totalRate}%</strong><span>理解度</span></div>
        </div>
      </section>

      <section class="menu-section-card menu-primary-actions">
        <div class="menu-section-head">
          <span class="menu-section-icon">🍜</span>
          <div><h3>おかわり場</h3><p>今選んでいる単元で間違えた問題を復習できます。</p></div>
        </div>
        <div class="menu-action-list">
          <button class="menu-action-button primary" id="startReviewBtn" type="button" ${wrongCount ? "" : "disabled"}>
            <span>おかわり復習</span><small>${wrongCount ? `復習待ち ${wrongCount}問` : "復習待ちはありません"}</small>
          </button>
        </div>
      </section>

      <details class="menu-section-card" open>
        <summary><span class="menu-section-icon">📊</span><span>学習の進み具合</span></summary>
        <div class="menu-mini-grid">
          <div class="menu-mini-card"><span>総解答数</span><strong>${totalAnswers}</strong></div>
          <div class="menu-mini-card"><span>復習待ち（全単元）</span><strong>${progress.wrongBank.length}</strong></div>
          <div class="menu-mini-card"><span>保存英文</span><strong>${progress.solvedBank.length}</strong></div>
          <div class="menu-mini-card"><span>先生の一杯</span><strong>${teacherCount}</strong></div>
        </div>
      </details>

      <details class="menu-section-card">
        <summary><span class="menu-section-icon">🔓</span><span>解放状況</span></summary>
        <div class="menu-mini-grid">
          <div class="menu-mini-card"><span>うめて一杯</span><strong>${progress.blankClearCount}/30</strong></div>
          <div class="menu-mini-card"><span>書ききり一杯</span><strong>${progress.fullClearCount}/10</strong></div>
          <div class="menu-mini-card wide"><span>EX</span><strong>${escapeHtml(exText)}</strong></div>
        </div>
      </details>

      <details class="menu-section-card" open>
        <summary><span class="menu-section-icon">🥢</span><span>理解度</span></summary>
        ${renderUnderstandingPanel(unitProgress)}
      </details>

      <details class="menu-section-card">
        <summary><span class="menu-section-icon">📚</span><span>単元の様子</span></summary>
        <div class="menu-info-block">
          <h4>苦手そうな単元</h4>
          <p>${weakText}</p>
        </div>
        <div class="menu-info-block">
          <h4>単元別達成率</h4>
          <p>${unitText}</p>
        </div>
      </details>

      <details class="menu-section-card">
        <summary><span class="menu-section-icon">🏷️</span><span>称号・先生メニュー</span></summary>
        <div class="menu-info-block">
          <h4>称号</h4>
          <p>${progress.titles.map(escapeHtml).join(" / ") || "まだ称号はありません。"}</p>
        </div>
        <div class="menu-info-block">
          <h4>先生からの一杯</h4>
          <p>追加問題：${teacherCount}問<br>最終反映：${escapeHtml(teacherUpdated)}</p>
        </div>
      </details>
    </div>
  `;
  $("#modal").showModal();
  $("#startReviewBtn")?.addEventListener("click", startReviewSession);
}
function startQuestionTimer() {
  stopTimer();
  state.remainingSeconds = state.selectedTime;
  state.questionStartTime = Date.now();
  updateTimerDisplay();
  state.timerId = window.setInterval(() => {
    state.remainingSeconds -= 1;
    updateTimerDisplay();
    if (state.remainingSeconds <= 0) handleTimeUp();
  }, 1000);
}

function stopTimer() {
  if (state.timerId) {
    window.clearInterval(state.timerId);
    state.timerId = null;
  }
}

function updateTimerDisplay() {
  const timer = $("#timerText");
  if (!timer) return;
  timer.textContent = `${Math.max(0, state.remainingSeconds)}秒`;
  timer.classList.toggle("danger", state.remainingSeconds <= 5);
}

function handleTimeUp() {
  if (state.answered) return;
  stopTimer();
  const question = state.questions[state.currentIndex];
  let correctAnswer = question.blankAnswer;
  if (state.selectedMode === "kakikiri" || state.selectedMode === "narabete") {
    correctAnswer = question.fullSentence.replace(/[.?!]/g, "");
  }
  state.answered = true;
  state.streak = 0;
  state.wrongQuestions.push(question);
  saveAnswerLog(question, false, "時間切れ");
  renderFeedback(question, false, correctAnswer, true);
  renderBowls();
  $("#streakText").textContent = `${state.streak}連杯`;
  $("#answerArea").classList.add("shake");
  setTimeout(() => $("#answerArea")?.classList.remove("shake"), 400);
}

function startReviewSession() {
  const bank = scopedHistory(progress.wrongBank);
  if (!bank.length) return;
  $("#modal").close();
  resetGameState();
  state.reviewMode = true;
  state.selectedMode = "umete";
  state.questions = shuffle(bank).slice(0, state.selectedCups).map(q => ({
    ...q,
    id: `review-${q.id || hashCode(q.fullSentence)}-${Date.now()}-${Math.random()}`,
    level: q.level || state.selectedLevel,
    explanation: q.explanation || "正解の形を確認して、同じ文をもう一度使えるようにしましょう。"
  }));
  showScreen("gameScreen");
  renderQuestion();
}

function normalizeJapaneseKey(text) {
  return String(text || "")
    .normalize("NFKC")
    .replace(/[\s\u3000、。,.!?！？「」『』（）()・:：;；…〜～ー―-]/g, "")
    .trim();
}

function sanitizeJapanese(text) {
  return String(text || "")
    .normalize("NFKC")
    .replace(/音楽を聞/g, "音楽を聴")
    .replace(/音楽を好きますか/g, "音楽を聴きますか")
    .replace(/音楽を好きます/g, "音楽を聴きます")
    .replace(/音楽を好きません/g, "音楽を聴きません")
    .replace(/音楽を好きる/g, "音楽を聴く")
    .replace(/音楽を好く/g, "音楽を聴く")
    .replace(/音楽を好みます/g, "音楽が好きです")
    .replace(/音楽を好みません/g, "音楽が好きではありません")
    .replace(/どのようにして/g, "どうやって")
    .replace(/1つの本があります/g, "本が1冊あります")
    .replace(/1つの辞書があります/g, "辞書が1冊あります")
    .replace(/1つのノートがあります/g, "ノートが1冊あります")
    .replace(/1つのペンがあります/g, "ペンが1本あります")
    .replace(/1つの箱があります/g, "箱が1個あります")
    .replace(/1つのリンゴがあります/g, "リンゴが1個あります")
    .replace(/([0-9０-９]+)つの生徒/g, "生徒が$1人")
    .replace(/([0-9０-９]+)つの人/g, "人が$1人")
    .replace(/([0-9０-９]+)つの本/g, "本が$1冊")
    .replace(/([0-9０-９]+)つのペン/g, "ペンが$1本")
    .replace(/([0-9０-９]+)つの犬/g, "犬が$1匹")
    .replace(/([0-9０-９]+)つの猫/g, "猫が$1匹")
    .replace(/([0-9０-９]+)つの箱/g, "箱が$1個")
    .replace(/犬を持っています/g, "犬を飼っています")
    .replace(/犬を持っていません/g, "犬を飼っていません")
    .replace(/朝食を持ちます/g, "朝食を食べます")
    .replace(/朝ごはんを持ちます/g, "朝ごはんを食べます")
    .replace(/ピアノをします/g, "ピアノを弾きます")
    .replace(/ピアノをプレイします/g, "ピアノを弾きます")
    .replace(/役に立つです/g, "役に立ちます")
    .replace(/あなたは何を今していますか/g, "あなたは今、何をしていますか")
    .replace(/(^|。)(私は|あなたは|彼は|彼女は|彼らは|私たちは|私の兄は|私の友達は)(今|昨日|明日|毎日|昨夜|先週|その時|そのとき)(?!、)/g, "$1$2$3、")
    .replace(/その時/g, "そのとき")
    .replace(/、+/g, "、")
    .replace(/\s+/g, " ")
    .trim();
}

function countBlankSlots(sentence) {
  return (String(sentence || "").match(/___/g) || []).length;
}

function expandBlankSlotsForAnswer(sentence, answer) {
  const text = String(sentence || "");
  const answerCount = tokenize(answer).length;
  const blankCount = countBlankSlots(text);
  if (!answerCount || blankCount >= answerCount) return text;
  if (!blankCount) return text;

  // 複数語の答えに対して空欄数が足りない場合は、
  // 文頭の助動詞・be動詞側ではなく、基本的に最後の空欄を広げる。
  // 例：___ he ___ music? / Does listen to
  // → ___ he ___ ___ music?
  // 例：I was ___ ___ music. / not listening to
  // → I was ___ ___ ___ music.
  const blanksToPutInLastSlot = answerCount - blankCount + 1;
  const expandedBlank = Array.from({ length: blanksToPutInLastSlot }, () => "___").join(" ");
  const lastBlankIndex = text.lastIndexOf("___");
  if (lastBlankIndex < 0) return text;
  return `${text.slice(0, lastBlankIndex)}${expandedBlank}${text.slice(lastBlankIndex + 3)}`;
}

function buildChoices(question,answerTokens){
  const required=answerTokens.slice();
  const seen=new Set(required.map(normalize));
  const extras=[];
  const include=word=>{
    if(!word||!Wanko.allowed(question.unit,word,question.advanced||question.teacherMade?question.level:"")||seen.has(normalize(word)))return;
    seen.add(normalize(word));extras.push(word);
  };
  if(!question.advanced&&question.unit==="be動詞の文①"){include("am");include("are");}
  const primary=(question.choices||[]).flatMap(tokenize);
  const near={am:["are","is"],is:["are","am"],are:["is","am"],was:["were","is"],were:["was","are"],
    have:["has","had"],has:["have","had"],do:["does","did"],does:["do","did"],did:["do","does"],
    "don't":["doesn't"],"doesn't":["don't"],will:["would"],would:["will"],can:["could"],could:["can"],
    to:["for"],for:["to"],in:["on","at"],as:["than"],than:["as"],who:["which"],which:["who"]};
  const early=!question.advanced&&(question.unit==="一般動詞の文①"||question.unit==="be動詞の文①");
  const similar=early?[]:required.flatMap(w=>near[w.toLowerCase()]||[]).filter(w=>primary.includes(w));
  shuffle(similar).slice(0,1).forEach(include);
  shuffle(primary).forEach(include);
  if(!early)shuffle(getUnitChoiceDistractors(question)).forEach(include);
  (early?["I","you","we","not","do","are"]:["not","to","is","are","do","for","the","of","at","in"]).forEach(include);
  const amount=3+(["large","extra"].includes(question.level)?1:0);
  return shuffle([...required,...extras.slice(0,amount)]);
}

function getUnitChoiceDistractors(question) {
  const unit = question.unit || "";
  const words = [];

  if (unit.includes("be動詞") || unit.includes("進行形")) words.push("am", "is", "are", "was", "were", "be");
  if (unit.includes("一般動詞") || unit.includes("過去形")) words.push("do", "does", "did", "don't", "doesn't", "didn't");
  if (unit.includes("疑問詞") || unit.includes("間接疑問文")) words.push("what", "who", "where", "when", "why", "how", "which", "whose");
  if (unit.includes("助動詞") || unit.includes("未来")) words.push("can", "will", "must", "may", "shall");
  if (unit.includes("不定詞") || unit.includes("It is")) words.push("to", "for", "of", "it", "important", "easy", "difficult");
  if (unit.includes("動名詞")) words.push("reading", "playing", "studying", "to", "read", "play", "study");
  if (unit.includes("接続詞") || unit.includes("that")) words.push("that", "because", "when", "if", "and", "but");
  if (unit.includes("比較")) words.push("more", "most", "than", "as", "the", "better", "best");
  if (unit.includes("受け身")) words.push("is", "are", "was", "were", "by", "be");
  if (unit.includes("関係代名詞")) words.push("who", "which", "that", "where", "what");
  if (unit.includes("仮定法")) words.push("if", "were", "could", "would", "wish", "was", "will");

  if (unit==="名詞・代名詞の基本") words.push("it","them","they","their","ours","one");
  if (unit==="方法をたずねる文") words.push("how","can","do","does","where","what");
  return words.filter(w=>Wanko.allowed(unit,w,question.advanced||question.teacherMade?question.level:""));
}

function getSortDistractors(question) {
  const tokens = tokenize(question.fullSentence.replace(/[.?!]/g, ""));
  if(!question.advanced&&question.unit==="be動詞の文①")return ["am","are","not","you","we"].filter(w=>!tokens.some(t=>t.toLowerCase()===w)).slice(0,2);
  if(!question.advanced&&question.unit==="一般動詞の文①")return ["not","we"].filter(t=>!tokens.includes(t));
  const distractors = [];
  if (tokens.includes("is")) distractors.push("are");
  if (tokens.includes("are")) distractors.push("is");
  if (tokens.includes("does")) distractors.push("do");
  if (tokens.includes("do")) distractors.push("does");
  if (tokens.includes("to")) distractors.push("for");
  if (tokens.includes("have")) distractors.push("has");
  if (distractors.length < 2) distractors.push(pick(["not", "very", "there", "at", "on"]));
  return unique(distractors).filter(w=>Wanko.allowed(question.unit,w,question.advanced||question.teacherMade?question.level:"")).slice(0, state.selectedLevel === "extra" ? 3 : 2);
}

function findGradeByUnit(unit) {
  if (isTeacherUnitSelection(unit)) return findGradeByUnit(getTeacherUnitName(unit));
  if (unit === TEACHER_UNIT_NAME) return state.selectedGrade;
  const teacherMatch = (progress.teacherBank || []).find(q => q.unit === unit);
  if (teacherMatch?.grade) return Number(teacherMatch.grade);
  for (const [grade, units] of Object.entries(GRAMMAR_UNITS)) {
    if (units.includes(unit)) return Number(grade);
  }
  return null;
}

function teacherSelectionKey(unit) {
  return `${TEACHER_UNIT_PREFIX}${unit}`;
}

function isTeacherUnitSelection(unit) {
  return String(unit || "").startsWith(TEACHER_UNIT_PREFIX);
}

function getTeacherUnitName(unit) {
  return String(unit || "").replace(TEACHER_UNIT_PREFIX, "");
}

function isUnitSelected(unit) {
  return state.selectedUnits.has(unit) || state.selectedUnits.has(teacherSelectionKey(unit));
}

function normalizeMenuUnits(units) {
  return unique(units.map(unit => isTeacherUnitSelection(unit) ? getTeacherUnitName(unit) : unit));
}

function tokenize(text) {
  return String(text)
    .replace(/[.?!]/g, "")
    .split(/\s+/)
    .map(x => x.trim())
    .filter(Boolean);
}

function normalize(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.?!]/g, "")
    .replace(/\s+/g, " ");
}

function ensurePunctuation(sentence) {
  const trimmed = String(sentence).trim();
  if (/[.?!]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

function cap(text) {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function shuffle(list) {
  return Wanko.shuffle(list);
}

function unique(list) {
  return [...new Set(list)];
}

function escapeHtml(value) {
  return String(value)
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
