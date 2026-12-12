import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { invoicingOn } from '../support/invoicing.js';
import { startSeededApp } from '../support/seededApp.js';

describe('reading invoices', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;
  let neha;
  /** @type {import('supertest').Response} */
  let created;

  beforeAll(async () => {
    api = await startSeededApp('read-invoices');
    neha = api.signedIn('neha');
    const invoicing = invoicingOn(api);
    created = await invoicing.create('SO-5003', [[1, 5]]);
    await invoicing.create('SO-5004', [[1, 4]]);
  });
  afterAll(() => api.connection.close());

  it('answers one invoice as it was when created', async () => {
    const res = await neha.get('/api/invoices/INV-1003');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(created.body);
    expect(res.body.lines[0].note).toBe('ordered PH-MTR, shipped approved substitute PH-MTR-B');
  });

  it('answers 404 for a number that does not exist', async () => {
    const res = await neha.get('/api/invoices/INV-9999');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('lists invoices newest first', async () => {
    const res = await neha.get('/api/invoices');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 20, total: 4 });
    expect(res.body.items.map((item) => item.invoiceNumber)).toEqual(['INV-1004', 'INV-1003', 'INV-1002', 'INV-1001']);
    expect(res.body.items[0]).toEqual({
      invoiceNumber: 'INV-1004',
      invoiceDate: '2026-12-12',
      soNumber: 'SO-5004',
      customerPo: expect.any(String),
      customer: { code: 'PUNEML', name: 'Pune Municipal Labs' },
      totalPaise: 9_960_000,
    });
  });

  it('lists one page at a time, with the total over all pages', async () => {
    const res = await neha.get('/api/invoices?page=2&pageSize=3');

    expect(res.body).toMatchObject({ items: [{ invoiceNumber: 'INV-1001' }], page: 2, pageSize: 3, total: 4 });
  });

  it('puts INV-10000 after INV-9999 by number, not by text', async () => {
    const model = api.connection.model('Invoice');
    const { soNumber, customerPo, invoiceDate, totalPaise } = created.body;
    await model.insertMany(
      ['INV-9999', 'INV-10000'].map((invoiceNumber) => ({ invoiceNumber, soNumber, customerPo, invoiceDate, totalPaise })),
    );

    const { items } = (await neha.get('/api/invoices?pageSize=2')).body;

    expect(items.map((item) => item.invoiceNumber)).toEqual(['INV-10000', 'INV-9999']);
    await model.deleteMany({ invoiceNumber: { $in: ['INV-9999', 'INV-10000'] } });
  });

  it.each([
    ['rohan', 'a sales rep'],
    ['farhan', 'purchasing'],
  ])('keeps %s (%s) out of every invoice route', async (name) => {
    const user = api.signedIn(name);

    expect((await user.get('/api/orders/SO-5004/invoice-preview')).status).toBe(403);
    expect((await user.post('/api/invoices').send({})).status).toBe(403);
    expect((await user.get('/api/invoices')).status).toBe(403);
    expect((await user.get('/api/invoices/INV-1001')).status).toBe(403);
  });
});
