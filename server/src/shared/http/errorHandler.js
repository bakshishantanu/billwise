import { AppError } from '../errors.js';

/**
 * @typedef {object} ErrorBody
 * @property {{ code: string, message: string, details: Array<unknown> }} error
 */

/**
 * Express's own body-parser errors carry a `type`; map the ones a client can
 * cause to the shared error format.
 * @type {Record<string, { status: number, code: string, message: string }>}
 */
const BODY_PARSER_ERRORS = {
  'entity.parse.failed': { status: 400, code: 'MALFORMED_JSON', message: 'The request body is not valid JSON.' },
  'entity.too.large': { status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'The request body is too large.' },
};

/**
 * @param {number} status
 * @param {string} code
 * @param {string} message
 * @param {Array<unknown>} [details]
 * @returns {ErrorBody}
 */
const errorBody = (status, code, message, details = []) => ({ error: { code, message, details } });

/**
 * @param {unknown} error
 * @returns {{ status: number, code: string, message: string } | undefined}
 */
function bodyParserError(error) {
  if (typeof error !== 'object' || error === null || !('type' in error) || typeof error.type !== 'string') {
    return undefined;
  }
  return Object.hasOwn(BODY_PARSER_ERRORS, error.type) ? BODY_PARSER_ERRORS[error.type] : undefined;
}

/**
 * The one place errors become HTTP responses. Known errors keep their code;
 * anything else is logged and becomes a generic 500 so internals never leak.
 * @param {import('../logger.js').Logger} logger
 * @returns {import('express').ErrorRequestHandler}
 */
export function createErrorHandler(logger) {
  return (error, req, res, _next) => {
    if (error instanceof AppError) {
      res.status(error.status).json(errorBody(error.status, error.code, error.message, error.details));
      return;
    }
    const parserError = bodyParserError(error);
    if (parserError) {
      res.status(parserError.status).json(errorBody(parserError.status, parserError.code, parserError.message));
      return;
    }
    logger.error({ err: error, method: req.method, path: req.path }, 'Unhandled error');
    res.status(500).json(errorBody(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.'));
  };
}

/** @type {import('express').RequestHandler} */
export const notFoundHandler = (req, _res, next) => {
  next(new AppError('NOT_FOUND', `No route for ${req.method} ${req.originalUrl}`, { status: 404 }));
};
