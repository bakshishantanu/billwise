import { describe, expect, it } from 'vitest';
import { computeOrderBillability } from '../../../src/modules/billing/domain/index.js';
import { classifyShipmentLines } from '../../../src/modules/shipments/domain/classifyShipmentLines.js';
import { PO, inputs, invoiced, ship, soLine } from './billingInputs.js';

/**
 * Edge cases the rule and status tests do not pin down. Defaults from
 * billingInputs.js: SO-1 line 1, part WID-1, 10 EA at 10,000 paise each,
 * partial invoices allowed. Each test works out its expected values by hand.
 */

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

/**
 * A raw supplier line on PO-9001/10 (SO line 1), before dedupe.
 * @param {string} id
 * @param {number} rowNumber
 * @param {string} tracking
 * @param {number} qty
 */
const raw = (id, rowNumber, tracking, qty) => ({
  id,
  rowNumber,
  supplier: 'ARAVALI',
  tracking,
  poNumber: PO,
  poLine: 10,
  partShipped: 'WID-1',
  qty,
  uom: 'EA',
  shipDate: '2026-11-30',
});

describe('shipped exactly = ordered after a duplicate is excluded', () => {
  // `a` 6 EA (tracking T1), `b` the same line again (same dedupe key), `c` 4 EA (tracking T2).
  const classified = classifyShipmentLines({
    fileDate: '2026-12-01',
    partPrefix: '',
    lines: [raw('a', 2, 'T1', 6), raw('b', 3, 'T1', 6), raw('c', 4, 'T2', 4)],
    previous: [],
    isKnownPoLine: (poNumber, poLine) => poNumber === PO && poLine === 10,
  });
  const counted = classified.filter((line) => line.counted);

  it('the classifier keeps the duplicate out of the counted lines', () => {
    // a counted; b repeats a → duplicateOf 'a', not counted; c counted.
    expect(classified.map((line) => [line.id, line.counted, line.duplicateOf])).toEqual([
      ['a', true, null],
      ['b', false, 'a'],
      ['c', true, null],
    ]);
  });

  it('bills exactly the ordered quantity, with no over-shipment flag', () => {
    // shipped = 6 + 4 = 10 (16 if b were counted); billable = min(10, 10) − 0 = 10;
    // 10 > 10 is false → no OVER_SHIPPED; billablePaise = 10 × 10,000 = 100,000.
    const line = firstLine({ shipments: counted });
    expect(line).toMatchObject({ shipped: 10, billable: 10, status: 'BILLABLE', billablePaise: 100_000 });
    expect(flagOf(line, 'OVER_SHIPPED')).toBeUndefined();
  });

  it('counts the order as complete for a no-partial customer', () => {
    // only active line: shipped 10 ≥ ordered 10 → complete → no policy hold; billable 10.
    const result = compute({ shipments: counted, allowPartialInvoices: false });
    expect(result.complete).toBe(true);
    expect(holdOf(result.lines[0], 'HELD_CUSTOMER_POLICY')).toBeUndefined();
    expect(result.lines[0].billable).toBe(10);
  });
});

describe('over-shipment on a line that is already partly invoiced', () => {
  it('bills only up to ordered minus invoiced and flags the excess', () => {
    // shipped = 10 + 3 = 13; invoiced 7.
    // billable = max(0, min(13, 10) − 7) = 3; OVER_SHIPPED qty = 13 − 10 = 3.
    // status: 7 < 10, no holds, billable 3 > 0, 13 ≥ 10 → BILLABLE.
    // billablePaise = 3 × 10,000 = 30,000; invoicedPaise = 7 × 10,000 = 70,000;
    // outstandingPaise = max(0, 10 − 7 − 3) × 10,000 = 0.
    const result = compute({ shipments: [ship(1, 10), ship(1, 3)], invoices: [invoiced(1, 7)] });
    const [line] = result.lines;
    expect(line).toMatchObject({
      shipped: 13,
      invoiced: 7,
      billable: 3,
      status: 'BILLABLE',
      billablePaise: 30_000,
      invoicedPaise: 70_000,
      outstandingPaise: 0,
    });
    expect(flagOf(line, 'OVER_SHIPPED')).toMatchObject({ qty: 3 });
    expect(result.repStatus.code).toBe('READY_TO_BILL');
  });

  it('keeps the over-shipment flag on a fully invoiced line', () => {
    // shipped 12, invoiced 10 → billable = max(0, 10 − 10) = 0; invoiced ≥ ordered → INVOICED.
    // OVER_SHIPPED qty = 12 − 10 = 2; only active line INVOICED → BILLED.
    const result = compute({ shipments: [ship(1, 12)], invoices: [invoiced(1, 10)] });
    const [line] = result.lines;
    expect(line).toMatchObject({ billable: 0, status: 'INVOICED' });
    expect(flagOf(line, 'OVER_SHIPPED')).toMatchObject({ qty: 2 });
    expect(result.repStatus.code).toBe('BILLED');
  });
});

