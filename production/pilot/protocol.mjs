import { groups, roster } from './trials.mjs';
const repeat = (n, html) => Array(n).fill(html).join('');
const sheet = (n, kicker, title, body) =>
  `<section><header><b>Miramenta</b><span>${kicker}</span></header><h1>${title}</h1>${body}<footer><span>パンの検証ノート　／　0.4.0　　記入前の検証手順・記録票</span><b>0${n}　/　05</b></footer></section>`;
const rubric = groups
  .map(
    (g) =>
      `<h3>${g.label}　／　${g.limit}秒　　${g.marks.join('・')}</h3><ol>${g.rubric.map((a) => '<li>' + a + '</li>').join('')}</ol>`,
  )
  .join('');
const cards = groups
  .map(
    (g, i) =>
      `<div class="card"><strong>Miramenta　／　課題 ${i + 1}</strong><small>${g.limit} 秒</small><h2>速いパンでつなぐ</h2><p class="question">${g.brief}</p><p>準備ができたら、合図のあとに画面を見て始めます。声に出して回答してください。いつでも終了できます。</p></div>`,
  )
  .join('');
const slots = roster
  .map((p) => `<tr><th>${p.id}</th><td></td><td></td><td></td><td></td><td></td><td></td></tr>`)
  .join('');
