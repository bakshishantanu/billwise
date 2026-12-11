import { describe, expect, it } from 'vitest';
import { computeOrderBillability } from '../../../src/modules/billing/domain/index.js';
import { explain, repStatusLabel } from '../../../src/modules/billing/domain/explain.js';
import { inputs, ship, soLine } from './billingInputs.js';

describe('explain', () => {
  it('explains a customer-policy hold (the PRD §7 example)', () => {
    const text = explain('HELD_CUSTOMER_POLICY', {
      customerName: 'Deccan Institute of Science',
      heldQty: 40,
      heldItem: 'Chromebook 14″',
      missing: [{ soLine: 2, qty: 6, item: 'USB-C dock' }],
      amountWhenCompletePaise: 117_720_000,
    });
    expect(text).toBe(
      'Deccan Institute of Science does not accept partial invoices. Line 2 (6 × USB-C dock) has not shipped yet, ' +
        'so the 40 × Chromebook 14″ already shipped are held. ' +
        '₹11,77,200.00 will become billable as one invoice once line 2 ships.',
    );
  });

  it('lists several missing lines and uses the singular for one held unit', () => {
    const text = explain('HELD_CUSTOMER_POLICY', {
      customerName: 'Acme Labs',
      heldQty: 1,
      heldItem: 'Widget',
      missing: [
        { soLine: 2, qty: 6, item: 'Dock' },
        { soLine: 3, qty: 1, item: 'Cable' },
      ],
      amountWhenCompletePaise: 10_000,
    });
    expect(text).toBe(
      'Acme Labs does not accept partial invoices. Lines 2 (6 × Dock) and 3 (1 × Cable) have not shipped yet, ' +
        'so the 1 × Widget already shipped is held. ₹100.00 will become billable as one invoice once lines 2 and 3 ship.',
    );
  });

  it('explains an unapproved substitute', () => {
    expect(
      explain('SUBSTITUTION_UNAPPROVED', { qty: 4, unit: null, orderedPart: 'UPS-1K', shippedParts: ['VG-UPS-1K5'] }),
    ).toBe(
      '4 × VG-UPS-1K5 shipped instead of the ordered UPS-1K, and no substitution approval is on record. ' +
        "Record the customer's approval to bill it, or arrange a return.",
    );
  });

  it('names the unit when a wrong part came in another unit', () => {
    expect(
      explain('SUBSTITUTION_UNAPPROVED', { qty: 4, unit: 'PK', orderedPart: 'UPS-1K', shippedParts: ['VG-UPS-1K5'] }),
    ).toBe(
      '4 PK of VG-UPS-1K5 shipped instead of the ordered UPS-1K, and no substitution approval is on record. ' +
        "Record the customer's approval to bill it, or arrange a return.",
    );
  });

  it('explains an unknown unit', () => {
    const text = explain('UNKNOWN_UOM', { shipped: [{ unit: 'PK', qty: 2 }], unit: 'EA', part: 'PTD-90' });
    expect(text).toBe('2 PK shipped, but there is no whole-number rule to turn PK into EA for PTD-90. Add a unit conversion to bill it.');
  });

  it('explains a cancelled line that shipped', () => {
    expect(explain('CANCELLED_BUT_SHIPPED', { soLine: 2, qty: 2, unit: null, item: 'Label printer' })).toBe(
      'Line 2 was cancelled, but the supplier shipped 2 × Label printer. It must never be billed; purchasing should arrange a return.',
    );
  });

  it('names the unit when a cancelled line got something in another unit', () => {
    expect(explain('CANCELLED_BUT_SHIPPED', { soLine: 2, qty: 3, unit: 'PK', item: 'Label printer' })).toBe(
      'Line 2 was cancelled, but the supplier shipped 3 PK of Label printer. It must never be billed; purchasing should arrange a return.',
    );
  });

  it('explains the flags', () => {
    expect(
      explain('UOM_CONVERTED', { shippedQty: 50, shippedUnit: 'BX', qty: 500, unit: 'EA', rule: { fromUnit: 'BX', toUnit: 'EA', factor: 10 } }),
    ).toBe('Shipped 50 BX, counted as 500 EA (1 BX = 10 EA).');
    expect(explain('SUBSTITUTION_APPROVED', { qty: 5, orderedPart: 'PH-MTR', substitutePart: 'PH-MTR-B' })).toBe(
      'Ordered PH-MTR, shipped approved substitute PH-MTR-B (5). The invoice line will say so.',
    );
    expect(explain('OVER_SHIPPED', { shipped: 12, ordered: 10 })).toBe(
      '12 shipped against 10 ordered. Only 10 can be billed; purchasing should sort out the extra 2 with the supplier.',
    );
    expect(explain('DUPLICATE_SHIPMENT_IGNORED', { qty: 12, tracking: 'AD4410287' })).toBe(
      'A resent row for 12 units with tracking AD4410287 repeats a shipment already counted, so it was ignored.',
    );
  });

  it('explains the missing billing contact warning', () => {
    expect(explain('MISSING_BILLING_CONTACT', { customerName: 'City Central Library' })).toBe(
      'City Central Library has no billing contact on file. Invoicing is allowed, but find out who should receive the invoice.',
    );
  });
});

