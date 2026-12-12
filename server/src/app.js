import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { loginRoutes, meRoutes } from './modules/auth/adapters/authRoutes.js';
import { passwordMatches } from './modules/auth/adapters/bcryptPasswords.js';
import { createJwtTokens } from './modules/auth/adapters/jwtTokens.js';
import { createMongoUsers } from './modules/auth/adapters/mongoUsers.js';
import { createLogin } from './modules/auth/application/login.js';
import { can } from './modules/auth/domain/permissions.js';
import { createMongoSuppliers } from './modules/catalog/adapters/mongoSuppliers.js';
import { createFindSupplier } from './modules/catalog/application/findSupplier.js';
import { createMongoPurchaseOrders } from './modules/orders/adapters/mongoPurchaseOrders.js';
import { createMongoSalesOrders } from './modules/orders/adapters/mongoSalesOrders.js';
import { createFindPoLines } from './modules/orders/application/findPoLines.js';
import { createReadSalesOrders } from './modules/orders/application/readSalesOrders.js';
import { parseShipmentCsv } from './modules/shipments/adapters/csvShipmentFile.js';
import { importRoutes } from './modules/shipments/adapters/importRoutes.js';
import { createMongoShipmentFiles } from './modules/shipments/adapters/mongoShipmentFiles.js';
import { createMongoShipmentLines } from './modules/shipments/adapters/mongoShipmentLines.js';
import { createImportJobs } from './modules/shipments/application/importJobs.js';
import { createImportShipmentFile } from './modules/shipments/application/importShipmentFile.js';
import { createSerialQueue } from './modules/shipments/application/serialQueue.js';
import { systemClock } from './shared/clock.js';
import { withTransaction } from './shared/db/withTransaction.js';
import { createErrorHandler, notFoundHandler } from './shared/http/errorHandler.js';
import { createGuards } from './shared/http/guards.js';
import { healthRouter } from './shared/http/health.js';
import { limitPerMinute } from './shared/http/rateLimit.js';

/** @typedef {ReturnType<typeof wireUseCases>} UseCases */

/**
 * Connects every module's use cases to their adapters and to each other. The
 * API, the start-up code and scripts all call the same use cases.
 * @param {{
 *   connection: import('mongoose').Connection,
 *   logger: import('./shared/logger.js').Logger,
 *   jwtSecret: string,
 *   clock?: import('./shared/clock.js').Clock
 * }} deps
 */
export function wireUseCases({ connection, logger, jwtSecret, clock = systemClock }) {
  const tokens = createJwtTokens({ secret: jwtSecret, clock });
  const users = createMongoUsers(connection);

  const findSupplier = createFindSupplier({ suppliers: createMongoSuppliers(connection) });
  const findPoLines = createFindPoLines({ purchaseOrders: createMongoPurchaseOrders(connection) });

  const shipmentFiles = createMongoShipmentFiles(connection);
  const importQueue = createSerialQueue({
    onError: (error) => logger.error({ err: error }, 'An import job could not record its result'),
  });

  const { listSalesOrders, getSalesOrder } = createReadSalesOrders({ salesOrders: createMongoSalesOrders(connection) });

  return {
    orders: { listSalesOrders, getSalesOrder },
    auth: {
      login: createLogin({ users, passwordMatches, tokens }),
      getUser: users.findById,
      readToken: tokens.read,
    },
    imports: {
      importShipmentFile: createImportShipmentFile({
        files: shipmentFiles,
        lines: createMongoShipmentLines(connection),
        parseFile: parseShipmentCsv,
        findSupplier,
        findPoLines,
        inTransaction: (work) => withTransaction(connection, work),
        queue: importQueue,
        clock,
        logger,
      }),
      waitForImports: importQueue.idle,
      ...createImportJobs({ files: shipmentFiles }),
    },
  };
}

/**
 * @typedef {object} AppDeps
 * @property {import('./shared/config.js').Config} config
 * @property {import('./shared/logger.js').Logger} logger
 * @property {() => Promise<boolean>} isDbUp
 * @property {UseCases} useCases
 * @property {string} [clientDist] Folder of the built client to serve; omit when Vite serves it (dev, tests).
 */

/**
 * Builds the HTTP app: mounts each module's routes on its use cases.
 * @param {AppDeps} deps
 * @returns {import('express').Express}
 */
export function createApp({ config, logger, isDbUp, useCases, clientDist }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: '100kb' }));

  const { requireSignIn, requirePermission } = createGuards({ readToken: useCases.auth.readToken, can });

  app.use('/api', healthRouter(isDbUp));
  app.use('/api/auth/login', limitPerMinute(10), loginRoutes(useCases.auth));
  app.use('/api/auth/me', requireSignIn, meRoutes(useCases.auth));
  app.post('/api/imports', limitPerMinute(30));
  app.use('/api/imports', requirePermission('shipments:import'), importRoutes(useCases.imports));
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
