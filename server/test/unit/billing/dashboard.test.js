import { describe, expect, it } from 'vitest';
import { summariseOrders } from '../../../src/modules/billing/application/dashboard.js';

const BHIMA = { code: 'BHIMA', name: 'Bhima Labs' };
const KONKAN = { code: 'KONKAN', name: 'Konkan Clinic' };
const PUNE = { code: 'PUNE', name: 'Pune Labs' };

/**
 * A loaded order with only the figures the dashboard reads.
 * @param {object} [figures]
 * @param {{ code: string, name: string }} [figures.customer]
 * @param {number} [figures.billablePaise]
 * @param {Array<{ code: string, amountPaise: number | null }>} [figures.holds]
 * @param {Array<{ invoiceDate: string, totalPaise: number }>} [figures.invoices]
 */
function order({ customer = BHIMA, billablePaise = 0, holds = [], invoices = [] } = {}) {
  const heldByReason = {};
  for (const { code, amountPaise } of holds.filter((hold) => hold.amountPaise !== null)) {
    heldByReason[code] = (heldByReason[code] ?? 0) + amountPaise;
  }
  const known = Object.values(heldByReason);
  return {
    customer,
    invoices,
    result: {
      lines: holds.map((hold) => ({ holds: [hold] })),
      totals: {
        billablePaise,
        heldPaise: known.reduce((sum, amount) => sum + amount, 0),
        heldByReason,
        unvaluedHolds: holds.filter((hold) => hold.amountPaise === null).length,
      },
    },
  };
}

describe('dashboard figures', () => {
  it('adds up what can be billed now', () => {
    const summary = summariseOrders([order({ billablePaise: 300 }), order({ billablePaise: 50 })], '2026-12');

    expect(summary.billablePaise).toBe(350);
  });

  it('counts the orders that have anything to bill', () => {
    const orders = [order({ billablePaise: 300 }), order(), order({ billablePaise: 50 })];

    expect(summariseOrders(orders, '2026-12').readyOrders).toBe(2);
  });

  it('splits what can be billed by customer, largest first', () => {
    const orders = [
      order({ customer: BHIMA, billablePaise: 100 }),
      order({ customer: KONKAN, billablePaise: 250 }),
      order({ customer: BHIMA, billablePaise: 300 }),
    ];

    expect(summariseOrders(orders, '2026-12').billableByCustomer).toEqual([
      { customer: BHIMA, amountPaise: 400, orders: 2 },
      { customer: KONKAN, amountPaise: 250, orders: 1 },
    ]);
  });

  it('leaves out orders with nothing to bill, and customers with no others', () => {
    const orders = [
      order({ customer: BHIMA, billablePaise: 100 }),
      order({ customer: BHIMA }),
      order({ customer: KONKAN, holds: [{ code: 'HELD_CUSTOMER_POLICY', amountPaise: 700 }] }),
    ];

    expect(summariseOrders(orders, '2026-12').billableByCustomer).toEqual([{ customer: BHIMA, amountPaise: 100, orders: 1 }]);
  });

  it('lists customers with the same amount by name', () => {
    const orders = [PUNE, BHIMA, KONKAN].map((customer) => order({ customer, billablePaise: 100 }));

    expect(summariseOrders(orders, '2026-12').billableByCustomer.map(({ customer }) => customer)).toEqual([BHIMA, KONKAN, PUNE]);
  });

  it('gives only the code and name of a customer', () => {
    const customer = { ...BHIMA, billingNotes: 'Call first', policy: { allowPartialInvoices: true, paymentTermsDays: 30 } };

    expect(summariseOrders([order({ customer, billablePaise: 100 })], '2026-12').billableByCustomer[0].customer).toEqual(BHIMA);
  });

  it('adds up what is held, counting the holds whose value is unknown', () => {
    const orders = [
      order({ holds: [{ code: 'HELD_CUSTOMER_POLICY', amountPaise: 700 }] }),
      order({
        holds: [
          { code: 'UNKNOWN_UOM', amountPaise: null },
          { code: 'SUBSTITUTION_UNAPPROVED', amountPaise: 30 },
        ],
      }),
    ];

    expect(summariseOrders(orders, '2026-12')).toMatchObject({ heldPaise: 730, unvaluedHolds: 1 });
  });

  it('splits what is held by reason, largest first', () => {
    const orders = [
      order({ holds: [{ code: 'SUBSTITUTION_UNAPPROVED', amountPaise: 30 }] }),
      order({
        holds: [
          { code: 'HELD_CUSTOMER_POLICY', amountPaise: 400 },
          { code: 'HELD_CUSTOMER_POLICY', amountPaise: 300 },
          { code: 'UNKNOWN_UOM', amountPaise: null },
        ],
      }),
      order({ holds: [{ code: 'SUBSTITUTION_UNAPPROVED', amountPaise: 50 }] }),
    ];

    expect(summariseOrders(orders, '2026-12').heldByReason).toEqual([
      { code: 'HELD_CUSTOMER_POLICY', amountPaise: 700, orders: 1 },
      { code: 'SUBSTITUTION_UNAPPROVED', amountPaise: 80, orders: 2 },
      { code: 'UNKNOWN_UOM', amountPaise: 0, orders: 1 },
    ]);
  });

  it("adds up the month's invoices", () => {
    const orders = [
      order({
        invoices: [
          { invoiceDate: '2026-11-30', totalPaise: 1 },
          { invoiceDate: '2026-12-01', totalPaise: 200 },
        ],
      }),
      order({ invoices: [{ invoiceDate: '2026-12-31', totalPaise: 40 }] }),
      order({ invoices: [{ invoiceDate: '2025-12-05', totalPaise: 1000 }] }),
    ];

    expect(summariseOrders(orders, '2026-12').invoicedThisMonthPaise).toBe(240);
  });
});
