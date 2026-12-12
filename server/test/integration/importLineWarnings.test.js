import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dataFile } from '../support/importHarness.js';
import { startSeededApp } from '../support/seededApp.js';

describe('engine warnings in the import report', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;
  let neha;
  /** @param {string} name a file under data/ */
  const importFile = async (name) => {
    const res = await neha.post('/api/imports').attach('files', dataFile(name));
    await api.useCases.imports.waitForImports();
    return (await neha.get(`/api/imports/${res.body[0].fileId}`)).body;
  };

  beforeAll(async () => {
    api = await startSeededApp('import-line-warnings');
    neha = api.signedIn('neha');
  });
  afterAll(() => api.connection.close());

  it('names the holds on the lines a seed file shipped against', async () => {
    // Already imported, so this only finds the file again.
    const job = await importFile('seed/vega_2026-12-02.csv');

    expect(job.lineWarnings).toEqual([
      {
        code: 'CANCELLED_BUT_SHIPPED',
        soNumber: 'SO-5004',
        soLine: 2,
        rowNumbers: [3],
        explanation: expect.stringContaining('was cancelled'),
      },
      {
        code: 'SUBSTITUTION_UNAPPROVED',
        soNumber: 'SO-5011',
        soLine: 1,
        rowNumbers: [7],
        explanation: expect.stringContaining('VG-UPS-1K5 shipped instead of the ordered UPS-1K'),
      },
    ]);
  });

  it('names the unit nobody can convert and the over-shipment in a new file', async () => {
    const job = await importFile('demo/aravali_2026-12-11.csv');

    expect(job.report.unmatched).toMatchObject([{ rowNumber: 2, poNumber: 'PO-7999' }]);
    expect(job.lineWarnings).toMatchObject([
      {
        code: 'OVER_SHIPPED',
        soNumber: 'SO-5002',
        soLine: 2,
        rowNumbers: [4],
        explanation: expect.stringContaining('12 shipped against 10 ordered'),
      },
      { code: 'UNKNOWN_UOM', soNumber: 'SO-5005', soLine: 2, rowNumbers: [3] },
    ]);
    const order = (await neha.get('/api/orders/SO-5002')).body;
    expect(order.lines[1].billable).toBe(10);
  });

  it('has none for a file that was rejected, and does not add them to the list', async () => {
    const job = await importFile('demo/invalid/vega_2026-12-12.csv');

    expect(job).toMatchObject({ status: 'failed', lineWarnings: [] });
    const { items } = (await neha.get('/api/imports')).body;
    expect(items.filter((item) => 'lineWarnings' in item)).toEqual([]);
  });
});
