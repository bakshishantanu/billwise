import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMongoShipmentLines } from '../../src/modules/shipments/adapters/mongoShipmentLines.js';
import { createFindUnmatchedShipmentLines } from '../../src/modules/shipments/application/findUnmatchedShipmentLines.js';
import { startImportApp } from '../support/importHarness.js';

describe('finding unmatched shipment lines', () => {
  /** @type {Awaited<ReturnType<typeof startImportApp>>} */
  let api;
  /** @type {ReturnType<typeof createFindUnmatchedShipmentLines>} */
  let findUnmatched;

  beforeAll(async () => {
    api = await startImportApp('unmatched-shipment-lines');
    findUnmatched = createFindUnmatchedShipmentLines({ lines: createMongoShipmentLines(api.connection) });
  });
  afterAll(() => api.connection.close());

  it('finds none when every row names a known PO line', async () => {
    await api.reset();
    await api.upload('seed/aravali_2026-12-01.csv', 'seed/aravali_2026-12-04.csv');

    expect(await findUnmatched()).toEqual([]);
  });

  it('finds the row that names an unknown purchase order, with its file', async () => {
    await api.reset();
    await api.upload('demo/aravali_2026-12-11.csv');

    expect(await findUnmatched()).toEqual([
      {
        id: expect.stringMatching(/^[0-9a-f]{24}$/),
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
      },
    ]);
  });
});
