export interface SampleImage {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly draw: (ctx: CanvasRenderingContext2D, size: number) => void
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function drawPortrait(ctx: CanvasRenderingContext2D, size: number): void {
  const bg = ctx.createLinearGradient(0, 0, size, size)
  bg.addColorStop(0, '#6C7A89')
  bg.addColorStop(1, '#2F3E47')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, size, size)

  // Shoulders
  ctx.fillStyle = '#3D5A80'
  ctx.beginPath()
  ctx.ellipse(size * 0.5, size * 0.98, size * 0.42, size * 0.3, 0, 0, Math.PI * 2)
  ctx.fill()

  // Neck
  ctx.fillStyle = '#C68642'
  ctx.fillRect(size * 0.43, size * 0.6, size * 0.14, size * 0.22)

  // Hair
  ctx.fillStyle = '#2B1B12'
  ctx.beginPath()
  ctx.ellipse(size * 0.5, size * 0.4, size * 0.27, size * 0.31, 0, 0, Math.PI * 2)
  ctx.fill()

  // Face with shading
  const face = ctx.createRadialGradient(
    size * 0.42, size * 0.34, size * 0.02,
    size * 0.5, size * 0.43, size * 0.26,
  )
  face.addColorStop(0, '#F2C6A0')
  face.addColorStop(0.7, '#D89A6C')
  face.addColorStop(1, '#9C6238')
  ctx.fillStyle = face
  ctx.beginPath()
  ctx.ellipse(size * 0.5, size * 0.43, size * 0.21, size * 0.26, 0, 0, Math.PI * 2)
  ctx.fill()

  // Eyes
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.ellipse(size * 0.42, size * 0.41, size * 0.045, size * 0.025, 0, 0, Math.PI * 2)
  ctx.ellipse(size * 0.58, size * 0.41, size * 0.045, size * 0.025, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#1E1E1E'
  ctx.beginPath()
  ctx.ellipse(size * 0.42, size * 0.41, size * 0.018, size * 0.02, 0, 0, Math.PI * 2)
  ctx.ellipse(size * 0.58, size * 0.41, size * 0.018, size * 0.02, 0, 0, Math.PI * 2)
  ctx.fill()

  // Nose and mouth shading
  ctx.strokeStyle = '#A7673B'
  ctx.lineWidth = size * 0.009
  ctx.beginPath()
  ctx.moveTo(size * 0.5, size * 0.44)
  ctx.lineTo(size * 0.49, size * 0.52)
  ctx.lineTo(size * 0.52, size * 0.52)
  ctx.stroke()
  ctx.strokeStyle = '#8B3A3A'
  ctx.lineWidth = size * 0.012
  ctx.beginPath()
  ctx.arc(size * 0.5, size * 0.57, size * 0.06, 0.2, Math.PI - 0.2)
  ctx.stroke()
}

function drawHighContrast(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#101010'
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(0, i * size / 8, size, size / 16)
  }
  ctx.fillStyle = '#E63946'
  ctx.beginPath()
  ctx.arc(size * 0.5, size * 0.5, size * 0.24, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#101010'
  ctx.fillRect(size * 0.42, size * 0.42, size * 0.16, size * 0.16)
}

function drawLowLight(ctx: CanvasRenderingContext2D, size: number): void {
  const bg = ctx.createRadialGradient(size * 0.6, size * 0.4, 0, size * 0.5, size * 0.5, size * 0.75)
  bg.addColorStop(0, '#1C2A3A')
  bg.addColorStop(1, '#05070C')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, size, size)

  const glow = ctx.createRadialGradient(size * 0.62, size * 0.42, 0, size * 0.62, size * 0.42, size * 0.22)
  glow.addColorStop(0, '#FFD8A8')
  glow.addColorStop(0.5, '#C97B3C')
  glow.addColorStop(1, 'rgba(201,123,60,0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(size * 0.62, size * 0.42, size * 0.22, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#4A3428'
  ctx.beginPath()
  ctx.ellipse(size * 0.62, size * 0.52, size * 0.1, size * 0.13, 0, 0, Math.PI * 2)
  ctx.fill()
}

function drawComplex(ctx: CanvasRenderingContext2D, size: number): void {
  const rand = seededRandom(7)
  const palette = ['#264653', '#2A9D8F', '#E9C46A', '#F4A261', '#E76F51', '#8AB17D']
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)]!
    const w = size * (0.04 + rand() * 0.12)
    const h = size * (0.02 + rand() * 0.1)
    ctx.fillRect(rand() * size, rand() * size, w, h)
  }
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.arc(size * 0.5, size * 0.5, size * 0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#E63946'
  ctx.beginPath()
  ctx.arc(size * 0.5, size * 0.5, size * 0.11, 0, Math.PI * 2)
  ctx.fill()
}

function drawIllustration(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.fillStyle = '#F4EFE3'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#A8D5BA'
  ctx.fillRect(0, size * 0.65, size, size * 0.35)
  ctx.fillStyle = '#6A9C89'
  ctx.beginPath()
  ctx.moveTo(0, size * 0.65)
  ctx.lineTo(size * 0.3, size * 0.42)
  ctx.lineTo(size * 0.6, size * 0.65)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#E63946'
  ctx.fillRect(size * 0.62, size * 0.5, size * 0.22, size * 0.22)
  ctx.strokeStyle = '#1E1E1E'
  ctx.lineWidth = size * 0.012
  ctx.strokeRect(size * 0.62, size * 0.5, size * 0.22, size * 0.22)
  ctx.fillStyle = '#F8D348'
  ctx.beginPath()
  ctx.arc(size * 0.24, size * 0.24, size * 0.1, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#1E1E1E'
  ctx.stroke()
}

export const SAMPLES: readonly SampleImage[] = [
  { id: 'portrait', name: 'PORTRAIT', description: 'Shaded face — the hardest luminance test', draw: drawPortrait },
  { id: 'high-contrast', name: 'HIGH CONTRAST', description: 'Bold geometric shapes', draw: drawHighContrast },
  { id: 'low-light', name: 'LOW LIGHT', description: 'Dark scene with a small warm subject', draw: drawLowLight },
  { id: 'complex', name: 'COMPLEX BACKGROUND', description: 'Busy pattern with a central subject', draw: drawComplex },
  { id: 'illustration', name: 'ILLUSTRATION', description: 'Flat colours with clean outlines', draw: drawIllustration },
]

export function createSampleCanvas(sample: SampleImage, size = 512): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) sample.draw(ctx, size)
  return canvas
}
