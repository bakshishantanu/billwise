/** @typedef {import('../domain/types.js').HoldCode} HoldCode */

/**
 * The distinct hold codes on an order's lines, in line order.
 * @param {import('../domain/index.js').OrderBillability} result
 * @returns {HoldCode[]}
 */
export const holdCodes = (result) => [
  ...new Set(result.lines.flatMap((line) => line.holds.map((hold) => hold.code))),
];
