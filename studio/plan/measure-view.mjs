import { frameId, fmt, signed, serialize, modes } from './model.mjs';
import {
  matchingStudy,
  readMarks,
  compare,
  measurementCSV,
  rawCSV,
  sessionFile,
  readSession,
} from './measure.mjs';

const archive = __MEASURED_WIDTHS__;
const $ = (id) => document.getElementById(id);
const txt = (id, text) => {
  $(id).textContent = text;
};
const at = (k) => (k == null ? 'なし' : frameId(k));
const px = (x) => fmt(x, 3) + ' px';
const pct = (v) => signed(v, 3) + '%';
function graph(r, s) {
  const axis = Math.max(0.05, Math.ceil(Math.abs(r.worst.diff) * 100) / 100);
  const x = (k) => 65 + (522 * k) / (s.count - 1);
  const y = (v) => 65 - (48 * v) / axis;
  const name =
    '測定幅と計算幅の差。最大の絶対差は ' + frameId(r.worst.k) + ' の ' + px(Math.abs(r.worst.diff)) + '。';
  const marks = r.records.map((p) => {
    const v = x(p.k).toFixed(3),
      h = y(p.diff).toFixed(3);
    const col = p.k === r.worst.k ? 'var(--accent)' : 'var(--pine)';
    return (
      '<path stroke="' +
      col +
      '" stroke-width="1.4" d="M' +
      v +
      ' 65V' +
      h +
      '"/>' +
      '<circle cx="' +
      v +
      '" cy="' +
      h +
      '" r="' +
      (p.k === r.worst.k ? 4.2 : 2.3) +
      '" fill="' +
      col +
      '"/>'
    );
  });
  const extent = axis >= 1e4 ? axis.toFixed(0) : fmt(axis, 2);
  return (
    '<svg viewBox="0 0 610 151" role="img" aria-label="' +
    name +
    '">' +
    '<g font-size="14" font-family="var(--mono)" fill="var(--soft)"><text x="3" y="9">px</text>' +
    '<text x="55" text-anchor="end" y="23">+' +
    extent +
    '</text><text x="55" text-anchor="end" y="70">0</text>' +
    '<text x="55" text-anchor="end" y="117">−' +
    extent +
    '</text>' +
    '<text x="65" y="143">F000</text><text x="587" y="143" text-anchor="end">' +
    frameId(s.count - 1) +
    '</text></g>' +
    '<path stroke="var(--line)" fill="none" d="M65 17H587M65 65H587M65 113H587"/>' +
    marks.join('') +
    '</svg>'
  );
}
export function mountMeter({ jump, download, frame, restore }) {
  let model,
    mode,
    key,
    take = null,
    input,
    result,
    pending,
    revision = 0;
  function dismiss() {
    pending = null;
    $('resume').hidden = true;
    txt('resumeSummary', '');
  }
  function reset() {
    revision++;
    dismiss();
    input = result = null;
    $('measured').hidden = true;
    $('observed').removeAttribute('aria-invalid');
    $('edge').removeAttribute('aria-invalid');
    txt('measureError', '');
    txt('measureStatus', '');
    $('measureActions').replaceChildren();
    $('residuals').replaceChildren();
  }
  function enter(next, which) {
    const code = next && serialize(next.settings, which, 0);
    if (code === key) return;
    const stale = Boolean(input || $('observed').value);
    reset();
    key = code;
    model = next;
    mode = which;
    if (!model) return;
    take = matchingStudy(model.settings, mode);
    $('measureExample').hidden = !take;
    if (take) txt('measureExample', '港 ' + take + ' の測定例を試す');
    const s = model.settings;
    txt(
      'pairHint',
      'この案は ' + s.px + ' × ' + s.py + ' px。始点 0 と終点 ' + (s.count - 1) + ' を含めます。',
    );
    $('observed').placeholder =
      '0,' + fmt(model.initial, 2) + '\n' + (s.count - 1) + ',' + fmt(model.views[mode].end.pixels, 2);
    if (stale)
      txt(
        'measureStatus',
        '撮影条件か案が変わりました。測った条件と一致するか確かめて、もう一度照合してください。',
      );
  }
  function action(label, f) {
    const button = document.createElement('button');
    button.textContent = label;
    button.type = 'button';
    button.onclick = f;
    $('measureActions').append(button);
  }
  function show() {
    if (!input || !model) return;
    txt('measureError', '');
    $('edge').removeAttribute('aria-invalid');
    $('measureActions').replaceChildren();
    try {
      const edge = $('edge').valueAsNumber;
      result = compare(model, mode, input, edge);
    } catch (e) {
      $('measured').hidden = true;
      result = null;
      txt('measureStatus', '');
      if (e.message.startsWith('各端')) {
        $('readings').open = true;
        $('edge').setAttribute('aria-invalid', 'true');
      }
      txt('measureError', e.message);
      return;
    }
    const { worst, end, records, first, a, full, edge, take: source } = result;
    const n = model.settings.count;
    const description = source ? '教材のCG映像　港 ' + source : '入力した測定値';
    const count = full
      ? '全' + n + 'コマを照合しました。'
      : n + 'コマのうち' + records.length + 'コマを照合しました。未入力のコマは判定していません。';
    txt('measureStatus', description + '　／　' + count);
    txt('observedTitle', px(a) + ' → ' + px(end.b) + '　／　始点から ' + pct(100 * (end.b / a - 1)));
    txt(
      'observedDiff',
      '計算幅との差が最も大きいのは ' +
        frameId(worst.k) +
        '。測定 ' +
        px(worst.b) +
        '、計算 ' +
        px(worst.predicted) +
        '、差 ' +
        signed(worst.diff, 4) +
        ' px です。',
    );
    $('residuals').innerHTML = graph(result, model.settings);
    const bounds =
      '終点の目標は ' +
      px(end.target) +
      '。誤差 ' +
      pct(end.error) +
      '、各端が ±' +
      edge +
      ' px ずれると ' +
      pct(end.lo) +
      ' 〜 ' +
      pct(end.hi) +
      ' です。';
    txt(
      'observedTol',
      bounds + (mode === 1 ? 'この案は許容差の判定対象外です。' : '終点の判定は「' + end.state + '」。'),
    );
    txt(
      'observedBasis',
      mode === 1
        ? '移動だけの案は、ズームだけの案が狙う前景幅の基準です。'
        : '許容差 ±' +
            model.settings.tol +
            '%。読み取り方で判定が変わる「境界」の最初は ' +
            at(first.unsure) +
            '、読み取りを変えても「範囲外」の最初は ' +
            at(first.out) +
            '。いずれも測定したコマでの判定です。',
    );
    action('最大差 ' + frameId(worst.k) + ' へ', () => jump(worst.k));
    if (first.out !== null && first.out !== worst.k)
      action('範囲外 ' + frameId(first.out) + ' へ', () => jump(first.out));
    action('設定と測定値を保存（再開用JSON）', () =>
      download('Miramenta-Session.json', 'application/json', sessionFile(model, mode, frame(), result)),
    );
    action('測定値だけを保存（2列CSV）', () =>
      download('Miramenta-Marks.csv', 'text/csv;charset=utf-8', rawCSV(result)),
    );
    action('照合結果のCSV', () =>
      download('Miramenta-Observed.csv', 'text/csv;charset=utf-8', measurementCSV(model, mode, result)),
    );
    $('measured').hidden = false;
  }
  function calculate() {
    reset();
    try {
      input = readMarks($('observed').value, model.settings, mode, archive);
      if (input.edge !== undefined) $('edge').value = input.edge;
    } catch (e) {
      $('observed').setAttribute('aria-invalid', 'true');
      txt('measureError', e.message);
      return;
    }
    show();
  }
  $('observed').oninput = reset;
  $('edge').oninput = () => {
    dismiss();
    show();
  };
  $('calculate').onclick = calculate;
  $('clear').onclick = () => {
    reset();
    $('observed').value = '';
    $('observed').focus();
  };
  $('measureExample').onclick = () => {
    if (!take) return;
    reset();
    input = { take, samples: new Map(archive[take].entries()) };
    show();
  };
  $('import').onclick = () => $('dataFile').click();
  $('dataFile').onchange = async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    ev.target.value = '';
    dismiss();
    txt('measureError', '');
    const current = ++revision;
    if (file.size > 2 * 1024 * 1024) {
      txt('measureError', 'ファイルは2 MB以内にしてください。');
      return;
    }
    try {
      const raw = await file.text();
      if (revision !== current) return;
      if (/\.json$/i.test(file.name) || raw.trimStart().startsWith('{')) {
        try {
          pending = readSession(raw, archive);
        } catch (err) {
          txt('measureError', err.message);
          return;
        }
        const { settings: s, mode: m, k } = pending.shot;
        txt(
          'resumeSummary',
          modes[m] +
            '　' +
            s.px +
            ' × ' +
            s.py +
            ' px　' +
            frameId(k) +
            '　／　' +
            s.count +
            'コマ中' +
            pending.input.samples.size +
            'コマを測定、各端 ±' +
            pending.edge +
            ' px。現在の条件と測定値を入れ替えます。カット名とメモは変更しません。',
        );
        $('resume').hidden = false;
        $('acceptResume').focus();
        return;
      }
      $('observed').value = raw;
      calculate();
    } catch {
      if (revision === current)
        txt('measureError', 'ファイルを読めません。UTF-8のテキストで保存し直してください。');
    }
  };
  $('cancelResume').onclick = () => {
    dismiss();
    $('import').focus();
  };
  $('acceptResume').onclick = () => {
    if (!pending) return;
    const next = pending;
    reset();
    restore(next.shot);
    $('observed').value = next.text;
    $('edge').value = next.edge;
    input = next.input;
    show();
    $('measureStatus').tabIndex = -1;
    $('measureStatus').focus();
  };
  function printLine() {
    if (!result) return '';
    const { take, records, a, end, worst, edge } = result;
    return (
      (take ? '港 ' + take + ' CG' : '入力値') +
      '　' +
      records.length +
      'コマ　' +
      fmt(a, 2) +
      ' → ' +
      px(end.b) +
      '　最大差 ' +
      frameId(worst.k) +
      ' ' +
      signed(worst.diff, 3) +
      ' px　各端 ±' +
      edge +
      ' px　終点 ' +
      end.state
    );
  }
  return { enter, printLine };
}
