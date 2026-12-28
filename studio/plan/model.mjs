// Rectilinear, centred pinhole. Distances in metres from the projection
// centre along the optical axis. Focal length and active gate are in mm.
export const rates = [
  [24000, 1001, 24],
  [24, 1, 24],
  [25, 1, 25],
  [30000, 1001, 30],
  [30, 1, 30],
  [48, 1, 48],
  [50, 1, 50],
  [60000, 1001, 60],
  [60, 1, 60],
];
export const modes = ['幅を保って移動', '焦点距離を固定して移動', '位置を固定してズーム'];
export const defaults = {
  near: 4,
  far: 42,
  mark: 1.2,
  travel: 1.6,
  start: 35,
  wide: 24,
  tele: 70,
  sw: 36,
  sh: 20.25,
  px: 1920,
  py: 1080,
  count: 96,
  rate: 1,
  ease: 1,
  tol: 2,
};
// A–D use the same settings as the rendered harbour exercise.
export const harbour = { A: {}, B: { travel: 1.2 }, C: { wide: 21 }, D: { start: 40 } };
export const examples = [
  ...Object.entries(harbour).map(([key, extra]) => ['港 ' + key, extra]),
  ['卓上 1/4', { near: 1, far: 10.5, mark: 0.3, travel: 0.4 }],
  [
    '窓口',
    {
      near: 3,
      far: 9.5,
      mark: 0.72,
      travel: 1.2,
      start: 50,
      wide: 28,
      sw: 24.9,
      sh: 18.7,
      px: 4096,
      py: 1716,
      count: 75,
      rate: 2,
    },
  ],
  [
    '後退',
    {
      near: 2.8,
      far: 18,
      mark: 0.9,
      travel: -1.6,
      start: 28,
      tele: 35,
      wide: 16,
      sw: 23.5,
      sh: 15.6,
      px: 3840,
      py: 2160,
      count: 120,
      rate: 0,
    },
  ],
];
export const limits = {
  near: [0.15, 500, 3],
  far: [0.16, 20000, 3],
  mark: [0.001, 500, 3],
  travel: [-1000, 500, 3],
  start: [1, 1200, 3],
  wide: [1, 1200, 3],
  tele: [1, 1200, 3],
  sw: [1, 150, 3],
  sh: [1, 150, 3],
  px: [100, 32000, 0],
  py: [100, 32000, 0],
  count: [2, 3600, 0],
  rate: [0, rates.length - 1, 0],
  ease: [0, 1, 0],
  tol: [0, 25, 2],
};
const keys = Object.keys(defaults);
export const labels = {
  near: '前景まで',
  far: '背景まで',
  mark: '前景の幅',
  travel: '移動量',
  start: '開始焦点距離',
  wide: '広角端',
  tele: '望遠端',
  sw: '撮像面の幅',
  sh: '撮像面の高さ',
  px: '出力幅',
  py: '出力高',
  count: 'コマ数',
  rate: '再生速度',
  ease: '動き',
  tol: '許容差',
};
export const rateName = (i) => {
  const [n, d] = rates[i];
  return d === 1 ? String(n) : (n / d).toFixed(d === 1001 && n === 24000 ? 3 : 2);
};
export function validate(s) {
  for (const k of keys) {
    const [min, max, places] = limits[k];
    const v = s[k];
    if (!Number.isFinite(v) || v < min || v > max || Math.round(v * 10 ** places) / 10 ** places !== v)
      return [
        k,
        labels[k] +
          'は' +
          min +
          '〜' +
          max +
          'の' +
          (places ? '数値（小数' + places + '桁まで）' : '整数') +
          'で入力してください。',
      ];
  }
  if (s.far <= s.near) return ['far', '背景は前景より遠くに置きます。始点からの距離を入力してください。'];
  if (s.near - s.travel < 0.1 - 1e-9)
    return ['travel', '終点にも前景まで0.10 m以上の計算距離が必要です。前進量を小さくしてください。'];
  if (s.tele < s.wide) return ['tele', '望遠端には広角端以上の焦点距離を指定します。'];
  if (s.start < s.wide || s.start > s.tele)
    return ['start', '開始焦点距離をレンズの範囲内に収めてください。'];
  if (s.px / s.py < 0.4 || s.px / s.py > 4)
    return ['px', '出力の縦横比は横幅 ÷ 高さが0.4〜4の範囲で指定してください。'];
  return null;
}
// Only known numeric settings, mode and frame are transferable. A printable
// name or note is never part of a link, CSV or portable interactive document.
export function serialize(s, mode, k) {
  return 'c1/' + [...keys.map((x) => s[x]), mode, k].join(',');
}
export function parse(code) {
  if (typeof code !== 'string' || code.length > 280 || !code.startsWith('c1/')) return null;
  const parts = code.slice(3).split(',');
  if (parts.length !== keys.length + 2 || parts.some((v) => !/^[-]?\d+(?:\.\d+)?$/.test(v))) return null;
  const a = parts.map(Number);
  const k = a.pop(),
    mode = a.pop();
  const settings = Object.fromEntries(keys.map((x, i) => [x, a[i]]));
  if (
    validate(settings) ||
    !Number.isInteger(mode) ||
    !modes[mode] ||
    !Number.isInteger(k) ||
    k < 0 ||
    k >= settings.count
  )
    return null;
  return { settings, mode, k };
}
export const frameId = (k) => 'F' + String(k).padStart(3, '0');
export function tc(k, rate) {
  const nominal = rates[rate][2],
    sec = Math.floor(k / nominal);
  return [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60, k % nominal]
    .map((s) => String(s).padStart(2, '0'))
    .join(':');
}
export const fmt = (v, p = 2) => Number(v.toFixed(p)).toString();
export const signed = (v, p = 2) => (Number(v.toFixed(p)) > 0 ? '+' : '') + fmt(v, p);
const fov = (size, f) => (Math.atan(size / (2 * f)) * 360) / Math.PI;

