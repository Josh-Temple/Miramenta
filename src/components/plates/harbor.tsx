import { Fade, ink, paper, gold, red, type Plate } from './shared';

// Pinhole camera in metres. +x is right, +y up and +z toward the sea.
// The gate is 36 × 20.25 mm, the drawing 320 × 180. Pan and tilt are in degrees.
export const home = { x: 0, y: 1.35, z: 0, pan: 0, tilt: 0, lens: 35, roll: 0 };
export type Rig = typeof home;
export const rad = Math.PI / 180;
export const angle = (rise: number, run: number) => Math.atan2(rise, run) / rad;
export const fov = (lens: number) => 2 * angle(18, lens);
export const ringZ = 4;
export const ringY = 1.35;
// Both faces have an opening. The painted stripes end at the same inner edge.
export const frontRim = { z: ringZ, radius: 0.345 };
export const rearRim = { z: ringZ + 0.07, radius: 0.31 };
export const rimSegments = (arc: number) => Math.max(4, Math.ceil(arc * 10));
export const lightX = 16;
export const lightY = 4.5;
export const lightZ = 42;
export function aim(rig: Rig): Rig {
  return {
    ...rig,
    pan: angle(-rig.x, ringZ - rig.z),
    tilt: angle(ringY - rig.y, Math.hypot(rig.x, ringZ - rig.z)),
  };
}
export function projector(rig: Rig) {
  const h = rig.pan * rad,
    v = rig.tilt * rad;
  const cos = Math.cos(h),
    sin = Math.sin(h),
    up = Math.sin(v),
    level = Math.cos(v);
  const f = (rig.lens * 320) / 36;
  return (x: number, y: number, z: number) => {
    const dx = x - rig.x,
      dy = y - rig.y,
      dz = z - rig.z;
    const depth = sin * dx + cos * dz;
    const d = level * depth + up * dy;
    // Only scenery well in front of the lens is used for the indicated measurements.
    const k = f / Math.max(0.05, d);
    return { x: 160 + k * (cos * dx - sin * dz), y: 90 - k * (level * dy - up * depth), k, d };
  };
}
export type Setup = { rig: Rig; boat: number; openWater?: boolean };
export const travelKeys = [
  'pan-reveal',
  'tilt-pedestal',
  'tracking-boat',
  'arc-shot',
  'dolly-zoom',
  'crane-rise',
  'handheld',
  'ease-camera',
] as const;
export type TravelKey = (typeof travelKeys)[number];
const ease = (t: number) => t * t * (3 - 2 * t);
export function harborMove(key: TravelKey, b: boolean, t: number): Setup {
  let rig = { ...home };
  let boat = -8.4;
  const u = ease(t);
  switch (key) {
    case 'pan-reveal':
      rig.lens = 50;
      rig.pan = b ? angle(lightX, lightZ) * u : 0;
      break;
    case 'tilt-pedestal':
      if (b) rig.y += 0.62 * u;
      else rig.tilt = angle(0.62 * u, 4);
      break;
    case 'tracking-boat':
      boat = -8.4 + 16.8 * t;
      rig.y = 2.7;
      rig.lens = 46;
      rig.tilt = -4;
      if (b) rig.x = boat;
      else rig.pan = angle(boat, 24);
      return { rig, boat, openWater: true };
    case 'arc-shot': {
      const a = (b ? 1 : -1) * 23 * rad * u;
      rig = aim({ ...rig, x: 4 * Math.sin(a), z: 4 * (1 - Math.cos(a)) });
      break;
    }
    case 'dolly-zoom':
      rig.z = (b ? 1 : -1) * 1.6 * u;
      rig.lens = 35 * (1 - rig.z / 4);
      break;
    case 'crane-rise':
      if (b) rig = aim({ ...rig, y: home.y + 2.55 * u });
      break;
    case 'handheld': {
      const gain = b ? 0.08 : 1;
      rig.z = 0.8 * t;
      rig.pan = gain * (0.84 * Math.sin(t * 14) + 0.38 * Math.sin(t * 40));
      rig.roll = gain * 1.5 * Math.sin(t * 17);
      rig.y += gain * (0.072 * Math.sin(t * 35) + 0.032 * Math.sin(t * 18));
      break;
    }
    case 'ease-camera':
      rig.pan = angle(lightX, lightZ) * (b ? ease(t) : t);
      break;
  }
  return { rig, boat };
}

