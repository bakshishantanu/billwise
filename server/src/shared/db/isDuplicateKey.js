/**
 * @param {unknown} error
 * @returns {boolean} true when a write broke a unique index
 */
export const isDuplicateKey = (error) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11_000;
