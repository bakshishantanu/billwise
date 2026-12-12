/**
 * An error the client is meant to see: a stable machine-readable `code`, an
 * HTTP `status`, a human message and optional `details` (e.g. failing fields).
 */
export class AppError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {{ status?: number, details?: Array<unknown> }} [options]
   */
  constructor(code, message, { status = 400, details = [] } = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/** The caller isn't signed in, or their sign-in is no longer good. */
export const unauthenticated = () => new AppError('UNAUTHENTICATED', 'Please sign in.', { status: 401 });
