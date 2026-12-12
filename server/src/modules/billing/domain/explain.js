import { formatInr } from './money.js';

/**
 * Plain-language sentences for holds, flags and warnings (design §7.1
 * "Explanations"). Pure templates: facts in, one sentence (or two) out.
 */

/**
 * @typedef {import('./types.js').HoldCode} HoldCode
 * @typedef {import('./types.js').FlagCode} FlagCode
 * @typedef {import('./types.js').RepStatusCode} RepStatusCode
 * @typedef {import('./types.js').LineStatus} LineStatus
 */

/**
 * The facts each template needs.
 * @typedef {object} ExplainFacts
 * @property {{ customerName: string, heldQty: number, heldItem: string,
 *   missing: Array<{ soLine: number, qty: number, item: string }>, amountWhenCompletePaise: number }} HELD_CUSTOMER_POLICY
 * @property {{ qty: number, unit: string | null, orderedPart: string, shippedParts: string[] }} SUBSTITUTION_UNAPPROVED unit null = the SO unit
 * @property {{ shipped: Array<{ unit: string, qty: number }>, unit: string, part: string }} UNKNOWN_UOM
 * @property {{ soLine: number, qty: number, unit: string | null, item: string }} CANCELLED_BUT_SHIPPED unit null = the SO unit
 * @property {{ shippedQty: number, shippedUnit: string, qty: number, unit: string,
 *   rule: { fromUnit: string, toUnit: string, factor: number } }} UOM_CONVERTED
 * @property {{ qty: number, orderedPart: string, substitutePart: string }} SUBSTITUTION_APPROVED
 * @property {{ shipped: number, ordered: number }} OVER_SHIPPED
 * @property {{ qty: number, tracking: string }} DUPLICATE_SHIPMENT_IGNORED
 * @property {{ customerName: string }} MISSING_BILLING_CONTACT
 * @property {{ qty: number }} DUPLICATE_COUNTED
 * @property {{ qty: number, soLine: number }} CANCELLED_BILLED
 * @property {{ qty: number, orderedPart: string }} UNAPPROVED_SUBSTITUTE_BILLED
 * @property {{ qty: number }} POLICY_HOLD_BILLED
 * @property {{ qty: number, orderedPart: string }} SUBSTITUTE_MISSED
 * @property {{ shippedQty: number, convertedQty: number, unit: string }} UNIT_NOT_CONVERTED
 */

/**
 * The short name of an item: its description up to the first comma
 * ("Chromebook 14″, 8 GB RAM" → "Chromebook 14″").
 * @param {string} description
 * @returns {string}
 */
export function itemName(description) {
  return description.split(',')[0].trim();
}

/**
 * The note an invoice line carries for an approved substitute, so it matches
 * what the customer's receiving desk logged (PRD §6.2).
 * @param {string} orderedPart
 * @param {string} substitutePart
 * @returns {string}
 */
export function substitutionNote(orderedPart, substitutePart) {
  return `ordered ${orderedPart}, shipped approved substitute ${substitutePart}`;
}

/**
 * "a", "a and b", "a, b and c".
 * @param {string[]} parts
 */
