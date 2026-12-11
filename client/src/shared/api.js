/**
 * A failed API call, carrying the server's error format:
 * `{ "error": { "code", "message", "details" } }`.
 */
export class ApiError extends Error {
  /**
   * @param {number} status
   * @param {string} code
   * @param {string} message
   * @param {Array<unknown>} details
   */
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * @param {Response} response
 * @returns {Promise<unknown>}
 */
async function readJson(response) {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * @param {number} status
 * @param {unknown} body
 * @returns {ApiError}
 */
function toApiError(status, body) {
  const error =
    typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'object' ? body.error : null;
  if (error && 'code' in error && 'message' in error && typeof error.code === 'string' && typeof error.message === 'string') {
    const details = 'details' in error && Array.isArray(error.details) ? error.details : [];
    return new ApiError(status, error.code, error.message, details);
  }
  return new ApiError(status, `HTTP_${status}`, `The server answered with status ${status}.`, []);
}

/**
 * Calls the Billwise API. Resolves with the parsed JSON body; rejects with an
 * ApiError for any non-2xx answer.
 * @param {string} path e.g. `/api/health`
 * @param {{ method?: string, body?: unknown }} [options]
 * @returns {Promise<unknown>}
 */
export async function apiFetch(path, { method = 'GET', body } = {}) {
  /** @type {Record<string, string>} */
  const headers = { Accept: 'application/json' };
  /** @type {RequestInit} */
  const init = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const response = await fetch(path, init);
  const data = await readJson(response);
  if (!response.ok) {
    throw toApiError(response.status, data);
  }
  return data;
}
