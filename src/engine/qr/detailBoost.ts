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

const MAX_PADDING = 1000

function buildSuffix(original: string, target: DetailTarget, zeros: number): string {
  const tag = `pixelqr=v${target}:`
  const pad = '0'.repeat(zeros)
  // URLs get a harmless fragment; arbitrary text gets a clearly visible suffix.
  return /^https?:\/\//i.test(original) ? `#${tag}${pad}` : `\n[${tag}${pad}]`
}

/**
 * Grow the payload until the encoder reaches at least `target` version at EC H.
 * Returns the actual version/size so callers never claim a boost that did not
 * happen. Never throws: returns the best achievable result.
 */
export function boostPayloadForDetail(
  rawOriginal: string,
  target: DetailTarget,
): BoostedPayload {
  const original = rawOriginal.trim()
  const base = encode(original, { ecLevel: 'H' })
  if (!base.ok) {
    return { original, payload: original, suffix: '', version: 0, size: 0 }
  }

  let best: BoostedPayload = {
    original,
    payload: original,
    suffix: '',
    version: base.value.matrix.version,
    size: base.value.matrix.size,
  }

  if (best.version >= target) return best

  for (let zeros = 1; zeros <= MAX_PADDING; zeros++) {
    const suffix = buildSuffix(original, target, zeros)
    const payload = original + suffix
    const outcome = encode(payload, { ecLevel: 'H' })
    if (!outcome.ok) break

    const matrix = outcome.value.matrix
    if (matrix.ecLevel !== 'H') continue

    best = {
      original,
      payload,
      suffix,
      version: matrix.version,
      size: matrix.size,
    }
    if (matrix.version >= target) break
  }

  return best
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
