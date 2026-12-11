import { countLineShipments } from './countShipments.js';
import { explain, itemName, repStatusLabel, substitutionNote } from './explain.js';
import { lineStatus } from './lineStatus.js';
import { multiplyPaise, sumPaise } from './money.js';

/**
 * The rules engine (design §7.1): what on one sales order can be invoiced
 * now, and why the rest can't. Pure: same input, same output.
 */

/**
 * @typedef {import('./types.js').BillabilityInput} BillabilityInput
 * @typedef {import('./types.js').OrderBillability} OrderBillability
 * @typedef {import('./types.js').LineResult} LineResult
 * @typedef {import('./types.js').SoLine} SoLine
 * @typedef {import('./types.js').Hold} Hold
 * @typedef {import('./types.js').HoldCode} HoldCode
 * @typedef {import('./types.js').Flag} Flag
 * @typedef {import('./types.js').Owner} Owner
 * @typedef {import('./types.js').RepStatus} RepStatus
 * @typedef {import('./countShipments.js').LineShipments} LineShipments
 * @typedef {import('./explain.js').ExplainFacts['HELD_CUSTOMER_POLICY']} PolicyFacts
 */

/** @type {Record<HoldCode, Owner>} */
const HOLD_OWNER = {
  HELD_CUSTOMER_POLICY: 'sales_rep',
  SUBSTITUTION_UNAPPROVED: 'purchasing',
  UNKNOWN_UOM: 'billing',
  CANCELLED_BUT_SHIPPED: 'purchasing',
};

/**
 * @param {Array<{ qty: number }>} items
 * @returns {number}
 */
const sumQty = (items) => items.reduce((total, item) => total + item.qty, 0);

/**
 * @param {HoldCode} code
 * @param {number} qty
 * @param {number | null} amountPaise null when the value is unknown
 * @param {string} explanation
 * @returns {Hold}
 */
function hold(code, qty, amountPaise, explanation) {
  return { code, qty, amountPaise, owner: HOLD_OWNER[code], explanation };
}

/**
 * A hold over several held items: their quantities and values added up; the
 * value is unknown if any item's value is.
 * @param {HoldCode} code
 * @param {Array<{ qty: number, amountPaise: number | null }>} items
 * @param {string} explanation
 * @returns {Hold}
 */
function holdItems(code, items, explanation) {
  const amounts = items.map((item) => item.amountPaise);
  /** @type {number[]} */
  const known = amounts.filter((amount) => amount !== null);
  return hold(code, sumQty(items), known.length === amounts.length ? sumPaise(known) : null, explanation);
}

/**
 * Approved substitutes counted on a line, one entry per substitute part.
 * @param {LineShipments['substitutes']} substitutes
 * @returns {Array<{ part: string, qty: number }>}
 */
function substitutesByPart(substitutes) {
  /** @type {Map<string, number>} */
  const byPart = new Map();
  for (const { part, qty } of substitutes) {
    byPart.set(part, (byPart.get(part) ?? 0) + qty);
  }
  return [...byPart].map(([part, qty]) => ({ part, qty }));
}

/**
 * A line before the order-level policy is applied (steps 1–6).
 * @typedef {object} DraftLine
 * @property {SoLine} line
 * @property {number} shipped
 * @property {number} invoiced
 * @property {number} billable
 * @property {Hold[]} holds
 * @property {Flag[]} flags
 * @property {string[]} notes
 */

/**
 * @param {SoLine} line
 * @param {BillabilityInput} input
 * @returns {DraftLine}
 */
