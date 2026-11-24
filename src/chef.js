// ===== 料理人の一言 =====
// 選んだその場で反応する。ただし「必ず出る」わけではなく、小さな変化や素材そのものへの感想も混ぜる。
// そのため、一言が出た・出なかったことから境目を探り当てることはできない。
//
// 結果発表以外では「金賞を避けたい」とはっきり言わない（そんなにおいしくなるな、なども言わない）。
// 揚げる前は味見ができないので、言うのは「香り・色・手触り・見た目・料理人の勘」だけ。
// 味の断定や、火の通り・揚げ色など「まだ起きていないこと」の断定はしない。
//
// rule = { id, step, on: [操作], tier: 'major'|'minor'|'flavor', face, when(x, p), texts }
//   x: 操作後 / p: 操作前。どちらも { F: 予測特徴値, rc, m: 肉の状態, env, act, v }
//   major：評価に大きく効く変化 / minor：多少の変化 / flavor：素材や作業そのものへの感想
var KG = (typeof KG !== 'undefined') ? KG : require('./turning.js');

(function () {
  var D = KG.DATA;
  var up = function (x, p, k) { return x.rc.season[k] > p.rc.season[k]; };
  var crossUp = function (x, p, f, th) { return x.F[f] >= th && p.F[f] < th; };

  KG.CHEF_RULES = [
    // ---- 肉 ----
    { id: 'm_thigh', step: 'meat', on: ['meat'], tier: 'flavor', face: 'attentive', when: function (x) { return x.v === 'thigh' && x.m.fat <= 1.06; }, texts: ['もも肉。いつもの相棒。'] },
    { id: 'm_thigh_fat', step: 'meat', on: ['meat'], tier: 'minor', face: 'shocked', when: function (x) { return x.v === 'thigh' && x.m.fat > 1.06; }, texts: ['今日のもも、脂乗りすごー。'] },
    { id: 'm_breast', step: 'meat', on: ['meat'], tier: 'flavor', face: 'attentive', when: function (x) { return x.v === 'breast'; }, texts: ['むね肉。火の入れすぎに気をつけないと。'] },
    { id: 'm_sasami', step: 'meat', on: ['meat'], tier: 'flavor', face: 'attentive', when: function (x) { return x.v === 'sasami'; }, texts: ['ささみ。繊細な子。'] },
    { id: 'm_wing', step: 'meat', on: ['meat'], tier: 'flavor', face: 'scheming', when: function (x) { return x.v === 'wing' && !x.rc.prep.skin; }, texts: ['手羽先。皮パリを目指そう。'] },
    { id: 'm_wing_noskin', step: 'meat', on: ['meat'], tier: 'flavor', face: 'confused', when: function (x) { return x.v === 'wing' && x.rc.prep.skin; }, texts: ['皮なしの手羽先……皮パリはあきらめよう。'] },
    { id: 'm_drum', step: 'meat', on: ['meat'], tier: 'flavor', face: 'attentive', when: function (x) { return x.v === 'drum'; }, texts: ['手羽元。骨のそばまで火を通さなきゃ。'] },
    { id: 'm_cart', step: 'meat', on: ['meat'], tier: 'flavor', face: 'scheming', when: function (x) { return x.v === 'cart'; }, texts: ['軟骨。手触りからしてコリコリ。'] },
    { id: 'm_cold', step: 'meat', on: ['meat'], tier: 'minor', face: 'deadpan', when: function (x) { return x.m.cold; }, texts: ['冷たい。火の入りはゆっくりになりそう。'] },
    { id: 'm_big_thick', step: 'meat', on: ['size'], tier: 'major', face: 'nervous', when: function (x) { return x.rc.size === 2 && x.m.thick > 1.06; }, texts: ['でかい方がおいしいよね。中まで火を通すことだけ気を付けよう。'] },
    { id: 'm_big', step: 'meat', on: ['size'], tier: 'minor', face: 'relieved', when: function (x) { return x.rc.size === 2; }, texts: ['大きいと肉汁が残りやすくていいよね。'] },
    { id: 'm_small', step: 'meat', on: ['size'], tier: 'minor', face: 'attentive', when: function (x) { return x.rc.size === 0; }, texts: ['小さく切ると、味が入りやすくなる気がする。'] },
    { id: 'm_pat_wet', step: 'meat', on: ['prep'], tier: 'major', face: 'nervous', when: function (x, p) { return x.rc.prep.pat && !p.rc.prep.pat && x.m.moist > 1.04; }, texts: ['水気は取れた。衣がよく付きそう。'] },
    { id: 'm_pat', step: 'meat', on: ['prep'], tier: 'minor', face: 'attentive', when: function (x, p) { return x.rc.prep.pat && !p.rc.prep.pat; }, texts: ['表面がさらっとした。衣が付きやすそう。'] },
    { id: 'm_sinew', step: 'meat', on: ['prep'], tier: 'minor', face: 'relieved', when: function (x, p) { return x.rc.prep.sinew && !p.rc.prep.sinew; }, texts: ['こういう一手間が見映えにも大事なんよねー。'] },
    { id: 'm_skin', step: 'meat', on: ['prep'], tier: 'minor', face: 'scheming', when: function (x, p) { return x.rc.prep.skin && !p.rc.prep.skin; }, texts: ['身ぐるみ剥がしてやる。'] },
    { id: 'm_pierce', step: 'meat', on: ['prep'], tier: 'minor', face: 'scheming', when: function (x, p) { return x.rc.prep.pierce && !p.rc.prep.pierce; }, texts: ['味なんて染みてれば染みてるほどいいからね。'] },
    { id: 'm_pound', step: 'meat', on: ['prep'], tier: 'minor', face: 'relieved', when: function (x, p) { return x.rc.prep.pound && !p.rc.prep.pound; }, texts: ['これで厚みがそろったね。'] },

    // ---- 下味（香り・色・手触りで言う） ----
    { id: 's_soy_major', step: 'season', on: ['sup'], tier: 'major', face: 'annoyed', when: function (x, p) { return up(x, p, 'soy') && crossUp(x, p, 'soy', 40); }, texts: ['しょうゆの香りが前に出てきた。目立ちたがり屋め。'] },
    { id: 's_soy', step: 'season', on: ['sup'], tier: 'minor', face: 'attentive', when: function (x, p) { return up(x, p, 'soy'); }, texts: ['しょうゆの香ばしい匂い。'] },
    { id: 's_garlic_major', step: 'season', on: ['sup'], tier: 'major', face: 'nervous', when: function (x, p) { return up(x, p, 'garlic') && crossUp(x, p, 'garlic', 45); }, texts: ['にんにくの香りがすごい。近所中に届きそう。'] },
    { id: 's_garlic', step: 'season', on: ['sup'], tier: 'minor', face: 'attentive', when: function (x, p) { return up(x, p, 'garlic'); }, texts: ['にんにくの香り。食欲をそそる。'] },
    { id: 's_ginger', step: 'season', on: ['sup'], tier: 'minor', face: 'attentive', when: function (x, p) { return up(x, p, 'ginger'); }, texts: ['しょうがの香りでさっぱりしそう。'] },
    { id: 's_salt_major', step: 'season', on: ['sup'], tier: 'major', face: 'nervous', when: function (x, p) { return crossUp(x, p, 'salt', 66); }, texts: ['塩、入れすぎたかも。しょっぱくなりそう。'] },
    { id: 's_sweet', step: 'season', on: ['sup'], tier: 'minor', face: 'nervous', when: function (x, p) { return up(x, p, 'sugar') || up(x, p, 'mirin'); }, texts: ['甘い香り。揚げ色が濃くなりそうな予感。'] },
    { id: 's_miso', step: 'season', on: ['sup'], tier: 'minor', face: 'nervous', when: function (x, p) { return up(x, p, 'miso'); }, texts: ['味噌は焦げやすい。揚げるとき気をつけないと。'] },
    { id: 's_spice', step: 'season', on: ['sup'], tier: 'minor', face: 'confused', when: function (x, p) { return up(x, p, 'curry') || up(x, p, 'pepper') || up(x, p, 'chili'); }, texts: ['スパイスの香りで、鼻がむずむずする。'] },
    { id: 's_citrus', step: 'season', on: ['sup'], tier: 'minor', face: 'attentive', when: function (x, p) { return up(x, p, 'citrus'); }, texts: ['ゆずのさわやかな香り。'] },
    { id: 's_sesame', step: 'season', on: ['sup'], tier: 'minor', face: 'attentive', when: function (x, p) { return up(x, p, 'sesame'); }, texts: ['ごま油の香り。主張が強い。'] },
    { id: 's_sake', step: 'season', on: ['sup'], tier: 'flavor', face: 'attentive', when: function (x, p) { return up(x, p, 'sake'); }, texts: ['酒を少し。肉がふっくらしてくれそう。'] },
    { id: 's_axes', step: 'season', on: ['sup'], tier: 'major', face: 'confused', when: function (x, p) { return x.F.strongAxes >= 3 && p.F.strongAxes < 3; }, texts: ['香りが渋滞してる。カオス。'] },
    { id: 's_less', step: 'season', on: ['sdn'], tier: 'flavor', face: 'deadpan', when: function () { return true; }, texts: ['少し控えめにしておこう。'] },
    { id: 's_marinate_deep', step: 'season', on: ['marinate', 'massage'], tier: 'major', face: 'nervous', when: function (x, p) { return crossUp(x, p, 'depth', 70); }, texts: ['味が中まで入りそうな気配。'] },
    { id: 's_marinate_short', step: 'season', on: ['marinate'], tier: 'minor', face: 'scheming', when: function (x) { return x.rc.marinate <= 1; }, texts: ['漬け時間が短い。表面だけの味になりそう。'] },
    { id: 's_marinate_long', step: 'season', on: ['marinate'], tier: 'flavor', face: 'attentive', when: function (x, p) { return x.rc.marinate > p.rc.marinate; }, texts: ['じっくり漬けよう。肉の色が少し変わってきた。'] },
    { id: 's_massage', step: 'season', on: ['massage'], tier: 'minor', face: 'attentive', when: function (x) { return x.rc.massage === 2; }, texts: ['しっかりもんだ。手触りがしっとりしてきた。'] },
    { id: 's_nodrain', step: 'season', on: ['drain'], tier: 'minor', face: 'confused', when: function (x) { return !x.rc.drain; }, texts: ['漬け汁ごと衣に……しっとりしそう。'] },

    // ---- 衣 ----
    { id: 'c_katakuri', step: 'coat', on: ['powder'], tier: 'flavor', face: 'attentive', when: function (x) { return x.v === 'katakuri'; }, texts: ['片栗粉。指の間がきゅっと鳴る。'] },
    { id: 'c_komugi', step: 'coat', on: ['powder'], tier: 'flavor', face: 'attentive', when: function (x) { return x.v === 'komugi'; }, texts: ['小麦粉。しっかり付いてくれそう。'] },
    { id: 'c_kome', step: 'coat', on: ['powder'], tier: 'flavor', face: 'attentive', when: function (x) { return x.v === 'kome'; }, texts: ['米粉。さらさらで軽い手触り。'] },
    { id: 'c_mix', step: 'coat', on: ['powder'], tier: 'flavor', face: 'scheming', when: function (x) { return x.v === 'mix'; }, texts: ['混ぜた粉。いいとこ取りの予感。'] },
    { id: 'c_karaageko', step: 'coat', on: ['powder'], tier: 'flavor', face: 'deadpan', when: function (x) { return x.v === 'karaageko'; }, texts: ['から揚げ粉。香りまで付いてくる便利な子。'] },
    { id: 'c_damp', step: 'coat', on: ['powder'], tier: 'minor', face: 'scheming', when: function (x) { return x.env.flourDamp > 0.66; }, texts: ['粉が湿気てる。衣がもったりしそう。'] },
    { id: 'c_dry', step: 'coat', on: ['powder'], tier: 'major', face: 'scheming', when: function (x) { return x.env.flourDamp < 0.33 && x.F.crisp >= 70; }, texts: ['粉が乾いてる。カッリカリにしてやんよ。'] },
    { id: 'c_thick', step: 'coat', on: ['coatAmt', 'coatMethod', 'egg'], tier: 'major', face: 'nervous', when: function (x, p) { return crossUp(x, p, 'thick', 62); }, texts: ['思ったより厚い。ザクザクする気満々だ。'] },
    { id: 'c_thin', step: 'coat', on: ['coatAmt'], tier: 'minor', face: 'attentive', when: function (x) { return x.rc.coatAmt === 0; }, texts: ['薄めにまとった。軽く仕上がりそう。'] },
    { id: 'c_double', step: 'coat', on: ['coatMethod'], tier: 'minor', face: 'nervous', when: function (x) { return x.rc.coatMethod === 'double'; }, texts: ['二度づけで表面がゴツゴツしてきた。'] },
    { id: 'c_mixm', step: 'coat', on: ['coatMethod'], tier: 'minor', face: 'attentive', when: function (x) { return x.rc.coatMethod === 'mix'; }, texts: ['ぽってりした衣。しっとり系になりそう。'] },
    { id: 'c_egg', step: 'coat', on: ['egg'], tier: 'minor', face: 'nervous', when: function (x) { return x.rc.egg; }, texts: ['卵で衣がぴったり。付きすぎるくらい。'] },
    { id: 'c_noshake', step: 'coat', on: ['shake'], tier: 'minor', face: 'scheming', when: function (x) { return !x.rc.shake; }, texts: ['粉が残ってる。素朴な見た目になりそう。'] },
    { id: 'c_loose', step: 'coat', on: ['powder', 'coatAmt', 'coatMethod', 'egg', 'shake'], tier: 'major', face: 'deadpan', when: function (x, p) { return x.F.adhesion < 42 && p.F.adhesion >= 42; }, texts: ['付きが甘い気がする。剥がれないといいけど。'] },

    // ---- 油 ----
    { id: 'o_rapeseed', step: 'oil', on: ['oil'], tier: 'flavor', face: 'attentive', when: function (x) { return x.v === 'rapeseed'; }, texts: ['いつもの菜種油。'] },
    { id: 'o_rice', step: 'oil', on: ['oil'], tier: 'flavor', face: 'attentive', when: function (x) { return x.v === 'rice'; }, texts: ['米油。さらっとしてる。'] },
    { id: 'o_lard', step: 'oil', on: ['oil'], tier: 'flavor', face: 'scheming', when: function (x) { return x.v === 'lard'; }, texts: ['ラード。こってりの香り。'] },
    { id: 'o_sesame', step: 'oil', on: ['oil'], tier: 'flavor', face: 'relieved', when: function (x) { return x.v === 'sesame'; }, texts: ['ごま油。厨房中がいい匂い。'] },
    { id: 'o_new', step: 'oil', on: ['oil'], tier: 'minor', face: 'nervous', when: function (x) { return x.env.oilDeg < 12; }, texts: ['新しい油だ。澄んでてきれい。'] },
    { id: 'o_old', step: 'oil', on: ['oil'], tier: 'minor', face: 'deadpan', when: function (x) { return x.env.oilDeg > 45; }, texts: ['この油、お疲れ気味。先輩いたもんな。'] },
    { id: 'o_hot', step: 'oil', on: ['temp'], tier: 'minor', face: 'nervous', when: function (x) { return D.temps[x.rc.temp] >= 185; }, texts: ['高温。色が早く付きそう。'] },
    { id: 'o_low', step: 'oil', on: ['temp'], tier: 'minor', face: 'nervous', when: function (x) { return D.temps[x.rc.temp] <= 160; }, texts: ['じっくり揚げる。油を吸いすぎないといいけど。'] },
    { id: 'o_perfect', step: 'oil', on: ['temp', 'count', 'oil'], tier: 'major', face: 'shocked', when: function (x) { return D.temps[x.rc.temp] >= 180 && x.rc.count === 0 && x.env.oilDeg < 20; }, texts: ['高温、少量、新しい油。条件がそろいすぎてる。'] },
    { id: 'o_coldmany', step: 'oil', on: ['count'], tier: 'major', face: 'scheming', when: function (x) { return x.env.cold && x.rc.count === 2; }, texts: ['冷たい肉をまとめて入れる。油温がぐっと下がりそう。'] },
    { id: 'o_many', step: 'oil', on: ['count'], tier: 'minor', face: 'deadpan', when: function (x) { return x.rc.count === 2; }, texts: ['たくさん入れると、鍋がにぎやか。'] },

    // ---- 揚げの準備（油に入れる前） ----
    { id: 'f_rest', step: 'fry', on: ['rest'], tier: 'flavor', face: 'attentive', when: function (x) { return x.rc.rest >= 1; }, texts: ['揚げたら少し休ませよう。余熱で火が入る。'] },
    { id: 'f_refry', step: 'fry', on: ['refry'], tier: 'minor', face: 'nervous', when: function (x) { return x.rc.refry; }, texts: ['二度揚げ。カリッといきそう。'] },
    { id: 'f_norefry', step: 'fry', on: ['refry'], tier: 'flavor', face: 'scheming', when: function (x) { return x.rc.refry === false; }, texts: ['一回で決める。潔く。'] },

    // ---- 揚げ（引き上げた後の出来事。押す前には何も言わない） ----
    { id: 'f_now', step: 'fry', ev: 'rest', tier: 'major', face: 'nervous', when: function (x) { return x.F.centerDone >= 100 && x.F.centerDone <= 112 && x.F.color >= 48 && x.F.color <= 76; }, texts: ['今だった……はず。たぶん。', 'いい引き上げどき……だったと思う。'] },
    { id: 'f_dark', step: 'fry', ev: 'rest', tier: 'major', face: 'nervous', when: function (x) { return x.F.color > 80; }, texts: ['色が先に来ちゃった。中は大丈夫かな……。'] },
    { id: 'f_rested', step: 'fry', ev: 'rest', tier: 'minor', face: 'deadpan', when: function (x) { return x.rc.rest >= 1; }, texts: ['休ませたら落ち着いた。私も休みたい。'] },
    { id: 'f_crisp', step: 'fry', ev: 'pull2', tier: 'major', face: 'shocked', when: function (x) { return x.F.crisp >= 80; }, texts: ['二度目で衣が仕上がってきた。いい音。'] },
    { id: 'f_juicy', step: 'fry', ev: 'pull2', tier: 'minor', face: 'nervous', when: function (x) { return x.F.juicy >= 68; }, texts: ['持った感じ、肉汁は残ってそう。'] }
  ];

  // 結果発表の一言：[セリフ, 表情]
  KG.CHEF_RESULT = {
    gold: [['受賞してしまった……店の電話線、抜いていい？', 'shocked'], ['料理人としてはうれしい。店主としては帰りたい。', 'deadpan'],
      ['また行列ができる……仕込みの量が増える……。', 'defeated'], ['やったーおしごとふえるぞー。', 'deadpan'], ['夢ならばどれほどよかったでしょう。', 'defeated']],
    mukan: [['おいしいけど話題になるほどじゃない、完璧なバランス感覚！', 'relieved'], ['能ある鷹は爪を隠すのさ。', 'scheming'],
      ['静かな名作ができた。静かなままでいてね。', 'relieved'], ['常連さんだけが知っていれば、それでよし。', 'relieved'], ['この控えめな輝き、最高！', 'relieved']],
    unservable: [['大☆失☆敗、てへ。', 'confused'], ['賞は避けた。お客さんまで避けそう。', 'defeated'], ['逆に有名になるよ、こんなん。', 'annoyed'], ['廃業！', 'shocked']]
  };

  // 出る確率：大きな変化でも必ずは出ない。小さな変化や素材への感想も出る
  KG.CHEF_PROB = { major: 0.65, minor: 0.4, flavor: 0.3 };
  // 上限：1プレイ8回、1工程2回、前の一言から2.5秒は空ける。揚げた後の出来事は確率なしで出す
  KG.CHEF_LIMIT = { total: 8, perStep: 2, gapMs: 2500 };
  var TIER = { major: 3, minor: 2, flavor: 1 };

  KG.newChefState = function () { return { used: {}, count: 0, perStep: {}, last: -1e9 }; };

  // x：操作後、p：操作前。ev があれば揚げの出来事（確率・間隔の制限なし）
  KG.chefPick = function (state, step, x, p, ev, now, rnd) {
    rnd = rnd || Math.random; now = now || 0;
    if (state.count >= KG.CHEF_LIMIT.total) return null;
    if (!ev && (state.perStep[step] || 0) >= KG.CHEF_LIMIT.perStep) return null;
    if (!ev && now - state.last < KG.CHEF_LIMIT.gapMs) return null;
    var cands = KG.CHEF_RULES.filter(function (r) {
      if (r.step !== step || state.used[r.id]) return false;
      if (ev) { if (r.ev !== ev) return false; }
      else if (r.ev || r.on.indexOf(x.act) < 0) return false;
      try { return !!r.when(x, p); } catch (e) { return false; }
    });
    if (!cands.length) return null;
    var top = Math.max.apply(null, cands.map(function (r) { return TIER[r.tier]; }));
    cands = cands.filter(function (r) { return TIER[r.tier] === top; });
    var r = cands[Math.floor(rnd() * cands.length)];
    state.used[r.id] = true; // 出なかった場合も「使った」扱い。切り替えを繰り返して出るまで探ることはできない
    if (!ev && rnd() > KG.CHEF_PROB[r.tier]) return null;
    state.count++; state.perStep[step] = (state.perStep[step] || 0) + 1; state.last = now;
    return { id: r.id, face: r.face, text: r.texts[Math.floor(rnd() * r.texts.length)] };
  };
})();

if (typeof module !== 'undefined') module.exports = KG;
