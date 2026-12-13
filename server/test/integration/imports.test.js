import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { dataFile, startImportApp } from '../support/importHarness.js';
import { USER_IDS } from '../support/testApp.js';

const HEADER = 'file_date,supplier,shipment_id,ship_line,po_number,po_line,part_shipped,qty,uom,ship_date,carrier,tracking';

describe('/api/imports', () => {
  /** @type {Awaited<ReturnType<typeof startImportApp>>} */
  let api;

  beforeAll(async () => {
    api = await startImportApp('imports');
  });
  beforeEach(() => api.reset());
  afterAll(() => api.connection.close());

  const auditEvents = () => api.connection.model('AuditEvent').find().sort({ _id: 1 }).select('-_id -__v').lean();

  it('accepts a supplier file with 202, imports it in the background and reports the counts', async () => {
    const res = await api.upload('seed/aravali_2026-12-01.csv');

    expect(res.status).toBe(202);
    expect(res.body).toEqual([
      { fileName: 'aravali_2026-12-01.csv', fileId: expect.stringMatching(/^[0-9a-f]{24}$/), status: 'queued' },
    ]);
    expect(await api.job(res.body[0].fileId)).toEqual({
      fileId: res.body[0].fileId,
      fileName: 'aravali_2026-12-01.csv',
      supplier: 'ARAVALI',
      fileDate: '2026-12-01',
      uploadedBy: USER_IDS.billing,
      uploadedAt: '2026-12-12T09:00:00.000Z',
      status: 'completed',
      report: {
        rowsRead: 7,
        counted: 7,
        duplicatesIgnored: [],
        unmatched: [],
        duplicateWarnings: [],
        errors: [],
      },
      error: null,
      lineWarnings: [],
    });
    expect(await api.shipmentLines()).toHaveLength(7);
  });

  it('puts who imported the file, and its counts, in the audit log', async () => {
    await api.upload('seed/aravali_2026-12-01.csv');

    expect(await auditEvents()).toEqual([
      {
        actorId: expect.anything(),
        action: 'import.completed',
        entity: 'import',
        entityId: 'aravali_2026-12-01.csv',
        before: null,
        after: { supplier: 'ARAVALI', fileDate: '2026-12-01', rowsRead: 7, counted: 7, duplicatesIgnored: 0 },
        at: expect.any(Date),
      },
    ]);
  });

  it('counts the ignored duplicates in the audit log', async () => {
    await api.upload('seed/aravali_2026-12-01.csv', 'seed/aravali_2026-12-04.csv');

    const [, { after }] = await auditEvents();
    expect(after).toMatchObject({ duplicatesIgnored: 1 });
    expect(after.counted).toBe(after.rowsRead - 1);
  });

  it('writes no audit event for a rejected file, one imported before, or one no user uploaded', async () => {
    await api.useCases.imports.importShipmentFiles({
      files: [{ fileName: 'aravali_2026-12-01.csv', content: await readFile(dataFile('seed/aravali_2026-12-01.csv')) }],
    });
    await api.useCases.imports.waitForImports();
    await api.upload('seed/aravali_2026-12-01.csv', 'demo/invalid/vega_2026-12-12.csv');

    expect(await api.shipmentLines()).toHaveLength(7);
    expect(await auditEvents()).toEqual([]);
  });

  it('answers already_imported for the same content again, and stores nothing new', async () => {
    const first = await api.upload('seed/aravali_2026-12-01.csv');

    const again = await api.upload('seed/aravali_2026-12-01.csv');

    expect(again.status).toBe(202);
    expect(again.body).toEqual([
      { fileName: 'aravali_2026-12-01.csv', fileId: first.body[0].fileId, status: 'already_imported' },
    ]);
    expect(await api.shipmentLines()).toHaveLength(7);
    expect(await api.connection.model('ShipmentFile').countDocuments()).toBe(1);
  });

  it('rejects a whole file for one bad row, reporting the row and storing no lines', async () => {
    const res = await api.upload('demo/invalid/vega_2026-12-12.csv');

    expect(res.status).toBe(202);
    expect(await api.job(res.body[0].fileId)).toMatchObject({
      status: 'failed',
      error: 'Nothing was imported: the file has 1 error.',
      report: {
        rowsRead: 3,
        counted: 0,
        duplicatesIgnored: [],
        unmatched: [],
        duplicateWarnings: [],
        errors: [{ rowNumber: 3, field: 'qty', message: '"two" is not a positive whole number.' }],
      },
    });
    expect(await api.shipmentLines()).toEqual([]);
  });

  it('counts an outage resend once when both files arrive in the same request', async () => {
    const res = await api.upload('seed/aravali_2026-12-01.csv', 'seed/aravali_2026-12-04.csv');

    const monitors = (await api.shipmentLines()).filter((line) => line.partShipped === 'MON-24' && line.poLine === 10);
    expect(monitors).toMatchObject([
      { fileDate: '2026-12-01', rowNumber: 4, duplicateOf: null, duplicateWarning: false },
      { fileDate: '2026-12-04', rowNumber: 3, duplicateOf: monitors[0]._id, duplicateWarning: true },
    ]);
    const resend = await api.job(res.body[1].fileId);
    expect(resend.report).toEqual({
      rowsRead: 4,
      counted: 3,
      duplicatesIgnored: [{ rowNumber: 3, duplicateOf: monitors[0]._id.toString() }],
      unmatched: [],
      duplicateWarnings: [{ rowNumber: 3, tracking: 'AD4410287' }],
      errors: [],
    });
  });

  it('stores a line on an unknown PO as unmatched and still completes the file', async () => {
    const res = await api.upload('demo/aravali_2026-12-11.csv');

    expect(await api.job(res.body[0].fileId)).toMatchObject({
      status: 'completed',
      report: { rowsRead: 3, counted: 2, unmatched: [{ rowNumber: 2, poNumber: 'PO-7999', poLine: 1 }], errors: [] },
    });
    expect((await api.shipmentLines())[0]).toMatchObject({ poNumber: 'PO-7999', matchStatus: 'unmatched' });
  });

  it("stores a line on another supplier's PO as unmatched and never counts it", async () => {
    const row = '2026-12-11,ARAVALI,ARV-1,1,PO-7005,1,CEN-MINI,4,EA,2026-12-10,Gati,T1';

    const res = await api
      .as('billing')
      .post('/api/imports')
      .attach('files', Buffer.from(`${HEADER}\n${row}\n`), 'aravali_2026-12-11.csv');
    await api.useCases.imports.waitForImports();

    expect(await api.job(res.body[0].fileId)).toMatchObject({
      status: 'completed',
      report: { rowsRead: 1, counted: 0, unmatched: [{ rowNumber: 2, poNumber: 'PO-7005', poLine: 1 }], errors: [] },
    });
    expect(await api.shipmentLines()).toMatchObject([{ supplier: 'ARAVALI', poNumber: 'PO-7005', matchStatus: 'unmatched' }]);
  });

  it('refuses a request with a file that is not a CSV, and queues none of its files', async () => {
    const res = await api
      .as('billing')
      .post('/api/imports')
      .attach('files', dataFile('seed/aravali_2026-12-01.csv'))
      .attach('files', dataFile('seed/suppliers.json'));

    expect(res.status).toBe(422);
    expect(res.body).toEqual({
      error: { code: 'VALIDATION_FAILED', message: 'suppliers.json is not a .csv file.', details: [] },
    });
    expect(await api.connection.model('ShipmentFile').countDocuments()).toBe(0);
  });

  it('refuses more than 10 files', async () => {
    const post = api.as('billing').post('/api/imports');
    for (let i = 1; i <= 11; i += 1) {
      post.attach('files', Buffer.from(`${i}`), `vega_2026-12-${i}.csv`);
    }

    const res = await post;

    expect(res.status).toBe(422);
    expect(res.body.error).toEqual({
      code: 'VALIDATION_FAILED',
      message: 'Upload at most 10 files at a time.',
      details: [],
    });
    expect(await api.connection.model('ShipmentFile').countDocuments()).toBe(0);
  });

  it('refuses a file over 2 MB', async () => {
    const res = await api
      .as('billing')
      .post('/api/imports')
      .attach('files', Buffer.alloc(2 * 1024 * 1024 + 1, 'x'), 'vega_2026-12-02.csv');

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({ code: 'VALIDATION_FAILED', message: 'Each file may be at most 2 MB.' });
  });

  it('refuses a request without any file', async () => {
    const res = await api.as('billing').post('/api/imports');

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({
      code: 'VALIDATION_FAILED',
      message: 'Choose at least one .csv file, sent in the field "files".',
    });
  });

  it('refuses a request with text fields next to its files, and queues none of them', async () => {
    const res = await api
      .as('billing')
      .post('/api/imports')
      .attach('files', dataFile('seed/aravali_2026-12-01.csv'))
      .field('note', 'x');

    expect(res.status).toBe(422);
    expect(res.body.error).toEqual({
      code: 'VALIDATION_FAILED',
      message: 'Send only files, without any other form fields.',
      details: [],
    });
    expect(await api.connection.model('ShipmentFile').countDocuments()).toBe(0);
  });

  it('refuses a file sent in another field', async () => {
    const res = await api
      .as('billing')
      .post('/api/imports')
      .attach('attachment', dataFile('seed/aravali_2026-12-01.csv'));

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({
      code: 'VALIDATION_FAILED',
      message: 'Choose at least one .csv file, sent in the field "files".',
    });
  });

  it('refuses a broken multipart body as bad input, not a server error', async () => {
    const res = await api
      .as('billing')
      .post('/api/imports')
      .set('Content-Type', 'multipart/form-data; boundary=x')
      .send('--x\r\nContent-Disposition: form-data; name="files"; filename="vega_2026-12-02.csv"\r\n\r\nfile_da');

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({
      code: 'VALIDATION_FAILED',
      message: 'The upload could not be read. Please try again.',
    });
  });

  it('answers 404 for an import that does not exist', async () => {
    const res = await api.as('billing').get('/api/imports/507f1f77bcf86cd799439011');

    expect(res.status).toBe(404);
    expect(res.body.error).toEqual({ code: 'NOT_FOUND', message: 'No import with this id.', details: [] });
  });

  it('refuses an id that cannot be one', async () => {
    const res = await api.as('billing').get('/api/imports/latest');

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({ code: 'VALIDATION_FAILED', details: [{ path: 'params.id' }] });
  });

  it('lists the file history newest first, one page at a time', async () => {
    await api.upload('seed/aravali_2026-12-01.csv', 'seed/vega_2026-12-02.csv', 'demo/invalid/vega_2026-12-12.csv');

    const first = await api.as('billing').get('/api/imports?pageSize=2');
    const second = await api.as('billing').get('/api/imports?pageSize=2&page=2');

    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      items: [
        { fileName: 'vega_2026-12-12.csv', status: 'failed' },
        { fileName: 'vega_2026-12-02.csv', status: 'completed' },
      ],
      page: 1,
      pageSize: 2,
      total: 3,
    });
    expect(first.body.items).toHaveLength(2);
    expect(second.body).toMatchObject({ items: [{ fileName: 'aravali_2026-12-01.csv' }], page: 2, total: 3 });
  });
});