function draftLine(line, input) {
  const { soNumber } = input.order;
  const counted = countLineShipments(soNumber, line, input);
  const invoiced = sumQty(
    input.invoiceLines.filter((invoice) => invoice.soNumber === soNumber && invoice.soLine === line.soLine),
  );
  /** @type {Flag[]} */
  const flags = counted.conversions.map((conversion) => ({
    code: 'UOM_CONVERTED',
    qty: conversion.qty,
    explanation: explain('UOM_CONVERTED', conversion),
  }));

  if (line.status === 'cancelled') {
    // R3: everything shipped against a cancelled line goes back, whatever its part or unit.
    const items = [
      { qty: counted.shipped, amountPaise: multiplyPaise(line.unitPricePaise, counted.shipped) },
      ...counted.wrongParts,
      ...counted.unknownUnits,
    ];
    const shipped = sumQty(items);
    const explanation = explain('CANCELLED_BUT_SHIPPED', { soLine: line.soLine, qty: shipped, item: itemName(line.description) });
    const holds = shipped > 0 ? [holdItems('CANCELLED_BUT_SHIPPED', items, explanation)] : [];
    return { line, shipped, invoiced, billable: 0, holds, flags, notes: [] };
  }

  const { shipped } = counted;
  /** @type {Hold[]} */
  const holds = [];
  if (counted.wrongParts.length > 0) {
    const qty = sumQty(counted.wrongParts);
    const shippedParts = [...new Set(counted.wrongParts.map((wrong) => wrong.partShipped))];
    const explanation = explain('SUBSTITUTION_UNAPPROVED', { qty, orderedPart: line.part, shippedParts });
    holds.push(holdItems('SUBSTITUTION_UNAPPROVED', counted.wrongParts, explanation));
  }
  if (counted.unknownUnits.length > 0) {
    const explanation = explain('UNKNOWN_UOM', { shipped: counted.unknownUnits, unit: line.unit, part: line.part });
    holds.push(holdItems('UNKNOWN_UOM', counted.unknownUnits, explanation));
  }
  const substitutes = substitutesByPart(counted.substitutes);
  for (const { part, qty } of substitutes) {
    const explanation = explain('SUBSTITUTION_APPROVED', { qty, orderedPart: line.part, substitutePart: part });
    flags.push({ code: 'SUBSTITUTION_APPROVED', qty, explanation });
  }
  if (shipped > line.qty) {
    const explanation = explain('OVER_SHIPPED', { shipped, ordered: line.qty });
    flags.push({ code: 'OVER_SHIPPED', qty: shipped - line.qty, explanation });
  }
  const notes = substitutes.map(({ part }) => substitutionNote(line.part, part));
  // R2 + R7: capped at ordered, minus what is already invoiced, never negative.
  const billable = Math.max(0, Math.min(shipped, line.qty) - invoiced);
  return { line, shipped, invoiced, billable, holds, flags, notes };
}

/**
 * Step 7 plus the order-level policy (R6): while a no-partial customer's
 * order is incomplete, each line's billable quantity is held.
 * @param {DraftLine} draft
 * @param {Omit<PolicyFacts, 'heldQty' | 'heldItem'> | null} policyHold facts for the hold, or null when no policy hold applies
 * @returns {LineResult}
 */
function finishLine(draft, policyHold) {
  const { line, shipped, invoiced } = draft;
  let { billable } = draft;
  const holds = [...draft.holds];
  if (policyHold && billable > 0) {
    const explanation = explain('HELD_CUSTOMER_POLICY', {
      ...policyHold,
      heldQty: billable,
      heldItem: itemName(line.description),
    });
    holds.unshift(hold('HELD_CUSTOMER_POLICY', billable, multiplyPaise(line.unitPricePaise, billable), explanation));
    billable = 0;
  }
  const cancelled = line.status === 'cancelled';
  const status = lineStatus({ cancelled, ordered: line.qty, shipped, invoiced, billable, holds });
  const outstanding = cancelled ? 0 : Math.max(0, line.qty - invoiced - billable);
  return {
    soLine: line.soLine,
    status,
    ordered: line.qty,
    shipped,
    invoiced,
    billable,
    billablePaise: multiplyPaise(line.unitPricePaise, billable),
    invoicedPaise: multiplyPaise(line.unitPricePaise, invoiced),
    outstandingPaise: multiplyPaise(line.unitPricePaise, outstanding),
    holds,
    flags: draft.flags,
    notes: draft.notes,
  };
}

/**
 * What the policy-hold sentence needs about the whole order.
 * @param {DraftLine[]} activeDrafts
 * @param {string} customerName
 * @returns {Omit<PolicyFacts, 'heldQty' | 'heldItem'>}
 */