describe('a unit conversion giving a non-integer result', () => {
  const boxLine = soLine({ unit: 'BX', qty: 5, unitPricePaise: 100_000 });
  const boxOfTen = { part: null, fromUnit: 'BX', toUnit: 'EA', factor: 10 };

  it('holds the fractional shipment as UNKNOWN_UOM without rounding, and still bills the whole one', () => {
    // 20 EA / 10 = 2 BX → counted, UOM_CONVERTED qty 2.
    // 15 EA / 10 = 1.5 BX → not whole → UNKNOWN_UOM qty 15 (in EA, the shipped unit); not 1 or 2.
    // shipped = 2; billable = min(2, 5) − 0 = 2 > 0 → row 5 skipped; 2 < 5 → PARTIALLY_SHIPPED.
    const line = firstLine({
      lines: [boxLine],
      shipments: [ship(1, 20, { uom: 'EA' }), ship(1, 15, { uom: 'EA' })],
      conversions: [boxOfTen],
    });
    expect(line).toMatchObject({ shipped: 2, billable: 2, status: 'PARTIALLY_SHIPPED' });
    expect(Number.isInteger(line.shipped)).toBe(true);
    expect(flagOf(line, 'UOM_CONVERTED')).toMatchObject({ qty: 2 });
    expect(holdOf(line, 'UNKNOWN_UOM')).toMatchObject({ qty: 15, owner: 'billing' });
  });

  it('makes the line UNKNOWN_UOM when the fractional shipment is all there is', () => {
    // 15 EA / 10 = 1.5 → held; shipped 0, billable 0, UNKNOWN_UOM qty 15 → row 5 → UNKNOWN_UOM.
    const line = firstLine({ lines: [boxLine], shipments: [ship(1, 15, { uom: 'EA' })], conversions: [boxOfTen] });
    expect(line).toMatchObject({ shipped: 0, billable: 0, status: 'UNKNOWN_UOM' });
    expect(holdOf(line, 'UNKNOWN_UOM')?.qty).toBe(15);
  });
});

describe('a part-specific conversion wins over a generic one', () => {
  // Generic listed first, so the rule's position in the list can't decide.
  const generic = { part: null, fromUnit: 'BX', toUnit: 'EA', factor: 10 };
  const forWid1 = { part: 'WID-1', fromUnit: 'BX', toUnit: 'EA', factor: 12 };

  it('uses the part rule for its part and the generic rule for other parts', () => {
    // Line 1 (WID-1, 24 EA): 2 BX × 12 = 24 (generic would give 20) → billable 24, BILLABLE.
    // Line 2 (B, 20 EA): no rule for B → generic 2 BX × 10 = 20 → BILLABLE.
    const result = compute({
      lines: [soLine({ soLine: 1, qty: 24 }), soLine({ soLine: 2, part: 'B', qty: 20 })],
      shipments: [ship(1, 2, { uom: 'BX' }), ship(2, 2, { part: 'B', uom: 'BX' })],
      conversions: [generic, forWid1],
    });
    const [line1, line2] = result.lines;
    expect(line1).toMatchObject({ shipped: 24, billable: 24, status: 'BILLABLE' });
    expect(flagOf(line1, 'UOM_CONVERTED')).toMatchObject({ qty: 24 });
    expect(line2).toMatchObject({ shipped: 20, billable: 20, status: 'BILLABLE' });
  });

  it('uses the part rule when reading it backwards too', () => {
    // Line in BX (qty 2); shipped 24 EA. Part rule: 24 / 12 = 2 BX → BILLABLE.
    // Generic would give 24 / 10 = 2.4 → UNKNOWN_UOM.
    const line = firstLine({
      lines: [soLine({ unit: 'BX', qty: 2 })],
      shipments: [ship(1, 24, { uom: 'EA' })],
      conversions: [generic, forWid1],
    });
    expect(line).toMatchObject({ shipped: 2, billable: 2, status: 'BILLABLE' });
    expect(line.holds).toEqual([]);
  });
});

