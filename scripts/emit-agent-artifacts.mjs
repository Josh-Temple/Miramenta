import fs from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { siteOrigin, staticOrigin } from './site-origin.mjs';
import path from 'node:path';
import { atlasAssets, escapeXml as escape, json } from './atlas-assets.mjs';
import checks from '../data/checks.json' with { type: 'json' };

const configured = siteOrigin(process.env.SITE_ORIGIN);
const origin = configured ?? staticOrigin;
const dist = path.resolve('dist');
const entries = JSON.parse(fs.readFileSync('data/entries.json', 'utf8'));
const root = path.join(dist, 'index.html');
if (!fs.existsSync(root)) throw new Error('Run vite build before emitting atlas assets.');
const lessons = JSON.parse(fs.readFileSync('data/lessons.json', 'utf8'));
const glossary = JSON.parse(fs.readFileSync('data/glossary.json', 'utf8'));
const assets = await atlasAssets(entries, lessons, glossary, origin);
for (const [route, contents] of assets) {
  const target = path.join(dist, route);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, contents);
}

const studioFile = path.join(dist, 'studio/index.html');
const studioUrl = origin + '/studio/';
const studioImage = origin + '/studio/harbour.jpg';
const studioMeta = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'LearningResource',
  name: '映画の実習室',
  inLanguage: 'ja',
  url: studioUrl,
  image: studioImage,
  isPartOf: { '@type': 'WebSite', name: 'Miramenta', url: origin + '/' },
  teaches: ['ドリーズーム', '視線の軸', '動作つなぎ', 'J・Lカット', 'モンタージュ'],
});
const studioHead = [
  '<!-- studio:head -->',
  '<link rel="canonical" href="' + escape(studioUrl) + '">',
  '<meta property="og:url" content="' + escape(studioUrl) + '">',
  '<meta property="og:image" content="' + escape(studioImage) + '">',
  '<script type="application/ld+json">' + studioMeta.replaceAll('<', '\\u003c') + '</script>',
  '<!-- studio:end -->',
].join('');
const studioHtml = fs
  .readFileSync(studioFile, 'utf8')
  .replace(/<!-- studio:head -->[\s\S]*?<!-- studio:end -->/, '');
fs.writeFileSync(
  studioFile,
  studioHtml.replace('</head>', () => studioHead + '</head>'),
);

// Wrangler bundles this tiny manifest. Keep it outside of the public assets.
fs.mkdirSync('.worker-build', { recursive: true });
const studio = {};
const { edits } = JSON.parse(fs.readFileSync('studio/cuts.json'));
const shorts = JSON.parse(fs.readFileSync('studio/sequence/edits.json'));
assert.equal(shorts.length, 18);
const documents = [
  'Miramenta-Shoot-Guide.pdf',
  'Miramenta-Camera-Examples.pdf',
  'Miramenta-Workshop.pdf',
  'Miramenta-Screening.pdf',
];
for (const { slug, revision, document } of [
  ...edits,
  ...shorts,
  ...documents.map((document) => ({ document })),
]) {
  if (slug) assert.match(slug, /^CN-\d{3}-[A-Za-z0-9]+$/);
  const route = slug ? '/studio/media/' + slug + '.mp4' : '/studio/' + document;
  const bytes = fs.readFileSync(path.join(dist, route));
  assert.ok(bytes.length > 0 && bytes.length <= 5 * 1024 * 1024, route);
  if (slug) {
    assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0, 12), revision, slug);
  }
  studio[route] = bytes.length;
}
assert.equal(Object.keys(studio).length, 34 + documents.length);
fs.writeFileSync('.worker-build/site.json', json({ origin: configured, studio }));

// Keep a clean template for repeat runs of agent:emit without a new Vite build.
const template = fs
  .readFileSync(root, 'utf8')
  .replace(/<!-- atlas:head -->[\s\S]*?<!-- atlas:end -->/, '')
  .replace(/<!-- atlas:body -->[\s\S]*?<!-- atlas:end -->/, '');

