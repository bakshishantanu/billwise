import { Router } from 'express';

/**
 * GET /api/health: 200 when the database answers, 503 when it does not, so a
 * load balancer or Docker healthcheck can tell the two apart.
 * @param {() => Promise<boolean>} isDbUp
 */
export function healthRouter(isDbUp) {
  const router = Router();
  router.get('/health', async (_req, res) => {
    const dbUp = await isDbUp();
    res.status(dbUp ? 200 : 503).json(dbUp ? { status: 'ok', db: 'up' } : { status: 'degraded', db: 'down' });
  });
  return router;
}
