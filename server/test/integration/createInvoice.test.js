import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { invoicingOn } from '../support/invoicing.js';
import { startSeededApp } from '../support/seededApp.js';

describe('POST /api/invoices', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;
  /** @type {ReturnType<typeof invoicingOn>} */
  let invoicing;

  beforeAll(async () => {
    api = await startSeededApp('create-invoice');
    invoicing = invoicingOn(api);
  });
  beforeEach(() => invoicing.reset());
  afterAll(() => api.connection.close());

  it('creates the next invoice, dated today in India, with prices of its own', async () => {
    const res = await invoicing.create('SO-5002', [[1, 12], [2, 10]]);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      invoiceNumber: 'INV-1003',
      invoiceDate: '2026-12-12',
      soNumber: 'SO-5002',
      customerPo: expect.any(String),
      customer: { code: 'SAHYADRI', name: 'Sahyadri General Hospital' },
      lines: [
        expect.objectContaining({ soLine: 1, part: 'MON-24', unit: 'EA', qty: 12, amountPaise: 16_500_000, note: '' }),
        expect.objectContaining({ soLine: 2, part: 'UPS-1K', unit: 'EA', qty: 10, amountPaise: 7_800_000, note: '' }),
      ],
      totalPaise: 24_300_000,
    });
    expect(await invoicing.created()).toEqual(['INV-1003']);
  });

  it('records who created it, with what is on it', async () => {
    await invoicing.create('SO-5002', [[1, 12]]);

    const events = await invoicing.auditEvents();
    expect(events).toMatchObject([
      {
        action: 'invoice.created',
        entity: 'invoice',
        entityId: 'INV-1003',
        before: null,
        after: { soNumber: 'SO-5002', lines: [{ soLine: 1, qty: 12 }], totalPaise: 16_500_000 },
        at: new Date('2026-12-12T09:00:00.000Z'),
      },
    ]);
    expect(events[0].actorId.toString()).toBe(api.user('neha').id);
  });

  it('keeps who created it and when on the invoice', async () => {
    await invoicing.create('SO-5002', [[1, 12]]);

    const stored = await api.connection.model('Invoice').findOne({ invoiceNumber: 'INV-1003' }).lean();
    expect(stored.createdAt).toEqual(new Date('2026-12-12T09:00:00.000Z'));
    expect(stored.createdBy.toString()).toBe(api.user('neha').id);
  });

  it.each([
    ['the invoice', (invoice) => ({ ...invoice, colour: 'red' })],
    ['a line', (invoice) => ({ ...invoice, lines: [{ ...invoice.lines[0], colour: 'red' }] })],
  ])('refuses to store %s with a detail it has no place for, rather than dropping it', async (_what, change) => {
    const { body } = await invoicing.create('SO-5002', [[1, 12]]);
    const unknown = change({ ...body, invoiceNumber: 'INV-1004' });

    await expect(api.connection.model('Invoice').create(unknown)).rejects.toThrow(/not in schema|StrictModeError/);
    expect(await invoicing.created()).toEqual(['INV-1003']);
  });

  it('shows everywhere at once: on the order, its trace and the dashboard', async () => {
    await invoicing.create('SO-5002', [[1, 12], [2, 10]]);

    const order = await api.signedIn('neha').get('/api/orders/SO-5002');
    expect(order.body.totals.billablePaise).toBe(0);
    expect(order.body.lines[0].trace.invoiceLines).toMatchObject([{ invoiceNumber: 'INV-1003', qty: 12 }]);
    const dashboard = await api.signedIn('neha').get('/api/dashboard');
    expect(dashboard.body).toMatchObject({ billablePaise: 149_880_600, invoicedThisMonthPaise: 58_950_300 });
  });

  it('leaves the rest billable when only part of a line is invoiced', async () => {
    expect((await invoicing.create('SO-5002', [[1, 5]])).status).toBe(201);

    const order = await api.signedIn('neha').get('/api/orders/SO-5002');
    expect(order.body.lines[0].billable).toBe(7);
    expect((await invoicing.create('SO-5002', [[1, 7]])).body.invoiceNumber).toBe('INV-1004');
  });

  it('refuses more than is billable, with a fresh preview, and uses up no number', async () => {
    const res = await invoicing.create('SO-5002', [[1, 13]]);

    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({
      code: 'BILLABLE_CHANGED',
      details: [{ soNumber: 'SO-5002', lines: [{ soLine: 1, qty: 12 }, { soLine: 2, qty: 10 }], totalPaise: 24_300_000 }],
    });
    expect((await invoicing.create('SO-5002', [[1, 12]])).body.invoiceNumber).toBe('INV-1003');
  });

  it('never bills a cancelled line, and shows an empty preview once nothing is billable', async () => {
    const cancelled = await invoicing.create('SO-5004', [[2, 2]]);
    expect(cancelled.status).toBe(409);
    expect(cancelled.body.error.code).toBe('BILLABLE_CHANGED');

    const unshipped = await invoicing.create('SO-5009', [[1, 1]]);
    expect(unshipped.body.error).toMatchObject({ code: 'BILLABLE_CHANGED', details: [{ lines: [], totalPaise: 0 }] });
  });

  it('answers a repeat with the same key with the same invoice', async () => {
    const key = randomUUID();
    const first = await invoicing.create('SO-5002', [[1, 5], [2, 10]], key);

    const repeat = await invoicing.create('SO-5002', [[1, 5], [2, 10]], key);

    expect(repeat.status).toBe(200);
    expect(repeat.body).toEqual(first.body);
    expect(await invoicing.created()).toEqual(['INV-1003']);
    expect(await invoicing.auditEvents()).toHaveLength(1);
  });

  it.each([
    ['another quantity', 'SO-5002', [[1, 6]]],
    ['another line', 'SO-5002', [[2, 5]]],
    ['one line more', 'SO-5002', [[1, 5], [2, 1]]],
    ['another order', 'SO-5004', [[1, 5]]],
  ])('refuses a used key for %s', async (_what, soNumber, lines) => {
    const key = randomUUID();
    await invoicing.create('SO-5002', [[1, 5]], key);

    const res = await invoicing.create(soNumber, lines, key);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
    expect(await invoicing.created()).toEqual(['INV-1003']);
    expect(await invoicing.auditEvents()).toHaveLength(1);
  });

  it('takes the same lines in another order as the same request', async () => {
    const key = randomUUID();
    await invoicing.create('SO-5002', [[1, 5], [2, 10]], key);

    const repeat = await invoicing.create('SO-5002', [[2, 10], [1, 5]], key);

    expect(repeat.status).toBe(200);
    expect(repeat.body.invoiceNumber).toBe('INV-1003');
  });

  describe('two at the same moment', () => {
    const everything = [[1, 12], [2, 10]];
    const rounds = Array.from({ length: 10 }, (_, index) => index + 1);

    it.each(rounds)('with different keys bill the goods once (round %i)', async () => {
      const answers = await Promise.all([
        invoicing.create('SO-5002', everything),
        invoicing.create('SO-5002', everything),
      ]);

      const [won, lost] = answers.toSorted((a, b) => a.status - b.status);
      expect([won.status, lost.status]).toEqual([201, 409]);
      expect(lost.body.error).toMatchObject({ code: 'BILLABLE_CHANGED', details: [{ lines: [] }] });
      expect(await invoicing.created()).toEqual(['INV-1003']);
      expect(await invoicing.auditEvents()).toHaveLength(1);
    });

    it.each(rounds)('with the same key get the same invoice (round %i)', async () => {
      const key = randomUUID();
      const answers = await Promise.all([
        invoicing.create('SO-5002', everything, key),
        invoicing.create('SO-5002', everything, key),
      ]);

      expect(answers.map((res) => res.status).toSorted()).toEqual([200, 201]);
      expect(answers.map((res) => res.body.invoiceNumber)).toEqual(['INV-1003', 'INV-1003']);
      expect(await invoicing.created()).toEqual(['INV-1003']);
      expect(await invoicing.auditEvents()).toHaveLength(1);
    });
  });

  it.each([
    ['no lines', { lines: [] }],
    ['a quantity of 0', { lines: [{ soLine: 1, qty: 0 }] }],
    ['half a unit', { lines: [{ soLine: 1, qty: 1.5 }] }],
    ['the same line twice', { lines: [{ soLine: 1, qty: 1 }, { soLine: 1, qty: 2 }] }],
    ['no order number', { soNumber: undefined }],
  ])('refuses a request with %s', async (_what, change) => {
    const body = { soNumber: 'SO-5002', lines: [{ soLine: 1, qty: 1 }], ...change };

    const res = await api.signedIn('neha').post('/api/invoices').set('Idempotency-Key', randomUUID()).send(body);

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({ code: 'VALIDATION_FAILED', details: [{ path: expect.stringMatching(/^body\./) }] });
  });

  it.each([
    ['no key', {}],
    ['a key that is not a UUID', { 'Idempotency-Key': 'again' }],
  ])('refuses a request with %s', async (_what, headers) => {
    const res = await api
      .signedIn('neha')
      .post('/api/invoices')
      .set(headers)
      .send({ soNumber: 'SO-5002', lines: [{ soLine: 1, qty: 1 }] });

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ path: 'headers.idempotency-key', message: expect.any(String) }],
    });
  });

  it('answers 404 for an order that does not exist', async () => {
    expect((await invoicing.create('SO-9999', [[1, 1]])).status).toBe(404);
  });
});
