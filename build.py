# src/ のファイルを1枚の index.html にまとめ、オフライン用の service-worker.js も作る（リポジトリのルートに出力）
# リンク埋め込み（note・X など）の画像とURLは完全なURLが必要なので、公開先が決まったら指定する：
#   SITE_URL=https://sariasandayo.github.io/karaagekinsho/ python3 build.py
import os, hashlib, glob
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, 'src')
t = open(os.path.join(src, 'template.html'), encoding='utf-8').read()
order = ['data.js', 'engine.js', 'turning.js', 'chef.js', 'items.js', 'render.js', 'ui.js']
js = '\n'.join(open(os.path.join(src, f), encoding='utf-8').read() for f in order)
assert '</script' not in js

site = os.environ.get('SITE_URL', '').strip()
if site and not site.endswith('/'): site += '/'
og = site + 'assets/og-image.jpg' if site else 'assets/og-image.jpg'
html = t.replace('/*__SCRIPTS__*/', js).replace('/*__OGIMG__*/', og)
html = html.replace('<!--__CANONICAL__-->', '<link rel="canonical" href="' + site + '">' if site else '')
html = html.replace('<!--__OGURL__-->', '<meta property="og:url" content="' + site + '">' if site else '')

# オフラインで先に保存しておくファイル（リンクカード用の画像は除く）
pre = ['./', 'index.html', 'assets/logo.png', 'assets/icons/manifest.webmanifest', 'assets/icons/favicon.ico',
       'assets/icons/favicon-32x32.png', 'assets/icons/favicon-16x16.png', 'assets/icons/apple-touch-icon.png',
       'assets/icons/icon-192x192.png', 'assets/icons/icon-512x512.png']
pre += sorted('assets/chef/' + os.path.basename(p) for p in glob.glob(os.path.join(here, 'assets', 'chef', '*.png')))
h = hashlib.sha256(html.encode('utf-8'))
for p in pre[2:]: h.update(open(os.path.join(here, p), 'rb').read())
ver = h.hexdigest()[:10]
html = html.replace('/*__SWVER__*/', ver)
open(os.path.join(here, 'index.html'), 'w', encoding='utf-8').write(html)
sw = open(os.path.join(src, 'service-worker.template.js'), encoding='utf-8').read()
sw = sw.replace('/*__SWVER__*/', ver).replace('/*__PRECACHE__*/', repr(pre).replace("'", '"'))
open(os.path.join(here, 'service-worker.js'), 'w', encoding='utf-8').write(sw)
print('index.html と service-worker.js を作成しました（版 ' + ver + '、og:image = ' + og + '）')
if not site: print('※ SITE_URL が未指定のため、リンク埋め込みの画像・URLは相対パスです（note などではカードに画像が出ません）')