describe('a substitute approved and then revoked', () => {
  const approval = { soNumber: 'SO-1', soLine: 1, substitutePart: 'WID-1-B', active: true };
  const shipments = [ship(1, 5, { part: 'WID-1-B' })];

  it('counts the substitute while the approval is active', () => {
    // 5 × WID-1-B with an active approval → shipped 5; billable = min(5, 10) − 0 = 5.
    const line = firstLine({ shipments, approvals: [approval] });
    expect(line).toMatchObject({ shipped: 5, billable: 5 });
    expect(flagOf(line, 'SUBSTITUTION_APPROVED')).toMatchObject({ qty: 5 });
    expect(line.notes).toEqual(['ordered WID-1, shipped approved substitute WID-1-B']);
  });

  it('holds the same shipment once the approval is revoked', () => {
    // Same input, approval active: false → wrong part: shipped 0, billable 0,
    // SUBSTITUTION_UNAPPROVED qty 5, amount 5 × 10,000 = 50,000, owner purchasing.
    // Row 5 → SUBSTITUTION_UNAPPROVED; rep status On hold.
    const result = compute({ shipments, approvals: [{ ...approval, active: false }] });
    const [line] = result.lines;
    expect(line).toMatchObject({ shipped: 0, billable: 0, status: 'SUBSTITUTION_UNAPPROVED' });
    expect(holdOf(line, 'SUBSTITUTION_UNAPPROVED')).toMatchObject({ qty: 5, amountPaise: 50_000, owner: 'purchasing' });
    // The part as on the supplier's papers, for whoever records an approval.
    expect(holdOf(line, 'SUBSTITUTION_UNAPPROVED').shippedParts).toEqual(['WID-1-B']);
    expect(flagOf(line, 'SUBSTITUTION_APPROVED')).toBeUndefined();
    expect(line.notes).toEqual([]);
    expect(result.repStatus).toMatchObject({ code: 'ON_HOLD', reason: 'SUBSTITUTION_UNAPPROVED' });
  });

  it('counts the substitute when a revoked record sits next to a later active one', () => {
    // An active approval for the part exists → counted: shipped 5, billable 5, no hold.
    const line = firstLine({ shipments, approvals: [{ ...approval, active: false }, approval] });
    expect(line).toMatchObject({ shipped: 5, billable: 5 });
    expect(line.holds).toEqual([]);
  });
});

describe('a no-partial customer whose only unshipped line is cancelled', () => {
  const lines = [
    soLine({ soLine: 1 }),
    soLine({ soLine: 2, part: 'B', qty: 5, unitPricePaise: 2000, status: 'cancelled' }),
  ];

  it('treats the order as complete and bills it', () => {
    // Active lines = [1]; shipped 10 ≥ 10 → complete → no policy hold.
    // Line 1: billable 10 → BILLABLE. Line 2: cancelled, nothing shipped → CANCELLED.
    // totals: billable 10 × 10,000 = 100,000; outstanding max(0, 10 − 0 − 10) = 0 (+ 0 cancelled); held 0.
    const result = compute({ lines, shipments: [ship(1, 10)], allowPartialInvoices: false });
    expect(result.complete).toBe(true);
    expect(result.lines.map((line) => [line.status, line.billable])).toEqual([
      ['BILLABLE', 10],
      ['CANCELLED', 0],
    ]);
    expect(result.totals).toMatchObject({ billablePaise: 100_000, outstandingPaise: 0, heldPaise: 0 });
    expect(result.repStatus.code).toBe('READY_TO_BILL');
  });

  it('still bills it when the cancelled line was partly shipped anyway', () => {
    // Cancelled lines never count towards completeness → still complete; line 1 billable 10.
    // Line 2: 2 × B shipped → CANCELLED_BUT_SHIPPED, hold 2 × 2,000 = 4,000, owner purchasing.
    const result = compute({ lines, shipments: [ship(1, 10), ship(2, 2, { part: 'B' })], allowPartialInvoices: false });
    const [line1, line2] = result.lines;
    expect(result.complete).toBe(true);
    expect(line1).toMatchObject({ status: 'BILLABLE', billable: 10 });
    expect(line2.status).toBe('CANCELLED_BUT_SHIPPED');
    expect(holdOf(line2, 'CANCELLED_BUT_SHIPPED')).toMatchObject({ qty: 2, amountPaise: 4000, owner: 'purchasing' });
    expect(result.totals.heldByReason).toEqual({ CANCELLED_BUT_SHIPPED: 4000 });
    expect(result.repStatus.code).toBe('READY_TO_BILL');
  });
});

