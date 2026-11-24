// ===== 厨房の品物（調味料・粉・油・道具）の描画 =====
// どの品物も「幅1・高さ最大1.35」の箱の中に、足もとを (0,0) として上向き（y がマイナス）に描く。
// 輪郭線を細く入れて、小さく表示しても形が読み取れるようにする。文字は描かない。
var KI = {};
(function () {
  var TAU = Math.PI * 2;
  var OUT = 'rgba(58,34,18,.7)';
  var lw = 1;

  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot || 0, 0, TAU); }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fs(c, fill, stroke) { if (fill) { c.fillStyle = fill; c.fill(); } if (stroke !== false) { c.strokeStyle = stroke || OUT; c.lineWidth = lw; c.stroke(); } }
  function lg(c, x0, x1, stops) { var g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function vg(c, y0, y1, stops) { var g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function shadow(c, rx) { c.fillStyle = 'rgba(40,20,5,.28)'; ell(c, 0.03, -0.005, rx || 0.42, 0.055); c.fill(); }
  function shine(c, x, y, w, h, a) { c.fillStyle = 'rgba(255,255,255,' + (a || 0.55) + ')'; rr(c, x, y, w, h, w / 2); c.fill(); }

  // 箱 (x,y,w,h) に合わせて描く
  // hmax：その品物の高さ（既定1.35）。横長の品物は小さい値にすると大きく描ける
  KI.paint = function (c, fn, x, y, w, h, opt, hmax) {
    var s = Math.min(w, h / (hmax || 1.35));
    c.save(); c.translate(x + w / 2, y + h); c.scale(s, s);
    lw = 1.1 / s; c.lineJoin = 'round'; c.lineCap = 'round';
    fn(c, opt || {});
    c.restore();
  };

  // ---------- 調味料 ----------
  KI.soy = function (c) { // 卓上のしょうゆ差し
    shadow(c, 0.36);
    c.beginPath(); c.moveTo(-0.12, -0.86); c.bezierCurveTo(-0.13, -0.72, -0.36, -0.66, -0.36, -0.38); c.bezierCurveTo(-0.36, -0.12, -0.22, -0.02, 0, -0.02);
    c.bezierCurveTo(0.22, -0.02, 0.36, -0.12, 0.36, -0.38); c.bezierCurveTo(0.36, -0.66, 0.13, -0.72, 0.12, -0.86); c.closePath();
    var body = new Path2D(); body.addPath(new Path2D());
    fs(c, lg(c, -0.36, 0.36, [[0, 'rgba(210,225,230,.55)'], [0.5, 'rgba(250,252,253,.35)'], [1, 'rgba(190,205,212,.55)']]));
    c.save(); c.clip();
    c.fillStyle = vg(c, -0.6, -0.02, [[0, '#5a2410'], [1, '#2a0d04']]); c.fillRect(-0.4, -0.58, 0.8, 0.6);
    c.fillStyle = 'rgba(120,50,20,.6)'; ell(c, 0, -0.58, 0.33, 0.035); c.fill();
    c.restore();
    shine(c, -0.27, -0.6, 0.06, 0.42, 0.6);
    // 赤いキャップと注ぎ口
    c.beginPath(); c.moveTo(-0.15, -0.86); c.lineTo(0.15, -0.86); c.lineTo(0.13, -1.04); c.quadraticCurveTo(0, -1.12, -0.13, -1.04); c.closePath();
    fs(c, lg(c, -0.15, 0.15, [[0, '#9e1b12'], [0.45, '#e2402e'], [1, '#8a160e']]));
    c.beginPath(); c.moveTo(0.1, -1.0); c.lineTo(0.3, -1.08); c.lineTo(0.31, -1.03); c.lineTo(0.12, -0.95); c.closePath(); fs(c, '#c42d1e');
    shine(c, -0.09, -1.02, 0.04, 0.12, 0.5);
  };
  KI.salt = function (c) { // ガラスの塩入れ
    shadow(c, 0.32);
    rr(c, -0.27, -0.84, 0.54, 0.82, 0.08); fs(c, lg(c, -0.27, 0.27, [[0, 'rgba(205,220,228,.6)'], [0.5, 'rgba(250,252,253,.3)'], [1, 'rgba(190,205,212,.6)']]));
    c.save(); rr(c, -0.25, -0.82, 0.5, 0.79, 0.07); c.clip();
    c.fillStyle = '#f7f6f2'; c.fillRect(-0.3, -0.58, 0.6, 0.6);
    c.fillStyle = 'rgba(190,190,185,.7)'; for (var i = 0; i < 40; i++) { var a = (i * 0.618) % 1, b = (i * 0.377) % 1; c.fillRect(-0.24 + a * 0.48, -0.56 + b * 0.52, 0.018, 0.018); }
    c.restore();
    shine(c, -0.2, -0.78, 0.05, 0.6, 0.55);
    // 金属のふた
    rr(c, -0.29, -1.02, 0.58, 0.2, 0.06); fs(c, lg(c, -0.29, 0.29, [[0, '#8f979c'], [0.4, '#e6eaec'], [1, '#7c8489']]));
    c.fillStyle = 'rgba(60,65,70,.75)'; [-0.14, -0.05, 0.04, 0.13].forEach(function (x) { ell(c, x, -0.98, 0.022, 0.012); c.fill(); });
    c.strokeStyle = 'rgba(80,85,90,.5)'; c.lineWidth = lw; for (i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-0.25 + i * 0.1, -0.9); c.lineTo(-0.25 + i * 0.1, -0.84); c.stroke(); }
  };
  KI.garlic = function (c) { // にんにく
    shadow(c, 0.36);
    var cl = [[-0.22, -0.32, 0.17, 0.3, -0.35], [0.22, -0.32, 0.17, 0.3, 0.35], [-0.1, -0.36, 0.17, 0.34, -0.12], [0.1, -0.36, 0.17, 0.34, 0.12], [0, -0.38, 0.15, 0.36, 0]];
    cl.forEach(function (q, i) {
      ell(c, q[0], q[1], q[2], q[3], q[4]);
      fs(c, lg(c, q[0] - q[2], q[0] + q[2], [[0, '#e9dcc4'], [0.5, i === 4 ? '#fffaf0' : '#f8f0df'], [1, '#d9c9aa']]));
    });
    c.strokeStyle = 'rgba(170,110,150,.55)'; c.lineWidth = lw * 1.2;
    [[-0.2, -0.12, -0.24, -0.45], [0.2, -0.12, 0.24, -0.45], [0.02, -0.06, 0.03, -0.5]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.quadraticCurveTo(l[0] * 1.3, (l[1] + l[3]) / 2, l[2], l[3]); c.stroke(); });
    c.beginPath(); c.moveTo(-0.05, -0.7); c.quadraticCurveTo(-0.02, -0.92, 0.05, -1.02); c.quadraticCurveTo(0.03, -0.88, 0.06, -0.7); fs(c, '#e2cfa6');
    c.strokeStyle = 'rgba(150,120,80,.8)'; for (var i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 0.03, -0.03); c.lineTo(i * 0.045, 0.02); c.stroke(); }
    shine(c, -0.06, -0.55, 0.035, 0.22, 0.5);
  };
  KI.ginger = function (c) { // しょうが
    shadow(c, 0.42);
    var knobs = [[-0.24, -0.2, 0.2, 0.15, -0.3], [0.02, -0.22, 0.24, 0.17, 0.1], [0.27, -0.18, 0.16, 0.13, 0.4], [-0.05, -0.42, 0.11, 0.15, -0.2], [0.22, -0.38, 0.09, 0.12, 0.5]];
    knobs.forEach(function (k) { ell(c, k[0], k[1], k[2], k[3], k[4]); fs(c, lg(c, k[0] - k[2], k[0] + k[2], [[0, '#c99a55'], [0.45, '#e6c27e'], [1, '#b98a48']])); });
    c.strokeStyle = 'rgba(140,95,40,.7)'; c.lineWidth = lw;
    [[-0.3, -0.24, 0.12], [-0.12, -0.22, 0.1], [0.1, -0.24, 0.12], [0.3, -0.2, 0.09], [-0.05, -0.45, 0.07]].forEach(function (r) { c.beginPath(); c.arc(r[0], r[1] + r[2] * 0.9, r[2], 3.7, 5.7); c.stroke(); });
    // 切り口
    ell(c, 0.4, -0.18, 0.06, 0.1, 0.2); fs(c, '#f3d98a');
    c.fillStyle = 'rgba(200,160,60,.6)'; for (var i = 0; i < 5; i++) { ell(c, 0.39 + (i % 2) * 0.02, -0.24 + i * 0.03, 0.006, 0.006); c.fill(); }
  };
  KI.sake = function (c) { // 酒（一升瓶風）
    shadow(c, 0.3);
    c.beginPath(); c.moveTo(-0.24, -0.02); c.lineTo(-0.24, -0.78); c.bezierCurveTo(-0.24, -0.98, -0.08, -1.0, -0.08, -1.12); c.lineTo(-0.08, -1.27); c.lineTo(0.08, -1.27); c.lineTo(0.08, -1.12);
    c.bezierCurveTo(0.08, -1.0, 0.24, -0.98, 0.24, -0.78); c.lineTo(0.24, -0.02); c.closePath();
    fs(c, lg(c, -0.24, 0.24, [[0, '#1f3d22'], [0.35, '#4f8a4c'], [0.6, '#2f5a30'], [1, '#183018']]));
    rr(c, -0.09, -1.34, 0.18, 0.09, 0.02); fs(c, lg(c, -0.09, 0.09, [[0, '#a8862e'], [0.5, '#f0d27a'], [1, '#93731f']]));
    rr(c, -0.2, -0.66, 0.4, 0.46, 0.03); fs(c, '#f8f3e6', 'rgba(150,130,100,.6)');
    ell(c, 0.1, -0.56, 0.055, 0.055); fs(c, '#c8321f', false);
    c.strokeStyle = 'rgba(40,30,20,.75)'; c.lineWidth = lw * 2.4; c.beginPath(); c.moveTo(-0.04, -0.6); c.lineTo(-0.04, -0.28); c.stroke();
    shine(c, -0.19, -0.95, 0.04, 0.85, 0.35);
  };
  KI.sugar = function (c) { // 砂糖の瓶
    shadow(c, 0.38);
    rr(c, -0.33, -0.8, 0.66, 0.78, 0.1); fs(c, lg(c, -0.33, 0.33, [[0, 'rgba(205,220,228,.6)'], [0.5, 'rgba(250,252,253,.3)'], [1, 'rgba(190,205,212,.6)']]));
    c.save(); rr(c, -0.31, -0.78, 0.62, 0.75, 0.09); c.clip();
    c.fillStyle = '#fbfaf6'; c.beginPath(); c.moveTo(-0.32, -0.52); c.quadraticCurveTo(0, -0.62, 0.32, -0.5); c.lineTo(0.32, 0); c.lineTo(-0.32, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.95)'; for (var i = 0; i < 26; i++) { var a = (i * 0.618) % 1, b = (i * 0.414) % 1; c.fillRect(-0.28 + a * 0.56, -0.48 + b * 0.44, 0.022, 0.022); }
    c.fillStyle = 'rgba(200,200,195,.6)'; for (i = 0; i < 20; i++) { a = (i * 0.732) % 1; b = (i * 0.291) % 1; c.fillRect(-0.28 + a * 0.56, -0.48 + b * 0.44, 0.014, 0.014); }
    c.restore();
    // 木のスプーン
    c.save(); c.translate(0.12, -0.62); c.rotate(0.35); rr(c, -0.025, -0.5, 0.05, 0.42, 0.02); fs(c, '#c99a62'); ell(c, 0, -0.05, 0.07, 0.05); fs(c, '#c99a62'); c.restore();
    rr(c, -0.35, -0.9, 0.7, 0.12, 0.04); fs(c, lg(c, -0.35, 0.35, [[0, '#d98c9c'], [0.45, '#f6c2cc'], [1, '#c77a8a']]));
    shine(c, -0.27, -0.72, 0.05, 0.55, 0.5);
  };
  KI.mirin = function (c) { // みりん
    shadow(c, 0.28);
    c.beginPath(); c.moveTo(-0.2, -0.02); c.lineTo(-0.2, -0.72); c.bezierCurveTo(-0.2, -0.9, -0.07, -0.92, -0.07, -1.05); c.lineTo(-0.07, -1.18); c.lineTo(0.07, -1.18); c.lineTo(0.07, -1.05);
    c.bezierCurveTo(0.07, -0.92, 0.2, -0.9, 0.2, -0.72); c.lineTo(0.2, -0.02); c.closePath();
    fs(c, lg(c, -0.2, 0.2, [[0, '#7a3f0c'], [0.4, '#d48a2c'], [0.65, '#a65a14'], [1, '#6a340a']]));
    rr(c, -0.085, -1.27, 0.17, 0.1, 0.02); fs(c, lg(c, -0.085, 0.085, [[0, '#a8862e'], [0.5, '#f0d27a'], [1, '#93731f']]));
    rr(c, -0.17, -0.6, 0.34, 0.36, 0.03); fs(c, '#fbf1d8', 'rgba(150,110,60,.6)');
    c.fillStyle = '#c8321f'; c.fillRect(-0.17, -0.56, 0.34, 0.04); c.fillStyle = '#c9a23a'; c.fillRect(-0.17, -0.3, 0.34, 0.03);
    shine(c, -0.15, -0.85, 0.035, 0.75, 0.4);
  };
  KI.sesame = function (c) { // ごま油の小瓶
    shadow(c, 0.24);
    c.beginPath(); c.moveTo(-0.18, -0.02); c.lineTo(-0.18, -0.55); c.quadraticCurveTo(-0.18, -0.68, -0.07, -0.72); c.lineTo(-0.07, -0.86); c.lineTo(0.07, -0.86); c.lineTo(0.07, -0.72); c.quadraticCurveTo(0.18, -0.68, 0.18, -0.55); c.lineTo(0.18, -0.02); c.closePath();
    fs(c, lg(c, -0.18, 0.18, [[0, '#6b3a0c'], [0.4, '#c98a2a'], [1, '#5a300a']]));
    rr(c, -0.085, -0.97, 0.17, 0.12, 0.02); fs(c, lg(c, -0.085, 0.085, [[0, '#9e1b12'], [0.5, '#e2402e'], [1, '#8a160e']]));
    rr(c, -0.15, -0.46, 0.3, 0.26, 0.02); fs(c, '#2a221c', false);
    c.fillStyle = '#f4ead2'; for (var i = 0; i < 7; i++) { ell(c, -0.1 + (i % 4) * 0.065, -0.4 + Math.floor(i / 4) * 0.08, 0.018, 0.01, 0.6); c.fill(); }
    shine(c, -0.13, -0.6, 0.03, 0.5, 0.4);
  };
  KI.pepper = function (c) { // こしょうのミル
    shadow(c, 0.24);
    c.beginPath(); c.moveTo(-0.17, -0.02); c.quadraticCurveTo(-0.22, -0.32, -0.12, -0.5); c.quadraticCurveTo(-0.08, -0.62, -0.16, -0.82); c.lineTo(0.16, -0.82); c.quadraticCurveTo(0.08, -0.62, 0.12, -0.5); c.quadraticCurveTo(0.22, -0.32, 0.17, -0.02); c.closePath();
    fs(c, lg(c, -0.2, 0.2, [[0, '#4a2a14'], [0.4, '#9a6232'], [1, '#3e2210']]));
    c.strokeStyle = 'rgba(40,20,8,.4)'; c.lineWidth = lw; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-0.08 + i * 0.05, -0.08); c.quadraticCurveTo(-0.1 + i * 0.05, -0.45, -0.06 + i * 0.04, -0.78); c.stroke(); }
    ell(c, 0, -0.86, 0.17, 0.06); fs(c, '#5a3418');
    ell(c, 0, -0.92, 0.06, 0.05); fs(c, lg(c, -0.06, 0.06, [[0, '#8f979c'], [0.5, '#e6eaec'], [1, '#7c8489']]));
    c.fillStyle = '#2a2420'; for (i = 0; i < 6; i++) { ell(c, -0.3 + (i % 3) * 0.03, -0.02 - Math.floor(i / 3) * 0.025, 0.012, 0.012); c.fill(); }
  };
  KI.curry = function (c) { // カレー粉の缶
    shadow(c, 0.36);
    rr(c, -0.3, -0.72, 0.6, 0.7, 0.03); fs(c, lg(c, -0.3, 0.3, [[0, '#d99a14'], [0.4, '#f6c63a'], [1, '#c78a10']]));
    c.beginPath(); c.moveTo(-0.3, -0.72); c.lineTo(-0.22, -0.82); c.lineTo(0.38, -0.82); c.lineTo(0.3, -0.72); c.closePath(); fs(c, '#b8261a');
    rr(c, -0.31, -0.74, 0.62, 0.08, 0.02); fs(c, lg(c, -0.31, 0.31, [[0, '#8e1a10'], [0.5, '#d33a26'], [1, '#7a160e']]));
    // 唐辛子と葉の模様
    c.save(); c.translate(-0.02, -0.36); c.rotate(-0.5);
    c.beginPath(); c.moveTo(-0.14, 0); c.quadraticCurveTo(0, -0.08, 0.16, 0); c.quadraticCurveTo(0, 0.05, -0.14, 0); fs(c, '#c42d1e', 'rgba(90,20,10,.6)');
    c.restore();
    ell(c, 0.15, -0.5, 0.06, 0.03, -0.6); fs(c, '#4f8a3a', false); ell(c, -0.17, -0.18, 0.05, 0.025, 0.5); fs(c, '#4f8a3a', false);
    c.fillStyle = '#8a4a10'; for (var i = 0; i < 8; i++) { ell(c, -0.2 + (i * 0.13) % 0.4, -0.6 + (i * 0.07) % 0.2, 0.012, 0.012); c.fill(); }
    shine(c, -0.25, -0.66, 0.035, 0.55, 0.45);
  };
  KI.citrus = function (c) { // 柑橘（丸ごとと半分）
    shadow(c, 0.44);
    ell(c, -0.14, -0.3, 0.27, 0.25); fs(c, (function () { var g = c.createRadialGradient(-0.22, -0.38, 0.02, -0.14, -0.3, 0.3); g.addColorStop(0, '#fff07a'); g.addColorStop(0.7, '#f0c41c'); g.addColorStop(1, '#d9a414'); return g; })());
    c.fillStyle = 'rgba(190,140,10,.35)'; for (var i = 0; i < 18; i++) { var a = i * 2.4, d = 0.05 + (i % 5) * 0.04; ell(c, -0.14 + Math.cos(a) * d, -0.3 + Math.sin(a) * d * 0.9, 0.008, 0.008); c.fill(); }
    ell(c, -0.06, -0.56, 0.08, 0.03, -0.5); fs(c, '#5c8f2e');
    // 切った半分
    ell(c, 0.22, -0.16, 0.2, 0.15); fs(c, '#f0c41c');
    ell(c, 0.22, -0.18, 0.17, 0.125); fs(c, '#fdf3b6', false);
    c.strokeStyle = 'rgba(240,200,60,.95)'; c.lineWidth = lw * 1.4;
    for (i = 0; i < 8; i++) { a = i / 8 * TAU; c.beginPath(); c.moveTo(0.22, -0.18); c.lineTo(0.22 + Math.cos(a) * 0.15, -0.18 + Math.sin(a) * 0.11); c.stroke(); }
    ell(c, 0.22, -0.18, 0.025, 0.02); fs(c, '#fff', false);
    shine(c, -0.27, -0.44, 0.04, 0.12, 0.6);
  };
  KI.miso = function (c) { // 味噌の容器
    shadow(c, 0.42);
    c.beginPath(); c.moveTo(-0.38, -0.56); c.lineTo(-0.3, -0.02); c.lineTo(0.3, -0.02); c.lineTo(0.38, -0.56); c.closePath();
    fs(c, lg(c, -0.38, 0.38, [[0, '#d8d2c6'], [0.45, '#fbf9f4'], [1, '#c9c2b4']]));
    rr(c, -0.31, -0.42, 0.62, 0.18, 0.02); fs(c, '#8a4a20', false);
    c.fillStyle = '#e8c87a'; for (var i = 0; i < 3; i++) c.fillRect(-0.26 + i * 0.19, -0.38, 0.13, 0.1);
    ell(c, 0, -0.56, 0.38, 0.09); fs(c, '#efece6');
    ell(c, 0, -0.56, 0.33, 0.07); fs(c, (function () { var g = c.createRadialGradient(-0.1, -0.58, 0.01, 0, -0.56, 0.33); g.addColorStop(0, '#c88a4a'); g.addColorStop(1, '#8a5222'); return g; })(), false);
    c.fillStyle = 'rgba(90,50,20,.45)'; for (i = 0; i < 10; i++) { ell(c, -0.25 + (i * 0.17) % 0.5, -0.58 + (i * 0.031) % 0.06, 0.02, 0.008); c.fill(); }
    // 木べら
    c.save(); c.translate(0.12, -0.6); c.rotate(0.55); rr(c, -0.03, -0.55, 0.06, 0.5, 0.02); fs(c, '#d8ac6c'); rr(c, -0.065, -0.1, 0.13, 0.14, 0.04); fs(c, '#d8ac6c'); c.restore();
  };
  KI.chili = function (c) { // 唐辛子
    shadow(c, 0.42);
    ell(c, 0, -0.08, 0.4, 0.07); fs(c, '#f4efe6'); // 小皿
    [[-0.15, -0.2, 0.35], [0.01, -0.22, 0.35], [0.17, -0.2, 0.35]].forEach(function (p) {
      c.save(); c.translate(p[0], p[1]); c.rotate(p[2]);
      c.beginPath(); c.moveTo(-0.04, -0.22); c.quadraticCurveTo(0.09, -0.05, 0.02, 0.24); c.quadraticCurveTo(-0.02, 0.05, -0.08, -0.18); c.closePath();
      fs(c, lg(c, -0.08, 0.09, [[0, '#8e140c'], [0.5, '#e0301e'], [1, '#9a180e']]));
      rr(c, -0.075, -0.28, 0.06, 0.07, 0.02); fs(c, '#4f7a2a');
      shine(c, -0.035, -0.14, 0.015, 0.16, 0.6);
      c.restore();
    });
  };

  // ---------- 粉（紙袋。柄で中身がわかるようにする） ----------
  KI.powderBag = function (c, o) {
    shadow(c, 0.42);
    c.beginPath(); c.moveTo(-0.34, -0.02); c.lineTo(-0.36, -0.88); c.lineTo(0.36, -0.88); c.lineTo(0.34, -0.02); c.closePath();
    fs(c, lg(c, -0.36, 0.36, [[0, o.shade], [0.4, o.bag], [1, o.shade]]));
    // 折り返した口
    c.beginPath(); c.moveTo(-0.36, -0.88); c.lineTo(-0.33, -1.02); c.lineTo(0.33, -1.02); c.lineTo(0.36, -0.88); c.closePath(); fs(c, o.shade);
    c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = lw; for (var i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 0.12, -1.01); c.lineTo(i * 0.12, -0.9); c.stroke(); }
    // 帯
    rr(c, -0.36, -0.62, 0.72, 0.3, 0.02); fs(c, o.band, false);
    // 柄
    c.save(); c.translate(0, -0.47); o.icon(c); c.restore();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-0.3, -0.85, 0.05, 0.8);
  };
  var ICON = {
    katakuri: function (c) { ell(c, 0, 0, 0.13, 0.09, -0.2); fs(c, '#c9a060', 'rgba(255,255,255,.9)'); c.fillStyle = '#8a6a30'; [[-0.05, -0.02], [0.04, 0.02], [0.06, -0.03]].forEach(function (p) { ell(c, p[0], p[1], 0.012, 0.01); c.fill(); }); },
    komugi: function (c) { c.strokeStyle = '#f2d27a'; c.lineWidth = lw * 1.5; c.beginPath(); c.moveTo(0, 0.12); c.lineTo(0, -0.12); c.stroke(); for (var i = 0; i < 4; i++) { ell(c, -0.035, 0.06 - i * 0.05, 0.03, 0.018, -0.6); fs(c, '#f2d27a', false); ell(c, 0.035, 0.06 - i * 0.05, 0.03, 0.018, 0.6); fs(c, '#f2d27a', false); } },
    kome: function (c) { [[-0.07, 0.02, -0.4], [0, -0.03, 0], [0.07, 0.02, 0.4]].forEach(function (p) { ell(c, p[0], p[1], 0.03, 0.055, p[2]); fs(c, '#ffffff', 'rgba(60,100,60,.6)'); }); },
    mix: function (c) { ell(c, -0.05, 0, 0.08, 0.08); fs(c, '#ffffff', false); ell(c, 0.05, 0, 0.08, 0.08); fs(c, 'rgba(240,215,160,.95)', false); },
    karaageko: function (c) { ell(c, 0, 0, 0.12, 0.09); fs(c, '#c97a2a', 'rgba(255,255,255,.9)'); c.fillStyle = '#e8a855'; [[-0.04, -0.03], [0.04, -0.01], [0, 0.03]].forEach(function (p) { ell(c, p[0], p[1], 0.025, 0.018); c.fill(); }); }
  };
  KI.POWDERS = {
    katakuri: { bag: '#ffffff', shade: '#dfe3e6', band: '#3f78b5', powder: '#ffffff', icon: ICON.katakuri, color: [250, 250, 252] },
    komugi: { bag: '#e8d2a8', shade: '#c9ad7e', band: '#b7372a', powder: '#f6efe0', icon: ICON.komugi, color: [246, 240, 226] },
    kome: { bag: '#ffffff', shade: '#e2e6e2', band: '#2e8b57', powder: '#fcfcf8', icon: ICON.kome, color: [252, 252, 248] },
    mix: { bag: '#f3eefb', shade: '#d7cfe6', band: '#7d5ba6', powder: '#f8f4ea', icon: ICON.mix, color: [248, 244, 234] },
    karaageko: { bag: '#f6d2a2', shade: '#dfb07a', band: '#d35400', powder: '#ecd8b0', icon: ICON.karaageko, color: [236, 216, 176] }
  };
  KI.egg = function (c) { // 溶き卵のボウルと卵
    shadow(c, 0.46);
    c.beginPath(); c.moveTo(-0.4, -0.3); c.quadraticCurveTo(-0.38, -0.02, 0, -0.02); c.quadraticCurveTo(0.38, -0.02, 0.4, -0.3); c.closePath(); fs(c, lg(c, -0.4, 0.4, [[0, '#d8d2c6'], [0.45, '#ffffff'], [1, '#c9c2b4']]));
    ell(c, 0, -0.3, 0.4, 0.09); fs(c, '#f4f1ea');
    ell(c, 0, -0.3, 0.34, 0.065); fs(c, '#f2bf2e', false);
    c.strokeStyle = 'rgba(255,240,180,.8)'; c.lineWidth = lw; c.beginPath(); c.ellipse(0.02, -0.3, 0.18, 0.03, 0, 3.4, 6.0); c.stroke();
    // 泡立て器
    c.save(); c.translate(0.18, -0.36); c.rotate(0.7); c.strokeStyle = '#a9b2b8'; c.lineWidth = lw * 1.3;
    for (var i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(i * 0.02, -0.12, 0.05 - Math.abs(i) * 0.015, 0.12, 0, 0, TAU); c.stroke(); }
    rr(c, -0.02, -0.48, 0.04, 0.24, 0.02); fs(c, '#6a6f74'); c.restore();
    ell(c, -0.32, -0.08, 0.08, 0.1, -0.3); fs(c, '#f6ead6'); // 殻付きの卵
  };

  // ---------- 油 ----------
  KI.oil = function (c, o) {
    shadow(c, o.k === 'lard' ? 0.42 : 0.3);
    if (o.k === 'lard') { // ラードのかたまりが入った容器
      c.beginPath(); c.moveTo(-0.38, -0.5); c.lineTo(-0.32, -0.02); c.lineTo(0.32, -0.02); c.lineTo(0.38, -0.5); c.closePath();
      fs(c, lg(c, -0.38, 0.38, [[0, '#d8d2c6'], [0.45, '#fbf9f4'], [1, '#c9c2b4']]));
      rr(c, -0.33, -0.36, 0.66, 0.16, 0.02); fs(c, '#d25a68', false);
      ell(c, 0, -0.5, 0.38, 0.08); fs(c, '#efece6');
      rr(c, -0.24, -0.66, 0.42, 0.18, 0.05); fs(c, lg(c, -0.24, 0.18, [[0, '#ece6d6'], [0.5, '#fffdf6'], [1, '#e2dac6']]));
      shine(c, -0.18, -0.63, 0.05, 0.05, 0.7);
      return;
    }
    var bw = o.k === 'sesame' ? 0.2 : 0.25, top = o.k === 'sesame' ? -0.78 : -0.95;
    c.beginPath(); c.moveTo(-bw, -0.02); c.lineTo(-bw, top * 0.72); c.quadraticCurveTo(-bw, top * 0.88, -0.07, top * 0.93); c.lineTo(-0.07, top); c.lineTo(0.07, top); c.lineTo(0.07, top * 0.93); c.quadraticCurveTo(bw, top * 0.88, bw, top * 0.72); c.lineTo(bw, -0.02); c.closePath();
    fs(c, o.k === 'sesame' ? lg(c, -bw, bw, [[0, '#4a2808'], [0.45, '#9a5a14'], [1, '#3a2006']]) : lg(c, -bw, bw, [[0, 'rgba(220,226,228,.6)'], [0.5, 'rgba(250,252,253,.3)'], [1, 'rgba(205,212,216,.6)']]));
    if (o.k !== 'sesame') {
      c.save(); c.clip();
      var oc = o.liquid; c.fillStyle = 'rgb(' + oc.map(Math.round).join(',') + ')'; c.fillRect(-0.3, top * 0.76, 0.6, -top * 0.76);
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-0.3, top * 0.76, 0.6, 0.02);
      c.restore();
    }
    rr(c, -0.085, top - 0.1, 0.17, 0.11, 0.02); fs(c, o.cap);
    rr(c, -bw + 0.03, top * 0.6, (bw - 0.03) * 2, -top * 0.28, 0.02); fs(c, o.label, 'rgba(0,0,0,.25)');
    c.save(); c.translate(0, top * 0.46); o.icon(c); c.restore();
    shine(c, -bw + 0.04, top * 0.85, 0.035, -top * 0.75, 0.4);
  };
  KI.OILS = {
    rapeseed: { cap: '#3c8b4a', label: '#fff6c8', icon: function (c) { for (var i = 0; i < 4; i++) { ell(c, Math.cos(i * TAU / 4) * 0.04, Math.sin(i * TAU / 4) * 0.04, 0.035, 0.022, i * TAU / 4); fs(c, '#f2c81c', false); } ell(c, 0, 0, 0.018, 0.018); fs(c, '#c8901a', false); } },
    rice: { cap: '#f4f1ea', label: '#e8f2e4', icon: function (c) { c.strokeStyle = '#6a9a3a'; c.lineWidth = lw * 1.2; c.beginPath(); c.moveTo(0, 0.08); c.quadraticCurveTo(0.02, -0.02, 0.06, -0.08); c.stroke(); for (var i = 0; i < 3; i++) { ell(c, 0.01 + i * 0.02, 0.04 - i * 0.045, 0.02, 0.012, -0.8); fs(c, '#d8c47a', false); } } },
    lard: {},
    sesame: { cap: '#c42d1e', label: '#2a221c', icon: function (c) { c.fillStyle = '#f4ead2'; for (var i = 0; i < 5; i++) { ell(c, -0.05 + (i % 3) * 0.05, -0.02 + Math.floor(i / 3) * 0.05, 0.015, 0.009, 0.6); c.fill(); } } }
  };

  // ---------- 下処理の道具 ----------
  KI.tool = function (c, id) {
    if (id === 'pat') { // キッチンペーパーのロール
      shadow(c, 0.42);
      rr(c, -0.38, -0.5, 0.76, 0.44, 0.06); fs(c, lg(c, -0.38, 0.38, [[0, '#e6e2d8'], [0.5, '#ffffff'], [1, '#ddd8cc']]));
      ell(c, 0.38, -0.28, 0.06, 0.22); fs(c, '#f4f1ea'); ell(c, 0.38, -0.28, 0.025, 0.08); fs(c, '#c9b48d');
      c.strokeStyle = 'rgba(180,170,150,.6)'; c.lineWidth = lw; for (var i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 0.13, -0.49); c.lineTo(i * 0.13, -0.07); c.stroke(); }
      c.beginPath(); c.moveTo(-0.38, -0.08); c.lineTo(-0.48, 0); c.lineTo(-0.1, 0); c.lineTo(-0.02, -0.08); c.closePath(); fs(c, '#fbfaf6');
    } else if (id === 'sinew') { // 包丁（峰は柄の上辺から刃先まで一直線）
      c.save(); c.translate(0, -0.3); c.rotate(-0.2);
      var top = -0.11;
      c.beginPath(); c.moveTo(-0.14, top); c.lineTo(0.5, top); c.quadraticCurveTo(0.47, 0.06, 0.22, 0.12); c.lineTo(-0.14, 0.12); c.closePath();
      fs(c, vg(c, top, 0.12, [[0, '#f4f6f7'], [0.6, '#c3cbd0'], [1, '#9aa3a9']]));
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = lw; c.beginPath(); c.moveTo(-0.1, 0.1); c.lineTo(0.22, 0.1); c.stroke();
      rr(c, -0.17, top, 0.05, 0.16, 0.01); fs(c, '#b8c0c5', false); // 口金
      c.beginPath(); c.moveTo(-0.17, top); c.lineTo(-0.5, top); c.quadraticCurveTo(-0.56, top + 0.07, -0.5, top + 0.14); c.lineTo(-0.17, top + 0.14); c.closePath();
      fs(c, lg(c, -0.56, -0.17, [[0, '#2e1c10'], [1, '#5a3a22']]));
      c.fillStyle = '#d6dadd'; [-0.44, -0.33, -0.23].forEach(function (x) { ell(c, x, top + 0.07, 0.016, 0.016); c.fill(); });
      c.restore();
    } else if (id === 'skin') { // 皮を入れる小皿
      shadow(c, 0.42);
      ell(c, 0, -0.14, 0.42, 0.12); fs(c, '#ffffff'); ell(c, 0, -0.15, 0.32, 0.08); fs(c, '#e6e0d4', false);
      ell(c, -0.1, -0.18, 0.18, 0.05, 0.2); fs(c, '#f2d6b4'); ell(c, 0.12, -0.16, 0.15, 0.045, -0.3); fs(c, '#efcfa8');
    } else if (id === 'pierce') { // フォーク（柄・首・頭・歯を一続きの輪郭で描く）
      c.save(); c.translate(0, -0.3); c.rotate(-0.25);
      var hw = 0.105, tw = 0.036, gap = (hw * 2 - tw * 4) / 3, base = 0.15, tip = 0.43;
      c.beginPath();
      c.moveTo(-0.5, -0.04); c.quadraticCurveTo(-0.25, -0.05, -0.04, -0.02); // 柄の上辺→首
      c.bezierCurveTo(0.03, -0.02, 0.05, -hw, base - 0.04, -hw);            // 頭の上側
      for (var j = 0; j < 4; j++) {
        var y0 = -hw + j * (tw + gap), y1 = y0 + tw;
        c.lineTo(tip - 0.02, y0); c.quadraticCurveTo(tip + 0.01, (y0 + y1) / 2, tip - 0.02, y1); // 歯の先（丸める）
        if (j < 3) { c.lineTo(base, y1); c.quadraticCurveTo(base - 0.025, y1 + gap / 2, base, y1 + gap); } // 歯の間
      }
      c.lineTo(base - 0.04, hw); c.bezierCurveTo(0.05, hw, 0.03, 0.02, -0.04, 0.02); // 頭の下側→首
      c.quadraticCurveTo(-0.25, 0.05, -0.5, 0.04); c.quadraticCurveTo(-0.55, 0, -0.5, -0.04); // 柄の下辺と柄尻
      c.closePath();
      fs(c, vg(c, -hw, hw, [[0, '#eef1f2'], [0.5, '#c9d0d4'], [1, '#9aa3a9']]));
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = lw; c.beginPath(); c.moveTo(-0.46, -0.015); c.quadraticCurveTo(-0.25, -0.025, -0.06, -0.005); c.stroke();
      c.restore();
    } else if (id === 'pound') { // 肉たたき
      c.save(); c.translate(0, -0.3); c.rotate(-0.3);
      rr(c, -0.52, -0.05, 0.62, 0.1, 0.04); fs(c, lg(c, -0.52, 0.1, [[0, '#6a4022'], [1, '#a8723e']]));
      rr(c, 0.06, -0.2, 0.36, 0.4, 0.04); fs(c, lg(c, 0.06, 0.42, [[0, '#9aa3a9'], [0.5, '#eef1f2'], [1, '#8a9298']]));
      c.fillStyle = 'rgba(90,96,100,.7)'; for (var a = 0; a < 3; a++) for (var b = 0; b < 4; b++) { c.beginPath(); c.moveTo(0.38, -0.17 + b * 0.1); c.lineTo(0.42, -0.13 + b * 0.1); c.lineTo(0.38, -0.09 + b * 0.1); c.fill(); }
      c.restore();
    }
  };

  // ---------- 肉のパック ----------
  KI.tray = function (c, on) {
    shadow(c, 0.48);
    rr(c, -0.48, -0.5, 0.96, 0.48, 0.08); fs(c, lg(c, -0.48, 0.48, [[0, '#ecebe6'], [0.5, '#ffffff'], [1, '#e2e0da']]));
    rr(c, -0.4, -0.44, 0.8, 0.34, 0.05); fs(c, '#f2efe8', 'rgba(150,140,120,.35)');
  };
  KI.trayWrap = function (c, on) {
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(-0.44, -0.46); c.lineTo(-0.1, -0.46); c.lineTo(-0.4, -0.14); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.moveTo(0.1, -0.46); c.lineTo(0.3, -0.46); c.lineTo(-0.05, -0.12); c.lineTo(-0.2, -0.12); c.closePath(); c.fill();
    rr(c, 0.14, -0.2, 0.3, 0.12, 0.02); fs(c, on ? '#c56f22' : '#fff4d6', 'rgba(150,110,60,.5)');
  };
})();
