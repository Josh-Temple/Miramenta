// The studio measurements come from the rendered shots. Check projections
// separately from the layout, and do not conflate timecode with real seconds.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  csv,
  defaults,
  examples,
  harbour,
  limits,
  modes,
  parse,
  plan,
  rates,
  rateName,
  serialize,
  tc,
  validate,
} from '../studio/plan/model.mjs';
import {
  compare,
  readMarks,
  measurementCSV,
  matchingStudy,
  rawCSV,
  sessionFile,
  readSession,
} from '../studio/plan/measure.mjs';
const cuts = JSON.parse(readFileSync(new URL('../studio/cuts.json', import.meta.url))).edits;
function close(a, b, eps = 1e-8) {
  assert.ok(Number.isFinite(a) && Math.abs(a - b) <= eps, a + ' ≠ ' + b + ' ± ' + eps);
}
const simulate = (overrides) => plan({ ...defaults, ...overrides });
let decoded = 0,
  max = 0;
for (const [take, preset] of Object.entries(harbour)) {
  const ref = cuts.find((e) => e.slug === 'CN-021-' + take);
  const m = simulate(preset);
  assert.equal(m.settings.count, ref.frames);
  const hold = m.views[0];
  assert.equal(hold.first, take === 'A' ? 67 : null);
  assert.equal(hold.miss, take === 'A' ? 70 : null);
  for (const [j, [x, need, f, pixels, height, measured]] of ref.values.entries()) {
    const r = hold.frames[j];
    for (const [a, b] of [
      [r.x, x],
      [r.need, need],
      [r.f, f],
      [r.pixels, pixels],
      [r.bg * 100, height],
    ])
      close(a, b, 0.000051);
    close(r.pixels, measured, 0.7);
    max = Math.max(max, Math.abs(r.pixels - measured));
    decoded++;
  }
}
assert.equal(decoded, 384);
const A = simulate({});
close(A.initial, 560);
close(A.views[0].limit, 44 / 35);
close(A.views[0].safe, 1.257);
close(A.views[0].end.delta, 100 / 7);
close(A.views[0].end.pixels, 640);
close(A.views[1].end.pixels, 2800 / 3);
close(A.views[2].end.pixels, 2800 / 3);
close(A.views[2].end.rel, 1);
const desk = simulate(examples.find(([name]) => name.includes('1/4'))[1]);
for (const [mode, view] of A.views.entries()) {
  for (const r of view.frames) {
    const miniature = desk.views[mode].frames[r.k];
    for (const key of ['need', 'f', 'fg', 'bg', 'h', 'vert', 'pixels', 'error'])
      close(miniature[key], r[key]);
    close(miniature.x, r.x / 4);
    close(miniature.v, r.v / 4);
  }
}
assert.equal(
  simulate({ travel: 0, tol: 0 }).views.every(
    (v) => v.first === null && v.miss === null && v.rate === 0 && v.speed === 0,
  ),
  true,
);
const exact = simulate({ start: 40, wide: 24.48, tol: 2 });
close(exact.views[0].end.error, 2);
assert.equal(exact.views[0].miss, null);
assert.ok(exact.views[0].first > 0);
assert.equal(simulate({ start: 40, wide: 24.48, tol: 1.99 }).views[0].miss, 95);
const prime = simulate({ wide: 35, tele: 35, count: 2 });
assert.deepEqual(
  prime.views.map((v) => v.first),
  [1, null, 1],
);
const portrait = simulate({ sw: 24, sh: 36, px: 1080, py: 1920 });
close(portrait.width, 20.25);
close(portrait.height, 36);
close(portrait.initial, 560);
close(portrait.views[0].end.h, A.views[0].end.vert);
for (const [id, [n, d, nominal]] of rates.entries()) {
  const p = simulate({ rate: id, count: nominal * 60 });
  close(p.duration, (nominal * 60 * d) / n);
  assert.equal(tc(nominal * 60, id), '00:01:00:00');
  assert.equal(tc(nominal * 60 - 1, id), '00:00:59:' + String(nominal - 1));
  close(p.views[0].end.t, ((p.settings.count - 1) * d) / n);
  close(Number(rateName(id)), p.fps, 0.001);
  for (const [mode, v] of p.views.entries()) {
    const raw = csv(p, mode);
    assert.ok(raw.startsWith('\ufeff撮影案,'));
    const [names, ...rows] = raw
      .trim()
      .split('\r\n')
      .map((x) => x.split(','));
    assert.equal(new Set(names).size, 35);
    assert.equal(rows.length, p.settings.count);
    assert.ok(rows.every((r) => r.length === 35 && r[0] === modes[mode]));
    assert.deepEqual(rows[0].slice(-2), ['', '']);
    const end = rows.at(-1);
    assert.equal(end[2], tc(p.settings.count - 1, id));
    assert.deepEqual(end.slice(4, 6).map(Number), [n, d]);
    for (const [j, key] of [
      [16, 'offset'],
      [17, 'x'],
      [20, 'need'],
      [21, 'f'],
      [25, 'pixels'],
      [29, 'error'],
      [33, 'v'],
      [34, 'r'],
    ])
      close(Number(end[j]), v.end[key], 0.00000051);
    assert.equal(end[31], v.end.limited ? '有' : '無');
    assert.equal(end[32], v.end.out ? '有' : '無');
  }
}
// A deterministic range of aspect ratios, gate sizes, positive and
// negative moves, zoom ranges, playback rates and sampling intervals.
let seed = 1009;
const rand = (n) => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return Math.floor((n * seed) / 4294967296);
};
let samples = 0;
const counts = [0, 0, 0];
for (let i = 0; i < 1000; i++) {
  const cm = 20 + rand(980),
    start = 5 + rand(180);
  const s = {
    ...defaults,
    near: cm / 100,
    far: (cm + 100 + rand(3000)) / 100,
    travel: (rand(3 * cm - 9) - 2 * cm) / 100,
    mark: (1 + rand(200)) / 100,
    sw: (200 + rand(3800)) / 100,
    sh: (200 + rand(3800)) / 100,
    py: 1000,
    px: 400 + rand(3601),
    start,
    wide: 1 + rand(start),
    tele: start + rand(120),
    rate: rand(rates.length),
    ease: rand(2),
    count: 2 + rand(143),
    tol: rand(2501) / 100,
  };
  const test = plan(s);
  // Project the two marker positions using the greater of the two pixel scales.
  const scale = Math.max(s.px / s.sw, s.py / s.sh);
  close(test.width * scale, s.px);
  close(test.height * scale, s.py);
  for (const [mode, v] of test.views.entries()) {
    assert.deepEqual(parse(serialize(s, mode, s.count - 1)), { settings: s, mode, k: s.count - 1 });
    let first = null,
      out = null;
    for (const r of v.frames) {
      const u = r.k / (s.count - 1);
      const progress = s.ease ? 3 * u * u - 2 * u * u * u : u;
      const x = mode === 2 ? 0 : progress * s.travel;
      const half = (s.mark * r.f * scale) / (2 * (s.near - x));
      const target = (s.mark * s.start * scale) / (s.near - (mode === 0 ? 0 : progress * s.travel));
      close(r.x, x);
      close(r.pixels, 2 * half, Math.max(0.000001, half * 1e-10));
      close(r.error, ((2 * half - target) * 100) / target);
      close(r.rel, ((s.near - x) * s.far) / (s.near * (s.far - x)));
      close(2 * Math.tan((r.h * Math.PI) / 360) * (s.near - x), r.span);
      assert.ok(r.f >= s.wide && r.f <= s.tele);
      if (r.limited) {
        assert.ok(r.f === s.wide || r.f === s.tele);
        first ??= r.k;
      } else close(r.error, 0, 0.00001);
      if (Math.abs(r.error) > s.tol + 1e-8) out ??= r.k;
      if (r.k > 0) {
        const prev = v.frames[r.k - 1];
        close(prev.x + r.v * (r.t - prev.t), r.x);
        close(prev.f + r.r * (r.t - prev.t), r.f);
        assert.ok(Math.abs(r.error) + 1e-8 >= Math.abs(prev.error));
      }
      samples++;
    }
    assert.equal(v.first, first);
    assert.equal(v.miss, out);
    if (first != null) {
      counts[mode]++;
      assert.ok(Math.abs(v.safe) <= Math.abs(v.limit) + 1e-9 && Math.abs(v.safe - v.limit) < 0.001001);
      const corrected = plan({ ...s, travel: v.safe }).views[mode];
      assert.equal(corrected.first, null);
    }
  }
}
assert.ok(counts[0] > 100 && counts[1] === 0 && counts[2] > 100);
const spec = serialize(defaults, 0, 1);
for (const [k, [min, max, places]] of Object.entries(limits)) {
  for (const bad of [min - 1, max + 1, min + 10 ** (-1 - places), NaN, null, '', undefined, Infinity]) {
    const s = { ...defaults, [k]: bad };
    assert.equal(validate(s)?.[0], k);
    assert.throws(() => plan(s), RangeError);
    assert.equal(parse(serialize(s, 0, 1)), null);
  }
}
for (const bad of [
  { near: 5, far: 5 },
  { travel: 3.901 },
  { tele: 23 },
  { wide: 36 },
  { px: 5000 },
  { py: 5000 },
]) {
  assert.throws(() => simulate(bad), RangeError);
}
for (const bad of [
  null,
  '',
  0,
  spec + '<',
  spec + '#1',
  spec.replace('c1/', 'c2/'),
  spec + ',1',
  'c1/' + ','.repeat(300),
  serialize(defaults, 3, 0),
  serialize(defaults, -1, 1),
  serialize(defaults, 1, -1),
  serialize(defaults, 1, 1.2),
  serialize(defaults, 1, 96),
]) {
  assert.equal(parse(bad), null);
}
const archive = Object.fromEntries(
  cuts.filter((e) => e.values).map((e) => [e.slug.slice(7), e.values.map((r) => r[5])]),
);
for (const [id, take] of Object.keys(archive).entries()) {
  const s = { ...defaults, ...harbour[take] };
  const m = plan(s);
  assert.equal(matchingStudy(s, 0), take);
  assert.equal(matchingStudy({ ...s, tol: 0 }, 0), take);
  assert.equal(matchingStudy(s, 1), null);
  assert.equal(matchingStudy({ ...s, count: 97 }, 0), null);
  const series = { take, samples: new Map(archive[take].entries()) };
  const study = compare(m, 0, series, 1);
  assert.ok(study.full);
  const stored = sessionFile(m, 0, 27, study);
  const data = readSession(stored, archive);
  assert.equal(data.shot.k, 27);
  assert.deepEqual(data.input, series);
  const report = measurementCSV(m, 0, study);
  assert.deepEqual(readMarks(report, s, 0, archive), { ...series, edge: 1 });
  assert.equal(study.worst.k, [81, 36, 24, 84][id]);
  assert.equal(study.first.out, id === 0 ? 71 : null);
  assert.equal(study.first.unsure, id === 0 ? 69 : null);
  assert.equal(study.end.state, id === 0 ? '範囲外' : '範囲内');
  for (const r of study.records) {
    if (!r.k) {
      assert.equal(r.lo, 0);
      assert.equal(r.hi, 0);
      continue;
    }
    const ratio = [];
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        for (const c of [-1, 1])
          for (const d of [-1, 1]) ratio.push(100 * ((r.b + d - c) / (study.a + b - a) - 1));
    close(r.lo, Math.min(...ratio));
    close(r.hi, Math.max(...ratio));
  }
}
const make = (code, s = defaults, mode = 0) => readMarks(code, s, mode, archive);
const observed = make('コマ,前景幅_px\r\nF095,640\r\n  0\t560 \n\nF067 561.6');
assert.deepEqual([...observed.samples.keys()], [0, 67, 95]);
for (const mode of [0, 1, 2]) {
  const result = compare(A, mode, observed, 1);
  assert.ok(!result.full);
  assert.equal(result.end.state, ['範囲外', '対象外', '範囲外'][mode]);
  close(result.end.target, mode === 0 ? 560 : 2800 / 3);
  close(result.end.diff, 640 - A.views[mode].end.pixels);
  const [head, ...values] = measurementCSV(A, mode, result)
    .trim()
    .split('\r\n')
    .map((row) => row.split(','));
  assert.equal(new Set(head).size, 29);
  assert.equal(values.length, 3);
  assert.ok(values.every((r) => r.length === head.length && r[0] === '入力値'));
  assert.equal(values.at(-1)[17], result.end.state);
}
const sparse = make('0,560\n95,640');
const result = compare(A, 0, sparse, 1.23);
assert.deepEqual(rawCSV(result).trim().split('\r\n'), ['コマ,前景幅_px', '0,560', '95,640']);
assert.deepEqual(make(rawCSV(result)), sparse);
const report = measurementCSV(A, 0, result);
assert.deepEqual(make(report), { ...sparse, edge: 1.23 });
for (const setting of [{ px: 1280 }, { tol: 3.1 }, { start: 38 }, { ease: 1 - defaults.ease }])
  assert.throws(() => make(report, { ...defaults, ...setting }));
