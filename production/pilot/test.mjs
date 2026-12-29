import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { csv, evaluate, useShot } from '../../studio/pan/model.mjs';
import { compare, report, resume, planFrom, form } from './measure.mjs';
import { roster, groups, score, summary, trialCsv, restoreTrials } from './trials.mjs';
const from = fileURLToPath(new URL('../out/pan/', import.meta.url));
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b);
let n = 0;
for (let i = 0; i < 4; i++) {
  const shot = useShot(i);
  const m = planFrom(readFileSync(from + 'Pan-' + (i + 1) + '.csv', 'utf8'));
  assert.deepEqual(m.s, shot.s);
  assert.throws(() => planFrom(csv(m).replace('smoothstep', 'linear')));
  assert.throws(() => compare(m, form(m.s.count), 1));
  for (const rate of [0, 1, 2, 3, 4, 5, 6, 7, 8])
    for (const mode of [0, 1]) {
      const settings = { ...m.s, rate, scan: 0 };
      const example = evaluate(settings, mode);
      const exact = planFrom(csv(example));
      const positions = example.rows.map((r) => {
        // Independent pinhole calculation with a sight line and a rotating basis.
        const D = Math.PI / 180,
          bearing = Math.sign(settings.turn) * settings.beacon * D,
          rot = r.a * D;
        const x = Math.sin(bearing) * Math.cos(rot) - Math.cos(bearing) * Math.sin(rot);
        const z = Math.cos(bearing) * Math.cos(rot) + Math.sin(bearing) * Math.sin(rot);
        const u = settings.width * (0.5 + (settings.lens * x) / (z * settings.gate));
        const reading = z <= 0 || u < 0 || u > settings.width ? 'out' : u.toFixed(9);
        return [r.k, reading, r.a.toFixed(9)].join(',');
      });
      const a = compare(exact, positions.join('\n'), 0);
      const b = resume(report(a)).result;
      assert.equal(report(b), report(a));
      close(a.plan.mean, 0);
      close(a.corrected.mean, 0);
      close(a.angles.mean, 0);
      assert.equal(a.read + a.out, settings.count);
      assert.equal(a.read, a.inside + a.uncertain + a.outside);
      n += a.rows.length;
    }
}
const m = planFrom(readFileSync(from + 'Pan-3.csv', 'utf8'));
const test = compare(m, '0,out\n4,,0\n7,960,42\n8,970\n9,971.001\n10,949\n11,951', 1);
// F011 is a valid observation even though the planned lamp is out of view.
assert.equal(test.read, 5);
assert.equal(test.rows[11].plan, null);
assert.equal(test.plan.n, 4);
assert.equal(test.corrected.n, 1);
assert.equal(test.angles.n, 2);
assert.deepEqual(
  test.observations.map((r) => r.result),
  ['out', '', 'inside', 'uncertain', 'outside', 'uncertain', 'inside'],
);
close(test.observations[2].knownDelta, 0);
assert.equal(test.rows[6].x, null);
assert.equal(report(resume('\uFEFF' + report(test)).result), report(test));
assert.throws(() => resume(report(test).replace('inside', 'outside')));
assert.throws(() => resume(report(test).replace('960,42', '961,42')));
for (const invalid of [
  '0,1\n0,2',
  '16,80',
  '-1,8',
  '1.5,60',
  '1,1921',
  '7,=2+3',
  '8,,182',
  '1,NaN',
  '1,0,0,0',
  '',
  ',11',
  '0,',
  '0,Infinity',
])
  assert.throws(() => compare(m, invalid, 1), invalid);
for (const v of ['', 'xx', -1, '+', '1921']) assert.throws(() => compare(m, '0,5', v));
const max = evaluate({ ...m.s, count: 2400 }, 1);
assert.equal(planFrom(csv(max)).s.count, 2400);
const full = Array.from({ length: 2400 }, (_, i) => i + '\t960\t42').join('\n');
const table = report(compare(max, full, 1));
assert.equal(resume(table).result.corrected.n, 2400);
const blank = trialCsv([]);
assert.equal(blank, trialCsv(restoreTrials(blank)));
const rows = roster.map((p) => ({
  consent: true,
  state: 'complete',
  time: String(p.limit),
  answers: ['1', '1', '1'],
}));
for (const [i, p] of roster.entries()) {
  const ok = rows[i];
  assert.equal(score(p, ok), '達成');
  assert.equal(score(p, { ...ok, consent: false }), '未記録');
  for (const time of ['', 0, '-5', 'Infinity', 'NaN', '1.234'])
    assert.equal(score(p, { ...ok, time }), '記入途中');
  assert.equal(score(p, { ...ok, time: String(p.limit + 0.01) }), '時間超過');
  for (const answer of [0, 1, 2]) {
    const answers = ok.answers.slice();
    answers[answer] = '0';
    assert.equal(score(p, { ...ok, answers }), '見直し');
    answers[answer] = '';
    assert.throws(() => trialCsv([{ ...ok, answers }]));
  }
}
assert.equal(trialCsv(rows), trialCsv(restoreTrials(trialCsv(rows))));
assert.throws(() => restoreTrials(trialCsv(rows).replace('達成', '見直し')));
assert.throws(() => restoreTrials(trialCsv(rows).replace('P01', '=1+1')));
rows[0].state = 'interrupted';
rows[5].state = 'timeout';
assert.equal(summary(groups[0], rows).complete, 4);
assert.match(summary(groups[0], rows).text, /保留/);
assert.match(summary(groups[1], rows).text, /目安に到達/);
rows[6].answers[2] = '0';
assert.match(summary(groups[1], rows).text, /再点検/);
assert.equal(trialCsv(rows), trialCsv(restoreTrials(trialCsv(rows))));
console.log(
  'PASS ·',
  n,
  'known pan positions, 2,400-row round trip, sparse and missing values, anonymous trial scoring and withdrawal',
);
