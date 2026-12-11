import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../../src/shared/config.js';
import { testEnv } from '../../support/testEnv.js';

describe('loadConfig', () => {
  it('parses a complete environment into typed config', () => {
    const config = loadConfig(testEnv({ PORT: '4000', CORS_ORIGINS: 'http://a.test, http://b.test' }));

    expect(config.port).toBe(4000);
    expect(config.corsOrigins).toEqual(['http://a.test', 'http://b.test']);
    expect(config.nodeEnv).toBe('test');
  });

  it('rejects a missing MONGO_URI with a message naming the variable', () => {
    expect(() => loadConfig(testEnv({ MONGO_URI: undefined }))).toThrow(/MONGO_URI/);
  });

  it('rejects a JWT_SECRET shorter than 32 characters', () => {
    expect(() => loadConfig(testEnv({ JWT_SECRET: 'short' }))).toThrow(/JWT_SECRET/);
  });
});
