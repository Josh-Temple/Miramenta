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
import { launchBrowser, inspectNotes } from './reader-browser.mjs';

const path = process.argv[2] || 'Miramenta.html';
const entries = JSON.parse(fs.readFileSync('data/entries.json', 'utf8'));
assert.ok(fs.existsSync(path), 'Run npm run export:reader first.');
const html = fs.readFileSync(path, 'utf8');
assert.doesNotMatch(html, /\bjsxDEV\b|react\.development\.js|fileName:"[^"]+\.tsx"/);
const browser = await launchBrowser();
try {
  // Fulfill just the document from disk. No server, cached assets or external services.
  const url = 'http://127.0.0.1/download.html';
  const ctx = await browser.newContext({
    offline: true,
    locale: 'ja-JP',
    viewport: { width: 375, height: 840 },
  });
  const issues = [];
  const requests = [];
  ctx.on('page', (page) => page.on('pageerror', (error) => issues.push(error.message)));
  ctx.on('request', (req) => {
    if (!/^(data|blob):/.test(req.url())) requests.push(req.url());
  });
  await ctx.route(url, (route) => route.fulfill({ path, contentType: 'text/html;charset=utf-8' }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const locate = (s) => page.locator(s);
  const nav = async (hash) =>
    page.evaluate((value) => {
      location.hash = value;
    }, hash);
  await page.goto(url);
  await locate('.gallery').waitFor();
  assert.equal(await locate('.entry-card').count(), entries.length);
  await locate('.search input').fill('シャッター角');
  await locate('.exercise-file').waitFor();
  assert.match(await locate('.exercise-file').innerText(), /Miramenta-Pan.html/);
  assert.equal(await locate('.exercise-link').getAttribute('href'), '#field/CN-032');
  await locate('.search input').fill('動作つなぎ');
  assert.equal(await locate('.exercise-link').getAttribute('href'), '#field/CN-011');
  await locate('.search input').fill('ひしゃかいしんど');
  await locate('.index-link').click();
  await locate('.glossary').waitFor();
  await locate('.definition a[href="#entry/PH-007"]').click();
  await locate('.crumbs .bookmark').click();
  await locate('.tools a').click();
  await locate('.saved-page .card-main').click();
  await locate('.reading .test-link').click();
  await locate('.exercise-pair button').first().click();
  await locate('.answer h2').waitFor();
  for (const entry of entries) {
    await nav('entry/' + entry.id);
    await page.getByRole('heading', { level: 1, name: entry.titleJa, exact: true }).waitFor();
    assert.equal(await locate('.comparison .plate').count(), 2, entry.id);
    if (entry.motion) {
      await page.getByRole('button', { name: '時間で比較' }).click();
      await locate('.cue-list button').last().click();
      assert.equal(
        await locate('.transport input').inputValue(),
        String(entry.motion.cues.at(-1).frame),
        entry.id,
      );
    }
  }
  const opening = ctx.waitForEvent('page');
  await locate('.reading .book-link').click();
  const book = await opening;
  await book.waitForLoadState('load');
  assert.equal(await book.locator('.card').count(), entries.length);
  assert.ok(
    await book.evaluate(() => [...document.images].every((img) => img.complete && img.naturalWidth > 0)),
  );
  await book.close();
  for (const { id, study } of entries.filter((entry) => entry.study)) {
    await nav('studies/' + id);
    await page.getByRole('heading', { level: 1, name: study.titleJa, exact: true }).waitFor();
    await locate('.study-tabs button').last().click();
    await locate('.lab').waitFor();
    if (await locate('.colors').count()) await locate('.colors output').first().waitFor();
  }
  await nav('field');
  await locate('.fn-index').waitFor();
  assert.equal(await locate('.fn-directory li').count(), entries.length);
  await locate('.fn-index .search input').fill('24–70');
  await locate('a[href="#field/CN-021"]').first().click();
  await locate('.fn-dolly').waitFor();
  assert.equal(await page.getByRole('button', { name: '設定リンクをコピー' }).count(), 0);
  await locate('.fn-controls .fn-buttons button').nth(1).click();
  assert.match(await locate('.fn-verdict').innerText(), /72.1%/);
  for (const e of entries.filter((e) => e.fieldNote.project)) {
    await nav('field/' + e.id);
    await page.getByRole('heading', { level: 1, name: e.fieldNote.titleJa, exact: true }).waitFor();
    assert.equal(await locate('.fn-controls').count(), 1, e.id);
    await page.evaluate(async () => Promise.all(Array.from(document.images, (img) => img.decode())));
  }
  await nav('field/print');
  await locate('.fn-collection').waitFor();
  await page.emulateMedia({ media: 'print' });
  assert.deepEqual(await inspectNotes(page), ['cover', 'index-0', 'index-1', ...entries.map((e) => e.id)]);
  await page.emulateMedia({ media: 'screen' });
  await nav('cinema/camera/manual');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await checkSightline(page);
  assert.equal(await button('この動きのリンクをコピー').count(), 0);
  await nav('cinema/dialogue');
  await button('02 係員を奥から撮る').click();
  assert.match(await locate('.director-feedback h2').textContent(), /同じ方向/);
  await checkDialogue(page);
  await nav('cinema/edit');
  await button('顔と封筒').click();
  await button('複製').click();
  assert.equal(await locate('.cut-strip button').count(), 4);
  assert.equal(await button('この編集のリンクをコピー').count(), 0);
  await page.evaluate(async () =>
    Promise.all([...document.querySelectorAll('.cut-lab img')].map((img) => img.decode())),
  );
  await nav('cinema/guide');
  await locate('.film-guide a[href="#entry/CN-021"]').click();
  await locate('.film-callout a[href="#cinema/camera/CN-021"]').click();
  await locate('.camera-links a[href="#studies/CN-021/lab"]').click();
  await button('前進').click();
  assert.match(await locate('.rig-stats').innerText(), /1.00 倍/);
  await nav('builder');
  await locate('.builder-result .prompt').first().waitFor();
  await checkPresets(page);
  await checkLabLayouts(page, nav);
  await checkAtlasHistory(page, nav);
  await checkEditStorage(browser, url, path);
  assert.deepEqual(requests, [url]);
  assert.deepEqual(issues, []);
  console.log(
    '[miramenta:standalone] PASS · one HTML request, glossary, lessons, articles, motion, camera moves, dialogue, editing, recovery, study presets, search history, workbook, field labs and print sheets',
  );
} finally {
  await browser.close();
}
