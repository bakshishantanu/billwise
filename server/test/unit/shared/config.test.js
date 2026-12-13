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

  it('trusts no proxy unless told how many there are', () => {
    expect(loadConfig(testEnv()).trustProxyHops).toBe(0);
    expect(loadConfig(testEnv({ TRUST_PROXY_HOPS: '3' })).trustProxyHops).toBe(3);
  });

  it('rejects a TRUST_PROXY_HOPS that is not a number', () => {
    expect(() => loadConfig(testEnv({ TRUST_PROXY_HOPS: 'true' }))).toThrow(/TRUST_PROXY_HOPS/);
  });

  it('rejects a missing MONGO_URI with a message naming the variable', () => {
    expect(() => loadConfig(testEnv({ MONGO_URI: undefined }))).toThrow(/MONGO_URI/);
  });

  it('rejects a JWT_SECRET shorter than 32 characters', () => {
    expect(() => loadConfig(testEnv({ JWT_SECRET: 'short' }))).toThrow(/JWT_SECRET/);
  });
});
