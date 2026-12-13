import request from 'supertest';
import { createApp, wireUseCases } from '../../src/app.js';
import { createJwtTokens } from '../../src/modules/auth/adapters/jwtTokens.js';
import { fixedClock } from '../../src/shared/clock.js';
import { connectDb, prepareCollections } from '../../src/shared/db/connection.js';
import { memoryDbUri, silentLogger, testConfig } from './testEnv.js';

export const NOW = '2026-12-12T09:00:00.000Z';

/** @typedef {keyof typeof USER_IDS} Role */

/** A made-up user id per role, for tests that only need somebody signed in. */
export const USER_IDS = {
  owner: '65f000000000000000000001',
  billing: '65f000000000000000000002',
  purchasing: '65f000000000000000000003',
  sales_rep: '65f000000000000000000004',
};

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
  /** @param {Record<string, string>} [env] settings that differ from the test ones */
  const newApp = (env) => createApp({ config: testConfig(env), logger, isDbUp: async () => true, useCases });
  const app = newApp();

  const tokens = createJwtTokens({ secret: config.jwtSecret, clock });
  /**
   * The `Authorization` header of a signed-in user, without a login request.
   * @param {Role} role
   * @param {string} [id]
   */
  const authorization = (role, id = USER_IDS[role]) => `Bearer ${tokens.issue({ id, role })}`;

  return {
    app,
    /** Another app on the same database, with rate limits of its own. */
    newApp,
    connection,
    useCases,
    authorization,
    /**
     * Requests from a signed-in user, e.g. `api.as('billing').get('/api/imports')`.
     * @param {Role} role
     * @param {string} [id]
     */
    as: (role, id) => request.agent(app).set('Authorization', authorization(role, id)),
    clearDatabase: async () => {
      await Promise.all(Object.values(connection.models).map((model) => model.deleteMany({})));
    },
  };
}
