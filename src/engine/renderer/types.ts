import type { SampledImage } from '../image/types'

/**
 * Standard fixed anchor colors in hex format.
 * Quiet zone and functional light modules use LIGHT_ANCHOR.
 * Functional dark modules use DARK_ANCHOR.
 */
export const DEFAULT_LIGHT_ANCHOR = '#F5F5F5' // Luminance ~96%
export const DEFAULT_DARK_ANCHOR = '#141414'  // Luminance ~8%

/**
 * Safe luminance bands for artistic data modules.
 * Dark modules must stay within [SAFE_DARK_MIN, SAFE_DARK_MAX].
 * Light modules must stay within [SAFE_LIGHT_MIN, SAFE_LIGHT_MAX].
 */
export const SAFE_DARK_MIN_LUM = 10
export const SAFE_DARK_MAX_LUM = 65

export const SAFE_LIGHT_MIN_LUM = 190
export const SAFE_LIGHT_MAX_LUM = 250

export type RenderModeName = 'safe' | 'adaptive' | 'experimental' | 'conventional' | 'overlay' | 'pixelart'

export interface LuminanceBand {
  readonly min: number
  readonly max: number
}

/**
 * Visual treatment for data modules. The encoded polarity is never changed;
 * only luminance band, chroma and sub-module texture are controlled.
 */
export interface RenderStyle {
  readonly mode: RenderModeName
  readonly darkBand: LuminanceBand
  readonly lightBand: LuminanceBand
  /** Multiplier on source chroma after luminance remapping. */
  readonly chromaBoost: number
  /** Fraction of anchor colour blended in for visual consistency. */
  readonly anchorBlend: number
  /** 1 = flat module, 2 = 2x2 sub-module tiling with detail samples. */
  readonly subModules: 1 | 2
}

/** Conservative baseline: wide polarity gap, hue preserved. */
export const SAFE_STYLE: RenderStyle = {
  mode: 'safe',
  darkBand: { min: 20, max: 78 },
  lightBand: { min: 180, max: 245 },
  chromaBoost: 0.75,
  anchorBlend: 0.12,
  subModules: 1,
}

/** Conventional fallback: fixed anchors for every module. */
export const CONVENTIONAL_STYLE: RenderStyle = {
  mode: 'conventional',
  darkBand: { min: 10, max: 30 },
  lightBand: { min: 235, max: 255 },
  chromaBoost: 0,
  anchorBlend: 1,
  subModules: 1,
}

export interface RenderOptions {
  /**
   * Scale factor in pixels per module (must be positive integer).
   * @default 10
   */
  readonly scale?: number

  /**
   * Quiet zone margin in module counts (standard QR specification requires >= 4).
   * @default 4
   */
  readonly margin?: number

  /**
   * Light anchor color (for quiet zone, light functional patterns).
   * @default DEFAULT_LIGHT_ANCHOR
   */
  readonly lightAnchor?: string

  /**
   * Dark anchor color (for dark functional patterns: finder, timing, alignment, etc).
   * @default DEFAULT_DARK_ANCHOR
   */
  readonly darkAnchor?: string

  /**
   * Optional sampled artwork to blend with data modules.
   * If omitted, conventional high-contrast QR code is rendered.
   */
  readonly sampledImage?: SampledImage

  /**
   * Richer analysis output. Takes precedence over `sampledImage` when present
   * and enables sub-module texture and saliency-aware styling.
   */
  readonly analysis?: import('../image/analyze').AnalyzedImage

  /** Data-module indices whose polarity has been flipped (experimental only). */
  readonly flipped?: ReadonlySet<number>

  /** Style controlling luminance bands, chroma and sub-modules. */
  readonly style?: RenderStyle
}

export interface RenderResult {
  readonly canvas: HTMLCanvasElement | OffscreenCanvas
  readonly width: number
  readonly height: number
  readonly moduleSize: number
  readonly margin: number
}
