import { Router } from 'express';
import { z } from 'zod';
import { PageQuery } from '../../../shared/http/pagination.js';
import { validate } from '../../../shared/http/validate.js';
import { ORDER_SORTS } from '../application/orderListQuery.js';
import { REP_STATUS_CODES } from '../domain/index.js';

const OrderListQuery = PageQuery.extend({
  status: z.enum(REP_STATUS_CODES).optional(),
  customer: z.string().optional(),
  rep: z.string().optional(),
  supplier: z.string().optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(ORDER_SORTS).default('soNumber'),
});

const OrderNumber = z.object({ so: z.string() });

/**
 * Routes under /api/dashboard.
 * @param {{ getDashboard: ReturnType<typeof import('../application/dashboard.js').createGetDashboard> }} billing
 */
export function dashboardRoutes({ getDashboard }) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json(await getDashboard(req.user));
  });
  return router;
}

/**
 * Routes under /api/spreadsheet-check.
 * @param {{ checkSpreadsheet: ReturnType<typeof import('../application/checkSpreadsheet.js').createCheckSpreadsheet> }} billing
 */
export function spreadsheetCheckRoutes({ checkSpreadsheet }) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json(await checkSpreadsheet(req.user));
  });
  return router;
}

/**
 * Routes under /api/orders.
 * @param {ReturnType<typeof import('../application/readOrders.js').createReadOrders>} billing
 */
export function orderRoutes({ listOrders, getOrder }) {
  const router = Router();
  router.get('/', validate({ query: OrderListQuery }), async (req, res) => {
    res.json(await listOrders(req.user, req.valid.query));
  });
  router.get('/:so', validate({ params: OrderNumber }), async (req, res) => {
    res.json(await getOrder(req.user, req.valid.params.so));
  });
  return router;
}
