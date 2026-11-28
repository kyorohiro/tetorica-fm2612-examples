# YM2612 のコイン音をゲームに組み込む

ボタンを押すと、YM2612 の CH1 で短い2音が鳴ります。[main.js](web/main.js) の `voice` で音色を、`phrase` で音程と長さを変えられます。初回に ymfm で PCM を生成し、連打時は同じ AudioBuffer を再生します。

リポジトリのルートで実行します。

```sh
npm ci
npm run build:coin
python3 -m http.server 8000 --directory output/ym2612-coin/dist
```

ブラウザーで http://localhost:8000/ を開いてください。ゲームで配布するのは `output/ym2612-coin/dist/` の中身です。サブディレクトリに置く場合も同じ構成で使えます。

- 画面と編集用 JavaScript は `index.html` と `main.js`。
- 音源は `ym2612.js`、`generated/ym2612_wasm.js`、`generated/ym2612_wasm.wasm`。
- 再配布時は ymfm の `LICENSE` と Tetorica の `sources/LICENSE.tetorica` を同梱します（いずれも BSD-3-Clause）。

通常の examples 全体のビルドは全チップ用のランタイムをコピーします。この専用ビルドは必要なファイルを指定してコピーするので、Nuked-OPN2 と snes_spc の WASM・ソースは入りません。`npm run check:coin` で配布ファイルの一覧とブラウザーでの発音を確認できます。