type Point = [number, number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const round = (x: number, scale = 100) => Math.round(x * scale) / scale;

export function Harbor({ setup, id }: { setup: Setup; id: string }) {
  const { rig, boat, openWater } = setup;
  const project = projector(rig);
  // Clip polygons that cross the eye plane, for free camera positions on the pier.
  function poly(points: Point[], scale = 100) {
    const out: Point[] = [];
    let a = points[points.length - 1],
      da = project(...a).d;
    for (const p of points) {
      const d = project(...p).d;
      if (d > 0.1 !== da > 0.1) {
        const s = (0.1 - da) / (d - da);
        out.push([a[0] + s * (p[0] - a[0]), a[1] + s * (p[1] - a[1]), a[2] + s * (p[2] - a[2])]);
      }
      if (d > 0.1) out.push(p);
      a = p;
      da = d;
    }
    const xy = (p: Point) => {
      const q = project(...p);
      return round(q.x, scale) + ',' + round(q.y, scale);
    };
    return out.length ? 'M' + out.map(xy).join('L') + 'Z' : '';
  }
  const horizon = 90 + ((rig.lens * 320) / 36) * Math.tan(rig.tilt * rad);
  // Distant islands, water, and the quay are separate planes, not a panned photograph.
  const islands = (layer: number) =>
    poly([
      [-500, -60, 155],
      ...range(101).map((i): Point => [
        i * 10 - 500,
        (layer ? 5 : 12) + Math.sin(i * 0.76 + layer * 4) * 4 + Math.sin(i * 2.1) * 1.5,
        155,
      ]),
      [500, -60, 155],
    ]);
  const seaLevel = -0.55;
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    side: string,
    top: string,
  ) => {
    const a = x - w / 2,
      b = x + w / 2,
      c = y + h,
      r = z + d;
    return (
      <>
        <path
          fill={side}
          d={
            poly([
              [a, y, z],
              [a, c, z],
              [a, c, r],
              [a, y, r],
            ]) +
            poly([
              [b, y, z],
              [b, c, z],
              [b, c, r],
              [b, y, r],
            ])
          }
        />
        <path
          fill={color}
          d={poly([
            [a, y, z],
            [b, y, z],
            [b, c, z],
            [a, c, z],
          ])}
        />
        <path
          fill={top}
          d={poly([
            [a, c, z],
            [b, c, z],
            [b, c, r],
            [a, c, r],
          ])}
        />
      </>
    );
  };
  const ring = (inner: number, outer: number, start = 0, end = Math.PI * 2, z = ringZ) => {
    const n = rimSegments(end - start);
    const rim = (r: number, i: number): Point => [
      r * Math.cos(start + (i * (end - start)) / n),
      ringY + r * Math.sin(start + (i * (end - start)) / n),
      z,
    ];
    // Keep the opening stable at grazing angles. Rounding to 0.01 SVG units
    // can move the rim over the landmark when only the lens changes.
    return poly(
      [...range(n + 1).map((i) => rim(outer, i)), ...range(n + 1).map((i) => rim(inner, n - i))],
      100000,
    );
  };
  // Keep the tower on the same image plane as its measured centre, even at a steep tilt.
  const tower = (...outline: [number, number][]) =>
    poly(outline.map(([x, y]) => [lightX + x, 0.3 + y, lightZ]));
  const towerRect = (l: number, b: number, r: number, t: number) => tower([l, b], [l, t], [r, t], [r, b]);
  const beach = project(0, seaLevel, 155).y;
  const pierEnd = 5.4;
  return (
    <g transform={'rotate(' + rig.roll + ' 160 90)'}>
      <Fade id={id + 'sky'} colors={['#78a5b3', '#f5ddbb', '#ffd19b']} />
      <Fade id={id + 'water'} colors={['#74abb2', '#34788b', '#164255']} />
      <rect x="-25" width="370" height="900" y={horizon - 480} fill={'url(#' + id + 'sky)'} />
      <path
        fill="#fff5db"
        opacity=".6"
        d={
          poly([
            [-138, 28, 155],
            [-58, 30, 155],
            [-41, 26, 155],
            [-24, 27, 155],
            [15, 23, 155],
            [-140, 23, 155],
          ]) +
          poly([
            [10, 18, 155],
            [54, 22, 155],
            [79, 20, 155],
            [158, 23, 155],
            [158, 17, 155],
          ])
        }
      />
      <path fill="#91a5a1" d={islands(0)} />
      <path fill="#5b7e7d" d={islands(1)} />
      <rect x="-25" y={beach} width="370" height="490" fill={'url(#' + id + 'water)'} />
      <path
        opacity=".53"
        fill="#ffeccc"
        d={range(160)
          .map((i) => {
            const z = 5.5 + ((i * 73) % 103) * 0.28;
            const x = ((i * 17.3) % 74) - 37;
            const { x: cx, y: cy, d } = project(x, seaLevel, z);
            return d > 0.1 && cx > -55 && cx < 355 && cy < 200
              ? 'M' +
                  round(cx) +
                  ' ' +
                  round(cy) +
                  'h' +
                  ((i % 13) + 3) +
                  'v' +
                  (0.4 + (i % 3) * 0.3) +
                  'h-' +
                  ((i % 13) + 3) +
                  'Z'
              : '';
          })
          .join('')}
      />
      <path
        fill="#344f54"
        d={poly([
          [12, seaLevel, lightZ],
          [13, 0.3, lightZ],
          [19, 0.38, lightZ],
          [24, 0.05, lightZ],
          [65, 1, lightZ],
          [65, seaLevel, lightZ],
        ])}
      />
      <path
        fill="#c9ac83"
        d={poly([
          [13, 0.32, lightZ],
          [65, 1, lightZ],
          [63, 0.6, lightZ],
          [13, 0.09, lightZ],
        ])}
      />
      <path data-landmark="tower" fill={paper} d={tower([-1, 0], [-0.58, 6.9], [0.58, 6.9], [1, 0])} />
      <path fill="#a2abac" d={tower([-1, 0], [-0.58, 6.9], [-0.12, 6.9], [-0.3, 0])} />
      <path
        fill={ink}
        d={
          towerRect(-1, 6.7, 1, 7) +
          towerRect(-0.66, 7, 0.66, 8) +
          towerRect(-0.25, 0, 0.25, 1) +
          towerRect(-0.12, 3, 0.12, 3.5) +
          towerRect(-0.12, 5, 0.12, 5.5)
        }
      />
      <path fill={red} d={tower([-0.9, 8], [0, 8.73], [0.9, 8])} />
      <path fill={gold} d={towerRect(-0.38, 7.12, 0.38, 7.83)} />
      <path
        d={poly([
          [15, seaLevel, 40],
          [17, seaLevel, 40],
          [15, seaLevel, 32],
          [14, seaLevel, 34],
        ])}
        opacity=".2"
        fill={paper}
      />
      <path
        fill={paper}
        d={poly([
          [boat - 7, seaLevel, 23.5],
          [boat - 2, seaLevel, 24.5],
          [boat + 4, seaLevel, 24],
          [boat - 2, seaLevel, 23.2],
        ])}
      />
      <path
        fill={ink}
        d={poly([
          [boat - 3.4, seaLevel, 24],
          [boat - 3.75, 0.4, 24],
          [boat + 3.8, 0.4, 24],
          [boat + 3, seaLevel, 24],
        ])}
      />
      {box(boat - 0.25, 0.4, 24, 6.2, 1.12, 1.4, paper, '#c6a48a', '#fff2cc')}
      {box(boat - 0.25, 1.52, 24, 5.45, 0.9, 1.4, '#fff4de', '#b39e88', '#ffda9d')}
      {box(boat - 1, 2.42, 24, 0.62, 0.91, 0.75, red, '#a03317', ink)}
      <path
        fill={ink}
        d={
          range(14)
            .map((i) => {
              const x = boat - 2.68 + (i % 7) * 0.76,
                y = i < 7 ? 0.69 : 1.7;
              return poly([
                [x, y, 24],
                [x + 0.46, y, 24],
                [x + 0.46, y + 0.5, 24],
                [x, y + 0.5, 24],
              ]);
            })
            .join('') +
          poly([
            [boat + 1.32, 2.42, 24],
            [boat + 1.4, 2.42, 24],
            [boat + 1.4, 3.8, 24],
            [boat + 1.32, 3.8, 24],
          ])
        }
      />
      <path
        fill={red}
        d={poly([
          [boat - 3.36, -0.34, 24],
          [boat + 3.25, -0.34, 24],
          [boat + 3.1, -0.49, 24],
          [boat - 3.38, -0.49, 24],
        ])}
      />
      {openWater ? (
        <>
          {range(9).map((i) => (
            <g key={i}>
              {box((i - 4) * 4, -0.7, 12, 0.34, 1.5, 0.34, '#5c5044', '#363f43', '#d19d64')}
              {box((i - 4) * 4, 0.72, 12, 0.36, 0.25, 0.37, paper, '#c6a48a', '#fff2cc')}
            </g>
          ))}
        </>
      ) : (
        <>
          <path
            fill="#b68861"
            d={poly([
              [-20, 0, -3],
              [20, 0, -3],
              [20, 0, pierEnd],
              [-20, 0, pierEnd],
            ])}
          />
          <path
            fill="#76513c"
            d={range(20)
              .map((i) => {
                const z = pierEnd - i * 0.32;
                return poly([
                  [-20, 0, z],
                  [20, 0, z],
                  [20, 0, z - 0.03],
                  [-20, 0, z - 0.03],
                ]);
              })
              .join('')}
          />
          <path
            fill="#473329"
            opacity=".5"
            d={poly([
              [-0.15, 0.01, 4.2],
              [-1.4, 0.01, 3.45],
              [-1.1, 0.01, 3.45],
              [0.17, 0.01, 4.2],
            ])}
          />
          {box(0, 0, 4.08, 0.26, 0.86, 0.21, '#62432f', '#43372f', '#daac72')}
          {box(-1.39, 0, 3.48, 0.42, 0.09, 0.42, '#272e30', ink, '#756351')}
          {box(-1.39, 0.09, 3.53, 0.25, 0.53, 0.26, '#394241', ink, '#756351')}
          {box(-1.39, 0.58, 3.46, 0.42, 0.14, 0.42, '#25343b', ink, '#716151')}
          <path fill="#893320" d={ring(rearRim.radius, 0.618, 0, 2 * Math.PI, rearRim.z)} />
          <path fill={red} d={ring(frontRim.radius, 0.6)} />
          <path fill="#f97739" d={ring(0.54, 0.59, 0.02, Math.PI - 0.1)} />
          <path fill="#a2321c" d={ring(frontRim.radius, 0.39, 0.3, Math.PI + 0.25)} />
          <path
            fill={paper}
            d={range(4)
              .map((i) => ring(frontRim.radius, 0.606, (i * Math.PI) / 2 + 0.63, (i * Math.PI) / 2 + 0.94))
              .join('')}
          />
          <path
            fill="#e9bb7d"
            d={
              ring(0.725, 0.75, Math.PI + 0.61, Math.PI * 2 - 0.61) +
              ring(0.59, 0.75, Math.PI + 0.6, Math.PI + 0.65) +
              ring(0.59, 0.75, Math.PI * 2 - 0.65, Math.PI * 2 - 0.6)
            }
          />
        </>
      )}
    </g>
  );
}

