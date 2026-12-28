// Exercise scoring with generated edge cases. Data is written only under out/trial-test.
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync } from 'node:fs';
import { plans, score, summary, assertRecord, readBackup, version } from './study.mjs';

assert.equal(plans.length, 40);
assert.equal(new Set(plans.map((p) => p.key)).size, 40);
for (const p of plans) {
  const pair = plans.filter((k) => p.pid === k.pid && p.task === k.task);
  assert.equal(pair.length, 2);
  for (const attr of ['variant', 'leg', 'edition']) assert.notEqual(pair[0][attr], pair[1][attr]);
  assert.equal(pair[0].step, pair[1].step);
}
const entries = JSON.parse(readFileSync(new URL('../../data/entries.json', import.meta.url)));
const lessons = JSON.parse(readFileSync(new URL('../../data/lessons.json', import.meta.url)));
for (const p of plans.filter((p) => p.group === 'N')) {
  const lesson = lessons.find((l) => l.id === (p.variant ? 'editing' : 'camera'));
  assert.ok(p.prompt.includes(lesson.titleJa));
  assert.deepEqual(
    lesson.ids.slice(0, 3).map((k) => entries.find((e) => e.id === k).check.target),
    p.criteria,
  );
}
function fixture() {
  return Object.fromEntries(
    plans.map((p) => [
      p.key,
      {
        consent: true,
        state: '完了',
        answers: p.group === 'P' ? ['可', '可', '可'] : [...p.criteria],
        seconds:
          p.group === 'P' ? (p.edition === 'previous' ? 60 : 55) : p.edition === 'previous' ? 100 : 110,
        issue: 'なし',
        note: '',
      },
    ]),
  );
}
const list = [];
function check(records, status) {
  const loaded = readBackup(JSON.stringify({ schema: version, records }));
  const actual = summary(loaded);
  assert.equal(actual.status, status);
  list.push({ records, summary: actual });
  return actual;
}
assert.equal(check({}, '未集計').recorded, 0);
const data = fixture();
assert.equal(check(data, '試用基準を満たす').rows[0].diff, -5);
assert.equal(score(plans[0], data[plans[0].key]), 1);
assert.equal(score(plans[0], { ...data[plans[0].key], seconds: 60.01 }), 0);
assert.equal(score(plans[0], { ...data[plans[0].key], state: '中断' }), null);
const slot = (d, task, pid, edition = 'candidate') =>
  d[plans.find((p) => p.task === task && p.pid === pid && p.edition === edition).key];
for (const [change, state] of [
  [
    (d) => {
      slot(d, 3, 'N01').answers[0] = '未答';
    },
    '要改善',
  ],
  [
    (d) => {
      for (const p of plans.filter((p) => p.group === 'N' && p.edition === 'candidate'))
        d[p.key].seconds = 110.01;
    },
    '要改善',
  ],
  [
    (d) => {
      slot(d, 1, 'P03').seconds = 60.01;
    },
    '要改善',
  ],
  [
    (d) => {
      slot(d, 0, 'P02').state = '中断';
    },
    '未集計',
  ],
  [
    (d) => {
      slot(d, 2, 'P04').issue = '重大';
      slot(d, 2, 'P04').note = 'TEST';
    },
    '重大な問題あり',
  ],
  [
    (d) => {
      for (const p of plans.filter((p) => p.group === 'P' && p.edition === 'candidate'))
        d[p.key].seconds = 60;
    },
    '要改善',
  ],
  [
    (d) => {
      slot(d, 0, 'P03', 'previous').answers[2] = '不可';
      slot(d, 0, 'P04', 'previous').seconds = 65;
      slot(d, 0, 'P02').seconds = 60.01;
    },
    '試用基準を満たす',
  ],
  [
    (d) => {
      for (const id of ['P01', 'P03']) slot(d, 1, id).answers[0] = '不可';
      for (const id of ['P01', 'P02', 'P04']) slot(d, 1, id, 'previous').answers[1] = '不可';
    },
    '要改善',
  ],
  [
    (d) => {
      slot(d, 0, 'P01').seconds = 180;
      slot(d, 0, 'P01').state = '時間切れ';
      slot(d, 3, 'N02').seconds = 180;
      slot(d, 3, 'N02').state = '時間切れ';
      slot(d, 3, 'N02').answers[2] = '未答';
    },
    '要改善',
  ],
  [
    (d) => {
      const x = ['P01', 'P02', 'P03', 'P04', 'P05'];
      for (const [j, id] of x.entries()) {
        slot(d, 1, id).seconds = [58, 57, 57, 56, 60][j];
        slot(d, 1, id, 'previous').seconds = [59, 60, 59, 55, 55][j];
      }
    },
    '試用基準を満たす',
  ],
]) {
  const d = fixture();
  change(d);
  check(d, state);
}
for (const bad of [
  { consent: false },
  { issue: '重大' },
  { seconds: 0 },
  { seconds: -1 },
  { seconds: 180.01 },
  { seconds: 2.025 },
  { note: 'x'.repeat(241) },
  { state: '時間切れ' },
  { answers: ['B'] },
  { answers: ['A', 'B', 'A'] },
]) {
  assert.throws(() => assertRecord(plans[0], { ...data[plans[0].key], ...bad }));
}
for (const invalid of [
  'null',
  '{}',
  'not JSON',
  JSON.stringify({ schema: version, records: { injected: data[plans[0].key] } }),
]) {
  assert.throws(() => readBackup(invalid));
}
writeFileSync(new URL('../out/trial-test/generated-fixtures.json', import.meta.url), JSON.stringify(list));
console.log(
  'PASS ·',
  list.length,
  'synthetic comparisons. Pairing, timeouts, missing records, major issues and equality boundaries.',
);
