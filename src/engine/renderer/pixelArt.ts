import { applyAdjustments } from '../image/adjust'
import { quantizeMedianCut } from '../image/quantize'
import { calculateSourceCrop, createSampledImage } from '../image/sample'
import type { CropTransform, ImageAdjustments, RgbaColor } from '../image/types'
import type { QrMatrix } from '../qr/types'
import { createCanvas } from './render'
import { getLuminance } from './palette'
import type { LuminanceBand, RenderResult } from './types'

/**
 * Retro pixel-art presets. Each preset changes the real processing parameters:
 * the working pixel grid is QR modules × pixelFactor, the palette is reduced to
 * paletteSize colors, and QR polarity is expressed as two luminance bands.
 */
export type PixelArtPreset = 'retro8' | 'retro16' | 'fine'

export interface PixelPreset {
  readonly id: PixelArtPreset
  readonly label: string
  readonly pixelFactor: number
  readonly paletteSize: number
  readonly darkBand: LuminanceBand
  readonly lightBand: LuminanceBand
}

export const PIXEL_PRESETS: Record<PixelArtPreset, PixelPreset> = {
  retro8: {
    id: 'retro8',
    label: 'RETRO 8-BIT',
    pixelFactor: 2,
    paletteSize: 16,
    darkBand: { min: 55, max: 115 },
    lightBand: { min: 150, max: 240 },
  },
  retro16: {
    id: 'retro16',
    label: 'RETRO 16-BIT',
    pixelFactor: 3,
    paletteSize: 24,
    darkBand: { min: 60, max: 120 },
    lightBand: { min: 148, max: 240 },
  },
  fine: {
    id: 'fine',
    label: 'FINE PIXEL ART',
    pixelFactor: 4,
    paletteSize: 48,
    darkBand: { min: 50, max: 110 },
    lightBand: { min: 155, max: 242 },
  },
}

export const PIXEL_PRESET_ORDER: readonly PixelArtPreset[] = ['retro16', 'fine', 'retro8']

export interface PixelArtImage {
  /** Working grid edge length (equals QR modules × pixelFactor). */
  readonly size: number
  readonly palette: RgbaColor[]
  /** Palette index per pixel, length size * size. */
  readonly indices: Uint8Array
}

export interface PixelArtOptions {
  /** Optional user override; snapped to a whole number of QR modules. */
  readonly gridSize?: number
  readonly portraitCropBias?: number
}

/**
 * Chooses a working resolution that is an exact multiple of the QR module
 * count, so every QR module covers a whole number of square pixel cells.
 */
export function workingGridSize(
  matrixSize: number,
  preset: PixelPreset,
  override?: number,
): number {
  const preferred = override && override >= 32 ? override : matrixSize * preset.pixelFactor
  const factor = Math.max(1, Math.round(preferred / matrixSize))
  const capped = Math.min(6, factor)
  return Math.max(32, Math.min(240, matrixSize * capped))
}

function clamp255(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)))
}

/** Smooth downsample to the working grid, then apply image adjustments. */
export function downsampleToGrid(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  gridSize: number,
  transform: CropTransform,
  adjustments: ImageAdjustments,
  options?: PixelArtOptions,
): import('../image/types').SampledImage {
  const size = Math.max(8, Math.round(gridSize))
  const canvas = createCanvas(size, size)
  // Readback-heavy sampling: the hint forces CPU backing so smoothing output
  // is identical across attempts (GPU filter quality can degrade on mobile).
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null
  if (!ctx) throw new Error('Failed to acquire 2D context for pixelation')

  // Genuine pixelation: smooth downsample to the working grid, then every
  // later draw uses nearest-neighbour so the blocks stay crisp and square.
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, size, size)

  const bias = sourceHeight > sourceWidth * 1.15 && transform.offsetY === 0
    ? -(options?.portraitCropBias ?? 0.38)
    : 0
  const crop = calculateSourceCrop(sourceWidth, sourceHeight, {
    ...transform,
    offsetY: Math.max(-1, Math.min(1, (transform.offsetY || 0) + bias)),
  })
  ctx.drawImage(
    source,
    crop.sx,
    crop.sy,
    crop.sWidth,
    crop.sHeight,
    0,
    0,
    size,
    size,
  )

  const sampled = createSampledImage(size, ctx.getImageData(0, 0, size, size).data)
  return applyAdjustments(sampled, adjustments)
}

/** Downsample → adjust → median-cut quantize. This is the pixel-art image. */
export function createPixelArtImage(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  gridSize: number,
  transform: CropTransform,
  adjustments: ImageAdjustments,
  paletteSize: number,
  options?: PixelArtOptions,
): PixelArtImage {
  const sampled = downsampleToGrid(
    source,
    sourceWidth,
    sourceHeight,
    gridSize,
    transform,
    adjustments,
    options,
  )
  const quantized = quantizeMedianCut(sampled, paletteSize)
  return {
    size: quantized.size,
    palette: quantized.palette,
    indices: quantized.indices,
  }
}

