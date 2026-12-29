import { useId, useMemo, useState } from 'react';
import { BY_ID, pathFor } from '../../data/entries';
import {
  Harbor,
  aim,
  angle,
  fov,
  harborMove,
  home,
  lightX,
  lightY,
  lightZ,
  projector,
  rad,
  ringY,
  ringZ,
  travelKeys,
  type Rig,
  type Setup,
  type TravelKey,
} from '../plates/harbor';
import { Playback, usePlayback } from '../Playback';
import { Icon, CopyButton } from '../Controls';
import { ReaderLink } from '../ReaderLink';

import { createLabDraft } from './draft';
import { standalone } from '../../data/edition';
import { classroomPan } from '../../../studio/pan/classroom-link.mjs';
import { dollyLink } from '../../../studio/plan/field-link.mjs';
import {
  axes,
  readings,
  mark,
  formatMove,
  parseMove,
  interpolate,
  initialMove,
  shootMemo,
  sightline,
  type Move,
} from './move';

function descriptor(rig: Rig) {
  const pixel = projector(rig);
  const ring = pixel(0, ringY, ringZ);
  const tower = pixel(lightX, lightY, lightZ);
  const locate = ({ x, y, d }: ReturnType<typeof pixel>) =>
    d <= 0 || x < 0 || x > 320 || y < 0 || y > 180
      ? '画面外'
      : '左から' + Math.round(x / 3.2) + '％、上から' + Math.round(y / 1.8) + '％';
  return '輪の中心は' + locate(ring) + '。灯台の中央は' + locate(tower) + '。';
}

const lightPosition = {
  outside: '灯台は画面外',
  left: '灯台は右寄り',
  right: '灯台は左寄り',
  lower: '灯台は上寄り',
  raise: '灯台は下寄り',
  forward: '灯台は右寄り',
  inside: '灯台は輪の中',
};

function Monitor({
  setup,
  grid,
  alignment,
}: {
  setup: Setup;
  grid: boolean;
  alignment?: keyof typeof lightPosition;
}) {
  const id = 'rig' + useId().replace(/[^a-z0-9]/gi, '');
  const { rig, openWater } = setup;
  return (
    <div className="viewfinder">
      <div className="plate-frame">
        <svg
          viewBox="0 0 320 180"
          role="img"
          aria-label={openWater ? '船を追うカメラ。手前に杭、奥に灯台。' : descriptor(rig)}
        >
          <Harbor setup={setup} id={id} />
        </svg>
        {grid && <div className="thirds-grid" />}
      </div>
      <div className="view-data mono">
        <span>{rig.lens.toFixed(1)} mm</span>
        <span>水平画角 {fov(rig.lens).toFixed(1)}°</span>
        <span>{alignment ? lightPosition[alignment] : '高さ ' + rig.y.toFixed(2) + ' m'}</span>
      </div>
    </div>
  );
}

