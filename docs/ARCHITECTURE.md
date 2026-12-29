# Miramenta の設計と編集ガイド

## 1. 教材の考え方

一つの技法につき、条件 A と B を並べます。どちらを使いたいかは表現の目的で決まります。たとえば `PH-007` は、手前から奥まで瓶を見せるときに A、中央のラベルへ目を誘うときに B が役立ちます。

- `data/entries.json` が技法と作例の本文です。画面、配信用 JSON、検索インデックス、生成用の語句がここから派生します。
- 各項目の `fieldNote` と `data/field-scenes.json` が現場ノートの原稿と実習の対応表です。[現場ノートの編集・検算方法](FIELD-NOTES.md) に、比較条件、計算の限界、配布前の確認手順をまとめています。
- `data/lessons.json` が練習の順序です。テーマ、扉に使う作例の ID、設問の ID 列、制作課題を管理します。
- `data/glossary.json` は68の基礎用語です。`titleJa`、平仮名の `readingJa`、`titleEn`、`definitionJa`、手元で試す方法 `tryJa`、参照先 `entryIds` を持ちます。分野を横断して関連付けられます。先頭の技法の B 図が観察ノートの挿絵になります。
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

複数の技法を使う公式作例では、組み合わせたときの被写体・視線・動きを確認します。例文が異なる場面を指定する場合は、作例の `study.modifiers` に相手の技法IDをキーとして、比較ラベル、画像・動画の A/B 例文、B で避けたい要素を登録します。例として CN-021 と CP-004 の組み合わせでは、画面内の枠に港の浮き輪を使います。`scripts/vocabulary.mjs` はこの2件を一緒に選んだときに対応する文を使い、単独なら元の記事の文を返します。ブラウザと MCP の両方で全11作例を検査します。

## 3. 作例画像、動画、効果音

作例研究の静止画は、この図鑑用に生成したカラー作例です。現在の素材は 1672 × 941 の WebP です。11作品のうち、音の編集を扱う `CN-015` は待合室とホームの2枚を使います。`CN-033` の `study.inserts` は待合室、封筒、出航の順です。乗客の顔とこの3枚、`CN-021` の港、`CN-025` の窓口で編集実習の6素材になります。

- `study.image` に `/plates/名前.webp` または `.avif`、`altJa` に内容の説明を入れます。ファイルは `public/plates/` に置き、1枚200,000バイト未満に圧縮します。
- `study.points` の3点には、注目する場所の `x, y` と番号の位置の `markerX, markerY` を左上原点の百分率で指定します。狭い画面で番号同士が重ならず、見たい部分を覆わないかを検証します。`study.ids` はプロンプトの初期値で、各分野1件までです。
- `StudyLab.tsx` の採色は配信用画像の各点の周囲 11 × 11 ピクセルの sRGB 平均色を使います。平均色を線形化して相対輝度を計算します。撮影現場での光量や物体の反射率とは異なります。
- 映画の35項目では `motion` を指定しています。`fps` は24、`durationSeconds` は整数秒、`cues[].frame` は先頭を 0 とする昇順のフレーム番号です。`Playback.tsx` で実時間からコマ番号を求め、`MotionComparison.tsx` が両図に同じ番号を渡します。`plates/` の `cinema.tsx`、`shots.tsx`、`harbor.tsx`、`coverage.tsx`、`montage.tsx` が各時点の模式図を描きます。フレーム未指定のときは静止図か絵コンテを返します。編集点や長さを変える際は描画関数、注目位置、比較ラベルも照合してください。
- `SplitEdit.tsx` は利用者の再生操作で時計と列車の効果音を合成します。6秒のうち映像の境は3秒、音の境は2.5秒、3秒、3.5秒から選べます。音を出さずにスライダーで読めます。
- 比較用の外部素材には `mediaType`、`beforeMediaUrl`、`afterMediaUrl` をまとめて指定します。URL は HTTPS、形式は `image` または `video` です。比較用の SVG も残し、一覧、練習、静的な記事、API で使います。重い動画・制作マスターは R2 など外部の管理先に置き、リポジトリには含めません。
- 保存した技法、表示テーマ、直近の解答は端末内の `miramenta-saved`、`miramenta-theme`、`miramenta-practice` に記録します。ブラウザのサイトデータを消すと初期化されます。プロンプトに入力した自由文は保存しません。

### 映画教室の実習

