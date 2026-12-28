import { fmt, signed, rateName, frameId, modes, tc } from './model.mjs';
import { monitor } from './figures.mjs';

const row = (parts, tag = 'td') =>
  '<tr>' + parts.map((v) => '<' + tag + '>' + v + '</' + tag + '>').join('') + '</tr>';
const table = (titles, rows) =>
  '<table><thead>' +
  row(titles, 'th') +
  '</thead><tbody>' +
  rows.map((t) => row(t)).join('') +
  '</tbody></table>';
export function sheet(model, mode, k, decision) {
  const { settings: s, views, initial, width, height } = model;
  const v = views[mode],
    end = v.end;
  const peak = (at) => (at === null ? 'なし' : frameId(at));
  const positions = Array.from(
    new Set(
      [
        0,
        Math.floor((s.count - 1) * 0.25),
        Math.floor((s.count - 1) * 0.5),
        Math.floor((s.count - 1) * 0.75),
        s.count - 1,
        k,
        v.first,
        v.miss,
      ].filter((a) => a != null),
    ),
  ).sort((a, b) => a - b);
  const at = k > 0 && k < s.count - 1 ? k : Math.floor((s.count - 1) / 2);
  const content = (s.count === 2 ? [0, 1] : [0, at, s.count - 1])
    .map(
      (n, i) =>
        '<figure><div>' +
        monitor(model, mode, n, 'print' + i, true) +
        '</div><figcaption>' +
        frameId(n) +
        '　' +
        fmt(v.frames[n].f, 3) +
        ' mm</figcaption></figure>',
    )
    .join('');
  const settings = table(
    ['始点からの距離', 'レンズ・移動', '撮像面・出力', '再生条件'],
    [
      [
        '前景 ' + s.near + ' m',
        '開始 ' + s.start + ' mm',
        s.sw + ' × ' + s.sh + ' mm',
        rateName(s.rate) + ' fps ／ ' + s.count + 'コマ',
      ],
      [
        '背景 ' + s.far + ' m',
        s.wide + '〜' + s.tele + ' mm',
        '有効 ' + fmt(width, 3) + ' × ' + fmt(height, 3) + ' mm',
        fmt(model.duration, 4) + '秒 ／ ' + (s.ease ? '緩急あり' : '等速'),
      ],
      [
        '前景幅 ' + s.mark + ' m',
        (mode === 2 ? '比較元 ' : '移動 ') + signed(s.travel, 3) + ' m',
        s.px + ' × ' + s.py + ' px',
        mode === 1 ? '許容差は対象外' : '許容差 ' + s.tol + '%',
      ],
    ],
  );
  const shot = table(
    ['コマ', '秒', '前進＋ m', '前景まで m', '必要 mm', '設定 mm', '前景幅 px', '背景高 %'],
    positions.map((j) => {
      const r = v.frames[j];
      return [
        frameId(j),
        fmt(r.t, 4),
        signed(r.x, 3),
        fmt(r.near, 3),
        fmt(r.need, 3),
        fmt(r.f, 3),
        fmt(r.pixels, 1),
        fmt(r.bg * 100, 2),
      ];
    }),
  );
  const compare = table(
    ['案・終点', '水平画角', '垂直画角', '前景幅 px', '背景高 %', '制約開始'],
    views.map((vv, i) => {
      const f = vv.end;
      return [
        (mode === i ? '● ' : '') + modes[i],
        fmt(f.h) + '°',
        fmt(f.vert) + '°',
        fmt(f.pixels, 2),
        fmt(100 * f.bg, 2),
        peak(vv.first),
      ];
    }),
  );
  return (
    '<header><b>Miramenta　撮影設計票</b><strong id="printName"></strong></header>' +
    '<h1>' +
    modes[mode] +
    '　／　' +
    (s.travel === 0 ? '静止' : mode === 2 ? 'ズーム' : s.travel > 0 ? '前進' : '後退') +
    '</h1>' +
    '<p>' +
    decision +
    '　始点の前景幅 ' +
    fmt(initial, 2) +
    ' px。終点の変化 ' +
    signed(end.delta, 3) +
    '%。</p>' +
    '<section class="frames">' +
    content +
    '</section>' +
    settings +
    '<h2>操作の目安　／　F000を先頭とする</h2>' +
    shot +
    '<p>レンズ範囲外 ' +
    peak(v.first) +
    '　／　許容差超過 ' +
    (mode === 1 ? '対象外' : peak(v.miss)) +
    '　／　最大 ' +
    fmt(v.speed, 3) +
    ' m/s・' +
    fmt(v.rate, 3) +
    ' mm/s</p>' +
    '<p>区間 [F000, ' +
    frameId(s.count) +
    ')。選択コマ ' +
    frameId(k) +
    '　' +
    tc(k, s.rate) +
    ' NDF。ズームだけの案は、移動だけの案と同じ前景幅を狙う。</p>' +
    '<h2>同じ始点での比較　／　背景高は始点を100%とする</h2>' +
    compare +
    '<h2>試写と引き継ぎ</h2>' +
    '<p>□ 動線と補助者　　□ ピントとレンズの余裕　　□ 補正とクロップ　　□ 始点・終点の試写</p>' +
    '<p id="sampleLine">実測幅　始点 __________ px　終点 __________ px　　差 __________ %　　確認者 ______________</p>' +
    '<div id="printNote"></div>' +
    '<footer>中心投影の計算値。枠外を含む理論幅です。実際のレンズの歪曲・ブリージング・機械の追従は試写で確認します。</footer>'
  );
}
