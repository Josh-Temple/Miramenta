// Publish worked sheets using the same control paths as the downloaded tool.
// Retain selectable Japanese text and all vector frame illustrations.
import { launchBrowser } from '../../scripts/reader-browser.mjs';
import { examples, defaults, plan, serialize, fmt, frameId } from '../../studio/plan/model.mjs';
import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const base = fileURLToPath(new URL('..', import.meta.url));
const kit = join(base, 'out/kit');
const filename = 'Miramenta-Camera-Examples.pdf';
const body = readFileSync(join(kit, 'Miramenta-Camera.html'), 'utf8');
const captions = [
  [
    '港 A　当初の案',
    0,
    81,
    '24 mmで止めると何が変わるか',
    'F067で広角端、F070で計算が2%を超える。白線の読み取りが各端 ±1 px なら、F071で範囲外が確定。',
  ],
  [
    '港 B　移動を短く',
    0,
    67,
    '動線を40 cm短くする',
    '移動を1.20 mにすると、24.5 mmで幅を保てる。残る余裕は0.5 mm。補正とズーム操作に足りるか試写。',
  ],
  [
    '港 C　広角端を変える',
    0,
    67,
    '同じ軌道で21 mmまで引く',
    '1.60 mの動線と開始35 mmを残す。終点は広角端ちょうど。画面の四隅と標的の端で歪曲補正の差を確認。',
  ],
  [
    '港 D　開始を40 mmに',
    0,
    70,
    '始点の構図を変える',
    '幅640 pxで始める。灯台高の変化率はCと同じだが、始点の写る範囲が狭い。余白を両端で確認。',
  ],
  [
    '卓上　4分の1の距離',
    0,
    70,
    '小さな標的で再現する',
    '距離と目印だけを4分の1にする。投影中心のずれが効きやすいので、近接でのピントと実効画角を再確認。',
  ],
  [
    '窓口　ズームだけの案',
    2,
    49,
    '移動を避けて同じ幅を狙う',
    '窓口の数値は仮のロケ条件。固定位置で寄るには何mm足りないか。背景と前景の倍率の比にも注目する。',
  ],
  [
    '後退　望遠端で止まる',
    0,
    65,
    '負の移動量で望遠端を調べる',
    '望遠端35 mmを守るには、どこまで下がれるか。動線を確保し、補助者と停止位置を共有してから試す。',
  ],
];
assert.equal(captions.length, examples.length);
const sections = [];
const index = [];
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'ja-JP', reducedMotion: 'reduce' });
  await page.route('**/*', (r) =>
    r.request().url().startsWith('http://127.0.0.1/plan/')
      ? r.fulfill({ body, contentType: 'text/html; charset=utf-8' })
      : r.abort(),
  );
  for (const [i, [name, mode, k, caption, note]] of captions.entries()) {
    assert.ok(name.length <= 20 && note.length <= 64, name + ' note length ' + note.length);
    const s = { ...defaults, ...examples[i][1] };
    const model = plan(s);
    const view = model.views[mode];
    const id = 'plan-' + (i + 2);
    const url = 'http://127.0.0.1/plan/' + i + '.html#' + serialize(s, mode, k);
    await page.goto(url);
    await page.locator('#frame').waitFor();
    assert.equal(await page.locator('#frame').textContent(), frameId(k));
    await page.locator('#name').fill(name);
    await page.locator('#note').fill(note);
    if (i < 4) await page.locator('#measureExample').click();
    const html = await page.evaluate(
      ({ id, i, name }) => {
        window.dispatchEvent(new Event('beforeprint'));
        const sheet = document.querySelector('#paper');
        sheet.removeAttribute('id');
        sheet.id = id;
        sheet.className = 'paper';
        sheet.querySelector('header b').innerHTML = '<a href="#contents">Miramenta　撮影設計票</a>';
        sheet.querySelector('#printName').textContent = '記入例　／　' + (i + 2) + ' / 8';
        sheet.querySelector('h1').textContent =
          name + '　　' + sheet.querySelector('h1').textContent.split('　')[0];
        for (const item of sheet.querySelectorAll('[id]:not(svg *)')) {
          item.classList.add(item.id);
          item.removeAttribute('id');
        }
        return sheet.outerHTML.replaceAll(/print([012])([swc])/g, id + '-$1$2');
      },
      { id, i, name },
    );
    assert.ok(html.includes(note));
    if (i < 4) assert.ok(html.includes('CG') && html.includes('96コマ'));
    sections.push(html);
    index.push(
      '<tr><td><a href="#' +
        id +
        '">' +
        (i + 2) +
        '　' +
        name +
        '</a></td><td>' +
        caption +
        '</td><td>' +
        s.start +
        ' → ' +
        fmt(view.end.f, 2) +
        '</td><td>' +
        fmt(model.initial, 1) +
        ' → ' +
        fmt(view.end.pixels, 1) +
        '</td></tr>',
    );
  }
  const cover =
    '<article class="paper" id="contents">' +
    '<header><b>Miramenta　撮影設計票</b><strong>記入例　／　1 / 8</strong></header>' +
    '<h1>寄れる距離をどう決めるか</h1>' +
    '<p>4 m先にある幅1.20 mの目印を35 mmで撮る。カメラは1.60 m前進できる。手元のレンズは24〜70 mm。手前の幅を保ちながら、奥の灯台を小さく見せられるだろうか。</p>' +
    '<h2>一つずつ条件を変えて選ぶ</h2>' +
    '<table><thead><tr><th>ページと案</th><th>試すこと</th><th>設定 mm</th><th>前景幅 px</th></tr></thead><tbody>' +
    index.join('') +
    '</tbody></table>' +
    '<p class="fine">案名から記入例へ、各ページ左上からこの表へ移動できます。図は全案とも同じ港を使った模式図です。窓口と後退は出力寸法が異なるため、前景幅は各行の始点と終点で比べてください。</p>' +
    '<h2>港 A で区別する三つの境目</h2>' +
    '<p><strong>F067　レンズの限界</strong>　前進量を x m とすると、必要値は 35 × (4 − x) ÷ 4 mm。24 mmまで引いて幅を保てる限界は約1.257 m。最初にこの距離を超えるのがF067です。</p>' +
    '<p><strong>F070　計算上の許容差</strong>　目標幅は560 px。ここでは ±2%と決め、上限は571.2 pxです。F069の570.17 pxから、F070の574.45 pxへ変わります。</p>' +
    '<p><strong>F071　映像での判定</strong>　白線の中心を読み、各端が ±1 pxずれると仮定。始点と各コマの幅に、最大 ±2 pxのずれが生じます。F069とF070は読み方で判定が変わり、F071はどの読み方でも範囲外です。</p>' +
    '<h2>現場で試す順番</h2>' +
    '<p>①　実習ガイド9ページの標的を用意します。卓上は距離と幅をすべて4分の1にし、焦点距離と撮像面は保ちます。光軸に沿う距離を投影中心から測ります。</p>' +
    '<p>②　動線と補助者を確認します。両端を静止して撮り、同じピント条件・補正・切り抜きで書き出します。動かす前に画角とピントの余裕を確かめます。</p>' +
    '<p>③　Miramenta-Camera.html で条件を入力。コマ番号と目印の幅を2列で読み込み、最大差と許容差を調べます。未測定のコマの変化は別に確認します。</p>' +
    '<footer>港の照合値は教材のフルHD・24 fpsのCG映像から検出。各端 ±1 px、許容差 ±2% はこの例の仮定です。実機の許容範囲は納品条件と試写で決めてください。　　2026.12</footer></article>';
  const css = (
    readFileSync(join(base, '../studio/base.css'), 'utf8') +
    readFileSync(join(base, '../studio/plan/plan.css'), 'utf8')
  )
    .replaceAll('#paper', '.paper')
    .replaceAll('#printNote', '.printNote');
  const style =
    '.paper{break-after:page}.paper:last-child{break-after:auto}.paper header a{text-decoration:none}' +
    '#contents h1{font-size:22pt;margin:5mm 0 3mm}#contents h2{font-size:13pt;margin:5mm 0 2mm}' +
    '#contents p{font-size:10.2pt;line-height:1.65;margin:2mm 0}#contents p.fine{color:var(--soft);font-size:9pt}' +
    '#contents td,#contents th{padding:1.52mm 1.15mm}#contents a{font-weight:bold;text-underline-offset:2px}' +
    '#contents strong{color:var(--pine)}#contents footer{border-top:.3mm solid var(--line);margin-top:5mm;padding-top:3mm}';
  const pageout = await browser.newPage({ locale: 'ja-JP' });
  await pageout.emulateMedia({ media: 'print' });
  await pageout.setContent(
    '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>Miramenta　撮影設計票の記入例</title><style>' +
      css +
      style +
      '</style></head><body>' +
      cover +
      sections.join('') +
      '</body></html>',
  );
  const data = await pageout.evaluate(async () => {
    await document.fonts.ready;
    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
    if (new Set(ids).size !== ids.length) throw Error('Duplicate identifiers');
    const errors = [];
    const bounds = [...document.querySelectorAll('.paper')].map((sheet) => {
      const box = sheet.getBoundingClientRect();
      const footer = sheet.querySelector('footer').getBoundingClientRect();
      const bottom = ((footer.bottom - box.top) * 25.4) / 96;
      if (bottom > 286 || (box.height * 25.4) / 96 >= 297 || sheet.scrollWidth > sheet.clientWidth + 1)
        errors.push([sheet.id, bottom]);
      for (const e of sheet.querySelectorAll('th,td,p,figcaption,h1,h2,header,.printNote')) {
        if (e.scrollWidth > e.clientWidth + 1) errors.push([sheet.id, e.textContent.slice(0, 24)]);
      }
      return bottom.toFixed(1);
    });
    return { bounds, errors };
  });
  console.log('Printed lower edges (mm)', data.bounds.join(' '));
  const draft = process.argv.includes('--draft');
  if (!draft) assert.deepEqual(data.errors, []);
  const dest = join(draft ? join(base, 'out/proof') : kit, filename);
  await pageout.pdf({
    path: dest,
    preferCSSPageSize: true,
    printBackground: true,
    outline: true,
    tagged: true,
  });
  if (!draft) copyFileSync(dest, join(base, '../public/studio/', filename));
} finally {
  await browser.close();
}
