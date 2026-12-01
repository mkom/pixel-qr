import type { RgbaColor } from '../image/types'
import {
  DEFAULT_DARK_ANCHOR,
  DEFAULT_LIGHT_ANCHOR,
  SAFE_DARK_MAX_LUM,
  SAFE_DARK_MIN_LUM,
  SAFE_LIGHT_MAX_LUM,
  SAFE_LIGHT_MIN_LUM,
  type LuminanceBand,
  type RenderStyle,
} from './types'

/**
 * Calculates perceived luminance (Rec. 601) in range [0, 255].
 */
export function getLuminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

/**
 * Parses hex color (e.g. #FFFFFF or #141414) to RgbaColor.
 */
export function parseHexColor(hex: string): RgbaColor {
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16)
    const g = parseInt(clean[1]! + clean[1]!, 16)
    const b = parseInt(clean[2]! + clean[2]!, 16)
    return { r, g, b, a: 255 }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.substring(0, 2), 16)
    const g = parseInt(clean.substring(2, 4), 16)
    const b = parseInt(clean.substring(4, 6), 16)
    return { r, g, b, a: 255 }
  }
  return { r: 0, g: 0, b: 0, a: 255 }
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)))
}

function toCss(color: RgbaColor): string {
  return `rgb(${color.r}, ${color.g}, ${color.b})`
}

/**
 * Legacy mapping kept for the existing renderer/tests and as the safe-band
 * reference implementation. Maps absolute image luminance into the band that
 * matches the QR polarity, preserving hue.
 */
export function mapColorToSafeBand(
  sample: RgbaColor,
  isDark: boolean,
): string {
  const currentLum = getLuminance(sample.r, sample.g, sample.b)

  const minLum = isDark ? SAFE_DARK_MIN_LUM : SAFE_LIGHT_MIN_LUM
  const maxLum = isDark ? SAFE_DARK_MAX_LUM : SAFE_LIGHT_MAX_LUM

  const targetLum = minLum + (currentLum / 255) * (maxLum - minLum)
  const delta = targetLum - currentLum

  let r = clampByte(sample.r + delta)
  let g = clampByte(sample.g + delta)
  let b = clampByte(sample.b + delta)

  const anchorHex = isDark ? DEFAULT_DARK_ANCHOR : DEFAULT_LIGHT_ANCHOR
  const anchor = parseHexColor(anchorHex)

  r = clampByte(r * 0.8 + anchor.r * 0.2)
  g = clampByte(g * 0.8 + anchor.g * 0.2)
  b = clampByte(b * 0.8 + anchor.b * 0.2)

  return toCss({ r, g, b, a: 255 })
}

/**
 * Forces a colour's luminance into the given band by shifting all channels
 * equally. Two passes are enough even with channel clipping.
 */
export function forceLuminanceIntoBand(color: RgbaColor, band: LuminanceBand): RgbaColor {
  let r = color.r
  let g = color.g
  let b = color.b
  for (let pass = 0; pass < 2; pass++) {
    const lum = getLuminance(r, g, b)
    if (lum < band.min) {
      const delta = band.min - lum
      r = clampByte(r + delta)
      g = clampByte(g + delta)
      b = clampByte(b + delta)
    } else if (lum > band.max) {
      const delta = lum - band.max
      r = clampByte(r - delta)
      g = clampByte(g - delta)
      b = clampByte(b - delta)
    }
  }
  return { r, g, b, a: 255 }
}

/**
 * Maps an image sample to the luminance band dictated by QR polarity.
 *
 * The key improvement over the legacy mapping: source hue/chroma is retained
 * by scaling around the luminance axis rather than by adding a constant to
 * each channel (which clips saturated colours and flattens them).
 */
export function mapColorToStyle(
  sample: RgbaColor,
  isDark: boolean,
  style: RenderStyle,
): RgbaColor {
  const band = isDark ? style.darkBand : style.lightBand
  const sourceLum = getLuminance(sample.r, sample.g, sample.b)
  const t = Math.max(0, Math.min(1, sourceLum / 255))
  const targetLum = band.min + t * (band.max - band.min)

  // Preserve chromaticity: scale channels around the source luminance.
  const scale = (targetLum / Math.max(1, sourceLum)) * style.chromaBoost
  let r = clampByte(sample.r * scale)
  let g = clampByte(sample.g * scale)
  let b = clampByte(sample.b * scale)

  // Correct any clipping so the final luminance is exactly on target.
  const delta = targetLum - getLuminance(r, g, b)
  r = clampByte(r + delta)
  g = clampByte(g + delta)
  b = clampByte(b + delta)

  const anchor = parseHexColor(isDark ? DEFAULT_DARK_ANCHOR : DEFAULT_LIGHT_ANCHOR)
  const blend = Math.max(0, Math.min(1, style.anchorBlend))
  r = clampByte(r * (1 - blend) + anchor.r * blend)
  g = clampByte(g * (1 - blend) + anchor.g * blend)
  b = clampByte(b * (1 - blend) + anchor.b * blend)

  return forceLuminanceIntoBand({ r, g, b, a: 255 }, band)
}

export function mapColorToStyleCss(
  sample: RgbaColor,
  isDark: boolean,
  style: RenderStyle,
): string {
  return toCss(mapColorToStyle(sample, isDark, style))
}
