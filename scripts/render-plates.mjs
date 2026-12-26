import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

// Render the same component as the reader. Avoid an additional JSX runtime or a second
// hand-maintained list of valid diagram keys in the content toolchain.
export async function withPlates(run) {
  const vite = await createServer({
    configFile: false,
    appType: 'custom',
    server: { middlewareMode: true, watch: null, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true },
    esbuild: { jsx: 'automatic' },
  });
  try {
    const { plates, SchematicPlate } = await vite.ssrLoadModule('/src/components/SchematicPlate.tsx');
    return await run({ plates, SchematicPlate }, vite);
  } finally {
    await vite.close();
  }
}

export async function renderPlates(entries) {
  return withPlates(({ plates, SchematicPlate }) => {
    const results = new Map();
    for (const { id, diagramKey, titleJa, singleVariableAB, motion } of entries) {
      assert.ok(Object.hasOwn(plates, diagramKey), `${id}: missing plate ${diagramKey}`);
      function draw(mode, frame) {
        const label = titleJa + ' · ' + singleVariableAB[mode + 'AltJa'];
        const svg = renderToStaticMarkup(createElement(SchematicPlate, { diagramKey, mode, label, frame }));
        assert.doesNotMatch(svg, /NaN|undefined|Infinity/, id);
        for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) {
          assert.ok(svg.includes(`id="${ref}"`), `${id}: invalid SVG reference ${ref}`);
        }
        return svg;
      }
      const layers = { before: draw('before'), after: draw('after') };
      const body = (svg) => svg.slice(svg.indexOf('>') + 1);
      assert.notEqual(body(layers.before), body(layers.after), `${id}: identical illustrations`);
      if (motion) {
        const frames = [0, ...motion.cues.map((cue) => cue.frame), motion.durationSeconds * motion.fps - 1];
        const scenes = [...new Set(frames)].map((frame) => [
          body(draw('before', frame)),
          body(draw('after', frame)),
        ]);
        assert.ok(
          scenes.some(([a, b]) => a !== b),
          id + ' identical tracks',
        );
        assert.ok(
          scenes.some(([, b]) => b !== scenes[0][1]),
          id + ' no change along timeline',
        );
      }
      results.set(id, layers);
    }
    return results;
  });
}
