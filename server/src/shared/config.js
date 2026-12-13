import { z } from 'zod';

/**
 * @typedef {object} Config
 * @property {'development' | 'test' | 'production'} nodeEnv
 * @property {number} port
 * @property {string} mongoUri
 * @property {string} jwtSecret
 * @property {Array<string>} corsOrigins Browser origins allowed to call the API.
 * @property {number} trustProxyHops How many proxies of the host stand between a visitor and this server.
 * @property {'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent'} logLevel
 */

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65_535).default(4000),
  MONGO_URI: z
    .string({ error: 'is required' })
    .regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://'),
  JWT_SECRET: z.string({ error: 'is required' }).min(32, 'must be at least 32 characters'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

/**
 * Reads and checks the environment once at start-up. Throws one error listing
 * every bad variable, so a misconfigured server never starts.
 * @param {Record<string, string | undefined>} env
 * @returns {Config}
 */
export function loadConfig(env) {
  const result = EnvSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`);
  }
  const vars = result.data;
  return {
    nodeEnv: vars.NODE_ENV,
    port: vars.PORT,
    mongoUri: vars.MONGO_URI,
    jwtSecret: vars.JWT_SECRET,
    corsOrigins: vars.CORS_ORIGINS,
    trustProxyHops: vars.TRUST_PROXY_HOPS,
    logLevel: vars.LOG_LEVEL,
  };
}
