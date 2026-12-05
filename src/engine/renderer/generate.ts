import type { AnalyzedImage } from '../image/analyze'
import type { SampledImage } from '../image/types'
import type { QrMatrix } from '../qr/types'
import {
  validateCanvasAnySize,
  validateCanvasMulti,
  type ValidationResult,
} from '../validation/decode'
import { applyFrame, type FrameMode } from './frame'
import { buildAdaptiveStyles, rankFlips, scoreFidelity } from './modes'
import {
  OVERLAY_MODES,
  OVERLAY_STYLES,
  overlayReportStyle,
  renderImageFirst,
  type OverlayMode,
  type PixelArtImage,
} from './overlay'
import {
  PIXEL_PRESET_ORDER,
  PIXEL_PRESETS,
  renderPixelArtQr,
  type PixelArtImage as PixelArtSource,
  type PixelArtPreset,
} from './pixelArt'
import { renderQr } from './render'
import {
  CONVENTIONAL_STYLE,
  SAFE_STYLE,
  type RenderModeName,
  type RenderStyle,
} from './types'

export type GenerationMode = RenderModeName

export interface GenerateOptions {
  readonly matrix: QrMatrix
  /** Exact full payload to compare against after decoding. */
  readonly payload: string
  readonly mode: GenerationMode
  readonly analysis?: AnalyzedImage
  readonly sampledImage?: SampledImage
  /** High-key pixel-art base required by the image-first overlay mode. */
  readonly pixelArt?: PixelArtImage
  /** Median-cut pixel-art image required by the pixelart mode. */
  readonly pixelArtSource?: PixelArtSource
  /** Starting preset for the pixelart mode. */
  readonly pixelArtPreset?: PixelArtPreset
  readonly scale?: number
  readonly margin?: number
  /** Validation runs on a dedicated render, independent of preview size. */
  readonly validationScale?: number
  /** Also decode the exact final-size canvas (used before PNG export). */
  readonly validateFinal?: boolean
  /** Decorative paper frame baked into the returned canvas. */
  readonly frame?: FrameMode
}

export interface GenerationResult {
  readonly canvas: HTMLCanvasElement
  readonly width: number
  readonly height: number
  readonly moduleSize: number
  readonly margin: number
  /** Mode that actually produced the accepted output. */
  readonly mode: RenderModeName
  readonly style: RenderStyle
  readonly validation: ValidationResult
  readonly overlayStyle?: OverlayMode
  readonly pixelPreset?: PixelArtPreset
  readonly flipped: ReadonlySet<number>
  readonly flippedCount: number
  readonly attempts: number
  readonly experimental: boolean
  readonly fallbackUsed: boolean
  readonly elapsedMs: number
  /** Frame actually baked into `canvas`. */
  readonly frame?: FrameMode
}

function toHtmlCanvas(source: HTMLCanvasElement | OffscreenCanvas): HTMLCanvasElement {
  if (typeof HTMLCanvasElement !== 'undefined' && source instanceof HTMLCanvasElement) {
    return source
  }
  const el = document.createElement('canvas')
  el.width = source.width
  el.height = source.height
  const ctx = el.getContext('2d')
  // A missing context would silently produce a blank canvas (and a blank
  // export). Fail loudly instead so the caller can surface the error.
  if (!ctx) throw new Error('Failed to acquire 2D context for canvas conversion')
  ctx.drawImage(source as CanvasImageSource, 0, 0)
  return el
}

interface Candidate {
  readonly render: () => HTMLCanvasElement
  readonly validation?: ValidationResult
  readonly style: RenderStyle
  readonly mode: RenderModeName
  readonly experimental: boolean
  readonly overlayStyle?: OverlayMode
  readonly pixelPreset?: PixelArtPreset
  readonly flipped: ReadonlySet<number>
}

/**
 * Builds, validates and selects a rendering. The decoder — not a visual
 * heuristic — decides whether a candidate is acceptable.
 *
 * Fallback order: requested artistic mode -> progressively safer variants of
 * that mode -> conventional.
 */
