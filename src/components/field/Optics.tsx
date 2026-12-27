import { useId } from 'react';
import { Buttons, Bench, Choice, Range, useSettings, type LabProps, type Report } from './tools';
import { fixed, focusLimits, perspective } from './model';
import { SCENES } from './guide';

function GridPortrait({ ratio, label, photo }: { ratio: number; label: string; photo: boolean }) {
  const id = 'grid' + useId().replace(/[^a-z0-9]/gi, '');
  const width = 100 * ratio;
  return (
    <figure>
      <svg
        viewBox="0 0 320 212"
        role="img"
        aria-label={label + '。奥の目印は手前の' + fixed(100 * ratio, 1) + '%。'}
      >
        <defs>
          <pattern
            id={id}
            width={width}
            height={width}
            patternUnits="userSpaceOnUse"
            x={160 - width / 2}
            y={86 - width / 2}
          >
            <path d={'M0 0H' + width + 'V' + width} fill="none" stroke="#776744" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="320" height="212" fill="#e6d9c1" />
        <rect width="320" height="212" fill={'url(#' + id + ')'} />
        <g transform={'translate(245 86) scale(' + ratio + ')'}>
          <rect x="-50" y="-50" width="100" height="100" fill="#a84426" />
          {photo ? (
            <path d="M-50 -50H0V50H50V0H-50Z" fill="#fff5de" fillRule="evenodd" />
          ) : (
            <path d="M-34 -6H10L-4 -20L5 -29L33 0L5 29L-4 20L10 6H-34Z" fill="#fff5de" />
          )}
        </g>
        <g fill="#244c4d">
          <path d="M50 212Q55 167 79 158L103 150V120H137V150L161 158Q185 167 190 212Z" />
          <ellipse cx="120" cy="86" rx="39" ry="50" />
        </g>
        <g fill="#ffdfad">
          <circle cx="105" cy="83" r="3" />
          <circle cx="135" cy="83" r="3" />
        </g>
        <path d="M68 36H48M68 136H48M55 36V136" stroke="#21413d" strokeWidth="2" />
        <path
          d={'M294 ' + (86 - width / 2) + 'h10m-5 0v' + width + 'm-5 0h10'}
          stroke="#913f22"
          strokeWidth="2"
        />
        <g fill="white" textAnchor="middle" fontSize="14">
          <text x="120" y="183">
            基準 100
          </text>
        </g>
        <text x="245" y="161" fontSize="16" fill="#6c2a0f" textAnchor="middle">
          {fixed(width, 1)}
        </text>
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export function Perspective(props: LabProps) {
  const photo = props.entry.id === 'PH-001';
  const opts = useSettings(props, photo ? [60, 60, 35, 85, 0] : [40, 80, 35, 70, 0], [
    [20, 100],
    [10, 150],
    { options: [24, 28, 35] },
    { options: [50, 70, 85, 105] },
    [0, 1],
  ]);
  const [tenths, depth, start, end, crop] = opts.values;
  const d = tenths / 10,
    gap = depth / 10;
  const r = perspective(d, gap, start, end);
  const farRatio = d / (d + gap),
    nearRatio = r.near / (r.near + gap);
  const left = (
    <GridPortrait
      ratio={farRatio}
      label={(crop ? start + ' mm・切り抜き' : end + ' mm') + ' ／ ' + fixed(d) + ' m'}
      photo={photo}
    />
  );
  const right = (
    <GridPortrait ratio={nearRatio} label={start + ' mm ／ ' + fixed(r.near) + ' m'} photo={photo} />
  );
  const pair = (
    <div className="fn-pair">
      {photo ? right : left}
      {photo ? left : right}
    </div>
  );
  const effect = photo ? 1 / r.relative : r.relative;
  const width = (6000 * start) / end;
  const report: Report = {
    headline: photo
      ? '後ろへ ' + fixed(r.travel) + ' m 下がると、奥の格子は' + fixed(effect) + '倍。'
      : '前へ ' + fixed(r.travel) + ' m 寄ると、奥の看板は' + fixed(100 * effect, 1) + '%。',
    advice: photo
      ? '短いレンズで近くから撮った構図を基準に、離れて顔の大きさを戻す。' +
        (crop
          ? '離れた位置からの切り抜きでも重なり方は同じ。出力に必要な画素数を見積もる。'
          : '離れたまま短いレンズに替え、同じ範囲を切り抜いても前後の比は保てる。')
      : '同じ始点からの' +
        (crop ? '切り抜き' : '光学ズーム') +
        'を基準に比較。' +
        (r.near < 1
          ? '移動後は1 m以内。最短撮影距離と安全な間隔を先に確認する。'
          : '顔に合わせて寄ると、顔と背景の距離の比が変わる。'),
    settings:
      'ピンホールモデル。顔と奥の赤い正方形は同じ実寸高。間隔 ' +
      fixed(gap, 1) +
      ' m。遠い位置は ' +
      fixed(d) +
      ' m・' +
      (crop ? start + ' mmから' + end + ' mm相当を切り抜く' : end + ' mm') +
      '。近い位置は ' +
      fixed(r.near) +
      ' m・' +
      start +
      ' mm。両図は顔の高さを100に統一。',
    stats: [
      ['近い位置・奥の高さ', fixed(nearRatio * 100, 1)],
      ['遠い位置・奥の高さ', fixed(farRatio * 100, 1)],
      ['移動距離', fixed(r.travel) + ' m'],
      [
        crop ? '切り抜き後の幅' : '長短の焦点距離比',
        crop ? '約' + Math.round(width) + ' px' : fixed(r.subject) + ' 倍',
      ],
    ],
    print: pair,
  };
  return (
    <Bench
      {...props}
      settings={opts}
      report={report}
      extra={
        <div className="fn-explain">
          <div>
            <h3>近い位置を求める</h3>
            <p>
              遠い位置から顔までの距離 × 短い焦点距離 ÷ 長い焦点距離。今の設定では {fixed(d, 1)} × {start} ÷{' '}
              {end} ≒ {fixed(r.near, 3)} m。
            </p>
          </div>
          <div>
            <h3>切り抜く場合の画素数</h3>
            <p>
              6,000 × 4,000 pxから同じ縦横比で切り出すと約 {Math.round(width).toLocaleString('ja-JP')} ×{' '}
              {Math.round((width * 2) / 3).toLocaleString('ja-JP')} px。面積は元の {fixed(100 * r.crop, 1)}%。
            </p>
          </div>
        </div>
      }
    >
      <div className="fn-layout">
        <figure>
          {pair}
          <figcaption className="fn-legend">
            同じ顔高で二つの終点を比べる模式図です。顔と赤い板は平面と仮定し、重ならないよう横に離して示しています。格子の一辺も板と同じ寸法です。
          </figcaption>
        </figure>
        <div className="fn-controls">
          <h2>{photo ? '立ち位置を決める' : '二つの寄り方を比べる'}</h2>
          <Buttons
            label="遠い位置での方法"
            options={['長いレンズ', '切り抜き']}
            index={crop}
            select={(i) => opts.change([tenths, depth, start, end, i])}
          />
          <div className="fn-split-select">
            <Choice
              label="短い側"
              value={start}
              items={[24, 28, 35].map((n) => [n, n + ' mm'])}
              onChange={(n) => opts.change([tenths, depth, n, end, crop])}
            />
            <Choice
              label="長い側"
              value={end}
              items={[50, 70, 85, 105].map((n) => [n, n + ' mm'])}
              onChange={(n) => opts.change([tenths, depth, start, n, crop])}
            />
          </div>
          <Range
            label="遠い位置から顔まで"
            value={tenths}
            min={20}
            max={100}
            display={fixed(d, 1) + ' m'}
            onChange={(n) => opts.change([n, depth, start, end, crop])}
          />
          <Range
            label="顔から背景まで"
            value={depth}
            min={10}
            max={150}
            display={fixed(gap, 1) + ' m'}
            onChange={(n) => opts.change([tenths, n, start, end, crop])}
          />
        </div>
      </div>
    </Bench>
  );
}
const mm = (x: number) => (Number.isFinite(x) ? fixed(x / 1000, 3) + ' m' : '∞');
const bottles = ['手前', '中央', '奥'];

export function Focus(props: LabProps) {
  const opts = useSettings(
    props,
    [50, 28, 150, 20, 30],
    [
      { options: [35, 50, 85] },
      { options: [20, 28, 40, 56, 80, 110, 160] },
      [80, 500],
      [5, 50],
      { options: [10, 20, 30] },
    ],
  );
  const [lens, ten, cm, spacing, limit] = opts.values;
  const f = ten / 10,
    s = cm * 10,
    circle = limit / 1000;
  const planes = [s - spacing * 10, s, s + spacing * 10];
  const results = (aperture: number) => {
    const point = focusLimits(lens, aperture, s, circle);
    const widths = planes.map(point.blur);
    const kept = widths.map((w) => w <= circle + 1e-9);
    return { ...point, widths, kept };
  };
  const r = results(f);
  const kept = r.kept.filter(Boolean).length;
  const table = (
    <table className="fn-depth">
      <caption>幾何学的なぼけの直径　／　µm</caption>
      <thead>
        <tr>
          <th>絞り</th>
          {planes.map((p, i) => (
            <th key={p}>
              {bottles[i]}
              <small>{mm(p)}</small>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from(new Set([f, 2.8, 11])).map((a) => {
          const values = results(a);
          return (
            <tr key={a} data-selected={f === a}>
              <th>f/{a}</th>
              {values.widths.map((d, i) => (
                <td key={i}>
                  {fixed(d * 1000, 1)} <span>{values.kept[i] ? '内' : '外'}</span>
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
  const report: Report = {
    headline: '許容内は' + kept + '本。' + bottles.filter((_, i) => r.kept[i]).join('・') + '。',
    advice:
      (kept === 3
        ? '三本を見せるなら、この条件で縞が分かれるか出力して確かめる。'
        : '三本とも残すには、瓶の間隔を詰めるか、絞り値を大きくする。中央だけを際立たせたい場合は、両隣の値も確認する。') +
      ' 判定は丸める前の数値を使用。',
    settings:
      lens +
      ' mm・f/' +
      f +
      '、主平面から ' +
      mm(s) +
      ' に合焦。前後に各' +
      spacing +
      ' cm。許容錯乱円は像面で直径 ' +
      limit +
      ' µm。単レンズの近似で、内・外は設定した許容範囲に対する判定。',
    stats: [
      ['近点', mm(r.near)],
      ['遠点', mm(r.far)],
      ['手前のぼけ', fixed(r.widths[0] * 1000, 1) + ' µm'],
      ['奥のぼけ', fixed(r.widths[2] * 1000, 1) + ' µm'],
    ],
    print: table,
  };
  return (
    <Bench
      {...props}
      settings={opts}
      report={report}
      extra={
        <div className="fn-explain">
          <div>
            <h3>判定の基準</h3>
            <p>
              ぼけの直径 ＝ f² × |s − u| ÷ (N × u × (s −
              f))。fは焦点距離、sは合焦距離、uは各瓶の距離、Nは絞り値です。長さをmmで揃えて計算し、表示時にµmへ換算します。
            </p>
          </div>
          <div>
            <h3>露光を揃えて撮る</h3>
            <p>
              光とISOを固定し、三脚で静物を撮ります。f/2.8を基準にすると、今の絞りで露光時間は約{' '}
              {fixed((f / 2.8) ** 2, 2)} 倍。実写では透過率の違いもあるため、カードの明るさを照合します。
            </p>
          </div>
        </div>
      }
    >
      <div className="fn-layout">
        <div>
          <figure className="fn-bottles">
            <img src={SCENES[3].image} alt={SCENES[3].altJa} />
            <figcaption>AI生成の構図例。絞りに応じて変わるのは下の計算表です。</figcaption>
          </figure>
          {table}
        </div>
        <div className="fn-controls">
          <h2>中央の瓶に合わせる</h2>
          <div className="fn-split-select">
            <Choice
              label="焦点距離"
              value={lens}
              items={[35, 50, 85].map((n) => [n, n + ' mm'])}
              onChange={(n) => opts.change([n, ten, cm, spacing, limit])}
            />
            <Choice
              label="絞り"
              value={ten}
              items={[20, 28, 40, 56, 80, 110, 160].map((n) => [n, 'f/' + n / 10])}
              onChange={(n) => opts.change([lens, n, cm, spacing, limit])}
            />
          </div>
          <Range
            label="中央までの距離"
            value={cm}
            min={80}
            max={500}
            display={mm(s)}
            onChange={(n) => opts.change([lens, ten, n, spacing, limit])}
          />
          <Range
            label="瓶の前後間隔"
            value={spacing}
            min={5}
            max={50}
            display={spacing + ' cm'}
            onChange={(n) => opts.change([lens, ten, cm, n, limit])}
          />
          <Choice
            label="許容錯乱円の直径"
            value={limit}
            items={[10, 20, 30].map((n) => [n, n + ' µm'])}
            onChange={(n) => opts.change([lens, ten, cm, spacing, n])}
          />
          <p>「内」は設定値以下、「外」は設定値を超えた瓶です。見せる大きさと距離によって基準を変えます。</p>
        </div>
      </div>
    </Bench>
  );
}
const channel = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
const paint = (rgb: number[]) => 'rgb(' + rgb.map(channel).join(',') + ')';
const difference = (a: number[], b: number[]) => Math.max(...a.map((n, i) => Math.abs(n - b[i])));

export function Color(props: LabProps) {
  const opts = useSettings(
    props,
    [0, 18, 12, 0],
    [
      [0, 1],
      [0, 48],
      [-36, 36],
      [0, 1],
    ],
  );
  const [match, cast, look, different] = opts.values;
  // Deliberately simple code-value arithmetic. Corrections are derived
  // from the grey alone. The warm patch in C models a second illuminant.
  const offsets = [
    [0, 0, 0],
    [cast, -4, -cast],
    [-cast, 6, Math.round(cast / 2)],
  ];
  const grade = [look, 0, -look];
  const patches = [
    [128, 128, 128],
    [174, 97, 40],
    [232, 221, 188],
  ];
  const cuts = offsets.map((delta, i) => {
    const raw = patches.map((rgb, j) =>
      rgb.map((n, k) => n + delta[k] + (different && i === 2 && j === 1 ? [25, 8, -14][k] : 0)),
    );
    const input = raw.map((rgb) => rgb.map(channel));
    const adjusted = input.map((rgb) => rgb.map((n, k) => n + (match ? 128 - input[0][k] : 0)));
    const processed = adjusted.map((rgb) => rgb.map((n, k) => n + grade[k]));
    const output = processed.map((rgb) => rgb.map(channel));
    const clipped = [...raw, ...processed].flat().some((n) => n < 0 || n > 255);
    return { input, output, clipped };
  });
  const residual = (patch: number) =>
    Math.max(...cuts.map((c) => difference(c.output[patch], cuts[0].output[patch])));
  const clip = cuts.filter((c) => c.clipped).length;
  const samples = (
    <div className="fn-patches">
      {cuts.map((c, i) => (
        <figure key={i}>
          <svg
            role="img"
            viewBox="0 0 200 170"
            aria-label={
              'カット' +
              'ABC'[i] +
              '。上は基準パッチ、下は瓶とラベルの例。仕上げ後のRGBは' +
              c.output.map((a) => a.join(' ')).join('、') +
              '。'
            }
          >
            <rect width="200" height="170" fill={paint(c.output[0])} />
            <path d="M48 170V96Q48 82 81 65V38H119V65Q152 82 152 96V170Z" fill={paint(c.output[1])} />
            <rect x="60" y="102" width="80" height="58" fill={paint(c.output[2])} />
            <circle cx="100" cy="130" r="14" fill={paint(c.output[1])} />
          </svg>
          <figcaption>
            {['A 基準', 'B 窓辺', 'C ' + (different ? '混合光' : '窓辺')][i]}
            <small>{c.output[0].join(' / ')}</small>
            {c.clipped && <b>範囲外あり</b>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
  const report: Report = {
    headline: !match
      ? '同じ仕上げをかけても、元のずれが残る。'
      : different
        ? '灰色が揃っても、瓶に別の光が残る。'
        : clip
          ? '灰色は揃った。範囲外の色を点検する。'
          : '基準に合わせてから、共通の仕上げをかける。',
    advice: !match
      ? '基準パッチのRGBをAに揃えてから、同じ仕上げで比較する。'
      : different
        ? 'カットCでは瓶だけ別の光を受けている。照明の意図を確かめてから、局所調整の要否を決める。'
        : clip
          ? '入力か出力で0〜255の外に出た色がある。ラベルの階調を元データで確認する。'
          : '三色の値が揃っている。実際の素材でも明部と暗部、顔や商品の色を別々に照合する。',
    settings:
      'sRGBの8 bit符号値の例。' +
      (match ? '灰色を128に揃えた後、' : '調整せず、') +
      '共通の仕上げでRGBに [' +
      grade.join(', ') +
      '] を加える。偏りの設定 ' +
      cast +
      '。図の数値は仕上げ後の灰色。差はAを基準にした最大のチャンネル差。',
    stats: [
      ['灰色の差', String(residual(0))],
      ['瓶の差', String(residual(1))],
      ['ラベルの差', String(residual(2))],
      ['範囲外を含む画', clip + ' / 3'],
    ],
    alert: clip > 0,
    print: samples,
  };
  return (
    <Bench
      {...props}
      settings={opts}
      report={report}
      extra={
        <details className="fn-details">
          <summary>三つのパッチの入出力を読む</summary>
          <table className="fn-depth">
            <caption>左からR・G・B。0〜255に制限した後の値。</caption>
            <thead>
              <tr>
                <th>カット</th>
                <th>箇所</th>
                <th>入力</th>
                <th>出力</th>
              </tr>
            </thead>
            <tbody>
              {cuts.map((c, i) =>
                c.output.map((rgb, j) => (
                  <tr key={i + '-' + j}>
                    <th>{'ABC'[i]}</th>
                    <td>{['灰色', '瓶', '紙'][j]}</td>
                    <td>{c.input[j].join(' ')}</td>
                    <td>{rgb.join(' ')}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
          <p>
            入力で範囲外の値を切り詰めると、後から逆方向に補正しても元の階調は戻りません。実素材では撮影時の色空間、作業空間、表示先と適用した変換の版を分けて記録します。
          </p>
        </details>
      }
    >
      <div className="fn-layout">
        <figure>
          {samples}
          <figcaption className="fn-legend">
            仕上げ後の灰色・瓶・紙。数値は灰色のRGBです。画面用の符号値を足し引きする練習で、RAW現像や光量のシミュレーションには使えません。
          </figcaption>
        </figure>
        <div className="fn-controls">
          <h2>基準の一枚から揃える</h2>
          <Buttons
            label="仕上げの順序"
            options={['そのまま仕上げ', '揃えて仕上げ']}
            index={match}
            select={(i) => opts.change([i, cast, look, different])}
          />
          <Range
            label="入力の赤・青の偏り"
            value={cast}
            min={0}
            max={48}
            display={String(cast)}
            onChange={(i) => opts.change([match, i, look, different])}
          />
          <Range
            label="仕上げの赤加算・青減算"
            value={look}
            min={-36}
            max={36}
            display={String(look)}
            onChange={(i) => opts.change([match, cast, i, different])}
          />
          <Choice
            label="カットCの条件"
            value={different}
            items={[
              [0, '同じ光'],
              [1, '瓶だけ別の光'],
            ]}
            onChange={(i) => opts.change([match, cast, look, i])}
          />
        </div>
      </div>
    </Bench>
  );
}
const tints = [
  [167, 62, 36],
  [38, 87, 115],
  [89, 108, 55],
];
const names = ['赤褐色', '青', '緑'];
export function Glaze(props: LabProps) {
  const opts = useSettings(
    props,
    [45, 0, 0],
    [
      [0, 100],
      [0, 2],
      [0, 1],
    ],
  );
  const [alpha, tint, contrast] = opts.values;
  const greys = contrast ? [96, 114, 128, 138, 144, 146] : [40, 105, 155, 190, 210, 220];
  const row = (a: number) => greys.map((g) => tints[tint].map((n) => channel((g * (100 - a) + n * a) / 100)));
  const middle = row(alpha);
  const steps = middle.slice(1).map((rgb, i) => difference(rgb, middle[i]));
  const chart = (
    <div className="fn-grey">
      {[0, alpha, 100].map((a, i) => (
        <div key={i}>
          <span>{['下地', '上塗り ' + a + '%', '全面'][i]}</span>
          <div>
            {row(a).map((rgb, j) => (
              <i key={j} style={{ backgroundColor: paint(rgb) }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
  const report: Report = {
    headline:
      alpha === 100
        ? '上の色だけが残り、五つの境界が消える。'
        : alpha === 0
          ? '下地の六段階をそのまま見る。'
          : '上塗りの帯を左から見て、どこまで境界を拾えるか。',
    advice:
      '最初に肉眼で見えた境界の数を控え、あとから符号値の差と比べる。実物は同じ下地に試し塗りし、光と乾燥時間を揃えて見直す。',
    settings:
      '6段の灰色の上に' +
      names[tint] +
      'を' +
      alpha +
      '%合成。下地の値 ' +
      greys.join(' / ') +
      '。上段は下地、中段は設定した比率、下段は100%。数字はsRGBの8 bit符号値。絵具の配合比には使えません。',
    stats: [
      ['上の色', names[tint]],
      ['上塗りの比率', alpha + '%'],
      ['左端の境界差', String(steps[0])],
      ['右端の境界差', String(steps[4])],
    ],
    print: chart,
  };
  return (
    <Bench
      {...props}
      settings={opts}
      report={report}
      extra={
        <details className="fn-details">
          <summary>五つの境界の差と、実物への置き換え方</summary>
          <p>
            左から {steps.join('、')}
            。同じ境界でRGBの三つの差を取り、最大の値を表示します。光学的な色差や人の見える限界を示す値ではありません。
          </p>
          <p>
            式は下地 × (1 − α) ＋ 上の色 × α。αは {fixed(alpha / 100)}{' '}
            です。実物では透明水彩と不透明水彩を別の帯に塗り、乾燥後に判別できる境界を記録してください。
          </p>
        </details>
      }
    >
      <div className="fn-layout">
        <figure>
          {chart}
          <figcaption className="fn-legend">
            下地を固定し、画面上で色を重ねます。段の境目を左から指で追い、見分けられなくなった所を探します。
          </figcaption>
        </figure>
        <div className="fn-controls">
          <h2>上の色を重ねる</h2>
          <Buttons
            label="上に重ねる色"
            options={names}
            index={tint}
            select={(i) => opts.change([alpha, i, contrast])}
          />
          <Range
            label="上の色の比率"
            min={0}
            max={100}
            value={alpha}
            display={alpha + '%'}
            onChange={(n) => opts.change([n, tint, contrast])}
          />
          <Choice
            label="下地の段差"
            value={contrast}
            items={[
              [0, '広い明暗差'],
              [1, '近い灰色同士'],
            ]}
            onChange={(n) => opts.change([alpha, tint, n])}
          />
          <p>画面の明るさも記録して、同じ場所で比較します。</p>
        </div>
      </div>
    </Bench>
  );
}
