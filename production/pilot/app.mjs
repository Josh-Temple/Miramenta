import { groups, roster, states, score, summary, trialCsv, restoreTrials } from './trials.mjs';
import { planFrom, compare, form, report, resume, planCode } from './measure.mjs';
import { shots, labels, useShot, encode, evaluate } from '../../studio/pan/model.mjs';
const $ = (id) => document.getElementById(id);
const text = (id, value) => ($(id).textContent = value);
const press = (id, yes) => $(id).setAttribute('aria-pressed', String(yes));
function switchPanel(camera) {
  press('camera', camera);
  press('try', !camera);
  $('readings').hidden = !camera;
  $('trial').hidden = camera;
}
$('camera').onclick = () => switchPanel(true);
$('try').onclick = () => switchPanel(false);
function save(filename, content) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' }));
  a.download = 'Miramenta-' + filename + '.csv';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
let revision = 0;
function file(id, handler) {
  const item = $(id);
  item.onchange = async () => {
    const f = item.files[0];
    item.value = '';
    if (!f) return;
    const key = ++revision;
    const target = id === 'loadTrials' ? 'trialMsg' : 'warning';
    try {
      if (f.size > 2000000) throw Error('ファイルが大きすぎます。CSVを選んでください。');
      const data = await f.text();
      if (key !== revision) return;
      text(target, '');
      handler(data);
    } catch (e) {
      text(target, e.message);
      $(target).scrollIntoView({ block: 'center' });
    }
  };
}
const format = (n) => (n == null ? '—' : n.toFixed(2));
const frame = (k) => 'F' + String(k).padStart(3, '0');
const delta = (n) => (n == null ? '—' : (n > 0 ? '+' : '') + format(n));
const shot = (i) => {
  const { s, mode } = useShot(i);
  return evaluate(s, mode);
};
const pan = '../Miramenta-Pan.html#';
const add = (el, tag, content) => {
  const child = document.createElement(tag);
  child.textContent = content;
  el.append(child);
  return child;
};
let model,
  result,
  current,
  dirty = false;
function invalidate() {
  ++revision;
  result = null;
  $('answer').hidden = true;
  text('warning', '');
}
for (const id of ['values', 'edge'])
  $(id).oninput = () => {
    invalidate();
    dirty = true;
  };
shots.forEach(({ name }, i) => $('shot').add(new Option(name, i)));
const custom = new Option('読み込んだ設計', 'file');
custom.disabled = true;
$('shot').add(custom);
function spec(m, selected) {
  invalidate();
  model = m;
  current = String(selected);
  $('shot').value = current;
  const { s, o, mode } = m;
  $('spec').replaceChildren();
  add($('spec'), 'b', s.count + 'コマ　／　' + Number(o.fps.toFixed(3)) + ' fps　／　' + labels[mode]);
  add(
    $('spec'),
    'p',
    'パン ' +
      s.turn +
      '°　目印は始点から' +
      (o.mark < 0 ? '左' : '右') +
      s.beacon +
      '°。狙いは左から' +
      s.aim +
      '%（' +
      format((s.width * s.aim) / 100) +
      ' px）、左右各' +
      s.tolerance +
      ' px。',
  );
  add(
    $('spec'),
    'p',
    s.lens +
      ' mm・有効幅' +
      s.gate +
      ' mm・出力幅' +
      s.width +
      ' px。シャッター角' +
      s.shutter +
      '°、上下差' +
      s.scan +
      ' ms。',
  );
  $('reference').href = pan + planCode(m);
}
function replace() {
  if ($('values').value.trim() && !confirm('現在の測定欄を置き換えます。必要な値を保存しましたか。'))
    return false;
  $('values').value = '';
  dirty = false;
  return true;
}
spec(shot(0), 0);
$('shot').onchange = () => {
  const i = +$('shot').value;
  if (replace()) spec(shot(i), i);
  else $('shot').value = current;
};
file('plan', (data) => {
  const m = planFrom(data);
  if (replace()) spec(m, 'file');
});
$('template').onclick = () => save('Pan-Blank', form(model.s.count));
file('raw', (data) => {
  if (data.length > 160000) throw Error('測定表は16万文字までです。');
  if (!replace()) return;
  invalidate();
  dirty = true;
  $('values').value = data.replace(/^\uFEFF/, '');
  text('warning', '測定表を読み込みました。コマ番号と角度の基準を確認して照合します。');
});
file('resume', (data) => {
  const { m, source, result } = resume(data);
  if (!replace()) return;
  spec(m, 'file');
  $('edge').value = result.edge;
  $('values').value = source;
  render(result);
});
const verdicts = { '': '—', out: '枠外', inside: '範囲内', outside: '範囲外', uncertain: '境界' };
function render(r) {
  result = r;
  const stats = $('results');
  stats.replaceChildren();
  add(
    stats,
    'b',
    '横位置 ' +
      r.read +
      ' / ' +
      r.rows.length +
      'コマ　枠外 ' +
      r.out +
      '　未測定 ' +
      (r.rows.length - r.read - r.out),
  );
  add(
    stats,
    'p',
    '読取幅 ±' + r.edge + ' px　／　範囲内 ' + r.inside + '　境界 ' + r.uncertain + '　範囲外 ' + r.outside,
  );
  for (const [key, label, unit] of [
    ['plan', '設計位置との差', ' px'],
    ['angles', '予定角との差', '°'],
    ['corrected', '実測角での予測との差', ' px'],
  ]) {
    const s = r[key];
    add(
      stats,
      'p',
      label +
        '　' +
        (s
          ? s.n +
            'コマ　平均絶対差 ' +
            format(s.mean) +
            unit +
            '　差が最大のコマ ' +
            frame(s.k) +
            '（' +
            delta(s.delta) +
            unit +
            '）'
          : '比較できるコマなし'),
    );
  }
  text(
    'qualification',
    r.corrected
      ? '実測角で計算し直したコマでも、時刻の同期、歪曲補正、画角の校正、露光中の動きが差に含まれます。'
      : '横位置と独立に測った角度が同じコマでそろい、予測が枠内に来るまで、動きの再現性と投影の誤差を分けられません。',
  );
  $('lines').replaceChildren();
  for (const v of r.observations) {
    const tr = document.createElement('tr');
    add(tr, 'th', frame(v.k)).scope = 'row';
    for (const t of [
      format(v.x),
      delta(v.target),
      verdicts[v.result],
      format(v.plan),
      delta(v.planDelta),
      format(v.angle),
      delta(v.angleDelta),
      format(v.actualX),
      delta(v.knownDelta),
    ])
      add(tr, 'td', t);
    $('lines').append(tr);
  }
  $('answer').hidden = false;
  $('resultHead').focus();
}
$('check').onclick = () => {
  invalidate();
  try {
    render(compare(model, $('values').value, $('edge').value));
  } catch (e) {
    text('warning', e.message);
    $('warning').scrollIntoView({ block: 'center' });
  }
};
$('report').onclick = () => {
  if (result) {
    save('Pan-Readings', report(result));
    dirty = false;
  }
};
$('paper').onclick = () => window.print();

