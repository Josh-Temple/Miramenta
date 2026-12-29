import { Backdrop, gold, ink, paper, red, type Plate } from './shared';
import {
  Bay,
  Bench,
  ClockShot,
  Counter,
  Envelope,
  Face,
  LetterShot,
  Master,
  Story,
  jade,
  unit,
} from './terminal';

export function Rhythm({
  after,
  frame,
  durations,
}: {
  after: boolean;
  frame?: number;
  durations?: number[];
}) {
  const lengths = durations ?? (after ? [36, 28, 20, 12] : [24, 24, 24, 24]);
  const at = (i: number) => lengths.slice(0, i).reduce((total, n) => total + n, 0);
  const look = (i: number) =>
    [
      <Bay key="sea" />,
      <ClockShot key="clock" minutes={59} />,
      <Face key="face" />,
      <LetterShot key="letter" />,
    ][i];
  return (
    <>
      <Backdrop fill={ink} />
      {frame === undefined ? (
        <>
          {lengths.map((_, i) => (
            <svg
              key={i}
              x={14 + 156 * (i % 2)}
              y={3 + 74 * Math.floor(i / 2)}
              width="136"
              height="70"
              viewBox="0 0 320 180"
              overflow="hidden"
            >
              {look(i)}
            </svg>
          ))}
        </>
      ) : (
        <svg width="320" height="148" viewBox="0 0 320 180" overflow="hidden">
          {look(lengths.findIndex((_, i) => frame < at(i + 1)))}
        </svg>
      )}
      <path d="M0 150H320V180H0Z" fill={ink} />
      {lengths.map((n, i) => (
        <g key={i}>
          <rect
            x={7 + 3.2 * at(i)}
            width={3.2 * n - 2}
            height={21}
            y={155}
            fill={[paper, gold, '#99c9c0', '#ff9174'][i]}
          />
          <text x={6 + 3.2 * (at(i) + n / 2)} y={170} fontSize="13" textAnchor="middle" fill={ink}>
            {n}
          </text>
        </g>
      ))}
      {frame !== undefined && <path stroke={red} strokeWidth="3" d={'M' + (7 + 3.2 * frame) + ' 151v29'} />}
    </>
  );
}
function Falling({ time }: { time: number }) {
  // Flight lasts 0.5 s. Use the same trajectory at 24 or 96 samples per second.
  const t = unit(time / 0.5);
  return (
    <>
      <Backdrop fill={jade} />
      <path stroke="#224848" strokeWidth="5" d="M30 0V180M122 0V180M214 0V180M306 0V180" />
      <path fill="#e9bd86" opacity=".55" d="M62 0H236L303 154H145Z" />
      <path fill="#bd7a42" d="M0 157H320V180H0Z" />
      <path d="M12 30h21m-21 61h21m-21 61h21" stroke={paper} strokeWidth="2" />
      <ellipse cx={203} cy={160} rx={26 + 8 * t} ry={4 + 4 * t} fill="#4b2b23" opacity={0.18 + t * 0.42} />
      <g
        transform={
          'translate(' +
          (117 + 86 * t) +
          ' ' +
          (30 + 129 * t * t) +
          ') rotate(' +
          15 * Math.sin(t * 8) * (1 - t) +
          ') scale(1 ' +
          (0.95 - 0.78 * t ** 4) +
          ')'
        }
      >
        <Envelope x={0} y={0} />
      </g>
    </>
  );
}

export const montage = {
  'context-cut': (b, _, f) => (
    <Story
      frame={f}
      times={[0, 36, 71]}
      draw={(n) => (n >= 24 && n < 48 ? b ? <Bay x={211} late /> : <Bench /> : <Face />)}
    />
  ),
  'jump-cut': (b, _, f) => (
    <Story frame={f} times={[47, 48]} draw={(n) => <Bay x={56 + 1.55 * (n + (b && n >= 48 ? 36 : 0))} />} />
  ),
  'cross-cut': (b, id, f) => (
    <Story
      frame={f}
      times={[0, 24, 48, 72]}
      draw={(n) => {
        const shot = (b ? [0, 2, 1, 3] : [0, 1, 2, 3])[Math.floor(n / 24)];
        return [
          <Counter id={id} key="give" />,
          <Face key="take" />,
          <ClockShot key="clock" minutes={59} />,
          <Bay key="leave" x={208} late />,
        ][shot];
      }}
    />
  ),
  'time-ellipsis': (b, _, f) => (
    <Story
      frame={f}
      times={[0, 24, 48, 72]}
      draw={(n) => {
        const minute = b ? [0, 20, 40, 60][Math.floor(n / 24)] : 0;
        return <ClockShot minutes={minute + n / 1440} />;
      }}
    />
  ),
  dissolve: (b, _, f = 48) => {
    const opacity = b ? unit((f - 36) / 24) : Number(f >= 48);
    return (
      <>
        <Bench />
        <g opacity={opacity}>
          <Bay late x={170} />
        </g>
      </>
    );
  },
  reaction: (b, id, f) => (
    <Story
      frame={f}
      times={[0, 30, 59, 95]}
      draw={(n) => {
        if (n < 24) return <Counter id={id} />;
        if (n < (b ? 72 : 36)) return <Face />;
        return <Master />;
      }}
    />
  ),
  overcrank: (b, _, f) => (
    <Story
      frame={f}
      times={[12, 24, 36, 60]}
      draw={(n) => <Falling time={Math.max(0, n - 12) / (b ? 96 : 24)} />}
    />
  ),
  'cut-rhythm': (b, _, f) => <Rhythm after={b} frame={f} />,
} satisfies Record<string, Plate>;
