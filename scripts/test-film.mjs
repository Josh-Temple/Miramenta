import { checkPresets } from './test-study-prompts.mjs';
import {
  checkSightline,
  checkDialogue,
  checkEditStorage,
  checkLabLayouts,
  checkAtlasHistory,
} from './test-lab-controls.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { withPlates } from './render-plates.mjs';
import { withReader } from './reader-browser.mjs';
import { filmEdition } from './film-book.mjs';
import { defaults, serialize, plan } from '../studio/plan/model.mjs';

const entries = JSON.parse(fs.readFileSync('data/entries.json', 'utf8')).filter(
  (e) => e.discipline === 'cinema',
);
const filmBook = filmEdition(
  entries,
  ...['lessons', 'glossary'].map((name) => JSON.parse(fs.readFileSync('data/' + name + '.json', 'utf8'))),
);
assert.equal(entries.length, 40);
assert.equal(filmBook.lessons.length, 5);
assert.deepEqual(
  filmBook.lessons.flatMap((unit) => unit.ids).sort(),
  entries.map((e) => e.id),
);
assert.ok(
  filmBook.glossary.every(
    (term) => term.entryIds.length && term.entryIds.every((id) => entries.some((e) => e.id === id)),
  ),
);
const movies = entries.filter((e) => e.motion && e.id >= 'CN-017');
assert.equal(movies.length, 24);
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' != ' + y);
await withPlates(async ({ SchematicPlate }, vite) => {
  const { home, projector, harborMove, ringY, ringZ, lightX, lightZ, travelKeys } = await vite.ssrLoadModule(
    '/src/components/plates/harbor.tsx',
  );
  const { initialMove, interpolate, parseMove, formatMove, sightline } = await vite.ssrLoadModule(
    '/src/components/film/move.ts',
  );
  for (const smoothed of [true, false]) {
    const move = { ...initialMove, smooth: smoothed };
    assert.deepEqual(parseMove(formatMove(move)), move);
    near(interpolate(move, 0).x, 0);
    near(interpolate(move, 1).x, -0.85);
    near(interpolate(move, 0.5).x, -0.425);
    assert.equal(Math.abs(interpolate(move, 0.25).x) < 0.85 * 0.25, smoothed);
  }
  for (const invalid of [
    'shot',
    'shot~1~0,35,0,1,0,0~0,0,0,1,0,0',
    'shot~0~0,35,999,1,0,0~0,35,0,1,0,0',
    formatMove(initialMove) + '~',
    'shot~NaN',
  ]) {
    assert.equal(parseMove(invalid), undefined);
  }
  assert.equal(sightline(home), 'left');
  assert.equal(sightline({ ...home, x: -1.7, pan: 23 }), 'inside');
  const diameter = (cam) => cam(0.6, ringY, ringZ).x - cam(-0.6, ringY, ringZ).x;
  const height = (cam) => cam(lightX, 0, lightZ).y - cam(lightX, 9, lightZ).y;
  assert.deepEqual(
    movies.slice(0, 8).map((m) => m.diagramKey),
    travelKeys,
  );
  for (const b of [false, true]) {
    const sheet = plan({ ...defaults, wide: 21, travel: b ? 1.6 : -1.6 }).views[0];
    for (let i = 0; i < 96; i++) {
      const setup = (key) => harborMove(key, b, i / 95);
      const cam = (key) => projector(setup(key).rig);
      near(diameter(cam('dolly-zoom')), diameter(projector(home)));
      const mark = sheet.frames[i];
      near(mark.f, setup('dolly-zoom').rig.lens);
      near(mark.x, setup('dolly-zoom').rig.z);
      near(mark.pixels, diameter(cam('dolly-zoom')) * 6);
      near(mark.bg, height(cam('dolly-zoom')) / height(projector(home)));
      for (const name of ['arc-shot', 'crane-rise', 'dolly-zoom']) {
        const ring = cam(name)(0, ringY, ringZ);
        near(ring.x, 160);
        near(ring.y, 90);
      }
      near(cam('tracking-boat')(setup('tracking-boat').boat, 1, 24).x, 160);
      const tilt = projector(harborMove('tilt-pedestal', !b, i / 95).rig);
      near(cam('tilt-pedestal')(0, ringY, ringZ).y, tilt(0, ringY, ringZ).y);
    }
    const end = projector(harborMove('dolly-zoom', b, 1).rig);
    assert.equal(height(end) < height(projector(home)), b);
    const arc = projector(harborMove('arc-shot', b, 1).rig);
    assert.ok(Math.abs(arc(b ? -8.4 : lightX, 1, b ? 24 : lightZ).x - 160) < 12);
  }

  function view(entry, frame, b) {
    const svg = renderToStaticMarkup(
      createElement(SchematicPlate, {
        diagramKey: entry.diagramKey,
        mode: b ? 'after' : 'before',
        frame,
        label: entry.id,
      }),
    );
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/, entry.id + ' ' + frame);
    return svg;
  }
  for (const movie of movies) {
    const a = [],
      b = [];
    for (let i = 0; i < movie.motion.fps * movie.motion.durationSeconds; i++) {
      a.push(view(movie, i, false));
      b.push(view(movie, i, true));
    }
    const changes = (list) => list.flatMap((s, i) => (i && list[i - 1] !== s ? [i] : []));
    const sameExcept = (start, end) =>
      assert.deepEqual(
        a.flatMap((v, i) => (v === b[i] ? [] : [i])),
        Array.from({ length: end - start }, (_, i) => start + i),
      );
    switch (movie.id) {
      case 'CN-021':
        assert.equal(a[0], b[0]);
        break;
      case 'CN-028':
        assert.deepEqual(changes(b), [36]);
        break;
      case 'CN-030':
        assert.equal(a[0], b[48]);
        assert.equal(a[48], b[0]);
        break;
      case 'CN-033':
        sameExcept(24, 48);
        assert.equal(a[0], a[71]);
        break;
      case 'CN-034':
        sameExcept(48, 96);
        assert.equal(a[84], b[48]);
        break;
      case 'CN-035':
        assert.equal(a[24], b[48]);
        assert.equal(a[48], b[24]);
        break;
      case 'CN-037':
        sameExcept(37, 60);
        break;
      case 'CN-038':
        sameExcept(36, 72);
        break;
      case 'CN-039':
        for (let n = 0; n <= 12; n++) assert.equal(a[n + 12], b[n * 4 + 12]);
        break;
    }
  }
  console.log(
    '[miramenta:film] PASS · 96 samples per camera path, 24 synchronized comparisons and edit boundaries',
  );
});

