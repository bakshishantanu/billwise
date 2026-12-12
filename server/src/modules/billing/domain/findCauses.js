import { explain } from './explain.js';
import { multiplyPaise, sumPaise } from './money.js';

/**
 * Why the legacy sheet's figure for an order differs from Billwise's
 * (design §7.5, ADR-0007): the causes whose amounts add up to the difference.
 */

/**
 * @typedef {import('./types.js').SoLine} SoLine
 * @typedef {import('./types.js').LineResult} LineResult
 * @typedef {import('./types.js').Cause} Cause
 */

/** Every subset is tried, which doubles with each candidate. Real orders have a handful. */
const MAX_CANDIDATES = 15;

/**
 * The cause each hold becomes when the sheet billed the held quantity. A unit
 * nobody can convert is not among them: the sheet's figure for it is unknown.
 * @type {Partial<Record<import('./types.js').HoldCode, 'CANCELLED_BILLED' | 'UNAPPROVED_SUBSTITUTE_BILLED' | 'POLICY_HOLD_BILLED'>>}
 */
const CAUSE_OF_HOLD = {
  CANCELLED_BUT_SHIPPED: 'CANCELLED_BILLED',
  SUBSTITUTION_UNAPPROVED: 'UNAPPROVED_SUBSTITUTE_BILLED',
  HELD_CUSTOMER_POLICY: 'POLICY_HOLD_BILLED',
};

/**
 * Everything on a line that the sheet may have got wrong.
 * @param {SoLine} ordered
 * @param {LineResult} figures
 * @returns {Cause[]}
 */
function candidatesOn({ soLine, part, unit, unitPricePaise, status }, { holds, flags }) {
  /** @type {Cause[]} */
  const candidates = [];
  /**
   * @param {Cause['kind']} kind
   * @param {Cause['code']} code
   * @param {number} qty
   * @param {{ amountPaise?: number, shippedQty?: number, convertedQty?: number }} [more]
   *   `amountPaise` is at the SO unit price unless given
   */
  const add = (kind, code, qty, { amountPaise = multiplyPaise(unitPricePaise, qty), ...facts } = {}) => {
    const explanation = explain(code, { qty, soLine, orderedPart: part, unit, ...facts });
    candidates.push({ kind, code, soLine, qty, amountPaise, explanation });
  };
  for (const { code, qty, shippedQty } of flags) {
    if (code === 'DUPLICATE_SHIPMENT_IGNORED') {
      add('OVER_BILLING', 'DUPLICATE_COUNTED', qty);
    }
    // A cancelled line is never billed, so the sheet can't have missed anything on it.
    if (status === 'cancelled') {
      continue;
    }
    if (code === 'SUBSTITUTION_APPROVED') {
      add('MISSED_REVENUE', 'SUBSTITUTE_MISSED', qty);
    }
    if (code === 'UOM_CONVERTED' && qty > shippedQty) {
      add('MISSED_REVENUE', 'UNIT_NOT_CONVERTED', qty - shippedQty, { shippedQty, convertedQty: qty });
    }
  }
  for (const { code: holdCode, qty, amountPaise } of holds) {
    const code = CAUSE_OF_HOLD[holdCode];
    if (code && amountPaise !== null) {
      add('OVER_BILLING', code, qty, { amountPaise });
    }
  }
  return candidates;
}

/**
 * What a cause does to "Billwise minus the sheet".
 * @param {Cause} cause
 */
const effect = ({ kind, amountPaise }) => (kind === 'MISSED_REVENUE' ? amountPaise : -amountPaise);

/**
 * @template T
 * @param {T[]} items
 * @returns {T[][]} every subset, each in the order of `items`; those with the first items come first
 */
function subsets(items) {
  if (items.length === 0) {
    return [[]];
  }
  const [first, ...rest] = items;
  const withoutFirst = subsets(rest);
  return [...withoutFirst.map((subset) => [first, ...subset]), ...withoutFirst];
}

/**
 * @param {object} facts
 * @param {{ lines: SoLine[] }} facts.order
 * @param {{ lines: LineResult[] }} facts.result in the same order as `order.lines`
 * @param {number} facts.differencePaise Billwise minus the sheet
 * @returns {{ causes: Cause[], unexplainedPaise: number }} `unexplainedPaise` has the sign of the difference
 */
export function findCauses({ order, result, differencePaise }) {
  const candidates = order.lines.flatMap((line, index) => candidatesOn(line, result.lines[index]));
  const causes = subsets(candidates.length > MAX_CANDIDATES ? [] : candidates)
    .toSorted((a, b) => a.length - b.length)
    .find((subset) => sumPaise(subset.map(effect)) === differencePaise);
  return causes ? { causes, unexplainedPaise: 0 } : { causes: [], unexplainedPaise: differencePaise };
}
