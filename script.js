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
    description: "英検2級程度｜環境・社会",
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

const GRAMMAR_UNITS = {
  1: [
    "be動詞の文①",
    "一般動詞の文①",
    "be動詞の文②",
    "一般動詞の文②",
    "be動詞のまとめ",
    "一般動詞の文のまとめ",
    "名詞・代名詞の基本",
    "疑問詞を使った疑問文",
    "基本表現の広がり①",
    "存在構文",
    "方法をたずねる文",
    "現在進行形",
    "過去形の基本"
  ],
  2: [
    "過去・進行形の発展",
    "接続詞 when",
    "未来表現",
    "接続詞 if",
    "助動詞・必要を表す文",
    "不定詞・動名詞",
    "人にものを渡す・伝える文",
    "前置詞の基本",
    "接続詞と文をつなぐ表現",
    "It is 構文",
    "比較",
    "受け身"
  ],
  3: [
    "受け身の発展",
    "人やものを説明する文",
    "現在完了",
    "関係代名詞",
    "thatを使う文・間接疑問文",
    "名詞を後ろから説明する文",
    "不定詞の発展",
    "前置詞の発展",
    "仮定法"
  ]
};

const MENU_EXPLANATIONS = {
  "I am / You are": {
    normal: "主語が I のときは am、you のときは are を使います。be動詞は『です』『います』『あります』のような意味を作ります。",
    examples: ["I am a student.", "You are kind."],
    secret: "be動詞は主語と補語を結びつける働きを持ちます。I am happy. では happy が主語 I の状態を説明しています。"
  },
  "He is / She is": {
    normal: "he や she のように1人の人を表す主語には is を使います。",
    examples: ["He is busy.", "She is my friend."],
    secret: "三人称単数の主語では、be動詞は is になります。一般動詞の三単現と合わせて主語を見る癖を作ります。"
  },
  "This is / That is": {
    normal: "近くのものは this、遠くのものは that を使います。どちらも is とセットでよく使います。",
    examples: ["This is my bag.", "That is a library."],
    secret: "this / that は指示代名詞として主語にも目的語にもなります。文中の役割で訳し方が変わります。"
  },
  "be動詞の使い分け": {
    normal: "I は am、you と複数は are、he / she / it は is を使います。",
    examples: ["I am tired.", "They are students."],
    secret: "be動詞は時制と主語によって形が変化します。現在は am / are / is、過去は was / were です。"
  },
  "be動詞の否定文": {
    normal: "be動詞の後ろに not を置くと否定文になります。",
    examples: ["I am not busy.", "She is not a teacher."],
    secret: "be動詞は助動詞的に否定や疑問を作れます。そのため do を使わず、be の後ろに not を置きます。"
  },
  "be動詞の疑問文": {
    normal: "be動詞を主語の前に出すと疑問文になります。",
    examples: ["Are you busy?", "Is he a student?"],
    secret: "疑問文では主語とbe動詞が倒置します。文型自体は SVC のままです。"
  },
  "一般動詞とは": {
    normal: "一般動詞は、study, play, read のように動作や状態を表す動詞です。",
    examples: ["I study English.", "She plays tennis."],
    secret: "一般動詞の文では、否定・疑問を作るときに do / does / did などの助動詞が必要になります。"
  },
  "一般動詞の否定文": {
    normal: "一般動詞の前に don't / doesn't / didn't を置くと否定文になります。その後ろの動詞は原形です。",
    examples: ["I don't play tennis.", "He doesn't study math."],
    secret: "doesn't や didn't は時制・三単現の情報をすでに持つため、後ろの動詞は原形に戻ります。"
  },
  "一般動詞の疑問文": {
    normal: "Do / Does / Did を文のはじめに置いて疑問文を作ります。その後ろの動詞は原形です。",
    examples: ["Do you like music?", "Does she play tennis?"],
    secret: "疑問文の先頭に出る do は、文法情報を運ぶ助動詞です。動詞本体は原形に戻ります。"
  },
  "疑問詞what": {
    normal: "what は『何』をたずねる疑問詞です。",
    examples: ["What do you study?", "What is this?"],
    secret: "疑問詞は文頭に出ますが、後ろの語順は疑問文の形になります。間接疑問文では語順が変わります。"
  },
  "疑問詞who": {
    normal: "who は『だれ』をたずねる疑問詞です。",
    examples: ["Who is he?", "Who plays the guitar?"],
    secret: "who が主語になる場合は、Do you...? の形にせず、そのまま Who plays...? になります。"
  },
  "疑問詞when": {
    normal: "when は『いつ』をたずねる疑問詞です。",
    examples: ["When do you study?", "When is your birthday?"],
    secret: "when は時を表す副詞句をたずねます。文の骨組みを残して、時の部分だけを疑問詞に置き換えます。"
  },
  "疑問詞where": {
    normal: "where は『どこで』『どこへ』をたずねる疑問詞です。",
    examples: ["Where do you live?", "Where is my bag?"],
    secret: "where は場所を表す副詞句をたずねます。go なら『どこへ』、live なら『どこに』と日本語が変わります。"
  },
  "名詞の複数形s": {
    normal: "2つ以上のものを表すとき、名詞に s / es をつけます。",
    examples: ["two books", "three boxes"],
    secret: "複数形には規則変化と不規則変化があります。child → children のような形もあります。"
  },
  "命令文": {
    normal: "命令文は主語 you を省略し、動詞の原形から始めます。",
    examples: ["Open the window.", "Don't run here."],
    secret: "命令文の主語は意味上 you です。否定命令は Don't + 動詞の原形 で作ります。"
  },
  "代名詞の変化表": {
    normal: "I / my / me / mine のように、代名詞は文の中での役割によって形が変わります。",
    examples: ["I like her.", "This is my book."],
    secret: "主格・所有格・目的格・所有代名詞を、文中の役割で判断します。日本語訳だけで決めないことが大切です。"
  },
  "現在進行形": {
    normal: "be動詞 + 動詞のing形で『今〜している』を表します。",
    examples: ["I am studying English.", "She is reading a book."],
    secret: "進行形は一時的な動作を表します。現在の習慣を表す一般現在と区別します。"
  },
  "助動詞can": {
    normal: "can + 動詞の原形で『〜できる』を表します。否定文は cannot、疑問文は Can を前に出します。",
    examples: ["I can swim.", "Can you play tennis?"],
    secret: "助動詞の後ろは必ず動詞の原形です。助動詞が文法情報を持つため、三単現の s はつきません。"
  },
  "一般動詞の過去形": {
    normal: "過去のことを表すとき、動詞を過去形にします。yesterday などが目印になります。",
    examples: ["I played tennis yesterday.", "She studied English."],
    secret: "過去形には規則変化と不規則変化があります。did を使う否定・疑問では動詞は原形に戻ります。"
  },
  "be動詞の過去形": {
    normal: "am / is の過去形は was、are の過去形は were です。",
    examples: ["I was busy.", "They were happy."],
    secret: "過去の状態を表すとき、be動詞を was / were に変えます。動作ではなく状態の過去です。"
  },
  "過去進行形": {
    normal: "was / were + 動詞のing形で『〜していました』を表します。",
    examples: ["I was studying then.", "They were playing soccer."],
    secret: "過去のある時点で進行中だった動作を表します。when節と組み合わせると入試でよく出ます。"
  },
  "look / sound / become / get": {
    normal: "look, sound, become, get などは後ろに形容詞を置いて状態を表せます。",
    examples: ["You look happy.", "It sounds good."],
    secret: "SVC型の動詞です。後ろの形容詞が主語の状態を説明します。副詞と混同しないようにします。"
  },
  "be going to": {
    normal: "be going to + 動詞の原形で『〜するつもり』『〜しそうだ』を表します。",
    examples: ["I am going to study.", "It is going to rain."],
    secret: "未来表現ですが、予定・意図・兆候を表すことが多く、will とはニュアンスが違います。"
  },
  "give / show / tell / buy": {
    normal: "give 人 物 のように、人と物を続けて置ける動詞があります。",
    examples: ["I gave him a book.", "She showed me a picture."],
    secret: "第4文型 SVOO です。give a book to him のように前置詞を使って言い換えられます。"
  },
  "不定詞の3用法": {
    normal: "to + 動詞の原形で、『〜すること』『〜するために』『〜するための』を表します。",
    examples: ["I want to read books.", "I went there to study."],
    secret: "不定詞は名詞的・副詞的・形容詞的に働きます。意味上の主語や完了不定詞にも発展します。"
  },
  "未来形will": {
    normal: "will + 動詞の原形で未来のことを表します。",
    examples: ["I will study tomorrow.", "She will come here."],
    secret: "will は未来だけでなく、意志・推量にも使われます。文脈で意味を判断します。"
  },
  "willの疑問文": {
    normal: "Will を文のはじめに置いて疑問文を作ります。後ろの動詞は原形です。",
    examples: ["Will you come tomorrow?"],
    secret: "助動詞 will が文頭に出ます。助動詞の後ろは常に動詞の原形です。"
  },
  "willの否定文": {
    normal: "will not + 動詞の原形で『〜しないでしょう』『〜するつもりはない』を表します。",
    examples: ["I will not go there."],
    secret: "won't は will not の短縮形です。未来の否定・意志の否定の両方で使います。"
  },
  "have to": {
    normal: "have to + 動詞の原形で『〜しなければならない』を表します。",
    examples: ["I have to study."],
    secret: "must と近い意味ですが、外からの必要性を表すことが多いです。"
  },
  "have toの疑問文": {
    normal: "Do / Does + 主語 + have to + 動詞の原形? で疑問文を作ります。",
    examples: ["Do you have to study?"],
    secret: "have to は一般動詞 have を含む表現なので、疑問文では do / does を使います。"
  },
  "have toの否定文": {
    normal: "don't / doesn't have to + 動詞の原形で『〜する必要はない』を表します。",
    examples: ["You don't have to go."],
    secret: "must not は禁止、don't have to は不要です。意味が大きく違います。"
  },
  "must": {
    normal: "must + 動詞の原形で『〜しなければならない』を表します。",
    examples: ["You must study hard."],
    secret: "must は話し手の強い判断・義務を表します。推量の must にも発展します。"
  },
  "mustの疑問文": {
    normal: "Must を文のはじめに置いて疑問文を作ります。",
    examples: ["Must I go now?"],
    secret: "Must I...? への答えは No, you don't have to. となることがあります。"
  },
  "mustの否定文": {
    normal: "must not + 動詞の原形で『〜してはいけない』を表します。",
    examples: ["You must not run here."],
    secret: "must not は禁止です。don't have to と混同しないことが重要です。"
  },
  "may": {
    normal: "may + 動詞の原形で『〜してもよい』『〜かもしれない』を表します。",
    examples: ["You may use this pen.", "It may rain."],
    secret: "may は許可と推量を表します。文脈で意味を判断します。"
  },
  "shall": {
    normal: "Shall I...? で『私が〜しましょうか』、Shall we...? で『〜しましょうか』を表します。",
    examples: ["Shall we dance?", "Shall I open the window?"],
    secret: "shall は提案や申し出で使われます。現代英語では使用場面が限られます。"
  },
  "動名詞": {
    normal: "動詞のing形を名詞のように使い、『〜すること』を表します。",
    examples: ["I like reading books.", "Playing tennis is fun."],
    secret: "動名詞は名詞として働くため、主語・目的語・補語になります。不定詞との使い分けが重要です。"
  },
  "There is": {
    normal: "There is / are で『〜があります』『〜がいます』を表します。",
    examples: ["There is a book on the desk.", "There are many students."],
    secret: "There is 構文の主語は後ろの名詞です。単数・複数で is / are が決まります。"
  },
  "接続詞": {
    normal: "and, but, because, when, if などは文と文をつなぐ働きをします。",
    examples: ["I stayed home because it rained.", "When I got home, she was cooking."],
    secret: "接続詞は節を作ります。従属節と主節の関係を読み取ることが長文理解につながります。"
  },
  "比較級": {
    normal: "比較級 + than で『〜より…』を表します。",
    examples: ["This book is newer than that one."],
    secret: "比較は形容詞・副詞の程度差を表します。more を使う語と er をつける語の判断が必要です。"
  },
  "最上級": {
    normal: "the + 最上級で『一番〜』を表します。",
    examples: ["This is the tallest building in this city."],
    secret: "範囲を表す of / in の使い分けや、one of the 最上級 + 複数名詞 に発展します。"
  },
  "as ... as": {
    normal: "as + 原級 + as で『〜と同じくらい…』を表します。",
    examples: ["This book is as interesting as that one."],
    secret: "not as ... as は『〜ほど…ではない』です。比較級への書き換えにもつながります。"
  },
  "前置詞の種類": {
    normal: "in, on, at, to, for などは名詞の前に置き、場所・時・方向などを表します。",
    examples: ["in the morning", "at school", "on Sunday"],
    secret: "前置詞は後ろに名詞句を取り、形容詞句・副詞句を作ります。文中での働きを見ることが重要です。"
  },
  "受動態": {
    normal: "be動詞 + 過去分詞で『〜される』を表します。",
    examples: ["This book is read by many people."],
    secret: "受動態は目的語を主語にする構造です。能動態との対応関係を理解します。"
  },
  "受動態の疑問文・否定文": {
    normal: "疑問文はbe動詞を前に出し、否定文はbe動詞の後ろに not を置きます。",
    examples: ["Is this book read by many people?", "This book is not read."],
    secret: "受動態でも中心はbe動詞です。疑問・否定の作り方はbe動詞の文と同じです。"
  },
  "受動態でbyを使わないパターン": {
    normal: "行為者が一般の人・不明・重要でないとき、byを使わないことがあります。",
    examples: ["English is spoken in many countries."],
    secret: "by句は必要なときだけ置きます。受動態は情報の焦点を変える表現です。"
  },
  "call / make / name": {
    normal: "call A B で『AをBと呼ぶ』、make A B で『AをBにする』のような文を作ります。",
    examples: ["We call him Ken.", "The news made me happy."],
    secret: "SVOC型です。目的語の後ろの補語が目的語の状態や名前を説明します。"
  },
  "現在完了形の継続": {
    normal: "have / has + 過去分詞で、過去から今まで続くことを表します。for や since とよく使います。",
    examples: ["I have lived here for three years."],
    secret: "現在完了は過去と現在のつながりを表します。単なる過去形とは視点が違います。"
  },
  "現在完了形の経験": {
    normal: "have / has + 過去分詞で『〜したことがある』を表します。ever や never とよく使います。",
    examples: ["I have been to Tokyo twice."],
    secret: "経験用法では、回数・ever・never などが目印になります。when と一緒には使いにくいです。"
  },
  "現在完了形の完了": {
    normal: "have / has + 過去分詞で『ちょうど〜したところ』『もう〜した』を表します。just / already / yet と使います。",
    examples: ["I have just finished my homework."],
    secret: "完了用法は過去の動作が現在に影響していることを表します。"
  },
  "疑問詞 + to 動詞の原形": {
    normal: "what to do, where to go のように『何を〜すべきか』を表します。",
    examples: ["I don't know what to do."],
    secret: "疑問詞 + to不定詞は名詞句として働きます。間接疑問文との書き換えが重要です。"
  },
  "It is + 形容詞 + for 人 + to": {
    normal: "It is 形容詞 for 人 to 動詞で『人にとって〜することは…だ』を表します。",
    examples: ["It is important for me to study English."],
    secret: "形式主語 it を使い、真主語である to不定詞句を後ろに置きます。"
  },
  "want 人 to": {
    normal: "want 人 to 動詞の原形で『人に〜してほしい』を表します。",
    examples: ["I want you to help me."],
    secret: "目的語 + to不定詞の構造です。ask / tell などにも発展します。"
  },
  "間接疑問文": {
    normal: "疑問詞 + 主語 + 動詞 の語順で、文の中に疑問の内容を入れます。",
    examples: ["I know where he lives."],
    secret: "間接疑問文では疑問文の語順にしません。do / does / did が消える場合があります。"
  },
  "現在分詞・過去分詞による後置修飾": {
    normal: "名詞の後ろに分詞を置いて、その名詞を説明できます。",
    examples: ["the boy playing soccer", "the book written in English"],
    secret: "現在分詞は能動・進行、過去分詞は受動・完了の意味を持つことが多いです。"
  },
  "主語＋動詞による後置修飾": {
    normal: "名詞の後ろに主語＋動詞を続けて、その名詞を説明することがあります。",
    examples: ["the book I bought yesterday"],
    secret: "関係代名詞が省略された形として考えると理解しやすいです。"
  },
  "関係代名詞": {
    normal: "who, which, that などを使って、名詞を後ろから詳しく説明します。",
    examples: ["I know a boy who can speak English."],
    secret: "関係代名詞節は形容詞節です。先行詞が人か物か、主格か目的格かで形を選びます。"
  },
  "前置詞の使い方": {
    normal: "前置詞は意味だけでなく、動詞や形容詞との組み合わせで覚えることも大切です。",
    examples: ["listen to music", "be good at English"],
    secret: "前置詞は句を作り、文中で副詞・形容詞の働きをします。熟語としてのまとまりも重要です。"
  }
};

