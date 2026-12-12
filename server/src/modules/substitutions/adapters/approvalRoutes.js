import { Router } from 'express';
import { z } from 'zod';
import { PageQuery } from '../../../shared/http/pagination.js';
import { validate } from '../../../shared/http/validate.js';

const ApprovalId = z.object({ id: z.string().regex(/^[0-9a-f]{24}$/i, 'must be an approval id') });

const ApprovalRequest = z.object({
  soNumber: z.string().trim().min(1),
  soLine: z.number().int(),
  substitutePart: z.string().trim().min(1).max(60),
  approvedBy: z.string().trim().min(1).max(200),
  approvedOn: z.iso.date(),
  sourceNote: z.string().trim().max(1000).default(''),
});

/**
 * Routes under /api/substitutions.
 * @param {{
 *   listApprovals: import('../application/ports.js').Approvals['list'],
 *   recordApproval: ReturnType<typeof import('../application/recordApproval.js').createRecordApproval>,
 *   revokeApproval: ReturnType<typeof import('../application/revokeApproval.js').createRevokeApproval>,
 *   viewApprovals: ReturnType<typeof import('../application/viewApprovals.js').createViewApprovals>
 * }} substitutions
 */
export function approvalRoutes({ listApprovals, recordApproval, revokeApproval, viewApprovals }) {
  const router = Router();
  router.get('/', validate({ query: PageQuery }), async (req, res) => {
    const { page, pageSize } = req.valid.query;
    const { items, total } = await listApprovals({ page, pageSize });
    res.json({ items: await viewApprovals(items), page, pageSize, total });
  });
  router.post('/', validate({ body: ApprovalRequest }), async (req, res) => {
    const [approval] = await viewApprovals([await recordApproval(req.user, req.valid.body)]);
    res.status(201).json(approval);
  });
  router.post('/:id/revoke', validate({ params: ApprovalId }), async (req, res) => {
    const [approval] = await viewApprovals([await revokeApproval(req.user, req.valid.params.id)]);
    res.json(approval);
  });
  return router;
}
