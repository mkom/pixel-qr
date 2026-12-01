/**
 * Supported MIME types for uploaded artwork (FR-03).
 */
export const SUPPORTED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const

export type SupportedImageType = (typeof SUPPORTED_IMAGE_TYPES)[number]

/**
 * Maximum upload size in bytes (15 MB default).
 */
export const MAX_IMAGE_FILE_SIZE = 15 * 1024 * 1024

/**
 * Maximum dimension (width/height) of normalized source image in pixels.
 */
export const MAX_SOURCE_DIMENSION = 2048

/**
 * Crop and position transform for square sampling.
 */
export interface CropTransform {
  /**
   * Zoom scale: 1.0 (fit whole square crop) to 3.0 (zoom into details).
   * @default 1.0
   */
  readonly zoom: number
  /**
   * Horizontal offset ratio: -1.0 (left) to 1.0 (right).
   * @default 0.0
   */
  readonly offsetX: number
  /**
   * Vertical offset ratio: -1.0 (top) to 1.0 (bottom).
   * @default 0.0
   */
  readonly offsetY: number
}

/**
 * Visual adjustments applied to sampled modules (FR-06).
 * Values range from -100 to 100 with 0 as neutral baseline.
 */
export interface ImageAdjustments {
  readonly brightness: number
  readonly contrast: number
  readonly saturation: number
}

export interface RgbaColor {
  readonly r: number
  readonly g: number
  readonly b: number
  readonly a: number
}

/**
 * N x N module-sampled image buffer ready for QR rendering.
 */
export interface SampledImage {
  /** Size along one edge (matches QrMatrix.size). */
  readonly size: number
  /** RGBA pixel buffer of length size * size * 4. */
  readonly data: Uint8ClampedArray
  /** Get RGBA color at specific (row, col) coordinate. */
  getPixel(row: number, col: number): RgbaColor
}

/**
 * Domain error codes for the image pipeline.
 */
export type ImageErrorCode =
  | 'INVALID_FILE_TYPE'
  | 'FILE_TOO_LARGE'
  | 'IMAGE_DECODE_FAILED'

export interface ImageError {
  readonly code: ImageErrorCode
  readonly message: string
}

export type ImageOutcome<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: ImageError }
