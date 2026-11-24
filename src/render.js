// ===== Canvas描画：からあげ生成と厨房 =====
var KR = { dpr: 1 };
(function () {
  var STOPS = [[0, [242, 228, 190]], [30, [238, 205, 140]], [48, [226, 168, 84]], [64, [196, 122, 48]], [80, [150, 82, 30]], [96, [92, 48, 20]], [120, [40, 22, 10]]];
  function lerpColor(v) {
    for (var i = 1; i < STOPS.length; i++) {
      if (v <= STOPS[i][0]) {
        var a = STOPS[i - 1], b = STOPS[i], t = (v - a[0]) / (b[0] - a[0]);
        return [0, 1, 2].map(function (k) { return a[1][k] + (b[1][k] - a[1][k]) * t; });
      }
    }
    return STOPS[STOPS.length - 1][1].slice();
  }
  function rgb(c, m, a) { m = m == null ? 1 : m; return 'rgba(' + Math.round(Math.min(255, c[0] * m)) + ',' + Math.round(Math.min(255, c[1] * m)) + ',' + Math.round(Math.min(255, c[2] * m)) + ',' + (a == null ? 1 : a) + ')'; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  KR.colorFor = lerpColor;
  var TAU = Math.PI * 2;

  // =========================================================
  // からあげ1個の形（シード固定）
  // =========================================================
  KR.makePiece = function (seed, form) {
    var r = KG.rng(seed);
    var asp = form === 'wing' ? 1.75 : form === 'drum' ? 1.35 : form === 'cart' ? 0.95 : 0.88 + r() * 0.32;
    var nz = [];
    for (var k = 2; k <= 11; k++) nz.push([k, (r() * 2 - 1) / Math.pow(k, 0.75), r() * TAU]);
    var ph3 = r() * TAU;
    var base = function (t) {
      if (form === 'wing') return 0.8 + 0.2 * Math.cos(2 * t);
      if (form === 'drum') return 0.8 + 0.2 * Math.cos(t) + 0.06 * Math.cos(2 * t);
      if (form === 'cart') return 1 + 0.17 * Math.cos(3 * t + ph3);
      return 1;
    };
    var noise = function (t) { var s = 0; for (var i = 0; i < nz.length; i++) s += nz[i][1] * Math.sin(nz[i][0] * t + nz[i][2]); return s; };
    var flakes = [], grains = [], specks = [], dots = [];
    for (var i = 0; i < 150; i++) {
      var a = r() * TAU, d = Math.sqrt(r()) * 0.86, vs = [];
      for (var j = 0; j < 6; j++) vs.push(0.65 + r() * 0.6);
      flakes.push({ a: a, d: d, s: r(), v: vs, rot: r() * TAU, tone: r() });
    }
    for (i = 0; i < 160; i++) grains.push([r() * TAU, Math.sqrt(r()) * 0.94, r()]);
    for (i = 0; i < 60; i++) specks.push([r() * TAU, Math.sqrt(r()) * 0.9, r(), r()]);
    for (i = 0; i < 70; i++) dots.push([r() * TAU, Math.sqrt(r()) * 0.9, r(), r()]);
    var fibers = [];
    for (i = 0; i < 14; i++) fibers.push([r() * 2 - 1, r() * 2 - 1, r() * 0.6 + 0.2, r()]);
    return { form: form, asp: asp, base: base, noise: noise, flakes: flakes, grains: grains, specks: specks, dots: dots, fibers: fibers,
      rot: (r() - 0.5) * 0.9, bend: form === 'wing' ? 0.22 : 0, cache: {}, seed: seed };
  };
  // 形の内側の点（極座標 → 実座標）
  function inner(pc, a, d, amp) {
    var R = pc.base(a) * (1 + amp * pc.noise(a)) * d;
    var x = Math.cos(a) * R * pc.asp, y = Math.sin(a) * R;
    if (pc.bend) y += pc.bend * ((x / pc.asp) * (x / pc.asp) - 0.4);
    return [x, y];
  }
  function buildPath(pc, amp, grow) {
    var p = new Path2D(), N = 72;
    for (var i = 0; i <= N; i++) {
      var q = inner(pc, i / N * TAU, 1 + (grow || 0), amp);
      if (i) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]);
    }
    p.closePath();
    return p;
  }
  function blob(g, x, y, rad, v, rot) {
    g.beginPath();
    for (var i = 0; i <= v.length; i++) {
      var k = i % v.length, a = rot + k / v.length * TAU, rr = rad * v[k];
      var px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i) g.lineTo(px, py); else g.moveTo(px, py);
    }
    g.closePath();
  }

  // look: 揚げ後 { color, burnt, crisp, crunch, oily, powder, gloss, adhesion, spice, spicy, thick }
  //       生   { raw:true, tone, skin, fat, holes, wet, flat, marin:{c,a,bits}, coat:{c,thick,wet,specks,loose} }
  function lookKey(L, s) {
    var q = function (v, n) { return v == null ? '' : Math.round(v / n); };
    if (L.raw) return ['r', s, L.tone, L.skin ? 1 : 0, L.fat ? 1 : 0, L.holes ? 1 : 0, L.wet ? 1 : 0, L.flat ? 1 : 0,
      L.marin ? L.marin.key : '', L.coat ? L.coat.key : '', L.noShadow ? 1 : 0].join('|');
    return ['c', s, q(L.color, 2), q(L.burnt, 4), q(L.crisp, 8), q(L.crunch, 8), q(L.oily, 8), q(L.powder, 8), q(L.gloss, 8), q(L.adhesion, 8),
      q((L.spice || 0) + (L.spicy || 0), 10), q(L.thick, 8), L.wet ? 1 : 0, L.noShadow ? 1 : 0, L.flat ? 1 : 0].join('|');
  }

  function renderSprite(pc, L, rpx) {
    var ext = pc.asp * 1.25 + (pc.form === 'drum' ? 0.75 : pc.form === 'wing' ? 0.3 : 0.25);
    var W = Math.ceil(2 * ext * rpx + 8), H = Math.ceil(2 * 1.55 * rpx + 8);
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    g.translate(W / 2, H / 2); g.scale(rpx, rpx);
    if (L.flat) g.scale(1.06, 0.86);
    var coated = !L.raw || L.coat;
    var amp = !coated ? 0.045 : L.raw ? 0.05 + L.coat.thick * 0.0007 : 0.06 + (L.thick || 30) * 0.0009 + (L.crunch || 30) * 0.0007;
    var path = buildPath(pc, amp);
    // 影
    if (!L.noShadow) {
      for (var i = 4; i >= 1; i--) { g.save(); g.translate(0.04 + i * 0.035, 0.07 + i * 0.045); g.scale(1 + i * 0.015, 1 + i * 0.015); g.fillStyle = 'rgba(30,15,5,' + (0.09 + 0.05 * (4 - i)) + ')'; g.fill(path); g.restore(); }
    }
    // 骨
    if (pc.form === 'drum' || pc.form === 'wing') drawBone(g, pc, L);
    if (L.raw) renderRaw(g, pc, L, path, amp); else renderCooked(g, pc, L, path, amp);
    return { cv: cv, W: W, H: H };
  }

  function drawBone(g, pc, L) {
    var drum = pc.form === 'drum', x0 = -pc.asp * 0.7, x1 = -pc.asp * (drum ? 1.55 : 1.15), y1 = drum ? 0.02 : -0.28;
    var bc = L.raw ? [238, 226, 210] : [236, 222, 196];
    g.save(); g.lineCap = 'round';
    g.strokeStyle = rgb(bc, 0.78); g.lineWidth = drum ? 0.26 : 0.15;
    g.beginPath(); g.moveTo(x0, 0.03); g.lineTo(x1, y1 + 0.03); g.stroke();
    g.strokeStyle = rgb(bc); g.lineWidth = drum ? 0.2 : 0.11;
    g.beginPath(); g.moveTo(x0, 0); g.lineTo(x1, y1); g.stroke();
    var kr = drum ? 0.17 : 0.1;
    g.fillStyle = rgb(bc, 0.85);
    g.beginPath(); g.arc(x1 - kr * 0.2, y1 - kr * 0.6, kr, 0, TAU); g.arc(x1 - kr * 0.2, y1 + kr * 0.6, kr, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x1 - kr * 0.5, y1 - kr * 0.9, kr * 0.35, 0, TAU); g.fill();
    g.restore();
  }

  function renderRaw(g, pc, L, path, amp) {
    var tone = L.tone || [232, 142, 136];
    var gr = g.createRadialGradient(-0.35, -0.4, 0.05, 0, 0, 1.3 * pc.asp);
    gr.addColorStop(0, rgb(tone, 1.12)); gr.addColorStop(0.65, rgb(tone)); gr.addColorStop(1, rgb(tone, 0.8));
    g.fillStyle = gr; g.fill(path);
    g.save(); g.clip(path);
    // 筋繊維
    g.strokeStyle = rgb(tone, 0.82, 0.35); g.lineWidth = 0.025;
    pc.fibers.forEach(function (f) { g.beginPath(); g.moveTo(f[0] * pc.asp - 0.5, f[1]); g.quadraticCurveTo(f[0] * pc.asp, f[1] - 0.2 * f[2], f[0] * pc.asp + 0.6, f[1] + 0.1); g.stroke(); });
    if (pc.form === 'cart') { g.fillStyle = 'rgba(250,246,240,.85)'; g.beginPath(); g.ellipse(0.05, 0.02, 0.38, 0.3, 0.4, 0, TAU); g.fill(); g.fillStyle = 'rgba(210,225,235,.4)'; g.beginPath(); g.ellipse(-0.02, -0.05, 0.2, 0.14, 0.4, 0, TAU); g.fill(); }
    // 脂の筋
    if (L.fat) {
      g.strokeStyle = 'rgba(255,248,236,.75)'; g.lineCap = 'round';
      for (var i = 0; i < 4; i++) { var f = pc.fibers[i]; g.lineWidth = 0.05 + f[3] * 0.05; g.beginPath(); g.moveTo(f[0] * pc.asp - 0.3, f[1] * 0.8); g.quadraticCurveTo(f[0] * pc.asp + 0.1, f[1] * 0.8 + 0.18, f[0] * pc.asp + 0.45, f[1] * 0.8 - 0.05); g.stroke(); }
    }
    // 皮
    if (L.skin) {
      var sg = g.createLinearGradient(0, -1, 0, 0.1);
      sg.addColorStop(0, 'rgba(246,226,200,.97)'); sg.addColorStop(1, 'rgba(240,214,186,.0)');
      g.fillStyle = sg; g.beginPath(); g.ellipse(-0.15, -0.55, pc.asp * 1.2, 0.75, -0.15, 0, TAU); g.fill();
      g.fillStyle = 'rgba(200,160,130,.45)';
      for (i = 0; i < 40; i++) { var p = inner(pc, pc.grains[i][0], pc.grains[i][1], amp); if (p[1] < -0.05) { g.beginPath(); g.arc(p[0], p[1], 0.018, 0, TAU); g.fill(); } }
    }
    // 穴
    if (L.holes) { g.fillStyle = 'rgba(120,40,40,.55)'; for (i = 0; i < 14; i++) { p = inner(pc, pc.dots[i][0], pc.dots[i][1], amp); g.beginPath(); g.arc(p[0], p[1], 0.03, 0, TAU); g.fill(); } }
    // 下味
    if (L.marin) {
      g.fillStyle = rgb(L.marin.c, 1, L.marin.a); g.fill(path);
      var bits = L.marin.bits || [];
      bits.forEach(function (b, bi) {
        for (var k = 0; k < b.n; k++) {
          var d = pc.dots[(k * 7 + bi * 13) % pc.dots.length], q = inner(pc, d[0], d[1], amp);
          g.fillStyle = b.c; g.beginPath(); g.arc(q[0], q[1], b.r * (0.6 + d[2] * 0.8), 0, TAU); g.fill();
        }
      });
    }
    // 濡れ
    g.fillStyle = 'rgba(255,255,255,' + (L.wet ? 0.5 : 0.14) + ')';
    g.beginPath(); g.ellipse(-0.3 * pc.asp, -0.45, 0.3 * pc.asp, 0.08, -0.25, 0, TAU); g.fill();
    if (L.wet) { g.beginPath(); g.ellipse(0.25 * pc.asp, -0.1, 0.12, 0.04, -0.3, 0, TAU); g.fill(); }
    g.restore();
    // 衣（生の粉）
    if (L.coat) {
      var C = L.coat, cp = buildPath(pc, amp, C.thick / 600);
      g.fillStyle = rgb(C.c, 1, C.wet ? 0.86 : 0.93); g.fill(cp);
      g.save(); g.clip(cp);
      var cg = g.createRadialGradient(-0.35, -0.4, 0.05, 0, 0, 1.2 * pc.asp);
      cg.addColorStop(0, 'rgba(255,255,255,.5)'); cg.addColorStop(0.6, 'rgba(255,255,255,0)'); cg.addColorStop(1, rgb(C.c, 0.72, 0.6));
      g.fillStyle = cg; g.fill(cp);
      var n = Math.round(30 + C.thick * 1.2);
      for (i = 0; i < Math.min(n, pc.flakes.length); i++) {
        var fl = pc.flakes[i], q2 = inner(pc, fl.a, fl.d, amp), rad = (0.025 + fl.s * 0.045) * (0.6 + C.thick / 90);
        blob(g, q2[0] + rad * 0.3, q2[1] + rad * 0.35, rad, fl.v, fl.rot); g.fillStyle = rgb(C.c, 0.8, 0.4); g.fill();
        blob(g, q2[0], q2[1], rad, fl.v, fl.rot); g.fillStyle = rgb(C.c, 1.04, 0.9); g.fill();
      }
      if (C.specks) { g.fillStyle = 'rgba(150,80,30,.6)'; for (i = 0; i < 30; i++) { q2 = inner(pc, pc.dots[i][0], pc.dots[i][1], amp); g.fillRect(q2[0], q2[1], 0.03, 0.03); } }
      if (C.wet) { g.fillStyle = 'rgba(255,240,180,.25)'; g.fill(cp); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-0.3 * pc.asp, -0.45, 0.25 * pc.asp, 0.06, -0.25, 0, TAU); g.fill(); }
      g.restore();
      if (C.loose) { // はたいていない粉
        g.fillStyle = rgb(C.c, 1, 0.8);
        for (i = 0; i < 18; i++) { var dd = pc.dots[i + 30], a2 = dd[0], rr = 1.05 + dd[2] * 0.25; g.beginPath(); g.arc(Math.cos(a2) * rr * pc.asp, Math.sin(a2) * rr, 0.03 + dd[3] * 0.05, 0, TAU); g.fill(); }
      }
    }
  }

  function renderCooked(g, pc, L, path, amp) {
    var base = lerpColor(L.color || 50);
    var gr = g.createRadialGradient(-0.4, -0.48, 0.05, 0.05, 0.05, 1.2 * pc.asp);
    gr.addColorStop(0, rgb(base, 1.25)); gr.addColorStop(0.5, rgb(base)); gr.addColorStop(0.85, rgb(base, 0.68)); gr.addColorStop(1, rgb(base, 0.5));
    g.fillStyle = gr; g.fill(path);
    g.save(); g.clip(path);
    // 衣が剥がれて肉が見える
    if (L.adhesion != null && L.adhesion < 50) {
      var k = (50 - L.adhesion) / 50, pa = pc.dots[5];
      var pp = inner(pc, pa[0], 0.45, amp);
      g.fillStyle = 'rgba(214,166,120,.96)'; g.beginPath(); g.ellipse(pp[0], pp[1], 0.18 + 0.25 * k, 0.12 + 0.17 * k, pa[0], 0, TAU); g.fill();
      g.strokeStyle = 'rgba(170,120,80,.6)'; g.lineWidth = 0.02;
      for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(pp[0] - 0.15, pp[1] - 0.06 + i * 0.05); g.lineTo(pp[0] + 0.15, pp[1] - 0.03 + i * 0.05); g.stroke(); }
    }
    // ふくらみ（衣の凹凸による立体感）
    var cr = (L.crunch || 30) / 100, th = (L.thick || 40) / 100;
    var nb = 7 + Math.round(th * 5);
    for (i = 0; i < nb; i++) {
      var fb = pc.flakes[100 + i], qb = inner(pc, fb.a, fb.d * 0.85, amp), br = 0.22 + fb.s * 0.2;
      var bg = g.createRadialGradient(qb[0] - br * 0.35, qb[1] - br * 0.4, br * 0.05, qb[0], qb[1], br);
      bg.addColorStop(0, rgb(base, 1.35, 0.95)); bg.addColorStop(0.5, rgb(base, 1.08, 0.6)); bg.addColorStop(0.85, rgb(base, 0.75, 0.25)); bg.addColorStop(1, rgb(base, 0.55, 0));
      g.fillStyle = bg; g.beginPath(); g.arc(qb[0], qb[1], br, 0, TAU); g.fill();
      g.strokeStyle = rgb(base, 0.4, 0.5); g.lineWidth = 0.035;
      g.beginPath(); g.arc(qb[0] + br * 0.15, qb[1] + br * 0.15, br * 0.95, 0.2, 1.9); g.stroke();
    }
    // 衣片（ザクザク＝大きく角ばる、厚い衣＝数が多い）
    var n = Math.min(100, Math.round(20 + cr * 55 + th * 30));
    for (i = 0; i < n; i++) {
      var f = pc.flakes[i], q = inner(pc, f.a, f.d, amp);
      var rad = (0.022 + f.s * 0.05) * (0.5 + cr * 1.1) * (0.8 + th * 0.4);
      var lit = 0.9 + (0.5 - q[1] * 0.4 - q[0] * 0.15 / pc.asp) * 0.25; // 左上ほど明るい
      blob(g, q[0] + rad * 0.35, q[1] + rad * 0.45, rad * 1.1, f.v, f.rot); g.fillStyle = rgb(base, 0.5, 0.6); g.fill();
      blob(g, q[0], q[1], rad, f.v, f.rot); g.fillStyle = rgb(base, lit * (0.95 + f.tone * 0.12)); g.fill();
      blob(g, q[0] - rad * 0.3, q[1] - rad * 0.32, rad * 0.4, f.v, f.rot); g.fillStyle = rgb(base, lit * 1.22, 0.55); g.fill();
    }
    // サクサク：細かな粒
    var ng = Math.min(pc.grains.length, Math.round((L.crisp || 30) * 1.4));
    for (i = 0; i < ng; i++) {
      var gp = pc.grains[i], q3 = inner(pc, gp[0], gp[1], amp);
      g.fillStyle = gp[2] > 0.5 ? rgb(base, 1.35, 0.8) : rgb(base, 0.55, 0.6);
      g.beginPath(); g.arc(q3[0], q3[1], 0.014 + gp[2] * 0.016, 0, TAU); g.fill();
    }
    // 焦げ
    var bu = L.burnt || 0;
    if (bu > 0 || L.color > 82) {
      var eg = g.createRadialGradient(0, 0, 0.4, 0, 0, 1.15 * pc.asp);
      eg.addColorStop(0, 'rgba(30,14,4,0)'); eg.addColorStop(1, 'rgba(30,14,4,' + Math.min(0.6, bu / 60 + Math.max(0, L.color - 82) / 80) + ')');
      g.fillStyle = eg; g.fill(path);
      var nsp = Math.round(bu / 2 + Math.max(0, L.color - 80) / 3);
      for (i = 0; i < Math.min(nsp, pc.specks.length); i++) {
        var sp = pc.specks[i], q4 = inner(pc, sp[0], sp[1], amp);
        blob(g, q4[0], q4[1], 0.025 + sp[2] * 0.05 * (1 + bu / 40), pc.flakes[i].v, sp[3] * 6);
        g.fillStyle = 'rgba(28,14,6,' + (0.5 + sp[3] * 0.4) + ')'; g.fill();
      }
    }
    // 白い粉
    var npw = Math.round((L.powder || 0) / 2.2);
    for (i = 0; i < Math.min(npw, pc.dots.length); i++) {
      var dt = pc.dots[i], q5 = inner(pc, dt[0], dt[1], amp), pr = 0.035 + dt[2] * 0.05;
      var wg = g.createRadialGradient(q5[0], q5[1], 0, q5[0], q5[1], pr);
      wg.addColorStop(0, 'rgba(255,253,246,.9)'); wg.addColorStop(1, 'rgba(255,253,246,0)');
      g.fillStyle = wg; g.beginPath(); g.arc(q5[0], q5[1], pr, 0, TAU); g.fill();
    }
    // 香辛料
    var nsc = Math.round(((L.spice || 0) + (L.spicy || 0)) / 4);
    for (i = 0; i < Math.min(nsc, 60); i++) {
      var d2 = pc.dots[pc.dots.length - 1 - (i % pc.dots.length)], q6 = inner(pc, d2[0], d2[1] * 0.97, amp);
      g.fillStyle = i % 3 === 0 && L.spicy > 20 ? 'rgba(196,36,20,.9)' : i % 3 === 1 ? 'rgba(120,70,20,.85)' : 'rgba(35,22,10,.9)';
      g.fillRect(q6[0], q6[1], 0.03 + d2[3] * 0.02, 0.025);
    }
    // たれの照り
    if (L.gloss > 35) {
      var ga = Math.min(0.5, (L.gloss - 35) / 90);
      g.fillStyle = 'rgba(110,40,8,' + ga + ')'; g.fill(path);
      g.strokeStyle = 'rgba(255,236,200,' + Math.min(0.8, L.gloss / 100) + ')'; g.lineWidth = 0.045; g.lineCap = 'round';
      g.beginPath(); g.arc(-0.05, -0.05, 0.6, 3.5, 4.5); g.stroke();
      g.beginPath(); g.arc(0.1, 0.05, 0.45, 5.4, 5.9); g.stroke();
    }
    // 油の光沢（衣片の頂点に光る点）
    var nh = Math.round(6 + (L.oily || 0) / 5 + (L.wet ? 14 : 0));
    for (i = 0; i < Math.min(nh, n); i++) {
      var f2 = pc.flakes[i * 2 % n], q7 = inner(pc, f2.a, f2.d, amp);
      g.fillStyle = 'rgba(255,250,228,' + (0.35 + (L.oily || 0) / 200 + (L.wet ? 0.25 : 0)) + ')';
      g.beginPath(); g.ellipse(q7[0] - 0.03, q7[1] - 0.04, 0.025 + f2.s * 0.02, 0.014, -0.5, 0, TAU); g.fill();
    }
    var sg2 = g.createRadialGradient(-0.35 * pc.asp, -0.45, 0, -0.35 * pc.asp, -0.45, 0.35);
    sg2.addColorStop(0, 'rgba(255,248,225,' + (0.22 + (L.oily || 0) / 300 + (L.wet ? 0.15 : 0)) + ')'); sg2.addColorStop(1, 'rgba(255,248,225,0)');
    g.fillStyle = sg2; g.beginPath(); g.arc(-0.35 * pc.asp, -0.45, 0.35, 0, TAU); g.fill();
    if ((L.oily || 0) > 40) {
      g.fillStyle = 'rgba(70,35,10,' + ((L.oily - 40) / 160) + ')';
      for (i = 0; i < 8; i++) { var s3 = pc.specks[59 - i], q8 = inner(pc, s3[0], s3[1], amp); g.beginPath(); g.ellipse(q8[0], q8[1], 0.12, 0.08, 0, 0, TAU); g.fill(); }
    }
    g.restore();
    // ふちの光
    g.save(); g.clip(path);
    var rim = g.createLinearGradient(-pc.asp, -1, pc.asp * 0.3, 0.3);
    rim.addColorStop(0, 'rgba(255,240,200,.35)'); rim.addColorStop(0.5, 'rgba(255,240,200,0)');
    g.strokeStyle = rim; g.lineWidth = 0.12; g.stroke(path);
    g.restore();
  }

  KR.drawPiece = function (ctx, pc, x, y, s, look, opt) {
    opt = opt || {};
    var L = look;
    if (opt.noShadow || opt.wet || opt.flat) { L = Object.assign({}, look); if (opt.noShadow) L.noShadow = true; if (opt.wet) L.wet = true; }
    var rpx = Math.max(4, Math.round(s * KR.dpr));
    var key = lookKey(L, rpx);
    var sp = pc.cache[key];
    if (!sp) {
      var ks = Object.keys(pc.cache); if (ks.length > 10) pc.cache = {};
      sp = pc.cache[key] = renderSprite(pc, L, rpx);
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(pc.rot + (opt.spin || 0));
    ctx.drawImage(sp.cv, -sp.W / 2 / KR.dpr, -sp.H / 2 / KR.dpr, sp.W / KR.dpr, sp.H / KR.dpr);
    ctx.restore();
  };

  // =========================================================
  // 小物
  // =========================================================
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function label() { }  // 絵の中には文字を描かない（ラベルの帯だけ描く）
  // 選択中の強調：光る枠
  // 時計の周回数を縦に並べた点で示す（入りきらないときは2列）
  function lapDots(c, x, y, n, hmax) {
    var d = Math.max(2.2, Math.min(3.2, hmax / 14)), step = d * 2.6, per = Math.max(1, Math.floor(hmax / step));
    c.fillStyle = '#c56f22';
    for (var i = 0; i < n; i++) { c.beginPath(); c.arc(x - Math.floor(i / per) * step, y + (i % per) * step, d, 0, TAU); c.fill(); }
  }
  function glowBox(c, x, y, w, h) {
    c.save(); c.shadowColor = 'rgba(255,196,70,.95)'; c.shadowBlur = 14;
    c.strokeStyle = '#ffc94a'; c.lineWidth = 2.5; rr(c, x, y, w, h, 7); c.stroke();
    c.shadowBlur = 0; c.fillStyle = 'rgba(255,210,100,.14)'; rr(c, x, y, w, h, 7); c.fill(); c.restore();
  }
  function dim(c, x, y, w, h) { c.fillStyle = 'rgba(40,25,12,.28)'; rr(c, x, y, w, h, 7); c.fill(); }
  function levelDots(c, x, y, lv, mx, size) {
    var gap = size * 1.5, x0 = x - (mx - 1) * gap / 2;
    for (var i = 0; i < mx; i++) { c.fillStyle = i < lv ? '#ffc94a' : 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x0 + i * gap, y, size / 2, 0, TAU); c.fill(); }
  }

  function bottle(c, x, y, w, h, body, cap, liquid, lab, labCol) {
    var nw = w * 0.32;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + w / 2, y + h, w * 0.45, h * 0.05, 0, 0, TAU); c.fill();
    var g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, rgb(body, 0.75)); g.addColorStop(0.4, rgb(body, 1.15)); g.addColorStop(1, rgb(body, 0.6));
    c.fillStyle = g; rr(c, x + w * 0.1, y + h * 0.32, w * 0.8, h * 0.68, w * 0.18); c.fill();
    c.beginPath(); c.moveTo(x + w * 0.18, y + h * 0.36); c.quadraticCurveTo(x + w * 0.2, y + h * 0.2, x + w / 2 - nw / 2, y + h * 0.16); c.lineTo(x + w / 2 + nw / 2, y + h * 0.16); c.quadraticCurveTo(x + w * 0.8, y + h * 0.2, x + w * 0.82, y + h * 0.36); c.fill();
    if (liquid) { c.fillStyle = rgb(liquid, 1, 0.55); rr(c, x + w * 0.14, y + h * 0.5, w * 0.72, h * 0.47, w * 0.14); c.fill(); }
    c.fillStyle = cap; rr(c, x + w / 2 - nw / 2 - 1, y + h * 0.04, nw + 2, h * 0.13, 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + w * 0.22, y + h * 0.38, w * 0.08, h * 0.5);
    if (lab) { c.fillStyle = labCol || '#f6efe0'; rr(c, x + w * 0.16, y + h * 0.55, w * 0.68, h * 0.26, 2); c.fill(); label(c, lab, x + w / 2, y + h * 0.68, Math.max(7, Math.min(10, w * 0.24)), '#3b2a1a'); }
  }
  function jar(c, x, y, w, h, body, lid, content, lab) {
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + w / 2, y + h, w * 0.48, h * 0.06, 0, 0, TAU); c.fill();
    c.fillStyle = rgb(body, 1, 0.55); rr(c, x + w * 0.08, y + h * 0.22, w * 0.84, h * 0.78, w * 0.14); c.fill();
    if (content) { c.fillStyle = rgb(content); rr(c, x + w * 0.12, y + h * 0.42, w * 0.76, h * 0.54, w * 0.1); c.fill(); }
    c.fillStyle = lid; rr(c, x + w * 0.04, y + h * 0.08, w * 0.92, h * 0.17, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x + w * 0.16, y + h * 0.3, w * 0.07, h * 0.6);
    if (lab) label(c, lab, x + w / 2, y + h * 0.62, Math.max(7, Math.min(10, w * 0.22)), '#3b2a1a');
  }
  function bag(c, x, y, w, h, col, band, lab) {
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + w / 2, y + h, w * 0.5, h * 0.05, 0, 0, TAU); c.fill();
    c.fillStyle = rgb(col); c.beginPath(); c.moveTo(x + w * 0.1, y + h * 0.12); c.lineTo(x + w * 0.9, y + h * 0.12); c.lineTo(x + w * 0.96, y + h); c.lineTo(x + w * 0.04, y + h); c.closePath(); c.fill();
    c.fillStyle = rgb(col, 0.85); c.fillRect(x + w * 0.1, y + h * 0.04, w * 0.8, h * 0.1);
    c.fillStyle = band; c.fillRect(x + w * 0.06, y + h * 0.42, w * 0.88, h * 0.26);
    label(c, lab, x + w / 2, y + h * 0.55, Math.max(7, Math.min(10, w * 0.2)), '#fff');
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + w * 0.16, y + h * 0.16, w * 0.06, h * 0.75);
  }

  // =========================================================
  // シーン
  // =========================================================
  KR.Scene = function (canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.parts = []; this.steam = []; this.w = 0; this.h = 0; this.dpr = 1;
    this.reduced = false; this.mini = {};
    var self = this;
    if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(function () { self.resize(); }); this.ro.observe(canvas); }
    this.resize();
  };
  KR.Scene.prototype.resize = function () {
    var r = this.cv.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (w !== this.cv.width || h !== this.cv.height) { this.cv.width = w; this.cv.height = h; }
    this.w = r.width; this.h = r.height; this.dpr = dpr; this.bgCache = null; this.stepCache = null; this.plateCache = null;
  };
  KR.Scene.prototype.begin = function () {
    KR.dpr = this.dpr;
    var c = this.ctx; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return c;
  };
  KR.Scene.prototype.offscreen = function () {
    var off = document.createElement('canvas'); off.width = this.cv.width; off.height = this.cv.height;
    var o = off.getContext('2d'); o.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return { cv: off, c: o };
  };

  // 厨房の壁と調理台
  KR.Scene.prototype.drawKitchen = function (c) {
    if (!this.bgCache) {
      var O = this.offscreen(), o = O.c, w = this.w, h = this.h, wallH = h * 0.36;
      var g = o.createLinearGradient(0, 0, 0, wallH); g.addColorStop(0, '#e9e1d2'); g.addColorStop(1, '#d6cab5');
      o.fillStyle = g; o.fillRect(0, 0, w, wallH);
      // タイル
      var tw = 22, th = 11;
      for (var y = 0, row = 0; y < wallH; y += th, row++) {
        for (var x = (row % 2) * -tw / 2; x < w; x += tw) {
          var tg = o.createLinearGradient(0, y, 0, y + th); tg.addColorStop(0, 'rgba(255,255,255,.55)'); tg.addColorStop(1, 'rgba(200,190,170,.25)');
          o.fillStyle = tg; rr(o, x + 1, y + 1, tw - 2, th - 2, 2); o.fill();
        }
      }
      // 調理台（木）
      var cg = o.createLinearGradient(0, wallH, 0, h); cg.addColorStop(0, '#c9a273'); cg.addColorStop(1, '#a37b4f');
      o.fillStyle = cg; o.fillRect(0, wallH, w, h - wallH);
      o.fillStyle = '#7e5a36'; o.fillRect(0, wallH, w, 4);
      o.fillStyle = 'rgba(255,255,255,.18)'; o.fillRect(0, wallH + 4, w, 2);
      var r = KG.rng(9);
      for (y = wallH + 8; y < h; y += 5 + r() * 5) {
        o.strokeStyle = 'rgba(90,58,28,' + (0.08 + r() * 0.12) + ')'; o.lineWidth = 0.6 + r();
        o.beginPath(); o.moveTo(0, y); o.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 6, w * 0.7, y + (r() - 0.5) * 6, w, y + (r() - 0.5) * 3); o.stroke();
      }
      for (var i = 0; i < 4; i++) { o.fillStyle = 'rgba(80,50,20,.12)'; o.beginPath(); o.ellipse(r() * w, wallH + 10 + r() * (h - wallH - 20), 8 + r() * 10, 3 + r() * 3, 0, 0, TAU); o.fill(); }
      // 光の当たり方
      var vg = o.createRadialGradient(w * 0.45, h * 0.35, h * 0.1, w * 0.5, h * 0.5, w * 0.8);
      vg.addColorStop(0, 'rgba(255,240,210,.12)'); vg.addColorStop(1, 'rgba(30,15,5,.35)');
      o.fillStyle = vg; o.fillRect(0, 0, w, h);
      this.bgCache = O.cv;
    }
    c.drawImage(this.bgCache, 0, 0, this.w, this.h);
  };
  // 壁の棚板
  function shelf(c, x, y, w) { c.fillStyle = '#7b5636'; c.fillRect(x, y, w, 5); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, y + 5, w, 4); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x, y, w, 1); }

  var MEAT_TONE = { thigh: [226, 128, 122], breast: [240, 168, 158], sasami: [244, 182, 170], wing: [232, 150, 136], drum: [222, 130, 120], cart: [238, 196, 186] };
  var MEAT_SHORT = { thigh: 'もも', breast: 'むね', sasami: 'ささみ', wing: '手羽先', drum: '手羽元', cart: '軟骨' };
  KR.meatTone = function (k) { return MEAT_TONE[k]; };

  KR.Scene.prototype.miniPiece = function (meat) {
    if (!this.mini[meat]) this.mini[meat] = KR.makePiece(777 + meat.length * 31, KG.DATA.meats[meat].form);
    return this.mini[meat];
  };

  // ---- 工程1〜4：選択肢が厨房に置いてあり、選んだものが光る ----
  KR.Scene.prototype.drawStep = function (st, S, dt) {
    if (this.w < 40 || this.h < 40) return;
    var c = this.begin();
    var key = st + '|' + S.sig + '|' + this.cv.width + 'x' + this.cv.height;
    if (this.stepKey !== key || !this.stepCache) {
      var O = this.offscreen();
      this.drawKitchen(O.c);
      var fn = { 0: this.stepIntro, 1: this.stepMeat, 2: this.stepSeason, 3: this.stepCoat, 4: this.stepOil }[st];
      KR.dpr = this.dpr;
      fn.call(this, O.c, S);
      this.stepCache = O.cv; this.stepKey = key;
    }
    c.drawImage(this.stepCache, 0, 0, this.w, this.h);
    if (st === 4 && S.oilShimmer) this.potShimmer(c, S);
  };

  KR.Scene.prototype.stepIntro = function (c, S) {
    var w = this.w, h = this.h;
    // 皿にからあげを盛った見本
    var cx = w / 2, cy = h * 0.64;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx + 5, cy + 8, w * 0.3, h * 0.22, 0, 0, TAU); c.fill();
    var pg = c.createRadialGradient(cx - 20, cy - 20, 5, cx, cy, w * 0.3); pg.addColorStop(0, '#fff'); pg.addColorStop(1, '#d8d0c2');
    c.fillStyle = pg; c.beginPath(); c.ellipse(cx, cy, w * 0.29, h * 0.21, 0, 0, TAU); c.fill();
    var look = { color: 62, crisp: 70, crunch: 60, oily: 25, powder: 8, adhesion: 70, thick: 50 };
    var pos = [[-0.08, -0.05], [0.05, -0.07], [-0.02, 0.05], [0.09, 0.04]];
    for (var i = 0; i < 4; i++) KR.drawPiece(c, S.pieces[i], cx + pos[i][0] * w, cy + pos[i][1] * h * 1.4, h * 0.075, look, {});
  };

  KR.Scene.prototype.stepMeat = function (c, S) {
    var w = this.w, h = this.h, D = KG.DATA, rc = S.rc, keys = Object.keys(D.meats);
    // 上段：肉のパック
    var sw = w * 0.96 / keys.length, sy = h * 0.03, shh = h * 0.27;
    shelf(c, w * 0.02, sy + shh + 1, w * 0.96);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], x = w * 0.02 + i * sw + 2, on = rc.meat === k, yy = sy + (on ? -2 : 0);
      var bxw = sw - 4, tyy = yy + shh * 0.2, thh = shh * 0.78;
      KI.paint(c, function (cc) { KI.tray(cc, on); }, x, tyy, bxw, thh, null, 0.56);
      var trayS = Math.min(bxw, thh / 0.56), tcy = tyy + thh - trayS * 0.27;
      var pc = this.miniPiece(k), ms = trayS * 0.17 * (k === 'cart' ? 0.75 : k === 'wing' || k === 'drum' ? 0.72 : 1);
      var tone = MEAT_TONE[k], cond = S.cond.meats[k];
      KR.drawPiece(c, pc, x + bxw / 2 - trayS * 0.06, tcy, ms, { raw: true, tone: tone, skin: D.meats[k].skin, fat: true, wet: cond.moist > 1.05, noShadow: true });
      KI.paint(c, function (cc) { KI.trayWrap(cc, on); }, x, tyy, bxw, thh, null, 0.56);
      if (on) glowBox(c, x - 1, yy + 1, sw - 2, shh - 2);
    }
    // まな板と切った肉
    var bx = w * 0.04, by = h * 0.4, bw = w * 0.64, bh = h * 0.56;
    c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, bx + 4, by + 6, bw, bh, 8); c.fill();
    var bg = c.createLinearGradient(bx, by, bx, by + bh); bg.addColorStop(0, '#f1e3c4'); bg.addColorStop(1, '#e2cfa8');
    c.fillStyle = bg; rr(c, bx, by, bw, bh, 8); c.fill();
    c.strokeStyle = 'rgba(160,120,70,.25)'; c.lineWidth = 1;
    for (var y = by + 6; y < by + bh; y += 7) { c.beginPath(); c.moveTo(bx + 4, y); c.lineTo(bx + bw - 4, y + 1); c.stroke(); }
    var form = D.meats[rc.meat].form, sz = form === 'free' ? D.sizes[rc.size].f : form === 'cart' ? 0.6 : 0.95;
    var L = S.rawLook, s = h * 0.085 * sz * (form === 'wing' || form === 'drum' ? 0.8 : 1);
    var spots = [[0.2, 0.32], [0.5, 0.28], [0.8, 0.34], [0.32, 0.72], [0.66, 0.7]];
    for (i = 0; i < 5; i++) KR.drawPiece(c, S.pieces[i], bx + bw * spots[i][0], by + bh * spots[i][1], s, L, {});
    if (rc.prep.skin && D.meats[rc.meat].skin) { // 取った皮
      c.fillStyle = '#f2d9bb'; for (i = 0; i < 3; i++) { c.beginPath(); c.ellipse(bx + bw * 0.9, by + bh * (0.62 + i * 0.1), bw * 0.07, bh * 0.035, 0.3, 0, TAU); c.fill(); }
    }
    // 右：下処理の道具
    var tools = ['pat', 'sinew', 'skin', 'pierce', 'pound'], tx = w * 0.71, tw = w * 0.27, ty = h * 0.39, thh = (h * 0.58) / tools.length;
    for (i = 0; i < tools.length; i++) {
      var id = tools[i], yy2 = ty + i * thh, onT = rc.prep[id], dis = id === 'skin' && !D.meats[rc.meat].skin;
      c.fillStyle = 'rgba(255,250,240,.35)'; rr(c, tx, yy2 + 1, tw, thh - 3, 6); c.fill();
      (function (tid) { KI.paint(c, function (cc) { KI.tool(cc, tid); }, tx + tw * 0.08, yy2 + 2, tw * 0.84, thh - 5, null, 0.62); })(id);
      if (dis) dim(c, tx, yy2 + 1, tw, thh - 3);
      if (onT && !dis) glowBox(c, tx, yy2 + 1, tw, thh - 3);
    }
  };

  function drawTool(c, id, x, y, w, h) {
    var s = Math.min(w * 0.36, h * 0.62);
    c.save(); c.translate(x, y);
    if (id === 'pat') { // キッチンペーパー
      c.fillStyle = '#fbfaf6'; rr(c, -s * 1.1, -s * 0.55, s * 2.2, s * 1.1, s * 0.3); c.fill();
      c.strokeStyle = '#d8d2c6'; c.lineWidth = 1; for (var i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * s * 0.4, -s * 0.55); c.lineTo(i * s * 0.4, s * 0.55); c.stroke(); }
      c.fillStyle = '#e8e2d6'; c.beginPath(); c.ellipse(s * 1.1, 0, s * 0.22, s * 0.55, 0, 0, TAU); c.fill();
    } else if (id === 'sinew') { // 包丁
      c.rotate(-0.25);
      var kg = c.createLinearGradient(0, -s * 0.3, 0, s * 0.3); kg.addColorStop(0, '#f1f4f6'); kg.addColorStop(1, '#a9b2b8');
      c.fillStyle = kg; c.beginPath(); c.moveTo(-s * 0.4, -s * 0.28); c.lineTo(s * 1.25, -s * 0.28); c.quadraticCurveTo(s * 1.1, s * 0.2, s * 0.5, s * 0.3); c.lineTo(-s * 0.4, s * 0.3); c.closePath(); c.fill();
      c.fillStyle = '#3b2616'; rr(c, -s * 1.3, -s * 0.18, s * 0.92, s * 0.36, 3); c.fill();
      c.fillStyle = '#c9ccd0'; c.beginPath(); c.arc(-s * 0.95, 0, 1.5, 0, TAU); c.arc(-s * 0.65, 0, 1.5, 0, TAU); c.fill();
    } else if (id === 'skin') { // 皮を入れる小皿
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, s * 0.1, s * 1.1, s * 0.5, 0, 0, TAU); c.fill();
      c.fillStyle = '#ddd6ca'; c.beginPath(); c.ellipse(0, s * 0.1, s * 0.85, s * 0.33, 0, 0, TAU); c.fill();
      c.fillStyle = '#f2d9bb'; c.beginPath(); c.ellipse(-s * 0.2, 0, s * 0.5, s * 0.16, 0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * 0.3, s * 0.12, s * 0.4, s * 0.13, -0.3, 0, TAU); c.fill();
    } else if (id === 'pierce') { // フォーク
      c.rotate(-0.3);
      c.fillStyle = '#c4cbd0'; rr(c, -s * 1.3, -s * 0.1, s * 1.4, s * 0.2, 3); c.fill();
      c.fillRect(0, -s * 0.3, s * 0.3, s * 0.6);
      for (i = 0; i < 4; i++) c.fillRect(s * 0.3, -s * 0.3 + i * s * 0.18, s * 0.9, s * 0.08);
    } else if (id === 'pound') { // 肉たたき
      c.rotate(-0.35);
      c.fillStyle = '#8a5a32'; rr(c, -s * 1.3, -s * 0.12, s * 1.6, s * 0.24, 3); c.fill();
      c.fillStyle = '#b7bec3'; rr(c, s * 0.2, -s * 0.5, s * 0.75, s, 4); c.fill();
      c.fillStyle = '#8f979c'; for (i = 0; i < 4; i++) for (var j = 0; j < 3; j++) c.fillRect(s * 0.85, -s * 0.42 + i * s * 0.24, 3, 3);
    }
    c.restore();
  }

  var SEASON_ART = {
    soy: function (c, x, y, w, h) { bottle(c, x, y, w, h, [60, 30, 18], '#c23a2a', null, true, '#f2e2c0'); },
    salt: function (c, x, y, w, h) { jar(c, x + w * 0.1, y + h * 0.2, w * 0.8, h * 0.8, [250, 250, 250], '#8fb9d8', [250, 250, 250], null); },
    garlic: function (c, x, y, w, h) {
      var cx = x + w / 2, cy = y + h * 0.62, r = Math.min(w, h) * 0.34;
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(cx, y + h * 0.97, r, r * 0.2, 0, 0, TAU); c.fill();
      for (var i = -1; i <= 1; i++) { c.fillStyle = i ? '#efe6d4' : '#f8f2e4'; c.beginPath(); c.ellipse(cx + i * r * 0.45, cy, r * 0.55, r * 0.8, i * 0.25, 0, TAU); c.fill(); }
      c.strokeStyle = '#d6c5a6'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, cy - r * 0.7); c.lineTo(cx, cy + r * 0.7); c.stroke();
      c.fillStyle = '#c9b48d'; c.beginPath(); c.moveTo(cx - 2, cy - r * 0.75); c.lineTo(cx, cy - r * 1.25); c.lineTo(cx + 2, cy - r * 0.75); c.fill();
    },
    ginger: function (c, x, y, w, h) {
      var cx = x + w / 2, cy = y + h * 0.66, r = Math.min(w, h) * 0.22;
      c.fillStyle = '#d9b56c';
      [[-0.9, 0.1, 1, 0.6], [0, 0, 1.1, 0.7], [0.9, -0.1, 0.9, 0.55], [0.3, -0.8, 0.5, 0.6]].forEach(function (b) { c.beginPath(); c.ellipse(cx + b[0] * r, cy + b[1] * r, b[2] * r, b[3] * r, 0.3, 0, TAU); c.fill(); });
      c.strokeStyle = 'rgba(140,100,40,.5)'; c.lineWidth = 0.8; for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(cx - r + i * r * 0.8, cy - r * 0.3); c.lineTo(cx - r * 0.8 + i * r * 0.8, cy + r * 0.3); c.stroke(); }
    },
    sake: function (c, x, y, w, h) { bottle(c, x, y, w, h, [170, 205, 170], '#2c5a3a', [240, 240, 225], true); },
    sugar: function (c, x, y, w, h) { jar(c, x + w * 0.08, y + h * 0.22, w * 0.84, h * 0.78, [245, 245, 245], '#e3a6b0', [252, 250, 246], null); },
    mirin: function (c, x, y, w, h) { bottle(c, x, y, w, h, [190, 140, 60], '#7a4a1a', [230, 180, 90], true); },
    sesame: function (c, x, y, w, h) { bottle(c, x + w * 0.1, y + h * 0.15, w * 0.8, h * 0.85, [200, 140, 40], '#2b2b2b', [220, 160, 50], true, '#2b2b2b'); },
    pepper: function (c, x, y, w, h) {
      var cx = x + w / 2; c.fillStyle = '#2f2b29'; rr(c, cx - w * 0.17, y + h * 0.15, w * 0.34, h * 0.82, w * 0.08); c.fill();
      c.fillStyle = '#5b5552'; c.beginPath(); c.arc(cx, y + h * 0.15, w * 0.14, Math.PI, 0); c.fill();
      c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(cx - w * 0.12, y + h * 0.25, 2, h * 0.65);
    },
    curry: function (c, x, y, w, h) { jar(c, x + w * 0.12, y + h * 0.3, w * 0.76, h * 0.7, [230, 180, 40], '#a3261b', [226, 168, 30], null); },
    citrus: function (c, x, y, w, h) {
      var cx = x + w / 2, cy = y + h * 0.65, r = Math.min(w, h) * 0.3;
      var g = c.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r); g.addColorStop(0, '#fff07a'); g.addColorStop(1, '#e0b318');
      c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, r * 1.15, r, 0, 0, TAU); c.fill();
      c.fillStyle = '#5c8f2e'; c.beginPath(); c.ellipse(cx + r * 0.3, cy - r * 1.05, r * 0.4, r * 0.15, -0.5, 0, TAU); c.fill();
    },
    miso: function (c, x, y, w, h) { jar(c, x + w * 0.05, y + h * 0.38, w * 0.9, h * 0.62, [250, 250, 245], '#7a4a24', [170, 110, 55], null); },
    chili: function (c, x, y, w, h) {
      var cx = x + w / 2, cy = y + h * 0.62, r = Math.min(w, h) * 0.3;
      for (var i = 0; i < 3; i++) {
        c.save(); c.translate(cx + (i - 1) * r * 0.55, cy); c.rotate(-0.5 + i * 0.4);
        c.fillStyle = '#c4261a'; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.35, 0, 0, r); c.quadraticCurveTo(-r * 0.25, 0, 0, -r); c.fill();
        c.fillStyle = '#3f7a2c'; c.fillRect(-2, -r - 3, 4, 4); c.restore();
      }
    }
  };

  KR.Scene.prototype.stepSeason = function (c, S) {
    var w = this.w, h = this.h, D = KG.DATA, rc = S.rc, keys = Object.keys(D.seasonings);
    var perRow = 7, iw = w * 0.96 / perRow, ih = h * 0.175, rows = [h * 0.02, h * 0.215];
    for (var r = 0; r < 2; r++) shelf(c, w * 0.02, rows[r] + ih + 2, w * 0.96);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], row = i < perRow ? 0 : 1, col = row ? i - perRow : i;
      var x = w * 0.02 + col * iw + (row ? iw / 2 : 0), y = rows[row], lv = rc.season[k];
      KI.paint(c, KI[k], x + iw * 0.08, y + (lv ? -2 : 0), iw * 0.84, ih);
      if (lv) { glowBox(c, x + 2, y - 3, iw - 4, ih + 4); levelDots(c, x + iw / 2, y + ih - 1, lv, D.seasonMax, Math.min(4, iw * 0.08)); }
    }
    // ボウル（漬け汁の色が混ざる）
    var cx = w * 0.4, cy = h * 0.74, rx = w * 0.29, ry = h * 0.2;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx + 6, cy + 10, rx, ry, 0, 0, TAU); c.fill();
    var g = c.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, 5, cx, cy, rx * 1.05); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c8c0b2');
    c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
    var mc = S.marin ? S.marin.c : [235, 228, 215], ma = S.marin ? Math.min(0.92, 0.25 + S.marin.a * 1.2) : 0.3;
    c.fillStyle = rgb(mc, 1, ma); c.beginPath(); c.ellipse(cx, cy + 3, rx * 0.84, ry * 0.7, 0, 0, TAU); c.fill();
    // もみ込みの強さ＝漬け汁の波
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2;
    for (i = 0; i < rc.massage * 2; i++) { c.beginPath(); c.ellipse(cx, cy + 3, rx * (0.4 + i * 0.1), ry * (0.3 + i * 0.08), 0, 3.6, 5.6); c.stroke(); }
    var spots = [[-0.38, -0.12], [0.05, -0.2], [0.42, -0.05], [-0.16, 0.25], [0.26, 0.28]];
    var form = D.meats[rc.meat].form, sz = form === 'free' ? D.sizes[rc.size].f : form === 'cart' ? 0.6 : 0.95;
    var s = h * 0.075 * sz * (form === 'wing' || form === 'drum' ? 0.8 : 1);
    for (i = 0; i < 5; i++) KR.drawPiece(c, S.pieces[i], cx + spots[i][0] * rx, cy + spots[i][1] * ry * 1.4, s, S.rawLook, { noShadow: true });
    // 漬け込みタイマー
    // 1周＝1時間。1時間を超えた分は、時計の横の点（1つ＝1時間）で示す
    var MIN = [0, 10, 20, 30, 45, 60, 120, 480][rc.marinate] || 0;
    var tx = w * 0.85, ty = h * 0.6, tr = Math.min(w * 0.1, h * 0.13), frac = MIN ? ((MIN - 1) % 60 + 1) / 60 : 0, laps = MIN ? Math.floor((MIN - 1) / 60) : 0;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(tx + 2, ty + 3, tr, 0, TAU); c.fill();
    c.fillStyle = '#f4f1ea'; c.beginPath(); c.arc(tx, ty, tr, 0, TAU); c.fill();
    c.strokeStyle = '#c56f22'; c.lineWidth = 2; c.beginPath(); c.arc(tx, ty, tr, 0, TAU); c.stroke();
    if (frac > 0) { c.fillStyle = 'rgba(197,111,34,.55)'; c.beginPath(); c.moveTo(tx, ty); c.arc(tx, ty, Math.max(1, tr - 3), -Math.PI / 2, -Math.PI / 2 + frac * TAU); c.closePath(); c.fill(); }
    c.fillStyle = '#3b2a1a'; c.beginPath(); c.arc(tx, ty, 2, 0, TAU); c.fill();
    c.fillStyle = '#c56f22'; rr(c, tx - tr * 0.3, ty - tr - 5, tr * 0.6, 5, 2); c.fill();
    lapDots(c, tx - tr - 7, ty - tr + 4, laps, tr * 2);
    // ざる（漬け汁を切る）
    var zx = w * 0.85, zy = h * 0.87, zr = Math.min(w * 0.1, h * 0.1);
    c.fillStyle = '#b9c0c5'; c.beginPath(); c.ellipse(zx, zy, zr, zr * 0.45, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(90,100,108,.6)'; c.lineWidth = 0.7;
    for (i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(zx + i * zr * 0.2, zy - zr * 0.4); c.lineTo(zx + i * zr * 0.2, zy + zr * 0.4); c.stroke(); }
    c.fillStyle = '#8a9298'; c.fillRect(zx + zr * 0.9, zy - 2, zr * 0.6, 4);
    if (rc.drain) glowBox(c, zx - zr - 4, zy - zr * 0.6, zr * 2.7, zr * 1.2);
  };

  KR.powderColor = function (k) { return KI.POWDERS[k].color; };

  KR.Scene.prototype.stepCoat = function (c, S) {
    var w = this.w, h = this.h, D = KG.DATA, rc = S.rc;
    // 粉の袋は4種類。「片栗粉＋小麦粉」は専用の袋を置かず、2つの袋が選ばれる
    var keys = Object.keys(D.powders).filter(function (k) { return k !== 'mix'; });
    var n = keys.length, iw = w * 0.7 / n, ih = h * 0.27, y = h * 0.04;
    shelf(c, w * 0.02, y + ih + 2, w * 0.96);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], x = w * 0.02 + i * iw, on = rc.powder === k || (rc.powder === 'mix' && (k === 'katakuri' || k === 'komugi'));
      KI.paint(c, KI.powderBag, x + iw * 0.06, y + (on ? -2 : 0), iw * 0.88, ih, KI.POWDERS[k]);
      if (on) glowBox(c, x + 2, y - 3, iw - 4, ih + 4);
    }
    // 溶き卵：ボウルは背が低いので、袋と同じくらいの存在感になるよう幅を広く取る
    var ex = w * 0.02 + n * iw + w * 0.02, ew = w * 0.96 - (ex - w * 0.02);
    KI.paint(c, KI.egg, ex, y, ew, ih, null, 0.62);
    if (rc.egg) glowBox(c, ex + 2, y - 3, ew - 4, ih + 4);
    // バット（付け方：まぶす／二度づけ）か、ボウル（漬け汁ごと混ぜる）
    var pcol = KI.POWDERS[rc.powder].color, bx = w * 0.05, by = h * 0.4, bw = w * 0.9, bh = h * 0.56;
    if (rc.coatMethod === 'mix') {
      var cx = w * 0.5, cy = by + bh * 0.52, rx = bw * 0.4, ry = bh * 0.48;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(cx + 5, cy + 8, rx, ry, 0, 0, TAU); c.fill();
      var g = c.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, 5, cx, cy, rx); g.addColorStop(0, '#fff'); g.addColorStop(1, '#c8c0b2');
      c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
      c.fillStyle = rgb(mix(pcol, S.marin ? S.marin.c : pcol, 0.35), 0.95); c.beginPath(); c.ellipse(cx, cy + 2, rx * 0.84, ry * 0.72, 0, 0, TAU); c.fill();
    } else {
      c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, bx + 4, by + 6, bw, bh, 8); c.fill();
      var tg = c.createLinearGradient(bx, by, bx + bw, by + bh); tg.addColorStop(0, '#e4e8ea'); tg.addColorStop(1, '#a8b0b5');
      c.fillStyle = tg; rr(c, bx, by, bw, bh, 8); c.fill();
      c.fillStyle = rgb(pcol, 0.9); rr(c, bx + 6, by + 6, bw - 12, bh - 12, 5); c.fill();
      var rr2 = KG.rng(42);
      for (i = 0; i < 70; i++) { c.fillStyle = rgb(pcol, rr2() < 0.5 ? 0.92 : 1.04, 0.8); c.beginPath(); c.arc(bx + 8 + rr2() * (bw - 16), by + 8 + rr2() * (bh - 16), 1 + rr2() * 2.2, 0, TAU); c.fill(); }
      if (rc.egg) { c.fillStyle = 'rgba(242,196,58,.18)'; rr(c, bx + 6, by + 6, bw - 12, bh - 12, 5); c.fill(); }
    }
    var form = D.meats[rc.meat].form, sz = form === 'free' ? D.sizes[rc.size].f : form === 'cart' ? 0.6 : 0.95;
    var s = h * 0.08 * sz * (form === 'wing' || form === 'drum' ? 0.8 : 1);
    var spots = [[0.18, 0.32], [0.42, 0.28], [0.66, 0.34], [0.3, 0.72], [0.56, 0.72], [0.82, 0.66]];
    for (i = 0; i < 5; i++) KR.drawPiece(c, S.pieces[i], bx + bw * spots[i][0], by + bh * spots[i][1], s, S.rawLook, {});
  };

  var OIL_ART = { rapeseed: [[232, 200, 70], '#2f6db0', null], rice: [[238, 214, 120], '#3c8b4a', null], lard: [[245, 236, 214], '#b03a2e', null], sesame: [[196, 120, 30], '#2b2b2b', null] };
  KR.oilColor = function (k, deg) { var b = OIL_ART[k][0]; return mix(b, [120, 70, 20], Math.min(0.6, deg / 110)); };

  KR.Scene.prototype.stepOil = function (c, S) {
    var w = this.w, h = this.h, D = KG.DATA, rc = S.rc, keys = Object.keys(D.oils);
    var iw = w * 0.5 / keys.length, ih = h * 0.34, y = h * 0.02;
    shelf(c, w * 0.02, y + ih + 2, w * 0.51);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], x = w * 0.02 + i * iw, on = rc.oil === k, deg = S.cond.oils[k].deg;
      KI.paint(c, KI.oil, x + iw * 0.06, y + (on ? -2 : 0), iw * 0.88, ih, Object.assign({ k: k, liquid: KR.oilColor(k, deg) }, KI.OILS[k]));
      if (on) glowBox(c, x + 1, y - 3, iw - 2, ih + 4);
    }
    // 待機中のからあげ（揚げる量）
    var n = [3, 5, 6][rc.count], tx = w * 0.03, ty = h * 0.5, tw = w * 0.4, th = h * 0.44;
    c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, tx + 4, ty + 5, tw, th, 7); c.fill();
    var tg = c.createLinearGradient(tx, ty, tx + tw, ty + th); tg.addColorStop(0, '#e4e8ea'); tg.addColorStop(1, '#a8b0b5');
    c.fillStyle = tg; rr(c, tx, ty, tw, th, 7); c.fill();
    var form = D.meats[rc.meat].form, sz = form === 'free' ? D.sizes[rc.size].f : form === 'cart' ? 0.6 : 0.95;
    var s = h * 0.06 * sz * (form === 'wing' || form === 'drum' ? 0.8 : 1);
    for (i = 0; i < n; i++) KR.drawPiece(c, S.pieces[i], tx + tw * (0.2 + (i % 3) * 0.3), ty + th * (0.3 + Math.floor(i / 3) * 0.42), s, S.rawLook, {});
    // コンロと鍋
    this.drawPot(c, w * 0.72, h * 0.66, w * 0.26, h * 0.3, KR.oilColor(rc.oil, S.cond.oils[rc.oil].deg), (D.temps[rc.temp] - 150) / 40);
    this.drawThermo(c, w * 0.965, h * 0.4, h * 0.92, D.temps[rc.temp]);
  };

  // 鍋（上から見た図）
  KR.Scene.prototype.drawPot = function (c, cx, cy, rx, ry, oil, heat) {
    var t = performance.now() / 1000;
    c.fillStyle = '#2a2622'; c.beginPath(); c.ellipse(cx, cy + ry * 0.12, rx * 1.18, ry * 1.18, 0, 0, TAU); c.fill();
    // 五徳と火
    c.strokeStyle = '#141210'; c.lineWidth = 3;
    for (var i = 0; i < 5; i++) { var a = i / 5 * TAU + 0.3; c.beginPath(); c.moveTo(cx + Math.cos(a) * rx * 0.95, cy + ry * 0.12 + Math.sin(a) * ry * 0.95); c.lineTo(cx + Math.cos(a) * rx * 1.15, cy + ry * 0.12 + Math.sin(a) * ry * 1.15); c.stroke(); }
    if (heat > 0) for (i = 0; i < 16; i++) {
      a = i / 16 * TAU; var fl = 0.7 + 0.3 * Math.sin(t * 9 + i * 2.1), fr = 3 + heat * 4;
      c.fillStyle = 'rgba(80,150,255,' + (0.35 + 0.25 * heat) * fl + ')';
      c.beginPath(); c.ellipse(cx + Math.cos(a) * rx * 1.06, cy + ry * 0.14 + Math.sin(a) * ry * 1.06, fr, fr * 0.6, a, 0, TAU); c.fill();
    }
    var mg = c.createLinearGradient(cx - rx, 0, cx + rx, 0); mg.addColorStop(0, '#5f5f63'); mg.addColorStop(0.45, '#d4d4d8'); mg.addColorStop(1, '#4e4e52');
    c.fillStyle = mg; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
    c.fillStyle = '#3b3b3f'; c.beginPath(); c.ellipse(cx, cy, rx * 0.95, ry * 0.94, 0, 0, TAU); c.fill();
    var og = c.createRadialGradient(cx - rx * 0.3, cy - ry * 0.35, 3, cx, cy, rx);
    og.addColorStop(0, rgb(oil, 1.12)); og.addColorStop(1, rgb(oil, 0.62));
    c.fillStyle = og; c.beginPath(); c.ellipse(cx, cy, rx * 0.91, ry * 0.89, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(cx - rx * 0.35, cy - ry * 0.45, rx * 0.35, ry * 0.12, -0.2, 0, TAU); c.fill();
  };
  KR.Scene.prototype.potShimmer = function (c, S) {
    var w = this.w, h = this.h, cx = w * 0.72, cy = h * 0.66, rx = w * 0.26, ry = h * 0.3, t = performance.now() / 1000;
    c.save(); c.beginPath(); c.ellipse(cx, cy, rx * 0.91, ry * 0.89, 0, 0, TAU); c.clip();
    c.strokeStyle = 'rgba(255,245,200,.16)'; c.lineWidth = 1.5;
    for (var i = 0; i < 3; i++) { c.beginPath(); c.ellipse(cx + Math.sin(t * 0.8 + i) * 5, cy + Math.cos(t * 0.6 + i) * 3, rx * (0.3 + i * 0.18), ry * (0.25 + i * 0.18), 0, 3.6, 5.4); c.stroke(); }
    c.restore();
  };
  KR.Scene.prototype.drawThermo = function (c, tx, ty0, ty1, temp) {
    c.fillStyle = 'rgba(255,255,255,.92)'; rr(c, tx - 5, ty0, 10, ty1 - ty0, 5); c.fill();
    var tr = Math.max(0, Math.min(1, ((temp || 20) - 120) / 90));
    c.fillStyle = '#d23a2a'; c.fillRect(tx - 2.5, ty1 - (ty1 - ty0) * tr, 5, (ty1 - ty0) * tr);
    c.beginPath(); c.arc(tx, ty1 + 5, 7, 0, TAU); c.fill();
    c.fillStyle = '#555'; c.font = '9px sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
    [150, 170, 190].forEach(function (v) { var yy = ty1 - (ty1 - ty0) * (v - 120) / 90; c.fillRect(tx - 5, yy, 4, 1); });
  };

  // ---- 揚げ ----
  KR.Scene.prototype.drawFry = function (s, dt) {
    if (this.w < 40 || this.h < 40) return;
    var c = this.begin(), w = this.w, h = this.h;
    this.drawKitchen(c);
    var cx = w * 0.46, cy = h * 0.56, rx = w * 0.4, ry = h * 0.4;
    c.fillStyle = 'rgba(20,14,10,.55)'; c.fillRect(0, h * 0.1, w, h * 0.9);
    this.drawPot(c, cx, cy, rx, ry, s.oilColor || [230, 190, 80], s.heat || 0.6);
    var tt = performance.now() / 1000;
    c.save(); c.beginPath(); c.ellipse(cx, cy, rx * 0.91, ry * 0.89, 0, 0, TAU); c.clip();
    c.strokeStyle = 'rgba(255,240,190,.18)'; c.lineWidth = 2;
    for (var i = 0; i < 4; i++) { c.beginPath(); c.ellipse(cx + Math.sin(tt * 0.7 + i) * 8, cy + Math.cos(tt * 0.5 + i) * 5, rx * (0.3 + i * 0.15), ry * (0.25 + i * 0.15), 0, 3.5, 5.5); c.stroke(); }
    var pcs = s.pieces || [];
    for (i = 0; i < pcs.length; i++) {
      var p = pcs[i];
      var bob = s.floating ? Math.sin(tt * 2 + i) * 2 - 3 : Math.sin(tt * 3 + i) * 1;
      var spin = (s.frying ? tt * 0.15 : 0) * (i % 2 ? 1 : -1);
      var px = cx + p.ox * rx * 0.62 + Math.sin(tt * 0.4 + i * 1.7) * (s.frying ? 4 : 0), py = cy + p.oy * ry * 0.55 + bob;
      KR.drawPiece(c, p.pc, px, py, s.scale * h, s.look, { wet: true, noShadow: true, spin: spin + p.rot0 - p.pc.rot });
      if (!s.floating && s.frying) { c.fillStyle = 'rgba(200,140,50,.3)'; c.beginPath(); c.ellipse(px, py + s.scale * h * 0.35, s.scale * h * 1.25, s.scale * h * 0.6, 0, 0, TAU); c.fill(); }
      if (s.frying) {
        var rate = s.bubbles * (this.reduced ? 2 : 6);
        for (var k = 0; k < rate; k++) {
          if (Math.random() < 0.5) continue;
          var ang = Math.random() * TAU, dd = s.scale * h * (0.8 + Math.random() * 0.7);
          this.parts.push({ x: px + Math.cos(ang) * dd, y: py + Math.sin(ang) * dd * 0.7, r: (0.8 + Math.random() * 3.2) * (0.4 + s.bubbles), life: 0.3 + Math.random() * 0.5, t: 0 });
        }
      }
    }
    var maxP = this.reduced ? 60 : 220;
    if (this.parts.length > maxP) this.parts.splice(0, this.parts.length - maxP);
    c.strokeStyle = 'rgba(255,250,225,.85)'; c.lineWidth = 1;
    for (i = this.parts.length - 1; i >= 0; i--) {
      var b = this.parts[i]; b.t += dt;
      if (b.t > b.life) { this.parts.splice(i, 1); continue; }
      c.globalAlpha = 1 - b.t / b.life;
      c.beginPath(); c.arc(b.x, b.y - b.t * 6, b.r * (0.6 + b.t / b.life), 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
    c.restore();
    // 休ませ中：網に上げたからあげを大きく見せ、湯気とタイマーで時間の経過を示す
    if (s.resting != null) {
      c.fillStyle = 'rgba(20,12,6,.45)'; c.fillRect(0, 0, w, h);
      var bx = w * 0.16, by = h * 0.3, bw = w * 0.56, bh = h * 0.5;
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, bx + 4, by + 6, bw, bh, 8); c.fill();
      c.fillStyle = '#9aa3a8'; rr(c, bx, by, bw, bh, 8); c.fill();
      c.strokeStyle = '#dde2e5'; c.lineWidth = 1;
      for (i = 1; i < 12; i++) { c.beginPath(); c.moveTo(bx + i * bw / 12, by + 4); c.lineTo(bx + i * bw / 12, by + bh - 4); c.stroke(); }
      for (i = 1; i < 7; i++) { c.beginPath(); c.moveTo(bx + 4, by + i * bh / 7); c.lineTo(bx + bw - 4, by + i * bh / 7); c.stroke(); }
      var rp = s.rack || [], spots = [[0.2, 0.33], [0.5, 0.3], [0.8, 0.35], [0.33, 0.7], [0.66, 0.68], [0.5, 0.5]];
      for (i = 0; i < rp.length && i < 6; i++) KR.drawPiece(c, rp[i].pc, bx + bw * spots[i][0], by + bh * spots[i][1], s.scale * h * 0.95, s.rackLook || s.look, {});
      this.updSteam(c, dt, bx + bw / 2, by + bh * 0.25, bw * 0.35, 0.9 * (1 - s.resting * 0.6), 0, 0.8);
      var tx = w * 0.82, ty = h * 0.3, tr2 = Math.min(w, h) * 0.11;
      c.fillStyle = 'rgba(255,250,240,.95)'; c.beginPath(); c.arc(tx, ty, tr2, 0, TAU); c.fill();
      // 1周＝1分。休ませる時間（分）だけ回り、回り終えた分は横の点で示す
      var el = s.resting * (s.restMin || 0.25), done = Math.min(Math.floor(el + 1e-6), Math.ceil(s.restMin || 0.25) - 1), rf = el - done;
      c.fillStyle = 'rgba(197,111,34,.75)'; c.beginPath(); c.moveTo(tx, ty); c.arc(tx, ty, tr2 - 3, -Math.PI / 2, -Math.PI / 2 + Math.min(1, rf) * TAU); c.closePath(); c.fill();
      c.strokeStyle = '#3b2a1a'; c.lineWidth = 2; c.beginPath(); c.arc(tx, ty, tr2, 0, TAU); c.stroke();
      lapDots(c, tx - tr2 - 7, ty - tr2 + 4, done, tr2 * 2);
      this.drawThermo(c, w * 0.93, h * 0.45, h * 0.9, s.oilTemp);
      return;
    }
    // 網付きバット
    if (s.rack && s.rack.length) {
      var rx0 = w * 0.7, ry0 = h * 0.04, rw = w * 0.28, rh = h * 0.27;
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, rx0 + 3, ry0 + 4, rw, rh, 5); c.fill();
      c.fillStyle = '#a8b0b5'; rr(c, rx0, ry0, rw, rh, 5); c.fill();
      c.strokeStyle = '#e1e5e7'; c.lineWidth = 0.8;
      for (i = 1; i < 9; i++) { c.beginPath(); c.moveTo(rx0 + i * rw / 9, ry0 + 3); c.lineTo(rx0 + i * rw / 9, ry0 + rh - 3); c.stroke(); }
      for (i = 1; i < 6; i++) { c.beginPath(); c.moveTo(rx0 + 3, ry0 + i * rh / 6); c.lineTo(rx0 + rw - 3, ry0 + i * rh / 6); c.stroke(); }
      for (i = 0; i < s.rack.length && i < 3; i++) KR.drawPiece(c, s.rack[i].pc, rx0 + rw * (0.2 + i * 0.3), ry0 + rh * 0.5, s.scale * h * 0.62, s.rackLook || s.look, {});
    }
    this.drawThermo(c, w * 0.93, h * 0.4, h * 0.9, s.oilTemp);
    if (s.frying) this.updSteam(c, dt, cx, cy - ry * 0.4, rx * 0.6, 0.25 + s.bubbles * 0.4 + (s.smoke || 0), s.smoke || 0, 0.6);
  };

  KR.Scene.prototype.updSteam = function (c, dt, x, y, spread, amt, smoke, scl) {
    scl = scl || 1;
    var max = this.reduced ? 8 : 26 + Math.round((smoke || 0) * 20);
    if (this.steam.length < max && Math.random() < amt * 0.35) this.steam.push({ x: x + (Math.random() - 0.5) * spread * 2, y: y, r: (8 + Math.random() * 12) * scl, t: 0, life: 1.4 + Math.random(), sm: Math.random() < (smoke || 0) });
    for (var i = this.steam.length - 1; i >= 0; i--) {
      var s = this.steam[i]; s.t += dt;
      if (s.t > s.life) { this.steam.splice(i, 1); continue; }
      var k = s.t / s.life;
      c.fillStyle = s.sm ? 'rgba(70,62,56,' + (0.45 * (1 - k)) + ')' : 'rgba(255,255,255,' + (0.13 * (1 - k)) + ')';
      c.beginPath(); c.arc(s.x + Math.sin(s.t * 2 + i) * 6, s.y - k * 60, s.r * (1 + k), 0, TAU); c.fill();
    }
  };

  // ---- 皿 ----
  function drawCabbage(o, cx, cy, rx, ry, seed) {
    var r = KG.rng(seed);
    o.fillStyle = 'rgba(60,80,30,.12)'; o.beginPath(); o.ellipse(cx + 3, cy + ry * 0.45, rx * 0.95, ry * 0.35, 0, 0, TAU); o.fill();
    var cols = ['#8fbd55', '#a6cc6a', '#bcd98a', '#d3e6a8', '#e6f0c6', '#f2f6df'];
    o.lineCap = 'round';
    for (var layer = 0; layer < 6; layer++) {
      var n = 170;
      for (var i = 0; i < n; i++) {
        // 下の層ほど濃く広く、上の層ほど明るく中央に盛り上がる
        var a = r() * TAU, d = Math.sqrt(r()) * (1 - layer * 0.12);
        var x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d * 0.7 - layer * ry * 0.12;
        var len = rx * (0.14 + r() * 0.2), ang = r() * TAU;
        o.strokeStyle = cols[Math.min(5, layer + (r() < 0.3 ? 1 : 0))]; o.lineWidth = 0.8 + r() * 0.7;
        o.beginPath(); o.moveTo(x, y);
        o.quadraticCurveTo(x + Math.cos(ang) * len * 0.5, y - len * 0.25 + Math.sin(ang) * len * 0.2, x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.35);
        o.stroke();
      }
    }
    // パセリ
    var px = cx - rx * 0.35, py = cy - ry * 0.5;
    for (i = 0; i < 16; i++) { var aa = r() * TAU, dd = r() * rx * 0.16; o.fillStyle = r() < 0.5 ? '#3f7a2a' : '#56963a'; o.beginPath(); o.arc(px + Math.cos(aa) * dd, py + Math.sin(aa) * dd * 0.8, 2.2 + r() * 2, 0, TAU); o.fill(); }
    o.strokeStyle = '#4a8a30'; o.lineWidth = 1.2; o.beginPath(); o.moveTo(px, py + 4); o.lineTo(px + rx * 0.12, py + ry * 0.35); o.stroke();
  }
  function drawLemon(o, x, y, R, rot) {
    o.save(); o.translate(x, y); o.rotate(rot);
    o.fillStyle = 'rgba(0,0,0,.18)'; o.beginPath(); o.ellipse(3, R * 0.55, R * 1.05, R * 0.3, 0, 0, TAU); o.fill();
    // 皮
    o.fillStyle = '#e6b61c'; o.beginPath(); o.moveTo(-R, 0); o.quadraticCurveTo(0, R * 0.95, R, 0); o.quadraticCurveTo(0, R * 0.35, -R, 0); o.fill();
    o.fillStyle = '#f2cf3a'; o.beginPath(); o.moveTo(-R * 0.95, -0.02 * R); o.quadraticCurveTo(0, R * 0.8, R * 0.95, -0.02 * R); o.quadraticCurveTo(0, R * 0.3, -R * 0.95, -0.02 * R); o.fill();
    // 断面
    o.fillStyle = '#fbf3c8'; o.beginPath(); o.moveTo(-R, 0); o.quadraticCurveTo(0, -R * 0.7, R, 0); o.quadraticCurveTo(0, R * 0.32, -R, 0); o.fill();
    o.fillStyle = '#f7e27a'; o.beginPath(); o.moveTo(-R * 0.88, 0.02 * R); o.quadraticCurveTo(0, -R * 0.56, R * 0.88, 0.02 * R); o.quadraticCurveTo(0, R * 0.24, -R * 0.88, 0.02 * R); o.fill();
    o.strokeStyle = 'rgba(255,252,230,.9)'; o.lineWidth = 1;
    for (var i = 1; i < 6; i++) { var t = i / 6; o.beginPath(); o.moveTo(0, R * 0.12); o.lineTo(-R * 0.88 + t * R * 1.76, -R * 0.36 * Math.sin(t * Math.PI) + 0.02 * R); o.stroke(); }
    o.fillStyle = 'rgba(255,255,255,.6)'; o.beginPath(); o.ellipse(-R * 0.3, -R * 0.22, R * 0.18, R * 0.05, -0.2, 0, TAU); o.fill();
    o.restore();
  }
  function drawRamekin(o, x, y, R, kind, seed) {
    var r = KG.rng(seed);
    o.fillStyle = 'rgba(0,0,0,.2)'; o.beginPath(); o.ellipse(x + 3, y + R * 0.5, R * 1.05, R * 0.45, 0, 0, TAU); o.fill();
    o.fillStyle = '#f4f0e8'; o.beginPath(); o.ellipse(x, y + R * 0.25, R, R * 0.5, 0, 0, Math.PI); o.lineTo(x - R, y); o.fill();
    o.fillStyle = '#ffffff'; o.beginPath(); o.ellipse(x, y, R, R * 0.45, 0, 0, TAU); o.fill();
    o.fillStyle = kind === 'mayo' ? '#f8eab0' : '#f1ecd8';
    for (var i = 0; i < 4; i++) { o.beginPath(); o.ellipse(x, y - i * R * 0.12, R * (0.78 - i * 0.16), R * (0.33 - i * 0.07), 0, 0, TAU); o.fill(); }
    o.strokeStyle = 'rgba(200,180,120,.5)'; o.lineWidth = 0.8;
    for (i = 0; i < 3; i++) { o.beginPath(); o.ellipse(x, y - i * R * 0.12, R * (0.78 - i * 0.16), R * (0.33 - i * 0.07), 0, 3.4, 6.0); o.stroke(); }
    if (kind === 'tartar') for (i = 0; i < 16; i++) { o.fillStyle = r() < 0.5 ? '#7fa846' : '#fff8d8'; o.fillRect(x - R * 0.6 + r() * R * 1.2, y - R * 0.35 + r() * R * 0.4, 2.5, 2.5); }
    o.fillStyle = 'rgba(255,255,255,.7)'; o.beginPath(); o.ellipse(x - R * 0.2, y - R * 0.38, R * 0.15, R * 0.05, 0, 0, TAU); o.fill();
  }

  KR.Scene.prototype.drawPlate = function (s, dt) {
    if (this.w < 40 || this.h < 40) return;
    var c = this.begin(), w = this.w, h = this.h;
    if (!this.plateCache || this.plateKey !== s.key || this.plateW !== this.cv.width) {
      var O = this.offscreen(), o = O.c;
      this.drawKitchen(o);
      var cx = w / 2, cy = h * 0.6, prx = Math.min(w * 0.44, h * 0.75), pry = h * 0.38;
      // 皿：縁と見込み
      o.fillStyle = 'rgba(0,0,0,.3)'; o.beginPath(); o.ellipse(cx + 6, cy + 10, prx, pry, 0, 0, TAU); o.fill();
      var pg = o.createRadialGradient(cx - prx * 0.3, cy - pry * 0.4, 10, cx, cy, prx);
      pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#ddd6c9');
      o.fillStyle = pg; o.beginPath(); o.ellipse(cx, cy, prx, pry, 0, 0, TAU); o.fill();
      o.strokeStyle = 'rgba(60,90,130,.35)'; o.lineWidth = 1.5; o.beginPath(); o.ellipse(cx, cy, prx * 0.94, pry * 0.93, 0, 0, TAU); o.stroke();
      var ig = o.createRadialGradient(cx, cy - pry * 0.1, 5, cx, cy, prx * 0.8);
      ig.addColorStop(0, '#fbfaf7'); ig.addColorStop(1, '#e8e2d6');
      o.fillStyle = ig; o.beginPath(); o.ellipse(cx, cy + 2, prx * 0.8, pry * 0.76, 0, 0, TAU); o.fill();
      var mx = s.garnish === 'cabbage' ? cx - prx * 0.16 : cx;
      if (s.garnish === 'cabbage') drawCabbage(o, cx + prx * 0.46, cy - pry * 0.18, prx * 0.28, pry * 0.4, s.seed + 3);
      // からあげ：奥の3個 → 手前の2個の順に、少し重ねて山に盛る
      var S2 = s.scale * h, pos = [[-0.95, -0.5], [0.05, -0.68], [1.0, -0.45], [-0.5, 0.42], [0.55, 0.48]];
      for (var i = 0; i < s.pieces.length && i < 5; i++) KR.drawPiece(o, s.pieces[i], mx + pos[i][0] * S2 * 1.5, cy + pos[i][1] * S2 * 1.15, S2, s.look, {});
      var rr3 = KG.rng(s.seed + 9);
      if (s.finish === 'negishio') { for (i = 0; i < 60; i++) { o.fillStyle = rr3() < 0.5 ? '#5f9a35' : '#d9ecaa'; o.beginPath(); o.arc(mx + (rr3() - 0.5) * S2 * 3.2, cy + (rr3() - 0.6) * S2 * 1.8, 1.4 + rr3() * 1.2, 0, TAU); o.fill(); } }
      if (s.finish === 'salt' || s.finish === 'spice') { for (i = 0; i < 50; i++) { o.fillStyle = s.finish === 'salt' ? 'rgba(255,255,255,.95)' : (rr3() < 0.5 ? '#a3261b' : '#3b2614'); o.fillRect(mx + (rr3() - 0.5) * S2 * 3.2, cy + (rr3() - 0.6) * S2 * 1.8, 1.5, 1.5); } }
      if (s.finish === 'lemon') drawLemon(o, mx + S2 * 2.1, cy + S2 * 1.05, S2 * 0.95, -0.3);
      if (s.garnish === 'mayo' || s.garnish === 'tartar') drawRamekin(o, cx - prx * 0.6, cy + pry * 0.38, prx * 0.15, s.garnish, s.seed + 5);
      this.plateCache = O.cv; this.plateKey = s.key; this.plateW = this.cv.width;
    }
    c.drawImage(this.plateCache, 0, 0, w, h);
    if (s.steam > 0) this.updSteam(c, dt, w / 2, h * 0.42, w * 0.14, s.steam);
  };
})();
