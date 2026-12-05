import { describe, expect, it } from 'vitest'
import { encode } from './encode'
import type { EcLevel, QrMatrix } from './types'

// ---- Helpers ----------------------------------------------------------------

function matrix(payload: string, ecLevel?: EcLevel): QrMatrix {
  const result = encode(payload, ecLevel ? { ecLevel } : undefined)
  if (!result.ok) throw new Error(`Encode failed: ${result.error.message}`)
  return result.value.matrix
}

// Payload string lengths that naturally produce target versions 1, 7, 20, 40 at EC 'H'
const TARGET_VERSION_LENGTHS: Record<number, number> = {
  1: 10,
  7: 85,
  20: 495,
  40: 1775,
}

// ---- Basic encode -----------------------------------------------------------

describe('encode', () => {
  it('encodes a simple URL', () => {
    const result = encode('https://example.com')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.matrix.size).toBeGreaterThanOrEqual(21)
    expect(result.value.matrix.version).toBeGreaterThanOrEqual(1)
  })

  it('rejects empty payload', () => {
    const result = encode('')
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.code).toBe('EMPTY_PAYLOAD')
  })

  it('rejects whitespace-only payload', () => {
    const result = encode('   \n  ')
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.code).toBe('EMPTY_PAYLOAD')
  })

  it('trims whitespace from payload', () => {
    const a = encode('  hello  ')
    const b = encode('hello')
    expect(a.ok).toBe(true)
    expect(b.ok).toBe(true)
    if (!a.ok || !b.ok) return
    expect(a.value.matrix.size).toBe(b.value.matrix.size)
  })

  it('reports PAYLOAD_TOO_LARGE for extremely long input', () => {
    const result = encode('x'.repeat(5000))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.code).toBe('PAYLOAD_TOO_LARGE')
  })
})

// ---- EC level & degradation -------------------------------------------------

