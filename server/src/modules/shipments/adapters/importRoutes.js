import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../../../shared/errors.js';
import { PageQuery } from '../../../shared/http/pagination.js';
import { validate } from '../../../shared/http/validate.js';
import { receiveCsvFiles } from './receiveCsvFiles.js';

const ImportId = z.object({ id: z.string().regex(/^[0-9a-f]{24}$/i, 'must be an import id') });

/**
 * Routes under /api/imports.
 * @param {Pick<import('../../../app.js').UseCases['imports'], 'importShipmentFile' | 'getImportJob' | 'listImportJobs'>} imports
 */
export function importRoutes({ importShipmentFile, getImportJob, listImportJobs }) {
  const router = Router();
  // Open for now: sign-in adds requirePermission('shipments:import') for owner, billing and purchasing (PRD §3.2).

  router.post('/', receiveCsvFiles, async (req, res) => {
    const results = [];
    // One after the other, so jobs are queued in upload order.
    for (const file of Array.isArray(req.files) ? req.files : []) {
      results.push(await importShipmentFile({ fileName: file.originalname, content: file.buffer }));
    }
    res.status(202).json(results);
  });

  router.get('/', validate({ query: PageQuery }), async (req, res) => {
    const { page, pageSize } = req.valid.query;
    const { items, total } = await listImportJobs({ page, pageSize });
    res.json({ items, page, pageSize, total });
  });

  router.get('/:id', validate({ params: ImportId }), async (req, res) => {
    const job = await getImportJob(req.valid.params.id);
    if (!job) {
      throw new AppError('NOT_FOUND', 'No import with this id.', { status: 404 });
    }
    res.json(job);
  });

  return router;
}
