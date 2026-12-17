// Erzeugt die Lernfuchs-Icons als PNG – ohne Abhängigkeiten (nur Node zlib).
// Aufruf: node make-icons.cjs <zielordner>
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })());
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function roundedRectStroke(x, y, x0, y0, x1, y1, r, w) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const hx = (x1 - x0) / 2 - r, hy = (y1 - y0) / 2 - r;
  const dx = Math.max(Math.abs(x - cx) - hx, 0);
  const dy = Math.max(Math.abs(y - cy) - hy, 0);
  const d = Math.hypot(dx, dy) - r;
  return Math.abs(d) <= w / 2;
}

function inTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const neg = d1 < 0 || d2 < 0 || d3 < 0;
  const pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

function buildShapes(maskable, size) {
  const S = [];
  const add = (test, fill) => S.push({ test, fill: hex(fill) });
  const T = (pts, fill) => add((x, y) => inTriangle(x, y, pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]), fill);
  const C = (cx, cy, r, fill) => add((x, y) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r, fill);
  const E = (cx, cy, rx, ry, fill) => add((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, fill);

  // Hintergrund
  add(() => true, '#ffb86b');
  // Grosse helle Scheibe hinter dem Fuchs
  C(0.5, 0.52, maskable ? 0.36 : 0.4, '#ffe2b0');
  // Deko-Punkte
  C(0.13, 0.15, 0.055, '#ffd86f');
  C(0.87, 0.86, 0.06, '#ffd86f');
  C(0.86, 0.16, 0.035, '#fff7ea');
  C(0.14, 0.84, 0.03, '#fff7ea');
  // Weisser Rand (nicht bei maskable und nicht beim kleinen Icon)
  if (!maskable && size >= 180) {
    add((x, y) => roundedRectStroke(x, y, 0.065, 0.065, 0.935, 0.935, 0.21, 0.035), '#ffffff');
  }

  // Fuchs-Geometrie: um Mitte skalieren für maskable
  const k = maskable ? 0.86 : 1;
  const fx = x => 0.5 + (x - 0.5) * k;
  const fy = y => 0.52 + (y - 0.52) * k;
  const F = (pts, fill) => T([fx(pts[0]), fy(pts[1]), fx(pts[2]), fy(pts[3]), fx(pts[4]), fy(pts[5])], fill);
  const FC = (x, y, r, fill) => C(fx(x), fy(y), r * k, fill);
  const FE = (x, y, rx, ry, fill) => E(fx(x), fy(y), rx * k, ry * k, fill);

  // Ohren (aussen dunkler, innen hell)
  F([0.235, 0.4, 0.205, 0.115, 0.47, 0.29], '#e8792b');
  F([0.765, 0.4, 0.795, 0.115, 0.53, 0.29], '#e8792b');
  F([0.265, 0.36, 0.25, 0.18, 0.425, 0.30], '#ffd7b8');
  F([0.735, 0.36, 0.75, 0.18, 0.575, 0.30], '#ffd7b8');

  // Kopf (breite Backen + runde Mitte)
  FC(0.5, 0.565, 0.235, '#ff9c45');
  FC(0.375, 0.60, 0.115, '#ff9c45');
  FC(0.625, 0.60, 0.115, '#ff9c45');

  // Weisse Wangen / Schnauze
  FC(0.415, 0.655, 0.115, '#fff7ef');
  FC(0.585, 0.655, 0.115, '#fff7ef');
  FE(0.5, 0.68, 0.16, 0.095, '#fff7ef');
  // Kinn
  FE(0.5, 0.74, 0.085, 0.05, '#fff7ef');

  // Wangen-Rouge
  FC(0.335, 0.645, 0.038, '#ffb38a');
  FC(0.665, 0.645, 0.038, '#ffb38a');

  // Augen mit Glanzpunkt
  FC(0.415, 0.545, 0.036, '#3a2a1f');
  FC(0.585, 0.545, 0.036, '#3a2a1f');
  FC(0.405, 0.533, 0.012, '#ffffff');
  FC(0.575, 0.533, 0.012, '#ffffff');

  // Nase
  FE(0.5, 0.63, 0.032, 0.024, '#3a2a1f');
  // Mund (kleine Linie)
  const mouth = (x, y) => Math.abs(Math.hypot(fx(0.5) - x, fy(0.665) - y) - 0.036 * k) <= 0.008 * k && y > fy(0.665) + 0.006 * k && x >= fx(0.464) && x <= fx(0.536) && Math.abs(x - fx(0.5)) >= 0.004 * k;
  add(mouth, '#3a2a1f');
  return S;
}

function renderIcon(size, maskable) {
  const shapes = buildShapes(maskable, size);
  const rgba = Buffer.alloc(size * size * 4);
  const SS = size >= 180 ? 3 : 4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (x + (sx + 0.5) / SS) / size;
          const v = (y + (sy + 0.5) / SS) / size;
          let col = shapes[0].fill;
          for (let i = 0; i < shapes.length; i++) {
            if (shapes[i].test(u, v)) col = shapes[i].fill;
          }
          r += col[0]; g += col[1]; b += col[2];
        }
      }
      const n = SS * SS;
      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(r / n);
      rgba[idx + 1] = Math.round(g / n);
      rgba[idx + 2] = Math.round(b / n);
      rgba[idx + 3] = 255;
    }
  }
  return encodePng(size, size, rgba);
}

const outDir = process.argv[2] || path.join(__dirname, '..', 'kinderapp-v2', 'icons');
fs.mkdirSync(outDir, { recursive: true });
const specs = [
  ['icon-32.png', 32, false],
  ['apple-touch-icon.png', 180, false],
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true]
];
for (const [name, size, maskable] of specs) {
  const png = renderIcon(size, maskable);
  fs.writeFileSync(path.join(outDir, name), png);
  console.log(name, size + 'x' + size, png.length + ' Bytes');
}
