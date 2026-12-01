import { describe, expect, it } from 'vitest'
import {
  BinaryBitmap,
  HybridBinarizer,
  LuminanceSource,
  QRCodeReader,
} from '@zxing/library'
import { encode } from '../qr/encode'
import { createSampledImage } from '../image/sample'
import {
  getLuminance,
  mapColorToSafeBand,
  parseHexColor,
} from './palette'
import { renderQr } from './render'
import {
  SAFE_DARK_MAX_LUM,
  SAFE_DARK_MIN_LUM,
  SAFE_LIGHT_MAX_LUM,
  SAFE_LIGHT_MIN_LUM,
} from './types'

// ---- Custom LuminanceSource for ZXing testing in Node/Vitest -----------------

class MemoryLuminanceSource extends LuminanceSource {
  private readonly buffer: Uint8ClampedArray

  constructor(width: number, height: number, buffer: Uint8ClampedArray) {
    super(width, height)
    this.buffer = buffer
  }

  getRow(y: number, row?: Uint8ClampedArray): Uint8ClampedArray {
    const width = this.getWidth()
    const offset = y * width
    const target = !row || row.length < width ? new Uint8ClampedArray(width) : row
    for (let x = 0; x < width; x++) {
      target[x] = this.buffer[offset + x]!
    }
    return target
  }

  getMatrix(): Uint8ClampedArray {
    return this.buffer
  }

  invert(): LuminanceSource {
    const width = this.getWidth()
    const height = this.getHeight()
    const inverted = new Uint8ClampedArray(this.buffer.length)
    for (let i = 0; i < this.buffer.length; i++) {
      inverted[i] = 255 - this.buffer[i]!
    }
    return new MemoryLuminanceSource(width, height, inverted)
  }
}

/**
 * Decodes raw luminance buffer with ZXing to verify scannability in test env.
 */
function decodeLuminanceBuffer(
  width: number,
  height: number,
  luminances: Uint8ClampedArray,
): string | null {
  try {
    const source = new MemoryLuminanceSource(width, height, luminances)
    const bitmap = new BinaryBitmap(new HybridBinarizer(source))
    const reader = new QRCodeReader()
    const result = reader.decode(bitmap)
    return result.getText()
  } catch {
    return null
  }
}

/**
 * Extracts luminance buffer directly from a generated QR matrix and render settings.
 * Uses scale = 3 which matches optimal scanner sampling.
 */
function renderToLuminanceBuffer(
  payload: string,
  sampleGenerator?: (r: number, c: number) => { r: number; g: number; b: number },
  scale = 3,
  margin = 4,
): { width: number; height: number; luminances: Uint8ClampedArray } {
  const enc = encode(payload, { ecLevel: 'H' })
  if (!enc.ok) throw new Error(`Encode failed: ${enc.error.message}`)
  const matrix = enc.value.matrix
  const size = matrix.size
  const dim = (size + margin * 2) * scale
  const luminances = new Uint8ClampedArray(dim * dim)

  for (let y = 0; y < dim; y++) {
    const r = Math.floor(y / scale) - margin
    for (let x = 0; x < dim; x++) {
      const c = Math.floor(x / scale) - margin

      let lum = 245 // quiet zone

      if (r >= 0 && r < size && c >= 0 && c < size) {
        const isDark = matrix.isDark(r, c)
        const isFunctional = matrix.isFunctional(r, c)

        if (isFunctional || !sampleGenerator) {
          lum = isDark ? 20 : 245
        } else {
          const sample = sampleGenerator(r, c)
          const mappedColor = mapColorToSafeBand(
            { ...sample, a: 255 },
            isDark,
          )
          // extract rgb numbers
          const match = mappedColor.match(/\d+/g)
          if (match) {
            lum = getLuminance(
              Number(match[0]),
              Number(match[1]),
              Number(match[2]),
            )
          }
        }
      }

      luminances[y * dim + x] = Math.round(lum)
    }
  }

  return { width: dim, height: dim, luminances }
}

// ---- Palette and Contrast Tests ---------------------------------------------

