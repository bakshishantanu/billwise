/**
 * An invoice being prepared: the server's preview, what the user changed on it,
 * and the key that makes sending it twice harmless. A new preview is a new
 * draft, so figures and key always belong together.
 */

/**
 * @typedef {import('../../shared/queries.js').InvoicePreview} InvoicePreview
 * @typedef {InvoicePreview['lines'][number] & { included: boolean, maxQty: number, qty: number | string }} DraftLine
 *   `maxQty` is what can be invoiced; `qty` is "" while the user types
 * @typedef {{ key: string, preview: InvoicePreview, lines: DraftLine[] }} Draft
 */

/**
 * @param {InvoicePreview} preview
 * @returns {Draft}
 */
export const newDraft = (preview) => ({
  key: crypto.randomUUID(),
  preview,
  lines: preview.lines.map((line) => ({ ...line, maxQty: line.qty, included: true })),
});

/**
 * @param {Draft} draft
 * @param {number} soLine
 * @param {Partial<Pick<DraftLine, 'included' | 'qty'>>} change
 * @returns {Draft}
 */
export const changeLine = (draft, soLine, change) => ({
  ...draft,
  lines: draft.lines.map((line) => (line.soLine === soLine ? { ...line, ...change } : line)),
});

/** @param {DraftLine} line */
const hasValidQty = ({ qty, maxQty }) => Number.isInteger(qty) && Number(qty) >= 1 && Number(qty) <= maxQty;

/** @param {DraftLine} line */
export const linePaise = (line) => (hasValidQty(line) ? Number(line.qty) * line.unitPricePaise : 0);

/** @param {Draft} draft */
const included = ({ lines }) => lines.filter((line) => line.included);

/**
 * What to send to the server.
 * @param {Draft} draft
 */
export const chosenLines = (draft) => included(draft).map(({ soLine, qty }) => ({ soLine, qty }));

/** @param {Draft} draft */
export const totalPaise = (draft) => included(draft).reduce((sum, line) => sum + linePaise(line), 0);

/**
 * What keeps the draft from being sent, or null.
 * @param {Draft} draft
 */
export function problemWith(draft) {
  const lines = included(draft);
  const wrong = lines.find((line) => !hasValidQty(line));
  if (wrong) {
    return `Line ${wrong.soLine} needs a whole quantity from 1 to ${wrong.maxQty}.`;
  }
  return lines.length === 0 ? 'Choose at least one line.' : null;
}
