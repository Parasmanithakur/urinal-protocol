// Renders the pixel urinal from src/art.json into PNG app icons (no dependencies).
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const art = JSON.parse(readFileSync(new URL('../src/art.json', import.meta.url)));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) {
    c = (crc ^ b) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function icon(size) {
  const bg = hex('#1d2b35');
  const px = Buffer.alloc(size * size * 3);
  for (let i = 0; i < size * size; i++) bg.forEach((v, j) => (px[i * 3 + j] = v));
  const grid = art.urinal;
  const gw = 16, gh = grid.length;
  const s = Math.floor((size * 0.6) / gh); // leave a safe zone for maskable icons
  const ox = Math.floor((size - gw * s) / 2), oy = Math.floor((size - gh * s) / 2);
  grid.forEach((row, y) => [...row].forEach((c, x) => {
    const col = art.palette[c]; if (!col) return;
    const rgb = hex(col);
    for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) {
      const i = ((oy + y * s + dy) * size + (ox + x * s + dx)) * 3;
      rgb.forEach((v, j) => (px[i + j] = v));
    }
  }));
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) px.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

for (const size of [192, 512]) writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), icon(size));
console.log('icons written');
