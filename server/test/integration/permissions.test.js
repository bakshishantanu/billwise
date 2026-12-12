import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from '../support/testApp.js';

/** Every route that needs a signed-in user. */
const PROTECTED = [
  ['GET', '/api/auth/me'],
  ['POST', '/api/imports'],
  ['GET', '/api/imports'],
  ['GET', '/api/imports/507f1f77bcf86cd799439011'],
];

describe('who can reach what', () => {
  /** @type {Awaited<ReturnType<typeof startTestApp>>} */
  let api;

  beforeAll(async () => {
    api = await startTestApp('permissions');
  });
  afterAll(() => api.connection.close());

  it.each(PROTECTED)('%s %s answers 401 without a token', async (method, path) => {
    const res = await request(api.app)[method === 'GET' ? 'get' : 'post'](path);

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
  // +permissions
});
