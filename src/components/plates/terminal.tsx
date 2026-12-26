import type { ReactNode } from 'react';
import { Backdrop, Blur, Profile, ink, paper, red } from './shared';

// Shared set and eyelines for the harbour sequence. All timings use a 24 fps timebase.
export const amber = '#d88e29',
  navy = '#203853',
  jade = '#376765';
export const steps = (n: number) => Array.from({ length: n }, (_, i) => i);
export const unit = (n: number) => Math.max(0, Math.min(1, n));
export const smooth = (n: number) => unit(n) ** 2 * (3 - 2 * unit(n));
const toX = (x: number, y: number, size: number) => 'translate(' + x + ' ' + y + ') scale(' + size + ')';
export function Envelope({
  x,
  y,
  size = 1,
  rotation = 0,
}: {
  x: number;
  y: number;
  size?: number;
  rotation?: number;
}) {
  return (
    <g transform={toX(x, y, size) + ' rotate(' + rotation + ')'}>
      <path fill="#8f261c" d="M-32-19H32V21H-32Z" />
      <path fill="#da371b" d="M-32-19H32V18H-32Z" />
      <path d="M-32 18L-5-3M32 18L5-3" stroke="#ac2417" fill="none" />
      <path fill="#a92d1a" d="M-32-18L0 9L32-18Z" />
      <path fill="#f3582c" d="M-32-19L0 4L32-19Z" />
    </g>
  );
}
export function Clock({
  x = 160,
  y = 90,
  size = 1,
  minutes = 55,
}: {
  x?: number;
  y?: number;
  size?: number;
  minutes?: number;
}) {
  return (
    <g transform={toX(x, y, size)}>
      <circle r="71" fill="#142a32" stroke="#bc975a" strokeWidth="4" />
      <circle r="63" fill={paper} />
      {steps(12).map((n) => (
        <path key={n} transform={'rotate(' + 30 * n + ')'} d="M0-57V-48" stroke={ink} strokeWidth="3" />
      ))}
      <path d="M0 0V-30" transform={'rotate(' + (120 + minutes / 2) + ')'} stroke={ink} strokeWidth="7" />
      <path d="M0 8V-47" transform={'rotate(' + minutes * 6 + ')'} stroke={ink} strokeWidth="4" />
      <circle r="5" fill={red} />
    </g>
  );
}
export function ClockShot({ minutes }: { minutes: number }) {
  return (
    <>
      <Backdrop fill="#254c51" />
      {steps(10).map((i) => (
        <path key={i} d={'M' + i * 36 + ' 0v180'} stroke="#20434a" strokeWidth="3" />
      ))}
      <path d="M0 12L204 0H304L0 118Z" fill="#ffcc77" opacity=".16" />
      <Clock minutes={minutes} />
    </>
  );
}
export function Ferry({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={toX(x, y, size)}>
      <path d="M-122 2L-14-5L65 1L0 4L-80 5Z" fill="#fcfcdb" />
      <path fill={ink} d="M-61-19H66L50 0H-56Z" />
      <path fill={red} d="M-56 0L-57-4H54L50 0Z" />
      <path fill={paper} d="M-55-19V-34H-45V-47H38V-35H53V-19Z" />
      <path d="M-23-47V-64H-9V-47" fill={red} />
      <path d="M-23-63H-9M19-47V-72M12-63H26" stroke={ink} strokeWidth="2" />
      {steps(9).map((i) => (
        <g key={i} fill="#295466">
          <rect x={-50 + i * 11} y="-31" width="8" height="8" />
          {i < 7 && <rect x={-41 + i * 11} y="-44" width="8" height="7" />}
        </g>
      ))}
    </g>
  );
}
export function Bay({ x = 160, late = false }: { x?: number; late?: boolean }) {
  return (
    <>
      <Backdrop fill={late ? '#ad9891' : '#ffe3b1'} />
      <circle cx="82" cy="69" r="25" fill={late ? '#ffd09d' : '#fff5d5'} />
      <path d="M0 74L38 57L129 87L202 50L260 68L320 55V101H0Z" fill={late ? '#5c6075' : '#95aaa3'} />
      <path d="M0 78L51 70L129 91L217 87L306 64L320 73V106H0Z" fill={late ? '#353951' : '#507677'} />
      <path d="M0 97H320V180H0Z" fill={late ? '#344961' : '#348094'} />
      <path
        stroke="#f0cc99"
        strokeWidth="1.5"
        opacity=".85"
        d="M68 101h35m-27 5h19m-28 9h42m-33 10h22m-38 9h42m-52 9h68m-57 8h51m-41 10h58m-76 12h68M222 138h50m-36-7h20m-100-20h24m-12 34h18M2 162h29m-9-48h23"
      />
      <Ferry x={x} y={129} size={0.94} />
    </>
  );
}
export function Office({ ship = 116 }: { ship?: number }) {
  return (
    <>
      <Bay x={ship} />
      <path d="M0 112H320V180H0ZM0 0H320V12H0Z" fill={jade} />
      <path stroke="#214949" strokeWidth="8" d="M34 0V114M151 0V114M272 0V114M0 35H320M0 110H320" />
      <path d="M0 116H320M155 0V104" stroke="#e5b776" strokeWidth="1.3" />
      <path d="M0 147H320V180H0Z" fill="#83543c" />
      <path d="M0 149H320M0 170H320" stroke="#cd9359" strokeWidth="2" />
    </>
  );
}
export function Passenger({
  x = 134,
  y = 68,
  size = 1.4,
  look = 0,
}: {
  x?: number;
  y?: number;
  size?: number;
  look?: number;
}) {
  return (
    <g transform={toX(x, y, size)}>
      <path d="M-58 65L-48 0L-4 5L-6 56Z" fill="#b96e44" />
      <path d="M-26 29L-5 34V48L-33 61Z" opacity=".45" fill="#7b3926" />
      <path d="M-91 145Q-96 53-67 48Q-70 38-54 31L-17 47L4 42L19 68L44 136" fill={amber} />
      <path d="M-67 48L-8 71L4 42L-12 58ZM-72 84L-28 72L-50 110Z" fill="#955022" />
      <path d="M-5 79L5 110M-45 38L-18 51" stroke="#f5c267" strokeWidth="2.5" />
      <g transform={'rotate(' + look + ')'}>
        <path d="M-59 3Q-65-27-33-34Q2-37 5-9L4 0L12 12L6 14L5 30Q3 39-17 34L-40 18L-54 14Z" fill="#eaa573" />
        <path d="M-49 12L-44-14L-23-6L-17 9L-26 16L-9 34L-21 33L-38 22Z" fill="#cb7f51" />
        <path
          fill={ink}
          d="M-58 17Q-80-24-54-33Q-41-52-7-39L11-26L3-18L-3-27Q-10-16-29-13L-31 3H-37L-40 14L-51 10Z"
        />
        <ellipse cx="-41" cy="6" rx="6" ry="9" fill="#df925b" />
        <path d="M-14-6Q-9-10 3-6M-14 1Q-7-3 2 0M-37 0L-33 8" strokeWidth="2.3" stroke={ink} fill="none" />
        <ellipse cx="-3" cy="1" rx="2.65" ry="3" fill="#17292d" />
        <path d="M4 21L-9 20" stroke="#703724" strokeWidth="1.8" />
        <path d="M2 27L-9 27L-24 21L-14 33L-1 34Z" fill="#8e4a35" opacity=".4" />
      </g>
    </g>
  );
}
export function Face({ look = 0 }: { look?: number }) {
  return (
    <>
      <Backdrop fill={jade} />
      <path d="M0 80L147 0H255L0 140ZM226 95L320 31V57L260 106Z" fill="#e3af70" opacity=".58" />
      <path d="M214 0V180M0 109H320" stroke="#234646" strokeWidth="12" />
      <path d="M212 138H320V180H212Z" fill="#8c5636" />
      <Passenger x={141} y={61} size={1.72} look={look} />
    </>
  );
}
export function Shoulder({ right = false }: { right?: boolean }) {
  return (
    <g transform={right ? 'translate(320) scale(-1 1)' : undefined}>
      <path d="M-10-6H33Q65 13 55 62L40 81L51 127H-10Z" fill="#8a4b30" />
      <path d="M-10-5H50L62 20L45 15L34 63L12 63L4 79L-12 78Z" fill="#151f23" />
      <path d="M-9 69L52 88L55 105L90 131L110 184H-9Z" fill={right ? navy : amber} />
      <path d="M-3 79L53 105L9 98L79 125L59 170H-9Z" fill="#132630" opacity=".27" />
    </g>
  );
}

