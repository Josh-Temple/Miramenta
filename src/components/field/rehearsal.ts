import { focusLimits } from './model';
import { home, angle, projector, lightX, lightY, lightZ } from '../plates/harbor';

// The rack and the performer's step each use the same cubic ease. "span"
// measures elapsed intervals, so the two endpoint exposures are span apart.
function ease(k: number, start: number, span: number) {
  const u = Math.max(0, Math.min(1, (k - start) / span));
  return u * u * (3 - 2 * u);
}

// Shifting the movement preserves the offset from its start. If the
// subject is already in focus at F000 there is no onset to align.
function cueStart(first: number | undefined, start: number, span: number, cue: number, frames: number) {
  if (first === undefined || first <= start) return null;
  const next = cue - (first - start);
  return next >= 0 && next + span < frames ? next : null;
}

export function rackPlan(
  lens: number,
  ten: number,
  nearCm: number,
  farCm: number,
  start: number,
  span: number,
  cue: number,
  limit: number,
) {
  const n = ten / 10;
  const rows = Array.from({ length: 120 }, (_, k) => {
    const weight = ease(k, start, span);
    // Interpolate reciprocal metres (dioptres), not motor or ring angles.
    const distance = 10 / ((1 - weight) / nearCm + weight / farCm);
    const { blur } = focusLimits(lens, n, distance, limit / 1000);
    const cup = blur(nearCm * 10) * 1000,
      eye = blur(farCm * 10) * 1000;
    return { k, weight, distance, cup, eye };
  });
  const last = rows.filter((r) => r.cup <= limit + 1e-8).at(-1)!.k;
  const first = rows.find((r) => r.eye <= limit + 1e-8)!.k;
  return {
    rows,
    first,
    last,
    end: start + span,
    offset: first - cue,
    match: cueStart(first, start, span, cue, rows.length),
    dead: Math.max(0, first - last - 1),
    both: Math.max(0, last - first + 1),
    relativeLight: (n / 2.8) ** 2,
  };
}

// On the horizontal line through the envelope, treat the torso as an opaque
// vertical strip. Distances in metres from the projection centre. The detail
// that can be read by a viewer is not estimated.
export function revealPlan(depthCm: number, travelCm: number, start: number, span: number, cue: number) {
  const z = depthCm / 100;
  const half = 0.16 / 4,
    actor = 0.26 / z;
  const threshold = 100 * (0.26 + z * half);
  const rows = Array.from({ length: 72 }, (_, k) => {
    const cm = travelCm * ease(k, start, span);
    const x = -cm / (100 * z);
    const covered = Math.max(0, Math.min(half, x + actor) - Math.max(-half, x - actor));
    const visible = 100 * (1 - covered / (2 * half));
    return { k, cm, x, visible: Math.abs(visible) < 1e-8 ? 0 : visible };
  });
  const first = rows.find((r) => r.visible > 0)?.k;
  const full = rows.find((r) => r.visible >= 100 - 1e-8)?.k;
  return {
    rows,
    threshold,
    first,
    full,
    cue: rows[cue],
    half,
    actor,
    match: cueStart(first, start, span, cue, rows.length),
  };
}

// Whole percentage points and a 168-decimetre course.
export const maxTravelShare = (availableDm: number) => Math.min(100, Math.floor((100 * availableDm) / 168));

export function followPlan(lens: number, percent: number, availableDm: number) {
  const share = percent / 100,
    travel = 16.8 * share;
  const rows = Array.from({ length: 96 }, (_, k) => {
    const boat = 16.8 * (k / 95 - 0.5),
      x = boat * share;
    const rig = { ...home, x, pan: angle(boat - x, 24), lens, tilt: -4, y: 2.7 };
    const p = projector(rig);
    const light = p(lightX, lightY, lightZ);
    const centre = p(boat, 1.35, 24);
    const mid = (100 * centre.x) / 320;
    return {
      k,
      setup: { rig, boat, openWater: true },
      mid,
      light: (100 * light.x) / 320,
      y: light.y,
      visible: light.x >= 0 && light.x <= 320 && light.y >= 0 && light.y <= 180,
    };
  });
  const first = rows.find((r) => r.visible)?.k;
  const last = rows.at(-1)!;
  const total = last.setup.rig.pan - rows[0].setup.rig.pan;
  return { rows, travel, total, first, last, speed: (travel * 24) / 95, margin: availableDm / 10 - travel };
}

export const shots = ['港', '時計', '乗客', '封筒'];
// Fit the last cut first, preserving its position where possible.
// Reserve the minimum for each preceding shot.
export function fitCuts(a: number, b: number, c: number, min: number) {
  if (min * 4 > 96) return null;
  const last = Math.min(96 - min, Math.max(3 * min, c));
  const middle = Math.min(last - min, Math.max(2 * min, b));
  return [Math.min(middle - min, Math.max(min, a)), middle, last];
}

export function cutPlan(p1: number, p2: number, p3: number, min: number) {
  const edges = [0, p1, p2, p3, 96];
  const rows = shots.map((label, i) => ({
    label,
    start: edges[i],
    out: edges[i + 1],
    len: edges[i + 1] - edges[i],
  }));
  const short = rows.filter((c) => c.len < min);
  const shift = p3 - 72;
  return {
    rows,
    short,
    shift,
    lengths: rows.map((c) => c.len),
    ordered: rows.every((r, i) => i === 0 || r.len < rows[i - 1].len),
  };
}
