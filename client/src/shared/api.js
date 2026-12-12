import { expireSession, getSession } from './session.js';

/** The code of an ApiError when no answer came: the request may or may not have arrived. */
export const NETWORK_ERROR = 'NETWORK_ERROR';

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
 * @param {string} path
 * @param {RequestInit} init
 * @returns {Promise<Response>}
 */
async function send(path, init) {
  try {
    return await fetch(path, init);
  } catch {
    throw new ApiError(0, NETWORK_ERROR, "Billwise can't be reached. Check your connection and try again.", []);
  }
}

/**
 * Calls the Billwise API as the signed-in user. Resolves with the parsed JSON
 * body; rejects with an ApiError for any non-2xx answer, or when there is no
 * answer at all. A refused token ends the session.
 * @param {string} path e.g. `/api/health`
 * @param {{ method?: string, headers?: Record<string, string>, body?: unknown, form?: FormData }} [options]
 *   `body` is sent as JSON, `form` (for files) as it is
 * @returns {Promise<any>}
 */
export async function apiFetch(path, { method = 'GET', headers: extraHeaders, body, form } = {}) {
  const { token } = getSession();
  /** @type {Record<string, string>} */
  const headers = { Accept: 'application/json', ...extraHeaders };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  /** @type {RequestInit} */
  const init = { method, headers, ...(form && { body: form }) };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const response = await send(path, init);
  const data = await readJson(response);
  if (response.ok) {
    return data;
  }
  if (response.status === 401 && token) {
    expireSession(token);
  }
  throw toApiError(response.status, data);
}
