import { useEffect, useRef, useState } from 'react';
import { ambience } from '../SplitEdit';
import {
  Buttons,
  Bench,
  Choice,
  Range,
  saveCsv,
  saveFile,
  useSettings,
  type LabProps,
  type Report,
} from './tools';
import { fixed, frameId, signed, rates, audioTiming, slowMotion } from './model';

// Render the same cut we audition. No device or external samples are used.
function pcmWave(hz: number, cut: number) {
  const pcm = ambience(hz, cut);
  const buffer = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buffer);
  const tag = (i: number, t: string) => [...t].forEach((c, j) => v.setUint8(i + j, c.charCodeAt(0)));
  tag(0, 'RIFF');
  v.setUint32(4, buffer.byteLength - 8, true);
  tag(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, hz, true);
  v.setUint32(28, hz * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  tag(36, 'data');
  v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((n, i) => v.setInt16(44 + 2 * i, Math.round(Math.max(-1, Math.min(1, n)) * 32767), true));
  return new Blob([buffer], { type: 'audio/wav' });
}

function Tracks({ imageTime, audioTime, time }: { imageTime: number; audioTime: number; time?: number }) {
  const row = (s: number, y: number, a: string, b: string) => {
    const x = 100 * s + 48;
    return (
      <g>
        <rect x="48" y={y} width={s * 100} height="30" fill="#265350" />
        <rect x={x} y={y} width={600 - s * 100} height="30" fill="#944223" />
        {s > 0.62 && (
          <text x="56" y={y + 21} fill="white">
            {a}
          </text>
        )}
        {s < 5.38 && (
          <text x="640" y={y + 21} textAnchor="end" fill="white">
            {b}
          </text>
        )}
        <path d={'M' + x + ' ' + (y - 4) + 'v38'} stroke="white" strokeWidth="2.5" />
      </g>
    );
  };
  return (
    <svg
      role="img"
      className="fn-tracks"
      viewBox="0 0 670 116"
      aria-label={
        '6秒の図。画の切り替えは' + fixed(imageTime, 4) + '秒、音の切り替えは' + fixed(audioTime, 5) + '秒。'
      }
      fontSize="17"
    >
      <rect width="670" height="116" fill="#f6f1e9" />
      <g fill="#273732">
        {Array.from({ length: 7 }, (_, i) => (
          <text key={i} x={48 + i * 100} y="21" textAnchor="middle">
            {i}s
          </text>
        ))}
        <text x="14" y="52">
          画
        </text>
        <text x="14" y="93">
          音
        </text>
      </g>
      {row(imageTime, 31, '待合室', 'ホーム')}
      {row(audioTime, 72, '時計', '列車')}
      {time !== undefined && <path d={'M' + (48 + time * 100) + ' 23v86'} stroke="#eac75c" strokeWidth="4" />}
    </svg>
  );
}

