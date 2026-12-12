import { describe, expect, it } from 'vitest';
import { findCauses } from '../../../src/modules/billing/domain/index.js';
import { soLine } from './billingInputs.js';

/**
 * What the engine found on one line priced at ₹100.00.
 * @param {{ soLine?: number, cancelled?: boolean, holds?: object[], flags?: object[] }} found
 */
const line = ({ soLine: number = 1, cancelled = false, holds = [], flags = [] }) => ({
  ordered: soLine({ soLine: number, status: cancelled ? 'cancelled' : 'open' }),
  figures: { soLine: number, holds, flags },
});

/**
 * @param {ReturnType<typeof line>[]} lines
 * @param {number} differencePaise Billwise minus the sheet
 */
const causesOf = (lines, differencePaise) =>
  findCauses({
    order: { lines: lines.map((each) => each.ordered) },
    result: { lines: lines.map((each) => each.figures) },
    differencePaise,
  });

const duplicate = (qty) => ({ code: 'DUPLICATE_SHIPMENT_IGNORED', qty });

describe('why the legacy sheet differs', () => {
  it('names a duplicate the sheet counted', () => {
    expect(causesOf([line({ flags: [duplicate(12)] })], -120_000)).toEqual({
      causes: [
        {
          kind: 'OVER_BILLING',
          code: 'DUPLICATE_COUNTED',
          soLine: 1,
          qty: 12,
          amountPaise: 120_000,
          explanation: 'The sheet counted 12 resent units again.',
        },
      ],
      unexplainedPaise: 0,
    });
  });

  it.each([
    ['CANCELLED_BUT_SHIPPED', 'CANCELLED_BILLED', 'The sheet bills 2 units on line 1, which was cancelled.'],
    [
      'SUBSTITUTION_UNAPPROVED',
      'UNAPPROVED_SUBSTITUTE_BILLED',
      'The sheet bills 2 units of a part shipped instead of WID-1 without an approval.',
    ],
    ['HELD_CUSTOMER_POLICY', 'POLICY_HOLD_BILLED', 'The sheet bills 2 units that are held until the whole order ships.'],
  ])('names a hold the sheet billed: %s is %s', (holdCode, code, explanation) => {
    const held = line({ holds: [{ code: holdCode, qty: 2, unit: 'EA', amountPaise: 20_000 }] });

    expect(causesOf([held], -20_000)).toEqual({
      causes: [{ kind: 'OVER_BILLING', code, soLine: 1, qty: 2, amountPaise: 20_000, explanation }],
      unexplainedPaise: 0,
    });
  });

  it('leaves out a hold of unknown value', () => {
    const held = line({ holds: [{ code: 'CANCELLED_BUT_SHIPPED', qty: 2, unit: 'PK', amountPaise: null }] });

    expect(causesOf([held], -20_000)).toEqual({ causes: [], unexplainedPaise: -20_000 });
  });

  it('names an approved substitute the sheet left out', () => {
    const substituted = line({ flags: [{ code: 'SUBSTITUTION_APPROVED', qty: 5 }] });

    expect(causesOf([substituted], 50_000)).toEqual({
      causes: [
        {
          kind: 'MISSED_REVENUE',
          code: 'SUBSTITUTE_MISSED',
          soLine: 1,
          qty: 5,
          amountPaise: 50_000,
          explanation: 'The sheet left out 5 units of an approved substitute for WID-1.',
        },
      ],
      unexplainedPaise: 0,
    });
  });

  it('names a quantity the sheet counted in the shipped unit', () => {
    const converted = line({ flags: [{ code: 'UOM_CONVERTED', qty: 500, shippedQty: 50 }] });

    expect(causesOf([converted], 4_500_000)).toEqual({
      causes: [
        {
          kind: 'MISSED_REVENUE',
          code: 'UNIT_NOT_CONVERTED',
          soLine: 1,
          qty: 450,
          amountPaise: 4_500_000,
          explanation: 'The sheet counted 50 EA, but the 50 packs shipped hold 500 EA.',
        },
      ],
      unexplainedPaise: 0,
    });
  });

  it('never counts a cancelled line as missed revenue', () => {
    const flags = [
      { code: 'SUBSTITUTION_APPROVED', qty: 5 },
      { code: 'UOM_CONVERTED', qty: 500, shippedQty: 50 },
    ];
    const cancelled = line({ cancelled: true, flags });

    expect(causesOf([cancelled], 50_000)).toEqual({ causes: [], unexplainedPaise: 50_000 });
  });

  it('picks only the causes that add up to the difference', () => {
    const lines = [
      line({ flags: [duplicate(12)] }),
      line({ soLine: 2, holds: [{ code: 'CANCELLED_BUT_SHIPPED', qty: 2, unit: 'EA', amountPaise: 20_000 }] }),
      line({ soLine: 3, flags: [{ code: 'SUBSTITUTION_APPROVED', qty: 5 }] }),
    ];

    const { causes, unexplainedPaise } = causesOf(lines, 30_000);

    expect(causes.map((cause) => cause.code)).toEqual(['CANCELLED_BILLED', 'SUBSTITUTE_MISSED']);
    expect(unexplainedPaise).toBe(0);
  });

  it('prefers the fewest causes', () => {
    const lines = [line({ flags: [duplicate(1), duplicate(2)] }), line({ soLine: 2, flags: [duplicate(3)] })];

    expect(causesOf(lines, -30_000).causes).toMatchObject([{ soLine: 2, qty: 3 }]);
  });

  it('prefers the first lines when equally few causes fit', () => {
    const lines = [1, 2, 3, 4].map((number) => line({ soLine: number, flags: [duplicate(number)] }));

    const { causes } = causesOf(lines, -50_000);

    // Lines 1 and 4 add up, and so do lines 2 and 3.
    expect(causes.map((cause) => cause.soLine)).toEqual([1, 4]);
  });

  it('explains nothing when no causes add up to the difference', () => {
    expect(causesOf([line({ flags: [duplicate(12)] })], -119_999)).toEqual({ causes: [], unexplainedPaise: -119_999 });
  });

  it('has nothing to explain when the sheet agrees, whatever is flagged', () => {
    expect(causesOf([line({ flags: [duplicate(12)] })], 0)).toEqual({ causes: [], unexplainedPaise: 0 });
  });

  it('does not search above 15 candidates', () => {
    const duplicates = Array.from({ length: 16 }, () => duplicate(1));

    expect(causesOf([line({ flags: duplicates.slice(1) })], -150_000).causes).toHaveLength(15);
    expect(causesOf([line({ flags: duplicates })], -10_000)).toEqual({ causes: [], unexplainedPaise: -10_000 });
  });

  it('takes no cause from a conversion to a larger unit, where the sheet did not miss anything', () => {
    const packed = line({ flags: [{ code: 'UOM_CONVERTED', qty: 2, shippedQty: 20 }] });

    expect(causesOf([packed], -180_000)).toEqual({ causes: [], unexplainedPaise: -180_000 });
  });
});
