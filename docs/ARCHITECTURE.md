# Miramenta の設計と編集ガイド

## 1. 教材の考え方

一つの技法につき、条件 A と B を並べます。どちらを使いたいかは表現の目的で決まります。たとえば `PH-007` は、手前から奥まで瓶を見せるときに A、中央のラベルへ目を誘うときに B が役立ちます。

- `data/entries.json` が技法と作例の本文です。画面、配信用 JSON、検索インデックス、生成用の語句がここから派生します。
- `data/lessons.json` が練習の順序です。テーマ、扉に使う作例の ID、設問の ID 列、制作課題を管理します。
- `data/glossary.json` は48の基礎用語です。`titleJa`、平仮名の `readingJa`、`titleEn`、`definitionJa`、手元で試す方法 `tryJa`、参照先 `entryIds` を持ちます。分野を横断して関連付けられます。先頭の技法の B 図が観察ノートの挿絵になります。
- 比較図は `src/components/plates/` の SVG です。位置や形は説明のために簡略化しています。機材の光学性能、顔料の反射率、生成モデルの出力精度の実測には使えません。
- `status` の `verified` は、図と説明を照合し、教材の形式と関連付けを確認した編集上の区分です。第三者の実験、専門家の認定、すべての生成モデルでの再現性を保証するものではありません。`draft` も配信対象に含まれるので、非公開資料はここに置かないでください。

## 2. 技法を追加する

1. `src/data/schema.ts` の `MiramentaEntry` に沿って一項目を追加します。ID は構図 `CP`、写真 `PH`、絵画 `PT`、映画 `CN` のいずれかにハイフンと3桁の数字を続けます。既存の ID と slug は他のページや API から参照されます。
   `readingJa` に技法名の読みを平仮名と長音符で記録します。`singleVariableAB.beforeAltJa` と `afterAltJa` は、図中の形、色、位置を説明します。練習では解答前にも使うため、正解や評価を入れず、条件を判断できる手掛かりを書きます。
2. `singleVariableAB.variable` には比較軸を一つ、`fixedJa` には揃える条件を書きます。撮影距離を変えて被写体の倍率を保つなど、結果を揃えるための調整も明示します。両図を指で追って確認できる変化を `visualDiffJa` に、ありがちな失敗と直し方を `commonFailureJa` に書きます。
3. `practiceJa` は手を動かせる手順にします。`check.questionJa` では目的を先に示し、`check.target` を `A` または `B` とし、`check.reasonJa` で図中の根拠を説明します。`related` には次に読む理由を添え、異なる技法を2件以上指定します。
4. `promptVocabulary` には次の4文を用意します。モデル固有のオプションは避け、固定したい条件を残して両者を読み比べます。

   | 生成対象 | A | B |
   | --- | --- | --- |
   | 画像 | `beforeImagePrompt` | `imagePrompt` |
   | 動画 | `beforeVideoPrompt` | `videoPrompt` |

   `keyParameters` は調整の手掛かりです。`negativeHints` は B を作るときに避けたい要素です。A を選んだ項目では合成結果から除きます。
5. 分野に対応する `src/components/plates/*.tsx` に新しい `diagramKey` の描画関数を追加します。座標は 320 × 180 です。引数の `after` が false のとき A、true のとき B です。グラデーションやフィルターの ID には引数の識別子を付け、同一ページに複数の図が載っても参照が衝突しないようにします。`SchematicPlate.tsx` が描画関数のキーから型を作ります。
6. `data/lessons.json` のいずれか一つの `ids` に参加させます。章全体で A と B の両方を扱います。扉の `coverId` は章内の作例を持つ技法です。`observeJa` は紙を使った観察、`projectJa` は制作課題、`reflectJa` は制作後の確認です。`data/glossary.json` にも、関連する用語から技法への参照を1件以上加えます。
7. `npm run build` と `npm run test:reader` を実行し、並列・重ね合わせの両方で図版と本文を照合します。自動検査は、変化が解説どおり見えるかまでは判定できません。

## 3. 作例画像、動画、効果音

