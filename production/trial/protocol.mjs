import { tasks, plans, editions } from './study.mjs';

const section = (label, heading, content) => ({ label, heading, content });
const group = (title, html) => '<h3>' + title + '</h3>' + html;
const table = (head, rows) =>
  '<table><thead><tr>' +
  head.map((h) => '<th>' + h + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows.map((r) => '<tr>' + r.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('') +
  '</tbody></table>';
const rules = (n) => '<div class="rules">' + '<div></div>'.repeat(n) + '</div>';
const badge = (s) => '<div class="badge">' + s + '</div>';
const lead = (s) => '<p class="lead">' + s + '</p>';
const page1 = section(
  '01　／　観察者用',
  '同じ人に、二つの版を試してもらう',
  lead(
    '試すのは教材です。うまくいかなかった操作や答えが見つからなかった場面も、そのまま残します。記録は非公開で保管します。',
  ) +
    group(
      '開始前に伝えること',
      badge(
        '「図鑑のどこを改善できるかを知るため、操作にかかった時間、回答、迷った箇所を匿名で記録します。参加は自由で、理由を伝えずにいつでも中止できます。答えが分からないときは、そのままお知らせください。」',
      ) +
        '<p>保存先、閲覧できる担当者、削除日、撤回先と試行IDを伝え、同意を確認します。この調査では録音・撮影を行いません。発言の掲載や制作物の使用は別途許可を得てください。</p>',
    ) +
    group(
      '順序は先に決める',
      table(
        ['ID', '使う順', '課題の順', 'ID', '使う順'],
        Array.from({ length: 5 }, (_, i) => {
          const first = (id) => plans.filter((p) => p.pid === id && p.leg === 1);
          const p = first('P0' + (i + 1)),
            n = first('N0' + (i + 1));
          const sequence = (t) =>
            plans
              .filter((p) => p.pid === t[0].pid && p.step === 1)
              .map((p) => editions[p.edition].code + p.form)
              .join(' → ');
          return [p[0].pid, sequence(p), p.map((k) => k.name).join('・'), n[0].pid, sequence(n)];
        }),
      ) +
        '<p>北は0.2.1、南は0.3.0の配布版。Pは撮影や編集の実務者、Nは初めて使う人。A・Bは問題の組です。Pは同じ順番で各回3課題、Nは各回ひとまとめで3問です。</p>',
    ) +
    group(
      '計測の条件',
      '<ol><li>START.htmlは観察者だけが使います。参加者には該当する図鑑を、未使用のブラウザプロファイルで開きます。前の解答を引き継がないことを確かめます。</li><li>同じ機器・表示・補助機能で両版を試します。初期画面を開いてから課題文だけを読み、聞き返しに対応した後の「どうぞ」で計測を開始します。</li><li>実務は最後の回答を述べた時点、初見は3問目を選んだ時点で停止。上限は各180秒です。休憩を挟んでから2回目を始めます。正解や改善点は終了後に説明します。</li></ol>',
    ),
);

function pro(variant) {
  const form = variant ? 'B' : 'A';
  return section(
    '0' + (variant + 2) + '　／　読み上げる課題　実務 ' + form,
    '撮影・編集の相談　' + form,
    lead(
      '「映画教室」を開きます。各問の前に同じ入口に戻ります。図鑑の中は自由に移動できます。紙と電卓を両版で同じように使えます。',
    ) +
      '<p>「どの案にするか、何を根拠にしたか、制約があるときの別案をお願いします。図鑑で確認した箇所やご自身の計算もお示しください。」</p>' +
      tasks
        .slice(0, 3)
        .map((t, i) => group('課題 ' + (i + 1) + '　' + t.name, badge(t.items[variant][0]) + rules(2)))
        .join('') +
      '<p class="fine">課題1〜3は番号順に固定せず、1ページの割り付けどおりに提示します。このページだけを渡す場合は1問ずつ見えるようにします。</p>',
  );
}
const novice = section(
  '04　／　読み上げる課題　初見',
  '初めて使う人と、最初の3問',
  lead(
    '「見る練習」を開き、各章が未解答であることを確認します。初見の人には一回につき一つの組だけを提示します。',
  ) +
    tasks[3].items
      .map((t, i) =>
        group(
          '課題 ' + (i ? 'B' : 'A'),
          badge(t[0]) +
            '<p>1問目　＿＿＿＿　　2問目　＿＿＿＿　　3問目　＿＿＿＿　　経過　＿＿＿＿ 秒</p>' +
            rules(1),
        ),
      )
      .join('') +
    group(
      '2回とも終わってから尋ねる',
      '<ol><li>最初にどこを見ましたか。次にどこへ移ろうとしましたか。</li><li>迷った言葉、探しにくかった図や操作があれば教えてください。</li><li>説明のどこが判断に役立ちましたか。自分で試すなら何を変えますか。</li></ol>' +
        '<p>本人が言ったことと観察者の解釈は段を分けます。個人名や固有の案件が推測できる情報は記録しません。</p>' +
        rules(5),
    ),
);

const scoring = section(
  '05　／　観察者のみ',
  '答え合わせと判定の目安',
  lead('観察者用です。正解を伝える前に、実際の回答と確認に使った箇所を記録します。') +
    table(
      ['実務', '結論', '根拠', '代案'],
      tasks
        .slice(0, 3)
        .flatMap((t, i) => t.items.map((row, j) => [String(i + 1) + (j ? 'B' : 'A'), ...row.slice(1)])),
    ) +
    group(
      '初見の人は最初の答えを数える',
      table(
        ['組', '1問目', '2問目', '3問目'],
        [
          ['A', 'CN-017　B', 'CN-018　A', 'CN-019　B'],
          ['B', 'CN-033　A', 'CN-038　B', 'CN-034　B'],
        ],
      ),
    ) +
    group(
      '1人ずつ対応させて集計する',
      '<p>実務は3点すべて「可」で60秒以内に完了した人を数えます。課題ごとに新版で4/5名以上、かつ旧版より増えるか、同数なら両版達成者が3人以上で各人の所要時間差（新−旧）の中央値が負であることを目安とします。</p><p>初見は1版あたり15問中の正答数が低下せず、3問分の所要時間の中央値が旧版の110%以内であることを目安とします。未答は0点、時間切れは180秒で計上。中断は欠測として数え、どちらかの記録が欠けた組は集計しません。</p>' +
        badge(
          '課題ごとに5組そろうまで判断は保留です。重大な問題があれば修正と再確認を優先します。5人での傾向には問題の難しさ、2回目の慣れや計時誤差も影響します。結果の一般化や専門家認定には使えません。',
        ),
    ),
);
const notes = section(
  '06　／　記入用紙',
  '一試行の観察記録',
  lead('試行1件につき1枚。IDごとに全記録と控えを探し、撤回に対応できるようにします。') +
    table(
      ['参加者ID', '版・順', '課題・組', '同意確認', '記録の削除日'],
      [['＿＿＿＿', '＿＿＿＿', '＿＿＿＿', '□ 済', '＿＿＿＿＿＿＿']],
    ) +
    group(
      '計測',
      '<p>端末・表示条件　＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿　経過　＿＿＿＿ 秒</p><p>□ 完了　□ 時間切れ（180秒）　□ 中断　　中断の理由　＿＿＿＿＿＿＿＿＿</p>',
    ) +
    group('見た操作と最初の返答', rules(4)) +
    group(
      '採点',
      '<p>実務　　結論　可・不可　　　根拠　可・不可　　　代案　可・不可</p><p>初見　　1　A・B・未答　　　 2　A・B・未答　　　3　A・B・未答</p>',
    ) +
    group(
      '困った点を再現する',
      '<p>□ なし　□ 軽微　□ 重大　　止まった操作、画面、実際の挙動と影響</p>' + rules(3),
    ) +
    group('観察者の解釈と、次に確かめたいこと', rules(3)),
);
const extra = section(
  '07　／　技術確認用',
  '実測・査読と、利用許可の扱い',
  lead('利用者の記録から分けて、実際の撮影・編集で確かめたこと、第三者の指摘、公開できる範囲を残します。') +
    group(
      '実機での再現',
      '<p>港のドリーズームは実習ガイド8〜9ページの標的から始めます。機材、撮像面幅、補正、クロップ、撮影距離と動線の安全を確認。始点と終点で静止画を撮り、白線の中心間隔を同じ出力幅で測ります。実測が予測とどこで分かれたかを記録します。</p>' +
        '<p>音の比較はタイムラインを24.000 fps、48 kHzに合わせます。試聴用MP4と別にWAVを読み、F072の画とF060・072・084の音の中心をサンプル単位で確認します。再生機器の遅れとファイル上の切点を区別します。</p>' +
        rules(2),
    ) +
    group(
      '第三者に確認を依頼する場合',
      '<p>該当ID・版、仮定、再現手順と実際の出力を示します。撮影と編集の担当それぞれに、数値の誤り、判断できない条件、別の解決策を独立に指摘してもらいます。反対意見、未解決の点、修正後の再確認も残します。</p>' +
        rules(2),
    ) +
    group(
      '素材・発言・表示の許可を個別に管理する',
      '<p>氏名、連絡先、署名、同意の原本はこの教材の外で保管します。無記入や不明なものは非公開で扱います。第三者の権利と利用期限も確認してください。</p>' +
        table(
          ['照合ID', '範囲・媒体', '期限', '撤回確認', '公開可否'],
          Array(3).fill(['　　　', '　　　', '　　　', '　　　', '　　　']),
        ),
    ) +
    '<p class="fine">この2版比較は図鑑の試用です。追補の3DCG映像と実習室、実機撮影の評価は別の試験として扱います。</p>',
);

export function protocol() {
  const pages = [page1, pro(0), pro(1), novice, scoring, notes, extra];
  return (
    '<!doctype html><html lang="ja"><meta charset="utf-8"><title>試用の進行台本と観察記録　Miramenta</title><style>' +
    '@page{size:A4;margin:0}*{box-sizing:border-box;margin:0}body{color:#183435;font:10.6pt/1.71 "Noto Sans CJK JP",sans-serif}article{position:relative;width:210mm;height:296.6mm;padding:13mm 16mm;break-after:page}article:last-of-type{break-after:auto}header,footer{display:flex;align-items:center;justify-content:space-between;color:#075b56;font:600 9pt monospace;letter-spacing:.05em}header{border-bottom:.45mm solid;padding-bottom:4mm}header b{font:700 16pt Georgia,serif}footer{position:absolute;left:16mm;right:16mm;bottom:11mm;border-top:.2mm solid #9aafac;padding-top:3mm}h2{font:700 21pt "Noto Serif CJK JP",serif;margin:8mm 0 2mm}h3{color:#075b56;font-size:13pt;margin:5mm 0 2mm}p,ol{margin:2mm 0}ol{padding-left:7mm}li{margin:1.8mm 0}.lead{font-size:11pt;margin-bottom:5mm}.fine{font-size:9pt;margin-top:5mm}.badge{padding:3.4mm 4mm;border-left:1mm solid #075b56;background:#e8f3ef}.rules div{height:9.6mm;border-bottom:.2mm solid #90a5a0}table{border-collapse:collapse;width:100%;font:9.5pt/1.5 "Noto Sans CJK JP",sans-serif;text-align:left}th{background:#e6f1ed;color:#075b56;white-space:nowrap}td,th{padding:1.8mm 2mm;border-bottom:.2mm solid #91aea7}td:first-child{font-weight:bold;white-space:nowrap}#p5 table:first-of-type td:nth-of-type(2){width:26mm}#p5 table:first-of-type td:nth-of-type(3){width:54mm}#p5 td,#p5 th{padding:1.45mm 1.8mm}#p6 .rules div{height:8.05mm}#p7 td{height:10mm}</style>' +
    pages
      .map(
        (p, i) =>
          '<article id="p' +
          (i + 1) +
          '"><header><b>Miramenta</b><span>' +
          p.label +
          '</span></header><main><h2>' +
          p.heading +
          '</h2>' +
          p.content +
          '</main><footer><span>図鑑の試用　　0.2.1 → 0.3.0</span><span>記入後は非公開　／　' +
          (i + 1) +
          '　/　7</span></footer></article>',
      )
      .join('') +
    '</html>'
  );
}
