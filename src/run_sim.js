var KG = require('./sim.js');
var n = +process.argv[2] || 5000;
var r = KG.simulate(n, 777);
var pct = function (x) { return (x / n * 100).toFixed(1) + '%'; };
console.log('金賞', pct(r.gold), ' 無冠', pct(r.mukan), ' 提供不能', pct(r.unservable), ' 平均Q', (r.qSum / n).toFixed(1));
console.log('-- 提供不能理由');
Object.entries(r.reasons).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log('  ', pct(v), k));
console.log('-- 部門: 分類率 / 部門内金賞率');
KG.AWARDS.forEach(a => { var c = r.cat[a.id]; console.log('  ', a.name.padEnd(12, '　'), pct(c.cls).padStart(6), (c.cls ? (c.gold / c.cls * 100).toFixed(0) + '%' : '-').padStart(5)); });

// 標準レシピ
var c = KG.genConditions(1);
var rc = KG.defaultRecipe();
rc.season.soy = 3; rc.season.garlic = 2; rc.season.ginger = 2; rc.season.sake = 2;
rc.prep.pat = true;
var fp = KG.fryParams(rc, c);
rc.fry1 = fp.T1 * 0.9; rc.rest = 2; rc.refry = true; rc.fry2 = 2;
var j = KG.judge(rc, c);
console.log('\n標準レシピ', j.outcome, KG.byId(j.category).name, 'T1=' + fp.T1.toFixed(1));
var F = j.F; console.log(Object.keys(F).filter(k => !k.startsWith('form') ).map(k => k + ':' + (+F[k]).toFixed(0)).join(' '));
console.log(j.award.items.map(i => i.label + (i.ok ? '○' : '×')).join(' '));
// 無冠の原因
var rr = KG.rng(99), fails = {}, qs = [];
for (var i = 0; i < n; i++) { var cc = KG.genConditions(Math.floor(rr() * 1e9)); var x = KG.randomRecipe(rr, cc); var jj = KG.judge(x, cc);
  if (jj.servable.ok) qs.push(jj.F.quality);
  // 無冠のとき、達成度がもっとも低かった項目を「もっとも弱かった項目」として集計する
  if (jj.outcome === 'mukan') { var weak = jj.award.items.slice().sort((a, b) => a.s - b.s)[0]; var key = KG.byId(jj.category).name + ' / ' + weak.label; fails[key] = (fails[key] || 0) + 1; } }
qs.sort((a, b) => a - b); console.log('\n提供可能品のQ 10/50/90%:', [0.1, 0.5, 0.9].map(p => qs[Math.floor(qs.length * p)].toFixed(0)).join(' / '));
console.log('無冠時にもっとも弱かった項目 上位'); Object.entries(fails).sort((a, b) => b[1] - a[1]).slice(0, 18).forEach(([k, v]) => console.log('  ', v, k));
