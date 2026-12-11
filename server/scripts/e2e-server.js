// Starts the real API (src/server.js) on an in-memory MongoDB replica set, so
// Playwright needs no Docker or local MongoDB. Used by e2e/playwright.config.js.
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });

process.env.MONGO_URI = replSet.getUri('billwise-e2e');
process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '4100';
process.env.JWT_SECRET ??= 'e2e-only-secret-not-for-real-use-000000';
process.env.CORS_ORIGINS ??= 'http://localhost:4173';

await import('../src/server.js');