// For motion quality a single picture is ambiguous. Retain a time trace on paper.
function travelPlate(key: TravelKey): Plate {
  return (after, id, frame) => {
    const sample = frame ?? (key === 'ease-camera' ? 24 : key === 'handheld' ? 67 : 95);
    const t = sample / 95;
    const trace = key === 'handheld' || key === 'ease-camera';
    function position(u: number) {
      const { rig } = harborMove(key, after, u);
      return key === 'handheld' ? 160 + (rig.y - home.y) * 155 : 173 - (rig.pan / angle(lightX, lightZ)) * 26;
    }
    return (
      <>
        <Harbor setup={harborMove(key, after, t)} id={id} />
        {trace && (
          <g>
            <path fill={ink} d="M0 139H320V180H0Z" />
            <path d="M13 160H307M13 145V175M307 145V175" stroke="#95adae" strokeDasharray="3 3" />
            <path
              d={
                'M' +
                range(96)
                  .map((i) => round(13 + (294 * i) / 95) + ',' + round(position(i / 95)))
                  .join('L')
              }
              stroke={paper}
              strokeWidth="1.55"
              fill="none"
            />
            <circle cx={13 + 294 * t} cy={position(t)} r="3.5" fill={gold} />
          </g>
        )}
      </>
    );
  };
}
export const travel = {
  'pan-reveal': travelPlate('pan-reveal'),
  'tilt-pedestal': travelPlate('tilt-pedestal'),
  'tracking-boat': travelPlate('tracking-boat'),
  'arc-shot': travelPlate('arc-shot'),
  'dolly-zoom': travelPlate('dolly-zoom'),
  'crane-rise': travelPlate('crane-rise'),
  handheld: travelPlate('handheld'),
  'ease-camera': travelPlate('ease-camera'),
};
