# 図鑑を初めて使う人・実務者との比較試験

このフォルダは**試験前の設計と空の記録用紙の生成用**です。人による試験結果を含みません。対象は配布された図鑑0.2.1と0.3.0です。追補の3DCG実習室は対象外です。

- 実務者5人にレンズと前進距離、切り返し、音の切点の3課題を2版で提示。60秒以内に結論・根拠・代案を示せるかを記録します。正解を先に見せず、見つからなかった例を残します。
- 初めて使う5人は各版で3問ずつ。最初の回答と3問分の所要時間を記録します。40試行の割り付けは [study.mjs](study.mjs) に固定しています。
- 回答は初期状態で空欄。未記入・中断・時間切れを分けます。同一人物の両版がそろっていない場合はペアに含めません。比較の仮基準と適用範囲は同梱の進行台本5ページに記載します。
- 目的、任意参加、記録範囲と保存期間を説明し、同意を得た人だけを対象にします。記入済みのファイル、控え、同意記録をリポジトリや配布物に追加しないでください。匿名IDから推測できる勤務先なども記録しません。撤回時はすべての控えで対応します。

## 再生成

[旧版](https://github.com/Josh-Temple/Miramenta/archive/950bc87df899e020afa2d7e4d959853c94e2eb5a.zip) と [新版](https://github.com/Josh-Temple/Miramenta/archive/175c9b5f890a74d3cfe059ea87eeb48db2468d70.zip) の `Miramenta.html` をそれぞれ `production/out/trial/previous/` と `production/out/trial/candidate/` に用意します。配布時のハッシュで照合します。通常のサイト構築には不要です。

リポジトリで `npm ci` を実行し、Chromiumと日本語フォント、Pythonの仮想環境を用意します。

```sh
cd production
python -m pip install -r trial/requirements.txt
node trial/export.mjs
python trial/workbook.py
node trial/test-scoring.mjs
python trial/check_workbook.py
node trial/check-ui.mjs
python trial/pack.py
```

テスト専用に生成した値と画面は `out/trial-test/` に置きます。任意で `python trial/check_workbook.py --dsoffice /path/to/dsoffice` を使うと、ローカルのLibreOfficeエンジンで12通りの模擬記録に対する集計式を再計算して照合できます。

出力は `out/Miramenta-Field-Trials-0.3.0.zip`。別の場所に展開して `START.html` を観察者用の端末で開きます。進行台本は `Protocol.pdf`、表計算版は `Review.xlsx`。参加者には該当する図鑑の画面だけを提示します。確認にはファイル名を選んで `node trial/check-ui.mjs /path/to/展開先` を使います。
