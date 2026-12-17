"use strict";
// 英文法わんこそば 3.22　出題・編集共通の対訳データと文型。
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
      if(f==="文頭にwhen")return s.replace("ていたとき","ていたら").replace("でいたとき","でいたら").replace("降り始めました。","降り出したんだ。");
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
hot|it is hot|暑い|暑ければ|go swimming|泳ぎに行く
cold|it is cold|寒い|寒ければ|wear a coat|コートを着る
sun|it is sunny|晴れている|晴れたら|play outside|外で遊ぶ
wind|it is windy|風が強い|風が強ければ|close the windows|窓を閉める
free|the gym is open|体育館が開いている|体育館が開いていれば|play basketball|バスケットボールをする
dry|the ground is dry|地面が乾いている|地面が乾いていれば|play baseball|野球をする`,
    `early|the train arrives early|電車が早く着く|電車が早く着けば|visit the castle|城を訪れる
cheap|the tickets are cheap|チケットが安い|チケットが安ければ|go to the concert|コンサートに行く
clear|the sky is clear|空が晴れている|空が晴れていれば|watch the stars|星を眺める
bike|the weather is nice|天気がいい|天気がよければ|go cycling|サイクリングに行く
shop|the store is crowded|店が混んでいる|店が混んでいれば|wait outside|外で待つ
beach|the sea is calm|海が穏やかな|海が穏やかなら|go fishing|釣りに行く
bus|the bus is late|バスが遅れる|バスが遅れたら|take a taxi|タクシーに乗る
library|the library is closed|図書館が閉まっている|図書館が閉まっていれば|study at home|家で勉強する`,
    `cancel|the flight is late|飛行機が遅れる|飛行機が遅れたら|contact the hotel|ホテルに連絡する
save|prices rise|物価が上がる|物価が上がれば|spend less money|出費を減らす
festival|the festival takes place|祭りが開催される|祭りが開催されれば|sell local products|地元の特産品を販売する
visitor|foreign visitors arrive|外国からの観光客が到着する|外国からの観光客が到着したら|hand out maps|地図を配る
delay|traffic is heavy|交通量が多い|交通量が多ければ|use the subway|地下鉄を使う
season|the temperature drops|気温が下がる|気温が下がれば|turn on the heater|暖房をつける
sand|the beach is dirty|浜辺が汚れている|浜辺が汚れていれば|pick up trash|ごみを拾う
market|the market is open|市場が開いている|市場が開いていれば|buy fresh vegetables|新鮮な野菜を買う`,
    `supply|the supplies arrive|支援物資が届く|支援物資が届いたら|distribute them|それらを配る
