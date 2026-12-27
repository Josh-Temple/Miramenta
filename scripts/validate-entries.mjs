import assert from 'node:assert/strict';
import fs from 'node:fs';

const prefixes = { CP: 'composition', PH: 'photography', PT: 'painting', CN: 'cinema' };
const entries = JSON.parse(fs.readFileSync('data/entries.json', 'utf8'));
assert.ok(Array.isArray(entries) && entries.length, 'data/entries.json must be a non-empty array');

function strings(record, fields, location) {
  for (const key of fields) {
    assert.ok(typeof record?.[key] === 'string' && record[key].trim(), `${location}: missing ${key}`);
  }
}
function list(items, min, location) {
  assert.ok(Array.isArray(items) && items.length >= min, location);
  assert.equal(new Set(items).size, items.length, `${location}: duplicate`);
  strings(items, items.keys(), location);
}
function verifyImage(image, id) {
  assert.match(image, /^\/plates\/[\w-]+\.(webp|avif)$/);
  const { size } = fs.statSync('public' + image);
  assert.ok(size > 0 && size < 200000, id + ' expected a non-empty image below 200 KB');
}
const ids = new Map(entries.map((e) => [e.id, e]));
const seen = new Map(['id', 'slug', 'diagramKey'].map((field) => [field, new Set()]));
const studies = new Set();

