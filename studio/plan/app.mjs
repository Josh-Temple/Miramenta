import {
  defaults,
  harbour,
  examples,
  labels,
  limits,
  modes,
  rates,
  fmt,
  signed,
  rateName,
  serialize,
  parse,
  validate,
  frameId,
  plan,
  csv,
} from './model.mjs';
import { monitor, curve } from './figures.mjs';
import { sheet } from './print.mjs';
import { portable, annotation } from '../portable.mjs';
import { mountMeter } from './measure-view.mjs';

const $ = (id) => document.getElementById(id);
const image = $('screen');
const txt = (id, t) => {
  $(id).textContent = t;
};
const create = (tag, v) => Object.assign(document.createElement(tag), { textContent: v });
const active = (b, on) => b.setAttribute('aria-pressed', String(on));
function button(parent, name, handler) {
  const b = create('button', name);
  b.type = 'button';
  b.onclick = handler;
  $(parent).append(b);
  return b;
}
const offline = document.documentElement.dataset.edition === 'offline';
// Snapshot the pristine form before creating controls. Export only numbers
// into the inert JSON slot, never the live DOM, URLs or a user's annotations.
const transfer = portable(offline);
const clean = document.documentElement.cloneNode(true);
for (const el of clean.querySelectorAll('[data-net]')) el.remove();
clean.dataset.edition = 'offline';
clean.querySelector('#brand').removeAttribute('href');
const system = matchMedia('(prefers-color-scheme:dark)').matches;
function theme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  active($('theme'), dark);
}
let dark = system;
try {
  if (!offline) dark = { dark: true, light: false }[localStorage.getItem('miramenta-theme')] ?? dark;
} catch {}
theme(dark);
$('theme').onclick = () => theme(document.documentElement.dataset.theme !== 'dark');
const groups = [
  ['01　位置と幅', ['near', 'far', 'mark', 'travel']],
  ['02　レンズ', ['start', 'wide', 'tele']],
  ['03　撮像面と出力', ['sw', 'sh', 'px', 'py']],
  ['04　移動と時間', ['count', 'rate', 'ease', 'tol']],
];
const fields = {};
for (const [i, [title, keys]] of groups.entries()) {
  const group = create('fieldset', '');
  group.append(create('legend', title));
  if (i === 1) group.className = 'lenses';
  for (const key of keys) {
    const l = create('label', labels[key]);
    const choices =
      key === 'rate'
        ? rates.map((_, j) => rateName(j) + ' fps')
        : key === 'ease'
          ? ['等速', '緩急あり']
          : null;
    const input = create(choices ? 'select' : 'input', '');
    input.id = 'value-' + key;
    if (choices) choices.forEach((c, j) => input.add(new Option(c, String(j))));
    else {
      const [min, max, dec] = limits[key];
      l.append(
        create(
          'small',
          i === 0
            ? 'm'
            : i === 1 || key === 'sw' || key === 'sh'
              ? 'mm'
              : i === 2
                ? 'px'
                : key === 'tol'
                  ? '%'
                  : '',
        ),
      );
      Object.assign(input, {
        type: 'number',
        min: String(min),
        max: String(max),
        step: String(10 ** -dec),
        inputMode: dec ? 'decimal' : 'numeric',
      });
      if (key === 'travel') input.inputMode = 'text';
      input.required = true;
    }
    input.oninput = update;
    fields[key] = input;
    l.append(input);
    group.append(l);
  }
  $('inputs').append(group);
}
let model,
  mode = 0,
  k = 0,
  error = false,
  anim,
  playing = false,
  origin,
  lines = true;
const meter = mountMeter({
  frame: () => k,
  restore: ({ settings, mode, k }) => selectCase(settings, mode, k),
  download,
  jump: (at) => {
    seek(at);
    focusMonitor();
  },
});
const settings = () =>
  Object.fromEntries(Object.entries(fields).map(([key, v]) => [key, v.value.trim() ? Number(v.value) : NaN]));
