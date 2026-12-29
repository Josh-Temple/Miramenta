// Run against a local Worker or a deployed instance. The second argument can
// pin the expected canonical origin when the test host is an alias.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { siteOrigin } from './site-origin.mjs';

const host = siteOrigin(process.argv[2]) ?? 'http://127.0.0.1:8787';
const canonical = siteOrigin(process.argv[3] ?? process.env.SITE_ORIGIN) ?? host;
const entries = JSON.parse(readFileSync('data/entries.json', 'utf8'));
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
async function get(path) {
  const r = await fetch(host + path, { redirect: 'error', signal: AbortSignal.timeout(12000) });
  assert.equal(r.status, 200, path);
  return r.text();
}
const catalog = JSON.parse(await get('/api/v1/catalog.json'));
assert.equal(catalog.origin, canonical);
assert.equal(catalog.fieldUrl, '/#field');
assert.equal(catalog.studioUrl, '/studio/');
assert.equal(catalog.cameraPlanUrl, '/studio/plan/');
assert.equal(catalog.cameraExamplesUrl, '/studio/Miramenta-Camera-Examples.pdf');
assert.equal(catalog.workshopUrl, '/studio/Miramenta-Workshop.pdf');
assert.equal(catalog.screeningSheetUrl, '/studio/Miramenta-Screening.pdf');
assert.equal(catalog.cameraKitUrl, '/studio/Miramenta-Camera.zip');
assert.equal(catalog.sequenceUrl, '/studio/sequence/');
const sequence = await get(catalog.sequenceUrl);
assert.ok(sequence.includes('rel="canonical" href="' + canonical + '/studio/sequence/"'));
assert.ok(sequence.includes('渡すか、乗るか'));
assert.ok(sequence.includes('href="' + catalog.screeningSheetUrl + '"'));
assert.ok(sequence.includes('href="' + catalog.workshopUrl + '#page=3"'));
assert.equal(catalog.panUrl, '/studio/pan/');
const pan = await get(catalog.panUrl);
assert.ok(pan.includes('href="' + catalog.workshopUrl + '"'));
assert.ok(pan.includes('rel="canonical" href="' + canonical + '/studio/pan/"'));
for (const id of ['CN-017', 'CN-024', 'CN-032'])
  assert.equal(catalog.entries.find((e) => e.id === id).panUrl, catalog.panUrl + '#' + id);
const planner = await get('/studio/plan/');
assert.ok(planner.includes('href="' + catalog.cameraKitUrl + '"'));
const pocket = await fetch(host + catalog.cameraKitUrl, {
  redirect: 'error',
  signal: AbortSignal.timeout(12000),
});
assert.equal(pocket.status, 200);
assert.equal(pocket.headers.get('content-type')?.split(';')[0], 'application/zip');
assert.match(pocket.headers.get('content-disposition') ?? '', /attachment; filename="Miramenta-Camera.zip"/);
assert.ok(Buffer.from(await pocket.arrayBuffer()).equals(readFileSync('public' + catalog.cameraKitUrl)));
assert.ok(planner.includes('rel="canonical" href="' + canonical + '/studio/plan/"'));
assert.ok(planner.includes('property="og:image" content="' + canonical + '/studio/harbour.jpg"'));
const tool = JSON.parse(planner.match(/<script data-net type="application\/ld\+json">(.*?)<\/script>/s)[1]);
assert.equal(tool.url, canonical + '/studio/plan/');
assert.equal(tool['@type'], 'WebApplication');
assert.deepEqual(
  catalog.entries
    .filter((e) => e.cameraPlanUrl)
    .map((e) => e.id)
    .sort(),
  ['CN-001', 'CN-021', 'PH-001'],
);
for (const e of catalog.entries.filter((e) => e.cameraPlanUrl))
  assert.equal(e.cameraPlanUrl, catalog.cameraPlanUrl);