export function protocol() {
  return (
    `<!doctype html><html lang="ja"><meta charset="utf-8"><title>パンの検証ノート　／　試写と初見の試用</title>
 <style>
 @page{size:A4;margin:0}*{box-sizing:border-box}body{font:10.7pt/1.65 "Noto Sans CJK JP",sans-serif;color:#182622;margin:0;print-color-adjust:exact}
 section{position:relative;break-after:page;width:210mm;height:296.85mm;padding:13mm 16mm 19mm}section:last-child{break-after:auto}
 header,footer{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #165751;padding-bottom:1.6mm}header b{font:600 18pt Georgia,"Noto Serif CJK JP",serif}header span,footer{font-size:9pt;color:#214f4a}
 footer{position:absolute;bottom:10mm;left:16mm;right:16mm;border:0;border-top:1px solid #165751;padding-top:2mm}
 h1{font:600 21pt/1.5 "Noto Serif CJK JP",serif;margin:7mm 0 4mm}h2,h3{color:#15554e;font-size:13.2pt;margin:5mm 0 1.5mm;line-height:1.5}h3{font-size:11.5pt}
 p{margin:2mm 0}.intro{background:#e6efec;border-left:1mm solid #246b5d;padding:3mm 4mm;margin-bottom:4mm}
 ul,ol{margin:1mm 0;padding-left:6mm}li{margin-bottom:1.1mm}li::marker{color:#a13519;font-weight:bold}
 table{border-collapse:collapse;width:100%;text-align:center;font-size:9.4pt;margin:3mm 0}td,th{border:1px solid #8d9e98;padding:1.5mm}th{background:#e6efec;font-weight:600;color:#284b48}
 .raw td,.test td{height:9.4mm}.test tr:nth-child(6) th,.test tr:nth-child(6) td{border-top:2px solid #155751}
 .labels{display:grid;grid-template-columns:1fr 1fr;gap:0 7mm}
 .labels b,.fill{font-size:9.8pt;height:13mm;border-bottom:1px solid #899d94;display:block;font-weight:500;padding-top:1.6mm}
 .small{font-size:9.4pt}.card{position:relative;padding:8mm;border:1px dashed #47685d;margin:7mm 0;height:94mm}
 .card strong,.card small{color:#13584f}.card small{float:right;font:600 14pt "Noto Sans CJK JP"} .card h2{color:#1b2926;font-size:15pt;margin:4mm 0 2mm}
 .question{font-weight:500;font-size:13pt;margin:2mm 0 5mm}
 </style><body>` +
    sheet(
      1,
      '01　実機で確かめる',
      '横位置のずれを、二つの手順で調べる',
      `
 <div class="intro">狙ったタイミングに目印が入るか。まず三脚を止めて写る範囲を確かめ、次にパンの途中を測ります。上映で流れがどう見えるかは別に記録します。</div>
 <h2>1　静止させて、始点と終点を撮る</h2>
 <ul><li>周囲の空間と機材の固定を確かめ、ゆっくりした短いパンから始めます。水平・ロール・高さと、三脚の回転軸に対するレンズの位置を固定します。</li>
 <li>動かない細い縦線を目印にします。始点を0°とし、目印の方位を測って固定します。撮影中に投影中心が移動すると、近い物では視差が出ます。</li>
 <li>両端の静止画に同じ線が写る画角で試します。記録モードの有効撮像幅、実焦点距離、記録後の切り抜きや歪曲補正を確認。公称値が合わないときは既知の角度の目印で画角と主点を校正します。</li></ul>
 <h2>2　予定の動きと照合する</h2>
 <ol><li>同梱の Miramenta-Pan.html に条件を入力。「全コマのCSV」を保存します。実習の例で使う 16 ms などの上下差は実測値に置き換え、不明なら紙に「不明」と残します。</li>
 <li>同じ画角・補正で撮影。予定の F000 と撮影のどのコマを合わせたか記録します。停止中の印も残し、コマ落ちや可変フレームレートの有無を確かめます。</li>
 <li>中央行で縦線の横位置を読みます。左端を0、右端を画像幅とする連続座標です。位置が曖昧なときは読み取りを繰り返し、幅を見積もります。</li>
 <li>03_Check の START.html で設計CSVを読み込み、測定値を入力。目標線からの差と、予定した動きからの差を分けて記録します。</li></ol>
 <h2>3　独立の角度記録がある場合</h2>
 <p>雲台の角度記録を各コマの中央行の露光中点に同期させ、右を正、始点を0°として入力します。画面の目印の位置から逆算した値は独立の記録に使えません。</p>
 <p class="small">位置の予測は出力幅の半分に、画素単位の焦点距離 × tan（目印の方位 − カメラの角度）を加えた値。角度を置き換えてもずれが残るときは、同期、補正、主点、回転軸や露光中の動きも調べます。角度がない場合、動きの再現性と投影の誤差を切り分けられません。</p>`,
    ) +
    sheet(
      2,
      '02　試写の記録　／　1テイク1枚',
      '撮影条件と測定値',
      `
 <div class="labels">${['テイク番号・設計CSV', 'カメラ機種・記録モード', '実焦点距離・合焦距離・絞り', '有効撮像幅・出力寸法', '記録 fps・固定／可変・欠落', 'シャッター角・露光時間', '上下差 ms・読出し方向・根拠', '歪曲補正・電子補正・切り抜き', 'パン角・目印の方位・目印までの距離', '基準角の取り方・時刻の同期方法', 'F000 に対応する素材のコマ・総コマ数', '目標位置・許容幅・読取幅（各 ± px）'].map((s) => '<b>' + s + '</b>').join('')}</div>
 <h2>最初に静止画、次に動いている画</h2>
 <table class="raw"><thead><tr><th>始／終／コマ</th><th>読取 px</th><th>予定角 °</th><th>実測角 °</th><th>予定との差 px</th><th>実測角での差 px</th></tr></thead><tbody>${['始点・静止', '終点・静止', '', '', '', '', ''].map((label) => '<tr><td>' + label + '</td>' + repeat(5, '<td></td>') + '</tr>').join('')}</tbody></table>
 <p class="small">差は読取位置から予測位置を引き、右が正。枠外には out、未測定は空欄。露光中の流れが長い場合、像の両端の中点が露光中点の位置に一致するとは限りません。</p>
 <div class="fill">採否と根拠　／　納品画面での見え方</div><div class="fill">判断できないこと　／　次に変える条件</div>`,
    ) +
    sheet(
      3,
      '03　初見の試用　／　観察者だけが読む',
      '初めて使う人への提示と採点',
      `
 <div class="intro">実務者5人と入門者5人に一人一課題を提示する試用案です。全員がこの実習を初めて使うことを確認します。旧版との比較は行いません。</div>
 <h2>試用前に決めること</h2>
 <p>撮影設計や映像編集の実務で技法を選ぶ人を実務者、この作業を学び始めた人を入門者とします。同じ画面幅、ズーム、入力方法を用意し、ブラウザの版を控えます。支援が必要な場合は時間の扱いを事前に決めます。</p>
 <p>目的と保存期限、任意参加、中断・撤回の方法を説明します。許可のある匿名記録だけを残し、氏名、所属、映像、音声は記録しません。撤回時は該当IDの控えも削除します。</p>
 <h2>手順</h2>
 <ol><li>観察者の端末で START.html の「初見の試用を記録」を選択。参加者へは該当の課題カード1枚と、リンクで開いた実習画面だけを提示します。16コマ・緩急あり・シャッター角180°を確認。実務者は F007、入門者は F008 から開始します。</li>
 <li>カードを先に読んでもらい、開始の合図と同時に画面を見せて計時。ヒントを出さず、最初の回答が終わった時点で止めます。制限時刻までに終わらなければ時間切れ。通信・機材の不調や本人の希望で中断した場合は別に記録します。</li></ol>
 <h2>回答終了後に照らし合わせる基準</h2>${rubric}
 <p class="small">観察終了後に操作を説明します。露光時間を半分にすると、他の条件が同じなら光量も半分になります。見え方は上映条件や機材で変わります。</p>`,
    ) +
    sheet(
      4,
      '04　参加者に渡す紙',
      '課題カード',
      `<p>点線に沿って切り離し、該当する1枚だけを提示します。</p>${cards}`,
    ) +
    sheet(
      5,
      '05　観察者用　／　個人情報は記録しない',
      '初見の試用記録',
      `
 <div class="intro">同意の確認後に記入。P は実務者、N は入門者です。記録をあとで撤回できるよう本人にIDを伝えます。対応する名前の一覧は作りません。</div>
 <div class="labels"><b>端末・入力方法</b><b>画面幅・ブラウザ・版</b><b>実習の版・開始状態</b><b>保存期限・撤回受付の方法</b></div>
 <h2>一人一行。回答ありは秒数と3項目を記入</h2>
 <p class="small">状態は「回答あり」「時間切れ」「中断」のいずれか。基準を満たしたら○、満たさなければ×。<br>P　60秒　①結論　②根拠　③代案　　　N　90秒　①操作　②流れ　③位置</p>
 <table class="test"><thead><tr><th>ID</th><th>状態</th><th>秒数</th><th>①</th><th>②</th><th>③</th><th>判定</th></tr></thead><tbody>${slots}</tbody></table>
 <p>制限時間以内で3項目すべて○なら達成。時間切れと超過は未達に含めます。空欄・中断は有効件数から除き、5人分がそろうまで判定を保留します。</p>
 <p class="small">各群4人以上の達成を改訂判断の暫定の目安とします。少人数の試用のため、利用者全体の達成率や技法の効果を示す値にはなりません。</p>
 <div class="labels"><b>実務者　達成　　　人 ／ 有効　　　人</b><b>入門者　達成　　　人 ／ 有効　　　人</b></div>`,
    ) +
    '</body></html>'
  );
}
