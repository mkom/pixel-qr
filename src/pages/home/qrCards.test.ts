import { describe, expect, it } from 'vitest';

import { QR_CARDS } from './qrCards';

describe('QR_CARDS', () => {
  it('does not place identical artwork next to itself across the loop boundary', () => {
    const sources = QR_CARDS.map((card) => card.src);

    expect(sources.length).toBeGreaterThan(1);
    for (let index = 0; index < sources.length; index += 1) {
      expect(sources[index]).not.toBe(sources[(index + 1) % sources.length]);
    }
  });

  it('keeps repeated artwork opposite on the wheel so copies cannot overlap', () => {
    const sources = QR_CARDS.map((card) => card.src);

    for (let first = 0; first < sources.length; first += 1) {
      for (let second = first + 1; second < sources.length; second += 1) {
        if (sources[first] !== sources[second]) continue;

        const distance = Math.min(second - first, sources.length - (second - first));
        expect(distance).toBe(sources.length / 2);
      }
    }
  });
});