// Every public field note describes a decision and its limits. Detailed
// projects must match the scene index, including their order in the reader.
const scenes = JSON.parse(fs.readFileSync('data/field-scenes.json', 'utf8'));
const projectOrder = new Map();
for (const [index, scene] of scenes.entries()) {
  strings(scene, ['titleJa', 'themeJa', 'leadJa'], 'field scene');
  assert.ok(ids.has(scene.coverId), 'Unknown scene cover');
  if (scene.image) {
    verifyImage(scene.image, scene.titleJa);
    strings(scene, ['altJa'], scene.titleJa);
  } else assert.ok(ids.get(scene.coverId).study, 'Missing field scene image');
  list(scene.ids, 1, scene.titleJa);
  for (const id of scene.ids) {
    assert.ok(ids.has(id) && !projectOrder.has(id), id + ' missing or duplicate project');
    projectOrder.set(id, index + 1);
  }
}
const noteTitles = new Set();
for (const { id, fieldNote: note } of entries) {
  strings(
    note,
    ['roleJa', 'kindJa', 'titleJa', 'questionJa', 'decisionJa', 'testJa', 'alternativeJa', 'edition'],
    id,
  );
  assert.ok(Array.isArray(note.searchJa) && note.searchJa.length >= 2, id + ' missing field searches');
  assert.equal(new Set(note.searchJa).size, note.searchJa.length, id + ' duplicate field search');
  assert.ok(
    note.searchJa.every((phrase) => typeof phrase === 'string' && phrase.trim().length >= 3),
    id + ' field search',
  );
  assert.equal(note.evidence, 'editorial', id + ' unrecognized verification status');
  assert.match(note.edition, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(!noteTitles.has(note.titleJa), id + ' duplicate field title');
  noteTitles.add(note.titleJa);
  const task = note.project;
  assert.equal(task?.scene, projectOrder.get(id), id + ' field scene');
  if (!task) continue;
  strings(task, ['crewJa', 'setupJa', 'compareJa', 'handoffJa', 'limitJa', 'basisJa', 'reasonJa'], id);
  if (task.reference) {
    strings(task.reference, ['name', 'url'], id);
    assert.match(
      task.reference.url,
      /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/[a-f0-9]{40}\/[^\s]+#L\d+-L\d+$/,
      id + ' expected a pinned source',
    );
  }
}

for (const entry of entries) {
  const { id, slug, discipline, study, related, singleVariableAB: ab, promptVocabulary: pv } = entry;
  strings(
    entry,
    ['id', 'slug', 'diagramKey', 'titleJa', 'readingJa', 'titleEn', 'taglineJa', 'summaryJa', 'practiceJa'],
    id,
  );
  for (const [key, values] of seen) {
    assert.ok(!values.has(entry[key]), `${id}: duplicate ${key} ${entry[key]}`);
    values.add(entry[key]);
  }
  assert.match(id, /^(CP|PH|PT|CN)-\d{3}$/);
  assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, id);
  assert.equal(discipline, prefixes[id.slice(0, 2)], `${id}: mismatched discipline`);
  assert.ok(['draft', 'verified'].includes(entry.status), id);
  list(entry.keywords, 1, id + ' keywords');
  strings(entry.check, ['questionJa', 'reasonJa'], id + ' question');
  assert.ok(['A', 'B'].includes(entry.check.target), id + ' check.target');
  if (entry.motion) {
    const motion = entry.motion;
    assert.equal(entry.discipline, 'cinema', id + ' sequence');
    strings(motion, ['labelA', 'labelB', 'noteJa'], id + ' sequence');
    assert.equal(motion.fps, 24, id);
    assert.ok(Number.isInteger(motion.durationSeconds) && motion.durationSeconds > 0, id + ' duration');
    assert.ok(Array.isArray(motion.cues) && motion.cues.length > 0, id + ' timeline');
    let previous = -1;
    for (const cue of motion.cues) {
      strings(cue, ['textJa'], id + ' cue');
      assert.ok(
        Number.isInteger(cue.frame) &&
          cue.frame > previous &&
          cue.frame < motion.fps * motion.durationSeconds,
        id + ' cue order or duration',
      );
      previous = cue.frame;
    }
  }
  if (entry.mediaType || entry.beforeMediaUrl || entry.afterMediaUrl) {
    assert.ok(['video', 'image'].includes(entry.mediaType), id + ' media type');
    for (const source of [entry.beforeMediaUrl, entry.afterMediaUrl]) {
      assert.equal(new URL(source).protocol, 'https:', id + ' paired media');
    }
  }
  strings(
    ab,
    [
      'variable',
      'fixedJa',
      'beforeLabel',
      'afterLabel',
      'beforeAltJa',
      'afterAltJa',
      'visualDiffJa',
      'commonFailureJa',
    ],
    id + ' comparison',
  );
  assert.notEqual(ab.beforeLabel, ab.afterLabel, id);
  assert.notEqual(ab.beforeAltJa, ab.afterAltJa, id + ' identical image descriptions');
  strings(pv, ['imagePrompt', 'videoPrompt', 'beforeImagePrompt', 'beforeVideoPrompt'], id + ' vocabulary');
  assert.notEqual(pv.imagePrompt, pv.beforeImagePrompt, id + ' identical image prompts');
  assert.notEqual(pv.videoPrompt, pv.beforeVideoPrompt, id + ' identical video prompts');
  list(pv.negativeHints, 1, id + ' negative hints');
  list(pv.keyParameters, 1, id + ' parameters');
  assert.ok(Array.isArray(related) && related.length >= 2, id + ' related');
  assert.equal(
    new Set(related.map((item) => item.id)).size,
    related.length,
    id + ' duplicate related entries',
  );
  for (const link of related) {
    strings(link, ['id', 'reasonJa'], id + ' related');
    assert.ok(link.id !== id && ids.has(link.id), `${id}: bad relation ${link.id}`);
  }
  assert.ok(Array.isArray(entry.fragmentaLinks), id);
  for (const link of entry.fragmentaLinks) {
    strings(link, ['labelJa', 'url', 'relationJa'], id + ' fragmentaLinks');
    assert.equal(new URL(link.url).protocol, 'https:', id);
  }
  if (study) {
    strings(study, ['titleJa', 'introJa', 'subject', 'image', 'altJa'], id + ' study');
    list(study.headlineJa, 2, id + ' headline');
    assert.equal(study.headlineJa.length, 2, id);
    verifyImage(study.image, id);
    if (id === 'CN-033') {
      assert.ok(
        Array.isArray(study.inserts) && study.inserts.length === 3,
        id + ' requires hall, letter and departure shots',
      );
      assert.deepEqual(
        study.inserts.map((shot) => shot.image),
        ['/plates/hall.webp', '/plates/letter.webp', '/plates/departure.webp'],
        id + ' edit order',
      );
    }
    for (const shot of study.inserts ?? []) {
      strings(shot, ['image', 'titleJa', 'altJa'], id + ' insert');
      verifyImage(shot.image, id);
    }
    if (study.priorFrame) {
      strings(study.priorFrame, ['image', 'altJa'], id + ' previous frame');
      verifyImage(study.priorFrame.image, id);
    }
    if (id === 'CN-015') assert.ok(study.priorFrame, id + ' requires two frames');
    assert.equal(study.points.length, 3, id + ' requires three observations');
    for (const point of study.points) {
      strings(point, ['labelJa', 'textJa'], id + ' point');
      for (const value of [point.x, point.y, point.markerX, point.markerY])
        assert.ok(Number.isFinite(value) && value > 0 && value < 100, id + ' point outside image');
    }
    const distance = (dx, dy) => Math.hypot(dx * 2.84, dy * 1.6);
    // At a 320px viewport each label should be tappable and clear of its subject.
    for (const [i, point] of study.points.entries()) {
      const { markerX: x, markerY: y } = point;
      assert.ok(x >= 6 && x <= 94 && y >= 10 && y <= 90, id + ' marker at frame edge');
      for (const other of study.points) {
        assert.ok(distance(x - other.x, y - other.y) > 21, id + ' obscured observation');
      }
      for (const other of study.points.slice(i + 1)) {
        assert.ok(distance(x - other.markerX, y - other.markerY) > 35, id + ' overlapping markers');
      }
    }
    list(study.ids, 1, id + ' recipe');
    assert.ok(study.ids.includes(id) && study.ids.every((key) => ids.has(key)), id + ' recipe IDs');
    assert.equal(
      new Set(study.ids.map((key) => ids.get(key).discipline)).size,
      study.ids.length,
      id + ' recipe conflicts',
    );
    for (const [key, modifier] of Object.entries(study.modifiers ?? {})) {
      assert.ok(key !== id && study.ids.includes(key), id + ' invalid modifier ' + key);
      for (const [a, b] of [
        ['beforeLabel', 'afterLabel'],
        ['beforeImagePrompt', 'imagePrompt'],
        ['beforeVideoPrompt', 'videoPrompt'],
      ]) {
        strings(modifier, [a, b], id + ' modifier ' + key);
        assert.notEqual(modifier[a], modifier[b], id + ' identical modifier ' + a);
      }
      list(modifier.negativeHints, 1, id + ' modifier hints ' + key);
    }
    studies.add(discipline);
  }
}
assert.equal(studies.size, Object.keys(prefixes).length, 'Provide a worked example in each discipline');
const lessons = JSON.parse(fs.readFileSync('data/lessons.json', 'utf8'));
const unique = (values, field) => assert.equal(new Set(values).size, values.length, 'duplicate ' + field);
const glossary = JSON.parse(fs.readFileSync('data/glossary.json', 'utf8'));
unique(
  glossary.map((term) => term.id),
  'term ID',
);
unique(
  glossary.map((term) => term.titleJa),
  'term name',
);
const referenced = new Set();
for (const term of glossary) {
  strings(term, ['id', 'titleJa', 'titleEn', 'readingJa', 'definitionJa', 'tryJa'], term.id + ' definition');
  assert.match(term.id, /^[a-z]+(?:-[a-z]+)*$/);
  assert.ok(Object.values(prefixes).includes(term.discipline), term.id + ' discipline');
  list(term.entryIds, 2, term.id + ' linked techniques');
  for (const key of term.entryIds) {
    assert.ok(ids.has(key), term.id + ' unknown entry ' + key);
    referenced.add(key);
  }
}
for (const item of [...entries, ...glossary])
  assert.match(item.readingJa, /^[ぁ-ゖー]+$/u, item.id + ' reading');