作例研究の静止画は、この図鑑用に生成したカラー作例です。現在の素材は 1672 × 941 の WebP です。8作品のうち、音の編集を扱う `CN-015` は待合室とホームの2枚を使います。

- `study.image` に `/plates/名前.webp` または `.avif`、`altJa` に内容の説明を入れます。ファイルは `public/plates/` に置き、1枚200,000バイト未満に圧縮します。
- `study.points` の3点には、注目する場所の `x, y` と番号の位置の `markerX, markerY` を左上原点の百分率で指定します。狭い画面で番号同士が重ならず、見たい部分を覆わないかを検証します。`study.ids` はプロンプトの初期値で、各分野1件までです。
- `StudyLab.tsx` の採色は配信用画像の各点の周囲 11 × 11 ピクセルの sRGB 平均色を使います。平均色を線形化して相対輝度を計算します。撮影現場での光量や物体の反射率とは異なります。
- 映画の11項目では `motion` を指定しています。`fps` は24、`durationSeconds` は整数秒、`cues[].frame` は先頭を 0 とする昇順のフレーム番号です。`MotionComparison.tsx` が両図に同じ番号を渡し、`plates/cinema.tsx` と `plates/shots.tsx` が各時点の模式図を描きます。フレーム未指定のときは静止図か絵コンテを返します。編集点や長さを変える際は描画関数、注目位置、比較ラベルも照合してください。
- `SplitEdit.tsx` は利用者の再生操作で時計と列車の効果音を合成します。6秒のうち映像の境は3秒、音の境は2.5秒、3秒、3.5秒から選べます。音を出さずにスライダーで読めます。
- 比較用の外部素材には `mediaType`、`beforeMediaUrl`、`afterMediaUrl` をまとめて指定します。URL は HTTPS、形式は `image` または `video` です。比較用の SVG も残し、一覧、練習、静的な記事、API で使います。重い動画・制作マスターは R2 など外部の管理先に置き、リポジトリには含めません。
- 保存した技法、表示テーマ、直近の解答は端末内の `miramenta-saved`、`miramenta-theme`、`miramenta-practice` に記録します。ブラウザのサイトデータを消すと初期化されます。プロンプトに入力した自由文は保存しません。

## 4. ビルドと配信

| コマンド | 主な確認内容 |
| --- | --- |
| `npm run typecheck` | React、Pages Functions、Vite 設定の型 |
| `npm run validate` | ID と分野、slug、条件と語句、関連リンク、画像の容量と注目点、練習の網羅性 |
| `npm run build` | 上記2検査、Vite ビルド、静的ファイルの作成、MCP と出力の照合 |
| `npm run test:reader` | Chromium での直接アクセス、A/B 比較、コマ送り、練習と復習、用語検索、保存、プロンプト、印刷レイアウト、axe による自動検査 |
| `npm run export:reader` | サーバーなしで使える `Miramenta.html` を生成 |
| `npm run test:standalone` | 生成したHTML以外への通信を遮断し、図版、作例、比較操作、観察ノートを確認 |
| `npm run book:pdf` | ビルド後に `/book/` をChromiumでA4のPDFに変換。ファイル名は引数で指定可 |

`scripts/render-plates.mjs` が React の図版を静的 SVG に変換し、図のキー、参照切れ、A/B が同一になっていないかを検査します。`scripts/atlas-assets.mjs` は JSON、図版、SNS 用 SVG、`llms.txt`、サイトマップを組み立てます。`scripts/emit-agent-artifacts.mjs` はこれらを `dist/` に出力し、各記事のタイトル、正規URL、構造化データ、JavaScript が無効でも読める本文を生成します。存在しないリソースは Pages の `404.html` に誘導します。

開発中は `scripts/dev-api.mjs` がデータから配信物を生成し、Vite の HTML フォールバックより先に処理します。`npm run preview` ではビルド済みの静的ファイルを使います。どちらも `/mcp` は Pages と同じハンドラーへ接続します。最終的なヘッダーやルーティングは、ビルド後に Cloudflare Pages のローカル環境で確認できます。

