import { describe, it, expect } from 'vitest';
import { convert, DEFAULT_UNIT_FACTORS } from '../utils/units';

describe('units', () => {
  it('1 acre = 100 decimal', () => {
    expect(convert(1, 'acre', 'decimal')).toBeCloseTo(100, 3);
  });
  it('1 bigha = 20 katha with defaults', () => {
    expect(convert(1, 'bigha', 'katha')).toBeCloseTo(20, 1);
  });
  it('1 hectare = 10000 sqm', () => {
    expect(convert(1, 'hectare', 'sqm')).toBe(10000);
  });
  it('1 maund = about 37.32 kg and respects custom factors', () => {
    expect(convert(1, 'maund', 'kg')).toBeCloseTo(37.3242, 4);
    const custom = { ...DEFAULT_UNIT_FACTORS, weight: { ...DEFAULT_UNIT_FACTORS.weight, maund: 40 } };
    expect(convert(2, 'maund', 'kg', custom)).toBe(80);
  });
  it('rejects mixing area and weight', () => {
    expect(() => convert(1, 'acre', 'kg')).toThrow();
  });
});
