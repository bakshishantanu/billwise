import { dedupeKey, normalisePart } from './shipmentLine.js';

/**
 * The one place that decides which shipment lines of a file count (PRD §6.1,
 * design §7.3 step 5):
 * - a line on an unknown PO line is an unmatched shipment line;
 * - a matched line whose dedupe key equals an earlier counted line (in an
 *   earlier file, or earlier in this file) is a duplicate shipment line: kept,
 *   pointing at the original through `duplicateOf`, never counted;
 * - every other line is a counted shipment line.
 */

/**
 * A parsed, valid line of a shipment file. `id` is chosen by the caller (e.g.
 * an ObjectId made before insert) so a duplicate can point at its original.
 * @typedef {import('./shipmentLine.js').DedupeFields & {
 *   id: string, rowNumber: number, uom: string, shipmentId?: string
 * }} ParsedShipmentLine
 */

/**
 * @typedef {object} Classification
 * @property {string} dedupeKey
 * @property {string} normalisedPart part without the supplier's prefix
 * @property {'matched' | 'unmatched'} matchStatus
 * @property {string | null} duplicateOf id of the counted line this one repeats
 * @property {boolean} counted matched and not a duplicate
 * @property {boolean} duplicateWarning the warning sign for the import report:
 *   shipped before the file date, with a tracking number seen in an earlier file
 */

/** @param {{ supplier: string, tracking: string }} line */
const trackingKey = (line) => `${line.supplier.trim().toUpperCase()}|${line.tracking.trim().toUpperCase()}`;

/**
 * @template {ParsedShipmentLine} L
 * @param {object} input
 * @param {string} input.fileDate ISO date of the file being imported
 * @param {string} input.partPrefix the file's supplier prefix ("" for none)
 * @param {L[]} input.lines this file's lines, in file order
 * @param {Iterable<import('./shipmentLine.js').DedupeFields & { id: string }>} input.previous
 *   counted lines from earlier files
 * @param {(poNumber: string, poLine: number) => boolean} input.isKnownPoLine
 * @returns {Array<L & Classification>}
 */
export function classifyShipmentLines({ fileDate, partPrefix, lines, previous, isKnownPoLine }) {
  /** @type {Map<string, string>} dedupe key → id of the counted line */
  const countedIds = new Map();
  const earlierTracking = new Set();
  for (const earlier of previous) {
    countedIds.set(dedupeKey(earlier), earlier.id);
    earlierTracking.add(trackingKey(earlier));
  }

  return lines.map((line) => {
    const key = dedupeKey(line);
    const matched = isKnownPoLine(line.poNumber, line.poLine);
    const duplicateOf = matched ? (countedIds.get(key) ?? null) : null;
    const counted = matched && duplicateOf === null;
    if (counted) {
      countedIds.set(key, line.id);
    }
    return {
      ...line,
      dedupeKey: key,
      normalisedPart: normalisePart(line.partShipped, partPrefix),
      matchStatus: matched ? 'matched' : 'unmatched',
      duplicateOf,
      counted,
      duplicateWarning: line.shipDate < fileDate && earlierTracking.has(trackingKey(line)),
    };
  });
}
