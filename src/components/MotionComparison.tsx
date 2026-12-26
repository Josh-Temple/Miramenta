import { type ReactNode } from 'react';
import type { DiagramKey, Motion } from '../data/schema';
import { usePlayback, Playback } from './Playback';
import { SchematicPlate } from './SchematicPlate';

interface Props {
  motion: Motion;
  diagramKey: DiagramKey;
  overlay: ReactNode;
}

export function MotionComparison({ motion, diagramKey, overlay }: Props) {
  const { fps, durationSeconds, cues } = motion;
  const player = usePlayback(durationSeconds * fps, fps);
  const { frame } = player;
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
      <Playback player={player} cues={cues} />
      <p className="muted">
        {motion.noteJa}（模式図・毎秒 {fps} コマ）
      </p>
    </section>
  );
}
