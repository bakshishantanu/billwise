import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dataFile } from '../support/importHarness.js';
import { startSeededApp } from '../support/seededApp.js';

describe('order figures through the API', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;
  let neha;

  beforeAll(async () => {
    api = await startSeededApp('order-figures');
    neha = api.signedIn('neha');
  });
  afterAll(() => api.connection.close());

  it('never shows what suppliers are paid, nor a password hash', async () => {
    const paths = ['/api/dashboard', '/api/orders', '/api/auth/me'];
    for (const { soNumber } of (await neha.get('/api/orders')).body.items) {
      paths.push(`/api/orders/${soNumber}`);
    }

    expect(paths).toHaveLength(14);
    for (const path of paths) {
      const res = await neha.get(path);
      expect(res.status, path).toBe(200);
      expect(res.text, path).not.toMatch(/unitCost|passwordHash/i);
    }
  });

  it('releases the held order once the missing docks arrive', async () => {
    const upload = await neha.post('/api/imports').attach('files', dataFile('demo/vega_2026-12-11.csv'));
    expect(upload.status).toBe(202);
    await api.useCases.imports.waitForImports();

    const order = await neha.get('/api/orders/SO-5001');
    expect(order.body).toMatchObject({ complete: true, status: { code: 'READY_TO_BILL' } });
    expect(order.body.totals).toMatchObject({ billablePaise: 117_720_000, heldPaise: 0 }); // ₹11,77,200
    const dashboard = await neha.get('/api/dashboard');
    expect(dashboard.body.billablePaise).toBe(291_900_600); // ₹29,19,006
  });
});
