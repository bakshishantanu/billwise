import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { dataFile } from '../support/importHarness.js';
import { invoicingOn } from '../support/invoicing.js';
import { startSeededApp } from '../support/seededApp.js';

const AN_HOUR_LATER = '2026-12-12T10:00:00.000Z';
const NOTE = 'Asked Vega to collect it.';

/** The approval of another UPS on SO-5011, as the log keeps it. @param {boolean} active */
const ups = (active) =>
  expect.objectContaining({ soNumber: 'SO-5011', soLine: 1, orderedPart: 'UPS-1K', substitutePart: 'UPS-1K5', active });

describe('GET /api/audit', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;

  beforeAll(async () => {
    api = await startSeededApp('audit');
  });
  afterAll(() => api.connection.close());

  const events = () => api.connection.model('AuditEvent');
  const read = (query = '', name = 'neha') => api.signedIn(name).get(`/api/audit${query}`);
  const ids = async (query) => (await read(query)).body.items.map(({ entityId }) => entityId);

  it('is empty after the demo data is loaded: nobody made that', async () => {
    const res = await read();

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('tells who made each kind of change, and what it was, newest first', async () => {
    const farhan = api.signedIn('farhan');
    const approval = await farhan.post('/api/substitutions').send({
      soNumber: 'SO-5011',
      soLine: 1,
      substitutePart: 'UPS-1K5',
      approvedBy: 'Leena Joshi',
      approvedOn: '2026-12-11',
      sourceNote: '',
    });
    await farhan.post(`/api/substitutions/${approval.body.id}/revoke`);
    await farhan.post('/api/exceptions/cancelled-but-shipped/SO-5004%3A2/handle').send({ note: NOTE });
    await api
      .signedIn('vikram')
      .patch('/api/customers/DECCAN/policy')
      .send({ allowPartialInvoices: false, paymentTermsDays: 30 });
    await api.signedIn('neha').post('/api/imports').attach('files', dataFile('demo/vega_2026-12-11.csv'));
    await api.useCases.imports.waitForImports();
    await invoicingOn(api).create('SO-5001', [
      [1, 40],
      [2, 6],
    ]);

    const { body } = await read();

    const actor = (name) => ({ id: api.user(name).id, name: expect.stringMatching(new RegExp(`^${name} `, 'i')) });
    const event = (name, action, entity, entityId, before, after) => ({
      id: expect.stringMatching(/^[0-9a-f]{24}$/),
      at: '2026-12-12T09:00:00.000Z',
      actor: actor(name),
      action,
      entity,
      entityId,
      before,
      after,
    });
    expect(body.items).toEqual([
      event('neha', 'invoice.created', 'invoice', 'INV-1003', null, {
        soNumber: 'SO-5001',
        lines: expect.any(Array),
        totalPaise: 117_720_000,
      }),
      event('neha', 'import.completed', 'import', 'vega_2026-12-11.csv', null, {
        supplier: 'VEGA',
        fileDate: '2026-12-11',
        rowsRead: 1,
        counted: 1,
        duplicatesIgnored: 0,
      }),
      event(
        'vikram',
        'customer.policy_changed',
        'customer',
        'DECCAN',
        { allowPartialInvoices: false, paymentTermsDays: 45 },
        { allowPartialInvoices: false, paymentTermsDays: 30 },
      ),
      event('farhan', 'exception.handled', 'exception', 'cancelled-but-shipped:SO-5004:2', null, {
        kind: 'cancelled-but-shipped',
        refId: 'SO-5004:2',
        note: NOTE,
      }),
      event('farhan', 'substitution.revoked', 'substitution', approval.body.id, ups(true), ups(false)),
      event('farhan', 'substitution.recorded', 'substitution', approval.body.id, null, ups(true)),
    ]);
    expect(body.total).toBe(6);
  });

  describe('with a longer log', () => {
    /** Three changes at one moment, and one later. */
    beforeEach(async () => {
      await events().deleteMany({});
      const base = { actorId: api.user('neha').id, entity: 'customer', before: {}, after: {} };
      const changed = (entityId, at) => ({ ...base, action: 'customer.policy_changed', entityId, at: new Date(at) });
      await events().insertMany([
        changed('LATER', AN_HOUR_LATER),
        changed('FIRST', '2026-12-12T09:00:00.000Z'),
        { ...changed('SECOND', '2026-12-12T09:00:00.000Z'), action: 'import.completed' },
        changed('THIRD', '2026-12-12T09:00:00.000Z'),
      ]);
    });

    it('puts the latest moment first, and within a moment the last one written', async () => {
      expect(await ids('')).toEqual(['LATER', 'THIRD', 'SECOND', 'FIRST']);
    });

    it('answers a page at a time, in the same order', async () => {
      expect(await ids('?pageSize=2')).toEqual(['LATER', 'THIRD']);
      expect((await read('?pageSize=2&page=2')).body).toMatchObject({
        items: [{ entityId: 'SECOND' }, { entityId: 'FIRST' }],
        page: 2,
        pageSize: 2,
        total: 4,
      });
    });

    it('finds one kind of change, and counts only those', async () => {
      expect(await ids('?action=import.completed')).toEqual(['SECOND']);
      expect((await read('?action=customer.policy_changed&pageSize=1')).body).toMatchObject({ total: 3 });
      expect((await read('?action=invoice.created')).body).toMatchObject({ items: [], total: 0 });
    });

    it.each(['invoice.deleted', ''])('refuses the unknown action "%s"', async (action) => {
      const res = await read(`?action=${action}`);

      expect(res.status).toBe(422);
      expect(res.body.error).toMatchObject({ code: 'VALIDATION_FAILED', details: [{ path: 'query.action' }] });
    });

    it('names a user who no longer exists by their id', async () => {
      const gone = '507f1f77bcf86cd799439011';
      await events().updateMany({}, { actorId: gone });

      expect((await read('?pageSize=1')).body.items[0].actor).toEqual({ id: gone, name: gone });
    });

    it.each(['post', 'put', 'patch', 'delete'])('has no %s', async (method) => {
      const { id } = (await read()).body.items[0];

      expect((await api.signedIn('vikram')[method]('/api/audit')).status).toBe(404);
      expect((await api.signedIn('vikram')[method](`/api/audit/${id}`)).status).toBe(404);
      expect(await events().countDocuments()).toBe(4);
    });
  });

  it.each([
    ['vikram', 200],
    ['neha', 200],
    ['farhan', 403],
    ['rohan', 403],
  ])('answers %s with %i', async (name, status) => {
    expect((await read('', name)).status).toBe(status);
  });
});
