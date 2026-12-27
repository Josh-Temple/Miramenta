import { useEffect, useRef, useState } from 'react';
import type { StudyEntry } from '../data/entries';

const duration = 6;
const pictureCut = 3;
const edits = [
  { offset: -0.5, label: 'J カット' },
  { offset: 0, label: '同時' },
  { offset: 0.5, label: 'L カット' },
];

// Create original sound effects in a single buffer. Using a common sample clock
// keeps the two edits comparable, including when the user seeks or pauses.
export function ambience(rate: number, cut: number) {
  const samples = new Float32Array(duration * rate);
  let low = 0,
    mid = 0;
  let seed = 19;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  const lowPass = 1 - Math.exp((-2 * Math.PI * 95) / rate);
  const highPass = 1 - Math.exp((-2 * Math.PI * 710) / rate);
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const noise = random();
    low += lowPass * (noise - low);
    mid += highPass * (noise - mid);
    // The clock and the train run continuously under the edit. The crossfade
    // removes clicks at the splice without shifting the half-second cue.
    const tickTime = (t + 0.25) % 0.5;
    const tick = Math.sin(2 * Math.PI * (t % 1 > 0.5 ? 1650 : 1290) * tickTime);
    const clock = 0.006 * mid + (0.2 * tick + 0.29 * noise) * Math.exp(-tickTime * 120);
    const rumble = 0.72 + 0.18 * Math.sin(16 * t) + 0.09 * Math.sin(63 * t);
    const train = 1.65 * low * rumble + 0.24 * mid + 0.014 * noise;
    const mix = Math.min(1, Math.max(0, (t - cut) * 100 + 0.5));
    const fade = Math.min(1, 50 * t, (duration - t) * 10);
    samples[i] = fade * ((1 - mix) * clock + mix * train);
  }
  return samples;
}

function atmosphere(context: AudioContext, cut: number) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, duration * rate, rate);
  buffer.getChannelData(0).set(ambience(rate, cut));
  return buffer;
}

type Playback = { context: AudioContext; frame: number };

export function SplitEdit({ study }: { study: StudyEntry['study'] }) {
  const [clock, setClock] = useState(0);
  const [offset, setOffset] = useState(-0.5);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const audio = useRef<Playback | null>(null);
  const audioCut = pictureCut + offset;
  const image = clock < pictureCut ? '待合室' : 'ホーム';
  const sound = clock < audioCut ? '時計の音' : '列車の音';
  const percent = (t: number) => (t / duration) * 100 + '%';

  function pause() {
    const playback = audio.current;
    if (!playback) return;
    audio.current = null;
    cancelAnimationFrame(playback.frame);
    void playback.context.close();
    setPlaying(false);
  }

  useEffect(() => {
    const onHidden = () => {
      if (document.hidden) pause();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      pause();
    };
  }, []);

  async function play() {
    if (audio.current) {
      pause();
      return;
    }
    const start = clock >= duration ? 0 : clock;
    setError(false);
    try {
      const context = new AudioContext();
      const playback = { context, frame: 0 };
      audio.current = playback;
      setPlaying(true);
      await context.resume();
      if (audio.current !== playback) return;
      const source = context.createBufferSource();
      source.buffer = atmosphere(context, audioCut);
      source.connect(context.destination);
      const origin = context.currentTime;
      source.start(origin, start);
      function draw() {
        if (audio.current !== playback) return;
        const time = Math.min(duration, start + context.currentTime - origin);
        setClock(time);
        if (time >= duration) pause();
        else playback.frame = requestAnimationFrame(draw);
      }
      draw();
    } catch {
      pause();
      setError(true);
    }
  }

  const room = study.priorFrame!;
  return (
    <>
      <div className="hotspots cut-frame">
        {[room, study].map((frame, i) => (
          <img
            src={frame.image}
            key={frame.image}
            alt={frame.altJa}
            hidden={i === 0 ? clock >= pictureCut : clock < pictureCut}
          />
        ))}
      </div>
      <div className="segments cut-options" role="group" aria-label="音の切り替え方">
        {edits.map((item) => (
          <button
            key={item.label}
            aria-pressed={item.offset === offset}
            onClick={() => {
              pause();
              setClock(0);
              setOffset(item.offset);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="tracks" aria-hidden="true">
        <div className="track">
          <span style={{ width: percent(pictureCut) }}>映像　待合室</span>
          <span>ホーム</span>
        </div>
        <div className="track">
          <span style={{ width: percent(audioCut) }}>音　時計</span>
          <span>列車</span>
        </div>
        <i style={{ left: percent(clock) }} />
      </div>
      <input
        className="cut-time"
        type="range"
        min="0"
        max={duration}
        step=".01"
        value={clock}
        aria-label="再生位置"
        aria-valuetext={clock.toFixed(2) + '秒　' + image + '　' + sound}
        onChange={(e) => {
          pause();
          setClock(Number(e.target.value));
        }}
      />
      <div className="lab-controls edit-actions">
        <button className="primary" onClick={play}>
          {playing ? '一時停止' : clock === 0 || clock >= duration ? '音を出して再生' : '続きから再生'}
        </button>
        <button
          onClick={() => {
            pause();
            setClock(0);
          }}
        >
          先頭へ
        </button>
        <span>
          {clock.toFixed(2)} 秒　{image} ／ {sound}
        </span>
      </div>
      {error && (
        <p role="status">音声を再生できません。スライダーで映像と音の切り替わる位置を確認できます。</p>
      )}
      <p className="muted">
        映像は 3 秒でホームへ移り、列車の音は {audioCut} 秒で始まります。
        {offset === 0
          ? '映像と音の変化が重なります。'
          : offset < 0
            ? '待合室の画に、列車の音が半秒重なります。'
            : 'ホームに切り替わった後も、半秒だけ時計の音が続きます。'}
        音はこの作例用に合成した効果音です。
      </p>
    </>
  );
}
