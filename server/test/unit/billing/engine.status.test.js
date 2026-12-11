import { describe, expect, it } from 'vitest';
import { computeOrderBillability } from '../../../src/modules/billing/domain/index.js';
import { inputs, invoiced, ship, soLine } from './billingInputs.js';

/**
 * One test per row of the line-status precedence table (design §7.1 step 7).
 * Each case is built so that the rows above it do not apply and it would
 * also satisfy a later row if precedence were wrong.
 */
describe('line status precedence', () => {
  it('row 1: cancelled and shipped → CANCELLED_BUT_SHIPPED (even when also invoiced)', () => {
    const input = inputs({
      lines: [soLine({ status: 'cancelled', qty: 2 })],
      shipments: [ship(1, 2)],
      invoices: [invoiced(1, 2)],
    });
    expect(computeOrderBillability(input).lines[0].status).toBe('CANCELLED_BUT_SHIPPED');
  });

  it('row 2: cancelled, nothing shipped → CANCELLED (even when invoiced)', () => {
    const input = inputs({ lines: [soLine({ status: 'cancelled', qty: 2 })], invoices: [invoiced(1, 2)] });
    expect(computeOrderBillability(input).lines[0].status).toBe('CANCELLED');
  });

  it('row 3: invoiced ≥ ordered → INVOICED (even with a policy hold and a wrong part)', () => {
    const input = inputs({
      lines: [soLine({ soLine: 1 }), soLine({ soLine: 2, part: 'B' })],
      shipments: [ship(1, 10), ship(1, 3, { part: 'WRONG' })],
      invoices: [invoiced(1, 10)],
      allowPartialInvoices: false,
    });
    expect(computeOrderBillability(input).lines[0].status).toBe('INVOICED');
  });

  it('row 4: policy hold with held qty → HELD_CUSTOMER_POLICY (even with a wrong part too)', () => {
    const input = inputs({
      lines: [soLine({ soLine: 1 }), soLine({ soLine: 2, part: 'B' })],
      shipments: [ship(1, 4), ship(1, 6, { part: 'WRONG' })],
      allowPartialInvoices: false,
    });
    expect(computeOrderBillability(input).lines[0].status).toBe('HELD_CUSTOMER_POLICY');
  });

  it('row 5: nothing billable, a wrong part held → SUBSTITUTION_UNAPPROVED (not NOT_SHIPPED)', () => {
    const input = inputs({ shipments: [ship(1, 4, { part: 'WRONG' })] });
    expect(computeOrderBillability(input).lines[0].status).toBe('SUBSTITUTION_UNAPPROVED');
  });

  it('row 5: nothing billable, an unknown unit held → UNKNOWN_UOM', () => {
    const input = inputs({ shipments: [ship(1, 2, { uom: 'PK' })] });
    expect(computeOrderBillability(input).lines[0].status).toBe('UNKNOWN_UOM');
  });

  it('row 5: the larger held quantity wins', () => {
    const input = inputs({ shipments: [ship(1, 2, { part: 'WRONG' }), ship(1, 3, { uom: 'PK' })] });
    expect(computeOrderBillability(input).lines[0].status).toBe('UNKNOWN_UOM');
  });

  it('row 5: a tie goes to SUBSTITUTION_UNAPPROVED', () => {
    const input = inputs({ shipments: [ship(1, 3, { uom: 'PK' }), ship(1, 3, { part: 'WRONG' })] });
    expect(computeOrderBillability(input).lines[0].status).toBe('SUBSTITUTION_UNAPPROVED');
  });

  it('row 6: nothing shipped → NOT_SHIPPED', () => {
    expect(computeOrderBillability(inputs()).lines[0].status).toBe('NOT_SHIPPED');
  });

  it('row 7: shipped < ordered → PARTIALLY_SHIPPED (billable when the customer allows it)', () => {
    const [line] = computeOrderBillability(inputs({ shipments: [ship(1, 4)] })).lines;
    expect(line).toMatchObject({ status: 'PARTIALLY_SHIPPED', billable: 4 });
  });

  it('row 7: a hold does not hide billable quantity on the same line', () => {
    const [line] = computeOrderBillability(inputs({ shipments: [ship(1, 4), ship(1, 5, { part: 'WRONG' })] })).lines;
    expect(line).toMatchObject({ status: 'PARTIALLY_SHIPPED', billable: 4 });
  });

  it('row 8: shipped in full, not invoiced → BILLABLE', () => {
    expect(computeOrderBillability(inputs({ shipments: [ship(1, 10)] })).lines[0].status).toBe('BILLABLE');
  });

  it('SO-5011: 4 × VG-UPS-1K5 shipped for UPS-1K with no approval → SUBSTITUTION_UNAPPROVED', () => {
    const input = inputs({
      lines: [soLine({ part: 'UPS-1K', description: 'UPS 1 kVA', qty: 4, unitPricePaise: 780_000 })],
      shipments: [ship(1, 4, { part: 'VG-UPS-1K5', normalisedPart: 'UPS-1K5' })],
    });
    const result = computeOrderBillability(input);
    expect(result.lines[0]).toMatchObject({ status: 'SUBSTITUTION_UNAPPROVED', billable: 0 });
    expect(result.totals.heldByReason).toEqual({ SUBSTITUTION_UNAPPROVED: 3_120_000 });
  });

  it('SO-5001 line 1: Deccan, 40 Chromebooks shipped, docks not → HELD_CUSTOMER_POLICY', () => {
    const input = inputs({
      lines: [
        soLine({ soLine: 1, part: 'CHR-14', description: 'Chromebook 14″', qty: 40, unitPricePaise: 2_850_000 }),
        soLine({ soLine: 2, part: 'DCK-USBC', description: 'USB-C dock', qty: 6, unitPricePaise: 620_000 }),
      ],
      shipments: [ship(1, 40, { part: 'CHR-14' })],
      allowPartialInvoices: false,
    });
    const result = computeOrderBillability(input);
    expect(result.lines.map((line) => line.status)).toEqual(['HELD_CUSTOMER_POLICY', 'NOT_SHIPPED']);
    expect(result.totals.heldByReason).toEqual({ HELD_CUSTOMER_POLICY: 114_000_000 });
  });
});