export function Counter({
  shoulder = false,
  reaching = 1,
  id,
}: {
  shoulder?: boolean;
  reaching?: number;
  id: string;
}) {
  const x = 206 - 64 * reaching;
  return (
    <>
      <Office ship={92} />
      <Profile x={225} y={52} size={1.13} coat={navy} />
      <path d={'M246 120L' + x + ' 141'} stroke="#304c62" strokeWidth="24" strokeLinecap="round" />
      <path d={'M' + (x + 8) + ' 140l-17 4'} stroke="#e7a271" strokeWidth="12" strokeLinecap="round" />
      <Envelope x={x - 15} y={146} size={0.81} rotation={6} />
      <path d={'M' + (x - 4) + ' 132l-5 5'} stroke="#edac7f" strokeWidth="6" strokeLinecap="round" />
      {shoulder && (
        <>
          <Blur id={id + 'shoulder'} amount={1.9} />
          <g filter={'url(#' + id + 'shoulder)'}>
            <Shoulder />
          </g>
        </>
      )}
    </>
  );
}

export function Master({
  reach = 1,
  look = 0,
  ship = 133,
}: {
  reach?: number;
  look?: number;
  ship?: number;
}) {
  const x = 197 - 64 * reach;
  return (
    <>
      <Office ship={ship} />
      <Passenger x={82} y={69} size={0.75} look={look} />
      <Profile x={230} y={68} size={0.76} coat={navy} />
      <path d="M86 124H223L249 180H54Z" fill="#9f5d3d" />
      <path d="M54 175H248" stroke="#623b2d" strokeWidth="10" />
      <path d={'M236 119L' + (x + 18) + ' 126'} stroke="#2d475c" strokeWidth="16" strokeLinecap="round" />
      <path d={'M' + (x + 16) + ' 126h-10'} stroke="#e7a271" strokeWidth="8" strokeLinecap="round" />
      <Envelope x={x} y={130} size={0.56} rotation={3} />
    </>
  );
}
export function Bench({ letter = true }: { letter?: boolean }) {
  return (
    <>
      <Backdrop fill="#274b4b" />
      <path fill="#ad7449" d="M0 67L320 9V180H0Z" />
      <path d="M0 95L320 67V160L0 121Z" fill="#75402e" />
      <path fill="#d49053" d="M0 101L320 77V140L0 117Z" />
      <path
        d="M76 54V95L59 119M162 35V88L151 125M257 19V81L248 133"
        stroke="#613627"
        strokeWidth="5"
        fill="none"
      />
      <path d="M65 0L120 180H260L176 0Z" fill="#ffe39b" opacity=".34" />
      {letter && (
        <g transform="translate(201 108) skewX(-20) scale(1.28 .7)">
          <Envelope x={0} y={0} rotation={6} />
        </g>
      )}
    </>
  );
}
export function LetterShot() {
  return (
    <>
      <Backdrop fill="#8e5135" />
      <path d="M0 37H320M0 150H320" stroke="#5d3e2f" strokeWidth="3" />
      <path d="M21 0H182L270 180H95Z" fill="#f9bb61" opacity=".35" />
      <Envelope x={160} y={90} size={3.28} rotation={-6} />
    </>
  );
}

