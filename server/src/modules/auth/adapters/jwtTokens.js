import jwt from 'jsonwebtoken';

const { JsonWebTokenError } = jwt;
const ALGORITHM = 'HS256';
const LIFETIME = '8h';

/**
 * Signed access tokens (ADR-0005). Both the issue and the expiry time come
 * from the injected clock.
 * @param {{ secret: string, clock: import('../../../shared/clock.js').Clock }} deps
 * @returns {import('../application/ports.js').Tokens}
 */
export function createJwtTokens({ secret, clock }) {
  const nowInSeconds = () => Math.floor(clock.now().getTime() / 1000);
  return {
    issue: ({ id, role }) =>
      jwt.sign({ role, iat: nowInSeconds() }, secret, { algorithm: ALGORITHM, subject: id, expiresIn: LIFETIME }),
    read(token) {
      try {
        const claims = jwt.verify(token, secret, { algorithms: [ALGORITHM], clockTimestamp: nowInSeconds() });
        return { id: claims.sub, role: claims.role };
      } catch (error) {
        // Expired tokens throw a subclass of this.
        if (error instanceof JsonWebTokenError) {
          return null;
        }
        throw error;
      }
    },
  };
}
