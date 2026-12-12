// Starts the real API (src/server.js) on an in-memory MongoDB replica set that
// holds the seed data, so Playwright and frontend work need no Docker or local
// MongoDB. Used by e2e/playwright.config.js.
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { loadSeed } from '../seed/loadSeed.js';
import { wireUseCases } from '../src/app.js';
import { loadConfig } from '../src/shared/config.js';
import { connectDb, prepareCollections } from '../src/shared/db/connection.js';
import { createLogger } from '../src/shared/logger.js';

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });

process.env.MONGO_URI = replSet.getUri('billwise-e2e');
process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '4100';
process.env.JWT_SECRET ??= 'e2e-only-secret-not-for-real-use-000000';
process.env.CORS_ORIGINS ??= 'http://localhost:4173';

await seedDatabase();
await import('../src/server.js');

async function seedDatabase() {
  const { mongoUri, jwtSecret, logLevel } = loadConfig(process.env);
  const connection = await connectDb(mongoUri);
  const useCases = wireUseCases({ connection, logger: createLogger(logLevel), jwtSecret });
  await prepareCollections(connection);
  await loadSeed({ connection, useCases });
  await connection.close();
}
