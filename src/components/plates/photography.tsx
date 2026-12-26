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

function Portrait({ light }: { light: 'front' | 'angled' | 'bounce' | 'dark' }) {
  const front = light === 'front';
  const shadow = front ? '#d39666' : light === 'bounce' ? '#a56c52' : '#522f31';
  return (
    <>
      <Backdrop fill="#292330" />
      <path d="M51 180Q56 144 137 129H183Q264 144 269 180" fill="#161622" />
      <path fill={shadow} d="M133 106H187V145Q160 164 133 145Z" />
      <ellipse cx="160" cy="66" rx="50" ry="59" fill="#18161c" />
      <path fill={shadow} d="M119 59L130 29H185L201 51L199 95Q193 117 170 133H150Q125 118 121 95Z" />
      <path
        d={
          front
            ? 'M121 60L137 31H182L198 58L196 95L179 118L160 126L142 118L124 95Z'
            : 'M121 60L137 31H163L172 54L162 66L164 88L154 98L160 125L139 110L124 95Z'
        }
        fill="#efb682"
      />
      <path d="M117 71Q109 40 135 21L184 18L204 37L199 68L184 36Q143 59 124 49Z" fill="#18161c" />
      <path
        d={front ? 'M160 63L152 91L160 96L168 91Z' : 'M160 63L180 91L164 100L154 91Z'}
        fill={front ? '#ae6948' : shadow}
      />
      {!front && (
        <path fill="#f3b477" d={light === 'angled' ? 'M172 78L193 75L180 93Z' : 'M174 77L193 74L186 82Z'} />
      )}
      {[140, 180].map((x) => (
        <g key={x} transform={`translate(${x} 70)`}>
          <path d="M-12-7Q0-12 11-7M-10 0Q0-6 10 0" stroke="#322028" strokeWidth="2.6" fill="none" />
          <ellipse rx="4" ry="3.5" fill="#211b24" />
          <circle cx="-1" cy="-1" r="1.2" fill={paper} />
        </g>
      ))}
      <path fill="#803739" d="M147 106L157 103L160 105L163 103L173 106Q160 116 147 106" />
      <path d="M84 180Q101 145 133 138L148 180" fill="#393342" />
    </>
  );
}

function Rocks() {
  return (
    <>
      <path
        fill="#253b42"
        d="M0 129L23 107L54 117L72 148H0ZM108 131L143 93L173 97L207 130ZM252 168L268 129L308 123L320 150V166Z"
      />
      <path
        fill="#52696a"
        d="M0 129L23 107L54 117L28 121ZM108 131L143 93L173 97L142 103ZM252 168L268 129L308 123L274 138Z"
      />
    </>
  );
}

function Bottle({
  x,
  y,
  color,
  size = 1,
  filter,
}: {
  x: number;
  y: number;
  color: string;
  size?: number;
  filter?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} filter={filter}>
      <ellipse cx="9" cy="1" rx="35" ry="5" fill={ink} opacity=".4" />
      <path fill={color} d="M-22 0V-68Q-21-76-8-83V-110H8V-83Q21-76 22-68V0Z" />
      <path d="M-16-6V-68L-7-77" stroke={paper} strokeWidth="4" opacity=".28" fill="none" />
      <rect x="-10" y="-111" width="20" height="9" fill={ink} />
      <rect x="-22" y="-55" width="44" height="37" fill={paper} />
      <path d="M-17-46H17M-17-41H17M-17-36H17M-17-31H17" stroke={ink} strokeWidth="1.8" />
    </g>
  );
}