function Plan({ setup, side, path }: { setup: Setup; side: boolean; path: Rig[] }) {
  const { rig, openWater } = setup;
  // The two orthographic views use the same scale on both axes within each view.
  const scale = openWater ? 5.5 : 20;
  const baseY = openWater ? 151 : 124;
  const unit = openWater ? 5 : 1;
  const cell = scale * unit;
  const gridX = (side ? 58 : 160) % cell;
  const gridY = (side ? 139 : baseY) % cell;
  const locate = ({ x, y, z }: Rig) =>
    side ? { x: 58 + z * scale, y: 139 - y * scale } : { x: 160 + x * scale, y: baseY - z * scale };
  const { x, y } = locate(rig);
  const route = path.map(locate);
  const routeLine = route.map((p) => p.x + ',' + p.y).join(' ');
  const showPath = route.some((p) => Math.hypot(p.x - route[0].x, p.y - route[0].y) > 3);
  const lateral = route.some((p) => Math.abs(p.x - route[0].x) > 12);
  const half = side ? angle(10.125, rig.lens) : fov(rig.lens) / 2;
  const direction = side ? 90 - rig.tilt : rig.pan;
  const ray = (a: number, r = 380) => x + r * Math.sin(a * rad) + ',' + (y - r * Math.cos(a * rad));
  const pointX = side ? 58 + (openWater ? 24 : ringZ) * scale : 160 + (openWater ? setup.boat : 0) * scale;
  const pointY = side ? 139 - (openWater ? 1 : ringY) * scale : baseY - (openWater ? 24 : ringZ) * scale;
  const guide = side ? '横から見た高さと上下の向き' : '真上から見た位置と左右の向き';
  return (
    <>
      <svg
        viewBox="0 0 320 176"
        className="camera-plan"
        role="img"
        aria-label={guide + '。' + (side ? '傾き ' + mark(rig.tilt, 'tilt') : 'パン ' + mark(rig.pan, 'pan'))}
      >
        <g stroke="var(--rule)" strokeWidth=".7">
          {Array.from({ length: Math.ceil(320 / cell) }, (_, i) => (
            <path key={i} d={'M' + (gridX + i * cell) + ' 0v176M0 ' + (gridY + i * cell) + 'h320'} />
          ))}
        </g>
        <path
          d={'M' + x + ' ' + y + 'L' + ray(direction - half) + 'L' + ray(direction + half) + 'Z'}
          fill="#509ba8"
          opacity=".21"
        />
        <path
          d={'M' + ray(direction - half) + 'L' + x + ' ' + y + 'L' + ray(direction + half)}
          fill="none"
          stroke="var(--muted)"
          strokeWidth=".9"
        />
        <path d={'M' + x + ' ' + y + 'L' + ray(direction)} stroke="var(--fg)" strokeDasharray="5 4" />
        {side ? (
          <path d="M0 139H320" stroke="var(--muted)" />
        ) : (
          !openWater && <path d="M0 16H320" stroke="var(--muted)" />
        )}
        {showPath && (
          <g stroke="var(--accent)" strokeWidth="2.25">
            <polyline points={routeLine} fill="none" strokeDasharray="3 2" />
            <circle cx={route[0].x} cy={route[0].y} r="3" fill="var(--raised)" />
            <circle cx={route.at(-1)!.x} cy={route.at(-1)!.y} r="3" fill="var(--accent)" />
          </g>
        )}
        <circle cx={pointX} cy={pointY} r="6" fill="var(--raised)" stroke="var(--accent)" strokeWidth="3" />
        <text x={pointX + 12} y={pointY + 4}>
          {openWater ? '船' : '浮き輪'}
        </text>
        <g transform={'translate(' + x + ' ' + y + ') rotate(' + direction + ')'}>
          <path d="M-9 0H9V12H-9Z" fill="currentColor" />
          <path d="M-5 0L-7-6H7L5 0Z" fill="currentColor" />
        </g>
        <text x={side ? x - 13 : x + 17} y={side || lateral ? y - 16 : y + 6}>
          {side ? rig.y.toFixed(2) + ' m' : 'カメラ'}
        </text>
        <text x="11" y="166">
          1マス　{unit} m
        </text>
        <text x="309" y="166" textAnchor="end">
          {side ? '横から' : '真上から'}
        </text>
      </svg>
      <p className="muted">
        青は{side ? '縦' : '横'}の画角。{showPath && '赤い点線は移動の軌跡。'}
        {side ? '上向きが＋。' : '海が上、右向きが＋。'}
      </p>
    </>
  );
}

export function DollyExercise() {
  const [z, setZ] = useState(0);
  const [sync, setSync] = useState(true);
  const rig = { ...home, z, lens: sync ? home.lens * (1 - z / 4) : 35 };
  const ratio = ((rig.lens / 35) * 4) / (4 - z);
  const tower = ((rig.lens / 35) * lightZ) / (lightZ - z);
  return (
    <div className="dolly-study">
      <Monitor setup={{ rig, boat: -8.4 }} grid={false} />
      <div className="lab-controls">
        <button onClick={() => setZ(-1.6)}>後退</button>
        <input
          type="range"
          min="-1.6"
          max="1.6"
          step=".05"
          value={z}
          onChange={(e) => setZ(+e.target.value)}
          aria-label="カメラの前後移動"
          aria-valuetext={'輪まで' + (4 - z).toFixed(2) + ' m'}
        />
        <button onClick={() => setZ(1.6)}>前進</button>
      </div>
      <div className="lab-controls">
        <label>
          <input type="checkbox" checked={sync} onChange={(e) => setSync(e.target.checked)} />{' '}
          ズームで輪の大きさを保つ
        </label>
        <button onClick={() => setZ(0)}>始点</button>
      </div>
      <p className="rig-stats">
        輪まで {(4 - z).toFixed(2)} m　輪の直径 {ratio.toFixed(2)} 倍　灯台の高さ {tower.toFixed(2)} 倍
      </p>
      <p className="muted">
        作例をもとに配置した模式図。始点を1倍として比べています。前へ進み、チェックを外してみましょう。
      </p>
    </div>
  );
}

