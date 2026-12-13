import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch } from './api.js';
import { endSession, getSession, startSession } from './session.js';

/** @param {number} status @param {unknown} body */
const jsonResponse = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    endSession();
  });

  it('returns the parsed body of a successful response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { status: 'ok' })));

    await expect(apiFetch('/api/health')).resolves.toEqual({ status: 'ok' });
  });

  it('sends a JSON body with the right header', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(201, { id: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/api/things', { method: 'POST', body: { name: 'x' } });

    expect(fetchMock).toHaveBeenCalledWith('/api/things', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: '{"name":"x"}',
    });
  });

  it('turns the server error format into an ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(422, {
          error: { code: 'VALIDATION_FAILED', message: 'The request is not valid.', details: [{ path: 'body.email' }] },
        }),
      ),
    );

    const error = await apiFetch('/api/things').catch((/** @type {unknown} */ error_) => error_);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      code: 'VALIDATION_FAILED',
      message: 'The request is not valid.',
      details: [{ path: 'body.email' }],
    });
  });

  it('still gives an ApiError when the failure body is not in the error format', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('Bad gateway', { status: 502 })));

    await expect(apiFetch('/api/health')).rejects.toMatchObject({ status: 502, code: 'HTTP_502' });
  });

  it('sends the token and any extra headers', async () => {
    startSession('token-1');
    const fetchMock = vi.fn(async () => jsonResponse(200, {}));
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/api/things', { headers: { 'Idempotency-Key': 'key-1' } });

    expect(fetchMock).toHaveBeenCalledWith('/api/things', {
      method: 'GET',
      headers: { Accept: 'application/json', Authorization: 'Bearer token-1', 'Idempotency-Key': 'key-1' },
    });
  });

  it('sends FormData as it is, so the browser sets the content type', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(202, []));
    vi.stubGlobal('fetch', fetchMock);
    const form = new FormData();

    await apiFetch('/api/imports', { method: 'POST', form });

    expect(fetchMock).toHaveBeenCalledWith('/api/imports', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: form,
    });
  });

  it('ends the session when the server no longer accepts the token', async () => {
    startSession('token-1');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse(401, { error: { code: 'UNAUTHENTICATED', message: 'Please sign in.', details: [] } })),
    );

    await expect(apiFetch('/api/orders')).rejects.toMatchObject({ status: 401 });

    expect(getSession()).toEqual({ token: null, ended: 'expired' });
  });

  it('keeps quiet about a 401 from sign-in itself', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(401, { error: { code: 'INVALID_CREDENTIALS', message: 'The email or password is wrong.', details: [] } }),
      ),
    );

    await expect(apiFetch('/api/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({ status: 401 });

    expect(getSession().ended).not.toBe('expired');
  });

  it('says so when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(apiFetch('/api/orders')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});
