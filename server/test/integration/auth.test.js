import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { hashPassword } from '../../src/modules/auth/adapters/bcryptPasswords.js';
import { testConfig } from '../support/testEnv.js';
import { NOW, startTestApp } from '../support/testApp.js';

const PASSWORD = 'correct horse battery';

const UNAUTHENTICATED = {
  error: { code: 'UNAUTHENTICATED', message: 'Please sign in.', details: [] },
};

/**
 * Signs in with nothing filled in, eleven times, and answers the last status.
 * @param {import('express').Express} target
 * @param {(attempt: number) => string} forwardedFor
 */
const eleventhStatus = async (target, forwardedFor) => {
  let status = 0;
  for (let attempt = 1; attempt <= 11; attempt += 1) {
    const res = await request(target)
      .post('/api/auth/login')
      .set('X-Forwarded-For', forwardedFor(attempt))
      .send({});
    status = res.status;
  }
  return status;
};

describe('/api/auth', () => {
  /** @type {Awaited<ReturnType<typeof startTestApp>>} */
  let api;
  /** @type {import('express').Express} a new app per test, so rate limits start at zero */
  let app;
  /** @type {string} */
  let nehaId;
  let now = new Date(NOW);

  beforeAll(async () => {
    api = await startTestApp('auth', { clock: { now: () => now } });
    const passwordHash = await hashPassword(PASSWORD);
    const neha = { name: 'Neha Kulkarni', email: 'neha@meridianlab.example', role: 'billing', passwordHash };
    const { insertedId } = await api.connection.collection('users').insertOne(neha);
    nehaId = insertedId.toString();
  });
  beforeEach(() => {
    app = api.newApp();
    now = new Date(NOW);
  });
  afterAll(() => api.connection.close());

  /** @param {Record<string, unknown>} body */
  const login = (body) => request(app).post('/api/auth/login').send(body);

  /** @param {string} [authorization] */
  const me = (authorization) => {
    const req = request(app).get('/api/auth/me');
    return authorization ? req.set('Authorization', authorization) : req;
  };
  const signIn = async () => {
    const res = await login({ email: 'neha@meridianlab.example', password: PASSWORD });
    return res.body.token;
  };

  describe('POST /login', () => {
    it('answers a good login with a token and the user', async () => {
      const res = await login({ email: 'neha@meridianlab.example', password: PASSWORD });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        token: expect.stringMatching(/^[\w-]+\.[\w-]+\.[\w-]+$/),
        user: { id: nehaId, name: 'Neha Kulkarni', email: 'neha@meridianlab.example', role: 'billing' },
      });
    });

    it('refuses a wrong password', async () => {
      const res = await login({ email: 'neha@meridianlab.example', password: 'wrong' });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        error: { code: 'INVALID_CREDENTIALS', message: 'The email or password is wrong.', details: [] },
      });
    });

    it('answers an unknown email exactly like a wrong password, after the same bcrypt work', async () => {
      const compare = vi.spyOn(bcrypt, 'compare');

      const wrongPassword = await login({ email: 'neha@meridianlab.example', password: 'wrong' });
      const unknownEmail = await login({ email: 'nobody@meridianlab.example', password: 'wrong' });

      expect(unknownEmail.status).toBe(wrongPassword.status);
      expect(unknownEmail.body).toEqual(wrongPassword.body);
      const [nehaHash, dummyHash] = compare.mock.calls.map(([, hash]) => hash);
      expect(compare).toHaveBeenCalledTimes(2);
      expect(bcrypt.getRounds(dummyHash)).toBe(bcrypt.getRounds(nehaHash));
      compare.mockRestore();
    });

    it('ignores case and surrounding spaces in the email', async () => {
      const res = await login({ email: '  Neha@MeridianLab.example ', password: PASSWORD });

      expect(res.status).toBe(200);
      expect(res.body.user.id).toBe(nehaId);
    });

    it('refuses a malformed body, naming each bad field', async () => {
      const res = await login({ email: 'not an email', password: '' });

      expect(res.status).toBe(422);
      expect(res.body.error).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ path: 'body.email' }, { path: 'body.password' }],
      });
    });

    it('refuses the 11th login within a minute, and only in the app that got them', async () => {
      const attempt = { email: 'nobody', password: 'x' };
      for (let i = 1; i <= 10; i += 1) {
        expect((await login(attempt)).status).toBe(422);
      }

      const eleventh = await login(attempt);

      expect(eleventh.status).toBe(429);
      expect(eleventh.body).toEqual({
        error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a minute and try again.', details: [] },
      });
      const elsewhere = await request(api.newApp()).post('/api/auth/login').send(attempt);
      expect(elsewhere.status).toBe(422);
    });

    describe('behind a proxy', () => {
      it('counts each visitor on their own', async () => {
        const proxied = api.newApp({ TRUST_PROXY_HOPS: '1' });

        expect(await eleventhStatus(proxied, () => '203.0.113.1')).toBe(429);

        const other = await request(proxied).post('/api/auth/login').set('X-Forwarded-For', '203.0.113.2').send({});
        expect(other.status).toBe(422);
      });

      it('is not fooled by an address the visitor made up', async () => {
        const proxied = api.newApp({ TRUST_PROXY_HOPS: '1' });

        expect(await eleventhStatus(proxied, (attempt) => `198.51.100.${attempt}, 203.0.113.1`)).toBe(429);
      });
    });
  });

  describe('GET /me', () => {
    it('answers the signed-in user', async () => {
      const res = await me(`Bearer ${await signIn()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: nehaId,
        name: 'Neha Kulkarni',
        email: 'neha@meridianlab.example',
        role: 'billing',
      });
    });

    it('refuses a request without a token', async () => {
      const res = await me();

      expect(res.status).toBe(401);
      expect(res.body).toEqual(UNAUTHENTICATED);
    });

    it('refuses a token whose contents were changed', async () => {
      const [header, , signature] = (await signIn()).split('.');
      const claims = Buffer.from(JSON.stringify({ sub: nehaId, role: 'owner', exp: 4_102_444_800 })).toString('base64url');

      const res = await me(`Bearer ${header}.${claims}.${signature}`);

      expect(res.status).toBe(401);
      expect(res.body).toEqual(UNAUTHENTICATED);
    });

    it('refuses a token signed with another secret', async () => {
      const token = jwt.sign({ sub: nehaId, role: 'owner', exp: 4_102_444_800 }, 'x'.repeat(32));

      const res = await me(`Bearer ${token}`);

      expect(res.status).toBe(401);
      expect(res.body).toEqual(UNAUTHENTICATED);
    });

    it('refuses a token signed with our secret but another algorithm', async () => {
      const claims = { sub: nehaId, role: 'billing', exp: 4_102_444_800 };
      const token = jwt.sign(claims, testConfig().jwtSecret, { algorithm: 'HS384' });

      const res = await me(`Bearer ${token}`);

      expect(res.status).toBe(401);
    });

    it.each(['nonsense', 'Bearer', 'Bearer a.b', 'Bearer a b', 'Basic bmVoYTpwdw=='])(
      'refuses the malformed header "%s"',
      async (header) => {
        const res = await me(header);

        expect(res.status).toBe(401);
        expect(res.body).toEqual(UNAUTHENTICATED);
      },
    );

    it('accepts a token for 8 hours by the app clock, and no longer', async () => {
      const token = await signIn();
      const issuedAt = new Date(NOW).getTime();
      const EIGHT_HOURS = 8 * 60 * 60 * 1000;

      now = new Date(issuedAt + EIGHT_HOURS - 1000);
      const justBefore = await me(`Bearer ${token}`);
      now = new Date(issuedAt + EIGHT_HOURS + 1000);
      const justAfter = await me(`Bearer ${token}`);

      expect(justBefore.status).toBe(200);
      expect(justAfter.status).toBe(401);
      expect(justAfter.body).toEqual(UNAUTHENTICATED);
    });

    it('refuses a token whose user no longer exists', async () => {
      const claims = { sub: '507f1f77bcf86cd799439011', role: 'billing', exp: 4_102_444_800 };
      const token = jwt.sign(claims, testConfig().jwtSecret);

      const res = await me(`Bearer ${token}`);

      expect(res.status).toBe(401);
      expect(res.body).toEqual(UNAUTHENTICATED);
    });
  });
});