function MoveControls({
  move,
  change,
  player,
  rig,
  sideView,
}: {
  move: Move;
  change: (move: Move) => void;
  player: ReturnType<typeof usePlayback>;
  rig: Rig;
  sideView: (side: boolean) => void;
}) {
  const endpoint = player.frame === 0 ? 'start' : player.frame === player.last ? 'end' : null;
  const editable = !!endpoint && !player.playing;
  const setRig = (value: Rig) => {
    if (endpoint) change({ ...move, [endpoint]: value });
  };
  const aimed = aim(rig);
  const aimable = Math.abs(aimed.pan) <= 30 && aimed.tilt >= -35 && aimed.tilt <= 15;
  const href = standalone ? '' : new URL('/#cinema/camera/' + formatMove(move), location.href).href;
  return (
    <>
      <div className="move-options">
        <div className="segments" role="group" aria-label="調整する位置">
          <button onClick={() => player.seek(0)} aria-pressed={editable && endpoint === 'start'}>
            始点を調整
          </button>
          <button onClick={() => player.seek(player.last)} aria-pressed={editable && endpoint === 'end'}>
            終点を調整
          </button>
        </div>
        <label>
          <input
            type="checkbox"
            checked={move.smooth}
            onChange={(e) => change({ ...move, smooth: e.target.checked })}
          />{' '}
          緩急をつける
        </label>
      </div>
      <Playback player={player} />
      <div className="rig-sliders">
        {axes.map((axis) => {
          const [name, lo, hi, inc] = readings[axis];
          const value = rig[axis];
          return (
            <label key={axis}>
              <span>
                {name}
                <b>{mark(value, axis)}</b>
              </span>
              <input
                aria-label={name}
                type="range"
                min={lo}
                max={hi}
                step={inc}
                value={value}
                disabled={!editable}
                aria-valuetext={mark(value, axis)}
                onChange={(e) => {
                  setRig({ ...rig, [axis]: Number(e.target.value) });
                  if (axis !== 'lens') sideView(axis === 'tilt' || axis === 'y');
                }}
              />
            </label>
          );
        })}
        <button className="film-button" disabled={!editable || !aimable} onClick={() => setRig(aimed)}>
          輪の中心を向く
        </button>
        <button className="film-button" disabled={!editable} onClick={() => setRig(home)}>
          <Icon name="reset" size={16} />
          初期位置
        </button>
        <p className="muted">
          {!editable
            ? '途中の値を表示中です。始点か終点を選ぶと調整できます。'
            : !aimable
              ? '輪が回転範囲の外です。少し後退するか、高さを戻しましょう。'
              : (endpoint === 'start' ? '始点' : '終点') + 'を調整中。二つの位置を4秒でつなぎます。'}
        </p>
      </div>
      <div className="film-options move-links">
        <CopyButton text={shootMemo(move)} label="撮影メモをコピー" />
        {!standalone && <CopyButton text={href} label="この動きのリンクをコピー" />}
      </div>
    </>
  );
}

const hints = {
  outside: '灯台の中心が画面外です。少し広角にするか、向きを調整してみましょう。',
  left: '灯台は輪より右にあります。カメラをもう少し左へ。',
  right: '灯台は輪より左にあります。カメラを少し右へ。',
  lower: '灯台の中心が穴より上にあります。カメラの高さを少し下げてみましょう。',
  raise: '灯台の中心が穴より下にあります。カメラの高さを少し上げてみましょう。',
  forward: '灯台はまだ輪より右にあります。左端まで来たら、カメラを少し前へ。',
  inside: '灯台の中心が輪の中に入りました。次は「緩急をつける」を切り替えて、重なる瞬間を比べましょう。',
};

