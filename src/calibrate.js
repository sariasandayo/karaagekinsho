// 部門ごと・基準ごとの金賞ラインを調整して data.js に書き込む（node calibrate.js 目標の金賞率）
// 金賞＝すべての基準を満たす（各基準の達成度がその基準のライン以上）かつマイナスポイントなし。
// 部門内の各基準を同じ厳しさ（同じ通過率の分位点）にそろえ、部門内の金賞率が目標になる分位点を二分探索で求める。
var fs = require('fs'), KG = require('./sim.js');
var TARGET = +process.argv[2] || 0.62, N = 60000;
KG.AWARD_IT = {};
var r = KG.rng(31337), S = {};
for (var i = 0; i < N; i++) {
  // 適当に作る人と、普通においしく作ろうとする人を半々で混ぜる
  var c = KG.genConditions(Math.floor(r() * 1e9)), rc = (i % 2 ? KG.normalRecipe : KG.randomRecipe)(r, c), j = KG.judge(rc, c);
  if (!j.servable.ok) continue;
  (S[j.category] = S[j.category] || []).push({ s: j.award.items.map(function (x) { return x.g; }), w: j.award.items.map(function (x) { return x.w; }), ok: j.award.noMinus });
}
// 部門ごとの目標の調整（むね肉・ささみは、もも肉より少しだけ金賞を取りにくくする：淡白な肉という前提）
var ADJ = { lean: -0.16 };
var out = {};
KG.AWARDS.forEach(function (a) {
  var L = S[a.id] || [];
  if (L.length < 25) { console.log(a.name, 'n=' + L.length, '補正なし'); return; }
  var nI = L[0].s.length, cols = [];
  for (var k = 0; k < nI; k++) cols.push(L.map(function (x) { return x.s[k]; }).sort(function (p, q) { return p - q; }));
  var target = TARGET + (ADJ[a.id] || 0);
  var th = function (p) { return cols.map(function (col) { return col[Math.min(col.length - 1, Math.floor(col.length * p))]; }); };
  var rate = function (t) { return L.filter(function (x) { return x.ok && x.s.every(function (v, k) { return x.w[k] === 0 || v >= t[k]; }); }).length / L.length; };
  var lo = 0, hi = 1;  // p＝各基準で落とす割合
  for (var it = 0; it < 30; it++) { var mid = (lo + hi) / 2; if (rate(th(mid)) > target) lo = mid; else hi = mid; }
  var t = th(lo).map(function (v) { return Math.floor(v * 10 - 1e-6) / 10; });  // 切り捨て（同じ値がラインちょうどで落ちないように）
  out[a.id] = t;
  console.log(a.name, 'n=' + L.length, '金賞率=' + (rate(t) * 100).toFixed(0) + '%', 'ライン=' + t.join(','));
});
var d = fs.readFileSync('data.js', 'utf8');
if (/KG\.AWARD_IT = \{[^;]*\};/.test(d)) d = d.replace(/KG\.AWARD_IT = \{[^;]*\};/, 'KG.AWARD_IT = ' + JSON.stringify(out) + ';');
else d = d.replace(/(KG\.AWARD_DT = \{[^}]*\};)/, '$1\n// 部門ごと・基準ごとの金賞ライン（calibrate.js が書き込む）\nKG.AWARD_IT = ' + JSON.stringify(out) + ';');
fs.writeFileSync('data.js', d);
