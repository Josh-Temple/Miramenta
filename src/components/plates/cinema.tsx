import {
  Backdrop,
  Blur,
  CoffeeCup,
  Fade,
  Person,
  Profile,
  Sea,
  type Plate,
  gold,
  ink,
  paper,
  red,
} from './shared';

import { Door, Eyeline, Grade, Insert, MatchShape, PushIn, Speaker } from './shots';

function progress(frame: number | undefined, begin: number, end: number) {
  if (frame === undefined) return 1;
  const t = Math.min(1, Math.max(0, (frame - begin) / (end - begin)));
  return t * t * (3 - 2 * t);
}

function Letter({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <rect x="-24" y="-16" width="48" height="32" fill={paper} />
      <path d="M-24-16L0 2L24-16M-24 16L-4-1M24 16L4-1" fill="none" stroke="#986245" />
      <circle r="5" fill={red} />
    </g>
  );
}

function Corridor() {
  return (
    <>
      <rect x="-90" y="-70" width="500" height="320" fill="#ae7748" />
      <path fill="#263538" d="M-90 240L144 89L398 227ZM-90-54L144 89L404-60Z" />
      {[-1, 1].map((i) => (
        <g key={i} transform={`translate(144 89) scale(${i} 1)`}>
          {[32, 58, 100, 156, 211].map((x, j) => (
            <g key={x}>
              <rect x={x} width={x * 0.12} y={-x * 0.63} height={x * 1.31} fill={ink} />
              <path
                d={`M${x * 1.21} ${-x * 0.37}h${x * 0.21}v${x * 0.77}h${-x * 0.21}Z`}
                fill={j % 2 ? '#f8cf87' : '#925436'}
              />
            </g>
          ))}
        </g>
      ))}
      <rect x="125" y="56" width="38" height="57" fill="#ffe2a2" />
      <path d="M125 113L163 113L220 231L13 231" fill="#dea955" opacity=".71" />
      <Person x={144} y={121} coat={ink} size={1.2} />
    </>
  );
}

export function RackFocus({
  focus,
  id,
  depth,
}: {
  focus: number;
  id: string;
  depth?: { near: number; far: number };
}) {
  return (
    <>
      <Backdrop fill="#332825" />
      <Blur id={id + 'far'} amount={depth?.far ?? 4.6 * (1 - focus)} />
      <Blur id={id + 'near'} amount={depth?.near ?? 4.6 * focus} />
      <g filter={`url(#${id}far)`}>
        <rect x="11" y="7" width="295" height="141" fill="#659598" />
        <path d="M28 72L113 31L232 68L312 40V147H9V75" fill="#2c525d" />
        <path d="M179 0V142M293 0V142M58 0V152M131 0V155M9 46H308" stroke="#3f2921" strokeWidth="8" />
        <path d="M89 0V27M61 39L78 19H102L119 39Z" stroke="#553d21" fill={gold} strokeWidth="2" />
        <Profile x={223} y={61} size={0.85} coat="#cb965e" />
      </g>
      <path d="M0 154L320 111V180H0" fill="#824729" />
      <g filter={`url(#${id}near)`}>
        <CoffeeCup x={90} y={154} size={1.29} />
      </g>
    </>
  );
}

