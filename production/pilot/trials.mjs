// The protocol is a proposal. No pre-filled answers or synthetic trials.
export const groups = [
  {
    code: 'P',
    label: '実務者',
    limit: 60,
    marks: ['結論', '根拠', '代案'],
    brief:
      '灯台を画面中央から左右10 px以内に置いて切ります。表示中の16コマで可能ですか。根拠と、必要なら時間配分を変える具体案も伝えてください。',
    rubric: [
      '露光の中点で範囲に入るコマはない、と説明した。',
      'F007とF008の間で通過し、最も近い両コマでも約137 px離れることを、位置または数値で示した。',
      '同じ軌道なら17コマのF008を使える、と示した。1コマ延長は24 fpsで約41.7 ms。別の案は条件と範囲内のコマを再現できれば可。',
    ],
  },
  {
    code: 'N',
    label: '入門者',
    limit: 90,
    marks: ['操作', '流れ', '位置'],
    brief:
      '表示中のF008でシャッター角だけを180°から90°に変えてください。「流れ」と「次のコマへの移動」のうち、変わる量と変わらない量を説明してください。',
    rubric: [
      '同じF008、同じレンズと振り方のまま90°に変えた。',
      '露光中の流れは短くなると説明した。中央の仮の縦線で136.2 pxから68.1 px。数値の暗記は不要。',
      '次のコマまでの移動は変わらないと説明した。中央の仮の縦線で左へ約270.3 px。灯台の移動量と混同しない。',
    ],
  },
];
export const roster = groups.flatMap((g) =>
  Array.from({ length: 5 }, (_, i) => ({ ...g, id: g.code + '0' + (i + 1) })),
);
export const states = { blank: '未記録', complete: '回答あり', timeout: '時間切れ', interrupted: '中断' };
export function score(person, row) {
  if (!row || row.state === 'blank') return '未記録';
  if (!row.consent) return '未記録';
  if (row.state === 'timeout') return '時間切れ';
  if (row.state === 'interrupted') return '中断';
  if (
    row.state !== 'complete' ||
    !/^\d{1,3}(\.\d{1,2})?$/.test(row.time) ||
    +row.time <= 0 ||
    row.answers?.length !== 3 ||
    !row.answers.every((a) => a === '1' || a === '0')
  )
    return '記入途中';
  if (+row.time > person.limit) return '時間超過';
  return row.answers.every((a) => a === '1') ? '達成' : '見直し';
}
export function summary(group, rows) {
  const scores = roster
    .map((person, i) => (person.code === group.code ? score(person, rows[i]) : null))
    .filter(Boolean);
  const count = (key) => scores.filter((v) => v === key).length;
  const complete = 5 - count('未記録') - count('中断') - count('記入途中');
  const pass = count('達成');
  return {
    complete,
    pass,
    text:
      group.label +
      '　有効 ' +
      complete +
      ' / 5　達成 ' +
      pass +
      '　時間切れ・超過 ' +
      (count('時間切れ') + count('時間超過')) +
      '　中断 ' +
      count('中断') +
      '　／　' +
      (complete < 5 ? '判定保留' : pass >= 4 ? '暫定の目安に到達' : '手順を再点検'),
  };
}
const header = 'id,status,seconds,criterion1,criterion2,criterion3,result';
export function trialCsv(rows) {
  return (
    [
      header,
      ...roster.map((p, i) => {
        const row = rows[i],
          grade = score(p, row);
        if (grade === '記入途中') throw Error(p.id + '　秒数と3項目を記録してください。');
        if (grade === '未記録') return p.id + ',blank,,,,,';
        const answers = row.state === 'complete' ? [String(+row.time), ...row.answers] : ['', '', '', ''];
        return [p.id, row.state, ...answers, grade].join(',');
      }),
    ].join('\r\n') + '\r\n'
  );
}
export function restoreTrials(text) {
  const clean = (s) =>
    s
      .replace(/^\uFEFF/, '')
      .replace(/\r\n?/g, '\n')
      .trim();
  const data = clean(text).split('\n');
  const invalid = 'この記録帳が保存した10枠の試用記録CSVを選んでください。';
  if (data.length !== roster.length + 1) throw Error(invalid);
  const rows = data.slice(1).map((line) => {
    const [, state, time, ...marks] = line.split(',');
    if (!Object.hasOwn(states, state)) throw Error(invalid);
    return { state, consent: state !== 'blank', time, answers: marks.slice(0, 3) };
  });
  if (clean(trialCsv(rows)) !== clean(text)) throw Error(invalid);
  return rows;
}
