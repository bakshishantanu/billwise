import { countLineShipments } from './countShipments.js';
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
 * @param {SoLine} line
 * @returns {Hold}
 */
function hold(code, qty, line) {
  return { code, qty, amountPaise: multiplyPaise(line.unitPricePaise, qty), owner: HOLD_OWNER[code], explanation: '' };
}

/**
 * A line before the order-level policy is applied (steps 1–6).
 * @typedef {object} DraftLine
 * @property {SoLine} line
 * @property {LineShipments} counted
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
  const flags = counted.conversions.map((conversion) => ({ code: 'UOM_CONVERTED', qty: conversion.qty, explanation: '' }));

  if (line.status === 'cancelled') {
    // R3: everything shipped against a cancelled line goes back, whatever its part or unit.
    const shipped = counted.shipped + sumQty(counted.wrongParts) + sumQty(counted.unknownUnits);
    const holds = shipped > 0 ? [hold('CANCELLED_BUT_SHIPPED', shipped, line)] : [];
    return { line, counted, shipped, invoiced, billable: 0, holds, flags, notes: [] };
  }

  const { shipped } = counted;
  /** @type {Hold[]} */
  const holds = [];
  if (counted.wrongParts.length > 0) {
    holds.push(hold('SUBSTITUTION_UNAPPROVED', sumQty(counted.wrongParts), line));
  }
  if (counted.unknownUnits.length > 0) {
    holds.push(hold('UNKNOWN_UOM', sumQty(counted.unknownUnits), line));
  }
  for (const substitute of counted.substitutes) {
    flags.push({ code: 'SUBSTITUTION_APPROVED', qty: substitute.qty, explanation: '' });
  }
  if (shipped > line.qty) {
    flags.push({ code: 'OVER_SHIPPED', qty: shipped - line.qty, explanation: '' });
  }
  const notes = [...new Set(counted.substitutes.map((substitute) => substitute.part))].map(
    (part) => `ordered ${line.part}, shipped approved substitute ${part}`,
  );
  // R2 + R7: capped at ordered, minus what is already invoiced, never negative.
  const billable = Math.max(0, Math.min(shipped, line.qty) - invoiced);
  return { line, counted, shipped, invoiced, billable, holds, flags, notes };
}

/**
 * Step 7 plus the order-level policy (R6): a no-partial customer's billable
 * quantity is held until the order is complete.
 * @param {DraftLine} draft
 * @param {boolean} policyHolds
 * @returns {LineResult}
 */
function finishLine(draft, policyHolds) {
  const { line, shipped, invoiced } = draft;
  let { billable } = draft;
  const holds = [...draft.holds];
  if (policyHolds && billable > 0) {
    holds.unshift(hold('HELD_CUSTOMER_POLICY', billable, line));
    billable = 0;
  }
  const status = lineStatus({ cancelled: line.status === 'cancelled', ordered: line.qty, shipped, invoiced, billable, holds });
  return {
    soLine: line.soLine,
    status,
    ordered: line.qty,
    shipped,
    invoiced,
    billable,
    billablePaise: multiplyPaise(line.unitPricePaise, billable),
    holds,
    flags: draft.flags,
    notes: draft.notes,
  };
}

/** Line statuses that put an order "On hold" for a rep. */
const REP_HOLD_STATUSES = new Set(['HELD_CUSTOMER_POLICY', 'SUBSTITUTION_UNAPPROVED', 'UNKNOWN_UOM']);

/**
 * @param {LineResult[]} lines
 * @param {SoLine[]} soLines
 * @returns {Omit<RepStatus, 'label'>}
 */
function repStatus(lines, soLines) {
  const active = lines.filter((_result, index) => soLines[index].status !== 'cancelled');
  if (lines.some((line) => line.billable > 0)) {
    return { code: 'READY_TO_BILL' };
  }
  const onHold = active
    .filter((line) => REP_HOLD_STATUSES.has(line.status))
    .toSorted((a, b) => sumPaise(b.holds.map((h) => h.amountPaise)) - sumPaise(a.holds.map((h) => h.amountPaise)));
  if (onHold.length > 0) {
    return { code: 'ON_HOLD', reason: onHold[0].status };
  }
  if (active.every((line) => line.status === 'INVOICED')) {
    return { code: 'BILLED' };
  }
  return active.some((line) => line.shipped > 0) ? { code: 'PARTLY_SHIPPED' } : { code: 'WAITING_ON_SUPPLIER' };
}

/**
 * @param {LineResult[]} lines
 * @param {SoLine[]} soLines
 * @returns {import('./types.js').OrderTotals}
 */
function totals(lines, soLines) {
  /** @type {Partial<Record<HoldCode, number>>} */
  const heldByReason = {};
  for (const held of lines.flatMap((line) => line.holds)) {
    heldByReason[held.code] = (heldByReason[held.code] ?? 0) + held.amountPaise;
  }
  const outstanding = lines.map((line, index) => {
    const soLine = soLines[index];
    const open = soLine.status === 'cancelled' ? 0 : Math.max(0, line.ordered - line.invoiced - line.billable);
    return multiplyPaise(soLine.unitPricePaise, open);
  });
  return {
    billablePaise: sumPaise(lines.map((line) => line.billablePaise)),
    invoicedPaise: sumPaise(lines.map((line, index) => multiplyPaise(soLines[index].unitPricePaise, line.invoiced))),
    outstandingPaise: sumPaise(outstanding),
    heldPaise: sumPaise(Object.values(heldByReason)),
    heldByReason,
  };
}

/**
 * @param {BillabilityInput} input
 * @returns {OrderBillability}
 */
export function computeOrderBillability(input) {
  const { order, customer } = input;
  const drafts = order.lines.map((line) => draftLine(line, input));
  const complete = drafts.every((draft) => draft.line.status === 'cancelled' || draft.shipped >= draft.line.qty);
  const policyHolds = !customer.policy.allowPartialInvoices && !complete;
  const lines = drafts.map((draft) => finishLine(draft, policyHolds));
  /** @type {import('./types.js').Warning[]} */
  const warnings = customer.billingContact ? [] : [{ code: 'MISSING_BILLING_CONTACT', explanation: '' }];
  return {
    soNumber: order.soNumber,
    lines,
    complete,
    warnings,
    totals: totals(lines, order.lines),
    repStatus: { ...repStatus(lines, order.lines), label: '' },
  };
}
