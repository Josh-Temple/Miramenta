import { useEffect, useRef, useState } from 'react';
import { fixed, signed, type DollyPlan } from './model';
import { Buttons, Range, saveCsv } from './tools';

// Keep only the numerical marks in the parent. Image bytes never enter
// a URL hash, a form submission, storage, the printable sheet or an export.
type Measurement = { width: number; height: number; left: number; right: number };
type Photo = { url: string; width: number; height: number };
type Edge = 0 | 1;
const edges = ['左端', '右端'];

function Target({ title, onMeasure }: { title: string; onMeasure: (point: Measurement | null) => void }) {
  const [photo, setPhoto] = useState<Photo>();
  const [error, setError] = useState('');
  const [marks, setMarks] = useState<[number | null, number | null]>([null, null]);
  const [edge, setEdge] = useState<Edge>(0);
  const url = useRef('');
  const release = () => {
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = '';
  };
  useEffect(() => release, []);
  function clear() {
    release();
    setPhoto(undefined);
    setError('');
    setMarks([null, null]);
    setEdge(0);
    onMeasure(null);
  }
  async function load(file: File) {
    clear();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('JPEG・PNG・WebPの静止画を選んでください。');
      return;
    }
    const src = URL.createObjectURL(file);
    url.current = src;
    const img = new Image();
    img.src = src;
    try {
      await img.decode();
      if (src !== url.current) return;
      if (img.naturalWidth < 4 || img.naturalHeight < 1) throw Error();
      setPhoto({ url: src, width: img.naturalWidth, height: img.naturalHeight });
    } catch {
      if (src !== url.current) return;
      release();
      setError('静止画を読み取れません。別の静止画を選んでください。');
    }
  }
  const max = photo?.width ?? 1;
  const left = marks[0] ?? Math.min(Math.round(max * 0.25), (marks[1] ?? max) - 1);
  const right = marks[1] ?? Math.max(Math.round(max * 0.75), left + 1);
  const active = edge === 0 ? left : right;
  function mark(x: number, advance = false) {
    if (!photo) return;
    const l = edge === 0 ? x : marks[0],
      r = edge === 1 ? x : marks[1];
    if ((l ?? 0) >= (r ?? max) || x < 0 || x > max) {
      setError('左端は右端より左に置いてください。');
      return;
    }
    setError('');
    setMarks([l, r]);
    if (l !== null && r !== null) onMeasure({ left: l, right: r, width: max, height: photo.height });
    if (advance && (l === null || r === null)) setEdge(l === null ? 0 : 1);
  }
  return (
    <fieldset className="fn-target">
      <legend>{title}</legend>
      <input
        aria-label={title + 'の画像を選ぶ'}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (file) void load(file);
        }}
      />
      {error && (
        <p role="alert" className="fn-error">
          {error}
        </p>
      )}
      {photo && (
        <>
          <Buttons
            label={title + 'で測る端'}
            options={edges}
            index={edge}
            select={(v) => setEdge(v as Edge)}
          />
          <button
            type="button"
            className="fn-measure-img"
            aria-label={title + 'の' + edges[edge] + 'を合わせる'}
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              mark(
                e.detail === 0
                  ? active
                  : Math.max(0, Math.min(max, Math.round((max * (e.clientX - box.left)) / box.width))),
                true,
              );
            }}
          >
            <img alt={title + 'に選んだ静止画'} draggable="false" src={photo.url} />
            {[left, right].map((x, i) => (
              <i
                key={i}
                style={{ left: (100 * x) / max + '%' }}
                data-active={edge === i}
                data-set={marks[i] !== null}
              />
            ))}
          </button>
          <Range
            label={title + 'の' + edges[edge]}
            min={edge ? (marks[0] ?? 0) + 1 : 0}
            max={edge ? max : (marks[1] ?? max) - 1}
            value={active}
            display={active + ' px'}
            onChange={(v) => mark(v)}
          />
          <div className="fn-fine">
            <button
              disabled={active <= (edge ? (marks[0] ?? 0) + 1 : 0)}
              onClick={() => mark(active - 1)}
              aria-label={title + 'を左に1ピクセル'}
            >
              −1 px
            </button>
            <button onClick={() => mark(active, true)}>{edges[edge]}を確定</button>
            <button
              disabled={active >= (edge ? max : (marks[1] ?? max) - 1)}
              onClick={() => mark(active + 1)}
              aria-label={title + 'を右に1ピクセル'}
            >
              ＋1 px
            </button>
          </div>
          <p>
            {max} × {photo.height} px　／　左 {marks[0] ?? '未指定'}　右 {marks[1] ?? '未指定'}
          </p>
          <button className="fn-plain" onClick={clear}>
            {title}の画像を外す
          </button>
        </>
      )}
    </fieldset>
  );
}
function Difference({ start, end, plan }: { start: Measurement; end: Measurement; plan?: DollyPlan }) {
  const [edge, setEdge] = useState(1);
  if (start.width !== end.width || start.height !== end.height)
    return (
      <p role="alert" className="fn-error">
        画像の縦横寸法が異なります。同じ設定で書き出した2枚を選んでください。
      </p>
    );
  const a = start.right - start.left,
    b = end.right - end.left;
  const delta = (b / a - 1) * 100;
  const widthError = 2 * edge;
  const low = (Math.max(0, b - widthError) / (a + widthError) - 1) * 100;
  const high = a <= widthError ? Infinity : ((b + widthError) / (a - widthError) - 1) * 100;
  const shift = (end.left + end.right - start.left - start.right) / 2;
  if (!plan) {
    const msg =
      low > 0
        ? '間隔が広くなりました。'
        : high < 0
          ? '間隔が狭くなりました。'
          : '指定した読取幅では、間隔の増減を判別できません。';
    const save = () => {
      const rows = [
        [
          'CN-003_手動計測',
          '画像幅_px',
          '高さ_px',
          '左端_px',
          '右端_px',
          '間隔_px',
          '中点の移動_右正_px',
          '間隔の変化_pct',
          '各端の読取幅_px',
          '下限_pct',
          '上限_pct',
        ],
        ['送り前', start.width, start.height, start.left, start.right, a, 0, 0, edge, '', ''],
        [
          '送り後',
          end.width,
          end.height,
          end.left,
          end.right,
          b,
          shift,
          fixed(delta, 6),
          edge,
          fixed(low, 6),
          Number.isFinite(high) ? fixed(high, 6) : '',
        ],
      ];
      saveCsv('Miramenta-CN003-breathing.csv', rows.map((row) => row.join(',')).join('\r\n') + '\r\n');
    };
    return (
      <div className="fn-difference">
        <div role="status">
          <h3>
            送り前 {a} px → 送り後 {b} px　／　{signed(delta, 2)}%
          </h3>
          <p>
            各端 ±{edge} pxで見積もると {signed(low, 2)}% 〜{' '}
            {Number.isFinite(high) ? signed(high, 2) + '%' : '上限を計算できません'}。{msg}
          </p>
          <p>
            2点の中点は {signed(shift, 1)} px 移動（右が正、読取幅 ±{widthError}{' '}
            px）。カメラのずれや画像の補正も確認します。
          </p>
          <Range
            label="各端の読取幅"
            min={0}
            max={8}
            value={edge}
            display={'±' + edge + ' px'}
            onChange={setEdge}
          />
        </div>
        <button className="fn-action" onClick={save}>
          2枚の数値をCSVで保存
        </button>
      </div>
    );
  }
  const tol = plan.tolerance;
  const state =
    low > tol || high < -tol
      ? '両端の差は仮の許容差を超えます。'
      : low >= -tol && high <= tol
        ? '両端の差は仮の許容差内です。'
        : '読み取り位置で判定が変わります。より大きな目印で再測定してください。';
  const save = () => {
    const rows = [
      [
        'CN-021_手動計測',
        '元画像幅_px',
        '高さ_px',
        '左端_px',
        '右端_px',
        '読み取った幅_px',
        '始点からの変化_pct',
        '計算上の変化_pct',
        '仮の許容差_pct',
        '設定_始点mm',
        '広角端_mm',
        '前進_cm',
      ],
      [
        'F000',
        start.width,
        start.height,
        start.left,
        start.right,
        a,
        0,
        0,
        tol,
        plan.start,
        plan.wide,
        plan.cm,
      ],
      [
        'F095',
        end.width,
        end.height,
        end.left,
        end.right,
        b,
        fixed(delta, 6),
        fixed(plan.end.delta, 6),
        tol,
        plan.start,
        plan.wide,
        plan.cm,
      ],
    ];
    saveCsv('Miramenta-CN021-two-marks.csv', rows.map((r) => r.join(',')).join('\r\n'));
  };
  return (
    <div className="fn-difference">
      <div role="status">
        <h3>
          始点 {a} px → 終点 {b} px　／　{signed(delta, 2)}%
        </h3>
        <p>
          選択した案の予測は {signed(plan.end.delta, 2)}%。{state}
        </p>
        <p>
          左右の指定が各1 pxずつずれたと仮定すると、変化は {signed(low, 2)}% 〜{' '}
          {Number.isFinite(high) ? signed(high, 2) + '%' : '上限を計算できません'}。基準は ±{tol}%。
        </p>
      </div>
      <button className="fn-action" onClick={save}>
        2枚の数値をCSVで保存
      </button>
    </div>
  );
}

