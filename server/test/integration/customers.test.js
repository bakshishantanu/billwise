import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startSeededApp } from '../support/seededApp.js';

const DECCAN = {
  code: 'DECCAN',
  name: 'Deccan Institute of Science',
  billingContact: { name: 'Meera Joshi', email: 'accounts@deccanscience.example' },
  billingNotes: expect.stringMatching(/^One invoice per order/),
  policy: { allowPartialInvoices: false, paymentTermsDays: 45 },
};

const PARTIAL_ALLOWED = { allowPartialInvoices: true, paymentTermsDays: 45 };

describe('/api/customers', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;

  beforeAll(async () => {
    api = await startSeededApp('customers');
  });
  beforeEach(async () => {
    await api.connection.model('Customer').updateOne({ code: 'DECCAN' }, { policy: DECCAN.policy });
    await api.connection.model('AuditEvent').deleteMany({});
  });
  afterAll(() => api.connection.close());

  const get = (path, name = 'neha') => api.signedIn(name).get(path);
  const list = async (query = '') => (await get(`/api/customers${query}`)).body;
  const deccan = async () => (await get('/api/customers/DECCAN')).body;
  const change = (policy, { name = 'neha', code = 'DECCAN' } = {}) =>
    api.signedIn(name).patch(`/api/customers/${code}/policy`).send(policy);
  /** What can be invoiced in all, and what of SO-5001 can be or is held. */
  const figures = async () => {
    const [dashboard, order] = await Promise.all([get('/api/dashboard'), get('/api/orders/SO-5001')]);
    const { billablePaise, heldPaise } = order.body.totals;
    return { dashboardPaise: dashboard.body.billablePaise, billablePaise, heldPaise };
  };
  const auditEvents = () => api.connection.model('AuditEvent').find().select('-_id -__v').lean();

  describe('GET /', () => {
    it('lists every customer by name', async () => {
      const body = await list();

      expect(body).toMatchObject({ page: 1, pageSize: 20, total: 8 });
      expect(body.items.map(({ name }) => name)).toEqual([
        'Bhima Water Testing Authority',
        'City Central Library',
        'Deccan Institute of Science',
        'Indrayani Public School Board',
        'Konkan Agricultural University',
        'Pune Municipal Labs',
        'Sahyadri General Hospital',
        'Western Ghats Research Centre',
      ]);
      expect(body.items[2]).toEqual(DECCAN);
    });

    it('answers a page at a time', async () => {
      const body = await list('?page=2&pageSize=3');

      expect(body).toMatchObject({ page: 2, pageSize: 3, total: 8 });
      expect(body.items.map(({ code }) => code)).toEqual(['INDRAYANI', 'KONKAN', 'PUNEML']);
    });
  });

  describe('GET /:code', () => {
    it('answers one customer', async () => {
      const res = await get('/api/customers/DECCAN');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(DECCAN);
    });

    it('answers null for a contact that is not on file', async () => {
      expect((await get('/api/customers/CCLIB')).body.billingContact).toBeNull();
    });

    it('answers 404 for a customer that does not exist', async () => {
      const res = await get('/api/customers/NOBODY');

      expect(res.status).toBe(404);
      expect(res.body.error).toMatchObject({ code: 'NOT_FOUND', message: 'No customer with this code.' });
    });
  });

  describe('PATCH /:code/policy', () => {
    it('answers the customer with its new policy, and keeps it', async () => {
      const policy = { allowPartialInvoices: true, paymentTermsDays: 60 };

      const res = await change(policy);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ ...DECCAN, policy });
      expect(await deccan()).toEqual(res.body);
    });

    it('makes the held order billable at once, and holds it again when set back', async () => {
      const held = { dashboardPaise: 174_180_600, billablePaise: 0, heldPaise: 114_000_000 };
      expect(await figures()).toEqual(held);

      await change(PARTIAL_ALLOWED);
      // ₹17,41,806.00 + ₹11,40,000.00 = ₹28,81,806.00
      expect(await figures()).toEqual({ dashboardPaise: 288_180_600, billablePaise: 114_000_000, heldPaise: 0 });

      await change(DECCAN.policy);
      expect(await figures()).toEqual(held);
    });

    it('puts who changed it, and from what to what, in the audit log', async () => {
      await change(PARTIAL_ALLOWED);

      const events = await auditEvents();
      expect(events).toEqual([
        {
          actorId: expect.anything(),
          action: 'customer.policy_changed',
          entity: 'customer',
          entityId: 'DECCAN',
          before: DECCAN.policy,
          after: PARTIAL_ALLOWED,
          at: expect.any(Date),
        },
      ]);
      expect(events[0].actorId.toString()).toBe(api.user('neha').id);
    });

    it('writes no event when nothing changed', async () => {
      const res = await change(DECCAN.policy);

      expect(res.status).toBe(200);
      expect(res.body).toEqual(DECCAN);
      expect(await auditEvents()).toEqual([]);
    });

    it('writes one event when the same change is sent twice at the same moment', async () => {
      const answers = await Promise.all([change(PARTIAL_ALLOWED), change(PARTIAL_ALLOWED)]);

      expect(answers.map((res) => res.status)).toEqual([200, 200]);
      expect(await auditEvents()).toHaveLength(1);
    });

    it('changes nothing but the policy', async () => {
      const res = await change({ ...PARTIAL_ALLOWED, name: 'Somebody else', billingNotes: '' });

      expect(res.body).toEqual({ ...DECCAN, policy: PARTIAL_ALLOWED });
      expect(await deccan()).toEqual(res.body);
    });

    it.each([0, 365])('takes payment terms of %i days', async (paymentTermsDays) => {
      const res = await change({ allowPartialInvoices: false, paymentTermsDays });

      expect(res.status).toBe(200);
      expect(res.body.policy.paymentTermsDays).toBe(paymentTermsDays);
    });

    it.each([
      ['no answer on partial invoices', { allowPartialInvoices: undefined }, 'allowPartialInvoices'],
      ['a word for yes', { allowPartialInvoices: 'yes' }, 'allowPartialInvoices'],
      ['no payment terms', { paymentTermsDays: undefined }, 'paymentTermsDays'],
      ['-1 days', { paymentTermsDays: -1 }, 'paymentTermsDays'],
      ['12.5 days', { paymentTermsDays: 12.5 }, 'paymentTermsDays'],
      ['366 days', { paymentTermsDays: 366 }, 'paymentTermsDays'],
    ])('refuses %s', async (_what, wrong, field) => {
      const res = await change({ ...PARTIAL_ALLOWED, ...wrong });

      expect(res.status).toBe(422);
      expect(res.body.error).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ path: `body.${field}`, message: expect.any(String) }],
      });
      expect(await deccan()).toEqual(DECCAN);
      expect(await auditEvents()).toEqual([]);
    });

    it('says in words which payment terms it takes', async () => {
      const res = await change({ ...PARTIAL_ALLOWED, paymentTermsDays: 366 });

      expect(res.body.error.details[0].message).toBe('Give a whole number of days from 0 to 365.');
    });

    it('answers 404 for a customer that does not exist', async () => {
      const res = await change(PARTIAL_ALLOWED, { code: 'NOBODY' });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
      expect(await auditEvents()).toEqual([]);
    });
  });

  describe('who may', () => {
    it.each(['vikram', 'neha'])('%s reads and changes', async (name) => {
      expect((await get('/api/customers', name)).status).toBe(200);
      expect((await get('/api/customers/DECCAN', name)).status).toBe(200);
      expect((await change(PARTIAL_ALLOWED, { name })).status).toBe(200);
    });

    it.each([
      ['farhan', 'purchasing'],
      ['rohan', 'a sales rep'],
    ])('%s (%s) does neither', async (name) => {
      expect((await get('/api/customers', name)).status).toBe(403);
      expect((await get('/api/customers/DECCAN', name)).status).toBe(403);
      expect((await change(PARTIAL_ALLOWED, { name })).status).toBe(403);
      expect(await deccan()).toEqual(DECCAN);
    });
  });
});
