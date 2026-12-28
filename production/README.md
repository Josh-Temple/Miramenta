# 映画の実習室を作る

[撮影と編集の素材集を保存する（ZIP・81.7 MB）](https://github.com/Josh-Temple/Miramenta/archive/b692a17da6ca5dffbd5da272bc3d05d6b41c78e2.zip)　／　[実習ガイドを読む（PDF・12ページ）](../public/studio/Miramenta-Shoot-Guide.pdf)　／　[使い方とフォルダ構成](docs/kit.md)

港で前景幅を決め、窓口で視線と手のつながりを作り、駅で音の切り替えを試す教材です。映像・音・編集表・測定値を同じコマ番号で参照できます。Web版は `/studio/`、展開した素材集の入口は `START.html` です。

## 撮影設計票と測定例

`/studio/plan/` と `Miramenta-Camera.html` は同一の計算と図を使います。港 A〜D に移動するときは選択したコマを保持します。港 A のF067は広角の制約、F070は予測上の許容差超過、F071は各端 ±1 pxの読取誤差を考慮しても検出幅が許容差の外にある最初のコマです。±2%は教材で選んだ値です。

- [動画を含まない撮影設計票（ZIP・約2.5 MB）](https://github.com/Josh-Temple/Miramenta/raw/main/public/studio/Miramenta-Camera.zip)　展開して `Miramenta-Camera.html` または `Miramenta-Pan.html` を開きます。記入例、印刷用の標的・ピントカード・記録用紙、港4案の測定CSVを同梱しています。
- [記入例と手順（PDF・8ページ）](../public/studio/Miramenta-Camera-Examples.pdf)　港4案、卓上、固定位置でのズーム、後退の記入見本を収録しました。
- [計算の基準と限界](../docs/FIELD-NOTES.md#機材に合わせて設計し直す)　実効画角、始点と終点、倍率、読取誤差を確認して試します。
- `node production/docs/pan.mjs` でパンのHTMLと4案の設計票・CSVを作った後、`python production/tools/camera_zip.py` で検査済みの素材集から軽量版を作ります。`SHA256SUMS` と照合したファイルに [手順書](docs/camera-readme.txt) を加え、`public/studio/Miramenta-Camera.zip` に出力します。
- `npm run test:camera -- --kit /path/to/展開先` はサイトのビルド後に実行します。配布HTMLを読み込み、港の4ファイルの測定結果が組み込みの例と全行一致することを確かめます。

## 何を固定して比較するか

| 実習 | 固定するもの | 変えるもの | 見直す場所 |
| --- | --- | --- | --- |
| CN-021　ドリーズーム | 4 m先の標的、軌道、4秒の尺 | Aに対してBは移動量、Cは広角端、Dは開始焦点距離 | 設定が限界に達するF067と、幅の差が2%を超えるF070 |
| CN-004　視線の軸 | 人物と小道具、乗客を撮るC1 | 係員のC2／C3、全景Wの有無 | 画面の左右、背景、視線の高さ。Wを挟むと1秒延びる |
| CN-011　動作つなぎ | 引きの最後はF023、手元に切るのは出力F024 | 手元の素材INをF022・024・026にする | 金色の封と指の距離。動作の連続性と見た印象を別々に記録 |
| CN-015　音の切点 | 映像全144コマと画の切点F072 | 音の中心をF060・072・084に置く | 同じ画で音だけを比較。時計の刻みは12コマ間隔 |
| CN-033　モンタージュ | 前後の横顔は同じ24コマ、3秒、無音 | 間に封筒・時計・列車を挟む | 初見の読みを先に聞く。挿入画の被写体と動きも変わる |

### コマを追って編集を再現する

24.000 fpsで先頭はF000。素材と出力の区間はINを含みOUTを含まない形式です。出力コマ k に対応する素材は `k − 出力IN + 素材IN`、撮影用3Dシーンはこれに `Sources.csv` のシーンINを足します。

たとえば CN-011-Skip の最初の手元は、出力F024、素材DのF026、3DのF050です。直前の引きは3DのF047。飛ばしたのは3DのF048とF049です。CN-015 のホームは出力F072で素材のF024、3DのF072から始まります。

- 同じ素材を使う案は素材を一度だけ符号化し、各INに置いた独立して復号できるキーフレームからコピーしています。実習で画が同じと説明した箇所は、デコード後の画素で照合しています。
- 音声は時計と列車の単独音2本と、10 msで直線的に切り替える合成済み3本です。48 kHzでは1コマ2,000サンプル。合成音の中心は0起点で120,000、144,000、168,000です。編集用プロジェクトには合成済みWAVを置きました。別の切り替えを作る場合はこれを消音し、単独音を両方とも出力F000に置いてゲインを調整します。
- 撮影プロジェクトには各カメラ、形状、アニメーション、説明を収録しています。映像はBlenderから出力したメッシュと各コマの変換行列を専用のOpenGLシェーダーで描いています。Blenderでの色や影、機材ごとの撮影結果には差が出ます。

## 配布物の検査だけを行う

展開したフォルダで `sha256sum -c SHA256SUMS` を実行できます。下記のPython環境では、リポジトリのルートで `python production/tools/check_kit.py /path/to/展開先` を実行すると、元の撮影案との対応、編集表、素材の相対パス、PDFと用紙を照合できます。画面の検査には `npm ci` の後で `npm run test:studio -- --kit /path/to/展開先 --realtime` を使います。検査時は一時ポートでローカル配信し、外部の通信を遮断します。

## 制作工程を再実行する

通常のサイトのビルドには3D制作環境は不要です。下記の操作はこのディレクトリの `out/`、ルートの `studio/cuts.json`、`public/studio/` とビルド用ファイルを更新します。作業中のファイルがある場合は別のチェックアウトを使ってください。

- 検査環境はLinux、Node.js 22以降、Python 3.11以降、Blender 4.3.2、FFmpeg 7.1系（libx264・zscale・AAC・ffprobe）、OpenGL 3.3とEGL（Mesaのソフトウェア描画でも可）です。
- H.264を再生できるChromium、Noto Sans CJK JPとNoto Serif CJK JPを使用します。ブラウザを指定するには `CHROMIUM_PATH` を設定します。Pythonは最適化を無効にして実行します。

```bash
# リポジトリのルートで実行
npm ci
python3 -m venv production/.venv
source production/.venv/bin/activate
python -m pip install -r production/requirements.txt
bash production/make.sh
```

既存の配布版からCSVとWAVを読み出す場合は `bash production/make.sh /absolute/path/to/Miramenta.html` と指定します。素材集は `production/out/kit`、検査結果は `production/out/proof` に出力します。配布時は `kit` の中身だけをまとめます。ビルド時刻やソフトウェアの版でバイナリが変わるため、SHA256SUMSは配布した版ごとに付けます。

| 工程 | 主な処理 |
| --- | --- |
| `tools/export.mjs` | 図鑑のボタンからCSVを8本、合成WAVを3本書き出す。音声をソースと照合し単独音も作る |
| `blender/*.py`、`tools/render.py` | 3セット、12カメラ、776コマ。各カメラを実際に別の位置に配置し、投影行列と形状から描画 |
| `tools/encode.py`、`tools/gauge.py` | sRGBからBT.709に変換。港の384コマで2本の白線を検出。計算位置は検出に使わない |
| `tools/interchange.py`、`tools/verify_media.py` | OpenTimelineIO 0.18.1で16案を再読込。MP4の全1,736コマと音声の長さ・遅れを検査 |
| `blender/edit_room.py`、`tools/check-assembly.sh` | 別の日本語パスに複製して全35参照を点検。32区間の先頭・末尾の64コマをBlenderから書き出して照合 |
| `tools/web.py` | 960 × 540のWeb版を作り、各案を再照合。計算・測定値とメディアの版を記録 |
| `docs/guide.mjs`、`tools/export-room.mjs`、`docs/plan-examples.mjs`、`tools/check_kit.py` | 冊子・切り離し用紙・画面・索引を出力。PDFの寸法、目次、リンク、素材一覧、チェックサムを検査 |

## 今回の測定値と限界

港の数値は図鑑のピンホール近似、Blenderの座標投影、H.264の映像から読んだ幅の順で照合しています。2本の白線を挟む黒い帯を抽出し、明暗の中間値を横切る左右の位置を補間して白線の中心を取ります。閾値と探索窓はこの照明と解像度用です。

| 案 | 予測幅の始点 → 終点 | 復号幅の始点 → 終点 | 96コマでの予測との最大差 |
| --- | --- | --- | --- |
| A | 560 → 640 px | 560.00 → 639.73 px | 0.634 px |
| B | 560 → 560 px | 560.00 → 559.93 px | 0.070 px |
| C | 560 → 560 px | 560.00 → 559.93 px | 0.066 px |
| D | 640 → 640 px | 639.74 → 639.73 px | 0.272 px |

図鑑とBlenderの投影幅の差は最大0.00014 px未満です。灯台高は座標から計算しています。撮影機材の誤差、歪曲、被写界深度などはこの結果から推定できません。実機ではガイド8〜10ページを使い、補正、フォーカス、クロップを記録してください。

3案の試聴用AACを復号し、先頭288,000サンプルをWAVと比較しました。相互相関の最大位置では3案とも遅れが0サンプルでした。端末や再生機器による遅延は含みません。実機での撮影、外部査読、初見の観客の評価は未実施です。

[図鑑側の計算と出典](../docs/FIELD-NOTES.md)　／　[配信と検査の仕組み](../docs/ARCHITECTURE.md)
