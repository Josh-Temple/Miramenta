// Four standalone reference sheets, drawn with the same optics and actual
// cuts as the exercises. Regeneration requires the existing web media.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { launchBrowser } from '../../scripts/reader-browser.mjs';
import { withPlates } from '../../scripts/render-plates.mjs';
import { panPage } from '../../scripts/camera-page.mjs';
import { useShot, encode, evaluate } from '../../studio/pan/model.mjs';
import edits from '../../studio/sequence/edits.json' with { type: 'json' };

const base = fileURLToPath(new URL('../../', import.meta.url));
const output = resolve(process.argv[2] || base + 'public/studio/Miramenta-Workshop.pdf');
// Vite resolves the same rack-focus plate used in the reader from the repository root.
process.chdir(base);
const style = readFileSync(new URL('workshop.css', import.meta.url), 'utf8');
const frame = (k) => 'F' + String(k).padStart(3, '0');
const first = edits.find((e) => e.slug === 'CN-011-C2D24S');
const handover = first.cuts[4],
  platform = first.cuts[5];
assert.deepEqual([handover.first, handover.dest, platform.dest], [24, 96, 120]);
const sounds = [...new Set(edits.map((e) => e.cue))].sort((a, b) => a - b);
assert.deepEqual(sounds, [60, 120, 132]);
function still(k, code = 'C2D24S') {
  const data = execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-threads',
    '2',
    '-i',
    base + 'public/studio/media/CN-011-' + code + '.mp4',
    '-vf',
    'select=eq(n\\,' + k + '),scale=800:-2:in_color_matrix=bt709:out_color_matrix=bt601',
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
  assert.ok(data.length > 1000);
  return 'data:image/jpeg;base64,' + data.toString('base64');
}
function figure(src, label, caption, mark = '') {
  return (
    '<figure><div class="still"><img alt="' +
    label +
    '" src="' +
    src +
    '">' +
    mark +
    '</div><figcaption><b>' +
    label +
    '</b>' +
    caption +
    '</figcaption></figure>'
  );
}
function panel(n, kicker, title, topic, content, where, question) {
  return (
    '<section><header><strong>Miramenta</strong><span>撮影と編集の実習　／　0' +
    n +
    '</span></header><div class="intro"><small>' +
    topic +
    '</small><b>' +
    kicker +
    '</b></div><h1>' +
    title +
    '</h1>' +
    content +
    '<div class="write"><b>試すこと</b>　' +
    question +
    '</div><div class="entry"><b>開き方</b>　' +
    where +
    '</div>' +
    '<footer>0.4.0　／　24 fps・コマ番号は0から開始　　模式図と教材用のCGを使用<span>0' +
    n +
    '　／　04</span></footer></section>'
  );
}
function table(head, rows) {
  const cells = (row, th) =>
    '<tr>' +
    row
      .map((v, i) => {
        const tag = !i || th ? 'th' : 'td';
        return '<' + tag + '>' + v + '</' + tag + '>';
      })
      .join('') +
    '</tr>';
  return (
    '<table><thead>' +
    cells(head, true) +
    '</thead><tbody>' +
    rows.map((r) => cells(r, false)).join('') +
    '</tbody></table>'
  );
}
async function pan(page) {
  const { s, mode } = useShot(2);
  assert.deepEqual(
    [s.turn, s.beacon, s.lens, s.gate, s.width, s.rate, s.tolerance, s.scan, mode],
    [84, 42, 35, 36, 1920, 1, 10, 16, 1],
  );
  const regular = evaluate(s, mode).rows;
  assert.equal(regular.filter((r) => r.within).length, 0);
  assert.ok(regular[7].dx > 0 && regular[8].dx < 0);
  assert.ok(Math.abs(evaluate({ ...s, count: 17 }, mode).rows[8].dx) < 1e-6);
  assert.equal(regular[8].next.toFixed(1), '-270.3');
  assert.equal(regular[8].next, evaluate({ ...s, shutter: 90 }, mode).rows[8].next);
  const host = 'http://127.0.0.1';
  const html = await panPage(host);
  await page.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(host + '/workshop/')
      ? r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
      : r.abort(),
  );
  const view = async (k, count = 16, shutter = 180, expose = 0) => {
    const setup = { ...s, count, shutter };
    await page.goto(
      host + '/workshop/' + [k, count, shutter, expose].join('-') + '#' + encode(setup, mode, k, expose),
    );
    assert.equal(await page.locator('#frame').innerText(), frame(k));
    const src = await page.locator('#port').evaluate((c) => c.toDataURL('image/jpeg', 0.93));
    const data = evaluate(setup, mode).rows[k];
    const x = (100 * data.x) / s.width;
    if (expose)
      return figure(
        src,
        shutter + '°　／　1/' + (24 * 360) / shutter + '秒',
        '中央の流れ ' + data.blur.toFixed(1) + ' px',
      );
    const diff =
      Math.abs(data.dx) < 0.01
        ? '中央'
        : (data.dx > 0 ? '右 ' : '左 ') + Math.abs(data.dx).toFixed(1) + ' px';
    return figure(
      src,
      frame(k) + '　／　' + count + 'コマ',
      '左から ' + x.toFixed(2) + '%　' + diff,
      '<i class="center"></i><i class="point" style="left:' + x + '%"></i>',
    );
  };
  const samples = (await view(7)) + (await view(8)) + (await view(8, 17));
  const motion = (await view(8, 16, 180, 1)) + (await view(8, 16, 90, 1));
  await page.unroute('**/*');
  return panel(
    1,
    '水平パンとシャッター',
    '灯台を中央に置いて切れるのは、何コマ目か',
    'CN-032',
    '<p class="lead">右へ84°振り、始点から42°先の灯台を狙う。焦点距離35 mm、有効幅36 mm、横1,920 px。上下の読出し差16 ms。緩急を付けて16コマと17コマを比べる。</p>' +
      '<div class="row">' +
      samples +
      '</div><p class="note">白い破線は画面中央。黄点は中央行の露光中点における灯台の横位置。図は瞬間の投影。</p>' +
      '<div class="answer"><strong>16コマでは、F007とF008の間に中央を通る。</strong>中央から左右各10 px以内で切るなら、どちらも範囲外。この対称な配置では17コマに延ばすとF008が中央に来る。尺は約41.7 ms増える。</div>' +
      '<h2>同じF008で、シャッター角だけを変える</h2><div class="row">' +
      motion +
      '</div>' +
      '<p>この2枚は16コマ案の露光を近似したもの。画面中央に来る仮の縦線を基準にすると、次のコマまでの移動はどちらも左へ270.3 px。90°では露光時間が半分になり、絞りと照明を固定すると光量も半分になる。</p>',
    'パン実習「速いパンでつなぐ」。配布版は Miramenta-Pan.html。',
    '中央で切る案と、流れの中でつなぐ案。どちらを選び、何を撮り直すか。',
  );
}
async function focus() {
  return withPlates(async (_, vite) => {
    const { rackPlan } = await vite.ssrLoadModule('/src/components/field/rehearsal.ts');
    const { RackFocus } = await vite.ssrLoadModule('/src/components/plates/cinema.tsx');
    const plan = (start) => rackPlan(50, 28, 95, 240, start, 24, 72, 30);
    const a = plan(48),
      b = plan(a.match);
    assert.deepEqual([a.first, a.end, a.match, b.first, b.end], [69, 72, 51, 72, 75]);
    const draw = (k) => {
      const r = a.rows[k];
      const svg = renderToStaticMarkup(
        createElement(
          'svg',
          { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 320 180', width: 960, height: 540 },
          createElement(RackFocus, {
            id: 'p' + k,
            focus: r.weight,
            depth: { near: Math.min(5, r.cup / 85), far: Math.min(5, r.eye / 85) },
          }),
        ),
      );
      return figure(
        'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
        frame(k) + '　／　' + (r.distance / 1000).toFixed(3) + ' m',
        '顔のぼけ ' + r.eye.toFixed(1) + ' µm',
      );
    };
    return panel(
      2,
      'ラックフォーカス',
      '顔が見え始めるのは、送りを止める前か',
      'CN-003',
      '<p class="lead">カップまで95 cm、相手の顔まで240 cm。50 mm、f/2.8で三脚を固定する。台詞はF072から。ピントを1秒で送り、顔を見せるタイミングを選ぶ。</p>' +
        '<div class="row">' +
        [48, 60, 69].map(draw).join('') +
        '</div>' +
        '<p class="note">A案の模式図。表示距離は合焦距離、ぼけは像面上の直径。絵では違いを強調している。</p>' +
        '<div class="answer"><strong>A案では、台詞より3コマ早く許容範囲に入る。</strong>顔のぼけの直径が30 µm以下になることを仮の目安にする。台詞の時点で相手に気づいてほしいなら、始動を3コマ遅らせたB案も撮る。</div>' +
        '<h2>止める合図と、見せる合図を分ける</h2>' +
        table(
          ['撮り方', '始動', '顔が許容内', '送り停止', '台詞の頭'],
          [
            ['A　台詞で止める', 'F048', 'F069', 'F072', 'F072'],
            ['B　台詞で許容内へ', 'F051', 'F072', 'F075', 'F072'],
          ],
        ) +
        '<p>距離の逆数を滑らかに変えた計算例。実際にはレンズのリングとモーターの動きをリハーサルで合わせる。顔の表情が読めたコマは、納品時の大きさで再生して記録する。</p>' +
        '<h2>ピントを送ると画角も変わったか</h2><p>同じ奥行きに置いた2点の間隔を、送りの前と後で測る。間隔が560 pxから580 pxなら変化は約+3.57%。各端の読取幅が±8 pxなら、増えたとは断定できない。中点のずれ、手ぶれ補正、切り抜きも確かめる。</p>',
      '現場ノートの「フォーカス送り」。試写の静止画は端末内で比較できる。',
      '何コマ目で表情に気づいたか。計算と試写の差が出た理由を一つ残す。',
    );
  });
}

function hand() {
  return panel(
    3,
    '視線軸と動きつなぎ',
    'どの手に、封筒が渡ったか',
    'CN-004　／　CN-011',
    '<p class="lead">窓口で係員から乗客へ封筒を渡す。受け取る手を観客が迷わず追えるか、二人の向きと手元に切り替えるタイミングを一つずつ変えてみる。</p>' +
      '<div class="row">' +
      figure(still(36), '乗客　F036', '右を見る') +
      figure(still(60), '係員 C2　F060', '左を見る') +
      figure(still(60, 'C3D24S'), '係員 C3　F060', '右を見る') +
      '</div>' +
      '<p>C2とC3を入れ替え、引きの画を見る前に相手の位置を指で示してもらう。</p>' +
      '<h2>引きの最後から、次の1コマへ</h2>' +
      '<div class="row match">' +
      figure(still(95), '出力 F095　／　引き V', '素材 F023　係員の手に注目') +
      figure(still(96), '出力 F096　／　手元 D', '素材 F024　乗客の指に注目') +
      '</div>' +
      '<p class="note">出力F096を固定し、手元の開始を次の3案から選ぶ。</p>' +
      '<div class="row">' +
      [22, 24, 26]
        .map((start, i) =>
          figure(
            still(96, 'C2D' + start + 'S'),
            '素材 D　' + frame(start),
            ['2コマ重ねる', '時間をつなぐ', '2コマ飛ばす'][i],
          ),
        )
        .join('') +
      '</div>' +
      '<p>手の大きさや画面内の位置が急に変わる。時間をつないでも動作が止まって見えたら、前後2コマ（約83 ms）の案を等速で見直す。</p>',
    '短編で「AをBへ写す」を選び、手元だけを変える。',
    '手の向き、指先の速さ、封筒の位置。どの手掛かりで案を選んだか。',
  );
}
function sound() {
  const names = ['待合室', '乗客', '係員', '引き', '手元', 'ホーム'];
  const blocks = first.cuts
    .map((c, i) => '<span style="flex:' + c.length + '">' + names[i] + '<br>' + frame(c.dest) + '</span>')
    .join('');
  const bars = sounds
    .map(
      (k, i) =>
        '<div class="time"><b>' +
        ['先行 J', '同時', '後残し L'][i] +
        '</b><div class="bar"><span class="clock" style="flex:' +
        k +
        '">時計</span><span class="train" style="flex:' +
        (168 - k) +
        '">列車</span><i style="left:' +
        (100 * 120) / 168 +
        '%"></i></div><em>' +
        frame(k) +
        '</em></div>',
    )
    .join('');
  return panel(
    4,
    'JカットとLカット',
    '列車の音を、いつ聞かせるか',
    'CN-015',
    '<p class="lead">手渡しに出発の気配を重ねる。映像は同じ168コマのまま、時計から列車に切り替わる音だけを動かす。ホームに切り替わるのは出力F120。</p>' +
      '<div class="row">' +
      figure(still(63), 'F063　係員', '先行案だけ列車音') +
      figure(still(108), 'F108　手元', '同時・後残し案は時計') +
      figure(still(126), 'F126　ホーム', '後残し案だけ時計') +
      '</div>' +
      '<h2>6カット、7秒の上映</h2>' +
      '<div class="track">' +
      blocks +
      '</div>' +
      bars +
      '<p class="note">赤い線はホームの最初の画。右端の番号は10 msの音の切り替えの中心。音は48 kHz、1コマあたり2,000サンプル。</p>' +
      table(
        ['音の入り', '画の切点から', '上映後の問い'],
        [
          ['J　F060', '2.5秒前', '窓口で何が起きそうだと思ったか。'],
          ['同時　F120', '同じ時点', 'どの瞬間に場所が変わったと感じたか。'],
          ['L　F132', '0.5秒後', '時計はどこで鳴っているように聞こえたか。'],
        ],
      ) +
      '<div class="answer"><strong>最初の上映は、こちらの意図を伝えずに。</strong>「何が起きたと思いましたか」「何が手掛かりでしたか」と聞く。最初の言葉を残し、そのあとで上の問いを使う。別案を見たあとの意見は分けて記す。</div>',
    '素材集の 08_Sequence/index.html。「説明を隠して上映」で一案を見せる。',
    '採用した列車音の入りと、判断を変えた観客の言葉を記録する。',
  );
}

const browser = await launchBrowser();
try {
  const p = await browser.newPage({ locale: 'ja-JP', colorScheme: 'light' });
  const errors = [];
  p.on('pageerror', (err) => errors.push(err.message));
  const bodies = [await pan(p), await focus(), hand(), sound()];
  assert.deepEqual(errors, []);
  const sheet = await browser.newPage({ locale: 'ja-JP' });
  await sheet.route('**/*', (route) => route.abort());
  await sheet.emulateMedia({ media: 'print' });
  const html =
    '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>Miramenta　撮影と編集の実習</title><style>' +
    style +
    '</style></head><body>' +
    bodies.join('') +
    '</body></html>';
  await sheet.setContent(html);
  const gaps = await sheet.evaluate(async () => {
    await document.fonts.ready;
    for (const im of document.images) await im.decode();
    return Array.from(document.querySelectorAll('section'), (el) => {
      const pos = (name) => el.querySelector(name).getBoundingClientRect();
      return Math.round((((pos('.entry').top - pos('.write').bottom) * 25.4) / 96) * 10) / 10;
    });
  });
  assert.ok(gaps.length === 4 && gaps.every((mm) => mm >= 2), 'Print gaps (mm) ' + gaps);
  const pdf = await sheet.pdf({
    path: output,
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
  });
  assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 4);
  assert.ok(pdf.length <= 5 * 1024 * 1024, 'Workshop exceeds the media delivery limit');
  console.log('PASS · 4 workshop sheets, lower clearances (mm)', gaps);
} finally {
  await browser.close();
}
