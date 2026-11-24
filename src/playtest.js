// 遊び方の分析（開発用）：node playtest.js
// 1) 無冠がほぼ確実なレシピがどのくらいあるか
// 2) ゲーム内のヒント＋常識だけで作ったとき、どのくらい無冠になるか
var KG = require('./sim.js'), D = KG.DATA;
var R = KG.rng(2026);
function pick(r, a) { return a[Math.floor(r() * a.length)]; }
function clone(x) { return JSON.parse(JSON.stringify(x)); }

// 揚げ時間は「中まで火が通った合図（泡・音・浮き）を見て引き上げる」想定。合図からのずれをばらつかせる
function timeIt(rc, c, r, opt) {
  opt = opt || {};
  var fp = KG.fryParams(rc, c), lo = opt.lo != null ? opt.lo : ((rc.rest > 0 || rc.refry) ? 0.95 : 1.0), span = opt.span != null ? opt.span : 0.2;
  rc.fry1 = fp.T1 * (lo + r() * span);
  if (rc.refry) { var c1 = fp.brown1 * rc.fry1; rc.fry2 = Math.max(0.3, Math.min(0.8 + r() * 2.4, (92 - c1) / fp.brown2)); } else rc.fry2 = 0;
  return rc;
}
function evalRecipe(base, n, r, opt) {
  var o = { gold: 0, mukan: 0, unservable: 0, cats: {} };
  for (var i = 0; i < n; i++) {
    var c = KG.genConditions(Math.floor(r() * 1e9)), rc = timeIt(clone(base), c, r, opt), j = KG.judge(rc, c);
    o[j.outcome]++; if (j.outcome !== 'unservable') o.cats[j.category] = (o.cats[j.category] || 0) + 1;
  }
  o.n = n; return o;
}
function pct(x, n) { return (x / n * 100).toFixed(0) + '%'; }

// ===== 1) レシピごとの無冠率の分布 =====
var NREC = 6000, NCOND = 40, rates = [], robust = [];
for (var i = 0; i < NREC; i++) {
  var c0 = KG.genConditions(Math.floor(R() * 1e9)), base = KG.randomRecipe(R, c0);
  var o = evalRecipe(base, NCOND, R);
  var m = o.mukan / NCOND; rates.push(m);
  if (m >= 0.8) robust.push({ rc: base, m: m, o: o });
}
rates.sort(function (a, b) { return a - b; });
var bins = [0, 0.2, 0.4, 0.6, 0.8, 0.9, 1.01], hist = [];
for (i = 0; i < bins.length - 1; i++) hist.push(rates.filter(function (x) { return x >= bins[i] && x < bins[i + 1]; }).length);
console.log('== 1) ランダムなレシピ ' + NREC + ' 通り × 日替わり条件 ' + NCOND + ' 回（揚げ時間は合図を見て引き上げる）');
console.log('無冠率の分布: ' + bins.slice(0, -1).map(function (b, k) { return Math.round(b * 100) + '%〜: ' + pct(hist[k], NREC); }).join(' / '));
console.log('無冠率80%以上: ' + pct(robust.length, NREC) + '  90%以上: ' + pct(rates.filter(function (x) { return x >= 0.9; }).length, NREC) + '  中央値: ' + Math.round(rates[NREC >> 1] * 100) + '%');
// 無冠が安定するレシピの特徴（全体との比較）
function feat(rc) {
  return {
    meat: D.meats[rc.meat].name, refry: rc.refry ? '二度揚げあり' : '二度揚げなし', temp: D.temps[rc.temp] + '℃',
    coat: D.coatAmts[rc.coatAmt].name, powder: D.powders[rc.powder].name, finish: D.finishes[rc.finish].name,
    marinate: rc.marinate <= 2 ? '漬け込み20分以下' : rc.marinate <= 5 ? '漬け込み30分〜1時間' : '漬け込み2時間以上',
    nseason: (function () { var n = 0; for (var k in rc.season) if (rc.season[k]) n++; return '調味料' + n + '種'; })()
  };
}
var allF = {}, robF = {};
function tally(T, rc) { var f = feat(rc); for (var k in f) { T[k] = T[k] || {}; T[k][f[k]] = (T[k][f[k]] || 0) + 1; } }
// 全体の比率は別に取り直す
var R2 = KG.rng(77), allN = 4000;
for (i = 0; i < allN; i++) tally(allF, KG.randomRecipe(R2, KG.genConditions(Math.floor(R2() * 1e9))));
robust.forEach(function (x) { tally(robF, x.rc); });
console.log('無冠80%以上のレシピで多い特徴（全体比の倍率が高い順）');
var lift = [];
for (var k in robF) for (var v in robF[k]) { var p1 = robF[k][v] / robust.length, p0 = (allF[k][v] || 1) / allN; if (robF[k][v] >= 8) lift.push([k, v, p1, p0, p1 / p0]); }
lift.sort(function (a, b) { return b[4] - a[4]; }).slice(0, 10).forEach(function (x) { console.log('  ' + x[1] + '：' + pct(x[2], 1) + '（全体 ' + pct(x[3], 1) + '、' + x[4].toFixed(1) + '倍）'); });
var rcat = {};
robust.forEach(function (x) { for (var cc in x.o.cats) rcat[cc] = (rcat[cc] || 0) + x.o.cats[cc]; });
console.log('そのとき入る部門（上位）: ' + Object.keys(rcat).sort(function (a, b) { return rcat[b] - rcat[a]; }).slice(0, 6).map(function (cc) { return KG.byId(cc).name; }).join('、'));

