// Deterministic, silent course reel. Render the same two 24 fps tracks as the web
// reader, without relying on screen recording speed or on external media services.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { launchBrowser } from './reader-browser.mjs';
import { withPlates } from './render-plates.mjs';

const out = process.argv[2] ?? 'Miramenta-Film.mp4';
assert.ok(out.endsWith('.mp4'));
const codecs = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' });
assert.match(codecs, /\blibx264\b/, 'ffmpeg needs the libx264 video encoder');
const data = (name) => JSON.parse(readFileSync('data/' + name + '.json', 'utf8'));
const units = data('lessons').filter((l) => ['camera', 'viewpoint', 'editing'].includes(l.id));
const byId = new Map(data('entries').map((e) => [e.id, e]));
const fps = 24;
const segments = [];
let frameCount = 0;
function add(title, seconds, info) {
  const frames = seconds * fps;
  segments.push({ title, start: frameCount, frames, ...info });
  frameCount += frames;
}
const cover = byId.get('CN-033').study.inserts[0];
add('映画教室　カメラワークから編集まで', 6, {
  image: cover.image,
  heading: 'カメラワークから編集まで',
  info: 'A と B を見比べて、問いに合う画を選びます。',
  tag: '映画教室　／　24 の技法',
});
for (const [i, l] of units.entries()) {
  const tag = '第 ' + (i + 1) + ' 章　／　' + l.titleJa;
  add(tag, 5, {
    image: byId.get(l.coverId).study.image,
    heading: l.titleJa,
    info: [
      '位置、向き、画角。何が変わったかを探します。',
      '二人の目と封筒の動きを追ってみましょう。',
      '見る順番と、画面に残す長さを比べます。',
    ][i],
    tag: '映画教室　／　第 ' + (i + 1) + ' 章',
  });
  for (const id of l.ids) {
    const entry = byId.get(id);
    assert.equal(entry.motion.fps, fps);
    assert.ok(entry.motion.durationSeconds <= 4);
    add(id + ' ' + entry.titleJa, 14, { entry, tag });
  }
}
add('次の一枚へ', 6, {
  image: byId.get('CN-033').study.inserts[2].image,
  heading: '同じ場面を、二つの撮り方で。',
  info: '一つだけ条件を変え、変わったことを言葉にしよう。',
  tag: '映画教室　／　実践',
});

// This function runs on a blank local Chromium page. No remote resources.
function prepareScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const pen = canvas.getContext('2d', { alpha: false });
  const ink = '#182524',
    accent = '#b7381a',
    paper = '#f8f6f0',
    gray = '#485c59';
  const serif = '"Noto Serif CJK JP",serif';
  const sans = '"Noto Sans CJK JP",sans-serif';
  const mono = '"Liberation Mono",monospace';
  function box(x, y, w, h, c) {
    pen.fillStyle = c;
    pen.fillRect(x, y, w, h);
  }
  function text(s, x, y, size, c = ink, font = sans, bold = false, align = 'left', max = 1840 - x) {
    pen.textAlign = align;
    pen.fillStyle = c;
    pen.font = (bold ? 'bold ' : '') + size + 'px ' + font;
    while (pen.measureText(s).width > max && size > 24)
      pen.font = (bold ? 'bold ' : '') + --size + 'px ' + font;
    if (pen.measureText(s).width > max + 1) throw Error('Text does not fit: ' + s);
    pen.fillText(s, x, y);
  }
  function lines(s) {
    const chars = Array.from(s);
    if (chars.length <= 37) return [s];
    const n = chars.length;
    const find = (pattern) =>
      chars
        .map((c, i) => i + 1)
        .filter((i) => pattern.test(chars[i - 1]) && i <= 40 && n - i <= 40)
        .sort((a, b) => Math.abs(a - n / 2) - Math.abs(b - n / 2))[0];
    const i = find(/[。？]/) ?? find(/[、はがとで]/) ?? Math.floor(n / 2);
    return [chars.slice(0, i).join(''), chars.slice(i).join('')];
  }
  async function image(url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  }
  window.titleFrame = async ({ heading, info, tag, photo }) => {
    const img = await image(photo);
    box(0, 0, 1920, 1080, ink);
    pen.drawImage(img, 0, -125, 1920, 1080);
    box(0, 714, 1920, 366, ink);
    box(85, 778, 72, 5, '#f68059');
    text(tag, 181, 790, 32, '#f9b093', sans, true);
    text(heading, 83, 914, 79, paper, serif, true);
    text(info, 88, 1012, 39, paper);
    text('Miramenta', 1830, 793, 50, paper, 'Georgia,serif', true, 'right', 350);
    text('AI 生成作例', 1830, 1009, 26, '#e7e0d0', sans, false, 'right', 300);
    return canvas.toDataURL().split(',')[1];
  };
  window.lessonFrame = async ({ entry, tag, frame, views }) => {
    const { check, motion } = entry;
    const solved = frame === 'answer';
    const running = typeof frame === 'number';
    const pics = await Promise.all(
      views.map((src) => image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src))),
    );
    box(0, 0, 1920, 1080, paper);
    text('Miramenta', 80, 76, 54, ink, 'Georgia,serif', true);
    text(tag, 391, 73, 30, gray, sans, true);
    text(entry.id, 1840, 76, 40, accent, mono, true, 'right', 180);
    box(80, 106, 1760, 2, '#9daba5');
    text(entry.titleJa, 80, 193, 62, ink, serif, true, 'left', 1090);
    text(entry.titleEn, 1840, 189, 36, gray, 'Georgia,serif', false, 'right', 640);
    for (const [i, img] of pics.entries()) {
      const x = i ? 980 : 80;
      pen.drawImage(img, x, 237, 860, 484);
      const letter = i ? 'B' : 'A';
      const right = solved && letter === check.target;
      box(x, 748, 62, 56, right ? accent : ink);
      text(letter, x + 31, 789, 39, paper, mono, true, 'center', 60);
      text(i ? motion.labelB : motion.labelA, x + 86, 790, 38, right ? accent : ink, sans, true, 'left', 765);
    }
    box(80, 839, 1760, 4, '#c8cdc7');
    if (running) box(80, 839, (1760 * (frame + 1)) / (motion.durationSeconds * 24), 4, accent);
    text(
      solved ? '解答　' + check.target : running ? '再生中' : '問い',
      80,
      936,
      40,
      accent,
      sans,
      true,
      'left',
      205,
    );
    text(
      solved
        ? '解説'
        : running
          ? String(frame + 1).padStart(2, '0') + ' / ' + motion.durationSeconds * 24 + ' f'
          : '静止図',
      80,
      995,
      28,
      gray,
      running ? mono : sans,
      false,
      'left',
      200,
    );
    const captions = lines(solved ? check.reasonJa : check.questionJa);
    captions.forEach((line, i) =>
      text(line, 302, captions.length === 1 ? 968 : 939 + i * 70, 42, ink, sans, false, 'left', 1535),
    );
    return canvas.toDataURL().split(',')[1];
  };
}