export function Measure({ plan }: { plan?: DollyPlan }) {
  const [a, start] = useState<Measurement | null>(null);
  const [b, end] = useState<Measurement | null>(null);
  return (
    <details className="fn-fold fn-measure">
      <summary>
        {plan ? '試写の始点と終点を2枚の画像で測る' : '試写でブリージングを調べる　／　2枚の静止画'}
      </summary>
      {!plan && (
        <p>
          三脚・焦点距離・記録範囲を固定します。同じ奥行きの2点を光軸の左右に置き、ピントだけを送ります。端がぼけるときは、対応する目印の中心に線を合わせて読取幅を広げます。
        </p>
      )}
      <p>
        同じ寸法で書き出した静止画を選び、共通の目印の左端、右端を画像上で順に押します。線の位置はスライダーや1
        pxボタンで調整できます。縦の破線は仮の位置です。
      </p>
      <p className="fn-legend">
        画像はこの画面の中だけで読み込み、送信・保存・印刷しません。JPEG・PNG・WebPの静止画に対応。切り抜きや補正は2枚で揃えてください。
      </p>
      <div className="fn-explain">
        <Target title={plan ? '始点' : '送り前'} onMeasure={start} />
        <Target title={plan ? '終点' : '送り後'} onMeasure={end} />
      </div>
      {a && b ? (
        <Difference start={a} end={b} plan={plan} />
      ) : (
        <p>両方の画像で左右を指定すると、幅の変化が出ます。</p>
      )}
      <p className="fn-legend">
        {plan
          ? '2枚で確認できるのは移動の両端だけです。途中の最大変化は次の96コマの欄で確認します。'
          : '同じ2点の写る大きさを比べた値です。画角そのものの変化率やレンズだけの特性は確定できません。測定値は上の計算例と独立しています。CSVの上限が空欄の場合は目印の間隔を広げて再測定します。'}
      </p>
    </details>
  );
}
