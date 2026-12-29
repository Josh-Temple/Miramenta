// One self-contained tool for the hosted page and the downloadable shot plan.
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('..', import.meta.url));
const plan = join(root, 'studio/plan');
export async function cameraPage(origin) {
  const { edits } = JSON.parse(readFileSync(join(plan, '../cuts.json'), 'utf8'));
  const archive = Object.fromEntries(
    edits.filter((e) => e.values).map((e) => [e.slug.slice(7), e.values.map((line) => line[5])]),
  );
  assert.deepEqual(Object.keys(archive), ['A', 'B', 'C', 'D']);
  for (const widths of Object.values(archive))
    assert.ok(widths.length === 96 && widths.every((w) => Number.isFinite(w) && w > 0));
  return toolPage(origin, 'plan', '撮影設計票', { __MEASURED_WIDTHS__: JSON.stringify(archive) });
}
export function panPage(origin) {
  return toolPage(origin, 'pan', 'パンとシャッター', {});
}
async function toolPage(origin, slug, name, define) {
  const here = join(root, 'studio', slug);
  const read = (f) => readFileSync(join(here, f), 'utf8');
  const bundle = await build({
    define,
    entryPoints: [join(here, 'app.mjs')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    write: false,
    minify: true,
  });
  const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const canonical = origin + '/studio/' + slug + '/';
  const image = origin + '/studio/harbour.jpg';
  const head = [
    '<link data-net rel="canonical" href="' + canonical + '">',
    '<meta data-net property="og:title" content="' + name + ' — Miramenta">',
    '<meta data-net property="og:url" content="' + canonical + '">',
    '<meta data-net property="og:image" content="' + image + '">',
    '<script data-net type="application/ld+json">' +
      JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name,
        url: canonical,
        inLanguage: 'ja',
        applicationCategory: 'EducationalApplication',
        operatingSystem: 'Web',
        isPartOf: { '@type': 'WebSite', name: 'Miramenta', url: origin + '/' },
      }) +
      '</script>',
  ].join('');
  const icon =
    'data:image/svg+xml;base64,' + readFileSync(join(root, 'public/favicon.svg')).toString('base64');
  const html = read('page.html')
    .replace('ICON_DATA', icon)
    .replace('<!-- metadata -->', () => head)
    .replace(
      '/* style */',
      () =>
        readFileSync(join(plan, '../base.css'), 'utf8') +
        readFileSync(join(plan, 'plan.css'), 'utf8') +
        (slug === 'pan' ? read('pan.css') : ''),
    )
    .replace('/* app */', () => script);
  assert.ok(html.includes('id="position"') && html.includes(script) && html.includes('<style>'));
  return html;
}
