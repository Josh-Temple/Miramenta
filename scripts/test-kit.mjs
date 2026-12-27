// Check the six files as delivered. Run after a build, pointing at the
// extracted folder. Only the loopback server and inlined resources are used.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { preview } from 'vite';
import { launchBrowser } from './reader-browser.mjs';
import { filmTimeline, fps, timing } from './film-timeline.mjs';

const folder = resolve(process.argv[2] ?? 'film-kit');
const realtime = process.argv.includes('--realtime');
const { segments, frameCount } = filmTimeline();
const clips = segments.filter((s) => s.entry);
const files = [
  'START.html',
  'Miramenta.html',
  'Miramenta-Film.mp4',
  'Miramenta-Film.pdf',
  'Miramenta-Workbook.pdf',
  'Miramenta-Field.pdf',
];
for (const file of files) assert.ok(statSync(join(folder, file)).size > 0, file);
const video = join(folder, files[2]);
const specs = JSON.parse(
  execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_chapters', '-of', 'json', video]),
);
const stream = specs.streams.find((s) => s.codec_type === 'video');
assert.deepEqual(
  [stream.width, stream.height, stream.avg_frame_rate, Number(stream.nb_frames)],
  [1920, 1080, fps + '/1', frameCount],
);
assert.ok(!specs.streams.some((s) => s.codec_type === 'audio'));
assert.equal(specs.chapters.length, segments.length);
for (const [i, s] of segments.entries()) {
  const chapter = specs.chapters[i];
  assert.equal(chapter.tags.title, s.title);
  assert.equal(Number(chapter.start_time), s.start / fps);
  assert.equal(Number(chapter.end_time), (s.start + s.frames) / fps);
}
const fieldIds = JSON.parse(readFileSync('data/entries.json', 'utf8')).map((e) => e.id);
const notes = readFileSync(join(folder, files[5]), 'latin1');
assert.ok(notes.startsWith('%PDF-'));
assert.equal(notes.match(/\/Type\s*\/Page\b/g)?.length, fieldIds.length + 3);
for (const id of fieldIds) assert.ok(notes.includes('paper-' + id), 'Missing printed note ' + id);
const sheets = {};
for (const [book, file] of [
  ['film', files[3]],
  ['book', files[4]],
]) {
  const ids = [
    ...readFileSync('dist/' + book + '/index.html', 'utf8').matchAll(/<article\b[^>]*\bid="([^"]+)"/g),
  ].map((m) => m[1]);
  const pdf = readFileSync(join(folder, file), 'latin1');
  assert.ok(pdf.startsWith('%PDF-') && ids.length > 0);
  assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, ids.length, file);
  sheets[book] = ids;
}

