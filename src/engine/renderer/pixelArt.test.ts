import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { encode } from '../qr/encode'
import { resolvePayload } from '../qr/detailBoost'
import { validateCanvasMulti } from '../validation/decode'
import { generateQr } from './generate'
import {
  PIXEL_PRESETS,
  PIXEL_PRESET_ORDER,
  createPixelArtImage,
  downsampleToGrid,
  renderPixelArtOnly,
  renderPixelArtQr,
  renderSampledGrid,
  workingGridSize,
  type PixelArtPreset,
} from './pixelArt'

const require = createRequire(import.meta.url)
// pngjs is already present in the toolchain; no dependency is added.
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

function decode(canvas: MockCanvas, payload: string, size: number) {
  return validateCanvasMulti(canvas as unknown as HTMLCanvasElement, payload, [size, Math.round(size * 0.8)])
}

const PAYLOAD = 'https://pixelqr.studio'
const enc = encode(PAYLOAD, { ecLevel: 'H' })
if (!enc.ok) throw new Error('setup encode failed')
const matrix = enc.value.matrix
const source = makeSource()
const transform = { zoom: 1, offsetX: 0, offsetY: 0 }
const adjustments = { brightness: 0, contrast: 0, saturation: 0 }

describe('true pixel-art pipeline', () => {
  const artByPreset = new Map<PixelArtPreset, ReturnType<typeof createPixelArtImage>>()

  for (const id of PIXEL_PRESET_ORDER) {
    artByPreset.set(
      id,
      createPixelArtImage(
        source as unknown as CanvasImageSource,
        source.width,
        source.height,
        workingGridSize(matrix.size, PIXEL_PRESETS[id]),
        transform,
        adjustments,
        PIXEL_PRESETS[id].paletteSize,
      ),
    )
  }

  it('snaps the working grid to a whole number of QR modules', () => {
    for (const id of PIXEL_PRESET_ORDER) {
      const art = artByPreset.get(id)!
      expect(art.size % matrix.size).toBe(0)
      expect(art.size).toBe(matrix.size * PIXEL_PRESETS[id].pixelFactor)
    }
  })

  it('reduces colors to the configured palette size', () => {
    for (const id of PIXEL_PRESET_ORDER) {
      const art = artByPreset.get(id)!
      expect(art.palette.length).toBeLessThanOrEqual(PIXEL_PRESETS[id].paletteSize)
      expect(new Set(Array.from(art.indices)).size).toBeGreaterThan(4)
    }
  })

  it.each(PIXEL_PRESET_ORDER)('preset %s decodes with the exact payload', (id) => {
    const rendered = renderPixelArtQr(matrix, artByPreset.get(id)!, PIXEL_PRESETS[id], 8, 4)
    const canvas = new MockCanvas(rendered.width, rendered.height)
    canvas.getContext().drawImage(rendered.canvas as unknown as MockCanvas, 0, 0)
    const validation = decode(canvas, PAYLOAD, rendered.width)
    expect(validation.status, `${id}: ${validation.errorMessage ?? ''}`).toBe('valid')
    expect(validation.matchesPayload).toBe(true)
  })

  it('keeps finder patterns as fixed high-contrast blocks', () => {
    const rendered = renderPixelArtQr(matrix, artByPreset.get('retro16')!, PIXEL_PRESETS.retro16, 9, 4)
    const canvas = rendered.canvas as unknown as MockCanvas
    const lum = (r: number, c: number): number => {
      const p = (((4 + r) * 9 + 4) * rendered.width + ((4 + c) * 9 + 4)) * 4
      return 0.299 * canvas.pixels[p]! + 0.587 * canvas.pixels[p + 1]! + 0.114 * canvas.pixels[p + 2]!
    }
    expect(lum(0, 0)).toBeLessThan(60)
    expect(lum(0, 7)).toBeGreaterThan(200)
  })

  it('generateQr validates the pixelart mode', () => {
    const result = generateQr({
      matrix,
      payload: PAYLOAD,
      mode: 'pixelart',
      pixelArtSource: artByPreset.get('retro16'),
      pixelArtPreset: 'retro16',
      scale: 8,
    })
    expect(result.mode).toBe('pixelart')
    expect(result.pixelPreset).toBeDefined()
    expect(result.validation.status).toBe('valid')
  })

  it('keeps pixel-art visible in the preview when scan validation fails', () => {
    const result = generateQr({
      matrix,
      payload: 'different payload',
      mode: 'pixelart',
      pixelArtSource: artByPreset.get('retro16'),
      pixelArtPreset: 'retro16',
      scale: 8,
    })

    expect(result.mode).toBe('pixelart')
    expect(result.pixelPreset).toBe('retro16')
    expect(result.validation.status).toBe('failed')
    expect(result.fallbackUsed).toBe(false)
  })

  it('validates the default v10 pixel-art export path', () => {
    const boosted = resolvePayload(PAYLOAD, 10)
    const enc10 = encode(boosted.payload, { ecLevel: 'H' })
    if (!enc10.ok) throw new Error('boost encode failed')
    const m10 = enc10.value.matrix
    const preset = PIXEL_PRESETS.retro16
    const art10 = createPixelArtImage(
      source as unknown as CanvasImageSource,
      source.width,
      source.height,
      workingGridSize(m10.size, preset),
      transform,
      adjustments,
      preset.paletteSize,
    )
    const result = generateQr({
      matrix: m10,
      payload: boosted.payload,
      mode: 'pixelart',
      pixelArtSource: art10,
      pixelArtPreset: 'retro16',
      scale: 10,
      validateFinal: true,
    })
    expect(result.validation.status).toBe('valid')
    expect(result.pixelPreset).toBe('retro16')
    expect(result.fallbackUsed).toBe(false)
  })

  it.skipIf(!process.env.PIXELQR_DUMP_DIR)('dumps the four comparison stages', () => {
    const dir = process.env.PIXELQR_DUMP_DIR!
    mkdirSync(dir, { recursive: true })
    const photo = loadPhoto('D:/Workspaces/pixel-qr/Senyum Hangat di Ruang Nyaman.png')
    writePng(photo, `${dir}/00-source.png`)

    const grid = workingGridSize(matrix.size, PIXEL_PRESETS.retro16)
    const down = downsampleToGrid(
      photo as unknown as CanvasImageSource,
      photo.width,
      photo.height,
      grid,
      transform,
      adjustments,
      { portraitCropBias: 0.38 },
    )
    const pix = renderSampledGrid(down, 6)
    writePng(pix.canvas as unknown as MockCanvas, `${dir}/01-pixelated.png`)

    const art = createPixelArtImage(
      photo as unknown as CanvasImageSource,
      photo.width,
      photo.height,
      grid,
      transform,
      adjustments,
      PIXEL_PRESETS.retro16.paletteSize,
      { portraitCropBias: 0.38 },
    )
    const quant = renderPixelArtOnly(art, 6)
    writePng(quant.canvas as unknown as MockCanvas, `${dir}/02-quantized.png`)

    for (const id of PIXEL_PRESET_ORDER) {
      const presetArt = createPixelArtImage(
        photo as unknown as CanvasImageSource,
        photo.width,
        photo.height,
        workingGridSize(matrix.size, PIXEL_PRESETS[id]),
        transform,
        adjustments,
        PIXEL_PRESETS[id].paletteSize,
        { portraitCropBias: 0.38 },
      )
      const rendered = renderPixelArtQr(matrix, presetArt, PIXEL_PRESETS[id], 8, 4)
      writePng(rendered.canvas as unknown as MockCanvas, `${dir}/03-qr-${id}.png`)
      const canvas = new MockCanvas(rendered.width, rendered.height)
      canvas.getContext().drawImage(rendered.canvas as unknown as MockCanvas, 0, 0)
      const validation = decode(canvas, PAYLOAD, rendered.width)
      console.log('PRESET', id, validation.status, validation.errorMessage ?? '')
    }

    // Higher-version comparison using the existing detail boost (v10).
    const boosted = resolvePayload(PAYLOAD, 10)
    const boostedEnc = encode(boosted.payload, { ecLevel: 'H' })
    if (boostedEnc.ok) {
      const m10 = boostedEnc.value.matrix
      const preset = PIXEL_PRESETS.retro16
      const art10 = createPixelArtImage(
        photo as unknown as CanvasImageSource,
        photo.width,
        photo.height,
        workingGridSize(m10.size, preset),
        transform,
        adjustments,
        preset.paletteSize,
        { portraitCropBias: 0.38 },
      )
      const rendered = renderPixelArtQr(m10, art10, preset, 8, 4)
      writePng(rendered.canvas as unknown as MockCanvas, `${dir}/04-qr-v10-retro16.png`)
      const canvas = new MockCanvas(rendered.width, rendered.height)
      canvas.getContext().drawImage(rendered.canvas as unknown as MockCanvas, 0, 0)
      const validation = decode(canvas, boosted.payload, rendered.width)
      console.log('V10', validation.status, validation.errorMessage ?? '')
    }
  })
})
