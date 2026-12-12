import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import { AppProviders } from '../app/AppProviders.jsx';
import { routes } from '../app/routes.jsx';
import { startSession } from '../shared/session.js';

/** @typedef {{ status?: number, body: unknown }} Answer */
/** @typedef {Answer | ((init: RequestInit, url: string) => Answer | Promise<Answer>)} Reply */

export const USERS = {
  billing: { id: 'u1', name: 'Neha Kulkarni', email: 'neha@meridianlab.example', role: 'billing' },
  purchasing: { id: 'u2', name: 'Farhan Shaikh', email: 'farhan@meridianlab.example', role: 'purchasing' },
  sales_rep: { id: 'u3', name: 'Rohan Desai', email: 'rohan@meridianlab.example', role: 'sales_rep' },
};

/** @param {number} status @param {string} code @param {string} message @param {unknown[]} [details] @returns {Answer} */
export const errorAnswer = (status, code, message, details = []) => ({
  status,
  body: { error: { code, message, details } },
});

/**
 * Replaces `fetch` with a server that knows only these answers. The key is
 * "METHOD /path", without the query string.
 * @param {Record<string, Reply>} replies
 */
export function stubApi(replies) {
  const fetchMock = vi.fn(async (/** @type {string} */ url, /** @type {RequestInit} */ init) => {
    const reply = replies[`${init.method} ${url.split('?')[0]}`];
    if (!reply) {
      throw new Error(`The test has no answer for ${init.method} ${url}`);
    }
    const { status = 200, body } = typeof reply === 'function' ? await reply(init, url) : reply;
    return Response.json(body, { status });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/**
 * Shows the whole app at a path.
 * @param {string} path
 * @param {{ as?: keyof typeof USERS, replies?: Record<string, Reply> }} [options] `as` signs that user in first
 */
export function renderApp(path, { as, replies = {} } = {}) {
  if (as) {
    startSession('token-1');
    replies = { 'GET /api/auth/me': { body: USERS[as] }, ...replies };
  }
  const fetchMock = stubApi(replies);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { router, fetchMock };
}
