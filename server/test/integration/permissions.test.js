import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from '../support/testApp.js';

/** Every route that needs a signed-in user. */
const PROTECTED = [
  ['GET', '/api/auth/me'],
  ['POST', '/api/imports'],
  ['GET', '/api/imports'],
  ['GET', '/api/imports/507f1f77bcf86cd799439011'],
  ['GET', '/api/dashboard'],
  ['GET', '/api/orders'],
  ['GET', '/api/orders/SO-5001'],
  ['GET', '/api/orders/SO-5001/invoice-preview'],
  ['POST', '/api/invoices'],
  ['GET', '/api/invoices'],
  ['GET', '/api/spreadsheet-check'],
  ['GET', '/api/invoices/INV-1001'],
  ['GET', '/api/substitutions'],
  ['POST', '/api/substitutions'],
  ['POST', '/api/substitutions/507f1f77bcf86cd799439011/revoke'],
  ['GET', '/api/customers'],
  ['GET', '/api/customers/DECCAN'],
  ['PATCH', '/api/customers/DECCAN/policy'],
  ['GET', '/api/audit'],
  ['GET', '/api/exceptions'],
  ['POST', '/api/exceptions/duplicate/507f1f77bcf86cd799439011/handle'],
];

describe('who can reach what', () => {
  /** @type {Awaited<ReturnType<typeof startTestApp>>} */
  let api;

  beforeAll(async () => {
    api = await startTestApp('permissions');
  });
  afterAll(() => api.connection.close());

  it.each(PROTECTED)('%s %s answers 401 without a token', async (method, path) => {
    const res = await request(api.app)[method.toLowerCase()](path);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it.each([
    ['owner', 200],
    ['billing', 200],
    ['purchasing', 200],
    ['sales_rep', 403],
  ])('/api/imports answers a signed-in %s with %i', async (role, status) => {
    const res = await api.as(role).get('/api/imports');

    expect(res.status).toBe(status);
  });

  it('says what is wrong in the error format when the role may not', async () => {
    const res = await api.as('sales_rep').post('/api/imports');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: { code: 'FORBIDDEN', message: "Your role doesn't allow this.", details: [] },
    });
  });

  it('refuses the 31st upload within a minute, but never the polling of imports', async () => {
    const app = api.newApp();
    const billing = request.agent(app).set('Authorization', api.authorization('billing'));
    for (let i = 1; i <= 30; i += 1) {
      await billing.get('/api/imports');
      expect((await billing.post('/api/imports')).status).toBe(422);
    }

    const upload = await billing.post('/api/imports');
    const poll = await billing.get('/api/imports');

    expect(upload.status).toBe(429);
    expect(upload.body.error.code).toBe('RATE_LIMITED');
    expect(poll.status).toBe(200);
  });
});
