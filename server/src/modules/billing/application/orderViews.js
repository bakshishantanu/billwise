import { holdCodes } from './holdCodes.js';

/** Turns a loaded order into the shapes of `views.js`. */

/**
 * @typedef {import('./loadBillability.js').OrderWithBillability} OrderWithBillability
 * @typedef {{ suppliers: Map<string, string>, reps: Map<string, string> }} Names by supplier code and by user id
 */

/**
 * The name behind a code, or the code itself if nothing has it.
 * @param {Map<string, string>} names
 * @param {string} code
 */
const nameOf = (names, code) => names.get(code) ?? code;

/**
 * What the list and the order page both say about an order.
 * @param {OrderWithBillability} loaded
 * @param {Names} names
 */
const orderSummary = ({ order, result }, names) => ({
  soNumber: order.soNumber,
  customerPo: order.customerPo,
  rep: { id: order.repId, name: nameOf(names.reps, order.repId) },
  status: result.repStatus,
  warnings: result.warnings,
  totals: result.totals,
});

/**
 * @param {OrderWithBillability} loaded
 * @param {Names} names
 * @returns {import('./views.js').OrderListItem}
 */
export function orderListItem(loaded, names) {
  const { customer, poLines, result } = loaded;
  const supplierCodes = new Set(poLines.map((line) => line.supplierCode));
  return {
    ...orderSummary(loaded, names),
    customer: { code: customer.code, name: customer.name },
    suppliers: [...supplierCodes].toSorted().map((code) => ({ code, name: nameOf(names.suppliers, code) })),
    holdCodes: holdCodes(result),
  };
}

/**
 * @param {OrderWithBillability} loaded
 * @param {Names} names
 * @returns {import('./views.js').OrderView}
 */
export function orderView(loaded, names) {
  const { customer, result } = loaded;
  const { code, name, billingContact, policy } = customer;
  return {
    ...orderSummary(loaded, names),
    customer: { code, name, billingContact, policy },
    complete: result.complete,
    lines: result.lines.map((figures) => orderLineView(figures, loaded, names)),
  };
}

/**
 * @param {import('../domain/index.js').LineResult} figures
 * @param {OrderWithBillability} loaded
 * @param {Names} names
 * @returns {import('./views.js').OrderLineView}
 */
function orderLineView(figures, { order, poLines, invoices }, names) {
  const { soLine } = figures;
  const { part, description, unit, unitPricePaise, note } = order.lines.find((line) => line.soLine === soLine);
  return {
    ...figures,
    part,
    description,
    unit,
    unitPricePaise,
    lineNote: note,
    trace: {
      poLines: poLines.filter((line) => line.soLine === soLine).map((line) => tracePoLine(line, names)),
      invoiceLines: invoices.flatMap((invoice) => traceInvoiceLines(invoice, soLine)),
    },
  };
}

/**
 * @param {import('./loadBillability.js').ShippedPoLine} line
 * @param {Names} names
 * @returns {import('./views.js').TracePoLine}
 */
const tracePoLine = ({ poNumber, poLine, supplierCode, supplierPart, qty, uom, shipmentLines }, names) => ({
  poNumber,
  poLine,
  supplier: { code: supplierCode, name: nameOf(names.suppliers, supplierCode) },
  supplierPart,
  qty,
  uom,
  shipmentLines: shipmentLines.map((line) => ({
    id: line.id,
    fileName: line.fileName,
    rowNumber: line.rowNumber,
    shipmentId: line.shipmentId,
    shipDate: line.shipDate,
    carrier: line.carrier,
    tracking: line.tracking,
    partShipped: line.partShipped,
    qty: line.qty,
    uom: line.uom,
    counted: line.counted,
    duplicateOf: line.duplicateOf,
  })),
});

/**
 * @param {import('./ports.js').Invoice} invoice
 * @param {number} soLine
 * @returns {import('./views.js').TraceInvoiceLine[]}
 */
const traceInvoiceLines = ({ invoiceNumber, invoiceDate, lines }, soLine) =>
  lines
    .filter((line) => line.soLine === soLine)
    .map(({ qty, amountPaise, note }) => ({ invoiceNumber, invoiceDate, qty, amountPaise, note }));
