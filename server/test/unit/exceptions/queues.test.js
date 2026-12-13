import { describe, expect, it } from 'vitest';
import { KINDS, deriveQueues, supplierCodes } from '../../../src/modules/exceptions/domain/queues.js';

/** @param {object} [overrides] */
const line = (overrides = {}) => ({
  soLine: 1,
  part: 'UPS-1K',
  description: 'UPS 1 kVA',
  unit: 'EA',
  cancelled: false,
  status: 'BILLABLE',
  ordered: 4,
  shipped: 4,
  holds: [],
  flags: [],
  ...overrides,
});

/** @param {object} [overrides] */
const row = (overrides = {}) => ({
  id: 'R-1',
  fileName: 'vega_2026-12-02.csv',
  rowNumber: 2,
  shipmentId: 'VS-1',
  partShipped: 'VG-UPS-1K',
  normalisedPart: 'UPS-1K',
  qty: 4,
  uom: 'EA',
  shipDate: '2026-12-01',
  tracking: 'VS-88213-IN',
  counted: true,
  duplicateOf: null,
  ...overrides,
});

/**
 * What came against a PO line, as billing works it out.
 * @param {number} ordered @param {number} arrived @param {Array<{ qty: number, unit: string }>} [unconverted]
 */
const arrival = (ordered, arrived, unconverted = []) => ({ ordered, arrived, unit: 'EA', unconverted });

/** @param {object} [overrides] */
const poLine = (overrides = {}) => ({
  poNumber: 'PO-7013',
  poLine: 1,
  soLine: 1,
  supplierCode: 'VEGA',
  part: 'UPS-1K',
  qty: 4,
  uom: 'EA',
  arrival: arrival(4, 4),
  shipmentLines: [row()],
  ...overrides,
});

/** A PO line nothing has come against yet. */
const shortPoLine = (overrides = {}) => poLine({ arrival: arrival(4, 0), shipmentLines: [], ...overrides });

/** @param {object} [overrides] */
const order = (overrides = {}) => ({
  soNumber: 'SO-5011',
  customerName: 'Western Ghats Research',
  lines: [line()],
  poLines: [poLine()],
  ...overrides,
});

const supplierNames = new Map([
  ['VEGA', 'Vega Scientific'],
  ['ARAVALI', 'Aravali Distribution'],
]);

const derive = (orders, unmatched = []) => deriveQueues({ orders, unmatched, supplierNames });

const hold = (code, qty, unit = 'EA') => ({ code, qty, unit, amountPaise: 0, owner: 'purchasing', explanation: `${code} explained.` });

