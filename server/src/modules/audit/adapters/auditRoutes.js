import { Router } from 'express';
import { z } from 'zod';
import { PageQuery } from '../../../shared/http/pagination.js';
import { validate } from '../../../shared/http/validate.js';
import { ACTIONS } from '../domain/actions.js';

const AuditQuery = PageQuery.extend({ action: z.enum(ACTIONS).optional() });

/**
 * Routes under /api/audit. The log can only be read.
 * @param {{ listAuditEvents: ReturnType<typeof import('../application/listAuditEvents.js').createListAuditEvents> }} audit
 */
export function auditRoutes({ listAuditEvents }) {
  const router = Router();
  router.get('/', validate({ query: AuditQuery }), async (req, res) => {
    const { action, page, pageSize } = req.valid.query;
    const { items, total } = await listAuditEvents({ action, page, pageSize });
    res.json({ items, page, pageSize, total });
  });
  return router;
}