/**
 * @type {Array<[import('../../../src/modules/billing/domain/types.js').RepStatusCode,
 *   import('../../../src/modules/billing/domain/types.js').LineStatus | undefined, string]>}
 */
const repLabels = [
  ['WAITING_ON_SUPPLIER', undefined, 'Waiting on supplier'],
  ['PARTLY_SHIPPED', undefined, 'Partly shipped'],
  ['READY_TO_BILL', undefined, 'Ready to bill'],
  ['BILLED', undefined, 'Billed'],
  ['ON_HOLD', 'SUBSTITUTION_UNAPPROVED', 'On hold (wrong part shipped)'],
  ['ON_HOLD', 'HELD_CUSTOMER_POLICY', 'On hold (waiting for the whole order)'],
  ['ON_HOLD', 'UNKNOWN_UOM', 'On hold (unit not recognised)'],
];

describe('repStatusLabel', () => {
  it.each(repLabels)('%s %s → %s', (code, reason, label) => {
    expect(repStatusLabel(code, reason)).toBe(label);
  });
});

describe('the engine fills in explanations', () => {
  it('gives the Deccan hold the PRD §7 sentence', () => {
    const input = inputs({
      lines: [
        soLine({ soLine: 1, part: 'CHR-14', description: 'Chromebook 14″, 8 GB RAM, 128 GB', qty: 40, unitPricePaise: 2_850_000 }),
        soLine({ soLine: 2, part: 'DCK-USBC', description: 'USB-C dock, 100 W, dual display', qty: 6, unitPricePaise: 620_000 }),
      ],
      shipments: [ship(1, 40, { part: 'CHR-14' })],
      allowPartialInvoices: false,
    });
    input.customer.name = 'Deccan Institute of Science';
    const result = computeOrderBillability(input);
    expect(result.lines[0].holds[0].explanation).toBe(
      'Deccan Institute of Science does not accept partial invoices. Line 2 (6 × USB-C dock) has not shipped yet, ' +
        'so the 40 × Chromebook 14″ already shipped are held. ' +
        '₹11,77,200.00 will become billable as one invoice once line 2 ships.',
    );
    expect(result.repStatus.label).toBe('On hold (waiting for the whole order)');
  });

  it('explains every hold, flag and warning it produces', () => {
    const input = inputs({
      lines: [
        soLine({ soLine: 1, qty: 10 }),
        soLine({ soLine: 2, part: 'B', status: 'cancelled' }),
        soLine({ soLine: 3, part: 'C', qty: 100 }),
      ],
      shipments: [
        ship(1, 12),
        ship(1, 1, { part: 'WRONG' }),
        ship(1, 2, { part: 'SUB' }),
        ship(2, 1, { part: 'B' }),
        ship(3, 2, { part: 'C', uom: 'DZ' }),
        ship(3, 1, { part: 'C', uom: 'PK' }),
      ],
      approvals: [{ soNumber: 'SO-1', soLine: 1, substitutePart: 'SUB', active: true }],
      conversions: [{ part: null, fromUnit: 'DZ', toUnit: 'EA', factor: 12 }],
      billingContact: null,
    });
    const result = computeOrderBillability(input);
    const items = [...result.warnings, ...result.lines.flatMap((line) => [...line.holds, ...line.flags])];
    expect(items.map((item) => item.code).toSorted()).toEqual([
      'CANCELLED_BUT_SHIPPED',
      'MISSING_BILLING_CONTACT',
      'OVER_SHIPPED',
      'SUBSTITUTION_APPROVED',
      'SUBSTITUTION_UNAPPROVED',
      'UNKNOWN_UOM',
      'UOM_CONVERTED',
    ]);
    for (const item of items) {
      expect(item.explanation, item.code).toMatch(/\.$/);
    }
    expect(result.repStatus.label).toBe('Ready to bill');
  });
});
