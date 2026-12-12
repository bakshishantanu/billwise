import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startImportApp } from '../support/importHarness.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/malformed/', import.meta.url));

/** The name every fixture is uploaded under unless a case needs another. */
const VEGA_FILE = 'vega_2026-12-02.csv';

const NOT_WHOLE = (/** @type {string} */ value) => `"${value}" is not a positive whole number.`;
const TOO_LARGE = 'qty is more than 1,000,000; please check it.';

describe('/api/imports with malformed files (design §7.2)', () => {
  /** @type {Awaited<ReturnType<typeof startImportApp>>} */
  let api;

  beforeAll(async () => {
    api = await startImportApp('imports-malformed');
  });
  beforeEach(() => api.reset());
  afterAll(() => api.connection.close());

  /**
   * Uploads one fixture under the given name and returns its finished import job.
   * @param {string} fixture file under test/fixtures/malformed/
   * @param {string} [uploadName]
   */
  async function importFixture(fixture, uploadName = VEGA_FILE) {
    const res = await api.as('billing').post('/api/imports').attach('files', `${FIXTURES}${fixture}`, uploadName);
    expect(res.status).toBe(202);
    await api.useCases.imports.waitForImports();
    return api.job(res.body[0].fileId);
  }

  /**
   * The file failed with exactly these errors, and no line was stored.
   * @param {any} job
   * @param {number} rowsRead
   * @param {Array<{ rowNumber: number | null, field: string, message: string }>} errors
   */
  async function expectRejected(job, rowsRead, errors) {
    const count = errors.length === 1 ? '1 error' : `${errors.length} errors`;
    expect(job).toMatchObject({
      status: 'failed',
      error: `Nothing was imported: the file has ${count}.`,
      report: { rowsRead, counted: 0, errors },
    });
    expect(await api.shipmentLines()).toEqual([]);
  }

  describe('fixtures keep the bytes they test', () => {
    it('crlf.csv has CRLF line endings', () => {
      expect(readFileSync(`${FIXTURES}crlf.csv`, 'latin1')).toContain('\r\n');
    });

    it('bom.csv starts with a UTF-8 byte order mark', () => {
      expect([...readFileSync(`${FIXTURES}bom.csv`).subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    });
  });

  describe('files that import', () => {
    it.each([
      ['bom.csv', 'a UTF-8 byte order mark'],
      ['crlf.csv', 'CRLF line endings'],
    ])('imports %s (%s) like a plain file', async (fixture) => {
      const job = await importFixture(fixture);

      expect(job).toMatchObject({ status: 'completed', report: { rowsRead: 2, counted: 2, errors: [] } });
      expect(await api.shipmentLines()).toMatchObject([
        { rowNumber: 2, fileDate: '2026-12-02', partShipped: 'VG-CEN-MINI', tracking: 'VS-88201-IN' },
        { rowNumber: 3, partShipped: 'VG-LBL-PRN', tracking: 'VS-88201-IN' },
      ]);
    });

    it('skips blank lines, including a trailing one, but counts them in row numbers', async () => {
      const job = await importFixture('blank-lines.csv');

      expect(job).toMatchObject({ status: 'completed', report: { rowsRead: 2, counted: 2, errors: [] } });
      expect((await api.shipmentLines()).map((line) => line.rowNumber)).toEqual([2, 4]);
    });

    it('reads a header in another order, with spaces around a name, by column name', async () => {
      const job = await importFixture('reordered-header.csv');

      expect(job).toMatchObject({ status: 'completed', report: { rowsRead: 2, counted: 2, errors: [] } });
      expect(await api.shipmentLines()).toMatchObject([
        { supplier: 'VEGA', shipmentId: 'VS-SHP-88201', poNumber: 'PO-7005', poLine: 1, qty: 4, uom: 'EA', carrier: 'Gati' },
        { poLine: 2, partShipped: 'VG-LBL-PRN', qty: 2 },
      ]);
    });

    it('accepts a qty of exactly 1,000,000', async () => {
      const job = await importFixture('qty-ceiling.csv');

      expect(job).toMatchObject({ status: 'completed', report: { rowsRead: 1, counted: 1, errors: [] } });
      expect(await api.shipmentLines()).toMatchObject([{ rowNumber: 2, qty: 1_000_000 }]);
    });

    it('keeps a comma and a line break inside a quoted field, and the next row keeps its number', async () => {
      const job = await importFixture('quoted-field.csv');

      expect(job).toMatchObject({ status: 'completed', report: { rowsRead: 2, counted: 2, errors: [] } });
      expect(await api.shipmentLines()).toMatchObject([
        { rowNumber: 2, carrier: 'Gati, Pune\nhub', tracking: 'VS-88201-IN' },
        { rowNumber: 3, carrier: 'Gati' },
      ]);
    });

    it('completes a file with only a header, storing nothing ("nothing shipped")', async () => {
      const job = await importFixture('header-only.csv');

      expect(job).toMatchObject({ status: 'completed', report: { rowsRead: 0, counted: 0, errors: [] } });
      expect(await api.shipmentLines()).toEqual([]);
    });
  });

  describe('files that are rejected whole', () => {
    it('rejects a header with an extra column', async () => {
      await expectRejected(await importFixture('extra-column.csv'), 2, [
        { rowNumber: 1, field: 'notes', message: 'The column "notes" is not expected.' },
      ]);
    });

    it('rejects a header with a missing column', async () => {
      await expectRejected(await importFixture('missing-column.csv'), 2, [
        { rowNumber: 1, field: 'tracking', message: 'The column "tracking" is missing.' },
      ]);
    });

    it('reports every bad qty with its row number, including the ones over 1,000,000', async () => {
      await expectRejected(await importFixture('bad-qty.csv'), 6, [
        { rowNumber: 2, field: 'qty', message: NOT_WHOLE('1e3') },
        { rowNumber: 3, field: 'qty', message: NOT_WHOLE('-4') },
        { rowNumber: 4, field: 'qty', message: NOT_WHOLE('0') },
        { rowNumber: 5, field: 'qty', message: NOT_WHOLE('12.5') },
        { rowNumber: 6, field: 'qty', message: TOO_LARGE },
        { rowNumber: 7, field: 'qty', message: TOO_LARGE },
      ]);
    });

    it('rejects a date that is not on the calendar', async () => {
      await expectRejected(await importFixture('invalid-date.csv'), 2, [
        { rowNumber: 2, field: 'ship_date', message: '"2026-13-01" is not a real date (YYYY-MM-DD).' },
      ]);
    });

    it("rejects rows whose supplier doesn't match the file name", async () => {
      const message = '"VEGA" does not match the supplier in the file name, ARAVALI.';
      await expectRejected(await importFixture('wrong-name.csv', 'aravali_2026-12-02.csv'), 2, [
        { rowNumber: 2, field: 'supplier', message },
        { rowNumber: 3, field: 'supplier', message },
      ]);
    });

    it("rejects rows whose file date doesn't match the file name", async () => {
      const message = '"2026-12-02" does not match the date in the file name, 2026-12-03.';
      await expectRejected(await importFixture('wrong-name.csv', 'vega_2026-12-03.csv'), 2, [
        { rowNumber: 2, field: 'file_date', message },
        { rowNumber: 3, field: 'file_date', message },
      ]);
    });
  });
});
