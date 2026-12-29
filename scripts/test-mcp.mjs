import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { handleMcpRequest } from './mcp-handler.mjs';
import { studies, checkStudyOutput } from './test-study-prompts.mjs';
import { searchEntries, searchTools } from './vocabulary.mjs';

const entries = JSON.parse(fs.readFileSync('data/entries.json', 'utf8'));
const read = (route) => fs.readFileSync(path.join('dist', route), 'utf8');
const catalog = JSON.parse(read('/api/v1/catalog.json'));
const lessons = JSON.parse(fs.readFileSync('data/lessons.json', 'utf8'));
assert.deepEqual(JSON.parse(read(catalog.lessonsUrl)), lessons);
const glossary = JSON.parse(fs.readFileSync('data/glossary.json', 'utf8'));
assert.deepEqual(JSON.parse(read(catalog.glossaryUrl)), glossary);
const workbook = read(catalog.bookUrl + 'index.html');
const llms = read('/llms.txt');
const sitemap = read('/sitemap.xml');
const mockEnv = {
  ASSETS: {
    async fetch(input) {
      const url = new URL(typeof input === 'string' ? input : input.url);
      if (!fs.existsSync(path.join('dist', url.pathname))) return new Response('Not found', { status: 404 });
      return Response.json(JSON.parse(read(url.pathname)));
    },
  },
};

let sequence = 0;
async function request(method, params) {
  const id = ++sequence;
  const req = new Request('https://miramenta.pages.dev/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  });
  const response = await handleMcpRequest(req, mockEnv);
  assert.equal(response.status, 200);
  const reply = await response.json();
  assert.equal(reply.id, id);
  assert.ok(!reply.error, JSON.stringify(reply.error));
  return reply.result;
}
async function call(name, args) {
  const result = await request('tools/call', { name, arguments: args });
  assert.ok(!result.isError, result.content[0].text);
  return JSON.parse(result.content[0].text);
}

const mcpURL = 'https://miramenta.pages.dev/mcp';
for (const [method, status] of [
  ['GET', 200],
  ['HEAD', 200],
  ['OPTIONS', 204],
  ['PUT', 405],
]) {
  const response = await handleMcpRequest(new Request(mcpURL, { method }), mockEnv);
  assert.equal(response.status, status, method);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), '*');
  if (method === 'GET') assert.equal((await response.json()).tools.length, 3);
  if (method === 'HEAD' || method === 'OPTIONS') assert.equal(await response.text(), '');
}
for (const [raw, code] of [
  ['{', -32700],
  ['null', -32600],
  ['{}', -32600],
]) {
  const response = await handleMcpRequest(new Request(mcpURL, { method: 'POST', body: raw }), mockEnv);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, code);
}
assert.equal((await request('initialize')).serverInfo.name, 'miramenta-mcp');
assert.deepEqual(
  (await request('tools/list')).tools.map((t) => t.name),
  ['search_miramenta', 'get_entry_spec', 'compose_visual_prompt'],
);
assert.equal(catalog.count, entries.length);
assert.deepEqual(
  catalog.entries.map((e) => e.id),
  entries.map((e) => e.id),
);

for (const discipline of ['composition', 'photography', 'painting', 'cinema']) {
  const expected = entries.filter((e) => e.discipline === discipline);
  assert.ok(expected.length >= 16, discipline);
  const search = await call('search_miramenta', { discipline });
  assert.equal(search.count, expected.length);
  assert.deepEqual(
    search.matches.map((e) => e.id),
    expected.map((e) => e.id),
  );
}

