import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../scripts/reader-browser.mjs';
import { zoom, floor, split, marks, ruler, focusCards } from './diagrams.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const base = resolve(here, '..');
const out = join(base, 'out');
const kit = join(out, 'kit');
const content = JSON.parse(readFileSync(join(base, '../studio/cuts.json')));
const report = JSON.parse(readFileSync(join(out, 'proof/gauge.json')));
const media = JSON.parse(readFileSync(join(out, 'proof/media.json')));
const pages = [];
const titles = [];
const pad = (n) => String(n).padStart(2, '0');
const n3 = (k) => String(k).padStart(3, '0');
function sheet(chapter, heading, body, cls = '') {
  const p = pages.length + 1;
  pages.push(
    '<article id="p' +
      p +
      '" class="page ' +
      cls +
      '"><header><b>Miramenta<small>映画の実習室</small></b><span>' +
      chapter +
      '</span></header><main>' +
      body +
      '</main><footer><span>実習ガイド　／　試用版 0.4.0</span><span>' +
      heading +
      '</span><b>' +
      pad(p) +
      '　/　12</b></footer></article>',
  );
  titles.push(heading);
}
function shot(key, k, head, caption) {
  const src = content.sources[key];
  assert.ok(k >= 0 && k < src.frames);
  const cache = join(
    out,
    'work',
    'guide-' +
      key +
      '-' +
      k +
      '-' +
      content.edits.find((e) => e.cuts.some((c) => c.key === key)).revision +
      '.jpg',
  );
  if (!existsSync(cache)) {
    execFileSync('ffmpeg', [
      '-nostdin',
      '-v',
      'error',
      '-y',
      '-threads',
      '2',
      '-ss',
      String(k / 24),
      '-i',
      join(kit, src.path),
      '-frames:v',
      '1',
      '-vf',
      'scale=1088:612:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601',
      '-q:v',
      '2',
      cache,
    ]);
  }
  const uri = 'data:image/jpeg;base64,' + readFileSync(cache).toString('base64');
  return (
    '<figure><img alt="' +
    head +
    ' ' +
    caption +
    '" src="' +
    uri +
    '"><figcaption><b>' +
    head +
    '</b>' +
    caption +
    '</figcaption></figure>'
  );
}
const row = (...parts) =>
  '<div class="' + ['', '', 'two', 'three', 'four'][parts.length] + '">' + parts.join('') + '</div>';
const intro = (id, title, text) =>
  '<div class="eyebrow">' + id + '</div><h2>' + title + '</h2><p class="lead">' + text + '</p>';
const panel = (name, text) => '<div class="panel"><b>' + name + '</b>' + text + '</div>';
const heading = (t) => '<h3>' + t + '</h3>';
const lines = (terms, compact = false) =>
  '<div class="lines' +
  (compact ? ' compact' : '') +
  '">' +
  terms
    .map(
      (term) =>
        '<div>' +
        term
          .split('|')
          .map((k, i) => '<b' + (i ? ' class="half"' : '') + '>' + k + '</b><span></span>')
          .join('') +
        '</div>',
    )
    .join('') +
  '</div>';
