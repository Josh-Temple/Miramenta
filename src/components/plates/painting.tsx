import { Backdrop, Blur, Fade, Profile, type Plate, gold, ink, paper, red } from './shared';

function Sphere({
  id,
  light,
  mid,
  shade,
  bounce,
}: {
  id: string;
  light: string;
  mid: string;
  shade: string;
  bounce: string;
}) {
  return (
    <>
      <radialGradient id={id} cx=".28" cy=".24" r=".79">
        <stop stopColor={light} />
        <stop offset=".53" stopColor={mid} />
        <stop offset=".78" stopColor={shade} />
        <stop offset="1" stopColor={bounce} />
      </radialGradient>
      <circle cx="138" cy="85" r="61" fill={`url(#${id})`} />
    </>
  );
}

function Valley({ haze }: { haze: boolean }) {
  return (
    <>
      <Backdrop fill="#f7dcb0" />
      <circle cx="106" cy="40" r="19" fill="#fff6d5" />
      <path
        fill={haze ? '#b1b9b4' : '#395460'}
        d="M0 63L32 41L75 69L98 56L121 63L162 34L189 47L214 28L242 53L261 47L320 60V180H0Z"
      />
      <path
        fill={haze ? '#72949b' : '#344e5d'}
        d="M0 82L50 70L69 83L85 77L117 89L141 75L212 96L263 58L279 63L320 38V180H0Z"
      />
      <path fill={haze ? '#446c73' : '#2d4957'} d="M0 74L62 98L111 90L153 107L192 121L278 89L320 71V180H0Z" />
      <path d="M170 112Q282 122 193 130Q136 135 230 151Q96 131 174 126Q245 121 170 112" fill="#cfdfdc" />
      <path
        d="M0 80L38 97L66 101L89 119L126 126L203 180H0ZM320 90L303 123L274 131L252 153L193 180H320Z"
        fill="#294653"
      />
      <path d="M16 102L32 53L36 27M32 56L65 47M22 82L55 66" stroke={ink} strokeWidth="5" fill="none" />
      <path
        d="M-10 35L10 28L18 18L35 20L58 15L79 29L64 32L28 30ZM34 48L52 34L73 39L87 52ZM10 75L50 55L73 69Z"
        fill="#153437"
      />
      <rect x="79" y="102" width="29" height="13" fill="#cf955b" />
      <path d="M73 104L87 93H104L114 104ZM99 108H105V115H99Z" fill={ink} />
      <path d="M64 114L111 114L140 136L80 121Z" fill="#b37549" />
    </>
  );
}

