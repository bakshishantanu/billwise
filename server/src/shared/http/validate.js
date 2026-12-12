import { AppError } from '../errors.js';

/**
 * @typedef {object} RequestSchemas
 * @property {import('zod').ZodType} [body]
 * @property {import('zod').ZodType} [query]
 * @property {import('zod').ZodType} [params]
 * @property {import('zod').ZodType} [headers] names in lower case, as Node gives them
 */

/** @type {Array<keyof RequestSchemas>} */
const PARTS = ['headers', 'params', 'query', 'body'];

/**
 * Checks the request against zod schemas. On success the parsed values are put
 * on `req.valid` (Express 5 makes `req.query` read-only); on failure the request
 * stops with 422 VALIDATION_FAILED listing every failing field.
 * @param {RequestSchemas} schemas
 * @returns {import('express').RequestHandler}
 */
export function validate(schemas) {
  return (req, _res, next) => {
    /** @type {Record<string, unknown>} */
    const valid = {};
    /** @type {Array<{ path: string, message: string }>} */
    const details = [];
    for (const part of PARTS) {
      const schema = schemas[part];
      if (!schema) {
        continue;
      }
      const result = schema.safeParse(req[part]);
      if (result.success) {
        valid[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({ path: [part, ...issue.path].join('.'), message: issue.message });
        }
      }
    }
    if (details.length > 0) {
      next(new AppError('VALIDATION_FAILED', 'The request is not valid.', { status: 422, details }));
      return;
    }
    req.valid = valid;
    next();
  };
}
