/** @typedef {{ part: string | null, fromUnit: string, toUnit: string, factor: number }} UnitConversion part null = every part */

/**
 * Port: where unit conversions are kept.
 * @typedef {object} UnitConversions
 * @property {() => Promise<UnitConversion[]>} list
 */

/**
 * Lets other modules read every unit conversion; there are only a few.
 * @param {{ unitConversions: UnitConversions }} ports
 */
export function createListUnitConversions({ unitConversions }) {
  return () => unitConversions.list();
}
