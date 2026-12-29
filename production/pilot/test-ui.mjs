import { launchBrowser } from '../../scripts/reader-browser.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import axe from 'axe-core';
import { decode } from '../../studio/pan/model.mjs';
import { resume } from './measure.mjs';
import { restoreTrials } from './trials.mjs';
const out = fileURLToPath(new URL('../out/', import.meta.url));
const root = process.argv[2];
const doc = readFileSync(root ? join(root, '03_Check/START.html') : out + 'check/START.html', 'utf8');
const plan = readFileSync(root ? join(root, '02_Pan/Pan-3.csv') : out + 'pan/Pan-3.csv');
const pan = readFileSync(root ? join(root, 'Miramenta-Pan.html') : out + 'pan/Miramenta-Pan.html', 'utf8');
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 825 }, locale: 'ja-JP' });
  const url = 'http://127.0.0.1/03_Check/START.html';
  const calls = [],
    errors = [];
  await context.route('**/*', (route) => {
    const src = route.request().url().split('#')[0];
    if (src === url || src === 'http://127.0.0.1/Miramenta-Pan.html')
      return route.fulfill({ body: src === url ? doc : pan, contentType: 'text/html;charset=utf-8' });
    calls.push(src);
    return route.abort();
  });
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(url);
  const el = (id) => p.locator('#' + id);
  const upload = (id, buffer) => el(id).setInputFiles({ name: 'private.csv', mimeType: 'text/csv', buffer });
  const download = async (id) => {
    const [d] = await Promise.all([p.waitForEvent('download'), el(id).click()]);
    return readFileSync(await d.path());
  };
  const check = async (label) => {
    for (const width of [320, 360, 390, 640, 768, 851, 1024, 1280]) {
      await p.setViewportSize({ width, height: 844 });
      const geometry = await p.evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
      assert.equal(geometry[0], geometry[1], label + ' ' + width);
    }
    await p.evaluate(axe.source);
    const errors = await p.evaluate(async () =>
      (await window.axe.run()).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    );
    assert.deepEqual(errors, [], label + JSON.stringify(errors));
    if (process.env.PILOT_PROOF) {
      await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({ path: process.env.PILOT_PROOF + '/' + label + '.png' });
    }
  };
  assert.equal(await el('shot').inputValue(), '0');
  await upload('plan', plan);
  await p.waitForFunction(() => document.querySelector('#spec').textContent.includes('16コマ'));
  assert.equal(decode((await el('reference').getAttribute('href')).split('#')[1]).s.lens, 35);
  assert.equal((await download('template')).toString().trim().split('\n').length, 17);
  await el('values').fill('0,20\n0,2');
  await el('check').click();
  assert.match(await el('warning').innerText(), /重複/);
  await el('values').fill('0,out\n7,960,42\n8,970');
  await el('check').click();
  assert.equal(await p.locator('#lines tr').count(), 3);
  assert.match(await el('results').innerText(), /範囲内 1.*境界 1/);
  const report = await download('report');
  assert.equal(resume(report.toString()).result.read, 2);
  await check('camera');
  if (process.env.PILOT_PROOF)
    await p.pdf({
      path: process.env.PILOT_PROOF + '/summary.pdf',
      preferCSSPageSize: true,
      printBackground: true,
    });
  await el('edge').fill('0');
  assert.ok(await el('answer').isHidden());
  await el('check').click();
  assert.match(await el('results').innerText(), /範囲内 2/);
  await el('values').fill('');
  await upload('resume', report);
  await el('answer').waitFor();
  assert.equal(await el('edge').inputValue(), '1');
  assert.equal((await download('report')).toString(), report.toString());
  await el('try').click();
  await p.emulateMedia({ colorScheme: 'dark' });
  const consent = p.getByLabel('P01 同意確認');
  const time = p.getByLabel('P01 秒数');
  assert.ok(await time.isDisabled());
  await consent.check();
  await p.getByLabel('P01 進行').selectOption('complete');
  await time.fill('59.90');
  await el('saveTrials').click();
  assert.match(await el('trialMsg').innerText(), /3項目/);
  for (const name of ['結論', '根拠', '代案']) await p.getByLabel('P01 ' + name).selectOption('1');
  assert.match(await el('totals').innerText(), /達成 1.*判定保留/);
  const scores = await download('saveTrials');
  assert.equal(restoreTrials(scores.toString())[0].time, '59.9');
  await consent.uncheck();
  assert.equal(await time.inputValue(), '');
  assert.equal(restoreTrials((await download('saveTrials')).toString())[0].consent, false);
  p.once('dialog', (d) => d.accept());
  await upload('loadTrials', scores);
  await p.waitForFunction(() => document.getElementById('trialMsg').innerText.includes('再計算'));
  assert.equal(await time.inputValue(), '59.9');
  await check('observer');
  for (const [i, a] of (await p.locator('#cards a').all()).entries()) {
    const [win] = await Promise.all([context.waitForEvent('page'), a.click()]);
    await win.locator('#position').waitFor();
    assert.equal(await win.locator('#position').inputValue(), String(7 + i));
    assert.equal(await win.locator('#in-count').inputValue(), '16');
    assert.equal(await win.locator('#in-shutter').inputValue(), '180');
    await win.close();
  }
  assert.equal(p.url(), url);
  assert.deepEqual(calls, []);
  assert.deepEqual(errors, []);
  console.log(
    'PASS · blank observer form, consent, withdrawal, two neutral starting frames, import and resume, 8 widths, axe and offline isolation',
  );
} finally {
  await browser.close();
}
