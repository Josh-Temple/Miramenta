import type { ReactNode } from 'react';
import { Backdrop, Profile, CoffeeCup, gold, ink, paper, red } from './shared';

// Use the same virtual camera and drawings for each shot and its printed storyboard.
function Strip({
  frame,
  count = 2,
  render,
}: {
  frame?: number;
  count?: number;
  render: (shot: number) => ReactNode;
}) {
  if (frame !== undefined) return render(Math.min(count - 1, Math.floor(frame / (72 / count))));
  const width = (320 - (count + 1) * 8) / count;
  const height = count === 2 ? 130 : 114;
  return (
    <>
      <Backdrop fill="#11232b" />
      {Array.from({ length: count }, (_, i) => (
        <svg
          key={i}
          x={8 + i * (width + 8)}
          y={(180 - height) / 2}
          width={width}
          height={height}
          viewBox="0 0 320 180"
          preserveAspectRatio="xMidYMid slice"
          overflow="hidden"
        >
          {render(i)}
        </svg>
      ))}
    </>
  );
}

export function PushIn({ dolly, frame = 71 }: { dolly: boolean; frame?: number }) {
  // Perspective projection. Subject depth starts at 1, camera travels 0.4.
  // The stationary zoom matches the subject's projected size at every frame.
  const travel = (0.4 * frame) / 71;
  const magnification = (depth: number) => 0.6 / (1 - travel / (dolly ? depth : 1));
  const face = magnification(1);
  const pillar = magnification(0.675);
  return (
    <>
      <Backdrop fill="#817057" />
      <g transform={`translate(160 82) scale(${magnification(4.4)})`}>
        <rect x="-71" y="-56" width="142" height="112" fill="#f6d094" />
        <path d="M-35-56V56M35-56V56M-71-24H71M-71 31H71" stroke="#513d2c" strokeWidth="5" />
      </g>
      <path
        transform={`translate(${160 - 24 * face} ${82 - 15 * face}) scale(${1.1 * face})`}
        d="M-41 152H103L111 184H-49Z"
        fill={red}
      />
      <Profile x={160 - 24 * face} y={82 - 15 * face} size={1.1 * face} />
      {[-1, 1].map((i) => (
        <g key={i} transform={`translate(${160 + 91 * pillar * i} 0) scale(${pillar} 1)`}>
          <rect x="-21" width="42" height="180" fill={ink} />
          <path d="M0 0V180" stroke="#314953" strokeWidth="8" />
        </g>
      ))}
    </>
  );
}

export function Speaker({ sameSide, frame }: { sameSide: boolean; frame: number }) {
  const second = frame >= 36;
  const right = !second || !sameSide;
  return (
    <>
      <Backdrop fill="#a1bebe" />
      <Profile x={right ? 190 : 130} y={69} right={right} size={1.62} coat={second ? ink : red} />
    </>
  );
}

export function Grade({ matched, frame }: { matched: boolean; frame?: number }) {
  return (
    <Strip
      count={3}
      frame={frame}
      render={(i) => (
        <>
          <Backdrop fill={matched ? '#38535c' : ['#4f6951', '#795037', '#3e486b'][i]} />
          <rect
            x="105"
            y="14"
            width="110"
            height="93"
            fill={matched ? '#84a2a0' : ['#98af6b', '#dda16b', '#7294cb'][i]}
          />
          <Profile
            x={i === 1 ? 175 : 141}
            y={76}
            right={i === 1}
            size={0.83}
            skin={matched ? '#eda778' : ['#c5b377', '#f68c58', '#b5a0ae'][i]}
            hair="#252324"
            coat={matched ? '#875140' : ['#68583f', '#a04424', '#54445b'][i]}
          />
        </>
      )}
    />
  );
}

