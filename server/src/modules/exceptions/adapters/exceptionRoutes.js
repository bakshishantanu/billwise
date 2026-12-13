import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../../shared/http/validate.js';
import { KINDS } from '../domain/queues.js';

const ItemParams = z.object({
  kind: z.enum(KINDS),
  refId: z.string().trim().min(1).max(100),
});

const HandleRequest = z.object({
  note: z.string().trim().min(1, 'Say what was done.').max(500),
});

/**
 * Routes under /api/exceptions.
 * @param {{
 *   listExceptions: ReturnType<typeof import('../application/listExceptions.js').createListExceptions>['listExceptions'],
 *   handleException: ReturnType<typeof import('../application/handleException.js').createHandleException>
 * }} exceptions
 */
export function exceptionRoutes({ listExceptions, handleException }) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json(await listExceptions(req.user));
  });
  router.post('/:kind/:refId/handle', validate({ params: ItemParams, body: HandleRequest }), async (req, res) => {
    const { kind, refId } = req.valid.params;
    res.status(201).json(await handleException(req.user, { kind, refId, note: req.valid.body.note }));
  });
  return router;
}
