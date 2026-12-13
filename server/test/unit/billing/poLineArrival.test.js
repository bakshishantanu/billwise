import { describe, expect, it } from 'vitest';
import { poLineArrival } from '../../../src/modules/billing/domain/index.js';

const BOXES = [{ part: null, fromUnit: 'BX', toUnit: 'EA', factor: 10 }];

/** @param {number} qty @param {string} [uom] @param {boolean} [counted] */
const row = (qty, uom = 'EA', counted = true) => ({ qty, uom, counted });

/** @param {Array<ReturnType<typeof row>>} rows @param {object} [poLine] */
const arrivalOf = (rows, poLine = {}) =>
  poLineArrival({ poLine: { part: 'WID-1', qty: 10, uom: 'EA', ...poLine }, rows, conversions: BOXES });

describe('what arrived against a PO line', () => {
  it('is nothing before any row', () => {
    expect(arrivalOf([])).toEqual({ ordered: 10, arrived: 0, unit: 'EA', unconverted: [] });
  });

  it('adds up every counted row, whatever part it is, and leaves out duplicates', () => {
    // 4 + 3 counted; the repeated 4 is a duplicate and doesn't count.
    expect(arrivalOf([row(4), row(3), row(4, 'EA', false)])).toMatchObject({ arrived: 7 });
  });

  it("puts each row in the PO line's unit", () => {
    // 1 BX = 10 EA, so 1 BX + 2 EA = 12 EA.
    expect(arrivalOf([row(1, 'BX'), row(2, 'ea')])).toMatchObject({ arrived: 12, unconverted: [] });
    // Read backwards: a PO line in boxes, 20 EA = 2 BX.
    expect(arrivalOf([row(20)], { qty: 3, uom: 'BX' })).toEqual({ ordered: 3, arrived: 2, unit: 'BX', unconverted: [] });
  });

  it('does not guess a row it cannot convert, but says so', () => {
    // No rule for PK; 5 EA is half a box. Both are left out of `arrived`, by unit.
    const arrival = arrivalOf([row(2, 'PK'), row(1, 'PK'), row(5)], { qty: 2, uom: 'BX' });

    expect(arrival).toEqual({
      ordered: 2,
      arrived: 0,
      unit: 'BX',
      unconverted: [
        { qty: 3, unit: 'PK' },
        { qty: 5, unit: 'EA' },
      ],
    });
  });
});
