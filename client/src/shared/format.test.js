import { describe, expect, it } from 'vitest';
import { countOf, formatDate, formatDifference, formatMoment, formatMoney } from './format.js';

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

describe('formatDifference', () => {
  it.each([
    [33_400_000, '+₹3,34,000.00'],
    [-21_880_000, '−₹2,18,800.00'],
    [0, '₹0.00'],
  ])('shows %i paise as %s', (paise, text) => {
    expect(formatDifference(paise)).toBe(text);
  });
});

describe('formatMoment', () => {
  it('shows the time in the office, also when it is already tomorrow there', () => {
    expect(formatMoment('2026-09-30T20:05:00.000Z')).toBe('1 Oct 2026, 1:35 am');
    expect(formatMoment('2026-09-11T12:40:00.000Z')).toBe('11 Sep 2026, 6:10 pm');
  });
});

describe('countOf', () => {
  it('uses the singular for one only', () => {
    expect(countOf(1, 'sales order')).toBe('1 sales order');
    expect(countOf(7, 'sales order')).toBe('7 sales orders');
    expect(countOf(0, 'entry', 'entries')).toBe('0 entries');
  });

  it('groups large counts the Indian way', () => {
    expect(countOf(128_400, 'sales order')).toBe('1,28,400 sales orders');
  });
});
