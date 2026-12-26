import { useId, useState } from 'react';
import type { StudyEntry } from '../data/entries';
import { RackFocus } from './plates/cinema';
import { Icon } from './Controls';
import { DollyExercise } from './film/Camera';
import { EdgeMask } from './film/Dialogue';
import { ContextExercise } from './film/Edit';
import { SplitEdit } from './SplitEdit';

type Study = StudyEntry['study'];

function Framing({ study }: { study: Study }) {
  const [step, setStep] = useState(100);
  const [grid, setGrid] = useState(true);
  // Keep the same 65% window in both axes. Only the horizontal position changes.
  const scale = 1 / 0.65;
  const eye = study.points[0];
  const x = 50 + step / 6;
  return (
    <>
      <div className="hotspots magnifier">
        <img
          src={study.image}
          alt={study.altJa}
          style={{
            width: 100 * scale + '%',
            height: 100 * scale + '%',
            left: x - eye.x * scale + '%',
            top: 100 / 3 - eye.y * scale + '%',
          }}
        />
        {grid && <div className="thirds-grid" />}
      </div>
      <div className="lab-controls">
        <button onClick={() => setStep(0)}>中央</button>
        <input
          type="range"
          min="0"
          max="100"
          value={step}
          onChange={(e) => setStep(Number(e.target.value))}
          aria-label="目の水平位置"
          aria-valuetext={'左から' + x.toFixed(1) + '%'}
        />
        <button onClick={() => setStep(100)}>右の三分割線</button>
      </div>
      <div className="lab-controls">
        <output>目の位置　左から {x.toFixed(1)}%</output>
        <button aria-pressed={grid} onClick={() => setGrid(!grid)}>
          <Icon name="grid" size={17} />
          三分割線
        </button>
      </div>
      <p className="muted">
        同じ大きさの枠を左右に動かします。目をどこに置いたとき、左端の灯台が画面に入るでしょうか。
      </p>
    </>
  );
}

function Magnifier({ study, index, description }: { study: Study; index: number; description: string }) {
  const [scale, setScale] = useState(3);
  const point = study.points[index];
  const position = (coordinate: number) =>
    Math.min(0, Math.max(100 - scale * 100, 50 - coordinate * scale)) + '%';
  return (
    <>
      <div className="hotspots magnifier">
        <img
          alt={study.altJa}
          src={study.image}
          style={{
            left: position(point.x),
            top: position(point.y),
            width: scale * 100 + '%',
            height: scale * 100 + '%',
          }}
        />
      </div>
      <div className="lab-controls">
        <output>{point.labelJa}</output>
        <input
          type="range"
          min="1"
          max="5"
          step=".1"
          value={scale}
          onChange={(e) => setScale(Number(e.target.value))}
          aria-label="表示倍率"
        />
        <output>{scale.toFixed(1)} 倍</output>
      </div>
      <p className="muted">「画面の読み方」の見出しを選ぶと、拡大する場所が変わります。{description}</p>
    </>
  );
}

