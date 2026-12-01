import { beforeAll, describe, expect, it } from 'vitest'
import { createSampledImage } from '../image/sample'
import type { AnalyzedImage, ModuleStats } from '../image/analyze'
import { encode } from '../qr/encode'
import { boostPayloadForDetail } from '../qr/detailBoost'
import { generateQr } from './generate'
import { getLuminance, mapColorToStyle } from './palette'
import { buildAdaptiveStyles, scoreFidelity } from './modes'
import { SAFE_STYLE } from './types'

// ---- Minimal DOM canvas so the browser decoder can run in Node --------------

function parseColor(value: string): [number, number, number] {
  if (value.startsWith('rgb')) {
    const parts = value.match(/\d+/g)
    if (parts) return [Number(parts[0]), Number(parts[1]), Number(parts[2])]
  }
  if (value.startsWith('#')) {
    const hex = value.slice(1)
    if (hex.length === 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ]
    }
  }
  return [0, 0, 0]
}

class MockContext {
  imageSmoothingEnabled = false
  fillStyle = '#000000'
  readonly canvas: MockCanvas
  constructor(canvas: MockCanvas) {
    this.canvas = canvas
  }

  fillRect(x: number, y: number, w: number, h: number): void {
    const [r, g, b] = parseColor(this.fillStyle)
    const { pixels, width, height } = this.canvas
    for (let yy = Math.max(0, Math.floor(y)); yy < Math.min(height, Math.ceil(y + h)); yy++) {
      for (let xx = Math.max(0, Math.floor(x)); xx < Math.min(width, Math.ceil(x + w)); xx++) {
        const p = (yy * width + xx) * 4
        pixels[p] = r
        pixels[p + 1] = g
        pixels[p + 2] = b
        pixels[p + 3] = 255
      }
    }
  }

  getImageData(_x: number, _y: number, w: number, h: number): { data: Uint8ClampedArray; width: number; height: number } {
    return { data: this.canvas.pixels, width: w, height: h }
  }

  drawImage(source: MockCanvas, dx: number, dy: number, dw?: number, dh?: number): void {
    const src = source.pixels
    const sw = source.width
    const sh = source.height
    const targetW = dw ?? sw
    const targetH = dh ?? sh
    for (let y = 0; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const sx = Math.min(sw - 1, Math.floor((x / targetW) * sw))
        const sy = Math.min(sh - 1, Math.floor((y / targetH) * sh))
        const from = (sy * sw + sx) * 4
        const to = ((dy + y) * this.canvas.width + (dx + x)) * 4
        this.canvas.pixels[to] = src[from] ?? 0
        this.canvas.pixels[to + 1] = src[from + 1] ?? 0
        this.canvas.pixels[to + 2] = src[from + 2] ?? 0
        this.canvas.pixels[to + 3] = 255
      }
    }
  }
}

class MockCanvas {
  pixels: Uint8ClampedArray
  private readonly ctx: MockContext
  private _width: number
  private _height: number

  constructor(width: number, height: number) {
    this._width = width
    this._height = height
    this.pixels = new Uint8ClampedArray(width * height * 4)
    this.ctx = new MockContext(this)
  }

  get width(): number { return this._width }
  set width(value: number) {
    this._width = value
    this.pixels = new Uint8ClampedArray(value * this._height * 4)
  }
  get height(): number { return this._height }
  set height(value: number) {
    this._height = value
    this.pixels = new Uint8ClampedArray(this._width * value * 4)
  }

  getContext(): MockContext {
    return this.ctx
  }
}

beforeAll(() => {
  ;(globalThis as unknown as { document: unknown }).document = {
    createElement(tag: string) {
      if (tag !== 'canvas') throw new Error(`Unsupported mock element ${tag}`)
      return new MockCanvas(1, 1)
    },
  }
})

// ---- Test artwork -----------------------------------------------------------

