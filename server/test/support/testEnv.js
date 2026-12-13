import { inject } from 'vitest';
import { loadConfig } from '../../src/shared/config.js';
import { createLogger } from '../../src/shared/logger.js';

/**
 * A complete, valid environment for tests. Override single keys per test.
 * @param {Record<string, string | undefined>} [overrides]
 * @returns {Record<string, string | undefined>}
 */
export function testEnv(overrides = {}) {
  return {
    NODE_ENV: 'test',
    PORT: '0',
    MONGO_URI: 'mongodb://127.0.0.1:27017/billwise-test',
    JWT_SECRET: 'test-secret-that-is-at-least-32-characters',
    CORS_ORIGINS: 'http://localhost:5173',
    LOG_LEVEL: 'silent',
    ...overrides,
  };
}

/**
 * @param {Record<string, string | undefined>} [overrides]
 * @returns {import('../../src/shared/config.js').Config}
 */
export const testConfig = (overrides) => loadConfig(testEnv(overrides));

export const silentLogger = () => createLogger('silent');

/**
 * URI of the shared memory replica set, pointed at a database of its own.
 * @param {string} dbName
 */
export function memoryDbUri(dbName) {
  const url = new URL(inject('mongoUri'));
  url.pathname = `/${dbName}`;
  return url.toString();
}
