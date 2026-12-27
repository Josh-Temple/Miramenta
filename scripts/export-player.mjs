// The packet can be unzipped and opened from disk. Inline the poster, stills,
// lesson data and controls. Keep the large video, reader and PDFs as siblings.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { filmTimeline, fps, timing } from './film-timeline.mjs';

const path = process.argv[2] ?? 'START.html';
assert.ok(path.endsWith('.html'), 'Choose an .html output file');
const read = (file) => readFileSync(file, 'utf8');
const json = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');
const image = (name, type = 'webp') =>
  'data:image/' + type + ';base64,' + readFileSync('public/' + name).toString('base64');
const time = (seconds) =>
  [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');

// Read actual sheet positions from the exact edition sent to the PDF printer.
const pages = [...read('dist/film/index.html').matchAll(/<article\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(pages).size, pages.length, 'Duplicate film page ID');
function pageFor(id) {
  const page = pages.indexOf(id) + 1;
  assert.ok(page, 'Missing film page ' + id + '. Run npm run build first.');
  return page;
}

// The field folios are the three opening sheets followed by atlas data order.
const fieldIds = JSON.parse(read('data/entries.json')).map((e) => e.id);
const { segments, frameCount } = filmTimeline();
const chapters = [],
  clips = [];
for (const s of segments.slice(1, -1)) {
  const at = s.start / fps,
    end = (s.start + s.frames) / fps;
  if (!s.entry) {
    chapters.push({ at, end, heading: s.heading, first: clips.length });
    continue;
  }
  const { id, titleJa, titleEn, check, singleVariableAB: ab, motion, practiceJa } = s.entry;
  clips.push({
    id,
    title: titleJa,
    en: titleEn,
    at,
    end,
    page: pageFor(id),
    field: fieldIds.indexOf(id) + 4,
    group: s.group,
    labels: [motion.labelA, motion.labelB],
    alt: [ab.beforeAltJa, ab.afterAltJa],
    q: check.questionJa,
    right: check.target,
    why: check.reasonJa,
    practice: practiceJa,
  });
}
assert.equal(chapters.length, 3, 'Check the chapter buttons when adding a new group');
const schedule = {
  chapters,
  outro: segments.at(-1).start / fps,
  reveal: timing.prompt + timing.motion,
  still: timing.prompt / 2,
};
const values = {
  CLIPS: json(clips),
  SCHEDULE: json(schedule),
  COUNT: clips.length,
  DURATION: time(frameCount / fps),
  FPS: fps,
  STARTTIMES: chapters.map((ch) => time(ch.at)).join('、'),
  PLAN: pageFor('work-plan'),
  ICON: image('favicon.svg', 'svg+xml'),
  ...Object.fromEntries(
    ['hall', 'harbor', 'counter', 'passenger'].map((name) => [
      name.toUpperCase(),
      image('plates/' + name + '.webp'),
    ]),
  ),
};
const html = read('scripts/film-player.html').replace(/@@([A-Z]+)/g, (_, key) => {
  assert.ok(Object.hasOwn(values, key), 'Unknown template field ' + key);
  return String(values[key]);
});
writeFileSync(path, html);
console.log('[miramenta:player]', clips.length, 'comparisons ·', time(frameCount / fps), '·', path);
