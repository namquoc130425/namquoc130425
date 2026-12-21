import sharp from 'sharp'
import { fileURLToPath } from 'node:url'

export async function portrait({ zoom, centerX, centerY, backgroundTolerance }) {
  const file = fileURLToPath(new URL('./avatar.jpg', import.meta.url))
  const { width, height } = (await sharp(file).metadata()).autoOrient
  const side = Math.round(Math.min(width, height) / Math.max(1, zoom))
  const offset = (n, c) => Math.max(0, Math.min(n - side, Math.round(n * c - side / 2)))
  const raw = await sharp(file).autoOrient()
    .extract({ left: offset(width, centerX), top: offset(height, centerY), width: side, height: side })
    .resize(40, 40).removeAlpha().toColourspace('srgb').raw().toBuffer()
  const pixels = Array.from({ length: 1600 }, (_, i) => [...raw.subarray(i * 3, i * 3 + 3)])
  // Remove only background connected to either side, allowing for uneven lighting.
  const empty = new Set()
  for (let y = 0; y < 40; y++) {
    for (const step of [1, -1]) {
      const start = y * 40 + (step === 1 ? 0 : 39)
      const ref = pixels[start]
      for (let j = 0; j < 40; j++) {
        const i = start + j * step
        if (pixels[i].some((v, k) => Math.abs(v - ref[k]) > backgroundTolerance)) break
        empty.add(i)
      }
    }
  }
  return pixels.map(([r, g, b], i) => {
    if (empty.has(i)) return -1
    const luma = 0.26 * r + 0.64 * g + 0.10 * b
    return [40, 74, 106, 137, 163, 192].filter(n => luma > n).length
  })
}

// Five columns per glyph. Each integer is one row of five bits.
const font = {
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[31,4,4,4,4,4,31],
  J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31], ' ':[0,0,0,0,0,0,0],
  0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30], 4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8], 8:[14,17,17,14,17,17,14],
  9:[14,17,17,15,1,1,14]
}

export function pixelName(name) {
  const letters = name.trim().normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replaceAll('Đ','D')
  if (!/^[A-Z0-9 ]{1,8}$/.test(letters)) throw new Error('Use 1–8 letters or digits in name')
  return Array.from({ length: letters.length * 6 - 1 }, (_, x) =>
    font[letters[Math.floor(x / 6)]].map(row => x % 6 !== 5 && !!(row & 16 >> (x % 6))))
}
