// ===== 無冠のからあげ（仮） 判定エンジン =====
// 乱数は「今回の素材状態」の生成だけに使う。入力後の結果は入力と状態から決定的に計算する。
var KG = (typeof KG !== 'undefined') ? KG : require('./data.js');

(function () {
  var D = KG.DATA;
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  // 160/170/180/190℃の表から油温を線形補間
  function byTemp(tbl, t) {
    var ks = [160, 170, 180, 190], i = Math.min(2, Math.max(0, Math.floor((t - 160) / 10)));
    var a = ks[i], b = ks[i + 1], f = (t - a) / (b - a);
    return tbl[a] + (tbl[b] - tbl[a]) * f;
  }

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  KG.rng = rng;

  // ---- 今回の素材状態（肉・粉・油はそれぞれ個別の状態を持つ） ----
  KG.genConditions = function (seed) {
    var r = rng(seed);
    var lerp = function (a, b) { return a + (b - a) * r(); };
    var c = { seed: seed, meats: {}, powders: {}, oils: {}, room: Math.round(lerp(14, 31)), soyStr: lerp(0.88, 1.14) };
    Object.keys(D.meats).forEach(function (k) {
      c.meats[k] = { thick: lerp(0.84, 1.2), moist: lerp(0.88, 1.14), fat: lerp(0.82, 1.18), pen: lerp(0.82, 1.18), cold: r() < 0.5 };
    });
    Object.keys(D.powders).forEach(function (k) { c.powders[k] = { damp: r() }; });
    Object.keys(D.oils).forEach(function (k) { c.oils[k] = { deg: Math.round(lerp(0, 65)) }; });
    return c;
  };
  // 選んだ素材の状態を平らにまとめる
  KG.envOf = function (rc, c) {
    var m = c.meats[rc.meat];
    return { thick: m.thick, moist: m.moist, fat: m.fat, pen: m.pen, cold: m.cold, flourDamp: c.powders[rc.powder].damp, oilDeg: c.oils[rc.oil].deg, room: c.room, soyStr: c.soyStr };
  };
  // 状態を短い札で伝える（数値は出さない）
  KG.meatTags = function (m) {
    var L = [];
    if (m.thick > 1.08) L.push('厚め'); else if (m.thick < 0.94) L.push('薄め');
    if (m.moist > 1.05) L.push('水っぽい'); else if (m.moist < 0.95) L.push('締まっている');
    if (m.fat > 1.07) L.push('脂多め'); else if (m.fat < 0.93) L.push('脂少なめ');
    if (m.pen > 1.07) L.push('きめ粗い'); else if (m.pen < 0.93) L.push('きめ細かい');
    if (m.cold) L.push('冷たい');
    return L;
  };
  KG.powderTags = function (p) { return p.damp > 0.66 ? ['湿気ている'] : p.damp < 0.33 ? ['さらさら'] : []; };
  KG.oilTags = function (o) { return [o.deg > 45 ? '使い込み' : o.deg > 20 ? '使用中' : '新しい']; };
  KG.soyTags = function (c) { return c.soyStr > 1.05 ? ['塩気強め'] : c.soyStr < 0.95 ? ['まろやか'] : []; };

  KG.defaultRecipe = function () {
    return {
      meat: 'thigh', size: 1, prep: { pat: false, sinew: false, skin: false, pierce: false, pound: false },
      season: { soy: 0, salt: 0, garlic: 0, ginger: 0, sake: 0, sugar: 0, mirin: 0, sesame: 0, pepper: 0, curry: 0, citrus: 0, miso: 0, chili: 0 },
      massage: 1, marinate: 3, drain: true,
      powder: 'katakuri', egg: false, coatAmt: 1, coatMethod: 'dust', shake: true,
      oil: 'rapeseed', temp: 2, count: 1,
      fry1: 0, rest: 0, refry: false, fry2: 0,
      drainTime: 1, finish: 'none', garnish: 'none'
    };
  };

  function sizeOf(rc) {
    var m = D.meats[rc.meat];
    if (m.form !== 'free') return { f: 1.0, juicy: 0, pen: 1.0 };
    return D.sizes[rc.size];
  }

  // ---- 揚げ工程のパラメータ（UIのアニメーションとエンジンで共通） ----
  // T1: 一度目の揚げで中心にちょうど火が通るまでの実時間（秒）
  KG.fryParams = function (rc, c) {
    c = KG.envOf(rc, c);
    var m = D.meats[rc.meat], sz = sizeOf(rc);
    var temp = D.temps[rc.temp];
    var tempF = byTemp({ 160: 1.3, 170: 1.1, 180: 1.0, 190: 0.9 }, temp);
    var T1 = 7.2 * m.cook * sz.f * c.thick * tempF * D.counts[rc.count].f * (c.cold ? 1.12 : 1.0) * (rc.prep.pound ? 0.93 : 1.0);
    if (rc.coatAmt === 2) T1 *= 1.05;
    // 焼き色の付く速さ（1秒あたり）
    var brownMult = 1;
    for (var k in rc.season) { var s = D.seasonings[k]; if (s.brown) brownMult += 0.008 * s.brown * rc.season[k] * D.seasonStep; }
    var pw = D.powders[rc.powder];
    brownMult *= pw.color;
    if (rc.egg) brownMult += 0.1;
    if (!rc.drain) brownMult += 0.1;
    brownMult += c.oilDeg / 300 + (D.oils[rc.oil].color || 0);
    // 高温ほど、中まで火が通る前に外の色が進む（175℃を超えると急に早くなる）
    var tempK = 0.55 + (temp - 160) * 0.025 + Math.max(0, temp - 175) * 0.02;
    var drop = (D.counts[rc.count].f - 0.9) * 0.6 + (c.cold ? 0.06 : 0);
    return {
      T1: T1,
      temp: temp,
      brown1: 6.5 * tempK * brownMult,
      brown2: 6.5 * 0.8 * brownMult,  // 二度揚げは190℃・表面だけ
      tempDrop: Math.round(temp * drop * 0.25 + 6),
      floatAt: 0.86
    };
  };

  // 実時間 sec での状態（アニメ用）：中心の火の通り、焼き色、泡の量
  KG.fryState = function (fp, sec, phase, baseColor) {
    if (phase === 2) {
      var col2 = baseColor + fp.brown2 * sec;
      return { done: null, color: col2, bubbles: clamp(0.35 - sec * 0.05, 0.08, 1), float: true };
    }
    var d = sec / fp.T1;
    return { done: d, color: fp.brown1 * sec, bubbles: clamp(1.05 - d * 0.75, 0.12, 1), float: d >= fp.floatAt };
  };

  // ---- 完成品の特徴値を計算 ----
  KG.compute = function (rc, c) {
    var m = D.meats[rc.meat], sz = sizeOf(rc), pw = D.powders[rc.powder], oil = D.oils[rc.oil];
    var temp = D.temps[rc.temp], fp = KG.fryParams(rc, c);
    c = KG.envOf(rc, c);
    var p = rc.prep, F = {};
    var skinOn = m.skin && !p.skin;

    // 下味の浸透
    var pen = m.pen * D.marinates[rc.marinate].f * [0.9, 1.0, 1.1][rc.massage] * sz.pen * c.pen;
    if (p.pierce) pen += 0.1;
    if (c.room >= 26 && rc.marinate > 0) pen += 0.04;
    pen = clamp(pen, 0, 1);
    F.depth = pen * 100;
    var surf = 0.45 + 0.55 * pen;
    if (!rc.drain) surf += 0.08;

    // 味
    var T = { salt: 12, sweet: 0, sour: 0, spicy: 0, umami: m.flavor * 0.3, aroma: 0, soy: 0, garlic: 0, ginger: 0, spice: 0, citrus: 0, miso: 0 };
    var extraTender = 0, extraJuicy = 0, oilyAdd = 0, seasonTotal = 0;
    for (var k in rc.season) {
      var lv0 = rc.season[k]; if (!lv0) continue;
      var lv = lv0 * D.seasonStep;
      seasonTotal += lv;
      var s = D.seasonings[k];
      for (var f in T) if (s[f]) {
        var v = s[f] * lv * surf;
        if (k === 'soy' && (f === 'salt' || f === 'soy')) v *= c.soyStr;
        if (f === 'salt' && rc.marinate === 4) v *= 1.22;
        T[f] += v;
      }
      if (s.tender) extraTender += s.tender * lv;
      if (s.juicy) extraJuicy += s.juicy * lv;
      if (s.oily) oilyAdd += s.oily * lv;
    }
    if (rc.powder === 'karaageko') {
      seasonTotal += 3;
      ['salt', 'umami', 'garlic', 'spice', 'aroma'].forEach(function (f) { T[f] += pw[f]; });
    }
    T.aroma += oil.aroma; T.umami += oil.umami;
    if (skinOn) T.umami += 4;
    T.umami *= (0.82 + 0.18 * c.fat);

    // 衣
    var meth = rc.coatMethod;
    var thick = D.coatAmts[rc.coatAmt].t * (meth === 'double' ? 1.25 : meth === 'mix' ? 1.1 : 1.0)
      + (rc.egg ? 8 : 0) - (rc.shake ? 6 : 0) + c.flourDamp * 6 + (rc.drain ? 0 : 6);
    thick = clamp(thick, 5, 100);
    var moistEff = (rc.drain ? 0 : 0.12) + (rc.egg ? 0.08 : 0) + (meth === 'mix' ? 0.12 : 0) + c.flourDamp * 0.12 + (c.moist > 1.05 && !p.pat ? 0.06 : 0);
    var tempCrisp = byTemp({ 160: 0.86, 170: 0.95, 180: 1.02, 190: 1.06 }, temp);

    // 火の通り
    var d1 = rc.fry1 / fp.T1;
    var carry = D.rests[rc.rest].carry * (sz.f > 1.2 ? 1.2 : 1);
    var d2 = rc.refry ? rc.fry2 / fp.T1 * 0.4 : 0;
    var done = d1 + carry + d2;
    var uneven = 0;
    if (m.form === 'free' && !p.pound) uneven = sz.f > 1.2 ? 0.09 : sz.f > 0.9 ? 0.04 : 0.01;
    if (m.bone) uneven = 0.03;
    F.done = done * 100;
    var centerDone = done - uneven;

    var color = fp.brown1 * rc.fry1 + (rc.refry ? fp.brown2 * rc.fry2 : 0);
    var loosePowder = !rc.shake ? 8 : 0;
    var burnt = Math.max(0, color - 82) * 2.2 + (color > 60 ? loosePowder : 0);
    if (rc.refry && rc.fry2 > 3.5) burnt += (rc.fry2 - 3.5) * 6;

    var crisp = pw.crisp * tempCrisp * (1 - moistEff) + (oil.crisp || 0) + (p.pat ? 5 : 0);
    if (thick > 65) crisp -= (thick - 65) * 0.6;
    if (rc.refry) crisp += 20 * (1 - Math.exp(-rc.fry2 / 1.2)) + (m.form === 'wing' && skinOn ? 6 : 0); // 手羽先は皮がよりパリッとする
    if (color < 35) crisp -= (35 - color) * 0.6;
    if (skinOn && m.form === 'wing') crisp += 8;
    var crunch = pw.crunch * (0.4 + thick / 80) * (1 - moistEff * 0.6) + (meth === 'double' ? 18 : 0) + (rc.refry ? 9 * (1 - Math.exp(-rc.fry2 / 1.2)) : 0);
    if (m.form === 'cart') crunch += 24;
    if (color < 35) crunch -= (35 - color) * 0.5;
    var moist = 18 + pw.moist + (meth === 'mix' ? 26 : 0) + (rc.egg ? 15 : 0) + (rc.drain ? 0 : 12) + thick * 0.15 - (rc.refry ? 14 : 0) - byTemp({ 160: 0, 170: 1, 180: 4, 190: 5 }, temp);
    var adhesion = pw.adh + (rc.egg ? 15 : 0) + (meth === 'mix' ? 12 : 0) + (meth === 'double' ? 5 : 0) + (p.pat ? 10 : 0) + (rc.drain ? 0 : 8) - c.flourDamp * 8;
    if (thick > 75 && meth === 'dust') adhesion -= 10;
    if (c.moist > 1.05 && !p.pat) adhesion -= 10;
    if (skinOn) adhesion += 4;
    var powder = pw.powder * (rc.shake ? 0.6 : 1.2) * (rc.drain ? 1 : 0.5) * (rc.egg ? 0.5 : 1) * (meth === 'mix' ? 0.3 : 1);
    var oily = pw.absorb * 0.35 + byTemp({ 160: 13, 170: 7, 180: 3, 190: 1 }, temp) + D.counts[rc.count].oily + c.oilDeg * 0.3
      + oil.oily + (rc.drain ? 0 : 12) + thick * 0.12 + D.drains[rc.drainTime].oily - (rc.refry ? (m.form === 'wing' && skinOn ? 12 : 8) : 0) + oilyAdd + (skinOn ? m.fat * 0.08 : 0);
    if (d1 > 1.4) oily += (d1 - 1.4) * 20;

    // 肉
    var juicy = m.juicy * (0.85 + 0.15 * c.moist) + sz.juicy + extraJuicy
      - (p.skin && m.skin ? 6 : 0) - (p.pierce ? 3 : 0) - (p.pound ? 2 : 0) + (rc.egg ? 3 : 0) + (thick > 60 ? 3 : 0)
      + [0, 4, 5][rc.rest] - (rc.refry ? 4 * m.dryK / 55 : 0) +  // 二度揚げで水分が抜ける。脂の少ない肉ほど大きい
       byTemp({ 160: -2, 170: 0, 180: 0, 190: 1 }, temp) + (oil.juicy || 0) + (c.fat - 1) * 30;
    if (rc.marinate === 4 && T.salt > 50) juicy -= 5;
    if (done > 1.08) juicy -= (done - 1.08) * m.dryK;
    var tender = m.tender + (p.sinew ? 6 : 0) + (p.pound ? 8 : 0) + (p.pierce ? 3 : 0) + extraTender
      + Math.min(rc.marinate, 3) * 2 + (rc.massage === 2 ? 3 : 0);
    if (rc.refry && m.form === 'cart') tender -= 4; // 軟骨は二度揚げで硬くなる
    if (done > 1.1) tender -= (done - 1.1) * 60;

    // 仕上げ・付け合わせ
    var fin = D.finishes[rc.finish], gar = D.garnishes[rc.garnish];
    ['salt', 'sweet', 'sour', 'umami', 'aroma', 'soy', 'spice', 'citrus', 'spicy'].forEach(function (f) { if (fin[f]) T[f] += fin[f]; if (gar[f]) T[f] += gar[f]; });
    if (rc.finish !== 'none') seasonTotal += 1;
    var gloss = oily * 0.3;
    if (fin.sauce) { crisp -= 26; crunch -= 15; moist += 30; gloss += 60; color += 6; }
    if (fin.negi) { crisp -= 10; moist += 14; gloss += 20; }
    var oilyFeel = oily + (gar.oilyFeel || 0);

    var appearance = 60 + (gar.appearance || 0) + (fin.appearance || 0) - burnt * 0.8 - Math.abs(color - 62) * 0.45
      - (adhesion < 50 ? 10 : 0) + (p.sinew ? 4 : 0) + (p.pound || sz.f < 0.8 ? 4 : 0) - uneven * 60 + (rc.drainTime ? 3 : 0);

    // 風味の軸
    var axes = ['soy', 'garlic', 'ginger', 'spice', 'citrus', 'miso', 'spicy'];
    var strong = axes.filter(function (a) { return T[a] >= 40; }).length + (T.sweet >= 45 ? 1 : 0);
    var harmony = 100 - Math.max(0, strong - 2) * 22 - (T.citrus > 30 && T.miso > 30 ? 20 : 0) - (T.sweet > 40 && T.sour > 30 ? 15 : 0) - (T.salt > 62 ? (T.salt - 62) * 2 : 0);

    Object.assign(F, T);
    F.juicy = clamp(juicy, 0, 100); F.tender = clamp(tender, 0, 100);
    F.crisp = clamp(crisp, 0, 100); F.crunch = clamp(crunch, 0, 100); F.moist = clamp(moist, 0, 100);
    F.oily = clamp(oilyFeel, 0, 100); F.color = clamp(color, 0, 120); F.burnt = clamp(burnt, 0, 100);
    F.adhesion = clamp(adhesion, 0, 100); F.thick = thick; F.powder = clamp(powder, 0, 100);
    F.gloss = clamp(gloss, 0, 100); F.appearance = clamp(appearance, 0, 100);
    F.strongAxes = strong; F.harmony = clamp(harmony, 0, 100); F.seasonTotal = seasonTotal;
    F.centerDone = centerDone * 100;
    F.even = clamp(100 - uneven * 550 - Math.max(0, done - 1.12) * 140, 0, 100);
    for (var t in T) F[t] = clamp(F[t], 0, 100);
    // 分類用フラグ
    F.form_wing = m.form === 'wing' ? 100 : 0; F.form_drum = m.form === 'drum' ? 100 : 0; F.form_cart = m.form === 'cart' ? 100 : 0;
    F.form_lean = m.lean ? 100 : 0;
    F.form_small = m.form === 'free' && rc.size === 0 ? 100 : 0; F.form_large = m.form === 'free' && rc.size === 2 ? 100 : 0; F.coat_katakuri = rc.powder === 'katakuri' ? 100 : 0;
    var ft = (F.spice + F.spicy >= 40) ? 'spice' : (F.soy + F.miso + F.sweet >= 45) ? 'tare' : 'shio';
    F.ft_spice = ft === 'spice' ? 100 : 0; F.ft_tare = ft === 'tare' ? 100 : 0; F.ft_shio = ft === 'shio' ? 100 : 0;
    F.ft_notspice = ft === 'spice' ? 0 : 100;
    // 冷めてもおいしさ：味が中まで入り、油が少なく、衣が剥がれにくく、塩気がやや強め
    F.keep = clamp(F.depth * 0.35 + (100 - F.oily) * 0.3 + F.adhesion * 0.2 + Math.min(F.salt, 60) * 0.25 - 8, 0, 100);
    F.refry = rc.refry ? 100 : 0; F.garnish_any = rc.garnish !== 'none' ? 100 : 0;

    F.quality = KG.quality(F);
    F.flaws = KG.flaws(F); F.flawSum = F.flaws.sum;
    return F;
  };

  // ---- 総合品質 ----
  KG.quality = function (F) {
    var s = F.salt;
    var saltScore = s >= 34 && s <= 60 ? 100 : s < 34 ? 100 - (34 - s) * 2 : 100 - (s - 60) * 2.2;
    var taste = saltScore * 0.6 + Math.min(F.umami, 50) * 0.35 + Math.min(F.aroma, 60) * 0.3 + F.depth * 0.15;
    taste -= (100 - F.harmony) * 0.4;
    if (F.sweet > 60) taste -= (F.sweet - 60);
    if (F.sour > 45) taste -= (F.sour - 45);
    if (F.spicy > 70) taste -= (F.spicy - 70);
    var tex = Math.max(F.crisp, F.crunch, F.moist * 0.85) * 0.75 + F.adhesion * 0.25 - Math.max(0, F.oily - 25) * 0.6;
    var meat = F.juicy * 0.6 + F.tender * 0.4;
    var col = 100 - Math.max(0, Math.abs(F.color - 64) - 6) * 1.4 - F.burnt * 1.5;
    var q = taste * 0.3 + tex * 0.25 + meat * 0.27 + col * 0.1 + F.appearance * 0.08 + 8;
    return clamp(q, 0, 100);
  };

  // ---- 提供可否 ----
  // ---- 提供可否 ----
  // 致命的なもの（生焼け・黒焦げ）は即提供不能。
  // それ以外の欠点は「気になり始め(start)」から「それだけで出せない(limit)」までの深刻度 0〜1 で扱う。
  //   ・深刻度が1に達したら、その一点で提供不能
  //   ・小さな欠点が重なり、合計が FLAW_SUM_LIMIT を超えても提供不能
  //   ・提供できた場合も、欠点の合計に応じて部門の評価点が下がる（金賞が遠のく）
  KG.FLAWS = [
    { id: 'burnt', name: '焦げ', f: 'burnt', start: 25, limit: 65, msg: '焦げが強く、苦みが出ている。' },
    { id: 'oily', name: '油っぽさ', f: 'oily', start: 55, limit: 90, msg: '油を吸いすぎて、重く油っぽい。' },
    { id: 'bland', name: '塩気の弱さ', f: 'salt', start: 28, limit: 12, msg: '味が薄く、ぼやけている。' },
    { id: 'salty', name: '塩辛さ', f: 'salt', start: 66, limit: 90, msg: '塩辛すぎる。' },
    { id: 'sweet', name: '甘すぎ', f: 'sweet', start: 72, limit: 96, msg: '甘すぎて、からあげの味ではなくなっている。' },
    { id: 'spicy', name: '辛すぎ', f: 'spicy', start: 80, limit: 98, msg: '辛すぎて味がわからない。' },
    { id: 'sour', name: '酸っぱさ', f: 'sour', start: 52, limit: 82, msg: '酸っぱすぎる。' },
    { id: 'clash', name: 'まとまりのなさ', f: 'harmony', start: 45, limit: 12, msg: '風味がぶつかり合い、まとまりがない。' },
    { id: 'peel', name: '衣のはがれ', f: 'adhesion', start: 38, limit: 12, msg: '衣が剥がれ落ちている。' },
    { id: 'soggy', name: '衣の食感の弱さ', f: 'texture', start: 40, limit: 16, msg: '衣に食感がなく、べちゃっとしている。' },
    { id: 'pale', name: '色の白さ', f: 'color', start: 34, limit: 12, msg: '色が白く、揚げ不足に見える。' },
    { id: 'dry', name: 'パサつき', f: 'juicy', start: 30, limit: 4, cart: [14, 1], msg: '肉がパサパサすぎる。' },
    { id: 'tough', name: '肉の硬さ', f: 'tender', start: 30, limit: 6, msg: '肉が硬すぎる。' }
  ];
  KG.FLAW_SUM_LIMIT = 1.8;   // 欠点の深刻度の合計がこれを超えたら提供不能
  KG.FLAW_PENALTY = 0.15;    // 欠点の深刻度の合計1あたり、部門の評価点を下げる量

  KG.flaws = function (F) {
    var L = [], sum = 0;
    KG.FLAWS.forEach(function (d) {
      var v = d.f === 'texture' ? Math.max(F.crisp, F.crunch, F.moist) : F[d.f];
      var st = d.start, lim = d.limit;
      if (d.cart && F.form_cart) { st = d.cart[0]; lim = d.cart[1]; }
      var s = (v - st) / (lim - st);
      if (s <= 0) return;
      s = Math.min(1, s);
      L.push({ id: d.id, name: d.name, s: s, msg: d.msg }); sum += s;
    });
    L.sort(function (a, b) { return b.s - a.s; });
    return { list: L, sum: sum };
  };

  KG.servable = function (F) {
    var R = [];
    if (F.centerDone < 97) R.push('中心まで火が通っておらず、生焼けだった。');      // 致命的
    var fl = F.flaws || KG.flaws(F);
    fl.list.forEach(function (x) { if (x.s >= 1) R.push(x.msg); });                  // 一点で出せない水準
    if (!R.length && fl.sum >= KG.FLAW_SUM_LIMIT)
      R.push(fl.list.filter(function (x) { return x.s >= 0.2; }).map(function (x) { return x.name; }).join('・') + 'が重なり、店に出す水準に届いていない。');
    if (!R.length && F.quality < 45) R.push('どこがというより、全体的に店に出す水準に届いていない。');
    return { ok: R.length === 0, reasons: R };
  };

  // ---- 所属部門 ----
  function member(v, cd) {
    var lo = cd.min != null ? cd.min : -1e9, hi = cd.max != null ? cd.max : 1e9;
    if (v >= lo && v <= hi) return 1;
    var dist = v < lo ? lo - v : v - hi;
    return Math.max(0, 1 - dist / 20);
  }
  function inRange(v, cd) {
    return (cd.min == null || v >= cd.min) && (cd.max == null || v <= cd.max);
  }
  KG.classify = function (F) {
    var scores = KG.AWARDS.map(function (a) {
      if (a.classify[0].catchAll) return { id: a.id, eligible: true, score: 0.5, soft: 0.5 };
      var ok = true, sum = 0, wsum = 0, key = 0;
      a.classify.forEach(function (cd) {
        var v = F[cd.f], w = cd.w || 1;
        if (cd.req && !inRange(v, cd)) ok = false;
        sum += member(v, cd) * w; wsum += w;
        if (cd.key) key += cd.inv ? (cd.max - v) / 100 : (v - (cd.min || 0)) / 100;
      });
      var soft = sum / wsum;
      return { id: a.id, eligible: ok, score: soft + Math.max(0, key) * 0.8 + a.priority * 0.012, soft: soft };
    });
    var el = scores.filter(function (s) { return s.eligible; });
    var pool = el.length ? el : scores;
    pool.sort(function (x, y) { return y.score - x.score; });
    return { id: pool[0].id, scores: scores, fallback: !el.length };
  };

  KG.byId = function (id) { return KG.AWARDS.find(function (a) { return a.id === id; }); };

  // 評価項目の達成度（0〜1、連続）
  KG.itemScore = function (it, v) {
    if (it.band) {
      var b = it.band;
      if (v < b[0] || v > b[3]) return 0;
      if (v < b[1]) return (v - b[0]) / (b[1] - b[0]);
      if (v > b[2]) return (b[3] - v) / (b[3] - b[2]);
      return 1;
    }
    return clamp((v - it.lo) / (it.hi - it.lo), 0, 1);
  };
  KG.awardItems = function (id) { return (KG.QUALITY_ITEM.w ? [KG.QUALITY_ITEM] : []).concat(KG.byId(id).award.items); };
  // 金賞の判定：部門のすべての基準を満たすこと（各基準の達成度がその基準の金賞ライン以上）。
  // 欠点は原則として判定基準ではない。ただし「気になる」以上（深刻度 KG.BLOCK_S 以上）の欠点があれば金賞にはしない。
  KG.MINUS_S = 0.25;  // 「少し気になる」以上：無冠の理由の手がかりとして表示しうる
  KG.BLOCK_S = 0.6;   // これ以上の欠点があると金賞にならない
  // その部門ではむしろ個性として審査する欠点（マイナスポイントに数えない。提供できるかの判定には使う）
  KG.MINUS_EXEMPT = {
    kogashi: ['burnt'], kotteri: ['oily'], koiaji: ['salty'], shiro: ['pale'], amakuchi: ['sweet'], amakara: ['sweet'],
    spicy: ['spicy'], spice: ['spicy'], cart_spice: ['spicy'], wing_spice: ['spicy'], citrus: ['sour'], hagotae: ['tough'],
    shittori: ['soggy'], sozai: ['bland'], healthy: ['bland']
  };
  // 金賞を妨げる欠点（部門の個性になっている欠点は除く）
  KG.blockList = function (F, id) {
    var ex = KG.MINUS_EXEMPT[id] || [];
    return (F.flaws ? F.flaws.list : []).filter(function (x) { return x.s >= KG.BLOCK_S && ex.indexOf(x.id) < 0; });
  };
  // 無冠のときに「マイナスポイント」として示す欠点：金賞を妨げた欠点と、届かなかった基準と同じ要素の欠点（その基準に届かなかった理由）
  KG.minusList = function (F, id, award) {
    var ex = KG.MINUS_EXEMPT[id] || [], fOf = {};
    KG.FLAWS.forEach(function (d) { fOf[d.id] = d.f; });
    var missF = {}; ((award && award.items) || []).forEach(function (it) { if (it.w > 0 && !it.met) missF[it.f] = 1; });
    return (F.flaws ? F.flaws.list : []).filter(function (x) {
      if (ex.indexOf(x.id) >= 0) return false;
      return x.s >= KG.BLOCK_S || (x.s >= KG.MINUS_S && missF[fOf[x.id]]);
    });
  };
  // 基準の「良さ」を、大きいほど良い向きの値にそろえる（上向き＝値、下向き＝−値、範囲＝範囲からの距離のマイナス）
  KG.itemGood = function (it, v) {
    if (it.band) return v < it.band[1] ? v - it.band[1] : v > it.band[2] ? it.band[2] - v : 0;
    return it.lo < it.hi ? v : -v;
  };
  KG.awardCheck = function (F, id) {
    var items = KG.awardItems(id), T = KG.AWARD_T + ((KG.AWARD_DT || {})[id] || 0), TI = (KG.AWARD_IT || {})[id], minS = 1;
    var out = items.map(function (it, k) {
      // 基準ごとの金賞ライン（calibrate.js で調整）。ラインは要素の値そのもので持つ（KG.itemGood：大きいほど良い向きにそろえた値）
      var s = KG.itemScore(it, F[it.f]), g = KG.itemGood(it, F[it.f]), useT = TI && TI[k] != null, t = useT ? TI[k] : T;
      var d = useT ? (g - t) / 25 : s - t;
      if (it.w > 0) minS = Math.min(minS, d);
      // 基準に届かなかったとき、足りなかったのか（low）強すぎたのか（high）
      var v = F[it.f], dir = it.band ? (v < it.band[1] ? 'low' : v > it.band[2] ? 'high' : null) : (it.lo < it.hi ? 'low' : 'high');
      return { label: it.t, f: it.f, s: s, g: g, w: it.w, v: v, dir: dir, t: t, met: it.w === 0 || d >= 0 };
    });
    var ex = KG.MINUS_EXEMPT[id] || [], fmax = 0; (F.flaws ? F.flaws.list : []).forEach(function (x) { if (ex.indexOf(x.id) < 0) fmax = Math.max(fmax, x.s); });
    var noMinus = fmax < KG.BLOCK_S, gold = minS >= 0 && noMinus;
    // メーター用の余裕：いちばん届いていない基準と、その金賞ラインとの差（マイナスポイントがあれば無冠側に寄せる）
    var margin = minS; if (!noMinus) margin = Math.min(margin, -0.04 - (fmax - KG.BLOCK_S) * 0.2);
    return { gold: gold, score: minS, T: 0, margin: margin, noMinus: noMinus, items: out };
  };

  // ---- 三段階判定 ----
  KG.judge = function (rc, c) {
    var F = KG.compute(rc, c);
    var sv = KG.servable(F);
    var cl = KG.classify(F);
    var aw = KG.awardCheck(F, cl.id);
    var outcome = !sv.ok ? 'unservable' : aw.gold ? 'gold' : 'mukan';
    return { F: F, servable: sv, cls: cl, award: aw, outcome: outcome, category: cl.id };
  };

  // ---- 完成品の文章 ----
  KG.describe = function (F, rc) {
    var L = [];
    // 衣
    if (F.moist >= 55) L.push(F.gloss >= 50 ? 'たれをまとった衣はしっとりと照りがある。' : '衣はしっとりとやわらかい。');
    else if (F.thick >= 60) L.push(F.crunch >= 70 ? '衣は厚くゴツゴツしていて、噛むとザクッと鳴る。' : '衣は厚いが、ザクザク感はもう一歩。');
    else if (F.thick <= 35) L.push(F.crisp >= 72 ? '薄い衣が軽やかにサクッと砕ける。' : '衣は薄く、歯ざわりは控えめ。');
    else L.push(F.crisp >= 72 ? '衣はカリッと軽快な歯ざわり。' : F.crisp >= 55 ? '衣はほどよくカリッとしている。' : '衣の歯ざわりはやや弱い。');
    if (F.powder >= 45) L.push('ところどころに白い粉が残っている。');
    if (F.adhesion < 45) L.push('衣が一部はがれて肉が見えている。');
    // 色
    if (F.burnt >= 20) L.push('表面に焦げが目立ち、苦みがある。');
    else if (F.burnt > 5) L.push('ところどころ焦げ始めている。');
    else if (F.color < 42) L.push('色づきは白っぽく淡い。');
    else if (F.color > 74) L.push('焼き色は濃く、香ばしい。');
    else L.push('きれいなきつね色に揚がっている。');
    // 肉
    if (F.centerDone < 97) L.push('中心が赤く、火が通っていない。');
    else if (F.juicy >= 78) L.push('噛むと肉汁があふれ出す。');
    else if (F.juicy >= 58) L.push('中心には十分な肉汁が残っている。');
    else if (F.juicy >= 35) L.push('肉汁はやや少なめ。');
    else L.push('肉はパサついている。');
    if (F.tender >= 70) L.push('肉はとても柔らかい。');
    else if (F.tender < 40) L.push('肉は噛みごたえが強い。');
    // 味
    var tastes = [];
    if (F.soy >= 34) tastes.push('しょうゆ');
    if (F.miso >= 34) tastes.push('味噌');
    if (F.garlic >= 44) tastes.push('にんにく');
    if (F.ginger >= 44) tastes.push('しょうが');
    if (F.spice >= 38) tastes.push('スパイス');
    if (F.citrus >= 34) tastes.push('柑橘');
    if (F.spicy >= 38) tastes.push('辛み');
    if (F.sweet >= 38) tastes.push('甘み');
    if (tastes.length) L.push(tastes.join('と') + 'が前に出た味。');
    else L.push(F.salt < 34 ? '味付けはかなり控えめ。' : 'シンプルな味付け。');
    if (F.salt > 62) L.push('塩気が強い。');
    else if (F.salt < 30) L.push('塩気が足りない。');
    if (F.depth >= 70) L.push('下味が中までしっかり染みている。');
    else if (F.depth < 35) L.push('味は表面にとどまっている。');
    if (F.aroma >= 55) L.push('香りが強く立ちのぼる。');
    if (F.harmony < 60) L.push('風味が多すぎて、まとまりに欠ける。');
    if (F.oily >= 50) L.push('油切れが悪く、衣に重さがある。');
    else if (F.oily <= 20) L.push('油切れがよく、軽い。');
    return L;
  };
})();

if (typeof module !== 'undefined') module.exports = KG;
