# 金賞じゃないからあげってあるんだろうか。

店に出せる、おいしいからあげを作る。でも、金賞だけは取りたくない。
覆面審査員の目をかいくぐって「ちょうど金賞にならないからあげ」を作る、スマホ縦画面向けのブラウザゲームです。

## 遊び方（公開版）

`index.html` をブラウザで開くだけで動きます。ビルド環境やサーバーは不要です（`assets/` フォルダを同じ場所に置いてください）。

## GitHub Pages で公開する

1. このフォルダの中身をそのままリポジトリのルートに置きます（`index.html`・`service-worker.js`・`assets/` がルートにある状態）。
2. リポジトリの Settings → Pages で、ブランチ（例：`main`）のルート（`/`）を公開元に設定します。
3. 公開URLが決まったら、そのURLを指定して作り直し、`index.html` と `service-worker.js` をコミットします。

   ```sh
   SITE_URL=https://sariasandayo.github.io/karaagekinsho/ python3 build.py
   ```

   note・X（旧Twitter）・LINE・Slack・Discord などにリンクを貼ったときのカード（タイトル・説明・画像）は、ここで指定したURLの `assets/og-image.jpg` を使います。画像は完全なURLでないと表示されません。

- オフライン：一度開くと、ゲーム本体・画像・書体が端末に保存され、通信がなくても遊べます（`service-worker.js`）。作り直すたびに版が自動で変わり、次に開いたときに新しい版に入れ替わります。書体は、一度表示した文字の分だけ保存されます。
- ファビコン、ホーム画面に追加したときのアイコン（iOS / Android）、Windowsタイルは、相対パスで設定済みです。
- `assets/icons/manifest.webmanifest` の `start_url` と `scope` は、公開ルート（`../../`）を指しています。
- セーブデータは、遊んだ端末のブラウザ（localStorage）に保存されます。

## フォルダ構成

| 場所 | 内容 |
|---|---|
| `index.html` | 公開する本体（`src/` から作る） |
| `service-worker.js` | オフライン用（`src/` から作る） |
| `assets/chef/` | 料理人の表情（9種） |
| `assets/icons/` | ファビコン、アプリアイコン、マニフェスト |
| `assets/logo.png` | タイトルロゴ |
| `assets/og-image.jpg` | リンクカード用の画像（1200×630） |
| `build.py` | `src/` から `index.html` を作る |
| `src/` | ソースと開発用ツール（公開には不要） |
| `IMPLEMENTATION.md` | 実装のまとめ |

## 開発

```sh
python3 build.py              # index.html を作り直す
cd src
node run_sim.js 6000          # 結果の割合と部門ごとの集計
node calibrate.js 0.62        # 部門・基準ごとの金賞ラインを調整し、data.js に書き込む
node playtest.js              # 遊び方ごとの結果（安定して無冠になるレシピ、ヒントから考えた作戦、直しながら作る）
node sens.js 300 25           # 一要素を変えたときの結果の変わり方（感度分析）
node tp_test.js               # 判定の分かれ目の検証
node chef_freq.js             # 料理人の一言の出る回数の見積もり
```

この町の認定制度はフィクションです。実在の団体・大会とは関係ありません。
