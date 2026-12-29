import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import axe from 'axe-core';
import { withReader } from './reader-browser.mjs';
import {
  defaults,
  examples,
  harbour,
  fmt,
  plan,
  modes,
  serialize,
  csv,
  frameId,
  rateName,
} from '../studio/plan/model.mjs';

const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : undefined);
const proof = arg('--proof');
const kit = arg('--kit');
if (proof) mkdirSync(proof, { recursive: true });
const errors = [];
const widths = [
  300, 320, 350, 351, 360, 375, 390, 414, 450, 451, 540, 630, 631, 768, 860, 861, 920, 1024, 1030, 1031, 1100,
  1280, 1440, 1920,
];
const privateMark = '非公開のカットメモ';
const extremes = [
  {
    near: 500,
    far: 20000,
    travel: 499.9,
    start: 1200,
    wide: 4,
    tele: 1200,
    sw: 1,
    sh: 1,
    mark: 500,
    px: 32000,
    py: 32000,
    count: 3600,
    rate: 7,
  },
  {
    near: 0.15,
    far: 0.16,
    mark: 0.001,
    travel: -1000,
    start: 1,
    wide: 1,
    tele: 1200,
    px: 1200,
    py: 3000,
    count: 2,
    tol: 25,
  },
  {
    near: 500,
    far: 20000,
    travel: -1000,
    start: 1100.555,
    wide: 25.637,
    tele: 1200,
    sw: 121.333,
    sh: 23.127,
    mark: 491.75,
    px: 32000,
    py: 8050,
    count: 3600,
    rate: 0,
  },
];
await withReader(async (page) => {
  page.setDefaultTimeout(10000);
  const external = arg('--worker');
  if (external) assert.match(external, /^http:\/\/127\.0\.0\.1:\d+\/?$/);
  const path = external ? new URL('/studio/plan/', external).href : '/studio/plan/';
  const el = (id) => page.locator('#' + id);
  const click = (id) => el(id).click();
  const text = (id) => el(id).textContent();
  const input = (key, val) => el('value-' + key).fill(String(val));
  const pick = (id, j) => el(id).locator('button').nth(j).click();
  const go = async (s, m = 0, k = 0) => {
    const spec = serialize(s, m, k);
    await page.goto(path + '#' + spec);
    await page.waitForFunction(
      ([mode, k]) =>
        document.querySelector('#frame')?.textContent === k &&
        document.querySelectorAll('#modes button')[mode]?.getAttribute('aria-pressed') === 'true',
      [m, frameId(k)],
    );
  };
  const access = async (label) => {
    const result = await page.evaluate(async (src) => {
      if (!window.axe) (0, eval)(src);
      return (await window.axe.run()).violations.map((v) => [v.id, v.nodes.slice(0, 4).map((n) => n.target)]);
    }, axe.source);
    assert.deepEqual(result, [], label + ' ' + JSON.stringify(result));
  };
  const download = async (id, name) => {
    const [file] = await Promise.all([page.waitForEvent('download'), click(id)]);
    assert.equal(file.suggestedFilename(), name);
    assert.equal(await file.failure(), null);
    return readFileSync(await file.path(), 'utf8');
  };
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('request', (q) => {
    if (!/^(data|blob):|^http:\/\/127\.0\.0\.1:\d+\//.test(q.url())) errors.push(q.url());
  });
  await page.goto(path);
  const home = page.url().split('#')[0];
  const origin = new URL(home).origin;
  const layout = async (label) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 812 });
      const problems = await page.evaluate(() => {
        const result = [];
        if (document.documentElement.scrollWidth > innerWidth + 1) result.push('page');
        for (const e of document.querySelectorAll(
          '.monitor,.card,.cards button,.slate,.details,.stats,.modes button,dl,fieldset,footer,button,#curve,.timeline,.verdict',
        )) {
          if (!e.getClientRects().length) continue;
          if (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1)
            result.push(e.id || e.className || e.tagName);
        }
        const l = document.querySelector('.slate').getBoundingClientRect(),
          r = document.querySelector('#clip').getBoundingClientRect();
        if (r.width && l.right > r.left) result.push('slates');
        return result;
      });
      assert.deepEqual(problems, [], label + ' ' + width + 'px ' + problems);
    }
  };
  const printed = async (name) => {
    await page.emulateMedia({ media: 'print' });
    const data = await page.evaluate(async () => {
      window.dispatchEvent(new Event('beforeprint'));
      await document.fonts.ready;
      const sheet = document.querySelector('#paper'),
        footer = sheet.querySelector('footer');
      const bounds = sheet.getBoundingClientRect();
      const out = [...sheet.querySelectorAll('header,table,th,td,figure,figcaption,#printNote,h2,p')].filter(
        (x) => x.getBoundingClientRect().right > bounds.right - 32 || x.scrollWidth > x.clientWidth + 1,
      );
      const result = {
        height: (bounds.height * 25.4) / 96,
        footer: (footer.getBoundingClientRect().bottom * 25.4) / 96,
        out: out.map((x) => x.textContent.slice(0, 36)),
        photos: sheet.querySelectorAll('svg').length,
        name: sheet.querySelector('#printName').textContent,
        note: sheet.querySelector('#printNote').textContent,
        rows: sheet.querySelectorAll('table:nth-of-type(2) tbody tr').length,
      };
      window.dispatchEvent(new Event('afterprint'));
      return result;
    });
    await page.emulateMedia({ media: null });
    assert.ok(data.height < 297 && data.footer < 287, name + ' ' + JSON.stringify(data));
    assert.deepEqual(data.out, [], name);
    assert.equal(data.photos, (await el('value-count').inputValue()) === '2' ? 2 : 3);
    assert.equal(data.name, (await el('name').inputValue()).trim() || '_______________________');
    assert.equal(data.note, (await el('note').inputValue()).trim());
    if (proof)
      await page.pdf({ preferCSSPageSize: true, printBackground: true, path: join(proof, name + '.pdf') });
    return data;
  };
  const check = async (s, m, k) => {
    const ref = plan(s),
      r = ref.views[m].frames[k];
    assert.equal(await text('frame'), frameId(k));
    assert.equal(await el('position').inputValue(), String(k));
    assert.equal(await el('modes').locator('button[aria-pressed="true"]').textContent(), modes[m]);
    assert.equal(await text('lens'), fmt(r.f, 3) + ' mm');
    assert.match(await text('timing'), new RegExp(rateName(s.rate) + ' fps'));
    assert.deepEqual(await page.locator('#stats dd').allTextContents(), [
      fmt(r.f, 3) + ' mm',
      fmt(r.pixels, 1) + ' px',
      fmt(100 * r.bg) + '%',
      fmt(r.h) + '°',
    ]);
    for (const [key, value] of Object.entries(s))
      assert.equal(await el('value-' + key).inputValue(), String(value), key);
    assert.doesNotMatch(await page.locator('main').innerText(), /Infinity|NaN|undefined/);
    assert.doesNotMatch(await el('screen').innerHTML(), /Infinity|NaN|undefined/);
  };
  await check(defaults, 0, 0);
  await access('first visit');
  const [pocket] = await Promise.all([page.waitForEvent('download'), click('pocket')]);
  assert.equal(pocket.suggestedFilename(), 'Miramenta-Camera.zip');
  assert.ok(readFileSync(await pocket.path()).equals(readFileSync('public/studio/Miramenta-Camera.zip')));
  assert.equal(await el('minus').isDisabled(), true);
  await pick('jumps', 1);
  await check(defaults, 0, 67);
  await pick('jumps', 2);
  await check(defaults, 0, 70);
  await click('minus');
  await check(defaults, 0, 69);
  await click('plus');
  await check(defaults, 0, 70);
  await click('guides');
  assert.doesNotMatch(await text('basis'), /破線/);
  await click('guides');
  await el('position').press('End');
  await check(defaults, 0, 95);
  assert.equal(await el('plus').isDisabled(), true);
  assert.match(await text('advice'), /F067.*14\.286%.*1\.2571 m.*F070/);
  await layout('default');
  const preset = await download('offline', 'Miramenta-Camera.html');
  assert.ok(preset.includes(serialize(defaults, 0, 95)));
  await pick('fixes', 0);
  await check({ ...defaults, travel: 1.257 }, 0, 95);
  assert.equal(await el('fixes').locator('button').count(), 0);
  await click('reset');
  await pick('fixes', 1);
  await check({ ...defaults, wide: 21 }, 0, 95);
  await click('theme');
  await access('dark');
  for (const [i, [label, delta]] of examples.entries()) {
    const s = { ...defaults, ...delta };
    await pick('examples', i);
    await el('position').press('Home');
    await check(s, 0, 0);
    for (let m = 0; m < modes.length; m++) {
      await pick('cards', m);
      await check(s, m, s.count - 1);
      assert.equal(await page.evaluate(() => document.activeElement.id), 'viewer');
    }
    await pick('modes', 0);
    if (proof) await printed('sample-' + i);
  }
  await click('theme');
  for (const [i, key] of Object.keys(harbour).entries()) {
    const s = { ...defaults, ...harbour[key] };
    const k = 66 + i;
    const url = new URL('/studio/#CN-021-' + key + '.' + k, home).href;
    await page.goto(url);
    await page.locator('#shotPlan').waitFor({ state: 'attached' });
    await click('shotPlan');
    await check(s, 0, k);
    assert.equal(await el('goStudio').evaluate((a) => a.href), url);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await go(defaults, 0, 78);
  await click('toSetup');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'setup');
  const box = await el('value-travel').boundingBox();
  await input('travel', '');
  const after = await el('value-travel').boundingBox();
  assert.deepEqual(after, box);
  assert.equal(await el('value-travel').getAttribute('aria-invalid'), 'true');
  assert.equal(await el('viewer').evaluate((e) => e.inert), true);
  assert.equal(await el('report').isVisible(), false);
  assert.match(await text('invalid'), /移動量/);
  await access('invalid');
  await input('travel', 4);
  assert.match(await text('invalid'), /0.10 m/);
  await input('travel', 1.25);
  await click('backToView');
  await check({ ...defaults, travel: 1.25 }, 0, 78);
  await page.locator('.skip').focus();
  await page.keyboard.press('Enter');
  await check({ ...defaults, travel: 1.25 }, 0, 78);
  await input('count', 2);
  await click('play');
  await page.waitForFunction(() => document.querySelector('#play').textContent === '再生');
  await check({ ...defaults, travel: 1.25, count: 2 }, 0, 1);
  await go(defaults);
  await click('play');
  await page.waitForFunction(() => +document.querySelector('#position').value > 3);
  await click('play');
  assert.equal(await text('play'), '再生');
  assert.ok(+(await el('position').inputValue()) > 3);
  await page.goto(path + '#c1/not-readable');
  await page.waitForFunction(() => document.getElementById('status').textContent.includes('港'));
  await check(defaults, 0, 0);
  await el('name').fill('撮'.repeat(20));
  await el('note').fill('録'.repeat(64));
  await go(defaults, 0, 94);
  assert.equal((await printed('max-lines')).rows, 8);
  await click('measureExample');
  assert.match(await text('observedDiff'), /F081.*-0\.6337/);
  assert.match(await text('observedBasis'), /F069.*F071/);
  assert.match(await text('observedTol'), /範囲外/);
  await printed('max-with-measurements');
  await pick('measureActions', 0);
  await check(defaults, 0, 81);
  await pick('measureActions', 1);
  await check(defaults, 0, 71);
  await page.locator('#readings summary').click();
  await access('with a study');
  await layout('observations');
  const fileUpload = async (raw) => {
    await el('dataFile').setInputFiles({ name: 'marks.csv', mimeType: 'text/csv', buffer: Buffer.from(raw) });
    await page.waitForFunction(
      () =>
        document.getElementById('measureStatus').textContent ||
        document.getElementById('measureError').textContent,
    );
  };
  for (const key of Object.keys(harbour)) {
    const s = { ...defaults, ...harbour[key] };
    await go(s, 0, 27);
    await click('measureExample');
    assert.match(await text('measureStatus'), new RegExp('港 ' + key + '.*96コマ'));
    assert.match(await text('observedTol'), key === 'A' ? /「範囲外」/ : /「範囲内」/);
    const getResults = async () => {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('#measureActions button').last().click(),
      ]);
      assert.equal(file.suggestedFilename(), 'Miramenta-Observed.csv');
      const data = readFileSync(await file.path(), 'utf8');
      assert.equal(data.trim().split('\r\n').length, 97);
      assert.ok(!data.includes('撮撮') && !data.includes('録録'));
      return data;
    };
    const sampleCSV = await getResults();
    await fileUpload(sampleCSV);
    assert.equal(await getResults(), sampleCSV);
    if (kit) {
      const data = readFileSync(join(kit, '01_Harbour/CN-021-' + key + '-decoded.csv'), 'utf8');
      await fileUpload(data);
      assert.equal(await getResults(), sampleCSV);
    }
  }
  if (kit) {
    await fileUpload(readFileSync(join(kit, '01_Harbour/CN-021-A-decoded.csv'), 'utf8'));
    assert.match(await text('measureError'), /一致しません/);
  }
  await go(defaults, 0, 0);
  await fileUpload(csv(plan(defaults), 0));
  assert.match(await text('measureError'), /多く|計算表/);
  await fileUpload('0,560\n95,580\n95,1');
  assert.match(await text('measureError'), /重複/);
  assert.equal(await el('measured').isVisible(), false);
  await fileUpload('0,523.212345\n95,533.676591');
  assert.match(await text('measureStatus'), /2コマ.*未入力/);
  assert.match(await text('observedTol'), /境界/);
  await el('edge').fill('0');
  assert.match(await text('observedTol'), /範囲内/);
  await el('edge').fill('1.5');
  assert.match(await text('observedTol'), /境界/);
  const capture = async (label, name) => {
    const [f] = await Promise.all([
      page.waitForEvent('download'),
      el('measureActions').getByRole('button', { name: label }).click(),
    ]);
    assert.equal(f.suggestedFilename(), name);
    const content = readFileSync(await f.path(), 'utf8');
    assert.ok(!content.includes('撮撮') && !content.includes('録録'));
    return content;
  };
  const saved = await download('offline', 'Miramenta-Camera.html');
  assert.ok(!saved.includes('523.212345') && !saved.includes('533.676591'));
  await pick('modes', 1);
  assert.equal(await el('measured').isVisible(), false);
  await click('calculate');
  assert.match(await text('observedTol'), /判定対象外/);
  await click('clear');
  assert.equal(await el('measured').isVisible(), false);
  assert.equal(await el('observed').inputValue(), '');
  await el('observed').fill('0,2\n95,5');
  await click('calculate');
  assert.match(await text('measureError'), /上限/);
  await click('clear');
  await go(defaults, 0, 31);
  await el('edge').fill('0.75');
  await fileUpload('0,560\n95,640');
  const raw = await capture(/測定値だけ/, 'Miramenta-Marks.csv');
  const full = await capture(/照合結果のCSV/, 'Miramenta-Observed.csv');
  const session = await capture(/再開用JSON/, 'Miramenta-Session.json');
  assert.deepEqual(raw.trim().split('\r\n'), ['コマ,前景幅_px', '0,560', '95,640']);
  assert.deepEqual(JSON.parse(session).samples, [
    [0, 560],
    [95, 640],
  ]);
  await click('clear');
  await el('edge').fill('1');
  await fileUpload(raw);
  assert.equal(await el('edge').inputValue(), '1');
  await fileUpload(full);
  assert.equal(await el('edge').inputValue(), '0.75');
  await go({ ...defaults, px: 1600 }, 0, 35);
  await fileUpload(full);
  assert.match(await text('measureError'), /一致しません/);
  const open = async () => {
    await el('dataFile').setInputFiles({
      name: 'shot.json',
      mimeType: 'application/json',
      buffer: Buffer.from(session),
    });
    await el('resume').waitFor();
    assert.match(await text('resumeSummary'), /F031.*96コマ中2コマ/);
  };
  await open();
  await click('cancelResume');
  assert.equal(await text('frame'), 'F035');
  await open();
  await click('acceptResume');
  assert.equal(await text('frame'), 'F031');
  assert.equal(await el('observed').inputValue(), '0,560\n95,640');
  assert.match(await text('measureStatus'), /96コマのうち2コマ/);
  assert.equal(await capture(/照合結果のCSV/, 'Miramenta-Observed.csv'), full);
  assert.equal(page.url(), home + '#' + serialize(defaults, 0, 31));
  await click('clear');
  for (const [i, e] of extremes.entries()) {
    for (let m = 0; m < 3; m++) {
      const s = { ...defaults, ...e };
      await go(s, m, s.count - 1);
      await check(s, m, s.count - 1);
      if (i === 0 && m === 1) await layout('limits');
      await printed('limits-' + i + '-' + m);
    }
  }
  const personal = {
    ...defaults,
    travel: -3.125,
    px: 1080,
    py: 1920,
    sw: 24,
    sh: 36,
    count: 156,
    rate: 3,
    tol: 1.25,
    ease: 0,
  };
  await go(personal, 2, 58);
  await el('name').fill(privateMark);
  await el('note').fill(privateMark + ' <b>印刷のみ</b>');
  await check(personal, 2, 58);
  await printed('portrait');
  assert.match(await text('gate'), /20\.25 × 36 mm/);
  await layout('portrait');
  // A portrait delivery must not draw mountains or scenery in its side bars.
  const stray = await page.locator('#screen svg').evaluate(async (element) => {
    const source = element.cloneNode(true);
    source.setAttribute('width', '320');
    source.setAttribute('height', '180');
    const img = new Image();
    img.src =
      'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(source));
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 180;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const bytes = ctx.getImageData(0, 0, 320, 180).data;
    let count = 0;
    for (let i = 3; i < bytes.length; i += 4) {
      const x = Math.floor(i / 4) % 320;
      if ((x < 108 || x >= 212) && bytes[i]) count++;
    }
    return [count, bytes[(90 * 320 + 160) * 4 + 3]];
  });
  assert.deepEqual(stray, [0, 255]);
  for (let m = 0; m < 3; m++) {
    await pick('modes', m);
    const data = await download('csv', 'Miramenta-' + ['hold', 'move', 'zoom'][m] + '.csv');
    assert.equal(data, csv(plan(personal), m));
    assert.ok(!data.includes(privateMark));
  }
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', { value: null, configurable: true }),
  );
  await click('share');
  const shared = home + '#' + serialize(personal, 2, 58);
  assert.equal(await el('fallback').inputValue(), shared);
  assert.equal(page.url(), shared);
  await click('minus');
  assert.equal(await el('fallback').isVisible(), false);
  await click('plus');
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (s) => (window.lastShared = s) },
      configurable: true,
    }),
  );
  await click('share');
  assert.equal(await page.evaluate(() => window.lastShared), shared);
  const copy = await download('offline', 'Miramenta-Camera.html');
  assert.ok(!copy.includes(privateMark));
  assert.ok(!copy.includes(origin));
  await page.goto(home);
  await page.goto(shared);
  await check(personal, 2, 58);
  const cases = [
    [copy, personal, 2, 58],
    [preset, defaults, 0, 95],
  ];
  if (kit) cases.push([readFileSync(resolve(kit, 'Miramenta-Camera.html'), 'utf8'), defaults, 0, 0]);
  for (const [i, [body, settings, mode, k]] of cases.entries()) {
    const url = origin + '/offline/' + i + '.html';
    await page.route('**/*', (r) => {
      if (r.request().url() === url) return r.fulfill({ body, contentType: 'text/html; charset=utf-8' });
      if (r.request().url().startsWith('blob:')) return r.continue();
      errors.push('offline requested ' + r.request().url());
      return r.abort();
    });
    await page.goto(url);
    await check(settings, mode, k);
    assert.equal(await page.locator('[data-net],#share,#pocket,#brand[href],script[src]').count(), 0);
    assert.equal(await el('note').inputValue(), '');
    assert.equal(await el('name').inputValue(), '');
    assert.equal(await el('observed').inputValue(), '');
    await click('reset');
    await click('measureExample');
    assert.match(await text('observedBasis'), /F069.*F071/);
    await pick('modes', 1);
    await el('position').press('End');
    const again = await download('offline', 'Miramenta-Camera.html');
    assert.ok(again.includes(serialize(defaults, 1, 95)));
    assert.ok(Math.abs(again.length - body.length) < 120);
    await access('portable');
    await page.unroute('**/*');
  }
  assert.deepEqual(errors, []);
});
console.log(
  'PASS · camera planner · 7 examples × 3 modes · 4 studio round trips · ' +
    widths.length +
    ' widths · light, dark, error & offline accessibility · print bounds, playback, CSV, shared and saved settings',
);
