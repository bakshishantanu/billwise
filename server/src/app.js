import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createErrorHandler, notFoundHandler } from './shared/http/errorHandler.js';
import { healthRouter } from './shared/http/health.js';

/**
 * @typedef {object} AppDeps
 * @property {import('./shared/config.js').Config} config
 * @property {import('./shared/logger.js').Logger} logger
 * @property {() => Promise<boolean>} isDbUp
 * @property {string} [clientDist] Folder of the built client to serve; omit when Vite serves it (dev, tests).
 */

/**
 * The composition root: the only place that wires adapters to use cases and
 * mounts each module's routes.
 * @param {AppDeps} deps
 * @returns {import('express').Express}
 */
export function createApp({ config, logger, isDbUp, clientDist }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', healthRouter(isDbUp));
  // Unknown API paths get a JSON 404 rather than falling through to the client app.
  app.use('/api', notFoundHandler);

  if (clientDist) {
    app.use(express.static(clientDist));
    // Client-side routes (e.g. /login) all load the single-page app.
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));
  return app;
}
