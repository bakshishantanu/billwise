import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GOLDEN_FIGURES } from '../support/goldenFigures.js';
import { startSeededApp } from '../support/seededApp.js';

/** @param {{ body: { items: Array<{ soNumber: string }> } }} res */
const numbers = (res) => res.body.items.map((item) => item.soNumber);

describe('GET /api/orders', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;

  /**
   * @param {Record<string, string | number>} [query]
   * @param {string} [firstName] who asks
   */
  const list = (query = {}, firstName = 'neha') => api.signedIn(firstName).get('/api/orders').query(query);

  beforeAll(async () => {
    api = await startSeededApp('order-list');
  });
  afterAll(() => api.connection.close());

  it('has the billable and held amounts of all 11 orders', async () => {
    const { body } = await list();

    const figures = body.items.map(({ soNumber, totals }) => [
      soNumber,
      { billable: totals.billablePaise, held: totals.heldByReason },
    ]);
    expect(Object.fromEntries(figures)).toEqual(GOLDEN_FIGURES);
    expect(body).toMatchObject({ page: 1, pageSize: 20, total: 11 });
  });

  it('describes an order in full', async () => {
    const { body } = await list({ q: 'SO-5001' });

    expect(body.items).toEqual([
      {
        soNumber: 'SO-5001',
        customerPo: 'DIS/PUR/2026/118',
        customer: { code: 'DECCAN', name: 'Deccan Institute of Science' },
        rep: { id: api.user('rohan').id, name: 'Rohan Desai' },
        suppliers: [
          { code: 'ARAVALI', name: 'Aravali Distribution' },
          { code: 'VEGA', name: 'Vega Scientific' },
        ],
        status: {
          code: 'ON_HOLD',
          reason: 'HELD_CUSTOMER_POLICY',
          label: 'On hold (waiting for the whole order)',
        },
        holdCodes: ['HELD_CUSTOMER_POLICY'],
        warnings: [],
        totals: {
          billablePaise: 0,
          invoicedPaise: 0,
          outstandingPaise: 117_720_000,
          heldPaise: 114_000_000,
          heldByReason: { HELD_CUSTOMER_POLICY: 114_000_000 },
          unvaluedHolds: 0,
        },
      },
    ]);
  });

  it.each([
    ['rohan', ['SO-5001', 'SO-5004', 'SO-5006', 'SO-5011']],
    ['kavya', ['SO-5002', 'SO-5005', 'SO-5008', 'SO-5009']],
    ['sana', ['SO-5003', 'SO-5007', 'SO-5010']],
  ])('shows %s exactly their own orders', async (firstName, own) => {
    const res = await list({}, firstName);

    expect(numbers(res)).toEqual(own);
    expect(res.body.total).toBe(own.length);
  });

  it("gives a rep who asks for another rep's orders an empty list", async () => {
    const { body } = await list({ rep: api.user('kavya').id }, 'rohan');

    expect(body).toMatchObject({ items: [], total: 0 });
  });

  it('filters by status, customer, rep and supplier', async () => {
    expect(numbers(await list({ status: 'ON_HOLD' }))).toEqual(['SO-5001', 'SO-5011']);
    expect(numbers(await list({ customer: 'KONKAN' }))).toEqual(['SO-5003', 'SO-5010']);
    expect(numbers(await list({ rep: api.user('sana').id }))).toEqual(['SO-5003', 'SO-5007', 'SO-5010']);
    expect(numbers(await list({ supplier: 'ARAVALI', rep: api.user('kavya').id }))).toEqual([
      'SO-5002',
      'SO-5005',
      'SO-5008',
    ]);
  });

  it('searches, taking a regex character as plain text', async () => {
    expect(numbers(await list({ q: 'sahyadri' }))).toEqual(['SO-5002', 'SO-5009']);
    expect(numbers(await list({ q: 'dis/pur' }))).toEqual(['SO-5001']);
    expect(numbers(await list({ q: 'ph-mtr' }))).toEqual(['SO-5003']);
    for (const q of ['(', '.*', '[']) {
      expect((await list({ q })).body).toMatchObject({ items: [], total: 0 });
    }
  });

  it.each([
    ['soNumber', 'SO-5001', 'SO-5011'],
    ['customer', 'SO-5006', 'SO-5005'], // Bhima; Western Ghats, the lower SO number of its two
    ['billable', 'SO-5001', 'SO-5006'],
    ['held', 'SO-5002', 'SO-5001'],
    ['outstanding', 'SO-5003', 'SO-5001'],
  ])('sorts by %s both ways: %s first, or %s', async (sort, lowest, highest) => {
    const up = numbers(await list({ sort }));
    const down = numbers(await list({ sort: `-${sort}` }));

    expect(up).toHaveLength(11);
    expect(up[0]).toBe(lowest);
    expect(down[0]).toBe(highest);
  });

  it('never repeats or skips an order when a page ends inside a tie', async () => {
    const pages = [];
    for (const page of [1, 2, 3, 4]) {
      pages.push(numbers(await list({ sort: 'billable', page, pageSize: 3 })));
    }

    // SO-5001, 5009, 5010 and 5011 all have nothing billable.
    expect(pages.slice(0, 2)).toEqual([
      ['SO-5001', 'SO-5009', 'SO-5010'],
      ['SO-5011', 'SO-5004', 'SO-5008'],
    ]);
    expect(new Set(pages.flat()).size).toBe(11);
  });

  it.each([
    ['sort', 'colour'],
    ['sort', '--billable'],
    ['status', 'LOST'],
    ['pageSize', '0'],
  ])('refuses %s=%s', async (field, value) => {
    const res = await list({ [field]: value });

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({ code: 'VALIDATION_FAILED', details: [{ path: `query.${field}` }] });
  });
});
