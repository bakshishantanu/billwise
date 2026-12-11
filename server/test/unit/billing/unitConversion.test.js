import { describe, expect, it } from 'vitest';
import { convertQuantity } from '../../../src/modules/billing/domain/unitConversion.js';

const tipsBox = { part: 'TIP-1000', fromUnit: 'BX', toUnit: 'EA', factor: 10 };
const genericBox = { part: null, fromUnit: 'BX', toUnit: 'EA', factor: 12 };
const dozen = { part: null, fromUnit: 'DZ', toUnit: 'EA', factor: 12 };

describe('convertQuantity', () => {
  it('needs no rule when the units already match', () => {
    expect(convertQuantity({ qty: 7, fromUnit: 'EA', toUnit: 'EA', part: 'X', conversions: [] })).toEqual({
      ok: true,
      qty: 7,
      rule: null,
    });
  });

  it('uses a part-specific rule (50 BX of tips = 500 EA)', () => {
    const result = convertQuantity({ qty: 50, fromUnit: 'BX', toUnit: 'EA', part: 'TIP-1000', conversions: [dozen, tipsBox] });
    expect(result).toEqual({ ok: true, qty: 500, rule: tipsBox });
  });

  it('prefers the part-specific rule over a generic one for the same units', () => {
    const result = convertQuantity({
      qty: 2,
      fromUnit: 'BX',
      toUnit: 'EA',
      part: 'TIP-1000',
      conversions: [genericBox, tipsBox],
    });
    expect(result).toEqual({ ok: true, qty: 20, rule: tipsBox });
  });

  it('falls back to a generic rule for any other part', () => {
    const result = convertQuantity({ qty: 3, fromUnit: 'DZ', toUnit: 'EA', part: 'PTD-90', conversions: [tipsBox, dozen] });
    expect(result).toEqual({ ok: true, qty: 36, rule: dozen });
  });

  it('does not apply another part’s rule', () => {
    const result = convertQuantity({ qty: 5, fromUnit: 'BX', toUnit: 'EA', part: 'PTD-90', conversions: [tipsBox] });
    expect(result).toEqual({ ok: false, reason: 'NO_RULE' });
  });

  it('reports a missing rule', () => {
    const result = convertQuantity({ qty: 2, fromUnit: 'PK', toUnit: 'EA', part: 'PTD-90', conversions: [tipsBox, dozen] });
    expect(result).toEqual({ ok: false, reason: 'NO_RULE' });
  });

  it('reads a rule backwards when the order is in the larger unit (30 EA = 3 BX)', () => {
    const result = convertQuantity({ qty: 30, fromUnit: 'EA', toUnit: 'BX', part: 'TIP-1000', conversions: [tipsBox] });
    expect(result).toEqual({ ok: true, qty: 3, rule: tipsBox });
  });

  it('refuses a result that is not a whole number (15 EA = 1.5 BX)', () => {
    const result = convertQuantity({ qty: 15, fromUnit: 'EA', toUnit: 'BX', part: 'TIP-1000', conversions: [tipsBox] });
    expect(result).toEqual({ ok: false, reason: 'NOT_WHOLE', rule: tipsBox, numerator: 15, denominator: 10 });
  });

  it('compares units without regard to case or spaces', () => {
    const result = convertQuantity({ qty: 1, fromUnit: ' bx', toUnit: 'ea', part: 'TIP-1000', conversions: [tipsBox] });
    expect(result).toEqual({ ok: true, qty: 10, rule: tipsBox });
  });
});
