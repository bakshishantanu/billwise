import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../../../shared/errors.js';
import { PageQuery } from '../../../shared/http/pagination.js';
import { validate } from '../../../shared/http/validate.js';
import { receiveCsvFiles } from './receiveCsvFiles.js';

const ImportId = z.object({ id: z.string().regex(/^[0-9a-f]{24}$/i, 'must be an import id') });

/**
 * Routes under /api/imports.
 * @param {{
 *   importShipmentFile: ReturnType<typeof import('../application/importShipmentFile.js').createImportShipmentFile>,
 *   readImport: ReturnType<typeof import('../application/readImport.js').createReadImport>
 * } & Pick<ReturnType<typeof import('../application/importJobs.js').createImportJobs>, 'listImportJobs'>} imports
 */
export function importRoutes({ importShipmentFile, readImport, listImportJobs }) {
  const router = Router();

  router.post('/', receiveCsvFiles, async (req, res) => {
    const results = [];
    // One after the other, so jobs are queued in upload order.
    for (const file of req.valid.files) {
      results.push(await importShipmentFile({ ...file, uploadedBy: req.user.id }));
    }
    res.status(202).json(results);
  });

  router.get('/', validate({ query: PageQuery }), async (req, res) => {
    const { page, pageSize } = req.valid.query;
    const { items, total } = await listImportJobs({ page, pageSize });
    res.json({ items, page, pageSize, total });
  });

  router.get('/:id', validate({ params: ImportId }), async (req, res) => {
    const job = await readImport(req.user, req.valid.params.id);
    if (!job) {
      throw new AppError('NOT_FOUND', 'No import with this id.', { status: 404 });
    }
    res.json(job);
  });

  return router;
}
