import { AppError } from '../errors.js';

/**
 * Express's body parser tags its errors with a `type`. The ones a client can
 * cause become AppErrors like any other.
 * @type {Record<string, () => AppError>}
 */
const BODY_PARSER_ERRORS = {
  'entity.parse.failed': () => new AppError('MALFORMED_JSON', 'The request body is not valid JSON.', { status: 400 }),
  'entity.too.large': () => new AppError('PAYLOAD_TOO_LARGE', 'The request body is too large.', { status: 413 }),
};

/**
 * @param {unknown} error
 * @returns {AppError | undefined} The error as the client should see it, or undefined if it is unexpected.
 */
function toAppError(error) {
  if (error instanceof AppError) {
    return error;
  }
  const type = typeof error === 'object' && error !== null && 'type' in error ? error.type : undefined;
  return typeof type === 'string' && Object.hasOwn(BODY_PARSER_ERRORS, type) ? BODY_PARSER_ERRORS[type]() : undefined;
}

/**
 * The one place errors become HTTP responses, always as
 * `{ error: { code, message, details } }`. Unexpected errors are logged and
 * become a generic 500 so internals never leak.
 * @param {import('../logger.js').Logger} logger
 * @returns {import('express').ErrorRequestHandler}
 */
export function createErrorHandler(logger) {
  return (error, req, res, _next) => {
    let appError = toAppError(error);
    if (!appError) {
      logger.error({ err: error, method: req.method, path: req.path }, 'Unhandled error');
      appError = new AppError('INTERNAL_ERROR', 'Something went wrong. Please try again.', { status: 500 });
    }
    const { code, message, details, status } = appError;
    res.status(status).json({ error: { code, message, details } });
  };
}

/** @type {import('express').RequestHandler} */
export const notFoundHandler = (req, _res, next) => {
  next(new AppError('NOT_FOUND', `No route for ${req.method} ${req.originalUrl}`, { status: 404 }));
};