const temp = mkdtempSync(join(tmpdir(), 'miramenta-movie-'));
const ffmeta = join(temp, 'chapters.txt');
writeFileSync(
  ffmeta,
  ';FFMETADATA1\ntitle=Miramenta 映画教室　カメラワークから編集まで\n' +
    segments
      .map(
        (s) =>
          '[CHAPTER]\nTIMEBASE=1/24\nSTART=' +
          s.start +
          '\nEND=' +
          (s.start + s.frames) +
          '\ntitle=' +
          s.title +
          '\n',
      )
      .join(''),
);
const browser = await launchBrowser();
let encoder;
try {
  const page = await browser.newPage();
  await page.evaluate(prepareScreen);
  encoder = spawn(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-f',
      'image2pipe',
      '-framerate',
      '24',
      '-c:v',
      'png',
      '-i',
      'pipe:0',
      '-i',
      ffmeta,
      '-map_metadata',
      '1',
      '-map_chapters',
      '1',
      '-an',
      '-vcodec',
      'libx264',
      '-threads',
      '3',
      '-preset',
      'fast',
      '-crf',
      '18',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      out,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const done = once(encoder, 'close');
  async function write(data, repeat = 1) {
    const bytes = Buffer.from(data, 'base64');
    for (let n = 0; n < repeat; n++) if (!encoder.stdin.write(bytes)) await once(encoder.stdin, 'drain');
  }
  await withPlates(async ({ SchematicPlate }) => {
    for (const segment of segments) {
      const { entry, tag, frames } = segment;
      console.log(segment.start / fps, segment.title);
      if (!entry) {
        const photo = 'data:image/webp;base64,' + readFileSync('public' + segment.image).toString('base64');
        await write(await page.evaluate((args) => window.titleFrame(args), { ...segment, photo }), frames);
        continue;
      }
      const screen = async (frame) => {
        const views = ['before', 'after'].map((mode) =>
          renderToStaticMarkup(
            createElement(SchematicPlate, {
              diagramKey: entry.diagramKey,
              mode,
              frame: typeof frame === 'number' ? frame : undefined,
            }),
          ).replace('width="100%" height="100%"', 'width="860" height="484"'),
        );
        return page.evaluate((args) => window.lessonFrame(args), { frame, views, entry, tag });
      };
      await write(await screen('still'), 3 * fps);
      const total = entry.motion.durationSeconds * fps;
      for (let n = 0; n < total; n++) await write(await screen(n), n === total - 1 ? 1 + 4 * fps - total : 1);
      await write(await screen('answer'), 7 * fps);
    }
  });
  encoder.stdin.end();
  const [code] = await done;
  assert.equal(code, 0, 'Video encoding failed');
  console.log('[miramenta:film]', frameCount, 'frames ·', frameCount / fps, 'seconds ·', out);
} finally {
  encoder?.kill();
  await browser.close();
  rmSync(temp, { recursive: true, force: true });
}
