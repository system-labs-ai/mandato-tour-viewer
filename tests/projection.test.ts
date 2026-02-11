import { describe, expect, it } from 'vitest';
import { projectWorldToScreen } from '@/lib/tour/projection';

const identity = new Float32Array([
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
]);

describe('projectWorldToScreen', () => {
  it('returns a visible point for center anchor', () => {
    const projected = projectWorldToScreen([0, 0, -0.5], identity, identity, 1000, 600);

    expect(projected.visible).toBe(true);
    expect(projected.x).toBeCloseTo(500, 2);
    expect(projected.y).toBeCloseTo(300, 2);
  });

  it('hides points behind camera', () => {
    const projected = projectWorldToScreen([0, 0, 1], identity, identity, 1000, 600);

    expect(projected.visible).toBe(false);
  });
});
