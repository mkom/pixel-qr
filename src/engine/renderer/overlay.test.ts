import { describe, expect, it } from 'vitest'
import { encode } from '../qr/encode'
import { validateCanvasMulti } from '../validation/decode'
import { getLuminance } from './palette'
import { generateQr } from './generate'
import {
  OVERLAY_MODES,
  OVERLAY_STYLES,
  createPixelArt,
  renderImageFirst,
  type OverlayMode,
  type PixelArtImage,
} from './overlay'

function parseColor(value: string): [number, number, number] {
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
  const nums = value.match(/\d+/g)?.map(Number) ?? []
  return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0]
}

class MockContext {
  imageSmoothingEnabled = false
  imageSmoothingQuality = 'low'
  fillStyle = '#000000'
  readonly canvas: MockCanvas
  constructor(canvas: MockCanvas) { this.canvas = canvas }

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

  getImageData(): { data: Uint8ClampedArray; width: number; height: number } {
    return { data: this.canvas.pixels, width: this.canvas.width, height: this.canvas.height }
  }

  drawImage(
    source: MockCanvas,
    a: number, b: number, c?: number, d?: number,
    e?: number, f?: number, g?: number, h?: number,
  ): void {
    const sw = source.width, sh = source.height
    const nine = g !== undefined && h !== undefined && c !== undefined && d !== undefined && e !== undefined && f !== undefined
    const sx0 = nine ? a : 0, sy0 = nine ? b : 0
    const swSrc = nine ? c : sw, shSrc = nine ? d : sh
    const dx = nine ? e : a, dy = nine ? f : b
    const tw = nine ? g : (c ?? sw), th = nine ? h : (d ?? sh)
    for (let y = 0; y < th; y++) {
      for (let x = 0; x < tw; x++) {
        const sx = Math.min(sw - 1, Math.floor(sx0 + (x / tw) * swSrc))
        const sy = Math.min(sh - 1, Math.floor(sy0 + (y / th) * shSrc))
        const from = (sy * sw + sx) * 4
        const to = ((Math.floor(dy) + y) * this.canvas.width + (Math.floor(dx) + x)) * 4
        this.canvas.pixels[to] = source.pixels[from] ?? 0
        this.canvas.pixels[to + 1] = source.pixels[from + 1] ?? 0
        this.canvas.pixels[to + 2] = source.pixels[from + 2] ?? 0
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
    this._width = width; this._height = height
    this.pixels = new Uint8ClampedArray(width * height * 4)
    this.ctx = new MockContext(this)
  }
  get width(): number { return this._width }
  set width(value: number) { this._width = value; this.pixels = new Uint8ClampedArray(value * this._height * 4) }
  get height(): number { return this._height }
  set height(value: number) { this._height = value; this.pixels = new Uint8ClampedArray(this._width * value * 4) }
  getContext(): MockContext { return this.ctx }
}

;(globalThis as unknown as { document: unknown }).document = {
  createElement(tag: string) {
    if (tag !== 'canvas') throw new Error(`Unsupported mock element ${tag}`)
    return new MockCanvas(1, 1)
  },
}

function makeSource(size = 256): MockCanvas {
  const canvas = new MockCanvas(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4
      const cx = x / size
      const cy = y / size
      const face = Math.hypot((cx - 0.5) / 0.3, (cy - 0.5) / 0.38) < 1
      canvas.pixels[p] = face ? 220 : 60 + cx * 120
      canvas.pixels[p + 1] = face ? 170 : 90 + cy * 90
      canvas.pixels[p + 2] = face ? 140 : 160 - cx * 60
      canvas.pixels[p + 3] = 255
    }
  }
  return canvas
}

describe('image-first overlay', () => {
  const payload = 'https://pixelqr.studio'
  const enc = encode(payload, { ecLevel: 'H' })
  if (!enc.ok) throw new Error('setup encode failed')
  const matrix = enc.value.matrix
  const source = makeSource()
  const art = createPixelArt(
    source as unknown as CanvasImageSource,
    source.width,
    source.height,
    96,
    { zoom: 1, offsetX: 0, offsetY: 0 },
    { brightness: 0, contrast: 0, saturation: 0 },
    { fit: 'contain' },
  )

  it('preserves the image tonal range instead of forcing a high-key band', () => {
    let min = 255, max = 0
    for (let i = 0; i < art.data.length; i += 4) {
      const lum = getLuminance(art.data[i]!, art.data[i + 1]!, art.data[i + 2]!)
      min = Math.min(min, lum); max = Math.max(max, lum)
    }
    expect(min).toBeLessThan(100)
    expect(max).toBeGreaterThan(170)
    expect(max - min).toBeGreaterThan(80)
  })

  it.each(OVERLAY_MODES)('mode %s decodes with the exact payload', (name: OverlayMode) => {
    const rendered = renderImageFirst(matrix, art, OVERLAY_STYLES[name], 8, 4)
    const canvas = new MockCanvas(rendered.width, rendered.height)
    canvas.getContext().drawImage(rendered.canvas as unknown as MockCanvas, 0, 0)
    const validation = validateCanvasMulti(
      canvas as unknown as HTMLCanvasElement,
      payload,
      [rendered.width, Math.round(rendered.width * 0.8)],
    )
    expect(validation.status, `${name}: ${validation.errorMessage ?? ''}`).toBe('valid')
    expect(validation.matchesPayload).toBe(true)
  })

  it('renders finder modules with fixed high-contrast anchors and light separators', () => {
    const rendered = renderImageFirst(matrix, art, OVERLAY_STYLES.balanced, 8, 4)
    const canvas = rendered.canvas as unknown as MockCanvas
    const at = (r: number, c: number): number => {
      const p = (((4 + r) * 8 + 4) * rendered.width + ((4 + c) * 8 + 4)) * 4
      return getLuminance(canvas.pixels[p]!, canvas.pixels[p + 1]!, canvas.pixels[p + 2]!)
    }
    expect(at(0, 0)).toBeLessThan(60)
    expect(at(0, 7)).toBeGreaterThan(200)
  })

  it('uses dark pins for dark modules and light pins only where the image is dark', () => {
    const rendered = renderImageFirst(matrix, art, OVERLAY_STYLES.subtle, 10, 4)
    const canvas = rendered.canvas as unknown as MockCanvas
    const atPixel = (x: number, y: number): number => {
      const p = (y * rendered.width + x) * 4
      return getLuminance(canvas.pixels[p]!, canvas.pixels[p + 1]!, canvas.pixels[p + 2]!)
    }
    let darkPins = 0, lightPins = 0
    for (let r = 0; r < matrix.size; r++) {
      for (let c = 0; c < matrix.size; c++) {
        if (matrix.isFunctional(r, c)) continue
        const x = (4 + c) * 10 + 5
        const y = (4 + r) * 10 + 5
        const lum = atPixel(x, y)
        if (matrix.isDark(r, c)) {
          if (lum < 30) darkPins++
        } else if (lum > 200) {
          lightPins++
        }
      }
    }
    expect(darkPins).toBeGreaterThan(0)
    expect(lightPins).toBeGreaterThan(0)
  })

  it('generateQr accepts an overlay style and rejects a wrong payload', () => {
    const accepted = generateQr({ matrix, payload, mode: 'overlay', pixelArt: art, scale: 6 })
    expect(accepted.validation.status).toBe('valid')
    expect(accepted.overlayStyle).toBeDefined()
    expect(accepted.fallbackUsed).toBe(false)

    const rejected = generateQr({
      matrix,
      payload: 'https://wrong.example',
      mode: 'overlay',
      pixelArt: art,
      scale: 6,
    })
    expect(rejected.validation.status).toBe('failed')
    expect(rejected.validation.matchesPayload).toBe(false)
  })

  it('exposes helpers needed for pixel-art construction', () => {
    const typed: PixelArtImage = art
    expect(typed.size).toBe(96)
    expect(OVERLAY_STYLES['high-contrast'].markScale).toBeGreaterThan(OVERLAY_STYLES.subtle.markScale)
  })
})
