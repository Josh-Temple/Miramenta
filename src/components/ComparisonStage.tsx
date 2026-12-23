import { useRef, useState } from 'react';
import type { MiramentaEntry } from '../data/schema';
import { SchematicPlate } from './SchematicPlate';

export type XrayMode = 'off' | 'grid' | 'xray';

interface ComparisonStageProps {
  entry: MiramentaEntry;
}

function PlateLayer({
  entry,
  side,
}: {
  entry: MiramentaEntry;
  side: 'before' | 'after';
}) {
  const mediaUrl = side === 'before' ? entry.beforeMediaUrl : entry.afterMediaUrl;

  if (mediaUrl && entry.mediaType === 'video') {
    return (
      <video
        src={mediaUrl}
        autoPlay
        loop
        muted
        playsInline
        className="h-full w-full object-cover block"
      />
    );
  }

  if (mediaUrl) {
    return (
      <img
        src={mediaUrl}
        alt={`${entry.titleJa} ${side}`}
        className="h-full w-full object-cover block"
      />
    );
  }

  return <SchematicPlate diagramKey={entry.diagramKey} mode={side} />;
}

export function ComparisonStage({ entry }: ComparisonStageProps) {
  const [split, setSplit] = useState<number>(58);
  const [xray, setXray] = useState<XrayMode>('grid');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.max(0, Math.min(100, Math.round(pct))));
  };

  return (
    <div className="border border-[var(--rule-strong)] bg-[var(--canvas)]">
      {/* Top Control Bar: Quick Snap + 3-State X-RAY */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-2 font-mono-code text-[11px]">
        <div className="flex items-center gap-1">
          <span className="mr-1 uppercase text-[var(--muted)]">Split</span>
          {[
            { label: '0% Before', value: 0 },
            { label: '50 / 50', value: 50 },
            { label: '100% After', value: 100 },
          ].map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setSplit(preset.value)}
              className={`border border-[var(--rule-strong)] px-2 py-0.5 transition-colors ${
                split === preset.value
                  ? 'bg-[var(--fg)] text-[var(--inverse)]'
                  : 'bg-[var(--canvas)] text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="X-RAY Overlay Mode">
          <span className="mr-1 uppercase text-[var(--muted)]">Overlay</span>
          {(['off', 'grid', 'xray'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setXray(mode)}
              className={`border border-[var(--rule-strong)] px-2 py-0.5 uppercase transition-colors ${
                xray === mode
                  ? mode === 'xray'
                    ? 'bg-[var(--vermilion)] text-white border-[var(--vermilion)]'
                    : 'bg-[var(--fg)] text-[var(--inverse)]'
                  : 'bg-[var(--canvas)] text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Wipe Comparison Stage */}
      <div
        ref={stageRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          updateFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="relative aspect-[16/9] w-full overflow-hidden select-none touch-none cursor-ew-resize bg-[var(--plate-bg)]"
      >
        {/* Base Layer: Before */}
        <div className="absolute inset-0">
          <PlateLayer entry={entry} side="before" />
        </div>

        {/* Clipped Layer: After (revealed from left to split%) */}
        <div
          className="absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <PlateLayer entry={entry} side="after" />
        </div>

        {/* 3-State X-RAY / Drafting Grid Overlay */}
        {xray !== 'off' && (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {/* Rule of thirds & center axis */}
            <g
              stroke={xray === 'xray' ? '#FF3B1D' : 'var(--fg)'}
              strokeOpacity={xray === 'xray' ? 0.55 : 0.22}
              strokeWidth="0.6"
              strokeDasharray="3 3"
            >
              <line x1="106.7" y1="0" x2="106.7" y2="180" />
              <line x1="213.3" y1="0" x2="213.3" y2="180" />
              <line x1="0" y1="60" x2="320" y2="60" />
              <line x1="0" y1="120" x2="320" y2="120" />
            </g>

            {xray === 'xray' && (
              <g>
                {/* Safe frame + diagonal sightline guides */}
                <rect
                  x="16"
                  y="14"
                  width="288"
                  height="152"
                  fill="none"
                  stroke="#FF3B1D"
                  strokeOpacity="0.65"
                  strokeWidth="0.8"
                />
                <line
                  x1="16"
                  y1="166"
                  x2="304"
                  y2="14"
                  stroke="#FF3B1D"
                  strokeOpacity="0.3"
                  strokeWidth="0.6"
                />
                {/* Power intersection crosshairs */}
                {[
                  [106.7, 60],
                  [213.3, 60],
                  [106.7, 120],
                  [213.3, 120],
                ].map(([cx, cy]) => (
                  <g key={`${cx}-${cy}`} stroke="#FF3B1D" strokeWidth="0.9">
                    <circle cx={cx} cy={cy} r="3" fill="none" />
                    <line x1={cx - 5} y1={cy} x2={cx + 5} y2={cy} />
                    <line x1={cx} y1={cy - 5} x2={cx} y2={cy + 5} />
                  </g>
                ))}
                {/* Bottom X-RAY Telemetry Strip */}
                <rect x="16" y="150" width="288" height="16" fill="#0B0C0E" fillOpacity="0.82" />
                <text
                  x="22"
                  y="161"
                  fill="#FF6B52"
                  fontSize="7.5"
                  fontFamily="var(--mono)"
                >
                  X-RAY · {entry.id} · 1-VAR: {entry.singleVariableAB.variable.slice(0, 42)}
                </text>
              </g>
            )}
          </svg>
        )}

        {/* Wipe Divider Line & Handle */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-px bg-[var(--vermilion)]"
          style={{ left: `${split}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 border border-[var(--vermilion)] bg-[var(--canvas)] px-1.5 py-0.5 font-mono-code text-[10px] text-[var(--fg)] shadow-sm">
            ◀ ▶
          </div>
        </div>

        {/* Corner Labels */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 border border-[var(--rule-strong)] bg-[var(--canvas)]/90 px-2 py-0.5 font-mono-code text-[10px] text-[var(--fg)]">
          {entry.singleVariableAB.afterLabel}
        </div>
        <div className="pointer-events-none absolute top-2.5 right-2.5 border border-[var(--rule-strong)] bg-[var(--canvas)]/90 px-2 py-0.5 font-mono-code text-[10px] text-[var(--muted)]">
          {entry.singleVariableAB.beforeLabel}
        </div>
      </div>

      {/* Accessible Range Scrubber */}
      <div className="flex items-center gap-3 border-t border-[var(--rule)] bg-[var(--surface)] px-3 py-2">
        <span className="font-mono-code text-[10px] uppercase text-[var(--muted)]">
          Before
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Before and After wipe comparison slider"
          className="miramenta-range flex-1"
        />
        <span className="font-mono-code text-[10px] uppercase text-[var(--accent)]">
          After ({split}%)
        </span>
      </div>
    </div>
  );
}