function table(keys, rows, cls = '') {
  const head = keys.split('|');
  const body = rows.map((r) => r.split('|'));
  assert.ok(
    body.every((cells) => cells.length === head.length),
    keys,
  );
  return (
    '<table class="' +
    cls +
    '"><thead><tr>' +
    head.map((t) => '<th>' + t + '</th>').join('') +
    '</tr></thead><tbody>' +
    body.map((cells) => '<tr>' + cells.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('') +
    '</tbody></table>'
  );
}

const contents = [
  '港と窓口から始める',
  '前景の幅を保つレンズと移動',
  '目線の向きとカメラの位置',
  '指が触れる瞬間の切り方',
  '音が先か、画が先か',
  '同じ顔の前後を変える',
  '編集プロジェクトを開く',
  '試写で白線の幅を測る',
  '切り抜く標的・実寸と卓上',
  'ピント確認カードと計算例',
  '色合わせと試し塗りの記録',
  '撮影・編集の引き継ぎ票',
];
sheet(
  '01   /   FIELD & EDIT',
  '使い方',
  '<div class="eyebrow">CAMERA & EDITING　 /　 16 TAKES　 /　 24 FPS</div><h1>撮る前に、つないでみる。</h1>' +
    '<p class="lead">港のカメラ、窓口で渡す封筒、列車を知らせる音。5つの問いを16本の映像で試す実習ガイド。</p>' +
    '<div class="hero">' +
    shot('A', 48, 'CN-021　港のドリーズーム', 'A案のF048。幅を測る目印は、輪の下にある白い縦線の中心です。') +
    '</div>' +
    heading('最初の3分') +
    '<p>実習室で「ドリーズーム」のAを再生。最後の画で「同じコマで重ねる」を押して、境界を左から右へ動かします。白線と灯台のどちらが大きく変わるでしょうか。</p>' +
    '<div class="contents">' +
    contents
      .slice(1)
      .map((t, i) => '<a href="#p' + (i + 2) + '"><b>' + pad(i + 2) + '</b>' + t + '</a>')
      .join('') +
    '</div>' +
    '<p class="small">素材一式は展開して START.html を開きます。映像はオリジナルの3DCG、音は合成した効果音です。計算とファイルを照合した教材です。実機での撮影・試し塗り・外部査読・初見者による評価は未実施です。</p>',
  'cover',
);

const A = content.edits[0].values;
const maxError = Math.max(...Object.values(report).map((x) => x.decoded_max_px));
sheet(
  '02   /   DOLLY ZOOM',
  '港で寄る　CN-021',
  intro(
    'CN-021　 /　 CAMERA',
    '幅を保つには、どこまで寄れるか',
    '始点は35 mm、レンズは24–70 mm。4 m先の目印へ1.60 m進む案を、三つの変更案と比較します。',
  ) +
    row(
      shot('A', 95, 'A　F095', '広角端で止まり、白線の間隔も広がる。'),
      shot('C', 95, 'C　F095', '21 mmまで使い、手前の幅を保つ。'),
    ) +
    heading('変えられる条件を一つ選ぶ') +
    table('案|変えるもの|前進|始点 → 終点|幅の予測（px）|灯台高', [
      'A|当初の案|1.60 m|35 → 24 mm|560 → 640|71.3%',
      'B|移動を短く|1.20 m|35 → 24.5 mm|560 → 560|72.1%',
      'C|広角を使う|1.60 m|35 → 21 mm|560 → 560|62.4%',
      'D|構図を変える|1.60 m|40 → 24 mm|640 → 640|62.4%',
    ]) +
    '<p class="small">撮像面幅36 mm、出力幅1,920 px、標的幅1.20 m。灯台は始点から光軸方向に42 m。高さは各案の始点を100%とします。DはCより大きな前景から始まります。</p>' +
    heading('Aの96コマ　／　広角端と許容差を分けて見る') +
    zoom(A) +
    '<p class="sub">前進量を x m とすると、必要な焦点距離は 35 × (4 − x) ÷ 4 mm。24 mmで前景幅を保てるのは約1.257 mまで。必要値が広角端を下回るのはF067、幅の増加が2%を超えるのはF070です。</p>' +
    panel(
      '検算',
      '4案384コマで、フルHDの映像から読んだ幅と計算値の差は最大約' +
        maxError.toFixed(2) +
        ' px。これは同じCGセット内の照合です。実際のレンズは8ページの手順で試します。',
    ),
);

sheet(
  '03   /   SCREEN DIRECTION',
  '窓口で向き合う　CN-004',
  intro(
    'CN-004　 /　 BLOCKING',
    '相手はどちらにいるのか',
    '乗客の寄りはC1で固定。係員を撮る側を変え、二人の位置関係がどこまで伝わるかを比べます。',
  ) +
    row(
      shot('C1', 0, 'C1', '乗客は右向き。'),
      shot('C2', 0, 'C2', '係員は左向き。'),
      shot('C3', 0, 'C3', '係員は右向き。'),
    ) +
    '<div class="group space">' +
    floor() +
    '<div>' +
    shot('W', 0, 'W　奥側の全景', '左が係員、右が乗客。') +
    '<p class="small">平面図の破線は各カメラが向く方向。二人を結ぶ横線を軸に、同じ側のC1・C2と、反対側のC3・Wを区別します。係員が封筒を持つのは右手です。</p></div></div>' +
    heading('3案とも、1カットは24コマ') +
    table('案|つなぐ順番|観察すること', [
      'Same　2秒|C1 → C2|視線が向き合って見えるか。高さも確かめる。',
      'Cross　2秒|C1 → C3|二人が同じ先を見ているように読めるか。',
      'Wide　3秒|C1 → W → C3|全景が位置を説明するか。増えた1秒の効果も残す。',
    ]) +
    panel(
      '試写',
      '初めて見る人に二人の位置を描いてもらい、撮影図と照合します。役者が動く場合は、動いた後の二人を結ぶ線も描きます。',
    ) +
    lines(['位置を読めた手掛かり|採用案'], true),
);

sheet(
  '04   /   MATCH ON ACTION',
  '封筒の受け渡し　CN-011',
  intro(
    'CN-011　 /　 CUT POINT',
    '指が触れるところで、手元へ切る',
    '2秒の編集。出力F023まで引き、F024から手元の寄りです。寄りの素材をどこから使うかだけを変えます。',
  ) +
    row(
      shot('V', 23, '引き V　素材F023', '乗客の親指と封の位置を覚える。'),
      shot('Detail', 24, '手元 D　素材F024', '時間が連続する案の最初の画。'),
    ) +
    heading('出力F024に置く手元の画') +
    row(
      shot('Detail', 22, 'Repeat', '素材F022。2コマ戻す。'),
      shot('Detail', 24, 'Match', '素材F024。連続。'),
      shot('Detail', 26, 'Skip', '素材F026。2コマ進める。'),
    ) +
    '<div class="space">' +
    table('案|Vの素材区間|Dの素材区間|何が起きるか', [
      'Repeat|[0, 24)|[22, 46)|動作のF022とF023が重なる。',
      'Match|[0, 24)|[24, 48)|動作のF023の直後にF024が続く。',
      'Skip|[0, 24)|[26, 50)|動作のF024とF025が抜ける。',
    ]) +
    '</div>' +
    '<p class="small">[22, 46) はF022からF045までの24コマ。OUTは次のコマの番号です。24 fpsの2コマは約83.3 ms。V・D素材のF000はBlenderのF024に対応します。</p>' +
    panel(
      '判断',
      '時間が連続していても、寄りでは画面上の移動量が大きくなります。通常速の第一印象を先に記録し、次に金色の封がどれだけ進んだか、指が触れる順が保たれたかを確認します。',
    ) +
    lines(['滑らかに見えた案|採用する案', '指先と封の動き'], true),
);
sheet(
  '05   /   SPLIT EDIT',
  '出発を告げる　CN-015',
  intro(
    'CN-015　 /　 SOUND',
    '待合室の次の場所を、先に聞かせる',
    '音量を下げてから再生します。最初は画面を見ずに聞き、場所が変わったと感じたところを控えます。',
  ) +
    row(
      shot('Room', 71, '出力F071', '待合室の最後。'),
      shot('Platform', 24, '出力F072', '列車の最初。素材はF024から。'),
    ) +
    heading('同じ144コマに、三つの音のつなぎ方') +
    split() +
    table('案|音の中心|秒|48 kHz・0起点|切り替えで起きること', [
      'J|F060|2.5|120,000|時計の画に列車の音が入る。',
      '同時|F072|3.0|144,000|画の切点と音の中心が揃う。',
      'L|F084|3.5|168,000|列車の画に時計の音が残る。',
    ]) +
    '<p class="sub">1コマに2,000サンプル。音の切点の前後5 msずつ、計480サンプルの区間で時計を下げ、列車を上げます。Jなら119,760から120,240までが直線フェードの両端です。</p>' +
    panel(
      '編集',
      '音声の粒度で調整できる場合は「Clock」と「Train」を先頭から並べます。コマ単位でしか扱えない場合はJ・Sync・Lの合成済みWAVを使います。再生遅延とファイル内の時刻は別に記録します。',
    ) +
    lines(['聞こえた時刻|装置・再生条件'], true),
);
sheet(
  '06   /   MONTAGE',
  '挿入画と解釈　CN-033',
  intro(
    'CN-033　 /　 CONTEXT',
    '何が起きたように見えたか',
    '最初と最後に同じまばたきを含む24コマを使います。横顔の間に挟む1秒だけを取り替えます。',
  ) +
    row(
      shot('C1', 2, 'F000–023', '乗客の横顔。'),
      shot('Detail', 31, 'F024–047', '例　封筒を受け取る手。'),
      shot('C1', 2, 'F048–071', '同じ乗客の同じ横顔。'),
    ) +
    heading('間の1秒を取り替える') +
    row(
      shot('Detail', 29, 'Letter', '赤い封筒。'),
      shot('Room', 11, 'Clock', '時を刻む時計と鞄。'),
      shot('Platform', 33, 'Train', 'ホームに入る列車。'),
    ) +
    '<div class="space">' +
    table('提示順|行うこと|記録すること', [
      '01　上映|説明を隠し、一人に一案だけ見せる。|案の記号、再生回数、見え方の不具合。',
      '02　自由回答|「何が起きたと思いましたか」|できるだけ本人の言葉のまま残す。',
      '03　根拠|「どこからそう思いましたか」|表情、物、動き、結び付かなかった箇所。',
    ]) +
    '</div>' +
    panel(
      '読み方',
      '挿入画の内容と動きは一緒に変わります。読み取りが違っても原因を一つに決めつけず、無回答も残します。続けて比較する場合は、初回の記録と分けます。',
    ) +
    heading('個人が特定できる内容を残さず、記録に同意を得る') +
    lines(['案と順序|上映回数', '最初の言葉', '手掛かり・保留した点']),
);
sheet(
  '07   /   EDIT ROOM',
  '素材の整理と再編集',
  intro(
    'WORKFLOW　 /　 24.000 FPS',
    '編集データを開く',
    'ZIPをすべて展開し、01〜07のフォルダを同じ階層に保ちます。練習用の複製を作ってから切点を動かします。',
  ) +
    table(
      '使い方|開くファイル|最初に確かめるところ',
      [
        '比較する|START.html|案の違いと注目コマ。動画は手動で再生。',
        '見本のみ|07_Reference|窓口・駅・モンタージュの12本。港は01に4本。',
        '一括で編集|06_Timelines / Miramenta-Edits.blend|右上のシーン選択で16案から一つを選ぶ。',
        '別の編集ソフトへ|06_Timelines / 各案の .otio|相対パス。見失った場合は01〜03から再リンク。',
        '手で並べる|06_Timelines / Cut-list.csv|素材IN・OUTと出力IN・OUTを分けて読む。',
        '撮り直す|05_Blender / 3セット|シーンのカメラを選び、素材の開始コマに移動。',
      ],
      'tiny',
    ) +
    heading('編集で使うコマと、3Dセットのコマ') +
    table('素材の場所|カメラ|素材区間|3Dセット内の区間', [
      '01_Harbour|A・B・C・D|[0, 96)|[0, 96)',
      '02_Counter|C1・C2・C3・W|[0, 24)|[0, 24)',
      '02_Counter|V・D（手元）|[0, 52)|[24, 76)',
      '03_Platform|Room|[0, 96)|[0, 96)',
      '03_Platform|Platform|[0, 96)|[48, 144)',
    ]) +
    '<p class="small">例　ホームの素材F024はシーンのF072。Roomの[0,72)の次にPlatformの[24,96)を置きます。V1の画はBlenderのチャンネル2、A1の合成音はチャンネル1。OTIOの音声はミックス済み1本です。</p>' +
    heading('受け渡しの確認') +
    '<p>1920 × 1080、正方画素、24.000 fps。H.264、8 bit 4:2:0、BT.709、リミテッドレンジ。音の原本は48 kHz・16 bitのモノラルWAV。MP4の音は試聴用AACです。補間・自動速度調整・自動クロップの有無を点検します。</p>' +
    panel(
      '確認範囲',
      'Blender 4.3.2とOpenTimelineIO 0.18.1を使用。配布映像の全' +
        media.frames.toLocaleString('ja-JP') +
        'コマを復号し、編集見本を素材と照合しました。他の編集ソフトでは先頭と末尾を再確認してください。3Dセットの標準レンダーと配布映像では照明と色処理が異なります。',
    ),
);

sheet(
  '08   /   CAMERA TEST',
  '試写の手順　CN-021',
  intro(
    'CN-021　 /　 LOCATION TEST',
    '両端を止めて撮り、白線の幅を測る',
    '9ページの標的を使います。動線と退避場所を確認したうえで、最初は始点と終点の静止画だけを撮ります。',
  ) +
    table('設置|白線中心間|前景まで|背景まで|A・C・Dの移動|Bの移動', [
      '実寸|1,200 mm|4.00 m|42.0 m|1.60 m|1.20 m',
      '卓上 1/4|300 mm|1.00 m|10.5 m|0.40 m|0.30 m',
    ]) +
    '<p class="small">奥行きは始点の投影中心から光軸方向に測るモデル値。卓上でも焦点距離は同じです。背景距離を再現できないときは実際の値を残し、灯台高の予測をそのまま使わないでください。</p>' +
    heading('01　標的を二つ置き、同じ処理で書き出す') +
    '<p>二つの白線を同じ高さに置き、面を光軸に対して垂直にします。撮像範囲、クロップ、歪み補正、手ぶれ補正、フォーカスの条件を揃えます。レンズの投影中心はズームや合焦で動くため、距離の起点も記録してください。</p>' +
    heading('02　図鑑で左右の白線の中心を指定する') +
    '<p>「現場ノート」からCN-021を開き、試写の2枚を選択。各画の左と右を同じ高さで指定します。始点の差を a、終点の差を b とすると、変化率は 100 × (b ÷ a − 1) %。出力寸法を先に揃えます。</p>' +
    panel(
      '読み取り例',
      '560 px → 640 pxなら +14.29%。左右の読みが各端で最大1 pxずれる場合、幅は最大2 pxずれます。最小は 638 ÷ 562、最大は 642 ÷ 558。増加率は約13.5〜15.1%です。これは読みの感度を示す範囲です。',
    ) +
    heading('03　違いが残ったら一つだけ変えて再試写する') +
    table(
      '地点|レンズ・距離|左の中心 x|右の中心 x|幅（px）|変化率',
      ['始点|||||基準', '終点|||||', '再試写|||||'],
      'large',
    ) +
    lines(['補正・クロップ|出力幅', '動線・採用理由'], true) +
    '<p class="small space">静止画の両端だけでは途中のずれを見落とします。通しの試写で96コマを測れる場合は、図鑑の記入欄に幅を貼り付けて、どこで許容差を外れたかを確認します。</p>',
);

sheet(
  '09   /   A4 · 100%',
  '左右の標的　CN-021',
  '<h2 style="font-size:14pt;margin:2mm 0 1mm">左右の目印　<span class="small">A4・実際のサイズで印刷。下の線を測り、破線で切ります。</span></h2>' +
    ruler() +
    marks(),
);
sheet(
  '10   /   DEPTH OF FIELD',
  'ピント確認　PH-007',
  '<h2 style="font-size:18pt;margin-top:3mm">ピントを固定し、絞りだけを変える</h2>' +
    ruler() +
    focusCards() +
    '<p class="sub">3枚を別々に立て、横にずらして一画面に入れます。中央に合焦したまま、固定光・三脚で露光時間を補正。読む文字、仕上がり寸法、見る距離を先に決めます。</p><div class="space">' +
    table('50 mm・1.50 mに合焦|手前 1.30 m|中央 1.50 m|奥 1.70 m|許容範囲', [
      'f/2.8|94.7 µm|0 µm|72.4 µm|1.430〜1.577 m',
      'f/11|24.1 µm|0 µm|18.4 µm|1.259〜1.855 m',
    ]) +
    '</div><p class="small space">薄レンズによる幾何学的なぼけの直径。仮の許容錯乱円は30 µm。回折・収差・画像処理を省いた計算です。縞は観察用です。印刷つぶれ、偽解像、画面端の像の違いを確認し、実際の文字でも判断してください。</p>',
);
const grey = [40, 105, 155, 190, 210, 220];
const swatch = (rgb, white, label) =>
  '<span style="background:rgb(' +
  rgb.join(',') +
  ');color:' +
  (white ? 'white' : 'black') +
  '">' +
  label +
  '</span>';
const greys = grey.map((v) => swatch([v, v, v], v < 128, v)).join('');
const red = grey
  .map((v, i) =>
    swatch(
      [167, 62, 36].map((n) => Math.round(v * 0.55 + n * 0.45)),
      i < 3,
      '',
    ),
  )
  .join('');
sheet(
  '11   /   COLOUR & MATERIALS',
  '色と塗膜の記録　CN-006・PT-002',
  intro(
    'CN-006　 /　 MATCH',
    'グレーを揃えた後、商品をもう一度見る',
    '同じ仕上げを加える前に、基準とする画を決めます。商品だけ別の光を受けていれば、グレーを合わせても差が残ります。',
  ) +
    table(
      '照合する画|グレー RGB|瓶 RGB|ラベル RGB|クリップ・照明',
      ['A　基準||||', 'B　補正前||||', 'B　補正後||||', 'C　別の光||||'],
      'large',
    ) +
    lines(['入力・作業・表示空間', '変換名・版|測定箇所'], true) +
    '<p class="small space">表示条件とレンジを揃え、同じ範囲を計測。波形で明暗とクリップを、ベクトルスコープで色相の偏りを確かめます。実物の中性板を撮る場合は表面の反射や色かぶりも記録します。</p>' +
    '<div class="redline"></div><div class="eyebrow" style="margin-top:2mm">PT-002　 /　 GLAZE</div>' +
    '<h2 style="font-size:17pt">上塗りを通して、どの境界まで読めるか</h2>' +
    '<div class="swatch">' +
    greys +
    '</div><div class="swatch">' +
    red +
    '</div>' +
    '<p class="small space">上は下地の灰色、下は赤褐色 (167, 62, 36) を45%重ねたsRGB符号値の例。印刷色は測色の基準には使えません。45%は画面上の計算条件です。実物の配合は製品の仕様と安全表示に従います。</p>' +
    '<p class="sub">同じ下地の試験片に未塗布の帯を残します。乾燥時間と光を揃え、同じ距離から境界の残り方を比べます。乾燥前に判断した場合は、その時刻も記入します。</p>' +
    lines(
      ['下地・顔料番号|媒材', '塗布量・回数|乾燥時間', '光源・角度|観察距離', '読めた境界・残す差'],
      true,
    ),
);
sheet(
  '12   /   HANDOVER',
  '撮影・編集の引き継ぎ票',
  intro(
    'TAKE LOG　 /　 01',
    '採用案と、次に確かめること',
    '1枚に一つの問い。測定値、見た人の言葉、採用理由を分けて残します。テスト素材や個人情報を公開フォルダに含めないでください。',
  ) +
    lines(['案件・カット|日付・版', '決めたいこと', '固定する条件', '一つだけ変える条件']) +
    heading('撮影と仕上がり') +
    lines(['撮像範囲・レンズ|合焦距離', '絞り・露光・照明|補正', '出力寸法・色空間|fps・音声Hz'], true) +
    heading('素材と切点　／　INを含み、OUTを含まない') +
    table(
      '案|ファイルと版|素材 IN → OUT|出力 IN → OUT|音の中心・備考',
      ['A||||', 'B||||', 'C||||'],
      'blank',
    ) +
    heading('判定と引き継ぎ') +
    lines(
      [
        '目印・基準値|実測値と単位',
        '試写の第一印象',
        '採用案・別案を使う条件',
        '残った不確かさと再確認先',
        '共有・利用許諾の範囲|確認者・日付',
      ],
      true,
    ) +
    '<p class="small space">□ 元素材と編集データが再接続できる　　□ 最初と最後のコマを確認　　□ 音量と音の切点を確認<br>□ 実際の納品条件で確認　　□ 配布の権利と同意を確認　　□ 未確認事項を明記</p>',
);

const css = readFileSync(join(here, 'guide.css'), 'utf8');
function documentFor(title, contents) {
  return (
    '<!doctype html><html lang="ja"><meta charset="utf-8"><title>Miramenta　' +
    title +
    '</title><style>' +
    css +
    '</style><body>' +
    contents +
    '</body></html>'
  );
}
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    locale: 'ja-JP',
    offline: true,
    viewport: { width: 1100, height: 1200 },
  });
  await page.emulateMedia({ media: 'print' });
  async function output(file, title, items) {
    await page.setContent(documentFor(title, items.join('')));
    const problems = await page.evaluate(async () => {
      await document.fonts.ready;
      const errors = [];
      const report = Array.from(document.querySelectorAll('.page')).map((a, i) => {
        const foot = a.querySelector('footer').getBoundingClientRect();
        const last = a.querySelector('main').getBoundingClientRect();
        const spare = ((foot.top - last.bottom) * 25.4) / 96;
        if (spare < 1.5) errors.push([a.id, 'bottom margin', spare]);
        for (const el of a.querySelectorAll('th,td,header,main,p,figcaption,.lines>div,.contents a')) {
          if (el.scrollWidth > el.clientWidth + 1)
            errors.push([a.id, 'horizontal overflow', el.textContent.slice(0, 45)]);
        }
        return a.id + ' ' + spare.toFixed(1);
      });
      for (const im of document.images) if (!im.naturalWidth) errors.push(['missing image', im.alt]);
      return { errors, report };
    });
    console.log('mm before footer:', problems.report.join('  '));
    const draft = process.argv.includes('--draft');
    if (!draft) assert.deepEqual(problems.errors, []);
    const dest = draft ? join(out, 'proof', file.split('/').at(-1)) : join(kit, file);
    await page.pdf({
      path: dest,
      preferCSSPageSize: true,
      printBackground: true,
      outline: true,
      tagged: true,
    });
    if (draft) console.log(problems.errors);
    return dest;
  }
  const name = 'Miramenta-Shoot-Guide.pdf';
  const guide = await output(name, '撮影・編集 実習ガイド', pages);
  if (!process.argv.includes('--draft')) {
    for (const [i, name] of [
      [8, '01-Gauge'],
      [9, '02-Focus'],
      [10, '03-Colour'],
      [11, '04-Take'],
    ]) {
      await output('04_Charts/' + name + '.pdf', titles[i], [pages[i]]);
    }
    const web = join(base, '../public/studio');
    mkdirSync(web, { recursive: true });
    copyFileSync(guide, join(web, name));
  }
} finally {
  await browser.close();
}
