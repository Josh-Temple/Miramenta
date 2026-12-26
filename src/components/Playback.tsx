import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './Controls';
import type { Motion } from '../data/schema';

export function usePlayback(frames: number, fps = 24, initialFrame = 0) {
  const last = frames - 1;
  const [frame, setFrame] = useState(initialFrame);
  const [start, setStart] = useState<{ frame: number } | null>(null);
  const [slow, setSlow] = useState(false);

  const playing = start !== null;

  useEffect(() => {
    if (start === null) return;
    const initial = start.frame;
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

  function seek(next: number, end = last) {
    setStart(null);
    setFrame(Math.max(0, Math.min(end, next)));
  }
  function toggle() {
    if (playing) {
      setStart(null);
      return;
    }
    const next = frame === last ? 0 : frame;
    setFrame(next);
    setStart({ frame: next });
  }

  return {
    frame,
    frames,
    fps,
    last,
    slow,
    seek,
    toggle,
    playing,
    playFromStart() {
      setFrame(0);
      setStart({ frame: 0 });
    },
    changeSpeed: () => {
      if (playing) setStart({ frame });
      setSlow(!slow);
    },
  };
}

export function Playback({
  player,
  cues = [],
}: {
  player: ReturnType<typeof usePlayback>;
  cues?: Motion['cues'];
}) {
  const { frame, frames, last, fps, playing, toggle, seek, slow, changeSpeed } = player;
  const controls = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!playing) return;
    // In a short viewport the play button can become visible before the image.
    // Reveal only the clipped edge, once, without moving an active slider.
    const monitor = controls.current
      ?.closest('.lab-columns')
      ?.querySelector('.shot-workspace .viewfinder, .sequence .plate-frame, .cut-monitor');
    if (monitor && getComputedStyle(monitor).position === 'sticky') {
      const bounds = monitor.getBoundingClientRect();
      if (bounds.bottom > innerHeight || bounds.top < 0) {
        monitor.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }
    }
  }, [playing]);
  const format = (index: number) => (index / fps).toFixed(2);
  return (
    <div className="transport" ref={controls}>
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
          {format(frame)} s　/　{Number((frames / fps).toFixed(2))} s　·　{frame + 1} / {frames} コマ
        </span>
        <button className="speed" aria-pressed={slow} onClick={changeSpeed}>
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
      {cues.length > 0 && (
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
      )}
    </div>
  );
}
