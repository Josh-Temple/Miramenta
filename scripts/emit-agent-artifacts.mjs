import fs from 'node:fs';
import path from 'node:path';

const SITE_ORIGIN = process.env.SITE_ORIGIN || 'https://miramenta.pages.dev';
const distDir = path.resolve(process.cwd(), 'dist');
const entriesPath = path.resolve(process.cwd(), 'data/entries.json');
const entries = JSON.parse(fs.readFileSync(entriesPath, 'utf8'));

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ directory does not exist. Run vite build first.');
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildSocialSvg({ id, label, titleJa, titleEn, taglineJa }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0B0C0E"/>
  <rect x="44" y="44" width="1112" height="542" fill="none" stroke="#F2F1EC" stroke-opacity="0.22" stroke-width="1.5"/>
  <line x1="414" y1="44" x2="414" y2="586" stroke="#F2F1EC" stroke-opacity="0.08" stroke-dasharray="6 6"/>
  <line x1="786" y1="44" x2="786" y2="586" stroke="#F2F1EC" stroke-opacity="0.08" stroke-dasharray="6 6"/>
  <line x1="44" y1="224" x2="1156" y2="224" stroke="#F2F1EC" stroke-opacity="0.08" stroke-dasharray="6 6"/>
  <line x1="44" y1="406" x2="1156" y2="406" stroke="#F2F1EC" stroke-opacity="0.08" stroke-dasharray="6 6"/>
  <text x="88" y="112" fill="#FF6B52" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="22" letter-spacing="3">${escapeXml(id)} · ${escapeXml(label.toUpperCase())}</text>
  <text x="88" y="236" fill="#F2F1EC" font-family="Georgia, 'Yu Mincho', serif" font-size="54">${escapeXml(titleJa)}</text>
  <text x="88" y="294" fill="#9A9EA8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="24">${escapeXml(titleEn)}</text>
  <text x="88" y="388" fill="#D4D3CE" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="26">${escapeXml(taglineJa)}</text>
  <line x1="88" y1="498" x2="1112" y2="498" stroke="#F2F1EC" stroke-opacity="0.18"/>
  <text x="88" y="546" fill="#F2F1EC" font-family="Georgia, serif" font-size="26">Miramenta</text>
  <text x="242" y="546" fill="#9A9EA8" font-family="ui-monospace, monospace" font-size="18">Visual, Photo, Painting &amp; Cinema Atlas · Sister to Fragmenta NEXT</text>
</svg>
`;
}

const apiV1Dir = path.join(distDir, 'api', 'v1');
const apiEntriesDir = path.join(apiV1Dir, 'entries');
const socialDir = path.join(distDir, 'social');
fs.mkdirSync(apiEntriesDir, { recursive: true });
fs.mkdirSync(socialDir, { recursive: true });

// 1. Machine-readable Catalog & Individual Entry JSONs
const catalog = {
  schemaVersion: '1.0.0',
  site: 'Miramenta',
  origin: SITE_ORIGIN,
  description:
    'Visual, Photography, Painting & Cinema Atlas for the AI Era — Sister site to Fragmenta NEXT',
  sisterSite: {
    name: 'Fragmenta NEXT',
    url: 'https://fragmenta-next.pages.dev/',
    llmsTxt: 'https://fragmenta-next.pages.dev/llms.txt',
    mcp: 'https://fragmenta-next.pages.dev/mcp',
    scope: 'Web UI Patterns, Design Styles, CSS/Tailwind Tokens, Code Audit',
  },
  count: entries.length,
  entries: entries.map((e) => ({
    id: e.id,
    slug: e.slug,
    discipline: e.discipline,
    status: e.status,
    titleJa: e.titleJa,
    titleEn: e.titleEn,
    taglineJa: e.taglineJa,
    pageUrl: `/entries/${e.id}`,
    specUrl: `/api/v1/entries/${e.id}.json`,
    ogImageUrl: `/social/${e.id}.svg`,
  })),
};

fs.writeFileSync(path.join(apiV1Dir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');

// 2. Social OGP Cards + Prerendered Per-Entry Static HTML Pages
const baseHtmlPath = fs.existsSync(path.join(distDir, 'index.html'))
  ? path.join(distDir, 'index.html')
  : path.resolve(process.cwd(), 'index.html');
const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');

fs.writeFileSync(
  path.join(socialDir, 'home.svg'),
  buildSocialSvg({
    id: 'MIRAMENTA',
    label: 'Visual Atlas',
    titleJa: '絵画・写真・映画の「見方と画づくり」',
    titleEn: 'Visual, Photography, Painting & Cinema Atlas',
    taglineJa: '1変数 Before/After 比較と画像・動画生成AI向け構造化語彙',
  }),
);

for (const entry of entries) {
  fs.writeFileSync(
    path.join(apiEntriesDir, `${entry.id}.json`),
    JSON.stringify(entry, null, 2) + '\n',
  );

  fs.writeFileSync(
    path.join(socialDir, `${entry.id}.svg`),
    buildSocialSvg({
      id: entry.id,
      label: entry.discipline,
      titleJa: entry.titleJa,
      titleEn: entry.titleEn,
      taglineJa: entry.taglineJa,
    }),
  );

  const entryPageDir = path.join(distDir, 'entries', entry.id);
  fs.mkdirSync(entryPageDir, { recursive: true });

  const pageTitle = `${entry.id} ${entry.titleJa} (${entry.titleEn}) — Miramenta`;
  const pageUrl = `${SITE_ORIGIN}/entries/${entry.id}`;
  const ogImage = `${SITE_ORIGIN}/social/${entry.id}.svg`;
  const metaInject = [
    `  <link rel="canonical" href="${escapeXml(pageUrl)}">`,
    `  <meta property="og:url" content="${escapeXml(pageUrl)}">`,
    `  <meta property="og:image" content="${escapeXml(ogImage)}">`,
  ].join('\n');

  const entryHtml = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeXml(pageTitle)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*">/,
      `<meta name="description" content="${escapeXml(entry.taglineJa)} — ${escapeXml(entry.summaryJa)}">`,
    )
    .replace(
      /<meta property="og:title" content="[^"]*">/,
      `<meta property="og:title" content="${escapeXml(pageTitle)}">`,
    )
    .replace(
      /<meta property="og:description" content="[^"]*">/,
      `<meta property="og:description" content="${escapeXml(entry.taglineJa)}">`,
    )
    .replace('</head>', `${metaInject}\n</head>`);

  fs.writeFileSync(path.join(entryPageDir, 'index.html'), entryHtml);
}

// 3. sitemap.xml
const sitemapUrls = [
  `${SITE_ORIGIN}/`,
  ...entries.map((e) => `${SITE_ORIGIN}/entries/${e.id}`),
];
const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapUrls.map((u) => `  <url><loc>${escapeXml(u)}</loc></url>`),
  '</urlset>',
  '',
].join('\n');
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml);

// 4. llms.txt (with Fragmenta NEXT sister cross-reference)
const llmsLines = [
  '# Miramenta',
  '',
  '> Visual, Photography, Painting & Cinema Atlas for the AI Era.',
  '> Structured 1-variable Before/After visual principles and AI prompt vocabulary for image and video generation.',
  '',
  '## Sister Ecosystem',
  '- Fragmenta NEXT (Web UI Patterns, Design Styles & Code Audit): https://fragmenta-next.pages.dev/',
  '- Fragmenta llms.txt: https://fragmenta-next.pages.dev/llms.txt',
  '- Fragmenta MCP: https://fragmenta-next.pages.dev/mcp',
  '',
  '## Machine-Readable Endpoints',
  '- Catalog JSON: /api/v1/catalog.json',
  '- Entry Spec JSON: /api/v1/entries/{ID}.json',
  '- Entry Detail Pages: /entries/{ID}',
  '- Sitemap: /sitemap.xml',
  '- Stateless Streamable HTTP MCP: /mcp (tools: search_miramenta, get_entry_spec, compose_visual_prompt)',
  '',
  '## Indexed Entries',
  ...entries.map(
    (e) =>
      `- [${e.id}] ${e.titleJa} (${e.titleEn}) — ${e.discipline}: /entries/${e.id} (JSON: /api/v1/entries/${e.id}.json)`,
  ),
  '',
];

fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsLines.join('\n'));

fs.writeFileSync(
  path.join(distDir, 'robots.txt'),
  `User-agent: *\nAllow: /\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`,
);

fs.writeFileSync(
  path.join(distDir, '_routes.json'),
  JSON.stringify({ version: 1, include: ['/mcp'], exclude: [] }, null, 2) + '\n',
);

fs.writeFileSync(
  path.join(distDir, '_headers'),
  [
    '/api/v1/*',
    '  Access-Control-Allow-Origin: *',
    '  Content-Type: application/json; charset=utf-8',
    '  Cache-Control: public, max-age=300',
    '',
    '/llms.txt',
    '  Access-Control-Allow-Origin: *',
    '  Content-Type: text/plain; charset=utf-8',
    '',
    '/social/*',
    '  Content-Type: image/svg+xml; charset=utf-8',
    '  Cache-Control: public, max-age=86400',
    '',
  ].join('\n'),
);

console.log(
  `[miramenta:agent:emit] Emitted ${entries.length} prerendered /entries/{ID} pages, ${entries.length + 1} OGP SVG cards, sitemap.xml, catalog.json, llms.txt, _routes.json, and _headers.`,
);
