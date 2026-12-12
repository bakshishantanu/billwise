import { describe, expect, it, vi } from 'vitest';
import { createLoadBillability } from '../../../src/modules/billing/application/loadBillability.js';
import { inputs, invoiced, ship, soLine } from './billingInputs.js';

/**
 * A shipment line as the shipments module returns it.
 * @param {number} soLineNo
 * @param {number} qty
 * @param {object} [overrides]
 */
const shipped = (soLineNo, qty, overrides = {}) => ({
  ...ship(soLineNo, qty),
  id: `${soLineNo}-${qty}`,
  tracking: 'T-1',
  counted: true,
  duplicateOf: null,
  ...overrides,
});

/**
 * The loader on stand-in data sources that hold one or more orders.
 * @param {Array<ReturnType<typeof inputs>>} stored
 */
function loaderFor(...stored) {
  const ports = {
    findCustomers: vi.fn(async () => new Map(stored.map(({ customer }) => [customer.code, customer]))),
    findPoLines: vi.fn(async () => stored.flatMap((each) => each.poLines)),
    findShipmentLines: vi.fn(async () => stored.flatMap((each) => each.shipmentLines)),
    findApprovals: vi.fn(async () => stored.flatMap((each) => each.approvals)),
    listUnitConversions: vi.fn(async () => stored.flatMap((each) => each.conversions)),
    invoices: {
      findBySalesOrders: vi.fn(async () =>
        stored.flatMap(({ order, invoiceLines }) =>
          invoiceLines.length > 0 ? [{ soNumber: order.soNumber, invoiceDate: '2026-12-11', lines: invoiceLines }] : [],
        ),
      ),
    },
  };
  return { ports, load: (options) => createLoadBillability(ports)(stored.map((each) => each.order), options) };
}

describe('loading billability', () => {
  it('works out each order from its own shipments and invoices', async () => {
    const { load } = loaderFor(inputs({ shipments: [shipped(1, 6)], invoices: [invoiced(1, 2)] }));

    const [{ order, customer, result }] = await load();

    expect(order.soNumber).toBe('SO-1');
    expect(customer.name).toBe('Acme Labs');
    expect(result.lines[0]).toMatchObject({ shipped: 6, invoiced: 2, billable: 4 });
  });

  it('counts no duplicate and no unmatched shipment line', async () => {
    const duplicateOf = { fileName: 'vega_2026-12-02.csv', rowNumber: 2, shipmentId: 'S-1' };
    const { load } = loaderFor(
      inputs({
        shipments: [
          shipped(1, 3),
          shipped(1, 3, { counted: false, duplicateOf }),
          shipped(1, 2, { counted: false }),
        ],
      }),
    );

    const [{ result }] = await load();

    expect(result.lines[0]).toMatchObject({ shipped: 3, billable: 3 });
  });

  it('flags a line once for each duplicate shipment line it ignored', async () => {
    const duplicate = {
      counted: false,
      duplicateOf: { fileName: 'vega_2026-12-02.csv', rowNumber: 2, shipmentId: 'S-1' },
    };
    const { load } = loaderFor(
      inputs({
        lines: [soLine(), soLine({ soLine: 2 })],
        shipments: [
          shipped(1, 3),
          shipped(1, 3, duplicate),
          shipped(1, 5, { ...duplicate, tracking: 'T-2' }),
          shipped(2, 4),
          shipped(2, 1, { counted: false }),
        ],
      }),
    );

    const [{ result }] = await load();

    expect(result.lines[0].flags).toEqual([
      { code: 'DUPLICATE_SHIPMENT_IGNORED', qty: 3, explanation: expect.stringContaining('3 units with tracking T-1') },
      { code: 'DUPLICATE_SHIPMENT_IGNORED', qty: 5, explanation: expect.stringContaining('5 units with tracking T-2') },
    ]);
    expect(result.lines[1].flags).toEqual([]);
  });

  it('keeps orders apart, and asks each source once however many there are', async () => {
    const second = inputs({ shipments: [{ ...shipped(1, 7), poNumber: 'PO-2' }] });
    second.order.soNumber = 'SO-2';
    second.order.customerCode = 'OTHER';
    second.customer.code = 'OTHER';
    second.poLines = second.poLines.map((line) => ({ ...line, poNumber: 'PO-2', soNumber: 'SO-2' }));
    const { ports, load } = loaderFor(
      inputs({ shipments: [shipped(1, 6)], invoices: [invoiced(1, 2)] }),
      second,
    );

    const [one, two] = await load();

    expect(one.result.lines[0]).toMatchObject({ shipped: 6, invoiced: 2 });
    expect(two.result.lines[0]).toMatchObject({ shipped: 7, invoiced: 0 });
    expect(two).toMatchObject({ customer: { code: 'OTHER' }, invoices: [] });
    expect(two.poLines.map((line) => line.poNumber)).toEqual(['PO-2']);
    for (const ask of [...Object.values(ports).filter((port) => typeof port === 'function'), ports.invoices.findBySalesOrders]) {
      expect(ask).toHaveBeenCalledOnce();
    }
  });

  it('refuses an order whose customer is missing', async () => {
    const { ports, load } = loaderFor(inputs());
    ports.findCustomers.mockResolvedValue(new Map());

    await expect(load()).rejects.toThrow('SO-1 names customer ACME, which does not exist');
  });

  it('asks for the shipment lines that counted on the as-of date', async () => {
    const { ports, load } = loaderFor(inputs({ shipments: [shipped(1, 7)] }));
    ports.findShipmentLines.mockImplementation(async (_poLines, { asOf }) => [shipped(1, asOf === '2026-12-10' ? 3 : 7)]);

    expect((await load({ asOf: '2026-12-10' }))[0].result.lines[0].shipped).toBe(3);
    expect((await load())[0].result.lines[0].shipped).toBe(7);
  });

  it('leaves out invoices dated after the as-of date', async () => {
    const { load } = loaderFor(
      inputs({ shipments: [shipped(1, 6, { fileDate: '2026-12-01' })], invoices: [invoiced(1, 2)] }),
    );

    const [before] = await load({ asOf: '2026-12-10' });
    expect(before.result.lines[0]).toMatchObject({ invoiced: 0, billable: 6 });
    expect(before.invoices).toEqual([]);
    expect((await load({ asOf: '2026-12-11' }))[0].result.lines[0]).toMatchObject({ invoiced: 2, billable: 4 });
  });
});
