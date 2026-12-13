import { convertQuantity, unitKey } from './unitConversion.js';

/**
 * How much of a PO line has arrived, in the PO line's own unit. Every counted
 * row counts (matched and not a duplicate), whatever part came: what the
 * supplier sent is delivered, even if it can't be billed. A row whose unit
 * can't be put in the PO line's unit as a whole number is not guessed; it is
 * listed in `unconverted`, added up per unit.
 * @typedef {object} PoLineArrival
 * @property {number} ordered in `unit`
 * @property {number} arrived in `unit`
 * @property {string} unit the PO line's unit
 * @property {Array<{ qty: number, unit: string }>} unconverted
 */

/**
 * @param {object} facts
 * @param {{ part: string, qty: number, uom: string }} facts.poLine `part` is Meridian's part, which picks the conversion rule
 * @param {Array<{ qty: number, uom: string, counted: boolean }>} facts.rows the shipment rows against the PO line
 * @param {import('./unitConversion.js').UnitConversion[]} facts.conversions
 * @returns {PoLineArrival}
 */
export function poLineArrival({ poLine, rows, conversions }) {
  let arrived = 0;
  /** @type {Map<string, number>} */
  const unconverted = new Map();
  for (const { qty, uom } of rows.filter((row) => row.counted)) {
    const converted = convertQuantity({ qty, fromUnit: uom, toUnit: poLine.uom, part: poLine.part, conversions });
    if (converted.ok) {
      arrived += converted.qty;
    } else {
      unconverted.set(unitKey(uom), (unconverted.get(unitKey(uom)) ?? 0) + qty);
    }
  }
  return {
    ordered: poLine.qty,
    arrived,
    unit: poLine.uom,
    unconverted: [...unconverted].map(([unit, qty]) => ({ qty, unit })),
  };
}
