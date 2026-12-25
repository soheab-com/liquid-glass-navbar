import { describe, expect, it } from 'vitest';
import { type RimKind, rimBend, rimPixels, rimShape, ringPixels } from '../src/refraction.js';

const pixel = (data: Uint8ClampedArray, width: number, x: number, y: number) => {
  const index = (y * width + x) * 4;
  return [data[index], data[index + 1], data[index + 2], data[index + 3]];
};

describe('rimShape', () => {
  it('clear glass has a deep bevel capped at 48px', () => {
    expect(rimShape(20, 'clear')).toEqual({ rim: 19, scale: 20, kind: 'clear' });
    expect(rimShape(200, 'clear').rim).toBe(48);
    expect(rimShape(2, 'clear').rim).toBe(6);
  });
  it('tinted glass bends over most of the radius, within its scale', () => {
    const { rim, scale } = rimShape(30, 'lens');
    expect(rim).toBe(24);
    // The scale covers the largest bend both ways, so the map never clips.
    expect(scale).toBeGreaterThanOrEqual(2 * rim * rimBend(0));
    expect(rimShape(5, 'lens').rim).toBe(6);
  });
  it('folding glass folds in over a third of the radius', () => {
    expect(rimShape(30, 'fold')).toEqual({ rim: 21, scale: 90, kind: 'fold' });
    expect(rimShape(5, 'fold').rim).toBe(6);
  });
});

describe('rimBend', () => {
  it('bends most at the edge, eases to nothing on the flat top', () => {
    expect(rimBend(0)).toBeGreaterThan(0.5);
    expect(rimBend(0)).toBeLessThan(1.2);
    expect(rimBend(1)).toBe(0);
    expect(rimBend(2)).toBe(0);
    expect(rimBend(-1)).toBe(rimBend(0));
    for (let x = 0.05; x < 1; x += 0.05) expect(rimBend(x)).toBeLessThanOrEqual(rimBend(x - 0.05) + 1e-9);
  });
  it('draws content in without folding it over past the outer third of the rim', () => {
    // Where it samples, in rim widths from the edge: increasing means no mirror image.
    for (let x = 0.32; x < 1; x += 0.02) expect(x + 0.02 + rimBend(x + 0.02)).toBeGreaterThan(x + rimBend(x));
  });
});

// The straightforward per-pixel version the optimised one must match exactly.
function reference(width: number, height: number, corner: number, kind: RimKind): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  const radius = Math.max(4, Math.min(corner, width / 2, height / 2));
  const { rim, scale } = rimShape(radius, kind);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - width / 2;
      const dy = y + 0.5 - height / 2;
      const nx = Math.sign(dx) * Math.max(0, Math.abs(dx) - (width / 2 - radius));
      const ny = Math.sign(dy) * Math.max(0, Math.abs(dy) - (height / 2 - radius));
      const length = Math.hypot(nx, ny);
      let outward: number;
      if (kind === 'clear') {
        const depth = Math.min(rim, Math.max(0, radius - length));
        outward = depth - rim * (depth / rim) ** 4;
      } else if (kind === 'fold') {
        const edge = Math.min(1, Math.max(0, (length - radius + rim) / rim));
        outward = (-(1 - Math.sqrt(1 - edge * edge)) * scale) / 2;
      } else if (kind === 'mirror') {
        outward = Math.max(0, radius - length) + 48;
      } else {
        outward = -rimBend((radius - length) / rim) * rim;
      }
      const unit = (outward * 255) / scale / (length || 1);
      const index = (y * width + x) * 4;
      data[index] = Math.min(255, Math.max(0, 128 + nx * unit));
      data[index + 1] = Math.min(255, Math.max(0, 128 + ny * unit));
      data[index + 2] = 128;
      data[index + 3] = 255;
    }
  }
  return data;
}

describe('rimPixels matches the per-pixel reference exactly', () => {
  for (const [width, height, corner] of [
    [64, 56, 28],
    [65, 57, 28],
    [420, 58, 29],
    [421, 59, 30],
    [420, 180, 24],
    [9, 9, 4],
    [8, 30, 4],
    [300, 41, 999],
  ] as const) {
    for (const kind of ['clear', 'lens', 'fold', 'mirror'] as const) {
      it(`${width}x${height} r${corner} ${kind}`, () => {
        expect(
          Buffer.from(rimPixels(width, height, corner, kind)).equals(
            Buffer.from(reference(width, height, corner, kind)),
          ),
        ).toBe(true);
      });
    }
  }
});

describe('rimPixels', () => {
  for (const kind of ['clear', 'lens', 'fold'] as const) {
    it(`${kind}: neutral centre, symmetric edges, opaque`, () => {
      const width = 120,
        height = 44;
      const data = rimPixels(width, height, 22, kind);
      expect(data).toHaveLength(width * height * 4);
      // The flat middle of the pill doesn't move the backdrop.
      expect(pixel(data, width, 60, 22)).toEqual([128, 128, 128, 255]);
      // Mirror-symmetric: the left edge pulls opposite to the right edge, the top opposite to the bottom.
      const [leftR] = pixel(data, width, 2, 22);
      const [rightR] = pixel(data, width, width - 3, 22);
      expect(leftR! - 128).toBeCloseTo(-(rightR! - 128), -0.5);
      expect(leftR).not.toBe(128);
      const [, topG] = pixel(data, width, 60, 1);
      const [, bottomG] = pixel(data, width, 60, height - 2);
      expect(topG! - 128).toBeCloseTo(-(bottomG! - 128), -0.5);
      for (let i = 2; i < data.length; i += 4) expect(data[i]).toBe(128);
      for (let i = 3; i < data.length; i += 4) expect(data[i]).toBe(255);
    });
  }
  it('clear glass pulls outward and tinted glass pulls inward at the right edge', () => {
    const [clearR] = pixel(rimPixels(120, 44, 22, 'clear'), 120, 116, 22);
    const [lensR] = pixel(rimPixels(120, 44, 22, 'lens'), 120, 118, 22);
    const [foldR] = pixel(rimPixels(120, 44, 22, 'fold'), 120, 118, 22);
    expect(clearR).toBeGreaterThan(128);
    expect(lensR).toBeLessThan(128);
    expect(foldR).toBeLessThan(128);
  });
  it('a mirror looks the same distance past the edge from every depth', () => {
    const { scale } = rimShape(22, 'mirror');
    const data = rimPixels(120, 44, 22, 'mirror');
    for (const depth of [0, 5, 12]) {
      const [, g] = pixel(data, 120, 60, depth);
      // From `depth` px inside the top edge, looking up past it.
      const pulled = ((128 - g!) / 255) * scale;
      expect(pulled - depth - 0.5).toBeCloseTo(48, -0.5);
    }
  });
  it('is deterministic for the same input', () => {
    expect(rimPixels(64, 32, 16, 'clear')).toEqual(rimPixels(64, 32, 16, 'clear'));
  });
});

describe('ringPixels', () => {
  const [width, height] = [120, 56];
  const pixels = ringPixels(width, height, 28);
  const shown = (x: number, y: number) => pixels[(y * width + x) * 4 + 3];

  it('shows the copy at the edge and nothing of it in the middle', () => {
    expect(shown(60, 0)).toBe(255);
    expect(shown(0, 28)).toBe(255);
    expect(shown(60, 28)).toBe(0);
  });

  it('is the same on all sides', () => {
    expect(shown(60, 9)).toBe(shown(60, height - 10));
    expect(shown(9, 28)).toBe(shown(width - 10, 28));
  });
});
