import { createApp, wireUseCases } from '../../src/app.js';
import { fixedClock } from '../../src/shared/clock.js';
import { connectDb, prepareCollections } from '../../src/shared/db/connection.js';
import { memoryDbUri, silentLogger, testConfig } from './testEnv.js';

export const NOW = '2026-12-12T09:00:00.000Z';

/**
 * The real app on a database of its own.
 * @param {string} dbName
 * @param {{ clock?: import('../../src/shared/clock.js').Clock }} [options]
 */
export async function startTestApp(dbName, { clock = fixedClock(NOW) } = {}) {
  const connection = await connectDb(memoryDbUri(dbName));
  const logger = silentLogger();
  const config = testConfig();
  const useCases = wireUseCases({ connection, logger, jwtSecret: config.jwtSecret, clock });
  await prepareCollections(connection);
  /** A second app on the same database, with rate limits of its own. */
  const newApp = () => createApp({ config, logger, isDbUp: async () => true, useCases });

  return {
    app: newApp(),
    newApp,
    connection,
    useCases,
    clearDatabase: async () => {
      await Promise.all(Object.values(connection.models).map((model) => model.deleteMany({})));
    },
  };
}
