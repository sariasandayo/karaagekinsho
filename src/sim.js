// 自動シミュレーション（ブラウザのデバッグ画面と共通ロジック）
var KG = (typeof KG !== 'undefined') ? KG : require('./turning.js');

(function () {
  var D = KG.DATA;
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }

  // 「適当だが明らかな失敗は避ける」プレイヤー
  KG.randomRecipe = function (r, c) {
    var rc = KG.defaultRecipe();
    rc.meat = pick(r, Object.keys(D.meats));
    rc.size = Math.floor(r() * 3);
    for (var k in rc.prep) rc.prep[k] = r() < 0.4;
    var ks = Object.keys(D.seasonings), n = 1 + Math.floor(r() * 4);
    for (var i = 0; i < n; i++) { var s = pick(r, ks); rc.season[s] = Math.min(5, rc.season[s] + (r() < 0.8 ? 2 + Math.floor(r() * 3) : 5)); }
    // 塩気の元が一つもない明らかな失敗は避ける
    if (!rc.season.soy && !rc.season.salt && !rc.season.miso) rc.season[pick(r, ['soy', 'salt', 'miso', 'soy'])] = 2 + Math.floor(r() * 3);
    // 塩気の強い調味料を合計で入れすぎない
    while (rc.season.soy + rc.season.salt + rc.season.miso > 6) { var sk = pick(r, ['soy', 'salt', 'miso']); if (rc.season[sk] > 0) rc.season[sk]--; }
    rc.massage = Math.floor(r() * 3); rc.marinate = 1 + Math.floor(r() * 7); rc.drain = r() < 0.7;
    rc.powder = pick(r, Object.keys(D.powders)); rc.egg = r() < 0.25;
    rc.coatAmt = Math.floor(r() * 3); rc.coatMethod = pick(r, ['dust', 'dust', 'mix', 'double']); rc.shake = r() < 0.7;
    rc.oil = pick(r, Object.keys(D.oils)); rc.temp = pick(r, [0, 1, 2, 2, 3, 3, 4, 4, 5, 6]); rc.count = Math.floor(r() * 3);
    var fp = KG.fryParams(rc, c);
    rc.rest = Math.floor(r() * 3); rc.refry = r() < 0.5;
    var lo = (rc.rest > 0 || rc.refry) ? 0.9 : 1.0;
    rc.fry1 = fp.T1 * (lo + r() * 0.25);
    // 二度揚げは色を見て止める（目標の色はばらつく）
    if (rc.refry) {
      rc.fry2 = 0.8 + r() * 2.4;
      // 揚げ色ゲージを見て、黒くなる前には引き上げる
      var c1 = fp.brown1 * rc.fry1; rc.fry2 = Math.max(0.3, Math.min(rc.fry2, (92 - c1) / fp.brown2));
    } else rc.fry2 = 0;
    rc.drainTime = r() < 0.7 ? 1 : 0;
    rc.finish = r() < 0.5 ? 'none' : pick(r, Object.keys(D.finishes));
    rc.garnish = r() < 0.5 ? 'none' : pick(r, Object.keys(D.garnishes));
    return rc;
  };

  // 「普通においしく作ろうとする」プレイヤー（ヒントを見て、ときどき少し外す）
  KG.normalRecipe = function (r, c) {
    var rc = KG.defaultRecipe();
    rc.meat = pick(r, ['thigh', 'thigh', 'thigh', 'breast', 'breast', 'sasami', 'wing', 'drum', 'cart']); rc.size = Math.floor(r() * 3);
    rc.prep.pat = r() < 0.6; rc.prep.pierce = r() < 0.3;
    rc.season.soy = Math.floor(r() * 4); rc.season.salt = rc.season.soy ? 0 : 1 + Math.floor(r() * 3);
    rc.season.garlic = Math.floor(r() * 3); rc.season.ginger = Math.floor(r() * 3); rc.season.sake = Math.floor(r() * 2);
    rc.massage = Math.floor(r() * 3); rc.marinate = 1 + Math.floor(r() * 6); rc.drain = r() < 0.85;
    rc.powder = pick(r, ['katakuri', 'katakuri', 'mix', 'komugi', 'kome', 'karaageko']); rc.coatAmt = Math.floor(r() * 3); rc.coatMethod = pick(r, ['dust', 'dust', 'dust', 'double', 'mix']); rc.shake = r() < 0.85; rc.egg = r() < 0.2;
    rc.oil = pick(r, ['rapeseed', 'rapeseed', 'rice', 'lard', 'sesame']); rc.temp = pick(r, [1, 2, 2, 3, 3, 4, 5]); rc.count = Math.floor(r() * 3);
    rc.rest = Math.floor(r() * 3); rc.refry = r() < 0.5;
    var fp = KG.fryParams(rc, c);
    rc.fry1 = fp.T1 * ((rc.rest > 0 || rc.refry ? 0.95 : 1.0) + r() * 0.25);
    if (rc.refry) { var c1 = fp.brown1 * rc.fry1; rc.fry2 = Math.max(0.3, Math.min(0.8 + r() * 2.4, (92 - c1) / fp.brown2)); } else rc.fry2 = 0;
    rc.drainTime = r() < 0.8 ? 1 : 0; rc.finish = r() < 0.7 ? 'none' : pick(r, Object.keys(D.finishes)); rc.garnish = r() < 0.6 ? 'none' : pick(r, Object.keys(D.garnishes));
    return rc;
  };

  KG.simulate = function (n, seed, recipeFn) {
    var r = KG.rng(seed || 12345);
    var res = { n: n, gold: 0, mukan: 0, unservable: 0, cat: {}, reasons: {}, qSum: 0 };
    KG.AWARDS.forEach(function (a) { res.cat[a.id] = { cls: 0, gold: 0, mukan: 0 }; });
    for (var i = 0; i < n; i++) {
      var c = KG.genConditions(Math.floor(r() * 1e9));
      var rc = (recipeFn || KG.randomRecipe)(r, c);
      var j = KG.judge(rc, c);
      res[j.outcome]++;
      res.qSum += j.F.quality;
      if (j.outcome === 'unservable') j.servable.reasons.forEach(function (x) { res.reasons[x] = (res.reasons[x] || 0) + 1; });
      else { res.cat[j.category].cls++; res.cat[j.category][j.outcome]++; }
    }
    return res;
  };
})();

if (typeof module !== 'undefined') module.exports = KG;
