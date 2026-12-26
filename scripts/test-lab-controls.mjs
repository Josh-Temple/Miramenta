import assert from 'node:assert/strict';

// Compare the rendered layer at the projected landmark with the displayed
// answer. Keep the seven observed positions independent of the hint formula.
export async function checkSightline(page) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const horizontal = page.getByLabel('左右', { exact: true });
  const forward = page.getByLabel('前後', { exact: true });
  const lens = page.getByLabel('焦点距離', { exact: true });
  async function verify(x, z, focalLength, expected) {
    await button('輪の中心を向く').click();
    assert.equal(Number(await forward.inputValue()), z);
    assert.equal(Number(await lens.inputValue()), focalLength);
    assert.equal(Number(await horizontal.inputValue()), x);
    const visible = await page.locator('.viewfinder svg').evaluate(
      (svg, { x, z, focalLength }) => {
        const angle = Math.atan2(-x, 4 - z);
        const depth = Math.sin(angle) * (16 - x) + Math.cos(angle) * (42 - z);
        const k = (focalLength * 320) / 36 / depth;
        const pt = svg.createSVGPoint();
        pt.x = 160 + k * (Math.cos(angle) * (16 - x) - Math.sin(angle) * (42 - z));
        pt.y = 90 - k * (4.5 - 1.35);
        const paths = Array.from(svg.querySelectorAll('path')).filter((p) => p.isPointInFill(pt));
        return paths.at(-1)?.getAttribute('data-landmark') === 'tower';
      },
      { x, z, focalLength },
    );
    assert.equal(visible, expected, 'Rendered lighthouse at ' + [x, z, focalLength].join(', '));
    const readout = await page.locator('.view-data').innerText();
    assert.equal(readout.includes('灯台は輪の中'), visible);
    const hint = await page.locator('.shot-hint').innerText();
    assert.equal(hint.includes('輪の中に入りました'), visible, x + ' m ' + hint);
  }
  await button('終点を調整').click();
  await horizontal.press('Home');
  for (let cm = -180; cm <= -150; cm += 5) {
    if (cm !== -180) await horizontal.press('ArrowRight');
    await verify(cm / 100, 0, 35, cm === -175 || cm === -170);
  }
  // The line of sight just clears the rear edge at this position. Changing
  // the lens alone must not introduce an occlusion through path rounding.
  await horizontal.press('ArrowLeft');
  for (let i = 0; i < 3; i++) await forward.press('ArrowRight');
  await lens.press('Home');
  await verify(-1.55, 0.15, 18, true);
  await lens.press('End');
  await verify(-1.55, 0.15, 70, true);
}

export async function checkDialogue(page) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('つないで再生').click();
  await page.waitForFunction(() => Number(document.querySelector('.transport input')?.value) >= 4);
  await button('一時停止').click();
  await button('つないで再生').click();
  await button('一時停止').waitFor();
}

