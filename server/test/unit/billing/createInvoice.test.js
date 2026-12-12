import { describe, expect, it, vi } from 'vitest';
import { createCreateInvoice } from '../../../src/modules/billing/application/createInvoice.js';
import { computeOrderBillability } from '../../../src/modules/billing/domain/index.js';
import { fixedClock } from '../../../src/shared/clock.js';
import { inputs, invoiced, ship } from './billingInputs.js';

describe('creating an invoice while another one for the same goods commits', () => {
  it('works from figures read after it has waited for its number', async () => {
    const facts = inputs({ shipments: [ship(1, 10)] });
    const invoices = {
      findByKey: vi.fn(async () => null),
      takeNumber: vi.fn(async () => {
        // The other create commits while this one waits.
        facts.invoiceLines = [invoiced(1, 10)];
        return 'INV-2';
      }),
      insert: vi.fn(),
    };
    const createInvoice = createCreateInvoice({
      loadOrder: async () => ({
        order: facts.order,
        customer: facts.customer,
        poLines: [],
        invoices: [],
        result: computeOrderBillability(facts),
      }),
      invoices,
      recordAuditEvent: vi.fn(),
      inTransaction: (work) => work(null),
      clock: fixedClock('2026-12-12T09:00:00Z'),
    });

    const request = { soNumber: 'SO-1', lines: [{ soLine: 1, qty: 10 }] };
    await expect(createInvoice({ id: 'u1', role: 'billing' }, 'key', request)).rejects.toMatchObject({
      code: 'BILLABLE_CHANGED',
    });
    expect(invoices.insert).not.toHaveBeenCalled();
  });
});
