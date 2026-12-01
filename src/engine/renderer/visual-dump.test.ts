import { beforeAll, describe, it } from 'vitest'
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { encode } from '../qr/encode'
import { validateCanvasMulti } from '../validation/decode'
import {
  OVERLAY_MODES,
  OVERLAY_STYLES,
  createPixelArt,
  renderImageFirst,
} from './overlay'

const require = createRequire(import.meta.url)
// pngjs ships transitively with the toolchain; no new dependency is added.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PNG } = require('pngjs') as {
  PNG: {
    new (options: { width: number; height: number }): { data: Uint8Array }
    sync: {
      read: (b: Buffer) => { width: number; height: number; data: Uint8Array }
      write: (p: unknown) => Buffer
    }
  }
}

class MockContext {
  imageSmoothingEnabled = false
  imageSmoothingQuality = 'low'
  fillStyle = '#000000'
  readonly canvas: MockCanvas
  constructor(canvas: MockCanvas) { this.canvas = canvas }

  fillRect(x: number, y: number, w: number, h: number): void {
    let r = 0, g = 0, b = 0
    if (this.fillStyle.startsWith('#')) {
      const hex = this.fillStyle.slice(1)
      if (hex.length === 6) {
        r = parseInt(hex.slice(0, 2), 16)
        g = parseInt(hex.slice(2, 4), 16)
        b = parseInt(hex.slice(4, 6), 16)
      }
    } else {
      const nums = this.fillStyle.match(/\d+/g)?.map(Number) ?? []
      r = nums[0] ?? 0; g = nums[1] ?? 0; b = nums[2] ?? 0
    }
    const { pixels, width, height } = this.canvas
    for (let yy = Math.max(0, Math.floor(y)); yy < Math.min(height, Math.ceil(y + h)); yy++) {
      for (let xx = Math.max(0, Math.floor(x)); xx < Math.min(width, Math.ceil(x + w)); xx++) {
        const p = (yy * width + xx) * 4
        pixels[p] = r; pixels[p + 1] = g; pixels[p + 2] = b; pixels[p + 3] = 255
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
    const nineArgs = g !== undefined && h !== undefined && c !== undefined && d !== undefined && e !== undefined && f !== undefined
    const sx0 = nineArgs ? a : 0
    const sy0 = nineArgs ? b : 0
    const swSrc = nineArgs ? c : sw
    const shSrc = nineArgs ? d : sh
    const dx = nineArgs ? e : a
    const dy = nineArgs ? f : b
    const tw = nineArgs ? g : (c ?? sw)
    const th = nineArgs ? h : (d ?? sh)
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

beforeAll(() => {
  ;(globalThis as unknown as { document: unknown }).document = {
    createElement(tag: string) {
      if (tag !== 'canvas') throw new Error(`Unsupported mock element ${tag}`)
      return new MockCanvas(1, 1)
    },
  }
})

function loadPhoto(path: string): MockCanvas {
  const png = PNG.sync.read(require('node:fs').readFileSync(path)) as { width: number; height: number; data: Uint8Array }
  const canvas = new MockCanvas(png.width, png.height)
  const src = png.data
  const dst = canvas.pixels
  for (let i = 0; i < src.length; i++) {
    dst[i] = src[i] ?? 0
  }
  return canvas
}

function writePng(canvas: MockCanvas, path: string): void {
  const png = new PNG({ width: canvas.width, height: canvas.height })
  for (let i = 0; i < canvas.pixels.length; i++) png.data[i] = canvas.pixels[i] ?? 0
  writeFileSync(path, PNG.sync.write(png))
}

describe('visual dump', () => {
  // Manual visual A/B utility: set PIXELQR_DUMP_DIR to generate PNGs.
  it.skipIf(!process.env.PIXELQR_DUMP_DIR)('dumps the photo itself and all overlay modes', () => {
    const outDir = process.env.PIXELQR_DUMP_DIR ?? 'C:/Users/masko/AppData/Local/Temp/opencode/pixelqr-before'
    mkdirSync(outDir, { recursive: true })
    const photoPath = 'D:/Workspaces/pixel-qr/Senyum Hangat di Ruang Nyaman.png'
    const photo = loadPhoto(photoPath)
    writePng(photo, `${outDir}/00-source.png`)

    const enc = encode('https://pixelqr.studio', { ecLevel: 'H' })
    if (!enc.ok) throw new Error('encode failed')
    const matrix = enc.value.matrix
    const art = createPixelArt(
      photo as unknown as CanvasImageSource,
      photo.width,
      photo.height,
      128,
      { zoom: 1, offsetX: 0, offsetY: 0 },
      { brightness: 0, contrast: 0, saturation: 0 },
      { fit: 'cover' },
    )
    const artCanvas = new MockCanvas(art.size, art.size)
    for (let i = 0; i < art.data.length; i++) artCanvas.pixels[i] = art.data[i] ?? 0
    writePng(artCanvas, `${outDir}/art.png`)

    for (const mode of OVERLAY_MODES) {
      const rendered = renderImageFirst(matrix, art, OVERLAY_STYLES[mode], 10, 4)
      writePng(rendered.canvas as unknown as MockCanvas, `${outDir}/${mode}.png`)
      const canvas = new MockCanvas(rendered.width, rendered.height)
      canvas.getContext().drawImage(rendered.canvas as unknown as MockCanvas, 0, 0)
      const v = validateCanvasMulti(canvas as unknown as HTMLCanvasElement, 'https://pixelqr.studio', [rendered.width, Math.round(rendered.width * 0.8)])
      console.log('VALIDATE', mode, v.status, v.errorMessage ?? '')
    }
    console.log(`Wrote dumps to ${outDir} (matrix ${matrix.size}x${matrix.size})`)
  })
})
