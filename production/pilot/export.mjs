import { fileURLToPath } from 'node:url';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { protocol } from './protocol.mjs';
import { launchBrowser } from '../../scripts/reader-browser.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = here + '../out/check/';
mkdirSync(out, { recursive: true });
const bundle = await build({
  entryPoints: [here + 'app.mjs'],
  bundle: true,
  minify: true,
  platform: 'browser',
  target: 'es2022',
  write: false,
  format: 'iife',
});
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const doc = readFileSync(here + 'page.html', 'utf8')
  .replace('/*STYLE*/', () => readFileSync(here + 'style.css', 'utf8'))
  .replace('/*APP*/', () => script);
assert.ok(doc.includes('../Miramenta-Pan.html') && doc.includes('Protocol.pdf'));
assert.ok(!/https?:\/\/|\/workspace\/|localStorage|sessionStorage|fetch\(/.test(doc));
writeFileSync(out + 'START.html', doc);
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'ja-JP' });
  await page.route('**/*', (route) => route.abort());
  await page.emulateMedia({ media: 'print' });
  await page.setContent(protocol());
  const gaps = await page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.querySelectorAll('section'), (section) => {
      const f = section.querySelector('footer');
      return Math.round(
        f.getBoundingClientRect().top - f.previousElementSibling.getBoundingClientRect().bottom,
      );
    });
  });
  assert.ok(gaps.length === 5 && gaps.every((px) => px >= 8), 'Print clearance in px ' + gaps);
  await page.pdf({ path: out + 'Protocol.pdf', printBackground: true, preferCSSPageSize: true });
  console.log('Pan field protocol · 5 blank sheets · footer clearance (px)', gaps);
} finally {
  await browser.close();
}
