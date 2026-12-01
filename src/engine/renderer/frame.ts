import { createCanvas } from './render'

/** Frame baked into the final canvas so preview and exported PNG match. */
export type FrameMode = 'none' | 'card' | 'stamp'

export interface FrameOptions {
  /** Perforations per side. Defaults to 12. */
  readonly holeCount?: number
  readonly paperColor?: string
  readonly borderColor?: string
  readonly shadowColor?: string
  /**
   * Fill for the perforations. Omit for true transparency (the dark stage
   * makes them read exactly like the reference stamp).
   */
  readonly holeFill?: string
}

export interface FramedCanvas {
  readonly canvas: HTMLCanvasElement | OffscreenCanvas
  readonly width: number
  readonly height: number
}

interface Geometry {
  readonly band: number
  readonly border: number
  readonly shadow: number
}

function geometryFor(moduleSize: number, frame: Exclude<FrameMode, 'none'>): Geometry {
  const module = Math.max(1, moduleSize)
  if (frame === 'card') {
    return {
      band: Math.round(module * 1.5),
      border: Math.max(1, Math.round(module * 0.4)),
      shadow: Math.max(1, Math.round(module * 0.5)),
    }
  }
  return {
    band: Math.max(1, Math.round(module)),
    border: 0,
    shadow: 0,
  }
}

type FrameContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/**
 * `getContext('2d')` on a `HTMLCanvasElement | OffscreenCanvas` union is typed
 * as the generic `RenderingContext` by TypeScript 6 (which also includes
 * `GPUCanvasContext`). Narrow it to a real 2D context.
 */
function getFrameContext(canvas: HTMLCanvasElement | OffscreenCanvas): FrameContext {
  const ctx = canvas.getContext('2d') as unknown as FrameContext | null
  if (!ctx) throw new Error('Failed to acquire 2D context for frame rendering')
  return ctx
}

interface Hole {
  readonly x: number
  readonly y: number
}

function perforations(size: number, count: number): Hole[] {
  const holes: Hole[] = []
  const pitch = size / Math.max(1, count)
  for (let i = 0; i < count; i++) {
    const center = pitch * (i + 0.5)
    holes.push(
      { x: center, y: 0 },
      { x: center, y: size },
      { x: 0, y: center },
      { x: size, y: center },
    )
  }
  return holes
}

/**
 * Wraps a QR canvas in a decorative paper frame.
 *
 * The frame lives entirely outside the source canvas, so the QR quiet zone is
 * never touched and the decoder still sees the exact same symbol.
 */
export function applyFrame(
  source: HTMLCanvasElement,
  moduleSize: number,
  frame: FrameMode,
  options: FrameOptions = {},
): FramedCanvas {
  if (frame === 'none') {
    return { canvas: source, width: source.width, height: source.height }
  }

  const geometry = geometryFor(moduleSize, frame)
  const paperSize = source.width + geometry.band * 2
  const totalSize = paperSize + geometry.shadow
  const canvas = createCanvas(totalSize, totalSize)
  const ctx = getFrameContext(canvas)

  ctx.imageSmoothingEnabled = false

  if (frame === 'card') {
    if (geometry.shadow > 0) {
      ctx.fillStyle = options.shadowColor ?? '#1E1E1E'
      ctx.fillRect(geometry.shadow, geometry.shadow, paperSize, paperSize)
    }
    ctx.fillStyle = options.paperColor ?? '#FFFFFF'
    ctx.fillRect(0, 0, paperSize, paperSize)
    ctx.drawImage(source, geometry.band, geometry.band)

    if (geometry.border > 0) {
      ctx.strokeStyle = options.borderColor ?? '#1E1E1E'
      ctx.lineWidth = geometry.border
      const half = geometry.border / 2
      ctx.strokeRect(half, half, paperSize - geometry.border, paperSize - geometry.border)
    }
  } else {
    ctx.fillStyle = options.paperColor ?? '#FFFFFF'
    ctx.fillRect(0, 0, paperSize, paperSize)
    ctx.drawImage(source, geometry.band, geometry.band)

    const count = Math.max(1, Math.round(options.holeCount ?? 12))
    const radius = Math.max(
      1,
      Math.min(geometry.band * 0.9, (paperSize / count) * 0.42),
    )
    const holes = perforations(paperSize, count)
    const punch = !options.holeFill

    if (punch) {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = '#000000'
    } else {
      ctx.fillStyle = options.holeFill!
    }

    for (const hole of holes) {
      ctx.beginPath()
      ctx.arc(hole.x, hole.y, radius, 0, Math.PI * 2)
      ctx.fill()
    }

    if (punch) ctx.globalCompositeOperation = 'source-over'
  }

  return { canvas, width: totalSize, height: totalSize }
}