- `src/components/film/Classroom.tsx` がカメラ、会話、編集、目的別の40技法への入口です。通常の図鑑と同じIDを使います。技法の追加時は一覧と分冊の両方に1回ずつ載ることを確認します。
- `plates/harbor.tsx` は幅36 mm、高さ20.25 mmの撮像面を想定した透視投影です。初期位置を基準に右を x、上を y、海へ進む方向を z の正方向とします。単位は m、レンズは mm、角度は度です。浮き輪の前面は z = 4、船は z = 24、灯台は z = 42。三次元の座標からパン、ティルト、透視投影、ロールの順で各図形を描きます。画角の図は回転を一軸ずつ分けた説明図です。
- `film/Camera.tsx` と `film/move.ts` では始点と終点の操作値を96コマで補間します。緩急をつける場合は進捗率 t に対して t²(3 − 2t) を使います。灯台の中央が画角内にあり、そこへ引いた線が浮き輪の手前と奥の両方の穴を通るときに成功とします。描画と判定は各面の位置、穴の半径、分割数を共有します。ブラウザ試験では、灯台中央の座標に実際に重なる SVG パスを左右7地点で調べます。さらに輪の縁ぎりぎりの位置で、18 mm と70 mm の両方を試します。共有URLには緩急の有無と2地点の前後・焦点距離・左右・高さ・パン・ティルトがこの順で入ります。
- `film/Dialogue.tsx` は二人を結ぶ線を基準に、各カメラをどちら側に置いたかで画面上の目線を切り替えます。線の反対側は図を左右反転して簡略化しています。全景の視点は固定です。
- `film/Edit.tsx` は24 fps、各6〜120コマ、最大8カットです。例として `/#cinema/edit/3x24-4x24-3x24` は、乗客、封筒、同じ乗客を各1秒見せます。保存ボタンを押したときだけ、1案を端末の `miramenta-cut-list-v1` に記録します。URLと保存値は同じ検査を通します。別タブの更新は保存内容の表示に反映し、開くときに再読込します。書き込みに失敗した案は再試行用に分けます。
- `film/draft.ts` はカメラと編集の最後の作業状態を、各実習につき一つ、開いているページのメモリに保持します。同じ共有データに戻ったときに復元し、再読み込みで破棄します。
- 撮影と編集の共有はURLのフラグメントだけで復元します。サーバーに入力内容を送りません。オフラインでも撮影メモとカット表をコピーできます。
- `scripts/export-film.mjs` は比較図を Chromium で描画し、問い、動画、解説の順に FFmpeg で H.264 に符号化します。タイトルと各章の扉を含めて29個の区切りがあります。書き出しに libx264 と日本語フォントが必要です。
- `scripts/film-timeline.mjs` は章と各技法の開始コマを一度だけ計算します。`scripts/export-player.mjs` は同じ時間割と `dist/film/index.html` のページ順を使って `scripts/film-player.html` を埋め、画像と操作コードを持つ `START.html` を出力します。

### 映画の実習室

- `studio/` は独立したViteの入口。`data/studio.json` に5技法のIDと案の数、`studio/lessons.mjs` に観察と課題、`studio/cuts.json` に素材・区間・測定値が入ります。`/studio/#CN-021-A.67` の末尾は0起点のコマです。
- `studio/sequence/` は7秒の短編18案を比較します。`scripts/sequence-page.mjs` でWeb版と素材集用の単体ページを作ります。2案の選択・切点・表示コマがURLに入り、上映中は案や採用理由を隠します。記入した文章は利用者が出力を選んだときだけ書き出します。
- `studio/pan/` のパン実習は `scripts/camera-page.mjs` で生成します。始点と終点の間で水平に回転し、中央行の露光中点からコマ間の角度を計算します。灯台の位置と画面中央の仮の縦線を分け、画面外の灯台はCSVで空欄にします。円筒上の絵を透視投影し、横方向の線形光の累積和で各行の露光を近似します。計算値は表示解像度やプレビューの速度から独立しています。
- `studio/plan/` の撮影設計票を `scripts/camera-page.mjs` で単一のHTMLにします。Webの `/studio/plan/` と素材集の `Miramenta-Camera.html` は同じコードで計算し、オフライン版の生成にはWeb版の「設定入りHTMLを保存」を使います。URLのフラグメントと埋め込みJSONに渡すのは検証済みの数値だけです。港4案の映像から得た幅は `studio/cuts.json` から取り込みます。利用者の読取値や自由記入欄は共有データから除きます。
- `public/studio/` は960 × 540のMP4、共有画像、実習ガイド・撮影設計票の記入例・撮影と編集の実習プリント・上映用紙のPDF、撮影設計票のZIPです。配信用ファイルの上限は1件5 MiB。5課題16本と短編18本、計34本の映像はSHA-256の先頭12桁を照合し、URLの版にも使用します。フルHDやBlenderは別の配布用ブランチで管理します。[制作と検査の手順](../production/README.md) を参照してください。
- 実習室で並べた映像は停止時に同じコマへ移動します。再生中の2本を同期させる機能はありません。5課題ではCN-015、短編では全18案に音があります。説明を隠した上映も消音の設定を引き継ぎます。

