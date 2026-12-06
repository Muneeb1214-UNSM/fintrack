// Generates the app icons in public/ (green tile with three white rising bars).
// Run with: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

function icon(size, { rounded, pad }) {
  const G = [5, 150, 105, 255], W = [255, 255, 255, 255], T = [0, 0, 0, 0];
  const r = rounded ? size * 0.22 : 0;
  const inner = size * (1 - 2 * pad), o = size * pad; // safe area for maskable icons
  const bw = inner * 0.16, gap = inner * 0.1, base = o + inner * 0.78;
  const heights = [0.28, 0.44, 0.6];
  const x0 = o + (inner - (3 * bw + 2 * gap)) / 2;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let px = G;
      if (r) {
        const cx = x < r ? r : x > size - 1 - r ? size - 1 - r : x;
        const cy = y < r ? r : y > size - 1 - r ? size - 1 - r : y;
        if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) px = T;
      }
      if (px === G) {
        for (let i = 0; i < 3; i++) {
          const bx = x0 + i * (bw + gap), top = base - inner * heights[i];
          if (x >= bx && x < bx + bw && y >= top && y < base) px = W;
        }
      }
      raw.set(px, y * (size * 4 + 1) + 1 + x * 4);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

writeFileSync('public/icon-192.png', icon(192, { rounded: true, pad: 0.12 }));
writeFileSync('public/icon-512.png', icon(512, { rounded: true, pad: 0.12 }));
writeFileSync('public/icon-maskable-512.png', icon(512, { rounded: false, pad: 0.2 }));
writeFileSync('public/apple-touch-icon.png', icon(180, { rounded: false, pad: 0.15 }));
writeFileSync('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#059669"/><g fill="#fff"><rect x="7.5" y="17" width="4" height="7"/><rect x="14" y="13" width="4" height="11"/><rect x="20.5" y="9" width="4" height="15"/></g></svg>`);
console.log('Icons written to public/');
