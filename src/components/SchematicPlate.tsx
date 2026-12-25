import type { DiagramKey } from '../data/schema';

interface SchematicPlateProps {
  diagramKey: DiagramKey;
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

      {/* Viewfinder corner marks */}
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
              <rect x="40" y="22" width="240" height="132" fill="var(--fg)" fillOpacity="0.14" stroke="var(--rule-strong)" />
              <circle cx="160" cy="72" r="22" fill="var(--fg)" />
              <rect x="138" y="100" width="44" height="54" fill="var(--fg)" />
              <text x="24" y="36" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                85mm COMPRESSED BG
              </text>
            </>
          ) : (
            <>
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

      {diagramKey === 'rim-light' && (
        <g>
          <rect width="320" height="180" fill="#101216" />
          <circle cx="160" cy="72" r="24" fill="#1C2028" />
          <path d="M116 164 C116 118 204 118 204 164 Z" fill="#1C2028" />
          {isAfter ? (
            <>
              <path
                d="M140 54 A24 24 0 0 1 182 82 M194 126 C202 136 204 150 204 164"
                stroke="#FF6B52"
                strokeWidth="3"
                fill="none"
              />
              <line x1="258" y1="24" x2="196" y2="62" stroke="#F6F5F0" strokeWidth="1.2" strokeDasharray="3 3" />
              <text x="22" y="26" fill="#FF6B52" fontSize="9" fontFamily="var(--mono)">
                REAR RIM EDGE SEPARATION
              </text>
            </>
          ) : (
            <text x="22" y="26" fill="#7C818C" fontSize="9" fontFamily="var(--mono)">
              NO RIM: MERGED WITH DARK BG
            </text>
          )}
        </g>
      )}

      {diagramKey === 'shutter-motion' && (
        <g>
          {isAfter ? (
            <>
              <g stroke="var(--rule-strong)" strokeWidth="2">
                <line x1="16" y1="42" x2="118" y2="42" />
                <line x1="196" y1="48" x2="304" y2="48" />
                <line x1="24" y1="90" x2="108" y2="90" />
                <line x1="210" y1="96" x2="296" y2="96" />
                <line x1="18" y1="138" x2="292" y2="138" />
              </g>
              <rect x="122" y="64" width="76" height="44" fill="var(--fg)" />
              <circle cx="184" cy="86" r="6" fill="var(--vermilion)" />
              <text x="22" y="26" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                1/15s PANNING STREAK
              </text>
            </>
          ) : (
            <>
              <g fill="var(--fg)" fillOpacity="0.16">
                <rect x="34" y="42" width="26" height="96" />
                <rect x="82" y="54" width="22" height="84" />
                <rect x="222" y="44" width="28" height="94" />
                <rect x="268" y="58" width="22" height="80" />
              </g>
              <rect x="122" y="64" width="76" height="44" fill="var(--fg)" />
              <text x="22" y="26" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                1/1000s FROZEN STATIC
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'high-vs-low-key' && (
        <g>
          <rect width="320" height="180" fill={isAfter ? '#0D0E12' : '#F8F7F3'} />
          {isAfter ? (
            <>
              <rect x="24" y="130" width="90" height="24" fill="#2A2E38" />
              <rect x="120" y="144" width="44" height="10" fill="#525866" />
              <rect x="260" y="148" width="28" height="6" fill="#FF6B52" />
              <circle cx="160" cy="76" r="28" fill="#1D2028" stroke="#F2F1EC" strokeWidth="1.5" />
              <text x="24" y="26" fill="#FF6B52" fontSize="9" fontFamily="var(--mono)">
                LOW-KEY: SHADOW HISTOGRAM
              </text>
            </>
          ) : (
            <>
              <rect x="180" y="130" width="108" height="24" fill="#DCDAD2" />
              <rect x="120" y="144" width="54" height="10" fill="#B8B6AE" />
              <circle cx="160" cy="76" r="28" fill="#E8E6DF" stroke="#8A8D96" strokeWidth="1.2" />
              <text x="24" y="26" fill="#52555E" fontSize="9" fontFamily="var(--mono)">
                HIGH-KEY: BRIGHT HISTOGRAM
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'foreground-bokeh' && (
        <g>
          <circle cx="160" cy="78" r="18" fill="var(--fg)" />
          <rect x="146" y="100" width="28" height="48" fill="var(--fg)" />
          {isAfter ? (
            <>
              <circle cx="34" cy="112" r="56" fill="var(--vermilion)" fillOpacity="0.22" />
              <circle cx="288" cy="68" r="52" fill="var(--fg)" fillOpacity="0.18" />
              <text x="24" y="26" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                SOFT FG OCCLUSION FRAME
              </text>
            </>
          ) : (
            <text x="24" y="26" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
              UNOBSTRUCTED FLAT PLANE
            </text>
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

      {diagramKey === 'sfumato' && (
        <g>
          <rect width="320" height="180" fill={isAfter ? '#161513' : 'var(--plate-bg)'} />
          {isAfter ? (
            <>
              <radialGradient id="sfumatoGrad" cx="46%" cy="48%" r="42%">
                <stop offset="0%" stopColor="#EFE9DF" stopOpacity="0.95" />
                <stop offset="52%" stopColor="#9A8E80" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#161513" stopOpacity="0" />
              </radialGradient>
              <circle cx="160" cy="92" r="56" fill="url(#sfumatoGrad)" />
              <circle cx="148" cy="84" r="3.5" fill="#161513" />
              <text x="24" y="26" fill="#EFE9DF" fontSize="9" fontFamily="var(--mono)">
                CRISP FOCUS + LOST SHADOW EDGE
              </text>
            </>
          ) : (
            <>
              <circle cx="160" cy="92" r="44" fill="var(--fg)" fillOpacity="0.16" stroke="var(--fg)" strokeWidth="2.5" />
              <text x="24" y="26" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                UNIFORM HARD CUTOUT OUTLINE
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'impasto' && (
        <g>
          {isAfter ? (
            <>
              <rect x="28" y="44" width="264" height="104" fill="#2A2825" />
              <g stroke="#F0E2C8" strokeWidth="7" strokeLinecap="round">
                <path d="M62 72 Q114 58 168 74" />
                <path d="M84 94 Q142 82 212 96" />
                <path d="M110 116 Q168 106 238 118" stroke="#FF6B52" />
              </g>
              <text x="28" y="30" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                THICK HIGHLIGHT RIDGES + THIN SHADOWS
              </text>
            </>
          ) : (
            <>
              <rect x="28" y="44" width="264" height="104" fill="var(--fg)" fillOpacity="0.18" />
              <text x="28" y="30" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                SMOOTH FLAT DIGITAL FILL
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'aerial-perspective' && (
        <g>
          {isAfter ? (
            <>
              <path d="M12 104 L96 62 L182 96 L262 56 L308 86 V168 H12 Z" fill="#8EA8C3" fillOpacity="0.38" />
              <path d="M12 126 L88 86 L176 118 L248 84 L308 110 V168 H12 Z" fill="#4C647D" fillOpacity="0.62" />
              <path d="M12 146 L112 114 L214 138 L308 118 V168 H12 Z" fill="#161A20" />
              <text x="22" y="26" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                CONTRAST DECAY INTO SKY HUE
              </text>
            </>
          ) : (
            <>
              <path d="M12 104 L96 62 L182 96 L262 56 L308 86 V168 H12 Z" fill="#161A20" fillOpacity="0.82" />
              <path d="M12 126 L88 86 L176 118 L248 84 L308 110 V168 H12 Z" fill="#161A20" fillOpacity="0.88" />
              <path d="M12 146 L112 114 L214 138 L308 118 V168 H12 Z" fill="#161A20" />
              <text x="22" y="26" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                EQUAL BLACKS AT ALL DEPTHS
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'limited-palette' && (
        <g>
          {isAfter ? (
            <>
              <rect x="28" y="48" width="150" height="96" fill="#D8D2C5" />
              <rect x="178" y="48" width="70" height="96" fill="#3B3D42" />
              <rect x="248" y="48" width="28" height="96" fill="#B58E58" />
              <rect x="276" y="48" width="16" height="96" fill="#FF3B1D" />
              <text x="28" y="34" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                ZORN 4-SWATCH + 5% ACCENT
              </text>
            </>
          ) : (
            <>
              <rect x="28" y="48" width="44" height="96" fill="#FF2E63" />
              <rect x="72" y="48" width="44" height="96" fill="#08D9D6" />
              <rect x="116" y="48" width="44" height="96" fill="#F9ED69" />
              <rect x="160" y="48" width="44" height="96" fill="#6A2C70" />
              <rect x="204" y="48" width="44" height="96" fill="#3EC70B" />
              <rect x="248" y="48" width="44" height="96" fill="#FF7B00" />
              <text x="28" y="34" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                COMPETING FULL-SATURATION HUES
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'dolly-vs-zoom' && (
        <g>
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
            fill="var(--fg)"
            fillOpacity={isAfter ? 0.9 : 0.2}
          />
          <text x="24" y="28" fill={isAfter ? 'var(--vermilion)' : 'var(--muted)'} fontSize="9" fontFamily="var(--mono)">
            {isAfter ? 'FG + MG + BG ALL SHARP (f/11)' : 'MG SHARP ONLY (SHALLOW DOF)'}
          </text>
        </g>
      )}

      {diagramKey === 'rack-focus' && (
        <g>
          {/* Foreground object */}
          <rect
            x="48"
            y="74"
            width="42"
            height="72"
            fill="var(--fg)"
            fillOpacity={isAfter ? 0.22 : 0.92}
          />
          {/* Background figure */}
          <circle
            cx="236"
            cy="74"
            r="16"
            fill={isAfter ? 'var(--vermilion)' : 'var(--fg)'}
            fillOpacity={isAfter ? 1 : 0.22}
          />
          <rect
            x="222"
            y="94"
            width="28"
            height="50"
            fill="var(--fg)"
            fillOpacity={isAfter ? 0.92 : 0.22}
          />
          {isAfter ? (
            <>
              <line x1="100" y1="106" x2="206" y2="86" stroke="var(--vermilion)" strokeWidth="1.5" strokeDasharray="4 3" />
              <polygon points="206,82 216,84 208,90" fill="var(--vermilion)" />
              <text x="24" y="28" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                FOCUS PULL: FG → BG SUBJECT
              </text>
            </>
          ) : (
            <text x="24" y="28" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
              STATIC FOCUS ON FG ONLY
            </text>
          )}
        </g>
      )}

      {diagramKey === 'axis-180-rule' && (
        <g>
          {/* Top-down stage diagram */}
          <line x1="36" y1="90" x2="284" y2="90" stroke="var(--rule-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="96" cy="90" r="14" fill="var(--fg)" />
          <text x="92" y="93" fill="var(--inverse)" fontSize="9" fontFamily="var(--mono)">A</text>
          <circle cx="224" cy="90" r="14" fill="var(--fg)" />
          <text x="220" y="93" fill="var(--inverse)" fontSize="9" fontFamily="var(--mono)">B</text>
          {isAfter ? (
            <>
              <path d="M54 90 A106 64 0 0 0 266 90" fill="none" stroke="var(--vermilion)" strokeWidth="1.5" />
              <rect x="108" y="132" width="18" height="12" fill="var(--vermilion)" />
              <rect x="194" y="132" width="18" height="12" fill="var(--vermilion)" />
              <text x="24" y="28" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                BOTH CAMERAS INSIDE 180° ARC
              </text>
            </>
          ) : (
            <>
              <rect x="108" y="132" width="18" height="12" fill="var(--fg)" />
              <rect x="194" y="38" width="18" height="12" fill="var(--vermilion)" />
              <text x="24" y="28" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                CROSSED AXIS: FLIPPED EYELINE
              </text>
            </>
          )}
        </g>
      )}

      {diagramKey === 'scale-cue-low-angle' && (
        <g>
          {/* Giant monolith/structure */}
          <polygon points="118,22 224,22 246,162 96,162" fill="var(--fg)" fillOpacity="0.82" />
          {isAfter ? (
            <>
              {/* Human-scale handrail + tiny figure */}
              <line x1="18" y1="138" x2="104" y2="138" stroke="var(--vermilion)" strokeWidth="2.5" />
              <line x1="34" y1="138" x2="34" y2="162" stroke="var(--vermilion)" strokeWidth="2" />
              <line x1="88" y1="138" x2="88" y2="162" stroke="var(--vermilion)" strokeWidth="2" />
              <circle cx="66" cy="134" r="4" fill="var(--vermilion)" />
              <rect x="64" y="139" width="4" height="14" fill="var(--vermilion)" />
              <text x="22" y="28" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                HUMAN SCALE CUE LOCKS SIZE
              </text>
            </>
          ) : (
            <text x="22" y="28" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
              NO REFERENCE: AMBIGUOUS SCALE
            </text>
          )}
        </g>
      )}

      {diagramKey === 'correction-vs-grading' && (
        <g>
          {isAfter ? (
            <>
              <rect x="26" y="54" width="80" height="84" fill="#2A3B4C" />
              <rect x="120" y="54" width="80" height="84" fill="#2A3B4C" />
              <rect x="214" y="54" width="80" height="84" fill="#2A3B4C" />
              <circle cx="66" cy="96" r="16" fill="#E3B594" />
              <circle cx="160" cy="96" r="16" fill="#E3B594" />
              <circle cx="254" cy="96" r="16" fill="#E3B594" />
              <text x="26" y="34" fill="var(--vermilion)" fontSize="9" fontFamily="var(--mono)">
                MATCHED SKIN + UNIFIED LOOK
              </text>
            </>
          ) : (
            <>
              <rect x="26" y="54" width="80" height="84" fill="#3B4D32" />
              <rect x="120" y="54" width="80" height="84" fill="#5A392C" />
              <rect x="214" y="54" width="80" height="84" fill="#29304A" />
              <circle cx="66" cy="96" r="16" fill="#B8C99A" />
              <circle cx="160" cy="96" r="16" fill="#F09A6E" />
              <circle cx="254" cy="96" r="16" fill="#9AA8D6" />
              <text x="26" y="34" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">
                UNMATCHED WB DRIFT PER CUT
              </text>
            </>
          )}
        </g>
      )}
    </svg>
  );
}
