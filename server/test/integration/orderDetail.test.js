import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startSeededApp } from '../support/seededApp.js';

describe('GET /api/orders/:so', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;

  /**
   * @param {string} soNumber
   * @param {string} [firstName] who asks
   */
  const get = (soNumber, firstName = 'neha') => api.signedIn(firstName).get(`/api/orders/${soNumber}`);

  beforeAll(async () => {
    api = await startSeededApp('order-detail');
  });
  afterAll(() => api.connection.close());

  it('answers the order with its customer, rep, status and totals', async () => {
    const { status, body } = await get('SO-5001');

    expect(status).toBe(200);
    expect(body).toMatchObject({
      soNumber: 'SO-5001',
      customerPo: 'DIS/PUR/2026/118',
      rep: { id: api.user('rohan').id, name: 'Rohan Desai' },
      status: { code: 'ON_HOLD', reason: 'HELD_CUSTOMER_POLICY' },
      complete: false,
      warnings: [],
      totals: { billablePaise: 0, heldPaise: 114_000_000 },
    });
    expect(body.customer).toEqual({
      code: 'DECCAN',
      name: 'Deccan Institute of Science',
      billingContact: { name: 'Meera Joshi', email: 'accounts@deccanscience.example' },
      policy: { allowPartialInvoices: false, paymentTermsDays: 45 },
    });
  });

  it("answers a rep the same for another rep's order as for one that doesn't exist", async () => {
    const other = await get('SO-5002', 'rohan');
    const missing = await get('SO-9999', 'rohan');

    expect(other.status).toBe(404);
    expect(missing.status).toBe(404);
    expect(other.body).toEqual(missing.body);
    expect(other.body.error.code).toBe('NOT_FOUND');
    expect((await get('SO-5001', 'rohan')).status).toBe(200);
  });

  it('shows each line as ordered, with its figures, in SO-line order', async () => {
    const { body } = await get('SO-5003');

    expect(body.lines).toMatchObject([
      {
        soLine: 1,
        part: 'PH-MTR',
        unit: 'EA',
        unitPricePaise: 1_820_000,
        status: 'BILLABLE',
        ordered: 5,
        shipped: 5,
        billable: 5,
        billablePaise: 9_100_000,
        holds: [],
      },
      { soLine: 2, part: 'PIP-200', ordered: 8, billablePaise: 7_560_400 },
    ]);
    expect(body.lines[0]).toMatchObject({ description: expect.any(String), lineNote: expect.any(String) });
  });

  it('traces a line to the PO line of each supplier', async () => {
    const { body } = await get('SO-5008');

    expect(body.lines.map((line) => line.trace.poLines)).toMatchObject([
      [
        {
          poNumber: 'PO-7009',
          poLine: 1,
          supplier: { code: 'ARAVALI', name: 'Aravali Distribution' },
          supplierPart: 'MON-24',
          qty: 8,
          uom: 'EA',
        },
      ],
      [{ poNumber: 'PO-7010', supplier: { code: 'VEGA', name: 'Vega Scientific' }, supplierPart: 'VG-LBL-PRN', qty: 3 }],
    ]);
    expect(body.warnings.map((warning) => warning.code)).toEqual(['MISSING_BILLING_CONTACT']);
  });

  it('traces a PO line to its shipment lines, pointing a resent row at the original', async () => {
    const { body } = await get('SO-5002');

    const [line] = body.lines;
    expect(line).toMatchObject({ shipped: 12, billable: 12 });
    expect(line.flags.map((flag) => flag.code)).toEqual(['DUPLICATE_SHIPMENT_IGNORED']);
    const [counted, resent, ...others] = line.trace.poLines[0].shipmentLines;
    expect(others).toEqual([]);
    expect(counted).toEqual({
      id: expect.any(String),
      fileName: 'aravali_2026-12-01.csv',
      rowNumber: expect.any(Number),
      shipmentId: expect.any(String),
      shipDate: '2026-11-30',
      carrier: expect.any(String),
      tracking: 'AD4410287',
      partShipped: 'MON-24',
      qty: 12,
      uom: 'EA',
      counted: true,
      duplicateOf: null,
    });
    expect(resent).toMatchObject({
      fileName: 'aravali_2026-12-04.csv',
      tracking: 'AD4410287',
      counted: false,
      duplicateOf: {
        fileName: 'aravali_2026-12-01.csv',
        rowNumber: counted.rowNumber,
        shipmentId: counted.shipmentId,
      },
    });
    expect(resent.shipmentId).not.toBe(counted.shipmentId);
  });

  it('traces a line to the invoices that billed it', async () => {
    const { body } = await get('SO-5007');

    expect(body.lines.map((line) => line.trace.invoiceLines)).toEqual([
      [{ invoiceNumber: 'INV-1002', invoiceDate: '2026-12-05', qty: 1, amountPaise: 24_000_000, note: '' }],
      [{ invoiceNumber: 'INV-1002', invoiceDate: '2026-12-05', qty: 6, amountPaise: 5_670_300, note: '' }],
    ]);
  });

  it('shows an approved substitute on the line it was shipped for', async () => {
    const [line] = (await get('SO-5003')).body.lines;

    expect(line.flags.map((flag) => flag.code)).toEqual(['SUBSTITUTION_APPROVED']);
    expect(line.notes).toEqual(['ordered PH-MTR, shipped approved substitute PH-MTR-B']);
    expect(line.trace.poLines[0].shipmentLines).toMatchObject([{ partShipped: 'PH-MTR-B', qty: 5, counted: true }]);
  });

  it('shows 50 boxes shipped and 500 pieces counted', async () => {
    const [line] = (await get('SO-5005')).body.lines;

    const shipped = line.trace.poLines[0].shipmentLines;
    expect(shipped.every((row) => row.uom === 'BX')).toBe(true);
    expect(shipped.reduce((total, row) => total + row.qty, 0)).toBe(50);
    expect(line).toMatchObject({ unit: 'EA', shipped: 500 });
    expect(line.flags.map((flag) => flag.code)).toEqual(['UOM_CONVERTED']);
  });

  it('lists shipment lines of several files oldest first', async () => {
    const { body } = await get('SO-5007');

    const files = body.lines[1].trace.poLines[0].shipmentLines.map((line) => line.fileName);
    expect(files).toEqual(['aravali_2026-12-01.csv', 'aravali_2026-12-07.csv']);
  });
});
