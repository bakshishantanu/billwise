import path from 'node:path';
import { createApp, wireUseCases } from './app.js';
import { loadConfig } from './shared/config.js';
import { connectDb, isDbUp, prepareCollections } from './shared/db/connection.js';
import { createLogger } from './shared/logger.js';

const config = loadConfig(process.env);
const logger = createLogger(config.logLevel);

const connection = await connectDb(config.mongoUri);
logger.info('Connected to MongoDB');

const useCases = wireUseCases({ connection, logger, jwtSecret: config.jwtSecret });
await prepareCollections(connection);
const stuckImports = await useCases.imports.failStuckImports();
if (stuckImports > 0) {
  logger.warn({ stuckImports }, 'Failed the imports cut off by the last shutdown');
}

const app = createApp({
  config,
  logger,
  isDbUp: () => isDbUp(connection),
  useCases,
  clientDist:
    config.nodeEnv === 'production' ? path.resolve(import.meta.dirname, '../../client/dist') : undefined,
});

const server = app.listen(config.port, () => {
  logger.info({ port: config.port }, 'Billwise API listening');
});

/** @param {string} signal */
async function shutdown(signal) {
  logger.info({ signal }, 'Shutting down');
  // Stop taking new connections and wait for in-flight requests to finish.
  await new Promise((resolve) => {
    server.close(resolve);
  });
  // Uploads already accepted live only in memory: finish them before leaving.
  await useCases.imports.waitForImports();
  await connection.close();
  process.exit(0);
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    shutdown(signal).catch((/** @type {unknown} */ error) => {
      logger.error({ err: error }, 'Shutdown failed');
      process.exit(1);
    });
  });
}
