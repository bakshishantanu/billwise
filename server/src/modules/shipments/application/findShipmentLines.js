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
   * @returns {Promise<ShipmentLine[]>}
   */
  return async (poLines) => {
    const found = await lines.findByPoLines(poLines);
    const byId = new Map(found.map((line) => [line.id, line]));
    return found.map(({ matchStatus, duplicateOf, ...line }) => {
      // A duplicate repeats the PO line too, so the original is among the lines found.
      const original = duplicateOf ? byId.get(duplicateOf) : undefined;
      return {
        ...line,
        counted: matchStatus === 'matched' && duplicateOf === null,
        duplicateOf: original
          ? { fileName: original.fileName, rowNumber: original.rowNumber, shipmentId: original.shipmentId }
          : null,
      };
    });
  };
}
