import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launchBrowser } from './reader-browser.mjs';

const path = process.argv[2] || 'Miramenta.html';
const entries = JSON.parse(fs.readFileSync('data/entries.json', 'utf8'));
assert.ok(fs.existsSync(path), 'Run npm run export:reader first.');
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
  await nav('builder');
  await locate('.builder-result .prompt').first().waitFor();
  assert.deepEqual(requests, [url]);
  assert.deepEqual(issues, []);
  console.log(
    '[miramenta:standalone] PASS · one HTML request, glossary, lessons, articles, motion, labs, builder and workbook',
  );
} finally {
  await browser.close();
}
