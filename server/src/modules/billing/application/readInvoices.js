import { AppError } from '../../../shared/errors.js';
import { invoicePreview } from './invoiceViews.js';

/**
 * Reads invoices, and the invoice an order could get now.
 * @param {{ loadOrder: import('./loadOrder.js').LoadOrder }} deps
 */
export function createReadInvoices({ loadOrder }) {
  return {
    /**
     * @param {import('./ports.js').Viewer} viewer
     * @param {string} soNumber
     */
    previewInvoice: async (viewer, soNumber) => {
      const preview = invoicePreview(await loadOrder(viewer, soNumber));
      if (preview.lines.length === 0) {
        throw new AppError('NOTHING_BILLABLE', 'Nothing on this order can be invoiced right now.', { status: 409 });
      }
      return preview;
    },
  };
}
