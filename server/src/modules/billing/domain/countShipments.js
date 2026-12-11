import { multiplyPaise, scalePaise } from './money.js';
import { convertQuantity } from './unitConversion.js';

/**
 * Steps 1–3 of design §7.1 for one SO line: collect its shipment lines (R1),
 * check the part (R4) and convert the unit (R5). Quantity that fails a check
 * is kept apart so it can be held with a reason.
 */

/**
 * @typedef {import('./types.js').SoLine} SoLine
 * @typedef {import('./types.js').BillabilityInput} BillabilityInput
 * @typedef {import('./types.js').CountedShipmentLine} CountedShipmentLine
 * @typedef {import('./types.js').PoLine} PoLine
 */

/**
 * @typedef {object} LineShipments
 * @property {number} shipped quantity that passed both checks, in the SO unit
 * @property {Array<{ partShipped: string, qty: number, unit: string, amountPaise: number | null }>} wrongParts unapproved parts;
 *   qty in the SO unit when convertible, else in the shipped unit
 * @property {Array<{ unit: string, qty: number, amountPaise: number | null }>} unknownUnits qty in the shipped unit
 * @property {Array<{ shippedQty: number, shippedUnit: string, qty: number, unit: string, rule: import('./unitConversion.js').UnitConversion }>} conversions
 * @property {Array<{ part: string, qty: number }>} substitutes approved substitutes counted, in the SO unit
 */

/**
 * What held quantity is worth: put in the SO unit (even as a fraction), times
 * the SO unit price. Null when no rule links the two units: the value is unknown.
 * @param {import('./unitConversion.js').ConversionResult} units
 * @param {number} unitPricePaise
 * @returns {number | null}
 */
function heldValue(units, unitPricePaise) {
  if (units.ok) {
    return multiplyPaise(unitPricePaise, units.qty);
  }
  return units.reason === 'NOT_WHOLE' ? scalePaise(unitPricePaise, units.numerator, units.denominator) : null;
}

/** @param {string} part */
const partKey = (part) => part.trim().toUpperCase();

/**
 * @param {CountedShipmentLine} shipment
 * @param {PoLine} poLine
 * @param {Set<string>} approvedParts active approved substitutes for the SO line
 * @returns {'ORDERED' | 'APPROVED_SUBSTITUTE' | 'WRONG_PART'}
 */
function checkPart(shipment, poLine, approvedParts) {
  const shipped = partKey(shipment.partShipped);
  const normalised = partKey(shipment.normalisedPart);
  const ordered = partKey(poLine.part);
  if (shipped === ordered || shipped === partKey(poLine.supplierPart) || normalised === ordered) {
    return 'ORDERED';
  }
  return approvedParts.has(normalised) ? 'APPROVED_SUBSTITUTE' : 'WRONG_PART';
}

/**
 * @param {string} soNumber
 * @param {SoLine} line
 * @param {BillabilityInput} input
 * @returns {LineShipments}
 */
export function countLineShipments(soNumber, line, { poLines, shipmentLines, approvals, conversions }) {
  const linePoLines = poLines.filter((po) => po.soNumber === soNumber && po.soLine === line.soLine);
  const approvedParts = new Set(
    approvals
      .filter((approval) => approval.active && approval.soNumber === soNumber && approval.soLine === line.soLine)
      .map((approval) => partKey(approval.substitutePart)),
  );
  /** @type {LineShipments} */
  const result = { shipped: 0, wrongParts: [], unknownUnits: [], conversions: [], substitutes: [] };

  for (const shipment of shipmentLines) {
    const poLine = linePoLines.find((po) => po.poNumber === shipment.poNumber && po.poLine === shipment.poLine);
    if (!poLine) {
      continue;
    }
    const part = checkPart(shipment, poLine, approvedParts);
    const units = convertQuantity({
      qty: shipment.qty,
      fromUnit: shipment.uom,
      toUnit: line.unit,
      part: line.part,
      conversions,
    });
    if (part === 'WRONG_PART') {
      result.wrongParts.push({
        partShipped: shipment.partShipped,
        ...(units.ok ? { qty: units.qty, unit: line.unit } : { qty: shipment.qty, unit: shipment.uom }),
        amountPaise: heldValue(units, line.unitPricePaise),
      });
      continue;
    }
    if (!units.ok) {
      result.unknownUnits.push({ unit: shipment.uom, qty: shipment.qty, amountPaise: heldValue(units, line.unitPricePaise) });
      continue;
    }
    result.shipped += units.qty;
    if (units.rule) {
      result.conversions.push({
        shippedQty: shipment.qty,
        shippedUnit: shipment.uom,
        qty: units.qty,
        unit: line.unit,
        rule: units.rule,
      });
    }
    if (part === 'APPROVED_SUBSTITUTE') {
      result.substitutes.push({ part: partKey(shipment.normalisedPart), qty: units.qty });
    }
  }
  return result;
}
