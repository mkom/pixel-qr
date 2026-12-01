import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { encode } from '../qr/encode'
import { validateCanvasMulti } from '../validation/decode'
import {
  PIXEL_PRESETS,
  createPixelArtImage,
  renderPixelArtQr,
  workingGridSize,
  type PixelArtImage,
  type PixelPreset,
} from './pixelArt'
import { renderQr } from './render'
import { CONVENTIONAL_STYLE } from './types'

const require = createRequire(import.meta.url)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PNG } = require('pngjs') as {
  PNG: {
    new (o: { width: number; height: number }): { data: Uint8Array }
    sync: {
      read: (b: Buffer) => { width: number; height: number; data: Uint8Array }
      write: (p: unknown) => Buffer
    }
  }
}

function parseColor(value: string): [number, number, number] {
  if (value.startsWith('#')) {
    const hex = value.slice(1)
    if (hex.length === 6) {
      return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]
    }
  }
  const n = value.match(/\d+/g)?.map(Number) ?? []
  return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0]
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
      const cx = x / size, cy = y / size
      const face = Math.hypot((cx - 0.5) / 0.3, (cy - 0.5) / 0.38) < 1
      canvas.pixels[p] = face ? 220 : 60 + cx * 120
      canvas.pixels[p + 1] = face ? 170 : 90 + cy * 90
      canvas.pixels[p + 2] = face ? 140 : 160 - cx * 60
      canvas.pixels[p + 3] = 255
    }
  }
  return canvas
}

function loadPhoto(path: string): MockCanvas {
  const png = PNG.sync.read(require('node:fs').readFileSync(path))
  const canvas = new MockCanvas(png.width, png.height)
  for (let i = 0; i < png.data.length; i++) canvas.pixels[i] = png.data[i] ?? 0
  return canvas
}

function writePng(canvas: MockCanvas, path: string): void {
  const png = new PNG({ width: canvas.width, height: canvas.height })
  for (let i = 0; i < canvas.pixels.length; i++) png.data[i] = canvas.pixels[i] ?? 0
  writeFileSync(path, PNG.sync.write(png))
}

const PAYLOAD = 'https://pixelqr.studio'
const enc = encode(PAYLOAD, { ecLevel: 'H' })
if (!enc.ok) throw new Error('setup encode failed')
const matrix = enc.value.matrix
const transform = { zoom: 1, offsetX: 0, offsetY: 0 }
const adjustments = { brightness: 0, contrast: 0, saturation: 0 }

/** Variant B: one full square module per QR cell, colored by the pixel palette. */
const FULL_MODULE_PRESET: PixelPreset = {
  id: 'retro16',
  label: 'FULL MODULE',
  pixelFactor: 1,
  paletteSize: 24,
  darkBand: { min: 15, max: 60 },
  lightBand: { min: 192, max: 245 },
}

function buildArt(source: MockCanvas, grid: number, paletteSize: number): PixelArtImage {
  return createPixelArtImage(
    source as unknown as CanvasImageSource,
    source.width,
    source.height,
    grid,
    transform,
    adjustments,
    paletteSize,
    { portraitCropBias: 0.38 },
  )
}

type Variant = 'A-pure-matrix' | 'B-full-module' | 'C-integrated'

function renderVariant(
  variant: Variant,
  source: MockCanvas,
): { canvas: MockCanvas; width: number } {
  const scale = 10
  let result
  if (variant === 'A-pure-matrix') {
    result = renderQr(matrix, { scale, margin: 4, style: CONVENTIONAL_STYLE })
  } else if (variant === 'B-full-module') {
    const art = buildArt(source, matrix.size, FULL_MODULE_PRESET.paletteSize)
    result = renderPixelArtQr(matrix, art, FULL_MODULE_PRESET, scale, 4)
  } else {
    const preset = PIXEL_PRESETS.retro16
    const art = buildArt(source, workingGridSize(matrix.size, preset), preset.paletteSize)
    result = renderPixelArtQr(matrix, art, preset, scale, 4)
  }
  const canvas = new MockCanvas(result.width, result.height)
  canvas.getContext().drawImage(result.canvas as unknown as MockCanvas, 0, 0)
  return { canvas, width: result.width }
}

function validate(canvas: MockCanvas, width: number) {
  const modules = matrix.size + 8
  const k = Math.floor(width / modules)
  return validateCanvasMulti(
    canvas as unknown as HTMLCanvasElement,
    PAYLOAD,
    [modules * k, modules * Math.max(4, k - 2)],
  )
}

describe('QR square-dot matrix prototype', () => {
  const synthetic = makeSource()

  it.each<Variant>(['A-pure-matrix', 'B-full-module', 'C-integrated'])(
    'variant %s decodes with the exact payload',
    (variant) => {
      const { canvas, width } = renderVariant(variant, synthetic)
      const result = validate(canvas, width)
      expect(result.status, `${variant}: ${result.errorMessage ?? ''}`).toBe('valid')
    },
  )

  it.skipIf(!process.env.PIXELQR_MATRIX_DUMP_DIR)('dumps the three matrix variants', () => {
    const dir = process.env.PIXELQR_MATRIX_DUMP_DIR!
    mkdirSync(dir, { recursive: true })
    const photo = loadPhoto('D:/Workspaces/pixel-qr/Senyum Hangat di Ruang Nyaman.png')
    writePng(photo, `${dir}/00-source.png`)
    const lines: string[] = []
    for (const variant of ['A-pure-matrix', 'B-full-module', 'C-integrated'] as const) {
      const { canvas, width } = renderVariant(variant, photo)
      writePng(canvas, `${dir}/${variant}.png`)
      const result = validate(canvas, width)
      const line = `MATRIX ${variant}: ${result.status} ${result.errorMessage ?? ''}`
      console.log(line)
      lines.push(line)
    }
    writeFileSync(`${dir}/validation.txt`, lines.join('\n'))
  })
})
