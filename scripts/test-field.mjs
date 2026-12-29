// Cross-check field calculations against the atlas projection, rational clocks,
// and interactive results. Network requests must stay on the local preview.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import axe from 'axe-core';
import { withReader, inspectNotes } from './reader-browser.mjs';
import { withPlates } from './render-plates.mjs';
import { defaults, serialize } from '../studio/plan/model.mjs';

const entries = JSON.parse(readFileSync('data/entries.json', 'utf8'));
const labs = entries.filter((e) => e.fieldNote.project);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b);
const issues = [];

await withPlates(async (_, vite) => {
  const { dollyPlan, dollyCsv, rates, audioTiming, perspective, slowMotion, focusLimits } =
    await vite.ssrLoadModule('/src/components/field/model.ts');
  const { home, projector, ringZ, ringY, lightX, lightY, lightZ } = await vite.ssrLoadModule(
    '/src/components/plates/harbor.tsx',
  );
  const plan = dollyPlan(35, 24, 160, 2);
  near(plan.frames[0].width, 560);
  near(plan.limit, 44 / 35);
  near(plan.end.width, 640);
  near(plan.end.delta, 100 / 7);
  assert.equal(plan.first, 67);
  assert.equal(plan.miss, 70);
  assert.equal(dollyCsv(plan).trim().split('\r\n').length, 97);
  for (const [focal, wide, cm, required, height] of [
    [35, 24, 160, 21, '71.3'],
    [35, 24, 120, 24.5, '72.1'],
    [35, 21, 160, 21, '62.4'],
    [40, 24, 160, 24, '62.4'],
  ]) {
    const test = dollyPlan(focal, wide, cm, 2);
    near(test.end.required, required);
    assert.equal(test.end.background.toFixed(1), height);
    if (wide <= required) assert.equal(test.first, undefined);
  }
  for (const start of [35, 40])
    for (const wide of [20, 21, 24, 28])
      for (let cm = 0; cm <= 200; cm++) {
        const take = dollyPlan(start, wide, cm, 2);
        const height = (project) => project(lightX, 0, lightZ).y - project(lightX, lightY, lightZ).y;
        const h0 = height(projector({ ...home, lens: start }));
        for (const f of take.frames) {
          const project = projector({ ...home, lens: f.lens, z: f.x });
          near(f.width, 6 * (project(0.6, ringY, ringZ).x - project(-0.6, ringY, ringZ).x));
          near(f.background, (100 * height(project)) / h0);
          assert.ok(f.lens >= wide);
          assert.equal(f.outside, f.width > take.frames[0].width * 1.02 + 1e-8);
          if (!f.limited) near(f.width, take.frames[0].width);
        }
      }
  for (const [n, sample] of [
    [-12, 120000],
    [0, 144000],
    [12, 168000],
  ]) {
    assert.equal(audioTiming(1, 72, 48000, n, true).sample, sample);
  }
  near(audioTiming(2, 72, 48000, -500, false).fraction, 59.5);
  assert.equal(audioTiming(0, 72, 48000, -500, false).sample, 120144);
  for (const [i, { num, den }] of rates.entries())
    for (const hz of [44100, 48000, 96000]) {
      for (const head of [36, 72, 120])
        for (const byFrame of [true, false]) {
          const max = byFrame ? Math.round((0.5 * num) / den) : 500;
          for (let k = -max; k <= max; k++) {
            const t = audioTiming(i, head, hz, k, byFrame);
            const divisor = 1000 * num;
            const position = (head * den * 1000 + k * (byFrame ? den * 1000 : num)) * hz;
            const rounded = Math.floor((position + divisor / 2) / divisor);
            assert.equal(t.sample, rounded, [i, hz, head, k, byFrame].join());
            assert.ok(t.audioTime > 0 && t.audioTime < 6);
            assert.ok(Math.abs(t.errorMicros) <= 500000 / hz + 1e-7);
          }
        }
    }
  const far = perspective(4, 8, 35, 70);
  near(far.travel, 2);
  near(far.relative, 0.6);
  near(far.crop, 0.25);
  assert.equal(slowMotion(96, 24, 1, true, true).duration, 16);
  assert.equal(slowMotion(96, 24, 1, true, false).duration, 4);
  assert.equal(slowMotion(96, 24, 1, false, true).duration, 4);
  for (const f of [35, 50, 85])
    for (const n of [2, 2.8, 5.6, 11, 16])
      for (const s of [800, 1500, 5000]) {
        const lens = focusLimits(f, n, s, 0.03);
        const image = (d) => 1 / (1 / f - 1 / d);
        const diam = (d) => (f / n) * Math.abs((image(d) - image(s)) / image(d));
        near(diam(lens.near), 0.03);
        if (Number.isFinite(lens.far)) near(diam(lens.far), 0.03);
        else assert.ok(diam(1e20) <= 0.03 + 1e-10);
        for (const d of [s - 200, s, s + 300]) near(lens.blur(d), diam(d));
      }
});