// ===== 2) ヒント＋常識で作る =====
// 「普通においしく作る」を基準に、ヒント（効果の札・コツ）から考えつく「少しだけ外す」作戦を試す
function normal(r) {
  var rc = KG.defaultRecipe();
  rc.meat = pick(r, ['thigh', 'thigh', 'breast', 'wing', 'drum']); rc.size = 1;
  rc.prep.pat = r() < 0.6; rc.season.soy = 2 + Math.floor(r() * 2); rc.season.garlic = Math.floor(r() * 2); rc.season.ginger = Math.floor(r() * 2); rc.season.sake = Math.floor(r() * 2);
  rc.massage = 1; rc.marinate = 3 + Math.floor(r() * 3); rc.drain = true;
  rc.powder = pick(r, ['katakuri', 'katakuri', 'mix', 'komugi']); rc.coatAmt = 1; rc.coatMethod = 'dust'; rc.shake = true;
  rc.oil = 'rapeseed'; rc.temp = pick(r, [2, 3, 4]); rc.count = 1; rc.rest = Math.floor(r() * 2); rc.refry = r() < 0.5;
  rc.drainTime = 1; rc.finish = 'none'; rc.garnish = r() < 0.4 ? 'cabbage' : 'none';
  return rc;
}
var plans = [
  ['普通においしく作る（基準）', function (rc) { }],
  ['二度揚げしない（札：カリッ▲▲を避ける）', function (rc) { rc.refry = false; }],
  ['味を薄めにする（しょうゆ1段階だけ）', function (rc) { for (var k in rc.season) rc.season[k] = 0; rc.season.soy = 1; }],
  ['漬け込みを短く（10分）', function (rc) { rc.marinate = 1; rc.massage = 0; }],
  ['衣を厚く・低温・多めで少し油っぽく', function (rc) { rc.coatAmt = 2; rc.temp = 0; rc.count = 2; rc.drainTime = 0; }],
  ['むね肉で、少し長めに揚げる（パサつき狙い）', function (rc) { rc.meat = 'breast'; rc._long = true; }],
  ['高温で色を濃くする（190℃）', function (rc) { rc.temp = 6; }],
  ['粉をはたかない・漬け汁を切らない（雑に作る）', function (rc) { rc.shake = false; rc.drain = false; }],
  ['味を濃くする（しょうゆ・にんにく多め）', function (rc) { rc.season.soy = 4; rc.season.garlic = 4; }],
  ['二度揚げしない＋味を薄め', function (rc) { rc.refry = false; for (var k in rc.season) rc.season[k] = 0; rc.season.soy = 1; }],
  ['二度揚げしない＋漬け込み短く', function (rc) { rc.refry = false; rc.marinate = 1; rc.massage = 0; }]
];
console.log('\n== 2) ヒント＋常識で考えつく作戦（各3000回、日替わり条件・肉や細部は毎回少し変わる）');
var N2 = 3000;
plans.forEach(function (p) {
  var o = { gold: 0, mukan: 0, unservable: 0 };
  for (var i = 0; i < N2; i++) {
    var c = KG.genConditions(Math.floor(R() * 1e9)), rc = normal(R); p[1](rc);
    var long = rc._long; delete rc._long;
    timeIt(rc, c, R, long ? { lo: 1.2, span: 0.25 } : null);
    o[KG.judge(rc, c).outcome]++;
  }
  console.log('  ' + p[0] + '：無冠 ' + pct(o.mukan, N2) + ' / 金賞 ' + pct(o.gold, N2) + ' / 提供不能 ' + pct(o.unservable, N2));
});

// ===== 3) 結果画面の「判定」を見て直す =====
// 金賞なら、表示された「無冠との分かれ目」の変更を次のプレイで入れる。提供不能なら「見つかった改善点」の一つ目を入れる
console.log('\n== 3) 結果画面の判定を見て、同じレシピを直しながら3回作る（2000人）');
var N3 = 2000, byTry = [{ m: 0, g: 0, u: 0 }, { m: 0, g: 0, u: 0 }, { m: 0, g: 0, u: 0 }], firstM = 0;
for (i = 0; i < N3; i++) {
  var rc = normal(R);
  for (var t = 0; t < 3; t++) {
    var c = KG.genConditions(Math.floor(R() * 1e9)); timeIt(rc, c, R);
    var j = KG.judge(rc, c);
    byTry[t][j.outcome === 'mukan' ? 'm' : j.outcome === 'gold' ? 'g' : 'u']++;
    if (j.outcome === 'mukan') { if (t === 0) firstM++; continue; }
    var next = null;
    if (j.outcome === 'gold') { var tp = KG.findTurningPoint(rc, c, j); if (tp.award) next = tp.award.cand.recipe; }
    else { var fx = KG.findServableFix(rc, c); if (fx.length) next = fx[0].cand.recipe; }
    if (next) { rc = clone(next); }
  }
}
byTry.forEach(function (b, t) { console.log('  ' + (t + 1) + '回目：無冠 ' + pct(b.m, N3) + ' / 金賞 ' + pct(b.g, N3) + ' / 提供不能 ' + pct(b.u, N3)); });