export const cinema = {
  'dolly-vs-zoom': (b, _, frame) => <PushIn dolly={b} frame={frame} />,

  'deep-focus': (b, id) => (
    <>
      <Backdrop fill="#476667" />
      <Blur id={id} amount={3.2} />
      <g filter={b ? undefined : `url(#${id})`}>
        <rect x="217" y="28" width="72" height="112" fill={ink} />
        <rect x="223" y="34" width="60" height="106" fill="#e7b977" />
        <Person x={252} y={135} size={1.72} coat={ink} />
      </g>
      <Profile x={167} y={56} right size={1.06} coat="#cd733e" />
      <path fill="#5c3a2a" d="M0 136H320V180H0Z" />
      <g transform="rotate(-11 72 134)" filter={b ? undefined : `url(#${id})`}>
        <Letter x={72} y={134} size={1.8} />
      </g>
    </>
  ),

  'rack-focus': (b, id, frame) => <RackFocus focus={b ? progress(frame, 48, 72) : 0} id={id} />,

  'axis-180-rule': (b, _, frame) =>
    frame !== undefined ? (
      <Speaker sameSide={b} frame={frame} />
    ) : (
      <>
        <Backdrop fill={paper} />
        <path d="M23 53H297" stroke={ink} strokeDasharray="5 3" />
        {[87, 233].map((x, i) => (
          <g key={x} transform={`translate(${x} 53)`}>
            <circle r="14" fill={i ? ink : red} />
            <text y="4" fontSize="12" textAnchor="middle" fill="white" fontFamily="monospace">
              {i + 1}
            </text>
          </g>
        ))}
        <path d="M116 51H139L134 46M204 51H181L186 46" fill="none" stroke={ink} strokeWidth="2" />
        {[0, 1].map((i) => (
          <g
            key={i}
            transform={`translate(${i ? 210 : 110} ${i && !b ? 17 : 89}) scale(${i ? 1 : -1} ${i && !b ? -1 : 1})`}
          >
            <path d="M0 0L-98-25V-44Z" fill="#578991" opacity=".26" />
            <g transform="rotate(17)">
              <rect x="-6" y="-5" width="15" height="10" fill={ink} />
              <path d="M-4 0L-13-6V6Z" fill={ink} />
            </g>
          </g>
        ))}
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(${i ? 167 : 36} 106)`}>
            <rect width="117" height="65" fill="#a1bebe" />
            <Profile x={i && b ? 44 : 73} y={26} right={!i || !b} size={0.65} coat={i ? ink : red} />
          </g>
        ))}
      </>
    ),

  'scale-cue-low-angle': (b, id) => (
    <>
      <Fade id={id} colors={['#5f939d', '#fde1ac']} />
      <Backdrop fill={`url(#${id})`} />
      <circle cx="218" cy="67" r="42" fill="#ffdf9e" />
      <path d="M0 154L85 132L271 141L320 125V180H0" fill="#a77752" />
      <path d="M83 151L120 32L180 11L200 151Z" fill="#8e492e" />
      <path d="M180 11L201 29L240 151H200Z" fill={ink} />
      <path d="M141 151L164 17M94 117L193 106M104 85L188 65" stroke={ink} opacity=".5" fill="none" />
      <path d="M83 151H240L307 176H176Z" fill="#5e4330" />
      {b && <Person x={73} y={151} size={0.46} coat={ink} />}
    </>
  ),

  'correction-vs-grading': (b, _, frame) => <Grade matched={b} frame={frame} />,

  'shot-size': (b) => (
    <g transform={b ? 'translate(172 80) scale(3) translate(-156 -60)' : undefined}>
      <Backdrop fill="#774939" />
      <path d="M13 12H130V128H13Z" fill="#e4c599" />
      <path d="M17 16H126V124H17Z" fill="#65878e" />
      <path d="M71 16V124M17 69H126" stroke="#3b2924" strokeWidth="5" />
      <path d="M0 134H320V180H0Z" fill="#452b2b" />
      <path d="M17 134H130L272 180H111Z" fill="#d99051" />
      <path stroke={ink} strokeWidth="9" d="M158 109L155 159M172 109L178 159" />
      <Profile x={156} y={56} size={0.43} coat="#253a3d" />
    </g>
  ),

  'lateral-tracking': (b, id, frame) => (
    <>
      <Sea id={id} />
      <path d="M0 116H320V180H0Z" fill="#867860" />
      <g transform={`translate(${168 - (b ? 33 * progress(frame, 0, 71) : 0)} 67)`}>
        <rect width="77" height="55" fill={paper} />
        <path d="M-10 0L37-27L86 0Z" fill={red} />
        <path d="M12 16H30V34H12ZM47 16H63V55H47Z" fill="#316476" />
      </g>
      <g transform={`translate(${b ? -81 * progress(frame, 0, 71) : 0} 0)`}>
        <path d="M-20 107H440M-20 152H440" stroke="#44372c" strokeWidth="11" />
        {[21, 151, 281, 411].map((x) => (
          <path key={x} stroke={ink} strokeWidth="26" d={`M${x} 180V75`} />
        ))}
      </g>
    </>
  ),

  'dutch-angle': (b) => (
    <g transform={`rotate(${b ? 12 : 0} 160 90)`}>
      <Corridor />
    </g>
  ),

  'blocking-reveal': (b, _, frame) => (
    <>
      <Backdrop fill="#b89e72" />
      <path fill="#597775" d="M0 0H64L159 180H0ZM320 0H215L289 180H320Z" />
      <rect y="107" width="320" height="73" fill="#845334" />
      <Letter x={183} y={126} size={1.4} />
      <g transform={`translate(${183 - (b ? 115 * progress(frame, 24, 48) : 0)} 0)`}>
        <ellipse cy="46" rx="32" ry="41" fill="#13232a" />
        <path d="M-21 50H21V78Q73 87 65 180H-65Q-73 87-21 78Z" fill="#13232a" />
      </g>
    </>
  ),

  'match-on-action': (b, _, frame) => <Door match={b} frame={frame} />,
  'eyeline-match': (b, _, frame) => <Eyeline up={b} frame={frame} />,
  'insert-shot': (b, _, frame) => <Insert cut={b} frame={frame} />,
  'graphic-match': (b, _, frame) => <MatchShape match={b} frame={frame} />,

  'split-edit': (b) => (
    <>
      <Backdrop fill={ink} />
      <g fontSize="10" fontFamily="monospace" fill={paper}>
        <text x="16" y="24">
          VIDEO
        </text>
        <text x="16" y="103">
          AUDIO
        </text>
        <text x="303" y="24" textAnchor="end">
          {b ? 'L-CUT' : 'J-CUT'}
        </text>
      </g>
      {[160, b ? 184 : 136].map((cut, i) => (
        <g key={i} transform={`translate(0 ${i ? 110 : 31})`}>
          <rect x="16" width={cut - 16} height="42" fill="#80b5b2" />
          <rect x={cut} width={304 - cut} height="42" fill="#ec915a" />
          {[0, 1].map((j) => (
            <text
              key={j}
              x={j ? (304 + cut) / 2 : (16 + cut) / 2}
              y="25"
              fontSize="12"
              textAnchor="middle"
              fontFamily="sans-serif"
              fill={ink}
            >
              {j ? 'STATION' : 'ROOM'}
            </text>
          ))}
          <path d={`M${cut} 0v42`} stroke={ink} strokeWidth="3" />
        </g>
      ))}
      <path stroke={paper} d="M160 17V164" strokeDasharray="3 2" />
      <path d={`M160 82V91H${b ? 184 : 136}V102`} stroke={paper} strokeWidth="1.5" fill="none" />
    </>
  ),

  'offscreen-shadow': (b, id, frame) => (
    <>
      <Backdrop fill="#19303b" />
      <path d="M0 99H320V180H0Z" fill="#262129" />
      <path d="M147 10H245V101H147Z" fill="#372415" />
      <path d="M153 16H239V101H153Z" fill="#ffcc73" />
      <path d="M153 101H239L181 180H0V166Z" fill="#e6a059" />
      <path d="M0 112H320M0 134H320M0 162H320" stroke="#220f14" opacity=".32" />
      <clipPath id={id}>
        <path d="M153 101H239L181 180H0V166Z" />
      </clipPath>
      {b && (
        <g clipPath={`url(#${id})`}>
          <path
            transform={`translate(${160 * (1 - progress(frame, 18, 54))} 0)`}
            d="M193 101L211 101L177 132L147 144Q129 151 108 152L100 154C75 172 42 162 71 148L90 143L100 134Q111 128 124 129Z"
            fill="#3c2c2d"
          />
        </g>
      )}
    </>
  ),
} satisfies Record<string, Plate>;
