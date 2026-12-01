import { applyAdjustments } from './adjust'
import { sampleImageToGrid } from './sample'
import type {
  CropTransform,
  ImageAdjustments,
  SampledImage,
} from './types'

export interface ModuleStats {
  readonly r: number
  readonly g: number
  readonly b: number
  /** Mean perceived luminance in [0, 255]. */
  readonly lum: number
  /** Local edge energy in [0, 1] — used to avoid smoothing away features. */
  readonly edge: number
  /** Subject weight in [0, 1] — skin/centre/edge heuristic, not AI detection. */
  readonly salience: number
}

export interface AnalyzedImage {
  readonly size: number
  readonly detailFactor: number
  readonly modules: readonly ModuleStats[]
  /** Adjusted high-resolution buffer, used for sub-module rendering. */
  readonly detail: SampledImage
  readonly averageLum: number
}

export interface AnalyzeOptions {
  /** Sub-samples per module per axis. 1 disables sub-module detail. */
  readonly detailFactor?: number
}

function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

/**
 * Crude skin-tone score. This is a colour heuristic, not face detection; it
 * only biases the fidelity metric towards subject regions that are likely to
 * matter to a viewer.
 */
function skinScore(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (r < 95 || g < 40 || b < 20) return 0
  if (max - min < 15 || r < g || r < b) return 0
  return 1
}

/**
 * Samples the image at `size * detailFactor` resolution, applies the user
 * adjustments, then reduces it to one statistics record per QR module.
 *
 * Area averaging happens at the higher resolution so small features survive
 * long enough to influence edges and sub-module styling.
 */
export function analyzeImage(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  size: number,
  transform: CropTransform,
  adjustments: ImageAdjustments,
  options?: AnalyzeOptions,
): AnalyzedImage {
  const detailFactor = Math.max(1, Math.min(8, Math.round(options?.detailFactor ?? 4)))
  const hiSize = size * detailFactor

  const raw = sampleImageToGrid(source, sourceWidth, sourceHeight, hiSize, transform)
  const detail = applyAdjustments(raw, adjustments)
  const data = detail.data

  const hiLum = new Float32Array(hiSize * hiSize)
  for (let i = 0; i < hiLum.length; i++) {
    const p = i * 4
    hiLum[i] = luminance(data[p] ?? 0, data[p + 1] ?? 0, data[p + 2] ?? 0)
  }

  const modules: ModuleStats[] = []
  let totalLum = 0
  let maxSalience = 0
  const center = (size - 1) / 2
  const maxDistance = Math.SQRT2 * Math.max(1, center)

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let sr = 0
      let sg = 0
      let sb = 0
      let sl = 0
      let edge = 0
      let edges = 0

      for (let dr = 0; dr < detailFactor; dr++) {
        for (let dc = 0; dc < detailFactor; dc++) {
          const hr = r * detailFactor + dr
          const hc = c * detailFactor + dc
          const p = (hr * hiSize + hc) * 4
          sr += data[p] ?? 0
          sg += data[p + 1] ?? 0
          sb += data[p + 2] ?? 0
          sl += hiLum[hr * hiSize + hc] ?? 0

          // Horizontal / vertical gradients inside the module.
          if (hc + 1 < hiSize) {
            edge += Math.abs((hiLum[hr * hiSize + hc] ?? 0) - (hiLum[hr * hiSize + hc + 1] ?? 0))
            edges++
          }
          if (hr + 1 < hiSize) {
            edge += Math.abs((hiLum[hr * hiSize + hc] ?? 0) - (hiLum[(hr + 1) * hiSize + hc] ?? 0))
            edges++
          }
        }
      }

      const count = detailFactor * detailFactor
      const mr = sr / count
      const mg = sg / count
      const mb = sb / count
      const ml = sl / count
      const normalizedEdge = edges > 0 ? Math.min(1, edge / edges / 255) : 0

      const distance = Math.hypot(r - center, c - center) / maxDistance
      const centrality = Math.max(0, 1 - distance)
      const rawSalience =
        0.45 * skinScore(mr, mg, mb) +
        0.3 * centrality +
        0.25 * normalizedEdge

      modules.push({
        r: mr,
        g: mg,
        b: mb,
        lum: ml,
        edge: normalizedEdge,
        salience: rawSalience,
      })
      totalLum += ml
      if (rawSalience > maxSalience) maxSalience = rawSalience
    }
  }

  const normalized = modules.map((m) => ({
    r: m.r,
    g: m.g,
    b: m.b,
    lum: m.lum,
    edge: m.edge,
    salience: maxSalience > 0 ? m.salience / maxSalience : 0,
  }))

  return {
    size,
    detailFactor,
    modules: normalized,
    detail,
    averageLum: totalLum / Math.max(1, modules.length),
  }
}

/**
 * Lightweight subject-focused crop suggestion derived from the saliency map.
 * No face-detection API or external service is used; this only biases the
 * existing manual zoom/offset controls and is opt-in.
 */
export function suggestSubjectCrop(analysis: AnalyzedImage): {
  zoom: number
  offsetX: number
  offsetY: number
} {
  const { size, modules } = analysis
  let weight = 0
  let sumR = 0
  let sumC = 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const w = 0.1 + Math.pow(modules[r * size + c]?.salience ?? 0, 2)
      weight += w
      sumR += r * w
      sumC += c * w
    }
  }
  if (weight <= 0) return { zoom: 1, offsetX: 0, offsetY: 0 }

  const meanR = sumR / weight
  const meanC = sumC / weight
  let varR = 0
  let varC = 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const w = 0.1 + Math.pow(modules[r * size + c]?.salience ?? 0, 2)
      varR += w * (r - meanR) * (r - meanR)
      varC += w * (c - meanC) * (c - meanC)
    }
  }
  varR /= weight
  varC /= weight

  const spread = Math.sqrt(varR * varC) / Math.max(1, size)
  const zoom = Math.max(1.05, Math.min(2.2, 1 + spread * 3))
  const denom = Math.max(1, size - 1)
  const offsetX = Math.max(-1, Math.min(1, ((meanC / denom) - 0.5) * 2))
  const offsetY = Math.max(-1, Math.min(1, ((meanR / denom) - 0.5) * 2))
  return { zoom, offsetX, offsetY }
}
