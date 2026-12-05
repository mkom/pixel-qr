/**
 * Error correction level identifiers.
 * No enum — tsconfig has erasableSyntaxOnly: true.
 */

export type EcLevel = 'L' | 'M' | 'Q' | 'H';

/**
 * Read-only view of a QR code matrix.
 * Engine consumers use this; they never touch the qrcode library directly.
 */
export interface QrMatrix {
  /** Number of modules per side (always 4 × version + 17). */
  readonly size: number
  /** QR version (1–40). */
  readonly version: number
  /** Error correction level actually used (may differ from requested if auto-degraded). */
  readonly ecLevel: EcLevel
  /** Mask pattern applied (0–7). */
  readonly maskPattern: number

  /**
   * Whether the module at (row, col) is dark.
   * This is the encoded polarity — it must NEVER be flipped by the renderer.
   */
  isDark(row: number, col: number): boolean

  /**
   * Whether the module at (row, col) is a functional pattern
   * (finder, separator, timing, alignment, format info, version info, dark module).
   * Functional modules must be rendered with fixed anchors — no image sampling.
   */
  isFunctional(row: number, col: number): boolean
}

/**
 * Encode options. Version is intentionally omitted — always auto-selected
 * to get the smallest symbol that fits the data at the requested EC level.
 */
export interface EncodeOptions {
  /**
   * Requested error correction level.
   * If the payload doesn't fit at this level, the encoder auto-degrades
   * (H → Q → M → L) and reports which level was actually used.
   * @default 'H'
   */
  ecLevel?: EcLevel
  /**
   * Force a specific QR version (1–40). The payload remains unchanged.
   * If it does not fit, the encoder may degrade EC level or report failure.
   */
  version?: number
}

/**
 * Successful encode result.
 */
export interface EncodeResult {
  matrix: QrMatrix
  /** Whether the EC level was degraded from the requested level. */
  ecDegraded: boolean
  /** The EC level that was originally requested. */
  ecRequested: EcLevel
}

/**
 * Domain errors from the encode step.
 */
export type EncodeErrorCode =
  | 'EMPTY_PAYLOAD'
  | 'PAYLOAD_TOO_LARGE'
  | 'ENCODE_FAILED'

export interface EncodeError {
  code: EncodeErrorCode
  message: string
}

export type EncodeOutcome =
  | { ok: true; value: EncodeResult }
  | { ok: false; error: EncodeError }