export function generateQr(options: GenerateOptions): GenerationResult {
  const started = performance.now()
  const {
    matrix,
    payload,
    mode,
    analysis,
    sampledImage,
    pixelArt,
    pixelArtSource,
    pixelArtPreset,
    margin = 4,
    validationScale = 8,
  } = options
  const hasArtwork = Boolean(analysis || sampledImage || pixelArt || pixelArtSource)
  // Never upscale before decoding: nearest-neighbour upscaling creates uneven
  // module boundaries and produces false validation failures.
  const totalModules = matrix.size + margin * 2
  const validationWidth = Math.min(600, validationScale * totalModules)
  const validationK = Math.max(4, Math.floor(validationWidth / totalModules))
  // Whole-module widths avoid sampling on half modules after nearest-neighbour
  // downscaling, which previously produced false negatives at high versions.
  const validationSizes = [
    totalModules * validationK,
    totalModules * Math.max(4, validationK - 2),
  ] as const

  const check = (canvas: HTMLCanvasElement): ValidationResult =>
    validateCanvasMulti(canvas, payload, validationSizes)

  const normalRender = (
    style: RenderStyle,
    flipped?: ReadonlySet<number>,
    scale = validationScale,
  ): HTMLCanvasElement => {
    const rendered = renderQr(matrix, {
      scale,
      margin,
      analysis,
      sampledImage,
      style,
      flipped,
    })
    return toHtmlCanvas(rendered.canvas)
  }

  const overlayRender = (name: OverlayMode, scale = validationScale): HTMLCanvasElement => {
    if (!pixelArt) throw new Error('Pixel-art base is required for overlay rendering')
    const rendered = renderImageFirst(matrix, pixelArt, OVERLAY_STYLES[name], scale, margin)
    return toHtmlCanvas(rendered.canvas)
  }

  const pixelRender = (preset: PixelArtPreset, scale = validationScale): HTMLCanvasElement => {
    if (!pixelArtSource) throw new Error('Pixel-art source is required for pixelart rendering')
    const rendered = renderPixelArtQr(matrix, pixelArtSource, PIXEL_PRESETS[preset], scale, margin)
    return toHtmlCanvas(rendered.canvas)
  }

  const candidates: Candidate[] = []
  const push = (candidate: Omit<Candidate, 'flipped'> & { flipped?: ReadonlySet<number> }) => {
    candidates.push({ ...candidate, flipped: candidate.flipped ?? new Set<number>() })
  }
  let failedPixelPreview: { candidate: Candidate; validation: ValidationResult } | null = null

  if (hasArtwork && mode !== 'conventional') {
    if (mode === 'safe') {
      push({
        render: () => normalRender(SAFE_STYLE),
        style: SAFE_STYLE,
        mode: 'safe',
        experimental: false,
      })
    } else if (mode === 'adaptive' || mode === 'experimental') {
      const ranked = buildAdaptiveStyles()
        .map((style) => ({
          style,
          score: analysis ? scoreFidelity(matrix, analysis, style) : 0,
        }))
        .sort((a, b) => b.score - a.score)
        .map((entry) => entry.style)
      const bestAdaptive = ranked[0] ?? SAFE_STYLE

      if (mode === 'experimental' && analysis) {
        const rankedFlips = rankFlips(matrix, analysis, bestAdaptive)
        let dataCount = 0
        for (let r = 0; r < matrix.size; r++) {
          for (let c = 0; c < matrix.size; c++) {
            if (!matrix.isFunctional(r, c)) dataCount++
          }
        }
        for (const ratio of [0.03, 0.02, 0.01]) {
          const budget = Math.max(1, Math.floor(dataCount * ratio))
          if (rankedFlips.length < budget) continue
          const flipped = new Set(rankedFlips.slice(0, budget))
          const style = { ...bestAdaptive, mode: 'experimental' as const, subModules: 2 as const }
          push({
            render: () => normalRender(style, flipped),
            style,
            flipped,
            mode: 'experimental',
            experimental: true,
          })
        }
        push({
          render: () => normalRender(bestAdaptive),
          style: bestAdaptive,
          mode: 'adaptive',
          experimental: false,
        })
      } else {
        for (const style of ranked.slice(0, 4)) {
          push({
            render: () => normalRender(style),
            style,
            mode: 'adaptive',
            experimental: false,
          })
        }
      }
      push({
        render: () => normalRender(SAFE_STYLE),
        style: SAFE_STYLE,
        mode: 'safe',
        experimental: false,
      })
    } else if (mode === 'overlay' && pixelArt) {
      // Least intrusive first; the first decoder-valid candidate wins.
      for (const name of OVERLAY_MODES) {
        push({
          render: () => overlayRender(name),
          style: overlayReportStyle(OVERLAY_STYLES[name]),
          mode: 'overlay',
          overlayStyle: name,
          experimental: false,
        })
      }
    } else if (mode === 'pixelart' && pixelArtSource) {
      // Presets are ordered by detail: richest that decodes wins.
      const order = pixelArtPreset && PIXEL_PRESET_ORDER.includes(pixelArtPreset)
        ? [pixelArtPreset, ...PIXEL_PRESET_ORDER.filter((p) => p !== pixelArtPreset)]
        : PIXEL_PRESET_ORDER
      for (const presetId of order) {
        const preset = PIXEL_PRESETS[presetId]
        push({
          render: () => pixelRender(presetId),
          style: {
            mode: 'pixelart',
            darkBand: preset.darkBand,
            lightBand: preset.lightBand,
            chromaBoost: 1,
            anchorBlend: 0,
            subModules: 1,
          },
          mode: 'pixelart',
          pixelPreset: presetId,
          experimental: false,
        })
      }
    }
  }

  let chosen: Candidate | null = null
  let attempts = 0
  for (const candidate of candidates) {
    attempts++
    const validation = check(candidate.render())
    if (validation.status === 'valid') {
      chosen = { ...candidate, validation }
      break
    }
    if (
      mode === 'pixelart' &&
      !options.validateFinal &&
      !failedPixelPreview &&
      validation.status === 'failed'
    ) {
      failedPixelPreview = { candidate, validation }
    }
  }

  let fallbackUsed = false
  if (!chosen && failedPixelPreview) {
    chosen = {
      ...failedPixelPreview.candidate,
      validation: failedPixelPreview.validation,
    }
  } else if (!chosen) {
    // An explicitly requested conventional QR is not a fallback.
    fallbackUsed = mode !== 'conventional'
    attempts++
    const validation = check(normalRender(CONVENTIONAL_STYLE))
    chosen = {
      render: () => normalRender(CONVENTIONAL_STYLE),
      style: CONVENTIONAL_STYLE,
      validation,
      mode: 'conventional',
      experimental: false,
      flipped: new Set<number>(),
    }
  }

  const finalScale = Math.max(1, Math.round(options.scale ?? 10))
  let render = chosen.overlayStyle
    ? renderImageFirst(matrix, pixelArt!, OVERLAY_STYLES[chosen.overlayStyle], finalScale, margin)
    : chosen.pixelPreset && pixelArtSource
      ? renderPixelArtQr(matrix, pixelArtSource, PIXEL_PRESETS[chosen.pixelPreset], finalScale, margin)
      : renderQr(matrix, {
          scale: finalScale,
          margin,
          analysis,
          sampledImage,
          style: chosen.style,
          flipped: chosen.flipped,
        })

  let finalCanvas = toHtmlCanvas(render.canvas)
  let finalValidation = chosen.validation!
  let finalMode = chosen.mode
  let finalStyle = chosen.style
  let finalOverlayStyle = chosen.overlayStyle
  let finalPixelPreset = chosen.pixelPreset
  let finalFallback = fallbackUsed

  const sourceWidth = finalCanvas.width
  const sizesFor = (width: number) => {
    const k = Math.max(4, Math.floor(Math.min(600, width) / totalModules))
    return [totalModules * k, totalModules * Math.max(4, k - 2)] as const
  }
  // Lenient retry ladder: export-size, preview-size and smaller sampling
  // grids. A single missed decode at one grid must not strip the artwork.
  const lenientSizesFor = (width: number) => {
    const ladder = [
      totalModules * 12,
      totalModules * 10,
      totalModules * 8,
      totalModules * 6,
      totalModules * 4,
    ]
    return [...new Set([...sizesFor(width), ...ladder])]
  }

  /**
   * Strict final-size decode first; on a miss, accept the artwork when ANY
   * other sampling grid still decodes the exact payload. Falls back to the
   * conventional symbol only when the artwork truly fails everywhere.
   */
  function validateFinalArtwork(canvas: HTMLCanvasElement): ValidationResult {
    const strict = validateCanvasMulti(canvas, payload, sizesFor(sourceWidth))
    if (strict.status === 'valid') return strict
    const lenient = validateCanvasAnySize(canvas, payload, lenientSizesFor(sourceWidth))
    return lenient.status === 'valid' ? lenient : strict
  }

  function fallbackToConventional(): void {
    render = renderQr(matrix, { scale: finalScale, margin, style: CONVENTIONAL_STYLE })
    finalCanvas = toHtmlCanvas(render.canvas)
    finalValidation = validateCanvasMulti(finalCanvas, payload, sizesFor(sourceWidth))
    finalMode = 'conventional'
    finalStyle = CONVENTIONAL_STYLE
    finalOverlayStyle = undefined
    finalPixelPreset = undefined
    finalFallback = true
  }

  // The preview validation uses a dedicated check render. Before export we
  // also decode the exact final-size pixels; a single missed grid retries at
  // other sizes (artwork kept) before falling back to the conventional symbol.
  if (options.validateFinal) {
    finalValidation = validateFinalArtwork(finalCanvas)
    if (finalValidation.status !== 'valid') fallbackToConventional()
  }

  const frame = options.frame ?? 'none'
  let framed = applyFrame(finalCanvas, render.moduleSize, frame)
  let output = toHtmlCanvas(framed.canvas)

  // The frame is part of the exported pixels, so validate the real output —
  // not just the bare QR. A failed decode falls back to a framed conventional
  // symbol, never to a frame-less PNG.
  if (options.validateFinal) {
    finalValidation = validateFinalArtwork(output)
    if (finalValidation.status !== 'valid') {
      fallbackToConventional()
      framed = applyFrame(finalCanvas, render.moduleSize, frame)
      output = toHtmlCanvas(framed.canvas)
      finalValidation = validateFinalArtwork(output)
    }
  }

  return {
    canvas: output,
    width: framed.width,
    height: framed.height,
    moduleSize: render.moduleSize,
    margin: render.margin,
    mode: finalMode,
    style: finalStyle,
    overlayStyle: finalOverlayStyle,
    pixelPreset: finalPixelPreset,
    validation: finalValidation,
    flipped: chosen.flipped,
    flippedCount: chosen.flipped.size,
    attempts,
    experimental: finalMode === chosen.mode && chosen.experimental,
    fallbackUsed: finalFallback,
    elapsedMs: performance.now() - started,
    frame,
  }
}