function listOf(parts) {
  return parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

/**
 * "4 ×" in the SO unit, "4 PK of" in any other unit.
 * @param {number} qty
 * @param {string | null} unit null for the SO unit
 */
const quantityOf = (qty, unit) => (unit ? `${qty} ${unit} of` : `${qty} ×`);

/** @param {number} qty */
const unitsWord = (qty) => (qty === 1 ? 'unit' : 'units');

/** @type {{ [K in keyof ExplainFacts]: (facts: ExplainFacts[K]) => string }} */
const TEMPLATES = {
  HELD_CUSTOMER_POLICY: ({ customerName, heldQty, heldItem, missing, amountWhenCompletePaise }) => {
    const several = missing.length > 1;
    const lines = listOf(missing.map((line) => `${line.soLine} (${line.qty} × ${line.item})`));
    const numbers = listOf(missing.map((line) => String(line.soLine)));
    return (
      `${customerName} does not accept partial invoices. ` +
      `${several ? 'Lines' : 'Line'} ${lines} ${several ? 'have' : 'has'} not shipped yet, ` +
      `so the ${heldQty} × ${heldItem} already shipped ${heldQty === 1 ? 'is' : 'are'} held. ` +
      `${formatInr(amountWhenCompletePaise)} will become billable as one invoice once ` +
      `${several ? 'lines' : 'line'} ${numbers} ship${several ? '' : 's'}.`
    );
  },
  SUBSTITUTION_UNAPPROVED: ({ qty, unit, orderedPart, shippedParts }) =>
    `${quantityOf(qty, unit)} ${listOf(shippedParts)} shipped instead of the ordered ${orderedPart}, ` +
    "and no substitution approval is on record. Record the customer's approval to bill it, or arrange a return.",
  UNKNOWN_UOM: ({ shipped, unit, part }) => {
    const units = [...new Set(shipped.map((entry) => entry.unit))];
    return (
      `${listOf(shipped.map((entry) => `${entry.qty} ${entry.unit}`))} shipped, ` +
      `but there is no whole-number rule to turn ${listOf(units)} into ${unit} for ${part}. ` +
      'Add a unit conversion to bill it.'
    );
  },
  CANCELLED_BUT_SHIPPED: ({ soLine, qty, unit, item }) =>
    `Line ${soLine} was cancelled, but the supplier shipped ${quantityOf(qty, unit)} ${item}. ` +
    'It must never be billed; purchasing should arrange a return.',
  UOM_CONVERTED: ({ shippedQty, shippedUnit, qty, unit, rule }) =>
    `Shipped ${shippedQty} ${shippedUnit}, counted as ${qty} ${unit} (1 ${rule.fromUnit} = ${rule.factor} ${rule.toUnit}).`,
  SUBSTITUTION_APPROVED: ({ qty, orderedPart, substitutePart }) =>
    `Ordered ${orderedPart}, shipped approved substitute ${substitutePart} (${qty}). The invoice line will say so.`,
  OVER_SHIPPED: ({ shipped, ordered }) =>
    `${shipped} shipped against ${ordered} ordered. Only ${ordered} can be billed; ` +
    `purchasing should sort out the extra ${shipped - ordered} with the supplier.`,
  DUPLICATE_SHIPMENT_IGNORED: ({ qty, tracking }) =>
    `A resent row for ${qty} units with tracking ${tracking} repeats a shipment already counted, so it was ignored.`,
  MISSING_BILLING_CONTACT: ({ customerName }) =>
    `${customerName} has no billing contact on file. Invoicing is allowed, but find out who should receive the invoice.`,
  // Why the legacy sheet differs, in the sheet's terms.
  DUPLICATE_COUNTED: ({ qty }) => `The sheet counted ${qty} resent ${unitsWord(qty)} again.`,
  CANCELLED_BILLED: ({ qty, soLine }) =>
    `The sheet bills ${qty} ${unitsWord(qty)} on line ${soLine}, which was cancelled.`,
  UNAPPROVED_SUBSTITUTE_BILLED: ({ qty, orderedPart }) =>
    `The sheet bills ${qty} ${unitsWord(qty)} of a part shipped instead of ${orderedPart} without an approval.`,
  POLICY_HOLD_BILLED: ({ qty }) =>
    `The sheet bills ${qty} ${unitsWord(qty)} that ${qty === 1 ? 'is' : 'are'} held until the whole order ships.`,
  SUBSTITUTE_MISSED: ({ qty, orderedPart }) =>
    `The sheet left out ${qty} ${unitsWord(qty)} of an approved substitute for ${orderedPart}.`,
  UNIT_NOT_CONVERTED: ({ shippedQty, convertedQty, unit }) =>
    `The sheet counted ${shippedQty} ${unit}, but the ${shippedQty} ${shippedQty === 1 ? 'pack' : 'packs'} shipped ` +
    `${shippedQty === 1 ? 'holds' : 'hold'} ${convertedQty} ${unit}.`,
};

/**
 * @template {keyof ExplainFacts} K
 * @param {K} code a hold, flag or warning code
 * @param {ExplainFacts[K]} facts
 * @returns {string}
 */
export function explain(code, facts) {
  return TEMPLATES[code](facts);
}

/** @type {Record<RepStatusCode, string>} */
const REP_LABELS = {
  WAITING_ON_SUPPLIER: 'Waiting on supplier',
  PARTLY_SHIPPED: 'Partly shipped',
  READY_TO_BILL: 'Ready to bill',
  BILLED: 'Billed',
  ON_HOLD: 'On hold',
  CANCELLED: 'Cancelled',
};

/** Every rep status code there is. */
export const REP_STATUS_CODES = Object.keys(REP_LABELS);

/** @type {Partial<Record<LineStatus, string>>} */
const HOLD_REASONS = {
  HELD_CUSTOMER_POLICY: 'waiting for the whole order',
  SUBSTITUTION_UNAPPROVED: 'wrong part shipped',
  UNKNOWN_UOM: 'unit not recognised',
};

/**
 * @param {RepStatusCode} code
 * @param {LineStatus} [reason] the hold behind ON_HOLD
 * @returns {string} e.g. "On hold (wrong part shipped)"
 */
export function repStatusLabel(code, reason) {
  const reasonText = reason ? HOLD_REASONS[reason] : undefined;
  return reasonText ? `${REP_LABELS[code]} (${reasonText})` : REP_LABELS[code];
}
