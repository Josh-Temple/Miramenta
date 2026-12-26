import { home, lightX, lightZ, projector, ringY, ringZ, type Rig } from '../plates/harbor';

// Ranges also bound any camera move opened from a shared URL.
export const readings: Record<Exclude<keyof Rig, 'roll'>, [string, number, number, number, string]> = {
  z: ['前後', -1.6, 1.6, 0.05, 'm'],
  lens: ['焦点距離', 18, 70, 0.5, 'mm'],
  x: ['左右', -1.8, 1.8, 0.05, 'm'],
  y: ['高さ', 0.3, 3.9, 0.05, 'm'],
  pan: ['パン', -30, 30, 0.5, '°'],
  tilt: ['ティルト', -35, 15, 0.5, '°'],
};
export type Axis = keyof typeof readings;
export const axes = Object.keys(readings) as Axis[];
export const mark = (val: number, axis: Axis) => Number(val.toFixed(2)) + ' ' + readings[axis][4];
export type Move = { start: Rig; end: Rig; smooth: boolean };
export const initialMove: Move = { start: home, end: { ...home, x: -0.85 }, smooth: true };

// Interpolate each camera control, not the projected picture. Even if both
// endpoints frame the same subject, it may drift between them as angles change.
export function interpolate({ start, end, smooth }: Move, t: number) {
  if (t === 0) return start;
  if (t === 1) return end;
  const u = smooth ? t * t * (3 - 2 * t) : t;
  const rig = { ...home };
  for (const axis of axes) rig[axis] = start[axis] + u * (end[axis] - start[axis]);
  return rig;
}

function parsePose(s: string) {
  const fields = s.split(',');
  if (fields.length !== axes.length) return;
  const rig = { ...home };
  for (const [i, axis] of axes.entries()) {
    if (!/^-?\d{1,2}(?:\.\d{1,4})?$/.test(fields[i])) return;
    const value = Number(fields[i]);
    const [, min, max] = readings[axis];
    if (value < min || value > max) return;
    rig[axis] = value;
  }
  return rig;
}
export function parseMove(code?: string): Move | undefined {
  if (!code || code.length > 128) return;
  const parts = code.split('~');
  if (parts.length !== 4 || parts[0] !== 'shot' || !['0', '1'].includes(parts[1])) return;
  const start = parsePose(parts[2]),
    end = parsePose(parts[3]);
  if (start && end) return { start, end, smooth: parts[1] === '1' };
}
export function formatMove(move: Move) {
  const pose = (r: Rig) => axes.map((a) => Number(r[a].toFixed(4))).join(',');
  return ['shot', Number(move.smooth), pose(move.start), pose(move.end)].join('~');
}
export function shootMemo(move: Move) {
  const pose = (r: Rig) => axes.map((a) => readings[a][0] + ' ' + mark(r[a], a)).join('　');
  return [
    '港のカメラワーク　24 fps　4秒　' + (move.smooth ? '緩急あり' : '等速'),
    '始点　' + pose(move.start),
    '終点　' + pose(move.end),
    '前方と右側を正とする。パンは右、ティルトは上が正。撮像面の幅36 mm。',
  ].join('\n');
}

// Intersect the line of sight to the middle of the lighthouse with the front
// plane of the ring. Check that the target is actually inside the viewfinder.
export function sightline(rig: Rig) {
  const tower = projector(rig)(lightX, 4.5, lightZ);
  if (tower.d <= 0 || tower.x < 0 || tower.x > 320 || tower.y < 0 || tower.y > 180) return 'outside';
  const t = (ringZ - rig.z) / (lightZ - rig.z);
  const x = rig.x + (lightX - rig.x) * t;
  const y = rig.y + (4.5 - rig.y) * t - ringY;
  if (Math.hypot(x, y) < 0.34) return 'inside';
  return Math.abs(y) >= 0.34 ? 'height' : x > 0 ? 'left' : 'right';
}
