import { harbour } from './harbour.mjs';
import { rad, yaw } from './model.mjs';

// Linear-light horizontal prefix integrals of the painted cylinder. Avoid
// temporal undersampling of fast moves (e.g. duplicated posts in a whip pan).
const linear = Uint32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return Math.round(65535 * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
});
const srgb = Uint8ClampedArray.from({ length: 65536 }, (_, i) => {
  const c = i / 65535;
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
});
function panorama({ s, o }) {
  const left = Math.min(0, s.turn) - o.half - 1,
    right = Math.max(0, s.turn) + o.half + 1;
  const vertical = (((9 / 32) * s.gate) / s.lens / rad) * 1.02;
  const art = document.createElement('canvas');
  const w = (art.width = Math.min(5120, Math.ceil(((right - left) * 570) / o.half)));
  const h = (art.height = 648);
  const ctx = art.getContext('2d', { willReadFrequently: true, alpha: false });
  harbour(ctx, w, h, left, right, vertical, o.mark);
  const src = ctx.getImageData(0, 0, w, h).data;
  art.width = art.height = 1;
  const stride = (w + 1) * 3;
  const sum = new Uint32Array(h * stride);
  for (let y = 0, p = 0; y < h; y++) {
    for (let j = y * stride + 3; j < (y + 1) * stride; j += 3, p += 4) {
      sum[j] = sum[j - 3] + linear[src[p]];
      sum[j + 1] = sum[j - 2] + linear[src[p + 1]];
      sum[j + 2] = sum[j - 1] + linear[src[p + 2]];
    }
  }
  return { sum, stride, scale: w / (right - left), left, vertical, h };
}
// A level rectilinear pinhole looking in bearing theta. For a given output
// pixel, the cylinder intersection moves only in azimuth as the camera pans.
// The cosine term is required for correct vertical perspective near the edges.
function rays(art, s, width) {
  const F = (width * s.lens) / s.gate;
  const x = [],
    z = [];
  for (let i = 0; i < width; i++) {
    const a = Math.atan((i + 0.5 - width / 2) / F);
    x.push((a / rad - art.left) * art.scale);
    z.push((Math.cos(a) * art.h) / (2 * art.vertical * F * rad));
  }
  return { x: Float64Array.from(x), z: Float64Array.from(z) };
}
export function makeView(main) {
  let art, key, geometry;
  return (m, k, view, quick = false, canvas = main) => {
    const g = canvas.getContext('2d', { alpha: false });
    const { s, o, mode } = m;
    const next = [s.lens / s.gate, s.turn, s.beacon].join('/');
    if (next !== key) {
      art = null;
      art = panorama(m);
      geometry = {};
      key = next;
    }
    const W = quick ? 480 : 960,
      H = (W * 9) / 16;
    if (canvas.width !== W) {
      canvas.width = W;
      canvas.height = H;
    }
    if (!geometry[W]) geometry[W] = { ...rays(art, s, W), img: g.createImageData(W, H) };
    const { x, z, img } = geometry[W];
    const dst = img.data;
    const { sum, stride, h, scale } = art;
    const cuts = view && !quick && mode ? 6 : 1;
    const start = [],
      end = [],
      weights = [];
    const half = view ? o.exposure / 2 : 0;
    let p = 0;
    for (let j = 0; j < H; j++) {
      // The two boundary rows sample precisely the two quoted readout times.
      const mid = k + (view ? o.scan * (j / (H - 1) - 0.5) : 0);
      let parts = 0;
      const add = (a, b) => {
        const ax = yaw(s, mode, a) * scale,
          bx = yaw(s, mode, b) * scale;
        const centre = (ax + bx) / 2;
        // One texel of spatial filtering for stationary and very slow views.
        const spread = Math.max(1, Math.abs(bx - ax));
        start[parts] = centre - spread / 2;
        end[parts] = centre + spread / 2;
        weights[parts] = (half ? (b - a) / (half * 2) : 1) / spread;
        ++parts;
      };
      for (let c = 0; c < cuts; c++) {
        const a = mid - half + (c * half * 2) / cuts,
          b = mid - half + ((c + 1) * half * 2) / cuts;
        if (a < 0 && b > 0) {
          add(a, 0);
          add(0, b);
        } else if (a < s.count - 1 && b > s.count - 1) {
          add(a, s.count - 1);
          add(s.count - 1, b);
        } else add(a, b);
      }
      const v = j + 0.5 - H / 2;
      for (let i = 0; i < W; i++) {
        const row = ((h / 2 + v * z[i]) | 0) * stride;
        const u = x[i];
        let red = 0,
          green = 0,
          blue = 0;
        for (let q = 0; q < parts; q++) {
          const l = u + start[q],
            r = u + end[q];
          const a = row + 3 * (l | 0),
            b = row + 3 * (r | 0);
          const da = l - (l | 0),
            db = r - (r | 0),
            w = weights[q];
          red += w * (sum[b] - sum[a] + db * (sum[b + 3] - sum[b]) - da * (sum[a + 3] - sum[a]));
          green +=
            w * (sum[b + 1] - sum[a + 1] + db * (sum[b + 4] - sum[b + 1]) - da * (sum[a + 4] - sum[a + 1]));
          blue +=
            w * (sum[b + 2] - sum[a + 2] + db * (sum[b + 5] - sum[b + 2]) - da * (sum[a + 5] - sum[a + 2]));
        }
        dst[p++] = srgb[(red + 0.5) | 0];
        dst[p++] = srgb[(green + 0.5) | 0];
        dst[p++] = srgb[(blue + 0.5) | 0];
        dst[p++] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  };
}
