import { describe, expect, it } from 'vitest';
import {
  addPaise,
  formatInr,
  multiplyPaise,
  parsePaise,
  scalePaise,
  sumPaise,
} from '../../../src/modules/billing/domain/money.js';

describe('parsePaise', () => {
  it.each([
    ['9450.5', 945_050],
    ['50.2', 5020],
    ['28500', 2_850_000],
    ['28500.00', 2_850_000],
    ['0.07', 7],
    ['0', 0],
    [' 42.00 ', 4200],
  ])('reads %j as %i paise', (text, paise) => {
    expect(parsePaise(text)).toBe(paise);
  });

  it.each(['', 'abc', '1.234', '-5', '1,000', '12.', '.5', '1e3', '12.5.0', '₹100'])(
    'rejects %j',
    (text) => {
      expect(() => parsePaise(text)).toThrow(RangeError);
    },
  );

  it('rejects amounts too large to count exactly', () => {
    expect(() => parsePaise('900719925474099.00')).toThrow(RangeError);
  });
});

describe('paise arithmetic', () => {
  it('multiplies a unit price by a whole quantity', () => {
    expect(multiplyPaise(945_050, 8)).toBe(7_560_400);
  });

  it('refuses a fractional quantity', () => {
    expect(() => multiplyPaise(945_050, 1.5)).toThrow(RangeError);
  });

  it('values a fractional quantity, rounded to the nearest paisa', () => {
    expect(scalePaise(10_000, 15, 10)).toBe(15_000);
    // 999 × 1 / 2 = 499.5 → 500
    expect(scalePaise(999, 1, 2)).toBe(500);
    // 1000 × 1 / 3 = 333.33… → 333
    expect(scalePaise(1000, 1, 3)).toBe(333);
  });

  it('adds amounts', () => {
    expect(addPaise(2_850_000, 620_000)).toBe(3_470_000);
    expect(sumPaise([100, 200, 300])).toBe(600);
    expect(sumPaise([])).toBe(0);
  });
});

describe('formatInr', () => {
  it.each([
    [117_720_000, '₹11,77,200.00'],
    [18_500_000, '₹1,85,000.00'],
    [0, '₹0.00'],
    [945_050, '₹9,450.50'],
    [174_180_600, '₹17,41,806.00'],
    [5, '₹0.05'],
    [-9_100_000, '-₹91,000.00'],
  ])('formats %i paise as %s', (paise, text) => {
    expect(formatInr(paise)).toBe(text);
  });
});
