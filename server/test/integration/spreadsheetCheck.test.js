import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dataFile } from '../support/importHarness.js';
import { startSeededApp } from '../support/seededApp.js';

describe('GET /api/spreadsheet-check', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;
  const check = async () => (await api.signedIn('vikram').get('/api/spreadsheet-check')).body;
  const row = async (soNumber) => (await check()).orders.find((order) => order.soNumber === soNumber);

  /**
   * Uploads the demo file that ships SO-5001's docks, as a file of this date.
   * @param {string} fileDate
   */
  const uploadDocks = async (fileDate) => {
    const docks = readFileSync(dataFile('demo/vega_2026-12-11.csv'), 'utf8').replace('2026-12-11', fileDate);
    await api
      .signedIn('neha')
      .post('/api/imports')
      .attach('files', Buffer.from(docks), `vega_${fileDate}.csv`);
    await api.useCases.imports.waitForImports();
  };

  beforeAll(async () => {
    api = await startSeededApp('spreadsheet-check');
  });
  afterAll(() => api.connection.close());

  it("explains a row in the sheet's terms, next to the sheet's own note", async () => {
    expect(await row('SO-5002')).toEqual({
      soNumber: 'SO-5002',
      customer: { code: 'SAHYADRI', name: 'Sahyadri General Hospital' },
      sheetPaise: 40_800_000,
      billwisePaise: 24_300_000,
      differencePaise: -16_500_000,
      note: 'All 24 monitors in per Aravali files + 10 UPS',
      causes: [
        {
          kind: 'OVER_BILLING',
          code: 'DUPLICATE_COUNTED',
          soLine: 1,
          qty: 12,
          amountPaise: 16_500_000,
          explanation: 'The sheet counted 12 resent units again.',
        },
      ],
      unexplainedPaise: 0,
    });
  });

  it.each(['rohan', 'farhan'])('is not for %s', async (name) => {
    expect((await api.signedIn(name).get('/api/spreadsheet-check')).status).toBe(403);
  });

  it('agrees with the sheet once the approval behind a difference is revoked', async () => {
    const approvals = api.connection.model('SubstitutionApproval');
    await approvals.updateOne({ soNumber: 'SO-5003' }, { active: false });

    expect(await row('SO-5003')).toMatchObject({ differencePaise: 0, causes: [], unexplainedPaise: 0 });
    await approvals.updateOne({ soNumber: 'SO-5003' }, { active: true });
  });

  it('shows what no cause explains, with its sign, in the row and the totals', async () => {
    const rows = api.connection.model('LegacySheetRow');
    await rows.updateOne({ soNumber: 'SO-5006' }, { billablePaise: 54_090_001 });
    await rows.deleteOne({ soNumber: 'SO-5008' });

    expect(await row('SO-5006')).toMatchObject({ differencePaise: -1, causes: [], unexplainedPaise: -1 });
    expect(await row('SO-5008')).toMatchObject({ sheetPaise: 0, note: '', unexplainedPaise: 14_390_000 });
    const { netPaise, missedRevenuePaise, overBillingPaise, unexplainedPaise } = await check();
    expect(unexplainedPaise).toBe(14_389_999);
    expect(netPaise).toBe(missedRevenuePaise - overBillingPaise + unexplainedPaise);
  });

  it("counts a shipment in a file of that day, though a newer file with it was uploaded first", async () => {
    await uploadDocks('2026-12-11');
    expect(await row('SO-5001')).toMatchObject({ billwisePaise: 0 });
    await uploadDocks('2026-12-10');

    // 40 Chromebooks and the 6 docks: the order is complete, so all of it is billable.
    expect(await row('SO-5001')).toMatchObject({ billwisePaise: 117_720_000 });
  });
});