demand|demand increases|需要が増える|需要が増えれば|increase production|生産量を増やす
air|air pollution gets worse|大気汚染が悪化する|大気汚染が悪化したら|avoid outdoor activities|屋外での活動を控える
source|the information is reliable|情報が信頼できる|情報が信頼できれば|include it in the report|その情報を報告書に載せる
alarm|the alarm sounds|警報が鳴る|警報が鳴ったら|leave the building immediately|直ちに建物を出る
error|a problem occurs|問題が発生する|問題が発生したら|contact a specialist|専門家に連絡する
power|electricity costs rise|電気代が上がる|電気代が上がれば|reduce energy consumption|エネルギー消費量を減らす
system|the system fails|システムが故障する|システムが故障したら|switch to the backup system|予備のシステムに切り替える`
  ].map(rows);

  function build(unit,grade,level) {
    const b=levels.indexOf(level);
    if(b<0)throw Error("難易度の指定を確認してください");
    const A=actionSets[b], R=roles[b], P=places[b], N=items[b];
    const data=[], seen=new Set(), seenEn=new Set();
    const add=(form,topic,jp,marked,explanation,choices=[],hint="",other={})=>{
      const answer=[];
      const blankSentence=marked.replace(/\[([^\]]+)\]/g,(_,words)=>{
        const a=split(words);answer.push(...a);return a.map(()=>"___").join(" ");
      });
      const fullSentence=marked.replace(/[\[\]]/g,"");
      const normalized=canonical(jp);
      if(seen.has(normalized)||seenEn.has(fullSentence))return;
      const key=`core::${unit}::${checksum(fullSentence)}::level::${level}`;
      const q={id:key,key,sourceKey:key,level,levelScope:level,unit,grade,form,topic,band:bands[b],jp,
        fullSentence,blankSentence,blankAnswer:answer.join(" "),explanation,choices:[...new Set(choices.flatMap(split))],hint,
        generatedStored:true,...other};
      if(!consistent(q)) throw Error("空欄と答えが不一致 "+key);
      data.push(q);seen.add(normalized);seenEn.add(fullSentence);
    };
    const baseHint=a=>"動詞の原形　"+split(a.v)[0];
    const beWords=list("am are is was were be not");
    const aux=list("do does did don't doesn't didn't");
    const conj=list("when if because that but and");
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
      const choice=v1?[a.v,a.ing,"I","you","we","do","don't"]:[...a.forms,"does","do","doesn't","don't","he","she"];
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
          add("人",n,`${p.j}は${j}でだれに会いますか。`,`[Who ${d}] ${p.s} meet at the ${n}?`,"会う相手を尋ねるので Who。主語に合わせて do / does を選びます。",wh,"",{alternatives:["Whom "+d]});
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
        add("依頼",a.en,`${a.te}くれますか。`,`[Can you ${a.v}] ${a.obj}?`,"Can you ＋ 動詞の原形で、相手に依頼できます。",["Do","How",...a.forms],baseHint(a));
      }
    }
    if(unit==="基本表現の広がり①")for(const a of A){
      const forms=[...a.forms,"Can","Please","Don't","do"];
      add("命令",a.en,`${a.te}ください。`,`[Please ${a.v}] ${a.obj}.`,"Please の次には動詞の原形を置きます。",forms,baseHint(a)+"（Please で始める）");
      add("否定命令",a.en,`${a.te}はいけません。`,`[Don't ${a.v}] ${a.obj}.`,"禁止する命令は Don't ＋ 動詞の原形です。",forms,baseHint(a)+"（短縮形を使用）");
      for(const p of people){
        add("できる",a.en,`${p.j}は${a.j}ことができます。`,`${p.S} [can ${a.v}] ${a.obj}.`,"主語が誰でも can の後ろは原形です。",forms,baseHint(a));
        add("できない",a.en,`${p.j}は${a.j}ことができません。`,`${p.S} [can't ${a.v}] ${a.obj}.`,"can't ＋ 動詞の原形で「できない」と表します。",forms,baseHint(a)+"（短縮形を使用）");
        if(p.i>0)add("可能の疑問",a.en,`${p.j}は${a.j}ことができますか。`,`[Can] ${p.s} [${a.v}] ${a.obj}?`,"Can を主語の前に置き、動詞は原形にします。",forms,baseHint(a));
      }
    }
    const now=unit==="現在進行形",past=unit==="過去形の基本",pastIng=unit==="過去・進行形の発展";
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
          const choice=[v,vs,ing,B==="is"?"are":"is",B==="was"?"were":"was","not"];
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
          add("文頭にwhen",topic,`${j}が${te}いたとき、雨が降り始めました。`,`[When] ${s} [${was} ${ing}] ${obj}, it started to rain.`,why+" when の節を先に置くときは、節の後ろをコンマで区切ります。",choice,hint);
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
          const h=one?"has":"have",is=one?vs:v,choice=["when","because","if","will","has","have",...forms];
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
            add("希望",topic,`私は${j}が${a.j}といいなと思います。`,`I [hope that] ${s} will ${en}.`,"hope that の後ろに願っていることを続けます。",["wish","hopes","because","if"]);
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
        const B=pl?"were":"was",choice=["is","are","was","were","will","be","been","by","not"];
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
          if(["supply","source"].includes(key)||person.i%2===0)add("状況と結果",key,`もし${jif}、${subj}は${j}でしょう。`,`[If] ${cond}, ${s} [will ${en.split(" ")[0]}] ${en.split(" ").slice(1).join(" ")}.`,"条件の if 節では未来のことも現在形。主節で will ＋ 動詞の原形を使います。",[...conj,"would","can","will"],"動詞の原形　"+en.split(" ")[0]);
          if(!["supply","source"].includes(key)&&person.i%2===1)add("予測と条件",key,`${subj}は、もし${jif}${j}でしょう。`,`${S} [will] ${en} [if] ${cond}.`,"結果を先に述べ、条件は if を使って後ろに置きます。",[...conj,"would","can"]);
        }else if(unit==="接続詞 when"){
          add("習慣と時",key,`${jwhen}とき、${subj}はたいてい${j}。`,`[When] ${cond}, ${s} usually ${en}.`,"習慣として「〜するとき」を表します。when の後ろにも主語と動詞を置きます。",conj);
          if(!["supply","source"].includes(key))add("時を後ろに置く",key,`${subj}は、${jwhen}ときにはいつも${j}。`,`${S} always ${en} [when] ${cond}.`,"文の後半に when を置き、どんなときの行動かを説明します。",conj);
        }else if(!["supply","source","alarm","demand","early","error","season","rain","snow","visitor","save","power","system","air","bus","festival"].includes(key)){
          add("原因と行動",key,`${jwhen}ので、${subj}は${j}つもりです。`,`${S} [will] ${en} [because] ${cond}.`,"理由を述べる節を because で導きます。",["if","when","and","but","would","will"],"will を使用");
        }
      }
    }

    return data;
  }
  // シャッフル後も、同じ文型や同じ場面が連続しないように組み合わせる。
  const cache=new Map();
  function catalogue(unit,grade,level){
    const key=grade+":"+unit+":"+level;
    if(!cache.has(key)){
      if(cache.size>=40)cache.delete(cache.keys().next().value);
      cache.set(key,build(unit,grade,level));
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
        yield q;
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
    return (q.alternatives||[]).some(ans=>{
      const a=split(ans);let i=0;
      return normal(value)===normal(full?q.blankSentence.replace(/___/g,()=>a[i++]):ans);
    });
  }
  return {paraphrase,catalogue,consistent,varied,shuffle,matches,bands,levels};
})();
