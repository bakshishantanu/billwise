import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { dataFile } from '../support/importHarness.js';
import { startSeededApp } from '../support/seededApp.js';
import { NOW } from '../support/testApp.js';

/** @typedef {Awaited<ReturnType<typeof startSeededApp>>} SeededApp */

/** @param {SeededApp} api @param {string} [name] */
const queues = async (api, name = 'farhan') => (await api.signedIn(name).get('/api/exceptions')).body;

/** @param {Array<{ refId: string }>} items */
const refIds = (items) => items.map((item) => item.refId);

describe('/api/exceptions on the seed data', () => {
  /** @type {SeededApp} */
  let api;
  /** The id of the MON-24 ×12 row resent in aravali_2026-12-04.csv after the outage. */
  let outageRowId;

  beforeAll(async () => {
    api = await startSeededApp('exceptions');
    const outageRow = await api.connection.model('ShipmentLine').findOne({ shipmentId: 'ARV-30491' }).lean();
    outageRowId = outageRow._id.toString();
  });
  beforeEach(async () => {
    await api.connection.model('ExceptionAck').deleteMany({});
    await api.connection.model('AuditEvent').deleteMany({});
  });
  afterAll(() => api.connection.close());

  const handle = (kind, refId, body = { note: 'Asked Vega to collect it.' }, name = 'farhan') =>
    api.signedIn(name).post(`/api/exceptions/${kind}/${encodeURIComponent(refId)}/handle`).send(body);

  describe('GET', () => {
    it('finds the cancelled line Vega shipped anyway', async () => {
      const { queues: open } = await queues(api);

      expect(open['cancelled-but-shipped']).toEqual([
        expect.objectContaining({
          kind: 'cancelled-but-shipped',
          refId: 'SO-5004:2',
          part: 'LBL-PRN',
          held: [{ qty: 2, unit: 'EA' }],
          suppliers: [expect.objectContaining({ code: 'VEGA', name: 'Vega Scientific', poNumber: 'PO-7005' })],
          explanation: expect.stringContaining('was cancelled'),
        }),
      ]);
    });

    it('finds the UPS shipped instead of the ordered one, with no approval', async () => {
      const { queues: open } = await queues(api);

      expect(open['unapproved-substitution']).toEqual([
        expect.objectContaining({
          refId: 'SO-5011:1',
          part: 'UPS-1K',
          shippedParts: ['VG-UPS-1K5'],
          held: [{ qty: 4, unit: 'EA' }],
        }),
      ]);
    });

    it('finds the row resent after the outage as a duplicate', async () => {
      const { queues: open } = await queues(api);

      expect(open.duplicate).toEqual([
        expect.objectContaining({
          refId: outageRowId,
          soNumber: 'SO-5002',
          soLine: 1,
          poNumber: 'PO-7003',
          poLine: 10,
          fileName: 'aravali_2026-12-04.csv',
          partShipped: 'MON-24',
          qty: 12,
          tracking: 'AD4410287',
          duplicateOf: expect.objectContaining({ fileName: 'aravali_2026-12-01.csv' }),
        }),
      ]);
    });

    it('has no unmatched row and no over-shipment', async () => {
      const { queues: open } = await queues(api);

      expect(open['unmatched-shipment']).toEqual([]);
      expect(open['over-shipment']).toEqual([]);
    });

    it('lists the PO lines still to come, by supplier', async () => {
      const { queues: open } = await queues(api);

      expect(open['outstanding-po-line'].map(({ refId, supplier }) => [supplier.name, refId])).toEqual([
        ['Aravali Distribution', 'PO-7003:10'],
        ['Aravali Distribution', 'PO-7006:3'],
        ['Vega Scientific', 'PO-7002:1'],
        ['Vega Scientific', 'PO-7007:1'],
        ['Vega Scientific', 'PO-7011:1'],
      ]);
      // Part shipped: 12 of 24 monitors came; the resent 12 are a duplicate.
      expect(open['outstanding-po-line'][0]).toMatchObject({
        soNumber: 'SO-5002',
        ordered: 24,
        arrived: 12,
        outstanding: 12,
        unit: 'EA',
        unconverted: [],
      });
    });

    it('does not list a PO line whose goods all came, even as another part', async () => {
      // PO-7013:1: 4 UPS-1K ordered, 4 VG-UPS-1K5 came. Not billable, but nothing is to come.
      const { queues: open } = await queues(api);

      expect(refIds(open['outstanding-po-line'])).not.toContain('PO-7013:1');
    });

    it('has nothing handled yet', async () => {
      expect((await queues(api)).handled).toEqual([]);
    });

    it('names a user who no longer exists by their id', async () => {
      const gone = '507f1f77bcf86cd799439011';
      await api.connection
        .model('ExceptionAck')
        .create({ kind: 'duplicate', refId: 'x', note: 'Checked.', handledBy: gone, handledAt: new Date(NOW) });

      expect((await queues(api)).handled).toEqual([expect.objectContaining({ refId: 'x', handledBy: { id: gone, name: gone }, item: null })]);
    });
  });

  describe('POST /:kind/:refId/handle', () => {
    it('moves the item to handled with the note, and keeps it there', async () => {
      const res = await handle('cancelled-but-shipped', 'SO-5004:2');

      expect(res.status).toBe(201);
      const handled = {
        kind: 'cancelled-but-shipped',
        refId: 'SO-5004:2',
        note: 'Asked Vega to collect it.',
        handledBy: { id: api.user('farhan').id, name: expect.stringMatching(/^Farhan /) },
        handledAt: NOW,
        item: expect.objectContaining({ refId: 'SO-5004:2', part: 'LBL-PRN' }),
      };
      expect(res.body).toEqual(handled);
      const after = await queues(api);
      expect(after.queues['cancelled-but-shipped']).toEqual([]);
      expect(after.handled).toEqual([handled]);
    });

    it('handles a row-based item by its id', async () => {
      expect((await handle('duplicate', outageRowId, { note: 'Outage resend, ignored.' })).status).toBe(201);

      const after = await queues(api);
      expect(after.queues.duplicate).toEqual([]);
      expect(refIds(after.handled)).toEqual([outageRowId]);
    });

    it('trims the note and puts the change in the audit log', async () => {
      await handle('outstanding-po-line', 'PO-7011:1', { note: '  Chased Vega.  ' });

      const events = await api.connection.model('AuditEvent').find().lean();
      expect(events).toMatchObject([
        {
          action: 'exception.handled',
          entity: 'exception',
          entityId: 'outstanding-po-line:PO-7011:1',
          before: null,
          after: { kind: 'outstanding-po-line', refId: 'PO-7011:1', note: 'Chased Vega.' },
        },
      ]);
      expect(events[0].actorId.toString()).toBe(api.user('farhan').id);
    });

    it('refuses to handle the same item twice', async () => {
      await handle('unapproved-substitution', 'SO-5011:1');

      const res = await handle('unapproved-substitution', 'SO-5011:1', { note: 'Again.' }, 'neha');

      expect(res.status).toBe(409);
      expect(res.body.error).toMatchObject({ code: 'ALREADY_HANDLED' });
      expect(await api.connection.model('ExceptionAck').countDocuments()).toBe(1);
      expect(await api.connection.model('AuditEvent').countDocuments()).toBe(1);
    });

    it('stores one of two equal requests sent at the same moment', async () => {
      const answers = await Promise.all([handle('outstanding-po-line', 'PO-7002:1'), handle('outstanding-po-line', 'PO-7002:1')]);

      expect(answers.map((res) => res.status).toSorted()).toEqual([201, 409]);
      expect(await api.connection.model('ExceptionAck').countDocuments()).toBe(1);
    });

    it('answers 404 for an item that is in no queue', async () => {
      const res = await handle('over-shipment', 'SO-5004:2');

      expect(res.status).toBe(404);
      expect(res.body.error).toMatchObject({ code: 'NOT_FOUND', details: [] });
    });

    it.each([
      ['no note', {}, 'body.note'],
      ['a blank note', { note: '   ' }, 'body.note'],
      ['a note longer than 500 characters', { note: 'x'.repeat(501) }, 'body.note'],
    ])('refuses %s', async (_what, body, path) => {
      const res = await handle('cancelled-but-shipped', 'SO-5004:2', body);

      expect(res.status).toBe(422);
      expect(res.body.error).toMatchObject({ code: 'VALIDATION_FAILED', details: [{ path, message: expect.any(String) }] });
      expect(await api.connection.model('ExceptionAck').countDocuments()).toBe(0);
    });

    it('refuses a kind of exception that does not exist', async () => {
      const res = await handle('lost-parcel', 'SO-5004:2');

      expect(res.status).toBe(422);
      expect(res.body.error.details).toMatchObject([{ path: 'params.kind' }]);
    });
  });

  describe('who may', () => {
    it.each(['vikram', 'neha', 'farhan'])('%s reads and handles', async (name) => {
      expect((await api.signedIn(name).get('/api/exceptions')).status).toBe(200);
      expect((await handle('outstanding-po-line', 'PO-7007:1', undefined, name)).status).toBe(201);
      await api.connection.model('ExceptionAck').deleteMany({});
    });

    it('a sales rep does neither', async () => {
      const read = await api.signedIn('rohan').get('/api/exceptions');

      expect(read.status).toBe(403);
      expect(read.body).toEqual({ error: { code: 'FORBIDDEN', message: "Your role doesn't allow this.", details: [] } });
      expect((await handle('outstanding-po-line', 'PO-7007:1', undefined, 'sana')).status).toBe(403);
    });
  });
});

