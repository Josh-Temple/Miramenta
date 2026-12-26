import { useEffect, useState, type ReactNode } from 'react';
import type { DiagramKey, Motion } from '../data/schema';
import { Icon } from './Controls';
import { SchematicPlate } from './SchematicPlate';

interface Props {
  motion: Motion;
  diagramKey: DiagramKey;
  overlay: ReactNode;
}

export function MotionComparison({ motion, diagramKey, overlay }: Props) {
  const { fps, durationSeconds, cues } = motion;
  const last = durationSeconds * fps - 1;
  const [frame, setFrame] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [slow, setSlow] = useState(false);
  const format = (index: number) => (index / fps).toFixed(2);
  const playing = start !== null;

  useEffect(() => {
    if (start === null) return;
    const initial = start;
    const begin = performance.now();
    let tick: number;
    // One wall clock drives both views. Slow devices skip frames without desynchronizing the pair.
    function draw(now: number) {
      const elapsed = Math.max(0, now - begin);
      const next = initial + Math.floor((elapsed * fps) / (slow ? 2000 : 1000));
      setFrame(Math.min(last, next));
      if (next > last) setStart(null);
      else tick = requestAnimationFrame(draw);
    }
    const hide = () => {
      if (document.hidden) setStart(null);
    };
    tick = requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', hide);
    return () => {
      cancelAnimationFrame(tick);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [start, last, fps, slow]);

  function seek(next: number) {
    setStart(null);
    setFrame(Math.max(0, Math.min(last, next)));
  }
  function toggle() {
    if (playing) {
      setStart(null);
      return;
    }
    const next = frame === last ? 0 : frame;
    setFrame(next);
    setStart(next);
  }
  return (
    <section className="motion" aria-label="時間で比較">
      <div className="pair">
        {[motion.labelA, motion.labelB].map((label, i) => (
          <figure key={label}>
            <div className="plate-frame">
              <SchematicPlate
                diagramKey={diagramKey}
                mode={i === 0 ? 'before' : 'after'}
                label={label}
                frame={frame}
              />
              {overlay}
            </div>
            <figcaption>
              <b className={'letter ' + (i ? 'after' : 'before')}>{i ? 'B' : 'A'}</b>
              {label}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="transport">
        <div className="motion-row">
          <button className="primary" onClick={toggle}>
            <Icon name={playing ? 'pause' : 'play'} size={16} solid />
            {playing ? '一時停止' : frame === last ? '再度再生' : '再生'}
          </button>
          <button
            className="nudge"
            aria-label="1コマ戻る"
            title="1コマ戻る"
            disabled={frame === 0}
            onClick={() => seek(frame - 1)}
          >
            <Icon name="left" />
          </button>
          <button
            className="nudge"
            aria-label="1コマ進む"
            title="1コマ進む"
            disabled={frame === last}
            onClick={() => seek(frame + 1)}
          >
            <Icon name="right" />
          </button>
          <span className="mono">
            {format(frame)} s　/　{durationSeconds} s
          </span>
          <button
            className="speed"
            aria-pressed={slow}
            onClick={() => {
              if (playing) setStart(frame);
              setSlow(!slow);
            }}
          >
            0.5 倍速
          </button>
        </div>
        <input
          type="range"
          min="0"
          max={last}
          value={frame}
          aria-label="再生フレーム"
          aria-valuetext={format(frame) + ' 秒、' + (frame + 1) + ' コマ目'}
          onChange={(event) => seek(Number(event.target.value))}
        />
        <div className="cue-list" role="group" aria-label="見比べる位置">
          <button onClick={() => seek(0)} aria-label="先頭に戻る">
            <Icon name="reset" size={16} />
          </button>
          {cues.map((cue) => (
            <button
              key={cue.frame}
              onClick={() => seek(cue.frame)}
              aria-current={frame === cue.frame ? 'step' : undefined}
            >
              <span className="mono">{format(cue.frame)}s</span>
              {cue.textJa}
            </button>
          ))}
        </div>
      </div>
      <p className="muted">
        {motion.noteJa}（模式図・毎秒 {fps} コマ）
      </p>
    </section>
  );
}