type Swatch = { hex: string; luminance: number };
function sample(photo: HTMLImageElement, points: Study['points']) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  const size = 11;
  canvas.width = canvas.height = size;
  return points.map(({ x, y }) => {
    const left = Math.round((x * photo.naturalWidth) / 100) - 5;
    const top = Math.round((y * photo.naturalHeight) / 100) - 5;
    ctx.drawImage(photo, left, top, size, size, 0, 0, size, size);
    const pixels = ctx.getImageData(0, 0, size, size).data;
    const rgb = [0, 1, 2].map((channel) => {
      let sum = 0;
      for (let i = channel; i < pixels.length; i += 4) sum += pixels[i];
      return Math.round(sum / (size * size));
    });
    const [r, g, b] = rgb.map((channel) => {
      const c = channel / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return {
      hex:
        '#' +
        rgb
          .map((value) => value.toString(16).padStart(2, '0'))
          .join('')
          .toUpperCase(),
      luminance: 0.2126 * r + 0.7152 * g + 0.0722 * b,
    };
  });
}

function ColorSampler({
  study,
  index,
  select,
  landscape = false,
}: {
  study: Study;
  index: number;
  select: (n: number) => void;
  landscape?: boolean;
}) {
  const [samples, setSamples] = useState<Swatch[]>([]);
  return (
    <>
      <div className="hotspots">
        <img
          src={study.image}
          alt={study.altJa}
          onLoad={(e) => setSamples(sample(e.currentTarget, study.points))}
        />
        {study.points.map(({ x, y, labelJa }, i) => (
          <button
            key={labelJa}
            className="sample-point"
            style={{ left: x + '%', top: y + '%' }}
            aria-label={labelJa}
            aria-pressed={index === i}
            onClick={() => select(i)}
          />
        ))}
      </div>
      <div className="colors">
        {samples.map(({ hex, luminance }, i) => (
          <button key={i} onClick={() => select(i)} aria-pressed={index === i}>
            <i style={{ background: hex }} />
            <span>{(landscape ? ['近景', '中景', '遠景'] : ['空', '窓', '雪'])[i]}</span>
            <output>{hex}</output>
            <span>相対輝度 {luminance.toFixed(2)}</span>
          </button>
        ))}
      </div>
      <p className="muted">
        作例の各点から 11 × 11 ピクセルの平均色を採り、その色の明るさを黒 0、白 1 で示しています。
        {landscape
          ? '遠い山の影は、手前の松に比べてどれくらい明るいでしょうか。'
          : '空と雪の青を比べてから、窓との明るさの差を見てみましょう。'}
      </p>
    </>
  );
}

function Saturation({ study }: { study: Study }) {
  const [color, setColor] = useState(100);
  return (
    <>
      <div className="hotspots">
        <img src={study.image} alt={study.altJa} style={{ filter: 'saturate(' + color + '%)' }} />
      </div>
      <div className="lab-controls">
        <button onClick={() => setColor(0)}>白黒</button>
        <input
          type="range"
          min="0"
          max="100"
          value={color}
          aria-label="表示の彩度"
          aria-valuetext={color + '%'}
          onChange={(e) => setColor(Number(e.target.value))}
        />
        <button onClick={() => setColor(100)}>元の色</button>
      </div>
      <output>彩度　{color}%</output>
      <p className="muted">
        いったん白黒にして、傘の間の濡れた石畳を見てください。少しずつ色を戻すと、どのあたりで右の一本に目が引かれますか。
      </p>
    </>
  );
}

function FocusPull() {
  const id = 'focus' + useId().replace(/[^\w-]/g, '');
  const [time, setTime] = useState(0);
  const focus = Math.max(0, Math.min(1, time - 2));
  return (
    <>
      <div className="hotspots">
        <svg viewBox="0 0 320 180" role="img" aria-label="手前のカップから奥の人物へピントを送る模式図">
          <RackFocus focus={focus} id={id} />
        </svg>
      </div>
      <div className="lab-controls">
        <button onClick={() => setTime(0)}>カップ</button>
        <input
          type="range"
          min="0"
          max="5"
          step=".05"
          value={time}
          aria-label="カット内の時刻"
          aria-valuetext={time.toFixed(2) + '秒'}
          onChange={(e) => setTime(Number(e.target.value))}
        />
        <button onClick={() => setTime(5)}>人物</button>
      </div>
      <output>
        {time.toFixed(2)} 秒　{focus === 0 ? '手前に合焦' : focus === 1 ? '奥に合焦' : 'ピントを移動中'}
      </output>
      <p className="muted">
        5 秒のカットを示す模式図です。手前で 2 秒、移動に 1 秒、奥で 2
        秒。スライダーをゆっくり動かし、人物の表情に目が移る時刻を探しましょう。
      </p>
    </>
  );
}

export default function StudyLab({
  entry,
  index,
  select,
}: {
  entry: StudyEntry;
  index: number;
  select: (n: number) => void;
}) {
  switch (entry.id) {
    case 'CP-001':
      return <Framing study={entry.study} />;
    case 'PH-003':
      return (
        <Magnifier
          study={entry.study}
          index={index}
          description="光が線として続く部分と、細い毛に分かれる部分を探しましょう。"
        />
      );
    case 'PT-005':
      return <ColorSampler landscape study={entry.study} index={index} select={select} />;
    case 'CP-009':
      return <Saturation study={entry.study} />;
    case 'PH-014':
      return <ColorSampler study={entry.study} index={index} select={select} />;
    case 'PT-014':
      return (
        <Magnifier
          study={entry.study}
          index={index}
          description="波の上の白い隙間を目でなぞり、どんな形の青で両側を囲むとその白が残るか考えてみましょう。"
        />
      );
    case 'CN-021':
      return <DollyExercise />;
    case 'CN-025':
      return <EdgeMask entry={entry} />;
    case 'CN-033':
      return <ContextExercise />;
    case 'CN-015':
      return <SplitEdit study={entry.study} />;
    case 'CN-003':
      return <FocusPull />;
    default:
      return null;
  }
}
