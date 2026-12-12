import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMongoPurchaseOrders } from '../../src/modules/orders/adapters/mongoPurchaseOrders.js';
import { createFindPoLinesOfSalesOrders } from '../../src/modules/orders/application/findPoLines.js';
import { startTestApp } from '../support/testApp.js';

/**
 * @param {number} poLine
 * @param {string} soNumber
 */
const line = (poLine, soNumber) => ({
  poLine,
  soNumber,
  soLine: 1,
  supplierPart: 'VG-P-1',
  part: 'P-1',
  qty: 2,
  uom: 'EA',
  unitCostPaise: 100,
});

describe('PO lines of sales orders', () => {
  /** @type {Awaited<ReturnType<typeof startTestApp>>} */
  let api;

  beforeAll(async () => {
    api = await startTestApp('po-lines');
    await api.connection.model('PurchaseOrder').insertMany([
      { poNumber: 'PO-2', supplier: 'VEGA', lines: [line(20, 'SO-1'), line(10, 'SO-1'), line(30, 'SO-3')] },
      { poNumber: 'PO-1', supplier: 'ARAVALI', lines: [line(1, 'SO-2')] },
      { poNumber: 'PO-3', supplier: 'ARAVALI', lines: [line(1, 'SO-3')] },
    ]);
  });
  afterAll(() => api.connection.close());

  it("returns only those orders' lines, by PO number and line, without the unit cost", async () => {
    const findPoLinesOfSalesOrders = createFindPoLinesOfSalesOrders({
      purchaseOrders: createMongoPurchaseOrders(api.connection),
    });

    const poLine = { soLine: 1, supplierPart: 'VG-P-1', part: 'P-1', qty: 2, uom: 'EA' };
    expect(await findPoLinesOfSalesOrders(['SO-1', 'SO-2'])).toEqual([
      { ...poLine, poNumber: 'PO-1', poLine: 1, supplierCode: 'ARAVALI', soNumber: 'SO-2' },
      { ...poLine, poNumber: 'PO-2', poLine: 10, supplierCode: 'VEGA', soNumber: 'SO-1' },
      { ...poLine, poNumber: 'PO-2', poLine: 20, supplierCode: 'VEGA', soNumber: 'SO-1' },
    ]);
  });
});
