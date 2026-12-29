import edits from './edits.json' with { type: 'json' };

export const FPS = 24,
  FRAMES = 168;
export const frame = (k) => 'F' + String(k).padStart(3, '0');
export const code = (ed) => ed.slug.slice(7);
export const durations = { J: '先行・Jカット', S: '同時', L: '後残し・Lカット' };
export const values = {
  axis: [
    ['C2', '同じ側　C2'],
    ['C3', '軸を越す　C3'],
  ],
  first: [
    [22, 'F022'],
    [24, 'F024'],
    [26, 'F026'],
  ],
  kind: [
    ['J', '先行 J'],
    ['S', '同時'],
    ['L', '後残し L'],
  ],
};
export const keyOf = ({ axis, first, kind }) => axis + 'D' + first + kind;
const index = new Map(edits.map((ed) => [code(ed), ed]));
export const initial = () => ({ pair: [index.get('C2D24S'), index.get('C2D24J')], slot: 0, k: 0 });
export function select(edit, key, v) {
  return index.get(keyOf({ ...edit, [key]: v }));
}
export function serial({ pair, slot, k }) {
  return 's1/' + pair.map(code).join('/') + '/' + slot + '/' + k;
}
export function parse(hash) {
  const m = /^s1\/(C[23]D2[246][JSL])\/(C[23]D2[246][JSL])\/([01])\/(\d{1,3})$/.exec(hash);
  if (!m || Number(m[4]) >= FRAMES) return null;
  const pair = m.slice(1, 3).map((id) => index.get(id));
  return pair.every(Boolean) ? { pair, slot: Number(m[3]), k: Number(m[4]) } : null;
}
export function delta([a, b]) {
  const diffs = [];
  if (a.axis !== b.axis) diffs.push('係員のカメラ');
  if (a.first !== b.first) diffs.push('手元の開始');
  if (a.kind !== b.kind) diffs.push('列車音の入り');
  if (!diffs.length) return 'AとBは同じ案です。一つだけ条件を変えて比べます。';
  return diffs.length === 1
    ? '違いは「' + diffs[0] + '」だけです。'
    : '異なる条件は' + diffs.join('、') + '。一つずつ戻すと原因を絞れます。';
}
export const cutAt = (ed, k) => ed.cuts.find((c) => k >= c.dest && k < c.dest + c.length);
export const short = (c) => c.source.split('-').at(-1).split('.')[0];
export const span = (a, n) => frame(a) + '–' + frame(a + n - 1);
export const describe = (ed) =>
  ed.axis +
  '（' +
  (ed.axis === 'C2' ? '同じ側' : '軸越え') +
  '）　手元 ' +
  frame(ed.first) +
  ' から　' +
  durations[ed.kind] +
  ' ' +
  frame(ed.cue);
export const cueText = (ed) =>
  '列車の画はF120。音の切替中心は' +
  frame(ed.cue) +
  '（' +
  (ed.cue / FPS).toFixed(2) +
  '秒、' +
  (ed.cue * 2000).toLocaleString('en-US') +
  'サンプル）。';
export function table(ed) {
  return (
    '<table><thead><tr>' +
    ['画と音', '素材 IN', 'OUT', '出力 IN', 'OUT']
      .map((name) => '<th scope="col">' + name + '</th>')
      .join('') +
    '</tr></thead><tbody>' +
    [...ed.cuts, { label: '時計 → 列車', first: 0, dest: 0, length: FRAMES }]
      .map(
        (c) =>
          '<tr><th scope="row">' +
          (c.source ? '<b>' + short(c) + '</b> ' + c.label : c.label) +
          '</th>' +
          [c.first, c.first + c.length, c.dest, c.dest + c.length]
            .map((k) => '<td>' + frame(k) + '</td>')
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table>'
  );
}
export function csv(ed) {
  const records = [
    [
      '案',
      'トラック',
      'ファイル',
      '素材IN',
      '素材OUT_含まない',
      '出力IN',
      '出力OUT_含まない',
      '長さ_コマ',
      'fps',
      '音の中心_コマ',
      '音の中心_48kHzサンプル',
    ],
  ];
  for (const { source, first, dest, length } of ed.cuts)
    records.push([ed.slug, 'V1', source, first, first + length, dest, dest + length, length, FPS, '', '']);
  records.push([ed.slug, 'A1', ed.mix, 0, FRAMES, 0, FRAMES, FRAMES, FPS, ed.cue, ed.cue * 2000]);
  return '\ufeff' + records.map((r) => r.join(',')).join('\r\n') + '\r\n';
}
export const prompts = {
  intention: '監督　何をいつ感じてほしいか',
  question: '上映後の最初の質問',
  direction: '撮影　二人の向きと位置関係が分かったコマ',
  gesture: '編集　指と封の位置・開始コマを選んだ理由',
  listening: '音　列車に気づいたコマと、意味が変わった場所',
  response: '上映　先に見せた案と初見の言葉',
  second: '別案を見せてからの言葉',
  decision: '作り手の解釈・採用理由・次に変えること',
};
export function notes(pair) {
  return pair.map((ed, i) => '案 ' + (i ? 'B' : 'A') + '　' + describe(ed)).join('\n') + '\n' + delta(pair);
}
export function paper({ pair, slot }) {
  const ed = pair[slot];
  // All strings in the template come from the static edit manifest. Insert
  // workshop answers separately using textContent, only when requested.
  return (
    '<header><strong>Miramenta</strong><span>短編の演出　／　CN-004・011・015</span></header>' +
    '<h1>渡すか、乗るか　<span>15分の演出ノート</span></h1>' +
    '<p>待合室から窓口、そしてホームへ。時計と列車の音が、封筒を受け取る動作にどんな意味を与えるか。</p>' +
    '<p class="pair-notes">' +
    notes(pair) +
    '</p>' +
    '<h2>案 ' +
    (slot ? 'B' : 'A') +
    ' の編集表　／　7秒・24 fps・48 kHz</h2>' +
    table(ed) +
    '<p>0起点。OUTは最初に使わないコマ。手元へは出力F096で切り替え。' +
    cueText(ed) +
    '</p>' +
    '<h2>監督 3分　→　撮影 4分　→　編集・音 4分　→　上映 4分</h2>' +
    '<p>1条件ずつ比較し、1案を説明なしで上映。何が起き、何が手掛かりになったかを聞きます。</p>' +
    Object.entries(prompts)
      .map(([name, label]) => '<section><b>' + label + '</b><p data-note="' + name + '"></p></section>')
      .join('') +
    '<footer><span>観客の言葉は同意を得て匿名で記録します。記入後の共有先を確認してください。</span><span>CG・合成環境音</span></footer>'
  );
}
