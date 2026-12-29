// Independent checks of the four new staging exercises, before mounting React.
import assert from 'node:assert/strict';
import { withPlates } from './render-plates.mjs';
const almost = (a, b) => assert.ok(Number.isFinite(a) && Math.abs(a - b) < 1e-7, a + ' vs ' + b);
let samples = 0,
  edits = 0;
await withPlates(async (_, vite) => {
  const { rackPlan, revealPlan, followPlan, cutPlan, fitCuts, maxTravelShare } = await vite.ssrLoadModule(
    '/src/components/field/rehearsal.ts',
  );
  const { harborMove } = await vite.ssrLoadModule('/src/components/plates/harbor.tsx');
  for (const f of [35, 50, 85])
    for (const div of [20, 28, 56, 110])
      for (const limit of [10, 20, 30])
        for (const [a, b, start, duration, cue] of [
          [65, 600, 0, 60, 30],
          [140, 150, 59, 60, 110],
          [95, 240, 48, 24, 72],
          [100, 200, 47, 6, 12],
        ]) {
          const p = rackPlan(f, div, a, b, start, duration, cue, limit);
          almost(p.rows[start].distance, 10 * a);
          almost(p.rows[p.end].distance, 10 * b);
          const image = (u) => 1 / (1 / f - 1 / u);
          const focus = [];
          for (const r of p.rows) {
            const v = image(r.distance);
            if (r.k > 0) assert.ok(r.distance >= p.rows[r.k - 1].distance - 1e-8);
            for (const [key, s] of [
              ['cup', a],
              ['eye', b],
            ]) {
              const d = image(10 * s);
              almost(r[key], ((1000 * 10 * f) / div) * Math.abs(v / d - 1));
            }
            if (r.eye <= limit + 1e-8) focus.push(r.k);
            samples++;
          }
          assert.equal(p.first, focus[0]);
          if (p.match !== null) {
            assert.equal(rackPlan(f, div, a, b, p.match, duration, cue, limit).first, cue);
            assert.ok(p.match >= 0 && p.match + duration < 120);
          }
          assert.equal(p.offset, p.first - cue);
          assert.equal(p.dead, p.rows.filter((r) => r.eye > limit + 1e-8 && r.cup > limit + 1e-8).length);
          assert.equal(p.both, p.rows.filter((r) => r.eye <= limit + 1e-8 && r.cup <= limit + 1e-8).length);
        }
  for (const depth of [125, 200, 275, 350])
    for (let step = 10; step <= 65; step++) {
      const p = revealPlan(depth, step, 24, 24, 48);
      const first = [],
        full = [];
      for (const r of p.rows) {
        // Project the edge of the blocking figure onto the desk in centimetres.
        const boundary = (400 * (26 - r.cm)) / depth;
        const area = Math.min(32, Math.max(0, 16 - boundary));
        almost(r.visible, (100 * area) / 32);
        if (area > 1e-8) first.push(r.k);
        if (area > 32 - 1e-8) full.push(r.k);
        samples++;
      }
      assert.equal(p.first, first[0]);
      if (p.match !== null) assert.equal(revealPlan(depth, step, p.match, 24, 48).first, 48);
      assert.equal(p.full, full[0]);
      assert.equal(!!full.length, step + 1e-9 >= p.threshold);
    }
  for (let dm = 0; dm <= 180; dm++) {
    const share = maxTravelShare(dm);
    assert.ok(share * 168 <= dm * 100 && (share === 100 || (share + 1) * 168 > dm * 100));
  }
  const D = Math.PI / 180;
  for (const lens of [35, 46, 70])
    for (let share = 0; share <= 100; share++) {
      const v = followPlan(lens, share, 80);
      almost(v.travel, v.last.setup.rig.x - v.rows[0].setup.rig.x);
      almost(v.margin, 8 - v.travel);
      for (const r of v.rows) {
        almost(r.mid, 50);
        const { x, pan } = r.setup.rig;
        const dx = 16 - x;
        const distance = Math.hypot(42, dx),
          bearing = Math.atan(dx / 42) - pan * D;
        const depth = distance * Math.cos(bearing) * Math.cos(4 * D) - 1.8 * Math.sin(4 * D);
        almost(r.light, 50 + (100 * lens * (distance * Math.sin(bearing))) / (36 * depth));
        if (lens === 46 && (share === 0 || share === 100)) {
          const { rig, boat } = harborMove('tracking-boat', !!share, r.k / 95);
          almost(r.setup.boat, boat);
          almost(rig.pan, pan);
          almost(rig.x, x);
        }
        samples++;
      }
    }
  for (let a = 6; a <= 78; a++)
    for (let b = a + 6; b <= 84; b++)
      for (let c = b + 6; c <= 90; c++) {
        const p = cutPlan(a, b, c, 16);
        assert.ok(p.lengths.every((x) => x >= 6));
        assert.equal(
          p.lengths.reduce((s, x) => s + x, 0),
          96,
        );
        assert.equal(p.rows[3].len + p.shift, 24);
        assert.equal(p.short.length, p.lengths.filter((n) => n < 16).length);
        for (let min = 6; min <= 24; min++) {
          const [x, y, z] = fitCuts(a, b, c, min);
          assert.ok(x >= min && y - x >= min && z - y >= min && 96 - z >= min);
          if (p.lengths.every((n) => n >= min)) assert.ok(a === x && b === y && c === z);
        }
        assert.equal(fitCuts(a, b, c, 25), null);
        edits++;
      }
});
console.log('PASS ·', samples, 'rack, occlusion and tracking samples ·', edits, 'four-shot edits at 24 fps');
