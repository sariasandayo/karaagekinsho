// 1プレイで料理人の一言が何回出るかを、ランダムな操作列で見積もる
var KG = require('./chef.js'); require('./sim.js'); var D = KG.DATA;
function ctx(rc, c, act, v) { var t = Object.assign({}, rc, { prep: rc.prep, season: rc.season, refry: false, fry2: 0, finish: 'none', garnish: 'none' }); t.fry1 = KG.fryParams(t, c).T1;
  return { F: KG.compute(t, c), rc: JSON.parse(JSON.stringify(rc)), m: c.meats[rc.meat], env: KG.envOf(rc, c), act: act, v: v }; }
var acts = {
  meat: function (rc, r) { var ks = Object.keys(D.meats); var v = ks[Math.floor(r() * ks.length)]; rc.meat = v; return ['meat', v]; },
  size: function (rc, r) { rc.size = Math.floor(r() * 3); return ['size', rc.size]; },
  prep: function (rc, r) { var ks = ['pat', 'sinew', 'skin', 'pierce', 'pound']; var v = ks[Math.floor(r() * 5)]; rc.prep[v] = !rc.prep[v]; return ['prep', v]; },
  sup: function (rc, r) { var ks = Object.keys(D.seasonings); var v = ks[Math.floor(r() * ks.length)]; if (rc.season[v] < 5) rc.season[v]++; return ['sup', v]; },
  marinate: function (rc, r) { rc.marinate = Math.floor(r() * 8); return ['marinate', rc.marinate]; },
  massage: function (rc, r) { rc.massage = Math.floor(r() * 3); return ['massage', rc.massage]; },
  powder: function (rc, r) { var ks = Object.keys(D.powders); var v = ks[Math.floor(r() * ks.length)]; rc.powder = v; return ['powder', v]; },
  coatAmt: function (rc, r) { rc.coatAmt = Math.floor(r() * 3); return ['coatAmt', rc.coatAmt]; },
  egg: function (rc) { rc.egg = !rc.egg; return ['egg', 1]; },
  oil: function (rc, r) { var ks = Object.keys(D.oils); var v = ks[Math.floor(r() * ks.length)]; rc.oil = v; return ['oil', v]; },
  temp: function (rc, r) { rc.temp = Math.floor(r() * 7); return ['temp', rc.temp]; },
  count: function (rc, r) { rc.count = Math.floor(r() * 3); return ['count', rc.count]; }
};
var plan = { meat: ['meat', 'size', 'prep', 'prep'], season: ['sup', 'sup', 'sup', 'sup', 'sup', 'marinate', 'massage'], coat: ['powder', 'coatAmt', 'egg'], oil: ['oil', 'temp', 'count'] };
var r = KG.rng(5), tot = [], perStep = { meat: 0, season: 0, coat: 0, oil: 0 };
for (var g = 0; g < 2000; g++) {
  var c = KG.genConditions(Math.floor(r() * 1e9)), rc = KG.defaultRecipe(), st = KG.newChefState(), t = 0, n = 0;
  for (var step in plan) { plan[step].forEach(function (a) { t += 1500 + r() * 3000; var p = ctx(rc, c); var av = acts[a](rc, r); var x = ctx(rc, c, av[0], av[1]); var l = KG.chefPick(st, step, x, p, null, t, r); if (l) { n++; perStep[step]++; } }); }
  tot.push(n);
}
var avg = tot.reduce(function (a, b) { return a + b; }, 0) / tot.length; tot.sort(function (a, b) { return a - b; });
console.log('準備工程の一言 平均', avg.toFixed(2), ' 10%/50%/90%', tot[200], tot[1000], tot[1800], ' 工程別平均', JSON.stringify(Object.fromEntries(Object.entries(perStep).map(function (e) { return [e[0], (e[1] / 2000).toFixed(2)]; }))));
