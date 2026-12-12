/**
 * Which stored shipment lines count, seen as of a day. Import settles it for
 * today (`classifyShipmentLines`): of the lines for one shipment, the first one
 * uploaded counts. That line can be in a later-dated file than its repeats, so
 * on an earlier day it wasn't there yet, and one of the repeats counts instead.
 */

/**
 * @typedef {object} StoredLine
 * @property {string} id
 * @property {string} fileDate ISO day
 * @property {'matched' | 'unmatched'} matchStatus
 * @property {string | null} duplicateOf id of the counted line this one repeats
 */

/**
 * @template {StoredLine} L
 * @param {L[]} lines every line of each shipment among them; when the line that
 *   counts today is in a later file, the first of its repeats here counts
 * @param {string} [asOf] ISO day; lines in files dated after it are left out
 * @returns {Array<L & { counted: boolean, original: L | null }>} in the order given;
 *   `original` is the counted line a duplicate repeats
 */
export function countAsOf(lines, asOf) {
  const known = asOf === undefined ? lines : lines.filter((line) => line.fileDate <= asOf);
  /** @type {Map<string, L>} shipment → its original on that day */
  const originals = new Map();
  for (const line of known) {
    if (line.duplicateOf === null || !originals.has(line.duplicateOf)) {
      originals.set(shipmentOf(line), line);
    }
  }
  return known.map((line) => {
    const original = originals.get(shipmentOf(line));
    return original === line
      ? { ...line, counted: line.matchStatus === 'matched', original: null }
      : { ...line, counted: false, original };
  });
}

/**
 * Names a shipment by the line that counts for it today.
 * @param {StoredLine} line
 */
const shipmentOf = ({ id, duplicateOf }) => duplicateOf ?? id;
