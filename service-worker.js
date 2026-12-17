// オフライン対応（build.py が service-worker.js を作る。CACHE_VERSION は中身から自動で決まる）
var CACHE_VERSION = 'bed450a720';
var CORE = 'karaage-core-' + CACHE_VERSION, FONTS = 'karaage-fonts-v1';
var PRECACHE = ["./", "index.html", "assets/logo.png", "assets/icons/manifest.webmanifest", "assets/icons/favicon.ico", "assets/icons/favicon-32x32.png", "assets/icons/favicon-16x16.png", "assets/icons/apple-touch-icon.png", "assets/icons/icon-192x192.png", "assets/icons/icon-512x512.png", "assets/chef/annoyed.png", "assets/chef/attentive.png", "assets/chef/confused.png", "assets/chef/deadpan.png", "assets/chef/defeated.png", "assets/chef/nervous.png", "assets/chef/relieved.png", "assets/chef/scheming.png", "assets/chef/shocked.png"];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CORE).then(function (c) { return c.addAll(PRECACHE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  // 古い版のキャッシュを消す（書体のキャッシュは残す）
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CORE && k !== FONTS; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // Google Fonts：一度読んだ書体はキャッシュから（オフラインでも同じ書体で表示）
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // ページ：通信できれば最新、できなければキャッシュ
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone(); caches.open(CORE).then(function (c) { c.put('index.html', copy); }); return res;
    }).catch(function () { return caches.match('index.html', { ignoreSearch: true }); }));
    return;
  }
  // 画像など：キャッシュにあればそれを使い、なければ取りに行って保存
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CORE).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
