import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const entriesPath = path.resolve(process.cwd(), 'data/entries.json');
const entries = JSON.parse(fs.readFileSync(entriesPath, 'utf8'));

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ directory does not exist. Run vite build first.');
}

const apiV1Dir = path.join(distDir, 'api', 'v1');
const apiEntriesDir = path.join(apiV1Dir, 'entries');
fs.mkdirSync(apiEntriesDir, { recursive: true });

const catalog = {
  schemaVersion: '1.0.0',
  site: 'Miramenta',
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
    specUrl: `/api/v1/entries/${e.id}.json`,
  })),
};

fs.writeFileSync(path.join(apiV1Dir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');

for (const entry of entries) {
  fs.writeFileSync(
    path.join(apiEntriesDir, `${entry.id}.json`),
    JSON.stringify(entry, null, 2) + '\n',
  );
}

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
  '- Stateless Streamable HTTP MCP: /mcp (tools: search_miramenta, get_entry_spec, compose_visual_prompt)',
  '',
  '## Indexed Entries',
  ...entries.map(
    (e) => `- [${e.id}] ${e.titleJa} (${e.titleEn}) — ${e.discipline}: /api/v1/entries/${e.id}.json`,
  ),
  '',
];

fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsLines.join('\n'));

fs.writeFileSync(
  path.join(distDir, 'robots.txt'),
  'User-agent: *\nAllow: /\n',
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
  ].join('\n'),
);

console.log(
  `[miramenta:agent:emit] Emitted ${entries.length} entry specs, catalog.json, llms.txt, _routes.json, and _headers.`,
);
