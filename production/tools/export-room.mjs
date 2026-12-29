// One player for both the website and the unzipped set. Inline code and CSS so
// file:// needs no local server, module loader or fetch for the measurements.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../scripts/reader-browser.mjs';
import { sequencePage } from '../../scripts/sequence-page.mjs';
import { cameraPage } from '../../scripts/camera-page.mjs';
import { defaults, serialize } from '../../studio/plan/model.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const kit = join(root, 'production/out/kit');
const read = (file) => readFileSync(join(root, 'studio', file), 'utf8');
const bundle = await build({
  entryPoints: [join(root, 'studio/room.mjs')],
  define: { 'import.meta.env.MODE': '"standalone"' },
  write: false,
  format: 'iife',
  platform: 'browser',
  bundle: true,
  target: 'es2020',
  minify: true,
});
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const icon = 'data:image/svg+xml;base64,' + readFileSync(join(root, 'public/favicon.svg')).toString('base64');
const style = read('room.css');
const html = read('index.html')
  .replace('/favicon.svg', icon)
  .replace('id="brand" href="/"', 'id="brand" href="#CN-021"')
  .replace(/<link rel="stylesheet" href="\.\/room\.css"\s*\/?>/, () => '<style>' + style + '</style>')
  .replace('<script type="module" src="./room.mjs"></script>', () => '<script>' + script + '</script>');
assert.ok(
  html.includes('<style>') &&
    !html.includes('./room.css') &&
    !html.includes('type="module"') &&
    !html.includes('/workspace/'),
);
assert.ok(!/<(?:script|link|img|video)\b[^>]*(?:href|src)="(?:https?:|\/)/i.test(html));
writeFileSync(join(kit, 'START.html'), html);

// Take the same path as a reader saving a personal copy. This also works
// before a website build, with no server and no public-facing URL.
const browser = await launchBrowser();
try {
  const study = await sequencePage();
  assert.ok(!study.includes('github.com/Josh-Temple/Miramenta/archive/'));
  assert.doesNotMatch(study, /<(?:script|link|img|video)\b[^>]*(?:href|src)="(?:https?:|\/)/i);
  writeFileSync(join(kit, '08_Sequence/index.html'), study);
  const proof = await browser.newPage({ locale: 'ja-JP' });
  await proof.route('**/*', (r) => r.abort());
  await proof.setContent(study);
  await proof.pdf({
    path: join(kit, '08_Sequence/Worksheet.pdf'),
    preferCSSPageSize: true,
    printBackground: true,
  });
  await proof.close();
  const page = await browser.newPage({ locale: 'ja-JP' });
  await page.route('**/*', (route) => route.abort());
  await page.setContent(await cameraPage('http://127.0.0.1'));
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#offline').click()]);
  assert.equal(file.suggestedFilename(), 'Miramenta-Camera.html');
  const dest = join(kit, file.suggestedFilename());
  await file.saveAs(dest);
  const camera = readFileSync(dest, 'utf8');
  assert.ok(camera.includes(serialize(defaults, 0, 0)));
  assert.ok(!camera.includes('127.0.0.1') && !camera.includes('/workspace/'));
  assert.doesNotMatch(camera, /<(?:script|link|img|video)\b[^>]*(?:href|src)="(?:https?:|\/)/i);
} finally {
  await browser.close();
}

const groups = [
  [
    '01_Harbour',
    '01　港のカメラ',
    'A〜D各96コマ。図鑑の計算と、同じ案の映像から白線を検出した表（decoded）を収録。',
  ],
  ['02_Counter', '02　窓口の会話と動作', 'C1は乗客、C2・C3は係員、Wは全景。受け渡しのVは引き、Dは手元。'],
  [
    '03_Platform',
    '03　待合室とホーム',
    'RoomとPlatformが映像。ClockとTrainが単独の音、J・Sync・Lが合成済みの音です。',
  ],
  [
    '04_Charts',
    '04　撮影と試し塗りに使う用紙',
    '用紙はA4です。01と02は原寸で印刷し、100 mmの線を定規で測ってから使います。',
  ],
  [
    '05_Blender',
    '05　撮影用3Dセット',
    'Blender 4.3.2で作成。シーンのプロパティでカメラを選び、時間を動かします。',
  ],
  [
    '06_Timelines',
    '06　編集プロジェクト',
    'Miramenta-Edits.blendに全16案。個別のOTIOと、手作業でも再現できるCSVの区間表を用意しました。',
  ],
  [
    '07_Reference',
    '07　編集見本',
    '12本のつなぎ方を実際に確認できます。港の4案は01の動画をそのまま使います。',
  ],
  [
    '08_Sequence',
    '08　渡すか、乗るか',
    'index.htmlで短編を編集。映像18案は1920×1080、各OTIOは02・03のフルHD映像とこのフォルダのWAVを参照します。Worksheet.pdfは上映用の比較票です。',
  ],
  [
    '09_Pan',
    '09　パンとシャッター',
    'Miramenta-Pan.htmlで条件を入力。4案のPDFと全コマのCSVを使って合図と位置を比べます。',
  ],
];
const all = readdirSync(kit);
const section = groups
  .map(([folder, name, desc]) => {
    assert.ok(all.includes(folder), folder);
    const rows = readdirSync(join(kit, folder))
      .sort()
      .map((file) => {
        assert.match(file, /^[A-Za-z0-9_.-]+$/);
        const path = folder + '/' + file;
        const size = statSync(join(kit, path)).size;
        return (
          '<li><a href="' +
          path +
          '">' +
          file +
          '</a><span>' +
          (size > 1e6 ? (size / 1e6).toFixed(1) + ' MB' : Math.ceil(size / 1e3) + ' kB') +
          '</span></li>'
        );
      })
      .join('');
    return '<section><h2>' + name + '</h2><p>' + desc + '</p><ul>' + rows + '</ul></section>';
  })
  .join('');
const files =
  '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>素材一覧 — Miramenta</title><link rel="icon" href="' +
  icon +
  '"><style>' +
  style +
  'main.wrap{max-width:820px;margin:36px auto}h1{font-family:var(--serif)}h2{font-size:24px}p{margin:12px 0}section{margin:34px 0}ul{list-style:none;padding:0}li{display:flex;gap:14px;justify-content:space-between;align-items:center;font:14px/1.6 var(--mono);padding:9px 0;border-bottom:1px solid var(--line)}li span{white-space:nowrap;color:var(--soft);font-size:12px}li a{overflow-wrap:anywhere}</style></head><body><main class="wrap"><a href="START.html">← 映画の実習室</a><h1>撮影と編集の素材一覧</h1><p>フォルダをまとめて展開して使います。ブラウザで開けない形式は対応アプリから直接読み込みます。</p><a href="Miramenta-Shoot-Guide.pdf">実習ガイド（PDF）</a>　<a href="Miramenta-Camera.html">撮影設計票を作る</a>　<a href="Miramenta-Camera-Examples.pdf">記入例（PDF）</a>' +
  section +
  '<a href="START.html">映画の実習室に戻る</a>　<a href="LICENSE">MIT License</a></main></body></html>';
writeFileSync(join(kit, 'FILES.html'), files);
console.log('Exported offline studio, camera planner and file index.');
