/**
 * Port: where purchase orders are kept.
 * @typedef {object} PurchaseOrders
 * @property {(poNumbers: string[]) => Promise<Array<{ poNumber: string, lines: Array<{ poLine: number }> }>>} findByNumbers
 */

/**
 * Lets other modules ask whether PO lines exist. Loads the given purchase
 * orders once and answers from memory, always on the exact (PO number, PO
 * line) pair.
 * @param {{ purchaseOrders: PurchaseOrders }} ports
 */
export function createFindPoLines({ purchaseOrders }) {
  return async (/** @type {string[]} */ poNumbers) => {
    const orders = await purchaseOrders.findByNumbers(poNumbers);
    const linesByPo = new Map(orders.map((po) => [po.poNumber, new Set(po.lines.map((line) => line.poLine))]));
    /**
     * @param {string} poNumber
     * @param {number} poLine
     */
    return (poNumber, poLine) => linesByPo.get(poNumber)?.has(poLine) ?? false;
  };
}
