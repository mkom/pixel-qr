import { applyAdjustments } from '../image/adjust'
import { calculateSourceCrop, createSampledImage } from '../image/sample'
import type { CropTransform, ImageAdjustments } from '../image/types'
import type { QrMatrix } from '../qr/types'
import { createCanvas } from './render'
import { getLuminance } from './palette'
import type { LuminanceBand, RenderResult, RenderStyle } from './types'

export type OverlayMode = 'subtle' | 'balanced' | 'high-contrast'

export const OVERLAY_MODES: readonly OverlayMode[] = [
  'subtle',
  'balanced',
  'high-contrast',
]

/**
 * A mode controls how much QR structure is forced onto the image.
 *
 * The image itself keeps its natural tonal range. QR polarity is enforced
 * locally, at each module's sampling point:
 *   - dark data modules get a small dark pin;
 *   - light data modules get a light pin ONLY where the image is too dark to
 *     be read as light. Everywhere else the image is left untouched.
 *
 * This is the structural difference from the old renderer, which squeezed the
 * whole image into a narrow high-key band to protect light modules.
 */
export interface OverlayStyle {
  readonly mode: OverlayMode
  /** Fraction of a module used for the dark pin. */
  readonly markScale: number
  /** Luminance band for dark pins. */
  readonly darkBand: LuminanceBand
  /** Luminance band for light pins / the safe light floor. */
  readonly lightBand: LuminanceBand
  /** Local image luminance below this value needs a light pin. */
  readonly lightPinThreshold: number
  /** Number of levels per channel for colour quantization. */
  readonly quantLevels: number
}

export const OVERLAY_STYLES: Record<OverlayMode, OverlayStyle> = {
  subtle: {
    mode: 'subtle',
    markScale: 0.45,
    darkBand: { min: 4, max: 20 },
    lightBand: { min: 208, max: 250 },
    lightPinThreshold: 100,
    quantLevels: 24,
  },
  balanced: {
    mode: 'balanced',
    markScale: 0.52,
    darkBand: { min: 4, max: 18 },
    lightBand: { min: 220, max: 252 },
    lightPinThreshold: 120,
    quantLevels: 20,
  },
  'high-contrast': {
    mode: 'high-contrast',
    markScale: 0.62,
    darkBand: { min: 2, max: 14 },
    lightBand: { min: 234, max: 255 },
    lightPinThreshold: 140,
    quantLevels: 16,
  },
}

/** Placeholder style used only for reporting; overlay rendering uses OverlayStyle. */
export function overlayReportStyle(style: OverlayStyle): RenderStyle {
  return {
    mode: 'overlay',
    darkBand: style.darkBand,
    lightBand: style.lightBand,
    chromaBoost: 1,
    anchorBlend: 0,
    subModules: 1,
  }
}

export interface PixelArtImage {
  readonly size: number
  readonly data: Uint8ClampedArray
}

export interface PixelArtOptions {
  /** 'contain' preserves the whole composition; 'cover' crops to a square. */
  readonly fit?: 'contain' | 'cover'
  readonly quantLevels?: number
  /**
   * Blend toward white: 1 = untouched image, 0.85 = 15% lift. A mild lift
   * reduces how many light pins dark regions need, at the cost of contrast.
   */
  readonly imageOpacity?: number
  /**
   * For tall source images with `cover`, shift the square crop upward by this
   * fraction of the available travel so a face near the top is not cut off.
   * Ignored when the caller supplies a non-zero vertical offset.
   */
  readonly portraitCropBias?: number
}

function clamp255(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)))
}

/** Rescale a colour to a target luminance while preserving its hue/chroma. */
function toneToLuminance(
  r: number,
  g: number,
  b: number,
  targetLum: number,
): { r: number; g: number; b: number } {
  const sourceLum = getLuminance(r, g, b)
  const scale = targetLum / Math.max(1, sourceLum)
  let nr = clamp255(r * scale)
  let ng = clamp255(g * scale)
  let nb = clamp255(b * scale)
  const delta = targetLum - getLuminance(nr, ng, nb)
  nr = clamp255(nr + delta)
  ng = clamp255(ng + delta)
  nb = clamp255(nb + delta)
  return { r: nr, g: ng, b: nb }
}

/**
 * Builds a quantized pixel-art buffer from the source image.
 *
 * Unlike the previous implementation, luminance is NOT forced into a narrow
 * high-key band. The image keeps its natural shadows and highlights; QR
 * polarity is enforced separately, module by module, during rendering.
 */