assert.throws(() => make(report, defaults, 1));
assert.throws(() => make(report.replace('範囲内', '境界')));
const json = sessionFile(A, 0, 56, result);
const reopened = readSession(json, archive);
assert.deepEqual(reopened.shot, { settings: defaults, mode: 0, k: 56 });
assert.deepEqual(reopened.input, sparse);
assert.equal(reopened.edge, 1.23);
for (const override of [
  { edge: -1 },
  { take: 'A' },
  {
    samples: [
      [0, 560],
      [95, '640'],
    ],
  },
  { note: 'unexpected' },
  { shot: 'x' },
  { format: 2 },
  {
    samples: [
      [0, 0],
      [95, 640],
    ],
  },
  {
    samples: [
      [0, 560],
      [0, 560],
      [95, 640],
    ],
  },
]) {
  assert.throws(() => readSession(JSON.stringify({ ...JSON.parse(json), ...override }), archive));
}
const long = { ...defaults, count: 3600 };
const full = {
  take: null,
  samples: new Map(Array.from({ length: long.count }, (_, i) => [i, i === 1 ? 0.000001 : 560.000001])),
};
const fullModel = plan(long);
const fullResult = compare(fullModel, 0, full, 0);
const big = measurementCSV(fullModel, 0, fullResult);
assert.ok(Buffer.byteLength(big) < 2 * 1024 * 1024);
assert.deepEqual(make(big, long), { ...full, edge: 0 });
assert.deepEqual(make(rawCSV(fullResult), long), full);
const boundary = make('0,500\n95,510');
assert.equal(compare(A, 0, boundary, 0).end.state, '範囲内');
assert.equal(compare(A, 0, boundary, 1).end.state, '境界');
assert.equal(compare(A, 0, make('0,500\n95,495'), 1).end.state, '範囲内');
assert.equal(compare(A, 0, make('0,500\n95,485'), 1).end.state, '範囲外');
for (const code of [
  '',
  '0,1',
  '1,20\n95,10',
  '1,-12\n0,20\n95,15',
  '0,20\n95,18\n0,34',
  '0,12\n95,1921',
  '0,10,5\n95,3',
  '0,1\n96,4',
  '0,.2\n95,NaN',
  '0,=20+2\n95,2',
  '0,01\n95,0',
  '<div>\n0,1\n95,3',
  csv(A, 0),
]) {
  assert.throws(() => make(code), RangeError);
}
for (const edge of [-1, Infinity, 11, 0.001]) assert.throws(() => compare(A, 0, observed, edge), RangeError);
assert.throws(() => compare(A, 0, make('0,2\n95,3'), 1), RangeError);
assert.throws(() => compare(simulate({ mark: 20 }), 0, observed, 1), RangeError);
console.log(
  'PASS · ' +
    decoded +
    ' studio measurements (max ' +
    max.toFixed(4) +
    ' px) · ' +
    samples +
    ' projected samples · 9 time bases · CSV and portable settings',
);
