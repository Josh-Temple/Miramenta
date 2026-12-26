// The cinema edition reuses the published articles, images, glossary and answers.
// Two field exercises regroup the films from the original interdisciplinary lessons.
export function filmEdition(entries, lessons, glossary) {
  const ids = (...nums) => nums.map((n) => 'CN-' + String(n).padStart(3, '0'));
  const unit = (id) => lessons.find((l) => l.id === id);
  return {
    entries: entries.filter((e) => e.discipline === 'cinema'),
    lessons: [
      unit('camera'),
      {
        id: 'staging',
        titleJa: '奥行きと視線を演出する',
        coverId: 'CN-003',
        ids: ids(7, 5, 9, 8, 1, 2, 3, 10),
        introJa: 'カップと入口の人、どちらを先に見る？　画の大きさや角度、重なりとピントを調整します。',
        observeJa:
          '一枚の紙で入口を隠し、次は手前のカップを隠す。残った画だけを使って「誰かが来た」と伝えられる？　見せる順番を二つの枠に描いてみる。',
        projectJa:
          '机の小物に気を取られている間に、奥で扉が開く場面を撮る。手前と奥を同時に見せる版と、手前から奥へピントを送る版をつくる。ピントを動かせない場合は手前の物を動かして奥を見せよう。',
        reflectJa:
          '扉の動きに気づいたのは何秒目？　奥に気づいてから手前へ視線が戻ったなら、どの形や色に引かれた？',
      },
      unit('viewpoint'),
      {
        id: 'connection',
        titleJa: '画と音で場所をつなぐ',
        coverId: 'CN-015',
        ids: ids(4, 12, 11, 13, 14, 6, 16, 15),
        introJa: '画面の外へ伸びる視線や影、先に聞こえる音。離れた二つの画を結ぶ合図を探します。',
        observeJa:
          '待合室の時計とホームの時計を丸で囲む。映像と音を二本の線で描き、ホームの映像に替わる縦線より少し前に、列車の音が始まる位置を記す。',
        projectJa:
          '時計の見える部屋と、窓の外を別々に撮る。外の音を自分で録り、窓の外へ切り替える半秒前から流す。今度は切り替えから半秒後まで部屋の音を残す。映像の編集点は動かさない。',
        reflectJa:
          '窓の外の気配を先に感じたのはどちら？　音を消しても二つの空間がつながる形や動きが残っている？',
      },
      unit('editing'),
    ],
    glossary: glossary
      .filter((g) => g.discipline === 'cinema')
      .map((g) => ({ ...g, entryIds: g.entryIds.filter((id) => id.startsWith('CN-')) })),
  };
}

export const worksheets = [
  ['plan', 'カメラの動線'],
  ['axis', '会話の撮影位置'],
  ['cut', 'カット表'],
];
export function worksheet(key, { byId, chapterLink, picture, link }) {
  const blank = (name) => '<div><h3>' + name + '</h3><div class="draw-box"></div></div>';
  const question = (text) => '<p class="answer-line">' + text + '</p>';
  if (key === 'plan')
    return `
    <p>主役を決め、どこから何を見せるかを二枚の枠に描きます。次に、床の上の配置を真上から描き、カメラの進む方向とレンズの向きを別の矢印で記入しましょう。</p>
    <div class="duo">${blank('始点　最初に見せたいもの')}${blank('終点　最後まで残すもの')}</div>
    <h3>平面図　● 主役　△ カメラ　→ 動く方向</h3>
    <div class="draw-box graph-paper"></div>
    ${question('撮影距離　始点　　　　　　 m　終点　　　　　　 m　／　焦点距離　　　　　 mm')}
    ${question('時間配分　始点で　　　秒止める　＋　　　秒動かす　＋　終点で　　　秒止める')}
    ${question('実際に撮って、背景に重なったもの')}${question('次のテイクで一つだけ変えること')}
    <p class="fine">ヒント　${link('CN-017', 'パン')}　／　${link('CN-020', '回り込み')}　／　${link('CN-021', 'ドリーズーム')}　／　${chapterLink('camera')}</p>`;
  if (key === 'axis')
    return `
    <p>二人の間に物を一つ置きます。下の図に、二人を撮るカメラと一人ずつを撮るカメラを描き入れます。まずは破線の手前だけを使い、どちらにレンズを向けるかも示しましょう。</p>
    <svg class="paper-map" viewBox="0 0 640 230" aria-label="乗客が左、係員が右。二人を結ぶ線が中央にある平面図。">
    <path d="M12 115H628" stroke="#755f4b" stroke-dasharray="5 5"/>
    <rect x="278" y="68" width="84" height="94" fill="none" stroke="#9d8f79"/>
    <g fill="#232b29"><circle cx="195" cy="115" r="11"/><path d="M204 109L216 115L204 121Z"/>
    <circle cx="445" cy="115" r="11"/><path d="M436 109L424 115L436 121Z"/></g>
    <g font-size="14" text-anchor="middle"><text x="195" y="94">乗客</text><text x="445" y="94">係員</text><text x="320" y="104">机</text><text x="320" y="215">手前</text></g></svg>
    <div class="duo">${blank('乗客の顔と目線の矢印')}${blank('係員の顔と目線の矢印')}</div>
    ${question('二人の画で、画面の左に立つのは誰？')}${question('差し出す物は画面のどちらから入る？')}
    ${question('片方だけ破線の反対側に移すと、どこで向きが変わる？')}${question('線を越える様子を一続きに見せるなら、どう動く？')}
    <p class="fine">ヒント　${link('CN-004', '180度ルール')}　／　${link('CN-025', '肩越し')}　／　${link('CN-027', '切り返し')}　／　${chapterLink('viewpoint')}</p>`;
  const face = byId.get('CN-033').study;
  const [hall, letter, departure] = face.inserts;
  const stills = [byId.get('CN-021').study, hall, byId.get('CN-025').study, face, letter, departure];
  return `
    <p>「最終便」の素材から4枚を選び、全96コマの短編を二通り作ります。1秒は24コマ。案 A は全部1秒、案 B は同じ順で尺だけを変えます。次は長さを戻して順番だけを変えましょう。</p>
    <div class="paper-bin">${stills.map((img, i) => `<figure>${picture(img)}<figcaption>${i + 1}　${['港', '待合室', '係員', '乗客', '封筒', '出航'][i]}</figcaption></figure>`).join('')}</div>
    <table><thead><tr><th>順</th><th>素材番号</th><th>案 A</th><th>案 B</th><th>このカットで伝えること</th></tr></thead>
    <tbody>${[1, 2, 3, 4].map((i) => `<tr><td>${i}</td><td></td><td>24 コマ</td><td>　　 コマ</td><td></td></tr>`).join('')}</tbody></table>
    ${question('最後の一枚を見たとき、乗客はどこにいると思った？')}${question('そう思った根拠はどのカットにある？')}
    <p class="fine">生成作例　／　${link('CN-033', 'クレショフ効果')}　／　${link('CN-040', '編集リズム')}　／　${chapterLink('editing')}</p>`;
}