```bash
wrangler pages dev dist --ip 127.0.0.1 --port 8788
```

Cloudflare Pages では `functions/mcp.ts` が `env.ASSETS` からビルド済み JSON を読みます。`_routes.json` で関数を呼ぶ対象は `/mcp` のみです。静的ファイルだけを任意のサーバーに置く場合、API の JSON は配信できますが、MCP には別途ハンドラーが必要です。リポジトリの `docs/workflows/` はワークフロー例です。

### オフライン版

`scripts/export-reader.mjs` は Vite の `standalone` モードで依存コードと CSS を一つの HTML に埋め込みます。画像と観察ノートは `src/data/edition.ts` で扱い、`ReaderLink` が通常のリンクを文書内の移動やローカルでの保存に切り替えます。Web 版は通常どおり `/entries/ID/` などの URL を使用します。新しい画面や画像を追加したら、配信版とオフライン版で同じ教材を読めるかを確かめます。

### 観察ノート

`scripts/workbook.mjs` は章扉、技法、解答、用語、索引の順にページを割り当てた後、ページ番号と参照リンクを生成します。本文、図、解答はWeb版と同じデータです。用語は分野ごとに4語ずつ載せます。印刷用の余白は `public/workbook.css`、1ページだけの印刷は `public/workbook.js` で扱います。JavaScriptを無効にしても全ページを読めます。

`scripts/reader-browser.mjs` が生成前に画像、リンク先、参照番号、A4の高さと横幅を確認します。実際の改ページは日本語フォントやブラウザにも左右されます。章の問題数、用語数、文字量を増やしたときは、PDFの目次、最も長い項目、章末、索引を確認してください。WebPはPDFの生成時だけ原寸のJPEGに再符号化します。

## 5. 検索と HTTP MCP

`scripts/vocabulary.mjs` をブラウザと MCP で共有しています。検索は英字の大小、全角・半角、ひらがな・カタカナ、ダッシュの表記を揃え、空白で区切ったすべての語が含まれる項目を返します。

| ツール | 入力 | 結果 |
| --- | --- | --- |
| `search_miramenta` | 任意の `query` と `discipline` | 一致件数と項目の概要、関連用語ID、詳細・図版・練習・観察ノートへのパス |
| `get_entry_spec` | `id` | A/B の条件、解説、例文、練習、関連技法、該当する場合は作例 |
| `compose_visual_prompt` | `subject` と `ids`、任意の `target` と `beforeIds` | `prompt`、`appliedIds`、`target`、重複を除いた `negativeHints` |

`GET /mcp` で機能一覧を確認できます。JSON-RPC は `POST /mcp` を使用します。次の例では `CP-001` に B、`PH-003` に A を使い、人物の位置を保って逆光を足す前のプロンプトを作ります。

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "compose_visual_prompt",
    "arguments": {
      "subject": "an adult in a dark coat looking left across the sea",
      "ids": ["CP-001", "PH-003"],
      "beforeIds": ["PH-003"],
      "target": "image"
    }
  }
}
```

`beforeIds` を空にして再度リクエストすると、逆光の指定だけが B になります。`target` の既定値は `image` で、動画には `video` を使います。合成は `ids` 順に語句をつなぐ処理です。解決できなかった ID は飛ばすので、結果の `appliedIds` を確認してください。被写体やカメラの動きが競合する場合は生成ツールに渡す前に文を調整します。

## 6. Fragmenta NEXT との分担

[Fragmenta NEXT](https://fragmenta-next.pages.dev/) は Web UI、スタイル、コード監査を扱い、Miramenta は画像と映像の技法を扱います。`fragmentaLinks` に姉妹サイトへのリンクと関連する理由を記載できます。

将来、Fragmenta NEXT の Composition 36件、Camera & Angle 24件、Pose & Gesture 24件を移行する際は、元の ID を保持するか対応表を用意します。移行先の動作を確認してから、移行元の `_redirects` で動的な規則より先に個別の 301 リダイレクトを置きます。
