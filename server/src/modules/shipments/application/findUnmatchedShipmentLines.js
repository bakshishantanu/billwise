/** @typedef {import('./ports.js').UnmatchedShipmentLine} UnmatchedShipmentLine */

/**
 * Lets other modules read the shipment lines that name no known PO line. No
 * sales order leads to them, so the rules engine never sees them.
 * @param {{ lines: Pick<import('./ports.js').ShipmentLines, 'findUnmatched'> }} ports
 * @returns {() => Promise<UnmatchedShipmentLine[]>} by file date, then row
 */
export function createFindUnmatchedShipmentLines({ lines }) {
  return () => lines.findUnmatched();
}