let changed = false;
const fields = [];
for (const g of groups) {
  const card = document.createElement('article');
  $('cards').append(card);
  add(card, 'h3', g.label + '　／　' + g.limit + '秒');
  add(card, 'p', g.brief);
  const start = add(card, 'a', '提示する初期画面を開く ↗');
  const { s, mode } = useShot(2);
  start.href = pan + encode(s, mode, g.code === 'N' ? 8 : 7, 1);
  start.target = '_blank';
  start.rel = 'noopener';
  const guide = add(card, 'details', '');
  add(guide, 'summary', '観察者用の基準');
  const list = add(guide, 'ol', '');
  g.rubric.forEach((v) => add(list, 'li', v));
}
function collect() {
  return fields.map(({ consent, state, time, answers }) => ({
    consent: consent.checked,
    state: state.value,
    time: time.value,
    answers: answers.map((a) => a.value),
  }));
}
function refresh() {
  const rows = collect();
  for (const [i, f] of fields.entries()) {
    f.state.disabled = !f.consent.checked;
    const complete = f.consent.checked && f.state.value === 'complete';
    for (const input of [f.time, ...f.answers]) input.disabled = !complete;
    f.grade.textContent = score(roster[i], rows[i]);
  }
  $('totals').replaceChildren();
  for (const g of groups) add($('totals'), 'p', summary(g, rows).text);
}
function fill(f, row) {
  f.consent.checked = !!row?.consent;
  f.state.value = row?.state || 'blank';
  f.time.value = row?.time || '';
  f.answers.forEach((a, i) => (a.value = row?.answers[i] || ''));
}
for (const g of groups) {
  add($('participants'), 'h3', g.label + '　／　' + g.limit + '秒');
  for (const person of roster.filter((p) => p.code === g.code)) {
    const section = add($('participants'), 'fieldset', '');
    add(section, 'legend', person.id);
    function input(name, values) {
      const label = add(section, 'label', name);
      const node = add(label, values ? 'select' : 'input', '');
      node.autocomplete = 'off';
      node.setAttribute('aria-label', person.id + ' ' + name);
      if (values) for (const [key, val] of values) node.add(new Option(val, key));
      return node;
    }
    const consent = input('同意確認');
    consent.type = 'checkbox';
    const state = input('進行', Object.entries(states));
    const time = input('秒数');
    time.type = 'number';
    time.min = '0.01';
    time.max = '999';
    time.step = '0.01';
    time.inputMode = 'decimal';
    const answers = person.marks.map((name) =>
      input(name, [
        ['', '—'],
        ['1', '○'],
        ['0', '×'],
      ]),
    );
    const grade = add(section, 'strong', '');
    const f = { consent, state, time, answers, grade };
    fields.push(f);
    section.oninput = (e) => {
      changed = true;
      if (e.target === consent && !consent.checked) fill(f);
      if (e.target === state && state.value !== 'complete') {
        time.value = '';
        answers.forEach((a) => (a.value = ''));
      }
      text('trialMsg', '未保存の変更があります。');
      refresh();
    };
  }
}
refresh();
$('saveTrials').onclick = () => {
  try {
    const data = trialCsv(collect());
    save('Pan-Trials', data);
    changed = false;
    text('trialMsg', '保存先を確認してください。未記録の枠は空欄で、同意確認のチェックは含みません。');
  } catch (e) {
    text('trialMsg', e.message);
  }
};
file('loadTrials', (data) => {
  const rows = restoreTrials(data);
  if (!confirm('同意を得た記録であることを確認済みですか。現在の10枠を読み込んだ記録に置き換えます。'))
    return;
  fields.forEach((f, i) => fill(f, rows[i]));
  refresh();
  changed = false;
  text('trialMsg', '記録を読み込み、判定を再計算しました。');
});
window.addEventListener('beforeunload', (e) => {
  if (changed || dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});
