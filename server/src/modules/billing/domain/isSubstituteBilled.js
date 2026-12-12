/**
 * Whether the invoices on a line cover units of an approved substitute: more
 * is invoiced than the line's other shipments account for.
 * @param {import('./types.js').LineResult} line
 * @param {string} substitutePart without any supplier prefix
 * @returns {boolean}
 */
export function isSubstituteBilled({ shipped, invoiced, flags }, substitutePart) {
  const substitute = flags.find((flag) => flag.substitutePart === substitutePart);
  return substitute !== undefined && invoiced > shipped - substitute.qty;
}
