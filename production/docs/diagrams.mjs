export function marks() {
  let g = '';
  for (const [i, label] of ['L', 'R'].entries()) {
    const y = 0.5 + i * 114;
    const full = 54,
      small = 145;
    g += outline(0.5, y, 107, 112);
    g += rect(full - 48, y + 3.5, 40, 105, 'black') + rect(full + 8, y + 3.5, 40, 105, 'black');
    g += edge(full, y + 1, full, y + 3) + edge(full, y + 109, full, y + 111);
    g +=
      txt(113, y + 7, label + '　大きい方を実寸用に', 'em') +
      txt(113, y + 14, '左の標的は白幅 16 mm') +
      txt(113, y + 20, '黒帯は各 40 × 105 mm');
    g += txt(113, y + 30, '上と下の短線が中心。') + txt(113, y + 36, '裏に「' + label + '」と記入して切る。');
    g +=
      outline(114, y + 44, 62, 34) +
      rect(small - 12, y + 47.875, 10, 26.25, 'black') +
      rect(small + 2, y + 47.875, 10, 26.25, 'black');
    g += edge(small, y + 45, small, y + 47) + edge(small, y + 75, small, y + 77);
    g += txt(113, y + 86, label + '　小さい方は卓上用', 'em') + txt(113, y + 92, '白幅 4 mm。縮尺は 1/4。');
    g +=
      txt(113, y + 102, '中心間 1,200 mm（実寸）', 'hot') + txt(113, y + 108, '中心間 300 mm（卓上）', 'hot');
  }
  return plot(180, 227, g, '実寸と卓上用の左右の測定標的。縦の白線の中心を測る。', 'graph sheet');
}
export function focusCards() {
  let g = '';
  for (const [i, name] of ['手前　1.30 m', '中央　1.50 m', '奥　　1.70 m'].entries()) {
    const y = 1 + i * 51;
    g += outline(0.4, y, 179, 48);
    g +=
      txt(5, y + 9, name, 'em') +
      txt(5, y + 16, '50 mm ／ 固定') +
      txt(5, y + 34, '港　7番　窓口') +
      txt(5, y + 41, 'BAY   36   /   07');
    g += edge(4, y + 23, 40, y + 23, line, 0.2);
    for (const [j, w] of [2, 1, 0.5].entries()) {
      const x = 47 + 42 * j;
      const count = 16 / (2 * w);
      for (let k = 0; k < count; k++) {
        g += rect(x + 2 * w * k, y + 11, w, 24, 'black');
        g += rect(x + 18, y + 15 + 2 * w * k, 20, w, 'black');
      }
      g += txt(x, y + 7, '線幅 ' + w + ' mm', 'em');
      g += edge(x, y + 38, x + 38, y + 38, line, 0.2);
      g += txt(x, y + 44, '07  12  37  56  85');
    }
  }
  return plot(180, 152, g, '縦横の縞を比較する三枚のピント確認用カード', 'graph sheet');
}

// Positions below are in millimetres, including the chart units above.
const ink = '#182b2a',
  pine = '#175950',
  orange = '#b93f20',
  line = '#b8c7c2';
const txt = (x, y, t, style = '', anchor = 'start') =>
  '<text x="' + x + '" y="' + y + '" class="' + style + '" text-anchor="' + anchor + '">' + t + '</text>';
const rect = (x, y, w, h, fill) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>';
const edge = (x, y, u, v, color = ink, width = 0.35, extra = '') =>
  '<line x1="' +
  x +
  '" y1="' +
  y +
  '" x2="' +
  u +
  '" y2="' +
  v +
  '" stroke="' +
  color +
  '" stroke-width="' +
  width +
  '" ' +
  extra +
  '/>';
const dot = (x, y, r, fill) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>';
const plot = (w, h, content, title, c = 'graph') =>
  '<svg xmlns="http://www.w3.org/2000/svg" class="' +
  c +
  '" viewBox="0 0 ' +
  w +
  ' ' +
  h +
  '" width="' +
  w +
  'mm" height="' +
  h +
  'mm" role="img"><title>' +
  title +
  '</title>' +
  content +
  '</svg>';
const outline = (x, y, w, h) =>
  '<rect fill="none" x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" stroke="#8c9896" stroke-width=".19" stroke-dasharray="2 1.8"/>';
