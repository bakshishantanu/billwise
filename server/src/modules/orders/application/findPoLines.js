/**
 * A PO line with its purchase order. Carries no unit cost: what Meridian pays
 * suppliers never leaves this module.
 * @typedef {object} PoLine
 * @property {string} poNumber
 * @property {number} poLine
 * @property {string} supplierCode
 * @property {string} soNumber
 * @property {number} soLine
 * @property {string} supplierPart
 * @property {string} part
 * @property {number} qty
 * @property {string} uom
 */

/**
 * Port: where purchase orders are kept.
 * @typedef {object} PurchaseOrders
 * @property {(supplier: string, poNumbers: string[]) =>
 *   Promise<Array<{ poNumber: string, lines: Array<{ poLine: number }> }>>} findOfSupplier
 * @property {(soNumbers: string[]) => Promise<PoLine[]>} findLinesOfSalesOrders by PO number, then PO line
 */

/**
 * Lets other modules ask whether PO lines exist for a supplier; another
 * supplier's are unknown. Loads the given purchase orders once and answers from
 * memory, always on the exact (PO number, PO line) pair.
 * @param {{ purchaseOrders: PurchaseOrders }} ports
 */
export function createFindPoLines({ purchaseOrders }) {
  return async (/** @type {string} */ supplier, /** @type {string[]} */ poNumbers) => {
    const orders = await purchaseOrders.findOfSupplier(supplier, poNumbers);
    const linesByPo = new Map(orders.map((po) => [po.poNumber, new Set(po.lines.map((line) => line.poLine))]));
    /**
     * @param {string} poNumber
     * @param {number} poLine
     */
    return (poNumber, poLine) => linesByPo.get(poNumber)?.has(poLine) ?? false;
  };
}

/**
 * Lets other modules read the PO lines behind a set of sales orders.
 * @param {{ purchaseOrders: PurchaseOrders }} ports
 */
export function createFindPoLinesOfSalesOrders({ purchaseOrders }) {
  return (/** @type {string[]} */ soNumbers) => purchaseOrders.findLinesOfSalesOrders(soNumbers);
}
