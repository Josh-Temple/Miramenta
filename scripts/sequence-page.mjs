import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
export async function sequencePage(origin = null) {
  const dir = join(root, 'studio/sequence');
  const read = (file) => readFileSync(join(dir, file), 'utf8');
  const bundle = await build({
    entryPoints: [join(dir, 'app.mjs')],
    define: { __LOCAL_CUTS__: JSON.stringify(!origin) },
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    write: false,
    minify: true,
  });
  const js = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const url = origin + '/studio/sequence/';
  const icon =
    'data:image/svg+xml;base64,' + readFileSync(join(root, 'public/favicon.svg')).toString('base64');
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: '渡すか、乗るか',
    inLanguage: 'ja',
    timeRequired: 'PT15M',
    url,
    teaches: ['180度ルール', '動きつなぎ', 'JカットとLカット'],
    learningResourceType: '実習',
  };
  const meta = origin
    ? [
        '<link rel="canonical" href="' + url + '">',
        '<meta property="og:url" content="' + url + '">',
        '<meta property="og:title" content="渡すか、乗るか — Miramenta">',
        '<meta property="og:image" content="' + origin + '/studio/sequence.jpg">',
        '<script type="application/ld+json">' + JSON.stringify(schema) + '</script>',
      ].join('')
    : '';
  return read('page.html')
    .replace('ICON_DATA', icon)
    .replace('<!-- metadata -->', () => meta)
    .replace('<!-- resources -->', () =>
      origin ? '<a href="/#field/CN-011">現場ノート</a>' : '<a href="../FILES.html">素材一覧</a>',
    )
    .replace('<!-- screening sheet -->', () =>
      origin
        ? '<p class="lead">上映から始める場合は、<a href="/studio/Miramenta-Screening.pdf" target="_blank" rel="noopener noreferrer">映像6本のQRコードと無記名の上映メモ（PDF・別タブ）</a>を片面で印刷してください。</p>'
        : '',
    )
    .replace('<!-- workbook -->', () =>
      origin
        ? '<a href="/studio/Miramenta-Workshop.pdf#page=3" target="_blank" rel="noopener noreferrer">手渡しと音の解説（PDF・別タブ）</a>'
        : '',
    )
    .replace('BRAND_URL', origin ? '/' : '../START.html')
    .replace('ROOM_URL', origin ? '/studio/' : '../START.html')
    .replace('/* style */', () => read('../base.css') + read('style.css'))
    .replace('/* app */', () => js);
}
