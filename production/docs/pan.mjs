import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../../scripts/reader-browser.mjs';
import { panPage } from '../../scripts/camera-page.mjs';
import { csv, evaluate, useShot, encode, shots } from '../../studio/pan/model.mjs';
import assert from 'node:assert/strict';
const out = fileURLToPath(new URL('../out/pan/', import.meta.url));
mkdirSync(out, { recursive: true });
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'ja-JP' });
  page.on('pageerror', (e) => {
    throw e;
  });
  const html = await panPage('http://localhost');
  await page.route('**/*', (route) => route.abort());
  await page.setContent(html);
  const [doc] = await Promise.all([page.waitForEvent('download'), page.click('#offline')]);
  await doc.saveAs(out + 'Miramenta-Pan.html');
  const body = readFileSync(out + 'Miramenta-Pan.html', 'utf8');
  assert.ok(!body.includes('http://localhost') && !body.includes('/workspace/'));
  const notes = [
    '「見えた」の声に合わせる。中心が枠に入るF050と、目標線を通過した直後のF071を別々に試す。',
    '等速と緩急ありを比べる。中央の移動を24 px以内にするなら、緩急ありで118コマから試す。',
    '180°と90°を交互に見る。流れの下限を100 pxにした場合、180°ではF004〜011を候補にする。',
    '左パン。読み出しの方向を反転し、同じ動きで下端と上端の位置関係がどう変わるかを確かめる。',
  ];
  await page.unroute('**/*');
  await page.route('**/*', (route) =>
    route.request().url().startsWith('http://localhost/pan/')
      ? route.fulfill({ body, contentType: 'text/html;charset=utf-8' })
      : route.abort(),
  );
  for (let i = 0; i < 4; i++) {
    const { s, mode, k, view } = useShot(i);
    await page.goto('http://localhost/pan/' + i + '#' + encode(s, mode, k, view));
    await page.fill('#name', shots[i].name);
    await page.fill('#note', notes[i]);
    const [d] = await Promise.all([page.waitForEvent('download'), page.click('#csv')]);
    const data = readFileSync(await d.path(), 'utf8');
    assert.equal(data, csv(evaluate(s, mode)));
    writeFileSync(out + 'Pan-' + (i + 1) + '.csv', data);
    await page.pdf({ path: out + 'Pan-' + (i + 1) + '.pdf', printBackground: true, preferCSSPageSize: true });
  }
} finally {
  await browser.close();
}
