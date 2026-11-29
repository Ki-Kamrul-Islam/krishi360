import { describe, it, expect } from 'vitest';
import { toPaisa, fromPaisa, allocate, lineTotal, formatTaka } from '../utils/money';

describe('money', () => {
  it('parses taka strings into integer paisa', () => {
    expect(toPaisa('1,250.5')).toBe(125050);
    expect(toPaisa('0.1')).toBe(10);
    expect(toPaisa(600)).toBe(60000);
    expect(toPaisa('10.005')).toBe(1001);
    expect(toPaisa('-5')).toBe(-500);
  });
  it('rejects invalid input', () => {
    expect(toPaisa('abc')).toBeNaN();
    expect(toPaisa('')).toBeNaN();
  });
  it('avoids float drift', () => {
    expect(toPaisa('0.1') + toPaisa('0.2')).toBe(toPaisa('0.3'));
    expect(fromPaisa(30)).toBe(0.3);
  });
  it('computes line totals (20 kg x 30 taka = 600 taka)', () => {
    expect(lineTotal(toPaisa(30), 20)).toBe(toPaisa(600));
  });
  it('allocates shared cost exactly', () => {
    const parts = allocate(100000, [4, 3, 2]); // 1000 taka by area 4:3:2 bigha
    expect(parts.reduce((a, b) => a + b, 0)).toBe(100000);
    expect(parts).toEqual([44445, 33333, 22222]);
  });
  it('formats taka', () => {
    expect(formatTaka(125050, 'en-BD')).toContain('1,250.50');
  });
});
