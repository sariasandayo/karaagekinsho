// ===== 判定の分かれ目 =====
// 実際のレシピから一項目だけ少し変えた「近隣レシピ」を作り、同じ素材状態で再判定する。
// 同じ部門のまま金賞と無冠が入れ替わる、もっとも近い変更を「判定の分かれ目」とする。
var KG = (typeof KG !== 'undefined') ? KG : require('./engine.js');

(function () {
  var D = KG.DATA;
  function clone(rc) { return JSON.parse(JSON.stringify(rc)); }

  // 近隣レシピ。distance：変更の大きさ、prio：説明しやすさ（小さいほど優先）
  // phrase：「〜していれば」に続く形の説明（内部値は出さない）
  KG.nearbyRecipes = function (rc) {
    var V = [];
    var add = function (id, distance, prio, phrase, mod) { var x = clone(rc); if (mod(x) === false) return; V.push({ id: id, distance: distance, prio: prio, phrase: phrase, recipe: x, mod: mod }); };
    var step = function (key, max, prio, words) {
      [-1, 1].forEach(function (d) {
        var v = rc[key] + d; if (v < 0 || v > max) return;
        add(key + (d > 0 ? '+' : '-'), 1, prio, d > 0 ? words[1] : words[0], function (x) { x[key] = v; });
      });
    };
    step('marinate', D.marinates.length - 1, 1, ['漬け込みを短くしていれば', '漬け込みを長くしていれば']);
    step('coatAmt', D.coatAmts.length - 1, 2, ['衣を薄くしていれば', '衣を厚くしていれば']);
    if (D.meats[rc.meat].form === 'free') step('size', D.sizes.length - 1, 7, ['肉を一回り小さく切っていれば', '肉を一回り大きく切っていれば']);
    step('massage', D.massages.length - 1, 6, ['もみ込みを弱くしていれば', 'もみ込みを強くしていれば']);
    step('temp', D.temps.length - 1, 4, ['油温をほんの少し低くしていれば', '油温をほんの少し高くしていれば']);
    step('count', D.counts.length - 1, 6, ['一度に揚げる量を減らしていれば', '一度に揚げる量を増やしていれば']);
    step('rest', D.rests.length - 1, 4, ['休ませる時間を短くしていれば', '休ませる時間を長くしていれば']);
    step('drainTime', D.drains.length - 1, 5, ['油切りをさっと済ませていれば', '油切りをしっかりしていれば']);
    // 揚げ時間：小幅（実時間の4％）に前後
    add('fry1-', 1, 3, '一度目をほんの少し早く引き上げていれば', function (x) { x.fry1 = rc.fry1 * 0.96; });
    add('fry1+', 1, 3, '一度目をほんの少し長く揚げていれば', function (x) { x.fry1 = rc.fry1 * 1.04; });
    if (rc.refry) {
      add('fry2-', 1, 3, '二度揚げをほんの少し短くしていれば', function (x) { if (rc.fry2 < 0.4) return false; x.fry2 = Math.max(0.1, rc.fry2 - 0.3); });
      add('fry2+', 1, 3, '二度揚げをほんの少し長くしていれば', function (x) { x.fry2 = rc.fry2 + 0.3; });
      add('refryOff', 1.5, 4, '二度揚げをしなかったら', function (x) { x.refry = false; x.fry2 = 0; });
    } else add('refryOn', 1.5, 4, '二度揚げをしていれば', function (x) { x.refry = true; x.fry2 = 2; });
    // 調味料：使っているものの増減
    Object.keys(rc.season).forEach(function (k) {
      if (!rc.season[k]) return;
      var nm = D.seasonings[k].name;
      if (rc.season[k] > 0) add('s-' + k, 1, 8, nm + 'を少し減らしていれば', function (x) { x.season[k]--; });
      if (rc.season[k] < D.seasonMax) add('s+' + k, 1, 8, nm + 'を少し増やしていれば', function (x) { x.season[k]++; });
    });
    // 仕上げを外す
    if (rc.finish !== 'none') add('finishOff', 1, 5, '仕上げの「' + D.finishes[rc.finish].name + '」をしなかったら', function (x) { x.finish = 'none'; });
    // 二択の反転
    add('drain', 1.5, 6, rc.drain ? '漬け汁を切らずに衣を付けていれば' : '漬け汁を切ってから衣を付けていれば', function (x) { x.drain = !rc.drain; });
    add('shake', 1.5, 6, rc.shake ? '余分な粉をはたかなかったら' : '余分な粉をはたいていれば', function (x) { x.shake = !rc.shake; });
    add('egg', 1.5, 6, rc.egg ? '溶き卵を使わなかったら' : '溶き卵を加えていれば', function (x) { x.egg = !rc.egg; });
    // 粉・油の種類（変更が大きいので後回し）
    Object.keys(D.powders).forEach(function (k) { if (k !== rc.powder) add('powder-' + k, 2, 9, '粉を' + D.powders[k].name + 'にしていれば', function (x) { x.powder = k; }); });
    Object.keys(D.oils).forEach(function (k) { if (k !== rc.oil) add('oil-' + k, 2, 9, '油を' + D.oils[k].name + 'にしていれば', function (x) { x.oil = k; }); });
    return V;
  };

  KG.findTurningPoint = function (rc, c, actual) {
    var awardFlips = [], categoryChanges = [], servableChanges = [];
    KG.nearbyRecipes(rc).forEach(function (cand) {
      var r = KG.judge(cand.recipe, c);
      if (r.servable.ok !== actual.servable.ok) { servableChanges.push({ cand: cand, result: r }); return; }
      if (!r.servable.ok) return;
      if (r.category !== actual.category) { categoryChanges.push({ cand: cand, result: r }); return; } // 部門が変わったものは分かれ目にしない
      if (r.outcome !== actual.outcome) awardFlips.push({ cand: cand, result: r, scoreChange: r.award.score - actual.award.score });
    });
    awardFlips.sort(function (a, b) {
      return a.cand.distance - b.cand.distance || Math.abs(b.scoreChange) - Math.abs(a.scoreChange) || a.cand.prio - b.cand.prio;
    });
    return { award: awardFlips[0] || null, flips: awardFlips, categoryChanges: categoryChanges, servableChanges: servableChanges };
  };

  // 表示用の文
  KG.turningText = function (tp, actual) {
    if (actual.outcome === 'unservable') return null;
    if (tp.award) {
      var p = tp.award.cand.phrase;
      return actual.outcome === 'gold'
        ? { title: '無冠との分かれ目', body: p + '、同じ部門のまま無冠でした。' }
        : { title: '金賞との分かれ目', body: p + '、同じ部門で金賞になっていました。' };
    }
    return actual.outcome === 'gold'
      ? { title: '余裕の受賞', body: '複数の評価項目が金賞水準に達していました。' }
      : { title: '余裕の無冠', body: '複数の評価項目が金賞水準を下回りました。' };
  };
})();