Object.assign(MENU_EXPLANATIONS, {
  "be動詞の文①": {
    normal: "I と you を主語にした be動詞の文を扱います。肯定文は『主語 + be動詞 + 説明』、否定文は be動詞の後ろに not、疑問文は be動詞を文のはじめに出します。疑問詞を使う問いも、be動詞の位置を意識して作ります。",
    examples: ["I am a student.", "Are you busy?", "What are you?"],
    secret: "be動詞は主語と補語をつなぐ働きを持ちます。疑問詞がついても、文の骨組みは be動詞の文です。"
  },
  "一般動詞の文①": {
    normal: "I / you を主語にした一般動詞の文を扱います。肯定文では動詞をそのまま使い、否定文では don't、疑問文では Do を使います。疑問詞を使う問いでも、do の後ろの動詞は原形です。",
    examples: ["I study English.", "You don't play tennis.", "What do you study?"],
    secret: "do は文法情報を運ぶ助動詞です。疑問・否定では動詞本体を原形に保つことが重要です。"
  },
  "be動詞の文②": {
    normal: "he / she / this / that を主語にした be動詞の文を扱います。1人・1つのものを表す主語では is を使います。否定文は is not、疑問文は Is を文頭に出します。",
    examples: ["He is busy.", "This is my bag.", "Is she your friend?"],
    secret: "三人称単数の主語と is の対応を、一般動詞の形の変化とつなげて理解します。"
  },
  "一般動詞の文②": {
    normal: "he / she を主語にした一般動詞の文を扱います。肯定文では動詞の形が変わり、疑問文・否定文では does / doesn't を使います。does を使ったあとの動詞は原形に戻します。",
    examples: ["She studies English.", "He doesn't play soccer.", "Does she read books?"],
    secret: "三単現を独立暗記にせず、主語・現在・一般動詞という条件がそろったときの形として扱います。"
  },
  "be動詞のまとめ": {
    normal: "I / you / he / she / this / that を主語にした be動詞の文をまとめます。be動詞は主語によって am / are / is を使い分け、否定文では not を後ろに置き、疑問文では be動詞を文のはじめに出します。",
    examples: ["I am a student.", "You are busy.", "She is kind.", "Is this your bag?"],
    secret: "be動詞は、主語とその説明をつなぐ文の中心です。主語を見て be動詞を決める流れを反射で出せるようにします。"
  },
  "一般動詞の文のまとめ": {
    normal: "I / you / he / she を主語にした一般動詞の文をまとめます。肯定文では主語によって動詞の形を決め、否定文・疑問文では do / does を使います。do / does の後ろは動詞の原形です。",
    examples: ["I play tennis.", "You don't like math.", "She studies English.", "Does he read books?"],
    secret: "一般動詞の文では、主語・現在の文かどうか・肯定文か疑問文か否定文かを順番に見ることが大切です。"
  },
  "名詞・代名詞の基本": {
    normal: "名詞の複数形と代名詞の変化を扱います。2つ以上なら基本は名詞に s をつけます。代名詞は、主語・所有・目的語など文の中の役割によって形が変わります。",
    examples: ["two books", "I like her.", "This is my book."],
    secret: "名詞句の形を整える力は、長い文を読むときの土台になります。"
  },
  "疑問詞を使った疑問文": {
    normal: "what / who / where / when / why / how などを使う疑問文を扱います。疑問詞は文のはじめに置き、その後ろは be動詞の疑問文、または do / does を使う疑問文の形にします。How many、What time、Whose、Which、or疑問文、感嘆文もここで扱います。",
    examples: ["What do you like?", "Where is your bag?", "How many books do you have?"],
    secret: "疑問詞が何をたずねているかによって、文に残る語と消える語が変わります。"
  },
  "基本表現の広がり①": {
    normal: "命令文と can を扱います。命令文は動詞の原形から始め、can の後ろも動詞の原形を使います。どちらも、英語の文を短く正確に作るための基本表現です。",
    examples: ["Open the window.", "Don't run.", "Can you swim?"],
    secret: "命令文の主語は意味上 you です。can は助動詞なので、後ろの動詞に s や過去形をつけません。"
  },
  "存在構文": {
    normal: "There is / There are を使って『〜があります・います』を表します。後ろに来る名詞が単数なら is、複数なら are を使います。否定文、疑問文、How many ... are there? もここで扱います。",
    examples: ["There is a book on the desk.", "There are three pens.", "How many students are there?"],
    secret: "there は形式的な主語で、実際に数を決める中心は後ろの名詞です。"
  },
  "方法をたずねる文": {
    normal: "How do you ...?、How can I / we ...?、Can you ...? のように、方法や手段をたずねる文を扱います。do / can の後ろは動詞の原形です。",
    examples: ["How do you study English?", "How can I get there?", "Can you help me?"],
    secret: "how は『どのように』だけでなく、手段・状態・程度をたずねる疑問詞です。"
  },
  "過去形の基本": {
    normal: "一般動詞の過去形と be動詞の過去形を扱います。一般動詞は played / studied のような過去形、be動詞は was / were を使います。",
    examples: ["I played tennis yesterday.", "She was busy."],
    secret: "過去の否定・疑問では did を使い、動詞は原形に戻ります。"
  },
  "過去・進行形の発展": {
    normal: "be動詞の過去形と過去進行形を扱います。過去進行形は was / were + 動詞のing形で、過去のある時点でしていた途中の動作を表します。",
    examples: ["I was busy yesterday.", "She was reading a book then."],
    secret: "過去の時点を表す語句と組み合わせると、過去進行形の意味がはっきりします。"
  },
  "未来表現": {
    normal: "be going to と will を扱います。どちらも未来を表しますが、be going to は予定・意図、will はその場の意志や未来の見通しを表すことが多いです。疑問文・否定文もセットで練習します。",
    examples: ["I am going to study.", "She will come tomorrow.", "Will you help me?"],
    secret: "未来表現では、主語に合わせた be動詞と、助動詞 will の後ろの原形を区別します。"
  },
  "助動詞・必要を表す文": {
    normal: "can / may / shall / must / have to を扱います。助動詞の後ろは動詞の原形です。have to は意味は助動詞に近いですが、疑問文・否定文では do / does を使います。",
    examples: ["You must study.", "May I come in?", "Do you have to go?"],
    secret: "must not と don't have to は意味が違います。must not は禁止、don't have to は不要です。"
  },
  "不定詞・動名詞": {
    normal: "不定詞は to + 動詞の原形、動名詞は 動詞のing形 です。どちらも『〜すること』を表せますが、使える場所や動詞との相性が違います。不定詞は3用法を整理します。",
    examples: ["I want to read books.", "I enjoy reading books.", "I went there to study."],
    secret: "不定詞は名詞・形容詞・副詞の働きを持ち、動名詞は名詞として働きます。"
  },
  "人にものを渡す・伝える文": {
    normal: "give / show / tell / buy などを使って『人にものを〜する』文を扱います。give 人 物 の形と、give 物 to 人 / buy 物 for 人 の形を整理します。",
    examples: ["I gave him a book.", "She bought me a pen."],
    secret: "第4文型 SVOO と、第3文型への書き換えを対応させます。"
  },
  "前置詞の基本": {
    normal: "場所・時・動詞とセットで使う前置詞を扱います。in / on / at / to / for などは、日本語の助詞と完全には対応しないため、まとまりで覚えることが大切です。",
    examples: ["at school", "on Sunday", "listen to music"],
    secret: "前置詞句は文の中で、場所・時・説明を加える部品として働きます。"
  },
  "接続詞と文をつなぐ表現": {
    normal: "because、that節、I think that ...、I’m sure that ... などを扱います。文と文をつなぐときは、接続詞の後ろにも主語と動詞の組が来ます。",
    examples: ["I think that he is kind.", "I am sure that she is kind."],
    secret: "that節は名詞節として、動詞や形容詞の後ろに置けます。"
  },
  "It is 構文": {
    normal: "It is + 形容詞 + for 人 + to ... を扱います。『人にとって〜することは…だ』という意味です。不定詞を主語にした文との書き換えも練習します。",
    examples: ["It is important for me to study English.", "To study English is important for me."],
    secret: "it は形式主語で、本当の主語は後ろの to不定詞です。"
  },
  "比較": {
    normal: "比較級、最上級、as ... as をまとめて扱います。何と何を比べているのか、同じくらいなのか、一番なのかを見分けます。",
    examples: ["This book is newer than that one.", "This is the most interesting book.", "He is as tall as I."],
    secret: "比較表現では、than / the / as の有無が文の型を決めます。"
  },
  "受け身": {
    normal: "be動詞 + 過去分詞で『〜される』を表します。中2では will be + 過去分詞 は扱わず、現在・過去の受け身、否定文、疑問文、byを使う/使わない受け身を扱います。",
    examples: ["This book is read by many students.", "English is spoken in many countries."],
    secret: "受け身は、動作を受ける側を主語にする表現です。"
  },
  "受け身の発展": {
    normal: "受け身の発展では、will be + 過去分詞、byを使わない受け身の発展を扱います。時制や助動詞が入っても、中心は be + 過去分詞です。",
    examples: ["This room will be cleaned tomorrow.", "French is spoken in Canada."],
    secret: "助動詞・完了・進行と組み合わせた受動態へ発展します。"
  },
  "人やものを説明する文": {
    normal: "call / make / name、make 人 形容詞、make / let / help + 人 + 動詞の原形を扱います。目的語の後ろに説明や動作を続ける形です。",
    examples: ["We call him Ken.", "The news made me happy.", "Let me help you."],
    secret: "SVOCや原形不定詞の考え方につながります。"
  },
  "現在完了": {
    normal: "have / has + 過去分詞で、過去と現在のつながりを表します。継続・経験・完了・現在完了進行形を扱います。",
    examples: ["I have lived here for three years.", "I have been to Tokyo.", "I have just finished my homework."],
    secret: "現在完了は『過去の一点』ではなく、現在との関係を表す表現です。"
  },
  "thatを使う文・間接疑問文": {
    normal: "be glad that ... / be happy that ... / be surprised that ... と間接疑問文を扱います。間接疑問文では『疑問詞 + 主語 + 動詞』の語順になります。",
    examples: ["I am glad that you are fine.", "I know where he lives."],
    secret: "that節も間接疑問文も、文の中で名詞のかたまりとして働くことがあります。"
  },
  "名詞を後ろから説明する文": {
    normal: "現在分詞・過去分詞による後置修飾、名詞の後ろに主語＋動詞が続く文を扱います。英語では、名詞の後ろに説明を足していくことがあります。",
    examples: ["the boy playing soccer", "the book written in English", "the book I bought yesterday"],
    secret: "名詞の後ろから説明を足す考え方は、長い英文を読む土台になります。"
  },
  "不定詞の発展": {
    normal: "疑問詞 + to 動詞、want 人 to、tell / ask 人 to を扱います。to不定詞の前後にどんな語が来るかで意味が変わります。",
    examples: ["I don't know what to do.", "I want you to help me.", "She asked me to wait."],
    secret: "疑問詞 + to不定詞や、人 + to不定詞のかたまりを文中で正しく置くことが大切です。"
  },
  "前置詞の発展": {
    normal: "動詞や形容詞とセットで使う前置詞、前置詞句による説明を扱います。熟語として覚える部分と、文中での働きを見る部分の両方が大切です。",
    examples: ["be interested in music", "be good at English", "the book on the desk"],
    secret: "前置詞句は名詞を説明したり、動作の場所・時・方向を補ったりします。"
  },
  "仮定法": {
    normal: "If I were ..., I would ...、If I could ..., I would ...、I wish I could ... を扱います。現実とは違うことや、実現が難しい願いを表します。",
    examples: ["If I were you, I would study.", "If I could fly, I would go there.", "I wish I could speak English."],
    secret: "仮定法では、現在のことでも過去形を使って距離感を表します。"
  }
});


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
  try {localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));}
  catch {showToastInHint("進捗を保存できませんでした。ブラウザの空き容量を確認してください。");}
}