for (const [query, id] of [
  ['ＰＨ－００３', 'PH-003'],
  ['180°ルール', 'CN-004'],
  ['パンとシャッター', 'CN-032'],
  ['撮影設計票', 'CN-021'],
  ['動作つなぎ', 'CN-011'],
  ['絵コンテ', 'CN-040'],
  ['ローリングシャッター', 'CN-024'],
  ['フォーカス送り', 'CN-003'],
  ['シャッター角', 'CN-032'],
  ['パンの速度', 'CN-024'],
  ['映画の実習室', 'CN-015'],
  ['ひしゃかいしんど', 'PH-007'],
  ['ぎゃっこう', 'PH-003'],
  ['ｳﾝﾄﾞｳｼｻ', 'CN-008'],
  ['赤い 封筒', 'CN-002'],
  ['撮影距離 窓', 'PH-001'],
  ['Ｊカット', 'CN-015'],
  ['ボケ 絞り開放', 'PH-007'],
  ['inverted triangle', 'PH-002'],
  ['反射除去', 'PH-012'],
  ['りむらいと', 'PH-003'],
  ['待合室 時計', 'CN-015'],
  ['24–70 前景', 'CN-021'],
  ['発光面 距離', 'PH-008'],
  ['灰色 表示', 'CN-006'],
  ['ｸﾞﾚｰｽﾞ', 'PT-002'],
  ['ドリー ズーム 49', 'CN-021'],
  ['くれしょふ', 'CN-033'],
  ['肩越し カウンター', 'CN-025'],
  ['オーバークランク', 'CN-039'],
  ['出航 航跡', 'CN-033'],
  ['zz-no-such-id', null],
]) {
  const search = await call('search_miramenta', { query });
  assert.deepEqual(search.exercises, searchTools(query));
  const expected = searchEntries(entries, query).map((e) => e.id);
  if (id) assert.ok(expected.includes(id), query);
  else assert.equal(expected.length, 0);
  assert.deepEqual(
    search.matches.map((e) => e.id),
    expected,
    query,
  );
}

for (const [idx, entry] of entries.entries()) {
  const item = catalog.entries[idx];
  const { id, promptVocabulary: pv } = entry;
  const spec = await call('get_entry_spec', { id: id.toLowerCase() });
  assert.deepEqual(spec, entry, id);
  assert.equal(item.fieldUrl, '/#field/' + id);
  assert.equal(item.fieldTitleJa, spec.fieldNote.titleJa);
  assert.equal(item.fieldScene, spec.fieldNote.project?.scene);
  assert.equal(item.fieldEdition, entry.fieldNote.edition);
  assert.equal(item.fieldEvidence, 'editorial');
  assert.ok(item.checkScope.length > 10);
  if (id === 'CN-021') assert.match(item.checkScope, /0\.6337/);
  if (id === 'CN-032') assert.match(item.checkScope, /予測/);
  assert.equal(item.fieldPage, idx + 4);
  for (const query of entry.fieldNote.searchJa) {
    const matches = (await call('search_miramenta', { query })).matches;
    assert.ok(
      matches.some((x) => x.id === id),
      id + ' ' + query,
    );
    assert.deepEqual(
      matches.map((x) => x.id),
      searchEntries(entries, query).map((x) => x.id),
    );
  }
  assert.deepEqual(JSON.parse(read(item.specUrl)), entry, id);
  assert.deepEqual(item.keywords, entry.keywords, id);
  assert.deepEqual(item.promptVocabulary, pv, id);
  const lesson = lessons.find((l) => l.ids.includes(id));
  assert.equal(item.lessonId, lesson.id);
  assert.equal(item.motionSeconds, entry.motion?.durationSeconds, id);
  assert.equal(item.practiceUrl, '/#practice/' + lesson.id + '/' + id);
  assert.equal(item.readingJa, entry.readingJa);
  const terms = glossary.filter((term) => term.entryIds.includes(id));
  assert.deepEqual(
    item.termIds,
    terms.map((term) => term.id),
  );
  assert.equal(item.bookUrl, '/book/#' + id);
  assert.ok(workbook.includes('id="' + id + '"'), id);
  const html = read(item.pageUrl + 'index.html');
  assert.ok(html.includes(item.bookUrl), id);
  for (const term of terms) assert.ok(html.includes(term.titleJa), term.id);
  for (const [side, url] of [
    ['before', item.beforeUrl],
    ['after', item.afterUrl],
  ]) {
    const description = entry.singleVariableAB[side + 'AltJa'];
    assert.ok(
      read(url).includes(description) && html.includes(description) && workbook.includes(description),
      id,
    );
  }
  const structured = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)?.[1]);
  assert.equal(structured.identifier, id);
  assert.equal(structured.name, entry.titleJa);
  assert.equal(structured.url, catalog.origin + item.pageUrl);
  assert.equal(structured.description, entry.summaryJa);
  assert.ok(html.includes('<noscript>') && html.includes('<details>'), id);
  assert.ok(html.includes('<title>' + id + ' '), id);
  assert.ok(html.includes(item.beforeUrl) && html.includes(item.afterUrl), id);
  assert.ok(html.includes('rel="canonical" href="' + catalog.origin + item.pageUrl + '"'), id);
  assert.ok(html.includes('property="og:title" content="' + id + ' '), id);
  assert.ok(html.includes('property="og:image" content="' + catalog.origin + item.ogImageUrl + '"'), id);
  assert.ok(read(item.ogImageUrl).includes('<svg'), id);
  assert.ok(read(item.beforeUrl).startsWith('<svg') && read(item.afterUrl).startsWith('<svg'), id);
  assert.ok(llms.includes(item.specUrl), id);
  assert.ok(sitemap.includes('<loc>' + catalog.origin + item.pageUrl + '</loc>'), id);
  if (entry.study) {
    assert.equal(item.studyUrl, '/#studies/' + id);
    assert.ok(llms.includes(item.studyUrl) && llms.includes(item.practiceUrl.replace(id, lesson.ids[0])), id);
    for (const frame of [entry.study, entry.study.priorFrame].filter(Boolean)) {
      assert.deepEqual(
        fs.readFileSync(path.join('dist', frame.image)),
        fs.readFileSync(path.join('public', frame.image)),
        id,
      );
    }
  }
  for (const target of ['image', 'video']) {
    const b = await call('compose_visual_prompt', { ids: [id], subject: 'test', target });
    assert.equal(b.prompt, 'test, ' + (target === 'image' ? pv.imagePrompt : pv.videoPrompt), id);
    assert.deepEqual(b.negativeHints, pv.negativeHints);
    const a = await call('compose_visual_prompt', { ids: [id], beforeIds: [id], subject: 'test', target });
    assert.equal(a.prompt, 'test, ' + (target === 'image' ? pv.beforeImagePrompt : pv.beforeVideoPrompt), id);
    assert.deepEqual(a.negativeHints, []);
  }
}

