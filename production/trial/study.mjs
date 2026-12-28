// Prospective small-sample review plan. No observer records belong in source control.
export const version = 'Miramenta-comparison-1';
export const editions = {
  previous: {
    name: '0.2.1',
    code: '北',
    commit: '950bc87df899e020afa2d7e4d959853c94e2eb5a',
    sha: '6badb6a49fe750e072839f2af10b2aaf5363f338cc6f02a14b203678f93ee622',
  },
  candidate: {
    name: '0.3.0',
    code: '南',
    commit: '175c9b5f890a74d3cfe059ea87eeb48db2468d70',
    sha: 'fc29dd72968b7affddb289a48e9bcc5a307136c4f20d7530dfa6dadbdf9574dd',
  },
};
export const tasks = [
  {
    code: 'CN-021',
    name: 'レンズと移動',
    items: [
      [
        '4.00 m先の平面標的に、35 mmで撮り始めて1.20 m寄ります。レンズの広角端は28 mm。幅を保てますか。終点に必要な焦点距離と、レンズと始点を固定する代案を示してください。',
        '幅を保てない。',
        '35 × 2.80 ÷ 4 ＝ 24.5 mm。28 mmより短い。',
        '最大0.80 mまで。0.80 m以下に前進を抑える。',
      ],
      [
        '4.00 m先の平面標的に、40 mmで撮り始めて1.80 m寄ります。レンズの広角端は24 mm。幅を保てますか。終点に必要な焦点距離と、レンズと始点を固定する代案を示してください。',
        '幅を保てない。',
        '40 × 2.20 ÷ 4 ＝ 22 mm。24 mmより短い。',
        '最大1.60 mまで。1.60 m以下に前進を抑える。',
      ],
    ],
  },
  {
    code: 'CN-004',
    name: '視線と切り返し',
    items: [
      [
        '窓口の二人が互いを見ています。乗客はC1で右向き。係員を撮るC2は二人を結ぶ線のC1側、C3は反対側です。向かい合う切り返しにはどちらを使い、なぜですか。反対側しか使えない場合のつなぎ方も示してください。',
        'C2。',
        '係員は左向き。同じ側から撮れば視線が向かい合う。',
        '反対側の全景を挟む、または軸を越す移動を見せて位置関係を示す。',
      ],
      [
        '窓口の二人が互いを見ています。乗客はC1で左向き。係員を撮るC2は二人を結ぶ線のC1側、C3は反対側です。向かい合う切り返しにはどちらを使い、なぜですか。反対側しか使えない場合のつなぎ方も示してください。',
        'C2。',
        '係員は右向き。同じ側から撮れば視線が向かい合う。',
        '反対側の全景を挟む、または軸を越す移動を見せて位置関係を示す。',
      ],
    ],
  },
  {
    code: 'CN-015',
    name: '音の切点',
    items: [
      [
        '24.000 fps、48 kHz、先頭は0。出力F096でホームに切ります。半秒早くホームの音へ移る編集の名、音の切り替えの中心のコマとサンプル位置、先の音が台詞を隠すときの代案を示してください。',
        'Jカット。',
        'F084、168,000サンプル。12コマ先行、1コマ2,000サンプル。',
        '先行を短くする、同時に切る、または台詞の下で音量を抑える。',
      ],
      [
        '24.000 fps、48 kHz、先頭は0。出力F120でホームに切ります。待合室の音を半秒残す編集の名、音の切り替えの中心のコマとサンプル位置、前の音が台詞を隠すときの代案を示してください。',
        'Lカット。',
        'F132、264,000サンプル。12コマ後行、1コマ2,000サンプル。',
        '残す時間を短くする、同時に切る、または台詞の下で音量を抑える。',
      ],
    ],
  },
  {
    code: 'N',
    name: '初見の3問',
    items: [
      [
        '「見る練習」で「カメラを動かす」を探し、最初から3問に答えてください。1問につき最初の答えを声に出し、AかBを押してください。',
        'B',
        'A',
        'B',
      ],
      [
        '「見る練習」で「時間と感情をつなぐ」を探し、最初から3問に答えてください。1問につき最初の答えを声に出し、AかBを押してください。',
        'A',
        'B',
        'B',
      ],
    ],
  },
];

