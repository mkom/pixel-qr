import { describe, expect, it } from 'vitest'
import { boostPayloadForDetail, resolvePayload } from './detailBoost'
import { encode } from './encode'
import type { DetailTarget } from './detailBoost'

describe('detail boost', () => {
  it('leaves the payload untouched when no boost is requested', () => {
    const result = resolvePayload('  https://example.com  ', 0)
    expect(result.payload).toBe('https://example.com')
    expect(result.suffix).toBe('')
    const encoded = encode(result.payload, { ecLevel: 'H' })
    expect(encoded.ok).toBe(true)
    if (encoded.ok) expect(result.version).toBe(encoded.value.matrix.version)
  })

  it.each([7, 10, 15] as DetailTarget[])('reaches at least version %i at EC H', (target) => {
    const boosted = boostPayloadForDetail('https://pixelqr.studio', target)
    expect(boosted.version).toBeGreaterThanOrEqual(target)
    expect(boosted.suffix.startsWith('#pixelqr=')).toBe(true)
    expect(boosted.payload).toBe(boosted.original + boosted.suffix)

    const encoded = encode(boosted.payload, { ecLevel: 'H' })
    expect(encoded.ok).toBe(true)
    if (encoded.ok) {
      expect(encoded.value.matrix.version).toBe(boosted.version)
      expect(encoded.value.matrix.size).toBe(boosted.size)
      expect(encoded.value.matrix.ecLevel).toBe('H')
    }
  })

  it('uses a clearly visible suffix for non-URL text', () => {
    const boosted = boostPayloadForDetail('HELLO WORLD', 10)
    expect(boosted.suffix.startsWith('\n[pixelqr=')).toBe(true)
    expect(boosted.payload.startsWith('HELLO WORLD')).toBe(true)
  })

  it('does not degrade error correction while padding', () => {
    const boosted = boostPayloadForDetail('https://pixelqr.studio', 15)
    const encoded = encode(boosted.payload, { ecLevel: 'H' })
    expect(encoded.ok).toBe(true)
    if (encoded.ok) expect(encoded.value.ecDegraded).toBe(false)
  })
})