## 4. ビルドと配信

| コマンド | 主な確認内容 |
| --- | --- |
| `npm run typecheck` | React、Pages Functions、Vite 設定の型 |
| `npm run validate` | ID と分野、slug、条件と語句、関連リンク、画像の容量と注目点、練習の網羅性 |
| `npm run build` | 上記2検査、Vite ビルド、静的ファイルの作成、MCP と出力の照合 |
| `npm run test:reader` | Chromium での直接アクセス、A/B 比較、コマ送り、練習と復習、用語検索、保存、プロンプト、印刷レイアウト、axe による自動検査 |
| `npm run test:film` | カメラの幾何、24組の全コマ、編集点、縮小画面での操作、共有、保存、1ページの絵コンテ |
| `npm run test:sightline` | カメラの全位置で輪と灯台の位置関係を確認。縁の近くと穴の内側を3種類の焦点距離で描画し判定と照合 |
| `npm run test:field` | 88件、16実習、条件の復元、写真の選択と計測、CSV・WAV、印刷、画面幅、明暗テーマ |
| `npm run field:pdf` | 表紙・分野別索引・現場ノート88件をA4の91ページに書き出す |
| `npm run film:pdf` | ビルド後に `/film/` を映画40技法の分冊として書き出す |
| `npm run film:video` | 3章24技法を全8,712コマの無音MP4に書き出す |
| `npm run film:player` | 目次から再生、解答前の停止、実習と分冊へのリンクがあるプレーヤーを生成 |
| `npm run test:kit -- film-kit` | 配布用6ファイルを照合。24問、章、ページ、正誤表示、実習、動画のないときの挙動 |
| `npm run test:pan` | パン実習の3経路、幅24通り、CSV、アクセシビリティ、設定の共有・オフライン保存と印刷。ビルド時に別途、座標軸への投影と全候補尺の走査で数値を検算 |
| `npm run test:camera` | 撮影設計票の3案、7例、測定表、24通りの画面幅、共有・オフライン保存、ZIPのダウンロード、A4の印刷範囲。`-- --kit production/out/kit` で配布HTMLとサンプルCSVも照合 |
| `npm run test:studio -- --realtime` | 全16案の再生、切点、操作、テーマ、23通りの画面幅、リンクと読み込み失敗時の表示 |
| `npm run test:discovery` | 24語を図鑑と現場ノートで検索し、10語の実習リンクと映画教室の角度引き継ぎを検査 |
| `npm run test:direction` | ピント送り、遮蔽、追跡、4秒の編集。試写の2点、CSV、用紙と不正なURLの復元 |
| `npm run test:sequence -- --realtime` | 短編18案、2案の比較、コマと音の切点、字幕、上映と記録 |
| `npm run test:site -- http://127.0.0.1:8787` | 配信中のサイトで正規URL、共有画像、構造化データ、サイトマップ、MCPの版を確認 |
| `npm run export:reader` | サーバーなしで使える `Miramenta.html` を生成 |
| `npm run test:standalone` | 生成したHTML以外への通信を遮断し、図版、作例、比較操作、観察ノート、現場ノートを確認 |
| `npm run book:pdf` | ビルド後に `/book/` をChromiumでA4のPDFに変換。ファイル名は引数で指定可 |

`scripts/render-plates.mjs` が React の図版を静的 SVG に変換し、図のキー、参照切れ、A/B が同一になっていないかを検査します。`scripts/atlas-assets.mjs` は JSON、図版、SNS 用 SVG、`llms.txt`、サイトマップを組み立てます。`scripts/emit-agent-artifacts.mjs` はこれらを `dist/` に出力し、各記事のタイトル、正規URL、構造化データ、JavaScript が無効でも読める本文を生成します。存在しないリソースには `404.html` を使います。

開発中は `scripts/dev-api.mjs` がデータから配信物を生成し、Vite の HTML フォールバックより先に処理します。`npm run preview` ではビルド済みの静的ファイルを使います。どちらも `/mcp` は Workers および Pages と同じハンドラーへ接続します。

Cloudflare Workers の設定は `wrangler.jsonc` にあります。`worker.mjs` が `/mcp` を処理し、`dist/` の静的ファイルを `ASSETS` で配信します。ビルド時に `SITE_ORIGIN` を指定すると、そのオリジンをすべての公開URLに使います。パスや認証情報は含めません。設定値は公開ファイルとは別に `.worker-build/site.json` に書き出し、Wrangler が Worker に同梱します。

