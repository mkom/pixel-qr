import QRCode from 'qrcode'
import type {
  EcLevel,
  EncodeOptions,
  EncodeOutcome,
  QrMatrix,
} from './types'

// ---- EC level helpers -------------------------------------------------------

/** Map library's bit field back to our string union. */
const EC_BIT_TO_LEVEL: Record<number, EcLevel> = {
  0: 'M',
  1: 'L',
  2: 'H',
  3: 'Q',
}

/** Degradation order: try H first, then Q, M, L. */
const EC_DEGRADE_ORDER: readonly EcLevel[] = ['H', 'Q', 'M', 'L'] as const

// ---- Matrix adapter ---------------------------------------------------------

function wrapMatrix(
  raw: QRCode.QRCode,
): QrMatrix {
  const modules = raw.modules
  const size = modules.size
  const version = raw.version
  const ecLevel = EC_BIT_TO_LEVEL[raw.errorCorrectionLevel.bit] ?? 'M'
  const maskPattern = raw.maskPattern ?? 0

  return {
    size,
    version,
    ecLevel,
    maskPattern,
    isDark(row: number, col: number): boolean {
      return !!modules.get(row, col)
    },
    isFunctional(row: number, col: number): boolean {
      return !!modules.isReserved(row, col)
    },
  }
}

// ---- Error detection --------------------------------------------------------

function isCapacityError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  const m = err.message
  return (
    m.includes('too big to be stored') ||
    m.includes('cannot contain this amount of data')
  )
}

// ---- Public API -------------------------------------------------------------

/**
 * Normalize payload: trim whitespace, reject empty.
 * Intentionally does NOT auto-prefix https:// (FR-01).
 */
function normalizePayload(raw: string): string {
  return raw.trim()
}

/**
 * Encode a payload into a QR matrix.
 *
 * - Version is always auto-selected (smallest that fits).
 * - EC level auto-degrades from the requested level if the payload is too
 *   large at that level (H → Q → M → L), with the result flagging degradation.
 * - Never throws; returns a discriminated union.
 */
export function encode(
  rawPayload: string,
  options?: EncodeOptions,
): EncodeOutcome {
  const payload = normalizePayload(rawPayload)

  if (payload.length === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_PAYLOAD',
        message: 'Please enter a URL or text to encode.',
      },
    }
  }

  const requested: EcLevel = options?.ecLevel ?? 'H'

  // Build degradation chain starting from the requested level.
  const startIdx = EC_DEGRADE_ORDER.indexOf(requested)
  const levels = EC_DEGRADE_ORDER.slice(startIdx)

  for (const level of levels) {
    try {
      const raw = QRCode.create(payload, {
        errorCorrectionLevel: level,
        ...(options?.version ? { version: options.version } : {}),
      })
      return {
        ok: true,
        value: {
          matrix: wrapMatrix(raw),
          ecDegraded: level !== requested,
          ecRequested: requested,
        },
      }
    } catch (err: unknown) {
      // If it's a capacity error and there's a lower EC level to try, continue.
      if (isCapacityError(err)) continue

      // Non-capacity error: bail out immediately.
      return {
        ok: false,
        error: {
          code: 'ENCODE_FAILED',
          message:
            err instanceof Error
              ? err.message
              : 'An unexpected error occurred during QR encoding.',
        },
      }
    }
  }

  // All EC levels exhausted — payload genuinely too large for QR.
  return {
    ok: false,
    error: {
      code: 'PAYLOAD_TOO_LARGE',
      message:
        'This text is too long to fit in a QR code, even at the lowest error correction. Try shortening it.',
    },
  }
}