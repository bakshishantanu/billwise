import { poLineArrival } from '../domain/index.js';

/**
 * The figures of one SO line, with what was ordered.
 * @typedef {object} LineFigures
 * @property {number} soLine
 * @property {string} part
 * @property {string} description
 * @property {string} unit
 * @property {boolean} cancelled
 * @property {number} ordered
 * @property {number} shipped counted, in `unit`
 * @property {import('../domain/index.js').Hold[]} holds
 * @property {import('../domain/index.js').Flag[]} flags
 */

/**
 * A shipment row against a PO line, counted or a duplicate.
 * @typedef {object} ShipmentRow
 * @property {string} id
 * @property {string} fileName
 * @property {number} rowNumber
 * @property {string} shipmentId
 * @property {string} partShipped
 * @property {number} qty
 * @property {string} uom
 * @property {string} shipDate
 * @property {string} tracking
 * @property {{ fileName: string, rowNumber: number, shipmentId: string } | null} duplicateOf
 */

/**
 * @typedef {object} PoLineFigures
 * @property {string} poNumber
 * @property {number} poLine
 * @property {number} soLine
 * @property {string} supplierCode
 * @property {import('../domain/index.js').PoLineArrival} arrival what was ordered on this PO line and what arrived, in its own unit
 * @property {ShipmentRow[]} shipmentLines duplicates included, by file date, then row
 */

/**
 * @typedef {object} OrderFigures
 * @property {string} soNumber
 * @property {string} customerName
 * @property {LineFigures[]} lines
 * @property {PoLineFigures[]} poLines
 */

/** @typedef {(viewer: import('./ports.js').Viewer) => Promise<OrderFigures[]>} ListOrderFigures */

/**
 * Lets other modules read what the rules engine makes of every order the
 * viewer may see, line by line, with the PO lines and shipment rows behind it.
 * @param {{
 *   listSalesOrders: import('./ports.js').ListSalesOrders,
 *   loadBillability: import('./loadBillability.js').LoadBillability
 * }} deps
 * @returns {ListOrderFigures}
 */
export function createListOrderFigures({ listSalesOrders, loadBillability }) {
  return async (viewer) => {
    const loaded = await loadBillability(await listSalesOrders(viewer));
    return loaded.map(({ order, customer, poLines, result, conversions }) => ({
      soNumber: order.soNumber,
      customerName: customer.name,
      lines: result.lines.map((line) => {
        const ordered = order.lines.find((candidate) => candidate.soLine === line.soLine);
        if (!ordered) {
          // The engine answers for the order's own lines, so this can't happen.
          throw new Error(`${order.soNumber} has figures for line ${line.soLine}, which it does not have`);
        }
        return {
          soLine: line.soLine,
          part: ordered.part,
          description: ordered.description,
          unit: ordered.unit,
          cancelled: ordered.status === 'cancelled',
          ordered: line.ordered,
          shipped: line.shipped,
          holds: line.holds,
          flags: line.flags,
        };
      }),
      poLines: poLines.map(({ poNumber, poLine, soLine, supplierCode, part, qty, uom, shipmentLines }) => ({
        poNumber,
        poLine,
        soLine,
        supplierCode,
        arrival: poLineArrival({ poLine: { part, qty, uom }, rows: shipmentLines, conversions }),
        shipmentLines: shipmentLines.map(toShipmentRow),
      })),
    }));
  };
}

/**
 * @param {import('../../shipments/application/findShipmentLines.js').ShipmentLine} line
 * @returns {ShipmentRow}
 */
const toShipmentRow = ({ id, fileName, rowNumber, shipmentId, partShipped, qty, uom, shipDate, tracking, duplicateOf }) => ({
  id,
  fileName,
  rowNumber,
  shipmentId,
  partShipped,
  qty,
  uom,
  shipDate,
  tracking,
  duplicateOf,
});
