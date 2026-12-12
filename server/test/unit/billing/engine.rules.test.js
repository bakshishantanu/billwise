import { describe, expect, it } from 'vitest';
import { computeOrderBillability } from '../../../src/modules/billing/domain/index.js';
import { inputs, invoiced, ship, soLine } from './billingInputs.js';

/** @param {Parameters<typeof inputs>[0]} options */
const compute = (options) => computeOrderBillability(inputs(options));
/** @param {Parameters<typeof inputs>[0]} options */
const firstLine = (options) => compute(options).lines[0];
/**
 * @param {{ holds: Array<{ code: string }> }} line
 * @param {string} code
 */
const holdOf = (line, code) => line.holds.find((hold) => hold.code === code);
/**
 * @param {{ flags: Array<{ code: string }> }} line
 * @param {string} code
 */
const flagOf = (line, code) => line.flags.find((flag) => flag.code === code);

describe('R1 shipped: only counted lines for this SO line count', () => {
  it('counts shipment lines whose PO line points to the SO line', () => {
    const line = firstLine({ shipments: [ship(1, 4), ship(1, 3)] });
    expect(line.shipped).toBe(7);
    expect(line.billable).toBe(7);
  });

  it('ignores shipment lines for PO lines of other SO lines or unknown PO lines', () => {
    const line = firstLine({
      shipments: [ship(1, 2), ship(1, 5, { poLine: 99 }), ship(1, 5, { poNumber: 'PO-0000' })],
    });
    expect(line.shipped).toBe(2);
  });

  it('adds up an SO line split across two PO lines (two suppliers)', () => {
    const options = { shipments: [ship(1, 6), ship(1, 4, { poNumber: 'PO-9002', poLine: 1 })] };
    const input = inputs(options);
    input.poLines.push({
      poNumber: 'PO-9002',
      poLine: 1,
      soNumber: 'SO-1',
      soLine: 1,
      part: 'WID-1',
      supplierPart: 'WID-1',
    });
    const [line] = computeOrderBillability(input).lines;
    expect(line.shipped).toBe(10);
    expect(line.billable).toBe(10);
  });

  it('ignores PO lines that point to another sales order', () => {
    const input = inputs({ shipments: [ship(1, 3)] });
    input.poLines[0] = { ...input.poLines[0], soNumber: 'SO-2' };
    expect(computeOrderBillability(input).lines[0].shipped).toBe(0);
  });
});

describe('R2 not already invoiced', () => {
  it('bills shipped minus invoiced', () => {
    const line = firstLine({ shipments: [ship(1, 10)], invoices: [invoiced(1, 6)] });
    expect(line).toMatchObject({ shipped: 10, invoiced: 6, billable: 4 });
  });

  it('never goes negative when more was invoiced than shipped', () => {
    const line = firstLine({ shipments: [ship(1, 2)], invoices: [invoiced(1, 5)] });
    expect(line.billable).toBe(0);
  });

  it('only counts invoice lines for this order and line', () => {
    const line = firstLine({
      shipments: [ship(1, 10)],
      invoices: [invoiced(2, 6), { soNumber: 'SO-2', soLine: 1, qty: 6 }],
    });
    expect(line.invoiced).toBe(0);
  });
});

describe('R3 line is active', () => {
  it('holds everything shipped on a cancelled line as CANCELLED_BUT_SHIPPED', () => {
    const line = firstLine({ lines: [soLine({ status: 'cancelled', qty: 2 })], shipments: [ship(1, 2)] });
    expect(line.status).toBe('CANCELLED_BUT_SHIPPED');
    expect(line.billable).toBe(0);
    expect(holdOf(line, 'CANCELLED_BUT_SHIPPED')).toMatchObject({ qty: 2, amountPaise: 20_000, owner: 'purchasing' });
  });

  it('marks a cancelled line with nothing shipped CANCELLED, with no hold', () => {
    const line = firstLine({ lines: [soLine({ status: 'cancelled' })] });
    expect(line.status).toBe('CANCELLED');
    expect(line.holds).toEqual([]);
  });

  it('holds a wrong part shipped on a cancelled line as cancelled-but-shipped only', () => {
    const line = firstLine({ lines: [soLine({ status: 'cancelled' })], shipments: [ship(1, 3, { part: 'OTHER' })] });
    expect(line.status).toBe('CANCELLED_BUT_SHIPPED');
    expect(line.holds.map((hold) => hold.code)).toEqual(['CANCELLED_BUT_SHIPPED']);
    expect(holdOf(line, 'CANCELLED_BUT_SHIPPED')?.qty).toBe(3);
  });
});