未指定の Workers では、トップ、記事、映画の実習室、カタログ、robots.txt、サイトマップの絶対URLを配信先に合わせます。実行時の `SITE_ORIGIN` があればその値を優先します。これらのパスに加え、`/mcp` と実習室のMP4・ガイドPDFで Worker を呼びます。図版や JS、CSS は引き続き静的配信します。Pages と静的ホスティングではビルド時に公開オリジンを指定してください。

ローカルでは次のコマンドで Workers と Pages を個別に確認できます。

```bash
wrangler dev --local --port 8787
wrangler pages dev dist --ip 127.0.0.1 --port 8788
```

配信を立ち上げた後、別の端末で `npm run test:site -- http://127.0.0.1:8787` を実行します。配信先と正規URLが異なる場合は、第2引数に期待するオリジンを渡します。

Cloudflare Pages では `functions/mcp.ts` が `env.ASSETS` からビルド済み JSON を読みます。実習室には `functions/studio/[[path]].js` を使います。`_routes.json` には `/mcp` とビルド時に照合した実習室の映像34本・PDF4冊を含めます。撮影設計票のZIPは静的ファイルとして配信します。静的ファイルだけを任意のサーバーに置く場合、API の JSON は配信できますが、MCP には別途ハンドラーが必要です。リポジトリの `docs/workflows/` はワークフロー例です。

Workers と Pages の映像と4つのPDFは共通の `scripts/studio-response.mjs` で配信します。単一のバイト範囲が要求され、静的配信が全体を返した場合、ビルドで記録したサイズと範囲に従って206または416を返します。ローカルの配信画面から再生を検査するには `npm run test:studio -- --worker http://127.0.0.1:8787 --realtime` を実行します。

### オフライン版

`scripts/export-reader.mjs` は Vite の `standalone` モードで依存コードと CSS を一つの HTML に埋め込みます。画像と観察ノートは `src/data/edition.ts` で扱い、`ReaderLink` が通常のリンクを文書内の移動やローカルでの保存に切り替えます。Web 版は通常どおり `/entries/ID/` などの URL を使用します。新しい画面や画像を追加したら、配信版とオフライン版で同じ教材を読めるかを確かめます。

### 観察ノート

`/book/` は全11章136ページ、`/film/` は映画5章64ページです。`scripts/film-book.mjs` の `filmEdition` は既存の映画16項目を2章に組み替え、カメラ、視点、編集の各章と合わせます。映画用語のリンクは分冊にある技法だけを残します。記入用紙のIDは `#work-plan`、`#work-axis`、`#work-cut` で共通です。オフライン版HTMLには全分野の版を1冊埋め込みます。

`scripts/workbook.mjs` は章扉、技法、解答、用語、索引の順にページを割り当てた後、ページ番号と参照リンクを生成します。本文、図、解答はWeb版と同じデータです。用語は分野ごとに4語ずつ載せます。印刷用の余白は `public/workbook.css`、1ページだけの印刷は `public/workbook.js` で扱います。JavaScriptを無効にしても全ページを読めます。

`scripts/reader-browser.mjs` が生成前に画像、リンク先、参照番号、A4の高さと横幅を確認します。実際の改ページは日本語フォントやブラウザにも左右されます。章の問題数、用語数、文字量を増やしたときは、PDFの目次、最も長い項目、章末、索引を確認してください。WebPはPDFの生成時だけ原寸のJPEGに再符号化します。

## 5. 検索と HTTP MCP

`data/discovery.json` の技法ID、別名、実習へのリンクを `scripts/vocabulary.mjs` が照合します。全半角と仮名を正規化し、角度記号と「度」を同じ意味で探せます。「180°」は視線軸とシャッター角の両方を提示します。絞り込みや保存した技法の選択を維持します。Web版、図鑑の単体HTML、APIのカタログ、MCPの検索が共通の語彙を使います。単体HTMLで外部の教材が必要な場合は、別配布のファイル名を案内します。

カタログの `evidenceGuide` に編集区分の意味、具体的な照合範囲がある項目には `checkScope` を収録します。更新時は `data/checks.json` の対象ID、検証した素材と未測定の範囲を照合します。

`scripts/vocabulary.mjs` をブラウザと MCP で共有しています。検索は英字の大小、全角・半角、ひらがな・カタカナ、ダッシュの表記を揃え、空白で区切ったすべての語が含まれる項目を返します。

| ツール | 入力 | 結果 |
| --- | --- | --- |
| `search_miramenta` | 任意の `query` と `discipline` | 一致件数と項目の概要、関連用語ID、詳細・図版・練習・観察ノート・現場ノートのパス、現場ノートの版とページ番号 |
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
