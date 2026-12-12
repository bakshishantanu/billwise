import { AppError } from '../../../shared/errors.js';
import { invoicePreview } from './invoiceViews.js';

/**
 * Reads invoices, and the invoice an order could get now.
 * @param {{
 *   loadOrder: import('./loadOrder.js').LoadOrder,
 *   invoices: Pick<import('./ports.js').Invoices, 'findByNumber' | 'list'>
 * }} deps
 */
export function createReadInvoices({ loadOrder, invoices }) {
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

    /**
     * @param {{ page: number, pageSize: number }} query
     * @returns {Promise<import('./views.js').InvoiceListView>}
     */
    listInvoices: async ({ page, pageSize }) => ({ ...(await invoices.list({ page, pageSize })), page, pageSize }),

    /**
     * @param {string} invoiceNumber
     * @returns {Promise<import('./views.js').InvoiceView>}
     */
    getInvoice: async (invoiceNumber) => {
      const invoice = await invoices.findByNumber(invoiceNumber);
      if (!invoice) {
        throw new AppError('NOT_FOUND', 'No invoice with this number.', { status: 404 });
      }
      return invoice;
    },
  };
}
