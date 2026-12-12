import { countAsOf } from '../domain/countAsOf.js';

/**
 * @typedef {import('./ports.js').StoredShipmentLine} StoredShipmentLine
 * @typedef {Omit<StoredShipmentLine, 'matchStatus' | 'duplicateOf'> & {
 *   counted: boolean,
 *   duplicateOf: { fileName: string, rowNumber: number, shipmentId: string } | null
 * }} ShipmentLine `counted` is false for a line that must not be billed
 */

/**
 * Lets other modules read every shipment line of a set of PO lines, duplicates
 * included, in file-date then row order.
 * @param {{ lines: Pick<import('./ports.js').ShipmentLines, 'findByPoLines'> }} ports
 */
export function createFindShipmentLines({ lines }) {
  /**
   * @param {Array<{ poNumber: string, poLine: number }>} poLines
   * @param {{ asOf?: string }} [options] with `asOf` (ISO day), what was known
   *   from the files dated on or before it
   * @returns {Promise<ShipmentLine[]>}
   */
  return async (poLines, { asOf } = {}) => {
    // A duplicate repeats the PO line too, so every line of a shipment is found.
    const found = await lines.findByPoLines(poLines);
    return countAsOf(found, asOf).map(({ matchStatus, original, ...line }) => ({
      ...line,
      duplicateOf: original && {
        fileName: original.fileName,
        rowNumber: original.rowNumber,
        shipmentId: original.shipmentId,
      },
    }));
  };
}