describe('invoiced > shipped (bad historic data)', () => {
  it('bills 0, never a negative quantity or amount', () => {
    // shipped 3, invoiced 7 → billable = max(0, min(3, 10) − 7) = max(0, −4) = 0 (not −4);
    // billablePaise 0 (not −40,000). Status: 7 < 10, no holds, 3 > 0, 3 < 10 → PARTIALLY_SHIPPED.
    // outstandingPaise = max(0, 10 − 7 − 0) × 10,000 = 30,000.
    // Rep status: nothing billable, no holds, not all invoiced, shipped > 0 → PARTLY_SHIPPED.
    const result = compute({ shipments: [ship(1, 3)], invoices: [invoiced(1, 7)] });
    const [line] = result.lines;
    expect(line).toMatchObject({ billable: 0, billablePaise: 0, status: 'PARTIALLY_SHIPPED', outstandingPaise: 30_000 });
    expect(result.totals.billablePaise).toBe(0);
    expect(result.repStatus.code).toBe('PARTLY_SHIPPED');
  });

  it('marks a line invoiced beyond its ordered quantity INVOICED with nothing outstanding', () => {
    // shipped 4, invoiced 12 > ordered 10 → billable max(0, 4 − 12) = 0; 12 ≥ 10 → INVOICED;
    // outstandingPaise = max(0, 10 − 12 − 0) = 0.
    const line = firstLine({ shipments: [ship(1, 4)], invoices: [invoiced(1, 12)] });
    expect(line).toMatchObject({ billable: 0, billablePaise: 0, status: 'INVOICED', outstandingPaise: 0 });
  });

  it('puts no zero or negative policy hold on the line for a no-partial customer', () => {
    // Line 2 unshipped → order incomplete → policy applies, but line 1's billable is
    // max(0, 3 − 7) = 0, so there is nothing to hold: no HELD_CUSTOMER_POLICY hold.
    const result = compute({
      lines: [soLine({ soLine: 1 }), soLine({ soLine: 2, part: 'B' })],
      shipments: [ship(1, 3)],
      invoices: [invoiced(1, 7)],
      allowPartialInvoices: false,
    });
    const [line1] = result.lines;
    expect(line1).toMatchObject({ billable: 0, status: 'PARTIALLY_SHIPPED' });
    expect(line1.holds).toEqual([]);
    expect(result.totals.billablePaise).toBe(0);
  });
});

