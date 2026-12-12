import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { USER_IDS, startTestApp } from '../support/testApp.js';

const OTHER_REP = '65f0000000000000000000aa';

/**
 * @param {string} soNumber
 * @param {string} repId
 * @param {number[]} soLines
 */
const salesOrder = (soNumber, repId, soLines = [1]) => ({
  soNumber,
  customerCode: 'C1',
  customerPo: `PO of ${soNumber}`,
  repId,
  lines: soLines.map((soLine) => ({
    soLine,
    part: 'P-1',
    description: 'Part one',
    qty: 1,
    unit: 'EA',
    unitPricePaise: 100,
    status: 'open',
  })),
});

/** @param {Array<{ soNumber: string }>} orders */
const numbers = (orders) => orders.map((order) => order.soNumber);

/** @param {import('../support/testApp.js').Role} role */
const viewer = (role) => ({ id: USER_IDS[role], role });

describe('reading sales orders', () => {
  /** @type {Awaited<ReturnType<typeof startTestApp>>} */
  let api;

  beforeAll(async () => {
    api = await startTestApp('sales-orders');
    await api.connection
      .model('SalesOrder')
      .insertMany([salesOrder('SO-2', USER_IDS.sales_rep, [2, 1]), salesOrder('SO-1', OTHER_REP)]);
  });
  afterAll(() => api.connection.close());

  it.each(['owner', 'billing', 'purchasing'])('shows %s every order', async (role) => {
    expect(numbers(await api.useCases.orders.listSalesOrders(viewer(role)))).toEqual(['SO-1', 'SO-2']);
  });

  it('shows a sales rep only their own orders', async () => {
    expect(numbers(await api.useCases.orders.listSalesOrders(viewer('sales_rep')))).toEqual(['SO-2']);
  });

  it('refuses to list orders without saying for whom', async () => {
    await expect(api.useCases.orders.listSalesOrders()).rejects.toThrow(TypeError);
  });

  it('returns one order, with its lines in SO-line order', async () => {
    const order = await api.useCases.orders.getSalesOrder(viewer('billing'), 'SO-2');

    expect(order).toMatchObject({ soNumber: 'SO-2', customerPo: 'PO of SO-2', repId: USER_IDS.sales_rep });
    expect(order.lines.map((line) => line.soLine)).toEqual([1, 2]);
  });

  it("returns null for another rep's order, as for one that doesn't exist", async () => {
    const { getSalesOrder } = api.useCases.orders;

    expect(await getSalesOrder(viewer('sales_rep'), 'SO-1')).toBeNull();
    expect(await getSalesOrder(viewer('sales_rep'), 'SO-9')).toBeNull();
    expect(await getSalesOrder(viewer('sales_rep'), 'SO-2')).toMatchObject({ soNumber: 'SO-2' });
  });
});