// Check adapted examples in both input orders, with each A/B choice.
for (const owner of studies) {
  const { subject, ids: keys } = owner.study;
  const orders = keys.length > 1 ? [keys, [...keys].reverse()] : [keys];
  for (const ids of orders)
    for (const target of ['image', 'video']) {
      for (const beforeIds of [[], ...ids.map((key) => [key])]) {
        const result = await call('compose_visual_prompt', { ids, subject, target, beforeIds });
        assert.deepEqual(result.appliedIds, ids);
        checkStudyOutput(owner, ids, target, beforeIds, result.prompt, result.negativeHints.join(', '));
      }
    }
}
const original = await call('get_entry_spec', { id: 'CN-005' });
assert.equal(original.slug, 'camera-height-and-scale-cues');
const subject = 'giant bronze insect robot emerging behind a wooden shrine gate';
const ids = ['CP-001', 'PH-003', 'PT-003', 'CN-005'];
const combined = await call('compose_visual_prompt', { subject, ids, target: 'video' });
assert.deepEqual(combined.appliedIds, ids);
assert.ok(combined.prompt.includes(subject));
const mixed = await call('compose_visual_prompt', { subject, ids, beforeIds: ['ph-003'] });
assert.deepEqual(mixed.appliedIds, ids);
assert.ok(mixed.prompt.includes(entries.find((e) => e.id === 'PH-003').promptVocabulary.beforeImagePrompt));
assert.ok(mixed.prompt.includes(entries.find((e) => e.id === 'CP-001').promptVocabulary.imagePrompt));
for (const id of ['AB-001', 'CP-999']) {
  const error = await request('tools/call', { name: 'get_entry_spec', arguments: { id } });
  assert.equal(error.isError, true);
}
console.log(
  `[miramenta:test-mcp] PASS · ${entries.length} specs, ${entries.length * 4} A/B prompt checks, ${studies.length} study presets, ${sequence} JSON-RPC requests`,
);