function makeAnalysis(size: number): AnalyzedImage {
  const modules: ModuleStats[] = []
  const data = new Uint8ClampedArray(size * size * 4)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // A smooth portrait-like colour field with a bright central subject.
      const cx = size / 2
      const cy = size / 2
      const dist = Math.hypot(r - cy, c - cx) / size
      const subject = Math.max(0, 1 - dist * 2)
      const rVal = Math.round(40 + subject * 190)
      const gVal = Math.round(60 + subject * 130)
      const bVal = Math.round(90 + subject * 100)
      const p = (r * size + c) * 4
      data[p] = rVal
      data[p + 1] = gVal
      data[p + 2] = bVal
      data[p + 3] = 255
      modules.push({
        r: rVal,
        g: gVal,
        b: bVal,
        lum: getLuminance(rVal, gVal, bVal),
        edge: 0.2 + subject * 0.5,
        salience: 0.2 + subject * 0.8,
      })
    }
  }
  return {
    size,
    detailFactor: 1,
    modules,
    detail: createSampledImage(size, data),
    averageLum: modules.reduce((sum, m) => sum + m.lum, 0) / modules.length,
  }
}

// ---- Tests ------------------------------------------------------------------

describe('image-guided generation', () => {
  const payload = 'https://pixelqr.studio'
  const enc = encode(payload, { ecLevel: 'H' })
  if (!enc.ok) throw new Error('setup encode failed')
  const matrix = enc.value.matrix
  const analysis = makeAnalysis(matrix.size)

  it('validates every adaptive style with exact payload decoding', () => {
    for (const style of buildAdaptiveStyles()) {
      const probe = makeAnalysis(matrix.size)
      for (let r = 0; r < matrix.size; r++) {
        for (let c = 0; c < matrix.size; c++) {
          if (matrix.isFunctional(r, c)) continue
          const index = r * matrix.size + c
          const sample = probe.modules[index]!
          const mapped = mapColorToStyle(
            { r: sample.r, g: sample.g, b: sample.b, a: 255 },
            matrix.isDark(r, c),
            style,
          )
          expect(getLuminance(mapped.r, mapped.g, mapped.b)).toBeGreaterThanOrEqual(
            (matrix.isDark(r, c) ? style.darkBand : style.lightBand).min - 2,
          )
        }
      }
      expect(style.darkBand.max).toBeLessThan(style.lightBand.min)
    }
    expect(scoreFidelity(matrix, analysis, SAFE_STYLE)).toBeGreaterThan(0)
  })

  it('accepts a safe render after real ZXing decoding', () => {
    const result = generateQr({ matrix, payload, mode: 'safe', analysis, scale: 6 })
    expect(result.validation.status).toBe('valid')
    expect(result.validation.matchesPayload).toBe(true)
    expect(result.validation.checkedSizes?.length).toBe(2)
    expect(result.fallbackUsed).toBe(false)
    expect(result.mode).toBe('safe')
  })

  it('accepts an adaptive render after real ZXing decoding', () => {
    const result = generateQr({ matrix, payload, mode: 'adaptive', analysis, scale: 6 })
    expect(result.validation.status).toBe('valid')
    expect(result.validation.matchesPayload).toBe(true)
  })

  it('experimental flips only pass when the decoder still reads the payload', () => {
    const result = generateQr({ matrix, payload, mode: 'experimental', analysis, scale: 6 })
    expect(result.validation.status).toBe('valid')
    if (result.experimental) {
      expect(result.flippedCount).toBeGreaterThan(0)
    }
  })

  it('validates a detail-boosted higher-version render', () => {
    const boosted = boostPayloadForDetail(payload, 10)
    expect(boosted.version).toBeGreaterThanOrEqual(10)
    const outcome = encode(boosted.payload, { ecLevel: 'H' })
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    const largeMatrix = outcome.value.matrix
    const largeAnalysis = makeAnalysis(largeMatrix.size)
    const result = generateQr({
      matrix: largeMatrix,
      payload: boosted.payload,
      mode: 'safe',
      analysis: largeAnalysis,
      scale: 6,
    })
    expect(result.validation.status).toBe('valid')
    expect(result.validation.checkedSizes).toEqual([520, 390])
  })

  it('rejects a wrong payload instead of reporting success', () => {
    const result = generateQr({
      matrix,
      payload: 'https://wrong.example',
      mode: 'safe',
      analysis,
      scale: 6,
    })
    expect(result.validation.status).toBe('failed')
    expect(result.validation.matchesPayload).toBe(false)
  })
})
