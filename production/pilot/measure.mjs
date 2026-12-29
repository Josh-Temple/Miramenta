// All readings are observations. A missing reading has no numeric value.
// Match the same centred, rectilinear projection as the pan study.
import { csv, evaluate, validate, rad, encode, decode } from '../../studio/pan/model.mjs';
import { rates } from '../../studio/plan/model.mjs';

function requireValue(condition, text) {
  if (!condition) throw Error(text);
}
function normal(text) {
  requireValue(typeof text === 'string' && text.length <= 2_000_000, 'ファイルが大きすぎます。');
  return text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim();
}
// Only accept the exact 28-column plan, including every regenerated value.
// A camera or spreadsheet export is not an authoritative set of settings.
export function planFrom(text) {
  const original = normal(text);
  const lines = original.split('\n');
  const header = lines[0].split(',');
  const row = (lines[1] || '').split(',');
  const bad = 'パン実習の「全コマのCSV」（28列）を変更せずに読み込んでください。';
  requireValue(header.length === 28 && row.length === 28, bad);
  const rate = rates.findIndex(([n, d]) => n === +row[11] && d === +row[12]);
  const s = {
    turn: +row[13],
    beacon: +row[14],
    aim: +row[15],
    count: +row[16],
    rate,
    lens: +row[17],
    gate: +row[18],
    width: +row[19],
    shutter: +row[20],
    scan: +row[21],
    stepLimit: +row[22],
    streak: +row[23],
    tolerance: +row[25],
  };
  requireValue(!validate(s) && lines.length === s.count + 1, bad);
  const model = evaluate(s, +(row[10] === 'smoothstep'));
  requireValue(normal(csv(model)) === original, bad);
  return model;
}
export const head = 'frame,read_x_px,encoder_yaw_deg';
export const form = (n) => [head, ...Array.from({ length: n }, (_, i) => i + ',,')].join('\r\n') + '\r\n';
const number = (s) =>
  /^[-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d{1,3})?$/.test(s) && Number.isFinite(+s) ? Number(s) : NaN;
