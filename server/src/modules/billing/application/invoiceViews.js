import { multiplyPaise, sumPaise } from '../domain/index.js';

/** Turns loaded orders and stored invoices into the invoice shapes of `views.js`. */

/** @typedef {import('./loadBillability.js').OrderWithBillability} OrderWithBillability */

/**
 * The invoice that could be created for an order now: every billable line in full.
 * @param {OrderWithBillability} loaded
 * @returns {import('./views.js').InvoicePreview}
 */
export function invoicePreview({ order, customer, result }) {
  const lines = result.lines
    .filter((line) => line.billable > 0)
    .map(({ soLine, billable, notes }) => {
      const { part, description, unit, unitPricePaise } = order.lines.find((line) => line.soLine === soLine);
      return {
        soLine,
        part,
        description,
        unit,
        qty: billable,
        unitPricePaise,
        amountPaise: multiplyPaise(unitPricePaise, billable),
        note: notes.join('; '),
      };
    });
  return {
    soNumber: order.soNumber,
    customerPo: order.customerPo,
    customer: { code: customer.code, name: customer.name, billingContact: customer.billingContact },
    allowPartialInvoices: customer.policy.allowPartialInvoices,
    warnings: result.warnings,
    lines,
    totalPaise: sumPaise(lines.map((line) => line.amountPaise)),
  };
}
