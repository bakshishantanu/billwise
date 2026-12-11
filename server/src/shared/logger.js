import pino from 'pino';

/** @typedef {import('pino').Logger} Logger */

/**
 * @param {import('./config.js').Config['logLevel']} level
 * @returns {Logger}
 */
export function createLogger(level) {
  return pino({ level });
}