assert.equal(referenced.size, entries.length, 'missing glossary links');
unique(
  lessons.map((l) => l.id),
  'lesson',
);
unique(
  entries.map((e) => e.check.questionJa),
  'question',
);
for (const lesson of lessons) {
  const { id, coverId } = lesson;
  strings(
    lesson,
    ['id', 'titleJa', 'introJa', 'coverId', 'projectJa', 'observeJa', 'reflectJa'],
    id + ' lesson',
  );
  assert.match(id, /^[a-z]+(?:-[a-z]+)*$/);
  list(lesson.ids, 1, id + ' lesson');
  assert.ok(lesson.ids.includes(coverId) && ids.get(coverId)?.study, id + ' lesson needs a study');
  const answers = lesson.ids.map((key) => ids.get(key)?.check?.target);
  assert.ok(answers.includes('A') && answers.includes('B'), id + ' exercise both comparisons');
}
assert.deepEqual(
  lessons.flatMap((l) => l.ids).sort(),
  [...ids.keys()].sort(),
  'each technique needs exactly one lesson',
);
assert.deepEqual(
  lessons.map((l) => l.coverId).sort(),
  entries
    .filter((e) => e.study)
    .map((e) => e.id)
    .sort(),
  'each study needs a lesson',
);
console.log(
  '[miramenta:validate] OK',
  Object.values(prefixes)
    .map((name) => name + ' ' + entries.filter((e) => e.discipline === name).length)
    .join(', '),
  '·',
  entries.reduce((n, e) => n + e.related.length, 0),
  'related links ·',
  lessons.length,
  'lessons ·',
  entries.length,
  'questions ·',
  glossary.length,
  'terms',
);