const selectCase = (s, m = 0, at = 0) => {
  for (const [key, v] of Object.entries(s)) fields[key].value = v;
  mode = m;
  k = at;
  update();
};
const harbourKeys = Object.keys(harbour);
let selectedTake;
const presets = examples.map(([name, extra], i) =>
  button('examples', name, () => {
    const at = selectedTake && harbourKeys[i] ? k : 0;
    selectCase({ ...defaults, ...extra }, 0, at);
  }),
);
const switches = modes.map((m, i) =>
  button('modes', m, () => {
    mode = i;
    redraw();
  }),
);
const cards = modes.map((_, i) =>
  button('cards', '', () => {
    mode = i;
    k = model.settings.count - 1;
    redraw();
    focusMonitor();
  }),
);
const stats = ['焦点距離', '前景幅', '背景高', '水平画角'].map((label) => {
  const pair = create('div', ''),
    v = create('dd', '');
  pair.append(create('dt', label), v);
  $('stats').append(pair);
  return v;
});
function focusMonitor() {
  if (error) return;
  $('viewer').focus({ preventScroll: true });
  $('viewer').scrollIntoView({ block: 'start' });
}
$('viewer').tabIndex = -1;
document.querySelector('.skip').onclick = $('toSetup').onclick = (ev) => {
  ev.preventDefault();
  $('setup').focus({ preventScroll: true });
  $('setup').scrollIntoView({ block: 'start' });
};
$('backToView').onclick = focusMonitor;
$('reset').onclick = () => selectCase({ ...defaults });
const view = () => model.views[mode];
const index = () => view().frames[k];
function update() {
  pause();
  const s = settings(),
    invalid = validate(s);
  clearExport();
  txt('status', '');
  for (const field of Object.values(fields)) {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }
  error = Boolean(invalid);
  for (const id of ['report', 'backToView', 'gate']) $(id).hidden = error;
  $('viewer').inert = error;
  $('viewer').classList.toggle('unavailable', error);
  $('setup').classList.toggle('error', error);
  selectedTake = null;
  for (const [i, b] of presets.entries()) {
    const ex = { ...defaults, ...examples[i][1] };
    const match = Object.keys(ex).every((key) => s[key] === ex[key]);
    active(b, match);
    if (match && harbourKeys[i]) selectedTake = harbourKeys[i];
  }
  txt('invalid', invalid?.[1] ?? '');
  if (invalid) {
    transfer.show(null);
    meter.enter(null, mode);
    const f = fields[invalid[0]];
    if (f.closest('fieldset').nextElementSibling !== $('invalid')) f.closest('fieldset').after($('invalid'));
    f.setAttribute('aria-invalid', 'true');
    f.setAttribute('aria-describedby', 'invalid');
    $('paper').replaceChildren();
    return;
  }
  model = plan(s);
  k = Math.min(k, s.count - 1);
  $('position').max = s.count - 1;
  const { width, height, initial, views } = model;
  image.parentElement.style.setProperty(
    '--preview-ratio',
    String(Math.max(1.3, Math.min(16 / 9, s.px / s.py))),
  );
  image.parentElement.style.setProperty(
    '--mobile-ratio',
    String(Math.max(0.85, Math.min(16 / 9, s.px / s.py))),
  );
  const crop = (1 - (width * height) / (s.sw * s.sh)) * 100;
  txt(
    'gate',
    '有効寸法 ' +
      fmt(width, 4) +
      ' × ' +
      fmt(height, 4) +
      ' mm。' +
      (crop < 0.00001 ? '撮像面全体を使用。' : '中央を使用し、面積の' + fmt(crop, 1) + '%を除外。'),
  );
  txt('startWidth', '始点の前景幅　' + fmt(initial, 1) + ' px');
  for (const [i, card] of cards.entries()) {
    const r = views[i].end;
    card.innerHTML =
      '<span class="thumb" aria-hidden="true">' + monitor(model, i, r.k, 'end' + i, false) + '</span>';
    card.append(create('b', modes[i]));
    for (const [name, v] of [
      ['焦点距離', fmt(r.f, 3) + ' mm'],
      ['前景幅', fmt(r.pixels, 1) + ' px'],
      ['前景幅の倍率', fmt(100 * r.fg, 2) + '%'],
      ['背景高', fmt(100 * r.bg, 2) + '%'],
      ['背景 ÷ 前景', fmt(r.rel, 4)],
      ['レンズ範囲', r.limited ? '制約あり' : '範囲内'],
    ]) {
      const row = create('span', name);
      row.className = 'item';
      row.append(create('strong', v));
      card.append(row);
    }
  }
  redraw();
}
function redraw() {
  pause();
  meter.enter(model, mode);
  const v = view(),
    { end, limit, first, miss } = v;
  const s = model.settings;
  const fixed = mode === 1,
    zoom = mode === 2;
  const problem = end.limited;
  const actual = fmt(end.f, 3);
  const limitEdge = end.need < s.wide ? '広角端' : '望遠端';
  const target = zoom ? '移動だけの案と同じ前景幅' : '始点の前景幅';
  const exact = Math.abs(end.f - s.wide) < 1e-8 || Math.abs(end.f - s.tele) < 1e-8;
  const wind = s.travel < 0 ? '後退' : '前進';
  for (const [i, b] of switches.entries()) {
    active(b, i === mode);
    active(cards[i], i === mode);
  }
  $('curve').innerHTML = curve(model, mode);
  $('jumps').replaceChildren();
  const jumpList = new Map([[0, '始点']]);
  if (first !== null) jumpList.set(first, '制約');
  if (miss !== null) jumpList.set(miss, miss === first ? '制約・超過' : '超過');
  const last = s.count - 1;
  jumpList.set(last, jumpList.has(last) ? jumpList.get(last) + '・終点' : '終点');
  for (const [at, label] of jumpList) {
    const jump = button('jumps', label + ' ' + frameId(at), () => seek(at));
    jump.dataset.k = String(at);
  }
  const pixelClip = Math.max(model.initial, end.pixels) > s.px + 1e-6;
  const small = Math.min(model.initial, end.pixels) < 2;
  $('verdict').classList.toggle('alert', problem || pixelClip || small);
  let advice;
  if (!s.travel) {
    txt('decision', '移動量は0 m。始点と終点は同じです。');
    advice = '移動量に正の値を入れると前進、負の値を入れると後退します。';
  } else if (fixed) {
    txt('decision', actual + ' mmのまま、前景幅は' + signed(end.delta) + '%。');
    advice =
      'カメラだけを動かします。背景高は始点の' +
      fmt(end.bg * 100) +
      '%、前景に対する背景の倍率は' +
      fmt(end.rel, 4) +
      '倍です。';
  } else {
    const sentence = zoom ? '移動だけの案に合わせるには' : '幅を保つには';
    txt('decision', problem ? sentence + fmt(end.need, 4) + ' mmが必要です。' : target + 'を作れます。');
    advice = problem
      ? frameId(first) +
        'で' +
        limitEdge +
        'の制約が始まり、終点は' +
        actual +
        ' mm。目標幅に対して' +
        signed(end.error, 3) +
        '%。'
      : '終点は' + actual + ' mm。' + (exact ? 'ちょうどレンズの端です。試写で余裕を確認します。' : '');
    if (!zoom) advice += wind + 'できる距離の計算上の上限は約' + fmt(Math.abs(limit), 4) + ' mです。';
    else advice += '位置は始点のままで、遠近感は変わりません。';
    if (problem)
      advice += miss === null ? '指定した許容差には収まります。' : frameId(miss) + 'から許容差を超えます。';
  }
  if (pixelClip) advice += ' 前景の左右が枠からはみ出すコマがあります。表示は枠外を含む理論幅です。';
  if (small) advice += ' 前景が2 px未満になるため、実測には不向きです。';
  if (Math.min((s.near * 1000) / s.start, (end.near * 1000) / end.f) < 10)
    advice += ' 近接条件です。実効画角と最短撮影距離を実機で確認します。';
  txt('advice', advice);
  $('fixes').replaceChildren();
  if (problem) {
    const changed = { ...s, travel: v.safe };
    if (!validate(changed))
      button('fixes', (zoom ? '比較元を' : '移動量を') + fmt(v.safe, 3) + ' mにする', () =>
        selectCase(changed, mode, last),
      );
    const endpoint = end.need < s.wide ? 'wide' : 'tele';
    const ideal =
      endpoint === 'wide'
        ? Math.floor((end.need + 1e-10) * 1000) / 1000
        : Math.ceil((end.need - 1e-10) * 1000) / 1000;
    const alternative = { ...s, [endpoint]: ideal };
    if (!validate(alternative))
      button('fixes', limitEdge + fmt(ideal, 3) + ' mmのレンズを試す', () =>
        selectCase(alternative, mode, last),
      );
  }
  $('limits').replaceChildren();
  const label = first == null ? 'なし' : frameId(first);
  const out = fixed ? '対象外' : miss === null ? 'なし' : frameId(miss);
  for (const [title, value] of [
    ['レンズ範囲を外れる最初のコマ', label],
    ['目標幅の誤差が' + s.tol + '%を超える最初のコマ', out],
    ['最大移動速度', fmt(v.speed, 3) + ' m/s'],
    ['焦点距離の最大変化速度', fmt(v.rate, 3) + ' mm/s'],
    ['終点の撮影範囲（横 × 縦）', fmt(end.span, 4) + ' × ' + fmt((end.span * s.py) / s.px, 4) + ' m'],
    ['終点の画角（横 × 縦）', fmt(end.h, 2) + '° × ' + fmt(end.vert, 2) + '°'],
  ]) {
    const row = create('div', '');
    row.append(create('dt', title), create('dd', value));
    $('limits').append(row);
  }
  txt(
    'timing',
    s.count +
      'コマ、' +
      rateName(s.rate) +
      ' fps、再生' +
      fmt(model.duration, 4) +
      '秒。速度は1コマ間の差から求めた値です。レンズ操作の可否は実機で確認します。',
  );
  const origin = selectedTake && mode === 0 ? '港 ' + selectedTake + ' の条件。' : '';
  txt(
    'basis',
    origin +
      '白線の中心間隔が前景幅、灯台は背景高の目印です。' +
      (lines ? '破線は始点の位置です。' : '') +
      (zoom
        ? '移動だけの案と同じ前景幅を目標にズームします。'
        : fixed
          ? '焦点距離は開始値のままです。'
          : '前景幅を保つように焦点距離を変えます。'),
  );
  draw();
}
function clearExport() {
  if ($('feedback').textContent) txt('feedback', '');
  $('fallback').hidden = true;
  $('fallback').value = '';
}
function draw() {
  clearExport();
  const { settings: s } = model,
    r = index();
  image.innerHTML = monitor(model, mode, k, 'now', lines);
  if (!offline) $('goStudio').href = '/studio/#CN-021' + (selectedTake ? '-' + selectedTake + '.' + k : '');
  txt('frame', frameId(k));
  txt('lens', fmt(r.f, 3) + ' mm');
  txt('clip', r.pixels > s.px + 0.0001 ? '枠外あり' : r.limited ? 'レンズの端' : '');
  $('clip').hidden = !$('clip').textContent;
  $('position').value = k;
  $('position').setAttribute('aria-valuetext', frameId(k) + '、' + fmt(r.t, 3) + '秒');
  txt('time', r.t.toFixed(2) + ' s');
  txt('length', frameId(s.count - 1));
  $('minus').disabled = !k && !playing;
  $('plus').disabled = k === s.count - 1 && !playing;
  for (const b of $('jumps').children) b.classList.toggle('on', Number(b.dataset.k) === k);
  const values = [fmt(r.f, 3) + ' mm', fmt(r.pixels, 1) + ' px', fmt(r.bg * 100) + '%', fmt(r.h) + '°'];
  values.forEach((v, i) => {
    stats[i].textContent = v;
  });
  if (!playing) {
    transfer.show(coordinates());
    txt(
      'sharedFields',
      [
        modes[mode],
        frameId(k),
        s.count + 'コマ',
        rateName(s.rate) + ' fps',
        s.ease ? '緩急あり' : '等速',
        '前景 ' + s.near + ' m',
        '背景 ' + s.far + ' m',
        '目印幅 ' + s.mark + ' m',
        '移動 ' + signed(s.travel, 3) + ' m',
        '開始 ' + s.start + ' mm',
        'レンズ ' + s.wide + '〜' + s.tele + ' mm',
        '撮像面 ' + s.sw + ' × ' + s.sh + ' mm',
        s.px + ' × ' + s.py + ' px',
        '許容差 ±' + s.tol + '%',
      ].join('　／　'),
    );
  }
  const pos = 70 + (506 * k) / (s.count - 1);
  for (const a of ['x1', 'x2']) $('playhead').setAttribute(a, String(pos));
}
function pause() {
  playing = false;
  cancelAnimationFrame(anim);
  txt('play', '再生');
}
function seek(at) {
  pause();
  k = Math.max(0, Math.min(model.settings.count - 1, at));
  draw();
}
function tick(now) {
  if (!playing || error) return;
  const at = Math.max(0, Math.floor(((now - origin) * model.fps) / 1000));
  if (at >= model.settings.count) {
    seek(model.settings.count - 1);
    return;
  }
  if (k !== at) {
    k = at;
    draw();
  }
  anim = requestAnimationFrame(tick);
}
$('play').onclick = () => {
  if (playing) {
    seek(k);
    return;
  }
  if (k === model.settings.count - 1) k = 0;
  playing = true;
  txt('play', '停止');
  draw();
  origin = performance.now() - (k * 1000) / model.fps;
  anim = requestAnimationFrame(tick);
};
$('minus').onclick = () => seek(k - 1);
$('plus').onclick = () => seek(k + 1);
$('position').oninput = () => seek(Number($('position').value));
$('guides').onclick = () => {
  lines = !lines;
  active($('guides'), lines);
  redraw();
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) seek(k);
});
function download(name, type, content) {
  const a = create('a', '');
  const url = URL.createObjectURL(new Blob([content], { type }));
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
$('csv').onclick = () => {
  seek(k);
  download(
    'Miramenta-' + ['hold', 'move', 'zoom'][mode] + '.csv',
    'text/csv;charset=utf-8',
    csv(model, mode),
  );
  txt('feedback', modes[mode] + 'の' + model.settings.count + 'コマをCSVに書き出しました。');
};
function coordinates() {
  return serialize(model.settings, mode, k);
}
$('offline').onclick = () => {
  seek(k);
  clean.querySelector('#preset').textContent = JSON.stringify(coordinates());
  const source = '<!doctype html>\n' + clean.outerHTML.replace(/^[ \t]+$/gm, '');
  download('Miramenta-Camera.html', 'text/html;charset=utf-8', source);
  transfer.exported(coordinates());
  txt('feedback', 'この条件で開くHTMLの保存を開始しました。図と計算はオフラインで使えます。');
};
if (!offline)
  $('share').onclick = async () => {
    seek(k);
    const from = new URL(location.pathname, location.origin);
    from.hash = coordinates();
    try {
      history.replaceState(history.state, '', from.href);
    } catch {}
    try {
      await navigator.clipboard.writeText(from.href);
      if (error || from.hash !== '#' + coordinates()) return;
      txt('feedback', 'この条件とコマのURLをコピーしました。');
    } catch {
      if (error || from.hash !== '#' + coordinates()) return;
      $('fallback').hidden = false;
      $('fallback').value = from.href;
      $('fallback').select();
      txt('feedback', 'この欄から共有URLをコピーしてください。');
    }
  };
function prepare() {
  if (error) {
    $('paper').textContent = '入力値を確認してから印刷してください。';
    return;
  }
  seek(k);
  $('paper').innerHTML = sheet(model, mode, k, $('decision').textContent);
  txt('printName', annotation('name') || '_______________________');
  if (meter.printLine()) txt('sampleLine', meter.printLine());
  txt('printNote', annotation('note') || '');
}
window.addEventListener('beforeprint', prepare);
window.addEventListener('afterprint', () => $('paper').replaceChildren());
$('print').onclick = () => {
  prepare();
  window.print();
};
function load() {
  const code = location.hash.slice(1) || JSON.parse($('preset').textContent);
  const saved = parse(code);
  if (saved) selectCase(saved.settings, saved.mode, saved.k);
  else {
    selectCase({ ...defaults });
    if (code) txt('status', '保存された条件を読めないため、港の例を表示しています。');
  }
}
window.addEventListener('hashchange', load);
load();