export function zoom(rows) {
  const X = (k) => 14 + (k * 117) / 95,
    Y = (mm) => 7 + (35 - mm) * 2.15;
  let g = '';
  for (const lens of [35, 30, 24, 21]) {
    const y = Y(lens);
    g += edge(14, y, 131, y, line, 0.21) + txt(11.4, y + 1, lens, '', 'end');
  }
  g += txt(4, 4, 'mm', 'smalltext');
  for (const k of [0, 24, 48, 67, 95]) {
    g +=
      edge(X(k), Y(35), X(k), Y(21), k === 67 ? orange : line, 0.22) +
      txt(X(k), 43, 'F' + String(k).padStart(3, '0'), k === 67 ? 'hot' : '', 'middle');
  }
  const points = (i) => rows.map((r, k) => X(k).toFixed(3) + ',' + Y(r[i]).toFixed(3)).join(' ');
  g += '<polyline fill="none" stroke="' + pine + '" stroke-width=".79" points="' + points(2) + '"/>';
  g +=
    '<polyline fill="none" stroke="' +
    orange +
    '" stroke-dasharray="1.2 1.2" stroke-width=".52" points="' +
    points(1) +
    '"/>';
  g += dot(X(67), Y(24), 1, pine) + txt(X(67) + 2, 25, '24 mmに到達', 'em');
  g +=
    edge(136, 10, 143, 10, pine, 0.8) +
    txt(145, 11, '設定値', 'em') +
    edge(136, 17, 143, 17, orange, 0.5, 'stroke-dasharray="1.1 1.1"') +
    txt(145, 18, '必要値', 'hot');
  g += txt(136, 28, '終点の差は 3 mm') + txt(136, 34, '予測幅は +14.3%');
  return plot(180, 46, g, 'A案で必要な焦点距離と設定値をF000からF095まで比較');
}
export function floor() {
  const x = (v) => 47 + 12 * v,
    y = (v) => 51 - 12 * v;
  let g = rect(0, 0, 95, 86, '#f7f6f1');
  g += rect(0, 51, 95, 35, '#e7efeb') + edge(5, 51, 90, 51, orange, 0.52, 'stroke-dasharray="2 1"');
  g += txt(4, 7, '奥側　＋Y', 'em') + txt(4, 82, '手前側　−Y', 'em') + txt(74, 49, '視線の軸', 'hot');
  for (const [a, b, tx, ty, label, dx, dy] of [
    [0.58, -1.92, -0.388, 0, 'C1', 5, 2],
    [-0.58, -1.92, 0.388, 0, 'C2', -12, 2],
    [-0.58, 1.92, 0.388, 0, 'C3', -12, 0.7],
    [-0.68, 3.48, 0.024, 0, 'W', 5, 1],
  ]) {
    const A = x(a),
      B = y(b),
      X = x(tx),
      Y = y(ty),
      c = b > 0 ? orange : pine;
    g += edge(A, B, X, Y, c, 0.35, 'stroke-dasharray="1.5 1"');
    const angle = (180 * Math.atan2(Y - B, X - A)) / Math.PI;
    g +=
      '<g transform="translate(' +
      A +
      ' ' +
      B +
      ') rotate(' +
      angle +
      ')"><rect x="-2.5" y="-1.8" width="5" height="3.6" fill="' +
      c +
      '"/><path d="M 2 0 L 4.1 -1.8 V 1.8 Z" fill="' +
      c +
      '"/></g>';
    g += txt(A + dx, B + dy, label, b > 0 ? 'hot' : 'em');
  }
  g += rect(43.8, 40.2, 6.4, 17, '#a57755') + rect(45, 42, 4, 0.6, '#eedbaa');
  for (const [sx, fill] of [
    [-0.605, '#d9822f'],
    [0.605, '#27495f'],
  ]) {
    const cx = x(sx);
    g += dot(cx, 51, 3.15, fill) + dot(cx - 2.62 * Math.sign(sx), 51, 0.98, fill);
  }
  g +=
    txt(27.2, 55.5, '乗客') +
    txt(58.5, 55.5, '係員') +
    txt(65, 8, '屋内の壁・時計', 'smalltext') +
    txt(69, 82, '海側の窓', 'smalltext');
  g +=
    edge(74, 69, 86, 69, ink, 0.4) +
    edge(74, 68, 74, 70) +
    edge(86, 68, 86, 70) +
    txt(80, 66.6, '1 m', '', 'middle');
  return plot(95, 86, g, '上から見た乗客・係員と四つの撮影位置', 'graph plan');
}
export function split() {
  const x = (f) => 16 + f * 1.08333;
  let g = '';
  for (let i = 0; i <= 6; i++) {
    g += txt(x(i * 24), 5, i + ' s', '', 'middle');
    if (i > 0 && i < 6) g += edge(x(i * 24), 7, x(i * 24), 52, line, 0.19);
  }
  for (const [name, cut, a, b, row] of [
    ['画', 72, '待合室', 'ホーム', 0],
    ['J', 60, '時計', '列車', 1],
    ['同時', 72, '時計', '列車', 2],
    ['L', 84, '時計', '列車', 3],
  ]) {
    const t = 8 + row * 11;
    g +=
      txt(3, t + 5.8, name, 'em') +
      rect(16, t, x(cut) - 16, 8.7, '#cee3de') +
      rect(x(cut), t, x(144) - x(cut), 8.7, '#f7d7bf') +
      txt(19, t + 5.9, a) +
      txt(169, t + 5.9, b, '', 'end') +
      edge(x(cut), t, x(cut), t + 8.7, orange, 0.6) +
      txt(x(cut) + 2, t + 5.9, 'F0' + cut, 'hot');
  }
  g += edge(x(72), 7, x(72), 52, ink, 0.36, 'stroke-dasharray="1.3 1.4"');
  return plot(180, 55, g, '同じ映像に重なる三つの音の切り替え時刻');
}

export function ruler() {
  const draw =
    edge(4, 8, 104, 8, '#000000', 0.28) +
    Array.from({ length: 101 }, (_, k) =>
      edge(k + 4, 8, k + 4, 8 - (k % 10 === 0 ? 4 : k % 5 === 0 ? 2.7 : 1.5), '#000000', 0.18),
    ).join('') +
    txt(4, 13, '0') +
    txt(54, 13, '50', '', 'middle') +
    txt(104, 13, '100', '', 'middle') +
    txt(114, 9, '両端の線の中心間 100 mm', 'em');
  return plot(180, 15, draw, '印刷倍率の点検線。中心間100ミリメートル', 'graph sheet');
}