describe('R4 right item', () => {
  it.each([
    ['the ordered part', 'WID-1', 'WID-1'],
    ["the PO line's supplier part", 'VG-WID-1', 'WID-1'],
    ['the part once the supplier prefix is removed', 'ZZ-WID-1', 'WID-1'],
  ])('accepts %s', (_name, partShipped, normalisedPart) => {
    const line = firstLine({ shipments: [ship(1, 5, { part: partShipped, normalisedPart })] });
    expect(line.shipped).toBe(5);
    expect(line.holds).toEqual([]);
  });

  it('counts an approved substitute, with a flag and an invoice note', () => {
    const line = firstLine({
      shipments: [ship(1, 5, { part: 'WID-1-B' })],
      approvals: [{ soNumber: 'SO-1', soLine: 1, substitutePart: 'WID-1-B', active: true }],
    });
    expect(line).toMatchObject({ shipped: 5, billable: 5, status: 'PARTIALLY_SHIPPED' });
    expect(flagOf(line, 'SUBSTITUTION_APPROVED')).toMatchObject({ qty: 5 });
    expect(line.notes).toEqual(['ordered WID-1, shipped approved substitute WID-1-B']);
  });

  it('matches the approved substitute after the supplier prefix is removed', () => {
    const line = firstLine({
      shipments: [ship(1, 5, { part: 'VG-WID-1-B', normalisedPart: 'WID-1-B' })],
      approvals: [{ soNumber: 'SO-1', soLine: 1, substitutePart: 'WID-1-B', active: true }],
    });
    expect(line.billable).toBe(5);
  });

  it('holds a substitute whose approval was revoked', () => {
    const line = firstLine({
      shipments: [ship(1, 5, { part: 'WID-1-B' })],
      approvals: [{ soNumber: 'SO-1', soLine: 1, substitutePart: 'WID-1-B', active: false }],
    });
    expect(line.billable).toBe(0);
    expect(holdOf(line, 'SUBSTITUTION_UNAPPROVED')).toMatchObject({ qty: 5, amountPaise: 50_000 });
  });

  it('does not use an approval recorded for another line or another part', () => {
    const line = firstLine({
      shipments: [ship(1, 5, { part: 'WID-1-B' })],
      approvals: [
        { soNumber: 'SO-1', soLine: 2, substitutePart: 'WID-1-B', active: true },
        { soNumber: 'SO-1', soLine: 1, substitutePart: 'WID-1-C', active: true },
      ],
    });
    expect(holdOf(line, 'SUBSTITUTION_UNAPPROVED')?.qty).toBe(5);
  });
});

describe('R5 units converted', () => {
  const tipsBox = { part: 'WID-1', fromUnit: 'BX', toUnit: 'EA', factor: 10 };

  it('converts the shipped unit into the SO unit and flags it', () => {
    const line = firstLine({
      lines: [soLine({ qty: 500 })],
      shipments: [ship(1, 50, { uom: 'BX' })],
      conversions: [tipsBox],
    });
    expect(line).toMatchObject({ shipped: 500, billable: 500, status: 'BILLABLE' });
    expect(flagOf(line, 'UOM_CONVERTED')).toMatchObject({ qty: 500, shippedQty: 50 });
  });

  it('holds a unit with no conversion rule as UNKNOWN_UOM', () => {
    const line = firstLine({ shipments: [ship(1, 2, { uom: 'PK' })] });
    expect(line.shipped).toBe(0);
    expect(holdOf(line, 'UNKNOWN_UOM')).toMatchObject({ qty: 2, owner: 'billing' });
  });

  it('holds a conversion that gives a fractional quantity as UNKNOWN_UOM', () => {
    const line = firstLine({
      lines: [soLine({ unit: 'BX' })],
      shipments: [ship(1, 15, { uom: 'EA' })],
      conversions: [tipsBox],
    });
    expect(line.shipped).toBe(0);
    expect(holdOf(line, 'UNKNOWN_UOM')?.qty).toBe(15);
  });
});