export function createPixelArt(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  gridSize: number,
  transform: CropTransform,
  adjustments: ImageAdjustments,
  options?: PixelArtOptions,
): PixelArtImage {
  const size = Math.max(8, Math.round(gridSize))
  const canvas = createCanvas(size, size)
  // Readback-heavy sampling: the hint forces CPU backing so smoothing output
  // is identical across attempts (GPU filter quality can degrade on mobile).
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null
  if (!ctx) throw new Error('Failed to acquire 2D context for pixel-art sampling')

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, size, size)

  if ((options?.fit ?? 'contain') === 'contain') {
    const scale = Math.min(size / sourceWidth, size / sourceHeight)
    const dw = sourceWidth * scale
    const dh = sourceHeight * scale
    ctx.drawImage(source, (size - dw) / 2, (size - dh) / 2, dw, dh)
  } else {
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
  }

  const sampled = createSampledImage(size, ctx.getImageData(0, 0, size, size).data)
  const adjusted = applyAdjustments(sampled, adjustments)
  const levels = Math.max(2, Math.round(options?.quantLevels ?? 24))
  const step = 255 / (levels - 1)
  const opacity = Math.max(0, Math.min(1, options?.imageOpacity ?? 1))
  const data = new Uint8ClampedArray(adjusted.data.length)

  for (let i = 0; i < data.length; i += 4) {
    const r = adjusted.data[i] ?? 255
    const g = adjusted.data[i + 1] ?? 255
    const b = adjusted.data[i + 2] ?? 255
    const qr = clamp255(Math.round(r / step) * step)
    const qg = clamp255(Math.round(g / step) * step)
    const qb = clamp255(Math.round(b / step) * step)
    data[i] = clamp255(qr * opacity + 255 * (1 - opacity))
    data[i + 1] = clamp255(qg * opacity + 255 * (1 - opacity))
    data[i + 2] = clamp255(qb * opacity + 255 * (1 - opacity))
    data[i + 3] = 255
  }

  return { size, data }
}

function artPixelAt(art: PixelArtImage, row: number, col: number): { r: number; g: number; b: number; lum: number } {
  const ar = Math.max(0, Math.min(art.size - 1, Math.floor(row)))
  const ac = Math.max(0, Math.min(art.size - 1, Math.floor(col)))
  const p = (ar * art.size + ac) * 4
  const r = art.data[p] ?? 255
  const g = art.data[p + 1] ?? 255
  const b = art.data[p + 2] ?? 255
  return { r, g, b, lum: getLuminance(r, g, b) }
}

/** Integer-only rectangle fill, so module edges never anti-alias. */
function fillRect(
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

/**
 * Renders the image-first overlay QR.
 *
 * The image is the base layer across the whole symbol. Functional modules use
 * fixed high-contrast anchors. Dark data modules receive a small dark pin at
 * the module centre (the decoder's sampling point); light data modules receive
 * a light pin only where the local image is too dark to be read as light.
 */
export function renderImageFirst(
  matrix: QrMatrix,
  art: PixelArtImage,
  style: OverlayStyle,
  scale: number,
  margin = 4,
): RenderResult {
  const pitch = Math.max(1, Math.round(scale))
  const quiet = Math.max(4, Math.round(margin))
  const total = matrix.size + quiet * 2
  const pixelSize = total * pitch
  const canvas = createCanvas(pixelSize, pixelSize)
  const ctx = canvas.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null
  if (!ctx) throw new Error('Failed to acquire 2D context for overlay rendering')

  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, pixelSize, pixelSize)

  // Image base layer, drawn with integer cell boundaries for crisp pixel edges.
  const inner = matrix.size * pitch
  const origin = quiet * pitch
  const cellW = inner / art.size
  const cellH = inner / art.size
  for (let ar = 0; ar < art.size; ar++) {
    const y0 = origin + Math.floor(ar * cellH)
    const y1 = origin + Math.floor((ar + 1) * cellH)
    for (let ac = 0; ac < art.size; ac++) {
      const x0 = origin + Math.floor(ac * cellW)
      const x1 = origin + Math.floor((ac + 1) * cellW)
      const p = (ar * art.size + ac) * 4
      fillRect(
        ctx,
        x0,
        y0,
        x1 - x0,
        y1 - y0,
        `rgb(${art.data[p] ?? 255}, ${art.data[p + 1] ?? 255}, ${art.data[p + 2] ?? 255})`,
      )
    }
  }

  const markSize = Math.max(1, Math.round(pitch * style.markScale))
  const markOffset = Math.floor((pitch - markSize) / 2)
  const darkMid = (style.darkBand.min + style.darkBand.max) / 2
  const lightMid = (style.lightBand.min + style.lightBand.max) / 2

  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      const x = origin + c * pitch
      const y = origin + r * pitch
      if (matrix.isFunctional(r, c)) {
        fillRect(ctx, x, y, pitch, pitch, matrix.isDark(r, c) ? '#141414' : '#FFFFFF')
        continue
      }

      const local = artPixelAt(
        art,
        ((r + 0.5) / matrix.size) * art.size,
        ((c + 0.5) / matrix.size) * art.size,
      )

      if (matrix.isDark(r, c)) {
        const pin = toneToLuminance(local.r, local.g, local.b, darkMid)
        fillRect(
          ctx,
          x + markOffset,
          y + markOffset,
          markSize,
          markSize,
          `rgb(${pin.r}, ${pin.g}, ${pin.b})`,
        )
      } else if (local.lum < style.lightPinThreshold) {
        // Only dark image regions need help; light regions keep their tone.
        const pin = toneToLuminance(local.r, local.g, local.b, lightMid)
        fillRect(
          ctx,
          x + markOffset,
          y + markOffset,
          markSize,
          markSize,
          `rgb(${pin.r}, ${pin.g}, ${pin.b})`,
        )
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
