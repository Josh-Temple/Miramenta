import { rates, rateName, tc, fmt, signed, frameId as F } from '../plan/model.mjs';
import { labels, shots, limits, useShot, evaluate, validate, encode, decode, csv } from './model.mjs';
import { makeView } from './render.mjs';
import { portable, annotation } from '../portable.mjs';
import {
  table,
  chart,
  cursor,
  shortText,
  bandText,
  instruction,
  pos,
  sheet,
  alternative,
  hits,
  difference,
} from './report.mjs';

const $ = (id) => document.getElementById(id);
const text = (id, value) => ($(id).textContent = value);
const node = (tag, content) => Object.assign(document.createElement(tag), { textContent: content });
const pressed = (control, yes) => control.setAttribute('aria-pressed', String(yes));
function button(id, name, action) {
  const b = node('button', name);
  b.type = 'button';
  b.onclick = action;
  $(id).append(b);
  return b;
}
// Capture the blank template before any inputs, zooms, pictures or messages
// exist. A download only ever fills the JSON slot with a validated number list.
const offline = document.documentElement.dataset.edition === 'offline';
const clean = document.documentElement.cloneNode(true);
clean.dataset.edition = 'offline';
for (const el of clean.querySelectorAll('[data-net]')) el.remove();
clean.querySelector('#brand').removeAttribute('href');
function theme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  pressed($('theme'), dark);
}
let dark = matchMedia('(prefers-color-scheme: dark)').matches;
try {
  if (!offline) dark = { dark: true, light: false }[localStorage.getItem('miramenta-theme')] ?? dark;
} catch {}
theme(dark);
$('theme').onclick = () => theme(document.documentElement.dataset.theme !== 'dark');
for (const id of ['skip', 'toSetup', 'backToView']) {
  $(id).onclick = (e) => {
    e.preventDefault();
    const target = $(id === 'backToView' ? 'viewer' : 'setup');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  };
}

let s,
  k,
  mode,
  view,
  models,
  error,
  guide = true,
  playing = false,
  origin,
  anim;
