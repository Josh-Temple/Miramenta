import { Backdrop, gold, ink, paper, red, type Plate } from './shared';
import { Counter, Face, PointOfView, Master, LetterShot, Story, jade, smooth, unit } from './terminal';
import { Harbor, home, rad, angle, lightX, lightZ } from './harbor';

function Suitcase({ az = 0, elevation = 0 }: { az?: number; elevation?: number }) {
  // The camera travels on a sphere of constant radius around the centre of the case.
  const a = az * rad,
    e = elevation * rad;
  function at(x: number, y: number, z: number) {
    const side = x * Math.cos(a) + z * Math.sin(a);
    const depth = z * Math.cos(a) - x * Math.sin(a);
    const k = 276 / (3 + depth * Math.cos(e) - y * Math.sin(e));
    return [160 + side * k, 90 - (y * Math.cos(e) + depth * Math.sin(e)) * k]
      .map((v) => Math.round(v * 100) / 100)
      .join(',');
  }
  function face(x: number, y: number, w: number, h: number, z = -0.35) {
    return (
      'M' + at(x, y, z) + 'L' + at(x + w, y, z) + 'L' + at(x + w, y + h, z) + 'L' + at(x, y + h, z) + 'Z'
    );
  }
  const horizon = 90 - 276 * Math.tan(e);
  return (
    <>
      <Backdrop fill={jade} />
      <path fill="#dbb17c" d={'M0 ' + horizon + 'h320v350H0Z'} />
      <path d={'M0 ' + horizon + 'h320'} stroke="#e2c89d" strokeWidth="4" />
      <path d={face(-0.21, 0.48, 0.42, 0.21, 0)} stroke={ink} strokeWidth="6" fill="none" />
      <path d={face(-0.96, -0.55, 1.92, 1.1)} fill="#a35a31" stroke="#492e22" strokeWidth="2" />
      {[-0.65, 0.52].map((x) => (
        <path key={x} d={face(x, -0.55, 0.13, 1.1)} fill="#543127" />
      ))}
      <path d={face(-0.6, 0.06, 0.16, 0.18) + face(0.57, 0.06, 0.16, 0.18)} fill={gold} />
      {Math.sin(a) * 3 > 0.96 && (
        <path
          d={
            'M' +
            at(0.96, 0.55, -0.35) +
            'L' +
            at(0.96, 0.55, 0.35) +
            'L' +
            at(0.96, -0.55, 0.35) +
            'L' +
            at(0.96, -0.55, -0.35) +
            'Z'
          }
          fill="#58362a"
          stroke="#472c22"
        />
      )}
      {Math.abs(elevation) > 10.5 &&
        (() => {
          const y = Math.sign(elevation) * 0.55;
          return (
            <path
              fill={elevation > 0 ? '#da9053' : '#4c3024'}
              stroke="#492d22"
              d={
                'M' +
                at(-0.96, y, -0.35) +
                'L' +
                at(0.96, y, -0.35) +
                'L' +
                at(0.96, y, 0.35) +
                'L' +
                at(-0.96, y, 0.35) +
                'Z'
              }
            />
          );
        })()}
      {elevation > 10.5 && (
        <path
          d={
            'M' +
            at(-0.21, 0.55, 0) +
            'L' +
            at(-0.21, 0.72, 0) +
            'L' +
            at(0.21, 0.72, 0) +
            'L' +
            at(0.21, 0.55, 0)
          }
          stroke={ink}
          strokeWidth="6"
          fill="none"
        />
      )}
      <path d={face(0.17, -0.18, 0.27, 0.44, -0.36)} fill="#ffde91" />
      <path d={face(0.22, 0.1, 0.17, 0.065, -0.37)} fill={red} />
    </>
  );
}

