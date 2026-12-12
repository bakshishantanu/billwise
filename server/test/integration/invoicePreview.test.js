import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startSeededApp } from '../support/seededApp.js';

describe('GET /api/orders/:so/invoice-preview', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;
  /** @param {string} soNumber */
  const preview = (soNumber) => api.signedIn('neha').get(`/api/orders/${soNumber}/invoice-preview`);

  beforeAll(async () => {
    api = await startSeededApp('invoice-preview');
  });
  afterAll(() => api.connection.close());

  it('proposes every billable line at its full billable quantity', async () => {
    const res = await preview('SO-5002');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      soNumber: 'SO-5002',
      customerPo: expect.any(String),
      customer: { code: 'SAHYADRI', name: 'Sahyadri General Hospital', billingContact: { name: 'Dr. Anil Kale' } },
      allowPartialInvoices: true,
      warnings: [],
      lines: [
        { soLine: 1, part: 'MON-24', unit: 'EA', qty: 12, unitPricePaise: 1_375_000, amountPaise: 16_500_000, note: '' },
        { soLine: 2, part: 'UPS-1K', unit: 'EA', qty: 10, unitPricePaise: 780_000, amountPaise: 7_800_000, note: '' },
      ],
      totalPaise: 24_300_000,
    });
  });

  it('says on the line when an approved substitute was shipped', async () => {
    const res = await preview('SO-5003');

    expect(res.body.lines[0].note).toBe('ordered PH-MTR, shipped approved substitute PH-MTR-B');
  });

  it("carries the order's warnings", async () => {
    const res = await preview('SO-5008');

    expect(res.body.customer.billingContact).toBeNull();
    expect(res.body.warnings).toMatchObject([{ code: 'MISSING_BILLING_CONTACT' }]);
  });

  it.each([
    ['SO-5001', 'held by the customer policy'],
    ['SO-5009', 'nothing shipped'],
  ])('refuses %s, which has nothing billable: %s', async (soNumber) => {
    const res = await preview(soNumber);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOTHING_BILLABLE');
  });

  it('answers 404 for an order that does not exist', async () => {
    const res = await preview('SO-9999');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it.each(['rohan', 'farhan'])('is not for %s', async (name) => {
    expect((await api.signedIn(name).get('/api/orders/SO-5004/invoice-preview')).status).toBe(403);
  });
});
