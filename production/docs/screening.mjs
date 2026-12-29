// Print supplement for the six single-variable comparisons in the 0.4.0 short.
// These are stable public downloads. Generate and inspect the sheets entirely offline.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../../scripts/reader-browser.mjs';
import edits from '../../studio/sequence/edits.json' with { type: 'json' };

const root = fileURLToPath(new URL('../../', import.meta.url));
const output = resolve(process.argv[2] || join(root, 'public/studio/Miramenta-Screening.pdf'));
const css = readFileSync(new URL('screening.css', import.meta.url), 'utf8');
const codeTool = fileURLToPath(new URL('screening_codes.py', import.meta.url));
const project = 'https://github.com/Josh-Temple/Miramenta';
const release = 'v0.4.0';
const options = [
  ['C2D24S', '基準の案', '乗客は右、係員は左を向く。<br>手元は素材F024から。<br>列車音はホームの画と同時。'],
  ['C3D24S', '視線を変える', '係員も右を向く。<br>引きの画が出る前に、二人の<br>位置関係がわかるか。'],
  ['C2D22S', '2コマ重ねる', '手元は素材F022から。<br>受け取る指の動きが、一瞬<br>止まって見えるか。'],
  [
    'C2D26S',
    '2コマ飛ばす',
    '手元は素材F026から。<br>封筒が急に動いて見えるか。<br>どの手に渡ったか追えるか。',
  ],
  ['C2D24J', 'Jカット', 'F060で列車音へ。<br>画より2.5秒早く聞こえる。<br>いつ出発を意識するか。'],
  ['C2D24L', 'Lカット', 'F132で列車音へ。<br>画より0.5秒残る時計の音は<br>どこから聞こえるか。'],
];
const clips = options.map(([id]) => {
  const slug = 'CN-011-' + id;
  const edit = edits.find((x) => x.slug === slug);
  const local = join(root, 'public/studio/media/' + slug + '.mp4');
  const data = readFileSync(local);
  assert.equal(createHash('sha256').update(data).digest('hex').slice(0, 12), edit.revision);
  assert.ok(data.length > 1.3e6 && data.length < 1.5e6);
  assert.deepEqual(
    edit.cuts.map((c) => c.dest),
    [0, 24, 48, 72, 96, 120],
  );
  const url = project + '/raw/' + release + '/public/studio/media/' + slug + '.mp4';
  return { edit, url, local };
});
assert.deepEqual(
  clips.map((c) => [c.edit.axis, c.edit.first, c.edit.cue]),
  [
    ['C2', 24, 120],
    ['C3', 24, 120],
    ['C2', 22, 120],
    ['C2', 26, 120],
    ['C2', 24, 60],
    ['C2', 24, 132],
  ],
);
const input = JSON.stringify(clips.map((c) => c.url));
const codes = JSON.parse(execFileSync('python', [codeTool], { input, encoding: 'utf8' }));
function frame(k, alt) {
  const bytes = execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-threads',
    '2',
    '-i',
    clips[0].local,
    '-vf',
    'select=eq(n\\,' + k + '),scale=640:-2:in_color_matrix=bt709:out_color_matrix=bt601',
    '-frames:v',
    '1',
    '-q:v',
    '2',
    '-c:v',
    'mjpeg',
    '-f',
    'image2pipe',
    'pipe:1',
  ]);
  assert.ok(bytes.length > 1000);
  return `<figure><img src="data:image/jpeg;base64,${bytes.toString('base64')}" alt="${alt}"><figcaption>F${String(k).padStart(3, '0')}　${alt}</figcaption></figure>`;
}
const links = options
  .map(
    ([id, head, body], i) =>
      `<a class="take" href="${clips[i].url}">${codes[i]}<div><h2><b>${'ABCDEF'[i]}</b>${head}</h2><p>${body}</p><small>${id}　／　MP4</small></div></a>`,
  )
  .join('');