if (typeof module !== 'undefined') module.exports = KG;

// ===== 提供不能のときの「失敗した工程」 =====
(function () {
  var D = KG.DATA;
  // 近隣レシピの id から、どの工程の変更かを決める
  KG.stepOfCand = function (id) {
    if (/^(size)/.test(id)) return 'meat';
    if (/^(marinate|massage|s[+-]|drain$)/.test(id)) return 'season';
    if (/^(coatAmt|shake|egg|powder)/.test(id)) return 'coat';
    if (/^(temp|count|oil)/.test(id)) return 'oil';
    if (/^(fry1|fry2|rest|refry)/.test(id)) return 'fry';
    if (/^(drainTime|finish)/.test(id)) return 'finish';
    return null;
  };
  KG.STEP_LABEL = { meat: '肉', season: '下味', coat: '衣', oil: '油', fry: '揚げ', finish: '仕上げ' };
  // 理由（欠点）ごとに、原因になりやすい工程
  KG.FAIL_STEPS = {
    raw: ['fry'], burnt: ['fry', 'oil', 'season'], oily: ['oil', 'fry', 'finish'], bland: ['season', 'finish'], salty: ['season', 'finish'],
    sweet: ['season', 'finish'], spicy: ['season', 'finish'], sour: ['season', 'finish'], clash: ['season'], peel: ['coat', 'meat'],
    soggy: ['coat', 'fry', 'finish'], pale: ['fry', 'oil'], dry: ['fry', 'meat'], tough: ['meat', 'fry'], overall: ['season', 'coat', 'fry']
  };

  // 実際のレシピから少し変えて、店に出せるようになる変更を探す（同じ素材状態で再計算）
  KG.findServableFix = function (rc, c) {
    var C = KG.nearbyRecipes(rc);
    var clone = function () { return JSON.parse(JSON.stringify(rc)); };
    var add = function (id, dist, prio, phrase, mod) { var x = clone(); mod(x); C.push({ id: id, distance: dist, prio: prio, phrase: phrase, recipe: x, mod: mod }); };
    // 揚げ時間は少し大きめの変更も試す
    [[1.08, 'もう少し長く'], [1.16, 'しっかり長めに'], [1.28, 'かなり長めに'], [1.5, 'ずっと長く'], [2, '倍くらい長く'], [2.8, '何倍も長く']].forEach(function (q, i) { add('fry1+' + i, 1.2 + i * 0.4, 2, '一度目を' + q[1] + '揚げていれば', function (x) { x.fry1 = rc.fry1 * q[0]; }); });
    [[0.92, 'もう少し早く'], [0.84, 'かなり早めに']].forEach(function (q, i) { add('fry1-' + i, 1.2 + i * 0.4, 2, '一度目を' + q[1] + '引き上げていれば', function (x) { x.fry1 = rc.fry1 * q[0]; }); });
    if (rc.refry) [[0.6, '短く'], [0.3, 'ごく短く']].forEach(function (q, i) { add('fry2x' + i, 1.2 + i * 0.4, 3, '二度揚げを' + q[1] + 'していれば', function (x) { x.fry2 = rc.fry2 * q[0]; }); });
    if (rc.rest < D.rests.length - 1) add('rest++', 1.2, 3, 'しっかり休ませていれば', function (x) { x.rest = D.rests.length - 1; });
    [-2, 2].forEach(function (d) { var v = rc.temp + d; if (v >= 0 && v < D.temps.length) add('temp' + (d > 0 ? '++' : '--'), 1.4, 4, '油温を少し' + (d > 0 ? '高く' : '低く') + 'していれば', function (x) { x.temp = v; }); });
    Object.keys(rc.season).forEach(function (k) { if (rc.season[k] >= 2) add('s--' + k, 1.4, 6, D.seasonings[k].name + 'を減らしていれば', function (x) { x.season[k] -= 2; }); });
    var fixes = [], all = [];
    C.forEach(function (cand) { var r = KG.judge(cand.recipe, c), e = { cand: cand, result: r, step: KG.stepOfCand(cand.id) }; all.push(e); if (r.servable.ok) fixes.push(e); });
    fixes.sort(function (a, b) { return a.cand.distance - b.cand.distance || a.cand.prio - b.cand.prio; });
    fixes.all = all;
    return fixes;
  };

  // 「〜していれば」→「〜する」（一覧表示用の言い切りの形）
  KG.actOf = function (p) {
    var R = [[/しなかったら$/, 'しない'], [/使わなかったら$/, '使わない'], [/はたかなかったら$/, 'はたかない'], [/はたいていれば$/, 'はたく'],
      [/切っていれば$/, '切る'], [/(減ら|増や)していれば$/, '$1す'], [/していれば$/, 'する'], [/ていれば$/, 'る']];
    for (var i = 0; i < R.length; i++) if (R[i][0].test(p)) return p.replace(R[i][0], R[i][1]);
    return p;
  };
  // 理由ごとの「よくなる度合い」（大きいほど改善）
  function reasonVal(id, F) {
    if (id === 'raw') return F.centerDone;
    if (id === 'overall') return F.quality - F.flawSum * 20;
    var x = F.flaws.list.filter(function (f) { return f.id === id; })[0];
    return -(x ? x.s : 0) * 100;
  }
  function reasonName(id, F) {
    if (id === 'raw') return '生焼け';
    if (id === 'overall') return '全体の水準';
    var x = F.flaws.list.filter(function (f) { return f.id === id; })[0];
    return x ? x.name : id;
  }
  // 工程が重ならないように上から n 件
  function distinctSteps(list, n) {
    var seen = {}, out = [];
    list.forEach(function (e) { if (out.length < n && e.step && !seen[e.step]) { seen[e.step] = 1; out.push(e); } });
    return out;
  }

  // 結果画面用：失敗した工程、理由ごとの主な原因、店に出せた直し方（複数）
  KG.failInfo = function (rc, c, actual) {
    var F = actual.F, ids = [];
    if (F.centerDone < 97) ids.push('raw');
    F.flaws.list.forEach(function (x) { if (x.s >= 1 || F.flaws.sum >= KG.FLAW_SUM_LIMIT && x.s >= 0.2) ids.push(x.id); });
    if (!ids.length) ids.push('overall');
    var fixes = KG.findServableFix(rc, c), all = fixes.all;
    // 理由ごとに、もっとも効く変更（工程が重ならないよう2つまで）
    var steps = {}, related = {}, reasons = [];
    ids.forEach(function (id) {
      var base = reasonVal(id, F);
      // 「解消に足りる」以上の改善は同じ扱い（大きすぎる変更が代表にならないように）
      var cap = id === 'raw' ? Math.max(1, 98 - base) : id === 'overall' ? 1e9 : Math.max(5, -50 - base);
      var imp = all.map(function (e) { return { e: e, d: Math.min(cap, reasonVal(id, e.result.F) - base) }; })
        .filter(function (x) { return x.d > (id === 'raw' ? 0.5 : 3); })
        .sort(function (a, b) { return b.d - a.d || a.e.cand.distance - b.e.cand.distance; });
      // 工程ごとに効き目の大きさで並べ、各工程では十分効く中でいちばん小さな変更を代表にする
      var byStep = {};
      imp.forEach(function (x) { var s = x.e.step; if (!s) return; (byStep[s] = byStep[s] || []).push(x); });
      var top = Object.keys(byStep).map(function (s) {
        var L = byStep[s], mx = L[0].d;
        var rep = L.filter(function (x) { return x.d >= mx * 0.5; }).sort(function (a, b) { return a.e.cand.distance - b.e.cand.distance || b.d - a.d; })[0];
        return { mx: mx, e: rep.e };
      }).sort(function (a, b) { var L = KG.FAIL_STEPS[id] || [], ia = L.indexOf(a.e.step), ib = L.indexOf(b.e.step); return b.mx - a.mx || (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib) || a.e.cand.distance - b.e.cand.distance; }).slice(0, 2).map(function (x) { return x.e; });
      var L = KG.FAIL_STEPS[id] || [];
      var main = top.length ? top[0].step : L[0];
      if (main) steps[main] = 1;
      L.forEach(function (s) { related[s] = 1; });
      reasons.push({ id: id, name: reasonName(id, F), step: main, acts: top.map(function (e) { return KG.actOf(e.cand.phrase); }), actSteps: top.map(function (e) { return { step: e.step, text: KG.actOf(e.cand.phrase) }; }), top: top });
    });
    // 店に出せた直し方：原因の工程を優先、工程が重ならないように3つまで
    fixes.sort(function (a, b) { return (steps[b.step] ? 2 : related[b.step] ? 1 : 0) - (steps[a.step] ? 2 : related[a.step] ? 1 : 0) || a.cand.distance - b.cand.distance || a.cand.prio - b.cand.prio; });
    var fx = distinctSteps(fixes, 3).map(function (e) { return { step: e.step, text: KG.actOf(e.cand.phrase), phrase: e.cand.phrase }; });
    // 一つでは届かないとき：理由ごとに効く変更を二つ組み合わせて探す
    var combo = null;
    if (!fx.length) {
      var pool = [];
      reasons.forEach(function (r) { r.top.forEach(function (e) { if (pool.indexOf(e) < 0) pool.push(e); }); });
      // 欠点の合計を一番減らすものも候補に
      all.slice().sort(function (a, b) { return a.result.F.flawSum - b.result.F.flawSum; }).slice(0, 4).forEach(function (e) { if (pool.indexOf(e) < 0) pool.push(e); });
      var best = null;
      for (var a = 0; a < pool.length; a++) for (var b = a + 1; b < pool.length; b++) {
        var A = pool[a], B = pool[b]; if (!A.cand.mod || !B.cand.mod || A.step === B.step) continue;
        var x = JSON.parse(JSON.stringify(rc)); if (A.cand.mod(x) === false || B.cand.mod(x) === false) continue;
        var r = KG.judge(x, c); if (!r.servable.ok) continue;
        var d = A.cand.distance + B.cand.distance;
        if (!best || d < best.d) best = { d: d, A: A, B: B };
      }
      if (best) combo = [best.A, best.B].map(function (e) { if (e.step) steps[e.step] = 1; return { step: e.step, text: KG.actOf(e.cand.phrase) }; });
    } else if (fx[0].step) steps[fx[0].step] = 1;
    return { steps: steps, reasons: reasons, fixes: fx, combo: combo, fix: fx[0] ? { step: fx[0].step, text: fx[0].phrase + '、店に出せていました。' } : null };
  };

  // 金賞・無冠のとき：分かれ目（複数）と、評価項目・気になった点ごとの主な要因
  KG.explain = function (rc, c, actual, tp) {
    var flips = (tp && tp.flips) || [];
    flips = flips.map(function (f) { return { cand: f.cand, result: f.result, step: KG.stepOfCand(f.cand.id) }; });
    var others = distinctSteps(flips, 3).slice(1).map(function (e) { return { step: e.step, phrase: e.cand.phrase, text: KG.actOf(e.cand.phrase) }; });
    // 同じ部門のままの近隣レシピ
    var same = [];
    KG.nearbyRecipes(rc).forEach(function (cand) {
      var r = KG.judge(cand.recipe, c);
      if (r.servable.ok && r.category === actual.category) same.push({ cand: cand, result: r, step: KG.stepOfCand(cand.id) });
    });
    var gold = actual.outcome === 'gold';
    // 評価項目：金賞なら「下がる変更」、無冠なら「上がる変更」
    var items = actual.award.items.map(function (it, k) {
      var best = null;
      same.forEach(function (e) {
        var d = e.result.award.items[k].s - it.s; if (gold) d = -d;
        if (d > 0.06 && (!best || d > best.d || d === best.d && e.cand.distance < best.e.cand.distance)) best = { d: d, e: e };
      });
      return best ? { step: best.e.step, phrase: best.e.cand.phrase, text: best.e.cand.phrase + (gold ? '、この点は評価されにくかった' : '、この点はもっと評価されていた') } : null;
    });
    // 気になった点：一番軽くなる変更
    var flaws = {};
    actual.F.flaws.list.forEach(function (fl) {
      if (fl.s < 0.25) return;
      var best = null;
      same.forEach(function (e) {
        var x = e.result.F.flaws.list.filter(function (y) { return y.id === fl.id; })[0], d = fl.s - (x ? x.s : 0);
        if (d > 0.1 && (!best || d > best.d)) best = { d: d, e: e };
      });
      if (best) flaws[fl.id] = { step: best.e.step, text: best.e.cand.phrase + '、目立たなかった' };
    });
    // 結果が入れ替わる変更（最大3つ、工程が重ならない）を、いちばん動かした基準（または欠点）に結びつける
    // 結果が入れ替わる変更（最大3つ、工程が重ならない）と、入れ替わる理由
    //   金賞→無冠：満たしていた基準のどれが届かなくなるか／どのマイナスポイントが出るか
    //   無冠→金賞：届いていなかった基準のどれを満たすか／どのマイナスポイントが消えるか
    var minusIds = function (r) { return KG.blockList(r.F, r.category).map(function (x) { return x.id; }); };
    var nameOf = function (r, id) { var x = r.F.flaws.list.filter(function (z) { return z.id === id; })[0]; return x ? x.name : id; };
    var m0 = minusIds(actual);
    var keyFlips = distinctSteps(flips, 3).map(function (e) {
      var r = e.result, m1 = minusIds(r), why = [];
      actual.award.items.forEach(function (it, k) {
        if (!it.w) return;
        var a = it.met, b = r.award.items[k].met;
        if (gold && a && !b) why.push('「' + it.label + '」に届かなくなる');
        if (!gold && !a && b) why.push('「' + it.label + '」を満たす');
      });
      if (gold) m1.filter(function (id) { return m0.indexOf(id) < 0; }).forEach(function (id) { why.push(nameOf(r, id) + 'が出る'); });
      else m0.filter(function (id) { return m1.indexOf(id) < 0; }).forEach(function (id) { why.push(nameOf(actual, id) + 'が消える'); });
      return { step: e.step, phrase: e.cand.phrase, text: KG.actOf(e.cand.phrase), why: why };
    });
    return { others: others, items: items, flaws: flaws, keyFlips: keyFlips };
  };
})();
