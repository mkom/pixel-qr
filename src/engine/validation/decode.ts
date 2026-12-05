import { BrowserQRCodeReader } from '@zxing/browser'

export type ValidationStatus =
  | 'untested'
  | 'checking'
  | 'valid'
  | 'failed'
  | 'error'

export interface ValidationResult {
  readonly status: ValidationStatus
  readonly decodedText?: string
  readonly matchesPayload: boolean
  readonly errorMessage?: string
  /** Pixel widths actually decoded (canvas is square). */
  readonly checkedSizes?: readonly number[]
  readonly elapsedMs?: number
}

let readerInstance: BrowserQRCodeReader | null = null

function getReader(): BrowserQRCodeReader {
  if (!readerInstance) {
    readerInstance = new BrowserQRCodeReader()
  }
  return readerInstance
}

function downscaleTo(source: HTMLCanvasElement, width: number): HTMLCanvasElement {
  const downscaled = document.createElement('canvas')
  downscaled.width = width
  downscaled.height = width
  const ctx = downscaled.getContext('2d')
  if (ctx) {
    // Nearest-neighbour: never blur module boundaries before sampling.
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(source, 0, 0, width, width)
  }
  return downscaled
}

function decodeAtSize(
  canvas: HTMLCanvasElement,
  width: number,
): { text?: string; error?: string } {
  try {
    const target = canvas.width === width ? canvas : downscaleTo(canvas, width)
    return { text: getReader().decodeFromCanvas(target).getText() }
  } catch (err: unknown) {
    return {
      error: err instanceof Error ? err.message : 'Failed to detect or decode QR code',
    }
  }
}

/**
 * Decodes the rendered canvas at one or more resolutions and requires an
 * exact payload match at every one. Multiple sizes reduce the chance of a
 * result that only passes a single convenient sampling grid.
 */
export function validateCanvasMulti(
  canvas: HTMLCanvasElement,
  expectedPayload: string,
  sizes: readonly number[] = [400],
): ValidationResult {
  const started = performance.now()
  const normalizedExpected = expectedPayload.trim()
  const checkedSizes = [...new Set(sizes.map((s) => Math.max(32, Math.round(s))))]

  if (normalizedExpected.length === 0) {
    return {
      status: 'error',
      matchesPayload: false,
      errorMessage: 'Payload is empty',
      checkedSizes,
    }
  }

  for (const size of checkedSizes) {
    const outcome = decodeAtSize(canvas, size)
    if (outcome.error) {
      return {
        status: 'failed',
        matchesPayload: false,
        errorMessage: outcome.error,
        checkedSizes,
        elapsedMs: performance.now() - started,
      }
    }
    if (outcome.text !== normalizedExpected) {
      return {
        status: 'failed',
        matchesPayload: false,
        decodedText: outcome.text,
        errorMessage: 'Decoded text does not match intended payload',
        checkedSizes,
        elapsedMs: performance.now() - started,
      }
    }
  }

  return {
    status: 'valid',
    matchesPayload: true,
    checkedSizes,
    elapsedMs: performance.now() - started,
  }
}

/**
 * Lenient variant used before export fallback: passes when ANY requested
 * size decodes the exact payload. Mobile GPU rasterization can degrade
 * smoothing quality on a first render, flipping a single-size decode —
 * one passing size proves the artwork symbol is scannable, and stripping
 * the artwork over it would throw away a working QR.
 */
export function validateCanvasAnySize(
  canvas: HTMLCanvasElement,
  expectedPayload: string,
  sizes: readonly number[] = [400],
): ValidationResult {
  const started = performance.now()
  const normalizedExpected = expectedPayload.trim()
  const checkedSizes = [...new Set(sizes.map((s) => Math.max(32, Math.round(s))))]

  if (normalizedExpected.length === 0) {
    return {
      status: 'error',
      matchesPayload: false,
      errorMessage: 'Payload is empty',
      checkedSizes,
    }
  }

  let lastFailure: { text?: string; error?: string } = { error: 'No size was checked' }
  for (const size of checkedSizes) {
    const outcome = decodeAtSize(canvas, size)
    if (outcome.text === normalizedExpected) {
      return {
        status: 'valid',
        matchesPayload: true,
        checkedSizes,
        elapsedMs: performance.now() - started,
      }
    }
    lastFailure = outcome
  }

  return {
    status: 'failed',
    matchesPayload: false,
    decodedText: lastFailure.text,
    errorMessage: lastFailure.error ?? 'Decoded text does not match intended payload at any checked size',
    checkedSizes,
    elapsedMs: performance.now() - started,
  }
}

/**
 * Backwards-compatible single-size validation (~400 px, which matches
 * typical scanner sampling density for versions up to ~40).
 */
export async function validateCanvas(
  canvas: HTMLCanvasElement,
  expectedPayload: string,
): Promise<ValidationResult> {
  return validateCanvasMulti(canvas, expectedPayload, [400])
}