const active = () => models[mode];
const draw = makeView($('port'));
const transfer = portable(offline);
const photos = [0, 1].map(() => {
  const b = button('pair', '', () => go(Number(b.dataset.frame)));
  const still = node('span', ''),
    canvas = document.createElement('canvas'),
    dot = node('i', ''),
    caption = node('span', '');
  canvas.setAttribute('aria-hidden', 'true');
  still.className = 'pair-frame';
  caption.className = 'pair-caption';
  still.append(canvas, dot);
  b.append(still, caption);
  return { b, still, canvas, dot, caption };
});
function align(m) {
  const { target: t } = m;
  photos.forEach(({ b, still, canvas, dot, caption }, i) => {
    const row = t.pair[i];
    b.dataset.frame = row.k;
    still.style.setProperty('--guide', m.s.aim + '%');
    draw(m, row.k, 0, true, canvas);
    dot.hidden = row.x === null;
    if (row.x !== null) dot.style.left = (row.x / m.s.width) * 100 + '%';
    caption.textContent =
      F(row.k) + '　' + (row.x === null ? '枠外' : pos(row, m.s) + '　' + difference(row));
  });
  text('toleranceResult', '左右各' + m.s.tolerance + ' px以内　' + hits(m));
  text('altText', alternative(m));
  $('extend').hidden = !t.option;
  if (t.option) text('extend', t.option.count + 'コマに延ばして試す');
}
$('toPair').onclick = () => {
  pause();
  paint();
  $('alignment').focus({ preventScroll: true });
  $('alignment').scrollIntoView({ block: 'start' });
};
$('extend').onclick = () => {
  const option = active().target.option;
  if (!option || error) return;
  apply({ s: { ...s, count: option.count }, k: option.k, mode, view });
  go(option.k);
};
for (const [id, v] of [
  ['quarter', 90],
  ['half', 180],
]) {
  $(id).onclick = () => {
    view = 1;
    change('shutter', v);
  };
}
const inputs = {};
function input(key, parent) {
  const [min, max, p, label] = limits[key];
  const box = node('label', label);
  const select = key === 'rate';
  const el = document.createElement(select ? 'select' : 'input');
  el.id = 'in-' + key;
  if (select) rates.forEach((_, i) => el.add(new Option(rateName(i), String(i))));
  else Object.assign(el, { type: 'number', min, max, step: 10 ** -p, required: true });
  inputs[key] = el;
  box.append(el);
  parent.append(box);
  el.addEventListener(select ? 'change' : 'input', () => {
    pause();
    const d = read();
    if (check(d)) refresh(d);
  });
}
for (const [caption, keys] of [
  ['動きと合図', ['turn', 'count', 'beacon', 'aim']],
  ['画角と時間', ['lens', 'gate', 'width', 'rate']],
  ['露光と走査', ['shutter', 'scan']],
]) {
  const group = document.createElement('fieldset');
  group.append(node('legend', caption));
  for (const key of keys) input(key, group);
  $('inputs').append(group);
}
input('tolerance', $('toleranceInput'));
input('stepLimit', $('stepInput'));
input('streak', $('flowInput'));
function read() {
  return Object.fromEntries(
    Object.entries(inputs).map(([key, el]) => [key, key === 'rate' ? Number(el.value) : el.valueAsNumber]),
  );
}
const tags = shots.map(({ name }, i) => button('examples', name, () => apply(useShot(i))));
const shutters = [45, 90, 180, 360].map((a) => button('shutters', a + '°', () => change('shutter', a)));
const simultaneous = button('shutters', '同時露光', () => change('scan', 0));
$('reset').onclick = () => apply(useShot(1));
function change(key, value) {
  inputs[key].value = value;
  inputs[key].dispatchEvent(new Event('input'));
}
function clearFeedback() {
  text('feedback', '');
  if (!offline) {
    $('fallback').hidden = true;
    $('fallback').value = '';
  }
}
function check(d) {
  error = validate(d);
  clearFeedback();
  for (const [key, el] of Object.entries(inputs)) {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
    if (error?.[0] === key) el.setAttribute('aria-invalid', 'true');
  }
  const id =
    error?.[0] === 'tolerance'
      ? 'targetError'
      : error?.[0] === 'stepLimit'
        ? 'stepError'
        : error?.[0] === 'streak'
          ? 'flowError'
          : 'invalid';
  for (const name of ['invalid', 'flowError', 'stepError', 'targetError'])
    text(name, name === id && error ? error[1] : '');
  $('viewer').classList.toggle('unavailable', !!error);
  $('report').classList.toggle('unavailable', !!error);
  for (const id of ['print', 'csv', 'offline', 'share']) if ($(id)) $(id).disabled = !!error;
  if (error) {
    inputs[error[0]].setAttribute('aria-describedby', id);
    transfer.show(null);
    text('sharedFields', '入力を確認してください。');
    text('gate', '');
    $('bandActions').replaceChildren();
    $('apply').hidden = true;
    text('flowResult', '');
    text('stepResult', '');
  }
  return !error;
}
function apply(a) {
  pause();
  ({ s, k, mode, view } = a);
  for (const key in inputs) inputs[key].value = s[key];
  text('status', '');
  if (check(s)) refresh(s);
}
function refresh(d) {
  text('status', '');
  s = d;
  k = Math.min(k, s.count - 1);
  models = [evaluate(s, 0), evaluate(s, 1)];
  const m = active(),
    o = m.o;
  text(
    'gate',
    '水平画角 ' +
      fmt(o.half * 2) +
      '°　／　露光 ' +
      fmt((o.exposure * 1000) / o.fps, 3) +
      ' ms（約 1/' +
      fmt(o.fps / o.exposure, 2) +
      ' 秒）　／　1コマ ' +
      fmt(1000 / o.fps, 3) +
      ' ms',
  );
  tags.forEach((b, i) => {
    const preset = useShot(i).s;
    pressed(
      b,
      Object.keys(preset).every((key) => preset[key] === s[key]),
    );
  });
  shutters.forEach((b, i) => pressed(b, s.shutter === [45, 90, 180, 360][i]));
  pressed(simultaneous, s.scan === 0);
  pressed($('quarter'), s.shutter === 90);
  pressed($('half'), s.shutter === 180);
  align(m);
  pressed($('ease'), mode === 1);
  pressed($('linear'), mode === 0);
  $('graph').innerHTML = chart(models, k);
  $('summary').innerHTML = table(models, mode);
  text(
    'peak',
    labels[mode] +
      'で最大' +
      fmt(Math.abs(m.step.next)) +
      ' px。' +
      (mode === 0
        ? '最初から最後まで同じ角度ずつ進みます。'
        : F(m.step.k) + 'から次のコマへの移動が最大です。') +
      ' 縦線は選択中のコマです。',
  );
  text('stepResult', shortText(m));
  text('flowResult', bandText(m));
  $('apply').hidden = !m.needed || m.needed === s.count;
  if (m.needed) text('apply', m.needed + 'コマの案を試す');
  $('bandActions').replaceChildren();
  if (m.bands.length) {
    const [a, b] = m.bands[0];
    button('bandActions', '先頭 ' + F(a), () => go(a));
    if (b !== a) button('bandActions', '末尾 ' + F(b), () => go(b));
  } else button('bandActions', '最も流れる ' + F(m.flow.k), () => go(m.flow.k));
  $('jumps').replaceChildren();
  for (const [label, r] of [
    ['灯台が入る', m.first],
    [
      m.target.exact ? '線に一致' : '通過後',
      m.target.time === null ? null : m.rows[Math.ceil(m.target.time)],
    ],
    ['最大移動', m.step],
    ['終点', m.rows[s.count - 1]],
  ]) {
    if (!r) continue;
    const b = button('jumps', label + ' ' + F(r.k), () => seek(r.k));
    b.dataset.jump = r.k;
  }
  const [head, tip] = instruction(m);
  text('task', '灯台の中心と合図　／　中央行の露光中点');
  text('finding', head);
  text('advice', tip);
  $('position').max = s.count - 1;
  text('duration', fmt(s.count / o.fps, 3) + ' 秒');
  $('guideline').style.left = s.aim + '%';
  paint();
}
function go(at) {
  seek(at);
  $('viewer').focus({ preventScroll: true });
  $('viewer').scrollIntoView({ block: 'start' });
}
$('apply').onclick = () => {
  if (error || !active().needed) return;
  const count = active().needed;
  const at = Math.round((k * (count - 1)) / (s.count - 1));
  apply({ s: { ...s, count }, k: at, mode, view });
  go(at);
};
function paint() {
  if (error) return;
  const m = active(),
    r = m.rows[k];
  draw(m, k, view, playing);
  text('frame', F(k));
  text('angle', signed(r.a, 2) + '°');
  text('code', tc(k, s.rate));
  $('position').value = k;
  $('position').setAttribute('aria-valuetext', F(k) + '　' + fmt(k / m.o.fps, 3) + '秒');
  $('minus').disabled = k === 0;
  $('plus').disabled = k === s.count - 1;
  pressed($('show'), !!view);
  $('guideline').hidden = !guide;
  text('blurNow', '流れ ' + fmt(r.blur, 1) + ' px');
  text('renderLabel', view ? '露光の近似' : '瞬間図');
  $('port').setAttribute(
    'aria-label',
    F(k) +
      '　港の模式図。' +
      (s.turn > 0 ? '右' : '左') +
      'へパン。灯台の中心は' +
      (r.x === null ? '枠外' : '左端から' + pos(r, s)) +
      '。' +
      $('renderLabel').textContent +
      '。',
  );
  const values = [
    ['灯台の中心', pos(r, s)],
    ['次のコマへ', r.next === null ? '終点' : signed(r.next) + ' px'],
    ['露光中の流れ', fmt(r.blur) + ' px'],
    ['下端 − 上端', signed(r.skew) + ' px'],
  ];
  $('stats').innerHTML = values.map(([a, b]) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>').join('');
  const edge = Math.max(Math.abs(r.next ?? 0), r.blur, Math.abs(r.skew)) > s.width / 2;
  text(
    'sight',
    '灯台は左端からの位置。ほかの3値は、このコマで画面中央にある縦線の予測です。右向きが正。' +
      (edge ? '画面外への投影を含む場合があります。' : '') +
      (!view ? ' 数値には露光と走査の設定を含みます。' : ''),
  );
  for (const b of $('jumps').children) b.classList.toggle('on', Number(b.dataset.jump) === k);
  for (const field of ['x1', 'x2']) $('rail').setAttribute(field, cursor(s, k));
  text('railLabel', F(k));
  if (!playing) {
    transfer.show(coords());
    text(
      'sharedFields',
      [
        labels[mode],
        view ? '露光の近似' : '瞬間図',
        F(k),
        s.count + 'コマ',
        rateName(s.rate) + ' fps',
        'パン ' + signed(s.turn) + '°',
        '方位差 ' + s.beacon + '°',
        '目標 ' + s.aim + '% ±' + s.tolerance + ' px',
        'レンズ ' + s.lens + ' mm',
        '撮像幅 ' + s.gate + ' mm',
        '横 ' + s.width + ' px',
        'シャッター ' + s.shutter + '°',
        '上下差 ' + signed(s.scan, 3) + ' ms',
        '移動上限 ' + s.stepLimit + ' px',
        '流れの下限 ' + s.streak + ' px',
      ].join('　／　'),
    );
  }
}
function pause() {
  playing = false;
  cancelAnimationFrame(anim);
  text('play', '再生');
}
function seek(at) {
  pause();
  clearFeedback();
  k = Math.min(Math.max(0, at), s.count - 1);
  paint();
}
function tick(now) {
  if (!playing || error) return;
  const next = Math.floor((Math.max(0, now - origin) * active().o.fps) / 1000);
  if (next >= s.count) {
    seek(s.count - 1);
    return;
  }
  if (next !== k) {
    k = next;
    paint();
  }
  anim = requestAnimationFrame(tick);
}
$('play').onclick = () => {
  if (playing) return seek(k);
  clearFeedback();
  if (k === s.count - 1) k = 0;
  playing = true;
  text('play', '停止');
  paint();
  origin = performance.now() - (k * 1000) / active().o.fps;
  anim = requestAnimationFrame(tick);
};
$('position').oninput = () => seek(Number($('position').value));
$('minus').onclick = () => seek(k - 1);
$('plus').onclick = () => seek(k + 1);
$('show').onclick = () => {
  view = 1 - view;
  seek(k);
};
$('guide').onclick = () => {
  guide = !guide;
  pressed($('guide'), guide);
  $('guideline').hidden = !guide;
};
for (const [i, id] of ['linear', 'ease'].entries()) $(id).onclick = () => apply({ s, mode: i, view, k });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) seek(k);
});

