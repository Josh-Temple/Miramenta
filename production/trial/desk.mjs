import {
  plans,
  version,
  editions,
  choices,
  states,
  issues,
  labels,
  assertRecord,
  readBackup,
  summary,
} from './study.mjs';

const $ = (id) => document.getElementById(id);
const text = (id, str) => {
  $(id).textContent = str;
};
const node = (tag, value) => Object.assign(document.createElement(tag), { textContent: value });
const option = (id, s) => new Option(s, id);
function options(select, values) {
  select.replaceChildren(option('', '選択してください'), ...values.map((a) => option(a, a)));
}
let records = Object.create(null),
  index = 0,
  started = null,
  interval,
  dirty = false,
  unsaved = false;
const current = () => plans[index];
const pids = Array.from(new Set(plans.map((p) => p.pid)));
$('person').replaceChildren(
  ...pids.map((id) => option(id, id + '　' + (id.startsWith('P') ? '撮影・編集の実務者' : '初めて使う人'))),
);
options($('state'), states);
options($('issue'), issues);
const num = (n) => (n == null ? '—' : String(Number(n.toFixed(3))));
function results() {
  const { status, rows, hold, recorded } = summary(records);
  text('count', recorded + ' / 40');
  $('fill').value = recorded;
  text('result', status);
  text(
    'holds',
    hold
      ? '重大な問題 ' + hold + '件。記録と修正内容を照合してください。'
      : '中断と未記入を除き、同じ人の2版がそろった組を表示します。',
  );
  const body = $('summary');
  body.replaceChildren();
  for (const r of rows) {
    const tr = node('tr', '');
    const name = node('th', r.name);
    name.scope = 'row';
    tr.append(name);
    const unit = r.group === 'P' ? '名' : '問';
    for (const v of [
      r.count + ' / 5',
      r.count ? r.before + unit : '—',
      r.count ? r.after + unit : '—',
      r.n || '—',
      num(r.oldTime),
      num(r.newTime),
      num(r.diff),
      r.pass == null ? '保留' : r.pass ? '到達' : '要改善',
    ])
      tr.append(node('td', v));
    body.append(tr);
  }
  for (const id of ['save', 'csv']) $(id).disabled = !recorded;
}
function lock() {
  const timing = started !== null;
  for (const id of [
    'consent',
    'read',
    'person',
    'trial',
    'remove',
    'apply',
    'elapsed',
    'state',
    'prev',
    'next',
    'empty',
  ])
    $(id).disabled = timing;
  $('stop').disabled = !timing;
  $('start').disabled = timing || !$('consent').checked;
  $('remove').disabled = timing || !plans.some((p) => p.pid === current().pid && records[p.key]);
  $('prev').disabled = timing || index === 0;
  $('next').disabled = timing || index === plans.length - 1;
  $('empty').disabled = timing || plans.every((p) => records[p.key]);
  $('elapsed').readOnly = $('state').value === '時間切れ';
}
function select(i) {
  if (i < 0 || i >= plans.length || started !== null) return;
  if (dirty && !window.confirm('反映していない記入内容を破棄しますか。')) {
    $('person').value = current().pid;
    $('trial').value = String(index);
    return;
  }
  index = i;
  const p = current(),
    pro = p.group === 'P',
    v = records[p.key];
  $('person').value = p.pid;
  $('trial').replaceChildren(
    ...plans.flatMap((t, j) =>
      t.pid === p.pid
        ? [
            option(
              String(j),
              (records[t.key] ? '✓ ' : '') +
                t.leg +
                '回目　' +
                editions[t.edition].code +
                '　' +
                t.step +
                '　' +
                t.name +
                '・' +
                t.form,
            ),
          ]
        : [],
    ),
  );
  $('trial').value = String(index);
  text(
    'role',
    p.key +
      '　／　' +
      editions[p.edition].code +
      '・' +
      editions[p.edition].name +
      '　／　' +
      (pro ? '映画教室' : '見る練習'),
  );
  $('reader').href = p.file;
  text('prompt', p.prompt);
  text('focus', '課題文　' + p.form);
  $('key').open = false;
  $('rubric').replaceChildren(...p.criteria.map((s, i) => node('li', labels(p)[i] + '　' + s)));
  text(
    'benchmark',
    pro
      ? '理由は図鑑の該当箇所や計算、図示で説明できること。答えだけの場合は根拠を「不可」にします。'
      : '初回の選択のみ記録します。未到達の問いは「未答」。その場で言い直した場合も最初の選択を採用します。',
  );
  $('choices').replaceChildren();
  labels(p).forEach((label, i) => {
    const l = node('label', label),
      a = node('select', '');
    a.required = true;
    a.id = 'answer' + i;
    options(a, choices(p));
    a.value = v?.answers[i] ?? '';
    l.append(a);
    $('choices').append(l);
  });
  $('consent').checked = plans.some((t) => p.pid === t.pid && records[t.key]?.consent);
  $('elapsed').value = v?.seconds ?? '';
  text('watch', (v?.seconds ?? 0).toFixed(2));
  $('state').value = v?.state ?? '';
  $('issue').value = v?.issue ?? '';
  $('note').value = v?.note ?? '';
  text('stored', v ? '反映済み。修正後はもう一度反映します。' : '未記入');
  text('warning', '');
  dirty = false;
  lock();
  results();
}
$('person').onchange = () => select(plans.findIndex((p) => p.pid === $('person').value));
$('trial').onchange = () => select(Number($('trial').value));
$('prev').onclick = () => select(index - 1);
$('next').onclick = () => select(index + 1);
$('empty').onclick = () => select(plans.findIndex((p) => !records[p.key]));
$('record').oninput = (ev) => {
  if (ev.target.id !== 'consent') dirty = true;
  text('warning', '');
  if (ev.target.id === 'elapsed') {
    const x = $('elapsed').valueAsNumber;
    text('watch', Number.isFinite(x) ? x.toFixed(2) : '0.00');
  }
};
$('consent').onchange = lock;
$('state').onchange = () => {
  if ($('state').value === '時間切れ') {
    $('elapsed').value = '180';
    text('watch', '180.00');
  }
  lock();
};
function time() {
  return Math.min(180, Math.max(0.01, Math.round((performance.now() - started) / 10) / 100));
}
function end() {
  if (started === null) return;
  const seconds = time();
  clearInterval(interval);
  started = null;
  text('watch', seconds.toFixed(2));
  $('elapsed').value = seconds.toFixed(2);
  $('state').value = seconds === 180 ? '時間切れ' : '完了';
  dirty = true;
  lock();
}
function tick() {
  if (started === null) return;
  const t = time();
  if (t >= 180) end();
  else text('watch', t.toFixed(2));
}
$('start').onclick = () => {
  if (started !== null || !$('consent').checked) return;
  if ($('elapsed').value && !window.confirm('記入済みの時間を新しい計測で置き換えますか。')) return;
  $('elapsed').value = '';
  $('state').value = '';
  $('key').open = false;
  dirty = true;
  started = performance.now();
  tick();
  interval = setInterval(tick, 53);
  lock();
  $('stop').focus({ preventScroll: true });
};
$('stop').onclick = end;
document.addEventListener('visibilitychange', tick);
$('reset').onclick = () => {
  if (
    (started !== null || $('elapsed').value) &&
    !window.confirm('時間と終了の理由を消して計測をやり直しますか。')
  )
    return;
  clearInterval(interval);
  started = null;
  text('watch', '0.00');
  $('elapsed').value = '';
  $('state').value = '';
  dirty = true;
  lock();
};
$('record').onsubmit = (event) => {
  event.preventDefault();
  if (started !== null) return;
  const p = current();
  const v = {
    consent: $('consent').checked,
    state: $('state').value,
    issue: $('issue').value,
    answers: [0, 1, 2].map((i) => $('answer' + i).value),
    seconds: $('elapsed').valueAsNumber,
    note: $('note').value.trim(),
  };
  try {
    assertRecord(p, v);
  } catch (e) {
    text('warning', e.message);
    return;
  }
  records[p.key] = v;
  unsaved = true;
  dirty = false;
  select(index);
  text('status', '変更あり。JSONの控えを保存してください。');
  text('stored', p.key + ' を反映しました。');
};
$('remove').onclick = () => {
  const id = current().pid;
  if (
    started !== null ||
    !window.confirm(
      id + 'の記録と未反映の入力をすべて削除しますか。書き出し済みの控えは別途削除してください。',
    )
  )
    return;
  for (const p of plans) if (p.pid === id) delete records[p.key];
  dirty = false;
  unsaved = Object.keys(records).length > 0;
  select(index);
  text('status', id + 'の記録を削除しました。書き出したファイルも確認してください。');
};
function download(name, type, content) {
  const a = document.createElement('a');
  const href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.href = href;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10000);
}
function canWrite() {
  if (!dirty) return true;
  text('status', '未反映の入力があります。記録を反映してから保存してください。');
  return false;
}
$('save').onclick = () => {
  if (!canWrite()) return;
  download(
    'Miramenta-records.json',
    'application/json',
    JSON.stringify({ schema: version, records }, null, 2),
  );
  text('status', 'JSONの保存を開始しました。端末の保存先を確認してください。');
  unsaved = false;
};
$('read').onclick = () => $('source').click();
$('source').onchange = async () => {
  const f = $('source').files[0];
  $('source').value = '';
  if (!f) return;
  try {
    if (f.size > 512000) throw Error();
    const result = readBackup(await f.text());
    if (started !== null) return;
    if (
      (dirty || Object.keys(records).length) &&
      !window.confirm('現在の試行記録を読み込んだJSONで置き換えますか。')
    )
      return;
    records = result;
    dirty = false;
    unsaved = false;
    select(0);
    text('status', 'JSONから' + Object.keys(records).length + '件を読み込みました。');
  } catch {
    text('status', '読み込めません。元の記録を保持しました。試験用に保存したJSONを指定してください。');
  }
};
function cell(x) {
  if (typeof x === 'number') return String(x);
  let s = String(x ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
  if (/^[=+@\-＝＋＠－]/u.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
$('csv').onclick = () => {
  if (!canWrite()) return;
  const data = [
    [
      '試行ID',
      '参加者',
      '版',
      '順',
      '問型',
      '課題',
      '終了',
      '経過秒',
      '結論_問1',
      '根拠_問2',
      '代案_問3',
      '重さ',
      'メモ',
    ],
  ];
  for (const p of plans) {
    const v = records[p.key];
    data.push([
      p.key,
      p.pid,
      editions[p.edition].name,
      p.leg,
      p.form,
      p.code,
      v?.state,
      v?.seconds,
      ...(v?.answers ?? ['', '', '']),
      v?.issue,
      v?.note,
    ]);
  }
  download(
    'Miramenta-observations.csv',
    'text/csv;charset=utf-8',
    '\ufeff' + data.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n',
  );
  text('status', '40行のCSVを出力しました。表計算版のG〜M列へ値のみ貼り付けてください。');
};
window.addEventListener('beforeunload', (e) => {
  if (unsaved || dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
});
select(0);
