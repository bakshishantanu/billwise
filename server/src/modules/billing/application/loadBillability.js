import { computeOrderBillability, explain } from '../domain/index.js';

/**
 * @typedef {import('../../orders/application/readSalesOrders.js').SalesOrder} SalesOrder
 * @typedef {import('../../orders/application/findPoLines.js').PoLine} PoLine
 * @typedef {import('../../catalog/application/findCustomers.js').Customer} Customer
 * @typedef {import('../../catalog/application/listUnitConversions.js').UnitConversion} UnitConversion
 * @typedef {import('../../shipments/application/findShipmentLines.js').ShipmentLine} ShipmentLine
 * @typedef {import('../../substitutions/application/findApprovals.js').Approval} Approval
 * @typedef {import('./ports.js').Invoice} Invoice
 * @typedef {import('../domain/index.js').OrderBillability} OrderBillability
 */

/**
 * A PO line with every shipment line against it, duplicates included.
 * @typedef {PoLine & { shipmentLines: ShipmentLine[] }} ShippedPoLine
 */

/**
 * A sales order, everything its figures came from, and the figures.
 * @typedef {object} OrderWithBillability
 * @property {SalesOrder} order
 * @property {Customer} customer
 * @property {ShippedPoLine[]} poLines
 * @property {Invoice[]} invoices
 * @property {OrderBillability} result
 */

/** @typedef {ReturnType<typeof createLoadBillability>} LoadBillability */

/**
 * The only path from the database to billable figures. Reads everything the
 * rules engine needs for a set of sales orders in a fixed number of queries,
 * and computes the figures afresh each time: none are stored (ADR-0006).
 * @param {{
 *   findCustomers: (codes: string[]) => Promise<Map<string, Customer>>,
 *   findPoLines: (soNumbers: string[]) => Promise<PoLine[]>,
 *   findShipmentLines: (poLines: PoLine[]) => Promise<ShipmentLine[]>,
 *   findApprovals: (soNumbers: string[]) => Promise<Approval[]>,
 *   listUnitConversions: () => Promise<UnitConversion[]>,
 *   invoices: import('./ports.js').Invoices
 * }} ports
 */
export function createLoadBillability(ports) {
  /**
   * @param {SalesOrder[]} orders
   * @param {{ asOf?: string }} [options] with `asOf` (ISO day), leaves out shipment files
   *   and invoices dated after it; customer policy and approvals are always today's (ADR-0007)
   * @returns {Promise<OrderWithBillability[]>} in the order given
   */
  return async (orders, { asOf } = {}) => {
    /** @param {string} day */
    const isInPeriod = (day) => asOf === undefined || day <= asOf;
    const soNumbers = orders.map((order) => order.soNumber);
    const [customers, poLines, approvals, conversions, invoices] = await Promise.all([
      ports.findCustomers([...new Set(orders.map((order) => order.customerCode))]),
      ports.findPoLines(soNumbers),
      ports.findApprovals(soNumbers),
      ports.listUnitConversions(),
      ports.invoices.findBySalesOrders(soNumbers),
    ]);
    const shipmentLines = await ports.findShipmentLines(poLines);
    const shipmentLinesByPoLine = Map.groupBy(
      shipmentLines.filter((line) => isInPeriod(line.fileDate)),
      poLineKey,
    );
    const poLinesByOrder = Map.groupBy(
      poLines.map((line) => ({ ...line, shipmentLines: shipmentLinesByPoLine.get(poLineKey(line)) ?? [] })),
      bySoNumber,
    );
    const approvalsByOrder = Map.groupBy(approvals, bySoNumber);
    const invoicesByOrder = Map.groupBy(
      invoices.filter((invoice) => isInPeriod(invoice.invoiceDate)),
      bySoNumber,
    );

    return orders.map((order) => {
      const { soNumber } = order;
      const customer = customers.get(order.customerCode);
      if (!customer) {
        throw new Error(`Sales order ${soNumber} names customer ${order.customerCode}, which does not exist`);
      }
      return withFigures({
        order,
        customer,
        poLines: poLinesByOrder.get(soNumber) ?? [],
        invoices: invoicesByOrder.get(soNumber) ?? [],
        approvals: approvalsByOrder.get(soNumber) ?? [],
        conversions,
      });
    });
  };
}

/** @param {{ poNumber: string, poLine: number }} line */
const poLineKey = ({ poNumber, poLine }) => `${poNumber}|${poLine}`;

/** @param {{ soNumber: string }} record */
const bySoNumber = ({ soNumber }) => soNumber;

/**
 * @param {Omit<OrderWithBillability, 'result'> & { approvals: Approval[], conversions: UnitConversion[] }} facts
 * @returns {OrderWithBillability}
 */
function withFigures({ order, customer, poLines, invoices, approvals, conversions }) {
  const result = computeOrderBillability({
    order,
    customer,
    poLines,
    shipmentLines: poLines.flatMap((poLine) => poLine.shipmentLines).filter((line) => line.counted),
    invoiceLines: invoices.flatMap(({ soNumber, lines }) => lines.map((line) => ({ ...line, soNumber }))),
    approvals,
    conversions,
  });
  return { order, customer, poLines, invoices, result: withDuplicateFlags(result, poLines) };
}

/**
 * The engine never sees duplicates, so their flags are added here: one on the
 * SO line for each duplicate shipment line.
 * @param {OrderBillability} result
 * @param {ShippedPoLine[]} poLines
 * @returns {OrderBillability}
 */
function withDuplicateFlags(result, poLines) {
  return {
    ...result,
    lines: result.lines.map((line) => {
      const duplicates = poLines
        .filter((poLine) => poLine.soLine === line.soLine)
        .flatMap((poLine) => poLine.shipmentLines)
        .filter((shipmentLine) => shipmentLine.duplicateOf);
      return { ...line, flags: [...line.flags, ...duplicates.map(duplicateFlag)] };
    }),
  };
}

/**
 * @param {ShipmentLine} shipmentLine
 * @returns {import('../domain/index.js').Flag}
 */
const duplicateFlag = ({ qty, tracking }) => ({
  code: 'DUPLICATE_SHIPMENT_IGNORED',
  qty,
  explanation: explain('DUPLICATE_SHIPMENT_IGNORED', { qty, tracking }),
});
