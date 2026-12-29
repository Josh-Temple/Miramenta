// Project fixed world rays on the moving sensor using a camera basis.
// This reference path does not call the tool's angle or projection routines.
import assert from 'node:assert/strict';
import {
  base,
  encode,
  decode,
  evaluate,
  limits,
  useShot,
  validate,
  peakStep,
  csv,
} from '../studio/pan/model.mjs';
import { rates } from '../studio/plan/model.mjs';
let checked = 0;
function near(a, b, eps = 1e-7) {
  assert.ok(Number.isFinite(a) && Math.abs(a - b) < eps, a + ' vs ' + b);
}
function beam(a) {
  return [Math.sin(a), Math.cos(a)];
}
function reference(s, mode) {
  const length = s.count - 1,
    D = Math.PI / 180,
    P = (s.width / s.gate) * s.lens;
  const vec = (t) => {
    const u = Math.min(length, Math.max(0, t)) / length;
    // Cubic Bezier controls 0,0,turn,turn
    return beam(D * s.turn * (mode ? 3 * u * u * (1 - u) + u ** 3 : u));
  };
  const project = (target, t) => {
    const [x, z] = vec(t),
      [X, Z] = target;
    const depth = X * x + Z * z;
    if (depth <= 0) return null;
    return (P * (X * z - Z * x)) / depth;
  };
  const dir = Math.sign(s.turn),
    lamp = beam(s.beacon * D * dir);
  const h = s.shutter / 720,
    [n, d] = rates[s.rate],
    scan = (s.scan * n) / (d * 2000);
  const v = evaluate(s, mode);
  let peak = 0,
    blur = 0,
    lean = 0;
  const inside = [];
  const frames = [],
    hit = [],
    long = [];
  for (const r of v.rows) {
    const k = r.k,
      q = vec(k);
    const x = project(lamp, k);
    if (x === null || Math.abs(x) > s.width / 2 + 1e-7) assert.equal(r.x, null);
    else {
      frames.push(k);
      near(r.x, x + s.width / 2);
      const dx = x + s.width / 2 - (s.width * s.aim) / 100;
      near(r.dx, dx);
      assert.equal(r.within, Math.abs(dx) <= s.tolerance + 1e-8);
      if (r.within) inside.push(k);
      if ((r.x - (s.aim * s.width) / 100) * dir <= 1e-8) hit.push(k);
    }
    if (k === length) assert.equal(r.next, null);
    else {
      near(r.next, project(q, k + 1));
      peak = Math.max(peak, Math.abs(r.next));
    }
    near(r.blur, Math.abs(project(q, k + h) - project(q, k - h)));
    near(r.skew, project(q, k + scan) - project(q, k - scan));
    blur = Math.max(blur, r.blur);
    lean = Math.max(lean, Math.abs(r.skew));
    if (r.blur >= s.streak - 1e-9) long.push(k);
    ++checked;
  }
  const t = v.target;
  assert.equal(t.first?.k, inside[0]);
  assert.equal(t.last?.k, inside.at(-1));
  assert.deepEqual(
    t.pair.map((r) => r.k),
    [t.pair[0].k, t.pair[0].k + 1],
  );
  if (t.time !== null) {
    near(project(lamp, t.time), s.width * (s.aim / 100 - 0.5), 1e-6);
    assert.ok(t.time >= t.pair[0].k && t.time <= t.pair[1].k);
    if (t.exact) near(t.exact.dx, 0);
  } else {
    const start = project(lamp, 0),
      end = project(lamp, length);
    if (start !== null && end !== null) {
      const goal = s.width * (s.aim / 100 - 0.5);
      assert.ok(goal < Math.min(start, end) || goal > Math.max(start, end));
    }
  }
  if (t.option) {
    assert.equal(inside.length, 0);
    const { count, k, dx } = t.option;
    const sample = project(lamp, (k * length) / (count - 1));
    near(dx, sample + s.width / 2 - (s.width * s.aim) / 100);
    assert.ok(Math.abs(dx) <= s.tolerance + 1e-8 && Math.abs(sample) <= s.width / 2 + 1e-7);
  }
  assert.equal(v.first?.k, frames[0]);
  assert.equal(v.goal?.k, hit[0]);
  assert.deepEqual(
    v.bands.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)),
    long,
  );
  near(peak, peakStep(s, mode, s.count));
  near(peak, Math.abs(v.step.next));
  near(blur, v.flow.blur);
  near(lean, Math.abs(v.lean.skew));
  // Exhaust all shorter lengths in the permitted interval, including even and odd counts.
  const cap = limits.count[1],
    u = v.needed ?? cap + 1;
  for (let i = 8; i < u; i++) assert.ok(peakStep(s, mode, i) > s.stepLimit + 1e-9);
  if (u <= cap) assert.ok(peakStep(s, mode, u) <= s.stepLimit + 1e-9);
  assert.deepEqual(decode(encode(s, mode, length, 1)), { s, mode, k: length, view: 1 });
  return v;
}
for (const [i, exp] of [
  [0, [50, 71, 147]],
  [1, [32, 64, 118]],
  [2, [5, 8, 173]],
  [3, [30, 66, 213]],
]) {
  const { s } = useShot(i);
  const v = reference(s, 1);
  assert.deepEqual([v.first.k, v.goal.k, v.needed], exp);
  if (i === 2) assert.deepEqual(v.bands, [[4, 11]]);
  const table = csv(v)
    .trimEnd()
    .split('\r\n')
    .map((x) => x.split(','));
  assert.equal(table.length, s.count + 1);
  for (const r of v.rows) {
    const fields = table[r.k + 1];
    assert.equal(fields.length, table[0].length);
    near(+fields[0], r.k);
    near(+fields[2], r.k / v.o.fps);
    for (const [j, expected] of [
      [3, r.a],
      [4, r.x],
      [6, r.next],
      [7, r.blur],
      [8, r.skew],
    ]) {
      expected === null ? assert.equal(fields[j], '') : near(+fields[j], expected);
    }
    r.dx === null ? assert.equal(fields[24], '') : near(+fields[24], r.dx);
    assert.equal(+fields[25], s.tolerance);
    assert.equal(fields[26], r.within === null ? '' : String(+r.within));
    near(+fields[27], v.target.time);
    const nx = v.rows[r.k + 1]?.x;
    if (nx != null && r.x != null) near(+fields[5], nx - r.x);
    else assert.equal(fields[5], '');
  }
}
const whip = useShot(2);
for (const direction of [1, -1]) {
  const s = { ...whip.s, turn: direction * 84 };
  const m = reference(s, 1);
  near(m.target.time, 7.5);
  assert.deepEqual(
    m.target.pair.map((r) => r.k),
    [7, 8],
  );
  near(m.rows[7].dx, 136.8756 * direction, 0.001);
  near(m.rows[8].dx, -136.8756 * direction, 0.001);
  assert.equal(m.target.first, undefined);
  assert.equal(m.target.option.count, 17);
  assert.equal(m.target.option.k, 8);
  const centered = reference({ ...s, count: 17, tolerance: 0 }, 1);
  assert.equal(centered.target.exact.k, 8);
  assert.equal(centered.target.option, null);
  const broad = reference({ ...s, tolerance: 137 }, 1);
  assert.deepEqual([broad.target.first.k, broad.target.last.k], [7, 8]);
}
const unseen = reference({ ...base, turn: 120, count: 8, beacon: 60, lens: 144 }, 1);
assert.equal(unseen.target.nearest, null);
near(unseen.target.time, 3.5);
assert.equal(unseen.target.option.count, 9);
for (const mode of [0, 1]) {
  for (const beacon of [0, 40]) {
    const v = reference({ ...base, beacon, tolerance: 0 }, mode);
    assert.equal(v.target.exact.k, beacon ? 95 : 0);
  }
  const exact = reference({ ...base, aim: 80, beacon: 0 }, mode);
  assert.ok(exact.target.passed && exact.target.time === null && !exact.target.option);
  const late = reference({ ...base, beacon: 60 }, mode);
  assert.ok(!late.target.passed && late.target.time === null && !late.target.option);
}
assert.deepEqual(decode('p1/84,42,50,16,1,35,36,1920,180,16,24,100,1,7,1'), whip);
const equal = reference(base, 0),
  ease = reference(base, 1);
