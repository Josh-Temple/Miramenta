// Exercise the public reader itself, including the localized presets and their download buttons.
import { launchBrowser } from '../../scripts/reader-browser.mjs';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createRequire } from 'node:module';

const root = fileURLToPath(new URL('..', import.meta.url));
const kit = join(root, 'out/kit');
const source = resolve(process.argv[2] || 'out/public/Miramenta.html');
const folders = [
  '01_Harbour',
  '02_Counter',
  '03_Platform',
  '04_Charts',
  '05_Blender',
  '06_Timelines',
  '07_Reference',
];
const path = (i, name) => join(kit, folders[i - 1], name);
for (const f of folders) mkdirSync(join(kit, f), { recursive: true });
mkdirSync(join(root, 'out/work'), { recursive: true });
copyFileSync(join(root, '../LICENSE'), join(kit, 'LICENSE'));
const errors = [];
const browser = await launchBrowser();
try {
  const context = await browser.newContext({
    locale: 'ja-JP',
    reducedMotion: 'reduce',
    offline: true,
    viewport: { width: 1240, height: 960 },
  });
  const url = 'http://127.0.0.1/Miramenta.html';
  await context.route('**/*', (route) => {
    if (route.request().url() === url)
      return route.fulfill({ path: source, contentType: 'text/html; charset=utf-8' });
    errors.push('Unexpected request ' + route.request().url().slice(0, 160));
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(10000);
  const open = async (id) => {
    await page.evaluate((id) => (location.hash = 'field/' + id), id);
    await page.locator('[data-sheet="' + id + '"]').waitFor({ state: 'attached' });
    await page.locator('.fn-controls').first().waitFor();
  };
  const button = (name) => page.getByRole('button', { name, exact: true });
  const save = async (name, file) => {
    const event = page.waitForEvent('download');
    await button(name).click();
    await (await event).saveAs(file);
  };
  await page.goto(url + '#field');
  await page.locator('.fn-index').waitFor();
  await open('CN-021');
  for (const [i, plan] of [...'ABCD'].entries()) {
    await page.locator('.fn-controls .fn-buttons button').nth(i).click();
    await save('96コマのCSVを保存', path(1, 'CN-021-' + plan + '.csv'));
  }
  await open('CN-004');
  for (const [name, take] of [
    ['同じ側でつなぐ', 'Same'],
    ['軸を越えて直結', 'Cross'],
    ['新しい側の全景を挟む', 'Wide'],
  ]) {
    await button(name).click();
    await save('撮影割りをCSVで保存', path(2, 'CN-004-' + take + '.csv'));
  }
  await open('CN-015');
  await save('三案の切点表をCSVで保存', path(3, 'CN-015-Cues.csv'));
  for (const [name, take] of [
    ['J 先行', 'J'],
    ['同時', 'Sync'],
    ['L 残す', 'L'],
  ]) {
    await button(name).click();
    await save('WAVを保存', path(3, 'CN-015-' + take + '.wav'));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

// Use the reader's PCM writer for the discrete clock and train as well.
// Cut times outside [0, 6] keep just one of the two synthesized atmospheres.
const timing = join(root, '../src/components/field/Timing.tsx');
const target = join(root, 'out/work/wave.cjs');
await build({
  stdin: {
    contents: readFileSync(timing, 'utf8') + '\nexport { pcmWave };',
    loader: 'tsx',
    resolveDir: dirname(timing),
  },
  outfile: target,
  define: { 'import.meta.env.MODE': JSON.stringify('production') },
  platform: 'node',
  format: 'cjs',
  bundle: true,
  jsx: 'automatic',
});
const { pcmWave } = createRequire(import.meta.url)(target);
for (const [take, cut] of [
  ['J', 2.5],
  ['Sync', 3],
  ['L', 3.5],
  ['Clock', 10],
  ['Train', -10],
]) {
  const file = path(3, 'CN-015-' + take + '.wav');
  const bytes = Buffer.from(await pcmWave(48000, cut).arrayBuffer());
  assert.equal(bytes.length, 44 + 288000 * 2);
  if (cut > 0 && cut < 6) assert.ok(bytes.equals(readFileSync(file)), 'WAV differs for ' + take);
  else writeFileSync(file, bytes);
}
console.log('Verified 8 CSVs and 3 mixed WAV exports. Wrote both continuous stems.');
