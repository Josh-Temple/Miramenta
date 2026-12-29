// Widths refer to the same two marks at the same output resolution.
// Samples may be sparse. Never infer a missing observation by interpolation.
import { frameId, defaults, harbour, modes, rates, tc, parse, plan, serialize } from './model.mjs';

const sampleHeader =
  'CG案,コマ番号_0起点,図鑑の予測幅_px,Blender投影幅_px,左の白線中心_px,右の白線中心_px,復号したCGの幅_px,復号幅と予測幅の差_px,灯台高_投影計算_pct,広角制約,許容差超過';
const invalid = (message) => {
  throw new RangeError(message);
};
const numeric = (x) => /^(?:\d{1,6}(?:\.\d{1,6})?|\.\d{1,6})$/.test(x);
export function matchingStudy(s, mode) {
  if (mode !== 0) return null;
  const entry = Object.entries(harbour).find(([, delta]) => {
    const expected = { ...defaults, ...delta };
    return Object.keys(expected).every((key) => key === 'tol' || s[key] === expected[key]);
  });
  return entry?.[0] ?? null;
}
export function readMarks(raw, s, mode, archive) {
  if (raw.length > 2 * 1024 * 1024) invalid('2 MB以内のデータを指定してください。');
  const rows = raw
    .trim()
    .split(/\r\n?|\n/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (!rows.length) invalid('始点と終点を含む、コマ番号と前景幅を入力してください。');
  if (rows[0] === title.join(',')) return readReport(rows, s, mode, archive);
  const study = rows[0] === sampleHeader;
  if (study || /^コマ[, \t]+前景幅_px$/.test(rows[0])) rows.shift();
  if (rows.length > s.count) invalid('測定行がコマ数より多くなっています。コマ番号は重複できません。');
  const take = study ? matchingStudy(s, mode) : null;
  if (study && !take) invalid('実習映像のCSVは、対応する港 A〜D の「幅を保って移動」で読み込めます。');
  const samples = new Map();
  for (const [index, row] of rows.entries()) {
    const parts = study ? row.split(',') : row.replaceAll('，', ',').split(/\s*,\s*|\s+/u);
    const ktext = parts[study ? 1 : 0] ?? '',
      width = parts[study ? 6 : 1] ?? '';
    const where = '測定行 ' + (index + 1) + '。';
    if (parts.length !== (study ? 11 : 2) || !/^F?\d{1,5}$/i.test(ktext) || !numeric(width))
      invalid(
        where + '「0,560」のように、コマ番号と幅の2列にしてください。計算表のCSVは測定値として使えません。',
      );
    const k = Number(ktext.replace(/^f/i, '')),
      w = Number(width);
    if (k >= s.count) invalid(where + 'コマ番号は0から' + (s.count - 1) + 'までです。');
    if (w <= 0 || w > s.px) invalid(where + '幅は0より大きく、出力幅の' + s.px + ' px以内にしてください。');
    if (samples.has(k)) invalid(where + frameId(k) + ' が重複しています。');
    if (study && (parts[0] !== take || archive[take]?.[k] !== w))
      invalid(where + '港 ' + take + ' の配布データと一致しません。条件やファイルを確認してください。');
    samples.set(k, w);
  }
  if (!samples.has(0) || !samples.has(s.count - 1))
    invalid('始点 F000 と終点 ' + frameId(s.count - 1) + ' の値が必要です。');
  if (study && samples.size !== s.count) invalid('実習映像のCSVは96コマすべてを指定してください。');
  return { take, samples: new Map([...samples].sort(([a], [b]) => a - b)) };
}

export function compare(model, mode, input, edge) {
  const { settings: s, views } = model;
  const { take, samples } = input;
  if (!Number.isFinite(edge) || edge < 0 || edge > 10 || Math.round(100 * edge) / 100 !== edge)
    invalid('各端の読み取り幅は0〜10 pxの範囲で小数2桁まで指定します。');
  const a = samples.get(0),
    margin = 2 * edge;
  if (a <= margin)
    invalid('始点の前景幅が小さく、倍率の上限を決められません。大きな目印で測り直してください。');
  const records = [],
    fixed = mode === 1;
  const first = { out: null, unsure: null };
  let worst = null;
  for (const [k, b] of samples) {
    const r = views[mode].frames[k];
    if (r.pixels > s.px + 1e-6)
      invalid(frameId(k) + ' の計算幅が画面を超えます。両方の目印が入る条件で照合してください。');
    // Hold compares against a constant width. Both other plans target the
    // fixed-lens dolly. Use the measured first width as the common scale.
    const target = mode === 0 ? 1 : s.near / (s.near - r.offset);
    const percent = (scale) => 100 * (scale / target - 1);
    const error = percent(b / a);
    // Each centre can be misplaced by ±edge. The first frame is compared with
    // itself. Its ratio is exactly 1 even when the two readings are uncertain.
    const lo = k === 0 ? 0 : percent(Math.max(0, b - margin) / Math.min(s.px, a + margin));
    const hi = k === 0 ? 0 : percent(Math.min(s.px, b + margin) / (a - margin));
    const limit = s.tol + 1e-8;
    const state = fixed
      ? '対象外'
      : lo > limit || hi < -limit
        ? '範囲外'
        : lo >= -limit && hi <= limit
          ? '範囲内'
          : '境界';
    if (state === '範囲外') first.out ??= k;
    if (state === '境界') first.unsure ??= k;
    const diff = b - r.pixels;
    const item = { k, b, target: a * target, predicted: r.pixels, diff, error, lo, hi, state };
    if (!worst || Math.abs(diff) > Math.abs(worst.diff) + 1e-8) worst = item;
    records.push(item);
  }
  const end = records.at(-1);
  return { records, first, worst, a, end, edge, take, full: records.length === s.count };
}

const title = [
  '出所',
  '案',
  'コマ_0起点',
  '時刻_NDF',
  'fps分子',
  'fps分母',
  '出力幅_px',
  '出力高_px',
  '読取幅_各端_px',
  '測定幅_px',
  '計算幅_px',
  '測定引く計算_px',
  '測定始点基準の目標_px',
  '目標誤差_pct',
  '誤差下限_pct',
  '誤差上限_pct',
  '許容差_pct',
  '判定',
  '前景距離_始点_m',
  '背景距離_始点_m',
  '目印幅_m',
  '比較元移動量_m',
  '開始_mm',
  '広角端_mm',
  '望遠端_mm',
  '有効撮像幅_mm',
  '有効撮像高_mm',
  'コマ数',
  '移動補間',
];
export function measurementCSV(model, mode, result) {
  const { settings: s } = model;
  const rows = result.records.map((r) => [
    result.take ? '港CG ' + result.take : '入力値',
    modes[mode],
    r.k,
    tc(r.k, s.rate),
    ...rates[s.rate].slice(0, 2),
    s.px,
    s.py,
    result.edge,
    ...[r.b, r.predicted, r.diff, r.target, r.error, r.lo, r.hi].map((v) => v.toFixed(6)),
    mode === 1 ? '' : s.tol,
    r.state,
    s.near,
    s.far,
    s.mark,
    s.travel,
    s.start,
    s.wide,
    s.tele,
    model.width.toFixed(6),
    model.height.toFixed(6),
    s.count,
    s.ease ? '緩急' : '等速',
  ]);
  return '\ufeff' + [title, ...rows].map((row) => row.join(',')).join('\r\n') + '\r\n';
}

// This two-column format deliberately does not assert a camera setup.
export function rawCSV(result) {
  return (
    '\ufeffコマ,前景幅_px\r\n' +
    result.records.map(({ k, b }) => k + ',' + b.toFixed(6).replace(/\.?0+$/, '')).join('\r\n') +
    '\r\n'
  );
}
function checkOrigin(input, take, s, mode, archive) {
  if (take === null) return;
  if (
    typeof take !== 'string' ||
    take !== matchingStudy(s, mode) ||
    input.samples.size !== s.count ||
    [...input.samples].some(([k, w]) => archive[take]?.[k] !== w)
  )
    invalid('港のCG映像の測定例と一致しません。撮影条件とデータを確認してください。');
  input.take = take;
}
// Accept our 29-column report only under the same effective geometry. Derive
// all predictions and decisions again. Do not import them as observed values.
function readReport(rows, s, mode, archive) {
  const fail = () =>
    invalid(
      '照合結果の撮影条件・案または内容が一致しません。元の設定入りHTMLで開くか、設定と測定値を保存したJSONを選んでください。',
    );
  if (rows.length < 3 || rows.length > s.count + 1) fail();
  const list = rows.slice(1).map((row) => row.split(','));
  if (list.some((p) => p.length !== title.length || !/^\d+$/.test(p[2]) || !numeric(p[9]))) fail();
  const [source] = list[0];
  const take = source === '入力値' ? null : source.slice(4);
  const input = readMarks(list.map((r) => [r[2], r[9]].join(',')).join('\n'), s, mode, archive);
  checkOrigin(input, take, s, mode, archive);
  const edge = Number(list[0][8]);
  const m = plan(s);
  const result = compare(m, mode, input, edge);
  if (measurementCSV(m, mode, result).trim() !== rows.join('\r\n')) fail();
  return { ...input, edge };
}
const format = 'miramenta/observations/1';
export function sessionFile(model, mode, k, result) {
  return (
    JSON.stringify(
      {
        format,
        shot: serialize(model.settings, mode, k),
        edge: result.edge,
        take: result.take,
        samples: result.records.map(({ k, b }) => [k, b]),
      },
      null,
      2,
    ) + '\n'
  );
}
export function readSession(raw, archive) {
  const fail = () => invalid('再開ファイルを読み取れません。撮影設計票で保存したJSONを選んでください。');
  if (typeof raw !== 'string' || raw.length > 2097152) fail();
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    fail();
  }
  if (
    !data ||
    data.format !== format ||
    Object.keys(data).sort().join(',') !== 'edge,format,samples,shot,take'
  )
    fail();
  const shot = parse(data.shot);
  if (!shot || !Array.isArray(data.samples) || data.samples.length > shot.settings.count) fail();
  const { settings, mode } = shot;
  const text = data.samples
    .map((r) => {
      if (!Array.isArray(r) || r.length !== 2 || !r.every(Number.isFinite)) fail();
      return r.join(',');
    })
    .join('\n');
  const input = readMarks(text, settings, mode, archive);
  checkOrigin(input, data.take, settings, mode, archive);
  compare(plan(settings), mode, input, data.edge);
  return { shot, input, edge: data.edge, text };
}
