import type { MiramentaEntry } from '../data/schema';

interface SchematicPlateProps {
  diagramKey: MiramentaEntry['diagramKey'];
  mode: 'before' | 'after';
}

export function SchematicPlate({ diagramKey, mode }: SchematicPlateProps) {
  const isAfter = mode === 'after';

  return (
    <svg
      viewBox="0 0 320 180"
      className="h-full w-full block select-none"
      role="img"
      aria-label={`${diagramKey} ${mode} schematic`}
    >
      <rect width="320" height="180" fill="var(--plate-bg)" />

      {/* Subtle viewfinder corner marks */}
      <g stroke="var(--rule-strong)" strokeWidth="1" fill="none">
        <path d="M12 24 V12 H24 M296 12 H308 V24 M12 156 V168 H24 M296 168 H308 V156" />
      </g>

      {diagramKey === 'rule-of-thirds' && (
        <g>
          <g stroke="var(--rule-strong)" strokeWidth="0.75" strokeDasharray="3 3">
            <line x1="106.7" y1="12" x2="106.7" y2="168" />
            <line x1="213.3" y1="12" x2="213.3" y2="168" />
            <line x1="12" y1="60" x2="308" y2="60" />
            <line x1="12" y1="120" x2="308" y2="120" />
          </g>
          {isAfter ? (
            <>
              <circle cx="213.3" cy="60" r="18" fill="var(--fg)" />
              <rect x="197" y="84" width="32" height="58" fill="var(--fg)" fillOpacity="0.82" />
              <line
                x1="190"
                y1="60"
                x2="72"
                y2="60"
                stroke="var(--vermilion)"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <polygon points="72,56 62,60 72,64" fill="var(--vermilion)" />
              <text x="64" y="48" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                LOOK ROOM
              </text>
            </>
          ) : (
            <>
              <circle cx="160" cy="68" r="18" fill="var(--fg)" fillOpacity="0.75" />
              <rect x="144" y="92" width="32" height="54" fill="var(--fg)" fillOpacity="0.65" />
              <line x1="160" y1="12" x2="160" y2="168" stroke="var(--rule-strong)" strokeWidth="1" />
            </>
          )}
        </g>
      )}

      {diagramKey === 'negative-space' && (
        <g>
          {isAfter ? (
            <>
              <line x1="12" y1="142" x2="308" y2="142" stroke="var(--rule-strong)" strokeWidth="1" />
              <circle cx="236" cy="128" r="6" fill="var(--vermilion)" />
              <rect x="232" y="135" width="8" height="16" fill="var(--fg)" />
              <text x="26" y="42" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                75%+ NEGATIVE SPACE
              </text>
            </>
          ) : (
            <>
              <g fill="var(--fg)" fillOpacity="0.22">
                <rect x="24" y="28" width="52" height="114" />
                <rect x="86" y="48" width="44" height="94" />
                <rect x="140" y="22" width="56" height="120" />
                <rect x="206" y="40" width="48" height="102" />
                <rect x="262" y="30" width="36" height="112" />
              </g>
              <circle cx="160" cy="118" r="9" fill="var(--fg)" />
              <rect x="153" y="128" width="14" height="24" fill="var(--fg)" />
            </>
          )}
        </g>
      )}

      {diagramKey === 'focal-compression' && (
        <g>
          {isAfter ? (
            <>
              {/* 85mm compressed giant background */}
              <rect x="40" y="22" width="240" height="132" fill="var(--fg)" fillOpacity="0.14" stroke="var(--rule-strong)" />
              <circle cx="160" cy="72" r="22" fill="var(--fg)" />
              <rect x="138" y="100" width="44" height="54" fill="var(--fg)" />
              <text x="24" y="36" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                85mm COMPRESSED BG
              </text>
            </>
          ) : (
            <>
              {/* 35mm distant small background */}
              <g stroke="var(--rule-strong)" strokeWidth="1" fill="none">
                <line x1="12" y1="168" x2="160" y2="86" />
                <line x1="308" y1="168" x2="160" y2="86" />
              </g>
              <rect x="118" y="64" width="84" height="40" fill="var(--fg)" fillOpacity="0.14" stroke="var(--rule-strong)" />
              <circle cx="160" cy="72" r="22" fill="var(--fg)" />
              <rect x="138" y="100" width="44" height="54" fill="var(--fg)" />
              <text x="24" y="36" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                35mm WIDE DEPTH
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'rembrandt-lighting' && (
        <g>
          <rect width="320" height="180" fill={isAfter ? '#121418' : 'var(--plate-bg)'} />
          <circle cx="160" cy="92" r="42" fill={isAfter ? '#262A32' : 'var(--fg)'} fillOpacity={isAfter ? 1 : 0.22} />
          {isAfter ? (
            <>
              <path d="M160 50 A42 42 0 0 0 160 134 Z" fill="#F2F1EC" fillOpacity="0.88" />
              <polygon points="170,84 188,84 176,102" fill="#FF6B52" />
              <line x1="56" y1="26" x2="112" y2="62" stroke="#FF6B52" strokeWidth="1.5" />
              <text x="24" y="24" fill="#FF6B52" fontSize="9" fontFamily="var(--mono)">
                45° KEY → CHEEK TRIANGLE
              </text>
            </>
          ) : (
            <>
              <circle cx="160" cy="92" r="42" fill="var(--fg)" fillOpacity="0.18" stroke="var(--rule-strong)" />
              <text x="24" y="24" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                FLAT FRONTAL LIGHT
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'chiaroscuro' && (
        <g>
          <rect width="320" height="180" fill={isAfter ? '#0D0E12' : 'var(--plate-bg)'} />
          {isAfter ? (
            <>
              <radialGradient id="chiaroGrad" cx="42%" cy="42%" r="48%">
                <stop offset="0%" stopColor="#F6F5F0" stopOpacity="0.96" />
                <stop offset="55%" stopColor="#8A7E6E" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#0D0E12" stopOpacity="0" />
              </radialGradient>
              <circle cx="152" cy="90" r="64" fill="url(#chiaroGrad)" />
              <text x="24" y="28" fill="#F2F1EC" fontSize="9" fontFamily="var(--mono)">
                70% LOW-KEY / SCULPTED LIGHT
              </text>
            </>
          ) : (
            <>
              <rect x="44" y="34" width="232" height="112" fill="var(--fg)" fillOpacity="0.12" />
              <circle cx="160" cy="90" r="44" fill="var(--fg)" fillOpacity="0.22" />
              <text x="24" y="28" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                EVEN MID-TONE RANGE
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'velatura' && (
        <g>
          {isAfter ? (
            <>
              <rect x="42" y="42" width="120" height="96" fill="#2A2622" />
              <rect x="86" y="42" width="120" height="96" fill="#C45A28" fillOpacity="0.45" />
              <rect x="130" y="42" width="146" height="96" fill="#E8B86D" fillOpacity="0.4" />
              <text x="42" y="32" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                GRISAILLE → GLAZE 1 → GLAZE 2
              </text>
            </>
          ) : (
            <>
              <rect x="42" y="42" width="234" height="96" fill="#8C6E58" />
              <text x="42" y="32" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                SINGLE OPAQUE MIX
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'dolly-vs-zoom' && (
        <g>
          {/* Foreground pillars + subject */}
          <rect
            x={isAfter ? 12 : 48}
            y="18"
            width={isAfter ? 28 : 22}
            height="144"
            fill="var(--fg)"
            fillOpacity="0.82"
          />
          <rect
            x={isAfter ? 280 : 250}
            y="18"
            width={isAfter ? 28 : 22}
            height="144"
            fill="var(--fg)"
            fillOpacity="0.82"
          />
          <circle cx="160" cy="76" r="18" fill="var(--vermilion)" />
          <rect x="146" y="98" width="28" height="48" fill="var(--fg)" />
          {isAfter ? (
            <>
              <path d="M58 90 L38 90 M262 90 L282 90" stroke="var(--vermilion)" strokeWidth="2" />
              <text x="74" y="32" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                PHYSICAL DOLLY: FG PARALLAX SHIFT
              </text>
            </>
          ) : (
            <text x="86" y="32" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
              OPTICAL ZOOM: LOCKED RATIO
            </text>
          )}
        </g>
      )}

      {diagramKey === 'deep-focus' && (
        <g>
          {/* FG, MG, BG layers */}
          <rect
            x="24"
            y="48"
            width="44"
            height="120"
            fill="var(--fg)"
            fillOpacity={isAfter ? 0.92 : 0.25}
          />
          <circle cx="152" cy="78" r="18" fill="var(--fg)" />
          <rect x="138" y="100" width="28" height="52" fill="var(--fg)" />
          <circle
            cx="260"
            cy="72"
            r="9"
            fill={isAfter ? 'var(--vermilion)' : 'var(--fg)'}
            fillOpacity={isAfter ? 1 : 0.2}
          />
          <rect
            x="255"
            y="84"
            width="10"
            height="26"
            fill={isAfter ? 'var(--fg)' : 'var(--fg)'}
            fillOpacity={isAfter ? 0.9 : 0.2}
          />
          <text x="24" y="28" fill={isAfter ? 'var(--vermilion)' : 'var(--muted)'} fontSize="9" fontFamily="var(--mono)">
            {isAfter ? 'FG + MG + BG ALL SHARP (f/11)' : 'MG SHARP ONLY (SHALLOW DOF)'}
          </text>
        </g>
      )}
    </svg>
  );
}
