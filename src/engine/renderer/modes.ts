import type { AnalyzedImage } from '../image/analyze'
import type { QrMatrix } from '../qr/types'
import { getLuminance, mapColorToStyle } from './palette'
import {
  SAFE_STYLE,
  type LuminanceBand,
  type RenderStyle,
} from './types'

/**
 * Cheap, deterministic fidelity metric used only to RANK candidates. Final
 * acceptance always comes from the real ZXing decoder, never from this score.
 *
 * Absolute luminance cannot be compared directly (polarity forces two bands),
 * so we compare (a) the position of the source luminance inside its allowed
 * band and (b) chromaticity, weighted by subject saliency.
 */
function moduleContribution(
  matrix: QrMatrix,
  analysis: AnalyzedImage,
  style: RenderStyle,
  index: number,
  flipped: boolean,
): number {
  const r = Math.floor(index / matrix.size)
  const c = index % matrix.size
  const stats = analysis.modules[index]
  if (!stats) return 0

  const encodedDark = matrix.isDark(r, c)
  const isDark = flipped ? !encodedDark : encodedDark
  const band: LuminanceBand = isDark ? style.darkBand : style.lightBand
  const out = mapColorToStyle({ r: stats.r, g: stats.g, b: stats.b, a: 255 }, isDark, style)
  const outLum = getLuminance(out.r, out.g, out.b)

  const sourceT = Math.max(0, Math.min(1, stats.lum / 255))
  const outputT = Math.max(0, Math.min(1, (outLum - band.min) / Math.max(1, band.max - band.min)))
  const lumError = Math.abs(sourceT - outputT)

  const srcChroma = [
    (stats.r - stats.lum) / 255,
    (stats.g - stats.lum) / 255,
    (stats.b - stats.lum) / 255,
  ]
  const outChroma = [
    (out.r - outLum) / 255,
    (out.g - outLum) / 255,
    (out.b - outLum) / 255,
  ]
  const chromaError = Math.min(1, Math.hypot(
    srcChroma[0] - outChroma[0],
    srcChroma[1] - outChroma[1],
    srcChroma[2] - outChroma[2],
  ))

  const weight = 0.4 + stats.salience
  return weight * (1 - (0.45 * lumError + 0.55 * chromaError))
}

/** Higher is better, in [0, 1]. Functional modules are excluded. */
export function scoreFidelity(
  matrix: QrMatrix,
  analysis: AnalyzedImage,
  style: RenderStyle,
  flipped?: ReadonlySet<number>,
): number {
  let total = 0
  let count = 0
  const size = matrix.size
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix.isFunctional(r, c)) continue
      const index = r * size + c
      total += moduleContribution(matrix, analysis, style, index, flipped?.has(index) ?? false)
      count++
    }
  }
  return count > 0 ? total / count : 0
}

/**
 * Ordered list of data-module indices whose flip improves image fidelity the
 * most. This is the experimental mode's bounded candidate set; it must still
 * pass decoder validation before any flip is accepted.
 */
export function rankFlips(
  matrix: QrMatrix,
  analysis: AnalyzedImage,
  style: RenderStyle,
): number[] {
  const scored: Array<{ index: number; benefit: number }> = []
  const size = matrix.size
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix.isFunctional(r, c)) continue
      const index = r * size + c
      const current = moduleContribution(matrix, analysis, style, index, false)
      const flipped = moduleContribution(matrix, analysis, style, index, true)
      const benefit = flipped - current
      if (benefit > 0.002) scored.push({ index, benefit })
    }
  }
  scored.sort((a, b) => b.benefit - a.benefit)
  return scored.map((s) => s.index)
}

/**
 * A small, fixed search space. Score is computed for all of these (cheap);
 * only the best few are submitted to the expensive decoder.
 */
export function buildAdaptiveStyles(): RenderStyle[] {
  const styles: RenderStyle[] = [SAFE_STYLE]
  for (const darkCenter of [34, 48, 62]) {
    for (const lightCenter of [212, 194]) {
      for (const chromaBoost of [0.8, 1.25]) {
        for (const subModules of [1, 2] as const) {
          styles.push({
            mode: 'adaptive',
            darkBand: { min: darkCenter - 20, max: darkCenter + 20 },
            lightBand: { min: lightCenter - 22, max: lightCenter + 22 },
            chromaBoost,
            anchorBlend: 0.08,
            subModules,
          })
        }
      }
    }
  }
  return styles
}

export function styleLabel(style: RenderStyle): string {
  const d = style.darkBand
  const l = style.lightBand
  return `${style.mode} d${d.min}-${d.max} l${l.min}-${l.max} c${style.chromaBoost.toFixed(2)} s${style.subModules}`
}
