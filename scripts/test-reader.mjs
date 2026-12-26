import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withReader, inspectWorkbook } from './reader-browser.mjs';
import axe from 'axe-core';

const read = (name) => JSON.parse(fs.readFileSync(name, 'utf8'));
const entries = read('data/entries.json');
const lessons = read('data/lessons.json');
const glossary = read('data/glossary.json');
const get = (id) => entries.find((item) => item.id === id);
const failures = [];

await withReader(async (page) => {
  page.on('pageerror', (err) => failures.push(err.message));
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(response.status() + ' ' + response.url());
  });
  page.setDefaultTimeout(8000);
  const locate = (selector) => page.locator(selector);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const heading = (name) => page.getByRole('heading', { name, level: 1, exact: true });
  const checkWidth = async () => {
    const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(excess <= 0, page.url() + ' overflows by ' + excess + 'px');
  };
  const visit = async (url, selector) => {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await locate(selector).first().waitFor();
    await checkWidth();
  };

  // A correction to an illustration, label or prompt should survive a direct page load.
  await page.setViewportSize({ width: 320, height: 780 });
  for (const entry of entries) {
    await visit('/entries/' + entry.id + '/', '.detail h1');
    const { id, titleJa, related, promptVocabulary: p } = entry;
    assert.equal(await locate('h1').textContent(), titleJa, id);
    assert.equal(await locate('.comparison .plate').count(), 2, id);
    const descriptions = [entry.singleVariableAB.beforeAltJa, entry.singleVariableAB.afterAltJa];
    assert.deepEqual(
      await locate('.comparison .plate').evaluateAll((plates) =>
        plates.map((el) => el.getAttribute('aria-label')),
      ),
      descriptions,
      id,
    );
    assert.deepEqual(await locate('.descriptions dd').allTextContents(), descriptions, id);
    assert.deepEqual(
      await locate('.related-terms summary strong').allTextContents(),
      glossary.filter((term) => term.entryIds.includes(id)).map((term) => term.titleJa),
      id,
    );
    assert.equal(await locate('.reading aside p').textContent(), entry.practiceJa, id);
    const links = await locate('.related-cards .card-main').evaluateAll((nodes) =>
      nodes.map((a) => a.pathname),
    );
    assert.deepEqual(
      links,
      related.map((item) => '/entries/' + item.id + '/'),
      id,
    );
    const pair = locate('.vocabulary .prompt p');
    assert.deepEqual(await pair.allTextContents(), [p.beforeImagePrompt, p.imagePrompt], id);
    await button('動画').click();
    assert.deepEqual(await pair.allTextContents(), [p.beforeVideoPrompt, p.videoPrompt], id);
    if (entry.motion) {
      await button('時間で比較').click();
      const scrub = locate('.transport input');
      for (const [i, cue] of entry.motion.cues.entries()) {
        await locate('.cue-list button')
          .nth(i + 1)
          .click();
        assert.equal(await scrub.inputValue(), String(cue.frame), id);
        assert.equal(await locate('.cue-list [aria-current="step"]').count(), 1, id);
      }
      await scrub.press('Home');
      await button('1コマ進む').click();
      assert.equal(await scrub.inputValue(), '1', id);
      await button('1コマ戻る').click();
      assert.equal(await scrub.inputValue(), '0', id);
      await checkWidth();
    }
    await button('重ねる').click();
    await checkWidth();
  }

  await visit('/#practice', '.lesson-card');
  for (const [i, lesson] of lessons.entries()) {
    await locate('.lesson-card').nth(i).locator('a').first().click();
    for (const id of lesson.ids) {
      const { check, singleVariableAB } = get(id);
      await heading(check.questionJa).waitFor();
      const options = locate('.exercise-pair button');
      assert.deepEqual(
        await options.evaluateAll((nodes) => nodes.map((el) => el.getAttribute('aria-description'))),
        [singleVariableAB.beforeAltJa, singleVariableAB.afterAltJa],
        id,
      );
      if (id === lessons[0].ids[0]) {
        await locate('.descriptions summary').click();
        await locate('.descriptions dd').first().waitFor();
        await checkWidth();
        await options.nth(check.target === 'A' ? 1 : 0).click();
        await locate('.answer h2').waitFor();
        await page.reload();
        await locate('.practice .crumbs a').last().click();
        await locate('.review li').first().getByText('復習').waitFor();
        await locate('.review li a').first().click();
        await heading(check.questionJa).waitFor();
      }
      await options.nth(check.target === 'A' ? 0 : 1).click();
      assert.equal(await locate('.answer p').textContent(), check.reasonJa, id);
      await checkWidth();
      await locate('.answer .primary').click();
    }
    await locate('.review h1').waitFor();
    assert.equal(await locate('.review li .hit').count(), lesson.ids.length);
    assert.equal(await locate('.review aside p').textContent(), lesson.projectJa);
    await locate('.practice .crumbs a').first().click();
  }
  await page.reload();
  await locate('.lesson-card').first().waitFor();
  assert.equal(await page.getByText('振り返る', { exact: true }).count(), lessons.length);

  // A review pass skips previous successes. A second miss remains for the next pass.
  const unit = lessons[0];
  const retryIds = [unit.ids[1], unit.ids.at(-1)];
  const solve = async (id, correct) => {
    const { check } = get(id);
    await heading(check.questionJa).waitFor();
    await locate('.exercise-pair button')
      .nth((check.target === 'A') === correct ? 0 : 1)
      .click();
    await locate('.answer h2').waitFor();
  };
  await locate('.lesson-card a').first().click();
  for (const id of retryIds) {
    await locate('.review li a').nth(unit.ids.indexOf(id)).click();
    await solve(id, false);
    await locate('.practice .crumbs a').last().click();
  }
  await locate('.review-options .primary').click();
  await solve(retryIds[0], true);
  await locate('.answer .primary').click();
  await solve(retryIds[1], false);
  await locate('.answer .primary').click();
  await locate('.review h1').waitFor();
  assert.equal(await locate('.review .hit').count(), unit.ids.length - 1);
  await locate('.review-options .primary').click();
  await solve(retryIds[1], true);
  await locate('.answer .primary').click();
  await locate('.review h1').waitFor();
  assert.equal(await locate('.review .hit').count(), unit.ids.length);

  // Exercise actions a static markup check cannot verify.
  await visit('/#atlas', '.entry-card');
  const cards = locate('.entry-card');
  assert.equal(await cards.count(), entries.length);
  await locate('.search input').fill('ＰＨ－００３');
  assert.equal(await cards.count(), 1);
  await locate('.quick button').first().click();
  assert.equal(await locate('.quick button').first().getAttribute('aria-pressed'), 'true');
  await locate('.bookmark').click();
  await locate('.tools a').click();
  await locate('.saved-page').waitFor();
  await page.reload();
  await locate('.saved-page .card-main').click();
  await heading(get('PH-003').titleJa).waitFor();
  await button('重ねる').click();
  const range = locate('.scrub input');
  await range.press('End');
  assert.equal(await range.inputValue(), '100');
  await range.press('Home');
  assert.equal(await range.inputValue(), '0');
  await button('X-RAY').click();
  await locate('.xray').waitFor();

  await visit('/#atlas', '.gallery .search input');
  await locate('.search input').fill('ひしゃかいしんど');
  await locate('.gallery .index-link').click();
  await heading('基礎用語').waitFor();
  assert.equal(await locate('.definitions article').count(), 1);
  assert.equal(
    await locate('.definition p').first().textContent(),
    glossary.find((t) => t.id === 'depth-of-field').definitionJa,
  );
  await button('検索語を消去').click();
  assert.deepEqual(
    await locate('.definition p:first-child').allTextContents(),
    glossary.map((term) => term.definitionJa),
  );
  assert.deepEqual(
    await locate('.definition li a').evaluateAll((nodes) => nodes.map((el) => el.pathname)),
    glossary.flatMap((term) => term.entryIds.map((id) => '/entries/' + id + '/')),
  );
  await locate('.search input').fill('frame rate');
  await locate('.definition li a').first().click();
  await locate('.related-terms summary').first().click();
  await locate('.related-terms details[open] .try-term').waitFor();
  await checkWidth();

  await visit('/#builder/study/CN-003', '.builder');
  const result = locate('.builder-result .prompt p').first();
  const cafe = get('CN-003');
  await locate('.axis-options button').first().click();
  assert.equal(
    await result.textContent(),
    cafe.study.subject + ', ' + cafe.promptVocabulary.beforeVideoPrompt,
  );
  assert.equal(await locate('.negative').count(), 0);
  await button('画像').click();
  await locate('.axis-options button').last().click();
  assert.equal(await result.textContent(), cafe.study.subject + ', ' + cafe.promptVocabulary.imagePrompt);

  // Audit meaningful states in each layout. No network service or external account is required.
  await page.addInitScript({ content: axe.source });
  for (const [width, colorScheme] of [
    [360, 'dark'],
    [1280, 'light'],
  ]) {
    await page.setViewportSize({ width, height: 840 });
    await page.emulateMedia({ colorScheme });
    const screens = [
      '/#atlas',
      '/#glossary',
      '/#saved',
      '/#builder',
      '/#cinema',
      '/#cinema/camera/manual',
      '/#cinema/dialogue',
      '/#cinema/edit',
      '/#cinema/guide',
      '/#practice',
      '/#studies',
      '/entries/CP-001/',
      '/entries/CN-011/',
      ...lessons.map((lesson) => '/#studies/' + lesson.coverId),
    ];
    for (const route of screens) {
      // Hash navigation reuses the document, including any scripts and color theme.
      await page.goto('about:blank');
      await visit(route, 'h1');
      assert.equal(await locate('html').getAttribute('data-theme'), colorScheme);
      if (route === '/entries/CP-001/') {
        await locate('.related-terms summary').first().click();
        await locate('.descriptions summary').click();
      }
      if (route === '/entries/CN-011/') {
        await button('時間で比較').click();
        await button('0.5 倍速').click();
        await button('再生').click();
        await page.waitForFunction(() => Number(document.querySelector('.transport input').value) > 2);
        await button('一時停止').click();
        await checkWidth();
      }
      if (route.includes('/#studies/')) {
        const study = get(route.split('/').pop()).study;
        await heading(study.titleJa).waitFor();
        assert.equal(await locate('.hotspots button').count(), study.points.length);
        await locate('.study-tabs button').last().click();
        await locate('.lab').waitFor();
        if (await locate('.colors').count()) await locate('.colors output').first().waitFor();
        await checkWidth();
      }
      const errors = await page.evaluate(async () => {
        const results = await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        });
        return results.violations.map((v) => v.id + ' ' + v.nodes[0].target);
      });
      assert.deepEqual(errors, [], width + 'px ' + route + ' ' + errors.join(', '));
    }
  }
  const filmSheets = await inspectWorkbook(page, '/film/');
  assert.deepEqual(
    filmSheets.filter((key) => key.startsWith('CN-')).sort(),
    entries
      .filter((e) => e.discipline === 'cinema')
      .map((e) => e.id)
      .sort(),
  );
  assert.equal(filmSheets.length, 64);
  await page.emulateMedia({ media: 'screen' });
  await page.setViewportSize({ width: 320, height: 800 });
  await checkWidth();
  const sheets = await inspectWorkbook(page);
  assert.deepEqual(sheets, [
    'cover',
    'contents',
    ...lessons.flatMap((l) => [
      ...(l.id === 'camera' ? ['film', 'work-plan', 'work-axis', 'work-cut'] : []),
      'lesson-' + l.id,
      ...l.ids,
      'answers-' + l.id,
    ]),
    ...['composition', 'photography', 'painting', 'cinema'].flatMap((field) =>
      Array.from(
        { length: Math.ceil(glossary.filter((t) => t.discipline === field).length / 4) },
        (_, i) => 'terms-' + field + '-' + (i + 1),
      ),
    ),
    'index-1',
    'index-2',
    'index-3',
  ]);
  await page.emulateMedia({ media: 'screen' });
  await page.setViewportSize({ width: 320, height: 800 });
  await checkWidth();
  await locate('.toc a').first().click();
  assert.equal(new URL(page.url()).hash, '#lesson-' + lessons[0].id);
  await locate('.chapter-list .ref').first().click();
  assert.equal(new URL(page.url()).hash, '#' + lessons[0].ids[0]);
  await page.evaluate(() => {
    window.print = () => {};
  });
  await locate('.card button[data-print="single"]').first().click();
  await page.emulateMedia({ media: 'print' });
  assert.equal(await locate('.page:visible').count(), 1);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  assert.equal(await locate('.page:visible').count(), sheets.length);
  assert.deepEqual(failures, []);
  console.log(
    `[miramenta:test-reader] PASS · ${entries.length} pages, ${lessons.length} lessons, ${sheets.length} sheets, ${glossary.length} terms, comparisons, storage, builder, accessibility`,
  );
});