describe('valuing held quantity in the unit the price is in', () => {
  const tipsBox = { part: 'WID-1', fromUnit: 'BX', toUnit: 'EA', factor: 10 };

  it('values a fractional shipment through the rule: 15 EA = 1.5 BX', () => {
    // ₹100.00 a box; 15 EA / 10 = 1.5 BX → 1.5 × 10,000 = 15,000 paise (not 15 × 10,000).
    const line = firstLine({
      lines: [soLine({ unit: 'BX' })],
      shipments: [ship(1, 15, { uom: 'EA' })],
      conversions: [tipsBox],
    });
    expect(holdOf(line, 'UNKNOWN_UOM')).toMatchObject({ qty: 15, amountPaise: 15_000 });
  });

  it('gives no value when there is no rule at all: 2 PK of an EA line', () => {
    // No PK rule → 2 PK can't be put in EA → value unknown, not 2 × 10,000.
    const line = firstLine({ shipments: [ship(1, 2, { uom: 'PK' })] });
    expect(holdOf(line, 'UNKNOWN_UOM')).toMatchObject({ qty: 2, amountPaise: null });
  });

  it('leaves an unknown value out of the held totals and counts it instead', () => {
    // Line 1: 2 PK, no rule → value unknown. Line 2: 3 of a wrong part × 500 = 1,500 known.
    const result = compute({
      lines: [soLine({ soLine: 1 }), soLine({ soLine: 2, part: 'B', unitPricePaise: 500 })],
      shipments: [ship(1, 2, { uom: 'PK' }), ship(2, 3, { part: 'WRONG' })],
    });
    expect(result.totals).toMatchObject({ heldPaise: 1500, unvaluedHolds: 1 });
    expect(result.totals.heldByReason).toEqual({ SUBSTITUTION_UNAPPROVED: 1500 });
  });

  it('gives no value to a wrong part shipped in a unit with no rule', () => {
    // 4 PK of WRONG on an EA line: wrong part, and PK can't be put in EA → value unknown.
    const line = firstLine({ shipments: [ship(1, 4, { part: 'WRONG', uom: 'PK' })] });
    expect(holdOf(line, 'SUBSTITUTION_UNAPPROVED')).toMatchObject({ qty: 4, amountPaise: null });
  });

  it('values a wrong part shipped in a fractional unit through the rule', () => {
    // 15 EA of WRONG on a BX line at 10,000: 1.5 BX → 15,000.
    const line = firstLine({
      lines: [soLine({ unit: 'BX' })],
      shipments: [ship(1, 15, { part: 'WRONG', uom: 'EA' })],
      conversions: [tipsBox],
    });
    expect(holdOf(line, 'SUBSTITUTION_UNAPPROVED')).toMatchObject({ qty: 15, amountPaise: 15_000 });
  });

  it('keeps units apart for a wrong part: 2 EA and 4 PK are two holds, not 6', () => {
    // WRONG on an EA line: 2 EA (2 × 10,000 = 20,000) and 4 PK (no rule → value unknown).
    const line = firstLine({ shipments: [ship(1, 2, { part: 'WRONG' }), ship(1, 4, { part: 'WRONG', uom: 'PK' })] });
    expect(line.holds.map(({ code, qty, unit, amountPaise }) => ({ code, qty, unit, amountPaise }))).toEqual([
      { code: 'SUBSTITUTION_UNAPPROVED', qty: 2, unit: 'EA', amountPaise: 20_000 },
      { code: 'SUBSTITUTION_UNAPPROVED', qty: 4, unit: 'PK', amountPaise: null },
    ]);
  });

  it('keeps units apart for unknown units: 2 PK and 3 CS are two holds, not 5', () => {
    // No PK or CS rule on an EA line → both held, each in its own unit, value unknown.
    const line = firstLine({ shipments: [ship(1, 2, { uom: 'PK' }), ship(1, 3, { uom: 'CS' })] });
    expect(line.holds.map(({ code, qty, unit, amountPaise }) => ({ code, qty, unit, amountPaise }))).toEqual([
      { code: 'UNKNOWN_UOM', qty: 2, unit: 'PK', amountPaise: null },
      { code: 'UNKNOWN_UOM', qty: 3, unit: 'CS', amountPaise: null },
    ]);
  });

  it('marks a cancelled line that got only a wrong part as cancelled but shipped', () => {
    // 2 of WRONG against a cancelled line: shipped (right part) = 0, but something was sent → row 1.
    const line = firstLine({ lines: [soLine({ status: 'cancelled' })], shipments: [ship(1, 2, { part: 'WRONG' })] });
    expect(line).toMatchObject({ status: 'CANCELLED_BUT_SHIPPED', shipped: 0 });
    expect(holdOf(line, 'CANCELLED_BUT_SHIPPED')).toMatchObject({ qty: 2, unit: 'EA' });
  });

  it('keeps units apart on a cancelled line: 3 EA and 2 PK are two holds, not 5', () => {
    // Cancelled EA line: 3 EA (3 × 10,000 = 30,000) and 2 PK (no rule → value unknown).
    // shipped counts the SO unit only (design §7.1 step 4): 3.
    const line = firstLine({
      lines: [soLine({ status: 'cancelled' })],
      shipments: [ship(1, 3), ship(1, 2, { uom: 'PK' })],
    });
    expect(line).toMatchObject({ status: 'CANCELLED_BUT_SHIPPED', shipped: 3 });
    expect(line.holds.map(({ code, qty, unit, amountPaise }) => ({ code, qty, unit, amountPaise }))).toEqual([
      { code: 'CANCELLED_BUT_SHIPPED', qty: 3, unit: 'EA', amountPaise: 30_000 },
      { code: 'CANCELLED_BUT_SHIPPED', qty: 2, unit: 'PK', amountPaise: null },
    ]);
  });

  it('names the on-hold reason from known values, not from an unknown one', () => {
    // Line 1: 50 PK, no rule → value unknown (was 50 × 10,000 = 500,000).
    // Line 2: 1 wrong part × 10,000 = 10,000 known → it names the reason.
    const result = compute({
      lines: [soLine({ soLine: 1 }), soLine({ soLine: 2, part: 'B' })],
      shipments: [ship(1, 50, { uom: 'PK' }), ship(2, 1, { part: 'WRONG' })],
    });
    expect(result.repStatus).toMatchObject({ code: 'ON_HOLD', reason: 'SUBSTITUTION_UNAPPROVED' });
  });
});

