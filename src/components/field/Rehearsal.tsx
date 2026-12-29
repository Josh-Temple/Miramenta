import { useId, type ReactNode } from 'react';
import { Measure } from './Measure';
import { Harbor } from '../plates/harbor';
import { RackFocus } from '../plates/cinema';
import { Rhythm } from '../plates/montage';
import { usePlayback, Playback } from '../Playback';
import { Bench, Choice, Range, Buttons, saveCsv, useSettings, type LabProps, type Report } from './tools';
import { frameId as F, fixed, signed } from './model';
import { cutPlan, fitCuts, maxTravelShare, followPlan, rackPlan, revealPlan } from './rehearsal';

const idFor = (id: string) => 'study' + id.replace(/[^a-zA-Z0-9]/g, '');
const zeroBased = '先頭はF000。24 fps。';
const asFrame = (k?: number) => (k === undefined ? '該当なし' : F(k));
const lensItems: [number, string][] = [35, 46, 70].map((n) => [n, n + ' mm']);
type Values = ReturnType<typeof useSettings>;
function field(opts: Values, key: number) {
  return (v: number) => opts.change(opts.values.map((x, i) => (i === key ? v : x)));
}
function Move({
  player,
  children,
  caption,
  title,
  cues,
}: {
  player: ReturnType<typeof usePlayback>;
  children: ReactNode;
  caption: string;
  title: string;
  cues: [number | undefined, string][];
}) {
  const keys = new Map<number, string>();
  for (const [k, name] of cues)
    if (k !== undefined) keys.set(k, keys.has(k) ? keys.get(k) + '・' + name : name);
  return (
    <div className="fn-rehearsal">
      <figure>
        <svg role="img" aria-label={title} viewBox="0 0 320 180">
          {children}
        </svg>
        <figcaption>
          <b>{F(player.frame)}</b>　{caption}
        </figcaption>
      </figure>
      <Playback
        player={player}
        cues={[...keys.entries()].sort(([a], [b]) => a - b).map(([frame, textJa]) => ({ frame, textJa }))}
      />
    </div>
  );
}
type Cell = string | number;
function Table({ caption, head, body }: { caption: string; head: string[]; body: Cell[][] }) {
  return (
    <table className="fn-depth fn-keyframes">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {body.map((r, i) => (
          <tr key={i}>
            <th scope="row">{r[0]}</th>
            {r.slice(1).map((c, j) => (
              <td key={j}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
function Records({ id, head, rows }: { id: string; head: string[]; rows: Cell[][] }) {
  return (
    <button
      className="fn-action"
      onClick={() =>
        saveCsv('Miramenta-' + id + '.csv', [head, ...rows].map((row) => row.join(',')).join('\r\n') + '\r\n')
      }
    >
      表を保存（CSV）
    </button>
  );
}
function Notes({ a, b }: { a: [string, string]; b: [string, string] }) {
  return (
    <div className="fn-explain">
      {[a, b].map(([h, p]) => (
        <div key={h}>
          <h3>{h}</h3>
          <p>{p}</p>
        </div>
      ))}
    </div>
  );
}
function sorted(...ks: number[]) {
  return [...new Set(ks)].sort((a, b) => a - b);
}

export function Rack(props: LabProps) {
  const opts = useSettings(
    props,
    [50, 28, 95, 240, 48, 24, 72, 30],
    [
      { options: [35, 50, 85] },
      { options: [20, 28, 40, 56, 80, 110] },
      [65, 140],
      [150, 600],
      [0, 113],
      [6, 60],
      [12, 110],
      { options: [10, 20, 30] },
    ],
    (v) => v[4] + v[5] < 120,
  );
  const [lens, ten, near, far, start, span, cue, limit] = opts.values;
  const player = usePlayback(120, 24, cue);
  const plan = rackPlan(lens, ten, near, far, start, span, cue, limit);
  const { first, last, dead, both, end, offset } = plan;
  const r = plan.rows[player.frame];
  const gap = dead
    ? '両方が許容外の区間は' + dead + 'コマ。'
    : both
      ? '双方とも許容内になる区間は' + both + 'コマ。'
      : '許容内の対象は次のコマで切り替わります。';
  const table = (
    <Table
      caption="許容錯乱円と比較する　／　像面での直径（µm）"
      head={['コマ', '合焦 m', 'カップ', '顔']}
      body={sorted(start, first, cue, end).map((k) => {
        const p = plan.rows[k];
        return [F(k), fixed(p.distance / 1000, 3), fixed(p.cup, 1), fixed(p.eye, 1)];
      })}
    />
  );
  const report: Report = {
    headline:
      '顔が許容内に入るのは ' +
      F(first) +
      '。' +
      (offset === 0
        ? '台詞の頭と一致。'
        : offset > 0
          ? '台詞より' + offset + 'コマ遅い。'
          : '台詞より' + -offset + 'コマ早い。'),
    advice:
      gap +
      ' 奥で送りを止めるのは' +
      F(end) +
      '。' +
      (cue < span
        ? '台詞で止めるには前のカットから送るか、送りを短くします。'
        : '台詞で止めるなら' + F(cue - span) + 'で動かし始めます。'),
    settings:
      lens +
      ' mm・f/' +
      ten / 10 +
      '、カップ ' +
      near +
      ' cm → 顔 ' +
      far +
      ' cm。' +
      F(start) +
      'から' +
      span +
      'コマ分で送り、台詞は' +
      F(cue) +
      '。許容錯乱円 ' +
      limit +
      ' µm。' +
      zeroBased,
    stats: [
      ['カップの許容末尾', F(last)],
      ['顔の許容開始', F(first)],
      ['台詞での顔', fixed(plan.rows[cue].eye, 1) + ' µm'],
      ['送る時間', fixed(span / 24, 3) + ' 秒'],
    ],
    alert: offset > 0,
    print: table,
  };
  const id = idFor(useId());
  return (
    <Bench
      {...props}
      settings={opts}
      report={report}
      extra={
        <>
          {table}
          <Notes
            a={[
              '止める印と、見える合図',
              '単レンズの式で物体側主平面からの距離を使い、距離の逆数を滑らかに補間します。実機のリング角とは対応しません。実機では撮像面マークを基準に距離を測り、画面拡大で印を追い込みます。',
            ]}
            b={[
              '画角の変化を切り分ける',
              '三脚を固定し、同じ奥行きに置いた2つの目印の間隔を送りの前後で読みます。変化率は（後の幅 ÷ 前の幅 − 1）× 100%。カメラのずれや電子補正も記録します。',
            ]}
          />
          <Measure />
        </>
      }
    >
      <div className="fn-layout">
        <div>
          <Move
            player={player}
            title="カップと顔にピントを送る模式図"
            caption={
              '合焦 ' +
              fixed(r.distance / 1000, 3) +
              ' m　カップ ' +
              fixed(r.cup, 1) +
              ' µm ／ 顔 ' +
              fixed(r.eye, 1) +
              ' µm'
            }
            cues={[
              [start, '始動'],
              [first, '顔が許容内'],
              [cue, '台詞'],
              [end, '停止'],
            ]}
          >
            <RackFocus
              focus={r.weight}
              id={id}
              depth={{ near: Math.min(5, r.cup / 85), far: Math.min(5, r.eye / 85) }}
            />
          </Move>
          <p className="fn-legend">
            ぼけは見分けるために強調した模式図です。判定は丸める前の計算値によります。絞り以外の条件を保ち、f/2.8と露光をそろえるには入射光が約
            {fixed(plan.relativeLight)}倍必要です。レンズの透過率は同じと仮定しています。
          </p>
        </div>
        <div className="fn-controls">
          <h2>顔を読む合図を決める</h2>
          <Range label="台詞の頭" value={cue} min={12} max={110} display={F(cue)} onChange={field(opts, 6)} />
          <Range
            label="ピント送りの開始"
            value={start}
            min={0}
            max={119 - span}
            display={F(start)}
            onChange={field(opts, 4)}
          />
          <Range
            label="送りの長さ"
            value={span}
            min={6}
            max={Math.min(60, 119 - start)}
            display={span + 'コマ分'}
            onChange={field(opts, 5)}
          />
          {plan.match !== null ? (
            <button
              className="fn-action"
              onClick={() => {
                if (plan.match === null) return;
                field(opts, 4)(plan.match);
                player.seek(cue);
              }}
            >
              台詞で顔を許容内に入れる
            </button>
          ) : (
            <p className="fn-legend">
              {first === 0
                ? '顔は最初から許容内です。絞りを開くか、2点の距離を離してみます。'
                : 'この尺では、合図に許容開始を合わせると送りがカットからはみ出します。送りを短くしてみます。'}
            </p>
          )}
          {cue >= span ? (
            <button
              className="fn-action"
              onClick={() => {
                field(opts, 4)(cue - span);
                player.seek(cue);
              }}
            >
              台詞で送りを止める
            </button>
          ) : (
            <p className="fn-legend">台詞で止めるには、送りを{cue}コマ分以内に短くします。</p>
          )}
          <div className="fn-split-select">
            <Choice
              label="焦点距離"
              value={lens}
              items={[35, 50, 85].map((n) => [n, n + ' mm'])}
              onChange={field(opts, 0)}
            />
            <Choice
              label="絞り"
              value={ten}
              items={[20, 28, 40, 56, 80, 110].map((n) => [n, 'f/' + n / 10])}
              onChange={field(opts, 1)}
            />
          </div>
          <Range
            label="カップまで"
            min={65}
            max={140}
            value={near}
            display={near + ' cm'}
            onChange={field(opts, 2)}
          />
          <Range
            label="顔まで"
            min={150}
            max={600}
            value={far}
            display={far + ' cm'}
            onChange={field(opts, 3)}
          />
          <Choice
            label="許容錯乱円の直径"
            value={limit}
            items={[10, 20, 30].map((n) => [n, n + ' µm'])}
            onChange={field(opts, 7)}
          />
          <Records
            id="CN-003"
            head={[
              'コマ',
              '秒',
              '合焦_mm',
              'カップ_um',
              '顔_um',
              '許容_um',
              '焦点距離_mm',
              '絞り',
              '手前_cm',
              '奥_cm',
              '開始',
              '停止',
              '台詞',
            ]}
            rows={plan.rows.map((p) => [
              p.k,
              fixed(p.k / 24, 6),
              fixed(p.distance, 6),
              fixed(p.cup, 6),
              fixed(p.eye, 6),
              limit,
              lens,
              ten / 10,
              near,
              far,
              start,
              end,
              cue,
            ])}
          />
        </div>
      </div>
    </Bench>
  );
}

export function Reveal(props: LabProps) {
  const opts = useSettings(
    props,
    [200, 35, 24, 24, 48],
    [
      [125, 350],
      [10, 65],
      [0, 63],
      [8, 40],
      [8, 71],
    ],
    (v) => v[2] + v[3] < 72,
  );
  const [depth, travel, start, span, cue] = opts.values;
  const p = revealPlan(depth, travel, start, span, cue);
  const player = usePlayback(72, 24, cue);
  const r = p.rows[player.frame];
  const scale = (320 * 50) / 36;
  const half = scale * p.half,
    actor = scale * p.actor;
  const x = 160 + scale * r.x;
  const complete = p.full !== undefined && p.full <= cue;
  const timing =
    p.first === undefined
      ? '最後まで見えません。'
      : p.first < cue
        ? '返事の' + (cue - p.first) + 'コマ前から見えます。'
        : p.first === cue
          ? '返事の頭で見え始めます。'
          : '返事の' + (p.first - cue) + 'コマ後から見えます。';
  const table = (
    <Table
      caption="返事の前後　／　横方向の見え方"
      head={['コマ', '左へ cm', '見える幅 %']}
      body={sorted(start, cue - 1, cue, Math.min(71, cue + 1), start + span).map((k) => [
        F(k),
        fixed(p.rows[k].cm, 1),
        fixed(p.rows[k].visible, 1),
      ])}
    />
  );
  const advice =
    travel + 1e-8 < p.threshold
      ? '最後に全幅を見せるには、左へ計' + fixed(p.threshold, 1) + ' cm以上移動します。'
      : complete
        ? '返事の頭には全幅が出ます。封筒の存在と宛名の意味を観客がいつつかんだか、別々に聞いてみます。'
        : '返事の頭で全幅を出すには、' +
          (cue < span
            ? '移動を' + cue + 'コマ分に短縮し、F000から動きます。'
            : F(cue - span) + 'から動くと間に合います。');
  const report: Report = {
    headline: timing + ' 返事の頭で' + fixed(p.cue.visible, 1) + '%。',
    advice,
    settings:
      '50 mm・有効幅36 mm。封筒は4 m奥、幅32 cm。幅52 cmの胴を' +
      depth +
      ' cm先に置き、' +
      F(start) +
      'から' +
      span +
      'コマ分で左へ' +
      travel +
      ' cm。返事は' +
      F(cue) +
      '。' +
      zeroBased,
    stats: [
      ['初めて見える', asFrame(p.first)],
      ['全幅が見える', asFrame(p.full)],
      ['返事までの移動', fixed(p.cue.cm, 1) + ' cm'],
      ['全幅の必要量', fixed(p.threshold, 1) + ' cm'],
    ],
    print: table,
  };
  return (
    <Bench
      {...props}
      settings={opts}
      report={report}
      extra={
        <>
          {table}
          <Notes
            a={[
              '画面上の重なりを計る',
              '封筒と胴がカメラに正対し、胴が高さ方向を完全に隠すと仮定。横幅と位置をそれぞれ光軸方向の距離で割り、二つの区間が重なる幅を封筒の幅から引きます。',
            ]}
            b={[
              '本番前の確認',
              '図の開始位置は両方の中心が同じ線上。代役の衣装を含む体幅を測り、床に終点を印します。封筒の角、封、宛名を別々に再生し、ぼけや手の重なりで読めない場合は作り直します。',
            ]}
          />
        </>
      }
    >
      <div className="fn-layout">
        <div>
          <Move
            player={player}
            title="手前の人が左へ移動し、机の封筒が見える模式図"
            caption={'移動 ' + fixed(r.cm, 1) + ' cm　／　見える幅 ' + fixed(r.visible, 1) + '%'}
            cues={[
              [start, '動き始め'],
              [p.first, '見え始め'],
              [p.full, '全幅'],
              [cue, '返事'],
            ]}
          >
            <rect width="320" height="180" fill="#93b5af" />
            <path fill="#517b7b" d="M0 84 36 48 73 64 114 50 142 72 184 61 228 30 271 61 320 52V106H0Z" />
            <path fill="#f2d393" d="M0 0H320V16H0ZM28 0H38V108H28ZM280 0H290V108H280ZM0 91H320V99H0Z" />
            <rect y="99" width="320" height="81" fill="#915d3a" />
            <path d="M0 142H320M0 154H320" stroke="#4f3426" strokeWidth="3" />
            <g transform={'translate(160 119) scale(' + half / 24 + ')'}>
              <rect x="-24" y="-15" width="48" height="30" fill="#e66032" />
              <path d="M-24 -15L0 1L24 -15M-24 15L-5 -2M24 15L5 -2" fill="none" stroke="#892e18" />
              <circle r="4" fill="#ffda7a" />
            </g>
            <g transform={'translate(' + x + ' 0) scale(' + actor / 55 + ' 1)'}>
              <path fill="#132a32" d="M-55 180V93Q-55 78-17 71V47H17V71Q55 78 55 93V180Z" />
              <ellipse fill="#132a32" cy="41" rx="29" ry="35" />
              <path d="M-20 71Q0 87 20 71L21 83Q0 99-21 83Z" fill="#48625e" />
            </g>
          </Move>
          <p className="fn-legend">
            投影中心を固定した水平の模式図。封筒の横幅のうち隠れていない割合です。文字の読める時刻は試写で確認します。
          </p>
        </div>
        <div className="fn-controls">
          <h2>返事までに何を見せるか</h2>
          <Range label="返事の頭" min={8} max={71} value={cue} display={F(cue)} onChange={field(opts, 4)} />
          <Range
            label="手前の人まで"
            min={125}
            max={350}
            value={depth}
            display={depth + ' cm'}
            onChange={field(opts, 0)}
          />
          <Range
            label="左に動く距離"
            min={10}
            max={65}
            value={travel}
            display={travel + ' cm'}
            onChange={field(opts, 1)}
          />
          <Range
            label="動き始めるコマ"
            min={0}
            max={71 - span}
            value={start}
            display={F(start)}
            onChange={field(opts, 2)}
          />
          <Range
            label="移動の長さ"
            min={8}
            max={Math.min(40, 71 - start)}
            value={span}
            display={span + 'コマ分'}
            onChange={field(opts, 3)}
          />
          {p.match !== null ? (
            <button
              className="fn-action"
              onClick={() => {
                if (p.match === null) return;
                field(opts, 2)(p.match);
                player.seek(cue);
              }}
            >
              返事で初めて角を見せる
            </button>
          ) : (
            <p className="fn-legend">
              {p.first === undefined
                ? '終点でも隠れたままです。左への移動量を増やします。'
                : 'この長さで見え始めを返事に合わせると、移動がカットからはみ出します。長さや合図を変えます。'}
            </p>
          )}
          <button
            className="fn-action"
            onClick={() => {
              const length = Math.min(cue, span);
              opts.change([depth, travel, cue - length, length, cue]);
              player.seek(cue);
            }}
          >
            返事で移動を終える{cue < span ? '（移動も短縮）' : ''}
          </button>
          <Records
            id="CN-010"
            head={[
              'コマ',
              '秒',
              '左への移動_cm',
              '見える幅_pct',
              '手前_cm',
              '移動量_cm',
              '開始',
              '停止',
              '返事',
            ]}
            rows={p.rows.map((t) => [
              t.k,
              fixed(t.k / 24, 6),
              fixed(t.cm, 6),
              fixed(t.visible, 6),
              depth,
              travel,
              start,
              start + span,
              cue,
            ])}
          />
        </div>
      </div>
    </Bench>
  );
}

export function Follow(props: LabProps) {
  const opts = useSettings(props, [46, 0, 80], [{ options: [35, 46, 70] }, [0, 100], [0, 180]]);
  const [lens, share, space] = opts.values;
  const camera = usePlayback(96, 24, 47);
  const id = idFor(useId());
  const maxShare = maxTravelShare(space);
  const v = followPlan(lens, share, space),
    now = v.rows[camera.frame],
    ok = v.margin >= -1e-8;
  const table = (
    <Table
      caption="船を中央に置く3案　／　同じ画角と航路"
      head={['方法', '横移動 m', 'パン角', '灯台が入る']}
      body={[0, 50, 100].map((n) => {
        const p = followPlan(lens, n, space);
        return [
          n === 0 ? '定点' : n === 100 ? '並走' : '半分並走',
          fixed(p.travel, 1),
          fixed(p.total, 1) + '°',
          asFrame(p.first),
        ];
      })}
    />
  );
  const report: Report = {
    headline:
      share === 0
        ? '定点から' + fixed(v.total, 1) + '°振ります。'
        : (share === 100 ? '並走だけで' : 'パンと組み合わせて') + fixed(v.travel, 2) + ' mの横移動。',
    advice:
      (ok
        ? '計算上は指定した距離に収まります。'
        : '指定より' +
          fixed(-v.margin, 2) +
          ' m長い動線が必要です。並走は' +
          maxShare +
          '%まで下げると収まります。') +
      ' ' +
      (v.first === undefined
        ? '灯台の基準点は全コマで画面外です。'
        : F(v.first) + 'で灯台の基準点が枠に入ります。') +
      ' 加減速と安全のための余白は別に取ります。',
    alert: !ok,
    settings:
      '有効幅36 mm・' +
      lens +
      ' mm。24 m先を船が16.8 m横切る。カメラはその' +
      share +
      '%だけ同じ方向へ移動。使える距離 ' +
      fixed(space / 10, 1) +
      ' m。96コマ、' +
      zeroBased,
    stats: [
      ['使う距離', fixed(v.travel, 2) + ' m'],
      ['等速部の速度', fixed(v.speed, 2) + ' m/s'],
      ['パン角', fixed(v.total, 2) + '°'],
      ['灯台が入る', asFrame(v.first)],
    ],
    print: table,
  };
  const index = [0, 50, 100].indexOf(share);
  return (
    <Bench
      {...props}
      settings={opts}
      report={report}
      extra={
        <>
          {table}
          <Notes
            a={[
              '同じ中心でも背景が違う',
              'カメラは正面の左右にだけ動き、船との横の差と奥行き24 mから向きを求めます。灯台は右16 m、奥42 m、高さ4.5 mの基準点で判定。黄点はこの点の投影位置です。',
            ]}
            b={[
              '実地では経路を先に確認',
              'レンズ高2.7 m、下向き4°。F000からF095までの95区間で移動する想定です。数値には台車の大きさや加減速を含みません。動線が厳しければ模型で試し、撮影班で経路と停止位置を確認します。',
            ]}
          />
        </>
      }
    >
      <div className="fn-layout">
        <div>
          <Move
            player={camera}
            title="画面中央を保つ船と岸の灯台"
            caption={
              '位置 ' +
              signed(now.setup.rig.x, 2) +
              ' m　向き ' +
              signed(now.setup.rig.pan, 1) +
              '°　／　灯台 ' +
              (now.visible ? '左から' + fixed(now.light, 1) + '%' : '枠外')
            }
            cues={[
              [47, '中盤'],
              [v.first, '灯台が入る'],
              [95, '終点'],
            ]}
          >
            <Harbor setup={now.setup} id={id} />
            {now.visible && (
              <circle
                cx={now.light * 3.2}
                cy={now.y}
                r="3.8"
                stroke="#183137"
                strokeWidth="1.4"
                fill="#ffda79"
              />
            )}
          </Move>
          <p className="fn-legend">
            始点で左、終点で右。移動経路の中央が0
            m、正面が0°です。船の基準点の横位置を保ち、灯台がいつ背景に現れるかを見ます。
          </p>
        </div>
        <div className="fn-controls">
          <h2>パンと並走のどちらを増やすか</h2>
          <Buttons
            label="船を追う方法"
            options={['定点パン', '半分並走', '並走のみ']}
            index={index}
            select={(i) => field(opts, 1)(50 * i)}
          />
          <Range
            label="並走の割合"
            min={0}
            max={100}
            value={share}
            display={share + '%'}
            onChange={field(opts, 1)}
          />
          <Range
            label="使える移動距離"
            min={0}
            max={180}
            value={space}
            display={fixed(space / 10, 1) + ' m'}
            onChange={field(opts, 2)}
          />
          <button className="fn-action" onClick={() => field(opts, 1)(maxShare)}>
            移動距離に収める（最大{maxShare}%）
          </button>
          <Choice label="実焦点距離" items={lensItems} value={lens} onChange={field(opts, 0)} />
          <Records
            id="CN-019"
            head={[
              'コマ',
              '秒',
              '船_m',
              'カメラ_m',
              'パン_deg',
              '船の横_pct',
              '灯台の横_pct',
              '灯台が枠内',
              '焦点距離_mm',
              '並走_pct',
              '使用可能_m',
            ]}
            rows={v.rows.map((t) => [
              t.k,
              fixed(t.k / 24, 6),
              fixed(t.setup.boat, 6),
              fixed(t.setup.rig.x, 6),
              fixed(t.setup.rig.pan, 6),
              fixed(t.mid, 6),
              fixed(t.light, 6),
              +t.visible,
              lens,
              share,
              space / 10,
            ])}
          />
        </div>
      </div>
    </Bench>
  );
}

export function Pace(props: LabProps) {
  const opts = useSettings(
    props,
    [36, 64, 84, 16],
    [
      [6, 78],
      [12, 84],
      [18, 90],
      [6, 36],
    ],
    ([a, b, c]) => b - a >= 6 && c - b >= 6,
  );
  const [a, b, c, minimum] = opts.values;
  const adjusted = fitCuts(a, b, c, minimum);
  const p = cutPlan(a, b, c, minimum),
    player = usePlayback(96);
  const shot = p.rows.find((s) => player.frame >= s.start && player.frame < s.out)!;
  const columns = ['画', 'IN', 'OUT', 'コマ', '秒'];
  const table = (
    <Table
      caption="0起点のカット表　／　OUTは最初に使わないコマ"
      head={columns}
      body={p.rows.map((s) => [s.label, F(s.start), F(s.out), s.len, fixed(s.len / 24, 3)])}
    />
  );
  const report: Report = {
    headline:
      '最後の封筒は' +
      (96 - c) +
      'コマ。' +
      (p.shift
        ? '均等より' + Math.abs(p.shift) + 'コマ' + (p.shift > 0 ? '短い。' : '長い。')
        : '均等案と同じ長さ。'),
    advice:
      (p.ordered ? '後のカットほど短い配分です。' : '4カットの長さを比べ、意図して残した間を確かめます。') +
      (p.short.length
        ? ' 仮の下限を割るのは' + p.short.map((s) => s.label).join('・') + '。'
        : ' 全カットが下限以上です。') +
      (adjusted
        ? ' 読めたかどうかは初見の人に聞きます。'
        : ' 全4カットに下限を確保するには' + (4 * minimum - 96) + 'コマ足りません。'),
    settings:
      '港 → 時計 → 乗客 → 封筒の順で、静止画4枚を無音で表示。全96コマ、4秒。各カットの仮の下限は' +
      minimum +
      'コマ。' +
      zeroBased,
    stats: p.rows.map((s) => [s.label, s.len + 'コマ']),
    alert: !!p.short.length,
    print: table,
  };
  const presets = [
    [24, 48, 72],
    [36, 64, 84],
    [18, 36, 72],
  ];
  return (
    <Bench
      {...props}
      settings={opts}
      report={report}
      extra={
        <>
          {table}
          <Notes
            a={[
              '切点を動かすと、隣の尺も変わる',
              '時計の頭だけを後ろへ動かすと、港が長くなり、時計が同じ分だけ短くなります。最後のOUTはF096で固定します。印刷した表で合計96コマを確かめてください。',
            ]}
            b={[
              '反応の間を残す',
              '乗客の目線と封筒を順に見せます。「顔を長く」で何を待つ顔に見えるか。動く素材で延ばすと、まばたきや顔の変化も新たに入ります。尺と演技を別々に記録します。',
            ]}
          />
        </>
      }
    >
      <div className="fn-layout">
        <Move
          player={player}
          title="港、時計、乗客、封筒をつなぐ短い無音の絵コンテ"
          caption={shot.label + '　／　' + F(shot.start) + '〜' + F(shot.out - 1) + '　' + shot.len + 'コマ'}
          cues={p.rows.map((s) => [s.start, s.label])}
        >
          <Rhythm after frame={player.frame} durations={p.lengths} />
        </Move>
        <div className="fn-controls">
          <h2>4秒を配分する</h2>
          <Buttons
            label="カットの配分"
            options={['均等', '終盤を速く', '顔を長く']}
            index={presets.findIndex((x) => x.join() === opts.values.slice(0, 3).join())}
            select={(i) => opts.change([...presets[i], minimum])}
          />
          <Range label="時計に切る" value={a} min={6} max={b - 6} display={F(a)} onChange={field(opts, 0)} />
          <Range
            label="顔に切る"
            value={b}
            min={a + 6}
            max={c - 6}
            display={F(b)}
            onChange={field(opts, 1)}
          />
          <Range label="封筒に切る" value={c} min={b + 6} max={90} display={F(c)} onChange={field(opts, 2)} />
          <Range
            label="読むための仮の下限"
            value={minimum}
            min={6}
            max={36}
            display={minimum + 'コマ'}
            onChange={field(opts, 3)}
          />
          {!adjusted ? (
            <p className="fn-legend">
              均等でも1カット24コマです。4秒で収めるなら下限を24コマ以下にするか、カット数を変えます。
            </p>
          ) : (
            p.short.length > 0 && (
              <button className="fn-action" onClick={() => opts.change([...adjusted, minimum])}>
                後ろの切点から下限に合わせる
              </button>
            )
          )}
          <p>各カットは最短6コマ。映像下の帯は4カットの長さ、赤い線は現在位置です。</p>
          <Records
            id="CN-040"
            head={[...columns, 'fps', '仮の下限']}
            rows={p.rows.map((s) => [s.label, s.start, s.out, s.len, fixed(s.len / 24, 6), 24, minimum])}
          />
        </div>
      </div>
    </Bench>
  );
}