function page(url, image, content, entry) {
  const tags = [
    `<link rel="canonical" href="${escape(url)}">`,
    `<meta property="og:url" content="${escape(url)}">`,
    `<meta property="og:image" content="${escape(origin + image)}">`,
  ];
  const metadata = entry
    ? {
        '@type': 'LearningResource',
        name: entry.titleJa,
        alternateName: entry.titleEn,
        identifier: entry.id,
        description: entry.summaryJa,
        keywords: entry.keywords,
        image: origin + image,
        teaches: entry.singleVariableAB.variable,
        educationalUse: 'Practice',
        learningResourceType: 'Illustrated article',
        isPartOf: { '@type': 'WebSite', name: 'Miramenta', url: origin + '/' },
      }
    : {
        '@type': 'CollectionPage',
        name: 'Miramenta',
        description: '構図・写真・絵画・映画の技法図鑑',
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: entries.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: item.titleJa,
            url: origin + '/entries/' + item.id + '/',
          })),
        },
      };
  const structured = JSON.stringify({
    '@context': 'https://schema.org',
    url,
    inLanguage: 'ja',
    ...metadata,
  }).replaceAll('<', '\\u003c');
  tags.push('<script type="application/ld+json">' + structured + '</script>');
  let html = template;
  if (entry) {
    const title = escape(`${entry.id} ${entry.titleJa} (${entry.titleEn}) — Miramenta`);
    const description = escape(entry.taglineJa + '。' + entry.summaryJa);
    html = html
      .replace(/<title>.*?<\/title>/, () => '<title>' + title + '</title>')
      .replace(
        /<meta name="description" content="[^"]*">/,
        () => `<meta name="description" content="${description}">`,
      )
      .replace(
        /<meta property="og:title" content="[^"]*">/,
        () => `<meta property="og:title" content="${title}">`,
      )
      .replace(
        /<meta property="og:description" content="[^"]*">/,
        () => `<meta property="og:description" content="${description}">`,
      );
    tags.push(`<link rel="alternate" type="application/json" href="/api/v1/entries/${entry.id}.json">`);
  }
  return html
    .replace('</head>', () => '<!-- atlas:head -->' + tags.join('\n') + '<!-- atlas:end --></head>')
    .replace(
      '</body>',
      () =>
        '<!-- atlas:body --><noscript><main class="shell fallback">' +
        content +
        '</main></noscript><!-- atlas:end --></body>',
    );
}

// A top-level 404 makes Pages report missing assets instead of serving the SPA with HTTP 200.
const styles = template.match(/<link rel="stylesheet"[^>]*>/g)?.join('\n') ?? '';
fs.writeFileSync(
  path.join(dist, '404.html'),
  `<!doctype html>
<html lang="ja"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>ページが見つかりません — Miramenta</title>
  <link rel="icon" href="/favicon.svg">
  ${styles}
</head><body>
  <main class="shell fallback">
    <a class="brand" href="/">Miramenta</a>
    <p class="mono">404</p>
    <h1>ページが見つかりません</h1>
    <p>技法名や ID が分かれば、図鑑から検索できます。</p>
    <a href="/#atlas">技法図鑑を開く</a>
  </main>
</body></html>`,
);

const home = entries
  .map((e) => `<li><a href="/entries/${e.id}/">${e.id}　${escape(e.titleJa)}</a></li>`)
  .join('\n');