const fmt = (v) => (v === null ? '' : String(+v.toFixed(9)));
export const planCode = (m) => encode(m.s, m.mode, 0, 0);
function projection({ o, s }, angle) {
  const rel = o.mark - angle;
  if (Math.abs(rel) > o.half + 1e-10) return null;
  return Math.min(s.width, Math.max(0, s.width / 2 + o.f * Math.tan(rel * rad)));
}
export function compare(m, source, uncertainty) {
  const { s } = m;
  const edge = number(String(uncertainty).trim());
  requireValue(edge >= 0 && edge <= s.width, '読取幅を0〜出力幅の範囲で指定してください。');
  const data = normal(source).split('\n');
  requireValue(data.length <= s.count + 1, '設計のコマ数より行が多すぎます。');
  const seen = new Map();
  for (const [i, text] of data.entries()) {
    if (!text.trim()) continue;
    const fields = text.split(/,|\t/).map((x) => x.trim());
    if (!i && fields.join(',') === head) continue;
    const [frame, xValue, angleValue = ''] = fields;
    const k = number(frame);
    const check = (condition, reason) => requireValue(condition, i + 1 + '行目　' + reason);
    check([2, 3].includes(fields.length), '「コマ,横位置」または「コマ,横位置,角度」で入力します。');
    check(Number.isSafeInteger(k) && k >= 0 && k < s.count, 'コマは0〜' + (s.count - 1) + 'です。');
    check(!seen.has(k), '同じコマが重複しています。');
    const out = xValue === 'out';
    const x = out || xValue === '' ? null : number(xValue);
    const angle = angleValue === '' ? null : number(angleValue);
    check(
      x === null || (x >= 0 && x <= s.width),
      '横位置は0〜' + s.width + ' px、枠外は out、未測定は空欄です。',
    );
    check(
      angle === null || Math.abs(angle) <= 180,
      '角度は始点からの変化を右が正の度数（−180〜180）で入れます。',
    );
    if (x !== null || out || angle !== null) seen.set(k, { x, angle, out });
    else seen.set(k, null);
  }
  const rows = m.rows.map((r) => {
    const { x = null, angle = null, out = false } = seen.get(r.k) || {};
    const planDelta = x !== null && r.x !== null ? x - r.x : null;
    const actualX = angle === null ? null : projection(m, angle);
    const knownDelta = x === null || actualX === null ? null : x - actualX;
    const target = x === null ? null : x - (s.aim * s.width) / 100;
    // Conservative bounds: for any pick within ±edge, is it always inside,
    // always outside, or can the verdict change?
    const result = out
      ? 'out'
      : x === null
        ? ''
        : Math.abs(target) + edge <= s.tolerance + 1e-8
          ? 'inside'
          : Math.abs(target) - edge > s.tolerance + 1e-8
            ? 'outside'
            : 'uncertain';
    return {
      k: r.k,
      x,
      angle,
      out,
      plan: r.x,
      yaw: r.a,
      angleDelta: angle === null ? null : angle - r.a,
      actualX,
      planDelta,
      knownDelta,
      target,
      result,
    };
  });
  const read = rows.filter((r) => r.x !== null);
  const count = (key) => rows.filter((r) => r.result === key).length;
  const stats = (key) => {
    const samples = rows.filter((r) => r[key] !== null);
    if (!samples.length) return null;
    const peak = samples.reduce((a, b) => (Math.abs(a[key]) >= Math.abs(b[key]) ? a : b));
    return {
      n: samples.length,
      k: peak.k,
      delta: peak[key],
      mean: samples.reduce((a, r) => a + Math.abs(r[key]), 0) / samples.length,
    };
  };
  const observations = rows.filter((r) => r.x !== null || r.out || r.angle !== null);
  requireValue(observations.length, '位置・枠外の記録または独立に測った角度を1点以上入れてください。');
  return {
    m,
    rows,
    observations,
    edge,
    plan: stats('planDelta'),
    corrected: stats('knownDelta'),
    angles: stats('angleDelta'),
    read: read.length,
    out: count('out'),
    inside: count('inside'),
    outside: count('outside'),
    uncertain: count('uncertain'),
  };
}
export function report({ m, rows, edge }) {
  const code = planCode(m).replaceAll(',', '|');
  return (
    [
      head +
        ',read_half_range_px,planned_yaw_deg,actual_minus_planned_yaw_deg,planned_x_px,x_minus_plan_px,x_at_encoder_px,x_minus_encoder_projection_px,x_minus_target_px,verdict,pan_settings',
      ...rows.map((r) =>
        [
          r.k,
          r.out ? 'out' : r.x,
          r.angle,
          edge,
          fmt(r.yaw),
          fmt(r.angleDelta),
          fmt(r.plan),
          fmt(r.planDelta),
          fmt(r.actualX),
          fmt(r.knownDelta),
          fmt(r.target),
          r.result,
          code,
        ].join(','),
      ),
    ].join('\r\n') + '\r\n'
  );
}
export function resume(text) {
  const data = normal(text);
  const lines = data.split('\n');
  const [, ...rows] = lines.map((row) => row.split(','));
  const code = rows[0]?.[12]?.replaceAll('|', ',');
  const shot = decode(code || '');
  const error = '「照合表を保存」で保存したCSVを、変更せずに選んでください。';
  requireValue(shot && rows.length === shot.s.count, error);
  const m = evaluate(shot.s, shot.mode);
  const source = rows
    .filter((r) => r[1] || r[2])
    .map((r) => r.slice(0, 3).join(','))
    .join('\n');
  const result = compare(m, source, rows[0][3]);
  requireValue(normal(report(result)) === data, error);
  return { m, source, result };
}
