import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Create a portable reader without a server, service worker, or CDN.
// Generate a fresh workbook so the reader cannot contain stale handouts.
import { staticOrigin } from './site-origin.mjs';
import { atlasAssets } from './atlas-assets.mjs';

const outputPath = process.argv[2] || 'Miramenta.html';
assert.ok(
  outputPath.endsWith('.html') && path.resolve(outputPath) !== path.resolve('index.html'),
  'Choose a new .html file outside the source template',
);
const read = (filename) => fs.readFileSync(filename, 'utf8');
const data = (filename) => JSON.parse(read('data/' + filename + '.json'));
const entries = data('entries');
const assets = await atlasAssets(entries, data('lessons'), data('glossary'), staticOrigin);
const encode = (mime, bytes) => 'data:' + mime + ';base64,' + Buffer.from(bytes).toString('base64');
const icon = encode('image/svg+xml', fs.readFileSync('public/favicon.svg'));
const images = { '/favicon.svg': icon };
for (const { study } of entries) {
  if (!study) continue;
  for (const { image } of [study, study.priorFrame, ...(study.inserts ?? [])].filter(Boolean)) {
    images[image] = encode('image/' + image.split('.').pop(), fs.readFileSync('public' + image));
  }
}
for (const scene of data('field-scenes')) {
  if (scene.image) images[scene.image] = encode('image/webp', fs.readFileSync('public' + scene.image));
}
const script = (code) => '<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>';
// The handout opens in a separate tab with its own assets. Internal page links
// work as on the web, and closing it returns to the reader at the same place.
const book = assets
  .get('/book/index.html')
  .replace(/<a (?:class="screen" )?href="\/[^"]+"[^>]*>[^<]*<\/a>/g, '')
  .replace(
    '<link rel="stylesheet" href="/workbook.css">',
    () => '<style>' + read('public/workbook.css') + '</style>',
  )
  .replace('<script src="/workbook.js" defer></script>', '')
  .replace('</body>', () => script(read('public/workbook.js')) + '</body>')
  .replace('href="/favicon.svg"', 'href="' + icon + '"')
  .replace(
    /src="(\/api\/v1\/plates\/[^"]+)"/g,
    (_, route) => 'src="' + encode('image/svg+xml', assets.get(route)) + '"',
  );

// The SVG renderer starts a Vite development server in this process. Reset
// NODE_ENV so the portable file ships the production runtime without JSX
// diagnostics or absolute paths to the machine that produced it.
process.env.NODE_ENV = 'production';
const result = await build({
  configFile: false,
  mode: 'standalone',
  plugins: [react(), tailwindcss()],
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { input: 'src/main.tsx', output: { format: 'iife', inlineDynamicImports: true } },
  },
});
const chunks = result.output.filter((file) => file.type === 'chunk');
assert.equal(chunks.length, 1);
assert.doesNotMatch(chunks[0].code, /\bjsxDEV\b|react\.development\.js/);
assert.ok(!chunks[0].code.includes(process.cwd()), 'Reader contains a local build path');
const css = result.output.find((file) => file.fileName.endsWith('.css')).source;
const payload = JSON.stringify({ images, book }).replaceAll('<', '\\u003c');
const html = read('index.html')
  .replace('href="/favicon.svg"', 'href="' + icon + '"')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    '<script type="module" src="/src/main.tsx"></script>',
    () =>
      '<script id="embedded-atlas" type="application/json">' + payload + '</script>' + script(chunks[0].code),
  );
assert.ok(html.includes('id="embedded-atlas"'));
fs.writeFileSync(outputPath, html);
console.log(
  `[miramenta:reader] ${entries.length} techniques · ${(Buffer.byteLength(html) / 1e6).toFixed(2)} MB · ${outputPath}`,
);
