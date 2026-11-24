// 分かれ目の検証：見つかった変更を適用すると、同じ部門で結果が反転するか／所要時間
var KG = require('./sim.js');
var r = KG.rng(11), n = 0, found = { gold: 0, mukan: 0 }, tot = { gold: 0, mukan: 0 }, bad = 0, t0 = Date.now(), maxMs = 0, ids = {};
for (var i = 0; i < 2000; i++) {
  var c = KG.genConditions(Math.floor(r() * 1e9)), rc = KG.randomRecipe(r, c), j = KG.judge(rc, c);
  if (!j.servable.ok) continue;
  var t1 = Date.now(), tp = KG.findTurningPoint(rc, c, j); maxMs = Math.max(maxMs, Date.now() - t1);
  tot[j.outcome]++;
  if (tp.award) {
    found[j.outcome]++; ids[tp.award.cand.id.replace(/[+-].*$|-.*$/, '')] = (ids[tp.award.cand.id.replace(/[+-].*$|-.*$/, '')] || 0) + 1;
    var chk = KG.judge(tp.award.cand.recipe, c);
    if (chk.category !== j.category || chk.outcome === j.outcome || !chk.servable.ok) bad++;
  }
}
console.log('金賞で分かれ目あり', found.gold + '/' + tot.gold, ' 無冠で分かれ目あり', found.mukan + '/' + tot.mukan, ' 検証NG', bad, ' 1回の最大ms', maxMs, ' 平均ms', ((Date.now() - t0) / (tot.gold + tot.mukan)).toFixed(1));
console.log(Object.entries(ids).sort((a, b) => b[1] - a[1]).map(x => x[0] + ':' + x[1]).join(' '));
