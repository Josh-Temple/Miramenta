import { withReader, inspectNotes } from './reader-browser.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { searchTools, searchEntries } from './vocabulary.mjs';
import discovery from '../data/discovery.json' with { type: 'json' };
import entries from '../data/entries.json' with { type: 'json' };
import checks from '../data/checks.json' with { type: 'json' };

const ids = new Set(entries.map((e) => e.id));
for (const item of checks.scope) assert.ok(item.ids.every((id) => ids.has(id)));
for (const item of discovery)
  for (const alias of item.aliases) {
    const names = searchEntries(entries, alias).map((e) => e.id);
    assert.ok(
      item.ids.every((id) => names.includes(id)),
      alias,
    );
    assert.ok(searchTools(alias).some((tool) => tool.href === item.href));
    assert.ok(item.href.startsWith('/#') || !!item.fileJa, alias);
  }
await withReader(async (p) => {
  p.setDefaultTimeout(18000);
  const errors = [];
  p.on('pageerror', (err) => errors.push(err.message));
  const el = (s) => p.locator(s),
    click = (name) => p.getByRole('button', { name, exact: true }).click();
  const open = async (id, params = '') => {
    await p.goto('/#field/' + id + params);
    await el('[data-sheet="' + id + '"]').waitFor({ state: 'attached' });
    await el('.fn-rehearsal').waitFor();
  };
  const stats = () => el('.fn-stats dd').allTextContents();
  const csv = async (length) => {
    const [file] = await Promise.all([p.waitForEvent('download'), click('表を保存（CSV）')]);
    const text = readFileSync(await file.path(), 'utf8');
    assert.doesNotMatch(text, /NaN|undefined|Infinity/);
    const rows = text
      .trim()
      .split('\r\n')
      .map((r) => r.split(','));
    assert.equal(rows.length, length + 1);
    assert.ok(rows.every((r) => r.length === rows[0].length));
    return rows.slice(1);
  };
  const print = async (id) => {
    await p.emulateMedia({ media: 'print' });
    assert.deepEqual(await inspectNotes(p), [id]);
    await p.emulateMedia({ media: 'screen' });
  };
  await p.setViewportSize({ width: 390, height: 844 });
  await open('CN-003');
  const rack = await csv(120);
  assert.equal(rack[48][2], '950.000000');
  assert.equal(rack[72][2], '2400.000000');
  const first = rack.findIndex((row) => +row[4] <= 30);
  assert.equal((await stats())[1], 'F' + String(first).padStart(3, '0'));
  await click('台詞で顔を許容内に入れる');
  assert.equal((await stats())[1], 'F072');
  assert.equal(await p.getByLabel('ピント送りの開始').inputValue(), '51');
  await p.getByLabel('台詞の頭').press('Home');
  assert.match(await el('.fn-verdict h2').innerText(), /遅い/);
  await print('CN-003');
  await p.getByLabel('台詞の頭').press('End');
  await click('台詞で送りを止める');
  assert.equal(await p.getByLabel('ピント送りの開始').inputValue(), '86');
  assert.equal(await el('.fn-rehearsal input').inputValue(), '110');
  assert.equal((await csv(120))[110][2], '2400.000000');
  await el('.fn-measure summary').click();
  const before = p.url();
  const file = await p.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 480;
    return canvas.toDataURL().split(',')[1];
  });
  const calls = [];
  p.on('request', (r) => {
    if (r.method() !== 'GET') calls.push(r.url());
  });
  for (const [i, coord] of [
    [680, 1240],
    [680, 1260],
  ].entries()) {
    const t = el('.fn-target').nth(i);
    await t.locator('input[type=file]').setInputFiles({
      name: 'private-test.png',
      mimeType: 'image/png',
      buffer: Buffer.from(file, 'base64'),
    });
    for (const [j, x] of coord.entries()) {
      await t.locator('.fn-buttons button').nth(j).click();
      await t.locator('input[type=range]').fill(String(x));
    }
  }
  assert.match(await el('.fn-difference').innerText(), /560 px.*580 px.*3.57%/);
  assert.match(await el('.fn-difference').innerText(), /広くなりました/);
  await p.getByLabel('各端の読取幅').fill('8');
  assert.match(await el('.fn-difference').innerText(), /判別できません/);
  const [reading] = await Promise.all([p.waitForEvent('download'), click('2枚の数値をCSVで保存')]);
  const saved = readFileSync(await reading.path(), 'utf8');
  assert.match(saved, /送り後,1920,480,680,1260,580,10,3.571429,8,/);
  assert.doesNotMatch(saved, /private-test/);
  assert.equal(p.url(), before);
  assert.deepEqual(calls, []);
  await print('CN-003');
  await open('CN-003', '?p=50,28,95,240,113,7,72,30');
  assert.match(await el('.fn-error').innerText(), /読み取れない/);
  await open('CN-010');
  const occlusion = await csv(72);
  assert.equal(+occlusion[24][3], 0);
  assert.equal(+occlusion[48][3], 100);
  await click('返事で初めて角を見せる');
  assert.equal((await stats())[0], 'F048');
  const shifted = await csv(72);
  assert.equal(+shifted[47][3], 0);
  assert.ok(+shifted[48][3] > 0);
  await p.getByLabel('左に動く距離').press('Home');
  assert.deepEqual((await stats()).slice(0, 2), ['該当なし', '該当なし']);
  await p.getByLabel('返事の頭').press('End');
  await click('返事で移動を終える');
  assert.equal(await p.getByLabel('動き始めるコマ').inputValue(), '47');
  await p.getByLabel('返事の頭').press('Home');
  await click('返事で移動を終える（移動も短縮）');
  assert.equal(await p.getByLabel('動き始めるコマ').inputValue(), '0');
  assert.equal(await p.getByLabel('移動の長さ').inputValue(), '8');
  await print('CN-010');
  await open('CN-019');
  const fixed = await csv(96);
  await click('並走のみ');
  const moving = await csv(96);
  assert.ok(fixed.every((p, i) => p[5] === '50.000000' && moving[i][5] === p[5] && +moving[i][4] === 0));
  assert.equal((await stats())[0], '16.80 m');
  assert.match(await el('.fn-verdict').innerText(), /8.80 m長い/);
  await click('移動距離に収める（最大47%）');
  assert.equal((await stats())[0], '7.90 m');
  assert.equal(await p.getByLabel('並走の割合').inputValue(), '47');
  await print('CN-019');
  await open('CN-040');
  assert.deepEqual(
    (await csv(4)).map((r) => +r[3]),
    [36, 28, 20, 12],
  );
  await click('後ろの切点から下限に合わせる');
  assert.deepEqual(
    (await csv(4)).map((r) => +r[3]),
    [36, 28, 16, 16],
  );
  await p.getByLabel('読むための仮の下限').press('End');
  assert.match(await el('.fn-verdict').innerText(), /48コマ足りません/);
  await print('CN-040');
  await p.getByLabel('読むための仮の下限').fill('16');
  await click('均等');
  assert.deepEqual(
    (await csv(4)).map((r) => +r[3]),
    [24, 24, 24, 24],
  );
  await click('顔を長く');
  assert.deepEqual(
    (await csv(4)).map((r) => +r[3]),
    [18, 18, 36, 24],
  );
  await click('再生');
  await p.waitForFunction(() => +document.querySelector('.fn-rehearsal input').value > 1);
  await click('一時停止');
  await print('CN-040');
  await open('CN-040', '?p=70,12,80,8');
  assert.match(await el('.fn-error').innerText(), /読み取れない/);
  assert.deepEqual(errors, []);
});
console.log(
  'PASS · directorial choices, optical marks, camera match, occlusion, edit points, CSV and A4 under custom settings',
);
