// Generates dark PNG app icons with a dumbbell mark. Run: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const BG = [11, 11, 15]
const FG = [124, 92, 255]

function crc32(buf) {
  let c, crc = ~0
  for (let i = 0; i < buf.length; i++) {
    c = (crc ^ buf[i]) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return ~crc >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

// Coverage of a rounded rect (unit coords), with 4x4 supersampling for smooth edges.
function inRR(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false
  const cx = Math.min(Math.max(x, x0 + r), x1 - r)
  const cy = Math.min(Math.max(y, y0 + r), y1 - r)
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}
// Dumbbell in a 1x1 box: bar + two plates on each side.
const parts = [
  [0.2, 0.46, 0.8, 0.54, 0.04], // bar
  [0.13, 0.32, 0.22, 0.68, 0.04], // inner plates
  [0.78, 0.32, 0.87, 0.68, 0.04],
  [0.05, 0.4, 0.13, 0.6, 0.03], // outer plates
  [0.87, 0.4, 0.95, 0.6, 0.03],
]
const hit = (x, y) => parts.some(([a, b, c, d, r]) => inRR(x, y, a, b, c, d, r))

function png(size, scale) {
  const S = 4
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      let n = 0
      for (let sy = 0; sy < S; sy++)
        for (let sx = 0; sx < S; sx++) {
          const u = ((x + (sx + 0.5) / S) / size - 0.5) / scale + 0.5
          const v = ((y + (sy + 0.5) / S) / size - 0.5) / scale + 0.5
          if (hit(u, v)) n++
        }
      const t = n / (S * S)
      const o = y * (size * 3 + 1) + 1 + x * 3
      for (let c = 0; c < 3; c++) raw[o + c] = Math.round(BG[c] + (FG[c] - BG[c]) * t)
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}

// Full-bleed square (iOS rounds corners itself). scale<1 keeps the mark inside the maskable safe zone.
writeFileSync('public/apple-touch-icon.png', png(180, 0.8))
writeFileSync('public/icon-192.png', png(192, 0.7))
writeFileSync('public/icon-512.png', png(512, 0.7))
console.log('icons written')