describe('deriving the exception queues', () => {
  it('has one queue per kind, all empty when nothing is wrong', () => {
    const queues = derive([order()]);

    expect(Object.keys(queues)).toEqual(KINDS);
    expect(Object.values(queues).every((items) => items.length === 0)).toBe(true);
  });

  it('puts a cancelled line that was shipped in its queue, with who must take it back', () => {
    const queues = derive([
      order({
        soNumber: 'SO-5004',
        lines: [
          line({
            soLine: 2,
            part: 'LBL-PRN',
            description: 'Label printer',
            cancelled: true,
            status: 'CANCELLED_BUT_SHIPPED',
            ordered: 2,
            shipped: 2,
            holds: [hold('CANCELLED_BUT_SHIPPED', 2), hold('CANCELLED_BUT_SHIPPED', 1, 'PK')],
          }),
        ],
        poLines: [poLine({ poNumber: 'PO-7005', poLine: 2, soLine: 2, part: 'LBL-PRN' })],
      }),
    ]);

    expect(queues['cancelled-but-shipped']).toEqual([
      {
        kind: 'cancelled-but-shipped',
        refId: 'SO-5004:2',
        soNumber: 'SO-5004',
        soLine: 2,
        customerName: 'Western Ghats Research',
        part: 'LBL-PRN',
        description: 'Label printer',
        held: [
          { qty: 2, unit: 'EA' },
          { qty: 1, unit: 'PK' },
        ],
        suppliers: [{ code: 'VEGA', name: 'Vega Scientific', poNumber: 'PO-7005', poLine: 2 }],
        explanation: 'CANCELLED_BUT_SHIPPED explained. CANCELLED_BUT_SHIPPED explained.',
      },
    ]);
  });

  it('names the part that came instead on an unapproved substitution, as the engine holds it', () => {
    const queues = derive([
      order({
        lines: [
          line({
            status: 'SUBSTITUTION_UNAPPROVED',
            shipped: 0,
            holds: [{ ...hold('SUBSTITUTION_UNAPPROVED', 4), shippedParts: ['VG-UPS-1K5'] }],
          }),
        ],
      }),
    ]);

    expect(queues['unapproved-substitution']).toEqual([
      expect.objectContaining({
        kind: 'unapproved-substitution',
        refId: 'SO-5011:1',
        part: 'UPS-1K',
        shippedParts: ['VG-UPS-1K5'],
        held: [{ qty: 4, unit: 'EA' }],
        suppliers: [{ code: 'VEGA', name: 'Vega Scientific', poNumber: 'PO-7013', poLine: 1 }],
      }),
    ]);
  });

  it('lists only the unapproved one of two substitutes on a line', () => {
    // UPS-1K5 is approved and counted; UPS-2K is not approved, so only it is held.
    const approved = { code: 'SUBSTITUTION_APPROVED', qty: 2, substitutePart: 'UPS-1K5', explanation: 'Approved.' };
    const queues = derive([
      order({
        lines: [
          line({
            status: 'SUBSTITUTION_UNAPPROVED',
            shipped: 2,
            flags: [approved],
            holds: [{ ...hold('SUBSTITUTION_UNAPPROVED', 2), shippedParts: ['VG-UPS-2K'] }],
          }),
        ],
        poLines: [
          poLine({
            shipmentLines: [
              row({ qty: 2, partShipped: 'VG-UPS-1K5', normalisedPart: 'UPS-1K5' }),
              row({ id: 'R-2', qty: 2, partShipped: 'VG-UPS-2K', normalisedPart: 'UPS-2K' }),
            ],
          }),
        ],
      }),
    ]);

    expect(queues['unapproved-substitution']).toEqual([expect.objectContaining({ shippedParts: ['VG-UPS-2K'], held: [{ qty: 2, unit: 'EA' }] })]);
  });

  it('lists an over-shipped line with its excess', () => {
    const flag = { code: 'OVER_SHIPPED', qty: 2, explanation: '12 shipped against 10 ordered.' };
    const queues = derive([order({ lines: [line({ ordered: 10, shipped: 12, flags: [flag] })] })]);

    expect(queues['over-shipment']).toEqual([
      expect.objectContaining({
        kind: 'over-shipment',
        refId: 'SO-5011:1',
        ordered: 10,
        shipped: 12,
        excess: 2,
        unit: 'EA',
        explanation: '12 shipped against 10 ordered.',
      }),
    ]);
  });

  it('lists each duplicate row by its own id, with the row it repeats', () => {
    const duplicateOf = { fileName: 'aravali_2026-12-01.csv', rowNumber: 3, shipmentId: 'ARV-1' };
    const queues = derive([
      order({ poLines: [poLine({ supplierCode: 'ARAVALI', shipmentLines: [row(), row({ id: 'R-9', counted: false, duplicateOf })] })] }),
    ]);

    expect(queues.duplicate).toEqual([
      {
        kind: 'duplicate',
        refId: 'R-9',
        soNumber: 'SO-5011',
        soLine: 1,
        poNumber: 'PO-7013',
        poLine: 1,
        supplier: { code: 'ARAVALI', name: 'Aravali Distribution' },
        fileName: 'vega_2026-12-02.csv',
        rowNumber: 2,
        shipmentId: 'VS-1',
        partShipped: 'VG-UPS-1K',
        qty: 4,
        uom: 'EA',
        shipDate: '2026-12-01',
        tracking: 'VS-88213-IN',
        duplicateOf,
      },
    ]);
  });

  it('lists each unmatched row by its own id, with its supplier', () => {
    const unmatched = {
      id: 'U-1',
      supplier: 'ARAVALI',
      fileName: 'aravali_2026-12-11.csv',
      fileDate: '2026-12-11',
      rowNumber: 2,
      shipmentId: 'ARV-30602',
      poNumber: 'PO-7999',
      poLine: 1,
      partShipped: 'LBL-PRN',
      qty: 1,
      uom: 'EA',
      shipDate: '2026-12-10',
      tracking: 'AD4411780',
    };

    const queues = derive([], [unmatched]);

    expect(queues['unmatched-shipment']).toEqual([
      {
        kind: 'unmatched-shipment',
        refId: 'U-1',
        supplier: { code: 'ARAVALI', name: 'Aravali Distribution' },
        fileName: 'aravali_2026-12-11.csv',
        rowNumber: 2,
        shipmentId: 'ARV-30602',
        poNumber: 'PO-7999',
        poLine: 1,
        partShipped: 'LBL-PRN',
        qty: 1,
        uom: 'EA',
        shipDate: '2026-12-10',
        tracking: 'AD4411780',
      },
    ]);
  });

  it('lists the PO lines of active SO lines still short, by supplier name, then PO', () => {
    const queues = derive([
      order({
        soNumber: 'SO-5001',
        lines: [line({ ordered: 6, shipped: 0, part: 'DCK-USBC', description: 'USB-C dock', status: 'NOT_SHIPPED' })],
        poLines: [shortPoLine({ poNumber: 'PO-7002', part: 'DCK-USBC', arrival: arrival(6, 0) })],
      }),
      order({
        soNumber: 'SO-5002',
        lines: [line({ ordered: 24, shipped: 12, part: 'MON-24' }), line({ soLine: 2, cancelled: true, ordered: 3, shipped: 0 })],
        poLines: [
          // Part shipped: still listed, with what is still to come.
          poLine({ poNumber: 'PO-7003', poLine: 10, supplierCode: 'ARAVALI', part: 'MON-24', arrival: arrival(24, 12) }),
          // Short, but its SO line is cancelled: nothing more is wanted.
          shortPoLine({ poNumber: 'PO-7003', poLine: 20, soLine: 2, supplierCode: 'ARAVALI' }),
        ],
      }),
      order({ soNumber: 'SO-5006' }),
    ]);

    expect(queues['outstanding-po-line'].map((item) => item.refId)).toEqual(['PO-7003:10', 'PO-7002:1']);
    expect(queues['outstanding-po-line'][0]).toEqual({
      kind: 'outstanding-po-line',
      refId: 'PO-7003:10',
      poNumber: 'PO-7003',
      poLine: 10,
      supplier: { code: 'ARAVALI', name: 'Aravali Distribution' },
      soNumber: 'SO-5002',
      soLine: 1,
      customerName: 'Western Ghats Research',
      part: 'MON-24',
      description: 'UPS 1 kVA',
      ordered: 24,
      arrived: 12,
      outstanding: 12,
      unit: 'EA',
      unconverted: [],
    });
  });

  it("goes by each PO line's own figures, not its SO line's", () => {
    // One SO line of 10, bought on two POs: 6 of 6 came on the first, 0 of 4 on the second.
    const queues = derive([
      order({
        lines: [line({ ordered: 10, shipped: 6, status: 'PARTIALLY_SHIPPED' })],
        poLines: [
          poLine({ poNumber: 'PO-7020', qty: 6, arrival: arrival(6, 6) }),
          shortPoLine({ poNumber: 'PO-7021', qty: 4, arrival: arrival(4, 0) }),
        ],
      }),
    ]);

    expect(queues['outstanding-po-line']).toEqual([
      expect.objectContaining({ refId: 'PO-7021:1', ordered: 4, arrived: 0, outstanding: 4 }),
    ]);
  });

  it('does not list a PO line whose goods all came as another part', () => {
    // The SO line counts nothing shipped (the substitute is not approved), but the supplier sent all 4.
    const queues = derive([
      order({
        lines: [line({ shipped: 0, status: 'SUBSTITUTION_UNAPPROVED', holds: [hold('SUBSTITUTION_UNAPPROVED', 4)] })],
        poLines: [poLine({ arrival: arrival(4, 4) })],
      }),
    ]);

    expect(queues['outstanding-po-line']).toEqual([]);
  });

  it('says which rows it could not put in the PO line unit', () => {
    const queues = derive([order({ lines: [line({ shipped: 0 })], poLines: [shortPoLine({ arrival: arrival(4, 0, [{ qty: 3, unit: 'PK' }]) })] })]);

    expect(queues['outstanding-po-line']).toEqual([
      expect.objectContaining({ refId: 'PO-7013:1', outstanding: 4, unconverted: [{ qty: 3, unit: 'PK' }] }),
    ]);
  });

  it('names a supplier it does not know by its code', () => {
    const queues = derive([order({ lines: [line({ shipped: 0 })], poLines: [shortPoLine({ supplierCode: 'NOVA' })] })]);

    expect(queues['outstanding-po-line'][0].supplier).toEqual({ code: 'NOVA', name: 'NOVA' });
  });

  it('collects every supplier code it will need to name', () => {
    const codes = supplierCodes({
      orders: [order(), order({ poLines: [poLine({ supplierCode: 'ARAVALI' })] })],
      unmatched: [{ supplier: 'NOVA' }],
    });

    expect(codes.toSorted()).toEqual(['ARAVALI', 'NOVA', 'VEGA']);
  });
});
