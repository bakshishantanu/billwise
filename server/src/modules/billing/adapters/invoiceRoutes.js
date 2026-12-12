import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../../shared/http/validate.js';

const OrderNumber = z.object({ so: z.string() });

/** @typedef {ReturnType<typeof import('../application/readInvoices.js').createReadInvoices>} ReadInvoices */

/**
 * The route /api/orders/:so/invoice-preview. Apart from the order routes
 * because it needs the permission to create invoices.
 * @param {Pick<ReadInvoices, 'previewInvoice'>} billing
 */
export function invoicePreviewRoutes({ previewInvoice }) {
  const router = Router({ mergeParams: true });
  router.get('/', validate({ params: OrderNumber }), async (req, res) => {
    res.json(await previewInvoice(req.user, req.valid.params.so));
  });
  return router;
}
