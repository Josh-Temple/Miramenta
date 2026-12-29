import { withReader } from './reader-browser.mjs';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';
import { evaluate, useShot, encode, csv } from '../studio/pan/model.mjs';
import { frameId } from '../studio/plan/model.mjs';
const errors = [];
await withReader(async (p) => {
  p.setDefaultTimeout(8500);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('/');
  const base = process.argv[2] || new URL(p.url()).origin;
  const url = base + '/studio/pan/';
  const el = (id) => p.locator('#' + id);
  async function access() {
    await p.addScriptTag({ content: axe.source });
    const bugs = await p.evaluate(async () =>
      (await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map(
        (v) => [v.id, v.nodes.map((n) => n.target)],
      ),
    );
    assert.deepEqual(bugs, []);
  }
  async function check(s, mode, k) {
    assert.equal(await el('frame').innerText(), frameId(k));
    const data = evaluate(s, mode);
    assert.match(await el('stepResult').innerText(), new RegExp(data.needed + 'コマ'));
    const [f] = await Promise.all([p.waitForEvent('download'), el('csv').click()]);
    assert.equal(readFileSync(await f.path(), 'utf8'), csv(data));
  }
  await p.goto(base + '/');
  for (const [i, id] of ['CN-017', 'CN-024', 'CN-032'].entries()) {
    await p.goto(base + '/#field/' + id);
    await p.locator('a[href="/studio/pan/#' + id + '"]').click();
    const { s, k } = useShot(i);
    await check(s, 1, k);
    await el('linear').click();
    await check(s, 0, k);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(url + '#CN-032');
  await el('plus').click();
  assert.match(await el('finding').innerText(), /F007 と F008 の間で通過/);
  assert.match(await el('toleranceResult').innerText(), /該当なし/);
  assert.match(await el('pair').innerText(), /57.13%[\s\S]*42.87%/);
  const dx = await el('stats').locator('dd').nth(1).innerText();
  assert.match(await el('blurNow').innerText(), /136.2 px/);
  await el('quarter').click();
  assert.match(await el('blurNow').innerText(), /68.1 px/);
  assert.equal(dx, await el('stats').locator('dd').nth(1).innerText());
  for (const id of ['port', 'quick', 'blurNow']) {
    const b = await el(id).boundingBox();
    assert.ok(b.y >= 0 && b.y + b.height <= 844, id + ' left the screen');
  }
  assert.match(await el('continuity').innerText(), /未保存/);
  await p.reload();
  const shot = { ...useShot(2).s, shutter: 90 };
  await check(shot, 1, 8);
  await el('toPair').click();
  await el('in-tolerance').fill('137');
  assert.match(await el('toleranceResult').innerText(), /F007〜F008/);
  await el('in-tolerance').fill('0');
  await el('extend').click();
  await check({ ...shot, count: 17, tolerance: 0 }, 1, 8);
  assert.match(await el('finding').innerText(), /F008 で目標線に一致/);
  await p.goto(url + '#left');
  await check(useShot(3).s, 1, 59);
  await p.goto(url + '#p1/84,42,50,16,1,35,36,1920,180,16,24,100,1,7,1');
  await check(useShot(2).s, 1, 7);
  await p.goto(url);
  await access();
  await el('theme').click();
  await access();
  await el('theme').click();
  for (const width of [
    300, 319, 320, 321, 322, 323, 324, 325, 350, 360, 390, 450, 620, 700, 701, 768, 860, 861, 950, 1030,
    1100, 1280, 1440, 1920,
  ]) {
    await p.setViewportSize({ width, height: 960 });
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'overflow ' + width,
    );
  }
  await el('in-turn').fill('0');
  assert.ok(await el('print').isDisabled());
  await el('reset').click();
  await el('apply').click();
  assert.equal(await el('in-count').inputValue(), '118');
  await el('play').click();
  await p.waitForTimeout(240);
  await el('play').click();
  assert.ok(Number(await el('position').inputValue()) > 59);
  await el('in-streak').fill('-1');
  assert.ok(await el('csv').isDisabled());
  await el('reset').click();
  await el('show').click();
  await el('plus').click();
  const { s } = useShot(1);
  await el('name').fill('非公開の試写');
  await el('note').fill('非公開の試写');
  await el('includeNotes').uncheck();
  await p.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  assert.ok(!(await el('paper').textContent()).includes('非公開'));
  await p.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await el('share').click();
  assert.equal(p.url(), url + '#' + encode(s, 1, 48, 0));
  const [zip] = await Promise.all([p.waitForEvent('download'), el('pocket').click()]);
  assert.ok(readFileSync(await zip.path()).equals(readFileSync('public/studio/Miramenta-Camera.zip')));
  const [file] = await Promise.all([p.waitForEvent('download'), el('offline').click()]);
  const html = readFileSync(await file.path(), 'utf8');
  assert.ok(!html.includes('非公開の試写'));
  assert.ok(!html.includes('/studio/Miramenta-Workshop.pdf'));
  assert.equal(await p.locator('a[href="/studio/Miramenta-Workshop.pdf"]').getAttribute('target'), '_blank');
  await p.route('**/*', (r) =>
    r.request().url() === base + '/local.html'
      ? r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
      : r.abort(),
  );
  await p.goto(base + '/local.html');
  await check(s, 1, 48);
  assert.equal(await p.locator('[data-net],#brand[href],script[src]').count(), 0);
  await access();
  await p.emulateMedia({ media: 'print' });
  await p.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  assert.ok(await el('paper').evaluate((n) => n.scrollHeight < 1123 && n.scrollWidth <= n.clientWidth + 1));
  assert.deepEqual(errors, []);
});
console.log(
  'PASS pan · 3 lesson links · 24 widths · both curves · CSV · light, dark and offline accessibility · timing, private notes, ZIP and A4',
);