function AnglePlan({ degrees }: { degrees: number }) {
  const x = 160 + 55 * Math.sin(degrees * rad),
    y = 111 + 55 * Math.cos(degrees * rad);
  return (
    <>
      <Backdrop fill={ink} />
      {[0, degrees].map((az, i) => (
        <svg key={az} x={4 + i * 158} y="3" width="154" height="87" viewBox="0 0 320 180" overflow="hidden">
          <Suitcase az={az} />
        </svg>
      ))}
      <rect x="138" y="99" width="44" height="16" fill="#c27642" stroke={paper} />
      <path d="M160 115V167" stroke={paper} strokeWidth="1.7" />
      <circle cx="160" cy="166" r="5" fill={paper} />
      <path
        d={'M160 166A55 55 0 0 0 ' + x + ' ' + y + 'L160 115'}
        stroke={gold}
        strokeWidth="1.7"
        fill="none"
      />
      <circle cx={x} cy={y} r="5" fill={gold} />
      <text fill={gold} x="218" y="149" fontSize="17">
        {degrees}°
      </text>
    </>
  );
}

export const coverage = {
  'shoulder-frame': (b, id, f = 66) => <Counter id={id} shoulder={b} reaching={smooth((f - 12) / 42)} />,
  'subjective-view': (b, id, f) => (
    <Story
      frame={f}
      times={[0, 71]}
      draw={(n) =>
        n < 30 ? (
          <Face look={smooth(n / 24) * 8} />
        ) : b ? (
          <PointOfView reach={smooth((n - 30) / 27)} />
        ) : (
          <Master reach={smooth((n - 30) / 27)} look={8} />
        )
      }
    />
  ),
  'reverse-shot': (b, id, f) => (
    <Story
      frame={f}
      times={[0, 47, 95]}
      draw={(n) => {
        const reach = smooth((n - 29) / 29);
        const look = 9 * smooth((n - 65) / 15);
        if (!b) return <Master reach={reach} look={look} />;
        return n >= 28 && n < 62 ? <Counter id={id} reaching={reach} /> : <Face look={look} />;
      }}
    />
  ),
  'angle-change': (b, _, f) => {
    const degrees = b ? 45 : 10;
    return f === undefined ? <AnglePlan degrees={degrees} /> : <Suitcase az={f < 36 ? 0 : degrees} />;
  },
  'camera-height': (b, _, f = 71) => <Suitcase az={24} elevation={(b ? 1 : -1) * 27 * smooth(f / 71)} />,
  establishing: (b, _, f) => (
    <Story
      frame={f}
      times={[0, 36, 71]}
      draw={(n) => (n >= 24 && n < 48 ? <Face /> : n < 24 === b ? <Master /> : <LetterShot />)}
    />
  ),
  'long-take': (b, id, f) => (
    <Story
      frame={f}
      times={[0, 32, 64, 95]}
      draw={(n) => {
        const reach = smooth((n - 19) / 28);
        const look = 11 * smooth((n - 44) / 13) * (1 - smooth((n - 78) / 12));
        if (!b && n >= 24 && n < 72)
          return n < 48 ? <Counter id={id} reaching={reach} /> : <Face look={look} />;
        return <Master reach={reach} look={look} ship={124} />;
      }}
    />
  ),
  'whip-pan': (b, id, f = 48) => {
    const u = b ? unit((f - 42) / 12) : unit((f - 8) / 80);
    const pan = angle(lightX, lightZ) * smooth(u);
    // Illustrate motion smear for the interval of a half-frame exposure.
    const width = (b ? 9 : 1.35) * 4 * u * (1 - u);
    return (
      <>
        <filter
          id={id + 'pan'}
          filterUnits="userSpaceOnUse"
          x="-40"
          y="-5"
          width="400"
          height="190"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation={width + ' .01'} />
        </filter>
        <g filter={width > 0 ? 'url(#' + id + 'pan)' : undefined}>
          <Harbor setup={{ rig: { ...home, pan, lens: 50 }, boat: -8.4 }} id={id} />
        </g>
      </>
    );
  },
} satisfies Record<string, Plate>;