export function Door({ match, frame }: { match: boolean; frame?: number }) {
  const angle = (n: number) => -Math.min(90, 2 * (n >= 24 && !match ? n - 18 : n));
  function swing(n: number) {
    return (
      <>
        <path d="M0 141H100M220 141H320" stroke="#59727c" strokeWidth="18" />
        <path d="M220 141A120 120 0 0 0 100 21" stroke="#846a49" strokeDasharray="5 4" fill="none" />
        <g transform={`rotate(${angle(n)} 100 141)`}>
          <rect x="100" y="135" width="120" height="12" fill={red} />
          <circle cx="207" cy="141" r="7.5" fill={gold} />
        </g>
        <circle cx="100" cy="141" r="8" fill={ink} />
      </>
    );
  }
  if (frame !== undefined)
    return (
      <>
        <Backdrop fill={paper} />
        <g transform={frame >= 24 ? 'translate(160 90) scale(1.22) translate(-160 -90)' : undefined}>
          {swing(frame)}
        </g>
      </>
    );
  return (
    <Strip
      render={(i) => (
        <>
          <Backdrop fill={paper} />
          {swing(i ? 24 : 23)}
          <path
            d="M175 132A74 74 0 0 0 122 71L130 87M122 71L141 66"
            fill="none"
            stroke={ink}
            strokeWidth="2"
          />
        </>
      )}
    />
  );
}
export function Eyeline({ up, frame }: { up: boolean; frame?: number }) {
  return (
    <Strip
      frame={frame}
      render={(i) =>
        i === 0 ? (
          <>
            <Backdrop fill="#9dc1c1" />
            <Profile x={178} y={83} size={1.16} right tilt={31} />
          </>
        ) : (
          <>
            <Backdrop fill={up ? '#96bbbf' : '#b1a488'} />
            <path
              d={up ? 'M0 173L66 158L104 124L190 151L269 124L320 108V180H0Z' : 'M0 0H320V14L0 69Z'}
              fill="#6a817c"
            />
            <g transform="translate(160 82) scale(1.55)">
              <path d={up ? 'M-29 64L-16-23H16L29 64Z' : 'M-15 64L-31-23H31L15 64Z'} fill="#af5e38" />
              <path d={up ? 'M-16-23L0-48L16-23Z' : 'M-31-23L0-48L31-23Z'} fill={ink} />
              <circle r="16" fill={paper} stroke={ink} strokeWidth="2" />
              <path d="M0-12V0L9 3" stroke={ink} strokeWidth="2.5" fill="none" />
            </g>
          </>
        )
      }
    />
  );
}

export function Insert({ cut, frame }: { cut: boolean; frame?: number }) {
  return (
    <Strip
      count={3}
      frame={frame}
      render={(i) => {
        const close = cut && i === 1;
        return (
          <>
            <Backdrop fill="#427071" />
            <rect y={close ? 0 : 47} width="320" height="180" fill="#845032" />
            {!close && <CoffeeCup x={129} y={91} size={0.58} />}
            <g
              transform={
                close
                  ? 'translate(160 90) scale(2.3) rotate(-37)'
                  : 'translate(181 132) scale(.73) rotate(-37)'
              }
              stroke={gold}
              strokeWidth="5"
              fill="none"
            >
              <circle cx="-17" r="9" />
              <path d="M-8 0H27M21 0V13M13 0V8" />
            </g>
          </>
        );
      }}
    />
  );
}

export function MatchShape({ match, frame }: { match: boolean; frame?: number }) {
  return (
    <Strip
      frame={frame}
      render={(i) =>
        i === 0 ? (
          <>
            <Backdrop fill="#1f4053" />
            <circle cx="160" cy="90" r="45" fill={paper} />
            <path d="M0 121L56 124L109 143L137 151L185 136L258 151L320 123V180H0Z" fill="#0b202d" />
            <path d="M42 81H146L103 74H41ZM198 40H279V32Z" fill="#517285" />
          </>
        ) : (
          <>
            <Backdrop fill="#b56646" />
            <path d="M0 46H320M0 123H320" stroke="#8f5235" strokeWidth="2" />
            <g transform={match ? 'translate(160 90)' : 'translate(201 123)'}>
              <circle cx="3" cy="4" r="45" fill="#60392d" />
              <circle r="45" fill={paper} />
              <circle r="35" fill="none" stroke="#c9bfa8" strokeWidth="2" />
            </g>
          </>
        )
      }
    />
  );
}