const browser = await launchBrowser();
let server;
try {
  server = await preview({
    configFile: false,
    publicDir: false,
    appType: 'mpa',
    build: { outDir: folder },
    preview: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  });
  const base = server.resolvedUrls.local[0];
  const ctx = await browser.newContext({ baseURL: base, locale: 'ja-JP', reducedMotion: 'reduce' });
  const errors = [];
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  await ctx.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(base) || /^(data|blob):/.test(url)) return route.continue();
    errors.push(url);
    return route.abort();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  const el = (selector) => page.locator(selector);
  const fits = async () =>
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  const movie = el('#film');
  await page.goto('START.html');
  await page.waitForFunction(() => document.querySelector('video').readyState >= 1);
  assert.equal(await movie.evaluate((v) => v.duration), frameCount / fps);
  assert.equal(await el('#lessons li').count(), clips.length);
  assert.equal(await el('#field').getAttribute('href'), 'Miramenta.html#field');
  assert.equal(await el('#paper').getAttribute('href'), 'Miramenta-Field.pdf');
  const data = JSON.parse(await el('#data').textContent());
  assert.equal(data.length, clips.length);
  for (const width of [320, 375, 680, 700, 701, 880, 881, 1060, 1061, 1366, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await fits();
  }
  await el('#pause').check();
  if (realtime) await el('#start').click();
  else
    await movie.evaluate((v) => {
      v.playbackRate = 3;
    });
  const paused = async () => {
    await el('#quiz').waitFor({ timeout: realtime ? 32000 : 10500 });
    await page.waitForFunction(() => !document.querySelector('video').seeking);
  };
  for (const [i, s] of clips.entries()) {
    const { id, titleJa, titleEn, check, singleVariableAB: ab, motion, practiceJa } = s.entry;
    const at = s.start / fps;
    const sheet = sheets.film.indexOf(id) + 1;
    assert.ok(sheet > 0, id);
    assert.deepEqual(
      data[i],
      {
        id,
        title: titleJa,
        en: titleEn,
        at,
        end: at + s.frames / fps,
        group: s.group,
        page: sheet,
        field: fieldIds.indexOf(id) + 4,
        labels: [motion.labelA, motion.labelB],
        alt: [ab.beforeAltJa, ab.afterAltJa],
        q: check.questionJa,
        right: check.target,
        why: check.reasonJa,
        practice: practiceJa,
      },
      id,
    );
    const width = [320, 375, 760, 900, 1140, 1280, 1540, 420][i % 8];
    await page.setViewportSize({ width, height: width < 700 ? 740 : 840 });
    if (!realtime) {
      await el('#groups button').nth(s.group).click();
      await el('#lessons button').nth(i).click();
    }
    await paused();
    await fits();
    assert.equal(await el('#title').textContent(), titleJa);
    assert.equal(await el('#question').textContent(), check.questionJa);
    assert.equal(await el('#open').getAttribute('href'), 'Miramenta.html#entry/' + id);
    assert.equal(await el('#field').getAttribute('href'), 'Miramenta.html#field/' + id);
    assert.equal(
      await el('#paper').getAttribute('href'),
      'Miramenta-Field.pdf#page=' + (fieldIds.indexOf(id) + 4),
    );
    assert.equal(await el('#sheet').getAttribute('href'), 'Miramenta-Film.pdf#page=' + sheet);
    assert.equal(await el('#lessons [aria-current=true]').count(), 1);
    assert.deepEqual(
      await movie.evaluate((v) => [v.currentTime, v.paused, v.controls]),
      [at + timing.prompt / 2, true, false],
      id,
    );
    if (i === 0 && !realtime) {
      await el('#replay').click();
      await el('#quiz').waitFor({ state: 'hidden' });
      await paused();
    }
    const correct = i % 2 === 0;
    const answer = correct ? check.target : check.target === 'A' ? 'B' : 'A';
    await el('#' + answer).click();
    assert.equal(await el('#reason').innerText(), check.reasonJa);
    const feedback = await el('#result').innerText();
    assert.ok(
      feedback.includes((correct ? '目的に合うのは ' : '今回の目的には ') + check.target),
      id + ' ' + feedback,
    );
    assert.ok(
      Math.abs((await movie.evaluate((v) => v.currentTime)) - at - timing.prompt - timing.motion - 0.05) <
        0.001,
    );
    await fits();
    await el('#resume').click();
    await page.waitForFunction(
      (t) => document.querySelector('video').currentTime > t,
      at + timing.prompt + timing.motion + 0.1,
    );
  }
  await page.waitForFunction(() => document.querySelector('video').ended, null, { timeout: 24000 });
  await el('#begin').click();
  await el('#pause').uncheck();
  await el('#start').click();
  await page.waitForFunction(() => document.querySelector('video').currentTime > 0.4);
  await el('#begin').click();
  for (const [i, selector] of ['.move-options', '.axis-map', '.cut-strip'].entries()) {
    const popup = page.waitForEvent('popup');
    await el('.cards article a').nth(i).click();
    const child = await popup;
    await child.locator(selector).waitFor();
    if (i === 0) {
      await child.getByRole('button', { name: '終点を調整' }).click();
      assert.match(await child.locator('.shot-hint').innerText(), /輪の中に入りました/);
    } else if (i === 2) assert.equal(await child.locator('.cut-strip button').count(), 3);
    await child.close();
  }
  const fieldPopup = page.waitForEvent('popup');
  await el('#field').click();
  const field = await fieldPopup;
  await field.locator('.fn-index').waitFor();
  await field.locator('.fn-project a[href="#field/CN-021"]').last().click();
  await field.locator('.fn-dolly').waitFor();
  await field.close();
  // An incomplete extraction still lets the reader open lessons.
  await page.route('**/Miramenta-Film.mp4', (route) => route.abort());
  await page.reload();
  await el('#problem').waitFor();
  await el('#lessons button').first().click();
  await el('.reading').waitFor();
  assert.equal(new URL(page.url()).hash, '#entry/' + clips[0].entry.id);
  assert.deepEqual(errors, []);
  console.log(
    '[miramenta:kit] PASS ·',
    frameCount,
    'frames,',
    segments.length,
    'chapters,',
    clips.length,
    'questions, all 3 PDFs, field note links, 3 exercises and missing-video fallback',
  );
} finally {
  await browser.close();
  await server?.close();
}
