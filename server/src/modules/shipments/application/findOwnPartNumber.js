import { normalisePart } from '../domain/shipmentLine.js';

/**
 * Lets other modules write a part number the way shipment lines are matched:
 * trimmed, in capitals and without the supplier's prefix.
 * @param {{ findSupplier: import('./importShipmentFiles.js').ImportPorts['findSupplier'] }} deps
 */
export function createFindOwnPartNumber({ findSupplier }) {
  return async (/** @type {string} */ part, /** @type {string} */ supplierCode) => {
    const supplier = await findSupplier(supplierCode);
    return normalisePart(part, supplier?.partPrefix ?? '');
  };
}