describe('/api/exceptions after the demo upload', () => {
  /** @type {SeededApp} */
  let api;

  beforeAll(async () => {
    api = await startSeededApp('exceptions-demo');
    await api.signedIn('farhan').post('/api/imports').attach('files', dataFile('demo/aravali_2026-12-11.csv'));
    await api.useCases.imports.waitForImports();
  });
  afterAll(() => api.connection.close());

  it('finds the row for a purchase order nobody knows', async () => {
    const { queues: open } = await queues(api);

    expect(open['unmatched-shipment']).toEqual([
      expect.objectContaining({
        refId: expect.stringMatching(/^[0-9a-f]{24}$/),
        supplier: { code: 'ARAVALI', name: 'Aravali Distribution' },
        fileName: 'aravali_2026-12-11.csv',
        rowNumber: 2,
        poNumber: 'PO-7999',
        poLine: 1,
      }),
    ]);
  });

  it('finds the UPS shipped beyond what was ordered', async () => {
    const { queues: open } = await queues(api);

    expect(open['over-shipment']).toEqual([
      expect.objectContaining({ refId: 'SO-5002:2', ordered: 10, shipped: 12, excess: 2, unit: 'EA' }),
    ]);
  });

  it('handles an unmatched row by its id', async () => {
    const [row] = (await queues(api)).queues['unmatched-shipment'];

    const res = await api.signedIn('farhan').post(`/api/exceptions/unmatched-shipment/${row.refId}/handle`).send({ note: 'Typo; Aravali meant PO-7009.' });

    expect(res.status).toBe(201);
    expect((await queues(api)).queues['unmatched-shipment']).toEqual([]);
  });
});