export const cameraChoices = travelKeys.map((key, i) => ({ key, entry: BY_ID.get('CN-0' + (17 + i))! }));
const useCameraDraft = createLabDraft<{ move: Move; frame: number; manual: boolean; choice: TravelKey }>();

export function Camera({ initial }: { initial?: string }) {
  const [{ move, frame, manual, choice }, updateDraft] = useCameraDraft(initial, () => ({
    choice: cameraChoices.find((c) => c.entry.id === initial)?.key ?? 'dolly-zoom',
    manual: initial === 'manual' || !!initial?.startsWith('shot~'),
    move: parseMove(initial) ?? initialMove,
    frame: 0,
  }));
  const [side, setSide] = useState(choice === 'tilt-pedestal' || choice === 'crane-rise');
  const [grid, setGrid] = useState(false);
  const [after, setAfter] = useState(true);
  const player = usePlayback(96, 24, frame);
  const { entry } = cameraChoices.find((c) => c.key === choice)!;
  const motion = entry.motion!;
  const path = useMemo(
    () =>
      Array.from({ length: 33 }, (_, i) =>
        manual ? interpolate(move, i / 32) : harborMove(choice, after, i / 32).rig,
      ),
    [manual, move, choice, after],
  );
  const t = player.frame / player.last;
  const setup = manual ? { rig: interpolate(move, t), boat: -8.4 } : harborMove(choice, after, t);
  const { rig } = setup;
  const { x, z, pan, tilt } = rig;
  const alignment = manual ? sightline(rig) : undefined;
  const panShot =
    !manual && (choice === 'pan-reveal' || choice === 'ease-camera')
      ? classroomPan(harborMove(choice, true, 1).rig, after || choice === 'pan-reveal', player.frame)
      : null;
  const staticA = choice === 'pan-reveal' && !after;
  function select(key: string) {
    player.seek(0);
    updateDraft({
      move,
      frame: 0,
      manual: key === 'manual',
      choice: key === 'manual' ? choice : (key as TravelKey),
    });
    if (key !== 'manual') {
      setAfter(true);
      setSide(key === 'tilt-pedestal' || key === 'crane-rise');
    }
  }
  return (
    <section className="film-lab" aria-label="カメラ実習">
      <div className="lab-toolbar">
        <label>
          撮り方
          <select
            aria-label="カメラの動き"
            value={manual ? 'manual' : choice}
            onChange={(e) => select(e.target.value)}
          >
            <option value="manual">自分で設定</option>
            {cameraChoices.map((c) => (
              <option value={c.key} key={c.key}>
                {c.entry.titleJa}
              </option>
            ))}
          </select>
        </label>
        <button className="grid-toggle" onClick={() => setGrid(!grid)} aria-pressed={grid}>
          <Icon name="grid" /> 三分割線
        </button>
      </div>
      <div className="lab-columns">
        <div className="shot-workspace">
          <Monitor setup={setup} grid={grid} alignment={alignment} />
          <div className="shot-controls">
            {manual ? (
              <MoveControls
                move={move}
                change={(next) => updateDraft({ move: next, frame: player.frame, manual, choice })}
                player={player}
                rig={rig}
                sideView={setSide}
              />
            ) : (
              <>
                <div className="segments shot-switch" role="group" aria-label="同じ時刻で条件を変更">
                  {[motion.labelA, motion.labelB].map((label, i) => (
                    <button key={label} aria-pressed={after === !!i} onClick={() => setAfter(!!i)}>
                      {i ? 'B' : 'A'}　{label}
                    </button>
                  ))}
                </div>
                <Playback player={player} cues={motion.cues} />
              </>
            )}
          </div>
        </div>
        <div className="camera-notes">
          <div className="plan-row">
            <h2>カメラ位置</h2>
            <div className="segments">
              <button aria-pressed={!side} onClick={() => setSide(false)}>
                上面
              </button>
              <button aria-pressed={side} onClick={() => setSide(true)}>
                側面
              </button>
            </div>
          </div>
          <Plan setup={setup} side={side} path={path} />
          <dl className="camera-values">
            {[
              ['左右', x, 'm'],
              ['前後', z, 'm'],
              ['パン', pan, '°'],
              ['ティルト', tilt, '°'],
            ].map(([key, val, u]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>
                  {Number(val).toFixed(2)} {u}
                </dd>
              </div>
            ))}
          </dl>
          {alignment ? (
            <div>
              <h3>輪の中に灯台を入れる</h3>
              <p>
                「終点を調整」で左に移り、「輪の中心を向く」を押します。浮き輪には厚みがあります。奥の縁にも隠れずに灯台の中心が見えるのは、どの位置でしょうか。
              </p>
              <p className="shot-hint" aria-live={player.playing ? 'off' : 'polite'}>
                {hints[alignment]}
              </p>
              <p className="muted">{descriptor(rig)}</p>
              <details className="film-note">
                <summary>なぜパンやズームだけでは入らない？</summary>
                <p>
                  このカメラでは、同じ位置で向きや焦点距離を変えても、灯台の中心へ引いた線が輪のどこを通るかは変わりません。
                  一歩横に移ると、手前の輪が遠くの灯台より大きく動きます。この見え方の差が視差です。
                </p>
                <p>
                  初期位置から「終点を調整」で左右を −1.70 m にし、「輪の中心を向く」を押しましょう。 次は
                  −1.55 m で同じ操作をして、輪の奥の縁が灯台のどこを隠すか比べてください。
                </p>
              </details>
              {initial?.startsWith('shot~') && !parseMove(initial) && (
                <p role="alert">この動きは読み込めません。初期の例を表示しています。</p>
              )}
            </div>
          ) : (
            <div>
              <p className="kicker">{entry.id}　/　4 秒</p>
              <h3>{entry.taglineJa}</h3>
              <p>
                {choice === 'handheld'
                  ? '輪の上下動と水平線の傾きを見比べます。条件 B は揺れを A の8％に抑えています。'
                  : choice === 'ease-camera'
                    ? '1秒と3秒で A と B を交互に選び、輪の位置とパンの角度を見比べましょう。'
                    : motion.noteJa}
              </p>
              <div className="film-options camera-links">
                <ReaderLink className="inline-link" href={pathFor(entry)}>
                  解説と撮影課題 <Icon name="arrow" size={16} />
                </ReaderLink>
                {panShot && !standalone && (
                  <a className="inline-link" href={panShot.href}>
                    {staticA ? '動かす案 B でパン実習へ' : 'このコマからパン実習へ'}{' '}
                    <Icon name="arrow" size={16} />
                  </a>
                )}
                {choice === 'dolly-zoom' && (
                  <ReaderLink className="inline-link" href="/#studies/CN-021/lab">
                    距離とズームを試す <Icon name="arrow" size={16} />
                  </ReaderLink>
                )}
                {!standalone && choice === 'dolly-zoom' && (
                  <a
                    className="inline-link"
                    href={dollyLink(
                      { start: 35, wide: 21, cm: after ? 160 : -160, tolerance: 2 },
                      player.frame,
                    )}
                  >
                    この{after ? '前進' : '後退'}の撮影設計票を作る <Icon name="arrow" size={16} />
                  </a>
                )}
              </div>
              {panShot && (
                <p className="muted">
                  {standalone && '別冊の Miramenta-Pan.html に次の値を入力します。'}
                  {staticA && 'Aは固定撮影です。ここではBのパンを試します。'}
                  {panShot.details}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <details className="film-note">
        <summary>レンズと位置の読み方</summary>
        {manual && (
          <p>
            始点と終点の位置・向き・焦点距離を、それぞれ同じ割合で変えます。「緩急をつける」を選ぶと、出発と停止の前後がゆっくりになります。始点と終点で輪を中央に捉えても、途中で中心がずれることがあります。
          </p>
        )}
        <p>
          青い範囲は各面で向きと画角を表す模式図です。上面はパン、側面はティルトを単独で示し、もう一方の回転とロールは省いています。手前の輪は初期位置から4
          m、船は24 m、灯台は42 m奥です。「並走撮影」では船までの範囲を表示します。
        </p>
        <p>
          幅36 mmの撮像面を想定。水平画角は 2 × arctan（18 ÷ 焦点距離）です。35 mmから70
          mmに替えると、同じ距離の平面が写る幅は半分になります。図は透視投影で、光学的な歪み、ピント、手ぶれ補正による切り抜きは含みません。
        </p>
      </details>
    </section>
  );
}