function coords() {
  return encode(s, mode, k, view);
}
function download(name, type, source) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([source], { type }));
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
$('csv').onclick = () => {
  seek(k);
  download('Miramenta-Pan-' + (mode ? 'ease' : 'linear') + '.csv', 'text/csv;charset=utf-8', csv(active()));
  text('feedback', labels[mode] + 'の' + s.count + 'コマを書き出しました。最後のコマの移動量は空欄です。');
};
$('offline').onclick = () => {
  seek(k);
  clean.querySelector('#preset').textContent = JSON.stringify(coords());
  download(
    'Miramenta-Pan.html',
    'text/html;charset=utf-8',
    '<!doctype html>\n' + clean.outerHTML.replace(/^[ \t]+$/gm, ''),
  );
  text(
    'feedback',
    'この設定とコマから始まるHTMLの保存を開始しました。オフラインでも計算、印刷、CSVの保存ができます。',
  );
  transfer.exported(coords());
};
if (!offline)
  $('share').onclick = async () => {
    seek(k);
    const url = new URL(location.pathname, location.origin);
    url.hash = coords();
    try {
      history.replaceState(history.state, '', url.href);
    } catch {}
    try {
      await navigator.clipboard.writeText(url.href);
      if (!error && url.hash === '#' + coords())
        text('feedback', 'この撮影条件とコマのURLをコピーしました。');
    } catch {
      if (error || url.hash !== '#' + coords()) return;
      $('fallback').hidden = false;
      $('fallback').value = url.href;
      $('fallback').select();
      text('feedback', 'この欄から共有URLをコピーしてください。');
    }
  };
