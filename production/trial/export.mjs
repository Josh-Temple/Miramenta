import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../scripts/reader-browser.mjs';
import { plans, editions } from './study.mjs';
import { protocol } from './protocol.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const base = resolve(here, '../out/trial');
const out = resolve(here, '../out/trial-build');
const proof = resolve(here, '../out/trial-test');
for (const dir of [out, proof]) mkdirSync(dir, { recursive: true });
for (const [key, v] of Object.entries(editions)) {
  const source = join(base, key, 'Miramenta.html');
  const sha = createHash('sha256').update(readFileSync(source)).digest('hex');
  assert.equal(sha, v.sha, key);
  mkdirSync(join(out, key), { recursive: true });
  copyFileSync(source, join(out, key, 'Miramenta.html'));
}
copyFileSync(join(root, 'LICENSE'), join(out, 'LICENSE'));
writeFileSync(join(proof, 'plans.json'), JSON.stringify({ plans, editions }, null, 2));
const bundled = await build({
  entryPoints: [join(here, 'desk.mjs')],
  write: false,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2021',
  minify: true,
});
const read = (n) => readFileSync(join(here, n), 'utf8');
const html = read('index.html')
  .replace('/*inline*/', () => read('style.css'))
  .replace('/*bundle*/', () => bundled.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
assert.ok(!html.includes('/workspace/') && !/https?:\/\//.test(html));
writeFileSync(join(out, 'START.html'), html);
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'ja-JP', offline: true });
  await page.emulateMedia({ media: 'print' });
  await page.setContent(protocol());
  const margins = await page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.querySelectorAll('article')).map((p) => {
      const foot = p.querySelector('footer').getBoundingClientRect().top;
      const box = p.querySelector('main').getBoundingClientRect().bottom;
      return Math.floor((((foot - box) * 25.4) / 96) * 10) / 10;
    });
  });
  console.log('A4 footer clearance (mm)', margins);
  await page.pdf({
    path: join(out, 'Protocol.pdf'),
    preferCSSPageSize: true,
    printBackground: true,
    outline: true,
    tagged: true,
  });
  assert.ok(margins.every((v) => v > 3));
} finally {
  await browser.close();
}
