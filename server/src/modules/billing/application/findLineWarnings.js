/** @typedef {import('../../shipments/application/ports.js').LineWarning} LineWarning */

/** @type {Set<import('../domain/types.js').HoldCode | import('../domain/types.js').FlagCode>} */
const WARNING_CODES = new Set(['UNKNOWN_UOM', 'SUBSTITUTION_UNAPPROVED', 'CANCELLED_BUT_SHIPPED', 'OVER_SHIPPED']);

/**
 * Lets the import report say what the rules engine makes of a shipment file:
 * the problems on every SO line the file's counted rows belong to.
 * @param {{
 *   listSalesOrders: import('./ports.js').ListSalesOrders,
 *   loadBillability: import('./loadBillability.js').LoadBillability
 * }} deps
 * @returns {import('../../shipments/application/ports.js').FindLineWarnings}
 */
export function createFindLineWarnings({ listSalesOrders, loadBillability }) {
  return async (viewer, fileId) => {
    const orders = await loadBillability(await listSalesOrders(viewer));
    return orders.flatMap((loaded) =>
      loaded.result.lines.flatMap((line) => lineWarnings(loaded, line, fileId)),
    );
  };
}

/**
 * @param {import('./loadBillability.js').OrderWithBillability} loaded
 * @param {import('../domain/index.js').LineResult} line
 * @param {string} fileId
 * @returns {LineWarning[]}
 */
function lineWarnings({ order, poLines }, { soLine, holds, flags }, fileId) {
  const rowNumbers = poLines
    .filter((poLine) => poLine.soLine === soLine)
    .flatMap((poLine) => poLine.shipmentLines)
    .flatMap((row) => (row.counted && row.fileId === fileId ? [row.rowNumber] : []))
    .toSorted((a, b) => a - b);
  if (rowNumbers.length === 0) {
    return [];
  }
  return [...holds, ...flags].flatMap(({ code, explanation }) =>
    WARNING_CODES.has(code)
      ? [{ code, soNumber: order.soNumber, soLine, rowNumbers, explanation }]
      : [],
  );
}
