import { useId, useState } from 'react';
import { Measure } from './Measure';
import { standalone } from '../../data/edition';
import { dollyLink } from '../../../studio/plan/field-link.mjs';
import { Harbor, home } from '../plates/harbor';
import { usePlayback, Playback } from '../Playback';
import { dollyCsv, dollyPlan, fixed, frameId, signed, type DollyPlan } from './model';
import { Bench, Buttons, Choice, Range, useSettings, saveCsv, type LabProps, type Report } from './tools';

const shots = [
  [35, 24, 160],
  [35, 24, 120],
  [35, 21, 160],
  [40, 24, 160],
];
const labels = ['A　当初の案', 'B　移動を短く', 'C　広角を使う', 'D　構図を変える'];
const keys = [0, 24, 48, 72, 95];
const alternatives = shots.map(([start, wide, cm]) => dollyPlan(start, wide, cm, 2));
const tradeoffs = ['前景が拡大', '背景の変化が弱い', '21 mmが必要', '始点から前景が大きい'];

function Alternatives({ preset, select }: { preset: number; select: (i: number) => void }) {
  return (
    <div className="fn-review">
      <h2>何を優先して残すか</h2>
      <p>
        移動を短くできるならB。前進量と最初の構図の両方を守るならC。レンズと前進量を守るDでは、始点の前景がAより14.3%大きくなります。
      </p>
      <table className="fn-gridtable fn-options">
        <caption>四つの撮影案　／　始点の大きさを各案の100%として比較</caption>
        <thead>
          <tr>
            <th>案</th>
            <th>前進</th>
            <th>レンズ設定</th>
            <th>前景の差</th>
            <th>灯台高</th>
            <th>注意点</th>
          </tr>
        </thead>
        <tbody>
          {alternatives.map((p, i) => (
            <tr key={i} data-selected={i === preset}>
              <th>
                <button
                  aria-pressed={i === preset}
                  aria-label={String.fromCharCode(65 + i) + '案を選ぶ'}
                  onClick={() => select(i)}
                >
                  {String.fromCharCode(65 + i)}
                </button>
              </th>
              <td data-label="前進">{fixed(p.cm / 100)} m</td>
              <td data-label="レンズ設定">
                {p.start} → {Number(fixed(p.end.lens))} mm
              </td>
              <td data-label="前景の差">{signed(p.end.delta)}%</td>
              <td data-label="灯台高">{fixed(p.end.background, 1)}%</td>
              <td data-label="注意点">{tradeoffs[i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fn-legend">
        案の文字を押すと設定に反映します。白い目印は案ごとに更新されます。許容差は変更しません。
      </p>
    </div>
  );
}

function View({ plan, frame }: { plan: DollyPlan; frame: number }) {
  const id = 'shot' + useId().replace(/[^a-z0-9]/gi, '');
  const f = plan.frames[frame];
  const rig = { ...home, lens: f.lens, z: f.x };
  // Reference marks follow the projected diameter of the 1.2 m test target at F000.
  const w = plan.frames[0].width / 12;
  return (
    <svg
      role="img"
      aria-label={
        frameId(frame) +
        'の投影図。前景幅の変化' +
        signed(f.delta) +
        '%、灯台の高さは開始時の' +
        fixed(f.background, 1) +
        '%'
      }
      viewBox="0 0 320 180"
    >
      <Harbor id={id} setup={{ rig, boat: -8.4 }} />
      <path
        stroke="#131f22"
        fill="none"
        strokeWidth="2.5"
        d={'M' + (160 - w) + ' 83v14M' + (160 + w) + ' 83v14'}
      />
      <path stroke="white" fill="none" d={'M' + (160 - w) + ' 83v14M' + (160 + w) + ' 83v14'} />
      <rect x="7" y="7" width="94" height="16" rx="1" fill="#102320" opacity=".9" />
      <text x="13" y="18.5" fontSize="9.4" fontFamily="monospace" fill="white">
        {frameId(frame)}　{fixed(f.lens)} mm
      </text>
    </svg>
  );
}

function Graph({ plan, at }: { plan: DollyPlan; at?: number }) {
  const x = (k: number) => 38 + (406 * k) / 95;
  const y = (mm: number) => 13 + (42 - mm) * 4.2;
  const limit = y(plan.wide);
  const start = plan.first;
  return (
    <svg
      className="fn-plot"
      viewBox="0 0 475 150"
      role="img"
      aria-label={
        '必要な焦点距離は' +
        plan.start +
        ' mmから' +
        fixed(plan.end.required) +
        ' mmへ。広角端は' +
        plan.wide +
        ' mm。' +
        constraint(plan)
      }
    >
      {start !== undefined && (
        <rect x={x(start)} y={10} width={x(95) - x(start)} height={110} fill="var(--fn-rose)" />
      )}
      {[20, 25, 30, 35, 40].map((n) => (
        <g key={n}>
          <path d={'M38 ' + y(n) + 'H444'} stroke="var(--rule)" />
          <text x={27} y={y(n) + 4} textAnchor="end">
            {n}
          </text>
        </g>
      ))}
      {keys.map((k) => (
        <g key={k}>
          <path d={'M' + x(k) + ' 12V120'} stroke="var(--strong-rule)" strokeDasharray="2 4" />
          <text x={x(k)} y={140} textAnchor="middle">
            {frameId(k)}
          </text>
        </g>
      ))}
      <path stroke="var(--accent)" strokeDasharray="6 4" strokeWidth="2" d={'M38 ' + limit + 'H444'} />
      <polyline
        fill="none"
        stroke="var(--fn-teal)"
        strokeWidth="3"
        points={plan.frames.map((f) => x(f.k) + ',' + y(f.required)).join(' ')}
      />
      {start !== undefined && (
        <>
          <path stroke="var(--accent)" d={'M' + x(start) + ' 12V120'} strokeDasharray="3 3" />
          <circle cx={x(start)} cy={limit} r={3} fill="var(--accent)" />
          <text x={x(start) - 5} y={15} textAnchor="end" style={{ fill: 'var(--accent)' }}>
            {frameId(start)}
          </text>
        </>
      )}
      {at !== undefined && (
        <circle
          r={4}
          stroke="var(--canvas)"
          strokeWidth={1.5}
          fill="var(--fg)"
          cx={x(at)}
          cy={y(plan.frames[at].lens)}
        />
      )}
    </svg>
  );
}

function constraint(plan: DollyPlan) {
  const end = plan.end;
  const first =
    plan.first === undefined
      ? Math.abs(end.required - plan.wide) < 1e-8
        ? 'F095でちょうど広角端に届く。'
        : '必要な焦点距離は全区間でレンズの範囲内。'
      : frameId(plan.first) + 'から必要な焦点距離が広角端を下回る。';
  return (
    first +
    (plan.miss !== undefined
      ? frameId(plan.miss) + 'から前景幅の変化が' + plan.tolerance + '%を超える。'
      : '前景幅の変化は全区間で±' + plan.tolerance + '%以内。')
  );
}

function Marks({ plan }: { plan: DollyPlan }) {
  return (
    <table className="fn-gridtable">
      <caption>代表5コマの計算値　／　24.000 fps・4秒</caption>
      <thead>
        <tr>
          {['コマ', '前進', '必要', '設定', '前景幅', '灯台高'].map((n, i) => (
            <th key={n} scope="col">
              {n}
              <small>{['F', 'm', 'mm', 'mm', 'px', '%'][i]}</small>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {keys.map((k) => {
          const f = plan.frames[k];
          return (
            <tr key={k}>
              <th scope="row">{frameId(k)}</th>
              <td>{fixed(f.x, 3)}</td>
              <td>{fixed(f.required)}</td>
              <td className={f.limited ? 'fn-flag' : ''}>
                {fixed(f.lens)}
                {f.limited && '*'}
              </td>
              <td>{fixed(f.width, 1)}</td>
              <td>{fixed(f.background, 1)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Measured({ plan }: { plan: DollyPlan }) {
  const [text, set] = useState('');
  const fields = text.trim()
    ? text
        .normalize('NFKC')
        .trim()
        .split(/\s*[,、]\s*|[ \t\r\n]+/)
    : [];
  const samples = fields.map((v) => (/^(?:\d+\.?\d*|\.\d+)$/.test(v) ? Number(v) : NaN));
  const ok = samples.length === 96 && samples.every((s) => Number.isFinite(s) && s >= 0.01 && s <= 1920);
  const differences = ok ? samples.map((s) => (s / samples[0] - 1) * 100) : [];
  const outside = differences.flatMap((v, i) => (Math.abs(v) > plan.tolerance + 1e-9 ? [i] : []));
  const errors = ok ? samples.map((v, i) => v - plan.frames[i].width) : [];
  const worst = errors.reduce((best, v, k) => (Math.abs(v) > Math.abs(errors[best]) ? k : best), 0);
  const peak = differences.reduce((best, v, k) => (Math.abs(v) > Math.abs(differences[best]) ? k : best), 0);
  return (
    <details className="fn-fold">
      <summary>試写した96コマを照合する</summary>
      <p>
        同じ解像度で測った前景幅の列だけを、F000から順に貼り付けます。前景は幅1.20 mの目印、出力は1,920
        px。判定は実写の始点が基準です。予測値は入れないでください。
      </p>
      <label>
        実測幅（px）
        <textarea
          autoComplete="off"
          spellCheck={false}
          maxLength={8000}
          value={text}
          rows={3}
          placeholder="1行1コマ、またはカンマ区切り"
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <p role="status">
        {ok
          ? '最大のずれは' +
            frameId(peak) +
            'で' +
            signed(differences[peak], 2) +
            '%。' +
            (Math.abs(differences[peak]) <= plan.tolerance + 1e-9
              ? '仮の許容差内です。'
              : '許容差を超えています。') +
            ' 始点の計算値との差は' +
            signed(samples[0] - plan.frames[0].width) +
            ' pxです。'
          : samples.length === 96
            ? '0.01〜1,920の数値を空欄なしで入力してください。'
            : samples.length + ' / 96コマ。すべて揃うと判定します。'}
      </p>
      {ok && (
        <p>
          許容差を超えたのは {outside.length} コマ{outside.length ? '、最初は' + frameId(outside[0]) : ''}
          。各コマの計算幅との差は {frameId(worst)} で最大（実測 − 計算 ＝ {signed(errors[worst], 2)} px）。
        </p>
      )}
      <button className="fn-plain" type="button" onClick={() => set('')}>
        入力を消去
      </button>
      <p className="fn-legend">入力はこの画面だけで使用し、保存・送信・印刷やリンクへの追加は行いません。</p>
    </details>
  );
}

export function Dolly(props: LabProps) {
  const settings = useSettings(
    props,
    [35, 24, 160, 2],
    [{ options: [35, 40] }, { options: [20, 21, 24, 28] }, [0, 200], [1, 5]],
  );
  const [start, wide, cm, tol] = settings.values;
  const plan = dollyPlan(start, wide, cm, tol);
  const { frames, end, limit } = plan;
  const player = usePlayback(96, 24, 95);
  const f = frames[player.frame];
  const preset = shots.findIndex((a) => a[0] === start && a[1] === wide && a[2] === cm);
  const change = (s: number, w: number, c: number, a = tol) => {
    player.seek(95);
    settings.change([s, w, c, a]);
  };
  const max = Math.floor((limit + 1e-9) * 100) / 100;
  const headline = !cm
    ? '始点と終点が同じ位置。'
    : end.limited
      ? wide + ' mmでは、前景が' + fixed(end.delta, 1) + '%大きくなる。'
      : '前景の大きさを保てる計算。';
  const advice =
    '終点で必要なのは' +
    fixed(end.required) +
    ' mm。' +
    (end.limited
      ? 'レンズと最初の構図を守るなら、1 cm刻みで' +
        fixed(max) +
        ' m以内に短縮。' +
        (wide === 24 && start === 35 ? ' 余裕を取るならBの1.20 mから試す。' : '')
      : Math.abs(end.required - wide) < 1e-8
        ? '広角端ぴったりのため試写で余裕を確認する。'
        : '広角端までの余裕は' + fixed(end.required - wide) + ' mm。') +
    (start === 40 ? ' 35 mm案より始点から前景が14.3%大きい。' : '') +
    (preset === 1 ? ' 灯台はC案の62.4%より大きく残る。' : '') +
    (wide < 24 ? ' 全範囲を連続で使える広角ズームが必要。' : '');
  const report: Report = {
    headline,
    advice,
    alert: end.limited,
    settings:
      (preset === -1 ? '調整案' : labels[preset]) +
      ' ／ 始点 ' +
      start +
      ' mm・広角端 ' +
      wide +
      ' mm・前進 ' +
      fixed(cm / 100) +
      ' m。前景4 m・灯台42 m・撮像面幅36 mm・標的幅1.20 m・出力幅1,920 px。' +
      constraint(plan),
    stats: [
      ['移動の理論限界', fixed(limit, 3) + ' m'],
      ['終点の設定', fixed(end.lens) + ' mm'],
      ['前景幅の差', signed(end.delta) + '%'],
      ['灯台高の残り', fixed(end.background, 1) + '%'],
    ],
    print: (
      <>
        <Marks plan={plan} />
        <p className="fn-legend">
          * 広角端に達したコマ。各割合はこの案の始点が基準。許容差は試写用の仮設定。
        </p>
      </>
    ),
  };
  return (
    <Bench
      {...props}
      settings={{ ...settings, reset: () => change(35, 24, 160, 2) }}
      report={report}
      extra={
        <>
          <Alternatives preset={preset} select={(i) => change(shots[i][0], shots[i][1], shots[i][2])} />
          <div className="fn-calculations">
            <div>
              <h3>必要な焦点距離と広角端</h3>
              <Graph plan={plan} at={player.frame} />
              <p className="fn-legend">
                縦軸はmm、横軸はコマ番号。実線は必要値、破線は広角端、点は現在の設定。{constraint(plan)}
              </p>
            </div>
            <div>
              <Marks plan={plan} />
              <p className="fn-legend">
                * 広角端で制限。前景は幅1.20 mの平面標的、撮像面幅36 mm、出力幅1,920
                px。灯台高は各案の開始時を100%とした比率。
              </p>
            </div>
          </div>
          <div className="fn-csv">
            <button
              className="fn-action"
              onClick={() =>
                saveCsv('CN-021-' + start + 'mm-min' + wide + 'mm-' + cm + 'cm.csv', dollyCsv(plan))
              }
            >
              96コマのCSVを保存
            </button>
            <span>F000〜095　／　丸め前の計算値で判定</span>
          </div>
          <Measure plan={plan} />
          <Measured plan={plan} />
          <details className="fn-fold">
            <summary>前進量と倍率の計算式</summary>
            <p>
              進み具合を t = コマ番号 ÷ 95 とし、前進量 x は全移動量 × t²(3 − 2t)。手前の輪の前面まで4
              m、灯台までの光軸方向の奥行きは42 m。正面を向いたまま直進する。焦点距離は実焦点距離を使う。
            </p>
            <p>
              開始 f₀、広角端 fₘ とすると、前景幅を保てる移動限界は 4 × (1 − fₘ / f₀) m。焦点距離 f
              での前景幅の倍率は (f / f₀) × 4 / (4 − x)、灯台高の倍率は (f / f₀) × 42 / (42 −
              x)。設定は連続可変とし、目盛りの誤差は含めない。
            </p>
            <p>
              狭い場所でAの倍率を確かめるなら、前景まで1 m、灯台の代わりの目印まで10.5 m、前景の幅0.30
              m、前進0.40
              mと全寸法を1/4にします。焦点距離はそのままです。最短撮影距離と至近での画角の変化を別に確認してください。
            </p>
          </details>
        </>
      }
    >
      <div className="fn-layout fn-dolly">
        <div className="fn-monitor">
          <View plan={plan} frame={player.frame} />
          <div className="fn-readout">
            <span>前進 {fixed(f.x)} m</span>
            <span>前景 {fixed(f.width, 1)} px</span>
            <span>灯台 {fixed(f.background, 1)}%</span>
          </div>
          <Playback
            player={player}
            cues={[
              { frame: 0, textJa: '始点' },
              { frame: plan.first ?? 48, textJa: plan.first !== undefined ? '広角端を超過' : '中間' },
              { frame: 95, textJa: '終点' },
            ].filter((it, i, arr) => arr.findIndex((a) => a.frame === it.frame) === i)}
          />
          <p className="fn-legend">
            白い印は始点の輪の幅。輪の大きさと右奥の灯台を比べます。模式図・24.000 fps
          </p>
          {!standalone && (
            <a className="fn-plain" href={dollyLink(plan, player.frame)}>
              この条件とコマで撮影設計票を作る →
            </a>
          )}
        </div>
        <div className="fn-controls">
          <h2>撮影案を比べる</h2>
          <Buttons
            label="撮影案"
            index={preset}
            options={labels}
            select={(i) => change(shots[i][0], shots[i][1], shots[i][2])}
          />
          <Choice
            label="開始の焦点距離"
            value={start}
            items={[
              [35, '35 mm'],
              [40, '40 mm'],
            ]}
            onChange={(v) => change(v, wide, cm)}
          />
          <Choice
            label="レンズの広角端"
            value={wide}
            items={[20, 21, 24, 28].map((n) => [n, n + ' mm'])}
            onChange={(v) => change(start, v, cm)}
          />
          <Range
            label="前進量"
            min={0}
            max={200}
            value={cm}
            display={fixed(cm / 100) + ' m'}
            onChange={(v) => change(start, wide, v)}
          />
          <Range
            label="幅の仮の許容差"
            min={1}
            max={5}
            value={tol}
            display={'±' + tol + '%'}
            onChange={(v) => change(start, wide, cm, v)}
          />
          <p className="fn-legend">
            開始時の奥行きは輪の前面まで4 m、灯台まで42 m。条件を変えると終点を表示します。
          </p>
        </div>
      </div>
    </Bench>
  );
}
