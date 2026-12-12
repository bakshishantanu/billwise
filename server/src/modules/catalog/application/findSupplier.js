/** @typedef {{ code: string, name: string, partPrefix: string }} Supplier */

/**
 * Port: where suppliers are kept.
 * @typedef {object} Suppliers
 * @property {(code: string) => Promise<Supplier | null>} findByCode
 * @property {(codes: string[]) => Promise<Supplier[]>} findByCodes
 */

/**
 * Lets other modules look up a supplier by its code, e.g. "VEGA".
 * @param {{ suppliers: Suppliers }} ports
 */
export function createFindSupplier({ suppliers }) {
  return (/** @type {string} */ code) => suppliers.findByCode(code);
}

/**
 * Lets other modules name a set of suppliers; the result is keyed by code.
 * @param {{ suppliers: Suppliers }} ports
 */
export function createFindSupplierNames({ suppliers }) {
  return async (/** @type {string[]} */ codes) => {
    const found = await suppliers.findByCodes(codes);
    return new Map(found.map(({ code, name }) => [code, name]));
  };
}
