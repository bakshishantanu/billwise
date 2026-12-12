import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GOLDEN_FIGURES } from '../support/goldenFigures.js';
import { dataFile } from '../support/importHarness.js';
import { startSeededApp } from '../support/seededApp.js';

/** Design §9 from end to end: the seed data through the real import, engine and API. */
describe('the golden figures', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;
  let neha;
  const spreadsheetCheck = async () => {
    const res = await neha.get('/api/spreadsheet-check');
    expect(res.status).toBe(200);
    return res.body;
  };
  /** @param {string} name a file in data/demo */
  const importDemoFile = async (name) => {
    await neha.post('/api/imports').attach('files', dataFile(`demo/${name}`));
    await api.useCases.imports.waitForImports();
  };

  beforeAll(async () => {
    api = await startSeededApp('golden');
    neha = api.signedIn('neha');
  });
  afterAll(() => api.connection.close());

  it.each(Object.entries(GOLDEN_FIGURES))('%s is billable and held as designed', async (soNumber, { billable, held }) => {
    const { totals } = (await neha.get(`/api/orders/${soNumber}`)).body;

    expect(totals).toMatchObject({ billablePaise: billable, heldByReason: held });
  });

  it('adds up to ₹17,41,806.00 on the dashboard', async () => {
    expect((await neha.get('/api/dashboard')).body.billablePaise).toBe(174_180_600);
  });

  const AS_OF_FIGURES = {
    asOf: '2026-12-10',
    sheetPaise: 162_660_600,
    billwisePaise: 174_180_600,
    overBillingPaise: 21_880_000,
    missedRevenuePaise: 33_400_000,
    unexplainedPaise: 0,
    netPaise: 11_520_000,
  };

  it('splits the difference with the legacy sheet into over-billing and missed revenue', async () => {
    const check = await spreadsheetCheck();

    expect(check).toMatchObject({ ...AS_OF_FIGURES, liveBillablePaise: 174_180_600 });
    expect(check.netPaise).toBe(check.missedRevenuePaise - check.overBillingPaise + check.unexplainedPaise);
    expect(check.netPaise).toBe(check.billwisePaise - check.sheetPaise);
  });

  it('names the cause on each order that differs, and none on the six that agree', async () => {
    const { orders } = await spreadsheetCheck();

    expect(orders.map((order) => order.soNumber)).toEqual(Object.keys(GOLDEN_FIGURES));
    const found = orders
      .filter((order) => order.differencePaise !== 0)
      .map(({ soNumber, differencePaise, causes }) => [
        soNumber,
        differencePaise,
        causes.map(({ code, soLine, qty, amountPaise }) => [code, soLine, qty, amountPaise]),
      ]);
    expect(found).toEqual([
      ['SO-5002', -16_500_000, [['DUPLICATE_COUNTED', 1, 12, 16_500_000]]],
      ['SO-5003', 9_100_000, [['SUBSTITUTE_MISSED', 1, 5, 9_100_000]]],
      ['SO-5004', -2_260_000, [['CANCELLED_BILLED', 2, 2, 2_260_000]]],
      ['SO-5005', 24_300_000, [['UNIT_NOT_CONVERTED', 1, 450, 24_300_000]]],
      ['SO-5011', -3_120_000, [['UNAPPROVED_SUBSTITUTE_BILLED', 1, 4, 3_120_000]]],
    ]);
    expect(orders.filter((order) => order.differencePaise === 0).flatMap((order) => order.causes)).toEqual([]);
  });

  it('keeps the figures of that day while the live figure moves on', async () => {
    await importDemoFile('vega_2026-12-11.csv');
    expect(await spreadsheetCheck()).toMatchObject({ ...AS_OF_FIGURES, liveBillablePaise: 291_900_600 });

    await importDemoFile('aravali_2026-12-11.csv');
    const invoice = await neha
      .post('/api/invoices')
      .set('Idempotency-Key', randomUUID())
      .send({ soNumber: 'SO-5006', lines: [{ soLine: 1, qty: 18 }, { soLine: 2, qty: 6 }] });
    expect(invoice.status).toBe(201);

    const check = await spreadsheetCheck();
    expect(check).toMatchObject(AS_OF_FIGURES);
    expect(check.liveBillablePaise).toBe(291_900_600 - 54_090_000);
    expect((await neha.get('/api/dashboard')).body.billablePaise).toBe(check.liveBillablePaise);
  });
});