const studioIds = ['CN-021', 'CN-004', 'CN-011', 'CN-015', 'CN-033'];
for (const id of studioIds) {
  assert.equal(catalog.entries.find((e) => e.id === id).studioUrl, '/studio/#' + id);
}
const room = await get('/studio/');
assert.ok(room.includes('rel="canonical" href="' + canonical + '/studio/"'));
assert.ok(room.includes('property="og:image" content="' + canonical + '/studio/harbour.jpg"'));
const resource = JSON.parse(room.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
assert.equal(resource.url, canonical + '/studio/');
assert.equal(resource.teaches.length, 5);

const clips = JSON.parse(readFileSync('studio/cuts.json')).edits;
assert.equal(clips.length, 16);
async function rangeTest(path, range, start, end, mime, status = 206) {
  const file = readFileSync('public' + path);
  const r = await fetch(host + path, {
    headers: { range: 'bytes=' + range, 'accept-encoding': 'identity' },
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  });
  assert.equal(r.status, status, path + ' ' + range);
  const result = Buffer.from(await r.arrayBuffer());
  if (status === 416) {
    assert.equal(r.headers.get('content-range'), 'bytes */' + file.length);
    return;
  }
  if (start < 0) start += file.length;
  end = Math.min(end, file.length - 1);
  assert.equal(r.headers.get('content-type').split(';')[0], mime);
  assert.equal(r.headers.get('content-range'), 'bytes ' + start + '-' + end + '/' + file.length);
  assert.equal(result.length, end - start + 1);
  assert.ok(file.subarray(start, end + 1).equals(result), path);
}
const shorts = JSON.parse(readFileSync('studio/sequence/edits.json'));
assert.equal(shorts.length, 18);
for (const clip of [...clips, ...shorts]) {
  const path = '/studio/media/' + clip.slug + '.mp4';
  await rangeTest(path, '0-31', 0, 31, 'video/mp4');
  if (clip.slug === 'CN-015-J') {
    await rangeTest(path, '49757-49801', 49757, 49801, 'video/mp4');
    await rangeTest(path, '-32', -32, Infinity, 'video/mp4');
    await rangeTest(path, '9000000-', 0, 0, 'video/mp4', 416);
  }
}
for (const filename of [
  'Miramenta-Shoot-Guide.pdf',
  'Miramenta-Camera-Examples.pdf',
  'Miramenta-Workshop.pdf',
  'Miramenta-Screening.pdf',
]) {
  await rangeTest('/studio/' + filename, '0-63', 0, 63, 'application/pdf');
  await rangeTest('/studio/' + filename, '-64', -64, Infinity, 'application/pdf');
}
for (const [i, entry] of entries.entries()) {
  const field = catalog.entries.find((item) => item.id === entry.id);
  assert.equal(field.fieldUrl, '/#field/' + entry.id);
  assert.equal(field.fieldPage, i + 4);
  assert.equal(field.fieldEvidence, 'editorial');
  assert.deepEqual(JSON.parse(await get(field.specUrl)).fieldNote, entry.fieldNote);
}
assert.deepEqual(catalog.entries.map((e) => e.id).sort(), entries.map((e) => e.id).sort());
assert.equal(JSON.parse(await get('/mcp')).server.version, version);
assert.ok((await get('/robots.txt')).includes('Sitemap: ' + canonical + '/sitemap.xml'));
const sitemap = await get('/sitemap.xml');
const links = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]);
const routes = ['/', ...entries.map((e) => '/entries/' + e.id + '/')];
assert.deepEqual(
  links.sort(),
  [...routes, '/film/', '/book/', '/studio/', '/studio/plan/', '/studio/pan/', '/studio/sequence/']
    .map((r) => canonical + r)
    .sort(),
);
for (const path of routes) {
  const html = await get(path);
  const url = canonical + path;
  const image = '/social/' + (path === '/' ? 'home' : path.split('/')[2]) + '.svg';
  assert.ok(html.includes('rel="canonical" href="' + url + '"'), path);
  assert.ok(html.includes('property="og:url" content="' + url + '"'), path);
  assert.ok(html.includes('property="og:image" content="' + canonical + image + '"'), path);
  const structured = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert.equal(structured.url, url);
  if (path === '/')
    assert.deepEqual(
      structured.mainEntity.itemListElement.map((item) => item.url).sort(),
      routes
        .slice(1)
        .map((r) => canonical + r)
        .sort(),
    );
  else {
    const entry = catalog.entries.find((e) => e.id === path.split('/')[2]);
    assert.ok(entry.checkScope && html.includes(entry.checkScope), path + ' verification scope');
    assert.equal(structured.isPartOf.url, canonical + '/');
    assert.equal(structured.image, canonical + image);
  }
  assert.match(await get(image), /<svg\b/);
}
console.log(
  '[miramenta:site] PASS ·',
  version,
  canonical,
  routes.length + 4,
  'canonical pages, JSON-LD, social images, 34 streaming cuts, 4 shooting PDFs, camera ZIP, catalog, sitemap, robots and MCP',
);