await withReader(async (page) => {
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push(r.status() + ' ' + r.url());
  });
  const el = (s) => page.locator(s);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const lab = async (id, params = '') => {
    await page.goto('/#field/' + id + params);
    await el('[data-sheet="' + id + '"]').waitFor({ state: 'attached' });
    await el('.fn-note h1').waitFor();
  };
  const geometry = async (id, width) => {
    await page.setViewportSize({ width, height: 820 });
    const errors = await page.evaluate(() => {
      const all = [];
      const visible = (selector) =>
        Array.from(document.querySelectorAll(selector)).filter((n) => n.offsetWidth > 0);
      if (document.documentElement.scrollWidth > innerWidth)
        all.push('page width ' + document.documentElement.scrollWidth);
      const nav = visible('.mast nav a');
      const boxes = nav.map((a) => a.getBoundingClientRect());
      for (const [i, box] of boxes.entries()) {
        const a = nav[i].querySelector('.mini-nav').offsetWidth ? '.mini-nav' : '.full-nav';
        if (nav[i].querySelector(a).getClientRects().length > 1 || (i && boxes[i - 1].right > box.left + 0.5))
          all.push('nav ' + i);
      }
      const bounds = (selector) => document.querySelector(selector).getBoundingClientRect();
      if (
        innerWidth > 760 &&
        (bounds('.brand').right > boxes[0].left || bounds('.tools').left < boxes.at(-1).right)
      )
        all.push('masthead');
      for (const node of visible(
        '.fn-layout, .fn-verdict, .fn-bench, .fn-buttons, .fn-project, .fn-controls, .fn-directory, .fn-standard, .fn-stats dd, .fn-actions, .fn-index, .fn .transport',
      )) {
        if (node.scrollWidth > node.clientWidth + 1)
          all.push(node.className + ' width ' + node.scrollWidth + ' / ' + node.clientWidth);
      }
      return all;
    });
    if (errors.length) issues.push(id + ' ' + width + 'px ' + errors.join(' '));
  };
  for (const e of entries) {
    await lab(e.id);
    assert.equal(await el('.fn-note h1').innerText(), e.fieldNote.titleJa);
    assert.equal(await el('.fn-controls').count(), Number(!!e.fieldNote.project), e.id);
    assert.equal(
      await el('a[href^="/studio/plan/"]').count(),
      Number(['CN-001', 'CN-021', 'PH-001'].includes(e.id)),
      e.id,
    );
    assert.equal(
      await el('.fn-note .fn-screen .fn-frames .plate').count(),
      e.fieldNote.project ? 0 : 2,
      e.id,
    );
    await geometry(e.id, 320);
  }
  // With motion enabled, the ink must not lag behind an instant paper change.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const mode of ['dark', 'light']) {
    const colors = await page.evaluate(() => {
      document.querySelector('.mast .tools button').click();
      return [
        document.documentElement.dataset.theme,
        getComputedStyle(document.querySelector('.brand')).color,
        getComputedStyle(document.documentElement).color,
      ];
    });
    assert.equal(colors[0], mode);
    assert.equal(colors[1], colors[2]);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addScriptTag({ content: axe.source });
  for (const id of ['index', 'CP-002', ...labs.map((e) => e.id), 'print']) {
    if (id === 'index') {
      await page.goto('/#field');
      await el('.fn-index').waitFor();
    } else if (id === 'print') {
      await page.goto('/#field/print');
      await el('.fn-collection').waitFor();
    } else await lab(id);
    for (const width of [
      300, 320, 360, 390, 411, 480, 540, 541, 600, 680, 760, 761, 820, 859, 860, 935, 936, 960, 1120, 1121,
      1280, 1536,
    ]) {
      await geometry(id, width);
    }
    for (const [width, theme] of [
      [360, 'dark'],
      [1280, 'light'],
    ]) {
      await page.setViewportSize({ width, height: 820 });
      await page.evaluate((t) => {
        document.documentElement.dataset.theme = t;
      }, theme);
      const findings = await page.evaluate(async () => {
        const { violations } = await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        });
        return violations.map((v) => v.id + ' ' + v.nodes[0].target + ' ' + v.nodes[0].failureSummary);
      });
      for (const f of findings) issues.push(id + ' ' + theme + ' ' + f);
    }
  }
  assert.deepEqual([...new Set(issues)], []);
  await page.emulateMedia({ media: 'print' });
  assert.deepEqual(await inspectNotes(page), ['cover', 'index-0', 'index-1', ...entries.map((e) => e.id)]);
  await page.emulateMedia({ media: 'screen' });

  const stat = () => el('.fn-stats dd').allTextContents();
  const title = () => el('.fn-verdict h2').innerText();
  const download = async (text, ext) => {
    const promise = page.waitForEvent('download');
    await button(text).click();
    const transfer = await promise;
    assert.ok(transfer.suggestedFilename().endsWith(ext));
    return readFileSync(await transfer.path());
  };

  await page.goto('/#field');
  await el('.fn-index').waitFor();
  assert.equal(await el('.fn-directory li').count(), 88);
  await page.getByLabel('現場ノートを検索').fill('24–70');
  await el('.fn-directory a[href="/#field/CN-021"]').click();
  await el('.fn-dolly').waitFor();
  await el('.crumbs .bookmark').click();
  await page.goBack();
  await el('.fn-index').waitFor();
  assert.equal(await page.getByLabel('現場ノートを検索').inputValue(), '24–70');
  await button('検索語を消去').click();
  await button('保存した技法だけ').click();
  assert.equal(await el('.fn-directory li').count(), 1);
  await el('.fn-directory a').click();
  await el('.fn-dolly').waitFor();
  assert.deepEqual(await stat(), ['1.257 m', '24.00 mm', '+14.3%', '71.3%']);
  const data = await download('96コマのCSVを保存', '.csv');
  assert.equal(data[0], 239);
  const csv = data
    .toString('utf8')
    .trim()
    .split('\r\n')
    .map((row) => row.split(','));
  assert.equal(csv.length, 97);
  assert.ok(csv.every((row) => row.length === 17));
  assert.equal(csv[96][9], '640.0000');
  assert.equal(csv.find((row) => row[12] === '有')[1], '67');
  assert.equal(csv.find((row) => row[14] === '有')[1], '70');
  assert.equal(await el('.fn-options tbody tr').count(), 4);
  await button('C案を選ぶ').click();
  assert.equal((await stat())[3], '62.4%');
  await button('A案を選ぶ').click();
  await el('.fn-measure summary').click();
  const offsite = [];
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && request.method() !== 'GET') offsite.push(request.url());
  });
  const marks = el('.fn-target');
  const setMark = async (i, w, l, r) => {
    const photo = await page.evaluate(
      ([width, left, right]) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = 480;
        const pen = canvas.getContext('2d');
        pen.fillStyle = '#234';
        pen.fillRect(0, 0, width, 480);
        pen.fillStyle = '#fff';
        pen.fillRect(left, 50, right - left, 380);
        return canvas.toDataURL('image/png').split(',')[1];
      },
      [w, l, r],
    );
    const t = marks.nth(i);
    await t.locator('input[type=file]').setInputFiles({
      name: 'private-reference.png',
      mimeType: 'image/png',
      buffer: Buffer.from(photo, 'base64'),
    });
    await t.locator('.fn-measure-img img').waitFor();
    const box = await t.locator('.fn-measure-img').boundingBox();
    for (const [j, x] of [l, r].entries()) {
      await t.locator('.fn-measure-img').click({ position: { x: (x * box.width) / w, y: box.height / 2 } });
      // Adjust to an exact pixel after the browser's integer screen hit test.
      await t.locator('.fn-buttons button').nth(j).click();
      await t.locator('input[type=range]').fill(String(x));
      if (j === 0) await t.locator('.fn-buttons button').nth(1).click();
    }
  };
  await setMark(0, 1920, 680, 1240);
  await setMark(1, 1920, 640, 1280);
  assert.match(await el('.fn-difference').innerText(), /560 px.*640 px.*14.29%/);
  await geometry('open ruler', 320);
  await geometry('open ruler', 1280);
  await button('終点を左に1ピクセル').click();
  assert.match(await el('.fn-difference').innerText(), /639 px/);
  await button('終点を右に1ピクセル').click();
  const measured = await download('2枚の数値をCSVで保存', '.csv');
  assert.match(measured.toString('utf8'), /F095,1920,480,640,1280,640,14.285714/);
  assert.doesNotMatch(measured.toString('utf8'), /private-reference/);
  assert.deepEqual(offsite, []);
  await button('終点の画像を外す').click();
  await setMark(1, 1280, 430, 850);
  assert.match(await el('.fn-measure [role=alert]').innerText(), /縦横寸法/);
  for (const str of ['終点', '始点']) await button(str + 'の画像を外す').click();
  assert.equal(await el('.fn-measure img').count(), 0);
  await el('.fn-measure summary').click();
  await page.getByText('試写した96コマを照合する', { exact: true }).click();
  const widths = Array(96).fill(560);
  widths[57] = 580;
  await el('.fn-fold textarea').fill(widths.join('\n'));
  assert.match(await el('.fn-fold:not(.fn-measure) [role=status]').innerText(), /F057.*3.57%.*超え/);
  await el('.fn-fold textarea').fill('560,500');
  assert.match(await el('.fn-fold:not(.fn-measure) [role=status]').innerText(), /2 \/ 96/);
  await button('入力を消去').click();
  await el('.fn-controls .fn-buttons button').nth(1).click();
  assert.match(page.url(), /field\/CN-021\?p=35,24,120,2$/);
  assert.equal((await stat())[3], '72.1%');
  const toPlan = el('.fn-dolly a[href^="/studio/plan/"]');
  assert.equal(
    await toPlan.getAttribute('href'),
    '/studio/plan/#' + serialize({ ...defaults, travel: 1.2 }, 0, 95),
  );
  await page.reload();
  await el('.fn-dolly').waitFor();
  assert.equal((await stat())[1], '24.50 mm');
  for (const i of [2, 3]) {
    await el('.fn-controls .fn-buttons button').nth(i).click();
    assert.equal((await stat())[3], '62.4%');
  }
  await el('.fn-take summary').click();
  const note = '試写の記録・青い窓';
  await el('.fn-take input').first().fill(note);
  await el('.fn-take input').nth(1).fill('幅'.repeat(64));
  await el('.fn-take input').nth(2).fill('窓'.repeat(64));
  assert.ok(!decodeURIComponent(page.url()).includes(note));
  assert.equal(
    await page.evaluate((s) => JSON.stringify([localStorage, sessionStorage]).includes(s), note),
    false,
  );
  assert.ok((await download('条件とメモをテキストで保存', '.txt')).toString('utf8').includes(note));
  await page.emulateMedia({ media: 'print' });
  assert.deepEqual(await inspectNotes(page), ['CN-021']);
  assert.ok((await el('.fn-lines').innerText()).includes(note));
  const custom = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  assert.equal(custom.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 1);
  await page.emulateMedia({ media: 'screen' });
  await button('初期値に戻す').click();
  assert.equal(await el('.fn-take input').first().inputValue(), note);
  await lab('CN-021', '?p=999,999,999,9');
  await el('.fn-error').waitFor();
  assert.equal((await stat())[1], '24.00 mm');
  await button('初期値に戻す').click();
  assert.equal(await el('.fn-error').count(), 0);
  assert.equal(await el('.fn-take input').first().inputValue(), '');

  await lab('CN-004');
  assert.deepEqual(await stat(), ['右向き', '右向き', '反対側', '2 秒']);
  await button('同じ側でつなぐ').click();
  assert.deepEqual(await stat(), ['右向き', '左向き', '同じ側', '2 秒']);
  await button('新しい側の全景を挟む').click();
  assert.equal((await stat())[3], '3 秒');
  const shotCsv = (await download('撮影割りをCSVで保存', '.csv')).toString('utf8').trim().split('\r\n');
  assert.equal(shotCsv.length, 4);
  assert.match(shotCsv[2], /全景.*24,48,24/);
  assert.match(shotCsv[3], /C3.*48,72,24/);
  await el('.fn-strip button').nth(1).click();
  assert.equal(await el('.fn-monitor input').inputValue(), '24');
  await el('.fn-controls select').selectOption('1');
  assert.equal((await stat())[0], '左向き');
  await button('初期値に戻す').click();
  assert.equal(await el('.fn-monitor input').getAttribute('max'), '47');

  await lab('CN-011');
  assert.equal((await stat())[1], 'F022');
  await button('連続').click();
  assert.equal((await stat())[1], 'F024');
  await button('2コマ進める').click();
  assert.equal((await stat())[1], 'F026');

  await lab('CP-001');
  assert.match(await title(), /両方/);
  await button('縦 9:16').click();
  assert.match(await title(), /外/);

  await lab('CN-015');
  for (const [name, stamp, n] of [
    ['J 先行', 'F060', 120000],
    ['同時', 'F072', 144000],
    ['L 残す', 'F084', 168000],
  ]) {
    await button(name).click();
    assert.equal((await stat())[1], stamp);
    assert.equal((await stat())[2], n + ' サンプル');
    const data = await download('WAVを保存', '.wav');
    assert.equal(data.toString('ascii', 0, 4), 'RIFF');
    assert.equal(data.readUInt32LE(24), 48000);
    assert.equal(data.readUInt16LE(34), 16);
    assert.equal(data.length, 44 + 6 * 48000 * 2);
    assert.equal(data.readUInt32LE(40), 6 * 48000 * 2);
    assert.ok(data.subarray(12000, 14000).some((b) => b !== 0));
  }
  const sheet = (await download('三案の切点表をCSVで保存', '.csv')).toString('utf8').trim().split('\r\n');
  assert.equal(sheet.length, 4);
  assert.deepEqual(
    sheet.slice(1).map((row) => Number(row.split(',')[7])),
    [120000, 144000, 168000],
  );
  await button('音つきで試す').click();
  await page.waitForFunction(() => document.querySelector('.fn audio')?.currentTime > 0.1);
  await el('.fn-controls select').first().selectOption('2');
  assert.equal((await stat())[1], '84.5000 コマ');
  assert.equal(await el('.fn audio').getAttribute('src'), null);
  await button('コマ').click();
  assert.equal((await stat())[1], 'F085');
  await lab('CN-015', '?p=0,120,44100,-440,0');
  await el('.fn-controls select')
    .nth(1)
    .locator('option:checked')
    .filter({ hasText: '44.1' })
    .waitFor({ state: 'attached' });
  assert.equal((await stat())[2], '201317 サンプル');

  await lab('CN-033');
  await button('出航').click();
  await button('説明を隠して提示').click();
  await button('再生する').click();
  await el('dialog p').waitFor();
  await button('閉じる').click();
  assert.equal(await el('dialog').isVisible(), false);
  await lab('CN-039');
  assert.equal((await stat())[2], '16.000 秒');
  await el('.fn-controls select').last().selectOption('0');
  assert.equal((await stat())[2], '4.000 秒');
  const frames = (await download('全コマの対応表をCSVで保存', '.csv')).toString('utf8').trim().split('\r\n');
  assert.equal(frames.length, 97);
  frames.slice(1).forEach((row, i) => assert.equal(Number(row.split(',')[2]), i));
  assert.equal(await el('.fn-time-study .fn-contact figcaption').last().innerText(), 'F007');

  for (const id of ['PH-001', 'CN-001']) {
    await lab(id);
    const values = await stat();
    await button('切り抜き').click();
    assert.deepEqual((await stat()).slice(0, 3), values.slice(0, 3));
    assert.match((await stat())[3], /px/);
  }
  await lab('PH-007');
  assert.match(await title(), /1本/);
  await el('.fn-controls select').nth(1).selectOption('110');
  assert.match(await title(), /3本/);
  await lab('CN-006');
  await button('揃えて仕上げ').click();
  assert.equal((await stat())[0], '0');
  await el('.fn-controls select').selectOption('1');
  assert.equal((await stat())[1], '25');
  await lab('PT-002');
  await el('.fn-controls input').press('End');
  assert.equal((await stat())[2], '0');
  assert.equal((await stat())[3], '0');
  // Transfer the three design examples to settings other than the defaults.
  await lab('CN-021', '?p=35,28,120,2');
  assert.equal((await stat())[0], '0.800 m');
  await el('.fn-dolly .fn-monitor input[type=range]').press('Home');
  assert.equal(
    await toPlan.getAttribute('href'),
    '/studio/plan/#' + serialize({ ...defaults, wide: 28, travel: 1.2 }, 0, 0),
  );
  assert.match(await el('.fn-verdict p').innerText(), /24.50 mm/);
  await lab('CN-004', '?p=0,0');
  assert.deepEqual((await stat()).slice(0, 2), ['右向き', '左向き']);
  await lab('CN-015', '?p=1,96,48000,-500,0');
  assert.deepEqual((await stat()).slice(0, 3), ['F096', 'F084', '168000 サンプル']);
  assert.deepEqual(issues, []);
  console.log(
    '[miramenta:field] PASS · 88 notes, 16 labs, 91 sheets, 22 widths, two themes, projection, clocks, CSV, WAV, print and note privacy',
  );
});
