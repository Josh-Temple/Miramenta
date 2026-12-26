import { useState } from 'react';
import type { MiramentaEntry } from '../data/schema';
import { Icon } from './Controls';
import { MotionComparison } from './MotionComparison';
import { SchematicPlate, PlateDescriptions } from './SchematicPlate';

type Guide = 'off' | 'grid' | 'xray';

function Layer({ entry, side }: { entry: MiramentaEntry; side: 'before' | 'after' }) {
  const source = side === 'before' ? entry.beforeMediaUrl : entry.afterMediaUrl;
  const label =
    entry.titleJa + ' · ' + entry.singleVariableAB[side === 'before' ? 'beforeLabel' : 'afterLabel'];
  if (source && entry.mediaType === 'video')
    return <video aria-label={label} src={source} autoPlay muted playsInline loop />;
  if (source) return <img src={source} alt={label} />;
  return (
    <SchematicPlate
      diagramKey={entry.diagramKey}
      mode={side}
      label={entry.singleVariableAB[side === 'before' ? 'beforeAltJa' : 'afterAltJa']}
    />
  );
}

function Overlay({ guide }: { guide: Guide }) {
  if (guide === 'off') return null;
  return (
    <div aria-hidden="true" className={'thirds-grid ' + guide}>
      {guide === 'xray' && (
        <svg viewBox="0 0 320 180" fill="none" stroke="currentColor" strokeWidth=".8">
          <rect x="16" y="9" width="288" height="162" />
          <path d="M16 9L304 171M16 171L304 9" strokeDasharray="3 2" />
          {[106.67, 213.33].map((x) =>
            [60, 120].map((y) => <circle key={x + '-' + y} cx={x} cy={y} r="4" />),
          )}
        </svg>
      )}
    </div>
  );
}

export function ComparisonStage({ entry }: { entry: MiramentaEntry }) {
  const [guide, setGuide] = useState<Guide>('off');
  const [mode, setMode] = useState<'pair' | 'wipe' | 'motion'>('pair');
  const [split, setSplit] = useState(50);
  const ab = entry.singleVariableAB;

  function adjust(el: HTMLDivElement, x: number) {
    const rect = el.getBoundingClientRect();
    setSplit(Math.max(0, Math.min(100, Math.round(((x - rect.left) / rect.width) * 100))));
  }
  return (
    <section className="comparison" aria-label="図版を比較">
      <div className="compare-bar">
        <div className="segments" role="group" aria-label="比較方法">
          <button aria-pressed={mode === 'pair'} onClick={() => setMode('pair')}>
            <Icon name="side" size={16} />
            並べる
          </button>
          <button aria-pressed={mode === 'wipe'} onClick={() => setMode('wipe')}>
            <Icon name="wipe" size={16} />
            重ねる
          </button>
          {entry.motion && (
            <button aria-pressed={mode === 'motion'} onClick={() => setMode('motion')}>
              <Icon name="play" size={15} />
              時間で比較
            </button>
          )}
        </div>
        <div className="segments" role="group" aria-label="補助線">
          {(['off', 'grid', 'xray'] as const).map((item, i) => (
            <button key={item} aria-pressed={guide === item} onClick={() => setGuide(item)}>
              {['線なし', '三分割', 'X-RAY'][i]}
            </button>
          ))}
        </div>
      </div>
      {mode === 'motion' && entry.motion ? (
        <MotionComparison
          motion={entry.motion}
          diagramKey={entry.diagramKey}
          overlay={<Overlay guide={guide} />}
        />
      ) : mode === 'pair' ? (
        <div className="pair">
          {(['before', 'after'] as const).map((side, i) => (
            <figure key={side}>
              <div className="plate-frame">
                <Layer entry={entry} side={side} />
                <Overlay guide={guide} />
              </div>
              <figcaption>
                <b className={'letter ' + side}>{i ? 'B' : 'A'}</b>
                {ab[side === 'before' ? 'beforeLabel' : 'afterLabel']}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="wipe-box">
          <div
            className="plate-frame draggable"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              adjust(event.currentTarget, event.clientX);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId))
                adjust(event.currentTarget, event.clientX);
            }}
          >
            <Layer entry={entry} side="before" />
            <div className="reveal" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
              <Layer entry={entry} side="after" />
            </div>
            <Overlay guide={guide} />
            <div className="divider" style={{ left: split + '%' }}>
              <span>↔</span>
            </div>
          </div>
          <div className="scrub">
            <button onClick={() => setSplit(100)} aria-label={'A ' + ab.beforeLabel + ' だけを表示'}>
              <b className="letter before">A</b>
              {ab.beforeLabel}
            </button>
            <button onClick={() => setSplit(50)} aria-label="50 / 50 半分ずつ表示">
              50 / 50
            </button>
            <button onClick={() => setSplit(0)} aria-label={ab.afterLabel + ' B だけを表示'}>
              {ab.afterLabel}
              <b className="letter after">B</b>
            </button>
            <input
              type="range"
              aria-label="比較の境界位置"
              min="0"
              max="100"
              value={split}
              aria-valuetext={`A ${split}%、B ${100 - split}%`}
              onChange={(e) => setSplit(Number(e.target.value))}
            />
          </div>
        </div>
      )}
      {mode !== 'motion' && !entry.mediaType && <PlateDescriptions ab={ab} />}
      {guide === 'xray' && (
        <p className="muted">X-RAY は三分割の交点、対角線、外周から 5% 内側の枠を表示します。</p>
      )}
    </section>
  );
}
