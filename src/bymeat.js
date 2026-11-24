var KG = require('./sim.js'), D = KG.DATA;
var r = KG.rng(77), agg = {}, qq = [];
for (var i = 0; i < 30000; i++) {
  var c = KG.genConditions(Math.floor(r() * 1e9)), rc = KG.randomRecipe(r, c), j = KG.judge(rc, c);
  var a = agg[rc.meat] = agg[rc.meat] || { n: 0, gold: 0, mukan: 0, unservable: 0, cats: {} };
  a.n++; a[j.outcome]++; if (j.servable.ok) { a.cats[j.category] = (a.cats[j.category] || 0) + 1; qq.push([j.F.quality, j.outcome]); }
}
for (var k in agg) { var a = agg[k], p = x => Math.round(x / a.n * 100);
  console.log(D.meats[k].name.padEnd(6, '　'), '金', p(a.gold), '無', p(a.mukan), '不', p(a.unservable), ' 分類先数', Object.keys(a.cats).length); }
qq.sort((x, y) => x[0] - y[0]); var q5 = [];
for (var s = 0; s < 5; s++) { var part = qq.slice(Math.floor(qq.length * s / 5), Math.floor(qq.length * (s + 1) / 5)); q5.push(Math.round(part.filter(x => x[1] === 'gold').length / part.length * 100)); }
console.log('提供可能品の品質5分位ごとの金賞率(低→高):', q5.join(' / '));
