import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { connectDb, isDbUp } from '../../src/shared/db/connection.js';
import { memoryDbUri, silentLogger, testConfig } from '../support/testEnv.js';

describe('GET /api/health', () => {
  /** @type {import('mongoose').Connection} */
  let connection;

  beforeAll(async () => {
    connection = await connectDb(memoryDbUri('health'));
  });

  afterAll(async () => {
    await connection.close();
  });

  it('returns 200 with db up when the database answers', async () => {
    const app = createApp({ config: testConfig(), logger: silentLogger(), isDbUp: () => isDbUp(connection) });

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'up' });
  });

  it('returns 503 with db down when the database is unreachable', async () => {
    const closed = await connectDb(memoryDbUri('health-closed'));
    await closed.close();
    const app = createApp({ config: testConfig(), logger: silentLogger(), isDbUp: () => isDbUp(closed) });

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'degraded', db: 'down' });
  });
});
