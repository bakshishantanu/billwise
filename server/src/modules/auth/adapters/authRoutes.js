import { Router } from 'express';
import { z } from 'zod';
import { unauthenticated } from '../../../shared/errors.js';
import { validate } from '../../../shared/http/validate.js';

const Credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
});

/**
 * GET /api/auth/me, for a signed-in user.
 * @param {{ getUser: import('../application/ports.js').Users['findById'] }} auth
 */
export function meRoutes({ getUser }) {
  const router = Router();
  router.get('/', async (req, res) => {
    const user = await getUser(req.user.id);
    if (!user) {
      throw unauthenticated();
    }
    res.json(user);
  });
  return router;
}

/**
 * POST /api/auth/login
 * @param {{ login: ReturnType<typeof import('../application/login.js').createLogin> }} auth
 */
export function loginRoutes({ login }) {
  const router = Router();
  router.post('/', validate({ body: Credentials }), async (req, res) => {
    res.json(await login(req.valid.body));
  });
  return router;
}