describe('every row of the status-precedence table (design §7.1 step 7)', () => {
  const twoLines = [soLine({ soLine: 1 }), soLine({ soLine: 2, part: 'B' })];
  const cancelledTwo = [soLine({ qty: 2, status: 'cancelled' })];

  /**
   * Each case also meets as many later rows as it can, so a wrong order shows.
   * @type {Array<[string, Parameters<typeof inputs>[0], string, Record<string, unknown>]>}
   */
  const rows = [
    [
      // Cancelled: shipped counts the right part in the SO unit only = 1; the wrong part and the
      // PK are held too (holds 2 EA + 1 PK) → row 1 (also invoiced 2 ≥ 2, row 3).
      'row 1: cancelled and shipped',
      {
        lines: cancelledTwo,
        shipments: [ship(1, 1), ship(1, 1, { part: 'WRONG' }), ship(1, 1, { uom: 'PK' })],
        invoices: [invoiced(1, 2)],
      },
      'CANCELLED_BUT_SHIPPED',
      { shipped: 1, billable: 0 },
    ],
    [
      // Cancelled, shipped 0 → row 2 (invoiced 2 ≥ 2 would also be row 3).
      'row 2: cancelled, nothing shipped',
      { lines: cancelledTwo, invoices: [invoiced(1, 2)] },
      'CANCELLED',
      { shipped: 0, billable: 0 },
    ],
    [
      // invoiced 10 ≥ 10 → row 3. billable max(0, 4 − 10) = 0, wrong part 2 held (row 5),
      // no-partial with line 2 unshipped (row 4 needs held qty; there is none).
      'row 3: invoiced ≥ ordered',
      {
        lines: twoLines,
        shipments: [ship(1, 4), ship(1, 2, { part: 'WRONG' })],
        invoices: [invoiced(1, 10)],
        allowPartialInvoices: false,
      },
      'INVOICED',
      { billable: 0 },
    ],
    [
      // Draft billable 4 → policy holds 4, billable 0. Holds: policy 4, wrong part 6, PK 7.
      // Row 4 wins although the row-5 holds are larger.
      'row 4: policy hold with held quantity',
      {
        lines: twoLines,
        shipments: [ship(1, 4), ship(1, 6, { part: 'WRONG' }), ship(1, 7, { uom: 'PK' })],
        allowPartialInvoices: false,
      },
      'HELD_CUSTOMER_POLICY',
      { shipped: 4, billable: 0 },
    ],
    [
      // shipped 0 (row 6 would fit), billable 0, wrong part 4 held → row 5.
      'row 5: wrong part only',
      { shipments: [ship(1, 4, { part: 'WRONG' })] },
      'SUBSTITUTION_UNAPPROVED',
      { shipped: 0, billable: 0 },
    ],
    [
      // billable 0; holds wrong 2 EA, unknown 3 PK → different units, not compared →
      // table order → SUBSTITUTION_UNAPPROVED.
      'row 5: a wrong part wins over a larger unknown-unit hold',
      { shipments: [ship(1, 2, { part: 'WRONG' }), ship(1, 3, { uom: 'PK' })] },
      'SUBSTITUTION_UNAPPROVED',
      { billable: 0 },
    ],
    [
      // billable 0; holds unknown 3 PK, wrong 3 EA → table order → SUBSTITUTION_UNAPPROVED.
      'row 5: equal quantities also go to SUBSTITUTION_UNAPPROVED',
      { shipments: [ship(1, 3, { uom: 'PK' }), ship(1, 3, { part: 'WRONG' })] },
      'SUBSTITUTION_UNAPPROVED',
      { billable: 0 },
    ],
    [
      // shipped 4, invoiced 4 → billable max(0, 4 − 4) = 0; wrong part 2 held → row 5
      // (4 < 10 would also be row 7).
      'row 5: billable 0 because the shipped part is already invoiced',
      { shipments: [ship(1, 4), ship(1, 2, { part: 'WRONG' })], invoices: [invoiced(1, 4)] },
      'SUBSTITUTION_UNAPPROVED',
      { shipped: 4, billable: 0 },
    ],
    [
      // No-partial, line 2 fully shipped, line 1 nothing → incomplete, policy applies,
      // but line 1 has no held qty (billable 0) → row 4 skipped; no holds → shipped 0 → row 6.
      'row 6: nothing shipped while a policy hold applies to the order',
      {
        lines: twoLines,
        shipments: [ship(2, 10, { part: 'B' })],
        allowPartialInvoices: false,
      },
      'NOT_SHIPPED',
      { shipped: 0, billable: 0 },
    ],
    [
      // shipped 4, wrong 5 held; billable min(4, 10) − 0 = 4 > 0 → row 5 skipped; 4 < 10 → row 7.
      'row 7: partly shipped with a hold on the same line',
      { shipments: [ship(1, 4), ship(1, 5, { part: 'WRONG' })] },
      'PARTIALLY_SHIPPED',
      { shipped: 4, billable: 4 },
    ],
    [
      // shipped 12 (over), unknown unit 1 held; billable min(12, 10) − 0 = 10 → row 8.
      'row 8: over-shipped with an unknown-unit hold',
      { shipments: [ship(1, 12), ship(1, 1, { uom: 'PK' })] },
      'BILLABLE',
      { shipped: 12, billable: 10 },
    ],
    [
      // shipped 10, invoiced 6 → billable 10 − 6 = 4; 6 < 10, 10 ≥ 10 → row 8.
      'row 8: shipped in full, partly invoiced',
      { shipments: [ship(1, 10)], invoices: [invoiced(1, 6)] },
      'BILLABLE',
      { shipped: 10, billable: 4 },
    ],
  ];

  it.each(rows)('%s → %s', (_name, options, status, expected) => {
    expect(firstLine(options)).toMatchObject({ status, ...expected });
  });

  it('row 6 case: the shipped second line is the one held by the policy', () => {
    // Line 2: 10 B shipped, billable 10 → policy moves 10 to held → HELD_CUSTOMER_POLICY.
    const result = compute({ lines: twoLines, shipments: [ship(2, 10, { part: 'B' })], allowPartialInvoices: false });
    expect(result.lines[1].status).toBe('HELD_CUSTOMER_POLICY');
  });

  it('row 8 case: the hold and the over-shipment are still listed as chips', () => {
    // OVER_SHIPPED qty 12 − 10 = 2; UNKNOWN_UOM qty 1.
    const line = firstLine({ shipments: [ship(1, 12), ship(1, 1, { uom: 'PK' })] });
    expect(flagOf(line, 'OVER_SHIPPED')).toMatchObject({ qty: 2 });
    expect(holdOf(line, 'UNKNOWN_UOM')).toMatchObject({ qty: 1 });
  });
});
