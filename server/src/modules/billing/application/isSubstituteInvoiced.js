import { isSubstituteBilled } from '../domain/index.js';

/**
 * Lets the substitutions module ask whether goods shipped under an approval are
 * on an invoice. The answer holds until the transaction ends: no invoice can be
 * created before that.
 * @param {{
 *   loadOrder: import('./loadOrder.js').LoadOrder,
 *   invoices: Pick<import('./ports.js').Invoices, 'keepOut'>
 * }} deps
 * @returns {import('../../substitutions/application/ports.js').IsSubstituteInvoiced}
 */
export function createIsSubstituteInvoiced({ loadOrder, invoices }) {
  return async (viewer, { soNumber, soLine, substitutePart }, session) => {
    // First, so the figures read next include every invoice created before this.
    await invoices.keepOut(session);
    const { result } = await loadOrder(viewer, soNumber);
    return result.lines.some((line) => line.soLine === soLine && isSubstituteBilled(line, substitutePart));
  };
}
