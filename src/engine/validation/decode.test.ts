import { beforeAll, describe, expect, it } from 'vitest'
import { encode } from '../qr/encode'
import { generateQr } from '../renderer/generate'
import { validateCanvasAnySize, validateCanvasMulti } from './decode'

// ---- Minimal DOM canvas so the browser decoder can run in Node --------------
// Mirrors the mock used by renderer/generate.test.ts.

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

  // renderQr (inside generateQr) paints through this same document mock,
  // so fillRect must actually write pixels.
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

  getContext(): MockContext { return this.ctx }
}

beforeAll(() => {
  ;(globalThis as unknown as { document: unknown }).document = {
    createElement(tag: string) {
      if (tag !== 'canvas') throw new Error(`Unsupported mock element ${tag}`)
      return new MockCanvas(1, 1)
    },
  }
})

const PAYLOAD = 'https://pixelqr.studio'

/** Decode-stable sizes: whole-module widths capped at 600 px (engine parity). */
function wholeModuleSizes(matrixSize: number): number[] {
  const total = matrixSize + 4 * 2
  const k = Math.max(4, Math.floor(Math.min(600, 8 * total) / total))
  return [total * k, total * Math.max(4, k - 2)]
}

/** Rendered via the mock document; re-typed for the validator signatures. */
function conventionalCanvas(): HTMLCanvasElement {
  const outcome = encode(PAYLOAD, { ecLevel: 'H' })
  if (!outcome.ok) throw new Error('encoding failed')
  const result = generateQr({
    matrix: outcome.value.matrix,
    payload: PAYLOAD,
    mode: 'conventional',
    scale: 8,
  })
  return result.canvas as unknown as HTMLCanvasElement
}

describe('validateCanvasAnySize', () => {
  it('passes when at least one checked size decodes the exact payload', () => {
    const outcome = encode(PAYLOAD, { ecLevel: 'H' })
    if (!outcome.ok) throw new Error('encoding failed')
    const canvas = conventionalCanvas()
    const result = validateCanvasAnySize(canvas, PAYLOAD, wholeModuleSizes(outcome.value.matrix.size))
    expect(result.status).toBe('valid')
    expect(result.matchesPayload).toBe(true)
  })

  it('engine self-validation passes on the same canvas', () => {
    const outcome = encode(PAYLOAD, { ecLevel: 'H' })
    if (!outcome.ok) throw new Error('encoding failed')
    const generated = generateQr({
      matrix: outcome.value.matrix,
      payload: PAYLOAD,
      mode: 'conventional',
      scale: 8,
    })
    expect(generated.validation.status).toBe('valid')
  })

  it('fails when no size decodes the intended payload', () => {
    const outcome = encode(PAYLOAD, { ecLevel: 'H' })
    if (!outcome.ok) throw new Error('encoding failed')
    const canvas = conventionalCanvas()
    const result = validateCanvasAnySize(canvas, 'https://wrong.example', wholeModuleSizes(outcome.value.matrix.size))
    expect(result.status).toBe('failed')
    expect(result.matchesPayload).toBe(false)
  })

  it('errors on an empty payload', () => {
    const canvas = conventionalCanvas()
    const result = validateCanvasAnySize(canvas, '   ', [300])
    expect(result.status).toBe('error')
  })
})

describe('strict vs lenient contract', () => {
  it('both validators pass when every checked size decodes the payload', () => {
    const outcome = encode(PAYLOAD, { ecLevel: 'H' })
    if (!outcome.ok) throw new Error('encoding failed')
    const sizes = wholeModuleSizes(outcome.value.matrix.size)
    const canvas = conventionalCanvas()
    const lenient = validateCanvasAnySize(canvas, PAYLOAD, sizes)
    const strict = validateCanvasMulti(canvas, PAYLOAD, sizes)
    expect(lenient.status).toBe('valid')
    expect(strict.status).toBe('valid')
  })
})