function init() {
  syncTeacherPackage();
  // 選択した単元の対訳と文型を必要なときに展開する。
  if(location.protocol!=="file:")syncTeacherPackageFromCloud();
  window.addEventListener("storage", event=>{
    if(event.key===TEACHER_PACKAGE_KEY){ syncTeacherPackage(); renderSetup(); }
  });
  resetSelectedUnitsForGrade();
  renderSetup();
  bindEvents();
  updateStartHint();
}

function bindEvents() {
  $("#startBtn")?.addEventListener("click", startGame);
  $("#quickStartBtn")?.addEventListener("click", startGame);
  $("#openSettingsBtn")?.addEventListener("click", openOrderSettings);
  $("#openSettingsInlineBtn")?.addEventListener("click", openOrderSettings);
  $("#quitBtn").addEventListener("click", () => {stopTimer();showScreen("setupScreen");});
  $("#retryBtn").addEventListener("click", () => {
    showScreen("setupScreen");
    renderSetup();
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
  renderGradeButtons();
  renderModeButtons();
  renderLevelButtons();
  renderCupButtons();
  renderTimeButtons();
  renderTeacherSlot();
  renderUnitGroups();
  renderExNotice();
  updateStartHint();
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
  return !!(data && typeof data.secret === "string" && data.secret.trim());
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
    const newest = progress.teacherBank.at(-1);
    slot.innerHTML = `
      <div class="teacher-filled">
        <strong>${count}杯 仕込み済み</strong>
        <p>単元別に「先生の仕込み棚」へ並べています。</p>
        <p class="muted">最新：${escapeHtml(newest?.unit || "追加問題")} / ${escapeHtml(newest?.jp || "")}</p>
      </div>
      <div class="teacher-actions">
        <button class="primary-button" id="selectTeacherUnitBtn" type="button">先生メニューをまとめて選ぶ</button>
        <span class="teacher-selected-pill">${selectedCount}棚 選択中</span>
      </div>
    `;
  }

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
  if(!Wanko.consistent(result))return q;
  if(q.fullSentence!==result.fullSentence || q.blankAnswer!==result.blankAnswer || q.blankSentence!==result.blankSentence){
    result.hint="";
    result.choices=edit.choices || [];
    result.alternatives=[];
    result.explanation="日本語と照らし合わせて、完成した英文の語順と空欄の形を確認しましょう。";
  }
  return result;
}

async function syncTeacherPackageFromCloud() {
  try {
    const response = await fetch(`${TEACHER_CLOUD_ENDPOINT}?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) return;
    const payload = await response.json();
    const packageData = payload && payload.package ? payload.package : payload;
    const local=JSON.parse(localStorage.getItem(TEACHER_PACKAGE_KEY)||"null");
    if(local && (localStorage.getItem("wanko:unsent") || Date.parse(local.updatedAt)>Date.parse(packageData.updatedAt||"1970-01-01")))return;
    localStorage.setItem(TEACHER_PACKAGE_KEY, JSON.stringify(packageData));
    const changed = applyTeacherPackage(packageData, { persistProgress: false });
    if (changed) {

      saveProgress();
      renderSetup();
      updateStartHint();
    }
  } catch (error) {
    console.warn("共有教師データの読み込みに失敗しました。", error);
  }
}

function syncTeacherPackage() {
  try {
    const raw = localStorage.getItem(TEACHER_PACKAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const changed = applyTeacherPackage(parsed, { persistProgress: false });
    if (changed) saveProgress();
  } catch (error) {
    console.warn("教師用データの同期に失敗しました。", error);
  }
}

function applyTeacherPackage(packageData, options = {}) {
  if (!packageData || typeof packageData !== "object") return false;
  let changed = false;

  if (packageData.menuOverrides && typeof packageData.menuOverrides === "object") {
    applyMenuOverrides(packageData.menuOverrides);
    changed = true;
  }

  const source = Array.isArray(packageData) ? packageData : packageData.questions;
  if (Array.isArray(source)) {
    const normalized = source.map(normalizeTeacherQuestion).filter(Boolean);
    progress.teacherBank=normalized;
    changed=true;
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
  Object.entries(menuOverrides).forEach(([unit, override]) => {
    if (!unit || !override || typeof override !== "object") return;
    const current = MENU_EXPLANATIONS[unit] || { normal: "", examples: [], secret: "" };
    const next = { ...current };
    if (typeof override.normal === "string") next.normal = override.normal.trim();
    if (Array.isArray(override.examples)) next.examples = override.examples.map(String).filter(Boolean);
    if (override.secretEnabled === false) {
      next.secret = "";
    } else if (typeof override.secret === "string") {
      next.secret = override.secret.trim();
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
    <strong>EX開放条件</strong><br>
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

  if (state.selectedMode === "kakikiri" && progress.solvedBank.length === 0) {
    if (hint) hint.textContent = "書ききり一杯は、先に他の食べ方で問題を解くと使えるようになります。";
    startButtons.forEach(button => button.disabled = true);
    return;
  }
  if (unitCount === 0 && state.selectedMode !== "kakikiri") {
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
      showToastInHint("書ききり一杯に使える過去問題がありません。先に別のモードで解いてください。");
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
function candidatesFor(unit,level) {
  if(isTeacherUnitSelection(unit)||unit===TEACHER_UNIT_NAME){
    const rows=progress.teacherBank.filter(q=>unit===TEACHER_UNIT_NAME||q.unit===getTeacherUnitName(unit));
    const same=rows.filter(q=>q.level===level);
    return shuffle(same.length?same:rows);
  }
  const grade=Number(Object.keys(GRAMMAR_UNITS).find(g=>GRAMMAR_UNITS[g].includes(unit)));
  if(!grade)return [];
  const catalogue=Wanko.catalogue(unit,grade,level);
  const edits=new Map(progress.editedQuestions.filter(e=>e.unit===unit && (!e.levelScope||e.levelScope==="all"||e.levelScope===level)).map(e=>[e.key,e]));
  const preferred=[],normal=[];
  for(const row of catalogue){
    if(edits.has(row.key)){
      preferred.push(applyEditedQuestionOverride(row));
      edits.delete(row.key);
    }else normal.push(row);
  }
  for(const old of edits.values()){
    const q={...old,id:old.key,level,grade,teacherEdited:true,explanation:"完成文の語順と動詞の形を確認しましょう。"};
    q.blankSentence ||= old.originalBlankSentence;
    q.blankAnswer ||= old.originalBlankAnswer;
    if(Wanko.consistent(q)) preferred.push(q);
  }
  return (function*(){yield* shuffle(preferred);yield* Wanko.varied(normal);})();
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
  for(const q of [...progress.history,...progress.solvedBank,...progress.wrongBank]){
    if(q.fullSentence)ids.add(enId(q.fullSentence));
    if(q.jp)ids.add(jpId(q.jp));
  }
  return ids;
}
function createQuestionSet(count,units,level){
  const selected=units.length?units:GRAMMAR_UNITS[state.selectedGrade];
  let oldData;try{oldData=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");}catch{}
  if(!IS_TEACHER_PREVIEW && Array.isArray(oldData?.textIds))progress.textIds=unique([...oldData.textIds,...(progress.textIds||[])]);
  const used=historyKeys(),result=[],topics=new Map(),similar=new Set(),later=[];
  const prev=new Set(IS_TEACHER_PREVIEW?[]:progress.recentTopics||[]);
  const queues=shuffle(new Set(selected)).map(unit=>candidatesFor(unit,level)[Symbol.iterator]());
  // 場面を優先して分散。代名詞や時刻だけ異なる候補は後に回す。
  function accept(q,pass){
    if(!Wanko.consistent(q)||used.has(jpId(q.jp))||used.has(enId(q.fullSentence)))return false;
    const near=q.form+"|"+q.topic;
    if(q.unit==="It is 構文" && pass<3 && !q.teacherEdited){
      const done=result.filter(x=>x.unit===q.unit);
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
  const choices=ordered.map((q,i)=>({i,q,alt:Wanko.paraphrase(q)})).filter(x=>x.alt);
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
    progress.usedJapaneseSentences=[];
    saveProgress();
  }
  // 近い場面・同じ文型を連続させない。
  const out=[];
  while(ordered.length){
    const last=out.at(-1);
    const i=last?ordered.findIndex(q=>q.form!==last.form&&q.topic!==last.topic):0;
    out.push(...ordered.splice(i<0?0:i,1));
  }
  return out;
}

function getFullWritingQuestions(count) {
  const bank = progress.solvedBank.filter(q => {
    const unitOk = state.selectedUnits.size === 0 || isUnitSelected(q.unit);
    const gradeOk = q.grade <= state.selectedGrade || isUnitSelected(q.unit);
    return unitOk && gradeOk;
  });

  const same=bank.filter(q=>q.level===state.selectedLevel);
  const pool = same.length ? same : bank.length ? bank : progress.solvedBank;
  return shuffle(pool).slice(0, count).map(q => {
    const edited = applyEditedQuestionOverride(q);
    return {
      ...edited,
      id: `full-${edited.id || hashCode(edited.fullSentence)}-${Date.now()}-${Math.random()}`,
      modeSource: edited.modeSource || "past"
    };
  });
}

function renderQuestion() {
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
  if(question.band)$("#questionMeta").textContent+="｜語彙 "+question.band+"程度";

  renderBowls();
  startQuestionTimer();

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
  renderWordGrid();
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
    <div class="result-card"><span>称号</span><strong>${progress.titles.at(-1) || "見習いそば客"}</strong></div>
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
  const exists = progress.solvedBank.some(q => normalize(q.fullSentence) === normalize(question.fullSentence));
  if (exists) return;
  progress.solvedBank.push({
    key:question.key, alternatives:question.alternatives, hint:question.hint, band:question.band, form:question.form, rewrite:question.rewrite,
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
  progress.wrongBank = progress.wrongBank.filter(q => normalize(q.fullSentence) !== target);
}

function saveWrongQuestion(question, userAnswer) {
  const wrongItem = {
    key:question.key, alternatives:question.alternatives, hint:question.hint, band:question.band, form:question.form, rewrite:question.rewrite,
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
  progress.wrongBank = progress.wrongBank.filter(q => normalize(q.fullSentence) !== normalize(question.fullSentence));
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
        <p>条件：うめて一杯30回クリア → 書ききり一杯10回クリア</p>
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
  renderMenuBook();
  $("#modal").showModal();
}

function renderMenuBook() {
  const units = menuBookState.units;
  const total = units.length;
  const index = Math.min(Math.max(menuBookState.index, 0), Math.max(total - 1, 0));
  menuBookState.index = index;
  const unit = units[index];

  if (!unit) {
    $("#modalBody").innerHTML = `
      <div class="unlock-card">
        <h3>表示できるお品書きがありません。</h3>
        <p>単元を選び直してください。</p>
      </div>
    `;
    return;
  }

  $("#modalBody").innerHTML = `
    <div class="book-shell ${menuBookState.secret ? "secret-book" : ""}">
      <div class="book-toolbar">
        <button class="ghost-button" id="bookPrevBtn" type="button" ${index === 0 ? "disabled" : ""}>← 前のお品書き</button>
        <div class="book-page-count">
          <span>${index + 1}</span> / ${total}
        </div>
        <button class="ghost-button" id="bookNextBtn" type="button" ${index === total - 1 ? "disabled" : ""}>次のお品書き →</button>
      </div>

      <article class="book-page">
        <div class="book-corner">${menuBookState.secret ? "裏" : "表"}</div>
        ${renderMenuItem(unit, menuBookState.secret)}
      </article>

      <div class="book-index" aria-label="お品書き一覧">
        ${units.map((item, i) => `
          <button class="book-index-chip ${i === index ? "active" : ""}" type="button" data-menu-index="${i}">
            ${escapeHtml(item)}
          </button>
        `).join("")}
      </div>
    </div>
  `;

  $("#bookPrevBtn")?.addEventListener("click", () => turnMenuPage(-1));
  $("#bookNextBtn")?.addEventListener("click", () => turnMenuPage(1));
  $$("[data-menu-index]").forEach(button => {
    button.addEventListener("click", () => {
      menuBookState.index = Number(button.dataset.menuIndex);
      renderMenuBook();
    });
  });
}

function turnMenuPage(delta) {
  const nextIndex = menuBookState.index + delta;
  if (nextIndex < 0 || nextIndex >= menuBookState.units.length) return;
  menuBookState.index = nextIndex;
  renderMenuBook();
}

function renderMenuItem(unit, secret) {
  const data = MENU_EXPLANATIONS[unit] || {
    normal: "この単元は、文の形・語順・使う場面を確認するメニューです。",
    examples: [],
    secret: ""
  };
  if (secret && !hasSecretMenu(unit)) {
    return `
      <div class="menu-item book-menu-item">
        <p class="mini-label">裏・お品書き</p>
        <h3>${escapeHtml(unit)}</h3>
        <section class="menu-explain-section">
          <h4>準備中</h4>
          <p>この単元の裏・お品書きは、まだ作成されていません。</p>
        </section>
      </div>
    `;
  }
  const sections = buildMenuSections(unit, data, secret);
  const exampleList = data.examples?.length
    ? `<div class="menu-example-box"><h4>例文で確認</h4>${data.examples.map(ex => `<p><code>${escapeHtml(ex)}</code></p>`).join("")}</div>`
    : "";

  return `
    <div class="menu-item book-menu-item">
      <p class="mini-label">${secret ? "裏・お品書き" : "お品書き"}</p>
      <h3>${escapeHtml(unit)}</h3>
      ${sections.map(section => `
        <section class="menu-explain-section">
          <h4>${escapeHtml(section.title)}</h4>
          <p>${escapeHtml(section.body)}</p>
          ${section.points?.length ? `<ul>${section.points.map(point => `<li>${escapeHtml(point)}</li>`).join("")}</ul>` : ""}
        </section>
      `).join("")}
      ${exampleList}
    </div>
  `;
}

function buildMenuSections(unit, data, secret) {
  const baseText = secret ? data.secret : data.normal;
  const form = getUnitForm(unit, secret);
  const mistakes = getUnitMistakes(unit, secret);

  return [
    {
      title: secret ? "発展で押さえること" : "まず押さえること",
      body: baseText,
      points: secret
        ? ["訳だけでなく、文の中で何の働きをしているかを見る。", "同じ日本語でも、英語では語順や品詞が変わることがある。"]
        : ["最初に主語を見て、次に動詞の形を決める。", "肯定文・否定文・疑問文をセットで確認する。"]
    },
    {
      title: "基本の形",
      body: form.body,
      points: form.points
    },
    {
      title: "まちがえやすいところ",
      body: mistakes.body,
      points: mistakes.points
    }
  ];
}

function getUnitForm(unit, secret) {
  const fallback = {
    body: "この単元では、今までに出てきた形を使って英文の骨組みを作ります。まだ後ろの単元で習う形には頼らず、今の文法だけで判断します。",
    points: ["主語を確認する。", "動詞の種類を確認する。", "肯定文・否定文・疑問文の形を分ける。"]
  };

  if (unit === "be動詞の文①") {
    return {
      body: "I am / You are を中心に、be動詞の現在の文を作ります。be動詞は、主語の説明を後ろにつなぐ働きをします。",
      points: ["I なら am、you なら are。", "否定文は am not / are not。", "疑問文は Am I...? / Are you...? の形。"]
    };
  }
  if (unit === "be動詞のまとめ") {
    return {
      body: "be動詞の文では、主語に合わない be動詞を選んだり、疑問文で語順を変え忘れたりしやすいです。",
      points: ["I are ではなく I am。", "You is ではなく You are。", "You are busy? ではなく Are you busy?"]
    };
  }
  if (unit === "一般動詞の文のまとめ") {
    return {
      body: "一般動詞の文では、do / does を使ったあとに動詞を原形に戻すことが大切です。",
      points: ["Does he plays...? ではなく Does he play...?", "She doesn't studies. ではなく She doesn't study.", "Do you likes...? ではなく Do you like...?"]
    };
  }
  if (unit === "一般動詞の文①") {
    return {
      body: "I / You を主語にして、動作を表す一般動詞の文を作ります。否定文や疑問文では do を使います。",
      points: ["肯定文は I play tennis. のように主語 + 動詞。", "否定文は don't + 動詞の原形。", "疑問文は Do you + 動詞の原形...?"]
    };
  }
  if (unit === "be動詞の文②") {
    return {
      body: "He / She / This / That を主語にする be動詞の文です。1人の人や1つのものを説明するときは is を使います。",
      points: ["He is / She is / This is / That is の形。", "否定文は is not。", "疑問文は Is he...? / Is this...? の形。"]
    };
  }
  if (unit === "一般動詞の文②") {
    return {
      body: "He / She を主語にする一般動詞の文です。現在の肯定文では動詞の形が変わり、疑問文・否定文では does を使います。",
      points: ["肯定文では plays / studies のように動詞の形に注意。", "否定文は doesn't + 動詞の原形。", "疑問文は Does he / she + 動詞の原形...?"]
    };
  }
  if (unit === "be動詞のまとめ") {
    return {
      body: "ここまでの be動詞の文をまとめます。am / are / is の使い分け、肯定文・否定文・疑問文の形を一度に確認します。",
      points: ["I am / You are / He is / She is / This is / That is を整理する。", "否定文は be動詞 + not。", "疑問文は be動詞を文のはじめに出す。"]
    };
  }
  if (unit === "一般動詞の文のまとめ") {
    return {
      body: "ここまでの一般動詞の文をまとめます。I / you と he / she で、肯定文・否定文・疑問文の作り方がどう変わるかを確認します。",
      points: ["I / you の疑問文は Do を使う。", "he / she の疑問文は Does を使う。", "don't / doesn't / do / does の後ろは動詞の原形にする。"]
    };
  }
  if (unit === "名詞・代名詞の基本") {
    return {
      body: "名詞が2つ以上あるときは複数形にします。また、代名詞は文の中での役割によって形が変わります。",
      points: ["book → books、box → boxes。", "I / my / me / mine のように形を分ける。", "名詞の前に置く形と、動詞の後ろに置く形を区別する。"]
    };
  }
  if (unit === "疑問詞を使った疑問文") {
    return {
      body: "what / who / where / when / why / how などを文の先頭に置いて、たずねたい内容をはっきりさせます。",
      points: ["疑問詞の後ろは、be動詞の疑問文または do / does を使う疑問文。", "How many は数、What time は時刻、Whose はだれのものかをたずねる。", "or疑問文や感嘆文も、語順とかたまりを意識する。"]
    };
  }
  if (unit === "基本表現の広がり①") {
    return {
      body: "命令文と can を使う文を扱います。命令文は動詞の原形から始め、can の後ろも動詞の原形にします。",
      points: ["命令文：Open the door.", "否定命令：Don't run.", "can：I can swim. / Can you swim?"]
    };
  }
  if (unit === "存在構文") {
    return {
      body: "There is / There are は『〜があります・います』を表します。後ろに来る名詞が単数か複数かで is / are を選びます。",
      points: ["単数：There is a book.", "複数：There are two books.", "疑問文は Is there...? / Are there...?"]
    };
  }
  if (unit === "方法をたずねる文") {
    return {
      body: "How を使って、やり方や方法をたずねます。How do you...? は『どうやって〜しますか』、How can I...? は『どうすれば〜できますか』を表します。",
      points: ["How do you use this?", "How can I open this?", "Can you help me? のような依頼表現も扱う。"]
    };
  }
  if (unit === "現在進行形") {
    return {
      body: "現在進行形は be動詞 + 動詞のing形で、『今〜しているところ』を表します。be動詞は主語に合わせます。",
      points: ["I am studying.", "She is playing tennis.", "否定文は be動詞 + not、疑問文は be動詞を前へ出す。"]
    };
  }
  if (unit === "過去形の基本") {
    return {
      body: "過去のことを表すときは、一般動詞の過去形や be動詞の過去形を使います。",
      points: ["一般動詞は play → played のように変える。", "be動詞：am / is → was、are → were。", "過去を表す語句と一緒に判断する。"]
    };
  }

  if (unit === "過去・進行形の発展") {
    return {
      body: "過去の状態や、過去のある時点でしていた途中の動作を表します。be動詞の過去形と過去進行形を区別します。",
      points: ["I was busy yesterday.", "I was studying then.", "過去進行形は was / were + 動詞のing形。"]
    };
  }
  if (unit === "接続詞 when") {
    return {
      body: "when は『〜するとき』を表し、2つの文をつなぐことができます。when の後ろにも主語と動詞を置きます。",
      points: ["When I got home, I was tired.", "I was happy when I saw her.", "when の節と主文を分けて考える。"]
    };
  }
  if (unit === "未来表現") {
    return {
      body: "未来の予定や意志を表すとき、be going to や will を使います。どちらも後ろは動詞の原形です。",
      points: ["I am going to study.", "I will study.", "will の否定文は will not、疑問文は Will you...?"]
    };
  }
  if (unit === "接続詞 if") {
    return {
      body: "if は『もし〜なら』を表し、条件を表す文を作ります。if の後ろにも主語と動詞を置きます。",
      points: ["If it is sunny, I will play tennis.", "I will help you if I have time.", "条件を表す部分と、結果を表す部分を分ける。"]
    };
  }
  if (unit === "助動詞・必要を表す文") {
    return {
      body: "can / may / shall / must / have to を使い、可能・許可・提案・義務・必要を表します。助動詞の後ろは動詞の原形です。",
      points: ["may は『〜してもよい』。", "must / have to は『〜しなければならない』。", "have to の疑問文・否定文では do / does を使う。"]
    };
  }
  if (unit === "不定詞・動名詞") {
    return {
      body: "不定詞は to + 動詞の原形、動名詞は 動詞のing形 です。どちらも『〜すること』を表すことがあります。",
      points: ["不定詞は to read の形。", "動名詞は reading の形。", "不定詞は『〜するために』『〜するための』の意味でも使う。"]
    };
  }
  if (unit === "人にものを渡す・伝える文") {
    return {
      body: "give / show / tell / buy などは、人とものを続けて置くことができます。だれに、何を、の順番に注意します。",
      points: ["give 人 もの：I gave him a book.", "show 人 もの：She showed me a picture.", "buy 人 もの：I bought her a bag."]
    };
  }
  if (unit === "前置詞の基本") {
    return {
      body: "前置詞は名詞の前に置き、場所・時・動詞とセットの意味を作ります。日本語の助詞と完全には対応しません。",
      points: ["場所は at school / in the park のように表す。", "時は on Sunday / in the morning のように表す。", "listen to / look at のように動詞とセットで覚える。"]
    };
  }
  if (unit === "接続詞と文をつなぐ表現") {
    return {
      body: "because や that を使って文と文をつなぎます。I think that... や I'm sure that... の形も扱います。",
      points: ["because は理由を表す。", "that の後ろには主語と動詞を置く。", "I think that... は『私は〜だと思う』。"]
    };
  }
  if (unit === "It is 構文") {
    return {
      body: "It is + 形容詞 + for 人 + to 動詞の原形で、『人にとって〜することは…だ』を表します。",
      points: ["It is important for me to study English.", "To study English is important. との書き換えも扱う。", "出題では書き換え問題も混ぜる。"]
    };
  }
  if (unit === "比較") {
    return {
      body: "比較級・最上級・as ... as を使って、ものや人の程度を比べます。何と何を比べているかを確認します。",
      points: ["比較級 + than：〜より…。", "the + 最上級：一番…。", "as + 原級 + as：〜と同じくらい…。"]
    };
  }
  if (unit === "受け身") {
    return {
      body: "受け身は be動詞 + 過去分詞で『〜される』を表します。中2では現在・過去の受け身を中心に扱います。",
      points: ["This book is read by many people.", "否定文・疑問文は be動詞の文と同じように作る。", "by を使う場合と使わない場合を分ける。"]
    };
  }

  if (unit === "受け身の発展") {
    return {
      body: "中3では受け身を発展させ、未来の受け身や by を使わない受け身の考え方も扱います。",
      points: ["will be + 過去分詞。", "made in Japan のように by を使わない表現。", "だれがしたかより、何がされたかを中心に見る。"]
    };
  }
  if (unit === "人やものを説明する文") {
    return {
      body: "call / make / name などを使い、人やものをどのように呼ぶか、どのような状態にするかを表します。",
      points: ["call him Ken", "make me happy", "make / let / help + 人 + 動詞の原形。"]
    };
  }
  if (unit === "現在完了") {
    return {
      body: "現在完了は have / has + 過去分詞で、過去と現在のつながりを表します。継続・経験・完了を区別します。",
      points: ["継続では for / since をよく使う。", "経験では ever / never / once / twice をよく使う。", "完了では just / already / yet をよく使う。"]
    };
  }
  if (unit === "関係代名詞") {
    return {
      body: "関係代名詞は、名詞の後ろに説明をつけるために使います。who / which / that を先行詞に合わせて選びます。",
      points: ["人なら who / that を使う。", "ものなら which / that を使う。", "目的格の関係代名詞は省略されることがある。"]
    };
  }
  if (unit === "thatを使う文・間接疑問文") {
    return {
      body: "that を使って気持ちや判断の内容を続けたり、間接疑問文で『何を〜か』『なぜ〜か』を文の一部に入れたりします。",
      points: ["I am glad that you are here.", "I don't know what he likes.", "間接疑問文では 疑問詞 + 主語 + 動詞 の語順。"]
    };
  }
  if (unit === "名詞を後ろから説明する文") {
    return {
      body: "現在分詞・過去分詞・主語＋動詞のかたまりを使い、名詞を後ろから説明します。",
      points: ["the boy playing soccer", "the book written by him", "the book I bought yesterday。"]
    };
  }
  if (unit === "不定詞の発展") {
    return {
      body: "疑問詞 + to 動詞の原形、want 人 to、tell / ask 人 to など、不定詞を使った発展表現を扱います。",
      points: ["what to do", "I want you to help me.", "She asked me to open the door."]
    };
  }
  if (unit === "前置詞の発展") {
    return {
      body: "動詞や形容詞とセットで使う前置詞、前置詞句による説明を扱います。かたまりで意味を取ることが大切です。",
      points: ["be good at", "be interested in", "the book on the desk のように名詞を説明する。"]
    };
  }
  if (unit === "仮定法") {
    return {
      body: "仮定法は、今の事実とは違うことや実現しにくい願いを表します。If I were... / I wish I could... の形を扱います。",
      points: ["If I were you, I would study.", "If I could fly, I would go there.", "I wish I could speak English."]
    };
  }

  return fallback;
}

function getUnitMistakes(unit, secret) {
  if (unit === "be動詞のまとめ") {
    return {
      body: "be動詞の文では、主語に合わない be動詞を選んだり、疑問文で語順を変え忘れたりしやすいです。",
      points: ["I are ではなく I am。", "You is ではなく You are。", "You are busy? ではなく Are you busy?"]
    };
  }
  if (unit === "一般動詞の文のまとめ") {
    return {
      body: "一般動詞の文では、do / does を使ったあとに動詞を原形に戻すことが大切です。",
      points: ["Does he plays...? ではなく Does he play...?", "She doesn't studies. ではなく She doesn't study.", "Do you likes...? ではなく Do you like...?"]
    };
  }
  if (unit === "一般動詞の文①") {
    return {
      body: "do を使ったあとに、動詞を原形にすることを忘れないようにします。I / You の文では、まず do / don't の形を固めます。",
      points: ["Do you likes...? ではなく Do you like...?", "I don't plays. ではなく I don't play."]
    };
  }
  if (unit === "一般動詞の文②") {
    return {
      body: "does / doesn't を使ったあとに、動詞を原形へ戻し忘れるミスが多いです。動詞の形の変化は does が受け持ちます。",
      points: ["Does he plays...? ではなく Does he play...?", "She doesn't studies. ではなく She doesn't study."]
    };
  }
  if (unit.includes("一般動詞") || unit.includes("have to")) {
    return {
      body: "do / does を使ったあとに、動詞を原形へ戻し忘れるミスが多いです。文法の印がどこにあるかを確認します。",
      points: ["Do / Does の後ろは動詞の原形。", "have to の疑問文・否定文でも do / does を使う。"]
    };
  }
  if (unit.includes("be動詞")) {
    return {
      body: "be動詞を入れ忘れる、または一般動詞の文と混ぜるミスが多いです。be動詞の文なのか、一般動詞の文なのかを最初に分けます。",
      points: ["She happy. ではなく She is happy.", "Is she...? / She is not... の語順に注意する。"]
    };
  }
  if (unit.includes("進行形")) {
    return {
      body: "進行形では be動詞を入れ忘れるミスが多いです。ing形だけでは進行形の文になりません。",
      points: ["She playing tennis. ではなく She is playing tennis.", "疑問文・否定文はbe動詞を動かす。"]
    };
  }
  if (unit.includes("助動詞") || unit.includes("can") || unit.includes("will") || unit.includes("must") || unit.includes("may")) {
    return {
      body: "助動詞の後ろに三単現の s や過去形を置いてしまうミスがあります。助動詞の後ろは必ず動詞の原形です。",
      points: ["He can plays. ではなく He can play.", "She will went. ではなく She will go."]
    };
  }
  if (unit.includes("不定詞") || unit.includes("動名詞")) {
    return {
      body: "to の後ろに ing を置いたり、動名詞と現在進行形を混同したりしやすいです。『形』と『働き』を分けて見ます。",
      points: ["to read は to + 原形。", "reading は名詞の働きにも、進行形の一部にもなる。", "like to read / like reading はどちらも使えるが、練習単元に合わせて答える。"]
    };
  }
  if (unit.includes("比較") || unit.includes("最上級") || unit.includes("as ... as")) {
    return {
      body: "more と -er、most と -est を混ぜるミスが多いです。また、比較級には than、最上級には the が必要になることが多いです。",
      points: ["more newer とはしない。", "the most interesting の the を忘れない。", "as interesting as の2つ目の as を忘れない。"]
    };
  }
  return {
    body: "日本語をそのまま英語の順番に置き換えると、語順が崩れやすいです。英語の型に合わせて、必要な語を入れる意識を持ちます。",
    points: ["空欄の前後だけで判断しない。", "主語と動詞の関係を見る。", "時を表す語句や否定語を見落とさない。"]
  };
}

function openStats() {
  $("#modalTitle").textContent = "食べ歩き帳";
  const weakUnits = getWeakUnits(5);
  const unitProgress = getUnitProgress(8);
  const wrongCount = (progress.wrongBank || []).length;
  const teacherCount = progress.teacherBank?.length || 0;
  const exText = IS_TEACHER_PREVIEW ? "教師確認モード" : (progress.exUnlocked ? "開放済み" : `うめて一杯 ${progress.blankClearCount}/30・書ききり一杯 ${progress.fullClearCount}/10`);
  const totalAnswers = progress.history.length;
  const correctAnswers = progress.history.filter(item => item.isCorrect).length;
  const totalRate = totalAnswers ? Math.round((correctAnswers / totalAnswers) * 100) : 0;
  const titleText = progress.titles.length ? progress.titles.at(-1) : "見習いそば客";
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
          <div><h3>おかわり場</h3><p>間違えた問題だけを、あとから復習できます。</p></div>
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
          <div class="menu-mini-card"><span>復習待ち</span><strong>${wrongCount}</strong></div>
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
  const bank = progress.wrongBank || [];
  if (!bank.length) return;
  $("#modal").close();
  resetGameState();
  state.reviewMode = true;
  state.selectedMode = "umete";
  state.questions = shuffle(bank).slice(0, state.selectedCups).map(applyEditedQuestionOverride).map(q => ({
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
    if(!word||seen.has(normalize(word)))return;
    seen.add(normalize(word));extras.push(word);
  };
  if(question.unit==="be動詞の文①"){include("am");include("are");}
  const primary=(question.choices||[]).flatMap(tokenize);
  const near={am:["are","is"],is:["are","am"],are:["is","am"],was:["were","is"],were:["was","are"],
    have:["has","had"],has:["have","had"],do:["does","did"],does:["do","did"],did:["do","does"],
    "don't":["doesn't"],"doesn't":["don't"],will:["would"],would:["will"],can:["could"],could:["can"],
    to:["for"],for:["to"],in:["on","at"],as:["than"],than:["as"],who:["which"],which:["who"]};
  const early=question.unit==="一般動詞の文①"||question.unit==="be動詞の文①";
  const similar=early?[]:required.flatMap(w=>near[w.toLowerCase()]||[]).filter(w=>primary.includes(w));
  shuffle(similar).slice(0,1).forEach(include);
  shuffle(primary).forEach(include);
  if(!early)shuffle(getUnitChoiceDistractors(question)).forEach(include);
  (early?["I","you","we","not","do","are"]:["not","to","is","are","do","for","the","will","of","at"]).forEach(include);
  const amount=3+(["large","extra"].includes(question.level)?1:0);
  return shuffle([...required,...extras.slice(0,amount)]);
}

function getUnitChoiceDistractors(question) {
  const unit = question.unit || "";
  const level = question.level || "small";
  const words = [];

  if (unit.includes("be動詞") || unit.includes("進行形")) words.push("am", "is", "are", "was", "were", "be", "being");
  if (unit.includes("一般動詞") || unit.includes("過去形")) words.push("do", "does", "did", "don't", "doesn't", "didn't");
  if (unit.includes("疑問詞") || unit.includes("間接疑問文")) words.push("what", "who", "where", "when", "why", "how", "which", "whose");
  if (unit.includes("助動詞") || unit.includes("未来")) words.push("can", "could", "will", "would", "must", "may", "shall", "should");
  if (unit.includes("不定詞") || unit.includes("It is")) words.push("to", "for", "of", "it", "important", "easy", "difficult");
  if (unit.includes("動名詞")) words.push("reading", "playing", "studying", "to", "read", "play", "study");
  if (unit.includes("接続詞") || unit.includes("that")) words.push("that", "because", "when", "if", "and", "but");
  if (unit.includes("比較")) words.push("more", "most", "than", "as", "the", "better", "best");
  if (unit.includes("受け身")) words.push("is", "are", "was", "were", "by", "be", "been");
  if (unit.includes("関係代名詞")) words.push("who", "which", "that", "where", "what");
  if (unit.includes("仮定法")) words.push("if", "were", "could", "would", "wish", "was", "will");

  if (level === "large" || level === "extra") words.push("been", "being", "would", "could", "should", "whether");
  return words;
}

function getSortDistractors(question) {
  const tokens = tokenize(question.fullSentence.replace(/[.?!]/g, ""));
  if(question.unit==="一般動詞の文①")return ["not","we"].filter(t=>!tokens.includes(t));
  const distractors = [];
  if (tokens.includes("is")) distractors.push("are");
  if (tokens.includes("are")) distractors.push("is");
  if (tokens.includes("does")) distractors.push("do");
  if (tokens.includes("do")) distractors.push("does");
  if (tokens.includes("to")) distractors.push("for");
  if (tokens.includes("have")) distractors.push("has");
  if (distractors.length < 2) distractors.push(pick(["not", "very", "there", "at", "on"]));
  return unique(distractors).slice(0, state.selectedLevel === "extra" ? 3 : 2);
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
