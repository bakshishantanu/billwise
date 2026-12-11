/**
 * Money in integer paise (1 rupee = 100 paise). Amounts are never floats:
 * decimal text is split at the point, never `parseFloat × 100` (design §6.3).
 */

const DECIMAL_RUPEES = /^(\d+)(?:\.(\d{1,2}))?$/;

/**
 * Reads a decimal rupee amount such as "9450.5" or "28500" as paise.
 * @param {string} text
 * @returns {number} paise
 * @throws {RangeError} when the text is not a non-negative amount with at most two decimals
 */
export function parsePaise(text) {
  const match = DECIMAL_RUPEES.exec(String(text).trim());
  if (!match) {
    throw new RangeError(`Not a money amount: "${text}"`);
  }
  const [, rupees, fraction = ''] = match;
  const paise = Number(rupees) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError(`Money amount too large: "${text}"`);
  }
  return paise;
}

/**
 * @param {number} unitPaise
 * @param {number} qty a whole quantity
 * @returns {number} paise
 */
export function multiplyPaise(unitPaise, qty) {
  if (!Number.isInteger(qty)) {
    throw new RangeError(`Quantity must be a whole number: ${qty}`);
  }
  return unitPaise * qty;
}

/**
 * A unit price times a fractional quantity `numerator / denominator`,
 * rounded to the nearest paisa (e.g. 1.5 boxes at ₹100.00 → 15,000).
 * @param {number} unitPaise
 * @param {number} numerator whole
 * @param {number} denominator whole, above 0
 * @returns {number} paise
 */
export function scalePaise(unitPaise, numerator, denominator) {
  return Math.round(multiplyPaise(unitPaise, numerator) / denominator);
}

/**
 * @param {number} a paise
 * @param {number} b paise
 * @returns {number} paise
 */
export function addPaise(a, b) {
  return a + b;
}

/**
 * @param {Iterable<number>} amounts paise
 * @returns {number} paise
 */
export function sumPaise(amounts) {
  let total = 0;
  for (const amount of amounts) {
    total = addPaise(total, amount);
  }
  return total;
}

/**
 * Indian digit grouping: the last three digits, then pairs (11,77,200).
 * @param {string} digits
 */
function groupIndian(digits) {
  if (digits.length <= 3) {
    return digits;
  }
  const head = digits.slice(0, -3);
  const pairs = head.replaceAll(/\B(?=(\d{2})+$)/g, ',');
  return `${pairs},${digits.slice(-3)}`;
}

/**
 * Formats paise as Indian rupees, e.g. 117720000 → "₹11,77,200.00".
 * @param {number} paise
 * @returns {string}
 */
export function formatInr(paise) {
  const sign = paise < 0 ? '-' : '';
  const absolute = Math.abs(paise);
  const rupees = Math.trunc(absolute / 100);
  const fraction = String(absolute % 100).padStart(2, '0');
  return `${sign}₹${groupIndian(String(rupees))}.${fraction}`;
}
