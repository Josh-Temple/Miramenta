// The 24 concrete searches in the December field review. A positive result
// must contain the intended entry and, for new routes, a working first link.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { withReader } from './reader-browser.mjs';
import { decode, useShot } from '../studio/pan/model.mjs';
import { searchEntries, searchTools } from './vocabulary.mjs';
const entries = JSON.parse(readFileSync('data/entries.json'));
const cases = [
  ['シャッター角', 'CN-032', '/studio/pan/#CN-032'],
  ['ローリングシャッター', 'CN-024', '/studio/pan/#left'],
  ['パンとシャッター', 'CN-032', '/studio/pan/#CN-032'],
  ['パンの速度', 'CN-024', '/studio/pan/#CN-024'],
  ['撮影設計票', 'CN-021', '/studio/plan/'],
  ['映画の実習室', 'CN-004', '/studio/'],
  ['絵コンテ', 'CN-040', '/#cinema/edit'],
  ['フォーカス送り', 'CN-003', '/#field/CN-003'],
  ['180°ルール', 'CN-004', '/#field/CN-004'],
  ['動作つなぎ', 'CN-011', '/#field/CN-011'],
  ['ウィップパン', 'CN-032'],
  ['パンの加速', 'CN-024'],
  ['パンが速すぎる', 'CN-024'],
  ['24–70', 'CN-021'],
  ['ドリーズーム', 'CN-021'],
  ['ラックフォーカス', 'CN-003'],
  ['180度ルール', 'CN-004'],
  ['動きつなぎ', 'CN-011'],
  ['ピント送り', 'CN-003'],
  ['手渡し', 'CN-011'],
  ['音を先行', 'CN-015'],
  ['被写界深度', 'PH-007'],
  ['Jカット', 'CN-015'],
  ['シャッター速度', 'PH-004'],
];
const tools = (q) => searchTools(q).map((t) => t.href);
assert.deepEqual(tools('１８０°'), ['/studio/pan/#CN-032', '/#field/CN-004']);
assert.deepEqual(tools('１８０度　るーる'), ['/#field/CN-004']);
assert.deepEqual(tools('ｼｬｯﾀｰ角'), ['/studio/pan/#CN-032']);
assert.deepEqual(tools('撮影設計票'), ['/studio/plan/', '/studio/pan/#CN-017']);
assert.deepEqual(searchTools('パンの速度', 'painting'), []);
const log = [
  [
    '検索語',
    '目的の技法',
    '技法図鑑の件数',
    '現場ノートの件数',
    '先頭の道具',
    '道具から1回の選択で到達（両画面）',
  ],
];
await withReader(async (p) => {
  p.setDefaultTimeout(7500);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.setViewportSize({ width: 390, height: 844 });
  for (const [q, id, route] of cases) {
    const hits = searchEntries(entries, q);
    const targets = tools(q);
    assert.ok(
      hits.some((e) => e.id === id),
      q,
    );
    const row = [q, id];
    for (const section of ['atlas', 'field']) {
      await p.goto('/#' + section);
      const input = p.getByRole('searchbox').first();
      await input.fill(q);
      const selector = section === 'atlas' ? '.entry-card .card-main' : '.fn-directory a';
      const expected = section === 'atlas' ? '/entries/' + id + '/' : '/#field/' + id;
      await p
        .locator(selector + '[href="' + expected + '"]')
        .first()
        .waitFor();
      const count = await p.locator(selector).count();
      assert.equal(count, hits.length, section + ' ' + q);
      row.push(count);
      assert.deepEqual(
        await p.locator('.exercise-link').evaluateAll((all) => all.map((n) => n.getAttribute('href'))),
        targets,
      );
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), q);
      if (!route) continue;
      assert.equal(targets[0], route);
      await p.locator('.exercise-link').first().click();
      if (route.startsWith('/studio/pan/')) {
        const slug = route.split('#')[1];
        const expected = useShot({ 'CN-032': 2, 'CN-024': 1, left: 3 }[slug]);
        await p.locator('#port').waitFor();
        assert.deepEqual(decode(new URL(p.url()).hash.slice(1)), expected);
      } else if (route === '/studio/plan/') await p.locator('#screen').waitFor();
      else if (route === '/studio/') await p.locator('video').first().waitFor({ state: 'attached' });
      else if (route === '/#cinema/edit') await p.locator('.edit-panel').waitFor();
      else await p.locator('[data-sheet="' + id + '"]').waitFor({ state: 'attached' });
    }
    log.push([...row, targets[0] ?? '', route ? '確認' : '技法の掲載を確認']);
  }
  for (const section of ['atlas', 'field']) {
    await p.goto('/#' + section);
    await p.getByRole('searchbox').first().fill('180°');
    assert.equal(await p.locator('.exercise-link').count(), 2);
    await p.locator('.filters button').nth(1).click();
    assert.equal(await p.locator('.exercise-link').count(), 0);
    await p.locator('.filters button').first().click();
    if (section === 'field') await p.getByRole('button', { name: '保存した技法だけ' }).click();
    else await p.goto('/?q=' + encodeURIComponent('180°') + '#saved');
    await p.waitForFunction(() => document.querySelectorAll('.exercise-link').length === 0);
  }
  for (const [id, after] of [
    ['CN-017', false],
    ['CN-017', true],
    ['CN-024', false],
    ['CN-024', true],
  ]) {
    await p.goto('/#cinema/camera/' + id);
    await p.locator('.shot-switch button').nth(+after).click();
    await p.locator('.cue-list button').first().click();
    const dest = p.locator('.camera-links a[href^="/studio/pan/"]');
    const href = await dest.getAttribute('href');
    if (id === 'CN-017' && !after) assert.match(await dest.innerText(), /案 B/);
    const a = decode(href.split('#')[1]);
    assert.equal(a.mode, Number(id === 'CN-017' || after));
    assert.equal(a.s.turn, 20.85);
    assert.equal(a.s.beacon, 20.85);
    assert.equal(a.s.lens, id === 'CN-017' ? 50 : 35);
    assert.equal(a.s.shutter, 180);
    assert.equal(a.s.scan, 0);
    assert.equal(a.s.count, 96);
    assert.equal(a.k, Number(await p.locator('.shot-controls input[type=range]').first().inputValue()));
    await dest.click();
    await p.locator('#port').waitFor();
    assert.equal(await p.locator('#position').inputValue(), String(a.k));
    assert.match(await p.locator('#status').innerText(), /仮設定/);
  }
  assert.deepEqual(errors, []);
});
if (process.env.AUDIT_CSV)
  writeFileSync(process.env.AUDIT_CSV, '\ufeff' + log.map((row) => row.join(',')).join('\r\n') + '\r\n');
console.log(
  'PASS discovery · 24 × 2 searches, 20 direct openings, ambiguous angles, collection filters and 4 camera handoffs',
);