// Show full width stills: a two-up pair, a lead frame plus two inserts, or a contact sheet.
export function Story({
  frame,
  times,
  draw,
}: {
  frame?: number;
  times: number[];
  draw: (f: number, index: number) => ReactNode;
}) {
  if (frame !== undefined) return draw(frame, 0);
  const n = times.length;
  return (
    <>
      <Backdrop fill="#102530" />
      {times.map((f, i) => {
        const w = n === 3 && i === 0 ? 201 : n === 3 ? 109 : 151;
        const x = n === 3 ? (i ? 207 : 3) : 6 + 157 * (i % 2);
        const y = n === 2 ? 46 : n === 3 ? (i === 0 ? 33 : i === 1 ? 25 : 94) : 4 + 87 * Math.floor(i / 2);
        return (
          <svg key={i} x={x} y={y} width={w} height={(w * 9) / 16} viewBox="0 0 320 180" overflow="hidden">
            {draw(f, i)}
          </svg>
        );
      })}
    </>
  );
}

export function PointOfView({ reach }: { reach: number }) {
  const y = 115 + 18 * reach;
  const w = 35 + reach * 27;
  return (
    <>
      <Office ship={55} />
      <path fill={navy} d="M79 164Q87 97 114 91L142 83H177L209 94Q235 105 235 164Z" />
      <path fill="#cc8052" d="M143 66H177V92L159 116L143 92Z" />
      <path
        fill={ink}
        d="M112 90Q119 81 118 49Q118 4 160 4Q202 4 202 48Q202 79 213 86L182 88L169 26L133 91Z"
      />
      <path fill="#efb183" d="M130 42Q130 22 161 16Q165 35 191 38V57Q186 82 160 86Q131 78 130 53Z" />
      <path
        stroke={ink}
        strokeWidth="2"
        fill="none"
        d="M138 41Q145 36 152 40M168 40Q175 36 182 41M137 48Q144 44 151 48M169 48Q177 44 183 48"
      />
      <circle cx="145" cy="48" r="2.5" fill={ink} />
      <circle cx="175" cy="48" r="2.5" fill={ink} />
      <path d="M160 49L156 60L162 61M151 69Q160 72 169 69" fill="none" stroke="#944c37" strokeWidth="1.6" />
      <path
        d={'M111 116L' + (160 - w * 0.95) + ' ' + (y + 5)}
        stroke="#37566b"
        strokeLinecap="round"
        strokeWidth="33"
      />
      <path fill="#7a4933" d="M0 150H320V180H0Z" />
      <Envelope x={160} y={y} size={w / 32} />
      <path
        d={'M' + (153 - w) + ' ' + y + 'q-3-24 19-17l11 6'}
        fill="none"
        stroke="#efa979"
        strokeLinecap="round"
        strokeWidth="12"
      />
    </>
  );
}