type Timing = ReturnType<typeof audioTiming>;
function Audition({ props, t, hz }: { props: LabProps; t: Timing; hz: number }) {
  const [time, setTime] = useState(0);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const src = useRef('');
  const tick = useRef(0);
  const audio = useRef<HTMLAudioElement>(null);
  const study = props.entry.study!;
  const image = time < t.imageTime ? study.priorFrame! : study;
  useEffect(() => {
    const element = audio.current!;
    const hide = () => {
      if (document.hidden) element.pause();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      element.pause();
      document.removeEventListener('visibilitychange', hide);
      cancelAnimationFrame(tick.current);
      if (src.current) URL.revokeObjectURL(src.current);
    };
  }, []);
  function prepare() {
    const url = URL.createObjectURL(pcmWave(hz, t.audioTime));
    src.current = url;
    setReady(true);
    const a = audio.current!;
    a.src = url;
    void a.play().catch(() => setError(true));
  }
  return (
    <div className="fn-monitor">
      <div className="fn-audition">
        <img src={image.image} alt={image.altJa} />
        <span>
          {time < t.imageTime ? '待合室' : 'ホーム'}　／　{time < t.audioTime ? '時計' : '列車'}　
          {fixed(time)} s
        </span>
      </div>
      <Tracks imageTime={t.imageTime} audioTime={t.audioTime} time={time} />
      <div className="fn-sound">
        {!ready && (
          <button className="primary" onClick={prepare}>
            音つきで試す
          </button>
        )}
        <audio
          controls
          hidden={!ready}
          aria-label="時計から列車へ、6秒の合成環境音"
          ref={audio}
          onError={() => setError(true)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onPlay={(e) => {
            setError(false);
            cancelAnimationFrame(tick.current);
            const a = e.currentTarget;
            function draw() {
              if (!a.paused && a.isConnected) {
                setTime(a.currentTime);
                tick.current = requestAnimationFrame(draw);
              }
            }
            draw();
          }}
        />
        <button
          className="fn-action"
          onClick={() =>
            saveFile('Miramenta-CN015-' + hz + 'Hz-S' + t.sample + '.wav', pcmWave(hz, t.audioTime))
          }
        >
          WAVを保存
        </button>
      </div>
      {error && <p role="alert">この端末で音を再生できません。WAVを保存して確認できます。</p>}
    </div>
  );
}
const half = (i: number) => Math.round(rates[i].num / rates[i].den / 2);
const splitDefault = [1, 72, 48000, -500, 0];

function Cues({ settings }: { settings: ReturnType<typeof useSettings> }) {
  const [rate, cut, hz, amount, unit] = settings.values;
  const size = Math.abs(amount) || (unit ? half(rate) : 500);
  const set = [-size, 0, size].map((offset) => audioTiming(rate, cut, hz, offset, !!unit));
  const csv = [
    [
      'CN-015_計算例',
      'fps_分子',
      'fps_分母',
      '音声_Hz',
      '画の切点_コマ_0起点',
      '音の指定位置_コマ',
      '指定差_ms',
      'フェード中心_サンプル_0起点',
      'フェード中心_秒',
      '丸め誤差_us',
      'フェード長_ms',
      '聴取時刻_秒',
      'メモ',
    ],
    ...set.map((c) => [
      c.name,
      c.rate.num,
      c.rate.den,
      hz,
      cut,
      fixed(c.fraction, 6),
      fixed(c.offset * 1000, 6),
      c.sample,
      fixed(c.audioTime, 9),
      fixed(c.errorMicros, 4),
      10,
      '',
      '',
    ]),
  ]
    .map((row) => row.join(','))
    .join('\r\n');
  return (
    <div className="fn-review">
      <h2>画を固定して三案を比べる</h2>
      <table className="fn-gridtable fn-options">
        <caption>
          {rates[rate].label} fps・{hz / 1000} kHz　／　画は {frameId(cut)} で切り替え
        </caption>
        <thead>
          <tr>
            <th>案</th>
            <th>指定差</th>
            <th>音の指定位置</th>
            <th>音の中心</th>
            <th>開始からの秒数</th>
            <th>画と音の重なり</th>
          </tr>
        </thead>
        <tbody>
          {set.map((c, i) => (
            <tr key={i} data-selected={Math.sign(amount) + 1 === i}>
              <th>
                <button
                  aria-label={c.name + '案を使う'}
                  aria-pressed={Math.sign(amount) + 1 === i}
                  onClick={() => settings.change([rate, cut, hz, (i - 1) * size, unit])}
                >
                  {['J', '同時', 'L'][i]}
                </button>
              </th>
              <td data-label="指定差">{signed(c.offset * 1000, 2)} ms</td>
              <td data-label="音の指定位置">{Number(fixed(c.fraction, 4))} コマ</td>
              <td data-label="音の中心">{c.sample} サンプル</td>
              <td data-label="開始からの秒数">{fixed(c.audioTime, 6)} s</td>
              <td data-label="画と音の重なり">{['待合室に列車', '同時に変更', 'ホームに時計'][i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fn-legend">
        指定したずれの長さを前後に振った例です。同時を選択中は半秒相当で比較します。短い区間では図の中の文字を省略します。
      </p>
      <button
        className="fn-action"
        onClick={() => saveCsv('Miramenta-CN015-' + rates[rate].label + 'fps-' + hz + 'Hz.csv', csv)}
      >
        三案の切点表をCSVで保存
      </button>
      <p>
        24.000
        fps・6秒なら先頭はF000、最終コマはF143。F144は区間の終端です。フェードの中心と聞き取れた瞬間を別々に控え、音が別の台詞を隠さないか確認します。
      </p>
    </div>
  );
}

export function Split(props: LabProps) {
  const opts = useSettings(
    props,
    splitDefault,
    [[0, rates.length - 1], [36, 120], { options: [44100, 48000, 96000] }, [-500, 500], [0, 1]],
    ([rate, , , offset, unit]) => !unit || Math.abs(offset) <= half(rate),
  );
  const [rate, cut, hz, amount, unit] = opts.values;
  const t = audioTiming(rate, cut, hz, amount, !!unit);
  const max = unit ? half(rate) : 500;
  const onBoundary = Math.abs(t.fraction - Math.round(t.fraction)) < 1e-9;
  const soundAt = onBoundary ? frameId(Math.round(t.fraction)) : fixed(t.fraction, 4) + ' コマ';
  const delta = signed(t.offset * 1000, 3) + ' ms';
  const rateName = ['24000/1001', '24', '25', '30000/1001', '30', '50', '60'][rate];
  const report: Report = {
    headline:
      t.name +
      '　' +
      (amount === 0
        ? '画と音の切点を揃える。'
        : amount < 0
          ? '待合室に列車の音が入る。'
          : 'ホームに時計の音が残る。'),
    settings:
      '0起点・6秒。' +
      rateName +
      ' fps、' +
      hz +
      ' Hz、モノラル。画 ' +
      frameId(cut) +
      '（' +
      fixed(t.imageTime, 5) +
      ' 秒）。音は10 msの直線フェードの中心。指定 ' +
      (unit ? signed(amount, 0) + 'コマ' : delta) +
      '。音の丸め誤差 ' +
      signed(t.errorMicros, 2) +
      ' µs。',
    stats: [
      ['画の切点', frameId(cut)],
      ['音の指定位置', soundAt],
      ['音の中心', t.sample + ' サンプル'],
      ['画からの指定差', delta],
    ],
    advice:
      (onBoundary
        ? '指定した音の中心は映像のコマ境界。'
        : '指定した音の中心はコマの途中。整数コマに寄せると時間差が変わります。') +
      ' 音声は先頭からの絶対位置を最も近いサンプルに丸めます。',
    print: <Tracks imageTime={t.imageTime} audioTime={t.audioTime} />,
  };
  const changeMode = (i: number) => {
    const value = Math.abs(t.offset) * (i ? t.fps : 1000);
    opts.change([rate, cut, hz, Math.sign(amount) * Math.min(i ? half(rate) : 500, Math.round(value)), i]);
  };
  return (
    <Bench
      {...props}
      report={report}
      settings={opts}
      extra={
        <>
          <Cues settings={opts} />
          <div className="fn-explain">
            <div>
              <h3>秒からサンプルへ</h3>
              <p>{report.settings}</p>
              <p>
                画の時刻に指定差を足し、サンプルレートを掛けて1回だけ丸めます。ちょうど半サンプルなら後の位置に揃えます。音の中心は先頭から{' '}
                {fixed(t.audioTime, 6)} 秒です。タイムコードの番号とは別に数えます。
              </p>
            </div>
            <div>
              <h3>聞こえ方を確かめる</h3>
              <p>
                作例はAI生成の静止画と合成した環境音です。WAVは選択したレートの16 bit
                PCM。端末の音と画の遅延は補正していません。納品の確認には編集ソフトで波形と切点を照合します。
              </p>
            </div>
          </div>
        </>
      }
    >
      <div className="fn-layout">
        <Audition key={opts.values.join()} props={props} t={t} hz={hz} />
        <div className="fn-controls">
          <h2>音の切点を移す</h2>
          <Buttons
            label="音の切点"
            options={['J 先行', '同時', 'L 残す']}
            index={Math.sign(amount) + 1}
            select={(i) => opts.change([rate, cut, hz, (i - 1) * max, unit])}
          />
          <Buttons label="調整単位" options={['ミリ秒', 'コマ']} index={unit} select={changeMode} />
          <Range
            label="音のずれ"
            value={amount}
            min={-max}
            max={max}
            display={unit ? signed(amount, 0) + ' コマ' : signed(amount, 0) + ' ms'}
            onChange={(x) => opts.change([rate, cut, hz, x, unit])}
          />
          <Range
            label="画が切り替わるコマ"
            value={cut}
            min={36}
            max={120}
            display={frameId(cut)}
            onChange={(x) => opts.change([rate, x, hz, amount, unit])}
          />
          <div className="fn-split-select">
            <Choice
              label="映像 fps"
              value={rate}
              items={rates.map((r, i) => [i, r.label])}
              onChange={(i) =>
                opts.change([
                  i,
                  cut,
                  hz,
                  unit ? Math.sign(amount) * Math.min(half(i), Math.abs(amount)) : amount,
                  unit,
                ])
              }
            />
            <Choice
              label="音声 kHz"
              value={hz}
              items={[
                [44100, '44.1'],
                [48000, '48'],
                [96000, '96'],
              ]}
              onChange={(x) => opts.change([rate, cut, x, amount, unit])}
            />
          </div>
          <p>
            J・Lは±500
            ms、コマ指定は半秒に最も近い整数まで。単位の変更時は近い値に丸め、範囲を超える場合は端に揃えます。
          </p>
        </div>
      </div>
    </Bench>
  );
}
const capture = [48, 60, 96, 120, 240];
const delivery = [24, 25, 30];

function SourceStrip({ indices }: { indices: number[] }) {
  return (
    <div className="fn-contact">
      {indices.map((source, i) => (
        <figure key={i}>
          <svg viewBox="0 0 95 69" aria-hidden="true">
            <rect width="95" height="69" fill="#233936" />
            <g stroke="#65817e">
              {[15, 30, 45, 60, 75].map((x) => (
                <path key={x} d={'M' + x + ' 0v69'} />
              ))}
            </g>
            <circle cx="47" cy="34" r="24" stroke="#e7dfc9" fill="none" />
            <path
              d="M47 34V13"
              stroke="#ffb28d"
              strokeWidth="5"
              transform={'rotate(' + source * 11 + ' 47 34)'}
            />
            <circle cx="47" cy="34" r="4" fill="#f7f4e8" />
          </svg>
          <figcaption>{frameId(source)}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function Slow(props: LabProps) {
  const opts = useSettings(
    props,
    [96, 24, 1, 1, 1],
    [{ options: capture }, { options: delivery }, [1, 4], [0, 1], [0, 1]],
  );
  const [input, output, secs, baked, changed] = opts.values;
  const plan = slowMotion(input, output, secs, !!baked, !!changed);
  const correct = !!baked !== !!changed;
  const speed = fixed((100 * output) / input, 3).replace(/\.?0+$/, '') + '%';
  const report: Report = {
    headline: correct
      ? '撮影した全コマを一度ずつ使う。'
      : baked
        ? 'すでに遅い素材を、もう一度減速している。'
        : '通常速度のまま、撮影コマを間引く。',
    advice: correct
      ? '取り込みと速度指定のどちらか一方でスローにしている。先頭と末尾だけでなく、中間の元コマ番号も確かめる。'
      : baked
        ? 'ファイルはすでに' +
          output +
          ' fpsで再生される。追加した速度変更を外し、' +
          fixed(plan.ideal) +
          '秒に戻す。'
        : 'すべての瞬間を見せたい場合は、素材を' +
          output +
          ' fpsと解釈するか、速度を' +
          speed +
          'に設定する。',
    stats: [
      ['撮影数', plan.count + ' コマ'],
      ['取り込み時', fixed(plan.imported, 3) + ' 秒'],
      ['編集後の理論尺', fixed(plan.duration, 3) + ' 秒'],
      ['全コマ1回の尺', fixed(plan.ideal, 3) + ' 秒'],
    ],
    settings:
      '撮影 ' +
      input +
      ' fps × ' +
      secs +
      '秒、ファイル ' +
      (baked ? output : input) +
      ' fps。出力 ' +
      output +
      ' fps、速度 ' +
      (changed ? speed : '100%') +
      '。図は出力の冒頭8コマに当たる素材番号。各時刻で直前または同時の素材を表示。補間なし。',
    alert: !correct,
  };
  const step = input / output / (baked ? plan.factor : 1) / (changed ? plan.factor : 1);
  const sourceAt = (i: number) => Math.min(plan.count - 1, Math.floor(i * step + 1e-8));
  const strip = <SourceStrip indices={Array.from({ length: 8 }, (_, i) => sourceAt(i))} />;
  report.print = strip;
  function saveFrames() {
    const rows = Array.from({ length: Math.ceil(plan.duration * output - 1e-8) }, (_, i) => [
      i,
      fixed(i / output, 8),
      sourceAt(i),
      fixed(sourceAt(i) / input, 8),
      input,
      output,
      secs,
      baked ? output : input,
      changed ? fixed((output / input) * 100, 6) : 100,
    ]);
    const header = [
      '出力コマ_0起点',
      '出力_秒',
      '撮影素材コマ_0起点',
      '撮影時刻_秒',
      '収録_fps',
      '出力_fps',
      '収録尺_秒',
      '解釈_fps',
      '速度_pct',
    ];
    saveCsv(
      'Miramenta-CN039-' + input + 'to' + output + '.csv',
      [header, ...rows].map((row) => row.join(',')).join('\r\n'),
    );
  }
  return (
    <Bench
      {...props}
      settings={opts}
      report={report}
      extra={
        <div className="fn-csv">
          <button className="fn-action" onClick={saveFrames}>
            全コマの対応表をCSVで保存
          </button>
          <span>0起点。編集後の理論尺より前に始まるコマをすべて記録。</span>
        </div>
      }
    >
      <div className="fn-layout">
        <div className="fn-time-study">
          <h2>冒頭8コマの素材番号</h2>
          {strip}
          <p className="fn-legend">
            針は素材の1コマごとに11°進む模式図。連番、同じ番号の繰り返し、番号の飛びを見分けます。
          </p>
          <div className="fn-durations">
            {[
              ['全コマ1回', plan.ideal],
              ['編集後', plan.duration],
            ].map(([name, duration]) => (
              <div key={name}>
                <span>
                  {name}　{fixed(Number(duration), 3)} s
                </span>
                <i style={{ width: (100 * Number(duration)) / Math.max(plan.ideal, plan.duration) + '%' }} />
              </div>
            ))}
          </div>
          <p className="fn-legend">
            速度は計算上の比を使います。端数コマは編集ソフトで処理が異なります。図はフレーム保持、音声と補間は計算外です。
          </p>
        </div>
        <div className="fn-controls">
          <h2>取り込みと速度を分ける</h2>
          <div className="fn-split-select">
            <Choice
              label="撮影 fps"
              value={input}
              items={capture.map((n) => [n, String(n)])}
              onChange={(n) => opts.change([n, output, secs, baked, changed])}
            />
            <Choice
              label="出力 fps"
              value={output}
              items={delivery.map((n) => [n, String(n)])}
              onChange={(n) => opts.change([input, n, secs, baked, changed])}
            />
          </div>
          <Range
            label="収録時間"
            value={secs}
            min={1}
            max={4}
            display={secs + ' 秒'}
            onChange={(n) => opts.change([input, output, n, baked, changed])}
          />
          <Choice
            label="ファイルの再生レート"
            value={baked}
            items={[
              [0, input + ' fps（等速）'],
              [1, output + ' fps（変換済み）'],
            ]}
            onChange={(n) => opts.change([input, output, secs, n, changed])}
          />
          <Choice
            label="編集で指定する速度"
            value={changed}
            items={[
              [0, '100%'],
              [1, speed + ' に減速'],
            ]}
            onChange={(n) => opts.change([input, output, secs, baked, n])}
          />
        </div>
      </div>
    </Bench>
  );
}
