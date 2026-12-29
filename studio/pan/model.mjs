// Yaw about a level camera's projection centre. All times passed to yaw()
// are in frame periods. Frame k denotes the centre row's exposure midpoint.
import { rates, tc } from '../plan/model.mjs';
export const rad = Math.PI / 180;
export const base = {
  turn: 40,
  beacon: 30,
  aim: 50,
  count: 96,
  rate: 1,
  lens: 50,
  gate: 36,
  width: 1920,
  shutter: 180,
  scan: 12,
  stepLimit: 24,
  streak: 100,
  tolerance: 10,
};
export const shots = [
  { id: 'CN-017', name: '台詞で灯台を出す', changes: { turn: 50, beacon: 46, aim: 60, scan: 0 }, k: 71 },
  { id: 'CN-024', name: '中盤の速さ', changes: {}, k: 47 },
  {
    id: 'CN-032',
    name: '速いパンでつなぐ',
    changes: { turn: 84, beacon: 42, count: 16, lens: 35, scan: 16 },
    k: 7,
  },
  {
    id: '左振り',
    name: '左へ振る',
    changes: {
      turn: -36,
      beacon: 25,
      aim: 40,
      rate: 3,
      count: 120,
      gate: 24.9,
      lens: 35,
      width: 3840,
      scan: -8,
    },
    k: 59,
  },
];
export const limits = {
  turn: [-120, 120, 2, 'パン角（°）'],
  beacon: [0, 150, 2, '灯台の方位差（°）'],
  aim: [5, 95, 2, '狙う横位置（左端から%）'],
  count: [8, 2400, 0, '総コマ数'],
  rate: [0, rates.length - 1, 0, 'フレームレート（fps）'],
  lens: [3, 300, 2, '実焦点距離（mm）'],
  gate: [3, 80, 3, '撮像面の有効幅（mm）'],
  width: [320, 12288, 0, '出力の横幅（px）'],
  shutter: [1, 360, 2, 'シャッター角（°）'],
  scan: [-42, 42, 3, '上下の時間差（ms）'],
  stepLimit: [0.1, 4000, 2, '移動量の上限（px）'],
  streak: [0.1, 4000, 2, '流れの下限（px）'],
  tolerance: [0, 12288, 2, '目標線の許容幅（左右各 px）'],
};
const keys = Object.keys(limits);
export const labels = ['等速', '緩急あり'];
export function validate(s) {
  for (const key of keys) {
    const [lo, hi, p, label] = limits[key],
      v = s[key];
    if (!Number.isFinite(v) || v < lo || v > hi || Math.round(v * 10 ** p) / 10 ** p !== v)
      return [
        key,
        label +
          'は' +
          lo +
          '〜' +
          hi +
          'の' +
          (p ? '数値（小数' + p + '桁まで）' : '整数') +
          'で入力してください。',
      ];
  }
  if (!s.turn) return ['turn', '右へ振るときは正、左へ振るときは負の角度を入れます。'];
  if (s.lens / s.gate < 0.4 || s.lens / s.gate > 4)
    return ['lens', '図が対応する実焦点距離は有効幅の0.4〜4倍です。撮像面の幅かレンズを見直してください。'];
  const [n, d] = rates[s.rate];
  if (Math.abs(s.scan) * n > 1000 * d + 1e-9)
    return [
      'scan',
      '上下の時間差は1コマ以内（絶対値で' + Math.floor((1e6 * d) / n) / 1000 + ' ms以下）にしてください。',
    ];
  return null;
}
export function encode(s, mode, k, view) {
  return 'p2/' + [...keys.map((key) => s[key]), mode, k, view].join(',');
}
export function decode(raw) {
  if (typeof raw !== 'string' || !/^p[12]\//.test(raw) || raw.length > 200) return null;
  const v = raw.slice(3).split(',');
  // Legacy links had no position tolerance. They keep all their original coordinates.
  if (raw.startsWith('p1/')) v.splice(keys.length - 1, 0, String(base.tolerance));
  if (v.length !== keys.length + 3 || v.some((a) => !/^[-]?\d+(?:\.\d+)?$/.test(a))) return null;
  const [mode, k, view] = v.slice(-3).map(Number);
  const s = Object.fromEntries(keys.map((key, i) => [key, Number(v[i])]));
  if (
    validate(s) ||
    ![0, 1].includes(mode) ||
    ![0, 1].includes(view) ||
    !Number.isInteger(k) ||
    k < 0 ||
    k >= s.count
  )
    return null;
  return { s, mode, k, view };
}
export function useShot(i) {
  const shot = shots[i];
  return { s: { ...base, ...shot.changes }, mode: 1, k: shot.k, view: 1 };
}
export function yaw(s, mode, time) {
  const t = Math.max(0, Math.min(1, time / (s.count - 1)));
  return s.turn * (mode ? t * t * (3 - 2 * t) : t);
}
export function optics(s) {
  const [n, d] = rates[s.rate];
  const f = (s.width * s.lens) / s.gate;
  const half = Math.atan(s.gate / (2 * s.lens)) / rad;
  const fps = n / d;
  const direction = Math.sign(s.turn);
  const mark = s.beacon * direction;
  const goal = mark - Math.atan(((s.aim / 100 - 0.5) * s.width) / f) / rad;
  return { fps, f, half, direction, mark, goal, exposure: s.shutter / 360, scan: (s.scan * fps) / 1000 };
}
// Measure each interval with a NEW stationary vertical line on the current
// optical axis. The actual lighthouse stays at one bearing for the whole shot.
function frame(s, m, o, k) {
  const a = yaw(s, m, k);
  const offset = (t) => o.f * Math.tan((a - yaw(s, m, k + t)) * rad);
  const rel = o.mark - a;
  const x =
    Math.abs(rel) <= o.half + 1e-10
      ? Math.max(0, Math.min(s.width, s.width / 2 + o.f * Math.tan(rel * rad)))
      : null;
  const next = k === s.count - 1 ? null : offset(1);
  const blur = Math.abs(offset(o.exposure / 2) - offset(-o.exposure / 2));
  const skew = offset(o.scan / 2) - offset(-o.scan / 2);
  const dx = x === null ? null : x - (s.width * s.aim) / 100;
  const within = dx === null ? null : Math.abs(dx) <= s.tolerance + 1e-8;
  return { k, a, x, next, blur, skew, dx, within };
}
// Equal spacing or a symmetric smoothstep. The largest angular step straddles
// or touches mid-time. Tangent is monotone here (maximum step < 26 degrees).
export function peakStep(s, m, count) {
  const a = { ...s, count },
    k = Math.floor((count - 1) / 2);
  return ((s.width * s.lens) / s.gate) * Math.tan(Math.abs(yaw(a, m, k + 1) - yaw(a, m, k)) * rad);
}
export function shortest(s, m) {
  let [low, high] = limits.count;
  if (peakStep(s, m, high) > s.stepLimit + 1e-9) return null;
  while (low < high) {
    const n = Math.floor((low + high) / 2);
    if (peakStep(s, m, n) <= s.stepLimit + 1e-9) high = n;
    else low = n + 1;
  }
  return low;
}
// A line crossing can fall entirely between two sampled frames. Invert the
// monotone yaw curve using the bearing, even when both samples are off screen.
function target(s, mode, o, rows) {
  const progress = o.goal / s.turn;
  let u = null;
  if (progress >= -1e-12 && progress <= 1 + 1e-12) {
    u = Math.max(0, Math.min(1, progress));
    if (mode && u > 0 && u < 1) {
      let lo = 0,
        hi = 1;
      for (let i = 0; i < 52; i++) {
        const t = (lo + hi) / 2;
        if (t * t * (3 - 2 * t) < u) lo = t;
        else hi = t;
      }
      u = (lo + hi) / 2;
    }
  }
  const exact = rows.find((r) => r.dx !== null && Math.abs(r.dx) <= 1e-8);
  const time = exact ? exact.k : u === null ? null : u * (s.count - 1);
  const visible = rows.filter((r) => r.x !== null);
  const nearest = visible.reduce((a, r) => (!a || Math.abs(r.dx) < Math.abs(a.dx) - 1e-8 ? r : a), null);
  const inside = visible.filter((r) => r.within);
  const first = inside[0],
    last = inside[inside.length - 1];
  // If the mark skips the allowed band, test longer takes in order. Only the
  // two samples bracketing the crossing can be closest on this monotone pan.
  let option = null;
  if (!first && u !== null) {
    for (let count = s.count + 1; count <= limits.count[1]; count++) {
      const before = Math.floor(u * (count - 1));
      const longer = { ...s, count };
      const a = frame(longer, mode, o, before),
        b = frame(longer, mode, o, Math.min(count - 1, before + 1));
      if (a.within || b.within) {
        const best = !b.within || (a.within && Math.abs(a.dx) <= Math.abs(b.dx)) ? a : b;
        option = { count, k: best.k, dx: best.dx };
        break;
      }
    }
  }
  const start = time === null ? (nearest?.k ?? 0) : Math.floor(time);
  const left = Math.max(0, Math.min(s.count - 2, start - (exact && start > 0 ? 1 : 0)));
  return {
    time,
    exact,
    nearest,
    first,
    last,
    option,
    pair: [rows[left], rows[left + 1]],
    passed: progress < 0,
  };
}
export function evaluate(s, mode) {
  const error = validate(s);
  if (error) throw new RangeError(error[1]);
  if (![0, 1].includes(mode)) throw new RangeError('Unknown pan mode');
  const o = optics(s);
  const rows = Array.from({ length: s.count }, (_, k) => frame(s, mode, o, k));
  const peak = (key) => rows.reduce((prev, r) => (Math.abs(r[key]) > Math.abs(prev[key]) + 1e-9 ? r : prev));
  const first = rows.find((r) => r.x !== null);
  const goal = rows.find((r) => r.x !== null && (r.a - o.goal) * o.direction >= -1e-10);
  const bands = [];
  for (const row of rows) {
    if (row.blur + 1e-9 < s.streak) continue;
    const last = bands[bands.length - 1];
    if (last && last[1] === row.k - 1) last[1] = row.k;
    else bands.push([row.k, row.k]);
  }
  return {
    s,
    mode,
    o,
    rows,
    first,
    goal,
    bands,
    target: target(s, mode, o, rows),
    step: peak('next'),
    flow: peak('blur'),
    lean: peak('skew'),
    needed: shortest(s, mode),
  };
}
export function csv(model) {
  const { s, mode, o, rows } = model;
  const [n, d] = rates[s.rate];
  const headers = [
    'frame',
    'ndf',
    'seconds',
    'yaw_deg',
    'lamp_x_px',
    'lamp_next_minus_current_px',
    'axis_step_signed_px',
    'axis_blur_px',
    'axis_bottom_minus_top_px',
    'blur_ge_limit',
    'curve',
    'fps_numerator',
    'fps_denominator',
    'pan_deg',
    'lamp_offset_deg',
    'target_x_pct',
    'frames',
    'lens_mm',
    'active_mm',
    'output_width_px',
    'shutter_deg',
    'bottom_delay_ms',
    'step_limit_px',
    'blur_limit_px',
    'lamp_minus_target_px',
    'target_tolerance_each_px',
    'lamp_in_tolerance',
    'crossing_frame_fractional',
  ];
  const settings = [
    mode ? 'smoothstep' : 'linear',
    n,
    d,
    s.turn,
    s.beacon,
    s.aim,
    s.count,
    s.lens,
    s.gate,
    s.width,
    s.shutter,
    s.scan,
    s.stepLimit,
    s.streak,
  ];
  const str = (x) => (x == null ? '' : Number(x.toFixed(9)).toString());
  return (
    [
      headers.join(','),
      ...rows.map((r) => {
        const k = r.k,
          x = rows[k + 1]?.x;
        return [
          k,
          tc(k, s.rate),
          str(k / o.fps),
          str(r.a),
          str(r.x),
          str(x != null && r.x != null ? x - r.x : null),
          str(r.next),
          str(r.blur),
          str(r.skew),
          r.blur + 1e-9 >= s.streak ? 1 : 0,
          ...settings,
          str(r.dx),
          s.tolerance,
          r.within === null ? '' : Number(r.within),
          str(model.target.time),
        ].join(',');
      }),
    ].join('\r\n') + '\r\n'
  );
}
