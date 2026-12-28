import { fmt, frameId } from './model.mjs';

const short = (n) => Number(n.toFixed(4));
// Both measuring planes are fronto-parallel. The camera looks along their
// common normal. Only the angular sizes of the illustrative scenery at F000
// are prescribed. No physical tower height is inferred from a user's figures.
export function monitor(model, mode, k, id, compare = true) {
  const { settings: s, initial, views } = model,
    r = views[mode].frames[k];
  const w = 960,
    h = (960 * s.py) / s.px,
    top = h / 2;
  const start = (w * initial) / s.px;
  const mark = (w * r.pixels) / s.px;
  const bg = r.bg;
  // Keep the two bars inside the picture while their horizontal separation
  // fits. Use the same illustration geometry for all three alternatives.
  const visible = Math.max(1, Math.min(w / start, Math.max(...views.map((v) => v.end.fg))));
  const pierY = Math.min(0.275 * h, 0.58 * start + 1, (0.445 * h) / visible);
  const radius = Math.min(0.395 * start, 0.218 * h, pierY * 0.8);
  const ringScale = radius / 100;
  const edge = (x) => {
    return (
      '<path d="M' +
      x +
      ' ' +
      -0.405 * h +
      'v' +
      0.815 * h +
      '" stroke="#ffffdd" stroke-opacity=".26" stroke-width="5"/>' +
      '<path d="M' +
      x +
      ' ' +
      -0.405 * h +
      'v' +
      0.815 * h +
      '" stroke="#1b3839" stroke-width="2.2" stroke-dasharray="8 8"/>'
    );
  };
  // Off-axis guideposts and a distant navigation light move independently.
  const posts = [-1, 1]
    .map((sign) => {
      const x = (sign * start) / 2;
      const width = Math.min(start * 0.032, h * 0.021);
      return (
        '<g transform="translate(' +
        short(x) +
        ' ' +
        short(pierY) +
        ')"><rect x="' +
        -width * 0.53 +
        '" y="0" width="' +
        1.06 * width +
        '" height="' +
        h * 2 +
        '" fill="#78564a"/>' +
        '<rect x="' +
        -width * 1.3 +
        '" y="' +
        -width * 1.7 +
        '" width="' +
        width * 2.6 +
        '" height="' +
        width * 3.4 +
        '" fill="#203537"/>' +
        '<rect x="' +
        -width * 0.23 +
        '" y="' +
        -width * 1.7 +
        '" width="' +
        width * 0.46 +
        '" height="' +
        width * 3.4 +
        '" fill="#fffef0"/></g>'
      );
    })
    .join('');
  let ripples = '';
  for (let j = 0; j < 27; j++) {
    const x = ((j * 67) % 233) - 116,
      y = 6 + ((j * 19) % 53);
    ripples +=
      '<path d="M' +
      x +
      ' ' +
      y +
      'h' +
      (2 + (j % 7) * 1.4) +
      '" opacity="' +
      (0.2 + (j % 5) * 0.065) +
      '"/>';
  }
  const unit = h / 100;
  const rot = [0, 90, 180, 270]
    .map(
      (deg) =>
        '<path transform="rotate(' +
        deg +
        ')" d="M-20 -94 Q0 -99 20 -94 L12 -64Q0 -68 -12 -64Z" fill="#ffeed1"/>',
    )
    .join('');
  // The opening guide stays put while the measured foreground moves.
  const ref = compare ? edge(-start / 2) + edge(start / 2) : '';
  const screen = (w - mark) / 2;
  const beamY = top + pierY * r.fg;
  const measure =
    mark <= w && beamY < h - 12 && mark >= 3
      ? '<g stroke="#fff9df" fill="none" stroke-width="2.4"><path d="M' +
        screen +
        ' ' +
        beamY +
        'h' +
        mark +
        '" stroke-dasharray="6 5"/><path d="M' +
        screen +
        ' ' +
        (beamY - 8) +
        'v16m' +
        mark +
        ' 0v-16"/></g>'
      : '';
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img"
    aria-label="${frameId(k)}。前景の白線の中心間隔は${fmt(r.pixels, 2)} px。灯台高は始点の${fmt(r.bg * 100, 2)}%。">
    <defs>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8abcc8"/><stop offset="1" stop-color="#ffebce"/></linearGradient>
      <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#81b7b0"/><stop offset="1" stop-color="#206277"/></linearGradient>
      <clipPath id="${id}c"><rect width="${w}" height="${h}"/></clipPath>
    </defs>
    <g clip-path="url(#${id}c)">
    <rect width="${w}" height="${top}" fill="url(#${id}s)"/><rect width="${w}" y="${top}" height="${top}" fill="url(#${id}w)"/>
    <g transform="translate(480 ${top})">
      <g transform="scale(${short(r.f / s.start)})">
        <g transform="scale(9.6 ${unit})"><path fill="#adc2b5" d="M-210 0v-11l79 -8 32 7 27 -5 23 9 9 -4 14 5 10 -3 16 7 9 -5 12 3 14 -9 9 6 15 -10 33 16 40 -10 78 2V0Z"/>
          <path fill="#738f88" d="M-170 0v-3l88 -8 30 4 17 -2 16 6 12 -1 6 4h7l12 -4 4 1 20 -6 14 2 14 -2 40 6 60 -3v6Z"/>
        </g>
        <g transform="translate(-241 ${-0.27 * h}) scale(${unit})">
         <circle r="8" fill="#fff5d5" opacity=".84"/>
         <path d="M-25 3h45M-20 5h34M4 -3h26" stroke="#fff6dd" stroke-width=".54" fill="none"/>
        </g>
      </g>
      <g transform="scale(${bg})">
        <g transform="scale(9.6 ${unit})"><path d="M6 4l4 -2 14 -.5 11 .3 2 -2h72v6H8Z" fill="#466d68"/>
         <path d="M-90 3h70v1h-70Z" fill="#405d54"/></g>
        <g transform="translate(241 0) scale(${unit})">
          <path d="M-7 3h-5v-6h6v-2h13v8" fill="#fff0cf"/><path d="M-13 -3h8v1h-8Z" fill="#a54732"/>
          <path d="M-3 -26h6L5.2 3H-5.2Z" fill="#fff1db"/><path d="M-3.5 -19h7l.55 7h-8.1Z" fill="#cb523e"/>
          <path d="M1 -26h2L5.2 3H1Z" fill="#352f2e" opacity=".17"/>
          <path d="M-4.6 -25.6h9.2v1.25h-9.2Z M-2.95 -30h5.9v4.4h-5.9Z M-1 3v-4h2v4Z" fill="#25444a"/>
          <path d="M-4 -30l4 -3.2L4 -30Z" fill="#ae4633"/><path d="M-1.9 -29h3.8v2.7h-3.8Z" fill="#ffd994"/>
          <path d="M-17 3H9v1h-26Z" fill="#293f41"/>
        </g>
        <g transform="translate(-192 0) scale(${unit})">
          <path d="M-17 2.5h37l-5 4h-27Z" fill="#294857"/><path d="M-12 2.5v-5h22v-3h5v8Z" fill="#fff4da"/>
          <path d="M-10 -1h18M11 -4h3M-14 4h30" stroke="#994531" stroke-width="1.1"/><path d="M-4 -2v-8" stroke="#30575b" stroke-width=".65"/>
        </g>
        <g fill="none" stroke="#d4eecc" stroke-width=".25" transform="scale(9.6 ${unit})">${ripples}</g>
      </g>
      <g transform="scale(${r.fg})">
        <g transform="translate(0 ${pierY}) scale(${short(start * 0.01)} ${short(Math.max(0.01, Math.min(start * 0.01, h * 0.009)))})">
          <path d="M-82 0H82V5H-82Z" fill="#533d36"/><path d="M-82 0H82V3H-82Z" fill="#ba7852"/><path d="M-82 5H82" stroke="#3f4943" stroke-width=".4"/>
        </g>
        ${posts}
        <g transform="scale(${short(ringScale)})">
          <path d="M-9 80H9V255H-9Z" fill="#835541"/>
          <circle r="98" stroke="#ffe9bf" fill="none" stroke-width="4"/>
          <circle r="79" stroke="#913624" stroke-width="36" fill="none"/>
          <circle r="80" stroke="#df552e" stroke-width="30" fill="none"/>
          <circle r="88" stroke="#f8824a" stroke-width="6" fill="none"/>
          ${rot}
        </g>
      </g>
      ${ref}
    </g>
    ${measure}
    </g>
  </svg>`;
}
export function curve(model, mode) {
  const { settings: s, views } = model,
    v = views[mode];
  const end = v.end;
  const lo = Math.min(s.start, end.need, end.f),
    hi = Math.max(s.start, end.need, end.f);
  const pad = Math.max((hi - lo) * 0.18, 1);
  const x = (k) => 70 + (506 * k) / (s.count - 1);
  const min = Math.max(0, lo - pad),
    max = hi + pad;
  const y = (f) => 119 - (98 * (f - min)) / (max - min);
  const path = (key) => v.frames.map((r) => short(x(r.k)) + ',' + short(y(r[key]))).join(' ');
  const grid = [0, 0.5, 1]
    .map((t) => {
      const f = min + (max - min) * t,
        yy = y(f);
      return (
        '<path d="M70 ' +
        yy +
        'H576" stroke="var(--line)"/><text x="61" y="' +
        (yy + 4) +
        '" text-anchor="end">' +
        (f >= 100000 ? f.toExponential(1) : fmt(f, 1)) +
        '</text>'
      );
    })
    .join('');
  return `<svg viewBox="0 0 600 154" role="img" aria-label="焦点距離の変化。始点${s.start} mm、終点で必要な値${fmt(end.need, 3)} mm、レンズの設定${fmt(end.f, 3)} mm。">
   <g fill="var(--soft)" font-size="13" font-family="var(--mono)"><text x="10" y="15">mm</text>${grid}<text x="70" y="146">F000</text><text x="576" text-anchor="end" y="146">${frameId(s.count - 1)}</text></g>
   ${v.first === null ? '' : '<rect x="' + x(v.first) + '" y="14" height="112" width="' + (576 - x(v.first)) + '" fill="var(--accent)" fill-opacity=".08"/>'}
   <polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="5 4" points="${path('need')}"/>
   <polyline fill="none" stroke="var(--pine)" stroke-width="3.2" points="${path('f')}"/>
   <line id="playhead" x1="70" x2="70" y1="12" y2="125" stroke="var(--ink)" stroke-width="1.5"/>
  </svg>`;
}
