import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../../shared/http/validate.js';

const OrderNumber = z.object({ so: z.string() });

const InvoiceRequest = z.object({
  soNumber: z.string(),
  lines: z.array(z.object({ soLine: z.number(), qty: z.number() })),
});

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

/**
 * Routes under /api/invoices that change something.
 * @param {{ createInvoice: ReturnType<typeof import('../application/createInvoice.js').createCreateInvoice> }} billing
 */
export function createInvoiceRoutes({ createInvoice }) {
  const router = Router();
  router.post('/', validate({ body: InvoiceRequest }), async (req, res) => {
    const { invoice, created } = await createInvoice(req.user, req.get('Idempotency-Key'), req.valid.body);
    res.status(created ? 201 : 200).json(invoice);
  });
  return router;
}
