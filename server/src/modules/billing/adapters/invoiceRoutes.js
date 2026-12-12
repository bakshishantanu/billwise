import { Router } from 'express';
import { z } from 'zod';
import { PageQuery } from '../../../shared/http/pagination.js';
import { validate } from '../../../shared/http/validate.js';

const OrderNumber = z.object({ so: z.string() });

const InvoiceNumber = z.object({ number: z.string() });

const IdempotencyKey = z.object({ 'idempotency-key': z.uuid() });

const InvoiceRequest = z.object({
  soNumber: z.string(),
  lines: z
    .array(z.object({ soLine: z.number().int(), qty: z.number().int().min(1) }))
    .min(1)
    .refine((lines) => new Set(lines.map((line) => line.soLine)).size === lines.length, 'must name each line once'),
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
 * Routes under /api/invoices.
 * @param {Pick<ReadInvoices, 'getInvoice' | 'listInvoices'> & {
 *   createInvoice: ReturnType<typeof import('../application/createInvoice.js').createCreateInvoice>
 * }} billing
 */
export function invoiceRoutes({ createInvoice, getInvoice, listInvoices }) {
  const router = Router();
  router.post('/', validate({ headers: IdempotencyKey, body: InvoiceRequest }), async (req, res) => {
    const { headers, body } = req.valid;
    const { invoice, created } = await createInvoice(req.user, headers['idempotency-key'], body);
    res.status(created ? 201 : 200).json(invoice);
  });
  router.get('/', validate({ query: PageQuery }), async (req, res) => {
    res.json(await listInvoices(req.user, req.valid.query));
  });
  router.get('/:number', validate({ params: InvoiceNumber }), async (req, res) => {
    res.json(await getInvoice(req.user, req.valid.params.number));
  });
  return router;
}
