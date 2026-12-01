import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");

function crc32(buffer) {
  let crc = ~0;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i];
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, pixels) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    pixels.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function drawIcon(size, inset) {
  const pixels = Buffer.alloc(size * size * 4);
  const background = [51, 51, 51, 255];
  const blade = [236, 234, 245, 255];
  const hilt = [109, 92, 174, 255];
  const pommel = [61, 52, 95, 255];

  function set(x, y, color) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= size || py >= size) {
      return;
    }
    const offset = (py * size + px) * 4;
    const srcAlpha = color[3] / 255;
    const dstAlpha = pixels[offset + 3] / 255;
    const outAlpha = srcAlpha + dstAlpha * (1 - srcAlpha);
    if (outAlpha === 0) {
      return;
    }
    for (let channel = 0; channel < 3; channel++) {
      pixels[offset + channel] = Math.round(
        (color[channel] * srcAlpha +
          pixels[offset + channel] * dstAlpha * (1 - srcAlpha)) /
          outAlpha,
      );
    }
    pixels[offset + 3] = Math.round(outAlpha * 255);
  }

  function fill(color) {
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = color[0];
      pixels[i + 1] = color[1];
      pixels[i + 2] = color[2];
      pixels[i + 3] = color[3];
    }
  }

  function disc(cx, cy, radius, color) {
    const minX = Math.floor(cx - radius);
    const maxX = Math.ceil(cx + radius);
    const minY = Math.floor(cy - radius);
    const maxY = Math.ceil(cy + radius);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) {
          set(x, y, color);
        }
      }
    }
  }

  function stroke(x0, y0, x1, y1, radius, color) {
    const length = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.ceil(length);
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radius, color);
    }
  }

  fill(background);
  const margin = size * inset;
  const span = size - margin * 2;
  const point = (unitX, unitY) => [margin + span * unitX, margin + span * unitY];
  const swords = [
    [point(0.18, 0.12), point(0.82, 0.88)],
    [point(0.82, 0.12), point(0.18, 0.88)],
  ];
  const bladeRadius = size * 0.03;
  for (const [tip, hiltEnd] of swords) {
    const guardT = 0.72;
    const guardX = tip[0] + (hiltEnd[0] - tip[0]) * guardT;
    const guardY = tip[1] + (hiltEnd[1] - tip[1]) * guardT;
    const dx = hiltEnd[0] - tip[0];
    const dy = hiltEnd[1] - tip[1];
    const length = Math.hypot(dx, dy);
    const px = -dy / length;
    const py = dx / length;
    const guard = size * 0.09;
    stroke(tip[0], tip[1], guardX, guardY, bladeRadius, blade);
    stroke(
      guardX - px * guard,
      guardY - py * guard,
      guardX + px * guard,
      guardY + py * guard,
      bladeRadius * 0.85,
      hilt,
    );
    stroke(guardX, guardY, hiltEnd[0], hiltEnd[1], bladeRadius * 0.7, hilt);
    disc(hiltEnd[0], hiltEnd[1], bladeRadius * 1.5, pommel);
  }
  return pixels;
}

mkdirSync(outDir, { recursive: true });

const files = [
  ["icon-192.png", 192, 0.08],
  ["icon-512.png", 512, 0.08],
  ["apple-touch-icon.png", 180, 0.08],
  ["icon-maskable-512.png", 512, 0.22],
];

for (const [name, size, inset] of files) {
  writeFileSync(join(outDir, name), encodePng(size, size, drawIcon(size, inset)));
}
