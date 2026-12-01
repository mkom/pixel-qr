import { beforeAll, describe, expect, it } from 'vitest'
import { encode } from '../qr/encode'
import { generateQr } from './generate'
import { applyFrame } from './frame'

// ---- Minimal DOM canvas with the ops frame rendering needs ------------------

type RGB = [number, number, number]
type RGBA = [number, number, number, number]

function parseColor(value: string): RGB {
  const hex = value.slice(1)
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ]
}

interface Circle {
  x: number
  y: number
  r: number
}

class MockContext {
  imageSmoothingEnabled = false
  fillStyle = '#000000'
  strokeStyle = '#000000'
  lineWidth = 1
  globalCompositeOperation: 'source-over' | 'destination-out' = 'source-over'
  circles: Circle[] = []
  arcCalls = 0
  private readonly canvas: MockCanvas

  constructor(canvas: MockCanvas) {
    this.canvas = canvas
  }

  private write(x: number, y: number, rgb: RGB): void {
    const { pixels, width, height } = this.canvas
    if (x < 0 || y < 0 || x >= width || y >= height) return
    const p = (y * width + x) * 4
    if (this.globalCompositeOperation === 'destination-out') {
      pixels[p + 3] = 0
    } else {
      pixels[p] = rgb[0]
      pixels[p + 1] = rgb[1]
      pixels[p + 2] = rgb[2]
      pixels[p + 3] = 255
    }
  }

  fillRect(x: number, y: number, w: number, h: number): void {
    const rgb = parseColor(this.fillStyle)
    for (let yy = Math.max(0, Math.floor(y)); yy < Math.min(this.canvas.height, Math.ceil(y + h)); yy++) {
      for (let xx = Math.max(0, Math.floor(x)); xx < Math.min(this.canvas.width, Math.ceil(x + w)); xx++) {
        this.write(xx, yy, rgb)
      }
    }
  }

  drawImage(source: MockCanvas, dx: number, dy: number, dw?: number, dh?: number): void {
    const targetW = dw ?? source.width
    const targetH = dh ?? source.height
    for (let y = 0; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const sx = Math.min(source.width - 1, Math.floor((x / targetW) * source.width))
        const sy = Math.min(source.height - 1, Math.floor((y / targetH) * source.height))
        const from = (sy * source.width + sx) * 4
        const p = ((dy + y) * this.canvas.width + (dx + x)) * 4
        for (let channel = 0; channel < 4; channel++) {
          this.canvas.pixels[p + channel] = source.pixels[from + channel] ?? 0
        }
      }
    }
  }

  beginPath(): void {
    this.circles = []
  }

  arc(x: number, y: number, r: number): void {
    this.circles.push({ x, y, r })
    this.arcCalls++
  }

  fill(): void {
    const rgb = parseColor(this.fillStyle)
    for (const circle of this.circles) {
      const minX = Math.max(0, Math.floor(circle.x - circle.r))
      const maxX = Math.min(this.canvas.width - 1, Math.ceil(circle.x + circle.r))
      const minY = Math.max(0, Math.floor(circle.y - circle.r))
      const maxY = Math.min(this.canvas.height - 1, Math.ceil(circle.y + circle.r))
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          if (Math.hypot(x - circle.x, y - circle.y) <= circle.r) this.write(x, y, rgb)
        }
      }
    }
  }

  strokeRect(x: number, y: number, w: number, h: number): void {
    const previousFill = this.fillStyle
    this.fillStyle = this.strokeStyle
    const thickness = Math.max(1, Math.round(this.lineWidth))
    for (let offset = 0; offset < thickness; offset++) {
      this.fillRect(x + offset, y + offset, w - offset * 2, 1)
      this.fillRect(x + offset, y + h - 1 - offset, w - offset * 2, 1)
      this.fillRect(x + offset, y + offset, 1, h - offset * 2)
      this.fillRect(x + w - 1 - offset, y + offset, 1, h - offset * 2)
    }
    this.fillStyle = previousFill
  }

  getImageData(_x: number, _y: number, w: number, h: number): { data: Uint8ClampedArray; width: number; height: number } {
    return { data: this.canvas.pixels, width: w, height: h }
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

function sourceCanvas(): MockCanvas {
  const canvas = new MockCanvas(100, 100)
  const ctx = canvas.getContext()
  ctx.fillStyle = '#123456'
  ctx.fillRect(0, 0, 100, 100)
  return canvas
}

function pixel(canvas: MockCanvas, x: number, y: number): RGBA {
  const p = (y * canvas.width + x) * 4
  return [
    canvas.pixels[p],
    canvas.pixels[p + 1],
    canvas.pixels[p + 2],
    canvas.pixels[p + 3],
  ]
}

describe('paper frames', () => {
  const asCanvas = (canvas: MockCanvas) => canvas as unknown as HTMLCanvasElement

  it('leaves the QR untouched when no frame is requested', () => {
    const source = sourceCanvas()
    const framed = applyFrame(asCanvas(source), 10, 'none')
    expect(framed.width).toBe(100)
    expect(framed.canvas).toBe(source)
  })

  it('bakes a card frame with shadow, paper and border outside the QR', () => {
    const source = sourceCanvas()
    const framed = applyFrame(asCanvas(source), 10, 'card')
    // band 15, border 4, shadow 5 => 100 + 30 + 5 = 135
    expect(framed.width).toBe(135)
    expect(framed.height).toBe(135)

    const out = framed.canvas as unknown as MockCanvas
    expect(pixel(out, 0, 0)).toEqual([255, 255, 255, 255])
    // The shadow is only visible past the bottom/right edge of the paper.
    expect(pixel(out, 132, 132)).toEqual([30, 30, 30, 255])
    expect(pixel(out, 12, 12)).toEqual([255, 255, 255, 255])
    // QR pixels moved by exactly the band, without any resampling.
    expect(pixel(out, 15 + 50, 15 + 50)).toEqual([0x12, 0x34, 0x56, 255])
  })

  it('punches 12 perforations per side for the stamp frame', () => {
    const source = sourceCanvas()
    const framed = applyFrame(asCanvas(source), 10, 'stamp')
    // band 10 => 100 + 20 = 120, square (no shadow).
    expect(framed.width).toBe(120)
    expect(framed.height).toBe(120)

    const out = framed.canvas as unknown as MockCanvas
    const ctx = out.getContext()
    expect(ctx.arcCalls).toBe(48)
    expect(pixel(out, 0, 0)).toEqual([255, 255, 255, 255])
    expect(pixel(out, 5, 0)[3]).toBe(0)
    expect(pixel(out, 0, 5)[3]).toBe(0)
    expect(pixel(out, 10 + 50, 10 + 50)).toEqual([0x12, 0x34, 0x56, 255])
  })

  it('keeps the payload decodable after a stamp frame is applied', () => {
    const payload = 'https://pixelqr.studio'
    const enc = encode(payload, { ecLevel: 'H' })
    if (!enc.ok) throw new Error('setup encode failed')
    const options = { matrix: enc.value.matrix, payload, mode: 'conventional' as const, scale: 6 }

    const plain = generateQr(options)
    const stamped = generateQr({ ...options, frame: 'stamp', validateFinal: true })

    expect(stamped.frame).toBe('stamp')
    expect(stamped.canvas.width).toBeGreaterThan(plain.canvas.width)
    expect(stamped.validation.status).toBe('valid')
  })
})
