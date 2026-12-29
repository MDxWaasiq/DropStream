import { deflateSync } from "node:zlib";
import { mkdir, writeFile } from "node:fs/promises";

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}
function icon(size) {
  const pixels = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size - .5, ny = y / size - .5;
      const diamond = Math.abs(nx) + Math.abs(ny) * 1.7;
      const white = diamond < .27 && (
        Math.abs(diamond - .22) < .027 ||
        (ny > .035 && Math.abs(Math.abs(nx) + (ny - .095) * 1.7 - .22) < .027) ||
        (ny > .13 && Math.abs(Math.abs(nx) + (ny - .17) * 1.7 - .22) < .027)
      );
      const offset = y * (size * 4 + 1) + 1 + x * 4;
      pixels.set(white ? [255, 255, 255, 255] : [88, 85, 214, 255], offset);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4);
  header[8] = 8; header[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", deflateSync(pixels)), chunk("IEND", Buffer.alloc(0))]);
}
await mkdir("public/icons", { recursive: true });
for (const [name, size] of [["icon-192", 192], ["icon-512", 512], ["icon-maskable-512", 512], ["apple-touch-icon", 180]]) {
  await writeFile(`public/icons/${name}.png`, icon(size));
}
