import { describe, expect, it, vi } from 'vitest';
import { createListOrderFigures } from '../../../src/modules/billing/application/listOrderFigures.js';
import { createLoadBillability } from '../../../src/modules/billing/application/loadBillability.js';
import { inputs, ship, soLine } from './billingInputs.js';

/**
 * A shipment line as the shipments module returns it.
 * @param {number} soLineNo
 * @param {number} qty
 * @param {object} [overrides]
 */
const shipped = (soLineNo, qty, overrides = {}) => ({
  ...ship(soLineNo, qty),
  id: `${soLineNo}-${qty}`,
  fileId: 'F-1',
  fileName: 'vega_2026-12-02.csv',
  fileDate: '2026-12-02',
  rowNumber: soLineNo + 1,
  shipmentId: `S-${soLineNo}`,
  shipDate: '2026-12-01',
  carrier: 'BlueDart',
  tracking: 'T-1',
  counted: true,
  duplicateOf: null,
  ...overrides,
});

/** @param {ReturnType<typeof inputs>} stored */
function listFor(stored) {
  const loadBillability = createLoadBillability({
    findCustomers: async () => new Map([[stored.customer.code, stored.customer]]),
    findPoLines: async () => stored.poLines.map((line) => ({ ...line, supplierCode: 'VEGA', qty: 10, uom: 'EA' })),
    findShipmentLines: async () => stored.shipmentLines,
    findApprovals: async () => stored.approvals,
    listUnitConversions: async () => stored.conversions,
    invoices: { findBySalesOrders: async () => [] },
  });
  const listSalesOrders = vi.fn(async () => [stored.order]);
  return { listSalesOrders, list: createListOrderFigures({ listSalesOrders, loadBillability }) };
}

describe('listing order figures for other modules', () => {
  it('gives each SO line its part and figures, and each PO line its shipment rows', async () => {
    const duplicateOf = { fileName: 'vega_2026-12-02.csv', rowNumber: 2, shipmentId: 'S-1' };
    const { list, listSalesOrders } = listFor(
      inputs({
        lines: [soLine(), soLine({ soLine: 2, part: 'GAD-2', description: 'Gadget', status: 'cancelled' })],
        shipments: [shipped(1, 12), shipped(1, 12, { id: 'dup', counted: false, duplicateOf })],
      }),
    );
    const viewer = { id: 'U-1', role: 'purchasing' };

    const [order] = await list(viewer);

    expect(listSalesOrders).toHaveBeenCalledWith(viewer);
    expect(order).toMatchObject({ soNumber: 'SO-1', customerName: 'Acme Labs' });
    expect(order.lines).toEqual([
      {
        soLine: 1,
        part: 'WID-1',
        description: 'Widget, blue',
        unit: 'EA',
        cancelled: false,
        status: 'BILLABLE',
        ordered: 10,
        shipped: 12,
        holds: [],
        flags: [
          expect.objectContaining({ code: 'OVER_SHIPPED' }),
          expect.objectContaining({ code: 'DUPLICATE_SHIPMENT_IGNORED' }),
        ],
      },
      expect.objectContaining({ soLine: 2, part: 'GAD-2', cancelled: true, status: 'CANCELLED', shipped: 0 }),
    ]);
    expect(order.poLines[0]).toEqual({
      poNumber: 'PO-9001',
      poLine: 10,
      soLine: 1,
      supplierCode: 'VEGA',
      part: 'WID-1',
      qty: 10,
      uom: 'EA',
      shipmentLines: [
        expect.objectContaining({ id: '1-12', counted: true, duplicateOf: null }),
        {
          id: 'dup',
          fileName: 'vega_2026-12-02.csv',
          rowNumber: 2,
          shipmentId: 'S-1',
          partShipped: 'WID-1',
          normalisedPart: 'WID-1',
          qty: 12,
          uom: 'EA',
          shipDate: '2026-12-01',
          tracking: 'T-1',
          counted: false,
          duplicateOf,
        },
      ],
    });
  });
});
