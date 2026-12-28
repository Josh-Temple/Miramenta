// An original painted panorama, parameterised by bearing and vertical slope.
// World landmarks are fixed across the two trajectories and all shutter settings.
// All coordinates are angles in degrees (or vertical tangent divided by rad).
export function harbour(g, w, h, left, right, vertical, mark) {
  g.setTransform(w / (right - left), 0, 0, h / (2 * vertical), (-left * w) / (right - left), h / 2);
  let seed = 371180;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rect = (x, y, dx, dy, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, dx, dy);
  };
  const poly = (c, ...points) => {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.closePath();
    g.fill();
  };
  const stroke = (c, size, ...points) => {
    g.strokeStyle = c;
    g.lineWidth = size;
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.stroke();
  };
  const oval = (c, x, y, rx, ry = rx) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    g.fill();
  };
  function gradient(colors) {
    const fade = g.createLinearGradient(0, colors[0][0], 0, colors[colors.length - 1][0]);
    for (const [y, c] of colors)
      fade.addColorStop((y - colors[0][0]) / (colors[colors.length - 1][0] - colors[0][0]), c);
    return fade;
  }
  const ink = '#15373b',
    paper = '#fff4d4',
    coral = '#c74726',
    slate = '#42696a',
    amber = '#ffa54e';
  const sun = mark - 14;
  rect(
    left,
    -vertical,
    right - left,
    2 * vertical,
    gradient([
      [-32, '#08354d'],
      [-12, '#5a9baf'],
      [-5, '#e3ceaa'],
      [-1, '#ffc887'],
      [0, '#ffb57a'],
    ]),
  );
  oval('#fff3b5', sun, -4.8, 1.6);
  for (let j = 0; j < 64; j++) {
    const x = random() * 360 - 180,
      y = -4 - random() * 10,
      d = random() * 12 + 2;
    poly('#fff3d443', x, y, x + d * 0.35, y - 0.22, x + d, y - 0.08, x + d * 0.71, y + 0.08);
    rect(x + d * 0.6, y - 0.45, d * 0.33, 0.04, '#fff3d47c');
  }
  for (let i = 0; i < 3; i++) {
    const a = [-180, 0.2];
    for (let j = -720; j <= 720; j++) {
      const x = j * 0.25;
      const t =
        0.36 * Math.sin(x * 0.17 + i) + 0.23 * Math.cos(x * 0.57 - i * 1.5) + 0.1 * Math.cos(0.93 * x + i);
      a.push(x, -(1.02 + t) * [2.65, 1.67, 0.76][i] - random() * 0.13);
    }
    poly(['#ab9689', '#777d7b', '#4e6563'][i], ...a, 180, 0.2);
  }
  for (let i = 0; i < 330; i++) {
    const x = i * 1.1 - 180,
      y = -0.18 - random() * 0.7,
      d = 0.48 + random() * 0.7;
    rect(x, y, d, -y + 0.2, random() < 0.3 ? '#cda57c' : '#eccea0');
    rect(x + d * 0.69, y, d * 0.31, -y, '#896f62');
    poly(
      random() < 0.6 ? '#99422d' : ink,
      x - 0.04,
      y,
      x + 0.19,
      y - 0.21,
      x + d * 0.78,
      y - 0.21,
      x + d + 0.06,
      y,
    );
    for (let j = 0; j < 2; j++) rect(x + 0.1 + j * 0.23, y + 0.11, 0.09, 0.18, slate);
  }
  // Harbour cranes. The gantries remain upright in a level, instantaneous view.
  for (let i = -7; i <= 7; i++) {
    const x = mark + 9 + i * 24,
      height = 2.7 + random() * 1.6;
    stroke(slate, 0.09, x - 0.4, 0, x + 0.3, -height, x + 1, 0);
    stroke(slate, 0.12, x - 1, -height * 0.7, x + 3, -height * 1.11);
    stroke(
      slate,
      0.043,
      x - 1,
      -height * 0.7,
      x + 0.3,
      -height,
      x + 3,
      -height * 1.11,
      x + 3,
      -height * 0.52,
    );
    rect(x - 0.25, -height * 0.84, 0.82, 0.54, slate);
    rect(x + 2.9, -height * 0.52, 0.22, 0.17, coral);
  }
  rect(
    left,
    0,
    right - left,
    vertical,
    gradient([
      [0, '#f2c890'],
      [0.8, '#87aaa4'],
      [4, '#39888b'],
      [15, '#195361'],
      [38, '#082b38'],
    ]),
  );
  for (let i = 0; i < 6200; i++) {
    const x = random() * 360 - 180,
      y = 0.07 + random() ** 2 * 34,
      r = 0.08 + random() * (0.6 + y * 0.12);
    rect(x, y, r, 0.025 + y * 0.003, random() < 0.4 ? '#fff1bf50' : '#123c4145');
  }
  for (let i = 0; i < 410; i++) {
    const y = random() ** 2 * 15;
    rect(
      sun + (random() - 0.5) * (3.8 + y * 0.53),
      y,
      0.07 + random() * (0.7 + y * 0.07),
      0.03 + random() * 0.07,
      '#ffe6a789',
    );
  }
  // Piers, mooring posts and white sails give the eye a motion reference.
  for (let j = -8; j <= 8; j++) {
    const x = mark - 8.8 + 22.4 * j;
    g.save();
    g.translate(x, 1.5);
    const size = [1, 0.73, 1.19, 0.88][Math.abs(j) % 4];
    g.scale(j % 2 === 0 ? size : -size, size);
    g.translate(-x, -1.5);
    const c = j % 2 === 0 ? paper : '#fae6b4';
    poly(ink, x - 2.1, 1.3, x + 1.45, 1.3, x + 1.03, 1.73, x - 1.45, 1.73);
    rect(x - 1.42, 1.49, 2.56, 0.11, coral);
    rect(x - 0.45, -3.5, 0.055, 4.96, ink);
    poly(c, x - 0.32, -3.41, x - 0.32, 1.06, x + 1.31, 1.06);
    poly('#ccd6c2', x - 0.53, -2.39, x - 0.53, 1.04, x - 1.84, 1.04);
    for (let i = 0; i < 17; i++)
      rect(x - 1.73 + random() * 2, 1.89 + random() * 1.4, 0.1 + random(), 0.04, '#fff0bc7a');
    g.restore();
    const a = x + 13.4;
    g.save();
    g.translate(a, 2.4);
    g.scale(j % 3 === 0 ? 1 : j % 3 === 1 ? 1.15 : 0.72, j % 3 === 0 ? 1.25 : 0.8);
    g.translate(-a, -2.4);
    rect(a - 2.65, 2.12, 5.6, 0.34, ink);
    for (let k = 0; k < 7; k++) {
      const b = a - 2.38 + k * 0.8;
      rect(b, 1.64, 0.15, 1.09, ink);
      rect(b, 1.56, 0.15, 0.15, paper);
    }
    rect(a - 1.45, 0.48, 2.63, 1.61, j % 3 === 0 ? '#d48151' : j % 3 === 1 ? '#d5b272' : '#5b8587');
    rect(a + 0.27, 0.48, 0.93, 1.61, '#9c4431');
    poly(ink, a - 1.83, 0.52, a - 1.3, -0.13, a + 1, -0.13, a + 1.53, 0.52);
    rect(a - 1.15, 0.97, 0.47, 0.5, paper);
    rect(a - 0.36, 0.87, 0.4, 1.25, ink);
    rect(a + 0.52, 1, 0.38, 0.49, ink);
    g.restore();
  }
  // Birds and channel marker. The geographic bearing is the lantern axis.
  for (const [x, y, size] of [
    [-6.8, -6, 0.43],
    [-5.5, -6.6, 0.3],
    [-4.6, -6.1, 0.28],
    [6, -5.9, 0.4],
    [7, -6.4, 0.3],
  ]) {
    stroke(
      ink,
      0.053,
      mark + x - size,
      y - 0.1,
      mark + x - size * 0.4,
      y - 0.12,
      mark + x,
      y,
      mark + x + size * 0.41,
      y - 0.2,
      mark + x + size,
      y - 0.24,
    );
  }
  g.save();
  g.translate(mark, 0);
  poly(ink, -5, 2.71, -3.8, 2.22, -3.35, 1.94, 2.5, 1.84, 3.12, 2.04, 4.42, 2.76);
  for (let i = 0; i < 48; i++) {
    const x = -4.36 + random() * 8.2;
    oval(
      random() < 0.55 ? slate : ink,
      x,
      2.34 + random() * 0.35,
      0.18 + random() * 0.46,
      0.19 + random() * 0.15,
    );
  }
  rect(-1.36, 1.51, 2.72, 0.61, ink);
  poly(paper, -1.03, 1.55, -0.61, -4.67, 0.61, -4.67, 1.03, 1.55);
  poly(coral, -0.76, -2.42, -0.67, -3.87, 0.67, -3.87, 0.76, -2.42);
  poly(coral, -0.96, 0.61, -0.85, -0.95, 0.85, -0.95, 0.96, 0.61);
  poly('#18394461', 0.3, -4.65, 0.61, -4.65, 1.04, 1.56, 0.48, 1.56);
  for (const y of [-3.36, -1.84, -0.35]) rect(-0.14, y, 0.26, 0.45, ink);
  rect(-0.23, 0.78, 0.46, 0.8, ink);
  rect(-0.95, -4.81, 1.9, 0.26, ink);
  rect(-0.48, -5.86, 0.96, 1.12, ink);
  rect(-0.37, -5.68, 0.75, 0.65, amber);
  rect(-0.25, -5.62, 0.35, 0.54, paper);
  stroke(ink, 0.06, -0.95, -4.7, -0.95, -5.14, 0.95, -5.14, 0.95, -4.7);
  poly(coral, -0.73, -5.81, 0, -6.38, 0.73, -5.81);
  rect(-0.035, -6.94, 0.07, 0.65, ink);
  poly(coral, 0, -6.94, 0.8, -6.79, 0, -6.59);
  for (let i = 0; i < 42; i++)
    rect(random() * 2 - 1.36, 3 + random() * 4, 0.1 + random(), 0.054, i % 2 ? '#ffa48682' : '#f3edc86b');
  g.restore();
  for (let i = -40; i <= 40; i++) {
    const x = mark + i * 4.6 + 1.2;
    if (Math.abs(x - mark) < 5.7) continue;
    const y = 4.3 + random() * 5;
    rect(x, y, 0.6, vertical, ink);
    rect(x, y, 0.17, vertical, slate);
    rect(x, y, 0.6, 0.68, paper);
    oval('#ffbd71', x + 0.3, y, 0.3, 0.1);
    rect(x, y + 1, 0.6, 0.25, coral);
    if (Math.abs(i) % 6 === 1) {
      rect(x - 0.7, y - 2, 2, 1.53, ink);
      rect(x - 0.61, y - 1.91, 1.82, 1.35, '#d76b3c');
      rect(x + 0.2, y - 0.56, 0.2, 0.57, ink);
      poly(
        paper,
        x - 0.42,
        y - 1.7,
        x + 0.14,
        y - 1.26,
        x - 0.42,
        y - 0.81,
        x + 0.03,
        y - 0.81,
        x + 0.59,
        y - 1.26,
        x + 0.03,
        y - 1.7,
      );
    }
  }
}
