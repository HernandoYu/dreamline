import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = join(root, 'icon.png');
const themeBg = { r: 16, g: 28, b: 52 };

const { data, info } = await sharp(srcPath)
  .raw()
  .ensureAlpha()
  .toBuffer({ resolveWithObject: true });

const { width, height, channels } = info;
const at = (x, y) => {
  const i = (y * width + x) * channels;
  return [data[i], data[i + 1], data[i + 2]];
};

const isBackdrop = (r, g, b) => {
  const avg = (r + g + b) / 3;
  return avg > 175 && Math.abs(r - g) < 18 && Math.abs(g - b) < 18;
};

const isIconPixel = (r, g, b) => {
  if (isBackdrop(r, g, b)) return false;
  const dark = r < 55 && g < 75 && b < 110;
  const cream =
    r > 170 &&
    g > 155 &&
    b > 120 &&
    r + g + b < 730 &&
    r >= g - 5 &&
    (r - b > 15 || g - b > 10);
  const gold = r > 130 && g > 95 && b < 130 && r - b > 25 && g - b > 10;
  return dark || cream || gold;
};

let minX = width;
let minY = height;
let maxX = 0;
let maxY = 0;
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const [r, g, b] = at(x, y);
    if (isIconPixel(r, g, b)) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
}

const pad = 6;
minX = Math.max(0, minX - pad);
minY = Math.max(0, minY - pad);
maxX = Math.min(width - 1, maxX + pad);
maxY = Math.min(height - 1, maxY + pad);

const cropW = maxX - minX + 1;
const cropH = maxY - minY + 1;
const side = Math.max(cropW, cropH);
let left = minX - Math.floor((side - cropW) / 2);
let top = minY - Math.floor((side - cropH) / 2);
left = Math.max(0, Math.min(left, width - side));
top = Math.max(0, Math.min(top, height - side));

console.log('square crop', { left, top, side, plate: { minX, minY, maxX, maxY } });

const buf = await sharp(srcPath)
  .extract({ left, top, width: side, height: side })
  .resize(1024, 1024)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const out = Buffer.from(buf.data);
const w = buf.info.width;
const h = buf.info.height;
const c = buf.info.channels;

const idx = (x, y) => (y * w + x) * c;
const get = (x, y) => {
  const i = idx(x, y);
  return [out[i], out[i + 1], out[i + 2], out[i + 3]];
};

/** Outside the rounded plate: light studio bg or soft drop shadow. */
const isOutside = (r, g, b) => {
  const avg = (r + g + b) / 3;
  const grayish = Math.abs(r - g) < 22 && Math.abs(g - b) < 22;
  if (!grayish) return false;
  // white/light backdrop
  if (avg > 170) return true;
  // soft shadow under/around the floating rounded card
  if (avg > 85) return true;
  return false;
};

// Flood-fill transparency from four corners (preserves rounded silhouette)
const visited = new Uint8Array(w * h);
const stack = [
  [0, 0],
  [w - 1, 0],
  [0, h - 1],
  [w - 1, h - 1],
];
let cleared = 0;
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= w || y >= h) continue;
  const p = y * w + x;
  if (visited[p]) continue;
  visited[p] = 1;
  const [r, g, b] = get(x, y);
  if (!isOutside(r, g, b)) continue;
  const i = idx(x, y);
  out[i] = 0;
  out[i + 1] = 0;
  out[i + 2] = 0;
  out[i + 3] = 0;
  cleared++;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
console.log('cleared outside px', cleared);

// Soften anti-aliased rim: leftover mid-gray ring near transparent → fade
for (let y = 1; y < h - 1; y++) {
  for (let x = 1; x < w - 1; x++) {
    const i = idx(x, y);
    if (out[i + 3] === 0) continue;
    const r = out[i];
    const g = out[i + 1];
    const b = out[i + 2];
    const avg = (r + g + b) / 3;
    const grayish = Math.abs(r - g) < 20 && Math.abs(g - b) < 20;
    if (!grayish || avg < 70 || avg > 160) continue;
    // only if a neighbor is already transparent (edge of plate)
    let nearClear = false;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (out[idx(x + dx, y + dy) + 3] === 0) {
        nearClear = true;
        break;
      }
    }
    if (!nearClear) continue;
    const t = Math.min(1, Math.max(0, (avg - 70) / 90));
    out[i] = themeBg.r;
    out[i + 1] = themeBg.g;
    out[i + 2] = themeBg.b;
    out[i + 3] = Math.round(255 * (1 - t));
  }
}

// Scrub watermark on opaque plate
for (let y = Math.floor(h * 0.86); y < h; y++) {
  for (let x = Math.floor(w * 0.55); x < w; x++) {
    const i = idx(x, y);
    if (out[i + 3] < 200) continue;
    const r = out[i];
    const g = out[i + 1];
    const b = out[i + 2];
    const avg = (r + g + b) / 3;
    const grayish = Math.abs(r - g) < 22 && Math.abs(g - b) < 22;
    if (grayish && avg > 70 && avg < 200) {
      out[i] = themeBg.r;
      out[i + 1] = themeBg.g;
      out[i + 2] = themeBg.b;
      out[i + 3] = 255;
    }
  }
}

const master = await sharp(out, { raw: { width: w, height: h, channels: c } })
  .png()
  .toBuffer();

for (const size of [192, 512]) {
  writeFileSync(
    join(root, 'public', `pwa-${size}.png`),
    await sharp(master).resize(size, size).png().toBuffer(),
  );
  console.log(`wrote pwa-${size}.png`);
}

writeFileSync(
  join(root, 'public', 'favicon.png'),
  await sharp(master).resize(128, 128).png().toBuffer(),
);

const check = await sharp(join(root, 'public', 'pwa-512.png'))
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const a = (x, y) => check.data[(y * check.info.width + x) * check.info.channels + 3];
console.log('alpha tl/tr/bl/br', a(2, 2), a(509, 2), a(2, 509), a(509, 509));
console.log('alpha center', a(256, 256));
console.log('done — rounded corners preserved via transparency');