export function plan(s) {
  const error = validate(s);
  if (error) throw new RangeError(error[1]);
  const ratio = s.px / s.py;
  const width = Math.min(s.sw, s.sh * ratio),
    height = width / ratio;
  const [n, d] = rates[s.rate],
    fps = n / d;
  const initial = ((s.mark * s.start) / s.near / width) * s.px;
  const duration = s.count / fps;
  const forward = s.travel >= 0;
  function simulate(mode) {
    const fixed = mode === 1,
      zoom = mode === 2;
    // Forward dolly zoom pulls wide, whereas an in-place zoom matching
    // a forward move goes long. Negative travel swaps the limiting ends.
    const edge = zoom !== forward ? s.wide : s.tele;
    const limit = fixed ? null : s.near * (1 - (zoom ? s.start / edge : edge / s.start));
    const safe = limit == null ? null : Math.trunc(limit * 1000 + Math.sign(limit) * 1e-7) / 1000;
    const frames = [];
    let first = null,
      miss = null,
      speed = 0,
      rate = 0;
    for (let k = 0; k < s.count; k++) {
      const t = k / (s.count - 1),
        offset = s.travel * (s.ease ? t * t * (3 - 2 * t) : t);
      const x = zoom ? 0 : offset;
      const need = zoom
        ? (s.start * s.near) / (s.near - offset)
        : fixed
          ? s.start
          : (s.start * (s.near - x)) / s.near;
      const f = Math.max(s.wide, Math.min(s.tele, need));
      const limited = need < s.wide - 1e-8 || need > s.tele + 1e-8;
      const near = s.near - x,
        far = s.far - x;
      const span = (width * near) / f;
      const pixels = (s.px * s.mark) / span;
      const fg = pixels / initial;
      const bg = ((f / s.start) * s.far) / far;
      const delta = 100 * (fg - 1);
      // The zoom option aims at the foreground size of the fixed-lens move.
      const error = 100 * (f / need - 1);
      const out = Math.abs(error) > s.tol + 1e-8;
      if (first === null && limited) first = k;
      if (miss === null && out) miss = k;
      const prev = frames[k - 1];
      const v = k ? (x - prev.x) * fps : 0;
      const r = k ? (f - prev.f) * fps : 0;
      speed = Math.max(speed, Math.abs(v));
      rate = Math.max(rate, Math.abs(r));
      frames.push({
        k,
        t: (k * d) / n,
        x,
        offset,
        need,
        f,
        near,
        far,
        span,
        pixels,
        fg,
        bg,
        delta,
        error,
        limited,
        out,
        rel: bg / fg,
        h: fov(width, f),
        vert: fov(height, f),
        v,
        r,
      });
    }
    const end = frames.at(-1);
    return { mode, frames, end, limit, safe, first, miss, speed, rate };
  }
  return { settings: s, width, height, duration, initial, fps, views: [0, 1, 2].map(simulate) };
}

export function csv(model, mode) {
  const { settings: s, width, height, views } = model;
  const fmt6 = (x) => x.toFixed(6);
  const [num, den] = rates[s.rate];
  const header = [
    '撮影案',
    'コマ_0起点',
    '時刻_NDF',
    '秒',
    'fps分子',
    'fps分母',
    '移動補間',
    '撮像幅_mm',
    '撮像高_mm',
    '有効幅_mm',
    '有効高_mm',
    '出力幅_px',
    '出力高_px',
    '前景幅_m',
    '広角端_mm',
    '望遠端_mm',
    '比較元の移動_m',
    '前進を正_m',
    '前景距離_m',
    '背景距離_m',
    '必要焦点距離_mm',
    '設定焦点距離_mm',
    '水平画角_deg',
    '垂直画角_deg',
    '前景面の写る幅_m',
    '前景幅_px',
    '始点からの前景幅変化_pct',
    '背景高_始点100',
    '背景対前景_始点100',
    '目標誤差_pct',
    '許容差_pct',
    'レンズ範囲外',
    '許容差超過',
    '直前からの移動速度_m毎秒',
    '直前からの焦点距離変化_mm毎秒',
  ];
  const body = views[mode].frames.map((r) => [
    modes[mode],
    r.k,
    tc(r.k, s.rate),
    fmt6(r.t),
    num,
    den,
    s.ease ? '緩急' : '等速',
    s.sw,
    s.sh,
    fmt6(width),
    fmt6(height),
    s.px,
    s.py,
    s.mark,
    s.wide,
    s.tele,
    ...[
      r.offset,
      r.x,
      r.near,
      r.far,
      r.need,
      r.f,
      r.h,
      r.vert,
      r.span,
      r.pixels,
      r.delta,
      100 * r.bg,
      100 * r.rel,
      r.error,
    ].map(fmt6),
    s.tol,
    r.limited ? '有' : '無',
    r.out ? '有' : '無',
    r.k ? fmt6(r.v) : '',
    r.k ? fmt6(r.r) : '',
  ]);
  return '\ufeff' + [header, ...body].map((row) => row.join(',')).join('\r\n') + '\r\n';
}
