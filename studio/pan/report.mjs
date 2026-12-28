import { fmt, signed, frameId as F, rateName, tc } from '../plan/model.mjs';
import { labels } from './model.mjs';

export const pos = (r, s) => (r?.x != null ? fmt((100 * r.x) / s.width, 2) + '%' : '枠外');
export const interval = (v) => v.bands.map(([a, b]) => (a === b ? F(a) : F(a) + '〜' + F(b))).join('、');
const frame = (r) => (r ? F(r.k) : '該当なし');
const peak = (v) => fmt(Math.abs(v.step.next)) + ' px';
export function instruction(v) {
  const { o, s, goal, first } = v;
  if (!first)
    return [
      '画面内に灯台の中心があるコマがありません',
      '始点・終点の向きと画角を確認します。速いパンでは露光中だけ横切る場合もあります。',
    ];
  if (!goal)
    return [
      '灯台の中心が入るのは' + frame(first),
      '指定位置に達した中心軸が写るコマはありません。パン角を広げるか、目標線の位置や尺を見直します。',
    ];
  if (!goal.k)
    return [
      '始点ですでに目標線に届いています',
      '最初の横位置は左端から' + pos(goal, s) + '。もっと遅く見せるには、灯台との方位差を広げてください。',
    ];
  return [
    '合図の' + goal.k + 'コマ前から振り始める',
    frame(first) +
      'で灯台の中心が入り、' +
      frame(goal) +
      'で目標線（左から' +
      fmt(s.aim) +
      '%）に届きます。振り始めから約' +
      fmt(goal.k / o.fps, 3) +
      '秒。輪郭や光が見え始める時刻は別に試写で確認します。',
  ];
}
export function table(models, selected) {
  const rows = [
    ['灯台の中心が入る', (v) => frame(v.first)],
    ['目標線に届く', (v) => frame(v.goal)],
    ['最大のコマ間移動', (v) => peak(v)],
    ['露光中の流れの最大', (v) => fmt(v.flow.blur) + ' px'],
    ['上下差の絶対値の最大', (v) => fmt(Math.abs(v.lean.skew)) + ' px'],
    ['移動上限を守る最短尺', (v) => (v.needed ? v.needed + 'コマ' : '2400超')],
  ];
  const sel = (i) => (i === selected ? ' class="chosen"' : '');
  return (
    '<table class="pan-table" aria-label="振り方別の予測"><thead><tr><th scope="col">比較する量</th>' +
    labels.map((name, i) => '<th scope="col"' + sel(i) + '>' + name + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows
      .map(
        ([name, value]) =>
          '<tr><th scope="row">' +
          name +
          '</th>' +
          models.map((v, i) => '<td' + sel(i) + '>' + value(v) + '</td>').join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table>'
  );
}
export const cursor = (s, k) => 66 + (506 * k) / (s.count - 1);
export function chart(models, k) {
  const v = models[1],
    s = v.s;
  const top = Math.max(0.01, Math.abs(v.step.next) * 1.1);
  const y = (q) => 191 - (160 * Math.abs(q)) / top;
  // The step belongs to the current frame, ending just before the next one.
  const lines = models.map((m) =>
    m.rows
      .slice(0, -1)
      .map((r, i) => (i ? 'V' : 'M66 ') + y(r.next).toFixed(2) + 'H' + cursor(s, r.k + 1).toFixed(2))
      .join(''),
  );
  const mark = cursor(s, k);
  const overall = labels.map((name, i) => name + 'の最大移動 ' + peak(models[i])).join('、');
  return `<svg role="img" aria-label="中央でのコマ間移動。横軸はコマ、縦軸は画素数。可動の縦線が選択中のコマ。${overall}" viewBox="0 0 602 241" xmlns="http://www.w3.org/2000/svg">
  <g style="font:17px var(--mono);fill:var(--soft)">
    <text x="66" y="21">px</text><text x="66" y="220">F000</text>
    <text x="572" y="220" text-anchor="end">${F(s.count - 1)}</text>
    ${[0, 0.5, 1].map((t) => `<path d="M66 ${y(top * t)}H572" stroke="var(--line)" fill="none"/><text x="58" y="${y(top * t) + 6}" text-anchor="end">${fmt(top * t, top < 1 ? 3 : top < 100 ? 1 : 0)}</text>`).join('')}
    <path d="${lines[1]}" stroke="var(--accent)" stroke-width="3.4" fill="none"/>
    <path d="${lines[0]}" stroke="var(--pine)" stroke-width="3.4" stroke-dasharray="9 5" fill="none"/>
    <line id="rail" x1="${mark}" x2="${mark}" y1="28" y2="193" stroke="var(--ink)" stroke-width="2"/>
    <text id="railLabel" x="319" y="220" fill="var(--ink)" text-anchor="middle">${F(k)}</text>
  </g></svg>`;
}
export function shortText(v) {
  const { s, needed, o } = v;
  if (!needed) return '上限内に収めるには2,400コマを超えます。角度を小さくするか、広い画角を試します。';
  const delta = needed - s.count;
  return (
    '最短' +
    needed +
    'コマ（' +
    fmt(needed / o.fps, 3) +
    '秒）。' +
    (delta > 0 ? 'あと' + delta + 'コマ延ばすと、' : '今の尺で') +
    '中央の移動が上限に収まります。'
  );
}
export function bandText(v) {
  const list = interval(v);
  return list
    ? list + 'が候補です。前後を再生し、止まり際の戻りも確認します。'
    : '下限に届くコマはありません。尺を短くするか、シャッター角を広げて試します。';
}
// All interpolated values below come from validated numbers and local drawings.
// Scene and note fields are inserted separately using textContent.
export function sheet(models, selected, k, images) {
  const m = models[selected],
    { s, o, rows } = m,
    r = rows[k];
  const times = instruction(m);
  const next = r.next == null ? '次コマなし' : signed(r.next) + ' px';
  return `<header><b>Miramenta　パンとシャッター</b><span>CN-017 ・ 024 ・ 032　／　撮影設計票</span></header>
 <h1 id="printName"></h1>
 <p class="stamp">${labels[selected]}　 ${signed(s.turn)}° ・ ${s.count}コマ ・ ${rateName(s.rate)} fps ・ ${fmt(s.count / o.fps, 3)}秒　／　${F(k)}　${tc(k, s.rate)} NDF</p>
 <p>${fmt(s.lens)} mm　有効幅 ${fmt(s.gate, 3)} mm　水平画角 ${fmt(2 * o.half)}°　横 ${s.width} px　灯台まで ${fmt(s.beacon)}°　目標 ${fmt(s.aim)}%</p>
 <p>シャッター角 ${fmt(s.shutter)}°　露光 ${fmt((1000 * o.exposure) / o.fps, 3)} ms　上下の時間差 ${signed(s.scan, 3)} ms（下が遅いと正）</p>
 <div class="photos">${images.map((url, i) => `<figure><img alt="港の模式図" src="${url}"><figcaption>${i ? '各行の露光を反映した近似' : '中央行の露光中点での瞬間図'}　／　${F(k)}</figcaption></figure>`).join('')}</div>
 <p>向き ${signed(r.a, 3)}°　灯台 ${pos(r, s)}　次へ ${next}　露光中 ${fmt(r.blur)} px　下端−上端 ${signed(r.skew)} px</p>
 <p class="call"><b>${times[0]}</b>　${times[1]}</p>
 <h2>コマ間の移動と露光中の流れ</h2>
 <div class="pan-grid"><figure>${chart(models, k)}<figcaption>実線　緩急あり　／　破線　等速</figcaption></figure>${table(models, selected)}</div>
 <p>移動の上限 ${s.stepLimit} px　${shortText(m)}</p>
 <p>流れの下限 ${s.streak} px　${interval(m) || '該当なし'}。二つの数値は試写用の仮定です。</p>
 <h2 class="hand">試写・引き継ぎ</h2>
 <p class="record" id="printMemo"></p>
 <p>確認したテイクとコマ　________________________　採否・次の変更　____________________________</p>
 <p class="foot">0起点。始点の向きから右が正。線の移動と流れは、そのコマで画面中央に来る静止した縦線についての投影値です。灯台の判定は中央行の露光中点を使用。動きの読みやすさと切点は納品サイズ・実際の速度で確認します。</p>`;
}
