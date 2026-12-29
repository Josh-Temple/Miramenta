// Run the same interactions on the Vite build and on an extracted ZIP.
// Downloads are inspected for local paths. No off-host connection is allowed.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { preview } from 'vite';
import axe from 'axe-core';
import { launchBrowser } from './reader-browser.mjs';
import { csv, serial, parse, initial, frame, select, code } from '../studio/sequence/study.mjs';

const offline = process.argv.includes('--kit');
const full = process.argv.includes('--realtime');
const worker =
  process.argv.includes('--worker') && new URL(process.argv[process.argv.indexOf('--worker') + 1]);
if (worker) {
  assert.ok(!offline && worker.protocol === 'http:' && worker.hostname === '127.0.0.1');
  assert.equal(worker.href, worker.origin + '/');
}

const out = resolve(
  offline ? process.argv[process.argv.indexOf('--kit') + 1] || 'production/out/kit' : 'dist',
);
const edits = JSON.parse(readFileSync('studio/sequence/edits.json'));
assert.equal(edits.length, 18);
for (const a of edits) {
  for (const b of edits)
    for (const k of [0, 95, 167]) {
      const x = { pair: [a, b], slot: k % 2, k };
      assert.deepEqual(parse(serial(x)), x);
    }
  assert.deepEqual(select(a, 'axis', a.axis), a);
  assert.equal(
    a.cuts.reduce((n, c) => n + c.length, 0),
    168,
  );
  assert.equal(a.cuts[4].dest, 96);
  assert.equal(a.cuts[4].first, a.first);
  assert.equal(a.cuts[5].dest, 120);
  assert.equal(a.cue, { S: 120, J: 60, L: 132 }[a.kind]);
}
for (const invalid of [
  's1',
  's1/C2D24S/C3D24J/1/168',
  's1/C2D24S/C3D24J/2/99',
  's1/C4D24S/C3D24J/0/0',
  'x/y/1/2',
])
  assert.equal(parse(invalid), null);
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
  const home = base + (offline ? '08_Sequence/index.html' : 'studio/sequence/');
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

  const download = async (id, filename) => {
    const [d] = await Promise.all([page.waitForEvent('download'), click(id)]);
    assert.equal(d.suggestedFilename(), filename);
    return readFileSync(await d.path(), 'utf8');
  };
  const position = async (k) => {
    await ready();
    assert.equal(await el('position').inputValue(), String(k));
    const t = await el('film').evaluate((v) => v.currentTime);
    assert.equal(Math.floor(t * 24 + 0.0001), k, frame(k) + ' at ' + t);
  };
  const axeCheck = async () => {
    const issues = await page.evaluate(async (src) => {
      if (!window.axe) (0, eval)(src);
      return (await window.axe.run()).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]);
    }, axe.source);
    assert.deepEqual(issues, []);
  };
  await page.goto(home);
  await position(0);
  for (const dest of ['Miramenta-Workshop.pdf#page=3', 'Miramenta-Screening.pdf']) {
    const link = page.locator('a[href="/studio/' + dest + '"]');
    assert.equal(await link.count(), offline ? 0 : 1);
    // The comparison and unsaved production notes must stay open.
    if (!offline) assert.equal(await link.getAttribute('target'), '_blank');
  }
  if (offline) assert.equal(await el('material').getAttribute('href'), '../FILES.html');
  await axeCheck();
  await click('theme');
  await axeCheck();
  await click('theme');
  await el('strip').locator('button').nth(4).click();
  await position(96);
  await click('prev');
  await position(95);
  assert.match(await el('current').innerText(), /V.*F023/);
  await click('next');
  await position(96);
  assert.match(await el('current').innerText(), /D.*F024/);
  const choose = async (id, i) => {
    const b = el(id).locator('button').nth(i);
    if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click();
  };
  for (const ed of edits) {
    await choose('axis', ['C2', 'C3'].indexOf(ed.axis));
    await choose('first', [22, 24, 26].indexOf(ed.first));
    await choose('kind', ['J', 'S', 'L'].indexOf(ed.kind));
    await position(96);
    assert.match(await el('film').getAttribute('src'), new RegExp(ed.slug + '\\.mp4'));
    assert.deepEqual(
      await el('film').evaluate((v) => [v.videoWidth, v.videoHeight]),
      offline ? [1920, 1080] : [960, 540],
    );
    assert.ok((await el('current').innerText()).includes(frame(ed.first)));
    assert.ok((await el('decisions').innerText()).includes(frame(ed.cue)));
    assert.equal(await download('csv', ed.slug + '.csv'), csv(ed));
    if (!offline) {
      const current = parse(new URL(page.url()).hash.slice(1));
      assert.equal(code(current.pair[0]), code(ed));
    }
  }
  await click('clone');
  assert.equal(await el('b').getAttribute('aria-pressed'), 'true');
  assert.match(await el('difference').innerText(), /同じ案/);
  await choose('kind', 0);
  assert.match(await el('difference').innerText(), /列車音.*だけ/);
  await click('soundCue');
  await position(48);
  await click('cc');
  assert.match(await el('caption').innerText(), /時計/);
  await el('strip').locator('button').nth(3).click();
  await position(72);
  assert.match(await el('caption').innerText(), /列車/);
  await click('a');
  await position(72);
  assert.match(await el('caption').innerText(), /時計/);
  const privateText = '記入内容 <i>非公開</i>';
  await el('response').fill(privateText);
  assert.ok((await download('txt', 'Miramenta-Notes.txt')).includes(privateText));
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  assert.ok(!(await el('paper').textContent()).includes(privateText));
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await el('include').check();
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  assert.ok((await el('paper').textContent()).includes(privateText));
  assert.equal(await el('paper').locator('i').count(), 0);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  if (!offline) {
    await page.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', { value: null, configurable: true }),
    );
    await click('share');
    assert.equal(await el('shareUrl').inputValue(), page.url());
    assert.equal(new URL(page.url()).hash, '#s1/C3D26L/C3D26J/0/72');
    await page.reload();
    await position(72);
    assert.equal(await el('response').inputValue(), '');
  } else {
    assert.ok(await el('share').isHidden());
    assert.equal(page.url(), home);
  }
  for (const width of [300, 320, 360, 390, 450, 570, 760, 909, 910, 980, 1024, 1120, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 844 });
    assert.deepEqual(
      await page.evaluate(() => {
        const bad = document.documentElement.scrollWidth > innerWidth + 1 ? ['page'] : [];
        for (const e of document.querySelectorAll('button,input,td,th,fieldset')) {
          if (e.clientWidth && e.scrollWidth > e.clientWidth + 1) bad.push(e.id || e.tagName);
        }
        return bad;
      }),
      [],
      String(width),
    );
  }
  await click('reset');
  await position(0);
  await click('slow');
  await click('play');
  await page.waitForFunction(() => document.querySelector('#film').currentTime > 0.22);
  await click('play');
  assert.ok(await el('film').evaluate((v) => v.paused && v.playbackRate === 0.5));
  await click('screening');
  assert.ok(await el('theatre').isVisible());
  await axeCheck();
  await click('start');
  await ready('clean');
  await page.waitForFunction(() => document.querySelector('#clean').currentTime > 0.1);
  assert.ok(await el('clean').evaluate((v) => v.playbackRate === 1 && !v.muted));
  assert.ok(await el('start').isHidden());
  assert.ok(!(await el('theatre').innerText()).includes('案'));
  if (full) await page.waitForFunction(() => document.querySelector('#cueCard').textContent === '上映終了');
  await page.keyboard.press('Escape');
  await el('theatre').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.querySelector('#clean').paused);
  if (full) {
    await click('watch');
    await page.waitForFunction(
      () =>
        document.querySelector('#play').textContent === '再生' &&
        document.querySelector('#position').value === '167',
    );
    await position(167);
  }
  await page.goto(home + '#bad');
  assert.match(await el('notice').innerText(), /復元できません/);
  await position(0);
  assert.deepEqual(errors, []);
  console.log(
    'PASS sequence ·',
    offline ? 'portable' : worker ? 'worker' : 'web',
    '· 18 edits, 15 widths, 972 pair links, actual frames and CSVs, captions, private answers, blind screening, axe',
  );
} finally {
  await browser.close();
  await server?.close();
}