const pageOne = `
<section class="teacher">
 <header><strong>Miramenta</strong><span>渡すか、乗るか　／　進行役用　　01</span></header>
 <h1>7秒の手渡しを、どう見せるか</h1>
 <p class="lead">基準のAともう1本を選び、視線・手の動き・音のうち一つだけを変えて比べます。<br>PDFの枠かQRコードから映像を保存してください。各約1.4 MB。再生前に音量を下げます。</p>
 <div class="strip">${frame(60, '係員の視線')}${frame(96, '手元に切り替える')}${frame(120, 'ホームに切り替える')}</div>
 <p class="key">全案とも出力F096で手元、F120でホームへ。手元の素材番号と列車音の入りは、下の各案で比べます。</p>
 <div class="grid">${links}</div>
 <div class="timing">
 <h2>15分の進め方<span>最初は、この紙を観客に見せません。</span></h2>
 <p><b>0〜3分</b>狙いを一文で書きます。片面で印刷した2枚目を半分に切り、1人に1枚配ります。</p>
 <p><b>3〜7分</b>1本だけ上映します。最初の印象を各自で書き終えるまで解説を控えます。</p>
 <p><b>7〜11分</b>同じ画面・音量で別案を上映し、先に見た案の影響も聞きます。</p>
 <p><b>11〜15分</b>狙いを明かし、観客の言葉をもとに採用案と次に撮る1カットを決めます。</p>
 </div>
 <p class="note">24 fps、先頭はF000。音の番号は10 msの切り替えの中心です。Bでは背景の見え方も変わります。<br>複数の組で試すなら、上映順を入れ替えます。初見の反応と、別案を見た後の意見は分けてください。<br>字幕・コマ送りは、素材集の 08_Sequence/index.html で各枠の英数字に対応する案を選びます。</p>
 <footer><a href="${project}/releases/tag/${release}">github.com/Josh-Temple/Miramenta/releases/tag/${release}</a><span>撮影と編集の実習　／　上映編</span></footer>
</section>`;
const card = `
<article>
 <header><strong>Miramenta</strong><span>上映メモ　／　無記名</span></header>
 <p class="intro">名前は書かず、ほかの人と話す前に、自分の言葉で書いてください。空欄でも構いません。</p>
 <div class="seen">この映像を見るのは　□ 初めて　　□ 見たことがある　　□ わからない</div>
 <h2>1本目を見たあとに</h2>
 <p>何が起きたと思いましたか。</p><div class="line"></div>
 <p>どの瞬間が手掛かりになりましたか。覚えていることを一つ書いてください。</p><div class="line"></div>
 <h2>2本目を見たあとに</h2>
 <p>初めの印象はどうなりましたか。変わらなかった場合も、その理由を教えてください。</p><div class="line"></div>
 <div class="after">最後に進行役が記入　　1本目（　　　）　2本目（　　　）<span>感想の共有は任意です。</span></div>
</article>`;
const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>Miramenta　7秒の手渡しを、どう見せるか</title><style>${css}</style></head><body>${pageOne}<section class="cards">${card}<div class="cut"><span>ここで切り離す</span></div>${card}</section></body></html>`;
const browser = await launchBrowser();
const temp = mkdtempSync(join(tmpdir(), 'miramenta-screening-'));
try {
  const sheet = await browser.newPage({ locale: 'ja-JP', colorScheme: 'light' });
  await sheet.route('**/*', (r) => r.abort());
  await sheet.emulateMedia({ media: 'print' });
  await sheet.setContent(html);
  const gaps = await sheet.evaluate(async () => {
    await document.fonts.ready;
    for (const im of document.images) await im.decode();
    const m = (el) => el.getBoundingClientRect();
    const mm = (px) => Math.round(((px * 25.4) / 96) * 10) / 10;
    const teacher = mm(m(document.querySelector('footer')).top - m(document.querySelector('.note')).bottom);
    const cards = Array.from(document.querySelectorAll('article'), (c) =>
      mm(m(c).bottom - m(c.querySelector('.after')).bottom),
    );
    const takes = Array.from(document.querySelectorAll('.take'), (c) =>
      mm(m(c).bottom - m(c.querySelector('small')).bottom),
    );
    return { teacher, cards, takes };
  });
  console.log('Print clearances (mm)', gaps);
  assert.ok(gaps.teacher >= 2 && gaps.cards.every((v) => v >= 9) && gaps.takes.every((v) => v >= 1));
  const path = join(temp, 'screening.pdf');
  const bytes = await sheet.pdf({
    path,
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
    outline: true,
  });
  assert.ok(bytes.length < 3 * 1024 * 1024);
  console.log(execFileSync('python', [codeTool, path], { input, encoding: 'utf8' }).trim());
  writeFileSync(output, bytes);
} finally {
  await browser.close();
  rmSync(temp, { recursive: true, force: true });
}
