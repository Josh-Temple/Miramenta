// All image ratios are relative to the start of the same take. Measurements
// refer to axial depth from a pinhole, not a lens's focus-distance markings.
export const frameId = (i: number) => 'F' + String(i).padStart(3, '0');
export const fixed = (v: number, places = 2) => v.toFixed(places);
export const signed = (v: number, places = 1) => (v > 0 ? '+' : '') + fixed(v, places);

export function dollyPlan(start: number, wide: number, cm: number, tolerance: number) {
  const frames = Array.from({ length: 96 }, (_, k) => {
    const t = k / 95;
    const x = (cm / 100) * t * t * (3 - 2 * t);
    const required = (start * (4 - x)) / 4;
    const lens = Math.max(wide, required);
    const foreground = lens / required;
    const width = (1920 * 1.2 * lens) / (36 * (4 - x));
    const delta = (foreground - 1) * 100;
    const background = (100 * (lens / start) * 42) / (42 - x);
    return {
      k,
      x,
      required,
      lens,
      width,
      delta,
      background,
      limited: required < wide - 1e-9,
      outside: delta > tolerance + 1e-9,
    };
  });
  return {
    start,
    wide,
    cm,
    tolerance,
    frames,
    limit: 4 * (1 - wide / start),
    first: frames.find((f) => f.limited)?.k,
    miss: frames.find((f) => f.outside)?.k,
    end: frames[95],
  };
}

export type DollyPlan = ReturnType<typeof dollyPlan>;

export function dollyCsv(plan: DollyPlan) {
  const fields = [
    '区分',
    'コマ番号_0起点',
    '時刻_秒_24fps',
    '開始焦点距離_mm',
    '広角端_mm',
    '前進量_m',
    '前景まで_m',
    '必要焦点距離_mm',
    '制限後_mm',
    '予測前景幅_px_出力1920px_標的1.2m_撮像面幅36mm',
    '始点からの増加_pct',
    '灯台高_pct_奥行42m',
    '広角制約',
    '仮の許容差_pct',
    '許容差超過',
    '実測前景幅_px',
    '備考',
  ];
  const rows = plan.frames.map((f) => [
    'CN-021_計算値',
    f.k,
    fixed(f.k / 24, 6),
    plan.start,
    plan.wide,
    fixed(f.x, 6),
    fixed(4 - f.x, 6),
    fixed(f.required, 6),
    fixed(f.lens, 6),
    fixed(f.width, 4),
    fixed(f.delta, 4),
    fixed(f.background, 4),
    f.limited ? '有' : '無',
    plan.tolerance,
    f.outside ? '有' : '無',
    '',
    '',
  ]);
  return [fields, ...rows].map((row) => row.join(',')).join('\r\n') + '\r\n';
}

// Two marks of equal physical width, on parallel planes. The camera can
// translate towards them or change magnification at the original viewpoint.
export function perspective(distance: number, separation: number, start: number, end: number) {
  const near = (distance * start) / end;
  const travel = distance - near;
  const subject = end / start;
  const background = (distance + separation) / (near + separation);
  return { near, travel, subject, background, relative: background / subject, crop: 1 / (subject * subject) };
}

// Thin-lens defocus derived from v = f*s/(s-f). All lengths in mm.
// The acceptable circle is a display assumption, not a pixel sharpness guarantee.
export function focusLimits(focal: number, fNumber: number, subject: number, circle: number) {
  const h = (focal * focal) / (fNumber * circle);
  return {
    near: (h * subject) / (h + subject - focal),
    far: h <= subject - focal ? Infinity : (h * subject) / (h - subject + focal),
    blur: (depth: number) =>
      (focal * focal * Math.abs(subject - depth)) / (fNumber * depth * (subject - focal)),
  };
}

export const rates = [
  { label: '23.976', num: 24000, den: 1001 },
  { label: '24.000', num: 24, den: 1 },
  { label: '25', num: 25, den: 1 },
  { label: '29.97', num: 30000, den: 1001 },
  { label: '30', num: 30, den: 1 },
  { label: '50', num: 50, den: 1 },
  { label: '60', num: 60, den: 1 },
];

export function audioTiming(
  rateIndex: number,
  picture: number,
  hz: number,
  amount: number,
  byFrame: boolean,
) {
  const rate = rates[rateIndex];
  const fps = rate.num / rate.den;
  const imageTime = (picture * rate.den) / rate.num;
  const offset = byFrame ? amount / fps : amount / 1000;
  // Keep timing integral through the addition. 23.976 fps, 44.1 kHz,
  // F120 minus 440 ms lands at exactly 201316.5, including on Safari.
  // All products are below 2^53 throughout the controls' domains.
  const scale = rate.num * 1000;
  const ticks = picture * rate.den * 1000 + amount * (byFrame ? rate.den * 1000 : rate.num);
  const sample = Math.floor((ticks * hz + scale / 2) / scale);
  const fraction = ticks / (rate.den * 1000);
  const audioTime = sample / hz;
  return {
    rate,
    fps,
    offset,
    imageTime,
    audioTime,
    sample,
    fraction,
    errorMicros: ((sample * scale - ticks * hz) / (hz * scale)) * 1e6,
    name: amount < 0 ? 'Jカット' : amount > 0 ? 'Lカット' : '同時',
  };
}

export function slowMotion(input: number, output: number, seconds: number, baked: boolean, changed: boolean) {
  const count = Math.round(input * seconds);
  const imported = baked ? count / output : count / input;
  const duration = changed ? (imported * input) / output : imported;
  return { count, imported, duration, ideal: count / output, factor: input / output };
}
