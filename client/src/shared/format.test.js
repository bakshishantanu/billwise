import { describe, expect, it } from 'vitest';
import { countOf, formatDate, formatMoney } from './format.js';

describe('formatMoney', () => {
  it.each([
    [174_180_600, '₹17,41,806.00'],
    [0, '₹0.00'],
    [5, '₹0.05'],
    [945_050, '₹9,450.50'],
    [12_345_678_901, '₹12,34,56,789.01'],
    [-16_500_000, '-₹1,65,000.00'],
  ])('shows %i paise as %s', (paise, text) => {
    expect(formatMoney(paise)).toBe(text);
  });
});

describe('formatDate', () => {
  it.each([
    ['2026-12-10', '10 Dec 2026'],
    ['2026-01-01', '1 Jan 2026'],
    ['2026-09-30', '30 Sep 2026'],
  ])('shows %s as %s, whatever the time zone', (day, text) => {
    expect(formatDate(day)).toBe(text);
  });
});

describe('countOf', () => {
  it('uses the singular for one only', () => {
    expect(countOf(1, 'sales order')).toBe('1 sales order');
    expect(countOf(7, 'sales order')).toBe('7 sales orders');
    expect(countOf(0, 'entry', 'entries')).toBe('0 entries');
  });
});