describe('R6 customer policy', () => {
  const twoLines = [soLine({ soLine: 1, qty: 40 }), soLine({ soLine: 2, part: 'DCK-1', qty: 6, unitPricePaise: 5000 })];

  it('holds everything on an incomplete order for a no-partial customer', () => {
    const result = compute({ lines: twoLines, shipments: [ship(1, 40)], allowPartialInvoices: false });
    const [line1, line2] = result.lines;
    expect(result.complete).toBe(false);
    expect(line1).toMatchObject({ status: 'HELD_CUSTOMER_POLICY', shipped: 40, billable: 0 });
    expect(holdOf(line1, 'HELD_CUSTOMER_POLICY')).toMatchObject({ qty: 40, amountPaise: 400_000, owner: 'sales_rep' });
    expect(line2.status).toBe('NOT_SHIPPED');
    expect(result.totals.billablePaise).toBe(0);
  });

  it('releases the hold once every active line has shipped', () => {
    const result = compute({
      lines: twoLines,
      shipments: [ship(1, 40), ship(2, 6, { part: 'DCK-1' })],
      allowPartialInvoices: false,
    });
    expect(result.complete).toBe(true);
    expect(result.lines.map((line) => line.status)).toEqual(['BILLABLE', 'BILLABLE']);
    expect(result.totals.billablePaise).toBe(430_000);
  });

  it('does not wait for a cancelled line', () => {
    const lines = [twoLines[0], { ...twoLines[1], status: /** @type {const} */ ('cancelled') }];
    const result = compute({ lines, shipments: [ship(1, 40)], allowPartialInvoices: false });
    expect(result.complete).toBe(true);
    expect(result.lines[0].billable).toBe(40);
  });

  it('bills a partial shipment when the customer allows it', () => {
    const result = compute({ lines: twoLines, shipments: [ship(1, 40)] });
    expect(result.lines[0].billable).toBe(40);
  });
});

