import { rateLimit } from 'express-rate-limit';
import { AppError } from '../errors.js';

/**
 * Allows `limit` requests per minute per IP address, then answers 429. The
 * counts live in memory, in the middleware this returns.
 * @param {number} limit
 * @returns {import('express').RequestHandler}
 */
export function limitPerMinute(limit) {
  return rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError('RATE_LIMITED', 'Too many requests. Please wait a minute and try again.', { status: 429 }));
    },
  });
}
