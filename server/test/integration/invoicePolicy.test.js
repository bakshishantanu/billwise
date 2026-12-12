import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dataFile } from '../support/importHarness.js';
import { invoicingOn } from '../support/invoicing.js';
import { startSeededApp } from '../support/seededApp.js';

describe('invoicing a customer that takes no partial invoices', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;
  /** @type {ReturnType<typeof invoicingOn>} */
  let invoicing;

  beforeAll(async () => {
    api = await startSeededApp('invoice-policy');
    invoicing = invoicingOn(api);
    // The missing docks: they complete SO-5001.
    await api.signedIn('neha').post('/api/imports').attach('files', dataFile('demo/vega_2026-12-11.csv'));
    await api.useCases.imports.waitForImports();
  });
  afterAll(() => api.connection.close());

  it('refuses an invoice that leaves a line out', async () => {
    const res = await invoicing.create('SO-5001', [[1, 40]]);

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({ code: 'VALIDATION_FAILED', details: [{ path: 'body.lines' }] });
    expect(await invoicing.created()).toEqual([]);
  });

  it('accepts the whole order', async () => {
    const res = await invoicing.create('SO-5001', [[1, 40], [2, 6]]);

    expect(res.status).toBe(201);
    expect(res.body.totalPaise).toBe(117_720_000); // ₹11,77,200
  });
});
