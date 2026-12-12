import { AppError, unauthenticated } from '../errors.js';

/**
 * The middlewares that decide who gets past. This file knows nothing about
 * tokens or roles: `app.js` passes in both checks.
 * @template {string} P
 * @param {object} checks
 * @param {(token: string) => { id: string, role: string } | null} checks.readToken null when the token is no good
 * @param {(role: string, permission: P) => boolean} checks.can
 */
export function createGuards({ readToken, can }) {
  /**
   * @param {import('express').Request} req
   * @returns {{ id: string, role: string }}
   */
  function signedInUser(req) {
    const [, token] = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '') ?? [];
    const user = token ? readToken(token) : null;
    if (!user) {
      throw unauthenticated();
    }
    return user;
  }

  return {
    /** @type {import('express').RequestHandler} */
    requireSignIn: (req, _res, next) => {
      req.user = signedInUser(req);
      next();
    },

    /**
     * @param {P} permission
     * @returns {import('express').RequestHandler}
     */
    requirePermission: (permission) => (req, _res, next) => {
      req.user = signedInUser(req);
      if (!can(req.user.role, permission)) {
        throw new AppError('FORBIDDEN', "Your role doesn't allow this.", { status: 403 });
      }
      next();
    },
  };
}