export const photography = {
  'focal-compression': (b) => (
    <>
      <Backdrop fill="#e7d6ba" />
      <g transform={`translate(160 84) scale(${b ? 1.78 : 1})`}>
        <rect x="-200" y="-69" width="400" height="146" fill="#ab6d53" />
        {[-61, -16, 29].map((y) => (
          <g key={y}>
            <path d={`M-200 ${y + 36}h400`} stroke="#edad7e" strokeWidth="4" />
            {Array.from({ length: 9 }, (_, i) => (
              <g key={i} transform={`translate(${(i - 4) * 40} ${y})`}>
                <rect x="-12" width="24" height="31" fill="#324555" />
                <path d="M-12 10H12M0 0V31" stroke="#c89777" strokeWidth="2" />
              </g>
            ))}
          </g>
        ))}
      </g>
      <Profile x={127} y={72} size={1.45} coat="#42726d" />
    </>
  ),

  'rembrandt-lighting': (b) => <Portrait light={b ? 'angled' : 'front'} />,

  'rim-light': (b) => (
    <>
      <Backdrop fill="#1b181b" />
      <g transform="translate(184 71) scale(-1.56 1.56)">
        <Profile x={0} y={0} skin="#372525" hair="#151316" coat="#141419" />
        {b && (
          <g fill="none" strokeLinecap="round">
            <path
              d="M44-25Q15-44-1-17L-5 1L-12 10L-6 12L-5 20Q-6 27 8 25L6 38L3 52L-23 73"
              stroke="#fcaf40"
              strokeWidth="2"
            />
            <path
              d="M47-26Q15-49-3-16M38-23Q19-38 6-26M-5-3L-9-4M-7 15H-4M0 54L-10 61"
              stroke="#ffda8c"
              strokeWidth=".7"
            />
          </g>
        )}
      </g>
    </>
  ),

  'shutter-motion': (b, id) => (
    <>
      <Blur id={id} amount={0.1} x={10} />
      <Backdrop fill="#98b6bb" />
      <g filter={b ? `url(#${id})` : undefined}>
        <rect x="-100" width="520" height="116" fill="#bb9675" />
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`translate(${i * 36 - 38} 0)`}>
            <rect y="20" width="19" height="55" fill={i % 3 === 1 ? '#4e6365' : '#263f50'} />
            <rect x="25" width="6" height="117" fill="#edd5ab" />
          </g>
        ))}
        <path d="M-50 84H390M-50 103H390" stroke="#764631" strokeWidth="6" />
        <rect x="-50" y="117" width="440" height="63" fill="#46545c" />
        <path d="M-50 161H400" stroke={paper} strokeDasharray="54 40" strokeWidth="5" />
      </g>
      <ellipse cx="160" cy="137" rx="93" ry="5" fill={ink} />
      <path fill={red} d="M68 126L72 91L105 86L122 65H178L207 89L243 98L249 125Z" />
      <path fill={ink} d="M113 86L126 69H145V86ZM151 69H176L198 88L151 86Z" />
      <path d="M77 109H245M177 71L199 88" stroke="#fcb477" strokeWidth="3" />
      <path d="M234 100H245V106H232Z" fill={paper} />
      {[104, 211].map((x) => (
        <g key={x} transform={`translate(${x} 123)`}>
          <circle r="17" fill="#171e28" />
          <circle r="10" fill="#9ba5aa" />
          {!b && <path d="M0-9V9M-9 0H9M-6-6L6 6M6-6L-6 6" stroke={ink} strokeWidth="2" />}
          <circle r="3" fill={ink} />
        </g>
      ))}
    </>
  ),

  'high-vs-low-key': (b) => (
    <>
      <Backdrop fill={b ? '#202731' : '#efe6d4'} />
      <rect y="112" width="320" height="68" fill="#867262" />
      <ellipse cx="180" cy="143" rx="93" ry="10" fill="#322c2b" opacity=".5" />
      <CoffeeCup x={156} y={134} size={1.48} />
    </>
  ),

  'foreground-bokeh': (b, id) => (
    <>
      <Sea id={id} />
      <rect y="141" width="320" height="39" fill="#bc986e" />
      <path d="M0 139H320" stroke={ink} strokeWidth="5" />
      <Person x={165} y={152} size={2.56} />
      {b && (
        <>
          <Blur id={id} amount={7} />
          <g filter={`url(#${id})`} fill="#204b42">
            <path d="M-10 190L48-10M344 200L279-40" stroke="#263831" strokeWidth="17" />
            {Array.from({ length: 14 }, (_, i) => {
              const x = i % 2 === 0 ? 34 : 292,
                y = (i % 7) * 32;
              return (
                <ellipse
                  key={i}
                  cx={x}
                  cy={y}
                  rx={i % 3 === 0 ? 99 : 75}
                  ry="25"
                  transform={`rotate(${i % 2 === 0 ? -33 : 25} ${x} ${y})`}
                  fill={i % 3 === 0 ? '#647747' : '#224f41'}
                />
              );
            })}
          </g>
        </>
      )}
    </>
  ),

  'aperture-depth': (b, id) => (
    <>
      <Backdrop fill="#dcbf90" />
      <rect y="99" width="320" height="81" fill="#ae8262" />
      <Blur id={id} amount={3.6} />
      <Bottle x={245} y={123} color="#456863" size={0.8} filter={b ? `url(#${id})` : undefined} />
      <Bottle x={160} y={144} color="#ab512a" />
      <Bottle x={69} y={166} color="#194652" size={1.24} filter={b ? `url(#${id})` : undefined} />
    </>
  ),

  'source-size': (b, id) => (
    <>
      <Backdrop fill="#dfbea3" />
      <Blur id={id} amount={b ? 10 : 0.3} />
      <ellipse cx="182" cy="131" rx="91" ry="11" fill="#714f4a" filter={`url(#${id})`} />
      <ellipse cx="116" cy="132" rx="34" ry="4" fill="#68473c" />
      <radialGradient id={id + 'ball'} cx="27%" cy="27%" r="79%">
        <stop stopColor="#fff4da" />
        <stop offset={b ? 0.48 : 0.55} stopColor="#e0ad80" />
        <stop offset={b ? 0.86 : 0.63} stopColor="#805044" />
        <stop offset="1" stopColor="#b47755" />
      </radialGradient>
      <circle cx="110" cy="81" r="51" fill={`url(#${id}ball)`} />
    </>
  ),

  'bounce-fill': (b) => <Portrait light={b ? 'bounce' : 'dark'} />,

  'white-balance': (b) => (
    <>
      <Backdrop fill={b ? '#f3c692' : '#9fb9db'} />
      <rect y="114" width="320" height="66" fill={b ? '#bc7d4f' : '#6c7f9b'} />
      <path d="M0 0H70L173 114H106ZM98 0H143L244 114H201Z" fill={paper} opacity=".38" />
      <path d="M134 142L290 127L320 180H65Z" fill={b ? '#ada08c' : '#788ea6'} />
      <ellipse cx="170" cy="135" rx="98" ry="10" fill={ink} opacity=".32" />
      <CoffeeCup x={144} y={126} size={1.42} color={b ? '#fff1c9' : '#d2e6ff'} />
    </>
  ),

  'long-exposure': (b, id) => (
    <>
      <Sea id={id} horizon={68} />
      <Blur id={id} amount={0.9} x={10} />
      <g filter={b ? `url(#${id})` : undefined} opacity={b ? 0.84 : 0.68}>
        {Array.from({ length: 30 }, (_, i) => {
          const x = ((i * 83) % 370) - 50,
            y = 77 + ((i * 31) % 103);
          return (
            <path
              key={i}
              d={`M${x} ${y}l10 1 8 -4 5 3 13 1 4 -2 8 3 22 0`}
              stroke={paper}
              strokeWidth={(i % 3) + 1}
              fill="none"
            />
          );
        })}
      </g>
      <Rocks />
      <g fill="none" stroke={paper} strokeWidth="2" opacity=".7">
        <path
          d={
            b
              ? 'M-4 153Q137 133 201 138T327 112M62 129Q154 144 267 125M0 162L214 142'
              : 'M46 152L69 149L78 142L91 152L104 148M99 118L104 130L121 135L139 125L168 137L199 132L209 115L216 129L234 131'
          }
        />
      </g>
    </>
  ),

  'polarizing-filter': (b, id) => (
    <>
      <Fade id={id} colors={['#19494d', '#4c8980']} />
      <Backdrop fill={`url(#${id})`} />
      {Array.from({ length: 42 }, (_, i) => (
        <g
          key={i}
          transform={`translate(${(i % 7) * 52 + (Math.floor(i / 7) % 2) * 24} ${Math.floor(i / 7) * 36}) rotate(${((i * 19) % 47) - 23})`}
        >
          <ellipse cy="5" rx="24" ry="14" fill="#193438" />
          <ellipse rx="24" ry="15" fill={['#5e8274', '#918164', '#8d5d3b', '#395259', '#9c9979'][i % 5]} />
          <path d="M-19-2Q-14-14 6-10" stroke="#f1dbaf" opacity=".38" strokeWidth="3" fill="none" />
        </g>
      ))}
      <g opacity={b ? 0.15 : 0.89}>
        <path d="M0 0H320V125L233 136L215 123L212 137L0 149Z" fill="#bce0e9" />
        <path
          d="M0 29L168 37L189 33L320 27V54L156 58L73 51L0 56ZM-10 103L146 95L247 101L328 98V118L283 115L0 126Z"
          fill="#fff"
        />
        <path
          d="M60 0L74 20L51 77L61 95L42 160M215-20L212 25L201 51L210 74L186 154"
          stroke="#688e9c"
          strokeWidth="11"
          fill="none"
        />
      </g>
      <path d="M0 0H26L72 91L77 180H0Z" fill="#5e5749" />
      <path d="M3 0L29 33L44 119L68 143M23 92L2 123" fill="none" stroke="#b5a88a" strokeWidth="7" />
    </>
  ),

  'macro-plane': (b, id) => (
    <>
      <Backdrop fill="#23434b" />
      <Blur id={id} amount={2.7} />
      <g transform={b ? 'translate(160 90)' : 'translate(160 90) scale(1 .76)'}>
        <rect x="-102" y="-69" width="204" height="138" fill={paper} />
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(0 ${s * 46})`} filter={b ? undefined : `url(#${id})`}>
            <rect
              x="-102"
              y="-23"
              width="204"
              height="46"
              fill={paper}
              stroke={paper}
              strokeDasharray="5 5"
              strokeWidth="7"
            />
            <rect
              x="-93"
              y="-13"
              width="186"
              height="35"
              fill="#b8442f"
              transform={`translate(0 ${s > 0 ? -9 : 0})`}
            />
            {[-10, -5, 0, 5, 10].map((y) => (
              <path key={y} d={`M-88 ${y}h176`} stroke={paper} strokeWidth="1" />
            ))}
          </g>
        ))}
        <rect x="-93" y="-27" width="186" height="54" fill="#b8442f" />
        <circle r="21" fill={gold} />
        <path d="M-93 18L-59-9L-34 12L-3-16L55 14L70 2L93 17V27H-93Z" fill={paper} />
        <path d="M-103-21V21M103-21V21" stroke={paper} strokeWidth="5" strokeDasharray="5 5" />
        <path d="M-76 20H74M-77 24H72" stroke="#a84027" />
      </g>
    </>
  ),

  'blue-hour': (b, id) => (
    <>
      <Fade id={id} colors={b ? ['#132457', '#46639a', '#d67c53'] : ['#77aabc', '#ffd69c', '#f28752']} />
      <Backdrop fill={`url(#${id})`} />
      <path d="M0 90L80 60L129 75L196 56L248 61L320 42V180H0" fill={b ? '#1e3754' : '#80857a'} />
      <path d="M0 128L70 103L220 113L320 89V180H0Z" fill={b ? '#122937' : '#4f6155'} />
      <rect x="75" y="81" width="168" height="63" fill={b ? '#201f2b' : '#b67c5a'} />
      <path d="M57 84L94 53H228L262 84Z" fill={b ? '#111425' : '#564645'} />
      {[90, 129, 168, 207].map((x) => (
        <g key={x}>
          <rect x={x} y="97" width="22" height="27" fill="#ffc160" />
          <path d={`M${x} 109h22M${x + 11} 97v27`} stroke="#825039" strokeWidth="2" />
        </g>
      ))}
      <path d="M0 144H320V180H0" fill={b ? '#183048' : '#656652'} />
      <path d="M129 149H188L265 180H39" fill="#ffbe66" opacity=".18" />
    </>
  ),

  'specular-strip': (b, id) => (
    <>
      <Backdrop fill="#acaeab" />
      <path d="M0 127H320V180H0Z" fill="#6d7472" />
      <Fade
        horizontal
        id={id}
        colors={['#111d29', '#a2adaf', '#575e62', '#141f28', '#aab2b7', '#46545e', '#101b24']}
      />
      <ellipse cx="183" cy="149" rx="92" ry="12" fill={ink} opacity=".6" />
      <path d="M93 35H227V146C227 164 93 164 93 146Z" fill={`url(#${id})`} />
      <path d={b ? 'M109 35H152V159L109 155Z' : 'M127 35H134V158H127Z'} fill="#f9f9f1" />
      <ellipse cx="160" cy="35" rx="67" ry="13" fill="#475158" stroke={paper} strokeWidth="2" />
      <ellipse cx="160" cy="35" rx="57" ry="9" fill="#2a3438" />
      <path d="M202 45L202 155" stroke="#d3d6cf" strokeWidth="3" />
    </>
  ),

  'snow-metering': (b) => (
    <g opacity={b ? 1 : 0.7}>
      <Backdrop fill="#c5d9e5" />
      <path d="M0 55L74 21L119 48L164 35L212 44L284 15L320 39V180H0Z" fill="#91a8b9" />
      <path d="M0 50Q136 79 320 50V180H0" fill="#e3ebf0" />
      <path d="M0 62Q151 121 320 65V180H0" fill="#f8f8f4" />
      <path fill="#d0deeb" d="M0 80L91 93L12 87L46 101L0 93ZM310 93L190 119L320 107ZM0 137L120 174L0 158Z" />
      {Array.from({ length: 10 }, (_, i) => (
        <g
          key={i}
          transform={`translate(${178 - i * i * 0.91 + (i % 2 ? 1 : -1) * (i + 3)} ${68 + i * i * 1.24}) scale(${(i + 2) * 0.14}) rotate(28)`}
        >
          <ellipse rx="4" ry="8" fill="#9aafc3" />
          <ellipse cy="2" rx="3.5" ry="6" fill="#c2d0e0" />
        </g>
      ))}
    </g>
  ),
} satisfies Record<string, Plate>;