assert.equal(equal.needed, 79);
near(Math.abs(equal.step.next), 19.6, 0.005);
near(Math.abs(ease.step.next), 29.4, 0.005);
const global = reference({ ...base, scan: 0 }, 1);
const short = reference({ ...base, shutter: 90 }, 1);
const reverse = reference({ ...base, turn: -40 }, 1);
for (const r of ease.rows) {
  const a = global.rows[r.k],
    b = short.rows[r.k],
    c = reverse.rows[r.k];
  near(a.skew, 0);
  near(a.blur, r.blur);
  near(b.skew, r.skew);
  assert.equal(a.next, r.next);
  assert.equal(b.next, r.next);
  assert.ok(b.blur < r.blur);
  near(c.blur, r.blur);
  near(-c.skew, r.skew);
  if (c.x != null) near(r.x + c.x, base.width);
}
let seed = 731751;
function rand(lo, hi) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return lo + Math.floor((seed / 4294967296) * (hi - lo + 1));
}
for (let i = 0; i < 450; i++) {
  const rate = rand(0, 8),
    [n, d] = rates[rate],
    max = Math.floor((1e6 * d) / n);
  const s = {
    ...base,
    turn: (rand(1, 12000) / 100) * (rand(0, 1) ? 1 : -1),
    rate,
    scan: rand(-max, max) / 1000,
    lens: rand(1440, 14400) / 100,
    count: rand(8, 350),
    shutter: rand(100, 36000) / 100,
    beacon: rand(0, 15000) / 100,
    aim: rand(500, 9500) / 100,
    width: rand(320, 12288),
    tolerance: rand(0, 4000) / 100,
    stepLimit: rand(10, 3000) / 100,
    streak: rand(10, 10000) / 100,
  };
  reference(s, 0);
  reference(s, 1);
}
for (const s of [
  { ...base, lens: 144, turn: 120, count: 8, width: 12288, scan: 40, shutter: 360, stepLimit: 0.1 },
  { ...base, lens: 14.4, turn: -0.01, count: 2400, scan: -40, shutter: 1, beacon: 0 },
  { ...base, turn: 120, count: 8, beacon: 60, lens: 144 },
  { ...base, beacon: 150 },
]) {
  for (const mode of [0, 1]) reference(s, mode);
}
for (const [key, [lo, hi]] of Object.entries(limits)) {
  for (const z of [NaN, Infinity, -Infinity, lo - 1, hi + 1, null, '', undefined]) {
    const s = { ...base, [key]: z };
    assert.ok(validate(s));
    assert.throws(() => evaluate(s, 0));
    assert.equal(decode(encode(s, 0, 0, 0)), null);
  }
}
for (const a of [
  { turn: 0 },
  { lens: 3 },
  { gate: 3 },
  { rate: 8, scan: 17 },
  { count: 8.5 },
  { turn: 10.001 },
])
  assert.ok(validate({ ...base, ...a }));
for (const arg of [
  'p1/',
  '.',
  '<script>',
  encode(base, 1, 96, 1),
  encode(base, 1, -1, 1),
  encode(base, 2, 0, 1),
  encode(base, 1, 0, 2),
  encode(base, 1, 0, 1) + 'x',
  '0'.repeat(500),
])
  assert.equal(decode(arg), null);
console.log(
  '[miramenta:pan] PASS ·',
  checked,
  'frames, world rays, temporal offsets, crossings, tolerances, cue and blur ranges, shortest durations, CSV and numeric links',
);
