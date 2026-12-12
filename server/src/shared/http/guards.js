import { unauthenticated } from '../errors.js';

/**
 * The middlewares that decide who gets past. This file knows nothing about
 * tokens or roles: `app.js` passes in both checks.
 * @template {{ id: string, role: string }} I
 * @param {{ readToken: (token: string) => I | null }} checks
 */
export function createGuards({ readToken }) {
  return {
    /** @type {import('express').RequestHandler} */
    requireSignIn: (req, _res, next) => {
      const [, token] = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '') ?? [];
      const user = token ? readToken(token) : null;
      if (!user) {
        throw unauthenticated();
      }
      req.user = user;
      next();
    },
  };
}
