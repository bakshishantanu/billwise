import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp, wireUseCases } from '../../src/app.js';
import { connectDb, isDbUp } from '../../src/shared/db/connection.js';
import { memoryDbUri, silentLogger, testConfig } from '../support/testEnv.js';

/** @param {import('mongoose').Connection} connection */
function appOn(connection) {
  const logger = silentLogger();
  const config = testConfig();
  return createApp({
    config,
    logger,
    isDbUp: () => isDbUp(connection),
    useCases: wireUseCases({ connection, logger, jwtSecret: config.jwtSecret }),
  });
}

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
    const res = await request(appOn(connection)).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'up' });
  });

  it('returns 503 with db down when the database is unreachable', async () => {
    const closed = await connectDb(memoryDbUri('health-closed'));
    await closed.close();

    const res = await request(appOn(closed)).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'degraded', db: 'down' });
  });
});