describe('error correction', () => {
  it('defaults to H', () => {
    const result = encode('test')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.matrix.ecLevel).toBe('H')
    expect(result.value.ecDegraded).toBe(false)
    expect(result.value.ecRequested).toBe('H')
  })

  it('respects explicit ec level', () => {
    const result = encode('test', { ecLevel: 'L' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.matrix.ecLevel).toBe('L')
  })

  it('degrades from H and flags it', () => {
    // v40-H capacity is ~1273 bytes; 1500 chars exceeds H but fits at lower EC levels
    const result = encode('x'.repeat(1500), { ecLevel: 'H' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.ecDegraded).toBe(true)
    expect(result.value.ecRequested).toBe('H')
    expect(['Q', 'M', 'L']).toContain(result.value.matrix.ecLevel)
  })

  it('does not degrade when payload fits at requested level', () => {
    const result = encode('hello', { ecLevel: 'H' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.ecDegraded).toBe(false)
    expect(result.value.matrix.ecLevel).toBe('H')
  })

  it('forces a requested QR version without changing the payload', () => {
    const result = encode('https://pixelqr.studio', { ecLevel: 'H', version: 10 })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.matrix.version).toBe(10)
  })
})

// ---- Matrix dimensions ------------------------------------------------------

describe('matrix size', () => {
  it.each([1, 7, 20, 40])('version %i has size 4v+17', (version) => {
    const payload = 'A'.repeat(TARGET_VERSION_LENGTHS[version]!)
    const result = encode(payload, { ecLevel: 'H' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const m = result.value.matrix
    expect(m.version).toBe(version)
    expect(m.size).toBe(4 * version + 17)
  })
})

// ---- Functional region invariants -------------------------------------------

describe('functional region invariants', () => {
  const versions = [1, 7, 20, 40] as const

  for (const version of versions) {
    describe(`version ${version}`, () => {
      // Lazy-evaluate matrix for this version to ensure it is created with exact target version
      const m = matrix('A'.repeat(TARGET_VERSION_LENGTHS[version]!), 'H')

      it('isDark and isFunctional return boolean', () => {
        for (let r = 0; r < m.size; r++) {
          for (let c = 0; c < m.size; c++) {
            expect(typeof m.isDark(r, c)).toBe('boolean')
            expect(typeof m.isFunctional(r, c)).toBe('boolean')
          }
        }
      })

      it('finder patterns + separators are functional', () => {
        const origins = [
          [0, 0],
          [0, m.size - 8],
          [m.size - 8, 0],
        ]

        for (const [r0, c0] of origins) {
          for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
              const row = r0 + r
              const col = c0 + c
              if (row >= 0 && row < m.size && col >= 0 && col < m.size) {
                expect(
                  m.isFunctional(row, col),
                  `(${row},${col}) should be functional (finder/separator)`,
                ).toBe(true)
              }
            }
          }
        }
      })

      it('timing patterns are functional', () => {
        for (let i = 8; i < m.size - 8; i++) {
          expect(
            m.isFunctional(6, i),
            `timing row (6,${i}) should be functional`,
          ).toBe(true)
          expect(
            m.isFunctional(i, 6),
            `timing col (${i},6) should be functional`,
          ).toBe(true)
        }
      })

      it('timing pattern modules alternate dark/light', () => {
        for (let i = 8; i < m.size - 8; i++) {
          const expectedDark = i % 2 === 0
          expect(m.isDark(6, i)).toBe(expectedDark)
          expect(m.isDark(i, 6)).toBe(expectedDark)
        }
      })

      if (version >= 2) {
        it('alignment patterns are functional', () => {
          const posCount = Math.floor(version / 7) + 2
          const symbolSize = 4 * version + 17
          const intervals =
            symbolSize === 145
              ? 26
              : Math.ceil((symbolSize - 13) / (2 * posCount - 2)) * 2
          const positions = [symbolSize - 7]
          for (let i = 1; i < posCount - 1; i++) {
            positions[i] = positions[i - 1]! - intervals
          }
          positions.push(6)
          positions.reverse()

          const centers: [number, number][] = []
          for (let i = 0; i < positions.length; i++) {
            for (let j = 0; j < positions.length; j++) {
              if (
                (i === 0 && j === 0) ||
                (i === 0 && j === positions.length - 1) ||
                (i === positions.length - 1 && j === 0)
              ) {
                continue
              }
              centers.push([positions[i]!, positions[j]!])
            }
          }

          for (const [cr, cc] of centers) {
            for (let dr = -2; dr <= 2; dr++) {
              for (let dc = -2; dc <= 2; dc++) {
                expect(
                  m.isFunctional(cr + dr, cc + dc),
                  `alignment (${cr + dr},${cc + dc}) should be functional`,
                ).toBe(true)
              }
            }
          }
        })
      }

      it('format info areas are functional', () => {
        for (let i = 0; i <= 8; i++) {
          expect(
            m.isFunctional(8, i),
            `format info (8,${i}) should be functional`,
          ).toBe(true)
          expect(
            m.isFunctional(i, 8),
            `format info (${i},8) should be functional`,
          ).toBe(true)
        }
        for (let i = m.size - 7; i < m.size; i++) {
          expect(
            m.isFunctional(i, 8),
            `format info (${i},8) should be functional`,
          ).toBe(true)
        }
        for (let i = m.size - 8; i < m.size; i++) {
          expect(
            m.isFunctional(8, i),
            `format info (8,${i}) should be functional`,
          ).toBe(true)
        }
      })

      if (version >= 7) {
        it('version info areas are functional', () => {
          for (let r = 0; r < 6; r++) {
            for (let c = m.size - 11; c <= m.size - 9; c++) {
              expect(
                m.isFunctional(r, c),
                `version info (${r},${c}) should be functional`,
              ).toBe(true)
            }
          }
          for (let r = m.size - 11; r <= m.size - 9; r++) {
            for (let c = 0; c < 6; c++) {
              expect(
                m.isFunctional(r, c),
                `version info (${r},${c}) should be functional`,
              ).toBe(true)
            }
          }
        })
      }

      it('dark module at (4v+9, 8) is functional and dark', () => {
        expect(m.isFunctional(4 * version + 9, 8)).toBe(true)
        expect(m.isDark(4 * version + 9, 8)).toBe(true)
      })

      it('has at least one non-functional (data) module', () => {
        let hasData = false
        for (let r = 0; r < m.size && !hasData; r++) {
          for (let c = 0; c < m.size && !hasData; c++) {
            if (!m.isFunctional(r, c)) hasData = true
          }
        }
        expect(hasData).toBe(true)
      })
    })
  }
})
