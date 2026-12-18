"use strict";
// 英文法わんこそば 3.25　出題・編集共通の対訳データと文型。
// 各場面の目的語と動詞は対で扱う。 [ ] は採点対象。離れた空欄も記述順に展開する。
globalThis.Wanko = (() => {
  const levels = ["small","medium","large","extra"];
  const bands = ["英検5〜4級","英検3級","英検準2級","英検2級"];
  const cap = s => s[0].toUpperCase()+s.slice(1);
  const split = s => s.trim().split(/\s+/).filter(Boolean);
  const rows = s => s.trim().split(/\s*\n\s*/).map(x=>x.split("|"));
  const pairs = s => s.split(";").map(x=>x.split("|"));
  const people = rows(`I|私|am|was|me|my|mine
you|あなた|are|were|you|your|yours
we|私たち|are|were|us|our|ours
he|彼|is|was|him|his|his
she|彼女|is|was|her|her|hers
they|彼ら|are|were|them|their|theirs
Ken|ケン|is|was|Ken|Ken's|Ken's
Yui|ユイ|is|was|Yui|Yui's|Yui's
my brother|私の兄|is|was|my brother|my brother's|my brother's
my sister|私の姉|is|was|my sister|my sister's|my sister's`)
    .map(([s,j,be,was,o,own,mine],i)=>({s,S:cap(s),j,be,was,o,own,mine,i,one:be==="is",have:be==="is"?"has":"have"}));

  // 原形、三人称単数、過去、過去分詞、現在分詞、目的語、日本語（辞書形・連用形・て形）。
  const actionSets = [
  `play|plays|played|played|playing|tennis|テニスをする|テニスをし|テニスをして
read|reads|read|read|reading|a book|本を1冊読む|本を1冊読み|本を1冊読んで
write|writes|wrote|written|writing|a letter|手紙を書く|手紙を書き|手紙を書いて
listen to|listens to|listened to|listened to|listening to|music|音楽を聴く|音楽を聴き|音楽を聴いて
watch|watches|watched|watched|watching|a movie|映画を見る|映画を見|映画を見て
study|studies|studied|studied|studying|English|英語を勉強する|英語を勉強し|英語を勉強して
make|makes|made|made|making|a cake|ケーキを作る|ケーキを作り|ケーキを作って
wash|washes|washed|washed|washing|the dishes|食器を洗う|食器を洗い|食器を洗って
draw|draws|drew|drawn|drawing|a picture|絵を描く|絵を描き|絵を描いて
play|plays|played|played|playing|the piano|ピアノを弾く|ピアノを弾き|ピアノを弾いて
take|takes|took|taken|taking|pictures|写真を撮る|写真を撮り|写真を撮って
sing|sings|sang|sung|singing|a song|歌を歌う|歌を歌い|歌を歌って
clean|cleans|cleaned|cleaned|cleaning|the room|部屋を掃除する|部屋を掃除し|部屋を掃除して
look at|looks at|looked at|looked at|looking at|the map|地図を見る|地図を見|地図を見て
practice|practices|practiced|practiced|practicing|soccer|サッカーの練習をする|サッカーの練習をし|サッカーの練習をして
feed|feeds|fed|fed|feeding|the cats|猫たちにえさをやる|猫たちにえさをやり|猫たちにえさをやって`,
  `collect|collects|collected|collected|collecting|stamps|切手を集める|切手を集め|切手を集めて
look after|looks after|looked after|looked after|looking after|the rabbits|ウサギたちの世話をする|ウサギたちの世話をし|ウサギたちの世話をして
prepare|prepares|prepared|prepared|preparing|a speech|スピーチの準備をする|スピーチの準備をし|スピーチの準備をして
bake|bakes|baked|baked|baking|cookies|クッキーを焼く|クッキーを焼き|クッキーを焼いて
carry|carries|carried|carried|carrying|the boxes|箱を運ぶ|箱を運び|箱を運んで
send|sends|sent|sent|sending|a message|メッセージを送る|メッセージを送り|メッセージを送って
practice|practices|practiced|practiced|practicing|the guitar|ギターを練習する|ギターを練習し|ギターを練習して
listen to|listens to|listened to|listened to|listening to|the news|ニュースを聞く|ニュースを聞き|ニュースを聞いて
paint|paints|painted|painted|painting|the fence|柵にペンキを塗る|柵にペンキを塗り|柵にペンキを塗って
build|builds|built|built|building|a model|模型を作る|模型を作り|模型を作って
check|checks|checked|checked|checking|the schedule|予定を確認する|予定を確認し|予定を確認して
choose|chooses|chose|chosen|choosing|a present|プレゼントを選ぶ|プレゼントを選び|プレゼントを選んで
plan|plans|planned|planned|planning|a trip|旅行の計画を立てる|旅行の計画を立て|旅行の計画を立てて
plant|plants|planted|planted|planting|flowers|花を植える|花を植え|花を植えて
pick up|picks up|picked up|picked up|picking up|trash|ごみを拾う|ごみを拾い|ごみを拾って
solve|solves|solved|solved|solving|math problems|数学の問題を解く|数学の問題を解き|数学の問題を解いて`,
  `repair|repairs|repaired|repaired|repairing|bicycles|自転車を修理する|自転車を修理し|自転車を修理して
design|designs|designed|designed|designing|websites|ウェブサイトをデザインする|ウェブサイトをデザインし|ウェブサイトをデザインして
compare|compares|compared|compared|comparing|prices|価格を比較する|価格を比較し|価格を比較して
translate|translates|translated|translated|translating|articles|記事を翻訳する|記事を翻訳し|記事を翻訳して
interview|interviews|interviewed|interviewed|interviewing|local farmers|地元の農家の人たちに取材する|地元の農家の人たちに取材し|地元の農家の人たちに取材して
organize|organizes|organized|organized|organizing|sports events|スポーツ大会を企画する|スポーツ大会を企画し|スポーツ大会を企画して
prepare for|prepares for|prepared for|prepared for|preparing for|a debate|討論の準備をする|討論の準備をし|討論の準備をして
deliver|delivers|delivered|delivered|delivering|packages|小包を配達する|小包を配達し|小包を配達して
record|records|recorded|recorded|recording|interviews|インタビューを録音する|インタビューを録音し|インタビューを録音して
measure|measures|measured|measured|measuring|the temperature|温度を測る|温度を測り|温度を測って
collect|collects|collected|collected|collecting|donations|寄付金を集める|寄付金を集め|寄付金を集めて
recycle|recycles|recycled|recycled|recycling|plastic bottles|ペットボトルをリサイクルする|ペットボトルをリサイクルし|ペットボトルをリサイクルして
guide|guides|guided|guided|guiding|foreign visitors|外国からの観光客を案内する|外国からの観光客を案内し|外国からの観光客を案内して
advertise|advertises|advertised|advertised|advertising|local products|地元の特産品を宣伝する|地元の特産品を宣伝し|地元の特産品を宣伝して
search for|searches for|searched for|searched for|searching for|information online|インターネットで情報を探す|インターネットで情報を探し|インターネットで情報を探して
edit|edits|edited|edited|editing|videos|動画を編集する|動画を編集し|動画を編集して`,
  `analyze|analyzes|analyzed|analyzed|analyzing|survey results|調査結果を分析する|調査結果を分析し|調査結果を分析して
evaluate|evaluates|evaluated|evaluated|evaluating|new proposals|新しい提案を評価する|新しい提案を評価し|新しい提案を評価して
monitor|monitors|monitored|monitored|monitoring|air quality|大気の状態を監視する|大気の状態を監視し|大気の状態を監視して
investigate|investigates|investigated|investigated|investigating|the causes of pollution|汚染の原因を調査する|汚染の原因を調査し|汚染の原因を調査して
examine|examines|examined|examined|examining|historical documents|歴史資料を調べる|歴史資料を調べ|歴史資料を調べて
conduct|conducts|conducted|conducted|conducting|scientific experiments|科学実験を行う|科学実験を行い|科学実験を行って
develop|develops|developed|developed|developing|educational software|教育用ソフトを開発する|教育用ソフトを開発し|教育用ソフトを開発して
estimate|estimates|estimated|estimated|estimating|production costs|生産費を見積もる|生産費を見積もり|生産費を見積もって
inspect|inspects|inspected|inspected|inspecting|safety equipment|安全装置を点検する|安全装置を点検し|安全装置を点検して
distribute|distributes|distributed|distributed|distributing|emergency supplies|緊急支援物資を配る|緊急支援物資を配り|緊急支援物資を配って
promote|promotes|promoted|promoted|promoting|renewable energy|再生可能エネルギーの普及を進める|再生可能エネルギーの普及を進め|再生可能エネルギーの普及を進めて
respond to|responds to|responded to|responded to|responding to|customer complaints|顧客からの苦情に対応する|顧客からの苦情に対応し|顧客からの苦情に対応して
calculate|calculates|calculated|calculated|calculating|energy consumption|エネルギー消費量を計算する|エネルギー消費量を計算し|エネルギー消費量を計算して
discuss|discusses|discussed|discussed|discussing|environmental issues|環境問題について議論する|環境問題について議論し|環境問題について議論して
review|reviews|reviewed|reviewed|reviewing|safety regulations|安全規則を見直す|安全規則を見直し|安全規則を見直して
search for|searches for|searched for|searched for|searching for|alternative solutions|別の解決策を探す|別の解決策を探し|別の解決策を探して`
  ].map(set=>rows(set).map(([v,vs,past,pp,ing,obj,j,stem,te],i)=>({
    v,vs,past,pp,ing,obj,j,stem,te,i,ta:te.replace(/て$/,"た").replace(/で$/,"だ"),en:v+" "+obj,
    forms:[v,vs,past,ing,pp].map(s=>split(s)[0])
  })));

  // 身分、場所、物（単数・複数・日本語・助数詞・目的語に合う受け身）。
  const roles=[
    "student|学生;teacher|先生;singer|歌手;doctor|医者;tennis player|テニス選手;dancer|ダンサー;cook|料理人;swimmer|水泳選手;farmer|農家の人;music teacher|音楽の先生",
    "nurse|看護師;pilot|パイロット;driver|運転手;violinist|バイオリン奏者;artist|芸術家;tour guide|観光ガイド;member of the team|チームの一員;police officer|警察官;writer|作家;shop owner|店主",
    "photographer|写真家;engineer|技術者;reporter|記者;translator|翻訳家;designer|デザイナー;exchange student|交換留学生;volunteer guide|ボランティアガイド;coach|コーチ;researcher|研究者;manager|管理職",
    "representative|代表者;scientist|科学者;journalist|報道記者;specialist|専門家;lawyer|弁護士;architect|建築家;interpreter|通訳者;government official|政府職員;consultant|コンサルタント;environmental expert|環境の専門家"
  ].map(pairs);
  const places=[
    "park|公園;library|図書館;school|学校;station|駅;pool|プール;store|店;zoo|動物園;beach|海辺;hotel|ホテル;bus stop|バス停",
    "museum|博物館;airport|空港;theater|劇場;hospital|病院;post office|郵便局;bookstore|書店;stadium|競技場;castle|城;shopping mall|ショッピングモール;art gallery|美術館",
    "factory|工場;university|大学;city hall|市役所;community center|公民館;entrance|入り口;harbor|港;concert hall|コンサートホール;market|市場;bridge|橋;tower|塔",
    "research center|研究センター;international airport|国際空港;construction site|工事現場;exhibition hall|展示会場;recycling center|リサイクル施設;embassy|大使館;power plant|発電所;emergency shelter|避難所;conference center|国際会議場;nature reserve|自然保護区"
  ].map(pairs);
  const items=[
    `book|books|本|冊|written|書かれ
bag|bags|かばん|個|made|作られ
box|boxes|箱|個|made|作られ
photo|photos|写真|枚|taken|撮られ
picture|pictures|絵|枚|drawn|描かれ
letter|letters|手紙|通|written|書かれ
card|cards|カード|枚|made|作られ
doll|dolls|人形|体|made|作られ
watch|watches|腕時計|個|made|作られ
map|maps|地図|枚|drawn|描かれ`,
    `ticket|tickets|チケット|枚|sold|販売され
magazine|magazines|雑誌|冊|sold|販売され
model|models|模型|個|built|作られ
camera|cameras|カメラ|台|used|使われ
dictionary|dictionaries|辞書|冊|used|使われ
stamp|stamps|切手|枚|sold|販売され
poster|posters|ポスター|枚|made|作られ
notebook|notebooks|ノート|冊|used|使われ
key|keys|鍵|本|found|見つけられ
newspaper|newspapers|新聞|部|sold|販売され`,
    `document|documents|書類|通|checked|確認され
article|articles|記事|本|written|書かれ
envelope|envelopes|封筒|枚|sent|送られ
package|packages|小包|個|delivered|配達され
product|products|製品|個|designed|設計され
brochure|brochures|パンフレット|冊|printed|印刷され
report|reports|報告書|通|written|書かれ
invitation|invitations|招待状|通|sent|送られ
painting|paintings|絵画|点|sold|販売され
battery|batteries|電池|個|replaced|交換され`,
    `proposal|proposals|提案書|通|reviewed|検討され
application form|application forms|申請書|通|submitted|提出され
contract|contracts|契約書|通|signed|署名され
survey form|survey forms|調査票|枚|distributed|配布され
certificate|certificates|証明書|通|issued|発行され
instruction manual|instruction manuals|操作説明書|冊|revised|改訂され
sample|samples|試料|個|examined|検査され
device|devices|装置|台|tested|試験され
advertisement|advertisements|広告|枚|printed|印刷され
financial report|financial reports|財務報告書|通|published|公表され`
  ].map(s=>rows(s).map(([n,pl,j,c,pp,pj],i)=>({n,pl,j,c,pp,pj,i})));
  const units = {
    1: [
      "be動詞の文①", "一般動詞の文①", "be動詞の文②", "一般動詞の文②", "be動詞のまとめ", "一般動詞の文のまとめ",
      "名詞・代名詞の基本", "疑問詞を使った疑問文", "基本表現の広がり①", "存在構文", "方法をたずねる文", "現在進行形", "過去形の基本"
    ],
    2: [
      "過去・進行形の発展", "接続詞 when", "未来表現", "接続詞 if", "助動詞・必要を表す文", "不定詞・動名詞",
      "人にものを渡す・伝える文", "前置詞の基本", "接続詞と文をつなぐ表現", "It is 構文", "比較", "受け身"
    ],
    3: [
      "受け身の発展", "人やものを説明する文", "現在完了", "関係代名詞", "thatを使う文・間接疑問文", "名詞を後ろから説明する文",
      "不定詞の発展", "前置詞の発展", "仮定法"
    ]
  };
  // 学年内の順も含む。語彙の難易度はこの判定に使わない。
  const order=Object.values(units).flat();
// 特盛りの問題・解説と裏のお品書きは同じ単元表を参照する。
// 各行はテーマ、形、表のお品書きへの補足、意味と組み立て方、見分け方、誤答候補。
const lessons=rows(`be と「すること」|主語 ＋ be ＋ to ＋ 原形|「私は」なら I を書き、すぐ後ろに am を置きます。「あなたは」「私たちは」には are。場所を続けてもこの組み合わせは同じです。|I am a student. の a student と同じ位置に、目標や役割の中身を置けます。「私の目標＝〜すること」と等号で考え、内容を to から始めます。|My goal の中心は単数の goal。持ち主が I でも am にはなりません。to の次は原形です。|am are be was for doing
以前の習慣|used to ＋ 原形 / did not use to ＋ 原形|ふだんの行動を表す文では動詞をそのまま置きます。否定では動詞の前に don’t を入れ、疑問では Do を主語の前へ移します。|過去に繰り返し、今は変わったことを表します。「以前は〜していた」は used to。その時だけしたことには普通の過去形を使います。|did が過去を引き受けたら use に戻します。be used to doing は「〜に慣れている」という別の表現です。|use used using is did was
可能性と確実性|be likely / certain ＋ to ＋ 原形|人物は he / she、指し示すものは this / that。どれも一人・一つなので is。尋ねるときは Is を前へ出します。|She is careful. と同じ位置に likely や certain を置き、その後に「何をしそうか」を to で足します。likely は見込み、certain は強い確信です。|likely はここでは形容詞です。She likely to ... として is を落とさないようにします。|are be was for that likely certain
ひとまとまりの主語|Each of ＋ 複数名詞 ＋ 単数の動詞|肯定文で he plays としたら、疑問文では Does he play ...?。三人称単数の印は does に移るので play に戻ります。|前置詞 of の直後にある複数名詞をいったん隠します。Each は「一人ひとり」、One は「一人」。どちらも主語の中心は単数です。|直前の members の s に惑わされないこと。否定文を作るときも does not ＋ 原形です。|do does have are of from
時制と態に合わせる be|be responsible for / be required to|am・is・are は、主語で選びます。次に否定なら not、疑問なら主語と be の順を逆にします。|responsible は責任がある状態。required は「求められている」という受け身です。主語の役割を見分けてから、be の数と時制を決めます。|責任の内容は前置詞 for ＋ ing形、求められた行動は to ＋ 原形。後ろの形までを一組にします。|is was were be for to of
一般動詞を強調する do|do / does / did ＋ 原形|主語と動詞を一組で確認します。I / you / we と he / she では、疑問文と否定文の助け役も変わります。|相手の予想や疑いに対して「確かに〜する」「実際に〜した」と強めるとき、肯定文でも動詞の直前に do 系の語を置きます。|現在の she は does、過去なら主語に関係なく did。その後の動詞は時制の印を重ねず原形にします。|do does did has was been
同じものか、別のものか|it / one / another|人を表す語は置く場所で変えます。文の主語は she、名詞の前は her、動詞の後ろは her、「彼女のもの」は hers です。|同じものをもう一度指すなら it。同じ種類のものを一つなら one。さらに別の一つなら another。対象を指で示せるか考えます。|the other は二つのうち残った一つ。前に出た名詞が単数でも、何を指すかで代名詞が変わります。|it one another other ones them
疑問詞を含む挿入疑問|疑問詞 ＋ do you think ＋ 主語 ＋ 動詞|聞きたい情報を最初に置きます。何冊なら How many books をまとめて前へ。その後は普段の疑問文と同じ語順です。|まず「いつ〜すると思いますか」から「と思いますか」を外します。聞きたい時を先頭に出し、do you think を入れ、残りは主語から並べます。|後半を will they にすると疑問の語順が二重になります。do you think の後ろは they will です。|does did thinks will do is
命令文から条件と結果へ|命令文 ＋ and / or ＋ 主語 ＋ will …|命令文は原形で始めます。禁止は Don’t を足します。can の文では主語が誰でも動詞の原形を選びます。|命令に従った結果が続くなら and、従わなかった結果が続くなら or。「そうすれば」「さもないと」のどちらに当たるかを考えます。|or を「または」と機械的に訳さず、前半をしない場合に後半が起こるかを確かめます。|and or if but would can
存在と見込み|There seems to be / There used to be|先に場所を探し、次にそこにある物を数えます。１つなら There is、２つ以上なら There are。疑問文は Is / Are から始めます。|There is の is を seem to be に替えると「あるようだ」。以前だけあったものは used to be で表します。|後ろが単数なら seems、複数なら seem。どちらも to の次は be のままです。|seem seems is are been to
手段を説明する|by ＋ ing形 / without ＋ ing形|How do you ...? はいつもの方法、How can I ...? は自分に可能な方法を聞きます。主語を決めてから選びます。|「どうやって」への答えは by ＋ ing形で表せます。ある手段を使わずに行うときは without ＋ ing形に変えます。|by も without も前置詞です。動詞の意味を続けるなら、名詞の働きをする ing形にします。|by without for to through with
進行中の受け身|am / is / are ＋ being ＋ 過去分詞|今している動作を見つけて ing形にし、その前に主語に合う be を置きます。否定の not は be のすぐ後ろです。|「今している」と「今されている」を区別します。受け身の be ＋ 過去分詞の be を進行形にすると、is being ＋ 過去分詞になります。|being は進行中、been は完了形で使います。最初の be を主語に合わせることも忘れずに。|is are was being been be
過去より前の出来事|had ＋ 過去分詞|昨日や先週などの時を確認します。一般動詞の否定は didn’t ＋ 原形。be動詞のときは was / were の後ろに not です。|過去の出来事が二つあるとき、基準となる過去を決めます。その時点ですでに済んでいたことには had ＋ 過去分詞を使います。|日本語に出てくる順で決めず、先に起きた動作を確認します。主語が一人でも複数でも had です。|had have has did was been
過去のある時点までの継続|had been ＋ ing形|ある時点で進行中なら was / were ＋ ing形です。過去の状態だけなら was / were の後ろに状態や場所を続けます。|過去の基準点からさらに前へさかのぼります。「そのときまでずっと作業していた」なら進行形の be を過去完了の had been にします。|was doing はその瞬間の様子です。had been doing はその時点までの長さや積み重ねを意識します。|was were have had being been
時を表す接続表現|as soon as / by the time|when の直後には「いつ」の内容を主語から書きます。文頭に when のまとまりを置いた場合は、区切りにコンマを打ちます。|直後の行動なら as soon as「〜するとすぐに」。完了の期限なら by the time「〜するころまでに」を使います。|未来の話でも時を表す節は現在形にします。未来を表す will は結果を述べる側に置きます。|as soon when until by time that
未来の途中と完了|will be ＋ ing形 / will have ＋ 過去分詞|will の後ろは原形。be going to は予定を表すときによく使います。主語が変わると最初の be も変わります。|明日のある時刻に作業中なら未来進行形。その時刻までに済んでいるなら未来完了形。時刻を点と見て、動作がその点と重なるかを考えます。|at は時点、by は期限。will の直後は原形なので、主語が she でも be / have を使います。|is has be have been being
条件を絞る|unless / as long as|「もし」に続く条件と、その結果を分けます。明日のことでも if の直後の節は現在形です。|unless は「〜しない限り」で if ... not に近い意味。as long as は「〜するという条件で」。条件の肯定・否定を先に確かめます。|unless の中にさらに not を加えると条件が逆転します。未来の条件にも通常は現在形を使います。|unless if as long until when
過去への判断|should have / must have ＋ 過去分詞|must not は禁止、don’t have to は不要。「してはいけない」と「しなくてもいい」を言い分けます。|もう変えられない過去に対し、should have は「すればよかった」、must have は「したに違いない」。判断の種類を最初に選びます。|助動詞の後ろに過去形は置きません。have は原形、その後の動詞を過去分詞にします。|should must have has had ought
行動を覚えているか|remember doing / remember to do|「〜したい」なら want to do、「〜するのを楽しむ」なら enjoy doing。どの動詞の後ろかで形を選びます。|すでにした行動の記憶なら remember doing。これからすることを忘れないなら remember to do。思い出す時点に対する前後関係が鍵です。|remembered to do は忘れずに実行したという意味。過去形の remembered だけで後ろを ing形と決めないようにします。|remember remembered remembering to for of
伝える相手と内容|explain 内容 to 人 / provide 人 with 物|give 人 物 の順では、受け取る人を先に置きます。give 物 to 人 の順なら to で受け手を示します。|似た意味でも動詞によって語順が異なります。explain は内容を先に、provide A with B は受け取る人を先に置きます。|explain me ... とはしません。「私に」は to me。provide の場合は人の後ろの with が目印です。|to for with about of from
期限と継続|by / until / no later than|時刻は at、曜日は on、月や年は in。場所の前置詞は、地点・面・空間のどれを意識するかで判断します。|期限までのどこかで一度完了するなら by。状態や行動がその時刻まで続くなら until。no later than は最終期限をはっきり示します。|「まで」と「までに」の違いに注目。提出は完了する動作、待つことは続く動作として考えます。|by until since for later earlier than
譲歩の表し方|although ＋ 文 / despite ＋ 名詞|because で理由を述べ、think that の後ろには考えた内容を書きます。どちらも後ろに主語と動詞のそろった文が続きます。|予想に反する結果を伝えるとき、後ろが主語と動詞なら although、名詞のまとまりなら despite。「〜にもかかわらず」は共通です。|although と but を同じ文の二つの節の先頭に重ねません。despite の直後には of を置きません。|although despite because of but however
形式主語と人の評価|It is ＋ 形容詞 ＋ of / for 人 ＋ to …|長い to 以下を最後に移し、先頭に It を置きます。「だれがするか」は for 人 で示します。|親切、賢明など行動から人を評価するときは of。行動自体の難しさや必要性を述べるときは for を使います。|You are kind. と言い換えられるなら of you。必要なのは行動であれば necessary for you です。|of for with by to on
比較の強調と倍数|much ＋ 比較級 / twice as … as|二つの差は比較級 ＋ than、同程度なら as ＋ 原級 ＋ as、集団の一番なら the ＋ 最上級で示します。|差が大きいときは比較級の前に much を置きます。「２倍」は twice を as ... as の前へ。何と何を比べるかをそろえます。|比較級を very で強めません。twice as の後ろに置くのは比較級ではなく原級です。|much very more as than twice
完了した受け身|has / have been ＋ 過去分詞|主語が動作を受ける側なら、be動詞の後ろに過去分詞を置きます。だれがしたかを示す場合は by を使います。|今の結果に注目した「もう〜された」です。受け身の be を現在完了にし、has been または have been の後ろに動作の過去分詞を続けます。|主語と数を合わせるのは最初の has / have。been を省くと、主語が動作を行う意味に変わります。|has have is was been being

助動詞と過去の受け身|should / must ＋ have been ＋ 過去分詞|未来の受け身は will be ＋ 過去分詞。will のすぐ後ろは be の原形で、次の動詞がされる内容を表します。|過去にされるべきだったなら should、されたに違いないなら must。過去を表す have と、受け身に必要な been を順に続けます。|助動詞 → 完了 → 受け身の順を守ります。should be done と should have been done では、基準の時が違います。|should must have has be been being
人に頼んでしてもらう|have / get ＋ 物 ＋ 過去分詞|make 人 形容詞 では「人＝その状態」、let 人 原形 では「人がその動作をする」という関係を読み取ります。|自分の代わりにだれかに作業をしてもらうとき、have や get の後ろに作業の対象を置き、対象が何をされるかを過去分詞で示します。|have 人 do と have 物 done を比べます。人は行う側、物はされる側なので最後の形が変わります。|had got have has was were
完了形と経験の回数|This is the first / second time ＋ 主語 ＋ have / has ＋ 過去分詞|過去のある時から今までをつなぐのが現在完了。期間なら for、始まりの時点なら since を使います。|「今回で初めて」「今回で２度目」は、今までに何回したかを数えます。This is の後ろで回数を示し、経験の中身を現在完了で続けます。|前半の is を後半に引きずらないこと。後半の助動詞は実際に経験した人に合わせます。|has have had did is was
所有と場所の関係詞|whose ＋ 名詞 / where ＋ 完全な文|人には who、物には which を使って名詞を後ろから説明します。後ろの文に主語がないか、目的語がないかを見ます。|「その人の報告書」なら his / her report の所有部分を whose にします。場所で起きたことを述べるなら、そこでという意味の where を使います。|where の後ろには主語・動詞・必要な目的語がそろいます。whose の直後には必ず所有される名詞が続きます。|who whom whose where which that
答えが二択の間接疑問|whether / if ＋ 主語 ＋ 動詞|文の中に疑問文を入れるときは、疑問詞の後ろを「主語＋動詞」に戻します。文全体が質問なら末尾に ? を付けます。|はい・いいえで答えられる内容を「〜かどうか」として埋め込むときは whether や if を使います。選択肢を明示するなら whether or not が便利です。|whether or not の語順なら先頭は whether。後ろで did they や will she と倒置しません。|whether if that what or not
分詞構文と動作の順序|Having ＋ 過去分詞 / 過去分詞から始まる句|名詞の後ろで、その名詞がする動作は ing形、される動作は過去分詞。どちらも直前の名詞に戻して読みます。|分詞のまとまりを文頭に置き、主節の状況を補足できます。先に済ませた動作は Having ＋ 過去分詞。主語が受ける動作なら過去分詞から始めます。|分詞の動作主と主節の主語を合わせます。「分析を終えて」の直後には、実際に分析した人や組織を置きます。|Having Being Have Had After When
不定詞の時と受け身|seem to have ＋ 過去分詞 / need to be ＋ 過去分詞|疑問詞の後ろに to ＋ 原形を置くと「何をするか」「どうするか」。ask 人 to の人は実際に行動する人です。|「今そう思える」より前のことは to have done。必要な作業を受ける物を主語にするときは need to be done とします。|to have done は時のずれ、to be done は動作の向きがポイントです。最初に主語が作業をするのかを確認します。|to have has be been being
to が前置詞になる表現|look forward to / object to ＋ ing形|動詞や形容詞と前置詞を一組で覚えます。たとえば be good at の後ろは得意な物や活動です。|楽しみにする対象、反対する対象を前置詞 to の後ろに置きます。活動を置くときは ing形にして、名詞と同じように扱います。|to の後ろに it を置けるか試します。look forward to it と言えるので、この to は不定詞の印ではありません。|for at of to with by
過去の事実に反する仮定|If ＋ 主語 ＋ had 過去分詞, 主語 ＋ would / could have 過去分詞|今の事実と違うことを想像するとき、if 側を過去形、結果を would / could ＋ 原形にします。|「あの時〜していたら」と、実際には起きなかった過去を想像します。条件側を had done にし、結果側に would have done を置きます。実現できた可能性なら could have done です。|if の直後の節に would を置かないようにします。今の想像と過去の後悔を、時を示す語句から区別します。|had have has would could will`).map(([title,rule,bridge,why,tip,wrong])=>({title,rule,bridge,why,tip,wrong:wrong.split(" ")}));
const lesson=unit=>lessons[order.indexOf(unit)];
// 不自然な目的語の組み合わせを避けるため、名詞・動詞・和訳は固定した組で持つ。
const projects=rows(`report|報告書|review|再検討
proposal|提案書|revise|修正
schedule|日程表|adjust|調整
manual|手引書|translate|翻訳
survey|アンケート|design|設計
contract|契約書|check|確認
website|ウェブサイト|update|更新
budget|予算案|prepare|作成
document|文書|edit|編集
application|申請書|process|処理
plan|計画案|improve|改善
article|記事|publish|公開
poster|ポスター|print|印刷
product|製品|inspect|検査
device|装置|test|試験
model|模型|repair|修理`);
function advancedRows(unit,add){
  const idx=order.indexOf(unit),l=lessons[idx];
  for(const [i,[n,nj,v,x]] of projects.entries()){
    const noun="the "+n,N="The "+n,j="その"+nj;
    const pp=v+(v.endsWith("e")?"d":"ed"),ing=v.replace(/e$/,"")+"ing",vs=v+(/(s|sh)$/.test(v)?"es":"s");
    const a=v+" "+noun,done=pp+" "+noun,doing=ing+" "+noun;
    const b=j+"を"+x,doJ=b+"する",pastJ=b+"した",pass=j+"は"+x;
    let k=0;
    function ex(ja,en,hint="",why="",alt=""){
      k++;
      const f=l.title+"・"+k;
      const variation=alt||ja.replace(/ありませんでした。$/,"なかったんだ。").replace(/が一つあるようです。$/,"が一つありそうだよ。").replace(/してもらいました。$/,"してもらったんだ。").replace(/事務所です。$/,"事務所なんだ。").replace(/休憩を取りました。$/,"ひと休みしたよ。").replace(/しました。$/,"したんだ。").replace(/しています。$/,"してるよ。").replace(/でした。$/,"だったんだ。").replace(/でしょう。$/,"だろうね。").replace(/ます。$/,"ますよ。").replace(/ことです。$/,"ことなんだ。").replace(/必要です。$/,"必要なんだ。").replace(/済みです。$/,"済みだよ。").replace(/確実です。$/,"確実だよ。").replace(/ません。$/,"ませんよ。").replace(/ましたか。$/,"ましたか？");
      add(f,n,ja,en,why||l.why+" "+l.tip,[...l.wrong,v,pp,ing,vs],hint+((en.includes("["+v+"]")||en.includes(" "+v+"]")||en.includes(" "+pp+"]")||en.includes(" "+ing+"]")||en.includes(" "+vs+"]")||en.includes("["+pp+"]")||en.includes("["+vs+"]")||en.includes("["+cap(v)+"]")||en.includes("["+cap(pp)+" by]"))?"　動詞の原形　"+v:""),{advanced:true,alt:variation!==ja?variation:"",lesson:l.title});
    }
    switch(idx){

    case 0:
      ex(`私の目標は今週中に${doJ}ことです。`,`My goal [is to ${v}] ${noun} this week.`,`goal と ${v} を使う`,"",`今週中に${doJ}のが私の目標です。`);
      ex(`私たちの役割は会議の前に${doJ}ことです。`,`Our role [is to ${v}] ${noun} before the meeting.`,`role と ${v} を使う`);break;
    case 1:
      ex(`以前、私は毎年${b}していました。`,`I [used to ${v}] ${noun} every year.`,"以前の習慣を表す表現を使う","",`昔は毎年、私が${b}していたんだ。`);
      ex(`以前、私たちは${doJ}習慣がありませんでした。`,`We [did not use to ${v}] ${noun}.`,"did で始まる否定の形を使う");break;
    case 2:
      ex(`彼女が明日${doJ}可能性は高いです。`,`She [is likely to ${v}] ${noun} tomorrow.`,"likely を使う","",`彼女、明日には${b}しそうだね。`);
      ex(`彼が今月中に${doJ}のは確実です。`,`He [is certain to ${v}] ${noun} this month.`,"certain を使う");break;
    case 3:
      ex(`チームのメンバーは一人ひとり、${b}します。`,`[Each of] the team members [${vs}] ${noun}.`,"Each で始める");
      ex(`職員の一人が月曜日に${b}します。`,`[One of] the staff members [${vs}] ${noun} on Monday.`,"One で始める");break;
    case 4:
      ex(`私たちには${doJ}責任があります。`,`We [are responsible for ${ing}] ${noun}.`,"responsible を使う","",`${doJ}責任は私たちにあるんだ。`);
      ex(`彼女は今日中に${doJ}よう求められています。`,`She [is required to ${v}] ${noun} today.`,"require の受け身を使う");break;
    case 5:
      ex(`彼女は毎年、確かに${b}しています。`,`She [does ${v}] ${noun} every year.`,"do の仲間を使って動詞を強める");
      ex(`私は昨日、実際に${b}しました。`,`I [did ${v}] ${noun} yesterday.`,"do の仲間を使って動詞を強める","",`昨日、私がちゃんと${b}したよ。`);break;
    case 6:
      ex(`私は新しい${nj}が必要なので、来週一つ手に入れます。`,`I need a new ${n}, so I will get [one] next week.`,"代名詞１語");
      ex(`彼女は${nj}を一つ見つけ、それを私に見せました。`,`She found ${article(n)} and showed [it] to me.`,"同じものを指す代名詞１語");break;
    case 7:
      ex(`彼らはいつ${doJ}とあなたは思いますか。`,`[When do you think] they [will ${v}] ${noun}?`,"think と will を使う","",`彼ら、いつ${doJ}と思う？`);
      ex(`彼女はなぜ${pastJ}とあなたは思いますか。`,`[Why do you think] she [${pp}] ${noun}?`,"think を使う","",`彼女、どうして${pastJ}んだと思う？`);break;
    case 8:
      ex(`今日${b}しなさい。そうすれば明日は時間に余裕ができます。`,`[${cap(v)}] ${noun} today, [and] you [will have] more time tomorrow.`,"命令文で始め、have を使う");
      ex(`今すぐ${b}しなさい。さもないと締め切りに間に合いません。`,`[${cap(v)}] ${noun} now, [or] you [will miss] the deadline.`,"命令文で始め、miss を使う");break;
    case 9:
      ex(`${nj}には問題が一つあるようです。`,`[There seems to be] a problem with ${noun}.`,"There で始めて seem を使う");
      ex(`以前はこの事務所に${nj}が一つありました。`,`[There used to be] ${article(n)} in this office.`,"There で始め、以前の状態を伝える");break;
    case 10:
      ex(`私たちは早めに${doJ}ことで時間を節約できます。`,`We can save time [by ${ing}] ${noun} early.`,"手段を表す前置詞を使う","",`早めに${b}しておけば、私たちは時間を節約できるよ。`);
      ex(`${b}せずに、どうすれば私たちは先に進めますか。`,`How can we move forward [without ${ing}] ${noun}?`,"「〜せずに」をひとまとまりで");break;
    case 11:
      ex(`${pass}されているところです。`,`${N} [is being ${pp}] right now.`,"進行中の受け身を使う","",`今ちょうど、${j}が${x}されているよ。`);
      ex(`${j}は今、ここで${x}されているのですか。`,`[Is] ${noun} [being ${pp}] here now?`,"進行中の受け身を使う","",`今ここで${j}が${x}されてるの？`);break;
    case 12:
      ex(`部長が到着したとき、私たちはすでに${b}していました。`,`We [had already ${pp}] ${noun} when the manager arrived.`,"already を使う");
      ex(`昨日の正午までに、彼女はまだ${b}していませんでした。`,`She [had not ${pp}] ${noun} by noon yesterday.`,"正午の時点での未完了を表す","",`昨日の昼の12時には、彼女はまだ${b}してなかったよ。`);break;
    case 13:
      ex(`私が電話したとき、彼はすでに２時間ずっと${b}していました。`,`He [had been ${ing}] ${noun} for two hours when I called.`,"その時まで続いていた作業を表す");
      ex(`会議が始まるまで、私たちはどのくらいの間ずっと${b}していましたか。`,`How long [had] we [been ${ing}] ${noun} before the meeting started?`,"過去完了進行形で尋ねる");break;
    case 14:
      ex(`私たちは${b}したらすぐにあなたに連絡します。`,`We will contact you [as soon as] we [${v}] ${noun}.`,"「すぐに」を表す３語を使う","",`${b}したら、私たちからすぐに連絡するね。`);
      ex(`あなたが帰ってくるころまでに、私は${b}し終えているでしょう。`,`[By the time] you return, I [will have ${pp}] ${noun}.`,"By で始める");break;
    case 15:
      ex(`明日のこの時間、私たちは${b}している最中でしょう。`,`We [will be ${ing}] ${noun} at this time tomorrow.`,"未来の途中を表す");
      ex(`来週の金曜日までには、彼女は${b}し終えているでしょう。`,`She [will have ${pp}] ${noun} by next Friday.`,"未来の完了を表す");break;
    case 16:
      ex(`私たちが${b}しない限り、この事業は先に進めません。`,`[Unless] we [${v}] ${noun}, this project cannot move forward.`,"接続詞１語で始める");
      ex(`あなたが${doJ}という条件なら、私は協力します。`,`I will help [as long as] you [${v}] ${noun}.`,"as で始まる条件表現を使う");break;
    case 17:
      ex(`私はもっと早く${b}すべきでした。`,`I [should have ${pp}] ${noun} earlier.`,"過去の後悔を表す","",`もっと早く${b}しておけばよかったな。`);
      ex(`彼らは昨日${b}したに違いありません。`,`They [must have ${pp}] ${noun} yesterday.`,"過去について強く推測する");break;
    case 18:
      ex(`私は昨年${pastJ}ことを覚えています。`,`I [remember ${ing}] ${noun} last year.`,"remember を使う");
      ex(`私は昨日忘れずに${b}しました。`,`I [remembered to ${v}] ${noun} yesterday.`,"remember を使う","",`昨日、私は${doJ}のを忘れなかったよ。`);break;
    case 19:
      ex(`彼女は${nj}の目的を私たちに説明しました。`,`She [explained] the purpose of ${noun} [to us].`,"explain を使う");
      ex(`先生は私たちに${nj}の見本を提供してくれました。`,`The teacher [provided us with] a sample ${n}.`,"provide を使う");break;
    case 20:
      ex(`遅くとも金曜日までに${b}してください。`,`Please ${a} [no later than] Friday.`,"no で始める３語");
      ex(`私は金曜日まで${doJ}のを待ちます。`,`I will wait [until] Friday to ${a}.`,"継続の終点を示す１語","",`${doJ}のは金曜まで待つよ。`);break;
    case 21:
      ex(`時間がほとんどなかったにもかかわらず、私たちは${b}しました。`,`[Although] we had little time, we ${done}.`,"A で始まる接続詞を使う");
      ex(`時間が足りなかったにもかかわらず、彼女は${b}しました。`,`[Despite] the lack of time, she ${done}.`,"D で始まる前置詞を使う");break;
    case 22:
      ex(`あなたが私のために${b}してくれたのは親切でした。`,`It was kind [of you to ${v}] ${noun} for me.`,"kind に続ける","",`私のために${b}してくれるなんて、親切だったね。`);
      ex(`私たちが今日中に${doJ}ことは必要です。`,`It is necessary [for us to ${v}] ${noun} today.`,"必要な行動を表す");break;
    case 23:
      ex(`この${nj}を${x}するのは私が予想したよりずっと簡単です。`,`It is [much easier than] I expected to ${v} this ${n}.`,"much を使う");
      ex(`この${nj}を${x}するには、あの${nj}の２倍の時間がかかります。`,`It takes [twice as long] to ${v} this ${n} [as] it does to ${v} that one.`,"twice を使う");break;
    case 24:
      ex(`${pass}済みです。`,`${N} [has already been ${pp}].`,"already を使う","",`${j}なら、もう${x}されてるよ。`);
      ex(`${j}はもう${x}されましたか。`,`[Has] ${noun} [been ${pp}] yet?`,"今までに完了したかを尋ねる","",`${j}、もう${x}された？`);break;
    case 25:
      ex(`${j}は先週${x}されるべきでした。`,`${N} [should have been ${pp}] last week.`,"過去の義務を表す");
      ex(`${j}はすでに${x}されたに違いありません。`,`${N} [must have been ${pp}] already.`,"過去の事実を強く推測する");break;
    case 26:
      ex(`私は昨日、専門家に${b}してもらいました。`,`I [had] ${noun} [${pp}] by a specialist yesterday.`,"have の過去形を使う");
      ex(`彼女は来週${b}してもらう予定です。`,`She will [get] ${noun} [${pp}] next week.`,"get を使う");break;
    case 27:
      ex(`私が${doJ}のは今回が初めてです。`,`This is [the first time] I [have ${pp}] ${noun}.`,"first を使う","",`私、${doJ}のは初めてなんだ。`);
      ex(`彼女が${doJ}のは今回が２回目です。`,`This is [the second time] she [has ${pp}] ${noun}.`,"second を使う");break;
    case 28:
      ex(`昨日私たちが見た${nj}の持ち主の女性を覚えていますか。`,`Do you remember the woman [whose] ${n} we saw yesterday?`,"所有を表す関係詞");
      ex(`ここは私たちが${pastJ}事務所です。`,`This is the office [where] we ${done}.`,"関係副詞１語");break;
    case 29:
      ex(`私は彼らが明日${doJ}かどうかわかりません。`,`I do not know [whether] they [will ${v}] ${noun} tomorrow.`,"w で始まる接続詞を使う");
      ex(`あなたが${pastJ}かどうか私に教えてください。`,`Please tell me [whether or not] you [${pp}] ${noun}.`,"or not を含める");break;
    case 30:
      ex(`${pastJ}あと、私たちは休憩を取りました。`,`[Having ${pp}] ${noun}, we took a break.`,"完了形の分詞構文を使う");
      ex(`専門家によって${x}された${j}は、すぐに注目を集めました。`,`[${cap(pp)} by] a specialist, ${noun} soon attracted attention.`,"過去分詞で始める");break;
    case 31:
      ex(`彼はもう${pastJ}ようです。`,`He seems [to have ${pp}] ${noun} already.`,"今より前の出来事を表す","",`彼、もう${b}したみたいだね。`);
      ex(`${j}は今日中に${x}される必要があります。`,`${N} needs [to be ${pp}] today.`,"受け身の不定詞を使う");break;
    case 32:
      ex(`私は皆さんと一緒に${doJ}のを楽しみにしています。`,`I look forward [to ${ing}] ${noun} with you.`,"前置詞の後ろの形を考える");
      ex(`彼らは今すぐ${doJ}ことに反対しました。`,`They objected [to ${ing}] ${noun} right away.`,"object に続ける");break;
    case 33:
      ex(`あのとき私たちが${b}していたら、その問題を発見できたのに。`,`If we [had ${pp}] ${noun} then, we [could have found] the problem.`,"可能性には could を使う");
      ex(`もし部長が頼んでいたら、私は昨日${b}したのに。`,`If the manager [had asked], I [would have ${pp}] ${noun} yesterday.`,"結果には would を使う","",`部長に頼まれてたら、昨日のうちに私が${b}したのにな。`);break;
    }
  }
}


  const stage=unit=>order.indexOf(unit);
  const minimum=new Map();
  function from(unit,words){
    const index=stage(unit);
    if(index<0)throw Error(unit);
    for(const word of words.split(" "))minimum.set(word,index);
  }
  from("一般動詞の文①","do don't");
  from("be動詞の文②","he she is isn't this that");
  from("一般動詞の文②","does doesn't has");
  from("疑問詞を使った疑問文","which whose");
  from("基本表現の広がり①","can can't cannot");
  from("現在進行形","ing");
  from("過去形の基本","was were did had wasn't weren't didn't went got ate drank ran saw gave came bought spoke wrote took made sang drew found met knew said told thought heard felt left spent swam");
  from("未来表現","will won't");
  from("接続詞 if","if");
  from("助動詞・必要を表す文","must may shall mustn't");
  from("接続詞と文をつなぐ表現","because");
  from("比較","than more most better best less worse worst");
  from("受け身","given gone known seen taken written drawn sung chosen eaten done broken spoken shown");
  from("現在完了","been");
  from("仮定法","would could wish wishes wouldn't couldn't");
  const starts=new Set(),participles=new Set();
  for(const a of actionSets.flat()){
    const [v,vs,past,ing,pp]=a.forms;
    starts.add(v);
    participles.add(pp);
    from("一般動詞の文②",vs);
    from("現在進行形",ing);
    if(v!==past)from("過去形の基本",past);
    if(v!==pp&&past!==pp)from("受け身",pp);
  }
  for(const n of items.flat())participles.add(n.pp);
  for(const w of "seen been gone spoken eaten done broken shown found visited lived worked given".split(" "))participles.add(w);
  const auxiliaryPattern=new RegExp("\\b(?:have|has|had) (?:not |just |already |ever |never )?(?:"+[...participles].join("|")+"|[a-z]+ed)\\b");
  const passivePattern=new RegExp("\\b(?:am|are|is|was|were|be) (?:not )?(?:"+[...participles].filter(w=>w!=="been").join("|")+")\\b");
  const infinitivePattern=new RegExp("\\bto (?:"+[...starts].join("|")+"|rain|go|be|see|visit|swim|have|do|get|buy|eat|help|live|learn|speak|run|come|use)\\b");
  // 不正解のカード専用。問題本文では that 等の働きを区別する。
  function allowed(unit,word,level){
    if(level==="extra")return true;
    const i=stage(unit);
    if(i<0)return true;
    if((unit==="名詞・代名詞の基本"||unit==="疑問詞を使った疑問文")&&word==="painting")return true;
    const w=word.toLowerCase().replace(/[’‘]/g,"'");
    if(/^(?:should|whether|whom|being)$/.test(w))return false;
    if(i<(minimum.get(w)??0))return false;
    if(w==="that"&&(unit==="接続詞 when"||unit==="接続詞 if"))return false;
    if(unit==="受け身"&&/^(will|may|be)$/.test(w))return false;
    if(i===0)return /^(am|are|not|i|you|we|how|what|when|where|why|old|from|at|very|now|on|there)$/.test(w);
    return true;
  }
  // 定型的な先取りを、編集問題・過去の履歴からも検出する。
  function scopeIssue(q){
    const {unit,grade}=q,i=stage(unit);
    if(i<0)return "";
    if(grade && !units[grade]?.includes(unit))return "学年と単元が一致していません。";
    // 特盛りだけは対応する高校文法を許可する。通常問題は従来通り学習順を照合する。
    if((q.level||q.levelScope)==="extra"&&(q.advanced||q.teacherEdited||q.teacherMade||q.levelScope==="extra"&&!q.generatedStored))return "";
    const s=normal(q.fullSentence);
    const before=u=>i<stage(u);
    const tokens=s.replace(/\brecord interviews\b/g,"record events")
      .replace(/\b(a|the|this|that|whose|which|my|your|his|her|our|their) painting\b/g,"$1 picture")
      .replace(/\b(?:recycling center|shopping mall|office building|school building)\b/g,"place").split(" ");
    for(const w of tokens){
      if(i<(minimum.get(w)??0))return "「"+w+"」は「"+order[minimum.get(w)]+"」以降で扱います。";
    }
    if(i===0&&!/^(?:(?:i am|you are|we are)|(?:(?:what|how(?: old)?|why|where|when) )?(?:are you|am i|are we))\b/.test(s))return "am / are を使う現在の文にしてください。";
    if(i===2&&!/^(?:(?:he|she|this|that) is|is (?:he|she|this|that))\b/.test(s))return "he / she / this / that と is の文にしてください。";
    if(i===1&&(!/^(?:i|we|you|(?:(?:what|when|where|why|how) )?do you)\b/.test(s)||/\b(am|are|is)\b/.test(s)))return "I / you / we と一般動詞の現在形を使ってください。";
    if(i===3&&!/^(?:(?:(?:what|when|where|why|how) )?does )?(he|she)\b/.test(s))return "he / she と一般動詞の現在形を使ってください。";
    if(before("現在進行形")&&/\b(?:am|is|are) (?:not )?(?:going|doing|running|swimming|eating|sleeping|using|working|walking|talking)\b/.test(s))return "進行形は「現在進行形」から扱います。";
    if(before("過去形の基本")&&/\b(yesterday|ago|last (?:night|week|year|monday)|visited|walked|talked|lived|enjoyed|arrived)\b/.test(s))return "過去の文は「過去形の基本」から扱います。";
    if(before("過去・進行形の発展")&&/\b(was|were) (?:not )?(?:(?:i|he|she|you|we|they) )?\w+ing\b/.test(tokens.join(" ")))return "過去進行形は中２から扱います。";
    if(before("未来表現")&&/\bgoing to (?!the |school\b|a |my |your |his |her |our |their )/.test(s)&&infinitivePattern.test(s))return "未来の予定は「未来表現」から扱います。";
    if(before("助動詞・必要を表す文")&&/\b(have|has|had) to\b/.test(s))return "have to は「助動詞・必要を表す文」から扱います。";
    if(before("不定詞・動名詞")&&(infinitivePattern.test(s.replace(/\b(?:going|have|has|had) to /g,""))||/\b(?:go|enjoys?|finish(?:ed)?|stopp?ed) \w+ing\b/.test(s)))return "不定詞・動名詞を先取りしています。";
    if(before("現在完了")&&auxiliaryPattern.test(s))return "現在完了は中３から扱います。";
    if(before("受け身")&&passivePattern.test(s))return "受け身は「受け身」から扱います。";
    if(before("受け身の発展")&&/\b(will|may|can|must)\b.*\bbe\b/.test(s)&&passivePattern.test(s))return "助動詞を伴う受け身は中３から扱います。";
    if(before("関係代名詞")&&/\b(?:boy|girl|person|man|woman|people|book|dog|cat|student) (?:who|which|that)\b/.test(s))return "関係代名詞は中３から扱います。";
    if(before("thatを使う文・間接疑問文")&&/\b(?:(?:know|knows|remember) (?:how|where|what|why|when|who)|(?:glad|happy|surprised) that)\b/.test(s))return "間接疑問文や感情を表す that 節は中３で扱います。";
    if(before("不定詞の発展")&&/\b(?:(?:how|what|when|where) to|(?:want|asked|told) (?:me|you|him|her|them|us) to)\b/.test(s))return "この不定詞の用法は「不定詞の発展」で扱います。";
    return "";
  }

  const article = n=> (/^[aeiou]/i.test(n)?"an ":"a ")+n;
  const numbers=["zero","one","two","three","four","five","six","seven","eight","nine","ten"];
  const owners = people.slice(0,8);
  const simpleTime = pairs("on Sundays|日曜日に;on Saturdays|土曜日に;every week|毎週;on Fridays|金曜日に;on Mondays|月曜日に");
  const pastTime = pairs("yesterday|昨日;last week|先週;last Monday|先週の月曜日に;two days ago|2日前に;last Saturday|先週の土曜日に");
  const futureTime = pairs("tomorrow|明日;next week|来週;next Monday|来週の月曜日に;next month|来月;next Saturday|来週の土曜日に");
  const list = s=>s.trim().split(" ");
  function checksum(str) {
    let h = 2166136261;
    for (const c of str) h = Math.imul(h ^ c.charCodeAt(0),16777619);
    return (h>>>0).toString(36);
  }
  function consistent(q) {
    if (!q?.fullSentence || !q?.blankAnswer || !q?.blankSentence || !q?.jp?.trim()) return false;
    const a=split(q.blankAnswer);
    let i=0;
    const restored=q.blankSentence.replace(/___/g,()=>a[i++] || "");
    const norm=s=>s.trim().replace(/\s+/g," ").replace(/[’‘]/g,"'").toLowerCase();
    return i===a.length && i>0 && !restored.includes("_") && norm(restored)===norm(q.fullSentence);
  }
  const canonical = s=>s.normalize("NFKC").replace(/[\s、。？！?!,.「」]/g,"");
  // 意味の中心を固定した上で、設問ごとに別の日本語表現を組み立てる。
  // 日本語を曖昧にしうる主語省略や時制の省略はしない。
  function paraphrase(q){
    const {jp:s,form:f,unit:u,topic:key,level}=q;
    const b=levels.indexOf(level);
    if(b<=0||q.teacherMade||q.teacherEdited||q.rewrite)return "";
    if(q.advanced)return q.alt||"";
    if(q.alt)return q.alt;
    const a=actionSets[b].find(x=>x.en===key);
    const p=people.find(x=>s.startsWith(x.j+"は")||s.startsWith(x.j+"には"));
    const who=p?.j;
    const pick=(...v)=>v[parseInt(checksum(q.key||s),36)%v.length];
    const say=x=>x.replace(/なぜ/,"どうして");
    let m;
    if(f==="条件が先"&&(m=s.match(/^もし(.+?)に時間があれば、(.+?)、(.+?)は/)))return `${m[2]}、もし時間があれば${m[1]}は${a.j}だろうね。`;
    if(a && p){
      if(f==="できる")return `${a.j}ことなら、${who}にもできるよ。`;
      if(f==="できない")return `${who}には${a.j}ことはできないよ。`;
      if(f==="可能の疑問")return `${who}って、${a.j}ことができるの？`;
      if(f==="可能"&&u==="方法をたずねる文")return `${who}が${a.j}にはどうしたらいい？`;
      if(f==="必要かどうか")return `${who}が${a.j}必要ってあるの？`;
      if(f==="動名詞・過去")return `${who}は${a.j}のをやめたんだ。`;
      if(f==="動名詞・完了")return `${who}は${a.stem}終えたんだ。`;
      if(f==="意見"&&s.endsWith("と思います。"))return s.replace("私は","").replace("と思います。","と私は思うよ。");
      if(f==="未来の否定"&&(m=s.match(/は(.+?)、/)))return `${m[1]}、${who}が${a.j}ことはないだろうね。`;
      if(f==="否定"&&(m=s.match(/は(.+?)、/)))return `${m[1]}、${who}は${a.stem}ませんよ。`;
      if(f==="一般動詞の否定"&&(m=s.match(/は(.+?)、/)))return `${m[1]}、${who}は${a.stem}ませんでした。`;
      if(f==="進行形の肯定"){
        if(u==="現在進行形")return pick(`今ちょうど、${who}は${a.te}いるところだよ。`,`${who}なら、今${a.te}るよ。`);
        return pick(`そのときは、${who}はちょうど${a.te}いるところだったよ。`,`そのとき、${who}は${a.te}たんだ。`);
      }
      if(f==="進行形の疑問")return u==="現在進行形"?`${who}って、今${a.te}るの？`:`そのとき、${who}は${a.te}たの？`;
      if(f==="進行形の否定")return u==="現在進行形"?`今は、${who}は${a.te}ないよ。`:`そのとき、${who}は${a.te}なかったよ。`;
      if(f==="予定" && (m=s.match(/は(.+?)、/)))return pick(`${m[1]}、${who}は${a.j}つもりなんだ。`,`${who}は${m[1]}、${a.j}ことにしているんだ。`);
      if(f==="動名詞")return `${a.j}のが、${who}の楽しみなんだ。`;
      if(f==="不定詞・名詞的用法")return `${who}は${a.stem}たいんだ。`;
      if(f==="不定詞・副詞的用法")return `${who}が早起きしたのは、${a.j}ためだよ。`;
      if(f==="不定詞・形容詞的用法")return `${who}には${a.j}だけの時間があるよ。`;
      if(f==="義務")return `${who}は${a.j}必要があるんだ。`;
      if(f==="不要")return `${who}は別に${a.j}必要はないんだよ。`;
      if(f==="禁止")return `ここでは、${who}は${a.te}はだめだよ。`;
      if(f==="経験")return `${who}はこれまで一度も${a.ta}ことがないんだ。`;
      if(f==="経験の疑問")return `${who}って、これまでに${a.ta}ことはある？`;
      if(f==="未完了")return `${who}はまだ${a.te}ないんだ。`;
      if(f==="完了")return `${who}ならもう${a.ta}よ。`;
      if(f==="完了進行形")return `${s.includes("今朝から")?"今朝から":"もう2時間も"}、${who}はずっと${a.te}るんだ。`;
      if(f==="願い")return `「${a.j}ことができたらなあ」と${who}は思っているんだ。`;
      if(f==="方法")return `${who}はどうやって${a.j}の？`;
      if(f==="時期")return `${who}はいつ${a.j}べきかわかってるよ。`;
      if(f==="疑問詞＋to")return `${a.j}方法なら、${who}は知っているよ。`;
      if(f==="得意")return `${a.j}のは${who}の得意分野だよ。`;
      if(f==="理由")return `${who}が電話に出なかったのは、${a.te}いたからだよ。`;
      if(f==="後半にwhen")return `電話が鳴ったときには、${who}はちょうど${a.te}たよ。`;
      if((m=s.match(/^(.+?)は(.+?)、(.+)$/))&&["過去形","一般動詞の疑問","肯定","疑問","予測","未来の疑問"].includes(f)){
        const end={"過去形":a.ta+"んだ。","一般動詞の疑問":a.ta+"の？","肯定":a.j+"んだ。","疑問":a.j+"の？","予測":a.j+"だろうね。","未来の疑問":a.j+"んだろうか。"}[f];
        return `${m[2]}、${who}は${end}`;
      }
      if(s.endsWith(a.stem+"ますか。"))return say(s.slice(0,-(a.stem.length+4))+a.j+"の？");
      if(s.endsWith(a.stem+"ました。"))return s.slice(0,-(a.stem.length+4))+a.ta+"んだ。";
    }
    if(a){
      if(f==="依頼"&&u==="方法をたずねる文")return a.te+"もらえる？";
      if(f==="命令")return a.te+"くださいね。";
      if(f==="否定命令")return a.te+"はだめだよ。";
      if(f==="提案")return "一緒に"+a.stem+"ませんか？";
      if(f==="許可"&&u==="助動詞・必要を表す文")return "ここで私が"+a.te+"もいいですか？";
      if(f==="現在分詞"||f==="主格・人")return s.replace("ている人は","てる人は、").replace("でいる人は","でる人は、").replace(/です。$/,"だよ。");
      if(f==="目的格の省略"||f==="主語＋動詞")return s.replace("ここにあります。","ここにあるよ。");
      if(f==="形式主語"&&(m=s.match(/^(.+?)にとって、(.+?)ことは(.+)です。$/)))return `${m[2]}のは、${m[1]}にとって${m[3]}んです。`.replace(/(簡単|必要|なこと)んです。/,"$1なんです。");
      if(f==="条件が後"&&(m=s.match(/^もし(.+?)なら、私(.+)ます。$/)))return `${m[1]}なら、私${m[2]}ますよ。`;
      if(f==="文頭にwhen")return s.replace("ていたとき","ていたら").replace("でいたとき","でいたら").replace("大きな音がしました。","大きな音がしたんだ。");
      if(f==="立場")return `私があなたの立場なら、${a.j}だろうな。`;
      if(f==="指示")return s.replace("先生は","先生が").replace("ように言いました。","ように言ったんだ。");
      if(f==="依頼")return s.replace("先生は","先生が").replace("ように頼みました。","ように頼んだんだ。");
    }
    if(f==="継続"&&(m=s.match(/^(.+?)は(\d+)年間ずっと(.+?)に住んでいます。$/)))return `${m[1]}が${m[3]}に住み始めて、もう${m[2]}年になるよ。`;
    if((m=s.match(/^(.+?)は今、(.+?)に(いますか|います|いません)。$/))){
      const ending={"いますか":"にいるの？","います":"にいるよ。","いません":"にはいないよ。"}[m[3]];
      return `今、${m[1]}は${m[2]}${ending}`;
    }
    if(f==="所有代名詞")return s.replace("は","って、").replace("のものです。","のものだよ。");
    if(f==="所有格")return s.replace("これは","これ、").replace(/です。$/,"だよ。");
    if(f==="目的格"&&u==="名詞・代名詞の基本")return s.replace("のためのものです。","向けだよ。");
    if(f==="数")return s.replace("持っていますか。","持ってるの？").replace("ありますか。","あるの？");
    if(f==="比較級")return s.replace("より","と比べて、").replace(/です。$/,"ですね。").replace("ます。","ますね。");
    if(f==="同じ程度")return s.replace("と同じくらい","と同じぐらい").replace(/です。$/,"ですね。").replace("ます。","ますね。");
    if(f==="形容詞")return s.replace("に興味があります。","に関心を持っているんだ。");
    if(f==="過去の状態"||f==="過去の否定"||f==="過去の疑問")return s.replace(/^(.+?)は(.+?)、/,"$2、$1は").replace("にいましたか。","にいたの？").replace("にいました。","にいたよ。").replace("にいませんでした。","にはいなかったよ。");
    if(f==="行き方")return s.replace("あなたは","あなたは、").replace("どうやって行きますか。","どうやって行くの？");
    if(f==="行く方法")return s.replace("私は","私が").replace("どうすれば","").replace("に行けますか。","へ行くにはどうすればいい？");
    if(f==="見せる")return s.replace("見せました。","見せたよ。");
    if(f==="渡す")return s.replace("渡しました。","手渡したんだ。");
    if(f==="教える")return s.replace("への道を教えました。","までの行き方を教えたよ。");
    if(f==="買う")return s.replace("買ってあげました。","買ってあげたよ。");
    if(f==="曜日")return s.replace(/^(.+?)は日曜日に/,"日曜日には、$1は").replace("行きます。","行くんだ。");
    if(f==="時刻")return s.replace("着きますか。","着くの？");
    if(f==="経験"||f==="感情")return s.replace("私は","私はね、").replace("ことがうれしいです。","ことがうれしいんだ。").replace("驚いています。","びっくりしてるよ。").replace("うれしく思います。","うれしく思っているよ。");
    if(f==="最上級")return s.replace(/^(.*?)はこの(.*?)つの中で/,"この$2つの中では、$1が").replace(/です。$/,"ですね。").replace(/ます。$/,"ますね。");
    if(f==="状態")return s.replace("幸せにしました。","幸せにしてくれたんだ。");
    if(f==="命名")return s.replace("名づけました。","名づけたんだ。");
    if(f==="呼び名")return s.replace("と呼びます。","って呼ぶよ。");
    if(f==="手助け")return s.replace("手伝ってくれました。","手伝ってくれたよ。");
    if(f==="強制")return s.replace("させました。","させたんだ。");
    if(f==="動詞")return s.replace("について話しました。","の話をしたよ。");
    if(f==="動詞と前置詞")return s.replace("を見ました。","に目を向けたんだ。");
    if(f==="名詞の説明")return s.replace("机の上の","机に置いてある").replace("です。","だよ。");
    if(f==="所有"&&s.startsWith("この"))return s.replace("は","って、").replace("です。","だよ。");
    if(f==="所有")return s.replace("だれの","誰の").replace("使いますか。","使うの？");
    if(f==="選択")return s.replace("どちらの","どっちの").replace("使いますか。","使うの？");
    if(f==="人")return s.replace("だれに会いますか。","誰に会うの？");
    if(f==="内容")return s.replace("何をしますか。","何をするの？");
    if(f==="可能の受け身")return s.replace("可能性があります。","かもしれないよ。");
    if(f==="場所")return s.replace("は机の下にあります。","なら机の下にあるよ。");
    if(f==="時間帯")return s.replace(/^(.+?)は午前中に/,"午前中は、$1は").replace("歩きます。","歩くんだ。");
    if(f==="過去分詞")return s.replace("は机の上にあります。","なら、机の上にあるよ。");
    if(s.endsWith("いるのですか。"))return s.replace("なぜ","どうして").replace("いるのですか。","いるの？");
    if(f==="習慣と時" || f==="時を後ろに置く")return s.replace("たいてい","だいたい").replace("ときにはいつも","ときは決まって").replace(/。$/,"んだ。");
    if(f==="状況と結果"||f==="予測と条件")return s.replace("もし","").replace("でしょう。","だろうね。");
    if(f==="原因と行動")return s.replace("つもりです。","つもりなんだ。");
    const t=s.replace("なぜ","どうして").replace(/は今、/,"は今ちょうど、")
      .replace(/ではありません。$/,"じゃないよ。").replace(/ですか。$/,"なの？").replace(/にありますか。$/,"にあるの？")
      .replace(/ありますか。$/,"ある？").replace(/ありません。$/,"ないよ。").replace(/あります。$/,"あるよ。")
      .replace(/でしょうか。$/,"のかな？").replace(/でしょう。$/,"だろうね。")
      .replace(/ていますか。$/,"てるの？").replace(/でいますか。$/,"でるの？").replace(/ています。$/,"てるよ。").replace(/でいます。$/,"でるよ。")
      .replace(/いました。$/,"いたよ。").replace(/されました。$/,"されたんだ。").replace(/れましたか。$/,"れたの？")
      .replace(/れました。$/,"れたんだ。").replace(/ませんでした。$/,"ませんでしたよ。")
      .replace(/ますか。$/,"ますか？").replace(/ません。$/,"ませんよ。").replace(/です。$/,"だよ。")
      .replace(/いだよ。$/,"いよ。").replace(/ます。$/,"ますよ。");
    return canonical(t)===canonical(s)?"":t;
  }

  // 同じ文型が繰り返される単元では、前半と後半を意味の通る組で用意する。
  const situations=[
    `rain|it rains|雨が降る|雨が降れば|stay home|家にいる
snow|it snows|雪が降る|雪が降れば|make a snowman|雪だるまを作る
hot|it is hot|暑い|暑ければ|swim in the pool|プールで泳ぐ
cold|it is cold|寒い|寒ければ|wear a coat|コートを着る
sun|it is sunny|晴れている|晴れたら|play outside|外で遊ぶ
wind|it is windy|風が強い|風が強ければ|close the windows|窓を閉める
free|the gym is open|体育館が開いている|体育館が開いていれば|play basketball|バスケットボールをする
dry|the ground is dry|地面が乾いている|地面が乾いていれば|play baseball|野球をする`,
    `early|the train arrives early|電車が早く着く|電車が早く着けば|visit the castle|城を訪れる
cheap|the tickets are cheap|チケットが安い|チケットが安ければ|go to the concert|コンサートに行く
clear|the sky is clear|空が晴れている|空が晴れていれば|watch the stars|星を眺める
bike|the weather is nice|天気がいい|天気がよければ|ride bikes|自転車に乗る
shop|there are many people in the store|店に人が多い|店に人が多ければ|wait outside|外で待つ
beach|the sea is calm|海が穏やかな|海が穏やかなら|fish by the sea|海辺で釣りをする
bus|the bus is late|バスが遅れる|バスが遅れたら|take a taxi|タクシーに乗る
library|the library closes early|図書館が早く閉まる|図書館が早く閉まれば|study at home|家で勉強する`,
    `cancel|the flight is late|飛行機が遅れる|飛行機が遅れたら|contact the hotel|ホテルに連絡する
save|prices rise|物価が上がる|物価が上がれば|cut expenses|出費を減らす
festival|the festival takes place|祭りが開催される|祭りが開催されれば|sell local products|地元の特産品を販売する
visitor|foreign visitors arrive|外国からの観光客が到着する|外国からの観光客が到着したら|hand out maps|地図を配る
delay|traffic is heavy|交通量が多い|交通量が多ければ|use the subway|地下鉄を使う
season|the temperature drops|気温が下がる|気温が下がれば|turn on the heater|暖房をつける
sand|the beach is dirty|浜辺が汚れている|浜辺が汚れていれば|pick up trash|ごみを拾う
market|the market is open|市場が開いている|市場が開いていれば|buy fresh vegetables|新鮮な野菜を買う`,
    `supply|the supplies arrive|支援物資が届く|支援物資が届いたら|distribute them|それらを配る
demand|demand increases|需要が増える|需要が増えれば|increase production|生産量を増やす
air|air pollution reaches a dangerous level|大気汚染が危険な水準に達する|大気汚染が危険な水準に達したら|avoid outdoor activities|屋外での活動を控える
source|the information is reliable|情報が信頼できる|情報が信頼できれば|include it in the report|その情報を報告書に載せる
alarm|the alarm sounds|警報が鳴る|警報が鳴ったら|leave the building immediately|直ちに建物を出る
error|a problem occurs|問題が発生する|問題が発生したら|contact a specialist|専門家に連絡する
power|electricity costs rise|電気代が上がる|電気代が上がれば|reduce energy consumption|エネルギー消費量を減らす
system|the system fails|システムが故障する|システムが故障したら|switch to the backup system|予備のシステムに切り替える`
  ].map(rows);

  // 準備段階では重複の除外と文型・題材の抽選に必要な情報だけを持つ。
  // 解答・誤答・解説の組み立ては実際に取り出す問題に限る。
  // 未編集の出荷問題のみ、全件検査済みの文型を利用する。
  // 別端末からの問題・編集・再読込された履歴は必ず再検査する。
  const originals=new WeakSet();
  function canServe(q){return originals.has(q)||(consistent(q)&&!scopeIssue(q));}
  function complete(row){
    if(!row.marked)return row;
    const {form,topic,jp,marked,explanation,choices,hint,other,unit,grade,level}=row;
    const fullSentence=marked.replace(/[\[\]]/g,"");
    const answer=[];
    const blankSentence=marked.replace(/\[([^\]]+)\]/g,(_,words)=>{
      const a=split(words);answer.push(...a);return a.map(()=>"___").join(" ");
    });
    const key=`core::${unit}::${checksum(fullSentence)}::level::${level}`;
    const q={id:key,key,sourceKey:key,level,levelScope:level,unit,grade,form,topic,band:bands[levels.indexOf(level)],jp,
      fullSentence,blankSentence,blankAnswer:answer.join(" "),explanation,choices:[...new Set(choices.flatMap(split))].filter(w=>allowed(unit,w,other.advanced?level:"")),hint,
      generatedStored:true,...other};
    if(!consistent(q))throw Error("空欄と答えが不一致 "+key);
    originals.add(q);
    return q;
  }
  const noOptions=Object.freeze({});
  function build(unit,grade,level,advancedOnly=false) {
    const b=levels.indexOf(level);
    if(b<0)throw Error("難易度の指定を確認してください");
    const A=actionSets[b], R=roles[b], P=places[b], N=items[b];
    const data=[];
    const add=(form,topic,jp,marked,explanation,choices=[],hint="",other=noOptions)=>{
      data.push({form,topic,jp,marked,explanation,choices,hint,other,unit,grade,level,advanced:other.advanced});
    };
    if(advancedOnly){if(level==="extra")advancedRows(unit,add);return data;}
    const baseHint=a=>"動詞の原形　"+split(a.v)[0];
    const beWords=list("am are is was were be not");
    const aux=list("do does did don't doesn't didn't");
    const conj=list(unit==="接続詞 when"?"when where why and but":unit==="接続詞 if"?"if when and but or":"when if because that but and");
    const prep=list("at in on by to from for of with about");
    const wh=list("What Who When Where Why How Which Whose");
    const mod=list("can will may must shall have has to");
    const abc=people.slice(0,3), third=people.slice(3,5);
    const be1=unit==="be動詞の文①",be2=unit==="be動詞の文②",beAll=unit==="be動詞のまとめ";
    const v1=unit==="一般動詞の文①",v2=unit==="一般動詞の文②",vAll=unit==="一般動詞の文のまとめ";
    if(be1||be2||beAll){
      const beSentence=(p,en,j,tag,place=false)=>{
        const {s,S,j:who,be}=p, choices=be1?list("am are I you we not"):list("am are is he she this that not");
        const why="主語が "+S+" のときは "+be+" を使います。";
        const now=place?"今、":"",end=place?" now":"";
        add("肯定",tag,`${who}は${now}${j}${place?"にいます":"です"}。`,`[${S} ${be}] ${en}${end}.`,why,choices);
        add("否定",tag,`${who}は${now}${j}${place?"にいません":"ではありません"}。`,`${S} [${be} not] ${en}${end}.`,why+" 否定の not を直後に置きます。",choices);
        if(p.one||p.i===1)add("疑問",tag,`${who}は${now}${j}${place?"にいます":"です"}か。`,`[${cap(be)} ${s}] ${en}${end}?`,"疑問文では be動詞を主語の前に置きます。"+why,choices);
      };
      for(const p of be1?abc:be2?third:people.slice(0,5)){
        for(const [n,j] of R)if(p.i!==2)beSentence(p,article(n),j,n);
        for(const [n,j] of P)beSentence(p,"at the "+n,j,n,true);
      }
      if(!be1)for(const n of N)for(const [s,j] of [["this","これ"],["that","あれ"]]){
        for(const owner of owners.slice(0,4))beSentence({s,S:cap(s),j,be:"is",one:true},owner.own+" "+n.n,owner.j+"の"+n.j,n.n);
      }
      if(!be2){
        for(const [n,j] of P)add("疑問詞",n,`あなたはなぜ今、${j}にいるのですか。`,`[Why are you] at the ${n} now?`,"Why の後ろに are you を続けて理由を尋ねます。",["am","are","Where","When","I"]);
        if(b===0)for(const [jp,en] of [["あなたは何歳ですか。","[How old are] you?"],["あなたは今どこにいますか。","[Where are] you now?"],["あなたはどこの出身ですか。","[Where are] you from?"]])
          add("疑問詞",jp,jp,en,"疑問詞の後ろは are you の語順です。",["am","are","What","How","Where"]);
      }
    }
    if(v1||v2||vAll)for(const p of v1?abc:v2?third:people.slice(0,5))for(const a of A){
      const {s,S,j,one}=p, D=one?"Does":"Do",no=one?"doesn't":"don't",verb=one?a.vs:a.v;
      const [time,t]=simpleTime[(p.i+a.i)%5];
      const choice=v1?[a.v,"I","you","we","do","don't"]:[a.v,a.vs,"does","do","doesn't","don't","he","she"];
      add("肯定",a.en,`${j}は${t}、${a.stem}ます。`,`[${S} ${verb}] ${a.obj} ${time}.`,one?`主語が ${s} で現在の習慣を表すので、${a.v} を ${a.vs} に変えます。`:"現在の習慣を表します。この主語では一般動詞を原形で使います。",choice,baseHint(a));
      add("否定",a.en,`${j}は${t}、${a.stem}ません。`,`${S} [${no} ${a.v}] ${a.obj} ${time}.`,`${no} の直後には動詞の原形を置きます。`,choice,baseHint(a)+"（短縮形を使用）");
      if(one||p.i===1){
        add("疑問",a.en,`${j}は${t}、${a.stem}ますか。`,`[${D} ${s} ${a.v}] ${a.obj} ${time}?`,D+" ＋ 主語 ＋ 動詞の原形で尋ねます。",choice,baseHint(a));
        for(const [w,wj] of [["When","いつ"],["Where","どこで"],["Why","なぜ"]]){
          if(a.en.endsWith("online")&&w==="Where")continue;
          add("疑問詞",a.en,`${j}は${wj}${a.stem}ますか。`,`[${w} ${D.toLowerCase()}] ${s} [${a.v}] ${a.obj}?`,"疑問詞の次に "+D.toLowerCase()+"、主語、動詞の原形の順で置きます。",[...wh,...choice],baseHint(a));
        }
      }
    }
    if(unit==="名詞・代名詞の基本")for(const n of N)for(const p of owners){
      const {S,j,one,own,o,mine}=p, k=2+(p.i+n.i)%7;
      add("複数形",n.n,`${j}は${n.j}を${k}${n.c}持っています。`,`${S} ${p.have} ${numbers[k]} [${n.pl}].`,`2つ以上なので ${n.n} の複数形 ${n.pl} を使います。`,[n.n,n.n+"'s",n.pl+"'"],"単数形　"+n.n);
      if(p.i<6){
        const choices=[p.s,own,o,mine,"me","we","your","theirs","him"];
        add("所有格",n.n,`これは${j}の${n.j}です。`,`This is [${own}] ${n.n}.`,"名詞の前には「〜の」を表す所有格を置きます。",choices);
        add("所有代名詞",n.n,`この${n.j}は${j}のものです。`,`This ${n.n} is [${mine}].`,"後ろに名詞が続かない「〜のもの」には所有代名詞を使います。",choices);
        add("目的格",n.n,`この${n.j}は${j}のためのものです。`,`This ${n.n} is for [${o}].`,"前置詞 for の後ろでは目的格を使います。",choices);
        add("主格",n.n,`${j}はこの${n.j}を使います。`,`[${S} ${one?"uses":"use"}] this ${n.n}.`,"主格と、その主語に合う一般動詞の形を選びます。",[...choices,"use","uses"],"use を使用");
      }
    }
    if(unit==="疑問詞を使った疑問文"){
      for(const p of people.slice(1,8)){
        const d=p.one?"does":"do";
        for(const n of N){
          add("数",n.n,`${p.j}は${n.j}を何${n.c}持っていますか。`,`[How many ${n.pl}] ${d} ${p.s} have?`,"How many の直後は数えられる名詞の複数形です。",["much","What",n.n,"often"],"単数形　"+n.n);
          add("所有",n.n,`${p.j}はだれの${n.j}を使いますか。`,`[Whose ${n.n} ${d}] ${p.s} use?`,"Whose ＋ 名詞の後ろは疑問文の語順です。",["Who","Which","do","does",n.pl],"名詞　"+n.n);
          add("選択",n.n,`${p.j}はどちらの${n.j}を使いますか。`,`[Which ${n.n} ${d}] ${p.s} use?`,"限られた候補の中でどちらかを尋ねるときは Which を使います。",["Whose","Where","do","does",n.pl],"名詞　"+n.n);
        }
        for(const [n,j] of P){
          add("時刻",n,`${p.j}は何時に${j}に着きますか。`,`[What time ${d}] ${p.s} get to the ${n}?`,"時刻は What time で尋ねます。",["When","How","many","do","does"]);
          add("人",n,`${p.j}は${j}でだれに会いますか。`,`[Who ${d}] ${p.s} meet at the ${n}?`,"会う相手を尋ねるので Who。主語に合わせて do / does を選びます。",wh,"",{acceptedOnly:["Whom "+d]});
        }
        for(const a of A){
          for(const [w,j] of [["Where","どこで"],["When","いつ"],["Why","なぜ"]]){
            if(w==="Where"&&a.en.endsWith("online"))continue;
            add(w,a.en,`${p.j}は${j}${a.stem}ますか。`,`[${w} ${d}] ${p.s} ${a.en}?`,`「${j}」に対応するのは ${w}。その後は疑問文の語順です。`,[...wh,"do","does"]);
          }
        }
      }
      for(const [i,[n,j]] of P.entries()){
        const [n2,j2]=P[(i+1)%P.length];
        add("二者択一",n,`あなたは${j}と${j2}のどちらに行きますか。`,`[Which do] you go to, the ${n} [or] the ${n2}?`,"Which で始め、選択肢を or でつなぎます。",["and","Where","What","does"]);
        add("感嘆文",n,`あれはなんて大きな${j}なのでしょう。`,`[What a large] ${n} that is!`,"What ＋ a ＋ 形容詞 ＋ 名詞 ＋ 主語 ＋ 動詞の語順です。",["How","an","the"],"large を使用");
        add("感嘆文",n,`この${j}はなんて大きいのでしょう。`,`[How large] this ${n} is!`,"How の直後には形容詞を置き、主語と動詞を続けます。",["What","a","the"],"large を使用");
        add("内容",n,`あなたは${j}で何をしますか。`,`[What do] you do at the ${n}?`,"内容を尋ねる What に、疑問文を作る do を続けます。",wh);
      }
    }
    if(unit==="存在構文")for(const n of N)for(const [loc,lj] of pairs("on the desk|机の上;in the box|箱の中;on the table|テーブルの上;on the shelf|棚の上;in this room|この部屋;on the floor|床の上;in the classroom|教室;in the office|事務室")){
      if(n.n==="box"&&loc==="in the box")continue;
      const choice=["There","there","is","are","it","they","not","any"];
      const j=lj+"に"+n.j+"が",item=article(n.n),k=2+(n.i+loc.length)%6;
      add("単数",n.n,`${j}1${n.c}あります。`,`[There is] ${item} ${loc}.`,"後ろの名詞が単数なので There is を使います。",choice);
      add("複数",n.n,`${j}${k}${n.c}あります。`,`[There are] ${numbers[k]} ${n.pl} ${loc}.`,"後ろの名詞が複数なので There are を使います。",choice);
      add("否定",n.n,`${lj}には${n.j}が1${n.c}もありません。`,`[There are not] any ${n.pl} ${loc}.`,"複数の名詞を使い、are の後ろに not を置きます。",choice);
      add("疑問",n.n,`${j}ありますか。`,`[Is there] ${item} ${loc}?`,"単数の名詞について尋ねるときは Is there の順です。",choice);
      add("数",n.n,`${lj}に${n.j}は何${n.c}ありますか。`,`[How many] ${n.pl} [are there] ${loc}?`,"How many ＋ 複数名詞の後ろは are there の語順です。",["much","What","is","they"]);
    }
    if(unit==="方法をたずねる文"){
      for(const [en,j] of P){
        for(const [from,jf] of pairs("from here|ここから;from your house|あなたの家から;from the station|駅から;from the hotel|ホテルから;from the school|学校から")){
          if(from.endsWith(" "+en))continue;
          add("行き方",en,`あなたは${jf}${j}までどうやって行きますか。`,`[How do you] get to the ${en} ${from}?`,"相手の普段の方法を尋ねる形は How do you ...? です。",["Where","What","can","I"]);
          add("行く方法",en,`私は${jf}どうすれば${j}に行けますか。`,`[How can I] get to the ${en} ${from}?`,"できる方法を尋ねるときは How can I ...? を使います。",["Where","What","do","you"]);
        }
      }
      for(const a of A){
        add("方法",a.en,`あなたはどうやって${a.stem}ますか。`,`[How do you] ${a.en}?`,"方法を尋ねる How の後ろに do you を続けます。",["What","Where","does","we"]);
        for(const p of [people[0],people[2]])add("可能",a.en,`${p.j}はどうすれば${a.j}ことができますか。`,`[How can ${p.s}] ${a.en}?`,"How ＋ can ＋ 主語の後ろは動詞の原形です。",["What","Where","do","I","we"]);
        add("依頼",a.en,`${a.te}くれますか。`,`[Can you ${a.v}] ${a.obj}?`,"Can you ＋ 動詞の原形で、相手に依頼できます。",["Do","How",a.v,a.vs,"does","we"],baseHint(a));
      }
    }
    if(unit==="基本表現の広がり①")for(const a of A){
      const forms=[a.v,a.vs,"Can","Please","Don't","do"];
      add("命令",a.en,`${a.te}ください。`,`[Please ${a.v}] ${a.obj}.`,"Please の次には動詞の原形を置きます。",forms,baseHint(a)+"（Please で始める）");
      add("否定命令",a.en,`${a.te}はいけません。`,`[Don't ${a.v}] ${a.obj}.`,"禁止する命令は Don't ＋ 動詞の原形です。",forms,baseHint(a)+"（短縮形を使用）");
      for(const p of people){
        add("できる",a.en,`${p.j}は${a.j}ことができます。`,`${p.S} [can ${a.v}] ${a.obj}.`,"主語が誰でも can の後ろは原形です。",forms,baseHint(a));
        add("できない",a.en,`${p.j}は${a.j}ことができません。`,`${p.S} [can't ${a.v}] ${a.obj}.`,"can't ＋ 動詞の原形で「できない」と表します。",forms,baseHint(a)+"（短縮形を使用）");
        if(p.i>0)add("可能の疑問",a.en,`${p.j}は${a.j}ことができますか。`,`[Can] ${p.s} [${a.v}] ${a.obj}?`,"Can を主語の前に置き、動詞は原形にします。",forms,baseHint(a));
      }
    }
    const now=unit==="現在進行形",past=unit==="過去形の基本",pastIng=unit==="過去・進行形の発展";
    if(now||past||pastIng||['接続詞 when', '未来表現', '接続詞 if', '助動詞・必要を表す文', '不定詞・動名詞', '接続詞と文をつなぐ表現', 'It is 構文', '人やものを説明する文', '現在完了', 'thatを使う文・間接疑問文', '不定詞の発展', '仮定法'].includes(unit))
    for (const p of people){
      const {s,S,j,one,be,was,have}=p;
      if(past||pastIng)for(const [i,[n,nj]] of P.entries()){
        const [time,t]=pastTime[(p.i+i)%5];
        add("過去の状態",n,`${j}は${t}、${nj}にいました。`,`${S} [${was}] at the ${n} ${time}.`,"過去の状態なので、主語に合わせて was / were を選びます。",beWords);
        add("過去の否定",n,`${j}は${t}、${nj}にいませんでした。`,`${S} [${was} not] at the ${n} ${time}.`,"過去の be動詞の後ろに not を置きます。",beWords);
        if(p.i)add("過去の疑問",n,`${j}は${t}、${nj}にいましたか。`,`[${cap(was)} ${s}] at the ${n} ${time}?`,"was / were を主語の前に置きます。",[...beWords,"he","they","you"]);
      }
      for(const a of A){
        const {v,vs,ing,obj,en,stem,te,forms}=a, topic=en;
        const [tm,t]=pastTime[(p.i+a.i)%5],[fm,f]=futureTime[(p.i+a.i)%5];
        const hint=baseHint(a);
        if(now||pastIng){
          const B=now?be:was,mark=now?"now":"at that time",time=now?"今":"そのとき";
          const choice=[v,vs,ing,...(now?["am","are","is"]:["was","were","is","are"]),"not"];
          const why=now?"今している動作は be動詞の現在形 ＋ 動詞のing形です。":"過去のある時点で進行中の動作には was / were ＋ 動詞のing形を使います。";
          add("進行形の肯定",topic,`${j}は${time}、${te}${now?"います":"いました"}。`,`${S} [${B} ${ing}] ${obj} ${mark}.`,why,choice,hint);
          add("進行形の否定",topic,`${j}は${time}、${te}${now?"いません":"いませんでした"}。`,`${S} [${B} not ${ing}] ${obj} ${mark}.`,why+" 否定は be動詞の後ろに not を置きます。",choice,hint);
          if(p.i)add("進行形の疑問",topic,`${j}は${time}、${te}${now?"います":"いました"}か。`,`[${cap(B)}] ${s} [${ing}] ${obj} ${mark}?`,why+" be動詞を主語の前に出します。",choice,hint);
        }
        if(past){
          add("過去形",topic,`${j}は${t}、${stem}ました。`,`${S} [${a.past}] ${obj} ${tm}.`,`${v} の過去形は ${a.past} です。`,forms,hint);
          add("一般動詞の否定",topic,`${j}は${t}、${stem}ませんでした。`,`${S} [didn't ${v}] ${obj} ${tm}.`,"didn't が過去を表すので、続く動詞は原形です。",[...forms,...aux],hint+"（短縮形を使用）");
          if(p.i)add("一般動詞の疑問",topic,`${j}は${t}、${stem}ましたか。`,`[Did] ${s} [${v}] ${obj} ${tm}?`,"Did ＋ 主語 ＋ 動詞の原形で過去のことを尋ねます。",[...forms,...aux],hint);
        }
        if(unit==="接続詞 when"){
          const choice=[...conj,was==="was"?"were":"was",v,vs], why="時を表す when の後ろに主語と動詞を続けます。";
          add("後半にwhen",topic,`電話が鳴ったとき、${j}は${te}いました。`,`${S} [${was} ${ing}] ${obj} [when] the phone rang.`,why+" そのとき進行中だった動作は過去進行形です。",choice,hint);
          add("文頭にwhen",topic,`${j}が${te}いたとき、大きな音がしました。`,`[When] ${s} [${was} ${ing}] ${obj}, there was a loud noise.`,why+" when の節を先に置くときは、節の後ろをコンマで区切ります。",choice,hint);
          if(p.i!==1)add("同時の動作",topic,`あなたが帰宅したとき、${j}は${te}いました。`,`[When] you [got] home, ${s} ${was} ${ing} ${obj}.`,why+" get の過去形は got です。",[...conj,"get","gets"],"帰宅する　get home");
        }
        if(unit==="未来表現"){
          const choice=["going","to",...beWords,"will",...forms];
          add("予定",topic,`${j}は${f}、${a.j}予定です。`,`${S} [${be} going to ${v}] ${obj} ${fm}.`,"予定は主語に合う be動詞 ＋ going to ＋ 動詞の原形で表します。",choice,hint);
          if(p.i)add("予測",topic,`${j}は${f}、${a.j}でしょう。`,`${S} [will ${v}] ${obj} ${fm}.`,"予測の will に続く動詞は原形です。",choice,hint);
          add("未来の否定",topic,`${j}は${f}、${a.j}ことはないでしょう。`,`${S} [will not ${v}] ${obj} ${fm}.`,"will の直後に not を入れ、原形を続けます。",choice,hint);
          if(p.i)add("未来の疑問",topic,`${j}は${f}、${a.j}でしょうか。`,`[Will] ${s} [${v}] ${obj} ${fm}?`,"Will を主語の前に置き、動詞は原形です。",choice,hint);
        }
        if(unit==="接続詞 if" && p.i!==2){
          const h=one?"has":"have",is=one?vs:v,choice=["when","and","if","will","has","have",...forms];
          add("条件が先",topic,`もし${j}に時間があれば、${f}、${j}は${a.j}でしょう。`,`[If] ${s} [${h}] time, ${s} [will ${v}] ${obj} ${fm}.`,"未来の条件でも if の節は現在形です。結果を述べる節で will を使います。",choice,hint);
          if(p.i!==0)add("条件が後",topic,`もし${j}が${f}${a.j}なら、私は${j}を手伝います。`,`I [will] help ${p.o} [if] ${s} [${is}] ${obj} ${fm}.`,"条件の if 節には現在形を使い、主語に応じて動詞を変えます。",choice,hint);
        }
        if(unit==="助動詞・必要を表す文"){
          const choice=[...mod,...forms,"not","don't","doesn't"];
          add("義務",topic,`${j}は${a.j}必要があります。`,`${S} [${have} to ${v}] ${obj}.`,"主語に合わせて have / has を選び、to の後ろは原形にします。",choice,hint);
          add("不要",topic,`${j}は${a.j}必要はありません。`,`${S} [${one?"doesn't":"don't"} have to ${v}] ${obj}.`,"「必要はない」は don't / doesn't have to です。禁止の must not と区別します。",choice,hint+"（短縮形を使用）");
          if(p.i)add("必要かどうか",topic,`${j}は${a.j}必要がありますか。`,`[${one?"Does":"Do"}] ${s} [have to ${v}] ${obj}?`,"Do / Does を前に出したら、主語の後ろは have to にします。",choice,hint);
          add("禁止",topic,`${j}はここで${te}はいけません。`,`${S} [must not ${v}] ${obj} here.`,"禁止は must not ＋ 動詞の原形です。",choice,hint);
          add("強い義務",topic,`${j}は今日、必ず${a.j}必要があります。`,`${S} [must ${v}] ${obj} today.`,"強い義務の must に続く動詞は原形です。",choice,hint);
          if(!p.i){
            add("許可",topic,`私はここで${te}もよろしいですか。`,`[May I ${v}] ${obj} here?`,"丁寧に許可を求める形は May I ＋ 動詞の原形です。",choice,hint+"（M で始める）");
            add("提案",topic,`一緒に${stem}ましょうか。`,`[Shall we ${v}] ${obj} together?`,"Shall we ＋ 動詞の原形で一緒にすることを提案します。",choice,hint);
            add("可能",topic,`私たちはここで${a.j}ことができます。`,`We [can ${v}] ${obj} here.`,"可能の can の後ろは動詞の原形です。",choice,hint);
          }
        }
        if(unit==="不定詞・動名詞"){
          const choice=[...forms,"to","for","of"];
          add("不定詞・名詞的用法",topic,`${j}は${a.j}ことを望んでいます。`,`${S} ${one?"wants":"want"} [to ${v}] ${obj}.`,"want の目的語には to ＋ 動詞の原形を置きます。",choice,hint);
          if(!["look at","listen to","respond to","check","review","promote","choose","feed","wash","send"].includes(v))add("不定詞・副詞的用法",topic,`${j}は${a.j}ために早く起きました。`,`${S} got up early [to ${v}] ${obj}.`,"「〜するために」という目的を to ＋ 動詞の原形で表します。",choice,hint);
          add("不定詞・形容詞的用法",topic,`${j}には${a.j}時間があります。`,`${S} ${have} time [to ${v}] ${obj}.`,"time を後ろから「〜するための」と説明する不定詞です。",choice,hint);
          if(!["respond to","inspect","monitor","promote","calculate","distribute","wash","check","deliver","carry","review","investigate","search for","pick up"].includes(v))add("動名詞",topic,`${j}は${a.j}のを楽しんでいます。`,`${S} ${one?"enjoys":"enjoy"} [${ing}] ${obj}.`,"enjoy の目的語には動名詞を使います。前置詞が必要な動詞では前置詞も残します。",choice,hint);
          if(["read","write","make","wash","draw","clean","bake","paint","build","edit","translate","analyze","examine","inspect","review"].includes(v))
            add("動名詞・完了",topic,`${j}は${a.j}のを終えました。`,`${S} [finished ${ing}] ${obj}.`,"finish の後ろは動名詞です。過去の内容なので finished を使います。",["finish","finishes","to",...forms],"finish と "+v+" を使用");
          if(!["look at","listen to","look after","monitor","promote","search for"].includes(v))
            add("動名詞・過去",topic,`${j}は${a.j}のをやめました。`,`${S} [stopped ${ing}] ${obj}.`,"stop ＋ 動名詞で「〜するのをやめる」。目的の to と区別します。",["stop","stops","stopped",...choice],"stop と "+split(v)[0]+" を使用");
        }
        if(unit==="接続詞と文をつなぐ表現"){
          const words=["think","thinks","am","is","sure",...conj];
          add("理由",topic,`${j}は${te}いたので、電話に出ませんでした。`,`${S} didn't answer the phone [because] ${s} [${was} ${ing}] ${obj}.`,"理由を表す because の後ろに主語と動詞を置きます。ここでは過去進行形です。",[...conj,"was","were",v],hint);
          if(p.i!==0){
            add("意見",topic,`私は${j}が${f}${a.j}と思います。`,`I [think that] ${s} will ${en} ${fm}.`,"think that の後ろに、思っている内容を文の形で続けます。",words);
            add("確信",topic,`私は${j}が${f}${a.j}と確信しています。`,`I am [sure that] ${s} will ${en} ${fm}.`,"be sure that の後ろに、確信している内容を続けます。",words);
            add("希望",topic,`私は${j}が${a.j}といいなと思います。`,`I [hope that] ${s} will ${en}.`,"hope that の後ろに願っていることを続けます。",["think","hopes","because","if"]);
          }
        }
        if(unit==="It is 構文"&&p.i<6){
          for(const [i,[adj,ja]] of pairs("easy|簡単;difficult|難しい;important|大切;necessary|必要").entries()){
            const st=`${j}にとって、${a.j}ことは${ja}${i===1?"":"なこと"}です。`.replace("簡単なことです","簡単です").replace("必要なことです","必要です");
            const rewrite=(p.i+a.i+i)%4===0, inverse=rewrite&&(a.i+p.i)%2===0;
            const lead=`To ${en} is ${adj} for ${p.o}.`;
            const tail=`It is ${adj} for ${p.o} to ${en}.`;
            const marked=inverse?`[To ${v}] ${obj} is ${adj} [for ${p.o}].`:`[It is] ${adj} [for ${p.o} to ${v}] ${obj}.`;
            add(rewrite?"書き換え":"形式主語",topic,st,marked,"It is ＋ 形容詞 ＋ for 人 ＋ to 原形。to 以下を主語にすると、for 人は形容詞の後ろに残ります。",["of","to","for",p.s,ing,"This"],rewrite?`同じ意味に書き換えよう　${inverse?tail:lead} → ${inverse?"To":"It"} で始める`:hint+"（It で始める）",{rewrite});
          }
        }
        if(unit==="人やものを説明する文"&&p.i<6){
          const choice=["let","made","helped","to",p.s,ing,vs];
          add("許可",topic,`先生は${j}に${a.j}ことを許してくれました。`,`The teacher [let ${p.o} ${v}] ${obj}.`,"let ＋ 人 ＋ 動詞の原形で「人が〜することを許す」。let の過去形も let です。",choice,hint);
          add("強制",topic,`先生は${j}に無理やり${stem}させました。`.replace(/しさせ/,"させ").replace(/みさせ/,"ませ").replace(/きさせ/,"かせ").replace(/りさせ/,"らせ").replace(/いさせ/,"わせ").replace(/びさせ/,"ばせ").replace(/ちさせ/,"たせ"),`The teacher [made ${p.o} ${v}] ${obj}.`,"make ＋ 人 ＋ 動詞の原形で「人に〜させる」。過去形は made です。",choice,hint);
          add("手助け",topic,`友達は、${j}が${a.j}のを手伝ってくれました。`,`A friend [helped ${p.o} ${v}] ${obj}.`,"help ＋ 人 ＋ 動詞の原形で「人が〜するのを助ける」と表せます。",choice,hint+"（to を使わない）");
        }
        if(unit==="現在完了"){
          const choice=["have","has","had","been","did",...forms],why="主語に合わせた have / has の後ろに過去分詞を置きます。";
          if(a.i%3!==0 && !["promote","monitor","search for","discuss","investigate","look after","look at","listen to"].includes(v)){
            add("直前の完了",topic,`${j}はちょうど${a.ta}ところです。`,`${S} [${have} just ${a.pp}] ${obj}.`,why+" just は「ちょうど今」を表します。",[...choice,"just","already"],hint+"（just を使用）",{alt:`${j}なら、たった今${a.ta}ばかりだよ。`});
          }
          if(!["play","listen to","watch","wash","carry","feed","look at","look after","check","pick up","promote","monitor","search for"].includes(v)){
            add("経験・肯定",topic,`${j}は以前${a.ta}ことがあります。`,`${S} [${have} ${a.pp}] ${obj} before.`,why+" before は「以前に」という経験を示します。",choice,hint,{alt:`${j}は前にも${a.ta}ことがあるんだ。`});
          }
          add("完了",topic,`${j}はすでに${stem}ました。`,`${S} [${have} already ${a.pp}] ${obj}.`,why+" already は助動詞と過去分詞の間です。",[...choice,"yet","just"],hint+"（already を使用）");
          add("未完了",topic,`${j}はまだ${te}いません。`,`${S} [${have} not ${a.pp}] ${obj} yet.`,why+" not ... yet で「まだ〜していない」です。",choice,hint);
          add("経験",topic,`${j}は今までに一度も${a.ta}ことがありません。`,`${S} [${have} never ${a.pp}] ${obj}.`,why+" never で経験が一度もないことを表します。",[...choice,"ever","never"],hint);
          if(p.i)add("経験の疑問",topic,`${j}はこれまでに${a.ta}ことがありますか。`,`[${cap(have)}] ${s} [ever ${a.pp}] ${obj}?`,"Have / Has ＋ 主語 ＋ ever ＋ 過去分詞で経験を尋ねます。",choice,hint);
          if(!["send","choose","check","take","feed","sing","wash","look at","pick up","carry","plant","bake","make","read","write","draw","watch","build","plan","paint","prepare","clean","measure"].includes(v)){
            const since=(p.i+a.i)%2===0;
            add("完了進行形",topic,`${j}は${since?"今朝から":"この2時間"}ずっと${te}います。`,`${S} [${have} been ${ing}] ${obj} [${since?"since":"for"}] ${since?"this morning":"two hours"}.`,"続いている動作は have / has been ＋ ing形。起点には since、期間には for を使います。",["for","since","been","have","has",a.pp],hint);
          }
        }
        if(unit==="thatを使う文・間接疑問文"&&p.i!==0){
          for(const [emotion,ja] of [["glad","うれしいです"],["happy","うれしく思います"],["surprised","驚いています"]]){
            add("感情",topic,`私は${j}が${a.ta}こと${emotion==="surprised"?"に":"が"}${ja}。`,`I am [${emotion} that] ${s} ${a.past} ${obj}.`,"感情を表す形容詞の後ろに that ＋ 主語 ＋ 動詞を続け、理由を伝えます。",["glad","happy","surprised","to","when","because"],emotion+" を使用");
          }
          for(const [w,wj] of [["where","どこで"],["when","いつ"],["why","なぜ"]]){
            if(w==="where"&&en.endsWith("online"))continue;
            add("間接疑問・"+w,topic,`私は${j}が${wj}${a.ta}か知っています。`,`I know [${w} ${s} ${a.past}] ${obj}.`,"文の中の疑問は、疑問詞 ＋ 主語 ＋ 動詞の語順です。did を使った疑問文の語順にしません。",[...wh,"did",v],hint);
          }
        }
        if(unit==="不定詞の発展"){
          add("疑問詞＋to",topic,`${j}はどうやって${a.j}か知っています。`,`${S} ${one?"knows":"know"} [how to ${v}] ${obj}.`,"方法は how to ＋ 動詞の原形で表します。",["what","where","when","for",ing],hint+"（疑問詞＋不定詞）");
          add("時期",topic,`${j}はいつ${a.j}べきか知っています。`,`${S} ${one?"knows":"know"} [when to ${v}] ${obj}.`,"「いつ〜すべきか」は when to ＋ 動詞の原形です。",["how","where","what","for",ing],hint+"（疑問詞＋不定詞）");
          if(p.i<6){
            add("依頼",topic,`先生は${j}に${a.j}ように頼みました。`,`The teacher [asked ${p.o} to ${v}] ${obj}.`,"ask ＋ 人 ＋ to 原形で「人に〜するように頼む」です。",["told","ask",p.s,ing,"for"],hint);
            add("指示",topic,`先生は${j}に${a.j}ように言いました。`,`The teacher [told ${p.o} to ${v}] ${obj}.`,"tell ＋ 人 ＋ to 原形の形で指示を伝えます。tell の過去形は told。",["asked","tell",p.s,ing,"for"],hint);
            if(p.i!==0&&p.i!==2)add("希望",topic,`私は${j}に${te}ほしいです。`,`I [want ${p.o} to ${v}] ${obj}.`,"want の後ろに動作をする人を目的格で置き、to ＋ 動詞の原形を続けます。",["hope","wanted",p.s,ing,"for"],hint);
          }
        }
        if(unit==="仮定法"&&p.i<6){
          const choices=["if","will","would","could","can","was","were","wish",vs];
          add("願い",topic,`${j}は${a.j}ことができたらいいのにと思っています。`,`${S} [${one?"wishes":"wish"} ${s} could ${v}] ${obj}.`,"今できないことへの願いは wish ＋ 主語 ＋ could ＋ 動詞の原形で表します。",choices,hint);
          add("今の事実と異なる条件",topic,`もし${j}にもっと時間があれば、${j}は${a.j}のに。`,`[If] ${s} [had] more time, ${s} [would ${v}] ${obj}.`,"今の事実と異なる条件は if ＋ 過去形、結果は would ＋ 動詞の原形にします。",choices,hint);
          if(!p.i){
            add("立場",topic,`もし私があなたなら、${a.j}のに。`,`[If I were] you, I [would ${v}] ${obj}.`,"If I were you で相手の立場を仮定し、would ＋ 動詞の原形を続けます。",choices,hint+"（be動詞は were）");
            add("能力の仮定",topic,`もし私が${a.j}ことができれば、あなたを手伝うのに。`,`[If I could ${v}] ${obj}, I [would] help you.`,"現実にはできないことを If I could で仮定します。",choices,hint);
          }
        }
      }
      if(unit==="現在完了")for(const [i,[loc,lj]] of P.entries()){
        const k=2+(i+p.i)%6;
          if(i%2===0){
            const sinceText=["last spring","last April","last summer","last May","last winter"][i/2],sj=["去年の春","去年の4月","去年の夏","去年の5月","去年の冬"][i/2];
            add("継続・起点",loc,`${j}は${sj}からずっと${lj}の近くで働いています。`,`${S} [${have} worked] near the ${loc} [since] ${sinceText}.`,"働き始めた時点の前には since を置きます。現在までの継続を現在完了で表します。",["work","working","has","have","for","from"],"work を使用（現在完了形）",{alt:`${sj}から今まで、${j}はずっと${lj}の近くで働いているよ。`});
          }
        add("継続",loc,`${j}は${k}年間ずっと${lj}の近くに住んでいます。`,`${S} [${have} lived] near the ${loc} [for] ${numbers[k]} years.`,"継続の現在完了を使います。起点には since、期間には for を使います。",["since","for","live","has","have","living"],"live を使用");
      }
    }
    if(unit==="人にものを渡す・伝える文")for(const x of people.slice(3)){
      for(const y of people.slice(0,6))if(y.i!==x.i){
        for(const n of N){
          const choice=["to","for",y.s,y.own,"show","give","gave","showed"];
          add("見せる",n.n,`${x.j}は${y.j}にこの${n.j}を見せました。`,`${x.S} [showed ${y.o}] this ${n.n}.`,"show の過去形 showed の後ろに「人、もの」の順で置きます。",choice);
          add("渡す",n.n,`${x.j}は${y.j}にこの${n.j}を渡しました。`,`${x.S} [gave ${y.o}] this ${n.n}.`,"give の過去形 gave の後ろに、受け取る人を目的格で置きます。",choice,"give を使用");
          if(b<2&&!["photo","letter","key"].includes(n.n))
            add("買う",n.n,`${x.j}は${y.j}に${n.j}を1${n.c}買ってあげました。`,`${x.S} [bought ${y.o}] ${article(n.n)}.`,"buy の過去形 bought の後ろは「人、もの」の順です。",["buy","brought","for",y.s,y.own]);
        }
        for(const [en,j] of P.slice(0,4))
          add("教える",en,`${x.j}は${y.j}に${j}への道を教えました。`,`${x.S} [told ${y.o}] the way to the ${en}.`,"tell ＋ 人 ＋ 内容。tell の過去形は told です。",["tell","said","to",y.s,y.own],"tell を使用");
      }
    }
    if(unit==="前置詞の基本"||unit==="前置詞の発展"){
      const adv=unit==="前置詞の発展";
      for(const p of people){
        for(const [i,[n,j]] of P.entries()){
          const t=2+(i+p.i)%8;
          if(!adv){
            add("時刻と場所",n,`${p.j}は${t}時に${j}に着きました。`,`${p.S} arrived [at] the ${n} [at] ${numbers[t]}.`,"特定の到着地点と時刻にはどちらも at を使います。",prep);
            add("曜日",n,`${p.j}は日曜日に${j}に行きます。`,`${p.S} ${p.one?"goes":"go"} [to] the ${n} [on] Sundays.`,"行き先は to、曜日は on です。",prep);
            add("時間帯",n,`${p.j}は午前中に${j}の近くを歩きます。`,`${p.S} ${p.one?"walks":"walk"} [near] the ${n} [in] the morning.`,"近くは near、午前中は in the morning です。",prep);
          }else{
            add("形容詞",n,`${p.j}はその${j}の歴史に興味があります。`,`${p.S} ${p.be} [interested in] the history of the ${n}.`,"be interested in で「〜に興味がある」です。",["interesting","at","for","of"]);
            add("動詞",n,`${p.j}は${j}について話しました。`,`${p.S} [talked about] the ${n}.`,"話題には about を使います。talk は過去形にします。",["talk","talking","with","to"],"talk を使用");
          }
        }
        for(const n of N){
          if(adv){
            add("所有",n.n,`この${n.j}は${p.j}のものです。`,`This ${n.n} [belongs to] ${p.o}.`,"belong to の主語は単数なので belongs にします。",["belong","is","with","for"],"belong を使用");
            add("違い",n.n,`この${n.j}は${p.j}のものとは違います。`,`This ${n.n} is [different from] ${p.mine}.`,"be different from で「〜とは違う」と表します。",["differently","of","by","at"],"different と f で始まる前置詞を使用");
            add("名詞の説明",n.n,`机の上の${n.j}は${p.j}のものです。`,`The ${n.n} [on the desk] is ${p.mine}.`,"on the desk が直前の名詞を説明します。",["in","at","under","table"],"desk を使用");
          }else{
            add("動詞と前置詞",n.n,`${p.j}はその${n.j}を見ました。`,`${p.S} [looked at] the ${n.n}.`,"意識して目を向けるときは look at。過去形は looked at です。",["look","looks","for","to"],"look を使用");
            add("場所",n.n,`${p.j}の${n.j}は机の下にあります。`,`${cap(p.own)} ${n.n} is [under] the desk.`,"下にある位置を表す前置詞は under です。",prep);
          }
        }
        if(adv)for(const a of A)add("得意",a.en,`${p.j}は${a.j}のが得意です。`,`${p.S} ${p.be} [good at ${a.ing}] ${a.obj}.`,"be good at の at は前置詞です。後ろに動詞を置くときは動名詞にします。",["well","in","for",a.v],baseHint(a));
      }
    }
    if(unit==="不定詞・動名詞"){
      const extraPairs=[
        "see you|あなたに会う;meet your family|あなたの家族に会う;hear the news|その知らせを聞く;play with you|あなたと遊ぶ",
        "receive your letter|あなたの手紙を受け取る;join your team|あなたのチームに加わる;visit this museum|この博物館を訪れる;meet the artist|その芸術家に会う",
        "welcome the visitors|訪問者を迎える;share this experience|この経験を共有する;hear your opinion|あなたの意見を聞く;attend the event|その行事に出席する",
        "receive this award|この賞を受け取る;represent my country|自国を代表する;discuss this issue|この問題について話し合う;support this project|この事業を支援する"
      ];
      for(const [verb,j] of pairs(extraPairs[b])){
        const [word,...rest]=verb.split(" ");
        add("感情の理由",verb,"私は"+j+"ことができてうれしいです。",`I'm [glad to ${word}] ${rest.join(" ")}.`,"感情を表す形容詞 ＋ to ＋ 動詞の原形で、うれしい理由を伝えます。",["glad","that","for","am","of"],"glad と "+word+" を使用",{alt:`${j}ことができて、私は本当にうれしいよ。`});
      }
    }
    if(unit==="比較"){
      const comparisons=[
        "bag|かばん|big|bigger|biggest|大き|い;book|本|old|older|oldest|古|い;desk|机|small|smaller|smallest|小さ|い;box|箱|heavy|heavier|heaviest|重|い;pencil|鉛筆|long|longer|longest|長|い;bike|自転車|new|newer|newest|新し|い",
        "camera|カメラ|expensive|more expensive|most expensive|高価|です;dictionary|辞書|useful|more useful|most useful|役に立ち|ます;suitcase|スーツケース|light|lighter|lightest|軽|い;story|物語|interesting|more interesting|most interesting|面白|い;room|部屋|bright|brighter|brightest|明る|い;bike|自転車|fast|faster|fastest|速|い",
        "website|ウェブサイト|popular|more popular|most popular|人気があり|ます;explanation|説明|clear|clearer|clearest|明快|です;design|デザイン|simple|simpler|simplest|シンプル|です;machine|機械|powerful|more powerful|most powerful|強力|です;tent|テント|comfortable|more comfortable|most comfortable|快適|です;report|報告書|detailed|more detailed|most detailed|詳し|い",
        "device|装置|efficient|more efficient|most efficient|効率的|です;proposal|提案|practical|more practical|most practical|実用的|です;estimate|見積もり|accurate|more accurate|most accurate|正確|です;method|手法|effective|more effective|most effective|効果的|です;system|システム|reliable|more reliable|most reliable|信頼でき|ます;research project|研究計画|ambitious|more ambitious|most ambitious|意欲的|です"
      ];
      for(const [n,nj,adj,more,most,j,e] of pairs(comparisons[b])){
        const choice=[adj,more,most,"than","as","the","more","most"];
        for(const p of owners){
          for(const q of owners)if(q!==p){
            const en=cap(p.own)+" "+n+" is ",ja=p.j+"の"+nj+"は"+q.j+"のもの";
            add("比較級",n,ja+"より"+j+e+(e==="い"?"です。":"。"),en+`[${more} than] ${q.mine}.`,"2つのものの比較には比較級 ＋ than を使います。",choice,"原級　"+adj);
            add("同じ程度",n,ja+"と同じくらい"+j+e+(e==="い"?"です。":"。"),en+`[as ${adj} as] ${q.mine}.`,"同じ程度は as ＋ 原級 ＋ as。as は2回使います。",choice,"原級　"+adj);
          }
          for(const k of [3,4,5,6,7,8]){

            add("最上級",n,`${p.j}の${nj}はこの${k}つの中でいちばん${j}${e}${e==="い"?"です。":"。"}`,`${cap(p.own)} ${n} is [the ${most}] of these ${numbers[k]}.`,"3つ以上の中で一番なら、the と最上級を組み合わせます。",choice,"原級　"+adj);
          }
        }
      }
    }
    if(unit==="受け身"||unit==="受け身の発展"){
      const adv=unit==="受け身の発展";
      for(const n of N)for(const pl of [false,true]){
        const name=pl?"these "+n.pl:"this "+n.n, jp=pl?"これらの"+n.j:"この"+n.j;
        const B=pl?"were":"was",choice=["is","are","was","were",...(adv?["will","may","be"]:["am"]),"by","not"];
        const phrase=adv?"will be":B, why=adv?"未来の受け身は will be ＋ 過去分詞。主語が複数でも be は原形です。":"受け身は be動詞 ＋ 過去分詞。過去の文では単数に was、複数に were を使います。";
        const hint=adv?"will を使用":"";
        for(const [tm,t] of (adv?futureTime:pastTime)){
          const start=jp+"は"+t+"、"+n.pj, base=cap(name);
          add("肯定",n.n,start+(adv?"るでしょう。":"ました。"),`${base} [${phrase} ${n.pp}] ${tm}.`,why,choice,hint);
          add("否定",n.n,start+(adv?"ないでしょう。":"ませんでした。"),`${base} [${adv?"will not be":B+" not"} ${n.pp}] ${tm}.`,why+(adv?" not は will の直後です。":" not は be動詞の直後です。"),choice,hint);
          add("疑問",n.n,start+(adv?"るでしょうか。":"ましたか。"),`[${adv?"Will":cap(B)}] ${name} [${adv?"be ":""}${n.pp}] ${tm}?`,why+(adv?" Will を文頭へ出します。":" be動詞を文頭へ出します。"),choice,hint);
        }
        for(const p of people.slice(3,8)){
          add("動作主",n.n,`${jp}は${adv?"来週、":""}${p.j}によって${n.pj}${adv?"るでしょう。":"ました。"}`,`${cap(name)} [${phrase} ${n.pp} by] ${p.o}${adv?" next week":""}.`,why+" 動作主は by の後ろに置きます。",choice,hint);
        }
        if(adv)for(const [loc,j] of pairs("here|ここ;in this room|この部屋;at this school|この学校;in Japan|日本;in London|ロンドン")){
          add("可能の受け身",n.n,`${jp}は${j}で${n.pj}る可能性があります。`,`${cap(name)} [may be ${n.pp}] ${loc}.`,"「〜されるかもしれない」は may be ＋ 過去分詞です。",choice,"may を使用");
        }
      }
    }
    if(unit==="人やものを説明する文")for(const [n,j] of R){
      for(const p of people.slice(0,6)){
        if(![2,5].includes(p.i))add("呼び名",n,`その${j}は${p.j}をサムと呼びます。`,`The ${n} [calls ${p.o} Sam].`,"call ＋ 人 ＋ 呼び名。単数の主語なので calls にします。",["call","to",p.s,p.own],"呼び名　Sam");
        add("状態",n,`その${j}は${p.j}を幸せにしました。`,`The ${n} [made ${p.o} happy].`,"make ＋ 人 ＋ 形容詞で「人を〜にする」。",["make","happily",p.s,"was"],"make と happy を使用");
      }
      for(const dog of ["Max","Leo","Lucky","Tom","Sam","Jack"])
        add("命名",n+dog,`その${j}はその犬を${dog}と名づけました。`,`The ${n} [named the dog ${dog}].`,"name ＋ 名づける対象 ＋ 名前の順です。",["name","to","its","it"],"name を使用");
    }
    if(unit==="関係代名詞"||unit==="名詞を後ろから説明する文"){
      const rel=unit==="関係代名詞";
      for(const a of A)for(const p of people.slice(5)){
        if(p.i===5)continue;
        const en=rel?`[who is ${a.ing}]`:`[${a.ing}]`;
        add(rel?"主格・人":"現在分詞",a.en,`${a.te}いる人は${p.j}です。`,`The person ${en} ${a.obj} is ${p.s}.`,rel?"人が先行詞なので who または that。後ろは単数扱いの is ＋ ing形です。":"動作をしている人は現在分詞を使って名詞の後ろから説明します。",["which","what","are",a.v,a.pp],baseHint(a)+(rel?"（関係代名詞を使用）":"（分詞を使用）"),rel?{alternatives:["that is "+a.ing]}:{});
      }
      for(const n of N)for(const p of people.slice(0,8)){
        const who=p.s,choice=["who","which","that","what","is","was","were",p.o,"use","used"];
        if(rel){
          add("主格・物",n.n,`${p.j}の机の上にある${n.j}は私のものです。`,`The ${n.n} [which is] on ${p.own} desk is mine.`,"物を説明する主格は which または that です。主語になるので省略できません。",choice,"関係代名詞を使用",{alternatives:["that is"]});
          add("目的格",n.n,`これは${p.j}が昨日使った${n.j}です。`,`This is the ${n.n} [which ${who} used] yesterday.`,"関係代名詞が used の目的語です。which または that の後ろは主語 ＋ 動詞の順です。",choice,"関係代名詞と use を使用",{alternatives:[`that ${who} used`]});
        }else{
          add("過去分詞",n.n,`${p.j}によって${n.pj}た${n.j}は机の上にあります。`,`The ${n.n} [${n.pp} by] ${p.o} is on the desk.`,"「〜された」という受け身の意味をもつ過去分詞のまとまりで、直前の名詞を説明します。",["was","is","from","with","to"],"過去分詞を使用");
        }
        for(const [tm,t] of pastTime)
          add(rel?"目的格の省略":"主語＋動詞",n.n,`${p.j}が${t}見た${n.j}はここにあります。`,`The ${n.n} [${who} saw] ${tm} is here.`,"名詞の後ろに主語 ＋ 動詞を続けて説明します。saw の目的語が直前の名詞です。",["which","that",p.o,"see","seen"],"see を使用（関係代名詞は省略）");
      }
    }
    if(unit==="thatを使う文・間接疑問文")for(const [name,j] of P)for(const p of people.slice(1)){
      add("間接疑問・場所",name,`${p.j}はその${j}がどこにあるか知っていますか。`,`[${p.one?"Does":"Do"}] ${p.s} know [where] the ${name} [is]?`,"文全体は疑問文でも、中の節は where ＋ 主語 ＋ is の語順です。",["do","does","are","what","when"]);
    }
    if(["接続詞 if","接続詞 when","接続詞と文をつなぐ表現"].includes(unit))for(const [key,cond,jwhen,jif,en,j] of situations[b]){
      for(const person of [people[0],people[1],people[2],people[5]]){
        const {S,j:subj,s}=person;
        if(unit==="接続詞 if"){
          if(["supply","source"].includes(key)||person.i%2===0)add("状況と結果",key,`もし${jif}、${subj}は${j}でしょう。`,`[If] ${cond}, ${s} [will ${en.split(" ")[0]}] ${en.split(" ").slice(1).join(" ")}.`,"条件の if 節では未来のことも現在形。主節で will ＋ 動詞の原形を使います。",[...conj,"do","can","will"],"動詞の原形　"+en.split(" ")[0]);
          if(!["supply","source"].includes(key)&&person.i%2===1)add("予測と条件",key,`${subj}は、もし${jif}${j}でしょう。`,`${S} [will] ${en} [if] ${cond}.`,"結果を先に述べ、条件は if を使って後ろに置きます。",[...conj,"do","can"]);
        }else if(unit==="接続詞 when"){
          add("習慣と時",key,`${jwhen}とき、${subj}はたいてい${j}。`,`[When] ${cond}, ${s} usually ${en}.`,"習慣として「〜するとき」を表します。when の後ろにも主語と動詞を置きます。",conj);
          if(!["supply","source"].includes(key))add("時を後ろに置く",key,`${subj}は、${jwhen}ときにはいつも${j}。`,`${S} always ${en} [when] ${cond}.`,"文の後半に when を置き、どんなときの行動かを説明します。",conj);
        }else if(!["supply","source","alarm","demand","early","error","season","rain","snow","visitor","save","power","system","air","bus","festival"].includes(key)){
          add("原因と行動",key,`${jwhen}ので、${subj}は${j}つもりです。`,`${S} [will] ${en} [because] ${cond}.`,"理由を述べる節を because で導きます。",["if","when","and","but","can","will"],"will を使用");
        }
      }
    }

    if(level==="extra")advancedRows(unit,add);
    return data;
  }
  // シャッフル後も、同じ文型や同じ場面が連続しないように組み合わせる。
  // 教師用の全件表示に限って完成品を再利用。生徒の抽選には保持しない。
  const cache=new Map();
  function catalogue(unit,grade,level){
    const key=grade+":"+unit+":"+level;
    if(!cache.has(key)){
      if(cache.size>=4)cache.delete(cache.keys().next().value);
      cache.set(key,build(unit,grade,level).map(complete));
    }
    return cache.get(key);
  }
  function shuffle(seq) {
    const a=[...seq];
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  function* varied(pool){
    const groups=new Map(),used=new Set();
    for(const q of shuffle(pool)){
      if(!groups.has(q.form))groups.set(q.form,[]);
      groups.get(q.form).push(q);
    }
    let round=0;
    while(groups.size){
      const names=shuffle(groups.keys());
      if(names.length===2&&groups.has("書き換え")&&groups.has("形式主語")){
        names.splice(0,2,...(round++%4===1?["書き換え"]:["形式主語"]));
      }
      for(const name of names){
        const g=groups.get(name);
        let i=g.findIndex(q=>!used.has(q.topic));
        if(i<0)i=g.length-1;
        const [q]=g.splice(i,1);
        if(!g.length)groups.delete(name);
        if(q.topic)used.add(q.topic);
        yield complete(q);
      }
    }
  }
  const normal=s=>String(s).toLowerCase().replace(/[’‘]/g,"'").replace(/[.,?!]/g,"").replace(/\s+/g," ").trim()
    .replace(/\b(can't|cannot)\b/g,"can not").replace(/\bwon't\b/g,"will not").replace(/\bshan't\b/g,"shall not")
    .replace(/\b([a-z]+)n't\b/g,"$1 not").replace(/\bi'm\b/g,"i am").replace(/\b(you|we|they)'re\b/g,"$1 are")
    .replace(/\b(he|she|it|there|that)'s\b/g,"$1 is").replace(/\b(i|you|we|they)'ve\b/g,"$1 have")
    .replace(/\b(i|you|he|she|it|we|they)'ll\b/g,"$1 will");
  function matches(q,value,full=false){
    if(!value.trim())return false;
    const expect=full?q.fullSentence:q.blankAnswer;
    if(normal(value)===normal(expect))return true;
    return [...(q.alternatives||[]),...(q.acceptedOnly||[])].some(ans=>{
      const a=split(ans);let i=0;
      return normal(value)===normal(full?q.blankSentence.replace(/___/g,()=>a[i++]):ans);
    });
  }
  return {canServe,checksum,drafts:build,complete,lesson,units,scopeIssue,allowed,paraphrase,catalogue,consistent,varied,shuffle,matches,bands,levels};
})();