function prepare() {
  if (error) {
    text('paper', '入力値を確認してから印刷してください。');
    return;
  }
  pause();
  const order = view ? [0, 1] : [1, 0],
    images = [];
  for (const i of order) {
    draw(active(), k, i);
    images[i] = $('port').toDataURL('image/png');
  }
  $('paper').innerHTML = sheet(models, mode, k, images);
  text('printName', annotation('name') || 'パンの撮影案');
  text('printMemo', annotation('note'));
}
window.addEventListener('beforeprint', prepare);
window.addEventListener('afterprint', () => $('paper').replaceChildren());
$('print').onclick = () => window.print();

function load() {
  const raw = location.hash.slice(1) || JSON.parse($('preset').textContent);
  const i = raw === 'left' ? 3 : raw ? shots.findIndex((shot) => shot.id === raw) : -1;
  const restored = i >= 0 ? useShot(i) : raw ? decode(raw) : useShot(1);
  apply(restored || useShot(1));
  if (
    restored?.s.turn === 20.85 &&
    restored.s.beacon === 20.85 &&
    [35, 50].includes(s.lens) &&
    s.count === 96 &&
    s.scan === 0 &&
    s.shutter === 180 &&
    s.rate === 1 &&
    s.gate === 36 &&
    s.width === 1920
  )
    text(
      'status',
      '映画教室と同じ水平パンの例。角度は小数第2位まで。横1,920 px、シャッター角180°、上下差0 msは実習の仮設定です。',
    );
  if (!restored) text('status', '共有用の設定が読み取れませんでした。「中盤の速さ」の例を表示しています。');
}
window.addEventListener('hashchange', load);
load();
