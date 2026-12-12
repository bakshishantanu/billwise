import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp, wireUseCases } from '../../src/app.js';
import { createErrorHandler } from '../../src/shared/http/errorHandler.js';
import { validate } from '../../src/shared/http/validate.js';
import { silentLogger, testConfig } from '../support/testEnv.js';

/**
 * A throwaway app made of the shared HTTP pieces, so the error format can be
 * checked without any business route existing yet.
 * @param {(app: import('express').Express) => void} addRoutes
 */
function appWith(addRoutes) {
  const app = express();
  app.use(express.json());
  addRoutes(app);
  app.use(createErrorHandler(silentLogger()));
  return app;
}

/** The real app, never connected to a database: these requests stop before one is needed. */
function offlineApp() {
  const connection = mongoose.createConnection();
  connection.set('autoIndex', false);
  connection.set('autoCreate', false);
  const logger = silentLogger();
  const config = testConfig();
  return createApp({
    config,
    logger,
    isDbUp: async () => true,
    useCases: wireUseCases({ connection, logger, jwtSecret: config.jwtSecret }),
  });
}

describe('error format', () => {
  it('answers an unknown API route with 404 in the error format', async () => {
    const res = await request(offlineApp()).get('/api/no-such-route');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'No route for GET /api/no-such-route', details: [] },
    });
  });

  it('answers a body that fails validation with 422 VALIDATION_FAILED and the failing fields', async () => {
    const schema = z.object({ email: z.email(), quantity: z.number().int().positive() });
    const app = appWith((a) => {
      a.post('/things', validate({ body: schema }), (_req, res) => {
        res.json({ ok: true });
      });
    });

    const res = await request(app).post('/things').send({ email: 'not-an-email', quantity: 0 });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
    expect(res.body.error.message).toBe('The request is not valid.');
    expect(res.body.error.details.map((/** @type {{ path: string }} */ d) => d.path)).toEqual([
      'body.email',
      'body.quantity',
    ]);
  });

  it('passes parsed values on to the handler when validation succeeds', async () => {
    const app = appWith((a) => {
      a.get('/items', validate({ query: z.object({ page: z.coerce.number().int().min(1) }) }), (req, res) => {
        res.json({ page: req.valid.query.page });
      });
    });

    const res = await request(app).get('/items?page=3');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ page: 3 });
  });

  it('hides an unexpected error behind a generic 500', async () => {
    const app = appWith((a) => {
      a.get('/boom', () => {
        throw new Error('database password is hunter2');
      });
    });

    const res = await request(app).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.', details: [] },
    });
  });

  it('answers malformed JSON with 400 MALFORMED_JSON', async () => {
    const res = await request(offlineApp()).post('/api/health').set('Content-Type', 'application/json').send('{"a":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MALFORMED_JSON');
  });
});
