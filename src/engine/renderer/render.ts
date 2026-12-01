import type { AnalyzedImage } from '../image/analyze'
import type { QrMatrix } from '../qr/types'
import { mapColorToStyleCss } from './palette'
import {
  CONVENTIONAL_STYLE,
  DEFAULT_DARK_ANCHOR,
  DEFAULT_LIGHT_ANCHOR,
  SAFE_STYLE,
  type RenderOptions,
  type RenderResult,
  type RenderStyle,
} from './types'

/**
 * Creates a canvas instance (HTMLCanvasElement in DOM, OffscreenCanvas in Worker).
 */
export function createCanvas(width: number, height: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height)
  }
  if (typeof document !== 'undefined') {
    const el = document.createElement('canvas')
    el.width = width
    el.height = height
    return el
  }
  // Lightweight mock for test/headless environments
  return {
    width,
    height,
    getContext: () => ({
      imageSmoothingEnabled: false,
      fillStyle: '',
      fillRect: () => {},
      drawImage: () => {},
      getImageData: () => ({ data: new Uint8ClampedArray(width * height * 4) }),
    }),
  } as unknown as HTMLCanvasElement
}

function cssColorForSample(
  r: number,
  g: number,
  b: number,
  isDark: boolean,
  style: RenderStyle,
): string {
  return mapColorToStyleCss({ r, g, b, a: 255 }, isDark, style)
}

/**
 * Renders a QR matrix to canvas with functional-region protection and
 * image-guided colour mapping for data modules.
 *
 * Encoded polarity is preserved unless an explicit, experimental `flipped`
 * set is supplied — and that set never touches functional modules.
 */
export function renderQr(
  matrix: QrMatrix,
  options?: RenderOptions,
): RenderResult {
  const scale = Math.max(1, Math.round(options?.scale ?? 10))
  const margin = Math.max(4, Math.round(options?.margin ?? 4))
  const lightAnchor = options?.lightAnchor ?? DEFAULT_LIGHT_ANCHOR
  const darkAnchor = options?.darkAnchor ?? DEFAULT_DARK_ANCHOR
  const sampledImage = options?.sampledImage
  const analysis: AnalyzedImage | undefined = options?.analysis
  const flipped = options?.flipped
  const style = options?.style ?? (sampledImage || analysis ? SAFE_STYLE : CONVENTIONAL_STYLE)
  const hasArtwork = Boolean(sampledImage || analysis) && style.mode !== 'conventional'

  const moduleCount = matrix.size
  const totalModuleCount = moduleCount + margin * 2
  const pixelSize = totalModuleCount * scale

  const canvas = createCanvas(pixelSize, pixelSize)
  const ctx = canvas.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null

  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context')
  }

  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = lightAnchor
  ctx.fillRect(0, 0, pixelSize, pixelSize)

  const useSubModules = hasArtwork && analysis !== undefined && style.subModules === 2 && analysis.detailFactor >= 2

  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      const encodedDark = matrix.isDark(r, c)
      const isFunctional = matrix.isFunctional(r, c)
      const index = r * moduleCount + c
      const isDark = !isFunctional && flipped?.has(index) ? !encodedDark : encodedDark

      const px = (margin + c) * scale
      const py = (margin + r) * scale

      if (isFunctional || !hasArtwork) {
        ctx.fillStyle = encodedDark ? darkAnchor : lightAnchor
        ctx.fillRect(px, py, scale, scale)
        continue
      }

      if (useSubModules && analysis) {
        const factor = analysis.detailFactor
        const half = factor / 2
        const sizes = [Math.floor(scale / 2), scale - Math.floor(scale / 2)]
        for (let dr = 0; dr < 2; dr++) {
          for (let dc = 0; dc < 2; dc++) {
            const hr = r * factor + Math.floor(dr * half + half / 2)
            const hc = c * factor + Math.floor(dc * half + half / 2)
            const sample = analysis.detail.getPixel(hr, hc)
            ctx.fillStyle = cssColorForSample(sample.r, sample.g, sample.b, isDark, style)
            ctx.fillRect(px + dc * sizes[0], py + dr * sizes[0], sizes[dc], sizes[dr])
          }
        }
        continue
      }

      const sample = analysis
        ? analysis.modules[index]
        : sampledImage!.getPixel(r, c)
      ctx.fillStyle = cssColorForSample(
        sample?.r ?? 128,
        sample?.g ?? 128,
        sample?.b ?? 128,
        isDark,
        style,
      )
      ctx.fillRect(px, py, scale, scale)
    }
  }

  return {
    canvas,
    width: pixelSize,
    height: pixelSize,
    moduleSize: scale,
    margin,
  }
}
