/** @typedef {{ code: string, name: string, partPrefix: string }} Supplier */

/**
 * Port: where suppliers are kept.
 * @typedef {object} Suppliers
 * @property {(code: string) => Promise<Supplier | null>} findByCode
 */

/**
 * Lets other modules look up a supplier by its code, e.g. "VEGA".
 * @param {{ suppliers: Suppliers }} ports
 */
export function createFindSupplier({ suppliers }) {
  return (/** @type {string} */ code) => suppliers.findByCode(code);
}