fs.writeFileSync(
  root,
  page(
    origin + '/',
    '/social/home.svg',
    '<h1>Miramenta</h1><h2>構図・写真・絵画・映画の技法図鑑</h2><a href="/book/">観察ノート</a>　<a href="/film/">映画の撮影ノート</a><ul>' +
      home +
      '</ul>',
  ),
);
for (const entry of entries) {
  const { id, titleJa, summaryJa, practiceJa, related, singleVariableAB: ab, promptVocabulary: pv } = entry;
  const target = path.join(dist, 'entries', id);
  fs.mkdirSync(target, { recursive: true });
  const caption = (side, label) =>
    `<figure><img width="640" height="360" src="/api/v1/plates/${id}-${side}.svg" alt="${escape(side === 'a' ? ab.beforeAltJa : ab.afterAltJa)}"><figcaption>${side.toUpperCase()}　${escape(label)}</figcaption></figure>`;
  const terms = glossary
    .filter((term) => term.entryIds.includes(id))
    .map(
      (term) =>
        '<h3>' +
        escape(term.titleJa) +
        '（' +
        escape(term.readingJa) +
        '）</h3><p>' +
        escape(term.definitionJa) +
        '</p><p>' +
        escape(term.tryJa) +
        '</p>',
    )
    .join('');
  const study = entry.study;
  const example = study
    ? `<h2>作例研究　${escape(study.titleJa)}</h2>
    <figure><img src="${escape(study.image)}" width="1672" height="941" alt="${escape(study.altJa)}">
    <figcaption>AI による生成作例</figcaption></figure>
    <p>${escape(study.introJa)}</p>
    ${study.points.map((point) => '<h3>' + escape(point.labelJa) + '</h3><p>' + escape(point.textJa) + '</p>').join('')}`
    : '';
  const note = entry.fieldNote;
  const scope = checks.scope.find((item) => item.ids.includes(id));
  const project = note.project;
  const ref = project?.reference;
  const content = `<a href="/">Miramenta　/　技法図鑑</a>
    <article><h1>${escape(titleJa)}</h1><p>${escape(summaryJa)}</p>
    <div class="pair">${caption('a', ab.beforeLabel)}${caption('b', ab.afterLabel)}</div>
    <h2>変えるもの</h2><p>${escape(ab.variable)}</p><h2>揃える条件</h2><p>${escape(ab.fixedJa)}</p>
    <h2>見比べるポイント</h2><p>${escape(ab.visualDiffJa)}</p>
    ${entry.motion ? '<h2>動きの手掛かり</h2><p>' + escape(entry.motion.noteJa) + '</p>' : ''}
    <h2>うまくいかないとき</h2><p>${escape(ab.commonFailureJa)}</p>
    <h2>実際に試す</h2><p>${escape(practiceJa)}</p>
    <h2>見る練習</h2><p>${escape(entry.check.questionJa)}</p>
    <details><summary>解答を見る</summary><p>図 ${entry.check.target}　${escape(entry.check.reasonJa)}</p></details>
    ${example}
    <h2>現場ノート　${escape(note.titleJa)}</h2>
    <p>${escape(note.questionJa)}</p><p>${escape(note.decisionJa)}</p>
    <h3>確かめ方</h3><p>${escape(note.testJa)}</p>
    <h3>別の選択</h3><p>${escape(note.alternativeJa)}</p>
    ${project ? '<h3>' + escape(project.basisJa) + '</h3><p>' + escape(project.reasonJa) + '</p><p>' + escape(project.limitJa) + '</p>' : ''}
    ${ref ? '<p><a href="' + escape(ref.url) + '">' + escape(ref.name) + '</a></p>' : ''}
    <h3>確認した範囲</h3>
    <p>${escape(scope?.detail ?? checks.editorial)}</p>
    <p>${escape(note.edition)}　編集部の比較例。実機での試写・外部査読は未実施。</p>
    <h2>関連する基礎用語</h2>${terms}
    <p><a href="/book/#${id}">印刷用の観察ノートへ</a></p>
    ${entry.discipline === 'cinema' ? '<p><a href="/film/#' + id + '">映画の撮影ノートで開く</a></p>' : ''}
    <h2>画像用プロンプト</h2><p>A　${escape(pv.beforeImagePrompt)}</p><p>B　${escape(pv.imagePrompt)}</p>
    <h2>動画用プロンプト</h2><p>A　${escape(pv.beforeVideoPrompt)}</p><p>B　${escape(pv.videoPrompt)}</p>
    <h2>続けて学ぶ</h2>${related.map((item) => `<p><a href="/entries/${item.id}/">${item.id}　${escape(item.reasonJa)}</a></p>`).join('')}</article>`;
  fs.writeFileSync(
    path.join(target, 'index.html'),
    page(origin + '/entries/' + id + '/', '/social/' + id + '.svg', content, entry),
  );
}

fs.writeFileSync(
  path.join(dist, '_routes.json'),
  json({ version: 1, include: ['/mcp', ...Object.keys(studio)], exclude: [] }),
);
fs.writeFileSync(
  path.join(dist, '_headers'),
  [
    '/api/v1/*',
    '  Access-Control-Allow-Origin: *',
    '  Cache-Control: public, max-age=300',
    '',
    '/api/v1/plates/*',
    '  Content-Type: image/svg+xml; charset=utf-8',
    '',
    '/llms.txt',
    '  Access-Control-Allow-Origin: *',
    '  Content-Type: text/plain; charset=utf-8',
    '',
    '/studio/Miramenta-Camera.zip',
    '  Content-Type: application/zip',
    '  Content-Disposition: attachment; filename="Miramenta-Camera.zip"',
    '',
    '/social/*',
    '  Content-Type: image/svg+xml; charset=utf-8',
    '  Cache-Control: public, max-age=86400',
    '',
  ].join('\n'),
);
console.log(
  `[miramenta:emit] ${entries.length} HTML entries, ${entries.length * 2} SVG plates, ${entries.length + 1} social cards, ${glossary.length} terms, atlas and film workbooks, API, sitemap and llms.txt`,
);
