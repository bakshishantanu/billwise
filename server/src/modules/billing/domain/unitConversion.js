/**
 * Turning a shipped quantity into the SO line's unit (R5).
 * A rule says 1 `fromUnit` = `factor` × `toUnit`; it can be read backwards
 * (an order in BX, a shipment in EA). Part-specific rules win over generic
 * ones (`part: null`). Factors are whole numbers.
 */

/**
 * @typedef {object} UnitConversion
 * @property {string | null} part the ordered part it applies to; null for any part
 * @property {string} fromUnit
 * @property {string} toUnit
 * @property {number} factor
 */

/**
 * @typedef {{ ok: true, qty: number, rule: UnitConversion | null }
 *   | { ok: false, reason: 'NO_RULE' }
 *   | { ok: false, reason: 'NOT_WHOLE', rule: UnitConversion }} ConversionResult
 */

/** @param {string} unit */
const unitKey = (unit) => unit.trim().toUpperCase();

/**
 * @param {UnitConversion[]} rules
 * @param {string} from
 * @param {string} to
 * @returns {{ rule: UnitConversion, multiply: boolean } | null}
 */
function findRule(rules, from, to) {
  for (const rule of rules) {
    const ruleFrom = unitKey(rule.fromUnit);
    const ruleTo = unitKey(rule.toUnit);
    if (ruleFrom === from && ruleTo === to) {
      return { rule, multiply: true };
    }
    if (ruleFrom === to && ruleTo === from) {
      return { rule, multiply: false };
    }
  }
  return null;
}

/**
 * @param {object} input
 * @param {number} input.qty quantity in `fromUnit`
 * @param {string} input.fromUnit the unit it shipped in
 * @param {string} input.toUnit the SO line's unit
 * @param {string} input.part the ordered part
 * @param {UnitConversion[]} input.conversions
 * @returns {ConversionResult}
 */
export function convertQuantity({ qty, fromUnit, toUnit, part, conversions }) {
  const from = unitKey(fromUnit);
  const to = unitKey(toUnit);
  if (from === to) {
    return { ok: true, qty, rule: null };
  }
  const found =
    findRule(conversions.filter((rule) => rule.part === part), from, to) ??
    findRule(conversions.filter((rule) => rule.part === null), from, to);
  if (!found) {
    return { ok: false, reason: 'NO_RULE' };
  }
  const converted = found.multiply ? qty * found.rule.factor : qty / found.rule.factor;
  if (!Number.isInteger(converted)) {
    return { ok: false, reason: 'NOT_WHOLE', rule: found.rule };
  }
  return { ok: true, qty: converted, rule: found.rule };
}