// Preserve the isolates in both tests. The primary standalone test must still
// make exactly one document request, even with back/forward navigation.
export async function checkLabLayouts(page, visit) {
  const original = page.viewportSize();
  const button = (name) => page.getByRole('button', { name, exact: true });
  async function check(picture, control) {
    const element = page.locator(picture).first();
    await element.waitFor();
    if (control)
      await page
        .locator(control)
        .first()
        .evaluate((node) => node.scrollIntoView({ block: 'end' }));
    const [top, bottom, extra] = await element.evaluate((node) => {
      const r = node.getBoundingClientRect();
      return [r.top, r.bottom - innerHeight, document.documentElement.scrollWidth - innerWidth];
    });
    assert.ok(
      top >= -1 && bottom <= 1 && extra === 0,
      [page.url(), page.viewportSize().width, picture, control, top, bottom, extra].join(' '),
    );
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await visit('cinema/camera/manual');
  await button('終点を調整').click();
  await page.getByLabel('左右', { exact: true }).press('Home');
  for (const [width, height] of [
    [320, 568],
    [480, 320],
    [800, 600],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await check('.viewfinder svg', '.rig-sliders button:first-of-type');
  }
  await page.locator('.film-head a[href$="/guide"]').click();
  await page.locator('.film-guide').waitFor();
  await page.goBack();
  const x = page.getByLabel('左右', { exact: true });
  assert.equal(await x.inputValue(), '-1.8');
  assert.ok(await x.isEnabled());
  await page.locator('.lab-toolbar select').selectOption('dolly-zoom');
  await check('.viewfinder svg', '.transport .primary');
  await page.locator('.film-head a[href$="/guide"]').click();
  await page.locator('.film-guide').waitFor();
  await page.goBack();
  assert.equal(await page.locator('.lab-toolbar select').inputValue(), 'dolly-zoom');
  await visit('cinema/dialogue');
  for (const [width, height] of [
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await check('.takes svg', '.axis-map button:first-of-type');
  }
  await page.evaluate(() => scrollTo(0, 0));
  await button('つないで再生').click();
  await button('一時停止').waitFor();
  await check('.sequence svg');
  await check('.sequence svg', '.axis-map button:first-of-type');
  await visit('cinema/edit');
  await button('顔と封筒').click();
  await button('複製').click();
  for (const width of [568, 844, 915]) {
    await page.setViewportSize({ width, height: width === 568 ? 320 : 390 });
    for (const control of [
      '.transport .primary',
      '.cut-strip button:last-child',
      '.takes-bin button:last-child',
    ])
      await check('.cut-monitor .plate-frame', control);
  }
  await page.locator('.film-head a[href$="/guide"]').click();
  await page.locator('.film-guide').waitFor();
  await page.goBack();
  await page.locator('.cut-strip').waitFor();
  assert.equal(await page.locator('.cut-strip button').count(), 4);
  await page.setViewportSize(original);
}

export async function checkAtlasHistory(page, visit) {
  await visit('atlas');
  const search = page.locator('.search input');
  await page.locator('.filters button').last().click();
  await search.fill('ドリーズーム');
  const count = (n) => page.waitForFunction((n) => document.querySelectorAll('.entry-card').length === n, n);
  await count(1);
  await page.locator('.mast nav a').first().click();
  await count(88);
  assert.equal(await search.inputValue(), '');
  await page.goBack();
  await count(1);
  assert.equal(await search.inputValue(), 'ドリーズーム');
  assert.equal(await page.locator('.filters button').last().getAttribute('aria-pressed'), 'true');
  await page.goForward();
  await count(88);
  assert.equal(await search.inputValue(), '');
}

export async function checkEditStorage(browser, base, file) {
  const ctx = await browser.newContext({ locale: 'ja-JP', reducedMotion: 'reduce', offline: !!file });
  if (file)
    await ctx.route(base, (route) => route.fulfill({ path: file, contentType: 'text/html;charset=utf-8' }));
  ctx.setDefaultTimeout(6000);
  const button = (page, name) => page.getByRole('button', { name, exact: true });
  const choose = (page, name) => button(page, name).click();
  const selected = (page) => page.locator('.edit-presets [aria-pressed=true]').innerText();
  const key = 'miramenta-cut-list-v1';
  try {
    const a = await ctx.newPage();
    const open = base + '#cinema/edit';
    await a.goto(open);
    await choose(a, '顔と船');
    await choose(a, 'この案を保存');
    const b = await ctx.newPage();
    await b.goto(open);
    await choose(b, '加速');
    await choose(b, '保存した案を更新');
    await a.bringToFront();
    await a.locator('.edit-save [role=status]').filter({ hasText: '別のタブ' }).waitFor();
    assert.equal(await selected(a), '顔と船');
    await choose(a, '保存した案を開く');
    assert.equal(await selected(a), '加速');
    const persisted = await a.evaluate((key) => localStorage.getItem(key), key);
    await a.evaluate((key) => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === key && !window.allowWrite) throw new DOMException('Storage full', 'QuotaExceededError');
        return set.call(this, k, v);
      };
    }, key);
    await choose(a, '顔と封筒');
    await choose(a, '保存した案を更新');
    await a.locator('.edit-save [role=alert]').waitFor();
    await choose(a, '最終便');
    await choose(a, '保存した案を開く');
    assert.equal(await selected(a), '加速');
    assert.equal(await a.evaluate((key) => localStorage.getItem(key), key), persisted);
    assert.match(await a.locator('.save-warning').innerText(), /一時案/);
    await choose(a, '一時案を開く');
    assert.equal(await selected(a), '顔と封筒');
    await a.evaluate(() => {
      window.allowWrite = true;
    });
    await choose(a, '保存を再試行');
    assert.equal(await a.locator('.save-warning').count(), 0);
    await a.reload();
    await choose(a, '保存した案を開く');
    assert.equal(await selected(a), '顔と封筒');
    // Simulate a second change without a storage event in this document.
    await a.evaluate(([key, persisted]) => localStorage.setItem(key, persisted), [key, persisted]);
    await choose(a, '保存した案を開く');
    assert.equal(await selected(a), '加速');
    await b.evaluate((key) => localStorage.removeItem(key), key);
    await button(a, '保存した案を開く').waitFor({ state: 'detached' });
    assert.equal(await selected(a), '加速');
    // First-time visitors can have storage disabled even on an empty browser.
    await a.evaluate(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage disabled', 'SecurityError');
        },
      });
    });
    await choose(a, 'この案を保存');
    await button(a, '保存を再試行').waitFor();
    assert.equal(await button(a, '保存した案を開く').count(), 0);
    await choose(a, '顔と船');
    await choose(a, '一時案を開く');
    assert.equal(await selected(a), '加速');
  } finally {
    await ctx.close();
  }
}
