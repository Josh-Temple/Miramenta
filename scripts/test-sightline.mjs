// Sweep the manual controls on their 5 cm grid. The exact visibility test
// below uses Chromium's SVG renderer, not the point-in-polygon implementation.
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { launchBrowser } from './reader-browser.mjs';
import { withPlates } from './render-plates.mjs';

await withPlates(async (_, vite) => {
  const { home, Harbor, aim, projector, lightX, lightY, lightZ, frontRim, rearRim, ringY } =
    await vite.ssrLoadModule('/src/components/plates/harbor.tsx');
  const { sightline, readings } = await vite.ssrLoadModule('/src/components/film/move.ts');
  function steps(key) {
    const [, lo, hi, step] = readings[key];
    return Array.from(
      { length: Math.round((hi - lo) / step) + 1 },
      (_, i) => Math.round((lo + i * step) * 100) / 100,
    );
  }
  const rigs = [];
  let positions = 0;
  const lateral = steps('x'),
    heights = steps('y'),
    depths = steps('z');
  for (const x of lateral)
    for (const y of heights)
      for (const z of depths) {
        positions++;
        // Point at the tower, so its being outside the image cannot hide a mistake.
        const rig = { ...home, x, y, z, pan: 22 };
        const result = sightline(rig);
        assert.notEqual(result, 'outside');
        const gaps = [frontRim, rearRim].map((rim) => {
          const t = (rim.z - z) / (lightZ - z);
          return Math.hypot(x + (lightX - x) * t, y + (lightY - y) * t - ringY) - rim.radius;
        });
        const gap = Math.max(...gaps);
        // The straight segments of the drawn rim differ from the circular model
        // by less than half a millimetre. Check both bounds across the full grid.
        if (gap > 0 || gap < -0.0005) assert.equal(result === 'inside', gap < 0, [x, y, z].join(', '));
        // Sample every near-edge case and a coarser grid across the opening.
        if (
          Math.abs(gap) < 0.005 ||
          (gap < 0 &&
            Math.round(x * 100) % 10 === 0 &&
            Math.round(y * 100) % 10 === 0 &&
            Math.round(z * 100) % 15 === 0)
        ) {
          for (const lens of [18, 35, 70]) rigs.push({ ...aim(rig), lens });
        }
      }

  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    for (let offset = 0; offset < rigs.length; offset += 75) {
      const samples = rigs.slice(offset, offset + 75).map((rig) => ({
        rig,
        point: projector(rig)(lightX, lightY, lightZ),
        expected: sightline(rig) === 'inside',
        drawing: renderToStaticMarkup(
          createElement('svg', null, createElement(Harbor, { setup: { rig, boat: -8.4 }, id: 'pier' })),
        ),
      }));
      const mismatches = await page.evaluate((samples) => {
        const holder = document.createElement('div');
        document.body.appendChild(holder);
        const errors = [];
        for (const { rig, point, expected, drawing } of samples) {
          holder.innerHTML = drawing;
          const svg = holder.querySelector('svg');
          const pt = svg.createSVGPoint();
          pt.x = point.x;
          pt.y = point.y;
          const paths = Array.from(svg.querySelectorAll('path')).filter((p) => p.isPointInFill(pt));
          const visible = paths.at(-1)?.getAttribute('data-landmark') === 'tower';
          if (visible !== expected) errors.push({ rig, visible, expected });
        }
        holder.remove();
        return errors;
      }, samples);
      assert.deepEqual(mismatches, []);
    }
    assert.ok(rigs.length > 0);
    console.log(
      '[miramenta:sightline] PASS ·',
      positions,
      'camera positions,',
      rigs.length,
      'rendered comparisons',
    );
  } finally {
    await browser.close();
  }
});