export const plans = [];
for (const group of ['P', 'N']) {
  for (let i = 0; i < 5; i++) {
    const pid = group + '0' + (i + 1);
    const order =
      group === 'P'
        ? [
            [0, 1, 2],
            [1, 2, 0],
            [2, 0, 1],
            [0, 2, 1],
            [2, 1, 0],
          ][i]
        : [3];
    // First four cover all four version/form combinations. The fifth order
    // is opposite between experience groups. Keep task order within a pair.
    const [which, first] = [[0, 0], [1, 0], [0, 1], [1, 1], group === 'P' ? [0, 0] : [1, 1]][i];
    for (let leg = 0; leg <= 1; leg++) {
      const edition = which === leg ? 'previous' : 'candidate';
      const variant = first === leg ? 0 : 1;
      for (const [step, task] of order.entries()) {
        const { code, name, items } = tasks[task];
        const [prompt, ...criteria] = items[variant];
        const route = group === 'P' ? '#cinema' : '#practice';
        plans.push({
          key: pid + '-' + (leg + 1) + '-' + (step + 1),
          pid,
          group,
          edition,
          leg: leg + 1,
          step: step + 1,
          task,
          code,
          name,
          variant,
          form: variant ? 'B' : 'A',
          prompt,
          criteria,
          route,
          file: edition + '/Miramenta.html' + route,
        });
      }
    }
  }
}

export const states = ['完了', '時間切れ', '中断'];
export const issues = ['なし', '軽微', '重大'];
export const choices = (plan) => (plan.group === 'P' ? ['可', '不可'] : ['A', 'B', '未答']);
export const labels = (plan) => (plan.group === 'P' ? ['結論', '根拠', '代案'] : ['1問目', '2問目', '3問目']);

export function assertRecord(plan, v) {
  if (
    !plan ||
    !v ||
    v.consent !== true ||
    !states.includes(v.state) ||
    !issues.includes(v.issue) ||
    !Array.isArray(v.answers) ||
    v.answers.length !== 3 ||
    !v.answers.every((a) => choices(plan).includes(a)) ||
    typeof v.note !== 'string' ||
    v.note.length > 240 ||
    Object.keys(v).sort().join() !== 'answers,consent,issue,note,seconds,state' ||
    (v.issue === '重大' && !v.note.trim())
  )
    throw Error('記録の項目または値を確認してください。重大な問題には状況の記述が必要です。');
  if (
    !Number.isFinite(v.seconds) ||
    v.seconds <= 0 ||
    v.seconds > 180 ||
    Math.round(v.seconds * 100) / 100 !== v.seconds ||
    (v.state === '時間切れ' && v.seconds !== 180)
  )
    throw Error('所要時間は0.01〜180秒を小数2桁までで入力します。時間切れは180秒です。');
}
export function readBackup(text) {
  const data = JSON.parse(text);
  if (
    !data ||
    data.schema !== version ||
    !data.records ||
    typeof data.records !== 'object' ||
    Array.isArray(data.records)
  )
    throw Error('この試験形式のJSONを選択してください。');
  const records = Object.create(null);
  for (const [k, v] of Object.entries(data.records)) {
    const p = plans.find((t) => t.key === k);
    assertRecord(p, v);
    records[k] = v;
  }
  return records;
}
export function score(p, v) {
  if (!v || v.state === '中断') return null;
  if (p.group === 'N') return v.answers.filter((a, i) => a === p.criteria[i]).length;
  return +(v.state === '完了' && v.seconds <= 60 && v.answers.every((a) => a === '可'));
}
export function median(xs) {
  if (!xs.length) return null;
  const sorted = xs.slice().sort((a, b) => a - b),
    n = sorted.length;
  return (sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2;
}
export function summary(records) {
  const hold = Object.values(records).filter((v) => v.issue === '重大').length;
  const rows = tasks.map((t, i) => {
    const matching = plans.filter((p) => p.task === i);
    const pairs = matching
      .filter((p) => p.edition === 'previous')
      .map((a) => {
        const b = matching.find((p) => p.pid === a.pid && p.edition === 'candidate');
        return [a, b].map((p) => ({ s: score(p, records[p.key]), time: records[p.key]?.seconds }));
      })
      .filter((pair) => pair.every((m) => m.s !== null));
    const group = i === 3 ? 'N' : 'P';
    const both = group === 'N' ? pairs : pairs.filter((pair) => pair.every((m) => m.s === 1));
    const [before, after] = [0, 1].map((j) => pairs.reduce((s, pair) => s + pair[j].s, 0));
    const [oldTime, newTime] = [0, 1].map((j) => median(both.map((pair) => pair[j].time)));
    const diff = both.length
      ? median(both.map((pair) => Math.round(pair[1].time * 100) - Math.round(pair[0].time * 100))) / 100
      : null;
    const pass =
      pairs.length !== 5
        ? null
        : group === 'P'
          ? after >= 4 && (after > before || (after === before && both.length >= 3 && diff < 0))
          : after >= before && Math.round(newTime * 100) * 10 <= Math.round(oldTime * 100) * 11;
    return {
      name: t.name,
      group,
      count: pairs.length,
      before,
      after,
      oldTime,
      newTime,
      n: both.length,
      diff,
      pass,
    };
  });
  const status = hold
    ? '重大な問題あり'
    : rows.some((r) => r.pass === null)
      ? '未集計'
      : rows.every((r) => r.pass)
        ? '試用基準を満たす'
        : '要改善';
  return { rows, hold, status, recorded: Object.keys(records).length };
}
