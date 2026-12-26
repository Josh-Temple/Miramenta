import type { ReactNode } from 'react';

// All plates share a 320 × 180 coordinate system. IDs must be local to each
// instance: two comparison layers and gallery thumbnails can coexist.
// An absent frame renders the static teaching diagram. The optional timeline runs at 24 fps.
export type Plate = (after: boolean, id: string, frame?: number) => ReactNode;
export const ink = '#142d37';
export const paper = '#f8edd7';
export const red = '#da4425';
export const gold = '#efb957';

export function Backdrop({ fill }: { fill: string }) {
  return <rect width="320" height="180" fill={fill} />;
}

export function Fade({
  id,
  colors,
  horizontal = false,
}: {
  id: string;
  colors: string[];
  horizontal?: boolean;
}) {
  return (
    <linearGradient id={id} x2={horizontal ? 1 : 0} y2={horizontal ? 0 : 1}>
      {colors.map((color, i) => (
        <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
      ))}
    </linearGradient>
  );
}

export function Blur({
  id,
  amount,
  x = amount,
  y = amount,
}: {
  id: string;
  amount: number;
  x?: number;
  y?: number;
}) {
  return (
    <filter id={id} x="-100%" y="-100%" width="300%" height="300%" colorInterpolationFilters="sRGB">
      <feGaussianBlur stdDeviation={x + ' ' + y} />
    </filter>
  );
}

// Local origin at eye. Positive scale faces left.
export function Profile({
  x,
  y,
  size = 1,
  right = false,
  tilt = 0,
  coat = red,
  skin = '#e9aa7e',
  hair = ink,
}: {
  x: number;
  y: number;
  size?: number;
  right?: boolean;
  tilt?: number;
  coat?: string;
  skin?: string;
  hair?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${right ? -size : size} ${size}) rotate(${tilt})`}>
      <path fill={skin} d="M-4-8Q1-32 25-26Q58-17 38 19L37 51L8 53L9 25Q-3 30-5 23L-6 12L-12 10L-5 1Z" />
      <path d="M8 26Q18 23 24 15L8 39Z" fill="#541c19" opacity=".25" />
      <path d="M-4-3L5-6L8-5M-3 0L4 1" stroke={hair} strokeWidth="1.6" fill="none" />
      <circle r="1.9" fill={hair} />
      <path d="M-6 17L1 16L-5 19" fill="#a04a32" />
      <path
        fill={hair}
        d="M-5-6Q-1-33 21-33C50-35 55-17 57 5Q58 24 72 29L48 27L55 33L29 31L21 7Q16 4 12-21Q3-20-5-6"
      />
      <path d="M16-29Q34-36 47-21T71-9M37-28Q54-19 56-5T78 6" stroke={hair} strokeWidth="2" fill="none" />
      <ellipse cx="22" cy="7" rx="4" ry="6" fill={skin} />
      <path d="M4 39L40 27Q62 24 57 45L83 66L104 154H-42L-23 73L2 52Z" fill={coat} />
      <path
        d="M5 41L46 34L26 42L57 45L15 49L4 75ZM28 55Q48 49 66 66L41 60L8 121Z"
        opacity=".18"
        fill="#340d12"
      />
    </g>
  );
}

export function Person({
  x,
  y,
  size = 1,
  coat = red,
}: {
  x: number;
  y: number;
  size?: number;
  coat?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <circle cy="-37" r="4.5" fill={ink} />
      <path d="M-3 0L-4-16H4L3 0" stroke={ink} strokeWidth="3.5" fill="none" />
      <path d="M-9-11L-6-31Q0-36 6-31L9-11Z" fill={coat} />
      <path d="M-6-28L-7-15M6-28L7-16" stroke="#14171c" strokeOpacity=".32" strokeWidth="1.2" />
    </g>
  );
}

export function Sea({ id, horizon = 105 }: { id: string; horizon?: number }) {
  return (
    <g transform={`translate(0 ${horizon})`}>
      <Fade id={id + 'sky'} colors={['#789da6', '#f4e4c9']} />
      <Fade id={id + 'sea'} colors={['#70abaf', '#0a495e']} />
      <rect y="-150" width="320" height="150" fill={`url(#${id}sky)`} />
      <path
        fill="#edf0de"
        opacity=".63"
        d="M0-81L55-84L76-80L106-81L160-76H0ZM186-48L231-53L266-51L320-58V-45Z"
      />
      <path fill="#88a2a3" d="M0-17L29-20L77-7L136-22L197-16L252-34L272-25L297-28L320-19V1H0Z" />
      <path fill="#587780" d="M132 1L188-15L202-10L233-18L279-8L320-17V1Z" />
      <rect width="320" height="125" fill={`url(#${id}sea)`} />
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          d={`M${((i * 139) % 338) - 14} ${3 + (i * i) / 8}h${6 + i}`}
          stroke={paper}
          strokeWidth={0.4 + i / 24}
          opacity=".43"
        />
      ))}
    </g>
  );
}

export function CoffeeCup({
  x,
  y,
  size = 1,
  color = paper,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse rx="56" ry="9" fill={color} />
      <ellipse rx="38" ry="5" fill="#563425" opacity=".2" />
      <path d="M-32-40C-68-49-55-15-25-17" fill="none" stroke={color} strokeWidth="7" />
      <path d="M-38-46Q-36-7-19-3H19Q36-7 38-46Z" fill={color} />
      <path d="M3-44Q0-17-14-3H19Q36-7 38-46Z" fill="#704d32" opacity=".22" />
      <ellipse cy="-46" rx="38" ry="7" fill={color} />
      <ellipse cy="-45" rx="33" ry="4" fill="#46261b" />
    </g>
  );
}
