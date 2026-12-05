import {
  MAX_IMAGE_FILE_SIZE,
  MAX_SOURCE_DIMENSION,
  SUPPORTED_IMAGE_TYPES,
  type ImageOutcome,
  type SupportedImageType,
} from './types'

/**
 * Validates a user-selected File against MIME type and size limits.
 */
export function validateImageFile(file: File): ImageOutcome<void> {
  if (file.size > MAX_IMAGE_FILE_SIZE) {
    return {
      ok: false,
      error: {
        code: 'FILE_TOO_LARGE',
        message: `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is 15 MB.`,
      },
    }
  }

  if (!SUPPORTED_IMAGE_TYPES.includes(file.type as SupportedImageType)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_FILE_TYPE',
        message: 'Unsupported format. Please upload a PNG, JPEG, or WebP image.',
      },
    }
  }

  return { ok: true, value: undefined }
}

/**
 * Calculates new dimensions scaled proportionally to fit within maxDimension.
 */
export function calculateFitDimensions(
  width: number,
  height: number,
  maxDimension = MAX_SOURCE_DIMENSION,
): { width: number; height: number } {
  if (width <= maxDimension && height <= maxDimension) {
    return { width, height }
  }

  const ratio = Math.min(maxDimension / width, maxDimension / height)
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  }
}

/**
 * Decodes a validated image File into an ImageBitmap or HTMLCanvasElement,
 * downscaling if larger than MAX_SOURCE_DIMENSION to protect memory.
 */
export async function loadImageFile(
  file: File,
  maxDimension = MAX_SOURCE_DIMENSION,
): Promise<ImageOutcome<ImageBitmap | HTMLCanvasElement>> {
  const validation = validateImageFile(file)
  if (!validation.ok) {
    return validation
  }

  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file)
      const { width: targetW, height: targetH } = calculateFitDimensions(
        bitmap.width,
        bitmap.height,
        maxDimension,
      )

      // Always flatten the decoded bitmap into a CPU-backed canvas. Sampling
      // straight from an ImageBitmap hits GPU texture paths whose filter
      // quality can degrade under memory pressure on mobile — the same image
      // would then sample to slightly different pixels per attempt and flip
      // final-scan validation (artwork silently dropped from exports).
      // A software canvas guarantees identical bytes on every draw.
      const canvas = document.createElement('canvas')
      canvas.width = targetW
      canvas.height = targetH
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) {
        bitmap.close()
        return {
          ok: false,
          error: {
            code: 'IMAGE_DECODE_FAILED',
            message: 'Failed to acquire 2D rendering context.',
          },
        }
      }
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(bitmap, 0, 0, targetW, targetH)
      bitmap.close()
      return { ok: true, value: canvas }
    }

    // Fallback using HTMLImageElement
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file)
      const img = new Image()

      img.onload = () => {
        URL.revokeObjectURL(objectUrl)
        const { width: targetW, height: targetH } = calculateFitDimensions(
          img.naturalWidth,
          img.naturalHeight,
          maxDimension,
        )

        const canvas = document.createElement('canvas')
        canvas.width = targetW
        canvas.height = targetH
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) {
          resolve({
            ok: false,
            error: {
              code: 'IMAGE_DECODE_FAILED',
              message: 'Failed to acquire 2D rendering context.',
            },
          })
          return
        }
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(img, 0, 0, targetW, targetH)
        resolve({ ok: true, value: canvas })
      }

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl)
        resolve({
          ok: false,
          error: {
            code: 'IMAGE_DECODE_FAILED',
            message: 'Unable to decode image file. The file may be corrupt.',
          },
        })
      }

      img.src = objectUrl
    })
  } catch (err: unknown) {
    return {
      ok: false,
      error: {
        code: 'IMAGE_DECODE_FAILED',
        message:
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while loading image.',
      },
    }
  }
}
