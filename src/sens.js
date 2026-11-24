// 一要素だけ変えたときの結果割合の変化を測る
var KG = require('./sim.js'), D = KG.DATA;
function mk(o) { if (o.season) for (var q in o.season) o.season[q] = Math.round(o.season[q] * 5 / 3); var rc = KG.defaultRecipe(); for (var k in o) { if (k === 'season' || k === 'prep') Object.assign(rc[k], o[k]); else rc[k] = o[k]; } return rc; }
var BASES = {
  'もも・しょうゆ標準': mk({ season: { soy: 2, garlic: 1, ginger: 1, sake: 1 }, prep: { pat: true }, rest: 2, refry: true, _d: 0.9, _c: 66 }),
  'むね・塩レモン': mk({ meat: 'breast', season: { salt: 2, citrus: 1, sake: 1 }, powder: 'kome', coatAmt: 0, temp: 4, rest: 1, refry: false, _d: 1.0, finish: 'lemon' }),
  '手羽先・塩こしょう': mk({ meat: 'wing', season: { salt: 2, pepper: 2 }, temp: 4, rest: 0, refry: false, _d: 1.05 }),
  'もも・味噌甘め': mk({ season: { miso: 2, sugar: 1, sake: 1 }, powder: 'komugi', egg: true, temp: 0, rest: 1, refry: true, _d: 0.92, _c: 62 }),
  '大ぶり・ザクザク': mk({ size: 2, season: { soy: 3, ginger: 2 }, powder: 'mix', coatAmt: 2, coatMethod: 'double', rest: 2, refry: true, _d: 0.9, temp: 2, prep: { pound: true } }),
};
function play(rc0, c, r) {
  var rc = JSON.parse(JSON.stringify(rc0));
  var fp = KG.fryParams(rc, c);
  rc.fry1 = fp.T1 * rc._d * (0.96 + r() * 0.08);
  rc.fry2 = rc.refry ? (rc._t2 || 2) * (0.92 + r() * 0.16) : 0;
  return KG.judge(rc, c);
}
function rates(rc, n) {
  var r = KG.rng(2024), o = { gold: 0, mukan: 0, unservable: 0 }, sc = [], cats = {};
  for (var i = 0; i < n; i++) { var c = KG.genConditions(Math.floor(r() * 1e9)); var j = play(rc, c, r); o[j.outcome]++; cats[j.category] = (cats[j.category] || 0) + 1; sc.push(j.award.score - j.award.T); }
  var mu = sc.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(sc.reduce((a, b) => a + (b - mu) * (b - mu), 0) / n);
  for (var k in o) o[k] = Math.round(o[k] / n * 100);
  o.mu = mu; o.sd = sd;
  o.top = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => KG.byId(x[0]).name.replace('部門', '') + Math.round(x[1] / n * 100)).join(',');
  return o;
}
function variants(rc) {
  var V = [], cl = function () { return JSON.parse(JSON.stringify(rc)); };
  var step = function (key, max, label) { [-1, 1].forEach(function (d) { var v = rc[key] + d; if (v < 0 || v > max) return; var x = cl(); x[key] = v; V.push([label + (d > 0 ? '+' : '-'), x]); }); };
  if (D.meats[rc.meat].form === 'free') step('size', 2, '大きさ');
  step('massage', 2, 'もみ込み'); step('marinate', 7, '漬け込み'); step('coatAmt', 2, '衣量'); step('temp', 6, '油温'); step('count', 2, '投入量'); step('rest', 2, '休ませ'); step('drainTime', 1, '油切り');
  Object.keys(rc.season).forEach(function (k) { [-1, 1].forEach(function (d) { var v = rc.season[k] + d; if (v < 0 || v > 5) return; var x = cl(); x.season[k] = v; V.push([D.seasonings[k].name + (d > 0 ? '+' : '-'), x]); }); });
  ['pat', 'sinew', 'pierce', 'pound', 'skin'].forEach(function (k) { var x = cl(); x.prep[k] = !x.prep[k]; V.push(['下処理:' + k, x]); });
  ['drain', 'egg', 'shake', 'refry'].forEach(function (k) { var x = cl(); x[k] = !x[k]; V.push([k, x]); });
  [-0.06, 0.06].forEach(function (d) { var x = cl(); x._d = rc._d + d; V.push(['引上げ' + (d > 0 ? '遅' : '早'), x]); });
  if (rc.refry) [-0.5, 0.5].forEach(function (d) { var x = cl(); x._t2 = (rc._t2 || 2) + d; V.push(['二度揚げ' + (d > 0 ? '長' : '短'), x]); });
  Object.keys(D.powders).forEach(function (k) { if (k !== rc.powder) { var x = cl(); x.powder = k; V.push(['粉:' + D.powders[k].name, x]); } });
  return V;
}
var N = +process.argv[2] || 300, TH = +process.argv[3] || 25, all = [], allD = [], allC = [];
for (var name in BASES) {
  var b = rates(BASES[name], N);
  console.log('\n■ ' + name + '  金' + b.gold + ' 無' + b.mukan + ' 不' + b.unservable + '  [' + b.top + ']  点' + b.mu.toFixed(3) + ' σ' + b.sd.toFixed(3));
  variants(BASES[name]).forEach(function (v) {
    var x = rates(v[1], N), dm = x.mukan - b.mukan, dg = x.gold - b.gold;
    var cat = /^(下処理|drain|egg|shake|refry|粉)/.test(v[0]); (cat ? allC : all).push(Math.abs(dm)); allD.push(Math.abs(x.mu - b.mu));
    if (Math.abs(dm) >= TH || Math.abs(dg) >= TH) console.log('   ' + v[0].padEnd(12) + ' 金' + x.gold + ' 無' + x.mukan + ' 不' + x.unservable + '  Δ無' + dm + '  [' + x.top + ']');
  });
}
all.sort((a, b) => a - b);
allC.sort((a, b) => a - b); console.log('\n[種類の切替] |Δ無冠| 中央値', allC[allC.length >> 1], ' 90%点', allC[Math.floor(allC.length * 0.9)]);
console.log('[量・時間の調整] |Δ無冠| 中央値', all[all.length >> 1], ' 90%点', all[Math.floor(all.length * 0.9)], ' 最大', all[all.length - 1]);
allD.sort((a, b) => a - b); console.log('|Δ点| 中央値', allD[allD.length >> 1].toFixed(3), ' 90%点', allD[Math.floor(allD.length * 0.9)].toFixed(3));