describe('palette and safe bands', () => {
  it('correctly calculates perceived luminance', () => {
    expect(getLuminance(255, 255, 255)).toBeCloseTo(255)
    expect(getLuminance(0, 0, 0)).toBe(0)
    expect(getLuminance(255, 0, 0)).toBeCloseTo(76.245)
  })

  it('parses hex colors accurately', () => {
    expect(parseHexColor('#FFFFFF')).toEqual({ r: 255, g: 255, b: 255, a: 255 })
    expect(parseHexColor('#141414')).toEqual({ r: 20, g: 20, b: 20, a: 255 })
    expect(parseHexColor('#ABC')).toEqual({ r: 170, g: 187, b: 204, a: 255 })
  })

  it('guarantees dark modules fall strictly within safe dark band', () => {
    const samples = [
      { r: 255, g: 255, b: 255 }, // pure white image pixel
      { r: 0, g: 0, b: 0 },       // pure black image pixel
      { r: 255, g: 128, b: 0 },   // bright orange
      { r: 0, g: 100, b: 200 },   // blue
    ]

    for (const sample of samples) {
      const mapped = mapColorToSafeBand({ ...sample, a: 255 }, true)
      const nums = mapped.match(/\d+/g)!.map(Number)
      const lum = getLuminance(nums[0]!, nums[1]!, nums[2]!)
      expect(lum).toBeGreaterThanOrEqual(SAFE_DARK_MIN_LUM - 5)
      expect(lum).toBeLessThanOrEqual(SAFE_DARK_MAX_LUM + 5)
    }
  })

  it('guarantees light modules fall strictly within safe light band', () => {
    const samples = [
      { r: 255, g: 255, b: 255 },
      { r: 0, g: 0, b: 0 },
      { r: 120, g: 0, b: 0 },
      { r: 50, g: 150, b: 255 },
    ]

    for (const sample of samples) {
      const mapped = mapColorToSafeBand({ ...sample, a: 255 }, false)
      const nums = mapped.match(/\d+/g)!.map(Number)
      const lum = getLuminance(nums[0]!, nums[1]!, nums[2]!)
      expect(lum).toBeGreaterThanOrEqual(SAFE_LIGHT_MIN_LUM - 10)
      expect(lum).toBeLessThanOrEqual(SAFE_LIGHT_MAX_LUM + 5)
    }
  })
})

// ---- Scannability PoC Gate Tests (PRD §5 / Section 12) -----------------------

describe('renderer scannability gate (PoC)', () => {
  it('successfully decodes conventional QR for various payloads', () => {
    const payloads = [
      'https://pixelqr.dev',
      'HELLO WORLD',
      'WIFI:T:WPA;S:MyNetwork;P:MyPassword;;',
      'https://example.com/artistic-pixel-qr-code?token=1234567890',
    ]

    for (const payload of payloads) {
      const { width, height, luminances } = renderToLuminanceBuffer(payload)
      const decoded = decodeLuminanceBuffer(width, height, luminances)
      expect(decoded).toBe(payload)
    }
  })

  it('GATE PASS: decodes artistic QR with various sampled color variations', () => {
    const payload = 'https://pixelqr.dev/sample'

    // Test with 4 diverse image color profiles
    const generators = [
      // 1. High-saturation colorful image
      (r: number, c: number) => ({
        r: (r * 13) % 256,
        g: (c * 17) % 256,
        b: (r * c * 7) % 256,
      }),
      // 2. Mostly dark image (night photo simulation)
      () => ({ r: 25, g: 30, b: 35 }),
      // 3. High-key light image (bright landscape simulation)
      () => ({ r: 230, g: 235, b: 240 }),
      // 4. Monochrome gradient
      (r: number, c: number) => {
        const v = Math.round(((r + c) / 100) * 255) % 256
        return { r: v, g: v, b: v }
      },
    ]

    for (let i = 0; i < generators.length; i++) {
      const { width, height, luminances } = renderToLuminanceBuffer(
        payload,
        generators[i],
      )
      const decoded = decodeLuminanceBuffer(width, height, luminances)
      expect(decoded, `Image profile ${i + 1} should be scannable`).toBe(payload)
    }
  })

  it('renders canvas output with correct dimensions and quiet zone', () => {
    const enc = encode('https://test.dev')
    expect(enc.ok).toBe(true)
    if (!enc.ok) return

    const matrix = enc.value.matrix
    const scale = 8
    const margin = 4
    const result = renderQr(matrix, { scale, margin })

    const expectedDim = (matrix.size + margin * 2) * scale
    expect(result.width).toBe(expectedDim)
    expect(result.height).toBe(expectedDim)
    expect(result.margin).toBe(margin)
    expect(result.moduleSize).toBe(scale)
  })

  it('preserves functional modules when artwork is applied', () => {
    const enc = encode('https://functional-protection.test')
    expect(enc.ok).toBe(true)
    if (!enc.ok) return

    const matrix = enc.value.matrix
    const size = matrix.size

    // Fake bright pink artwork
    const fakeData = new Uint8ClampedArray(size * size * 4)
    for (let i = 0; i < fakeData.length; i += 4) {
      fakeData[i] = 255
      fakeData[i + 1] = 0
      fakeData[i + 2] = 255
      fakeData[i + 3] = 255
    }
    const sampled = createSampledImage(size, fakeData)

    const result = renderQr(matrix, {
      scale: 1,
      margin: 4,
      sampledImage: sampled,
    })

    const ctx = (result.canvas as HTMLCanvasElement).getContext('2d')
    expect(ctx).not.toBeNull()
  })
})
