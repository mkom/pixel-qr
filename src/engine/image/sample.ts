import type { CropTransform, RgbaColor, SampledImage } from './types'

export interface SourceBounds {
  readonly sx: number
  readonly sy: number
  readonly sWidth: number
  readonly sHeight: number
}

/**
 * Calculates the square source crop rectangle considering center-crop,
 * zoom factor, and directional offset.
 */
export function calculateSourceCrop(
  sourceWidth: number,
  sourceHeight: number,
  transform: CropTransform,
): SourceBounds {
  const zoom = Math.max(1, Math.min(3, transform.zoom || 1))
  const clampOffsetX = Math.max(-1, Math.min(1, transform.offsetX || 0))
  const clampOffsetY = Math.max(-1, Math.min(1, transform.offsetY || 0))

  // 1:1 square crop window base on smallest dimension
  const baseSquare = Math.min(sourceWidth, sourceHeight)

  // Zoomed viewport window size (higher zoom = smaller viewport sampled)
  const windowSize = baseSquare / zoom

  // Centered base coordinate for the viewport
  const baseCenterX = sourceWidth / 2
  const baseCenterY = sourceHeight / 2

  // Available travel distance on both axes without extending past source boundaries
  const maxShiftX = (sourceWidth - windowSize) / 2
  const maxShiftY = (sourceHeight - windowSize) / 2

  // Apply clamped offset
  const centerX = baseCenterX + clampOffsetX * maxShiftX
  const centerY = baseCenterY + clampOffsetY * maxShiftY

  const sx = Math.max(0, Math.min(sourceWidth - windowSize, centerX - windowSize / 2))
  const sy = Math.max(0, Math.min(sourceHeight - windowSize, centerY - windowSize / 2))

  return {
    sx,
    sy,
    sWidth: windowSize,
    sHeight: windowSize,
  }
}

/**
 * Creates a helper SampledImage wrapper around a flat Uint8ClampedArray.
 */
export function createSampledImage(
  size: number,
  data: Uint8ClampedArray,
): SampledImage {
  return {
    size,
    data,
    getPixel(row: number, col: number): RgbaColor {
      if (row < 0 || row >= size || col < 0 || col >= size) {
        return { r: 255, g: 255, b: 255, a: 255 }
      }
      const idx = (row * size + col) * 4
      return {
        r: data[idx] ?? 255,
        g: data[idx + 1] ?? 255,
        b: data[idx + 2] ?? 255,
        a: data[idx + 3] ?? 255,
      }
    },
  }
}

/**
 * Samples a CanvasImageSource directly to an N x N grid (where N = targetSize),
 * matching the QR matrix module resolution.
 */
export function sampleImageToGrid(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  targetSize: number,
  transform: CropTransform,
): SampledImage {
  const crop = calculateSourceCrop(sourceWidth, sourceHeight, transform)

  let canvas: HTMLCanvasElement | OffscreenCanvas
  let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null

  if (typeof OffscreenCanvas !== 'undefined') {
    canvas = new OffscreenCanvas(targetSize, targetSize)
    ctx = canvas.getContext('2d', { willReadFrequently: true })
  } else {
    canvas = document.createElement('canvas')
    canvas.width = targetSize
    canvas.height = targetSize
    ctx = canvas.getContext('2d', { willReadFrequently: true })
  }

  if (!ctx) {
    throw new Error('Unable to create canvas context for sampling')
  }

  // Use smooth downscaling so module colors reflect area averages
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'medium'

  ctx.drawImage(
    source,
    crop.sx,
    crop.sy,
    crop.sWidth,
    crop.sHeight,
    0,
    0,
    targetSize,
    targetSize,
  )

  const imgData = ctx.getImageData(0, 0, targetSize, targetSize)
  return createSampledImage(targetSize, imgData.data)
}