await withReader(async (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.setDefaultTimeout(7000);
  const el = (s) => page.locator(s);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const check = async () =>
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, page.url());
  await page.setViewportSize({ width: 320, height: 745 });
  await page.goto('/');
  await el('.mast a[href="/#cinema"]').click();
  const select = el('.lab-toolbar select');
  await select.waitFor();
  for (const e of movies.slice(0, 8)) {
    await select.selectOption(e.diagramKey);
    await el('.cue-list button').last().click();
    const before = await el('.viewfinder svg').innerHTML();
    await el('.shot-switch button').first().click();
    if (e.id !== 'CN-024') assert.notEqual(before, await el('.viewfinder svg').innerHTML(), e.id);
    assert.equal(await el('.camera-notes a').first().getAttribute('href'), '/entries/' + e.id + '/');
    await check();
  }
  await select.selectOption('manual');
  for (const slider of await el('.rig-sliders input').all()) {
    for (const key of ['Home', 'End']) {
      await slider.press(key);
      assert.doesNotMatch(await el('.viewfinder').innerHTML(), /NaN|undefined|Infinity/);
      await check();
    }
  }
  await button('初期位置').click();
  await page.getByLabel('左右', { exact: true }).press('Home');
  await button('輪の中心を向く').click();
  assert.match(await el('.viewfinder svg').getAttribute('aria-label'), /左から50％、上から50％/);
  await checkSightline(page);
  await button('1コマ戻る').click();
  assert.ok(await page.getByLabel('左右', { exact: true }).isDisabled());
  await button('始点を調整').click();
  assert.ok(await page.getByLabel('左右', { exact: true }).isEnabled());
  await page.goto('/#cinema/camera/shot~0~0,35,0,1.35,0,0~0,35,-1.7,1.35,23,0');
  await page.waitForFunction(() => document.querySelector('.move-options input')?.checked === false);
  await button('終点を調整').click();
  assert.equal(await page.getByLabel('左右', { exact: true }).inputValue(), '-1.7');
  await button('再度再生').click();
  await page.waitForFunction(() => Number(document.querySelector('.transport input').value) > 10);
  await button('一時停止').click();
  const t = Number(await el('.transport input').inputValue()) / 95;
  assert.ok(Math.abs(Number(await page.getByLabel('左右', { exact: true }).inputValue()) + 1.7 * t) <= 0.026);
  await page.goto('/#cinema/camera/shot~1~broken');
  await el('.camera-notes [role=alert]').waitFor();
  await select.selectOption('dolly-zoom');
  const shotPlan = el('.camera-links a[href^="/studio/plan/"]');
  await el('.transport input').press('End');
  for (const [i, travel] of [
    [0, -1.6],
    [1, 1.6],
  ]) {
    await el('.shot-switch button').nth(i).click();
    const settings = { ...defaults, wide: 21, travel };
    assert.equal(await shotPlan.getAttribute('href'), '/studio/plan/#' + serialize(settings, 0, 95));
  }
  await el('.camera-links a[href$="/lab"]').click();
  await button('前進').click();
  assert.match(await el('.rig-stats').innerText(), /2.40 m.*1.00 倍.*0.62 倍/);
  await page.getByLabel('ズームで輪の大きさを保つ').uncheck();
  assert.match(await el('.rig-stats').innerText(), /1.67 倍/);
  await page.goto('/#cinema');
  await el('.film-head a[href$="/dialogue"]').click();
  for (const n of ['02', '01'])
    await el('.axis-map button[aria-label^="' + n + '"][aria-label*="奥"]').click();
  assert.match(await el('.director-feedback h2').textContent(), /反転/);
  await button('01 乗客を手前から撮る').click();
  assert.match(await el('.director-feedback h2').textContent(), /同じ方向/);
  await button('戻す').click();
  await checkDialogue(page);
  await el('.cue-list button').last().click();
  assert.match(await el('.sequence svg').first().getAttribute('aria-label'), /係員は左/);
  await check();
  await el('.film-head a[href$="/edit"]').click();
  await button('顔と封筒').click();
  await el('.cut-strip button').last().click();
  await button('複製').click();
  const current = () => el('.cut-strip button[aria-current]');
  assert.match(await current().innerText(), /04/);
  await el('.takes-bin button').last().click();
  await button('2 秒').click();
  await button('前へ').click();
  assert.match(await current().innerText(), /出航/);
  assert.match(await current().innerText(), /48 コマ/);
  await button('この案を保存').click();
  const list = await el('.cut-strip button').allInnerTexts();
  const key = await page.evaluate(() => localStorage.getItem('miramenta-cut-list-v1'));
  assert.equal(key, '3x24-4x24-5x48-3x24');
  await page.reload();
  await button('保存した案を開く').click();
  assert.deepEqual(await el('.cut-strip button').allInnerTexts(), list);
  await page.goto('/#cinema/edit/' + key);
  await page.waitForFunction(() => document.querySelectorAll('.cut-strip button').length === 4);
  assert.deepEqual(await el('.cut-strip button').allInnerTexts(), list);
  for (let i = 0; i < 4; i++) await button('複製').click();
  assert.ok(await button('複製').isDisabled());
  await check();
  await page.emulateMedia({ media: 'print' });
  assert.equal(await el('.cut-print li:visible').count(), 8);
  const pdf = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' },
  });
  assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length, 1);
  await page.emulateMedia({ media: 'screen' });
  for (let i = 0; i < 7; i++) await button('削除').click();
  assert.ok(await button('削除').isDisabled());
  await page.goto('/#cinema/edit/0x0-2x180');
  await page.getByText(/この並びを読み込めなかった/).waitFor();
  await button('加速').click();
  await button('再生').click();
  await page.waitForFunction(() =>
    document.querySelector('.cut-strip [aria-current]').innerText.includes('出航'),
  );
  await button('再度再生').waitFor();
  await el('.film-head a[href$="/guide"]').click();
  await el('.film-guide').waitFor();
  assert.deepEqual(
    (await el('.film-guide a').evaluateAll((nodes) => nodes.map((a) => a.pathname))).sort(),
    entries.map((e) => '/entries/' + e.id + '/'),
  );
  const visit = (hash) => page.goto('/#' + hash);
  await checkLabLayouts(page, visit);
  await visit('builder');
  await checkPresets(page);
  await checkAtlasHistory(page, visit);
  await checkEditStorage(page.context().browser(), new URL('/', page.url()).href);
  assert.deepEqual(errors, []);
  console.log(
    '[miramenta:film] PASS · camera, eyelines, 40 guide links, edit, multi-tab recovery, timing, storyboard, layouts, study presets and search history',
  );
});
