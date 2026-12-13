import { Router } from 'express';
import { z } from 'zod';
import { PageQuery } from '../../../shared/http/pagination.js';
import { validate } from '../../../shared/http/validate.js';

const CustomerCode = z.object({ code: z.string() });

const DAYS = 'Give a whole number of days from 0 to 365.';

const PolicyRequest = z.object({
  allowPartialInvoices: z.boolean('Say whether partial invoices are accepted.'),
  paymentTermsDays: z.int(DAYS).min(0, DAYS).max(365, DAYS),
});

/**
 * Routes under /api/customers. Only the billing policy can be changed.
 * @param {{
 *   listCustomers: import('../application/findCustomers.js').Customers['list'],
 *   getCustomer: ReturnType<typeof import('../application/getCustomer.js').createGetCustomer>,
 *   changePolicy: ReturnType<typeof import('../application/changePolicy.js').createChangePolicy>
 * }} customers
 */
export function customerRoutes({ listCustomers, getCustomer, changePolicy }) {
  const router = Router();
  router.get('/', validate({ query: PageQuery }), async (req, res) => {
    const { page, pageSize } = req.valid.query;
    const { items, total } = await listCustomers({ page, pageSize });
    res.json({ items, page, pageSize, total });
  });
  router.get('/:code', validate({ params: CustomerCode }), async (req, res) => {
    res.json(await getCustomer(req.valid.params.code));
  });
  router.patch('/:code/policy', validate({ params: CustomerCode, body: PolicyRequest }), async (req, res) => {
    res.json(await changePolicy(req.user, req.valid.params.code, req.valid.body));
  });
  return router;
}