/** Pixelation stage only (no quantization) — used for the comparison dump. */
export function renderSampledGrid(
  sampled: import('../image/types').SampledImage,
  cellSize: number,
): RenderResult {
  const cell = Math.max(1, Math.round(cellSize))
  const pixelSize = sampled.size * cell
  const canvas = createCanvas(pixelSize, pixelSize)
  const ctx = canvas.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null
  if (!ctx) throw new Error('Failed to acquire 2D context for pixelation render')
  ctx.imageSmoothingEnabled = false
  for (let r = 0; r < sampled.size; r++) {
    for (let c = 0; c < sampled.size; c++) {
      const color = sampled.getPixel(r, c)
      fillCell(
        ctx,
        c * cell,
        r * cell,
        cell,
        cell,
        `rgb(${color.r}, ${color.g}, ${color.b})`,
      )
    }
  }
  return {
    canvas,
    width: pixelSize,
    height: pixelSize,
    moduleSize: cell,
    margin: 0,
  }
}

/** Maps a palette color into a luminance band while keeping its hue. */
function toBand(color: RgbaColor, band: LuminanceBand): string {
  const lum = getLuminance(color.r, color.g, color.b)
  const t = Math.max(0, Math.min(1, lum / 255))
  const target = band.min + t * (band.max - band.min)
  const scale = target / Math.max(1, lum)
  let r = clamp255(color.r * scale)
  let g = clamp255(color.g * scale)
  let b = clamp255(color.b * scale)
  const delta = target - getLuminance(r, g, b)
  r = clamp255(r + delta)
  g = clamp255(g + delta)
  b = clamp255(b + delta)
  return `rgb(${r}, ${g}, ${b})`
}

function fillCell(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

/** Pixel-art image without QR — used for the comparison prototype. */
export function renderPixelArtOnly(art: PixelArtImage, cellSize: number): RenderResult {
  const cell = Math.max(1, Math.round(cellSize))
  const pixelSize = art.size * cell
  const canvas = createCanvas(pixelSize, pixelSize)
  const ctx = canvas.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null
  if (!ctx) throw new Error('Failed to acquire 2D context for pixel-art render')
  ctx.imageSmoothingEnabled = false
  for (let r = 0; r < art.size; r++) {
    for (let c = 0; c < art.size; c++) {
      const index = art.indices[r * art.size + c] ?? 0
      const color = art.palette[index] ?? { r: 255, g: 255, b: 255, a: 255 }
      fillCell(
        ctx,
        c * cell,
        r * cell,
        cell,
        cell,
        `rgb(${color.r}, ${color.g}, ${color.b})`,
      )
    }
  }
  return {
    canvas,
    width: pixelSize,
    height: pixelSize,
    moduleSize: cell,
    margin: 0,
  }
}

/**
 * Renders the QR as square pixel-art blocks. Each module occupies a k×k group
 * of image pixels; its encoded polarity selects which banded palette is used
 * for those pixels. Functional modules keep fixed high-contrast anchors.
 */
export function renderPixelArtQr(
  matrix: QrMatrix,
  art: PixelArtImage,
  preset: PixelPreset,
  scale: number,
  margin = 4,
): RenderResult {
  const pitch = Math.max(1, Math.round(scale))
  const quiet = Math.max(4, Math.round(margin))
  const size = matrix.size + quiet * 2
  const pixelSize = size * pitch
  const canvas = createCanvas(pixelSize, pixelSize)
  const ctx = canvas.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null
  if (!ctx) throw new Error('Failed to acquire 2D context for pixel-art QR')

  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, pixelSize, pixelSize)

  const factor = Math.max(1, Math.round(art.size / matrix.size))
  const origin = quiet * pitch
  const cell = pitch / factor

  const darkPalette = art.palette.map((c) => toBand(c, preset.darkBand))
  const lightPalette = art.palette.map((c) => toBand(c, preset.lightBand))

  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      const x = origin + c * pitch
      const y = origin + r * pitch

      if (matrix.isFunctional(r, c)) {
        fillCell(ctx, x, y, pitch, pitch, matrix.isDark(r, c) ? '#141414' : '#FFFFFF')
        continue
      }

      const palette = matrix.isDark(r, c) ? darkPalette : lightPalette
      for (let pr = 0; pr < factor; pr++) {
        for (let pc = 0; pc < factor; pc++) {
          const ar = r * factor + pr
          const ac = c * factor + pc
          const index = ar < art.size && ac < art.size
            ? art.indices[ar * art.size + ac] ?? 0
            : 0
          const x0 = Math.floor(x + pc * cell)
          const x1 = Math.floor(x + (pc + 1) * cell)
          const y0 = Math.floor(y + pr * cell)
          const y1 = Math.floor(y + (pr + 1) * cell)
          fillCell(ctx, x0, y0, x1 - x0, y1 - y0, palette[index] ?? '#FFFFFF')
        }
      }
    }
  }

  return {
    canvas,
    width: pixelSize,
    height: pixelSize,
    moduleSize: pitch,
    margin: quiet,
  }
}
