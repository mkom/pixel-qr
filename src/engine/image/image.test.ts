import { describe, expect, it } from 'vitest'
import { applyAdjustments } from './adjust'
import { calculateFitDimensions, validateImageFile } from './load'
import { calculateSourceCrop, createSampledImage } from './sample'
import {
  MAX_IMAGE_FILE_SIZE,
  type ImageAdjustments,
} from './types'

// ---- File validation & sizing -----------------------------------------------

describe('validateImageFile', () => {
  it('accepts valid PNG, JPEG, and WebP files within 15 MB', () => {
    const png = new File(['dummy'], 'test.png', { type: 'image/png' })
    const jpeg = new File(['dummy'], 'test.jpg', { type: 'image/jpeg' })
    const webp = new File(['dummy'], 'test.webp', { type: 'image/webp' })

    expect(validateImageFile(png).ok).toBe(true)
    expect(validateImageFile(jpeg).ok).toBe(true)
    expect(validateImageFile(webp).ok).toBe(true)
  })

  it('rejects unsupported file formats', () => {
    const svg = new File(['<svg></svg>'], 'test.svg', { type: 'image/svg+xml' })
    const gif = new File(['gif'], 'test.gif', { type: 'image/gif' })
    const text = new File(['text'], 'test.txt', { type: 'text/plain' })

    const res = validateImageFile(svg)
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_FILE_TYPE')
    }

    expect(validateImageFile(gif).ok).toBe(false)
    expect(validateImageFile(text).ok).toBe(false)
  })

  it('rejects files larger than 15 MB', () => {
    const largeFile = new File([''], 'big.png', { type: 'image/png' })
    Object.defineProperty(largeFile, 'size', { value: MAX_IMAGE_FILE_SIZE + 1024 })

    const res = validateImageFile(largeFile)
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.error.code).toBe('FILE_TOO_LARGE')
    }
  })
})

describe('calculateFitDimensions', () => {
  it('keeps dimensions unchanged if within maxDimension', () => {
    expect(calculateFitDimensions(800, 600, 2048)).toEqual({ width: 800, height: 600 })
    expect(calculateFitDimensions(2048, 2048, 2048)).toEqual({ width: 2048, height: 2048 })
  })

  it('downscales proportionally when width exceeds maxDimension', () => {
    const { width, height } = calculateFitDimensions(4000, 2000, 2048)
    expect(width).toBe(2048)
    expect(height).toBe(1024)
  })

  it('downscales proportionally when height exceeds maxDimension', () => {
    const { width, height } = calculateFitDimensions(1000, 3000, 2048)
    expect(height).toBe(2048)
    expect(width).toBe(683)
  })
})

// ---- Crop & Sampling Geometry ----------------------------------------------

describe('calculateSourceCrop', () => {
  it('computes centered square crop when zoom is 1 and offsets are 0', () => {
    // Landscape source: 1200 x 800 -> 800 x 800 centered at x = 200
    const cropLandscape = calculateSourceCrop(1200, 800, {
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    })
    expect(cropLandscape).toEqual({
      sx: 200,
      sy: 0,
      sWidth: 800,
      sHeight: 800,
    })

    // Portrait source: 600 x 900 -> 600 x 600 centered at y = 150
    const cropPortrait = calculateSourceCrop(600, 900, {
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    })
    expect(cropPortrait).toEqual({
      sx: 0,
      sy: 150,
      sWidth: 600,
      sHeight: 600,
    })
  })

  it('handles zoom correctly by shrinking viewport window', () => {
    // 1000 x 1000 with zoom 2.0 -> 500 x 500 centered
    const crop = calculateSourceCrop(1000, 1000, {
      zoom: 2.0,
      offsetX: 0,
      offsetY: 0,
    })
    expect(crop).toEqual({
      sx: 250,
      sy: 250,
      sWidth: 500,
      sHeight: 500,
    })
  })

  it('clamps offsets within boundaries without overflowing', () => {
    // 1200 x 800, max horizontal shift is (1200 - 800) / 2 = 200
    const cropLeft = calculateSourceCrop(1200, 800, {
      zoom: 1,
      offsetX: -1,
      offsetY: 0,
    })
    expect(cropLeft.sx).toBe(0)

    const cropRight = calculateSourceCrop(1200, 800, {
      zoom: 1,
      offsetX: 1,
      offsetY: 0,
    })
    expect(cropRight.sx).toBe(400)

    // Even if offset is out of range, it gets clamped
    const cropOver = calculateSourceCrop(1200, 800, {
      zoom: 1,
      offsetX: 5,
      offsetY: -5,
    })
    expect(cropOver.sx).toBe(400)
    expect(cropOver.sy).toBe(0)
  })
})

// ---- Pixel Adjustments Math ------------------------------------------------

describe('applyAdjustments', () => {
  const neutralAdjustments: ImageAdjustments = {
    brightness: 0,
    contrast: 0,
    saturation: 0,
  }

  function makeSample(colors: Array<[number, number, number, number]>): ReturnType<typeof createSampledImage> {
    const data = new Uint8ClampedArray(colors.length * 4)
    colors.forEach(([r, g, b, a], idx) => {
      data[idx * 4] = r
      data[idx * 4 + 1] = g
      data[idx * 4 + 2] = b
      data[idx * 4 + 3] = a
    })
    return createSampledImage(Math.sqrt(colors.length), data)
  }

  it('returns original if adjustments are neutral', () => {
    const sample = makeSample([[100, 100, 100, 255]])
    const result = applyAdjustments(sample, neutralAdjustments)
    expect(result).toBe(sample)
  })

  it('increases and decreases brightness accurately', () => {
    const sample = makeSample([[100, 100, 100, 255]])

    // +50% brightness -> +127.5 approx
    const brighter = applyAdjustments(sample, {
      ...neutralAdjustments,
      brightness: 50,
    })
    expect(brighter.getPixel(0, 0).r).toBeCloseTo(228, -1)

    // -50% brightness -> -127.5
    const darker = applyAdjustments(sample, {
      ...neutralAdjustments,
      brightness: -50,
    })
    expect(darker.getPixel(0, 0).r).toBeLessThan(100)
  })

  it('clamps pixel values to [0, 255]', () => {
    const sample = makeSample([[250, 5, 100, 255]])

    const extremeBright = applyAdjustments(sample, {
      ...neutralAdjustments,
      brightness: 100,
    })
    expect(extremeBright.getPixel(0, 0).r).toBe(255)

    const extremeDark = applyAdjustments(sample, {
      ...neutralAdjustments,
      brightness: -100,
    })
    expect(extremeDark.getPixel(0, 0).g).toBe(0)
  })

  it('converts to grayscale when saturation is -100', () => {
    const sample = makeSample([[255, 0, 0, 255]]) // pure red
    const desaturated = applyAdjustments(sample, {
      ...neutralAdjustments,
      saturation: -100,
    })
    const px = desaturated.getPixel(0, 0)
    // Red luma weight ~ 0.299 * 255 ≈ 76
    expect(px.r).toBe(px.g)
    expect(px.g).toBe(px.b)
    expect(px.r).toBe(76)
  })
})
