import { Backdrop, Fade, Person, Profile, Sea, type Plate, gold, ink, paper, red } from './shared';

function Sail({ y }: { y: number }) {
  return (
    <g transform={`translate(189 ${y})`}>
      <path fill={ink} d="M-25 0H27L18 7H-16Z" />
      <path fill={paper} d="M-19-3H-1V-44Z" />
      <path fill={red} d="M1-4V-38L20-7Z" />
      <ellipse cy="10" rx="23" ry="1.5" fill={ink} opacity=".4" />
    </g>
  );
}

function Bicycle({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 128)`}>
      {[-31, 31].map((i) => (
        <g key={i} transform={`translate(${i})`}>
          <circle r="20" fill="none" stroke={ink} strokeWidth="3" />
          {[0, 45, 90, 135].map((a) => (
            <path key={a} d="M-20 0H20" stroke={ink} opacity=".4" transform={`rotate(${a})`} />
          ))}
        </g>
      ))}
      <path
        d="M-31 0L-14-25L-2 0H-31M-2 0L22-25H-14M-10-32H-23M31 0L20-33H30"
        stroke={ink}
        strokeWidth="3"
        fill="none"
      />
      <path d="M-14-35L-3-56L4-54L18-34L26-33" stroke={red} strokeWidth="6" fill="none" />
      <path d="M-21-35L-9-62L6-57L-4-35Z" fill={red} />
      <path d="M-14-34L1-22L-2-1M-11-34L-18-17L-5 0" stroke={ink} strokeWidth="6" fill="none" />
      <circle cx="4" cy="-67" r="8" fill={ink} />
      <path fill={paper} d="M-6-67Q2-85 14-69Z" />
    </g>
  );
}

export const composition = {
  'rule-of-thirds': (b, id) => (
    <>
      <Sea id={id} horizon={112} />
      <path d="M0 110H84V114H0" fill={ink} />
      <path d="M41 110L42 94H46L47 110Z" fill={paper} />
      <path d="M40 94H48L44 90Z" fill={red} />
      <Profile x={b ? 213.33 : 160} y={60} size={1.4} />
    </>
  ),

  'negative-space': (b, id) => (
    <>
      <Fade id={id} colors={['#9dbdc1', '#e4e5d8', '#f4cb9e']} />
      <Backdrop fill={`url(#${id})`} />
      {!b &&
        [56, 89, 67, 107, 70, 87, 98, 63, 101].map((h, i) => (
          <g key={i} transform={`translate(${i * 37 - 6} ${142 - h})`}>
            <rect width="36" height={h} fill={i % 2 ? '#617d82' : '#82989a'} />
            <path d="M3 2H33M8 0V-12H18V0" stroke={ink} opacity=".4" fill="none" />
            {Array.from({ length: Math.floor(h / 14) }, (_, n) => (
              <path
                key={n}
                d={`M5 ${n * 13 + 10}h24`}
                stroke={ink}
                strokeWidth="6"
                opacity=".6"
                strokeDasharray="6 3"
              />
            ))}
          </g>
        ))}
      <rect y="142" width="320" height="38" fill="#73949c" />
      <path fill={ink} d="M0 140H258V152H0Z" />
      <path d="M0 140H258" stroke={paper} strokeWidth="2" />
      <path d="M23 165H164M198 159H243M267 152H310M90 173H134" stroke={paper} opacity=".6" />
      <Person x={227} y={139} size={0.72} />
    </>
  ),

  'leading-lines': (b, id) => {
    const x = b ? 207 : 87;
    return (
      <>
        <Sea id={id} horizon={83} />
        <path d="M180 83L191 75H223L235 83Z" fill={ink} />
        <path d="M196 77L201 38H213L218 77Z" fill={paper} />
        <path d="M200 47H214L216 57H198ZM197 36L207 28L217 36Z" fill={red} />
        <path d="M196 39H218M203 33V28H211V33" stroke={ink} strokeWidth="3" />
        <path d={`M${x - 8} 83h16L274 180H46Z`} fill="#b08762" />
        {Array.from({ length: 11 }, (_, i) => {
          const f = (i * i) / 110;
          return (
            <path
              key={i}
              d={`M${x - 8 + (54 - x) * f} ${83 + 97 * f}h${16 + 212 * f}`}
              stroke="#71543c"
              strokeWidth={0.5 + f * 2}
            />
          );
        })}
        {[1, -1].map((s) => (
          <g key={s}>
            {[0.1, 0.25, 0.5, 0.88].map((f) => (
              <path
                key={f}
                stroke={ink}
                strokeWidth={2 + f * 6}
                d={`M${x + s * 8 + (160 + s * 106 - x) * f} ${84 + f * 97}v${-8 - 52 * f}`}
              />
            ))}
            <path d={`M${x + s * 8} 78L${160 + s * 114} 123`} stroke={ink} strokeWidth="4" />
          </g>
        ))}
      </>
    );
  },

  'frame-within-frame': (b, id) => (
    <>
      <Sea id={id} />
      <Sail y={116} />
      {b && (
        <>
          <path fill="#203941" fillRule="evenodd" d="M0 0H320V180H0ZM61 180V121A99 99 0 0 1 259 121V180Z" />
          <path d="M44 180V120A116 116 0 0 1 276 120V180" fill="none" stroke="#39575d" strokeWidth="10" />
          <path d="M0 157H320V180H0Z" fill={ink} />
          <path d="M0 157H320" stroke="#52767a" strokeWidth="4" />
        </>
      )}
    </>
  ),

  'axial-symmetry': (b) => (
    <g transform={`translate(${b ? 160 : 119} 0)`}>
      <rect x="-240" width="480" height="180" fill="#d59e68" />
      <path d="M-190 180L0 92L190 180M-190 0L0 92L190 0" fill={paper} />
      <path d="M-165 180L0 92L165 180M0 92V180M-63 180L0 92L63 180" fill="none" stroke="#95664a" />
      {[1, 0.72, 0.48, 0.32, 0.2].map((s) => (
        <g key={s} transform={`translate(0 92) scale(${s})`}>
          <path fillRule="evenodd" fill={ink} d="M-161-158H161V81H-161ZM-134 81V-6A134 134 0 0 1 134-6V81Z" />
          <path d="M-137 81V-6A137 137 0 0 1 137-6V81" stroke="#f1c393" fill="none" strokeWidth="8" />
          <rect x="-87" y="82" width="174" height="1" fill="#80583d" />
        </g>
      ))}
      <path d="M-12 108V84A12 12 0 0 1 12 84V108" fill={red} />
    </g>
  ),

  'diagonal-rhythm': (b, id) => (
    <>
      <Fade id={id} colors={['#142537', '#3d5560']} />
      <Backdrop fill={`url(#${id})`} />
      <g transform={`rotate(${b ? -23 : 0} 160 90)`}>
        <path stroke="#091622" strokeWidth="2" d="M-50 61H371" />
        {[-2, -1, 0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${160 + i * 60} 90) rotate(${b ? 23 : 0})`}>
            <path d="M0-33V-18M0 18V40" stroke="#562f2c" strokeWidth="3" />
            <rect x="-10" y="-23" width="20" height="46" fill={ink} />
            <rect x="-18" y="-20" width="36" height="40" rx="12" fill={gold} />
            <rect x="-13" y="-18" width="26" height="36" rx="10" fill="#ffdc91" />
            {[-12, -6, 0, 6, 12].map((y) => (
              <path key={y} d={`M-17 ${y}h34`} stroke="#b85828" opacity=".5" />
            ))}
          </g>
        ))}
      </g>
    </>
  ),

  'triangle-group': (b) => (
    <>
      <Backdrop fill="#2e635c" />
      {[-1, 0, 1].map((i) => (
        <g key={i} transform={`translate(${160 + i * 75} ${b && i === 0 ? 44 : 114})`}>
          <ellipse cx="10" cy="8" rx="36" ry="30" fill="#153f3b" />
          <circle r="31" fill="#df6326" />
          <circle cx="-4" cy="-4" r="26" fill="#f6952d" />
          <path d="M-19-8Q-16-20-6-19" stroke="#ffcf69" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M2-8Q28-8 28-27Q7-28 2-8" fill="#244f31" />
          <path d="M4-11L22-23" stroke="#7e9842" />
        </g>
      ))}
    </>
  ),

  's-curve': (b) => (
    <>
      <Backdrop fill="#f7deaf" />
      <circle cx="94" cy="43" r="19" fill="#f27742" />
      <path fill="#809894" d="M0 30L66 64L110 40L163 64L236 24L320 48V98H0Z" />
      <path fill="#435f57" d="M0 49Q100 40 190 80L252 45L320 34V180H0Z" />
      <path fill="#8e995e" d="M0 69Q138 81 320 65V180H0Z" />
      <path fill="#babc78" d="M0 90L194 75L320 121V180H0Z" />
      <path
        fill="#295f73"
        d={
          b
            ? 'M153 76C45 88 218 92 202 107C177 127 17 121 127 180H217C22 130 227 140 239 109C246 85 68 88 160 76Z'
            : 'M153 76H160L217 180H127Z'
        }
      />
      <path
        fill={paper}
        opacity=".74"
        d={
          b
            ? 'M161 76Q82 84 160 89C290 105 191 124 138 128Q215 118 204 106C192 96 129 90 124 84Q118 80 161 76'
            : 'M157 76L159 76L179 180L156 180Z'
        }
      />
      <path d="M0 116L34 134L77 180H0M320 92L260 148L234 180H320" fill="#305448" />
    </>
  ),

  'break-the-pattern': (b) => (
    <>
      <Backdrop fill="#d3d7cc" />
      {Array.from({ length: 24 }, (_, i) => (
        <g key={i} transform={`translate(${24 + (i % 6) * 54} ${16 + Math.floor(i / 6) * 49})`}>
          <circle cx="3" cy="4" r="23" fill="#222b36" opacity=".24" />
          <path fill={b && i === 9 ? red : '#386580'} d="M0-23L16-16L23 0L16 16L0 23L-16 16L-23 0L-16-16Z" />
          <path d="M0 0V-23L16-16ZM0 0H23L16 16ZM0 0V23L-16 16ZM0 0H-23L-16-16Z" fill="white" opacity=".2" />
          <path d="M-16 16L16-16L23 0L16 16L0 23Z" opacity=".16" />
          <path
            d="M0-23V23M-23 0H23M-16-16L16 16M-16 16L16-16"
            stroke={paper}
            opacity=".4"
            strokeWidth=".5"
          />
          <circle r="1.6" fill={paper} />
        </g>
      ))}
    </>
  ),

  'overlap-depth': (b) => (
    <>
      <Backdrop fill="#e2b987" />
      <rect y="117" width="320" height="63" fill="#8f644f" />
      <ellipse cx="220" cy="145" rx="71" ry="6" fill="#634436" />
      <path d="M186 28H224V61Q259 96 232 144H178Q151 96 186 61Z" fill="#2f585a" />
      <path d="M205 31V63Q221 101 205 144H232Q259 96 224 61V31Z" opacity=".2" />
      <ellipse cx="205" cy="28" rx="19" ry="4" fill={ink} />
      <g transform={`translate(${b ? 148 : 92} 144)`}>
        <ellipse cx="13" cy="1" rx="55" ry="7" fill="#634436" />
        <path d="M-25-84H25V-63Q63-49 32 0H-32Q-63-49-25-63Z" fill="#bc542e" />
        <path d="M-18-84H8V-64Q31-39 9 0H-32Q-63-49-25-63V-84" fill="#e7854f" />
        <ellipse cy="-84" rx="25" ry="4" fill="#7d4027" />
        <path d="M-43-35Q0-22 43-35M-42-29Q0-16 42-29" stroke={paper} fill="none" strokeWidth="2" />
      </g>
    </>
  ),

  'horizon-height': (b, id) => (
    <>
      <Sea id={id} horizon={b ? 120 : 60} />
      <Sail y={b ? 129 : 69} />
    </>
  ),

  'avoid-tangents': (b) => (
    <>
      <Backdrop fill="#edc79d" />
      <path fill="#ba6951" d="M0 148V100H50V76H92V111H183V84H224V128H320V180H0Z" />
      <g transform={`translate(${b ? 56 : 162} 0)`}>
        <path d="M0 130V32Q1 10 22 17" stroke={ink} fill="none" strokeWidth="6" />
        <path d="M7 28Q19 0 37 28Z" fill={ink} />
        <path d="M11 28Q22 44 33 28" fill={paper} />
      </g>
      <Profile x={134} y={91} size={1.25} />
    </>
  ),

  'visual-counterweight': (b, id) => (
    <>
      <Sea id={id} horizon={74} />
      <path fill={ink} d="M0 21L60 42L76 57L109 64L119 105L135 117H0Z" />
      <path fill="#315262" d="M8 33L60 42L76 57L109 64L119 105L87 68L54 59L71 101Z" />
      <path d="M0 117H125L76 124L99 126L0 138Z" fill={ink} opacity=".45" />
      {b && (
        <g transform="translate(253 123)">
          <ellipse rx="17" ry="3" fill={ink} opacity=".45" />
          <path d="M-9 0L-8-8L-3-11V-24H3V-11L8-8L9 0" fill="#ff431e" />
          <path d="M-10-5H10M-4-17H4" stroke={paper} strokeWidth="2" />
          <path d="M-6 6H6M-3 10H5" stroke="#f45838" strokeWidth="2" />
        </g>
      )}
    </>
  ),

  headroom: (b, id) => (
    <>
      <Fade id={id} colors={['#eed8b0', '#c4845e']} />
      <Backdrop fill={`url(#${id})`} />
      <Profile x={197} y={b ? 64 : 111} right size={1.55} coat="#275361" />
    </>
  ),

  'lead-room': (b, id) => (
    <>
      <Sea id={id} horizon={87} />
      <path d="M0 120H320V180H0Z" fill="#d1ae7b" />
      <path d="M0 119H320" stroke={ink} strokeWidth="5" />
      <path d="M0 171H320" stroke={paper} strokeWidth="4" strokeDasharray="32 21" />
      <Bicycle x={b ? 85 : 244} />
    </>
  ),

  'implied-gaze': (b) => (
    <>
      <Backdrop fill="#d0c9b7" />
      <Profile x={78} y={54} right tilt={b ? -39 : 0} size={1.05} coat="#266472" />
      <Profile x={242} y={54} tilt={b ? -39 : 0} size={1.05} />
      <path d="M0 145H320V180H0Z" fill="#845139" />
      <rect x="141" y="128" width="38" height="22" fill={ink} />
      <path d="M139 130H181M160 126V150" stroke={gold} strokeWidth="3" />
      <path
        d={b ? 'M93 67L144 114M227 67L176 114' : 'M102 54H218'}
        stroke={ink}
        strokeWidth="1.1"
        strokeDasharray="3 4"
        opacity=".73"
      />
    </>
  ),
} satisfies Record<string, Plate>;
