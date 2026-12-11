/**
 * Pure rules about one shipment line: how to recognise a duplicate shipment
 * line and how to read a supplier's part number (PRD §6.1, design §7.1 step 2).
 */

/**
 * The fields that identify a physical shipment, whatever shipment id the
 * supplier gave the row.
 * @typedef {object} DedupeFields
 * @property {string} supplier
 * @property {string} tracking
 * @property {string} poNumber
 * @property {number} poLine
 * @property {string} partShipped
 * @property {number} qty
 * @property {string} shipDate ISO date, YYYY-MM-DD
 */

/** @param {string} value */
const canonical = (value) => value.trim().toUpperCase();

/**
 * The duplicate key: `supplier|tracking|poNumber|poLine|partShipped|qty|shipDate`.
 * Deliberately not the shipment id: an outage resend reuses everything else
 * under a new id. Text fields are trimmed and upper-cased so stray spaces or
 * case changes in a resend don't hide it.
 * @param {DedupeFields} line
 * @returns {string}
 */
export function dedupeKey(line) {
  return [
    canonical(line.supplier),
    canonical(line.tracking),
    canonical(line.poNumber),
    line.poLine,
    canonical(line.partShipped),
    line.qty,
    line.shipDate.trim(),
  ].join('|');
}

/**
 * The supplier and tracking number of a line, cleaned like the dedupe key.
 * Used for the duplicate warning sign: a tracking number already seen.
 * @param {{ supplier: string, tracking: string }} line
 * @returns {string}
 */
export function trackingKey(line) {
  return `${canonical(line.supplier)}|${canonical(line.tracking)}`;
}

/**
 * The part number as Meridian writes it: trimmed, upper-cased and without
 * the supplier's prefix (e.g. "VG-CEN-MINI" from Vega → "CEN-MINI").
 * @param {string} partShipped
 * @param {string} partPrefix the supplier's prefix, "" when it has none
 * @returns {string}
 */
export function normalisePart(partShipped, partPrefix) {
  const part = canonical(partShipped);
  const prefix = canonical(partPrefix);
  return prefix && part.startsWith(prefix) ? part.slice(prefix.length) : part;
}
