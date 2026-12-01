import { createSampledImage } from './sample'
import type { ImageAdjustments, SampledImage } from './types'

/**
 * Clamps a number to the range [0, 255].
 */
function clampByte(val: number): number {
  return val < 0 ? 0 : val > 255 ? 255 : Math.round(val)
}

/**
 * Applies brightness, contrast, and saturation adjustments in O(N x N)
 * on a sampled grid buffer.
 *
 * @param sampled Pre-sampled N x N image
 * @param adjustments Brightness, contrast, saturation in [-100, 100]
 * @returns New SampledImage with adjusted pixels
 */
export function applyAdjustments(
  sampled: SampledImage,
  adjustments: ImageAdjustments,
): SampledImage {
  const { brightness, contrast, saturation } = adjustments

  // Fast path: if all controls are zero/neutral, return a clone or the original
  if (brightness === 0 && contrast === 0 && saturation === 0) {
    return sampled
  }

  const { size, data } = sampled
  const output = new Uint8ClampedArray(data.length)

  // Precompute constants
  // Brightness: -100 to 100 mapped to -255 to 255
  const bDelta = (brightness / 100) * 255

  // Contrast: standard factor formula
  // factor = (259 * (C + 255)) / (255 * (259 - C)) where C is clamped [-100, 100] * 2.55
  const cVal = Math.max(-100, Math.min(100, contrast)) * 2.55
  const cFactor = (259 * (cVal + 255)) / (255 * (259 - cVal))

  // Saturation: multiplier (0 = grayscale, 1 = normal, 2 = 200% saturation)
  const sFactor = Math.max(0, 1 + saturation / 100)

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i]!
    let g = data[i + 1]!
    let b = data[i + 2]!
    const a = data[i + 3]!

    // 1. Brightness
    if (brightness !== 0) {
      r += bDelta
      g += bDelta
      b += bDelta
    }

    // 2. Contrast
    if (contrast !== 0) {
      r = cFactor * (r - 128) + 128
      g = cFactor * (g - 128) + 128
      b = cFactor * (b - 128) + 128
    }

    // 3. Saturation (luminance-based interpolation)
    if (saturation !== 0) {
      // Rec. 601 luma weights
      const gray = 0.299 * r + 0.587 * g + 0.114 * b
      r = gray + (r - gray) * sFactor
      g = gray + (g - gray) * sFactor
      b = gray + (b - gray) * sFactor
    }

    output[i] = clampByte(r)
    output[i + 1] = clampByte(g)
    output[i + 2] = clampByte(b)
    output[i + 3] = a
  }

  return createSampledImage(size, output)
}
