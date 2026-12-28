import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { preview } from 'vite';
import axe from 'axe-core';
import { launchBrowser } from '../../scripts/reader-browser.mjs';
import { version, plans, readBackup } from './study.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = resolve(here, '../out/trial-test');
const dir = process.argv[2] ? resolve(process.argv[2]) : resolve(here, '../out/trial-build');
const server = await preview({
  configFile: false,
  publicDir: false,
  appType: 'mpa',
  build: { outDir: dir },
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
});
const base = server.resolvedUrls.local[0];
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({
    locale: 'ja-JP',
    reducedMotion: 'reduce',
    viewport: { width: 1200, height: 920 },
  });
  const issues = [];
  await ctx.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(base) || /^(blob|data):/.test(url)) return route.continue();
    issues.push(url);
    return route.abort();
  });
  ctx.on('page', (p) => p.on('pageerror', (e) => issues.push(e.message)));
  const page = await ctx.newPage();
  const loc = (id) => page.locator('#' + id);
  const click = (id) => loc(id).click();
  const sample = async () =>
    page.evaluate(async (src) => {
      if (!window.axe) (0, eval)(src);
      return (await window.axe.run()).violations.map((v) => [v.id, v.nodes.slice(0, 5).map((n) => n.target)]);
    }, axe.source);
  const upload = async (input) =>
    loc('source').setInputFiles({
      name: 'records.json',
      mimeType: 'application/json',
      buffer: Buffer.from(input),
    });
  const download = async (id) => {
    const when = page.waitForEvent('download');
    await click(id);
    return readFileSync(await (await when).path(), 'utf8');
  };
  page.on('dialog', (d) => d.accept());
  page.setDefaultTimeout(9000);
  await page.goto(base + 'START.html');
  await loc('answer1').waitFor();
  assert.equal(await loc('start').isDisabled(), true);
  assert.equal(await loc('result').textContent(), '未集計');
  for (const width of [300, 320, 360, 390, 414, 520, 720, 721, 768, 900, 1024, 1250, 1600]) {
    await page.setViewportSize({ width, height: 810 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.equal(overflow, 0, 'page overflows at ' + width);
    if (width === 390 || width === 1250) await page.screenshot({ path: join(out, 'desk-' + width + '.png') });
  }
  await page.setViewportSize({ width: 1152, height: 870 });
  const access = await sample();
  if (access.length) issues.push(access);
  const all = await page.evaluate(() => {
    const text = (id) => document.getElementById(id);
    const result = [];
    for (const person of Array.from(text('person').options)) {
      text('person').value = person.value;
      text('person').dispatchEvent(new Event('change'));
      for (const t of Array.from(text('trial').options)) {
        text('trial').value = t.value;
        text('trial').dispatchEvent(new Event('change'));
        result.push([
          text('role').textContent.split('　')[0],
          text('prompt').textContent,
          text('reader').getAttribute('href'),
        ]);
      }
    }
    return result;
  });
  assert.deepEqual(
    all,
    plans.map((p) => [p.key, p.prompt, p.file]),
  );
  for (const p of [plans[0], plans[3], plans[30], plans[31]]) {
    await loc('person').selectOption(p.pid);
    await loc('trial').selectOption(String(plans.indexOf(p)));
    const pending = ctx.waitForEvent('page');
    await click('reader');
    const app = await pending;
    await app
      .locator(p.group === 'P' ? '.film-head' : '.lesson-card')
      .first()
      .waitFor();
    assert.ok(app.url().endsWith(p.route));
    await app.close();
  }
  await loc('person').selectOption('P01');
  await loc('consent').check();
  await click('start');
  assert.ok(await loc('trial').isDisabled());
  await page.waitForFunction(() => parseFloat(document.getElementById('watch').textContent) > 0.15);
  await click('stop');
  assert.ok(Number(await loc('elapsed').inputValue()) > 0);
  await loc('elapsed').fill('60');
  await loc('issue').selectOption('重大');
  for (const i of [0, 1, 2]) await loc('answer' + i).selectOption('可');
  await click('apply');
  assert.match(await loc('warning').textContent(), /重大/);
  await loc('note').fill('  =TEST("記録")\n2行目');
  await click('apply');
  assert.equal(await loc('result').textContent(), '重大な問題あり');
  const backup = await download('save');
  assert.deepEqual(Object.keys(readBackup(backup)), ['P01-1-1']);
  const csv = await download('csv');
  assert.equal(csv.trim().split(/\r?\n/).length, 41);
  assert.match(csv, /"'=TEST\(""記録""\) 2行目"/);
  await click('remove');
  assert.equal(await loc('count').textContent(), '0 / 40');
  await upload(backup);
  await page.waitForFunction(() => document.getElementById('count').textContent === '1 / 40');
  await upload('{"schema":0}');
  await page.waitForFunction(() => document.getElementById('status').textContent.includes('読み込めません'));
  assert.equal(await loc('count').textContent(), '1 / 40');
  await click('next');
  await loc('state').selectOption('時間切れ');
  assert.equal(await loc('elapsed').inputValue(), '180');
  await loc('state').selectOption('中断');
  const fixtures = JSON.parse(readFileSync(join(out, 'generated-fixtures.json')));
  await upload(JSON.stringify({ schema: version, records: fixtures[1].records }));
  await page.waitForFunction(() => document.getElementById('result').textContent === '試用基準を満たす');
  assert.equal(await loc('count').textContent(), '40 / 40');
  assert.equal(await loc('empty').isDisabled(), true);
  await loc('person').selectOption('N01');
  assert.deepEqual(await loc('answer0').locator('option').allTextContents(), [
    '選択してください',
    'A',
    'B',
    '未答',
  ]);
  await click('remove');
  assert.equal(await loc('count').textContent(), '38 / 40');
  assert.equal(await loc('result').textContent(), '未集計');
  await click('empty');
  assert.equal(await loc('person').inputValue(), 'N01');
  assert.deepEqual(issues, []);
  console.log(
    'PASS · 40 slots, isolated readers, axe, 13 widths, timer, consent, review, CSV, save/resume and withdrawal',
  );
} finally {
  await browser.close();
  await server.close();
}