export const painting = {
  chiaroscuro: (b, id) => (
    <>
      <Backdrop fill="#42352e" />
      <rect y="101" width="320" height="79" fill="#967250" />
      <ellipse cx="184" cy="139" rx="94" ry="13" fill="#4c392d" />
      <ellipse cx="144" cy="145" rx="37" ry="5" fill="#21191b" />
      <Sphere
        id={id}
        light={b ? '#fff4cb' : '#d5b991'}
        mid="#b99467"
        shade={b ? '#3d271d' : '#937350'}
        bounce={b ? '#84583a' : '#ac8962'}
      />
    </>
  ),

  velatura: (b, id) => (
    <>
      <Backdrop fill="#302b2a" />
      <Fade
        id={id}
        horizontal
        colors={['#463c35', '#ffe8be', '#806651', '#eee3c1', '#675241', '#27232a', '#d6ba9b', '#573c34']}
      />
      <path fill={`url(#${id})`} d="M40 15H280L300 160H20Z" />
      <path
        d="M50 15Q78 90 49 160H80Q114 78 74 15M210 15Q166 150 126 160H175Q205 109 210 15"
        fill="#3e3230"
        opacity=".44"
      />
      <path d="M34 58H286L295 122H25Z" fill="#b93a26" opacity={b ? 0.53 : 1} />
      <path d="M60 158Q131 141 267 158" stroke="#291d1b" strokeWidth="2" opacity=".3" fill="none" />
    </>
  ),

  sfumato: (b, id) => (
    <>
      <Backdrop fill="#44362c" />
      <Blur id={id} amount={4.6} />
      <Fade id={id + 'tone'} horizontal colors={['#fff', '#fff', '#222', '#000']} />
      <mask id={id + 'blend'}>
        <rect width="320" height="180" fill={`url(#${id}tone)`} />
      </mask>
      <g transform="translate(320) scale(-1 1)">
        <g filter={b ? `url(#${id})` : undefined}>
          <Profile x={122} y={77} size={1.85} coat="#382b26" skin="#bd8961" hair="#231c18" />
        </g>
        <g mask={`url(#${id}blend)`}>
          <Profile x={122} y={77} size={1.85} coat="#382b26" skin="#bd8961" hair="#231c18" />
        </g>
      </g>
    </>
  ),

  impasto: (b) => (
    <>
      <Backdrop fill="#32435c" />
      {[
        'M29 81Q82 32 172 34',
        'M33 106Q123 62 194 55',
        'M97 103Q140 75 267 77',
        'M131 123Q230 96 279 103',
        'M172 145Q239 123 277 130',
      ].map((d, i) => (
        <g key={d} fill="none" strokeLinecap="square">
          {b && <path d={d} transform="translate(2 7)" stroke="#141f33" strokeWidth="13" />}
          <path d={d} stroke={['#c78536', '#e9a343', '#eadba3', '#b77134', '#e59b4e'][i]} strokeWidth="16" />
          {b &&
            [-7, -1, 4, 7].map((y) => (
              <path
                key={y}
                d={d}
                transform={`translate(0 ${y})`}
                stroke={y === -7 || y === 4 ? '#fff3cb' : '#76471e'}
                strokeWidth={y === -7 ? 3 : 1.5}
                strokeDasharray="34 2 18 1 6 3"
                opacity=".85"
              />
            ))}
        </g>
      ))}
    </>
  ),

  'aerial-perspective': (b) => <Valley haze={b} />,

  'limited-palette': (b) => (
    <>
      <Backdrop fill={b ? '#b8a189' : '#ac8ac0'} />
      <path d="M0 105H320V180H0" fill={b ? '#ce984f' : '#ecb32e'} />
      <path fill={b ? '#514844' : '#167885'} d="M0 140L73 107L174 118L255 106L320 119V180H0Z" />
      <path d="M65 105L190 157L106 180L10 141Z" fill={b ? '#e2d7bc' : '#62b37a'} />
      <path d="M134 29H178V65Q225 100 178 130H128Q97 90 134 65Z" fill={b ? '#373739' : '#2744a1'} />
      <path d="M134 65L149 59Q118 123 159 129H128Q97 90 134 65" fill={b ? '#777675' : '#577ad5'} />
      <ellipse cx="156" cy="29" rx="22" ry="4" fill={ink} />
      <circle cx="99" cy="116" r="24" fill={b ? '#a76e32' : '#fa7424'} />
      <circle cx="196" cy="130" r="22" fill="#da4226" />
      <path fill={b ? '#eedbb4' : '#efd448'} d="M217 83H285Q281 116 250 117Q222 115 217 83" />
      <path d="M181 125L195 115L208 118" fill="none" stroke="#fb9b67" strokeWidth="3" />
    </>
  ),

  notan: (b) => (
    <g fill={ink}>
      <Backdrop fill={paper} />
      <path d="M0 63L54 34L139 74L245 47L320 94V180H0Z" fill={b ? paper : '#cbc2ae'} />
      <path d="M0 92H320V180H0Z" fill={b ? ink : '#615e55'} />
      <path d="M180 99L208 99L260 123L175 180H19L198 118Z" fill={b ? paper : '#cbc2ae'} />
      <path d="M102 59H171V124H102Z" fill={b ? ink : '#615e55'} />
      <path d="M171 59L194 43L216 59V99H171Z" fill={paper} />
      <path d="M84 66L117 36H193L164 66Z" />
      <path d="M162 65L193 37L222 65" stroke={ink} strokeWidth="6" fill="none" />
      <path d="M91 127L40 130L50 101L51 79Q10 74 26 51Q10 20 52 17Q70-3 86 24Q112 55 69 75L72 104Z" />
      <path d="M272 120V74Q238 58 265 32Q288 3 303 35Q326 71 285 78L296 121Z" fill={b ? ink : '#423d37'} />
    </g>
  ),

  'warm-cool': (b) => (
    <>
      <Backdrop fill="#99b0b8" />
      <rect y="102" width="320" height="78" fill="#dab06b" />
      <path d="M50 70L166 30L232 58L111 93Z" fill="#ffe8b6" />
      <path d="M50 70L111 93V158L50 127Z" fill="#edbf72" />
      <path fill={b ? '#62789a' : '#927057'} d="M111 93L232 58V115L320 142L217 171L111 158Z" />
      <path d="M111 93L232 58V115L111 158Z" fill="#fff" opacity=".06" />
      <path d="M151 145V106L179 97V135Z" fill={ink} />
      <path d="M154 141V109L162 111V139Z" fill="#c8a683" />
    </>
  ),

  'simultaneous-contrast': (b) => (
    <>
      <Backdrop fill={b ? '#277eae' : '#da782c'} />
      <rect x="124" y="54" width="72" height="72" fill="#929292" />
    </>
  ),

  'complement-mixing': (b) => (
    <>
      <Backdrop fill="#f0dfb9" />
      <path d="M106 184Q120 111 233 38" stroke="#454932" strokeWidth="5" fill="none" />
      {[
        [112, 156, -163],
        [121, 128, 5],
        [140, 109, -146],
        [157, 87, -5],
        [174, 76, -126],
        [197, 49, -3],
      ].map(([x, y, a], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
          <path d="M0 0Q27-44 83-11Q44 29 0 0" fill={b ? '#7a803a' : '#33a74d'} />
          <path d="M0 0Q26-8 82-11Q42 27 0 0" fill="#15291b" opacity=".19" />
          <path
            d="M0 0Q30-8 76-10M27-4L42-19M40-6L55 4"
            stroke="#f5ecb2"
            strokeWidth="1.4"
            opacity=".63"
            fill="none"
          />
        </g>
      ))}
    </>
  ),

  'broken-color': (b, id) => (
    <>
      <pattern id={id} width="16" height="12" patternUnits="userSpaceOnUse">
        <rect width="16" height="12" fill="#315984" />
        <path d="M0 0H8V6H0ZM8 6H16V12H8Z" fill="#dea544" />
      </pattern>
      <Backdrop fill="#315984" />
      <rect width={b ? 320 : 160} height="180" fill={b ? `url(#${id})` : '#dea544'} />
    </>
  ),

  scumbling: (b, id) => (
    <>
      <Backdrop fill="#303746" />
      <pattern id={id} width="63" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-9)">
        {Array.from({ length: 65 }, (_, i) => (
          <path
            key={i}
            stroke={i % 4 === 0 ? gold : '#f1e6be'}
            strokeWidth={1 + (i % 3)}
            strokeLinecap="round"
            d={`M${(i * 19 + i * i * 7) % 62} ${(i * 21) % 40}l${4 + ((i * 31) % 19)} -1`}
          />
        ))}
      </pattern>
      <path
        d="M38 64L266 28L257 39L284 44L271 99L295 112L79 152L88 144L36 148L47 128L28 126Z"
        fill={b ? `url(#${id})` : '#f1e6be'}
      />
    </>
  ),

  'wet-on-wet': (b, id) => (
    <>
      <Backdrop fill="#f7efdc" />
      <filter id={id} x="-20%" y="-50%" width="140%" height="200%">
        <feTurbulence baseFrequency=".04" numOctaves="3" seed="42" result="fibers" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="fibers"
          scale={b ? 53 : 4}
          xChannelSelector="R"
          yChannelSelector="G"
        />
        <feGaussianBlur stdDeviation={b ? 3 : 0.15} />
      </filter>
      <Fade id={id + 'wash'} colors={['#6698c1', '#23578e', '#5f9fc2', '#bbd1d8']} />
      <g filter={`url(#${id})`}>
        <path
          d="M31 101Q35 68 77 73Q87 47 119 53Q166 19 180 72Q224 56 235 93Q268 83 284 117L48 136Z"
          fill={`url(#${id}wash)`}
        />
        <path d="M43 110Q114 72 208 110L255 116L99 122Z" fill="#213879" opacity=".36" />
      </g>
    </>
  ),

  'reserve-whites': (b, id) => (
    <>
      <Fade id={id} colors={['#91bcbc', '#317e98', '#204467']} />
      <Backdrop fill={`url(#${id})`} />
      {Array.from({ length: 20 }, (_, i) => (
        <path
          key={i}
          d={`M-5 ${i * 10}q23 ${(i % 3) * 4 - 3} 58 -1t55 0t65 3t90 -1t80 3`}
          stroke={i % 3 === 0 ? '#164872' : '#7eb1b9'}
          opacity=".48"
          strokeWidth={1 + (i % 4)}
          fill="none"
        />
      ))}
      {b &&
        Array.from({ length: 29 }, (_, i) => (
          <path
            key={i}
            transform={`translate(${110 + ((i * 53) % 95) - i * 0.86} ${18 + i * 5}) scale(${0.39 + i / 34})`}
            d="M-26 0L-6-2L18 0L6 1L41 2L-9 4Z"
            fill="#fff8dd"
          />
        ))}
    </>
  ),

  'contour-hatching': (b) => (
    <>
      <Backdrop fill="#efdbb3" />
      <g stroke="#3d3729" fill="none" strokeWidth="1.75">
        <ellipse cx="160" cy="29" rx="64" ry="16" />
        <path d="M96 29V144C96 165 224 165 224 144V29" />
        {Array.from({ length: 10 }, (_, i) => {
          const y = 52 + i * 9;
          return <path key={i} d={b ? `M96 ${y}c0 21 128 21 128 0` : `M96 ${y}h128`} />;
        })}
      </g>
      <path d="M67 29H253M160 5V175" stroke="#9d6343" strokeDasharray="3 4" opacity=".56" />
    </>
  ),

  'reflected-color': (b, id) => (
    <>
      <Backdrop fill="#8b8076" />
      <rect y="90" width="320" height="90" fill={b ? '#c14432' : '#6e6e6e'} />
      <ellipse cx="183" cy="137" rx="103" ry="16" fill="#191827" opacity=".48" />
      <ellipse cx="141" cy="146" rx="31" ry="5" fill="#181721" opacity=".8" />
      <Sphere id={id} light="#fff7e4" mid="#d9d1bb" shade="#716768" bounce={b ? '#b76250' : '#848182'} />
    </>
  ),
} satisfies Record<string, Plate>;
