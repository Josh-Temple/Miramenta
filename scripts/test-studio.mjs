// Run the same interactions on the Vite build and on an extracted ZIP.
// Downloads are inspected for local paths. No off-host connection is allowed.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { preview } from 'vite';
import axe from 'axe-core';
import { launchBrowser } from './reader-browser.mjs';
import { defaults, harbour, serialize } from '../studio/plan/model.mjs';

const offline = process.argv.includes('--kit');
const full = process.argv.includes('--realtime');
const worker =
  process.argv.includes('--worker') && new URL(process.argv[process.argv.indexOf('--worker') + 1]);
if (worker) {
  assert.ok(!offline && worker.protocol === 'http:' && worker.hostname === '127.0.0.1');
  assert.equal(worker.href, worker.origin + '/');
}
const partial = process.argv.includes('--draft');
const out = resolve(
  offline ? process.argv[process.argv.indexOf('--kit') + 1] || 'production/out/kit' : 'dist',
);
const info = JSON.parse(readFileSync('studio/cuts.json'));
assert.equal(info.edits.length, 16);
const errors = [];
const browser = await launchBrowser();
let server;
try {
  if (!worker)
    server = await preview({
      configFile: false,
      publicDir: false,
      appType: 'mpa',
      build: { outDir: out },
      preview: { host: '127.0.0.1', port: 0 },
      logLevel: 'error',
    });
  const base = worker ? worker.href : server.resolvedUrls.local[0];
  const home = base + (offline ? 'START.html' : 'studio/');
  const ctx = await browser.newContext({
    locale: 'ja-JP',
    reducedMotion: 'reduce',
    viewport: { width: 1250, height: 920 },
  });
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith(base) || /^(data|blob):/.test(u)) return r.continue();
    errors.push(u);
    return r.abort();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const el = (id) => page.locator('#' + id);
  const click = (id) => el(id).click();
  const ready = async (id = 'film') =>
    page.waitForFunction((id) => {
      const v = document.getElementById(id);
      return v.readyState >= 2 && !v.seeking && v.videoWidth > 0;
    }, id);
  const checkPosition = async (k, id = 'film') => {
    await ready(id);
    assert.equal(await el('position').textContent(), 'F' + String(k).padStart(3, '0'));
    const at = await el(id).evaluate((v) => v.currentTime);
    assert.equal(Math.floor(at * 24 + 0.0001), k, id + ' ' + k + ' at ' + at);
  };
  const checkLinks = async () => {
    const links = await page.locator('a[href]').evaluateAll((els) => els.map((a) => a.href));
    for (const link of links) {
      if (!link.startsWith(base)) {
        assert.ok(!offline && /^https:\/\/github\.com\/Josh-Temple\/Miramenta(?:[/?#]|$)/.test(link), link);
        continue;
      }
      const path = decodeURIComponent(new URL(link).pathname);
      if (partial && path.endsWith('.pdf')) continue;
      const file = resolve(out, '.' + path + (path.endsWith('/') ? 'index.html' : ''));
      assert.ok(file.startsWith(out + sep) && statSync(file).isFile(), file);
    }
  };
  const layout = async (id) => {
    for (const width of [
      300, 320, 360, 365, 366, 390, 414, 520, 521, 650, 759, 760, 761, 768, 800, 860, 861, 900, 920, 921,
      1024, 1280, 1536,
    ]) {
      await page.setViewportSize({ width, height: 810 });
      await page.waitForFunction(
        () => Boolean(document.querySelector('#narrowChoices #pick')) === innerWidth <= 760,
      );
      const bad = await page.evaluate(() => {
        const issues = [];
        if (document.documentElement.scrollWidth > innerWidth) issues.push('page');
        for (const n of document.querySelectorAll(
          '.mast .wrap,.topics a,.transport,.choices button,#stats dd,.track span,.console,.extra,.options,.kicker,#cues button,.files a',
        )) {
          if (n.offsetWidth && n.scrollWidth > n.clientWidth + 1)
            issues.push(n.className + ': ' + n.textContent.slice(0, 30));
        }
        return issues;
      });
      if (bad.length) errors.push([id, width, ...bad]);
    }
  };
  const access = async () => {
    const problems = await page.evaluate(async (script) => {
      if (!window.axe) (0, eval)(script);
      return (await window.axe.run()).violations.map((v) => [
        v.id,
        v.nodes.slice(0, 4).map((n) => n.target.join(' ')),
      ]);
    }, axe.source);
    if (problems.length) errors.push(problems);
  };
  await page.goto(home);
  await checkPosition(0);
  assert.equal(await page.locator('#topics a').count(), 5);
  assert.equal(
    await page.locator('#resources a[href="/studio/Miramenta-Workshop.pdf"]').count(),
    offline ? 0 : 1,
  );
  assert.equal(await page.locator('video[src]').count(), 1);
  for (const id of ['CN-021', 'CN-004', 'CN-011', 'CN-015', 'CN-033']) {
    await page.locator('#topics a[data-id="' + id + '"]').click();
    await page.waitForFunction((id) => document.querySelector('#kicker').textContent.startsWith(id), id);
    const group = info.edits.filter((e) => e.slug.startsWith(id));
    await layout(id);
    await checkPosition(0);
    await access();
    for (const [i, edit] of group.entries()) {
      await page.locator('#variants button').nth(i).click();
      await ready();
      const [path, width, height, duration, paused] = await el('film').evaluate((v) => [
        v.currentSrc,
        v.videoWidth,
        v.videoHeight,
        v.duration,
        v.paused,
      ]);
      assert.ok(path.includes(offline ? edit.path : edit.slug + '.mp4'), path);
      assert.deepEqual(
        [width, height, duration, paused],
        [offline ? 1920 : 960, offline ? 1080 : 540, edit.frames / 24, true],
      );
      assert.equal(await el('frame').getAttribute('max'), String(edit.frames - 1));
      await checkLinks();
      for (const k of new Set([0, ...edit.cuts.map((c) => c.dst), edit.cue ?? 0, edit.frames - 1])) {
        await page.locator('#cues button[data-frame="' + k + '"]').click();
        await checkPosition(k);
        if (edit.values) {
          const expected = serialize({ ...defaults, ...harbour[edit.slug.slice(7)] }, 0, k);
          assert.equal(
            await el('shotPlan').evaluate((a) => a.href),
            base + (offline ? 'Miramenta-Camera.html' : 'studio/plan/') + '#' + expected,
          );
        } else assert.equal(await el('shotPlan').count(), 0);
      }
      await click('back');
      await checkPosition(edit.frames - 2);
      await click('ahead');
      await checkPosition(edit.frames - 1);
      await el('frame').press('Home');
      await el('frame').press('ArrowRight');
      await checkPosition(1);
      if (full) {
        await el('frame').press('Home');
        await click('play');
        await page.waitForFunction(() => document.querySelector('#film').ended);
        assert.equal(await el('frame').inputValue(), String(edit.frames - 1));
      }
    }
    console.log('Checked', id, group.length, 'variants');
  }
  await page.goto(home + '#CN-021-A.67');
  await page.waitForFunction(() => document.querySelector('#position').textContent === 'F067');
  await checkPosition(67);
  await click('compare');
  await checkPosition(67, 'alt');
  assert.match(await el('alt').getAttribute('src'), /CN-021-C.mp4/);
  await el('wipe').press('End');
  assert.equal(await el('wipeValue').textContent(), '100%');
  await click('ahead');
  await checkPosition(68, 'alt');
  await click('half');
  await click('loop');
  await click('play');
  await page.waitForFunction(() => document.querySelector('#film').currentTime > 3.05);
  await click('play');
  assert.ok(await el('alt').isHidden());
  assert.deepEqual(await el('film').evaluate((v) => [v.paused, v.playbackRate, v.loop]), [true, 0.5, true]);
  await click('loop');
  await click('half');
  await page.locator('#variants button').nth(1).click();
  await ready();
  assert.ok(Number(await el('frame').inputValue()) >= 72);
  await page.goto(home + '#CN-011-Match.24');
  await page.waitForFunction(() => document.querySelector('#heading').textContent.includes('封筒'));
  await click('compare');
  await checkPosition(24, 'alt');
  await click('compare');
  await page.goto(home + '#CN-015-L.72');
  await page.waitForFunction(() => document.querySelector('#position').textContent === 'F072');
  assert.match(await el('current').textContent(), /時計の音/);
  await click('silent');
  assert.ok(await el('film').evaluate((v) => v.muted));
  await click('screen');
  assert.ok(await el('show').evaluate((v) => v.muted));
  assert.match(await el('prompt').textContent(), /消音で上映/);
  await click('close');
  await click('silent');
  await click('screen');
  assert.ok(!(await el('show').evaluate((v) => v.muted)));
  assert.match(await el('prompt').textContent(), /音が出ます/);
  await click('roll');
  await page.waitForFunction(() => document.querySelector('#show').ended);
  assert.match(await el('prompt').textContent(), /場所/);
  await page.keyboard.press('Escape');
  await el('screening').waitFor({ state: 'hidden' });
  await page.goto(home + '#CN-033-Train.999');
  await page.waitForFunction(() => document.querySelector('#position').textContent === 'F071');
  await checkPosition(71);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await ready();
  await access();
  await page.route('**/*mp4*', (r) => r.abort());
  await page.locator('#variants button').first().click();
  await el('error').waitFor();
  assert.ok(await el('play').isDisabled());
  if (offline) {
    await page.goto(base + 'FILES.html');
    await checkLinks();
    await access();
  }
  assert.deepEqual(errors, []);
  console.log(
    '[studio] PASS',
    offline ? 'offline' : worker ? 'worker' : 'website',
    '· 16 versions, 23 widths, controls, accessible descriptions, split views, screening, missing media and links',
  );
} finally {
  await browser.close();
  await server?.close();
}