function policyHoldFacts(activeDrafts, customerName) {
  return {
    customerName,
    missing: activeDrafts
      .filter(({ line, shipped }) => shipped < line.qty)
      .map(({ line, shipped }) => ({ soLine: line.soLine, qty: line.qty - shipped, item: itemName(line.description) })),
    amountWhenCompletePaise: sumPaise(
      activeDrafts.map(({ line, invoiced }) => multiplyPaise(line.unitPricePaise, Math.max(0, line.qty - invoiced))),
    ),
  };
}

/** @param {LineResult} line */
const heldPaise = (line) => sumPaise(line.holds.map((held) => held.amountPaise ?? 0));

/** Rows 1–2 of the status table: exactly the cancelled lines. */
const CANCELLED_STATUSES = new Set(['CANCELLED', 'CANCELLED_BUT_SHIPPED']);

/** Line statuses that put an order "On hold" for a rep. */
const REP_HOLD_STATUSES = new Set(['HELD_CUSTOMER_POLICY', 'SUBSTITUTION_UNAPPROVED', 'UNKNOWN_UOM']);

/**
 * First match wins: anything billable → ready; a line held → on hold (the
 * line with the largest held amount names the reason); all active lines
 * invoiced → billed; nothing shipped → waiting; otherwise partly shipped.
 * @param {LineResult[]} activeLines
 * @returns {Omit<RepStatus, 'label'>}
 */
function repStatus(activeLines) {
  if (activeLines.some((line) => line.billable > 0)) {
    return { code: 'READY_TO_BILL' };
  }
  const [onHold] = activeLines
    .filter((line) => REP_HOLD_STATUSES.has(line.status))
    .toSorted((a, b) => heldPaise(b) - heldPaise(a));
  if (onHold) {
    return { code: 'ON_HOLD', reason: onHold.status };
  }
  if (activeLines.every((line) => line.status === 'INVOICED')) {
    return { code: 'BILLED' };
  }
  return activeLines.some((line) => line.shipped > 0) ? { code: 'PARTLY_SHIPPED' } : { code: 'WAITING_ON_SUPPLIER' };
}

/**
 * @param {LineResult[]} lines
 * @returns {import('./types.js').OrderTotals}
 */
function totals(lines) {
  /** @type {Partial<Record<HoldCode, number>>} */
  const heldByReason = {};
  let unvaluedHolds = 0;
  for (const held of lines.flatMap((line) => line.holds)) {
    if (held.amountPaise === null) {
      unvaluedHolds += 1;
    } else {
      heldByReason[held.code] = (heldByReason[held.code] ?? 0) + held.amountPaise;
    }
  }
  return {
    billablePaise: sumPaise(lines.map((line) => line.billablePaise)),
    invoicedPaise: sumPaise(lines.map((line) => line.invoicedPaise)),
    outstandingPaise: sumPaise(lines.map((line) => line.outstandingPaise)),
    heldPaise: sumPaise(Object.values(heldByReason)),
    heldByReason,
    unvaluedHolds,
  };
}

/**
 * @param {BillabilityInput} input
 * @returns {OrderBillability}
 */
export function computeOrderBillability(input) {
  const { order, customer } = input;
  const drafts = order.lines.map((line) => draftLine(line, input));
  const activeDrafts = drafts.filter((draft) => draft.line.status !== 'cancelled');
  const complete = activeDrafts.every((draft) => draft.shipped >= draft.line.qty);
  const policyHold =
    !customer.policy.allowPartialInvoices && !complete ? policyHoldFacts(activeDrafts, customer.name) : null;
  const lines = drafts.map((draft) => finishLine(draft, policyHold));
  const status = repStatus(lines.filter((line) => !CANCELLED_STATUSES.has(line.status)));
  /** @type {import('./types.js').Warning[]} */
  const warnings = customer.billingContact
    ? []
    : [{ code: 'MISSING_BILLING_CONTACT', explanation: explain('MISSING_BILLING_CONTACT', { customerName: customer.name }) }];
  return {
    soNumber: order.soNumber,
    lines,
    complete,
    warnings,
    totals: totals(lines),
    repStatus: { ...status, label: repStatusLabel(status.code, status.reason) },
  };
}
