import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { invoicingOn } from '../support/invoicing.js';
import { startSeededApp } from '../support/seededApp.js';

/** What the customer of SO-5011 would agree to: 4 × UPS-1K ordered, 4 × VG-UPS-1K5 shipped by Vega. */
const UPS = {
  soNumber: 'SO-5011',
  soLine: 1,
  substitutePart: 'UPS-1K5',
  approvedBy: 'Leena Joshi',
  approvedOn: '2026-12-11',
  sourceNote: 'Email of 11 December.',
};

describe('/api/substitutions', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;
  /** @type {ReturnType<typeof invoicingOn>} */
  let invoicing;
  /** The seeded approval on SO-5003 line 1: PH-MTR-B for PH-MTR. */
  let seeded;

  beforeAll(async () => {
    api = await startSeededApp('substitutions');
    invoicing = invoicingOn(api);
    seeded = await approvals().findOne().lean();
  });
  beforeEach(async () => {
    await invoicing.reset();
    await approvals().deleteMany({});
    await approvals().create(seeded);
  });
  afterAll(() => api.connection.close());

  const approvals = () => api.connection.model('SubstitutionApproval');
  const list = async (query = '') => (await api.signedIn('farhan').get(`/api/substitutions${query}`)).body;
  const record = (change = {}, name = 'farhan') =>
    api.signedIn(name).post('/api/substitutions').send({ ...UPS, ...change });
  const revoke = (id = seeded._id.toString(), name = 'farhan') =>
    api.signedIn(name).post(`/api/substitutions/${id}/revoke`);
  const order = async (soNumber) => (await api.signedIn('farhan').get(`/api/orders/${soNumber}`)).body;

  describe('GET', () => {
    it('lists the approvals with who recorded them', async () => {
      expect(await list()).toEqual({
        items: [
          {
            id: seeded._id.toString(),
            soNumber: 'SO-5003',
            soLine: 1,
            orderedPart: 'PH-MTR',
            substitutePart: 'PH-MTR-B',
            approvedBy: 'Prakash Naik (Konkan Agricultural University)',
            approvedOn: '2026-11-24',
            recordedBy: { id: api.user('neha').id, name: expect.stringMatching(/^Neha /) },
            sourceNote: expect.stringMatching(/^Phone call/),
            active: true,
          },
        ],
        page: 1,
        pageSize: 20,
        total: 1,
      });
    });

    it('puts the last one recorded first, a page at a time', async () => {
      await record();

      expect(await list('?pageSize=1')).toMatchObject({ items: [{ soNumber: 'SO-5011' }], total: 2 });
      expect(await list('?pageSize=1&page=2')).toMatchObject({ items: [{ soNumber: 'SO-5003' }], total: 2 });
    });
  });

  describe('POST', () => {
    it('makes the held goods billable at once', async () => {
      expect((await order('SO-5011')).totals).toMatchObject({ billablePaise: 0, heldPaise: 3_120_000 });

      const res = await record();

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        id: expect.any(String),
        ...UPS,
        orderedPart: 'UPS-1K',
        recordedBy: { id: api.user('farhan').id, name: expect.stringMatching(/^Farhan /) },
        active: true,
      });
      expect((await list()).items[0]).toEqual(res.body);
      expect((await order('SO-5011')).totals).toMatchObject({ billablePaise: 3_120_000, heldPaise: 0 });
    });

    it('puts who recorded it, and what, in the audit log', async () => {
      const { body } = await record();

      const events = await invoicing.auditEvents();
      expect(events).toMatchObject([
        {
          action: 'substitution.recorded',
          entity: 'substitution',
          entityId: body.id,
          before: null,
          after: { ...UPS, orderedPart: 'UPS-1K', active: true },
        },
      ]);
      expect(events[0].actorId.toString()).toBe(api.user('farhan').id);
    });

    it.each(['VG-UPS-1K5', ' ups-1k5 ', 'vg-ups-1k5'])("stores %j as our own part number", async (substitutePart) => {
      expect((await record({ substitutePart })).body.substitutePart).toBe('UPS-1K5');
      expect((await order('SO-5011')).totals.billablePaise).toBe(3_120_000);
    });

    it('needs no note', async () => {
      const res = await record({ sourceNote: undefined });

      expect(res.status).toBe(201);
      expect(res.body.sourceNote).toBe('');
    });

    it('refuses a second approval of the same part on the same line', async () => {
      await record();

      const res = await record({ approvedBy: 'Somebody else', substitutePart: 'VG-UPS-1K5' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatchObject({
        code: 'ALREADY_APPROVED',
        message: 'UPS-1K5 is already approved for SO-5011 line 1.',
      });
      expect(await approvals().countDocuments({ soNumber: 'SO-5011' })).toBe(1);
      expect(await invoicing.auditEvents()).toHaveLength(1);
    });

    it('stores one of two equal approvals sent at the same moment', async () => {
      const answers = await Promise.all([record(), record()]);

      expect(answers.map((res) => res.status).toSorted()).toEqual([201, 409]);
      expect(await approvals().countDocuments({ soNumber: 'SO-5011' })).toBe(1);
      expect(await invoicing.auditEvents()).toHaveLength(1);
    });

    it('allows another part on the same line, and the same part again once revoked', async () => {
      const { body } = await record();
      expect((await record({ substitutePart: 'UPS-2K' })).status).toBe(201);

      await revoke(body.id);

      expect((await record()).status).toBe(201);
    });

    it.each([
      ['an order that does not exist', { soNumber: 'SO-9999' }, 'soNumber'],
      ['a line the order does not have', { soLine: 9 }, 'soLine'],
      ['a cancelled line', { soNumber: 'SO-5004', soLine: 2 }, 'soLine'],
      ['the part that was ordered', { substitutePart: 'UPS-1K' }, 'substitutePart'],
      ['the part that was ordered, as the supplier writes it', { substitutePart: 'VG-UPS-1K' }, 'substitutePart'],
      ['no part', { substitutePart: '  ' }, 'substitutePart'],
      ['nobody who approved it', { approvedBy: ' ' }, 'approvedBy'],
      ['a day that is not a date', { approvedOn: '2026-02-30' }, 'approvedOn'],
      ['a day in the future', { approvedOn: '2026-12-13' }, 'approvedOn'],
    ])('refuses %s', async (_what, change, field) => {
      const res = await record(change);

      expect(res.status).toBe(422);
      expect(res.body.error).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ path: `body.${field}`, message: expect.any(String) }],
      });
      expect(await approvals().countDocuments()).toBe(1);
    });

    it('takes an approval given today', async () => {
      expect((await record({ approvedOn: '2026-12-12' })).status).toBe(201);
    });
  });

  describe('POST /:id/revoke', () => {
    it('holds the goods again and keeps the record', async () => {
      const before = (await order('SO-5003')).totals;

      const res = await revoke();

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: seeded._id.toString(), soNumber: 'SO-5003', active: false });
      expect((await list()).items).toEqual([res.body]);
      expect((await order('SO-5003')).totals).toMatchObject({
        billablePaise: before.billablePaise - 9_100_000,
        heldPaise: 9_100_000,
      });
    });

    it('puts who revoked it in the audit log', async () => {
      await revoke();

      const events = await invoicing.auditEvents();
      expect(events).toMatchObject([
        {
          action: 'substitution.revoked',
          entity: 'substitution',
          entityId: seeded._id.toString(),
          before: { soNumber: 'SO-5003', substitutePart: 'PH-MTR-B', active: true },
          after: { soNumber: 'SO-5003', substitutePart: 'PH-MTR-B', active: false },
        },
      ]);
      expect(events[0].actorId.toString()).toBe(api.user('farhan').id);
    });

    it('refuses once any of the substitute is invoiced', async () => {
      expect((await invoicing.create('SO-5003', [[1, 1]])).status).toBe(201);

      const res = await revoke();

      expect(res.status).toBe(409);
      expect(res.body.error).toMatchObject({
        code: 'SUBSTITUTE_INVOICED',
        message: "PH-MTR-B on SO-5003 line 1 is already invoiced, so its approval can't be revoked.",
      });
      expect((await list()).items).toMatchObject([{ active: true }]);
    });

    it('is free to revoke when only another line is invoiced', async () => {
      expect((await invoicing.create('SO-5003', [[2, 8]])).status).toBe(201);

      expect((await revoke()).status).toBe(200);
    });

    it('leaves no gap in the invoice numbers', async () => {
      await revoke();

      expect((await invoicing.create('SO-5002', [[1, 12]])).body.invoiceNumber).toBe('INV-1003');
    });

    it('refuses one that is already revoked', async () => {
      await revoke();

      const res = await revoke();

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ALREADY_REVOKED');
      expect(await invoicing.auditEvents()).toHaveLength(1);
    });

    it('answers 404 for an approval that does not exist, and 422 for something that is no id', async () => {
      expect((await revoke('507f1f77bcf86cd799439011')).status).toBe(404);
      expect((await revoke('nonsense')).status).toBe(422);
    });

    it.each(Array.from({ length: 10 }, (_, index) => index + 1))(
      'never leaves an invoice for goods whose approval is revoked at the same moment (round %i)',
      async () => {
        const [invoice, revoked] = await Promise.all([invoicing.create('SO-5003', [[1, 5]]), revoke()]);

        // One of the two wins, and the other is told why not.
        expect(revoked.status).toBe(invoice.status === 201 ? 409 : 200);
        const { totals } = await order('SO-5003');
        expect(totals.invoicedPaise).toBe(invoice.status === 201 ? 9_100_000 : 0);
      },
    );
  });

  describe('who may', () => {
    it.each(['vikram', 'neha', 'farhan'])('%s records and revokes', async (name) => {
      expect((await record({}, name)).status).toBe(201);
      expect((await revoke(undefined, name)).status).toBe(200);
    });

    it('a sales rep does neither, nor reads the list', async () => {
      expect((await api.signedIn('rohan').get('/api/substitutions')).status).toBe(403);
      expect((await record({}, 'rohan')).status).toBe(403);
      expect((await revoke(undefined, 'sana')).status).toBe(403);
    });
  });
});
