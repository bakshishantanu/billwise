/**
 * The signed-in session: one token in `sessionStorage` (ADR-0005). Lives
 * outside React because the API client reads the token and ends the session
 * when the server stops accepting it.
 */

const STORAGE_KEY = 'billwise.token';

/**
 * @typedef {object} Session
 * @property {string | null} token
 * @property {boolean} expired true when the server ended it, false when the user signed out
 */

/** @type {Session} */
let session = { token: sessionStorage.getItem(STORAGE_KEY), expired: false };

/** @type {Set<() => void>} */
const listeners = new Set();

/** @param {Session} next */
function change(next) {
  session = next;
  if (next.token) {
    sessionStorage.setItem(STORAGE_KEY, next.token);
  } else {
    sessionStorage.removeItem(STORAGE_KEY);
  }
  for (const listener of listeners) {
    listener();
  }
}

export const getSession = () => session;

/** @param {string} token */
export const startSession = (token) => change({ token, expired: false });

/** The user signs out. */
export const endSession = () => change({ token: null, expired: false });

/**
 * The server refused a token. A late answer about an earlier session must not
 * end the current one.
 * @param {string} token the token that was refused
 */
export function expireSession(token) {
  if (token === session.token) {
    change({ token: null, expired: true });
  }
}

/**
 * @param {() => void} listener called after every change
 * @returns {() => void} stops listening
 */
export function subscribeToSession(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
