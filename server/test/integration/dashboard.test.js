import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fixedClock } from '../../src/shared/clock.js';
import { startSeededApp } from '../support/seededApp.js';

describe('GET /api/dashboard', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;

  beforeAll(async () => {
    api = await startSeededApp('dashboard');
  });
  afterAll(() => api.connection.close());

  it('answers the seed figures', async () => {
    const res = await api.signedIn('neha').get('/api/dashboard');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      billablePaise: 174_180_600, // ₹17,41,806.00
      readyOrders: 7,
      heldPaise: 119_380_000,
      unvaluedHolds: 0,
      heldByReason: [
        { code: 'HELD_CUSTOMER_POLICY', amountPaise: 114_000_000, orders: 1 },
        { code: 'SUBSTITUTION_UNAPPROVED', amountPaise: 3_120_000, orders: 1 },
        { code: 'CANCELLED_BUT_SHIPPED', amountPaise: 2_260_000, orders: 1 },
      ],
      invoicedThisMonthPaise: 34_650_300, // INV-1001 + INV-1002
    });
  });

  it('is not for sales reps', async () => {
    expect((await api.signedIn('rohan').get('/api/dashboard')).status).toBe(403);
  });
});

describe('the month on the dashboard', () => {
  it.each([
    ['2026-11-30T19:00:00Z', 34_650_300, 'already December in India'],
    ['2026-11-30T18:00:00Z', 0, 'still November in India'],
  ])('at %s counts %i paise of December invoices: %s', async (instant, expected) => {
    const api = await startSeededApp(`dashboard-${expected}`, { clock: fixedClock(instant) });

    const res = await api.signedIn('vikram').get('/api/dashboard');

    expect(res.body.invoicedThisMonthPaise).toBe(expected);
    await api.connection.close();
  });
});
