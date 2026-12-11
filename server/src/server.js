import path from 'node:path';
import { createApp } from './app.js';
import { loadConfig } from './shared/config.js';
import { connectDb, isDbUp } from './shared/db/connection.js';
import { createLogger } from './shared/logger.js';

const config = loadConfig(process.env);
const logger = createLogger(config.logLevel);

const connection = await connectDb(config.mongoUri);
logger.info('Connected to MongoDB');

const app = createApp({
  config,
  logger,
  isDbUp: () => isDbUp(connection),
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
