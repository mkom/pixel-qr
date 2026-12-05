import { encode } from './encode'

/**
 * QR version is determined by payload length + EC level; it cannot be set
 * directly. To obtain a larger matrix (more modules for the artwork) we
 * append a deterministic, visible suffix and validate the FULL string.
 *
 * This is opt-in only: the original text remains a prefix of the decoded
 * payload, and the UI must show the exact string that will be encoded.
 */
export type DetailTarget = 7 | 10 | 15

export interface BoostedPayload {
  readonly original: string
  /** Exact string that is encoded and compared during validation. */
  readonly payload: string
  /** Suffix appended to `original` (empty when no boost was needed). */
  readonly suffix: string
  /** Version actually achieved (may be below target if capacity is exhausted). */
  readonly version: number
  readonly size: number
}

export type DetailChoice = DetailTarget | 0

/**
 * Force a target QR version without changing the payload.
 * Returns no suffix and reports the actual version/size.
 */
export function boostPayloadForDetail(
  rawOriginal: string,
  target: DetailTarget,
): BoostedPayload {
  const original = rawOriginal.trim()
  const outcome = encode(original, { ecLevel: 'H', version: target })
  if (!outcome.ok) {
    return { original, payload: original, suffix: '', version: 0, size: 0 }
  }

  const matrix = outcome.value.matrix
  return {
    original,
    payload: original,
    suffix: '',
    version: matrix.version,
    size: matrix.size,
  }
}

/** Resolve the exact payload for a detail choice (0 = no padding). */
export function resolvePayload(raw: string, choice: DetailChoice): BoostedPayload {
  if (choice === 0) {
    const original = raw.trim()
    const outcome = encode(original, { ecLevel: 'H' })
    return {
      original,
      payload: original,
      suffix: '',
      version: outcome.ok ? outcome.value.matrix.version : 0,
      size: outcome.ok ? outcome.value.matrix.size : 0,
    }
  }
  return boostPayloadForDetail(raw, choice)
}
