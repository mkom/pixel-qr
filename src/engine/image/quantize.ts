import type { RgbaColor, SampledImage } from './types'

export interface QuantizedImage {
  /** Grid edge length. */
  readonly size: number
  /** Palette entries referenced by `indices`. */
  readonly palette: RgbaColor[]
  /** One palette index per pixel, length size * size. */
  readonly indices: Uint8Array
}

interface Box {
  pixels: Array<[number, number, number]>
}

function boxRange(box: Box): number {
  let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0
  for (const [r, g, b] of box.pixels) {
    if (r < rMin) rMin = r; if (r > rMax) rMax = r
    if (g < gMin) gMin = g; if (g > gMax) gMax = g
    if (b < bMin) bMin = b; if (b > bMax) bMax = b
  }
  return Math.max(rMax - rMin, gMax - gMin, bMax - bMin)
}

function dominantChannel(box: Box): 0 | 1 | 2 {
  let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0
  for (const [r, g, b] of box.pixels) {
    if (r < rMin) rMin = r; if (r > rMax) rMax = r
    if (g < gMin) gMin = g; if (g > gMax) gMax = g
    if (b < bMin) bMin = b; if (b > bMax) bMax = b
  }
  const ranges = [rMax - rMin, gMax - gMin, bMax - bMin]
  if (ranges[0]! >= ranges[1]! && ranges[0]! >= ranges[2]!) return 0
  return ranges[1]! >= ranges[2]! ? 1 : 2
}

function averageColor(box: Box): RgbaColor {
  let r = 0, g = 0, b = 0
  for (const p of box.pixels) {
    r += p[0]; g += p[1]; b += p[2]
  }
  const n = Math.max(1, box.pixels.length)
  return {
    r: Math.round(r / n),
    g: Math.round(g / n),
    b: Math.round(b / n),
    a: 255,
  }
}

/**
 * Median-cut color quantization. Runs entirely in memory on the already
 * downsampled image, so it is fast enough for a live browser preview.
 */
export function quantizeMedianCut(sampled: SampledImage, maxColors: number): QuantizedImage {
  const limit = Math.max(2, Math.min(64, Math.round(maxColors)))
  const pixels: Array<[number, number, number]> = []
  for (let i = 0; i < sampled.data.length; i += 4) {
    pixels.push([
      sampled.data[i] ?? 0,
      sampled.data[i + 1] ?? 0,
      sampled.data[i + 2] ?? 0,
    ])
  }

  let boxes: Box[] = [{ pixels }]
  while (boxes.length < limit) {
    // Split the box with the widest color range; break ties by population.
    let bestIndex = -1
    let bestScore = -1
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i]!
      if (box.pixels.length < 2) continue
      const score = boxRange(box) * Math.log2(1 + box.pixels.length)
      if (score > bestScore) {
        bestScore = score
        bestIndex = i
      }
    }
    if (bestIndex < 0) break

    const box = boxes[bestIndex]!
    const channel = dominantChannel(box)
    const sorted = [...box.pixels].sort((a, b) => a[channel]! - b[channel]!)
    const mid = Math.floor(sorted.length / 2)
    const a: Box = { pixels: sorted.slice(0, mid) }
    const b: Box = { pixels: sorted.slice(mid) }
    boxes = [...boxes.slice(0, bestIndex), a, b, ...boxes.slice(bestIndex + 1)]
  }

  const palette = boxes.map(averageColor)
  const indices = new Uint8Array(sampled.size * sampled.size)
  for (let p = 0; p < pixels.length; p++) {
    const [r, g, b] = pixels[p]!
    let best = 0
    let bestDist = Number.POSITIVE_INFINITY
    for (let i = 0; i < palette.length; i++) {
      const color = palette[i]!
      const dr = r - color.r
      const dg = g - color.g
      const db = b - color.b
      const dist = dr * dr + dg * dg + db * db
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    }
    indices[p] = best
  }

  return { size: sampled.size, palette, indices }
}
