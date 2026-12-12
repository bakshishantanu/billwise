import { multiplyPaise, sumPaise } from '../domain/index.js';

/** Turns loaded orders and stored invoices into the invoice shapes of `views.js`. */

/** @typedef {import('./loadBillability.js').OrderWithBillability} OrderWithBillability */

/** @typedef {import('./ports.js').Invoice} Invoice */

/**
 * The lines an invoice for these quantities would have. Everything but the
 * quantity comes from the order and its figures.
 * @param {OrderWithBillability} loaded
 * @param {Array<{ soLine: number, qty: number }>} quantities
 * @returns {import('./views.js').InvoiceLineView[]} in SO-line order
 */
export function invoiceLines({ order, result }, quantities) {
  const qtyOf = new Map(quantities.map(({ soLine, qty }) => [soLine, qty]));
  return order.lines
    .filter(({ soLine }) => qtyOf.has(soLine))
    .map(({ soLine, part, description, unit, unitPricePaise }) => {
      const qty = qtyOf.get(soLine);
      const { notes } = result.lines.find((line) => line.soLine === soLine);
      const amountPaise = multiplyPaise(unitPricePaise, qty);
      return { soLine, part, description, unit, qty, unitPricePaise, amountPaise, note: notes.join('; ') };
    });
}

/**
 * What can be invoiced now: every billable line at its full quantity.
 * @param {OrderWithBillability} loaded
 */
export const billableQuantities = ({ result }) =>
  result.lines.filter((line) => line.billable > 0).map(({ soLine, billable }) => ({ soLine, qty: billable }));

/** @param {Array<{ amountPaise: number }>} lines */
export const totalOf = (lines) => sumPaise(lines.map((line) => line.amountPaise));

/**
 * The invoice that could be created for an order now.
 * @param {OrderWithBillability} loaded
 * @returns {import('./views.js').InvoicePreview}
 */
export function invoicePreview(loaded) {
  const { order, customer, result } = loaded;
  const lines = invoiceLines(loaded, billableQuantities(loaded));
  return {
    soNumber: order.soNumber,
    customerPo: order.customerPo,
    customer: { code: customer.code, name: customer.name, billingContact: customer.billingContact },
    allowPartialInvoices: customer.policy.allowPartialInvoices,
    warnings: result.warnings,
    lines,
    totalPaise: totalOf(lines),
  };
}

/**
 * @param {Invoice} invoice
 * @param {{ code: string, name: string }} customer
 * @returns {import('./views.js').InvoiceListItem}
 */
export const invoiceListItem = ({ invoiceNumber, invoiceDate, soNumber, customerPo, totalPaise }, { code, name }) => ({
  invoiceNumber,
  invoiceDate,
  soNumber,
  customerPo,
  customer: { code, name },
  totalPaise,
});

/**
 * @param {Invoice} invoice
 * @param {Pick<OrderWithBillability, 'order' | 'customer'>} loaded the invoice's order
 * @returns {import('./views.js').InvoiceView}
 */
export const invoiceView = (invoice, { order, customer }) => ({
  ...invoiceListItem(invoice, customer),
  lines: invoice.lines.map(({ soLine, qty, unitPricePaise, amountPaise, note }) => {
    const { part, description, unit } = order.lines.find((line) => line.soLine === soLine);
    return { soLine, part, description, unit, qty, unitPricePaise, amountPaise, note };
  }),
});