describe('R7 capped at ordered', () => {
  it('bills only the ordered quantity and flags the excess', () => {
    const line = firstLine({ shipments: [ship(1, 10), ship(1, 2)] });
    expect(line).toMatchObject({ shipped: 12, billable: 10, status: 'BILLABLE' });
    expect(flagOf(line, 'OVER_SHIPPED')).toMatchObject({ qty: 2 });
  });

  it('caps an over-shipped line that is already partly invoiced', () => {
    const line = firstLine({ shipments: [ship(1, 12)], invoices: [invoiced(1, 4)] });
    expect(line.billable).toBe(6);
  });
});

describe('order totals and warnings', () => {
  it('values billable, invoiced, outstanding and held quantities at the SO unit price', () => {
    const lines = [
      soLine({ soLine: 1, qty: 10, unitPricePaise: 1000 }),
      soLine({ soLine: 2, part: 'B', qty: 4, unitPricePaise: 500 }),
      soLine({ soLine: 3, part: 'C', qty: 2, unitPricePaise: 300, status: 'cancelled' }),
    ];
    const result = compute({
      lines,
      shipments: [ship(1, 8), ship(2, 3, { part: 'WRONG' }), ship(3, 2, { part: 'C' })],
      invoices: [invoiced(1, 5)],
    });
    expect(result.totals).toEqual({
      billablePaise: 3000,
      invoicedPaise: 5000,
      outstandingPaise: 2000 + 2000,
      heldPaise: 1500 + 600,
      heldByReason: { SUBSTITUTION_UNAPPROVED: 1500, CANCELLED_BUT_SHIPPED: 600 },
      unvaluedHolds: 0,
    });
    expect(result.lines[0]).toMatchObject({ billablePaise: 3000, invoicedPaise: 5000, outstandingPaise: 2000 });
    expect(result.lines[2].outstandingPaise).toBe(0);
  });

  it('warns when the customer has no billing contact, without blocking billing', () => {
    const result = compute({ shipments: [ship(1, 10)], billingContact: null });
    expect(result.warnings.map((warning) => warning.code)).toEqual(['MISSING_BILLING_CONTACT']);
    expect(result.totals.billablePaise).toBe(100_000);
  });

  it('has no warnings when a billing contact exists', () => {
    expect(compute({}).warnings).toEqual([]);
  });
});

describe('rep-facing status', () => {
  const twoLines = [soLine({ soLine: 1 }), soLine({ soLine: 2, part: 'B' })];

  it.each([
    ['nothing shipped', {}, 'WAITING_ON_SUPPLIER'],
    ['something billable', { shipments: [ship(1, 3)] }, 'READY_TO_BILL'],
    ['shipped and invoiced, more to come', { shipments: [ship(1, 3)], invoices: [invoiced(1, 3)] }, 'PARTLY_SHIPPED'],
    ['everything invoiced', { shipments: [ship(1, 10), ship(2, 10, { part: 'B' })], invoices: [invoiced(1, 10), invoiced(2, 10)] }, 'BILLED'],
  ])('%s → %s', (_name, options, code) => {
    expect(compute({ lines: twoLines, ...options }).repStatus.code).toBe(code);
  });

  it('shows a wrong part as on hold, never as waiting on the supplier', () => {
    const result = compute({ shipments: [ship(1, 10, { part: 'WRONG' })] });
    expect(result.repStatus).toMatchObject({ code: 'ON_HOLD', reason: 'SUBSTITUTION_UNAPPROVED' });
  });

  it('shows a policy hold as on hold', () => {
    const result = compute({ lines: twoLines, shipments: [ship(1, 10)], allowPartialInvoices: false });
    expect(result.repStatus).toMatchObject({ code: 'ON_HOLD', reason: 'HELD_CUSTOMER_POLICY' });
  });

  it('shows an order whose lines are all cancelled as cancelled, not billed', () => {
    // No active lines and nothing invoiced → not "Billed".
    const result = compute({ lines: [soLine({ status: 'cancelled' })] });
    expect(result.repStatus).toEqual({ code: 'CANCELLED', label: 'Cancelled' });
  });

  it('ignores a cancelled line once the rest is invoiced', () => {
    const lines = [soLine({ soLine: 1 }), soLine({ soLine: 2, part: 'B', status: 'cancelled' })];
    const result = compute({ lines, shipments: [ship(1, 10), ship(2, 2, { part: 'B' })], invoices: [invoiced(1, 10)] });
    expect(result.repStatus.code).toBe('BILLED');
  });
});
