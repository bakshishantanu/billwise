import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch } from './api.js';

/** @param {number} status @param {unknown} body */
const jsonResponse = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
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
});
