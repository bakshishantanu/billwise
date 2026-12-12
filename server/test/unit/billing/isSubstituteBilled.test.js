import { describe, expect, it } from 'vitest';
import { computeOrderBillability, isSubstituteBilled } from '../../../src/modules/billing/domain/index.js';
import { inputs, invoiced, ship } from './billingInputs.js';

/**
 * Defaults from billingInputs.js: SO-1 line 1, part WID-1, 10 EA. The
 * substitutes WID-1-B and WID-1-C are both approved for it.
 */
const approvals = ['WID-1-B', 'WID-1-C'].map((substitutePart) => ({
  soNumber: 'SO-1',
  soLine: 1,
  substitutePart,
  active: true,
}));

/**
 * @param {Array<[qty: number, part?: string]>} shipments
 * @param {number} invoicedQty
 */
const lineWith = (shipments, invoicedQty) =>
  computeOrderBillability(
    inputs({
      shipments: shipments.map(([qty, part]) => ship(1, qty, part ? { part } : {})),
      invoices: invoicedQty > 0 ? [invoiced(1, invoicedQty)] : [],
      approvals,
    }),
  ).lines[0];

describe('isSubstituteBilled', () => {
  it.each([
    ['nothing is invoiced', [[5, 'WID-1-B']], 0, false],
    ['one unit of it is invoiced', [[5, 'WID-1-B']], 1, true],
    ['the ordered part covers what is invoiced', [[4], [5, 'WID-1-B']], 4, false],
    ['one unit more is invoiced than the ordered part covers', [[4], [5, 'WID-1-B']], 5, true],
    ['another substitute covers what is invoiced', [[4, 'WID-1-C'], [5, 'WID-1-B']], 4, false],
    ['it never shipped, though more is invoiced than shipped', [[2]], 3, false],
  ])('when %s', (_what, shipments, invoicedQty, expected) => {
    expect(isSubstituteBilled(lineWith(shipments, invoicedQty), 'WID-1-B')).toBe(expected);
  });
});
