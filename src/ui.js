// ===== 画面・進行 =====
(function () {
  var D = KG.DATA;
  var CHEF_NAME = 'ひより';
  var STEP_NAMES = ['素材', '肉', '下味', '衣', '油', '揚げ', '', '仕上げ', '完成', '審査'];  // 6番は欠番（二度揚げは揚げ工程に統合）。8＝完成品を見る、9＝結果発表
  var SAVE_KEY = 'mukan-karaage-save-v1';
  var TIME_SCALE = 25; // 実時間1秒 = 調理時間25秒

  // ---- セーブ ----
  function freshSave() {
    var aw = {}; KG.AWARDS.forEach(function (a) { aw[a.id] = false; });
    return { version: 1, awards: aw, settings: { reducedEffects: false }, statistics: { plays: 0, unawardedSuccesses: 0, awardsReceived: 0, unservableResults: 0 } };
  }
  function load() {
    var s = freshSave();
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.awards) for (var k in s.awards) s.awards[k] = !!d.awards[k];
        if (d && d.settings) Object.assign(s.settings, d.settings);
        if (d && d.statistics) Object.assign(s.statistics, d.statistics);
      }
    } catch (e) { }
    // 「演出を減らす」を自分で切り替えたことがなければ、端末の「視差効果を減らす」設定に合わせる
    if (!s.settings.reducedEffectsSet) {
      try { s.settings.reducedEffects = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }
    }
    return s;
  }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.save)); } catch (e) { } }

  var S = { view: 'cook', step: 0, save: load(), encFilter: 'all' };
  var $main = document.getElementById('main'), $nav = document.getElementById('navbar'), $steps = document.getElementById('steps');
  var scene = null, pieces = [], fryPieces = [], plateKey = 0;

  function newGame() {
    S.seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    S.cond = KG.genConditions(S.seed);
    S.rc = KG.defaultRecipe(); S.rc.refry = null;  // 二度揚げは毎回選ばせる
    S.fry = { phase: 0, sec: 0, sec2: 0, msg: '' };
    S.result = null; S.step = 0; S.gauge = null; S.preview = null; S.preview7 = null; S.fp = null;
    S.chef = KG.newChefState(); S.fryEv = {};
    rebuildPieces();
  }

  // ---- からあげの形 ----
  function formOf() { return D.meats[S.rc.meat].form; }
  function sizeF() { return formOf() === 'free' ? D.sizes[S.rc.size].f : formOf() === 'cart' ? 0.65 : 1.05; }
  function rebuildPieces(look) {
    look = look || { thick: D.coatAmts[S.rc.coatAmt].t, crunch: 50 };
    pieces = []; fryPieces = [];
    var n = [3, 5, 6][S.rc.count];
    for (var i = 0; i < 6; i++) pieces.push(KR.makePiece(S.seed + i * 101, formOf(), look));
    var spots = [[-0.6, -0.35], [0.3, -0.5], [-0.1, 0.25], [0.65, 0.2], [-0.7, 0.55], [0.2, 0.75]];
    for (i = 0; i < n; i++) fryPieces.push({ pc: pieces[i], ox: spots[i][0], oy: spots[i][1], rot0: pieces[i].rot });
  }

  // ---- 共通部品 ----
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function seg(act, list, cur, disabled) {
    // 等幅のマス目に並べる（4つまでは1段、それより多いときは2段で、どのボタンも同じ大きさ）
    var n = list.length, cols = n <= 4 ? n : Math.ceil(n / 2);
    return '<div class="seg" style="grid-template-columns:repeat(' + cols + ',1fr)">' + list.map(function (it, i) {
      var v = it.v != null ? it.v : i;
      return '<button data-act="' + act + '" data-v="' + v + '"' + (String(v) === String(cur) ? ' class="on"' : '') + (disabled ? ' disabled' : '') + '>' + esc(it.n) + '</button>';
    }).join('') + '</div>';
  }
  function chip(act, v, label, on, disabled) {
    return '<button class="chip' + (on ? ' on' : '') + '" data-act="' + act + '" data-v="' + v + '"' + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button>';
  }
  var T = KG.TAGS;
  // 効果の札：▲＝増える（暖色）、▼＝減る（寒色）、それ以外は中立（灰）
  function tags(arr) {
    return arr && arr.length ? '<span class="tgs">' + arr.map(function (t) {
      var c = /▲/.test(t) ? 'tg up' : /▼/.test(t) ? 'tg dn' : 'tg';
      return '<i class="' + c + '">' + esc(t) + '</i>';
    }).join('') + '</span>' : '';
  }
  // しょうゆの今日の状態：行の中に小さく出す
  function states(arr) {
    return arr && arr.length ? '<span class="today sm"><b>今日のしょうゆ</b>' + arr.map(function (t) { return '<i>' + esc(t) + '</i>'; }).join('') + '</span>' : '';
  }
  function card(act, v, name, on, eff, st, disabled) {
    return '<button class="card' + (on ? ' on' : '') + '" data-act="' + act + '" data-v="' + v + '"' + (disabled ? ' disabled' : '') + '><b>' + esc(name) + '</b>' + tags(eff) + '</button>';
  }
  // 今日の状態：選んでいる素材の分だけ、札の格子の下の決まった場所に出す（札の大きさは変えない）
  function today(name, arr) {
    return '<div class="today"><b>今日の' + esc(name) + '</b>' + (arr && arr.length ? arr.map(function (t) { return '<i>' + esc(t) + '</i>'; }).join('') : '<i>ふだんどおり</i>') + '</div>';
  }
  // 段階の両端：左端と右端に何が起きるかを、グラデーションの帯でつなぐ
  // 段階：右へ行くほど何が増え／減るかだけを示す（向きは一方向にそろえる）
  function axis(k) { return '<div class="axis"><span class="bar"></span>' + tags(KG.AXES[k]) + '</div>'; }
  function mmss(sec) { var t = Math.round(sec * TIME_SCALE); return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); }

  // ---- 描画：工程ごとのパネル ----
  function stageHTML() {
    return '<div class="stagewrap" id="stagewrap"><div class="stage" id="stage"><canvas id="cv"></canvas><div class="hud"><span id="hudL"></span><span id="hudR"></span></div><div class="chef" id="chef"><div class="cface" id="cface"></div><div class="cbub" id="cbub"></div></div></div>' +
      '<div class="gauges" id="gauges"><canvas id="gcv"></canvas></div><div class="roomt" id="roomt"></div></div>';
  }

  function panelHTML() {
    var rc = S.rc, h = '';
    switch (S.step) {
      case 0:
        // ひよりの事情（背景）は本人の言葉のまま吹き出しに。ねらう所は3つの帯で見せる
        h += '<div class="intro"><h2 class="logo"><img src="assets/logo.png" alt="金賞じゃないからあげってあるんだろうか。"></h2></div>' +
          '<div class="panel rule"><div class="rtalk"><div class="rwho"><div class="rface">' + chefSVG('attentive') + '</div><b class="cname">' + CHEF_NAME + '</b></div>' +
          '<div class="rsay"><p class="em">おいしいからあげを作ろう！</p>' +
          '<p>おいしすぎると金賞が与えられてしまう！金賞になんてなったら人気店になっちゃって大変！働きたくない！</p>' +
          '<p>でもまずいものも出せない！お店潰れちゃう！</p></div></div>' +
          '<div class="aim"><div class="zones"><span class="z-ng">提供不能</span><span class="z-ok">無冠</span><span class="z-gold">金賞</span></div>' +
          '<div class="under"><span>まずい</span><b>ここをねらう</b><span>おいしすぎ</span></div></div></div>';
        break;
      case 1:
        h += '<div class="panel"><h3>肉</h3><div class="grid2">' + Object.keys(D.meats).map(function (k) {
          var noSkin = rc.prep.skin && D.meats[k].skin && T.meat[k + '_noskin']; // 皮を取ると「皮パリッ」は出さない
          return card('meat', k, D.meats[k].name, rc.meat === k, noSkin ? T.meat[k + '_noskin'] : T.meat[k]);
        }).join('') + '</div>' + today(D.meats[rc.meat].name, KG.meatTags(S.cond.meats[rc.meat]));
        var free = formOf() === 'free';
        h += '<h3>切る大きさ</h3>' + seg('size', D.sizes.map(function (s) { return { n: s.name }; }), rc.size, !free) + axis('size');
        h += '<h3>下処理</h3><div class="grid2">' + D.preps.map(function (p) {
          var dis = p.id === 'skin' && !D.meats[rc.meat].skin;
          return card('prep', p.id, p.name, rc.prep[p.id] && !dis, T.prep[p.id], null, dis);
        }).join('') + '</div></div>';
        break;
      case 2:
        h += '<div class="panel"><h3>下味</h3>' + Object.keys(D.seasonings).map(function (k) {
          var lv = rc.season[k], dots = '', mx = D.seasonMax;
          for (var i = 0; i < mx; i++) dots += '<i' + (i < lv ? ' class="f"' : '') + '></i>';
          return '<div class="srow"><span class="nm">' + D.seasonings[k].name + tags(T.season[k]) + (k === 'soy' ? states(KG.soyTags(S.cond)) : '') + '</span><div class="stepper"><button data-act="sdn" data-v="' + k + '"' + (lv <= 0 ? ' disabled' : '') + ' aria-label="減らす">−</button><span class="dots">' + dots + '</span><button data-act="sup" data-v="' + k + '"' + (lv >= mx ? ' disabled' : '') + ' aria-label="増やす">＋</button></div></div>';
        }).join('');
        h += '<h3>もみ込み</h3>' + seg('massage', D.massages.map(function (n) { return { n: n }; }), rc.massage) + axis('massage');
        h += '<h3>漬け込み時間</h3>' + seg('marinate', D.marinates.map(function (m) { return { n: m.name }; }), rc.marinate) + axis('marinate');
        h += '<h3>漬け汁</h3><div class="grid2">' + card('drain', 1, '切る', rc.drain, T.drain[1]) + card('drain', 0, '切らない', !rc.drain, T.drain[0]) + '</div></div>';
        break;
      case 3:
        h += '<div class="panel"><h3>粉</h3><div class="grid2">' + Object.keys(D.powders).map(function (k) {
          return card('powder', k, D.powders[k].name, rc.powder === k, T.powder[k]);
        }).join('') + '</div>' + today(D.powders[rc.powder].name, KG.powderTags(S.cond.powders[rc.powder]));
        h += '<h3>衣の量</h3>' + seg('coatAmt', D.coatAmts.map(function (c) { return { n: c.name }; }), rc.coatAmt) + axis('coatAmt');
        h += '<h3>付け方</h3><div class="grid2">' + D.coatMethods.map(function (c) { return card('coatMethod', c.id, c.name, rc.coatMethod === c.id, T.coatMethod[c.id]); }).join('') + '</div>';
        h += '<h3>そのほか</h3><div class="grid2">' + card('egg', 1, '溶き卵', rc.egg, T.egg) + card('shake', 1, '余分な粉をはたく', rc.shake, T.shake) + '</div></div>';
        break;
      case 4:
        h += '<div class="panel"><h3>油</h3><div class="grid2">' + Object.keys(D.oils).map(function (k) {
          return card('oil', k, D.oils[k].name, rc.oil === k, T.oil[k]);
        }).join('') + '</div>' + today(D.oils[rc.oil].name, KG.oilTags(S.cond.oils[rc.oil]));
        h += '<h3>油温</h3>' + seg('temp', D.temps.map(function (t) { return { n: t + '℃' }; }), rc.temp) + axis('temp');
        h += '<h3>一度に揚げる量</h3>' + seg('count', D.counts.map(function (c) { return { n: c.name }; }), rc.count) + axis('count') + '</div>';
        break;
      case 5:
        // 揚げる前に、休ませ時間と二度揚げを決めておく。二度揚げありなら続けて揚げる
        var locked = S.fry.phase >= 1;
        h += '<div class="panel"><h3>休ませる時間</h3>' + seg('rest', D.rests.map(function (r) { return { n: r.name }; }), rc.rest, locked) + axis('rest');
        h += '<h3' + (rc.refry === null ? ' class="need"' : '') + '>二度揚げ（190℃）</h3>' + seg('refry', [{ n: 'する', v: 1 }, { n: 'しない', v: 0 }], rc.refry === null ? '' : rc.refry ? 1 : 0, locked) + tags(T.refry[rc.meat + (rc.prep.skin && D.meats[rc.meat].skin && T.refry[rc.meat + '_noskin'] ? '_noskin' : '')]) + '</div>';
        break;
      case 7:
        h += '<div class="panel"><h3>油切り</h3>' + seg('drainTime', D.drains.map(function (d) { return { n: d.name }; }), rc.drainTime) + axis('drainTime');
        h += '<h3>仕上げ</h3><div class="grid2">' + Object.keys(D.finishes).map(function (k) { return card('finish', k, D.finishes[k].name, rc.finish === k, T.finish[k]); }).join('') + '</div>';
        h += '<h3>付け合わせ</h3><div class="grid2">' + Object.keys(D.garnishes).map(function (k) { return card('garnish', k, D.garnishes[k].name, rc.garnish === k, T.garnish[k]); }).join('') + '</div></div>';
        break;
      case 8:

        break;
      case 9:
        h += resultHTML();
        break;
    }
    return h;
  }

  function resultHTML() {
    var R = S.result, a = KG.byId(R.category), h = '', ok = R.outcome !== 'unservable';
    var line = R.chefLine;
    // 結果と料理人の一言（常に表示）
    // 審査票：判子と料理人の一言、要点（原因か分かれ目を一つ）だけを先に見せ、残りは「審査票をめくる」にしまう
    var cls = R.outcome === 'gold' ? 's-gold' : R.outcome === 'mukan' ? 's-mukan' : 's-ng';
    var big = R.outcome === 'gold' ? '金賞' : R.outcome === 'mukan' ? '無冠' : '提供不能';
    h += '<div class="panel sheet"><div class="stampmk ' + cls + '">' + big + '</div>' +
      '<div class="sh-h"><h2>審査票</h2>' + (ok && a ? '<span>' + esc(a.name) + '</span>' : '') + '</div>' +
      '<div class="rchef"><div class="rface">' + chefSVG(line.face) + '</div><div class="rbub"><b class="cname">' + CHEF_NAME + '</b>' + esc(line.text) + '</div></div>' +
      '<div class="sh-brief">' + briefHTML(R, a) + '</div>';
    if (R.outcome === 'gold' && R.newAward) h += '<div class="reveal"><b>部門に判定基準が記録されました</b></div>';
    h += '<details class="sheet-more"><summary>審査票をめくる</summary>';
    if (!ok) h += '<div class="panel">' + failHTML(R) + '</div>';
    if (ok) h += judgeHTML(R, a);
    h += '<div class="panel"><h4 class="jh">審査員のメモ</h4><ul class="desc">' + KG.describe(R.F, S.rc).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' + karteHTML(R) + '</div>';
    h += '</details></div>';
    h += reviewHTML(S.rc);
    return h;
  }

  // 審査票の要点：提供不能なら理由と直し方を一つ、店に出せたら結論の一行と分かれ目を一つ
  function briefHTML(R, a) {
    var h = '';
    if (R.outcome === 'unservable') {
      h += '<h4>店に出せなかった理由</h4><ul class="desc">' + R.servable.reasons.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      var F = R.fail;
      if (F && F.fixes.length) h += '<h4>こうすれば店に出せた</h4>' + byStepHTML(F.fixes.slice(0, 1));
      else if (F && F.combo) h += '<h4>こうすれば店に出せた（両方とも）</h4>' + byStepHTML(F.combo);
      return h;
    }
    var gold = R.outcome === 'gold', E = R.explain || { keyFlips: [] }, KF = E.keyFlips || [];
    var miss = R.award.items.filter(function (x) { return x.w > 0 && !x.met; });
    var blocks = gold ? [] : KG.blockList(R.F, R.category);
    h += '<p class="verdict">' + (gold ? '金賞の基準をすべて満たしてしまいました。' : miss.length ? '金賞の基準のうち ' + miss.length + ' つを満たしていません。' : '基準はすべて満たしましたが、気になる欠点があり、金賞になりませんでした。') + '</p>';
    if (KF.length) h += '<h4>こうしていれば' + (gold ? '無冠' : '金賞') + 'だった</h4>' + oneStepHTML(KF[0].step, KF[0].text);
    return h;
  }

  // 提供不能のとき：失敗した工程を工程の並びの上で示し、店に出せた直し方を一例出す
  function stepPill(s) { return s ? '<span class="fs">' + KG.STEP_LABEL[s] + '</span>' : ''; }
  // 工程ごとにまとめる：工程の札を見出しにして、その下に具体的な内容を並べる
  function byStepHTML(list, wrap) {
    var order = ['meat', 'season', 'coat', 'oil', 'fry', 'finish', null], g = {};
    list.forEach(function (f) { var k = f.step || 'null'; (g[k] = g[k] || []).push(f.text); });
    return '<div class="sgs">' + order.filter(function (s) { return g[s || 'null']; }).map(function (s) {
      return '<div class="sg">' + stepPill(s) + '<ul>' + g[s || 'null'].map(function (t) { return '<li>' + esc(wrap ? wrap(t) : t) + '</li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
  }
  // 1件だけのとき：工程の札の下に内容
  function oneStepHTML(step, text) { return '<div class="sg">' + stepPill(step) + '<div class="sgt">' + esc(text) + '</div></div>'; }
  function failHTML(R) {
    var F = R.fail; if (!F) return '';
    var order = ['meat', 'season', 'coat', 'oil', 'fry', 'finish'];
    var row = order.map(function (s, i) { var bad = F.steps[s]; return '<span class="fs' + (bad ? ' bad' : '') + '">' + (i + 1) + '. ' + KG.STEP_LABEL[s] + (bad ? ' ✕' : '') + '</span>'; }).join('');
    var h = '<h4 class="jh">失敗した工程</h4><div class="failrow">' + row + '</div>';
    // 理由ごとの主な原因
    h += '<h4 class="jh">主な原因</h4><ul class="cause">' + F.reasons.map(function (r) {
      return '<li><b>' + esc(r.name) + '</b>' + (r.step ? '：主に' + KG.STEP_LABEL[r.step] + 'の工程' : '') +
        (r.actSteps.length ? '<div class="ca">効果的な直し方</div>' + byStepHTML(r.actSteps) : '') + '</li>';
    }).join('') + '</ul>';
    // 店に出せた直し方
    if (F.fixes.length) h += '<h4 class="jh">見つかった改善点' + (F.fixes.length > 1 ? '（どれか一つで）' : '') + '</h4>' + byStepHTML(F.fixes);
    else if (F.combo) h += '<h4 class="jh">見つかった改善点（両方とも）</h4><p class="note">一つだけ直しても届かず、二つの工程の失敗が重なっていました。</p>' + byStepHTML(F.combo);
    else h += '<p class="note">一つ二つの工程を少し直すだけでは、店に出せる水準に届きませんでした。</p>';
    return h;
  }

  // 判定：
  //   金賞＝部門のすべての基準を満たし、マイナスポイントがない。補助として「こうしていれば無冠だった」
  //   無冠＝満たしていない基準とマイナスポイントを示す。補助として「こうしていれば金賞だった」
  function judgeHTML(R, a) {
    var m = R.award.margin, gold = R.outcome === 'gold';
    var lv = gold ? (m < 0.04 ? 1 : m < 0.12 ? 2 : 3) : (m >= -0.04 ? -1 : m >= -0.12 ? -2 : -3);
    var cells = '';
    for (var i = -3; i <= 3; i++) if (i) cells += '<i class="' + (i > 0 ? 'g' : 'm') + (i === lv ? ' on' : '') + '"></i>' + (i === -1 ? '<b>｜</b>' : '');
    var E = R.explain || { items: [], flaws: {}, keyFlips: [] }, KF = E.keyFlips || [];
    var known = S.save.awards[a.id] || gold;
    var items = R.award.items.map(function (x, k) { return { x: x, k: k }; }).filter(function (o) { return o.x.w > 0; });
    var met = items.filter(function (o) { return o.x.met; }), miss = items.filter(function (o) { return !o.x.met; });
    var minus = gold ? [] : KG.minusList(R.F, R.category, R.award), blocks = gold ? [] : KG.blockList(R.F, R.category);
    var h = '<div class="panel turn"><h3>判定</h3><div class="meter"><span>無冠</span><div class="cells">' + cells + '</div><span>金賞</span></div>';
    // 結論の一行
    h += '<p class="verdict">' + (gold ? a.name + 'の金賞の基準をすべて満たし、マイナスポイントもありませんでした。'
      : (miss.length ? '金賞の基準のうち ' + miss.length + ' つを満たしていません。' + (blocks.length ? '気になる欠点もありました。' : '') : '基準はすべて満たしましたが、気になる欠点があり、金賞になりませんでした。')) + '</p>';
    // 部門の基準
    var li = function (o) {
      var x = o.x, ok = x.met, why = '', hint = '';
      if (!ok && featName(x.f) && x.dir) why = '<div class="why">' + esc(featName(x.f)) + (x.dir === 'low' ? 'が足りなかった' : 'が強すぎた') + '</div>';
      // 一つの変更では金賞にならないときだけ、基準ごとの直し方の手がかりを出す
      var c = E.items[o.k];
      if (!gold && !ok && !KF.length && c) hint = oneStepHTML(c.step, c.text);
      return '<li><span class="mk ' + (ok ? 'ok">◎' : 'ng">✕') + '</span><div>「' + esc(x.label) + '」' + why + hint + '</div></li>';
    };
    h += '<h4 class="jh">' + a.name + 'の金賞の基準</h4><p class="note catwhy">' + esc(KG.WHY[a.id]) + 'ため、この部門で審査されました。</p><ul class="crit2">';
    h += (known ? met.map(li).join('') : '') + miss.map(li).join('') + '</ul>';
    if (!known && met.length) h += '<p class="note">ほか' + met.length + 'つの基準は満たしていた。基準のすべては、金賞を取ると部門に記録される。</p>';
    else if (!known) h += '<p class="note">基準のすべては、金賞を取ると部門に記録される。</p>';
    // マイナスポイント（無冠のときだけ。金賞ならないことが条件）
    if (minus.length) h += '<h4 class="jh">マイナスポイント</h4><p class="note catwhy">金賞に届かなかった理由になった欠点</p><ul class="crit2">' + minus.map(function (x) {
      var c = E.flaws[x.id];
      return '<li><span class="mk mn">−</span><div>' + esc(x.name) + 'が' + (x.s >= 0.75 ? 'かなり' : x.s < 0.5 ? '少し' : '') + '気になる' + (!KF.length && c ? oneStepHTML(c.step, c.text) : '') + '</div></li>';
    }).join('') + '</ul>';
    // 補助：一つの変更で結果が入れ替わるもの
    var to = gold ? '無冠' : '金賞';
    h += '<h4 class="jh">こうしていれば' + to + 'だった</h4>';
    if (KF.length) h += KF.map(function (f) {
      return '<div class="sg">' + stepPill(f.step) + '<div class="sgt">' + esc(f.text) + '</div>' +
        (f.why.length ? '<div class="fwhy">→ ' + f.why.map(esc).join('、') + '</div>' : '') + '</div>';
    }).join('');
    else h += '<p class="note">' + (gold ? '一つの変更だけでは無冠になりませんでした（余裕の受賞）。' : '一つの変更だけでは金賞になりませんでした。' + (miss.length + blocks.length > 1 ? '上の項目をそれぞれ直す必要があります。' : '')) + '</p>';
    return h + '</div>';
  }

  // ---- からあげカルテ ----
  function lvOf(f, v) {
    if (f === 'quality') return Math.max(1, Math.min(5, Math.ceil((v - 52) / 8)));
    if (f === 'centerDone') return v < 97 ? 1 : v < 104 ? 2 : v < 113 ? 3 : v < 126 ? 4 : 5;
    if (f === 'color') return Math.max(1, Math.min(5, Math.ceil(v / 22)));
    if (v < 3) return 0;
    return Math.max(1, Math.min(5, Math.ceil(v / 20)));
  }
  function karteLevels(F) { var o = {}; KG.KARTE.forEach(function (g) { g.rows.forEach(function (r) { o[r[0]] = lvOf(r[0], F[r[0]]); }); }); return o; }
  var FEAT_NAME = null;
  function featName(f) {
    if (!FEAT_NAME) { FEAT_NAME = { keep: '冷めても持つ度', texture: '衣の食感' }; KG.KARTE.forEach(function (g) { g.rows.forEach(function (r) { FEAT_NAME[r[0]] = r[1]; }); }); }
    return FEAT_NAME[f];
  }

  // 今回の工程の振り返り（折りたたみ）
  function reviewHTML(rc) {
    var D = KG.DATA, row = function (k, v) { return '<div class="rv"><span>' + k + '</span><b>' + esc(v) + '</b></div>'; }, sec = function (n, body) { return '<div class="rvs"><div class="rvh">' + n + '</div>' + body + '</div>'; };
    var preps = D.preps.filter(function (p) { return rc.prep[p.id]; }).map(function (p) { return p.name; });
    var seas = Object.keys(D.seasonings).filter(function (k) { return rc.season[k]; }).map(function (k) { return D.seasonings[k].name + ' ' + rc.season[k]; });
    var meat = D.meats[rc.meat], sized = formOf() === 'free';
    var h = '<details class="panel review"><summary>今回の工程をふり返る</summary><div class="rvg">';
    h += sec('1. 肉', row('肉', meat.name) + (sized ? row('切る大きさ', D.sizes[rc.size].name) : '') + row('下処理', preps.length ? preps.join('・') : 'なし'));
    h += sec('2. 下味', row('調味料', seas.length ? seas.join('・') : 'なし') + row('もみ込み', D.massages[rc.massage]) + row('漬け込み', D.marinates[rc.marinate].name) + row('漬け汁', rc.drain ? '切る' : '切らない'));
    h += sec('3. 衣', row('粉', D.powders[rc.powder].name) + row('衣の量', D.coatAmts[rc.coatAmt].name) + row('付け方', D.coatMethods.filter(function (m) { return m.id === rc.coatMethod; })[0].name) +
      row('溶き卵', rc.egg ? 'あり' : 'なし') + row('粉をはたく', rc.shake ? 'はたく' : 'はたかない'));
    h += sec('4. 油', row('油', D.oils[rc.oil].name) + row('油温', D.temps[rc.temp] + '℃') + row('一度に揚げる量', D.counts[rc.count].name));
    h += sec('5. 揚げ', row('一度目', mmss(rc.fry1)) + row('休ませる時間', D.rests[rc.rest].name) + row('二度揚げ', rc.refry ? 'する（' + mmss(rc.fry2) + '）' : 'しない'));
    h += sec('6. 仕上げ', row('油切り', D.drains[rc.drainTime].name) + row('仕上げ', D.finishes[rc.finish].name) + row('付け合わせ', D.garnishes[rc.garnish].name));
    return h + '</div></details>';
  }

  function karteHTML(R) {
    var K = R.karte, h = '<h4 class="jh">評価</h4><div class="karte">';
    var col = KR.colorFor(R.F.color).map(Math.round).join(',');
    KG.KARTE.forEach(function (g) {
      var rows = g.rows.filter(function (r) { return !KG.KARTE_OPTIONAL[r[0]] || K[r[0]]; });
      if (!rows.length) return;
      h += '<div class="kg">' + g.g + '</div>';
      rows.forEach(function (r) {
        var lv = K[r[0]], dots = '';
        for (var i = 1; i <= 5; i++) dots += '<i' + (i <= lv ? (r[0] === 'color' ? ' style="background:rgb(' + col + ')"' : ' class="l' + lv + '"') : '') + '></i>';
        h += '<div class="kr"><span>' + r[1] + '</span><span class="kd">' + dots + '</span></div>';
      });
    });
    return h + '</div>';
  }



  function criteriaHTML(id) {
    return '<ul class="crit">' + KG.awardItems(id).map(function (it) { return '<li>' + esc(it.t) + '</li>'; }).join('') + '</ul>';
  }

  // ---- 図鑑 ----
  function encHTML() {
    var aw = S.save.awards, won = KG.AWARDS.filter(function (a) { return aw[a.id]; }).length, st = S.save.statistics;
    var h = '<div class="panel"><div class="enc-head"><h2>部門</h2><span class="note">受賞 ' + won + ' / ' + KG.AWARDS.length + '</span></div>' +
      '<div class="progress"><i style="width:' + (won / KG.AWARDS.length * 100) + '%"></i></div>' +
      '<div class="stats"><div><b>' + st.plays + '</b><span>調理回数</span></div><div><b>' + st.unawardedSuccesses + '</b><span>無冠</span></div><div><b>' + st.awardsReceived + '</b><span>金賞</span></div><div><b>' + st.unservableResults + '</b><span>提供不能</span></div></div></div>';
    var filters = [{ v: 'all', n: 'すべて' }].concat(Object.keys(KG.GROUPS).map(function (g) { return { v: g, n: KG.GROUPS[g] }; }));
    // メダルの棚：取った部門は金のメダル。選んだ部門の基準を上の札に出す
    var list = KG.AWARDS.filter(function (a) { return S.encFilter === 'all' || a.group === S.encFilter; });
    if (!list.some(function (a) { return a.id === S.encSel; })) S.encSel = (list.filter(function (a) { return aw[a.id]; })[0] || list[0]).id;
    var sel = KG.byId(S.encSel), sw = aw[sel.id];
    h += '<div class="panel">' + seg('encf', filters, S.encFilter) + '</div>';
    h += '<div class="panel mdetail' + (sw ? ' won' : '') + '"><div class="nm">' + esc(sel.name) + '</div><div class="tx">' + (sw ? criteriaHTML(sel.id) : 'まだ金賞を取っていない。基準は金賞を取ると分かる。') + '</div></div>';
    h += '<div class="shelf">' + list.map(function (a) {
      return '<button class="medal' + (aw[a.id] ? ' won' : '') + (a.id === S.encSel ? ' on' : '') + '" data-act="encSel" data-v="' + a.id + '"><i class="md"></i><span>' + esc(a.name) + '</span></button>';
    }).join('') + '</div>';
    return h;
  }

  function tipsHTML() {
    return KG.TIPS.map(function (s) {
      return '<div class="panel"><h2>' + s.h + '</h2><ul class="desc">' + s.items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
  }

  // ---- 設定 ----
  function setHTML() {
    var st = S.save.settings;
    var h = '<div class="panel"><h2>設定</h2><div style="margin-bottom:8px"><div>演出</div><div class="note">泡・湯気・紙吹雪の粒と、画面の動き</div></div>' +
      seg('setfx', [{ n: 'ふつう', v: 0 }, { n: '減らす', v: 1 }], st.reducedEffects ? 1 : 0) +
      '<div class="toggle" style="margin-top:12px"><div><div>記録の消去</div><div class="note">部門と統計をすべて消します</div></div><button class="small-btn" data-act="reset">消去</button></div></div>';
    h += '<p class="disclaimer">本作はフィクションであり、実在の団体・大会とは関係ありません。</p>';
    return h;
  }



  // ---- 全体描画 ----
  function render() {
    document.body.classList.toggle('reduced', !!S.save.settings.reducedEffects);
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.view === S.view); });
    $steps.style.display = S.view === 'cook' ? '' : 'none';
    // 調理中（肉〜完成）は、部門・コツ・設定を ≡ にしまう
    document.getElementById('tabs').classList.toggle('cooking', S.view === 'cook' && S.step >= 1 && S.step <= 8);
    closeMenu();
    document.body.classList.toggle('at-title', S.view === 'cook' && S.step === 0);
    // タイトル画面では上部のロゴを出さない（画面中央に大きく出すため）
    var hl = document.querySelector('.hlogo'); if (hl) hl.style.visibility = S.view === 'cook' && S.step === 0 ? 'hidden' : '';
    setTimeout(setHdr, 0);
    if (S.view === 'cook') {
      // 開始画面では工程を出さない。工程は「肉」から1番
      $steps.style.display = S.step === 0 ? 'none' : '';
      // 工程は伝票の欄のように、8つを1行に収める（スクロールしない）
      var vis = [1, 2, 3, 4, 5, 7, 8, 9];
      $steps.innerHTML = vis.map(function (i) { return '<span class="step' + (i === S.step ? ' cur' : i < S.step ? ' done' : '') + '">' + STEP_NAMES[i] + '</span>'; }).join('');
      var rt = document.getElementById('roomt'); if (rt) rt.textContent = S.step >= 1 && S.step <= 8 ? '室温 ' + S.cond.room + '℃' : '';
      if (!document.getElementById('stage')) {
        $main.innerHTML = stageHTML() + '<div id="panel"></div>';
        scene = new KR.Scene(document.getElementById('cv'));
      }
      scene.reduced = S.save.settings.reducedEffects;
      document.getElementById('stagewrap').classList.toggle('nostick', S.step >= 8);
      document.getElementById('stagewrap').style.display = S.step === 0 ? 'none' : '';
      document.getElementById('panel').innerHTML = panelHTML();
      renderNav();
    } else {
      if (scene && scene.ro) scene.ro.disconnect();
      $main.innerHTML = S.view === 'enc' ? encHTML() : S.view === 'tips' ? tipsHTML() : setHTML();
      scene = null;
      $nav.innerHTML = '<button class="primary" data-act="tocook">調理に戻る</button>';
    }
  }

  function renderNav() {
    var s = S.step, back = '<button data-act="back"' + (s === 0 || s >= 5 ? ' disabled' : '') + '>戻る</button>';
    var nextLabel = s === 0 ? '調理を始める' : s === 7 ? '完成！' : s === 8 ? '提供する' : '次へ';
    var canNext = true;
    if (s === 5) canNext = S.fry.phase >= 2;
    if (s === 6) canNext = !S.rc.refry || S.fry.phase === 4;
    var f = S.fry;
    if (s === 0) { $nav.innerHTML = '<button class="primary" data-act="next">調理を始める</button>'; return; }
    if (s === 5 && f.phase === 0) { $nav.innerHTML = '<button class="primary" data-act="drop"' + (S.rc.refry === null ? ' disabled' : '') + '>油に入れる</button>'; return; }
    if (s === 5 && f.phase === 2) { $nav.innerHTML = ''; return; }
    if (s === 5 && f.phase === 1) { $nav.innerHTML = '<button class="primary pull" data-act="pull1">引き上げる</button>'; return; }
    if (s === 5 && f.phase === 3) { $nav.innerHTML = '<button class="primary pull" data-act="pull2">引き上げる</button>'; return; }
    if (s === 8) { $nav.innerHTML = '<button data-act="back">仕上げに戻る</button><button class="primary" data-act="judge">提供する</button>'; return; }
    if (s === 9) { $nav.innerHTML = '<button data-act="totitle">タイトルに戻る</button><button class="primary" data-act="again">もう一度作る</button>'; return; }
    $nav.innerHTML = back + '<button class="primary" data-act="next"' + (canNext ? '' : ' disabled') + '>' + nextLabel + '</button>';
  }

  // ---- 操作 ----
  function goStep(n) {
    var dir = n < S.step ? 'slide-b' : 'slide-f';
    S.step = n;
    if (n === 9) judgeNow();
    render();
    slideIn(document.getElementById('panel'), dir);
    window.scrollTo(0, 0);
  }
  // 中身だけを滑り込ませる（下の帯や上の帯は動かさない）
  function slideIn(el, dir) {
    if (!el || S.save.settings.reducedEffects) return;
    el.classList.remove('slide-f', 'slide-b'); void el.offsetWidth; el.classList.add(dir);
  }
  // ≡ のメニュー：部門・コツ・設定の札を出す
  var $menuBtn = document.getElementById('menuBtn'), menuEl = null;
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; $menuBtn.setAttribute('aria-expanded', 'false'); } }
  $menuBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (menuEl) { closeMenu(); return; }
    menuEl = document.createElement('div'); menuEl.className = 'menupop';
    menuEl.innerHTML = [['enc', '部門'], ['tips', 'コツ'], ['set', '設定']].map(function (x) { return '<button class="tab" data-menu="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    menuEl.addEventListener('click', function (ev) { var b = ev.target.closest('[data-menu]'); if (!b) return; S.view = b.dataset.menu; render(); slideIn($main, 'slide-f'); window.scrollTo(0, 0); });
    document.querySelector('header').appendChild(menuEl); $menuBtn.setAttribute('aria-expanded', 'true');
  });
  document.addEventListener('click', function (e) { if (menuEl && !menuEl.contains(e.target)) closeMenu(); });

  // ---- 料理人の一言 ----
  var CHEF_STEP = { 1: 'meat', 2: 'season', 3: 'coat', 4: 'oil', 5: 'fry' };
  // 揚げる前の工程は、ふつうに揚げた場合の予測で特徴を見る（火の通り・揚げ色などはルール側で参照しない）
  function chefCtx(n, ev) {
    var rc = S.rc, F;
    if (n === 7 || ev) F = KG.compute(rc, S.cond);
    else { var t = Object.assign({}, rc, { prep: rc.prep, season: rc.season, refry: false, fry2: 0, finish: 'none', garnish: 'none' }); t.fry1 = KG.fryParams(t, S.cond).T1; F = KG.compute(t, S.cond); }
    return { F: F, rc: JSON.parse(JSON.stringify(rc)), m: S.cond.meats[rc.meat], env: KG.envOf(rc, S.cond), ev: ev || {} };
  }
  var chefTimer = null, chefPrev = null, hideTimer = null;
  function chefLater(n, prevX, delay) {
    if (chefTimer) clearTimeout(chefTimer); else chefPrev = prevX;
    chefTimer = setTimeout(function () {
      chefTimer = null;
      if (S.step !== n || S.view !== 'cook') return;
      var line = KG.chefPick(S.chef, CHEF_STEP[n], chefCtx(n), chefPrev);
      chefPrev = null;
      if (line) showChef(line);
    }, delay);
  }
  function chefEvent(evName, info) {
    var x = chefCtx(5, Object.assign({ name: evName }, info || {}));
    var line = KG.chefPick(S.chef, 'fry', x, null, evName, performance.now());
    if (line) { line.ref = evName === 'rest' ? '一度目を引き上げた' : '二度揚げを引き上げた'; showChef(line); }
  }
  function showChef(line) {
    var el = document.getElementById('chef'); if (!el) return;
    document.getElementById('cface').innerHTML = chefSVG(line.face);
    var bub = document.getElementById('cbub'); bub.innerHTML = '<span class="cref"><b class="cname">' + CHEF_NAME + '</b>' + (line.ref ? '<span class="cwhat">' + esc(line.ref) + '</span>' : '') + '</span>' + esc(line.text);
    el.classList.add('show');
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(hideChef, 3000);
  }
  // 一言が「どの選択について」かを示す短い見出し
  function chefRef(act, v) {
    var rc = S.rc;
    switch (act) {
      case 'meat': return D.meats[v].name;
      case 'size': return '大きさ：' + D.sizes[rc.size].name;
      case 'prep': return D.preps.find(function (p) { return p.id === v; }).name + (rc.prep[v] ? '' : '（やめた）');
      case 'sup': return D.seasonings[v].name + ' ＋';
      case 'sdn': return D.seasonings[v].name + ' −';
      case 'massage': return 'もみ込み：' + D.massages[rc.massage];
      case 'marinate': return '漬け込み：' + D.marinates[rc.marinate].name;
      case 'drain': return rc.drain ? '漬け汁を切る' : '漬け汁を切らない';
      case 'powder': return D.powders[v].name;
      case 'coatAmt': return '衣の量：' + D.coatAmts[rc.coatAmt].name;
      case 'coatMethod': return D.coatMethods.find(function (c) { return c.id === v; }).name;
      case 'egg': return rc.egg ? '溶き卵' : '溶き卵（やめた）';
      case 'shake': return rc.shake ? '粉をはたく' : '粉をはたかない';
      case 'oil': return D.oils[v].name;
      case 'temp': return '油温：' + D.temps[rc.temp] + '℃';
      case 'count': return '揚げる量：' + D.counts[rc.count].name;
      case 'rest': return '休ませ：' + D.rests[rc.rest].name;
      case 'refry': return '二度揚げ：' + (rc.refry ? 'する' : 'しない');
    }
    return '';
  }
  function hideChef() { var el = document.getElementById('chef'); if (el) el.classList.remove('show'); }

  // 料理人の顔（表情ごとの画像）
  var FACES = { attentive: 1, relieved: 1, nervous: 1, shocked: 1, defeated: 1, deadpan: 1, confused: 1, annoyed: 1, scheming: 1 };
  function chefSVG(face) {
    if (!FACES[face]) face = 'attentive';
    return '<img src="assets/chef/' + face + '.png" alt="" draggable="false">';
  }
  // 画像を先に読み込んでおく（表示時のちらつき防止）
  Object.keys(FACES).forEach(function (f) { var im = new Image(); im.src = 'assets/chef/' + f + '.png'; });

  function judgeNow() {
    var j = KG.judge(S.rc, S.cond);
    var st = S.save.statistics; st.plays++;
    j.newAward = false;
    if (j.outcome === 'gold') { st.awardsReceived++; if (!S.save.awards[j.category]) { S.save.awards[j.category] = true; j.newAward = true; } }
    else if (j.outcome === 'mukan') st.unawardedSuccesses++;
    else st.unservableResults++;
    persist();
    j.karte = karteLevels(j.F);
    j.turning = KG.findTurningPoint(S.rc, S.cond, j);
    if (j.outcome === 'unservable') j.fail = KG.failInfo(S.rc, S.cond, j);
    else j.explain = KG.explain(S.rc, S.cond, j, j.turning);
    var cr = KG.CHEF_RESULT[j.outcome], pick = cr[Math.floor(Math.random() * cr.length)];
    j.chefLine = { face: pick[1], text: pick[0] };
    hideChef();
    S.result = j;
    var look = lookFrom(j.F);
    rebuildPieces(look);
    plateKey++;
    if (j.outcome === 'gold') confetti();
  }

  // 生の肉の見た目（工程ごとに、選んだ下処理・下味・衣が反映される）
  var rawCache = { key: '', look: null };
  function rawLook(st) {
    var rc = S.rc, m = D.meats[rc.meat], key = st + JSON.stringify(rc);
    if (rawCache.key === key) return rawCache.look;
    var L = { raw: true, tone: KR.meatTone(rc.meat), skin: m.skin && !rc.prep.skin, fat: !rc.prep.sinew, holes: rc.prep.pierce, wet: !rc.prep.pat, flat: rc.prep.pound };
    if (st >= 2) {
      var sv = rc.season, cols = [[sv.soy, [95, 48, 22]], [sv.miso, [165, 105, 50]], [sv.curry, [220, 160, 30]], [sv.mirin, [190, 130, 60]], [sv.sesame, [190, 130, 40]], [sv.chili, [200, 60, 30]]];
      var tw = 0, c = [0, 0, 0];
      cols.forEach(function (x) { if (x[0]) { tw += x[0]; for (var i = 0; i < 3; i++) c[i] += x[1][i] * x[0]; } });
      var bits = [];
      if (sv.garlic) bits.push({ c: 'rgba(248,242,222,.95)', n: sv.garlic * 4, r: 0.035 });
      if (sv.ginger) bits.push({ c: 'rgba(230,192,96,.95)', n: sv.ginger * 4, r: 0.035 });
      if (sv.pepper) bits.push({ c: 'rgba(30,30,30,.9)', n: sv.pepper * 6, r: 0.016 });
      if (sv.chili) bits.push({ c: 'rgba(196,40,28,.9)', n: sv.chili * 4, r: 0.025 });
      if (sv.citrus) bits.push({ c: 'rgba(240,206,60,.9)', n: sv.citrus * 3, r: 0.022 });
      var total = 0; for (var k in sv) total += sv[k];
      if (total) L.marin = { c: tw ? c.map(function (v) { return v / tw; }) : [240, 230, 215], a: Math.min(0.6, tw * 0.06 + total * 0.01), bits: bits, key: JSON.stringify(sv) };
    }
    if (st >= 3) {
      var F = KG.compute(Object.assign({}, rc, { fry1: 0, fry2: 0 }), S.cond);
      L.coat = { c: KR.powderColor(rc.powder), thick: F.thick, wet: rc.egg || rc.coatMethod === 'mix' || !rc.drain, specks: rc.powder === 'karaageko', loose: !rc.shake };
      L.coat.key = [rc.powder, Math.round(F.thick / 4), L.coat.wet, L.coat.loose, rc.coatMethod].join(',');
    }
    rawCache = { key: key, look: L };
    return L;
  }

  function lookFrom(F) {
    return { color: F.color, burnt: F.burnt, crisp: F.crisp, crunch: F.crunch, oily: F.oily, powder: F.powder, gloss: F.gloss, adhesion: F.adhesion, spice: F.spice, spicy: F.spicy, thick: F.thick };
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    var act = b.dataset.act, v = b.dataset.v, rc = S.rc;
    // 料理人の一言：選んだその場で、操作の前後を比べて反応する（出るとは限らない）
    var chefStep = S.view === 'cook' && CHEF_STEP[S.step] && !(S.step === 5 && S.fry.phase > 0) ? S.step : 0;
    var chefP = chefStep ? chefCtx(chefStep) : null;
    switch (act) {
      case 'meat': rc.meat = v; if (!D.meats[v].skin) rc.prep.skin = false; rebuildPieces(); break;
      case 'size': rc.size = +v; break;
      case 'prep': rc.prep[v] = !rc.prep[v]; break;
      case 'sup': rc.season[v] = Math.min(D.seasonMax, rc.season[v] + 1); break;
      case 'sdn': rc.season[v] = Math.max(0, rc.season[v] - 1); break;
      case 'massage': rc.massage = +v; break;
      case 'marinate': rc.marinate = +v; break;
      case 'drain': rc.drain = +v === 1; break;
      case 'powder': rc.powder = v; break;
      case 'coatAmt': rc.coatAmt = +v; rebuildPieces(); break;
      case 'coatMethod': rc.coatMethod = v; break;
      case 'egg': rc.egg = !rc.egg; break;
      case 'shake': rc.shake = !rc.shake; break;
      case 'oil': rc.oil = v; break;
      case 'temp': rc.temp = +v; break;
      case 'count': rc.count = +v; rebuildPieces(); break;
      case 'drop': S.fry.phase = 1; S.fry.sec = 0; S.fp = KG.fryParams(rc, S.cond); break;
      case 'pull1': pull1(false); break;
      case 'rest': rc.rest = +v; break;
      case 'refry': rc.refry = +v === 1; break;
      case 'drop2': S.fry.phase = 3; S.fry.sec2 = 0; break;
      case 'pull2': pull2(); break;
      case 'drainTime': rc.drainTime = +v; break;
      case 'finish': rc.finish = v; plateKey++; break;
      case 'garnish': rc.garnish = v; plateKey++; break;
      case 'next': goStep(S.step + 1); return;
      case 'judge': announce(); return;
      case 'back': goStep(Math.max(0, S.step - 1)); return;
      case 'again': newGame(); S.view = 'cook'; goStep(1); window.scrollTo(0, 0); return;
      case 'totitle': newGame(); S.view = 'cook'; render(); window.scrollTo(0, 0); return;
      case 'tocook': S.view = 'cook'; render(); slideIn($main, 'slide-b'); return;
      case 'encf': S.encFilter = v; break;
      case 'encTab': S.encTab = v; break;
      case 'encSel': S.encSel = v; break;
      case 'setfx': S.save.settings.reducedEffects = +v === 1; S.save.settings.reducedEffectsSet = true; persist(); break;
      case 'set': S.save.settings[v] = !S.save.settings[v]; if (v === 'reducedEffects') S.save.settings.reducedEffectsSet = true; persist(); break;
      case 'reset': confirmModal('部門と統計をすべて消去します。よろしいですか？', function () { var keep = S.save.settings; S.save = freshSave(); S.save.settings = keep; persist(); render(); }); return;
      default: return;
    }
    if (S.view === 'cook') { document.getElementById('panel').innerHTML = panelHTML(); renderNav(); }
    else render();
    if (chefStep) {
      var x = chefCtx(chefStep); x.act = act; x.v = v;
      var line = KG.chefPick(S.chef, CHEF_STEP[chefStep], x, chefP, null, performance.now());
      if (line) { line.ref = chefRef(act, v); showChef(line); }
    }
  });

  document.querySelectorAll('.tab[data-view]').forEach(function (b) {
    b.addEventListener('click', function () { var was = S.view; S.view = b.dataset.view; render(); if (was !== S.view) slideIn($main, 'slide-f'); window.scrollTo(0, 0); });
  });

  function pull1(auto) {
    S.rc.fry1 = S.fry.sec; S.fry.phase = 2;
    S.fry.c1 = S.fp.brown1 * S.fry.sec;
    // 引き上げたら、網の上で休ませる（休ませ時間に応じた長さの演出）。その後、二度揚げありなら190℃で二度目へ
    if (S.step !== 5) return;
    S.fry.restT = 0; S.fry.restDur = [0.9, 1.7, 2.5][S.rc.rest]; S.fry.cutDone = false;
    cutin('休ませる');
    renderNav();
  }
  function pull2(auto) {
    S.rc.fry2 = S.fry.sec2; S.fry.phase = 4;
    chefEvent('pull2');
    if (S.step === 5) goStep(7);
  }

  // 結果発表の演出：審査中 → 判定の印 → 結果画面
  function announce() {
    $nav.innerHTML = '';
    var j = KG.judge(S.rc, S.cond);
    var ov = document.createElement('div'); ov.className = 'announce';
    var stamp = j.outcome === 'gold' ? ['金賞', 'st-gold'] : j.outcome === 'mukan' ? ['無冠', 'st-mukan'] : ['提供不能', 'st-ng'];
    ov.innerHTML = '<div class="an-in"><div class="an-t">審査中</div><div class="an-dots"><i></i><i></i><i></i></div>' +
      '<div class="an-stamp ' + stamp[1] + '">' + stamp[0] + '</div></div>';
    document.body.appendChild(ov);
    var fast = S.save.settings.reducedEffects;
    setTimeout(function () { ov.classList.add('reveal'); }, fast ? 900 : 1900);
    setTimeout(function () { goStep(9); }, fast ? 1700 : 3100);
    setTimeout(function () { ov.classList.add('out'); setTimeout(function () { ov.remove(); }, 400); }, fast ? 1800 : 3200);
  }

  // 工程の切り替わりを知らせる短いカットイン（絵の上に重ねる帯）
  function cutin(text) {
    var st = document.getElementById('stage'); if (!st) return;
    var el = document.createElement('div'); el.className = 'cutin'; el.innerHTML = '<span>' + esc(text) + '</span>';
    st.appendChild(el); setTimeout(function () { el.remove(); }, 1100);
  }

  function confirmModal(msg, ok) {
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="box"><div>' + esc(msg) + '</div><div class="row"><button class="small-btn" data-x="no">やめる</button><button class="small-btn danger" data-x="ok">消去する</button></div></div>';
    m.addEventListener('click', function (e) { var x = e.target.dataset.x; if (x === 'ok') ok(); if (x || e.target === m) m.remove(); });
    document.body.appendChild(m);
  }

  // ---- 紙吹雪 ----
  var fx = document.getElementById('fx'), fxc = fx.getContext('2d'), conf = [];
  function confetti() {
    var r = fx.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    fx.width = r.width * dpr; fx.height = r.height * dpr; fxc.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = S.save.settings.reducedEffects ? 30 : 140, cols = ['#e8b923', '#f4d35e', '#ffffff', '#d9822b', '#c9970f'];
    for (var i = 0; i < n; i++) conf.push({ x: Math.random() * r.width, y: -20 - Math.random() * r.height * 0.5, vx: (Math.random() - 0.5) * 60, vy: 80 + Math.random() * 120, a: Math.random() * 6, va: (Math.random() - 0.5) * 8, s: 5 + Math.random() * 6, c: cols[i % cols.length], t: 0 });
  }
  function drawFx(dt) {
    if (!conf.length) return;
    var w = fx.clientWidth, h = fx.clientHeight;
    fxc.clearRect(0, 0, w, h);
    for (var i = conf.length - 1; i >= 0; i--) {
      var p = conf[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.y > h + 20 || p.t > 6) { conf.splice(i, 1); continue; }
      fxc.save(); fxc.translate(p.x, p.y); fxc.rotate(p.a); fxc.fillStyle = p.c; fxc.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); fxc.restore();
    }
    if (!conf.length) fxc.clearRect(0, 0, w, h);
  }


  // ---- 揚げ工程のゲージ（経過・揚げ色・泡と音・浮き） ----
  function drawGauges(g) {
    var cv = document.getElementById('gcv'); if (!cv) return;
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var w = r.width, h = r.height, cw = w / 4, t = performance.now() / 1000;
    c.fillStyle = '#2b211a'; c.fillRect(0, 0, w, h);
    c.font = '11px "Zen Maru Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    for (var i = 1; i < 4; i++) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(i * cw, 8, 1, h - 16); }
    var gh = h - 12, cy = 6 + gh / 2;
    // 1) ストップウォッチ：1周＝1分
    var R0 = Math.min(cw * 0.36, gh * 0.46), cx = cw / 2, sec = g.cookSec;
    c.fillStyle = '#f4ead8'; c.beginPath(); c.arc(cx, cy, R0, 0, 6.283); c.fill();
    var frac = (sec % 60) / 60;
    c.fillStyle = 'rgba(197,111,34,.45)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R0 - 2, -Math.PI / 2, -Math.PI / 2 + frac * 6.283); c.closePath(); c.fill();
    c.strokeStyle = '#3b2a1a'; c.lineWidth = 1;
    for (i = 0; i < 12; i++) { var a = i / 12 * 6.283; c.beginPath(); c.moveTo(cx + Math.sin(a) * (R0 - 4), cy - Math.cos(a) * (R0 - 4)); c.lineTo(cx + Math.sin(a) * (R0 - (i % 3 ? 6 : 9)), cy - Math.cos(a) * (R0 - (i % 3 ? 6 : 9))); c.stroke(); }
    var ha = frac * 6.283; c.strokeStyle = '#b0412e'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(ha) * (R0 - 5), cy - Math.cos(ha) * (R0 - 5)); c.stroke();
    var mins = Math.floor(sec / 60);
    for (i = 0; i < Math.min(mins, 6); i++) { c.fillStyle = '#c56f22'; c.beginPath(); c.arc(cx - R0 - 6, cy - R0 + 6 + i * 8, 3, 0, 6.283); c.fill(); }
    // 2) 揚げ色：今の衣の色と、白→焦げの帯
    var x0 = cw + 10, bw = cw - 20, by = cy + 10;
    var grd = c.createLinearGradient(x0, 0, x0 + bw, 0);
    for (i = 0; i <= 10; i++) { var col = KR.colorFor(i * 11); grd.addColorStop(i / 10, 'rgb(' + col.map(Math.round).join(',') + ')'); }
    c.fillStyle = grd; c.fillRect(x0, by, bw, 10);
    var mx = x0 + bw * Math.max(0, Math.min(1, g.color / 110));
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(mx, by - 1); c.lineTo(mx - 5, by - 8); c.lineTo(mx + 5, by - 8); c.closePath(); c.fill();
    var cc = g.raw ? [244, 238, 226] : KR.colorFor(g.color);
    c.fillStyle = 'rgb(' + cc.map(Math.round).join(',') + ')'; c.beginPath(); c.arc(cw + cw / 2, cy - 12, Math.min(14, gh * 0.24), 0, 6.283); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.stroke();
    // 3) 泡と音：泡の大きさ・数と、音の波形（泡が減るほど高く細かい音）
    var x2 = cw * 2 + 8, w2 = cw - 16, b = g.bubbles;
    var amp = 3 + b * gh * 0.2, freq = 2 + (1 - b) * 7, ph = g.active ? t * (6 + (1 - b) * 10) : 0;
    c.strokeStyle = g.active ? '#ffd88a' : 'rgba(255,216,138,.4)'; c.lineWidth = 1.6; c.beginPath();
    for (i = 0; i <= 40; i++) {
      var xx = x2 + w2 * i / 40, jit = g.active ? (Math.sin(i * 12.9898 + t * 40) * 0.5 * b) : 0;
      var yy = cy + 8 + Math.sin(i / 40 * freq * 6.283 + ph) * amp * (g.active ? 1 : 0.15) + jit * amp;
      if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy);
    }
    c.stroke();
    var nb = g.active ? Math.round(1 + b * 6) : 0;
    for (i = 0; i < nb; i++) {
      var bx = x2 + 6 + ((i * 37 + Math.floor(t * 3) * 13) % Math.max(10, w2 - 12)), byy = 6 + ((i * 23 + t * 30 * (0.6 + b)) % (gh * 0.45));
      c.strokeStyle = 'rgba(255,250,230,.8)'; c.beginPath(); c.arc(bx, gh * 0.5 - byy + 6, 1.5 + b * 4, 0, 6.283); c.stroke();
    }
    // 4) 浮き：鍋の断面。肉の位置が沈む→浮く
    var x3 = cw * 3 + 10, w3 = cw - 20, top = 8, bot = 6 + gh - 2, surf = top + 10;
    c.fillStyle = '#6d6d70'; c.fillRect(x3 - 2, top, w3 + 4, bot - top + 2);
    c.fillStyle = '#c98a30'; c.fillRect(x3, surf, w3, bot - surf);
    c.strokeStyle = 'rgba(255,240,190,.6)'; c.beginPath();
    for (i = 0; i <= 20; i++) { var sx = x3 + w3 * i / 20, sy = surf + Math.sin(i * 0.9 + t * 3) * (g.active ? 1.2 : 0.3); if (i) c.lineTo(sx, sy); else c.moveTo(sx, sy); }
    c.stroke();
    var fl = g.floatK, pr = Math.min(9, w3 * 0.16);
    var py = (bot - pr - 2) + ((surf + pr * 0.35) - (bot - pr - 2)) * fl + (g.active && fl > 0.95 ? Math.sin(t * 3) * 1.5 : 0);
    if (g.inPot) {
      var pc2 = g.raw ? [244, 238, 226] : KR.colorFor(g.color);
      c.fillStyle = 'rgb(' + pc2.map(Math.round).join(',') + ')';
      c.beginPath(); c.ellipse(x3 + w3 / 2, py, pr * 1.25, pr, 0, 0, 6.283); c.fill();
    }
  }

  // ---- メインループ ----
  var last = performance.now(), lastPrev = 0;
  function frame(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    drawFx(dt);
    if (S.view === 'cook' && scene && !document.hidden) {
      try { tick(dt, now); } catch (e) { console.error(e); }
    }
    requestAnimationFrame(frame);
  }

  function hud(l, r) {
    var a = document.getElementById('hudL'), b = document.getElementById('hudR');
    if (a) { a.textContent = l || ''; a.style.display = l ? '' : 'none'; }
    if (b) { b.textContent = r || ''; b.style.display = r ? '' : 'none'; }
  }

  function tick(dt, now) {
    var rc = S.rc, st = S.step, f = S.fry, scale = 0.085 * sizeF();
    var gE = document.getElementById('gauges'); if (gE && (st <= 4 || st >= 7)) gE.classList.remove('show');
    if (st <= 4) {
      var L = rawLook(st);
      var sig = [rc.meat, rc.size, JSON.stringify(rc.prep), st >= 2 ? JSON.stringify(rc.season) + rc.massage + rc.marinate + rc.drain : '',
        st >= 3 ? rc.powder + rc.coatAmt + rc.coatMethod + rc.egg + rc.shake : '', st >= 4 ? rc.oil + rc.temp + rc.count : ''].join('/');
      scene.drawStep(st, { rc: rc, cond: S.cond, pieces: pieces, rawLook: L, marin: L.marin, sig: sig, oilShimmer: st === 4 }, dt);
      hud('', '');
      return;
    }
    if (st <= 6) {
      var fp = S.fp || KG.fryParams(rc, S.cond);
      var frying = f.phase === 1 || f.phase === 3, s, oilT, color = 0, inPot = true, rackLook = null;
      if (f.phase === 1) {
        f.sec += dt;
        s = KG.fryState(fp, f.sec, 1);
        var drop = fp.tempDrop * (f.sec < 0.6 ? f.sec / 0.6 : Math.exp(-(f.sec - 0.6) / 5));
        oilT = fp.temp - drop; color = s.color;
        if (f.sec > fp.T1 * 2.6) pull1(true);
      } else if (f.phase === 3) {
        f.sec2 += dt;
        s = KG.fryState(fp, f.sec2, 2, f.c1);
        oilT = 190 - 8 * Math.exp(-f.sec2 / 2); color = s.color;
        if (f.sec2 > 7) pull2(true);
      } else {
        s = { bubbles: 0, float: false };
        oilT = D.temps[rc.temp];
        inPot = false;
        color = f.phase >= 4 ? f.c1 + fp.brown2 * f.sec2 : f.phase >= 2 ? f.c1 : 0;
        if (f.phase === 2) { // 休ませ中
          f.restT += dt;
          var rk = Math.min(1, f.restT / f.restDur);
          if (rc.refry) oilT = D.temps[rc.temp] + (190 - D.temps[rc.temp]) * rk;
          if (rk >= 1 && !f.cutDone) {
            f.cutDone = true;
            chefEvent('rest');
            if (rc.refry) { cutin('二度揚げ'); setTimeout(function () { if (S.step === 5 && S.fry.phase === 2) { S.fry.phase = 3; S.fry.sec2 = 0; renderNav(); } }, 750); }
            else setTimeout(function () { if (S.step === 5) goStep(7); }, 350);
          }
        }
      }
      // 揚げ中の見た目（焦げ・衣の質感も含め、内部計算から取る）
      if (!S.preview || now - S.preview.t > 150) {
        var tmp = Object.assign({}, rc, { prep: rc.prep, season: rc.season });
        tmp.fry1 = f.phase === 1 ? f.sec : rc.fry1; tmp.fry2 = f.phase === 3 ? f.sec2 : rc.fry2; tmp.refry = f.phase >= 3;
        var F = KG.compute(tmp, S.cond); S.preview = { t: now, look: lookFrom(F) };
      }
      var lk = Object.assign({}, S.preview.look, { color: color, gloss: 0 });
      if (f.phase === 0) lk = rawLook(3);
      var rack = !inPot ? fryPieces : null;
      scene.drawFry({ pieces: inPot ? fryPieces : [], frying: frying, floating: s.float, bubbles: s.bubbles || 0, scale: scale * 0.8, look: lk, rack: rack, rackLook: lk, resting: f.phase === 2 ? Math.min(1, f.restT / f.restDur) : null, restMin: [0.25, 2, 4][rc.rest], oilTemp: oilT, oilColor: KR.oilColor(rc.oil, S.cond.oils[rc.oil].deg), heat: Math.max(0.3, (oilT - 150) / 40), smoke: frying ? Math.max(0, Math.min(1, (color - 80) / 30)) : 0 }, dt);
      var t = f.phase === 1 ? mmss(f.sec) : f.phase === 3 ? mmss(f.sec2) : '';
      hud('', '');
      // 浮き具合：中心の火の通りとともに沈んだ状態から浮いてくる
      var gs = S.gauge || (S.gauge = {});
      var showG = st === 5;
      var gEl = document.getElementById('gauges'); if (gEl) gEl.classList.toggle('show', showG);
      if (showG) {
        if (frying) {
          var dd = f.phase === 1 ? s.done : 1;
          gs.cookSec = (f.phase === 1 ? f.sec : f.sec2) * TIME_SCALE;
          gs.color = color; gs.bubbles = s.bubbles;
          gs.floatK = f.phase === 3 ? 1 : Math.max(0, Math.min(1, (dd - 0.45) / (fp.floatAt - 0.45)));
          gs.inPot = true; gs.raw = false;
        } else if (f.phase === 0 || (st === 6 && f.phase === 2)) {
          gs.cookSec = 0; gs.color = color; gs.bubbles = 0; gs.floatK = 0; gs.inPot = false; gs.raw = f.phase === 0;
        } else { gs.inPot = false; gs.bubbles = 0; }
        gs.active = frying;
        drawGauges(gs);
      }
      return;
    }
    // 仕上げ・結果：皿
    var F2 = st === 9 ? S.result.F : (S.preview7 && S.preview7.key === plateKey ? S.preview7.F : null);
    if (!F2) { F2 = KG.compute(rc, S.cond); S.preview7 = { key: plateKey, F: F2 }; if (st === 7) rebuildPieces(lookFrom(F2)); }
    scene.drawPlate({ key: plateKey + '-' + st, seed: S.seed, pieces: pieces.slice(0, 5), scale: 0.105 * Math.min(1.15, sizeF()), look: lookFrom(F2), garnish: rc.garnish, finish: rc.finish, steam: S.save.settings.reducedEffects ? 0.4 : 1 }, dt);
    hud('', '');
  }

  function setHdr() { var hd = document.querySelector('header'); if (hd) document.documentElement.style.setProperty('--hdr', hd.offsetHeight + 'px'); }
  window.addEventListener('resize', function () { setHdr(); if (scene) scene.resize(); });
  setTimeout(setHdr, 0);
  newGame();
  render();
  requestAnimationFrame(frame);
})();
